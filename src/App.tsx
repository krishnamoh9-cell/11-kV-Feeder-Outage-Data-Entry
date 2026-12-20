import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  PlusCircle,
  ClipboardList,
  BarChart3,
  FileSpreadsheet,
  Check,
  Pencil,
  Trash2,
} from 'lucide-react';
import {
  OutageEntry,
  shortSubstationName,
  splitFeederName,
} from './data/outageData';
import {
  calcHours,
  exportEntriesToExcel,
  formatDisplayDate,
  generateId,
  loadEntries,
  parseExcelFile,
  saveEntries,
} from './utils/outageUtils';
import {
  EntryDraft,
  EntryForm,
  createInitialDraft,
  entryToDraft,
} from './components/EntryForm';
import { LogView } from './components/LogView';
import { SummaryView } from './components/SummaryView';
import { ExcelView } from './components/ExcelView';
import { BottomSheet } from './components/BottomSheet';
import {
  OfflineIndicator,
  PWAInstallHeaderButton,
} from './components/PWAComponents';

type TabId = 'entry' | 'log' | 'summary' | 'excel';

const LAST_SUB_KEY = 'feeder_outage_last_substation';

export default function App() {
  const [entries, setEntries] = useState<OutageEntry[]>(() => loadEntries());
  const [activeTab, setActiveTab] = useState<TabId>('entry');
  const [draft, setDraft] = useState<EntryDraft>(() => {
    try {
      const savedSub = localStorage.getItem(LAST_SUB_KEY) ?? undefined;
      return createInitialDraft(savedSub);
    } catch {
      return createInitialDraft();
    }
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingPreview, setPendingPreview] = useState<EntryDraft | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OutageEntry | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveEntries(entries);
  }, [entries]);

  useEffect(() => {
    try {
      if (draft.substation) {
        localStorage.setItem(LAST_SUB_KEY, draft.substation);
      }
    } catch {
      // Ignore storage errors
    }
  }, [draft.substation]);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const recentZones = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (let i = entries.length - 1; i >= 0 && list.length < 5; i--) {
      const z = entries[i]?.zone?.trim();
      if (z && !seen.has(z.toLowerCase())) {
        seen.add(z.toLowerCase());
        list.push(z);
      }
    }
    return list;
  }, [entries]);

  const recentEntries = useMemo(() => entries.slice(-4).reverse(), [entries]);

  const handleConfirmSave = () => {
    if (!pendingPreview) return;
    if (editingId) {
      const updated: OutageEntry = { id: editingId, ...pendingPreview };
      setEntries((prev) => prev.map((e) => (e.id === editingId ? updated : e)));
      setEditingId(null);
      showToast('Outage entry updated');
    } else {
      const created: OutageEntry = { id: generateId(), ...pendingPreview };
      setEntries((prev) => [...prev, created]);
      showToast('Outage entry saved');
    }
    const keepSub = pendingPreview.substation;
    setPendingPreview(null);
    setDraft(createInitialDraft(keepSub));
  };

  const handleEditEntry = (entry: OutageEntry) => {
    setEditingId(entry.id);
    setDraft(entryToDraft(entry));
    setActiveTab('entry');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetForm = () => {
    setEditingId(null);
    setDraft(createInitialDraft(draft.substation));
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    setEntries((prev) => prev.filter((e) => e.id !== deleteTarget.id));
    if (editingId === deleteTarget.id) {
      setEditingId(null);
      setDraft(createInitialDraft(draft.substation));
    }
    setDeleteTarget(null);
    showToast('Entry deleted');
  };

  const handleConfirmClearAll = () => {
    setEntries([]);
    setEditingId(null);
    setDraft(createInitialDraft(draft.substation));
    setConfirmClearAll(false);
    showToast('All saved entries cleared');
  };

  const handleExportList = (list: OutageEntry[], label?: string) => {
    if (!list.length) {
      showToast('No entries to export');
      return;
    }
    const safeLabel = label ? `_${label.replace(/[^a-zA-Z0-9]+/g, '_')}` : '';
    exportEntriesToExcel(list, `Feeder_Outage${safeLabel}_2021_2026.xlsx`);
    showToast(`Exported ${list.length} ${list.length === 1 ? 'entry' : 'entries'} to Excel`);
  };

  const handleExportSubstation = (substation: string) => {
    const filtered = entries.filter((e) => e.substation === substation);
    handleExportList(filtered, shortSubstationName(substation));
  };

  const handleImportFile = async (file: File) => {
    try {
      const imported = await parseExcelFile(file);
      if (!imported.length) {
        showToast('No valid rows found in file');
        return;
      }
      setEntries((prev) => [...prev, ...imported]);
      showToast(`Imported ${imported.length} ${imported.length === 1 ? 'entry' : 'entries'}`);
      setActiveTab('log');
    } catch {
      showToast('Could not read Excel or CSV file');
    }
  };

  const navItems: { id: TabId; label: string; icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }> }[] = [
    { id: 'entry', label: 'Entry', icon: PlusCircle },
    { id: 'log', label: 'Log', icon: ClipboardList },
    { id: 'summary', label: 'Summary', icon: BarChart3 },
    { id: 'excel', label: 'Excel', icon: FileSpreadsheet },
  ];

  const previewDur = pendingPreview ? calcHours(pendingPreview.from, pendingPreview.to) || '0.00' : '0.00';

  return (
    <div className="min-h-dvh bg-[#F4F6F9] text-slate-900 flex flex-col">
      {/* Compact Top Bar (<= 52px on mobile, clean 3-zone on desktop) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-[52px] max-w-7xl items-center justify-between gap-4 px-4 lg:h-16 lg:gap-8 lg:px-6">
          {/* Zone 1: Single-line wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('entry')}
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer lg:text-lg"
          >
            11 kV Feeder Outage
          </button>

          {/* Zone 2: Desktop single-line nav links */}
          <nav
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
            aria-label="Primary navigation"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active ? 'text-[#0F4C81] font-semibold' : 'hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {item.id === 'log' && entries.length > 0 ? ` (${entries.length})` : ''}
                  {active && (
                    <span
                      className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#0F4C81]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single contextual action */}
          <div className="flex items-center shrink-0">
            <PWAInstallHeaderButton />
          </div>
        </div>
        <OfflineIndicator />
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-4 pb-24 lg:px-6 lg:pt-6 lg:pb-12">
        {activeTab === 'entry' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(320px,1fr)] lg:items-start">
            <EntryForm
              draft={draft}
              editingId={editingId}
              recentZones={recentZones}
              onChange={setDraft}
              onReset={handleResetForm}
              onCancelEdit={handleResetForm}
              onPreview={(validated) => setPendingPreview(validated)}
            />

            {/* Right column on desktop / compact preview below form on mobile */}
            <aside className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                <h3 className="text-base font-semibold text-slate-900">Recent Entries</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('log')}
                  className="text-xs font-semibold text-[#0F4C81] hover:underline whitespace-nowrap cursor-pointer"
                >
                  View all ({entries.length})
                </button>
              </div>

              {recentEntries.length === 0 ? (
                <p className="py-6 text-sm text-slate-500">
                  Saved entries will appear here for quick review and editing.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {recentEntries.map((item) => {
                    const dur = calcHours(item.from, item.to) || '—';
                    return (
                      <li key={item.id} className="py-3 first:pt-3 last:pb-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs text-slate-500 truncate">
                              {shortSubstationName(item.substation)}
                            </p>
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {splitFeederName(item.feeder).name}
                            </p>
                            <p className="text-xs text-slate-600 truncate mt-0.5">
                              {item.zone} · {formatDisplayDate(item.from)}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-sm font-semibold text-[#0F4C81] tabular-nums">
                            {dur === '—' ? '—' : `${dur}h`}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center gap-3 text-xs font-semibold">
                          <button
                            type="button"
                            onClick={() => handleEditEntry(item)}
                            className="inline-flex items-center gap-1 text-slate-700 hover:text-[#0F4C81] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="inline-flex items-center gap-1 text-red-700 hover:text-red-900 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </aside>
          </div>
        )}

        {activeTab === 'log' && (
          <LogView
            entries={entries}
            onEdit={handleEditEntry}
            onRequestDelete={setDeleteTarget}
            onQuickExport={handleExportList}
            onGoToEntry={() => setActiveTab('entry')}
          />
        )}

        {activeTab === 'summary' && (
          <SummaryView
            entries={entries}
            onGoToEntry={() => setActiveTab('entry')}
          />
        )}

        {activeTab === 'excel' && (
          <ExcelView
            entries={entries}
            onExportAll={() => handleExportList(entries)}
            onExportSubstation={handleExportSubstation}
            onImportFile={handleImportFile}
            onRequestClearAll={() => setConfirmClearAll(true)}
          />
        )}
      </main>

      {/* Fixed Mobile Bottom Tab Bar (64px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe lg:hidden"
      >
        <div className="grid h-16 grid-cols-4 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0 });
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex h-full min-h-[44px] flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-[#0F4C81]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-[22px] w-[22px]" aria-hidden={true} />
                <span className={`text-[11px] leading-none tracking-tight ${active ? 'font-semibold' : 'font-medium'}`}>
                  {item.id === 'log' && entries.length > 0 ? `Log (${entries.length})` : item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Preview & Confirm Bottom Sheet */}
      <BottomSheet
        open={Boolean(pendingPreview)}
        title="Check Details Before Saving"
        onClose={() => setPendingPreview(null)}
        footer={
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <button
              type="button"
              onClick={handleConfirmSave}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#0F4C81] px-4 text-sm font-semibold text-white transition hover:bg-[#0A3761] active:scale-[0.98] cursor-pointer"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              {editingId ? 'Confirm & Update' : 'Confirm & Save'}
            </button>
            <button
              type="button"
              onClick={() => setPendingPreview(null)}
              className="flex h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 cursor-pointer"
            >
              Back to Edit
            </button>
          </div>
        }
      >
        {pendingPreview && (
          <dl className="divide-y divide-slate-100 text-sm">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500 shrink-0">उपकेन्द्र का नाम</dt>
              <dd className="text-right font-medium text-slate-900 break-words">
                {pendingPreview.substation}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500 shrink-0">11 केवी फीडर</dt>
              <dd className="text-right font-medium text-slate-900 break-words">
                {pendingPreview.feeder}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500 shrink-0">Zone Affected</dt>
              <dd className="text-right font-medium text-slate-900 break-words">
                {pendingPreview.zone}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500 shrink-0">Reason</dt>
              <dd className="text-right font-medium text-slate-900 break-words">
                {pendingPreview.reason}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500 shrink-0">Date/Time From</dt>
              <dd className="text-right font-mono text-slate-900 tabular-nums">
                {formatDisplayDate(pendingPreview.from)}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500 shrink-0">Date/Time To</dt>
              <dd className="text-right font-mono text-slate-900 tabular-nums">
                {formatDisplayDate(pendingPreview.to)}
              </dd>
            </div>
            <div className="pt-3 flex justify-between gap-4 items-baseline">
              <dt className="font-semibold text-slate-800">Total Duration</dt>
              <dd className="text-right font-mono text-lg font-semibold text-[#0F4C81] tabular-nums">
                {previewDur} hrs
              </dd>
            </div>
          </dl>
        )}
      </BottomSheet>

      {/* Delete Entry Confirmation Sheet */}
      <BottomSheet
        open={Boolean(deleteTarget)}
        title="Delete Outage Entry?"
        onClose={() => setDeleteTarget(null)}
        footer={
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="flex h-12 flex-1 items-center justify-center rounded-xl bg-red-700 px-4 text-sm font-semibold text-white transition hover:bg-red-800 cursor-pointer"
            >
              Delete Entry
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="flex h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        }
      >
        {deleteTarget && (
          <p className="text-sm text-slate-700">
            Remove the entry for{' '}
            <strong className="text-slate-900">
              {shortSubstationName(deleteTarget.substation)} — {splitFeederName(deleteTarget.feeder).name}
            </strong>{' '}
            ({formatDisplayDate(deleteTarget.from)})? This cannot be undone.
          </p>
        )}
      </BottomSheet>

      {/* Clear All Confirmation Sheet */}
      <BottomSheet
        open={confirmClearAll}
        title="Delete All Entries?"
        onClose={() => setConfirmClearAll(false)}
        footer={
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <button
              type="button"
              onClick={handleConfirmClearAll}
              className="flex h-12 flex-1 items-center justify-center rounded-xl bg-red-700 px-4 text-sm font-semibold text-white transition hover:bg-red-800 cursor-pointer"
            >
              Delete All ({entries.length})
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearAll(false)}
              className="flex h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        }
      >
        <p className="text-sm text-slate-700">
          This will permanently delete all{' '}
          <strong className="text-slate-900 tabular-nums">{entries.length}</strong> saved outage entries from this device. Export an Excel backup first if you need to keep them.
        </p>
      </BottomSheet>

      {/* Transient Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg animate-toast-pop whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
