import { Client } from '@neondatabase/serverless';
import { validateReportDraft, type ReportDraft } from '../reportEditor.js';
import type { DatasetItem } from '../types.js';
import { REPORT_DATE_BOUNDS_SQL } from './reportDates.js';
import { reportMonthValidation } from '../reportDates.js';

export class ReportWriteError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

type WriteRequest = { action: 'create' | 'update' | 'delete'; acn?: string; fields?: unknown; revision?: unknown };

// All identifiers below are server-owned. Values always use query parameters.
const mappings = {
  report: {
    event_yyyymm: 'Time_Date', local_time_band: 'Time.1_Local Time Of Day',
    primary_problem: 'Assessments.1_Primary Problem', synopsis: 'Report 1.2_Synopsis',
  },
  event: { anomaly: 'Events_Anomaly', miss_distance: 'Events.1_Miss Distance', result: 'Events.5_Result' },
  place: { locale_reference: 'Place_Locale Reference', state_reference: 'Place.1_State Reference',
    altitude_agl_raw: 'Place.4_Altitude.AGL.Single Value', altitude_msl_raw: 'Place.5_Altitude.MSL.Single Value' },
  environment: { conditions: 'Environment_Flight Conditions', weather: 'Environment.1_Weather Elements / Visibility', light: 'Environment.3_Light' },
  aircraft: { operator: '.1_Aircraft Operator', make_model: '.2_Make Model Name', far_part: '.5_Operating Under FAR Part',
    flight_plan: '.6_Flight Plan', mission: '.7_Mission', nav_in_use: '.8_Nav In Use', flight_phase: '.9_Flight Phase', airspace: '.11_Airspace' },
};

export async function writeReport(request: WriteRequest): Promise<DatasetItem | null> {
  const { action } = request;
  if (action !== 'delete') {
    const error = validateReportDraft(request.fields);
    if (error) throw new ReportWriteError(400, error);
  }
  const fields = request.fields as ReportDraft | undefined;
  const acn = action === 'create' ? fields!.acn_num_ACN : request.acn!;
  if (!/^\d{1,32}$/.test(acn ?? '')) throw new ReportWriteError(400, 'Enter a valid report number.');
  if (action === 'update' && fields!.acn_num_ACN !== acn) throw new ReportWriteError(400, 'The report number cannot be changed.');
  if (action !== 'create' && (typeof request.revision !== 'string' || !/^[a-f0-9]{32}$/.test(request.revision))) {
    throw new ReportWriteError(400, 'Reopen the report before changing it.');
  }
  if (!process.env.DATABASE_URL) throw new ReportWriteError(503, 'DATABASE_URL is not configured on the server.');

  // A request owns its connection through COMMIT/ROLLBACK and closes it before returning.
  const client = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000 });
  let transactionStarted = false;
  try {
    await client.connect();
    await client.query('BEGIN');
    transactionStarted = true;
    await client.query("SET LOCAL statement_timeout = '15s'");
    if (action !== 'delete' && fields?.Time_Date) {
      const { rows: [bounds] } = await client.query(REPORT_DATE_BOUNDS_SQL);
      const error = reportMonthValidation(fields.Time_Date, bounds);
      if (error) throw new ReportWriteError(400, error);
    }
    let payload: Record<string, unknown>;
    let source: { source_split: string; source_row: string | null };
    if (action === 'create') {
      payload = { ...fields };
      source = { source_split: 'manual', source_row: null };
      await client.query(`INSERT INTO asrs.source_report (acn, source_split, payload) VALUES ($1, $2, $3::jsonb)`,
        [acn, source.source_split, JSON.stringify(payload)]);
    } else {
      const result = await client.query(`SELECT payload, source_split, source_row, md5(payload::text) AS revision
        FROM asrs.source_report WHERE acn = $1 FOR UPDATE`, [acn]);
      const original = result.rows[0];
      if (!original) throw new ReportWriteError(404, 'This report no longer exists.');
      if (original.revision !== request.revision) throw new ReportWriteError(409, 'This report changed since you opened it. Reopen it to load the latest version before saving or deleting.');
      source = original;
      if (action === 'delete') {
        // The schema cascades from report to events, aircraft, places, people,
        // components, narratives and factor links. Shared factor names remain.
        await client.query('DELETE FROM asrs_erd.report WHERE acn = $1', [acn]);
        await client.query('DELETE FROM asrs.source_report WHERE acn = $1', [acn]);
        await client.query('COMMIT');
        return null;
      }
      payload = { ...original.payload, ...fields };
      await client.query('UPDATE asrs.source_report SET payload = $2::jsonb WHERE acn = $1', [acn, JSON.stringify(payload)]);
    }

    const valuesFor = (mapping: Record<string, string>, prefix = '') => Object.values(mapping).map(key => {
      const value = payload[prefix + key];
      return value === '' || value == null ? null : String(value);
    });
    const reportValues = valuesFor(mappings.report);
    if (action === 'create') {
      await client.query(`INSERT INTO asrs_erd.report
        (acn, source_split, source_row, event_yyyymm, local_time_band, primary_problem, synopsis)
        VALUES ($1, $2, $3, $4, $5, $6, $7)`, [acn, source.source_split, source.source_row, ...reportValues]);
    } else {
      const result = await client.query(`UPDATE asrs_erd.report SET event_yyyymm=$2, local_time_band=$3,
        primary_problem=$4, synopsis=$5 WHERE acn=$1 RETURNING acn`, [acn, ...reportValues]);
      if (!result.rows.length) throw new ReportWriteError(409, 'The report copies are out of sync. Restore the missing report table row before editing.');
    }

    // Imported payloads describe one root event. Keep IDs and child events intact.
    const roots = await client.query(`SELECT event_id FROM asrs_erd.event WHERE acn=$1 AND parent_event_id IS NULL FOR UPDATE`, [acn]);
    if (roots.rows.length > 1) throw new ReportWriteError(409, 'This report has multiple root events. Edit its events directly in the database to avoid assigning details to the wrong event.');
    let eventId = roots.rows[0]?.event_id;
    if (eventId == null) {
      const result = await client.query(`INSERT INTO asrs_erd.event (acn, anomaly, miss_distance, result)
        VALUES ($1, $2, $3, $4) RETURNING event_id`, [acn, ...valuesFor(mappings.event)]);
      eventId = result.rows[0].event_id;
    } else {
      await client.query('UPDATE asrs_erd.event SET anomaly=$2, miss_distance=$3, result=$4 WHERE event_id=$1',
        [eventId, ...valuesFor(mappings.event)]);
    }

    for (const table of ['place', 'environment'] as const) {
      const columns = Object.keys(mappings[table]);
      await client.query(`INSERT INTO asrs_erd.${table} (event_id, ${columns.join(', ')})
        VALUES ($1, ${columns.map((_, i) => `$${i + 2}`).join(', ')}) ON CONFLICT (event_id)
        DO UPDATE SET ${columns.map(column => `${column}=EXCLUDED.${column}`).join(', ')}`,
      [eventId, ...valuesFor(mappings[table])]);
    }

    for (const slot of [1, 2]) {
      const values = valuesFor(mappings.aircraft, `Aircraft ${slot}`);
      // Preserve an existing aircraft row (and component foreign keys) even if
      // its editable fields are cleared. Do not create empty aircraft slots.
      if (values.some(value => value !== null)) {
        const columns = Object.keys(mappings.aircraft);
        await client.query(`INSERT INTO asrs_erd.aircraft (event_id, slot, ${columns.join(', ')})
          VALUES ($1, $2, ${columns.map((_, i) => `$${i + 3}`).join(', ')}) ON CONFLICT (event_id, slot)
          DO UPDATE SET ${columns.map(column => `${column}=EXCLUDED.${column}`).join(', ')}`, [eventId, slot, ...values]);
      } else {
        await client.query(`UPDATE asrs_erd.aircraft SET ${Object.keys(mappings.aircraft).map(column => `${column}=NULL`).join(', ')} WHERE event_id=$1 AND slot=$2`, [eventId, slot]);
      }
      const narrative = payload[`Report ${slot}_Narrative`] || null;
      const callback = payload[`Report ${slot}.1_Callback`] || null;
      if (narrative || callback) {
        await client.query(`INSERT INTO asrs_erd.report_narrative (acn, slot, narrative, callback) VALUES ($1,$2,$3,$4)
          ON CONFLICT (acn, slot) DO UPDATE SET narrative=EXCLUDED.narrative, callback=EXCLUDED.callback`, [acn, slot, narrative, callback]);
      } else {
        await client.query('DELETE FROM asrs_erd.report_narrative WHERE acn=$1 AND slot=$2', [acn, slot]);
      }
    }
    await client.query('DELETE FROM asrs_erd.event_anomaly WHERE event_id=$1', [eventId]);
    await client.query(`INSERT INTO asrs_erd.event_anomaly (event_id, position, anomaly)
      SELECT $1, position, btrim(value) FROM regexp_split_to_table($2, ';') WITH ORDINALITY AS parts(value, position)
      WHERE btrim(value) <> ''`, [eventId, payload.Events_Anomaly || '']);
    await client.query('DELETE FROM asrs_erd.report_contributing_factor WHERE acn=$1', [acn]);
    const factors = [...new Set(String(payload['Assessments_Contributing Factors / Situations'] || '').split(';').map(value => value.trim()).filter(Boolean))].sort();
    for (const factor of factors) {
      const result = await client.query(`INSERT INTO asrs_erd.contributing_factor (factor) VALUES ($1)
        ON CONFLICT (factor) DO UPDATE SET factor=EXCLUDED.factor RETURNING factor_id`, [factor]);
      await client.query('INSERT INTO asrs_erd.report_contributing_factor (acn, factor_id) VALUES ($1, $2)', [acn, result.rows[0].factor_id]);
    }
    const result = await client.query(`SELECT payload AS row, source_split AS split, source_row AS row_idx,
      md5(payload::text) AS revision FROM asrs.source_report WHERE acn=$1`, [acn]);
    await client.query('COMMIT');
    const record = result.rows[0];
    return { ...record, row_idx: record.row_idx == null ? null : Number(record.row_idx) } as DatasetItem;
  } catch (error) {
    if (transactionStarted) await client.query('ROLLBACK').catch(() => {});
    if (error instanceof ReportWriteError) throw error;
    const code = (error as { code?: string }).code;
    if (code === '23505') throw new ReportWriteError(409, 'That report number already exists. Open it to edit the existing report.');
    if (code === '23503' || code === '23514' || code === '23502') throw new ReportWriteError(409, 'The change conflicts with a database relationship or required field. No changes were saved.');
    if (code === '42501') throw new ReportWriteError(503, 'The database role needs write access to the report tables and their sequences.');
    throw error;
  } finally { await client.end().catch(() => {}); }
}
