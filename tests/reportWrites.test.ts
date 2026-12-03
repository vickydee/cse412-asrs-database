import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import { Client, neonConfig } from '@neondatabase/serverless';
import { PGlite } from '@electric-sql/pglite';
import app from '../api/index.js';
import { reportDraft } from '../src/reportEditor.js';

test('public report CRUD uses the supplied schema and atomic transactions', async t => {
  const db = new PGlite();
  await db.exec(await readFile(new URL('./fixtures/asrs-schema.sql', import.meta.url), 'utf8'));
  const server = createServer(app);
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const savedUrl = process.env.DATABASE_URL;
  const savedFetch = neonConfig.fetchFunction;
  process.env.DATABASE_URL = 'postgresql://test:test@db.example.invalid/asrs';
  // Replace the wire transport only: all application SQL executes in PostgreSQL.
  t.mock.method(Client.prototype, 'connect', async () => {});
  t.mock.method(Client.prototype, 'end', async () => {});
  t.mock.method(Client.prototype, 'query', async (query: string, values?: unknown[]) => db.query(query, values));
  neonConfig.fetchFunction = async (_url: RequestInfo | URL, init?: RequestInit) => {
    const { query, params } = JSON.parse(String(init?.body));
    const result = await db.query(query, params, { rowMode: 'array' });
    return Response.json({ fields: result.fields, rows: (result.rows as unknown[][]).map(row => row.map(value =>
      value === null ? null : typeof value === 'object' ? JSON.stringify(value) : String(value))) });
  };
  async function request(method: string, path: string, body: unknown, status = 200) {
    const response = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await response.json();
    assert.equal(response.status, status, JSON.stringify(data));
    return data;
  }
  const scalar = async (sql: string, args: unknown[] = []) => (await db.query<Record<string, any>>(sql, args)).rows[0];
  const fields = { ...reportDraft(), acn_num_ACN: '987654321', Time_Date: '202611',
    'Report 1.2_Synopsis': 'Initial synopsis', 'Report 1_Narrative': 'First account', 'Report 1.1_Callback': 'Follow-up',
    'Report 2_Narrative': 'Second account', 'Place.1_State Reference': 'AZ', 'Place_Locale Reference': 'PHX',
    'Environment_Flight Conditions': 'IMC', 'Environment.1_Weather Elements / Visibility': 'Fog',
    'Aircraft 1.2_Make Model Name': 'B737-700', 'Aircraft 1.9_Flight Phase': 'Descent',
    Events_Anomaly: 'Altitude Deviation; Runway Incursion',
    'Assessments_Contributing Factors / Situations': 'Weather; Human Factors; Weather',
  };
  const path = `/api/records/acn/${fields.acn_num_ACN}`;
  let record: any;
  let eventId: any;
  try {
    await t.test('an empty database has no invented date limits', async () => {
      assert.deepEqual(await (await fetch(base + '/api/records/date-bounds')).json(), { minMonth: null, maxMonth: null });
    });
    await t.test('create populates related tables and is immediately readable and filterable', async () => {
      ({ record } = await request('POST', '/api/records', { fields }, 201));
      assert.match(record.revision, /^[a-f0-9]{32}$/);
      assert.equal(record.split, 'manual');
      assert.equal(record.row_idx, null);
      eventId = (await scalar('SELECT event_id FROM asrs_erd.event WHERE acn=$1', [fields.acn_num_ACN])).event_id;
      assert.equal((await scalar('SELECT count(*)::int AS n FROM asrs_erd.aircraft')).n, 1);
      assert.equal((await scalar('SELECT count(*)::int AS n FROM asrs_erd.report_narrative')).n, 2);
      assert.equal((await scalar('SELECT count(*)::int AS n FROM asrs_erd.event_anomaly')).n, 2);
      assert.equal((await scalar('SELECT count(*)::int AS n FROM asrs_erd.report_contributing_factor')).n, 2);
      assert.equal((await scalar('SELECT state_reference FROM asrs_erd.place')).state_reference, 'AZ');
      assert.equal((await (await fetch(base + path)).json()).records[0].row.acn_num_ACN, fields.acn_num_ACN);
      const filtered = await (await fetch(base + '/api/records/filter?state=AZ&flightConditions=IMC&aircraftModel=B737-700&flightPhase=Descent')).json();
      assert.equal(filtered.totalFound, 1);
      assert.equal((await (await fetch(base + '/api/dataset/info')).json()).totalRows, 1);
    });
    await t.test('duplicates, invalid values, unknown fields and changed ACNs are rejected', async () => {
      await request('POST', '/api/records', { fields }, 409);
      for (const invalid of [{ ...fields, Time_Date: '202613' }, { ...fields, acn_num_ACN: "1'; DELETE FROM asrs_erd.report;--" },
        { ...fields, source_split: 'train' }, { ...fields, 'Place.1_State Reference': 'Arizona' }, { ...fields, Events_Anomaly: {} }]) {
        await request('POST', '/api/records', { fields: invalid }, 400);
      }
      await request('PATCH', path, { fields: { ...fields, acn_num_ACN: '3' }, revision: record.revision }, 400);
      await request('PATCH', path, { fields }, 400);
      await request('DELETE', path, {}, 400);
      await request('DELETE', '/api/records/acn/999', { revision: record.revision }, 404);
      assert.equal((await scalar('SELECT count(*)::int AS n FROM asrs.source_report')).n, 1);
    });
    await t.test('create and edit accept dates beyond existing coverage and update filter limits', async () => {
      assert.deepEqual(await (await fetch(base + '/api/records/date-bounds')).json(), { minMonth: '202611', maxMonth: '202611' });
      for (const month of ['000001', '202613']) {
        await request('POST', '/api/records', { fields: { ...fields, acn_num_ACN: '777', Time_Date: month } }, 400);
        await request('PATCH', path, { fields: { ...fields, Time_Date: month }, revision: record.revision }, 400);
      }
      assert.equal((await scalar('SELECT md5(payload::text) AS revision FROM asrs.source_report')).revision, record.revision);
      const older = await request('POST', '/api/records', { fields: { ...fields, acn_num_ACN: '777', Time_Date: '202510' } }, 201);
      const newer = await request('POST', '/api/records', { fields: { ...fields, acn_num_ACN: '778', Time_Date: '202712' } }, 201);
      assert.deepEqual(await (await fetch(base + '/api/records/date-bounds')).json(), { minMonth: '202510', maxMonth: '202712' });
      for (const [month, expected] of [
        ['202401', { minMonth: '202401', maxMonth: '202712' }],
        ['202812', { minMonth: '202510', maxMonth: '202812' }],
      ] as const) {
        ({ record } = await request('PATCH', path, { fields: { ...fields, Time_Date: month }, revision: record.revision }));
        assert.equal(record.row.Time_Date, month);
        assert.deepEqual(await (await fetch(base + '/api/records/date-bounds')).json(), expected);
        const filtered = await (await fetch(base + `/api/records/filter?month=${month}`)).json();
        assert.equal(filtered.records[0].row.acn_num_ACN, fields.acn_num_ACN);
      }
      ({ record } = await request('PATCH', path, { fields, revision: record.revision }));
      await request('DELETE', '/api/records/acn/777', { revision: older.record.revision });
      await request('DELETE', '/api/records/acn/778', { revision: newer.record.revision });
      assert.deepEqual(await (await fetch(base + '/api/records/date-bounds')).json(), { minMonth: '202611', maxMonth: '202611' });
    });
    await t.test('update keeps IDs, components, people, unknown payload fields and child events', async () => {
      // Model an imported report, whose provenance must survive editing.
      await db.query("UPDATE asrs.source_report SET source_split='train', source_row=0");
      await db.query("UPDATE asrs_erd.report SET source_split='train', source_row=0");
      await db.query(`INSERT INTO asrs_erd.component (event_id, aircraft_slot, name) VALUES ($1,1,'Engine')`, [eventId]);
      await db.query(`INSERT INTO asrs_erd.person (event_id,slot,function) VALUES ($1,1,'Pilot')`, [eventId]);
      await db.query(`INSERT INTO asrs_erd.event (acn,parent_event_id,anomaly) VALUES ($1,$2,'Child event')`, [fields.acn_num_ACN, eventId]);
      await db.query(`UPDATE asrs.source_report SET payload=payload || '{"unmapped_original_field":"preserved"}'::jsonb`);
      record = (await (await fetch(base + path)).json()).records[0];
      const oldRevision = record.revision;
      const updated = { ...fields, 'Report 1.2_Synopsis': "Updated ' synopsis; --", 'Report 2_Narrative': '',
        'Aircraft 1.2_Make Model Name': 'A320', 'Aircraft 1.9_Flight Phase': 'Cruise',
        'Place.1_State Reference': 'CA', Events_Anomaly: 'Other', 'Assessments_Contributing Factors / Situations': 'Human Factors' };
      ({ record } = await request('PATCH', path, { fields: updated, revision: oldRevision }));
      assert.notEqual(record.revision, oldRevision);
      assert.equal(record.split, 'train');
      assert.equal(record.row_idx, 0);
      assert.equal(record.row.unmapped_original_field, 'preserved');
      assert.equal((await scalar('SELECT synopsis FROM asrs_erd.report')).synopsis, updated['Report 1.2_Synopsis']);
      assert.equal((await scalar('SELECT event_id FROM asrs_erd.component')).event_id, eventId);
      assert.equal((await scalar('SELECT function FROM asrs_erd.person')).function, 'Pilot');
      assert.equal((await scalar('SELECT count(*)::int AS n FROM asrs_erd.event')).n, 2);
      assert.equal((await scalar('SELECT count(*)::int AS n FROM asrs_erd.report_narrative')).n, 1);
      assert.equal((await scalar('SELECT count(*)::int AS n FROM asrs_erd.report_contributing_factor')).n, 1);
      assert.equal((await scalar('SELECT make_model FROM asrs_erd.aircraft')).make_model, 'A320');
      await request('PATCH', path, { fields, revision: oldRevision }, 409);
      await request('DELETE', path, { revision: oldRevision }, 409);
      // Clearing aircraft details must not break component foreign keys.
      ({ record } = await request('PATCH', path, { fields: { ...updated, 'Aircraft 1.2_Make Model Name': '', 'Aircraft 1.9_Flight Phase': '' }, revision: record.revision }));
      assert.equal((await scalar('SELECT make_model FROM asrs_erd.aircraft')).make_model, null);
      assert.equal((await scalar('SELECT count(*)::int AS n FROM asrs_erd.component')).n, 1);
    });
    await t.test('a downstream failure rolls back both copies and returns no private SQL errors', async () => {
      await db.exec(`CREATE FUNCTION reject_test_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'private-test-detail'; END $$;
        CREATE TRIGGER reject_test_write BEFORE UPDATE ON asrs_erd.environment FOR EACH ROW EXECUTE FUNCTION reject_test_write();`);
      const before = JSON.stringify((await db.query('SELECT payload FROM asrs.source_report')).rows);
      const body = await request('PATCH', path, { fields, revision: record.revision }, 500);
      assert.ok(!JSON.stringify(body).includes('private-test-detail'));
      assert.equal(JSON.stringify((await db.query('SELECT payload FROM asrs.source_report')).rows), before);
      assert.equal((await scalar('SELECT synopsis FROM asrs_erd.report')).synopsis, record.row['Report 1.2_Synopsis']);
      await db.exec('DROP TRIGGER reject_test_write ON asrs_erd.environment');
      // Also exercise rollback on insert after source_report/report have been written.
      await db.exec(`CREATE TRIGGER reject_test_write BEFORE INSERT ON asrs_erd.environment FOR EACH ROW EXECUTE FUNCTION reject_test_write();`);
      await request('POST', '/api/records', { fields: { ...fields, acn_num_ACN: '888' } }, 500);
      assert.equal((await scalar("SELECT count(*)::int AS n FROM asrs.source_report WHERE acn='888'")).n, 0);
      assert.equal((await scalar("SELECT count(*)::int AS n FROM asrs_erd.report WHERE acn='888'")).n, 0);
      await db.exec('DROP TRIGGER reject_test_write ON asrs_erd.environment');
    });
    await t.test('ambiguous root events cannot be overwritten through a single-event form', async () => {
      await db.query(`INSERT INTO asrs_erd.event (acn,anomaly) VALUES ($1,'Separate root')`, [fields.acn_num_ACN]);
      await request('PATCH', path, { fields, revision: record.revision }, 409);
      assert.equal((await scalar('SELECT md5(payload::text) AS revision FROM asrs.source_report')).revision, record.revision);
    });
    await t.test('delete rolls back on failure, then removes both copies and all dependent rows', async () => {
      await db.exec(`CREATE TRIGGER reject_test_write BEFORE DELETE ON asrs.source_report FOR EACH ROW EXECUTE FUNCTION reject_test_write();`);
      await request('DELETE', path, { revision: record.revision }, 500);
      assert.equal((await scalar('SELECT count(*)::int AS n FROM asrs_erd.report')).n, 1);
      await db.exec('DROP TRIGGER reject_test_write ON asrs.source_report');
      await request('DELETE', path, { revision: record.revision });
      for (const table of ['asrs.source_report', ...['report', 'event', 'aircraft', 'person', 'component', 'place', 'environment', 'event_anomaly', 'report_narrative', 'report_contributing_factor'].map(name => `asrs_erd.${name}`)]) {
        assert.equal((await scalar(`SELECT count(*)::int AS n FROM ${table}`)).n, 0, table);
      }
      assert.ok((await scalar('SELECT count(*)::int AS n FROM asrs_erd.contributing_factor')).n > 0);
      assert.equal((await (await fetch(base + path)).json()).records.length, 0);
      assert.deepEqual(await (await fetch(base + '/api/records/date-bounds')).json(), { minMonth: null, maxMonth: null });
      await request('DELETE', path, { revision: record.revision }, 404);
    });
  } finally {
    neonConfig.fetchFunction = savedFetch;
    if (savedUrl === undefined) delete process.env.DATABASE_URL; else process.env.DATABASE_URL = savedUrl;
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    await db.close();
  }
});
