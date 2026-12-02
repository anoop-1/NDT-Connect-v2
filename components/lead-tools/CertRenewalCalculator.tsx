'use client';
import { useMemo, useState } from 'react';
import { Plus, Trash2, CalendarPlus, Download } from 'lucide-react';
import { Panel, Field, inputCls, btnCls, btnPrimaryCls, download, toCSV, toICS, parseDate, addMonths, addDays, endOfMonth, todayUTC, daysBetween, fmt, iso } from './ui';
import { track } from './LeadCTA';

type Scheme = 'snt' | 'cp189' | 'iso9712' | 'asnt3' | 'asnt9712';
const SCHEMES: Record<Scheme, string> = {
  snt: 'Employer — SNT-TC-1A written practice',
  cp189: 'Employer — ANSI/ASNT CP-189',
  iso9712: 'Third party — ISO 9712 (PCN, CSWIP, NRCan…)',
  asnt3: 'ASNT NDT Level III',
  asnt9712: 'ASNT 9712 Level II / III',
};
interface Row { id: number; label: string; scheme: Scheme; certDate: string; interval: number; period: 1 | 2; eyeDate: string }
const blank = (id: number): Row => ({ id, label: '', scheme: 'snt', certDate: '', interval: 5, period: 1, eyeDate: '' });

interface Out { row: Row; expiry: Date | null; windowOpens: Date | null; action: string; note: string; eyeDue: Date | null }
function compute(r: Row): Out {
  const c = parseDate(r.certDate); const eye = parseDate(r.eyeDate);
  const eyeDue = eye ? addDays(addMonths(eye, 12), -1) : null;
  if (!c) return { row: r, expiry: null, windowOpens: null, action: '—', note: 'Enter the certification date.', eyeDue };
  switch (r.scheme) {
    case 'snt': case 'cp189': {
      const exp = addDays(addMonths(c, 12 * r.interval), -1);
      return { row: r, expiry: exp, windowOpens: addDays(exp, -90), eyeDue,
        action: r.scheme === 'cp189' ? 'Recertify (re-examination)' : 'Recertify per written practice',
        note: r.scheme === 'cp189' ? 'CP-189 recertification commonly requires re-examination; check your procedure.' : 'Interval and method (performance evidence or re-exam) are set by your employer’s written practice.' };
    }
    case 'iso9712': {
      const exp = addDays(addMonths(c, 60), -1);
      return { row: r, expiry: exp, windowOpens: addDays(exp, -180), eyeDue,
        action: r.period === 1 ? 'Renewal (structured credit or exam)' : 'Recertification (exam or structured credit, per scheme)',
        note: 'Apply before expiry. Many bodies refuse renewals more than 12 months late; a late recertification can mean a complete examination.' };
    }
    case 'asnt3': {
      const exp = endOfMonth(addMonths(c, 60));
      return { row: r, expiry: exp, windowOpens: addMonths(exp, -6), eyeDue, action: 'Renew by points (25 in 60 months) or by exam',
        note: 'Expires on the last day of the month shown on your badge; applications open up to six months before.' };
    }
    case 'asnt9712': {
      const exp = endOfMonth(addMonths(c, 60));
      return { row: r, expiry: exp, windowOpens: addMonths(exp, -6), eyeDue,
        action: r.period === 1 ? 'Renew by application (points) or exam' : 'Recertify by examination (10-year point)',
        note: 'Renew every five years; every ten years recertification is by examination.' };
    }
  }
}
const status = (d: Date | null) => {
  if (!d) return { label: '—', cls: 'bg-slate-100 text-slate-600', days: NaN };
  const n = daysBetween(todayUTC(), d);
  if (n < 0) return { label: `Overdue ${-n} d`, cls: 'bg-red-100 text-red-700', days: n };
  if (n <= 90) return { label: `Due in ${n} d`, cls: 'bg-amber-100 text-amber-800', days: n };
  return { label: `${n} days left`, cls: 'bg-emerald-100 text-emerald-700', days: n };
};

export default function CertRenewalCalculator() {
  const [rows, setRows] = useState<Row[]>([{ ...blank(1), label: 'UT Level II', certDate: iso(addMonths(todayUTC(), -56)), eyeDate: iso(addMonths(todayUTC(), -10)) }]);
  const [used, setUsed] = useState(false);
  const outs = useMemo(() => rows.map(compute), [rows]);
  const set = (id: number, patch: Partial<Row>) => { setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r))); if (!used) { setUsed(true); track('lead_tool_use', { tool: 'ndt-certification-renewal-calculator' }); } };
  const events = outs.flatMap((o) => {
    const name = o.row.label || SCHEMES[o.row.scheme];
    const ev: { title: string; date: Date; description?: string }[] = [];
    if (o.expiry) ev.push({ title: `NDT cert expires: ${name}`, date: o.expiry, description: `${o.action}. ${o.note}` });
    if (o.windowOpens) ev.push({ title: `Start renewal: ${name}`, date: o.windowOpens, description: o.action });
    if (o.eyeDue) ev.push({ title: `Eye exam due: ${name}`, date: o.eyeDue, description: 'Annual near-vision check' });
    return ev;
  });
  return (
    <Panel title="Your certifications" actions={
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnCls} onClick={() => { download('ndt-cert-dates.ics', toICS(events), 'text/calendar'); track('lead_tool_export', { tool: 'ndt-certification-renewal-calculator', kind: 'ics' }); }} disabled={!events.length}><CalendarPlus className="h-4 w-4" />Add to calendar (.ics)</button>
        <button type="button" className={btnCls} onClick={() => { download('ndt-cert-dates.csv', toCSV([['Certification', 'Scheme', 'Certified', 'Expires', 'Start renewal', 'Action', 'Eye exam due'], ...outs.map((o) => [o.row.label, SCHEMES[o.row.scheme], o.row.certDate, o.expiry ? iso(o.expiry) : '', o.windowOpens ? iso(o.windowOpens) : '', o.action, o.eyeDue ? iso(o.eyeDue) : ''])]), 'text/csv'); track('lead_tool_export', { tool: 'ndt-certification-renewal-calculator', kind: 'csv' }); }}><Download className="h-4 w-4" />CSV</button>
      </div>}>
      <div className="space-y-4">
        {rows.map((r, i) => {
          const o = outs[i]; const s = status(o.expiry); const e = status(o.eyeDue);
          return (
            <div key={r.id} className="rounded-xl border border-slate-200 p-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Method / level"><input className={inputCls} value={r.label} placeholder="e.g. RT Level II" onChange={(ev) => set(r.id, { label: ev.target.value })} /></Field>
                <Field label="Certification scheme"><select className={inputCls} value={r.scheme} onChange={(ev) => set(r.id, { scheme: ev.target.value as Scheme })}>{(Object.keys(SCHEMES) as Scheme[]).map((k) => <option key={k} value={k}>{SCHEMES[k]}</option>)}</select></Field>
                <Field label="Certified / last renewed"><input type="date" className={inputCls} value={r.certDate} onChange={(ev) => set(r.id, { certDate: ev.target.value })} /></Field>
                <Field label="Last near-vision exam"><input type="date" className={inputCls} value={r.eyeDate} onChange={(ev) => set(r.id, { eyeDate: ev.target.value })} /></Field>
                {(r.scheme === 'snt' || r.scheme === 'cp189') && (
                  <Field label="Interval in written practice (years)" hint="Five years is the recommended maximum."><select className={inputCls} value={r.interval} onChange={(ev) => set(r.id, { interval: Number(ev.target.value) })}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></Field>
                )}
                {(r.scheme === 'iso9712' || r.scheme === 'asnt9712') && (
                  <Field label="Which validity period?"><select className={inputCls} value={r.period} onChange={(ev) => set(r.id, { period: Number(ev.target.value) as 1 | 2 })}><option value={1}>First 5 years (next: renewal)</option><option value={2}>Second 5 years (next: recertification)</option></select></Field>
                )}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs font-semibold uppercase text-slate-500">Expires</p><p className="text-lg font-bold">{fmt(o.expiry)}</p><span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${s.cls}`}>{s.label}</span></div>
                <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs font-semibold uppercase text-slate-500">Start renewal by</p><p className="text-lg font-bold">{fmt(o.windowOpens)}</p><p className="text-xs text-slate-600">{o.action}</p></div>
                <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs font-semibold uppercase text-slate-500">Eye exam due</p><p className="text-lg font-bold">{fmt(o.eyeDue)}</p><span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${e.cls}`}>{e.label}</span></div>
              </div>
              <div className="mt-2 flex items-start justify-between gap-3"><p className="text-xs text-slate-500">{o.note}</p>
                {rows.length > 1 && <button type="button" aria-label="Remove certification" className="text-slate-400 hover:text-red-600" onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))}><Trash2 className="h-4 w-4" /></button>}
              </div>
            </div>
          );
        })}
        <button type="button" className={btnPrimaryCls} onClick={() => setRows((rs) => [...rs, blank(Math.max(...rs.map((x) => x.id)) + 1)])}><Plus className="h-4 w-4" />Add another certification</button>
        <p className="text-xs text-slate-500">Dates are planning estimates from the scheme rules summarised below. Your certificate, written practice or certification body is the authority. Nothing you enter leaves your browser.</p>
      </div>
    </Panel>
  );
}
