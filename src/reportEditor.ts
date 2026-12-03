import type { ASRSRow } from './types.js';
import { reportMonthValidation, type ReportDateBounds } from './reportDates.js';

export const REPORT_SECTIONS = [
  { title: 'Report', fields: [
    ['Time_Date', 'Event month', 'month'],
    ['Time.1_Local Time Of Day', 'Local time of day'],
    ['Assessments.1_Primary Problem', 'Primary problem'],
    ['Assessments_Contributing Factors / Situations', 'Contributing factors'],
    ['Report 1.2_Synopsis', 'Synopsis', 'textarea'],
  ] },
  { title: 'Event', fields: [
    ['Events_Anomaly', 'Anomaly'], ['Events.1_Miss Distance', 'Miss distance'],
    ['Events.5_Result', 'Outcome'],
  ] },
  { title: 'Place', fields: [
    ['Place_Locale Reference', 'Airport or location'], ['Place.1_State Reference', 'State code'],
    ['Place.4_Altitude.AGL.Single Value', 'Altitude above ground'],
    ['Place.5_Altitude.MSL.Single Value', 'Altitude above sea level'],
  ] },
  { title: 'Environment', fields: [
    ['Environment_Flight Conditions', 'Flight conditions (IMC / VMC)'],
    ['Environment.1_Weather Elements / Visibility', 'Weather and visibility'],
    ['Environment.3_Light', 'Lighting'],
  ] },
  ...[1, 2].map(slot => ({ title: `Aircraft ${slot}`, fields: [
    [`Aircraft ${slot}.1_Aircraft Operator`, 'Operator'],
    [`Aircraft ${slot}.2_Make Model Name`, 'Make and model'],
    [`Aircraft ${slot}.5_Operating Under FAR Part`, 'FAR part'],
    [`Aircraft ${slot}.6_Flight Plan`, 'Flight plan'],
    [`Aircraft ${slot}.7_Mission`, 'Mission'],
    [`Aircraft ${slot}.8_Nav In Use`, 'Navigation in use'],
    [`Aircraft ${slot}.9_Flight Phase`, 'Flight phase'],
    [`Aircraft ${slot}.11_Airspace`, 'Airspace'],
  ] })),
  ...[1, 2].map(slot => ({ title: `Reporter ${slot}`, fields: [
    [`Report ${slot}_Narrative`, 'Narrative', 'textarea'],
    [`Report ${slot}.1_Callback`, 'Callback notes', 'textarea'],
  ] })),
];

export const EDITABLE_FIELDS = REPORT_SECTIONS.flatMap(section => section.fields.map(([key]) => key));
export type ReportDraft = Record<string, string>;

export function reportDraft(row?: ASRSRow): ReportDraft {
  return Object.fromEntries(['acn_num_ACN', ...EDITABLE_FIELDS].map(key => [key, String(row?.[key] ?? '')]));
}

export function validateReportDraft(value: unknown, bounds?: ReportDateBounds): string | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'Enter the report fields.';
  const fields = value as Record<string, unknown>;
  if (Object.keys(fields).some(key => key !== 'acn_num_ACN' && !EDITABLE_FIELDS.includes(key))) return 'The report contains an unsupported field.';
  if (Object.values(fields).some(v => typeof v !== 'string' || v.length > 100000)) return 'Each field must be text with at most 100,000 characters.';
  if (!/^\d{1,32}$/.test(String(fields.acn_num_ACN ?? ''))) return 'Enter a report number containing 1 to 32 digits.';
  const monthError = reportMonthValidation(fields.Time_Date as string | undefined, bounds);
  if (monthError) return monthError;
  if (fields['Place.1_State Reference'] && !/^[a-z]{2}$/i.test(String(fields['Place.1_State Reference']))) return 'Use a two-letter state code, such as AZ.';
}
