import * as XLSX from 'xlsx';
import { OutageEntry, STORAGE_KEY } from '../data/outageData';

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function loadEntries(): OutageEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is OutageEntry =>
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.substation === 'string'
    );
  } catch {
    return [];
  }
}

export function saveEntries(entries: OutageEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function calcHours(fromVal: string, toVal: string): string {
  if (!fromVal || !toVal) return '';
  const s = new Date(fromVal);
  const e = new Date(toVal);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return '';
  return ((e.getTime() - s.getTime()) / 3600000).toFixed(2);
}

export function calcHoursNumber(fromVal: string, toVal: string): number {
  const str = calcHours(fromVal, toVal);
  const num = parseFloat(str);
  return Number.isFinite(num) ? num : 0;
}

export function toDateTimeLocal(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}T${p(
    date.getHours()
  )}:${p(date.getMinutes())}`;
}

export function addMinutesToDateTimeLocal(value: string, minutes: number): string {
  const base = value ? new Date(value) : new Date();
  if (Number.isNaN(base.getTime())) return toDateTimeLocal(new Date());
  const next = new Date(base.getTime() + minutes * 60000);
  return toDateTimeLocal(next);
}

export function formatDisplayDate(dt: string): string {
  if (!dt) return '';
  const d = new Date(dt);
  if (Number.isNaN(d.getTime())) return dt;
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()} ${p(
    d.getHours()
  )}:${p(d.getMinutes())}`;
}

export function formatDurationLabel(hrsStr: string): string {
  const val = parseFloat(hrsStr);
  if (!Number.isFinite(val) || val < 0) return '—';
  const totalMins = Math.round(val * 60);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/**
 * Normalizes date strings from Excel (DD-MM-YYYY HH:mm or ISO or Excel serial)
 * into YYYY-MM-DDTHH:mm suitable for datetime-local inputs.
 */
function normalizeImportedDate(val: unknown): string {
  if (val === undefined || val === null) return '';
  if (typeof val === 'number' && Number.isFinite(val)) {
    // Excel serial date
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed) {
      const p = (n: number) => String(n).padStart(2, '0');
      return `${parsed.y}-${p(parsed.m)}-${p(parsed.d)}T${p(parsed.H)}:${p(parsed.M)}`;
    }
  }
  const str = String(val).trim();
  if (!str) return '';
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(str)) {
    return str.slice(0, 16);
  }
  // Match DD-MM-YYYY HH:mm or DD/MM/YYYY HH:mm
  const dmy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:[\sT]+(\d{1,2}):(\d{2}))?/);
  if (dmy) {
    const p = (n: string) => n.padStart(2, '0');
    return `${dmy[3]}-${p(dmy[2])}-${p(dmy[1])}T${p(dmy[4] ?? '00')}:${p(dmy[5] ?? '00')}`;
  }
  const fallback = new Date(str);
  if (!Number.isNaN(fallback.getTime())) {
    return toDateTimeLocal(fallback);
  }
  return str;
}

export function exportEntriesToExcel(entries: OutageEntry[], filename = 'Feeder_Outage_2021_2026.xlsx'): void {
  const rows = entries.map((r, idx) => ({
    'क्र0सं0': idx + 1,
    'उपकेन्द्र का नाम': r.substation,
    '11 केवी फीडर का नाम': r.feeder,
    'Zone Affected': r.zone,
    'Power Outage Reason': r.reason,
    'Date/Time From': formatDisplayDate(r.from),
    'Date/Time To': formatDisplayDate(r.to),
    'Total Duration (hrs.)': calcHours(r.from, r.to),
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 8 },
    { wch: 28 },
    { wch: 34 },
    { wch: 22 },
    { wch: 36 },
    { wch: 18 },
    { wch: 18 },
    { wch: 16 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Outage_Entries');
  XLSX.writeFile(wb, filename);
}

export async function parseExcelFile(file: File): Promise<OutageEntry[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(new Uint8Array(buffer), { type: 'array' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return [];
  const ws = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1 });
  if (!rows.length) return [];

  const firstCell = String(rows[0]?.[0] ?? '').toLowerCase();
  const secondCell = String(rows[0]?.[1] ?? '').toLowerCase();
  const hasHeader =
    firstCell.includes('क्र') ||
    firstCell.includes('sr') ||
    firstCell.includes('s.no') ||
    firstCell.includes('substation') ||
    firstCell.includes('उपकेन्द्र') ||
    secondCell.includes('उपकेन्द्र') ||
    secondCell.includes('substation');

  const hasSerialColumn =
    firstCell.includes('क्र') || firstCell.includes('sr') || firstCell.includes('s.no');

  const colOffset = hasSerialColumn ? 1 : 0;
  const startIdx = hasHeader ? 1 : 0;
  const imported: OutageEntry[] = [];

  for (let i = startIdx; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.every((c) => c === undefined || c === null || String(c).trim() === '')) {
      continue;
    }
    const substation = String(r[colOffset] ?? '').trim();
    const feeder = String(r[colOffset + 1] ?? '').trim();
    const zone = String(r[colOffset + 2] ?? '').trim();
    const reason = String(r[colOffset + 3] ?? '').trim();
    const from = normalizeImportedDate(r[colOffset + 4]);
    const to = normalizeImportedDate(r[colOffset + 5]);

    if (!substation && !feeder && !zone) continue;

    imported.push({
      id: generateId(),
      substation,
      feeder,
      zone,
      reason,
      from,
      to,
    });
  }

  return imported;
}
