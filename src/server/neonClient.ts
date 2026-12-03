import { neon } from '@neondatabase/serverless';
import type { ASRSRow, DatasetMetadata, QueryResult } from '../types.js';

export const DATASET = 'elihoole/asrs-aviation-reports';
export const DATASET_CONFIG = 'default';
export const DEFAULT_SCOPE = 'all';
const SPLITS = ['train', 'validation', 'test'];

export class InvalidQuery extends Error {}

function database() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not configured on the server.');
  return neon(url);
}

function selectedSplits(scope: string) {
  if (scope === 'all') return SPLITS;
  if (SPLITS.includes(scope)) return [scope];
  throw new InvalidQuery('Scope must be all, train, validation, or test.');
}

const FILTER_FIELDS = {
  state: ['Place.1_State Reference'],
  flightConditions: ['Environment_Flight Conditions'],
  aircraftModel: ['Aircraft 1.2_Make Model Name', 'Aircraft 2.2_Make Model Name'],
  flightPhase: ['Aircraft 1.9_Flight Phase', 'Aircraft 2.9_Flight Phase'],
  month: ['Time_Date'],
  primaryProblem: ['Assessments.1_Primary Problem'],
};
export const FILTER_NAMES = Object.keys(FILTER_FIELDS) as Array<keyof typeof FILTER_FIELDS>;
export type ReportFilters = Partial<Record<keyof typeof FILTER_FIELDS, string>>;

// The old explorer sent quoted equality clauses. Parse those into data parameters.
const LEGACY_FIELDS = new Set([
  ...Object.values(FILTER_FIELDS).flat(), 'acn_num_ACN', 'Place_Locale Reference',
  'Environment.1_Weather Elements / Visibility', 'Environment.3_Light',
  'Aircraft 1.5_Operating Under FAR Part', 'Events_Anomaly', 'Events.5_Result',
  'Assessments_Contributing Factors / Situations', 'Person 1.7_Human Factors',
  'Report 1_Narrative', 'Report 2_Narrative', 'Report 1.1_Callback',
  'Report 2.1_Callback', 'Report 1.2_Synopsis', 'Time.1_Local Time Of Day',
]);

const FILTER_SQL: Record<keyof ReportFilters, string> = {
  state: 'EXISTS (SELECT 1 FROM asrs_erd.event e JOIN asrs_erd.place p USING (event_id) WHERE e.acn = r.acn AND lower(p.state_reference) = lower({value}))',
  flightConditions: 'EXISTS (SELECT 1 FROM asrs_erd.event e JOIN asrs_erd.environment n USING (event_id) WHERE e.acn = r.acn AND lower(n.conditions) = lower({value}))',
  aircraftModel: 'EXISTS (SELECT 1 FROM asrs_erd.event e JOIN asrs_erd.aircraft a USING (event_id) WHERE e.acn = r.acn AND lower(a.make_model) = lower({value}))',
  flightPhase: 'EXISTS (SELECT 1 FROM asrs_erd.event e JOIN asrs_erd.aircraft a USING (event_id) WHERE e.acn = r.acn AND lower(a.flight_phase) = lower({value}))',
  month: 'r.event_yyyymm = {value}',
  primaryProblem: 'lower(r.primary_problem) = lower({value})',
};

type Match = { field: string; value: string } | { filter: keyof ReportFilters; value: string };

function legacyMatches(input: string): Match[] {
  const matches: Match[] = [];
  const clause = /^"([^"]+)"\s*=\s*'((?:[^']|'')*)'\s*(?:(AND)\s+|$)/i;
  let rest = input.trim();
  while (rest) {
    const match = clause.exec(rest);
    if (!match || !LEGACY_FIELDS.has(match[1]) || matches.length >= 12) {
      throw new InvalidQuery('Use named filters or quoted equality clauses joined by AND.');
    }
    matches.push({ field: match[1], value: match[2].replaceAll("''", "'") });
    rest = rest.slice(match[0].length);
    if (Boolean(match[3]) !== Boolean(rest)) {
      throw new InvalidQuery('Expected another equality clause after AND.');
    }
  }
  return matches;
}

type QueryOptions = {
  type: QueryResult['queryType'];
  param: string;
  scope: string;
  limit?: number;
  offset?: number;
  matches?: Match[];
};

async function queryReports(options: QueryOptions): Promise<QueryResult> {
  const { type, param, scope, matches = [] } = options;
  const splits = selectedSplits(scope);
  const limit = Number.isSafeInteger(options.limit) ? Math.max(1, Math.min(options.limit!, 100)) : 10;
  const offset = Number.isSafeInteger(options.offset) ? Math.max(0, options.offset!) : 0;
  const sql = database();
  const args: unknown[] = [splits];
  const clauses = ['r.source_split = ANY($1::text[])'];
  for (const match of matches) {
    if ('filter' in match) {
      args.push(match.value);
      clauses.push(FILTER_SQL[match.filter].replace('{value}', `$${args.length}`));
    } else {
      args.push(match.field, match.value);
      clauses.push(`lower(s.payload ->> $${args.length - 1}::text) = lower($${args.length})`);
    }
  }
  if (type === 'acn') {
    args.push(param);
    clauses.push(`r.acn = $${args.length}`);
  }
  if (type === 'search') {
    args.push(param);
    clauses.push(`to_tsvector('english', concat_ws(' ',
      r.synopsis, s.payload ->> 'Report 1_Narrative', s.payload ->> 'Report 2_Narrative',
      s.payload ->> 'Events_Anomaly', s.payload ->> 'Aircraft 1.2_Make Model Name',
      s.payload ->> 'Aircraft 2.2_Make Model Name', s.payload ->> 'Place_Locale Reference'))
      @@ websearch_to_tsquery('english', $${args.length})`);
  }

  // Interpolate only server-owned SQL fragments and parameter positions.
  const needsPayload = type === 'search' || matches.some((match) => 'field' in match);
  const [result] = await sql.query(`
    WITH matched AS MATERIALIZED (
      SELECT r.acn, r.source_split AS split, r.source_row AS row_idx
      FROM asrs_erd.report r ${needsPayload ? 'JOIN asrs.source_report s USING (acn)' : ''}
      WHERE ${clauses.join(' AND ')}
    ), page AS (
      SELECT acn, split, row_idx, array_position($1::text[], split) AS split_order
      FROM matched
      ORDER BY split_order, row_idx, acn
      LIMIT $${args.length + 1} OFFSET $${args.length + 2}
    )
    SELECT
      (SELECT jsonb_object_agg(split, total)
        FROM (SELECT split, count(*) AS total FROM matched GROUP BY split) counts) AS totals,
      (SELECT jsonb_agg(jsonb_build_object('split', p.split, 'row_idx', p.row_idx, 'row', s.payload)
        ORDER BY p.split_order, p.row_idx, p.acn)
        FROM page p JOIN asrs.source_report s USING (acn)) AS records
  `, [...args, limit, offset]);
  const records = (result.records ?? []) as { split: string; row_idx: number; row: ASRSRow }[];
  const totals = (result.totals ?? {}) as Record<string, number>;
  const perSplitResults: QueryResult['perSplitResults'] = {};
  let totalFound = 0;
  for (const split of splits) {
    const totalRows = totals[split] ?? 0;
    perSplitResults[split] = {
      split, offset: Math.max(0, offset - totalFound), limit, totalRows,
      count: records.filter((record) => record.split === split).length,
    };
    totalFound += totalRows;
  }
  return {
    records, totalFound, perSplitResults, partial: false, scope,
    hasMore: offset + records.length < totalFound, queryType: type, queryParam: param,
  };
}

export function searchRecords(query: string, limit = 10, offset = 0, scope = DEFAULT_SCOPE) {
  const param = query.trim();
  if (!param || param.length > 500) throw new InvalidQuery('Search must contain 1 to 500 characters.');
  return queryReports({ type: 'search', param, scope, limit, offset });
}

export function filterRecords(filters: ReportFilters | string, limit = 10, offset = 0, scope = DEFAULT_SCOPE) {
  const matches = typeof filters === 'string' ? legacyMatches(filters) : FILTER_NAMES.flatMap((key) => {
    const value = filters[key]?.trim();
    return value ? [{ filter: key, value }] : [];
  });
  if (!matches.length || matches.some(({ value }) => value.length > 500)) {
    throw new InvalidQuery('Provide at least one filter with a value up to 500 characters.');
  }
  return queryReports({ type: 'filter', param: typeof filters === 'string' ? filters : JSON.stringify(filters),
    scope, limit, offset, matches });
}

export function getRows(limit = 10, offset = 0, scope = DEFAULT_SCOPE) {
  return queryReports({ type: 'rows', param: String(offset), scope, limit, offset });
}

export function getReportByACN(acn: string, scope = DEFAULT_SCOPE) {
  if (!/^\d{1,32}$/.test(acn)) throw new InvalidQuery('ACN must be a valid digit string.');
  return queryReports({ type: 'acn', param: acn, scope, limit: 1 });
}

export async function getDatasetMetadata(): Promise<DatasetMetadata> {
  const sql = database();
  const rows = await sql`SELECT source_split AS split, count(*) AS total
    FROM asrs_erd.report GROUP BY source_split`;
  const splits = SPLITS.filter((split) => rows.some((row) => row.split === split));
  const splitSizes = Object.fromEntries(rows.map((row) => [
    row.split, { num_rows: Number(row.total), num_bytes: 0 },
  ]));
  return {
    dataset: DATASET, config: DATASET_CONFIG, splits, splitSizes,
    isValid: { preview: true, viewer: true, search: true, filter: true, statistics: true },
    totalRows: rows.reduce((total, row) => total + Number(row.total), 0),
    status: 'ready', lastChecked: new Date().toISOString(),
  };
}

export async function countReportsByPrimaryProblem(state?: string, month?: string, scope = DEFAULT_SCOPE, limit = 10) {
  const splits = selectedSplits(scope);
  if (state && !/^[a-z]{2}$/i.test(state)) throw new InvalidQuery('State must be a two-letter code.');
  if (month && !/^\d{4}(0[1-9]|1[0-2])$/.test(month)) throw new InvalidQuery('Month must be YYYYMM.');
  const sql = database();
  const maxRows = Number.isSafeInteger(limit) ? Math.max(1, Math.min(limit, 100)) : 10;
  const rows = await sql`
    SELECT r.primary_problem, count(*) AS report_count
    FROM asrs_erd.report r
    WHERE r.source_split = ANY(${splits}::text[])
      AND r.primary_problem IS NOT NULL
      AND (${month || null}::text IS NULL OR r.event_yyyymm = ${month || null})
      AND (${state || null}::text IS NULL OR EXISTS (
        SELECT 1 FROM asrs_erd.event e JOIN asrs_erd.place p USING (event_id)
        WHERE e.acn = r.acn AND p.state_reference = upper(${state || null})
      ))
    GROUP BY r.primary_problem
    ORDER BY report_count DESC, r.primary_problem
    LIMIT ${maxRows}`;
  return rows.map((row) => ({ primaryProblem: row.primary_problem, reportCount: Number(row.report_count) }));
}
