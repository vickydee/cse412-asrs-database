// Canonical YYYYMM values sort chronologically. Exclude missing/malformed months
// rather than letting them become the limits. Never infer dates from import time.
export const REPORT_DATE_BOUNDS_SQL = `SELECT min(event_yyyymm) AS "minMonth", max(event_yyyymm) AS "maxMonth"
  FROM asrs_erd.report
  WHERE event_yyyymm ~ '^[0-9]{4}(0[1-9]|1[0-2])$' AND left(event_yyyymm, 4) <> '0000'`;
