'use client';
import { useMemo, useState } from 'react';
import { Plus, Trash2, CalendarPlus, Download } from 'lucide-react';
import { Panel, Field, Num, Stat, inputCls, btnCls, btnPrimaryCls, download, toCSV, toICS, parseDate, addMonths, addDays, todayUTC, daysBetween, fmt, iso } from './ui';
import { track } from './LeadCTA';

const TYPES = ['UT flaw detector', 'UT thickness gauge', 'PAUT instrument', 'Probe / transducer', 'Calibration block', 'MT yoke', 'UV-A lamp / light meter', 'Densitometer', 'Survey meter', 'Sealed source leak test', 'Exposure device maintenance', 'Pocket dosimeter / alarm ratemeter', 'Eddy current instrument', 'Hardness tester', 'Other'];
// US NRC 10 CFR Part 34 maxima for industrial radiography (34.25, 34.27, 34.31). Others: set from your procedure.
const DEFAULT_MONTHS: Record<string, number> = { 'Survey meter': 6, 'Sealed source leak test': 6, 'Exposure device maintenance': 3 };
interface Item { id: number; type: string; ident: string; last: string; months: number }

export default function CalibrationPlanner() {
  const t0 = todayUTC();
  const [items, setItems] = useState<Item[]>([
    { id: 1, type: 'UT flaw detector', ident: 'SN 10234', last: iso(addMonths(t0, -11)), months: 12 },
    { id: 2, type: 'Survey meter', ident: 'SM-07', last: iso(addMonths(t0, -7)), months: 6 },
  ]);
  const [warn, setWarn] = useState(30);
  const [used, setUsed] = useState(false);
  const upd = (id: number, p: Partial<Item>) => { setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x))); if (!used) { setUsed(true); track('lead_tool_use', { tool: 'calibration-due-date-planner' }); } };
  const rows = useMemo(() => items.map((it) => {
    const l = parseDate(it.last); const due = l && it.months > 0 ? addDays(addMonths(l, it.months), -1) : null;
    const days = due ? daysBetween(t0, due) : NaN;
    const st = !due ? 'none' : days < 0 ? 'overdue' : days <= warn ? 'due' : 'ok';
    return { it, due, days, st };
  }).sort((a, b) => (a.due?.getTime() ?? Infinity) - (b.due?.getTime() ?? Infinity)), [items, warn, t0]);
  const counts = { overdue: rows.filter((r) => r.st === 'overdue').length, due: rows.filter((r) => r.st === 'due').length, ok: rows.filter((r) => r.st === 'ok').length };
  const badge = { overdue: 'bg-red-100 text-red-700', due: 'bg-amber-100 text-amber-800', ok: 'bg-emerald-100 text-emerald-700', none: 'bg-slate-100 text-slate-500' } as const;
  return (
    <Panel title="Equipment register" actions={
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnCls} onClick={() => { download('ndt-calibration-due.ics', toICS(rows.filter((r) => r.due).map((r) => ({ title: `Calibration due: ${r.it.type} ${r.it.ident}`, date: r.due as Date, description: `Interval ${r.it.months} months` }))), 'text/calendar'); track('lead_tool_export', { tool: 'calibration-due-date-planner', kind: 'ics' }); }}><CalendarPlus className="h-4 w-4" />Calendar (.ics)</button>
        <button type="button" className={btnCls} onClick={() => { download('ndt-calibration-register.csv', toCSV([['Type', 'ID / serial', 'Last calibrated', 'Interval (months)', 'Due', 'Days left', 'Status'], ...rows.map((r) => [r.it.type, r.it.ident, r.it.last, r.it.months, r.due ? iso(r.due) : '', Number.isFinite(r.days) ? r.days : '', r.st])]), 'text/csv'); track('lead_tool_export', { tool: 'calibration-due-date-planner', kind: 'csv' }); }}><Download className="h-4 w-4" />CSV</button>
      </div>}>
      <div className="mb-4 grid gap-3 sm:grid-cols-4">
        <Stat label="Overdue" value={counts.overdue} tone={counts.overdue ? 'bad' : 'default'} />
        <Stat label={`Due within ${warn} days`} value={counts.due} tone={counts.due ? 'warn' : 'default'} />
        <Stat label="In date" value={counts.ok} tone="good" />
        <Field label="Warning window (days)"><Num value={warn} onChange={(n) => setWarn(Number.isFinite(n) ? n : 0)} min={0} /></Field>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead><tr className="border-b text-left text-slate-500"><th className="py-2">Type</th><th>ID / serial</th><th>Last calibrated</th><th>Interval (months)</th><th>Due</th><th>Status</th><th /></tr></thead>
          <tbody>{rows.map(({ it, due, days, st }) => (
            <tr key={it.id} className="border-b border-slate-100 align-middle">
              <td className="py-2 pr-2"><select className={inputCls} value={it.type} onChange={(e) => upd(it.id, { type: e.target.value, ...(DEFAULT_MONTHS[e.target.value] ? { months: DEFAULT_MONTHS[e.target.value] } : {}) })}>{TYPES.map((x) => <option key={x}>{x}</option>)}</select></td>
              <td className="pr-2"><input className={inputCls} value={it.ident} onChange={(e) => upd(it.id, { ident: e.target.value })} /></td>
              <td className="pr-2"><input type="date" className={inputCls} value={it.last} onChange={(e) => upd(it.id, { last: e.target.value })} /></td>
              <td className="w-28 pr-2"><Num value={it.months} onChange={(n) => upd(it.id, { months: n })} min={1} /></td>
              <td className="whitespace-nowrap pr-2 font-medium">{fmt(due)}</td>
              <td className="pr-2"><span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${badge[st as keyof typeof badge]}`}>{st === 'overdue' ? `Overdue ${-days} d` : st === 'due' ? `${days} d left` : st === 'ok' ? `${days} d left` : '—'}</span></td>
              <td><button type="button" aria-label="Remove" className="text-slate-400 hover:text-red-600" onClick={() => setItems((xs) => xs.filter((x) => x.id !== it.id))}><Trash2 className="h-4 w-4" /></button></td>
            </tr>))}</tbody>
        </table>
      </div>
      <button type="button" className={`${btnPrimaryCls} mt-4`} onClick={() => setItems((xs) => [...xs, { id: Date.now(), type: 'Other', ident: '', last: iso(t0), months: 12 }])}><Plus className="h-4 w-4" />Add equipment</button>
      <p className="mt-3 text-xs text-slate-500">Set each interval from your procedure, the governing code or the manufacturer. Survey meter (6 months), sealed-source leak test (6 months) and exposure-device maintenance (3 months) default to the US NRC 10 CFR Part 34 maximums; Agreement State rules may differ. Nothing you enter leaves your browser.</p>
    </Panel>
  );
}
