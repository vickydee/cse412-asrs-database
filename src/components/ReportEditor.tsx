import React, { useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import type { DatasetItem } from '../types.js';
import { REPORT_SECTIONS, reportDraft, validateReportDraft } from '../reportEditor.js';
import { dateRangeLabel, monthInputValue } from '../reportDates.js';
import { useReportDateBounds } from './useReportDateBounds.js';

interface Props {
  item?: DatasetItem;
  onSaved: (item: DatasetItem) => void;
  onCancel?: () => void;
  onBusyChange?: (busy: boolean) => void;
}

export function ReportEditor({ item, onSaved, onCancel, onBusyChange }: Props) {
  const [draft, setDraft] = useState(() => reportDraft(item?.row));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dates = useReportDateBounds(item?.revision);
  const validation = validateReportDraft(draft, dates.bounds)
    || (draft.Time_Date && !dates.bounds ? 'Wait for the date limits to load, or retry if they are unavailable.' : undefined);
  const changed = JSON.stringify(draft) !== JSON.stringify(reportDraft(item?.row));
  const fieldClass = 'w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-60';

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (busy || validation) return;
    setBusy(true); onBusyChange?.(true); setError('');
    try {
      const response = await fetch(item ? `/api/records/acn/${encodeURIComponent(item.row.acn_num_ACN)}` : '/api/records', {
        method: item ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: draft, ...(item ? { revision: item.revision } : {}) }),
      });
      const body = await response.json();
      if (!response.ok) {
        if (response.status === 400) dates.retry();
        throw new Error(body.message || body.error || 'The report could not be saved.');
      }
      onSaved(body.record);
      if (!item) setDraft(reportDraft());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The report could not be saved.');
    } finally { setBusy(false); onBusyChange?.(false); }
  }

  return <form onSubmit={save} className="space-y-5">
    <div>
      <h2 className="text-lg font-semibold text-slate-100">{item ? 'Edit report' : 'Add a report'}</h2>
      <p className="mt-1 text-sm text-slate-400">{item ? 'Update the fields below, then save your changes.' : 'Enter a unique report number and the available details. Other fields are optional.'}</p>
    </div>
    <fieldset disabled={busy} className="space-y-5">
      <label className="block max-w-sm space-y-1 text-sm text-slate-300">
        <span>Report number (ACN) <span className="text-sky-400">required</span></span>
        <input aria-label="Report number (ACN)" required inputMode="numeric" pattern="[0-9]{1,32}" maxLength={32}
          readOnly={Boolean(item)} value={draft.acn_num_ACN} className={fieldClass}
          onChange={event => setDraft({ ...draft, acn_num_ACN: event.target.value })} />
        {item && <span className="block text-xs text-slate-400">The report number cannot be changed.</span>}
      </label>
      <p id="editor-date-limits" role="status" className="text-xs text-sky-300">
        {dates.bounds ? dates.bounds.minMonth ? `Allowed event months: ${dateRangeLabel(dates.bounds)}.`
          : 'No dated reports yet. The first event month you save will establish the date limits.'
          : dates.error ? 'Date limits could not load. Retry to enter an event month.' : 'Loading event month limits…'}
        {(dates.error || dates.bounds) && <button type="button" onClick={dates.retry} className="ml-2 underline">Refresh date limits</button>}
      </p>
      {REPORT_SECTIONS.map(section => <fieldset key={section.title} className="rounded-xl border border-slate-800 p-4">
        <legend className="px-2 text-sm font-semibold text-sky-300">{section.title}</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {section.fields.map(([key, label, type]) => <label key={key} className={`block space-y-1 text-sm text-slate-300 ${type === 'textarea' ? 'sm:col-span-2' : ''}`}>
            <span>{label}</span>
            {type === 'textarea' ? <textarea aria-label={`${section.title}: ${label}`} rows={4} maxLength={100000} value={draft[key]} className={fieldClass}
              onChange={event => setDraft({ ...draft, [key]: event.target.value })} /> :
              <input aria-label={`${section.title}: ${label}`} type={type === 'month' ? 'month' : 'text'} maxLength={key === 'Place.1_State Reference' ? 2 : 100000}
                min={type === 'month' ? monthInputValue(dates.bounds?.minMonth) || '0001-01' : undefined}
                max={type === 'month' ? monthInputValue(dates.bounds?.maxMonth) || '9999-12' : undefined}
                disabled={type === 'month' && !dates.bounds}
                aria-describedby={type === 'month' ? 'editor-date-limits' : undefined}
                value={type === 'month' && draft[key] ? `${draft[key].slice(0, 4)}-${draft[key].slice(4)}` : draft[key]}
                className={fieldClass} onChange={event => setDraft({ ...draft, [key]: type === 'month' ? event.target.value.replace('-', '') : event.target.value })} />}
          </label>)}
        </div>
      </fieldset>)}
    </fieldset>
    {validation && draft.acn_num_ACN && <p role="alert" className="text-sm text-amber-300">{validation}</p>}
    {error && <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</p>}
    <div className="flex flex-wrap gap-3">
      <button disabled={busy || Boolean(validation) || (Boolean(item) && !changed)} className="flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500 disabled:opacity-50">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        {busy ? 'Saving…' : item ? 'Save changes' : 'Create report'}
      </button>
      {onCancel && <button type="button" disabled={busy} onClick={onCancel} className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 disabled:opacity-50">Cancel</button>}
    </div>
  </form>;
}
