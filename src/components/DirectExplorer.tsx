import React, { useState, useEffect, useRef } from 'react';
import { DatasetItem, QueryResult } from '../types.js';
import { IncidentCard } from './IncidentCard.js';
import { ReportFilterForm } from './ReportFilterForm.js';
import { FILTER_NAMES, filterValidationMessage, parseFilters, serializeFilters, type ReportFilters } from '../reportFilters.js';
import {
  Search,
  Filter,
  Layers,
  Hash,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Loader2,
  Database,
  Info,
  Sparkles,
} from 'lucide-react';

interface DirectExplorerProps {
  onSelectReport: (item: DatasetItem) => void;
}

type QueryMode = 'search' | 'filter' | 'rows' | 'acn';

interface Preset {
  label: string;
  mode: QueryMode;
  value: string;
  desc: string;
}

const PRESETS: Preset[] = [
  {
    label: 'Known Report: 1574675',
    mode: 'acn',
    value: '1574675',
    desc: 'B737-700 SNA crossing restriction issue (August 2018)',
  },
  {
    label: 'Topic: Runway Incursions',
    mode: 'search',
    value: 'runway incursion',
    desc: 'Search reports across narratives and synopsis for incursions',
  },
  {
    label: 'Filter: IMC in Arizona',
    mode: 'filter',
    value: 'state=AZ&flightConditions=IMC',
    desc: 'Instrument meteorological conditions in AZ',
  },
  {
    label: 'Filter: B737-700 Model',
    mode: 'filter',
    value: 'aircraftModel=B737-700',
    desc: 'Exact match on Boeing 737-700 aircraft',
  },
  {
    label: 'Filter: Report number range',
    mode: 'filter',
    value: 'acnFrom=1570000&acnTo=1580000',
    desc: 'Report numbers from 1,570,000 through 1,580,000, inclusive',
  },
  {
    label: 'Browse Reports',
    mode: 'rows',
    value: '0',
    desc: 'Browse all reports',
  },
];

function downloadPage(records: DatasetItem[]) {
  const columns = ['acn_num_ACN', 'Time_Date', 'Place.1_State Reference',
    'Aircraft 1.2_Make Model Name', 'Assessments.1_Primary Problem', 'Report 1.2_Synopsis'];
  const cell = (value: unknown) => {
    const text = String(value ?? '');
    const escaped = /^[\s]*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text;
    return '"' + escaped.replaceAll('"', '""') + '"';
  };
  const data = records.map(({ row }) =>
    columns.map((key) => cell(row[key])).join(','));
  const url = URL.createObjectURL(new Blob([columns.map(cell).join(','), '\r\n', data.join('\r\n')],
    { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'asrs-results.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const DirectExplorer: React.FC<DirectExplorerProps> = ({ onSelectReport }) => {
  const [mode, setMode] = useState<QueryMode>('search');
  const [inputValue, setInputValue] = useState('runway incursion');
  const [filters, setFilters] = useState<ReportFilters>({});
  const [limit, setLimit] = useState(10);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  
  const abortRef = useRef<AbortController | null>(null);


  const startOffsetFor = (m: QueryMode, val: string): number =>
    m === 'rows' ? Math.max(0, parseInt(val, 10) || 0) : 0;

  const executeQuery = async (
    targetMode: QueryMode = mode,
    targetVal: string = mode === 'filter' ? serializeFilters(filters) : inputValue,
    targetOffset: number = offset,
    targetLimit: number = limit
  ) => {
    const val = targetVal.trim();
    if (targetMode === 'filter') {
      const validation = filterValidationMessage(parseFilters(val));
      if (validation) { setError(validation); return; }
    }
    if (!val && targetMode !== 'rows') return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      let endpoint = '';
      const params = new URLSearchParams();
      params.set('limit', String(targetLimit));
      params.set('offset', String(targetOffset));

      if (targetMode === 'search') {
        endpoint = '/api/records/search';
        params.set('query', val);
      } else if (targetMode === 'filter') {
        endpoint = '/api/records/filter';
        const selected = new URLSearchParams(val);
        for (const name of FILTER_NAMES) {
          const value = selected.get(name);
          if (value) params.set(name, value);
        }
      } else if (targetMode === 'rows') {
        endpoint = '/api/records/rows';
      } else if (targetMode === 'acn') {
        endpoint = `/api/records/acn/${encodeURIComponent(val)}`;
      }

      const res = await fetch(`${endpoint}?${params.toString()}`, { signal: controller.signal });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || data.error || `HTTP ${res.status}`);
      }

      if (abortRef.current === controller && !controller.signal.aborted) setQueryResult(data);
    } catch (err: any) {
      if (err?.name === 'AbortError' || abortRef.current !== controller) return;
      setError(err.message || String(err));
      setQueryResult(null);
    } finally {
      
      if (abortRef.current === controller) setLoading(false);
    }
  };

  const runFresh = () => {
    const value = mode === 'filter' ? serializeFilters(filters) : inputValue;
    const start = startOffsetFor(mode, value);
    setOffset(start);
    executeQuery(mode, value, start, limit);
  };

  const clearResults = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setQueryResult(null);
    setError(null);
    setOffset(0);
    setLoading(false);
  };

  const switchMode = (newMode: QueryMode, defaultValue: string) => {
    abortRef.current?.abort();
    setMode(newMode);
    setInputValue(defaultValue);
    setOffset(0);
    setQueryResult(null);
    setError(null);
    setLoading(false);
  };

  const handleApplyPreset = (preset: Preset) => {
    const start = startOffsetFor(preset.mode, preset.value);
    setMode(preset.mode);
    setInputValue(preset.value);
    if (preset.mode === 'filter') setFilters(parseFilters(preset.value));
    setOffset(start);
    executeQuery(preset.mode, preset.value, start, limit);
  };

  const handleNextPage = () => {
    const nextOffset = offset + limit;
    setOffset(nextOffset);
    executeQuery(mode, mode === 'filter' ? serializeFilters(filters) : inputValue, nextOffset, limit);
  };

  const handlePrevPage = () => {
    const prevOffset = Math.max(0, offset - limit);
    setOffset(prevOffset);
    executeQuery(mode, mode === 'filter' ? serializeFilters(filters) : inputValue, prevOffset, limit);
  };

  const handleLimitChange = (newLim: number) => {
    setLimit(newLim);
    if (queryResult) {
      const start = startOffsetFor(mode, inputValue);
      setOffset(start);
      executeQuery(mode, mode === 'filter' ? serializeFilters(filters) : inputValue, start, newLim);
    }
  };


  useEffect(() => () => abortRef.current?.abort(), []);

  const totalRows = queryResult?.totalFound ?? 0;

  return (
    <div className="flex-1 min-h-0 max-w-6xl mx-auto w-full p-4 sm:p-6 overflow-y-auto">
      
      {/* Top Query Config Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4 shrink-0">
        
        {/* Mode Selector Tabs */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex flex-wrap p-0.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
            <button
              onClick={() => switchMode('search', 'runway incursion')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors ${
                mode === 'search'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Text Search</span>
            </button>
            <button
              onClick={() => switchMode('filter', '')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors ${
                mode === 'filter'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filter Reports</span>
            </button>
            <button
              onClick={() => switchMode('acn', '1574675')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors ${
                mode === 'acn'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Hash className="w-3.5 h-3.5" />
              <span>ACN Lookup</span>
            </button>
            <button
              onClick={() => switchMode('rows', '0')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors ${
                mode === 'rows'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Browse Reports</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Page size:</span>
            <select
              value={limit}
              onChange={(e) => handleLimitChange(parseInt(e.target.value, 10))}
              className="bg-slate-950 border border-slate-800 text-slate-200 px-2 py-1 rounded focus:outline-none"
            >
              <option value="5">5</option>
              <option value="10">10</option>
              <option value="20">20</option>
              <option value="50">50</option>
            </select>
          </div>
        </div>

        {/* Input Bar */}
        {mode === 'filter' ? (
          <ReportFilterForm filters={filters} loading={loading} onSubmit={runFresh}
            onChange={(value) => { setFilters(value); clearResults(); }} />
        ) : (
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => { setInputValue(e.target.value); clearResults(); }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') runFresh();
              }}
              placeholder={
                mode === 'search'
                  ? 'Enter keyword (e.g. bird strike, severe turbulence, runway incursion)...'
                  : mode === 'acn'
                  ? 'Enter numeric ACN (e.g. 1574675)...'
                  : 'Starting report offset...'
              }
              className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 font-mono focus:outline-none focus:ring-1 focus:ring-sky-500 transition-all"
            />
          </div>
          <button
            onClick={runFresh}
            disabled={loading}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-medium text-sm transition-colors shrink-0 shadow-sm"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>Run Query</span>
          </button>
        </div>
        )}

        {/* Preset Query Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
          <span className="text-slate-400 font-semibold uppercase text-[10px] shrink-0 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-sky-400" />
            Presets:
          </span>
          {PRESETS.map((p, i) => (
            <button
              key={i}
              onClick={() => handleApplyPreset(p)}
              className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800/80 border border-slate-800 text-slate-300 whitespace-nowrap transition-colors shrink-0 text-left"
              title={p.desc}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Query Results / Status Area */}
      <div className="mt-4 pr-1 space-y-4" aria-live="polite">
        {loading && (
          <div className="flex flex-col items-center justify-center p-12 text-slate-400 space-y-3 bg-slate-900/40 rounded-2xl border border-slate-800/80">
            <Loader2 className="w-8 h-8 animate-spin text-sky-400" />
            <p className="text-sm">Searching reports in Neon PostgreSQL...</p>
            <span className="text-xs text-slate-400">
              Page size: {limit} • Offset: {offset}
            </span>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm space-y-1">
            <div className="flex items-center gap-2 font-bold text-rose-200">
              <AlertTriangle className="w-4 h-4" />
              <span>Query Execution Failed</span>
            </div>
            <p className="text-xs font-mono">{error}</p>
          </div>
        )}

        {queryResult && (
          <>
            {/* Results Metadata Summary Bar */}
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-300 flex-wrap gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="font-bold text-slate-100">
                  {queryResult.records.length} result{queryResult.records.length === 1 ? '' : 's'} displayed
                </span>
                <span className="text-slate-400">
                  (Offset {offset} - {offset + queryResult.records.length}
                  {totalRows > 0 ? ` of ${totalRows.toLocaleString()} total` : ''})
                </span>
                {queryResult.partial && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-semibold text-[10px]">
                    Partial Index
                  </span>
                )}
              </div>

            </div>

            {queryResult.warnings && queryResult.warnings.length > 0 && (
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Upstream Caveats & Truncations</span>
                </div>
                {queryResult.warnings.map((w, i) => (
                  <p key={i} className="text-[11px] text-amber-200/80">• {w}</p>
                ))}
              </div>
            )}

            {queryResult.records.length > 0 && (
              <button
                type="button"
                onClick={() => downloadPage(queryResult.records)}
                className="mb-3 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
              >
                Download current page as CSV
              </button>
            )}
            {queryResult.records.length === 0 ? (
              <div className="p-12 text-center text-slate-400 bg-slate-900/30 rounded-2xl border border-slate-800">
                <Database className="w-8 h-8 mx-auto mb-2 text-slate-500" />
                <p className="font-semibold text-slate-300 text-sm">No matching records found</p>
                <p className="text-xs text-slate-400 mt-1">
                  Try removing a filter or broadening your search. Every filled filter must match.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {queryResult.records.map((item, idx) => (
                  <IncidentCard
                    key={`${item.row.acn_num_ACN}-${idx}`}
                    item={item}
                    onSelect={onSelectReport}
                  />
                ))}
              </div>
            )}

            {/* Pagination Controls */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-xs">
              <button
                onClick={handlePrevPage}
                disabled={offset === 0 || loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous Page</span>
              </button>

              <span className="text-slate-400 font-mono">
                Offset {offset} • Limit {limit}
              </span>

              <button
                onClick={handleNextPage}
                disabled={!queryResult.hasMore || loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-40 transition-colors"
              >
                <span>Next Page</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
