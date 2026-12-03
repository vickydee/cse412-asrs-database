export const FILTER_NAMES = [
  'acnFrom', 'acnTo', 'month', 'monthFrom', 'monthTo', 'primaryProblem',
  'state', 'location', 'anomaly', 'eventResult', 'flightConditions', 'weather', 'light',
  'aircraftModel', 'flightPhase', 'narrative', 'callback',
] as const;
export type FilterName = typeof FILTER_NAMES[number];
export type ReportFilters = Partial<Record<FilterName, string>>;
export type FilterOptions = Partial<Record<FilterName, string[]>>;

export function filterValidationMessage(filters: ReportFilters): string | undefined {
  const entries = Object.entries(filters).filter(([, value]) => typeof value === 'string' ? value.trim() : value != null);
  if (!entries.length) return 'Add at least one filter, or use Browse Reports to see all reports.';
  if (entries.some(([, value]) => typeof value !== 'string' || value.length > 500)) {
    return 'Each filter must contain no more than 500 characters.';
  }
  for (const key of ['acnFrom', 'acnTo'] as const) {
    if (filters[key] && !/^\d{1,32}$/.test(filters[key]!)) return 'Report numbers must contain digits only (up to 32 digits).';
  }
  if (filters.acnFrom && filters.acnTo && BigInt(filters.acnFrom) > BigInt(filters.acnTo)) {
    return 'The starting report number must be less than or equal to the ending report number.';
  }
  for (const key of ['month', 'monthFrom', 'monthTo'] as const) {
    if (filters[key] && !/^\d{4}(0[1-9]|1[0-2])$/.test(filters[key]!)) return 'Choose a valid month and year.';
  }
  if (filters.monthFrom && filters.monthTo && filters.monthFrom > filters.monthTo) {
    return 'The starting month must be before or equal to the ending month.';
  }
  if (filters.state && !/^[a-z]{2}$/i.test(filters.state)) return 'Use a two-letter state code, such as AZ.';
}

export function serializeFilters(filters: ReportFilters): string {
  return new URLSearchParams(FILTER_NAMES.flatMap((key) => {
    const value = filters[key]?.trim();
    return value ? [[key, value]] : [];
  })).toString();
}

export function parseFilters(value: string): ReportFilters {
  const params = new URLSearchParams(value);
  return Object.fromEntries(FILTER_NAMES.flatMap((key) => params.get(key) ? [[key, params.get(key)!]] : []));
}
