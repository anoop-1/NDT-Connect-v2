'use client';
import type { ReactNode } from 'react';

export const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20';
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}
export function Num({ value, onChange, step = 'any', min, ...rest }: { value: number; onChange: (n: number) => void; step?: string; min?: number; 'aria-label'?: string }) {
  return <input type="number" inputMode="decimal" className={inputCls} value={Number.isFinite(value) ? value : ''} step={step} min={min}
    onChange={(e) => onChange(e.target.value === '' ? NaN : Number(e.target.value))} {...rest} />;
}
export function Stat({ label, value, sub, tone = 'default' }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'default' | 'good' | 'warn' | 'bad' }) {
  const t = { default: 'border-slate-200 bg-white', good: 'border-emerald-200 bg-emerald-50', warn: 'border-amber-200 bg-amber-50', bad: 'border-red-200 bg-red-50' }[tone];
  return (
    <div className={`rounded-xl border p-4 ${t}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-600">{sub}</p>}
    </div>
  );
}
export function Panel({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold text-slate-900">{title}</h2>{actions}</div>
      {children}
    </section>
  );
}
export const btnCls = 'inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-brand hover:text-brand';
export const btnPrimaryCls = 'inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-white hover:bg-brand-dark';

export function download(filename: string, content: string, type = 'text/plain') {
  const blob = new Blob([content], { type: type + ';charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function toCSV(rows: (string | number)[][]) {
  return rows.map((r) => r.map((v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n');
}
const icsDate = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, '');
export function toICS(events: { title: string; date: Date; description?: string }[]) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const esc = (s: string) => s.replace(/[\\;,]/g, (m) => '\\' + m).replace(/\n/g, '\\n');
  const ev = events.map((e, i) => {
    const end = new Date(e.date); end.setUTCDate(end.getUTCDate() + 1);
    return ['BEGIN:VEVENT', `UID:${icsDate(e.date)}-${i}-${Math.random().toString(36).slice(2)}@ndt-connect.com`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDate(e.date)}`, `DTEND;VALUE=DATE:${icsDate(end)}`, `SUMMARY:${esc(e.title)}`,
      `DESCRIPTION:${esc((e.description || '') + '\nPlanned with NDT-Connect free tools: https://ndt-connect.com/tools')}`,
      'BEGIN:VALARM', 'TRIGGER:-P30D', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'END:VALARM', 'END:VEVENT'].join('\r\n');
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NDT-Connect//Lead Tools//EN', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n');
}
/** Date helpers working in UTC to avoid DST drift. */
export const parseDate = (s: string) => { const [y, m, d] = s.split('-').map(Number); return y ? new Date(Date.UTC(y, (m || 1) - 1, d || 1)) : null; };
export const addMonths = (d: Date, n: number) => { const r = new Date(d); const day = r.getUTCDate(); r.setUTCDate(1); r.setUTCMonth(r.getUTCMonth() + n); const last = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate(); r.setUTCDate(Math.min(day, last)); return r; };
export const addDays = (d: Date, n: number) => { const r = new Date(d); r.setUTCDate(r.getUTCDate() + n); return r; };
export const endOfMonth = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
export const todayUTC = () => { const n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())); };
export const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86400000);
export const fmt = (d: Date | null) => d ? d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }) : '—';
export const iso = (d: Date) => d.toISOString().slice(0, 10);
