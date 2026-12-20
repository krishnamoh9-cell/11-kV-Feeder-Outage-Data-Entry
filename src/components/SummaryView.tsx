import React, { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { OutageEntry, shortSubstationName } from '../data/outageData';
import { calcHoursNumber } from '../utils/outageUtils';

interface SummaryViewProps {
  entries: OutageEntry[];
  onGoToEntry: () => void;
}

interface StatRow {
  label: string;
  count: number;
  hours: number;
}

export const SummaryView: React.FC<SummaryViewProps> = ({ entries, onGoToEntry }) => {
  const stats = useMemo(() => {
    let totalHours = 0;
    const subMap = new Map<string, { count: number; hours: number }>();
    const reasonMap = new Map<string, { count: number; hours: number }>();
    const feederSet = new Set<string>();

    for (const e of entries) {
      const h = calcHoursNumber(e.from, e.to);
      totalHours += h;
      if (e.feeder) feederSet.add(e.feeder);

      const s = subMap.get(e.substation) ?? { count: 0, hours: 0 };
      s.count += 1;
      s.hours += h;
      subMap.set(e.substation, s);

      const r = reasonMap.get(e.reason || 'Unspecified') ?? { count: 0, hours: 0 };
      r.count += 1;
      r.hours += h;
      reasonMap.set(e.reason || 'Unspecified', r);
    }

    const bySubstation: StatRow[] = Array.from(subMap.entries())
      .map(([label, v]) => ({ label: shortSubstationName(label), ...v }))
      .sort((a, b) => b.hours - a.hours || b.count - a.count);

    const byReason: StatRow[] = Array.from(reasonMap.entries())
      .map(([label, v]) => ({ label, ...v }))
      .sort((a, b) => b.count - a.count || b.hours - a.hours);

    return {
      totalEntries: entries.length,
      totalHours,
      avgHours: entries.length ? totalHours / entries.length : 0,
      uniqueSubstations: subMap.size,
      uniqueFeeders: feederSet.size,
      bySubstation,
      byReason,
    };
  }, [entries]);

  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
        <h3 className="text-base font-semibold text-slate-900">Summary ready when you are</h3>
        <p className="mt-1.5 text-sm text-slate-600 max-w-sm mx-auto">
          Add outage entries or import an Excel sheet to view substation hours and top fault reasons.
        </p>
        <button
          type="button"
          onClick={onGoToEntry}
          className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#0F4C81] px-5 text-sm font-semibold text-white transition hover:bg-[#0A3761] cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Outage Entry
        </button>
      </div>
    );
  }

  const maxSubHours = Math.max(...stats.bySubstation.map((r) => r.hours), 0.1);
  const maxReasonCount = Math.max(...stats.byReason.map((r) => r.count), 1);

  return (
    <div className="space-y-4">
      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Total Entries</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.totalEntries}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Total Outage Hours</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#0F4C81] tabular-nums">
            {stats.totalHours.toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Average Duration</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.avgHours.toFixed(2)}
            <span className="ml-1 text-xs font-sans font-normal text-slate-500">hrs</span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Substations / Feeders</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.uniqueSubstations}
            <span className="mx-1 text-base font-normal text-slate-400">/</span>
            {stats.uniqueFeeders}
          </p>
        </div>
      </div>

      {/* Breakdowns */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-semibold text-slate-900">By Substation</h3>
          <p className="text-xs text-slate-500 mt-0.5">Sorted by cumulative outage hours</p>
          <div className="mt-4 space-y-3.5">
            {stats.bySubstation.map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-900 truncate">{row.label}</span>
                  <span className="shrink-0 font-mono text-xs text-slate-700 tabular-nums">
                    {row.hours.toFixed(2)} hrs
                    <span className="text-slate-400"> · </span>
                    {row.count}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#0F4C81]"
                    style={{ width: `${Math.max((row.hours / maxSubHours) * 100, 4)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-semibold text-slate-900">By Outage Reason</h3>
          <p className="text-xs text-slate-500 mt-0.5">Most frequent recorded causes</p>
          <div className="mt-4 space-y-3.5">
            {stats.byReason.map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-900 truncate">{row.label}</span>
                  <span className="shrink-0 font-mono text-xs text-slate-700 tabular-nums">
                    {row.count}
                    <span className="text-slate-400"> · </span>
                    {row.hours.toFixed(2)} hrs
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-sky-600"
                    style={{ width: `${Math.max((row.count / maxReasonCount) * 100, 4)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
