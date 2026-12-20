import React, { useMemo, useState } from 'react';
import { Clock, RotateCcw, Eye, AlertCircle } from 'lucide-react';
import {
  DROPDOWN_DATA,
  OUTAGE_REASONS,
  OutageEntry,
  getFeedersForSubstation,
  shortSubstationName,
  splitFeederName,
} from '../data/outageData';
import {
  addMinutesToDateTimeLocal,
  calcHours,
  formatDurationLabel,
  toDateTimeLocal,
} from '../utils/outageUtils';

export interface EntryDraft {
  substation: string;
  feeder: string;
  zone: string;
  reason: string;
  from: string;
  to: string;
}

interface EntryFormProps {
  draft: EntryDraft;
  editingId: string | null;
  recentZones: string[];
  onChange: (next: EntryDraft) => void;
  onReset: () => void;
  onCancelEdit: () => void;
  onPreview: (draft: EntryDraft) => void;
}

const DURATION_PRESETS = [
  { label: '+15m', minutes: 15 },
  { label: '+30m', minutes: 30 },
  { label: '+1h', minutes: 60 },
  { label: '+2h', minutes: 120 },
  { label: '+3h', minutes: 180 },
];

export const EntryForm: React.FC<EntryFormProps> = ({
  draft,
  editingId,
  recentZones,
  onChange,
  onReset,
  onCancelEdit,
  onPreview,
}) => {
  const [formError, setFormError] = useState<string | null>(null);

  const substations = useMemo(() => {
    const list = [...DROPDOWN_DATA.substations];
    if (draft.substation && !list.includes(draft.substation)) {
      list.unshift(draft.substation);
    }
    return list;
  }, [draft.substation]);

  const feeders = useMemo(() => {
    const list = [...getFeedersForSubstation(draft.substation)];
    if (draft.feeder && !list.includes(draft.feeder)) {
      list.unshift(draft.feeder);
    }
    return list;
  }, [draft.substation, draft.feeder]);

  const reasons = useMemo(() => {
    const list = [...OUTAGE_REASONS];
    if (draft.reason && !list.includes(draft.reason)) {
      list.unshift(draft.reason);
    }
    return list;
  }, [draft.reason]);

  const durationHrs = calcHours(draft.from, draft.to);
  const hasInvalidRange =
    Boolean(draft.from && draft.to) && new Date(draft.to) < new Date(draft.from);

  const handleSubstationChange = (sub: string) => {
    const nextFeeders = getFeedersForSubstation(sub);
    onChange({
      ...draft,
      substation: sub,
      feeder: nextFeeders[0] ?? '',
    });
    setFormError(null);
  };

  const handleSetFromNow = () => {
    const now = toDateTimeLocal(new Date());
    onChange({ ...draft, from: now });
    setFormError(null);
  };

  const handleSetToNow = () => {
    const now = toDateTimeLocal(new Date());
    onChange({ ...draft, to: now });
    setFormError(null);
  };

  const handlePresetMinutes = (minutes: number) => {
    const baseFrom = draft.from || toDateTimeLocal(new Date());
    onChange({
      ...draft,
      from: baseFrom,
      to: addMinutesToDateTimeLocal(baseFrom, minutes),
    });
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.substation) {
      setFormError('Please select a substation.');
      return;
    }
    if (!draft.feeder) {
      setFormError('Please select an 11 kV feeder.');
      return;
    }
    if (!draft.zone.trim()) {
      setFormError('Please enter the affected zone.');
      return;
    }
    if (!draft.from || !draft.to) {
      setFormError('Please fill both start and end date/time.');
      return;
    }
    if (new Date(draft.to) < new Date(draft.from)) {
      setFormError('End time (Date/Time To) must be after start time (Date/Time From).');
      return;
    }
    setFormError(null);
    onPreview({ ...draft, zone: draft.zone.trim() });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3.5 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {editingId ? 'Edit Outage Entry' : 'New Outage Entry'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select substation to filter 11 kV feeders · All fields required
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-500 block">Duration</span>
            <span
              className={`font-mono text-lg font-semibold tabular-nums ${
                hasInvalidRange ? 'text-red-700' : 'text-[#0F4C81]'
              }`}
            >
              {durationHrs ? `${durationHrs} hrs` : '0.00 hrs'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Substation */}
          <div className="space-y-1.5">
            <label
              htmlFor="f_substation"
              className="block text-sm font-medium text-slate-700"
            >
              उपकेन्द्र का नाम <span className="text-slate-500 font-normal">(Substation)</span>
            </label>
            <select
              id="f_substation"
              value={draft.substation}
              onChange={(e) => handleSubstationChange(e.target.value)}
              className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
              required
            >
              {substations.map((s) => (
                <option key={s} value={s}>
                  {shortSubstationName(s)} ({s.split('_').pop()})
                </option>
              ))}
            </select>
          </div>

          {/* 11 kV Feeder */}
          <div className="space-y-1.5">
            <label htmlFor="f_feeder" className="block text-sm font-medium text-slate-700">
              11 केवी फीडर का नाम <span className="text-slate-500 font-normal">(Feeder)</span>
            </label>
            <select
              id="f_feeder"
              value={draft.feeder}
              onChange={(e) => onChange({ ...draft, feeder: e.target.value })}
              className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
              required
            >
              {feeders.map((f) => {
                const { name, code } = splitFeederName(f);
                return (
                  <option key={f} value={f}>
                    {name}{code ? ` — ${code}` : ''}
                  </option>
                );
              })}
            </select>
            <p className="text-xs text-slate-500">
              {feeders.length} feeders available under {shortSubstationName(draft.substation)}
            </p>
          </div>

          {/* Zone Affected */}
          <div className="space-y-1.5">
            <label htmlFor="f_zone" className="block text-sm font-medium text-slate-700">
              Zone Affected <span className="text-slate-500 font-normal">(प्रभावित क्षेत्र/फीडर)</span>
            </label>
            <input
              id="f_zone"
              type="text"
              value={draft.zone}
              onChange={(e) => {
                onChange({ ...draft, zone: e.target.value });
                setFormError(null);
              }}
              placeholder="Enter affected zone or village"
              autoComplete="off"
              className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
              required
            />
            {recentZones.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
                <span className="text-xs text-slate-500 shrink-0">Recent:</span>
                {recentZones.map((zone) => (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => onChange({ ...draft, zone })}
                    className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100 cursor-pointer"
                  >
                    {zone}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Power Outage Reason */}
          <div className="space-y-1.5">
            <label htmlFor="f_reason" className="block text-sm font-medium text-slate-700">
              Power Outage Reason{' '}
              <span className="text-slate-500 font-normal">(विद्युत व्यवधान का कारण)</span>
            </label>
            <select
              id="f_reason"
              value={draft.reason}
              onChange={(e) => onChange({ ...draft, reason: e.target.value })}
              className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
              required
            >
              {reasons.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {/* Date/Time From */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="f_from" className="text-sm font-medium text-slate-700">
                Date/Time From <span className="text-slate-500 font-normal">(प्रारम्भ)</span>
              </label>
              <button
                type="button"
                onClick={handleSetFromNow}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[#0F4C81] transition hover:bg-[#EBF3FA] cursor-pointer"
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Set Now
              </button>
            </div>
            <input
              id="f_from"
              type="datetime-local"
              value={draft.from}
              onChange={(e) => {
                onChange({ ...draft, from: e.target.value });
                setFormError(null);
              }}
              className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-sm text-slate-900 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
              required
            />
          </div>

          {/* Date/Time To */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="f_to" className="text-sm font-medium text-slate-700">
                Date/Time To <span className="text-slate-500 font-normal">(समाप्ति)</span>
              </label>
              <button
                type="button"
                onClick={handleSetToNow}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[#0F4C81] transition hover:bg-[#EBF3FA] cursor-pointer"
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Set Now
              </button>
            </div>
            <input
              id="f_to"
              type="datetime-local"
              value={draft.to}
              onChange={(e) => {
                onChange({ ...draft, to: e.target.value });
                setFormError(null);
              }}
              className={`h-12 w-full rounded-xl border bg-white px-3.5 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                hasInvalidRange
                  ? 'border-red-400 focus:border-red-600 focus:ring-red-200'
                  : 'border-slate-300 focus:border-[#0F4C81] focus:ring-[#0F4C81]/20'
              }`}
              required
            />
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
              <span className="text-xs text-slate-500 shrink-0">Quick:</span>
              {DURATION_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handlePresetMinutes(preset.minutes)}
                  className="shrink-0 min-h-[34px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-mono font-medium text-slate-800 transition hover:bg-slate-100 active:scale-[0.97] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Read-only Duration bar */}
        <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 border border-slate-200">
          <span className="text-sm font-medium text-slate-700">
            Total Duration <span className="text-slate-500 font-normal">(कुल अवधि घंटों में)</span>
          </span>
          <div className="text-right">
            <span
              className={`font-mono text-base font-semibold tabular-nums ${
                hasInvalidRange ? 'text-red-700' : 'text-[#0F4C81]'
              }`}
            >
              {hasInvalidRange ? 'Invalid range' : `${durationHrs || '0.00'} hrs`}
            </span>
            {!hasInvalidRange && durationHrs && parseFloat(durationHrs) > 0 && (
              <span className="block text-xs text-slate-500 tabular-nums">
                {formatDurationLabel(durationHrs)}
              </span>
            )}
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="submit"
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#0F4C81] px-5 text-sm font-semibold text-white transition hover:bg-[#0A3761] active:scale-[0.98] cursor-pointer"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            {editingId ? 'Preview & Update' : 'Preview & Save'}
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              if (editingId) {
                onCancelEdit();
              } else {
                onReset();
              }
            }}
            className="flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 active:scale-[0.98] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            {editingId ? 'Cancel Edit' : 'Clear Form'}
          </button>
        </div>
      </div>
    </form>
  );
};

export function createInitialDraft(substation?: string): EntryDraft {
  const defaultSub =
    substation && DROPDOWN_DATA.substations.includes(substation)
      ? substation
      : DROPDOWN_DATA.substations[0] ?? '';
  const defaultFeeders = getFeedersForSubstation(defaultSub);
  return {
    substation: defaultSub,
    feeder: defaultFeeders[0] ?? '',
    zone: '',
    reason: OUTAGE_REASONS[0] ?? '',
    from: '',
    to: '',
  };
}

export function entryToDraft(entry: OutageEntry): EntryDraft {
  return {
    substation: entry.substation,
    feeder: entry.feeder,
    zone: entry.zone,
    reason: entry.reason,
    from: entry.from,
    to: entry.to,
  };
}
