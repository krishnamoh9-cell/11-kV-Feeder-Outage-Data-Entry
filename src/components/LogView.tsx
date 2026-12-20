import React, { useMemo, useState } from 'react';
import { Search, Pencil, Trash2, X, Download, Plus } from 'lucide-react';
import {
  DROPDOWN_DATA,
  OutageEntry,
  shortSubstationName,
  splitFeederName,
} from '../data/outageData';
import {
  calcHours,
  calcHoursNumber,
  formatDisplayDate,
} from '../utils/outageUtils';

interface LogViewProps {
  entries: OutageEntry[];
  onEdit: (entry: OutageEntry) => void;
  onRequestDelete: (entry: OutageEntry) => void;
  onQuickExport: (filtered: OutageEntry[], label?: string) => void;
  onGoToEntry: () => void;
}

export const LogView: React.FC<LogViewProps> = ({
  entries,
  onEdit,
  onRequestDelete,
  onQuickExport,
  onGoToEntry,
}) => {
  const [query, setQuery] = useState('');
  const [selectedSub, setSelectedSub] = useState<string>('ALL');

  const substationCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of entries) {
      map[e.substation] = (map[e.substation] ?? 0) + 1;
    }
    return map;
  }, [entries]);

  const filterSubstations = useMemo(() => {
    const extras = entries
      .map((e) => e.substation)
      .filter((s) => s && !DROPDOWN_DATA.substations.includes(s));
    return Array.from(new Set([...DROPDOWN_DATA.substations, ...extras]));
  }, [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries
      .slice()
      .reverse()
      .filter((item) => {
        if (selectedSub !== 'ALL' && item.substation !== selectedSub) return false;
        if (!q) return true;
        return (
          item.substation.toLowerCase().includes(q) ||
          item.feeder.toLowerCase().includes(q) ||
          item.zone.toLowerCase().includes(q) ||
          item.reason.toLowerCase().includes(q)
        );
      });
  }, [entries, query, selectedSub]);

  const totalHours = useMemo(
    () => filtered.reduce((acc, e) => acc + calcHoursNumber(e.from, e.to), 0),
    [filtered]
  );

  return (
    <div className="space-y-4">
      {/* Search + filter bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search feeder, zone, substation, or reason"
              aria-label="Search outage entries"
              className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() =>
              onQuickExport(
                filtered.slice().reverse(),
                selectedSub === 'ALL' ? undefined : shortSubstationName(selectedSub)
              )
            }
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export Filtered
          </button>
        </div>

        {/* Interactive filter rail */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
          role="tablist"
          aria-label="Filter by substation"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedSub === 'ALL'}
            onClick={() => setSelectedSub('ALL')}
            className={`shrink-0 min-h-[38px] rounded-lg px-3 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
              selectedSub === 'ALL'
                ? 'bg-[#0F4C81] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All ({entries.length})
          </button>
          {filterSubstations.map((sub) => {
            const count = substationCounts[sub] ?? 0;
            const active = selectedSub === sub;
            return (
              <button
                key={sub}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedSub(sub)}
                className={`shrink-0 min-h-[38px] rounded-lg px-3 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#0F4C81] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {shortSubstationName(sub)} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-600 tabular-nums">
          <span>
            Showing <strong className="text-slate-900">{filtered.length}</strong>{' '}
            {filtered.length === 1 ? 'entry' : 'entries'}
            <span aria-hidden="true"> · </span>
            Total <strong className="font-mono text-[#0F4C81]">{totalHours.toFixed(2)} hrs</strong>
          </span>
          {(query || selectedSub !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedSub('ALL');
              }}
              className="font-semibold text-[#0F4C81] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
          <h3 className="text-base font-semibold text-slate-900">
            {entries.length === 0 ? 'No outage entries yet' : 'No matching entries'}
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 max-w-sm mx-auto">
            {entries.length === 0
              ? 'Record your first 11 kV feeder outage or import an existing Excel sheet.'
              : 'Try a different search term or clear the substation filter.'}
          </p>
          {entries.length === 0 && (
            <button
              type="button"
              onClick={onGoToEntry}
              className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#0F4C81] px-5 text-sm font-semibold text-white transition hover:bg-[#0A3761] cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add First Entry
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile card list */}
          <div className="space-y-3 lg:hidden">
            {filtered.map((item, idx) => {
              const dur = calcHours(item.from, item.to) || '—';
              const feederParts = splitFeederName(item.feeder);
              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">
                        <span className="font-mono">#{filtered.length - idx}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-medium text-slate-700">
                          {shortSubstationName(item.substation)}
                        </span>
                      </p>
                      <h3 className="mt-0.5 text-base font-semibold text-slate-900 break-words">
                        {feederParts.name}
                      </h3>
                      {feederParts.code && (
                        <p className="font-mono text-xs text-slate-500">{feederParts.code}</p>
                      )}
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="font-mono text-base font-semibold text-[#0F4C81] tabular-nums">
                        {dur === '—' ? '—' : `${dur}`}
                      </span>
                      <span className="block text-xs text-slate-500">hrs</span>
                    </div>
                  </div>

                  <dl className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-sm">
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-xs text-slate-500 shrink-0">Zone</dt>
                      <dd className="text-right font-medium text-slate-900 break-words">
                        {item.zone}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-xs text-slate-500 shrink-0">Reason</dt>
                      <dd className="text-right text-slate-800 break-words">
                        {item.reason}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-xs text-slate-500 shrink-0">Time</dt>
                      <dd className="text-right font-mono text-xs text-slate-700 tabular-nums">
                        {formatDisplayDate(item.from)} → {formatDisplayDate(item.to)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 transition hover:bg-slate-50 active:scale-[0.98] cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDelete(item)}
                      className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 text-sm font-semibold text-red-700 transition hover:bg-red-100 active:scale-[0.98] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop full data table */}
          <div className="hidden lg:block overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3 whitespace-nowrap">#</th>
                    <th className="px-4 py-3 whitespace-nowrap">उपकेन्द्र का नाम</th>
                    <th className="px-4 py-3 whitespace-nowrap">11 केवी फीडर का नाम</th>
                    <th className="px-4 py-3 whitespace-nowrap">Zone Affected</th>
                    <th className="px-4 py-3 whitespace-nowrap">Power Outage Reason</th>
                    <th className="px-4 py-3 whitespace-nowrap">From</th>
                    <th className="px-4 py-3 whitespace-nowrap">To</th>
                    <th className="px-4 py-3 whitespace-nowrap text-right">Duration (hrs.)</th>
                    <th className="px-4 py-3 whitespace-nowrap text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((item, idx) => {
                    const dur = calcHours(item.from, item.to) || '—';
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums">
                          {filtered.length - idx}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {shortSubstationName(item.substation)}
                        </td>
                        <td className="px-4 py-3 text-slate-800">
                          <span className="block font-medium">
                            {splitFeederName(item.feeder).name}
                          </span>
                          <span className="block font-mono text-xs text-slate-500">
                            {splitFeederName(item.feeder).code}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-800">{item.zone}</td>
                        <td className="px-4 py-3 text-slate-800 max-w-xs">{item.reason}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                          {formatDisplayDate(item.from)}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                          {formatDisplayDate(item.to)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-[#0F4C81] tabular-nums">
                          {dur}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            className="mr-1.5 inline-flex h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDelete(item)}
                            className="inline-flex h-9 items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
