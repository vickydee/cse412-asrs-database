import React, { useState } from 'react';
import { DatasetMetadata } from '../types.js';
import { Plane, Database, ExternalLink, Bot, Search, Info, CheckCircle2, AlertCircle } from 'lucide-react';

interface HeaderProps {
  activeTab: 'chat' | 'explorer';
  setActiveTab: (tab: 'chat' | 'explorer') => void;
  scope: string;
  setScope: (scope: string) => void;
  metadata: DatasetMetadata | null;
  onRefreshMetadata: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  scope,
  setScope,
  metadata,
  onRefreshMetadata,
}) => {
  const [showMetaModal, setShowMetaModal] = useState(false);

  const totalCount = metadata?.totalRows ? metadata.totalRows.toLocaleString() : '47,723';
  const isHealthy = metadata?.status === 'ready';

  return (
    <>
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          {/* Logo & App Title */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20 text-white shrink-0">
              <Plane className="w-5 h-5 -rotate-45" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold text-slate-100 tracking-tight">
                  ASRS Aviation Incident Explorer
                </h1>
                <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-sky-950 text-sky-400 border border-sky-800/50">
                  NASA ASRS
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Investigating {totalCount} voluntary safety reports via Hugging Face Dataset Viewer
              </p>
            </div>
          </div>

          {/* Controls: Mode Switcher & Scope Selector */}
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            
            {/* View Mode Toggle */}
            <div className="flex p-0.5 rounded-lg bg-slate-900 border border-slate-800 text-xs">
              <button
                onClick={() => setActiveTab('chat')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors ${
                  activeTab === 'chat'
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                <span>AI Research Agent</span>
              </button>
              <button
                onClick={() => setActiveTab('explorer')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors ${
                  activeTab === 'explorer'
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                <span>Direct Query</span>
              </button>
            </div>

            {/* Scope Selector */}
            <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs">
              <span className="text-slate-400 font-medium">Scope:</span>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="bg-transparent text-slate-200 font-semibold focus:outline-none cursor-pointer"
              >
                <option value="all" className="bg-slate-900 text-slate-200">
                  All splits (default)
                </option>
                <option value="train" className="bg-slate-900 text-slate-200">
                  Train (~38.7k)
                </option>
                <option value="validation" className="bg-slate-900 text-slate-200">
                  Validation (~4.3k)
                </option>
                <option value="test" className="bg-slate-900 text-slate-200">
                  Test (~4.8k)
                </option>
              </select>
            </div>

            {/* Dataset Metadata Badge */}
            <button
              onClick={() => setShowMetaModal(true)}
              className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800/80 border border-slate-800 transition-colors"
              title="View Dataset Schema & Splits Metadata"
            >
              {isHealthy ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span className="hidden lg:inline">Dataset Status</span>
            </button>

            {/* Hugging Face Source Link */}
            <a
              href="https://huggingface.co/datasets/elihoole/asrs-aviation-reports"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-sky-400 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
              title="Open dataset on Hugging Face"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </header>

      {/* Dataset Metadata Modal */}
      {showMetaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 text-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-sky-400" />
                <h3 className="text-base font-bold text-slate-100">Hugging Face Dataset Metadata</h3>
              </div>
              <button
                onClick={() => setShowMetaModal(false)}
                className="text-slate-400 hover:text-slate-200 text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Dataset ID:</span>
                <span className="font-mono text-sky-400">{metadata?.dataset || 'elihoole/asrs-aviation-reports'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Configuration:</span>
                <span className="font-mono text-slate-200">{metadata?.config || 'default'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Verified Splits:</span>
                <span className="font-mono text-slate-200">
                  {metadata?.splits?.join(', ') || 'train, validation, test'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Total Records:</span>
                <span className="font-bold text-slate-100">{totalCount} incident reports</span>
              </div>
              {metadata?.splitSizes && (
                <div className="p-3 bg-slate-950/70 rounded-lg border border-slate-800 space-y-1">
                  <span className="font-semibold text-slate-300 block mb-1">Split Breakdown:</span>
                  <div className="flex justify-between text-slate-400">
                    <span>• Train:</span>
                    <span>{metadata.splitSizes.train?.num_rows?.toLocaleString() || '38,655'} rows</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>• Validation:</span>
                    <span>{metadata.splitSizes.validation?.num_rows?.toLocaleString() || '4,295'} rows</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>• Test:</span>
                    <span>{metadata.splitSizes.test?.num_rows?.toLocaleString() || '4,773'} rows</span>
                  </div>
                </div>
              )}
              <div className="p-3 bg-slate-950/70 rounded-lg border border-slate-800 space-y-1">
                <span className="font-semibold text-slate-300 block mb-1">Viewer API Capabilities:</span>
                <div className="flex gap-2 flex-wrap">
                  {['preview', 'viewer', 'search', 'filter', 'statistics'].map((cap) => {
                    const ok = metadata?.isValid?.[cap as keyof typeof metadata.isValid] !== false;
                    return (
                      <span
                        key={cap}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          ok
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {cap}: {ok ? 'active' : 'inactive'}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-between items-center text-xs">
              <button
                onClick={onRefreshMetadata}
                className="text-sky-400 hover:text-sky-300 underline"
              >
                Re-check API Health
              </button>
              <button
                onClick={() => setShowMetaModal(false)}
                className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
