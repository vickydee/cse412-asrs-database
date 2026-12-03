import React, { useState } from 'react';
import { DatasetMetadata } from '../types.js';
import { Plane, Database, Bot, Search, CheckCircle2, AlertCircle } from 'lucide-react';

interface HeaderProps {
  activeTab: 'chat' | 'explorer';
  setActiveTab: (tab: 'chat' | 'explorer') => void;
  metadata: DatasetMetadata | null;
  onRefreshMetadata: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  metadata,
  onRefreshMetadata,
}) => {
  const [showMetaModal, setShowMetaModal] = useState(false);

  const totalCount = metadata?.totalRows != null ? metadata.totalRows.toLocaleString() : '—';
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
                  AeroSafety
                </h1>
                <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-sky-950 text-sky-400 border border-sky-800/50">
                  NASA ASRS
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Investigating {totalCount} voluntary safety reports from the NASA ASRS Database
              </p>
            </div>
          </div>

          {/* View controls */}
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
                <span>AeroSafety</span>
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

            {/* Dataset Metadata Badge */}
            <button
              onClick={() => setShowMetaModal(true)}
              className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800/80 border border-slate-800 transition-colors"
              title="View Database Status"
            >
              {isHealthy ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span className="hidden lg:inline">Database Status</span>
            </button>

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
                <h3 className="text-base font-bold text-slate-100">AeroSafety Database</h3>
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
                <span className="text-slate-400">Database Source:</span>
                <span className="font-mono text-sky-400">Neon PostgreSQL</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Reports:</span>
                <span className="font-mono text-slate-200">{metadata?.dataset || 'NASA ASRS reports'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Total Records:</span>
                <span className="font-bold text-slate-100">{totalCount} incident reports</span>
              </div>
              <div className="p-3 bg-slate-950/70 rounded-lg border border-slate-800 space-y-1">
                <span className="font-semibold text-slate-300 block mb-1">Database Features:</span>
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
                Check Database Connection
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
