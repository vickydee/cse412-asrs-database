import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { neonConfig } from '@neondatabase/serverless';
import { PGlite } from '@electric-sql/pglite';
import app from '../api/index.js';
import { countReportsByPrimaryProblem } from '../src/server/neonClient.js';
import { filterValidationMessage } from '../src/reportFilters.js';
import { validateReportDraft } from '../src/reportEditor.js';

let server: Server;
let baseUrl: string;

before(async () => {
  server = createServer(app);
  server.keepAliveTimeout = 60000;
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
      assert.equal(query.params[0], '{"train","validation","test","manual"}');
    }
    assert.deepEqual(queries[0].params.slice(-2), ['1', '7']);
    assert.deepEqual(queries[1].params.slice(-2), ['1', '7']);
    assert.equal(modelRequests.length, 2);
    assert.ok(modelRequests[0].tools.some((tool: any) => tool.function.name === 'getReportDateBounds'));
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

test('guided filters execute correctly in PostgreSQL', async (t) => {
  const db = new PGlite();
  const savedUrl = process.env.DATABASE_URL;
  const savedFetch = neonConfig.fetchFunction;
  await db.exec(`
    CREATE SCHEMA asrs; CREATE SCHEMA asrs_erd;
    CREATE TABLE asrs.source_report (acn text PRIMARY KEY, payload jsonb NOT NULL);
    CREATE TABLE asrs_erd.report (acn text PRIMARY KEY, source_split text, source_row integer,
      event_yyyymm text, primary_problem text, synopsis text);
    CREATE TABLE asrs_erd.event (event_id integer PRIMARY KEY, acn text REFERENCES asrs_erd.report);
    CREATE TABLE asrs_erd.place (event_id integer REFERENCES asrs_erd.event, state_reference text);
    CREATE TABLE asrs_erd.environment (event_id integer REFERENCES asrs_erd.event, conditions text);
    CREATE TABLE asrs_erd.aircraft (event_id integer REFERENCES asrs_erd.event, make_model text, flight_phase text);
    INSERT INTO asrs_erd.report VALUES
      ('9', 'train', 0, '201807', 'Human Factors', 'Summary'),
      ('10', 'train', 1, '201808', 'Human Factors', 'Summary'),
      ('11', 'validation', 0, '201809', 'Weather', 'Summary'),
      ('12', 'test', 0, '201808', 'Weather', 'Summary'),
      ('20', 'test', 1, '201810', NULL, 'Summary'),
      ('9007199254740993', 'test', 2, '201808', 'Human Factors', 'Summary');
    INSERT INTO asrs_erd.event VALUES (9, '9'), (10, '10'), (11, '11'), (111, '11'), (12, '12');
    INSERT INTO asrs_erd.place VALUES (9, 'AZ'), (10, 'AZ'), (11, 'AZ'), (111, 'CA'), (12, 'AZ');
    INSERT INTO asrs_erd.environment VALUES (9, 'VMC'), (10, 'IMC'), (11, 'VMC'), (111, 'IMC'), (12, 'IMC');
    INSERT INTO asrs_erd.aircraft VALUES
      (9, 'B737-700', 'Cruise'), (9, 'A320', 'Descent'),
      (10, 'B737-700', 'Descent'), (10, 'B737-700', 'Descent'),
      (111, 'B737-700', 'Descent'), (12, 'B737-700', 'Cruise');
    INSERT INTO asrs.source_report SELECT acn, jsonb_build_object('acn_num_ACN', acn) FROM asrs_erd.report;
  `);
  await db.query(`UPDATE asrs.source_report SET payload = payload || $1::jsonb WHERE acn = '10'`, [JSON.stringify({
    'Place_Locale Reference': 'SNA Airport', 'Events_Anomaly': 'Runway Incursion', 'Events.5_Result': 'Landed safely',
    'Environment.1_Weather Elements / Visibility': 'Fog', 'Environment.3_Light': 'Night',
    'Report 1_Narrative': 'Altitude restriction with 50% visibility.', 'Report 1.1_Callback': 'Clarified details.',
  })]);
  await db.query(`UPDATE asrs.source_report SET payload = payload || $1::jsonb WHERE acn = '9'`, [JSON.stringify({
    'Report 1_Narrative': 'Altitude restriction.', 'Report 2_Narrative': 'Other account.', 'Report 2.1_Callback': 'Clarified details.',
  })]);
  await db.query(`UPDATE asrs.source_report SET payload = payload || $1::jsonb WHERE acn = '11'`, [JSON.stringify({
    'Report 1_Narrative': 'Altitude restriction with 500 feet.',
  })]);
  process.env.DATABASE_URL = 'postgresql://test:test@db.example.invalid/asrs';
  neonConfig.fetchFunction = async (_url: RequestInfo | URL, init?: RequestInit) => {
    const { query, params } = JSON.parse(String(init?.body));
    try {
      const result = await db.query(query, params, { rowMode: 'array' });
      return Response.json({ fields: result.fields, rows: (result.rows as unknown[][]).map((row) => row.map((value) =>
        value === null ? null : typeof value === 'object' ? JSON.stringify(value) : String(value))) });
    } catch (error) {
      return Response.json({ message: error instanceof Error ? error.message : 'SQL failed' }, { status: 400 });
    }
  };
  const filter = async (params: Record<string, string>) => {
    const response = await fetch(`${baseUrl}/api/records/filter?${new URLSearchParams(params)}`);
    assert.equal(response.status, 200, await response.clone().text());
    return response.json();
  };
  const acns = (result: any) => result.records.map((record: any) => record.row.acn_num_ACN);
  try {
    await t.test('inclusive numeric ranges, open ends, large IDs, dates and pagination', async () => {
      const first = await filter({ acnFrom: '9', acnTo: '12', limit: '2' });
      assert.deepEqual(acns(first), ['9', '10']);
      assert.equal(first.totalFound, 4);
      assert.equal(first.hasMore, true);
      const second = await filter({ acnFrom: '9', acnTo: '12', limit: '2', offset: '2' });
      assert.deepEqual(acns(second), ['11', '12']);
      assert.equal(second.hasMore, false);
      assert.deepEqual(acns(await filter({ acnTo: '10' })), ['9', '10']);
      assert.deepEqual(acns(await filter({ acnFrom: '9007199254740993' })), ['9007199254740993']);
      assert.deepEqual(acns(await filter({ acnFrom: '9', acnTo: '12', monthFrom: '201808', monthTo: '201808' })), ['10', '12']);
    });
    await t.test('same aircraft, same event, case-insensitive values and no duplicate reports', async () => {
      assert.deepEqual(acns(await filter({ aircraftModel: 'b737-700', flightPhase: 'descent' })), ['10', '11']);
      assert.deepEqual(acns(await filter({ state: 'az', flightConditions: 'imc' })), ['10', '12']);
      const result = await filter({ state: 'AZ', flightConditions: 'IMC', aircraftModel: 'B737-700', flightPhase: 'Descent' });
      assert.deepEqual(acns(result), ['10']);
      assert.equal(result.totalFound, 1);
    });
    await t.test('event, place, weather and narrative phrases with literal wildcards', async () => {
      assert.deepEqual(acns(await filter({ location: 'sna', anomaly: 'incursion', eventResult: 'landed', weather: 'fog', light: 'night' })), ['10']);
      assert.deepEqual(acns(await filter({ narrative: 'altitude', callback: 'clarified' })), ['10']);
      assert.deepEqual(acns(await filter({ narrative: '50%' })), ['10']);
      assert.deepEqual(acns(await filter({ narrative: "' OR 1=1 --" })), []);
    });
    await t.test('reversed and malformed ranges return actionable 400 errors', async () => {
      const invalidFilters: Array<Record<string, string>> = [
        { acnFrom: '12', acnTo: '9' }, { acnFrom: '1e6' }, { acnFrom: '-1' },
        { monthFrom: '201809', monthTo: '201808' }, { monthFrom: '201813' }, { state: 'Arizona' },
      ];
      for (const params of invalidFilters) {
        const response = await fetch(`${baseUrl}/api/records/filter?${new URLSearchParams(params)}`);
        assert.equal(response.status, 400);
        assert.notEqual((await response.json()).message, 'The server could not complete the request.');
      }
    });
    await t.test('suggestions use values actually present in the database', async () => {
      const response = await fetch(`${baseUrl}/api/records/filter-options`);
      assert.equal(response.status, 200);
      const options = await response.json();
      assert.deepEqual(options.state, ['AZ', 'CA']);
      assert.deepEqual(options.aircraftModel, ['A320', 'B737-700']);
      assert.deepEqual(options.primaryProblem, ['Human Factors', 'Weather']);
    });
    await t.test('date limits use valid stored months, include both ends, and refresh after data changes', async () => {
      const response = await fetch(`${baseUrl}/api/records/date-bounds`);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      const bounds = await response.json();
      assert.deepEqual(bounds, { minMonth: '201807', maxMonth: '201810' });
      assert.deepEqual(acns(await filter({ month: '201807' })), ['9']);
      assert.deepEqual(acns(await filter({ month: '201810' })), ['20']);
      assert.equal(filterValidationMessage({ monthFrom: '201807', monthTo: '201810' }, bounds), undefined);
      assert.equal(validateReportDraft({ acn_num_ACN: '1', Time_Date: '201807' }, bounds), undefined);
      assert.match(validateReportDraft({ acn_num_ACN: '1', Time_Date: '201806' }, bounds)!, /July 2018 through October 2018/);
      for (const params of [{ month: '201806' }, { monthFrom: '201811' }, { monthTo: '201806' },
        { where: `"Time_Date"='201811'` }, { month: '000001' }] as Array<Record<string, string>>) {
        const denied = await fetch(`${baseUrl}/api/records/filter?${new URLSearchParams(params)}`);
        assert.equal(denied.status, 400);
      }
      await assert.rejects(countReportsByPrimaryProblem(undefined, '201811'), /July 2018 through October 2018/);
      await db.exec(`INSERT INTO asrs_erd.report (acn, source_split, event_yyyymm) VALUES
        ('101','train',NULL), ('102','train',''), ('103','train','unknown'), ('104','train','201813'),
        ('105','train','000001'), ('106','train','20180101'), ('107','train','201701'), ('108','manual','202012');`);
      assert.deepEqual(await (await fetch(`${baseUrl}/api/records/date-bounds`)).json(), { minMonth: '201701', maxMonth: '202012' });
      await db.exec('DELETE FROM asrs_erd.aircraft; DELETE FROM asrs_erd.environment; DELETE FROM asrs_erd.place; DELETE FROM asrs_erd.event; DELETE FROM asrs_erd.report;');
      assert.deepEqual(await (await fetch(`${baseUrl}/api/records/date-bounds`)).json(), { minMonth: null, maxMonth: null });
      const noDates = await fetch(`${baseUrl}/api/records/filter?month=201808`);
      assert.equal(noDates.status, 400);
      assert.match((await noDates.json()).message, /no dated reports/i);
    });
  } finally {
    neonConfig.fetchFunction = savedFetch;
    if (savedUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = savedUrl;
    await db.close();
  }
});
