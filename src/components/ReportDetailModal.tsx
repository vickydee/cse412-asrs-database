import React, { useState } from 'react';
import { DatasetItem } from '../types.js';
import { formatTimeDate, getSplitBadgeColor } from '../utils/formatters.js';
import { X, ExternalLink, Plane, AlertTriangle, User, CloudRain, Copy, Check, FileText, Code } from 'lucide-react';

interface ReportDetailModalProps {
  item: DatasetItem | null;
  onClose: () => void;
}

export const ReportDetailModal: React.FC<ReportDetailModalProps> = ({ item, onClose }) => {
  const [activeTab, setActiveTab] = useState<'details' | 'json'>('details');
  const [copied, setCopied] = useState(false);

  if (!item) return null;

  const { row, split, row_idx, truncated_cells } = item;
  const acn = row.acn_num_ACN || 'Unknown';
  const hfDatasetUrl = `https://huggingface.co/datasets/elihoole/asrs-aviation-reports`;

  const copyACN = () => {
    navigator.clipboard.writeText(acn);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden text-slate-100">
        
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
            <span className={`text-xs px-2.5 py-0.5 rounded-full border font-medium ${getSplitBadgeColor(split)}`}>
              Split: {split}
            </span>
            <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">
              Row #{row_idx}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={hfDatasetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs text-sky-400 hover:text-sky-300 px-3 py-1.5 rounded-lg bg-sky-950/40 border border-sky-800/50 hover:bg-sky-900/40 transition-colors"
            >
              <span>Hugging Face Dataset</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center px-6 border-b border-slate-800 bg-slate-900/50 text-sm">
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
        </div>

        {/* Body content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {truncated_cells && truncated_cells.length > 0 && (
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Truncated Cells Reported by Dataset Viewer:</p>
                <p className="text-amber-200/80 mt-0.5">
                  The Hugging Face dataset viewer truncated: {truncated_cells.join(', ')}. Full text may be truncated in the upstream viewer API.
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
                {JSON.stringify(item, null, 2)}
              </pre>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-slate-800 bg-slate-900/80 text-xs text-slate-400">
          <span>Source dataset: elihoole/asrs-aviation-reports ({split} split)</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
