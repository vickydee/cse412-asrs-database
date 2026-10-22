import React, { useState } from 'react';
import { DatasetItem } from '../types.js';
import { formatTimeDate, getSplitBadgeColor, truncateText } from '../utils/formatters.js';
import { Plane, Calendar, MapPin, ChevronDown, ChevronUp, ExternalLink, AlertTriangle, ShieldAlert } from 'lucide-react';

interface IncidentCardProps {
  item: DatasetItem;
  onSelect: (item: DatasetItem) => void;
}

export const IncidentCard: React.FC<IncidentCardProps> = ({ item, onSelect }) => {
  const [expanded, setExpanded] = useState(false);
  const { row, split, row_idx, truncated_cells } = item;

  const acn = row.acn_num_ACN || 'Unknown ACN';
  const synopsis = row['Report 1.2_Synopsis'] || 'No synopsis available.';
  const aircraft1 = row['Aircraft 1.2_Make Model Name'] || 'Aircraft model unknown';
  const aircraft2 = row['Aircraft 2.2_Make Model Name'];
  const flightPhase = row['Aircraft 1.9_Flight Phase'];
  const locale = row['Place_Locale Reference'];
  const state = row['Place.1_State Reference'];
  const flightConditions = row['Environment_Flight Conditions'];
  const narrative1 = row['Report 1_Narrative'] || '';
  const anomaly = row.Events_Anomaly;

  return (
    <div className="group rounded-xl border border-slate-800 bg-slate-900/90 hover:border-slate-700/80 transition-all duration-200 overflow-hidden shadow-sm hover:shadow-md">
      
      {/* Card Header */}
      <div className="p-4 sm:p-5 pb-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono font-bold text-sky-400 bg-sky-950/50 border border-sky-800/40 px-2.5 py-1 rounded-md">
              ACN {acn}
            </span>
            <span className={`text-[11px] px-2 py-0.5 rounded-full border font-medium ${getSplitBadgeColor(split)}`}>
              {split} #{row_idx}
            </span>
            {anomaly && (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                {truncateText(anomaly, 36)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span>{formatTimeDate(row.Time_Date)}</span>
          </div>
        </div>

        {/* Flight & Aircraft Metadata Badges */}
        <div className="mt-3 flex items-center gap-3 text-xs text-slate-300 flex-wrap">
          <div className="flex items-center gap-1.5 font-medium text-slate-200">
            <Plane className="w-3.5 h-3.5 text-sky-400" />
            <span>{aircraft1}</span>
            {flightPhase && (
              <span className="text-slate-400 text-[11px]">({flightPhase})</span>
            )}
          </div>

          {aircraft2 && (
            <div className="flex items-center gap-1 text-slate-400 text-xs">
              <span>vs</span>
              <span className="text-amber-300 font-medium">{aircraft2}</span>
            </div>
          )}

          {(locale || state) && (
            <div className="flex items-center gap-1 text-slate-400">
              <MapPin className="w-3.5 h-3.5 text-slate-500" />
              <span>{[locale, state].filter(Boolean).join(', ')}</span>
            </div>
          )}

          {flightConditions && (
            <span className="px-1.5 py-0.5 text-[10px] uppercase font-semibold rounded bg-slate-800/90 text-slate-300 border border-slate-700/60">
              {flightConditions}
            </span>
          )}
        </div>

        {/* Synopsis Section */}
        <div className="mt-3.5 p-3 rounded-lg bg-slate-950/60 border border-slate-800/70">
          <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400/90 mb-1">
            Synopsis
          </div>
          <p className="text-sm text-slate-200 leading-relaxed font-sans">
            {synopsis}
          </p>
        </div>

        {truncated_cells && truncated_cells.length > 0 && (
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-400/90">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>Viewer truncated cells: {truncated_cells.join(', ')}</span>
          </div>
        )}
      </div>

      {/* Expandable narrative preview */}
      {expanded && narrative1 && (
        <div className="px-5 py-3 border-t border-slate-800/80 bg-slate-950/40 text-xs text-slate-300 space-y-2">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Reporter Narrative Excerpt
          </div>
          <p className="line-clamp-6 leading-relaxed whitespace-pre-wrap font-sans text-slate-300">
            {narrative1}
          </p>
        </div>
      )}

      {/* Card Footer Actions */}
      <div className="flex items-center justify-between px-5 py-2.5 bg-slate-900/60 border-t border-slate-800 text-xs text-slate-400">
        {narrative1 ? (
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 text-slate-400 hover:text-slate-200 transition-colors"
          >
            {expanded ? (
              <>
                <span>Hide excerpt</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <span>Quick preview</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        ) : (
          <span className="text-slate-500 italic">No narrative available</span>
        )}

        <button
          onClick={() => onSelect(item)}
          className="flex items-center gap-1.5 text-sky-400 hover:text-sky-300 font-medium px-2.5 py-1 rounded bg-sky-950/30 hover:bg-sky-950/60 transition-colors"
        >
          <span>Full Report</span>
          <ExternalLink className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};
