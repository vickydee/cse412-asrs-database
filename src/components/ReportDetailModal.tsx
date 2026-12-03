import React, { useState } from 'react';
import { DatasetItem } from '../types.js';
import { formatTimeDate } from '../utils/formatters.js';
import { ReportEditor } from './ReportEditor.js';
import { X, Plane, AlertTriangle, User, CloudRain, Copy, Check, FileText, Code } from 'lucide-react';

interface ReportDetailModalProps {
  item: DatasetItem | null;
  onClose: () => void;
  onSaved: (item: DatasetItem) => void;
  onDeleted: (acn: string) => void;
}

export const ReportDetailModal: React.FC<ReportDetailModalProps> = ({ item, onClose, onSaved, onDeleted }) => {
  const [activeTab, setActiveTab] = useState<'details' | 'json'>('details');
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!item) return null;

  const { row, truncated_cells } = item;
  const acn = row.acn_num_ACN || 'Unknown';

  async function deleteReport() {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const response = await fetch(`/api/records/acn/${encodeURIComponent(acn)}`, {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revision: item!.revision }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || body.error || 'The report could not be deleted.');
      onDeleted(acn);
    } catch (err) { setError(err instanceof Error ? err.message : 'The report could not be deleted.'); }
    finally { setBusy(false); }
  }

  function close() {
    if (!busy && (!editing || window.confirm('Discard unsaved report changes?'))) onClose();
  }

  const copyACN = () => {
    navigator.clipboard.writeText(acn);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <div role="dialog" aria-modal="true" aria-label={`Report ${acn}`} className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden text-slate-100">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              NASA ASRS Report
            </span>
            <span className="text-xl font-mono font-bold text-sky-400">
              ACN {acn}
            </span>
            <button
              onClick={copyACN}
              title="Copy ACN"
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={close}
              disabled={busy}
              aria-label="Close report"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab switcher */}
        {!editing && <div className="flex flex-wrap items-center px-6 border-b border-slate-800 bg-slate-900/50 text-sm">
          <button
            onClick={() => setActiveTab('details')}
            className={`flex items-center gap-2 py-2.5 px-3 font-medium border-b-2 transition-colors ${
              activeTab === 'details'
                ? 'border-sky-500 text-sky-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            Report Details & Narratives
          </button>
          <button
            onClick={() => setActiveTab('json')}
            className={`flex items-center gap-2 py-2.5 px-3 font-medium border-b-2 transition-colors ${
              activeTab === 'json'
                ? 'border-sky-500 text-sky-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Code className="w-4 h-4" />
            Raw Source JSON
          </button>
        </div>}

        {/* Body content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {editing ? <ReportEditor item={item} onBusyChange={setBusy}
            onCancel={() => setEditing(false)} onSaved={saved => { setEditing(false); onSaved(saved); }} /> : <>
          <div className="flex flex-wrap gap-3">
            <button disabled={busy || confirmDelete} onClick={() => { setEditing(true); setError(''); }} className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500 disabled:opacity-50">Edit report</button>
            <button disabled={busy} onClick={() => { setConfirmDelete(true); setError(''); }} className="rounded-lg border border-rose-500/40 px-4 py-2 text-sm text-rose-300 hover:bg-rose-500/10 disabled:opacity-50">Delete report</button>
          </div>
          {confirmDelete && <div role="alertdialog" aria-label="Confirm report deletion" className="space-y-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4">
            <p className="font-semibold text-rose-200">Delete report {acn}?</p>
            <p className="text-sm text-slate-300">This permanently deletes this report and its related event details, aircraft, people, and narratives from the database.</p>
            <div className="flex flex-wrap gap-3">
              <button disabled={busy} onClick={() => void deleteReport()} className="rounded-lg bg-rose-600 px-4 py-2 text-sm text-white disabled:opacity-50">{busy ? 'Deleting…' : 'Permanently delete report'}</button>
              <button disabled={busy} onClick={() => { setConfirmDelete(false); setError(''); }} className="rounded-lg border border-slate-700 px-4 py-2 text-sm disabled:opacity-50">Keep report</button>
            </div>
          </div>}
          {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
          {truncated_cells && truncated_cells.length > 0 && (
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Truncated Cells Reported by Database Viewer:</p>
                <p className="text-amber-200/80 mt-0.5">
                  The NASA ASRS database viewer truncated: {truncated_cells.join(', ')}. Full text may be truncated in the upstream viewer API.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'details' ? (
            <>
              {/* Metadata Highlights Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60">
                  <span className="text-[11px] font-medium uppercase text-slate-400">Date</span>
                  <p className="text-sm font-semibold text-slate-100 mt-0.5">
                    {formatTimeDate(row.Time_Date)}
                  </p>
                  {row['Time.1_Local Time Of Day'] && (
                    <span className="text-xs text-slate-400 block mt-0.5">
                      {row['Time.1_Local Time Of Day']}
                    </span>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60">
                  <span className="text-[11px] font-medium uppercase text-slate-400">Location</span>
                  <p className="text-sm font-semibold text-slate-100 mt-0.5">
                    {row['Place_Locale Reference'] || 'Locale unspecified'}
                  </p>
                  {row['Place.1_State Reference'] && (
                    <span className="text-xs text-slate-400 block mt-0.5">
                      State: {row['Place.1_State Reference']}
                    </span>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60">
                  <span className="text-[11px] font-medium uppercase text-slate-400">Aircraft 1</span>
                  <p className="text-sm font-semibold text-slate-100 mt-0.5">
                    {row['Aircraft 1.2_Make Model Name'] || 'Unspecified'}
                  </p>
                  {row['Aircraft 1.9_Flight Phase'] && (
                    <span className="text-xs text-slate-400 block mt-0.5">
                      Phase: {row['Aircraft 1.9_Flight Phase']}
                    </span>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60">
                  <span className="text-[11px] font-medium uppercase text-slate-400">Conditions</span>
                  <p className="text-sm font-semibold text-slate-100 mt-0.5">
                    {row['Environment_Flight Conditions'] || 'Unknown'}
                  </p>
                  {row['Environment.3_Light'] && (
                    <span className="text-xs text-slate-400 block mt-0.5">
                      Light: {row['Environment.3_Light']}
                    </span>
                  )}
                </div>
              </div>

              {/* Synopsis Section */}
              <div className="p-4 rounded-xl bg-sky-950/20 border border-sky-800/40">
                <div className="flex items-center gap-2 mb-2 text-sky-400">
                  <FileText className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Official Synopsis (Report 1.2_Synopsis)
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-slate-200">
                  {row['Report 1.2_Synopsis'] || 'No synopsis provided.'}
                </p>
              </div>

              {/* Report 1 Narrative */}
              <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/60 space-y-2">
                <div className="flex items-center justify-between text-slate-300">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-sky-400" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Primary Reporter Narrative (Report 1_Narrative)
                    </span>
                  </div>
                  {row['Person 1.3_Function'] && (
                    <span className="text-xs text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                      Role: {row['Person 1.3_Function']}
                    </span>
                  )}
                </div>
                <div className="text-sm leading-relaxed text-slate-300 whitespace-pre-wrap font-sans bg-slate-950/60 p-4 rounded-lg border border-slate-800/80">
                  {row['Report 1_Narrative'] || 'No narrative submitted.'}
                </div>
                {row['Report 1.1_Callback'] && (
                  <div className="mt-3 text-xs bg-slate-900 p-3 rounded border border-slate-800 text-slate-400">
                    <span className="font-semibold text-slate-300 block mb-1">Callback Notes:</span>
                    {row['Report 1.1_Callback']}
                  </div>
                )}
              </div>

              {/* Report 2 Narrative if present */}
              {row['Report 2_Narrative'] && (
                <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/60 space-y-2">
                  <div className="flex items-center justify-between text-slate-300">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                        Second Reporter Narrative (Report 2_Narrative)
                      </span>
                    </div>
                    {row['Person 2.3_Function'] && (
                      <span className="text-xs text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                        Role: {row['Person 2.3_Function']}
                      </span>
                    )}
                  </div>
                  <div className="text-sm leading-relaxed text-slate-300 whitespace-pre-wrap font-sans bg-slate-950/60 p-4 rounded-lg border border-slate-800/80">
                    {row['Report 2_Narrative']}
                  </div>
                  {row['Report 2.1_Callback'] && (
                    <div className="mt-3 text-xs bg-slate-900 p-3 rounded border border-slate-800 text-slate-400">
                      <span className="font-semibold text-slate-300 block mb-1">Callback Notes:</span>
                      {row['Report 2.1_Callback']}
                    </div>
                  )}
                </div>
              )}

              {/* Contributing Factors & Assessments */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/50 space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                    Anomaly & Outcome
                  </span>
                  <div>
                    <span className="text-xs text-slate-400">Anomaly:</span>
                    <p className="text-sm text-slate-200">{row.Events_Anomaly || 'Not reported'}</p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400">Result / Response:</span>
                    <p className="text-sm text-slate-200">{row['Events.5_Result'] || 'Not reported'}</p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/50 space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                    Assessments
                  </span>
                  <div>
                    <span className="text-xs text-slate-400">Primary Problem:</span>
                    <p className="text-sm text-slate-200">{row['Assessments.1_Primary Problem'] || 'Not reported'}</p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400">Contributing Factors:</span>
                    <p className="text-sm text-slate-200">
                      {row['Assessments_Contributing Factors / Situations'] || 'Not reported'}
                    </p>
                  </div>
                  {row['Person 1.7_Human Factors'] && (
                    <div>
                      <span className="text-xs text-slate-400">Human Factors:</span>
                      <p className="text-sm text-slate-200">{row['Person 1.7_Human Factors']}</p>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 overflow-x-auto">
              <pre className="text-xs font-mono text-emerald-400 leading-relaxed">
                {JSON.stringify(row, null, 2)}
              </pre>
            </div>
          )}
          </>}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-slate-800 bg-slate-900/80 text-xs text-slate-400">
          <span>Source: NASA ASRS reports in Neon PostgreSQL</span>
          <button
            onClick={close}
            disabled={busy}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
