'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Copy, Download, Printer, Send } from 'lucide-react';
import { Panel, Field, inputCls, btnCls, btnPrimaryCls, download } from './ui';
import { track } from './LeadCTA';

const METHODS = ['VT', 'PT', 'MT', 'UT', 'PAUT', 'TOFD', 'RT / DR', 'ET / ECA', 'UT thickness / corrosion mapping', 'Hardness / PMI', 'Not sure — advise'];
const ASSETS = ['Process piping', 'Pressure vessel', 'Storage tank', 'Pipeline', 'Structural steel', 'Boiler / heat exchanger tubes', 'Castings / forgings', 'Aerospace component', 'Other'];
const CODES = ['ASME B31.3', 'ASME B31.1', 'ASME Section VIII', 'ASME Section I', 'AWS D1.1', 'API 1104', 'API 510', 'API 570', 'API 653', 'Client specification', 'Not sure'];
const CERTS = ['SNT-TC-1A Level II', 'ANSI/ASNT CP-189', 'ISO 9712 Level 2', 'ASNT NDT Level III review', 'AWS CWI (visual)', 'API 510 / 570 / 653 inspector'];

export default function RfqBuilder() {
  const [f, setF] = useState({ project: '', company: '', location: '', start: '', duration: '', asset: 'Process piping', material: 'Carbon steel', thickness: '', quantity: '', code: 'ASME B31.3', acceptance: '', access: '', safety: '', deliverables: 'Signed inspection report per weld/location; indication log; calibration records', deadline: '', notes: '' });
  const [methods, setMethods] = useState<string[]>(['UT']);
  const [certs, setCerts] = useState<string[]>(['SNT-TC-1A Level II']);
  const [copied, setCopied] = useState(false);
  const [used, setUsed] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF((x) => ({ ...x, [k]: e.target.value })); if (!used) { setUsed(true); track('lead_tool_use', { tool: 'ndt-rfq-builder' }); } };
  const toggle = (arr: string[], v: string, s: (a: string[]) => void) => s(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const checks: [string, boolean][] = [
    ['Location and dates', !!f.location && !!f.start], ['Asset, material and thickness', !!f.asset && !!f.material && !!f.thickness],
    ['Methods selected', methods.length > 0], ['Governing code / spec', !!f.code], ['Acceptance criteria named', !!f.acceptance],
    ['Quantities', !!f.quantity], ['Access & safety requirements', !!f.access || !!f.safety], ['Personnel qualification', certs.length > 0], ['Deliverables and report deadline', !!f.deliverables && !!f.deadline],
  ];
  const score = Math.round((checks.filter((c) => c[1]).length / checks.length) * 100);
  const text = useMemo(() => [
    `REQUEST FOR QUOTATION — NDT INSPECTION SERVICES`,
    f.project && `Project: ${f.project}`, f.company && `Requested by: ${f.company}`,
    `Site location: ${f.location || '[city, state]'}`, `Planned start: ${f.start || '[date]'}${f.duration ? ` · Expected duration: ${f.duration}` : ''}`,
    ``, `1. SCOPE`, `Asset type: ${f.asset}`, `Material: ${f.material}${f.thickness ? ` · Thickness / diameter range: ${f.thickness}` : ''}`,
    `Quantity: ${f.quantity || '[number of welds / joints / linear ft / sq ft / grid points]'}`,
    `NDT methods: ${methods.join(', ') || '[methods]'}`,
    ``, `2. CODES AND ACCEPTANCE`, `Governing code / specification: ${f.code}`, `Acceptance criteria: ${f.acceptance || '[code paragraph, edition, or client spec]'}`,
    ``, `3. PERSONNEL AND PROCEDURES`, `Required qualifications: ${certs.join('; ') || '[certification scheme and level]'}`,
    `Provide written NDT procedures approved by a Level III and current certification records with the quote.`,
    ``, `4. SITE CONDITIONS`, `Access: ${f.access || '[scaffold, rope access, elevated work, confined space]'}`, `Safety / site requirements: ${f.safety || '[site orientation, permits, PPE, badging]'}`,
    ``, `5. DELIVERABLES`, f.deliverables, `Report due: ${f.deadline || '[e.g. within 48 h of each shift]'}`,
    f.notes && `` , f.notes && `6. NOTES`, f.notes,
    ``, `Please quote day rates and/or unit rates, mobilization, per diem, equipment, consumables, overtime rules and any exclusions.`,
  ].filter((x): x is string => typeof x === 'string').join('\n').replace(/\n{3,}/g, '\n\n'), [f, methods, certs]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <Panel title="Describe the job">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Project name"><input className={inputCls} value={f.project} onChange={set('project')} placeholder="Unit 3 piping replacement" /></Field>
          <Field label="Company"><input className={inputCls} value={f.company} onChange={set('company')} /></Field>
          <Field label="Site location"><input className={inputCls} value={f.location} onChange={set('location')} placeholder="Baytown, TX" /></Field>
          <Field label="Planned start"><input type="date" className={inputCls} value={f.start} onChange={set('start')} /></Field>
          <Field label="Duration"><input className={inputCls} value={f.duration} onChange={set('duration')} placeholder="10 shifts, days" /></Field>
          <Field label="Asset type"><select className={inputCls} value={f.asset} onChange={set('asset')}>{ASSETS.map((a) => <option key={a}>{a}</option>)}</select></Field>
          <Field label="Material"><input className={inputCls} value={f.material} onChange={set('material')} /></Field>
          <Field label="Thickness / diameter range"><input className={inputCls} value={f.thickness} onChange={set('thickness')} placeholder='2"–12" NPS, 0.28"–0.5" wall' /></Field>
          <Field label="Quantity"><input className={inputCls} value={f.quantity} onChange={set('quantity')} placeholder="~180 butt welds" /></Field>
          <Field label="Governing code"><select className={inputCls} value={f.code} onChange={set('code')}>{CODES.map((a) => <option key={a}>{a}</option>)}</select></Field>
        </div>
        <fieldset className="mt-4"><legend className="mb-1 text-sm font-medium text-slate-700">NDT methods</legend>
          <div className="flex flex-wrap gap-2">{METHODS.map((m) => <button type="button" key={m} onClick={() => toggle(methods, m, setMethods)} className={`rounded-full border px-3 py-1 text-xs font-medium ${methods.includes(m) ? 'border-brand bg-brand text-white' : 'border-slate-300 text-slate-700 hover:border-brand'}`}>{m}</button>)}</div>
          <p className="mt-1 text-xs text-slate-500">Unsure? Try the <Link href="/tools/ndt-method-selector" className="text-brand underline">NDT method selector</Link> or our <Link href="/compare" className="text-brand underline">method comparisons</Link>.</p>
        </fieldset>
        <div className="mt-4 grid gap-3">
          <Field label="Acceptance criteria"><input className={inputCls} value={f.acceptance} onChange={set('acceptance')} placeholder="B31.3 Table 341.3.2, Normal Fluid Service" /></Field>
          <fieldset><legend className="mb-1 text-sm font-medium text-slate-700">Personnel qualification</legend>
            <div className="flex flex-wrap gap-2">{CERTS.map((m) => <button type="button" key={m} onClick={() => toggle(certs, m, setCerts)} className={`rounded-full border px-3 py-1 text-xs font-medium ${certs.includes(m) ? 'border-brand bg-brand text-white' : 'border-slate-300 text-slate-700 hover:border-brand'}`}>{m}</button>)}</div></fieldset>
          <Field label="Access"><input className={inputCls} value={f.access} onChange={set('access')} placeholder="Pipe rack, scaffold supplied by client" /></Field>
          <Field label="Safety / site requirements"><input className={inputCls} value={f.safety} onChange={set('safety')} placeholder="Site orientation, H2S training, hot-work permits" /></Field>
          <Field label="Deliverables"><textarea className={inputCls} rows={2} value={f.deliverables} onChange={set('deliverables')} /></Field>
          <Field label="Report deadline"><input className={inputCls} value={f.deadline} onChange={set('deadline')} placeholder="Within 24 h of each shift" /></Field>
          <Field label="Other notes"><textarea className={inputCls} rows={2} value={f.notes} onChange={set('notes')} /></Field>
        </div>
      </Panel>
      <div className="space-y-4 lg:sticky lg:top-28 lg:self-start">
        <Panel title={`Your RFQ — ${score}% complete`} actions={
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnCls} onClick={() => { navigator.clipboard?.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); track('lead_tool_export', { tool: 'ndt-rfq-builder', kind: 'copy' }); }}><Copy className="h-4 w-4" />{copied ? 'Copied' : 'Copy'}</button>
            <button type="button" className={btnCls} onClick={() => { download('ndt-rfq.txt', text); track('lead_tool_export', { tool: 'ndt-rfq-builder', kind: 'txt' }); }}><Download className="h-4 w-4" />.txt</button>
            <button type="button" className={btnCls} onClick={() => window.print()}><Printer className="h-4 w-4" />Print</button>
          </div>}>
          <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-slate-100"><div className={`h-full ${score >= 80 ? 'bg-emerald-500' : score >= 50 ? 'bg-amber-500' : 'bg-red-400'}`} style={{ width: `${score}%` }} /></div>
          <ul className="mb-3 grid gap-1 text-xs sm:grid-cols-2">{checks.map(([k, ok]) => <li key={k} className={ok ? 'text-emerald-700' : 'text-slate-500'}>{ok ? '✓' : '○'} {k}</li>)}</ul>
          <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-800">{text}</pre>
          <Link href="/request-service" onClick={() => track('lead_cta_click', { tool: 'ndt-rfq-builder', segment: 'client', cta: 'post-request' })} className={`${btnPrimaryCls} mt-3 w-full justify-center py-2.5`}><Send className="h-4 w-4" />Post this request to NDT providers — free</Link>
        </Panel>
      </div>
    </div>
  );
}
