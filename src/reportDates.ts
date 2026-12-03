import { formatTimeDate } from './utils/formatters.js';

export interface ReportDateBounds {
  minMonth: string | null;
  maxMonth: string | null;
}

export function isReportMonth(month: string): boolean {
  return /^(?!0000)\d{4}(0[1-9]|1[0-2])$/.test(month);
}

export function monthInputValue(month?: string | null): string | undefined {
  return month ? `${month.slice(0, 4)}-${month.slice(4)}` : undefined;
}

export function dateRangeLabel(bounds: ReportDateBounds): string {
  return bounds.minMonth && bounds.maxMonth
    ? `${formatTimeDate(bounds.minMonth)} through ${formatTimeDate(bounds.maxMonth)}`
    : 'No dated reports are available yet.';
}

export function reportMonthValidation(month: string | undefined, bounds?: ReportDateBounds): string | undefined {
  if (!month) return;
  if (!isReportMonth(month)) return 'Choose a valid month and year.';
  if (bounds?.minMonth && bounds.maxMonth && (month < bounds.minMonth || month > bounds.maxMonth)) {
    return `Choose an event month from ${dateRangeLabel(bounds)} (inclusive).`;
  }
}
