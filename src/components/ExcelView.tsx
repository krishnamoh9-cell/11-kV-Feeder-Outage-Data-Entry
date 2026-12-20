import React, { useMemo, useRef, useState } from 'react';
import { Download, Upload, Trash2, FileSpreadsheet } from 'lucide-react';
import { OutageEntry, shortSubstationName } from '../data/outageData';
import { calcHoursNumber } from '../utils/outageUtils';
import { PWAInstallCard } from './PWAComponents';

interface ExcelViewProps {
  entries: OutageEntry[];
  onExportAll: () => void;
  onExportSubstation: (substation: string) => void;
  onImportFile: (file: File) => Promise<void>;
  onRequestClearAll: () => void;
}

export const ExcelView: React.FC<ExcelViewProps> = ({
  entries,
  onExportAll,
  onExportSubstation,
  onImportFile,
  onRequestClearAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importing, setImporting] = useState(false);

  const totalHours = useMemo(
    () => entries.reduce((acc, e) => acc + calcHoursNumber(e.from, e.to), 0),
    [entries]
  );

  const substationsPresent = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of entries) {
      map.set(e.substation, (map.get(e.substation) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [entries]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      await onImportFile(file);
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        {/* Export */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EBF3FA] text-[#0F4C81]">
              <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-slate-900">Export Excel (.xlsx)</h3>
              <p className="mt-0.5 text-sm text-slate-600 tabular-nums">
                {entries.length} {entries.length === 1 ? 'entry' : 'entries'} ·{' '}
                {totalHours.toFixed(2)} hrs total ready to download offline
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={entries.length === 0}
            onClick={onExportAll}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0F4C81] text-sm font-semibold text-white transition hover:bg-[#0A3761] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export All Entries (.xlsx)
          </button>

          {substationsPresent.length > 1 && (
            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="text-xs font-medium text-slate-500 mb-2">
                Export single substation sheet
              </p>
              <div className="flex flex-wrap gap-2">
                {substationsPresent.map(([sub, count]) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => onExportSubstation(sub)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    {shortSubstationName(sub)} ({count})
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Import */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-semibold text-slate-900">Import Excel or CSV</h3>
          <p className="mt-1 text-sm text-slate-600">
            Load `.xlsx`, `.xls`, or `.csv` sheets directly on your phone. Works with both the exported 8-column format and the 6-column format.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />

          <button
            type="button"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 transition hover:bg-slate-50 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            {importing ? 'Reading file...' : 'Choose Excel / CSV File'}
          </button>
        </section>
      </div>

      <div className="space-y-4">
        {/* Install Mobile App */}
        <PWAInstallCard />

        {/* Data Management */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-semibold text-slate-900">Device Storage</h3>
          <p className="mt-1 text-sm text-slate-600">
            All outage records are stored offline in this browser under your local register so they remain available without mobile signal. Export Excel regularly as a backup.
          </p>

          <div className="mt-4 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={entries.length === 0}
              onClick={onRequestClearAll}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 text-sm font-semibold text-red-700 transition hover:bg-red-100 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete All Saved Entries
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
