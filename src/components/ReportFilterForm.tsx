import React, { useEffect, useState } from 'react';
import { FILTER_NAMES, filterValidationMessage, type FilterName, type FilterOptions, type ReportFilters } from '../reportFilters.js';
import { dateRangeLabel, isReportMonth, monthInputValue } from '../reportDates.js';
import { useReportDateBounds } from './useReportDateBounds.js';

const groups: Array<{ title: string; help: string; fields: Array<{
  name: FilterName; label: string; placeholder?: string; kind?: 'month' | 'number'; suggestions?: boolean;
}> }> = [
  { title: 'Reports', help: 'Number and month ranges include both ends. Leave either end blank for an open range.', fields: [
    { name: 'acnFrom', label: 'Report number from', placeholder: '1570000', kind: 'number' },
    { name: 'acnTo', label: 'Report number to', placeholder: '1580000', kind: 'number' },
    { name: 'monthFrom', label: 'Event month from', kind: 'month' },
    { name: 'monthTo', label: 'Event month to', kind: 'month' },
    { name: 'primaryProblem', label: 'Primary problem', placeholder: 'e.g. Human Factors', suggestions: true },
  ] },
  { title: 'Events', help: 'Find words or phrases in the recorded event descriptions.', fields: [
    { name: 'anomaly', label: 'Event / anomaly contains', placeholder: 'e.g. Runway Incursion' },
    { name: 'eventResult', label: 'Outcome contains', placeholder: 'e.g. Landed' },
  ] },
  { title: 'Places', help: 'Choose a state code or enter part of an airport or location name.', fields: [
    { name: 'state', label: 'State code', placeholder: 'e.g. AZ', suggestions: true },
    { name: 'location', label: 'Location contains', placeholder: 'e.g. SNA' },
  ] },
  { title: 'Environment', help: 'IMC means instrument meteorological conditions; VMC means visual meteorological conditions.', fields: [
    { name: 'flightConditions', label: 'Flight conditions', placeholder: 'e.g. IMC', suggestions: true },
    { name: 'weather', label: 'Weather / visibility contains', placeholder: 'e.g. Fog' },
    { name: 'light', label: 'Lighting contains', placeholder: 'e.g. Night' },
  ] },
  { title: 'Aircraft', help: 'Model and flight phase must describe the same aircraft.', fields: [
    { name: 'aircraftModel', label: 'Aircraft model', placeholder: 'e.g. B737-700', suggestions: true },
    { name: 'flightPhase', label: 'Flight phase', placeholder: 'e.g. Descent', suggestions: true },
  ] },
  { title: 'Narratives', help: 'Search for a phrase in the reporter account or follow-up. Both fields must match the same account.', fields: [
    { name: 'narrative', label: 'Narrative contains', placeholder: 'e.g. altitude restriction' },
    { name: 'callback', label: 'Callback contains', placeholder: 'e.g. clarified' },
  ] },
];

export function ReportFilterForm({ filters, onChange, onSubmit, loading, dataVersion = 0 }: {
  filters: ReportFilters; onChange: (filters: ReportFilters) => void; onSubmit: () => void; loading: boolean; dataVersion?: number;
}) {
  const dates = useReportDateBounds(dataVersion);
  const [options, setOptions] = useState<FilterOptions>({});
  const [suggestionError, setSuggestionError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/records/filter-options', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Unavailable');
        const values = await response.json();
        if (!controller.signal.aborted) setOptions(values);
      }).catch(() => { if (!controller.signal.aborted) setSuggestionError(true); });
    return () => controller.abort();
  }, []);

  const active = FILTER_NAMES.filter((name) => filters[name]?.trim()).length;
  const usesDate = Boolean(filters.month || filters.monthFrom || filters.monthTo);
  const validation = filterValidationMessage(filters, dates.bounds)
    || (usesDate && !dates.bounds ? 'Wait for the date limits to load, or retry if they are unavailable.' : undefined);
  return (
    <form onSubmit={(event) => { event.preventDefault(); if (!validation) onSubmit(); }} className="space-y-4">
      <div className="text-sm text-slate-300 space-y-1">
        <p className="font-semibold text-slate-100">Find reports by their details</p>
        <p>Fill in one or more fields. Reports must match <strong>all</strong> your filters. Blank fields are ignored.</p>
        <p className="text-xs text-slate-400">Suggested values come from the database. Fields without “contains” match the full value, ignoring capitalization.</p>
      </div>
      {suggestionError && <p role="status" className="text-xs text-amber-300">Suggestions could not load. You can still type values and search.</p>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {groups.map((group) => (
          <fieldset key={group.title} className="min-w-0 rounded-xl border border-slate-700 bg-slate-950/40 p-3 space-y-3">
            <legend className="px-1 text-sm font-semibold text-sky-300">{group.title}</legend>
            <p className="text-xs text-slate-400">{group.help}</p>
            {group.title === 'Reports' && <p id="filter-date-limits" role="status" className="text-xs text-sky-300">
              {dates.bounds ? dates.bounds.minMonth ? `Available event months: ${dateRangeLabel(dates.bounds)}.` : dateRangeLabel(dates.bounds)
                : dates.error ? 'Date limits could not load. Other filters are still available.' : 'Loading event month limits…'}
              {(dates.error || dates.bounds) && <button type="button" onClick={dates.retry} className="ml-2 underline">Refresh date limits</button>}
            </p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {group.fields.map((field) => {
                const raw = filters[field.name] || '';
                const value = field.kind === 'month' && raw ? `${raw.slice(0, 4)}-${raw.slice(4)}` : raw;
                return (
                  <div key={field.name} className="min-w-0 space-y-1">
                    <label htmlFor={`filter-${field.name}`} className="block text-xs font-medium text-slate-300">{field.label}</label>
                    <input id={`filter-${field.name}`} name={field.name}
                      type={field.kind === 'month' ? 'month' : 'text'}
                      min={field.kind === 'month' ? monthInputValue(field.name === 'monthTo' && isReportMonth(filters.monthFrom || '')
                        && filters.monthFrom! > (dates.bounds?.minMonth || '') && filters.monthFrom! <= (dates.bounds?.maxMonth || '999912')
                        ? filters.monthFrom : dates.bounds?.minMonth) : undefined}
                      max={field.kind === 'month' ? monthInputValue(field.name === 'monthFrom' && isReportMonth(filters.monthTo || '')
                        && filters.monthTo! < (dates.bounds?.maxMonth || '999912') && filters.monthTo! >= (dates.bounds?.minMonth || '')
                        ? filters.monthTo : dates.bounds?.maxMonth) : undefined}
                      disabled={field.kind === 'month' && !dates.bounds?.minMonth}
                      aria-describedby={field.kind === 'month' ? 'filter-date-limits' : undefined}
                      inputMode={field.kind === 'number' ? 'numeric' : undefined}
                      pattern={field.kind === 'number' ? '[0-9]{1,32}' : undefined}
                      maxLength={field.kind === 'number' ? 32 : field.name === 'state' ? 2 : 500}
                      list={field.suggestions ? `options-${field.name}` : undefined}
                      placeholder={field.placeholder} value={value}
                      onChange={(event) => onChange({ ...filters, [field.name]: field.kind === 'month'
                        ? event.target.value.replace('-', '') : event.target.value })}
                      className="w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 [color-scheme:dark]" />
                    {field.suggestions && <datalist id={`options-${field.name}`}>
                      {(options[field.name] || []).map((value) => <option key={value} value={value} />)}
                    </datalist>}
                  </div>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>
      {active > 0 && validation && <p role="alert" className="text-sm text-amber-300">{validation}</p>}
      <div className="flex items-center gap-3 flex-wrap">
        <button type="submit" disabled={loading || Boolean(validation)} className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-40">
          {loading ? 'Searching...' : 'Find reports'}
        </button>
        <button type="button" onClick={() => onChange({})} disabled={!active} className="text-sm text-slate-300 underline hover:text-white disabled:opacity-40">Clear filters</button>
        <span className="text-xs text-slate-400">{active ? `${active} active filter${active === 1 ? '' : 's'} - all must match` : 'Start with any field above'}</span>
      </div>
    </form>
  );
}
