import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { neonConfig } from '@neondatabase/serverless';
import app from '../api/index.js';

let server: Server;
let baseUrl: string;

before(async () => {
  server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));
});

test('Vercel entry point serves health without external credentials or requests', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'ok' });
});

test('unknown API routes return JSON instead of frontend HTML', async () => {
  for (const path of ['/api', '/api/missing/nested']) {
    const response = await fetch(`${baseUrl}${path}`);
    assert.equal(response.status, 404);
    assert.match(response.headers.get('content-type') || '', /application\/json/);
    assert.deepEqual(await response.json(), { error: 'API endpoint not found.' });
  }
});

test('existing parameter validation survives the API extraction', async () => {
  for (const path of ['/api/records/search', '/api/records/filter', '/api/records/acn/invalid']) {
    const response = await fetch(`${baseUrl}${path}`);
    assert.equal(response.status, 400, path);
    assert.equal(typeof (await response.json()).error, 'string');
  }
});

test('chat accepts POST JSON and rejects empty messages before calling ASU RC', async () => {
  const response = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: ' ' }),
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Message content is required.' });
});

test('rejects unsupported metadata predicates and split names before querying Neon', async () => {
  const params = new URLSearchParams({ where: `"Time_Date"='201808' OR "Time_Date"='201809'` });
  for (const path of [`/api/records/filter?${params}`, '/api/records/rows?scope=unknown']) {
    const response = await fetch(`${baseUrl}${path}`);
    assert.equal(response.status, 400);
  }
});

test('chat names missing configuration without exposing configured secrets', async () => {
  const savedKey = process.env.OPENAI_API_KEY;
  const savedModel = process.env.RC_LLM_MODEL;
  try {
    for (const missing of ['OPENAI_API_KEY', 'RC_LLM_MODEL']) {
      process.env.OPENAI_API_KEY = 'test-secret-not-for-output';
      process.env.RC_LLM_MODEL = 'test-model';
      delete process.env[missing];
      const response = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Hello' }),
      });
      assert.equal(response.status, 503);
      const body = await response.json();
      assert.ok(body.message.includes(missing));
      assert.ok(!JSON.stringify(body).includes('test-secret-not-for-output'));
    }
  } finally {
    if (savedKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = savedKey;
    if (savedModel === undefined) delete process.env.RC_LLM_MODEL;
    else process.env.RC_LLM_MODEL = savedModel;
  }
});

test('chat distinguishes RC failures without leaking upstream error bodies', async () => {
  const saved = { key: process.env.OPENAI_API_KEY, model: process.env.RC_LLM_MODEL, url: process.env.OPENAI_BASE_URL };
  let upstreamStatus = 401;
  const upstream = createServer((req, res) => {
    req.resume();
    res.writeHead(upstreamStatus, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: { message: 'upstream-private-detail' } }));
  });
  await new Promise<void>((resolve) => upstream.listen(0, '127.0.0.1', resolve));
  try {
    process.env.OPENAI_API_KEY = 'test-secret';
    process.env.RC_LLM_MODEL = 'test-model';
    process.env.OPENAI_BASE_URL = `http://127.0.0.1:${(upstream.address() as AddressInfo).port}/v1`;
    for (const [status, expected] of [
      [401, 'API key'], [403, 'denied access'], [404, 'RC_LLM_MODEL'],
      [400, 'function calling'], [429, 'limiting requests'], [500, 'try again'],
    ] as const) {
      upstreamStatus = status;
      const response = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Hello' }),
      });
      assert.equal(response.status, status === 429 ? 503 : 502);
      const body = await response.json();
      assert.ok(body.message.includes(expected), body.message);
      assert.ok(!JSON.stringify(body).includes('upstream-private-detail'));
      assert.ok(!JSON.stringify(body).includes('test-secret'));
    }
  } finally {
    for (const [name, value] of Object.entries({ OPENAI_API_KEY: saved.key, RC_LLM_MODEL: saved.model, OPENAI_BASE_URL: saved.url })) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
    await new Promise<void>((resolve, reject) => upstream.close((err) => err ? reject(err) : resolve()));
  }
});

test('browsing and agent tools use the full collection and omit source locations from model evidence', async () => {
  const names = ['DATABASE_URL', 'OPENAI_API_KEY', 'OPENAI_BASE_URL', 'RC_LLM_MODEL'];
  const savedEnv = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  const savedFetch = neonConfig.fetchFunction;
  const queries: Array<{ params: string[] }> = [];
  const modelRequests: any[] = [];
  const report = { split: 'test', row_idx: 42, row: {
    acn_num_ACN: '1574675', Time_Date: '201808', 'Report 1_Narrative': 'Report narrative.',
  } };
  const upstream = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    modelRequests.push(JSON.parse(body));
    const message = modelRequests.length === 1
      ? { role: 'assistant', content: null, tool_calls: [
        { id: 'browse', type: 'function', function: { name: 'getRows', arguments: '{"limit":1,"offset":7}' } },
        { id: 'report', type: 'function', function: { name: 'getReportByACN', arguments: '{"acn":"1574675"}' } },
      ] }
      : { role: 'assistant', content: 'See ASRS report 1574675.' };
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ choices: [{ message }] }));
  });
  await new Promise<void>((resolve) => upstream.listen(0, '127.0.0.1', resolve));
  try {
    process.env.DATABASE_URL = 'postgresql://test:test@db.example.invalid/asrs';
    process.env.OPENAI_API_KEY = 'test-key';
    process.env.RC_LLM_MODEL = 'test-model';
    process.env.OPENAI_BASE_URL = `http://127.0.0.1:${(upstream.address() as AddressInfo).port}/v1`;
    neonConfig.fetchFunction = async (_url: RequestInfo | URL, init?: RequestInit) => {
      queries.push(JSON.parse(String(init?.body)));
      return new Response(JSON.stringify({
        fields: [{ name: 'totals', dataTypeID: 3802 }, { name: 'records', dataTypeID: 3802 }],
        rows: [[JSON.stringify({ train: 10, validation: 5, test: 3 }), JSON.stringify([report])]],
      }), { headers: { 'Content-Type': 'application/json' } });
    };
    const browse = await fetch(`${baseUrl}/api/records/rows?limit=1&offset=7`);
    assert.equal(browse.status, 200);
    const page = await browse.json();
    assert.equal(page.totalFound, 18);
    assert.equal(page.records[0].row.acn_num_ACN, '1574675');
    assert.equal(page.hasMore, true);

    const chat = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      // Even an older client cannot restrict the agent to a subset.
      body: JSON.stringify({ message: 'Browse reports and show report 1574675.', scope: 'train' }),
    });
    assert.equal(chat.status, 200);
    const answer = await chat.json();
    assert.equal(answer.records[0].row.acn_num_ACN, '1574675');
    assert.equal(answer.toolCalls.length, 2);
    assert.equal(queries.length, 3);
    for (const query of queries) {
      assert.equal(query.params[0], '{"train","validation","test"}');
    }
    assert.deepEqual(queries[0].params.slice(-2), ['1', '7']);
    assert.deepEqual(queries[1].params.slice(-2), ['1', '7']);
    assert.equal(modelRequests.length, 2);
    for (const tool of modelRequests[0].tools) {
      assert.ok(!('scope' in tool.function.parameters.properties));
    }
    const evidence = modelRequests[1].messages.filter((message: any) => message.role === 'tool');
    assert.equal(evidence.length, 2);
    for (const message of evidence) {
      const payload = JSON.parse(message.content);
      assert.equal(payload.records[0].acn_num_ACN, '1574675');
      assert.equal(payload.records[0].Narrative_1, 'Report narrative.');
      assert.doesNotMatch(message.content, /"(?:split|row_idx|scope|perSplitResults)"/);
    }
  } finally {
    neonConfig.fetchFunction = savedFetch;
    for (const [name, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
    await new Promise<void>((resolve, reject) => upstream.close((err) => err ? reject(err) : resolve()));
  }
});
