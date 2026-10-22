import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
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

test('chat accepts POST JSON and rejects empty messages before calling Gemini', async () => {
  const response = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: ' ' }),
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Message content is required.' });
});

test('record endpoint forwards query parameters and returns upstream data', async () => {
  const originalFetch = globalThis.fetch;
  let upstreamUrl: URL | undefined;
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    if (url.hostname !== 'datasets-server.huggingface.co') return originalFetch(input, init);
    upstreamUrl = url;
    return new Response(JSON.stringify({
      rows: [{ row_idx: 7, row: { acn_num_ACN: '12345' }, truncated_cells: [] }],
      num_rows_total: 20,
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  try {
    const response = await fetch(`${baseUrl}/api/records/rows?limit=1&offset=7&scope=train`);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.records[0].row.acn_num_ACN, '12345');
    assert.equal(body.records[0].split, 'train');
    assert.equal(upstreamUrl?.pathname, '/rows');
    assert.equal(upstreamUrl?.searchParams.get('length'), '1');
    assert.equal(upstreamUrl?.searchParams.get('offset'), '7');
    assert.equal(upstreamUrl?.searchParams.get('split'), 'train');
  } finally {
    globalThis.fetch = originalFetch;
  }
});
