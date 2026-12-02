'use client';
import { useMemo, useState } from 'react';
import { Plus, Trash2, Printer, Download } from 'lucide-react';
import { Panel, Field, Num, Stat, inputCls, btnCls, btnPrimaryCls, download, toCSV } from './ui';
import { track } from './LeadCTA';

interface Line { id: number; name: string; qty: number; rate: number; days: number }
const money = (n: number) => (Number.isFinite(n) ? n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }) : '—');
const sum = (ls: Line[]) => ls.reduce((a, l) => a + (l.qty || 0) * (l.rate || 0) * (l.days || 0), 0);

function Lines({ title, lines, setLines, rateLabel }: { title: string; lines: Line[]; setLines: (f: (l: Line[]) => Line[]) => void; rateLabel: string }) {
  const upd = (id: number, p: Partial<Line>) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...p } : l)));
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold text-slate-700">{title}</h3>
      <div className="space-y-2">
        {lines.map((l) => (
          <div key={l.id} className="grid grid-cols-[1fr_70px_100px_70px_28px] items-end gap-2">
            <input className={inputCls} value={l.name} aria-label="Description" onChange={(e) => upd(l.id, { name: e.target.value })} />
            <Num value={l.qty} onChange={(n) => upd(l.id, { qty: n })} aria-label="Quantity" />
            <Num value={l.rate} onChange={(n) => upd(l.id, { rate: n })} aria-label={rateLabel} />
            <Num value={l.days} onChange={(n) => upd(l.id, { days: n })} aria-label="Days" />
            <button type="button" aria-label="Remove line" className="pb-2 text-slate-400 hover:text-red-600" onClick={() => setLines((ls) => ls.filter((x) => x.id !== l.id))}><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        <div className="grid grid-cols-[1fr_70px_100px_70px_28px] gap-2 text-[11px] text-slate-500"><span>Description</span><span>Qty</span><span>{rateLabel}</span><span>Days</span><span /></div>
        <button type="button" className={btnCls} onClick={() => setLines((ls) => [...ls, { id: Date.now(), name: '', qty: 1, rate: 0, days: 1 }])}><Plus className="h-4 w-4" />Add line</button>
      </div>
    </div>
  );
}

export default function JobQuoteBuilder() {
  const [client, setClient] = useState('');
  const [scope, setScope] = useState('UT and MT of piping butt welds, ASME B31.3');
  const [crew, setCrew] = useState<Line[]>([{ id: 1, name: 'Level II technician', qty: 2, rate: 0, days: 5 }, { id: 2, name: 'Level III review', qty: 1, rate: 0, days: 1 }]);
  const [equip, setEquip] = useState<Line[]>([{ id: 3, name: 'PAUT kit + scanner', qty: 1, rate: 0, days: 5 }]);
  const [perDiem, setPerDiem] = useState(0);
  const [travel, setTravel] = useState(0);
  const [consumables, setConsumables] = useState(0);
  const [otHours, setOtHours] = useState(0);
  const [otRate, setOtRate] = useState(0);
  const [overheadPct, setOverheadPct] = useState(15);
  const [marginPct, setMarginPct] = useState(20);
  const [contPct, setContPct] = useState(5);
  const [units, setUnits] = useState(0);
  const [unitName, setUnitName] = useState('welds');
  const [used, setUsed] = useState(false);
  const touch = () => { if (!used) { setUsed(true); track('lead_tool_use', { tool: 'ndt-job-quote-builder' }); } };

  const r = useMemo(() => {
    const labor = sum(crew); const eq = sum(equip);
    const heads = crew.reduce((a, l) => a + (l.qty || 0), 0); const maxDays = Math.max(0, ...crew.map((l) => l.days || 0));
    const pd = (perDiem || 0) * heads * maxDays; const ot = (otHours || 0) * (otRate || 0);
    const direct = labor + eq + pd + (travel || 0) + (consumables || 0) + ot;
    const overhead = direct * (overheadPct || 0) / 100; const cont = direct * (contPct || 0) / 100;
    const cost = direct + overhead + cont;
    const m = Math.min(Math.max(marginPct || 0, 0), 95) / 100;
    const price = m >= 1 ? NaN : cost / (1 - m);   // margin on price, not markup
    return { labor, eq, pd, ot, direct, overhead, cont, cost, price, profit: price - cost, markup: cost ? (price / cost - 1) * 100 : 0, perDay: maxDays ? price / maxDays : NaN, perUnit: units ? price / units : NaN, heads, maxDays };
  }, [crew, equip, perDiem, travel, consumables, otHours, otRate, overheadPct, marginPct, contPct, units]);

  const rows: [string, number][] = [['Labor', r.labor], ['Equipment', r.eq], ['Per diem', r.pd], ['Travel / mobilization', travel || 0], ['Consumables', consumables || 0], ['Overtime', r.ot], [`Overhead (${overheadPct}%)`, r.overhead], [`Contingency (${contPct}%)`, r.cont]];
  return (
    <div className="space-y-6" onInput={touch}>
      <Panel title="Job details">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Client / project"><input className={inputCls} value={client} placeholder="e.g. Gulf Coast refinery turnaround" onChange={(e) => setClient(e.target.value)} /></Field>
          <Field label="Scope summary"><input className={inputCls} value={scope} onChange={(e) => setScope(e.target.value)} /></Field>
        </div>
        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <Lines title="Crew (rate per person per day)" lines={crew} setLines={setCrew} rateLabel="$/day" />
          <Lines title="Equipment (rate per unit per day)" lines={equip} setLines={setEquip} rateLabel="$/day" />
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Field label="Per diem ($/person/day)" hint="GSA rates are a common basis"><Num value={perDiem} onChange={setPerDiem} /></Field>
          <Field label="Travel & mob/demob ($)"><Num value={travel} onChange={setTravel} /></Field>
          <Field label="Consumables ($)" hint="Film, couplant, particles, PT kits"><Num value={consumables} onChange={setConsumables} /></Field>
          <Field label="Overtime hours (total)"><Num value={otHours} onChange={setOtHours} /></Field>
          <Field label="Overtime rate ($/h)"><Num value={otRate} onChange={setOtRate} /></Field>
          <Field label="Contingency (%)"><Num value={contPct} onChange={setContPct} /></Field>
          <Field label="Overhead (%)" hint="Insurance, admin, calibration, training"><Num value={overheadPct} onChange={setOverheadPct} /></Field>
          <Field label="Target margin (% of price)"><Num value={marginPct} onChange={setMarginPct} /></Field>
          <Field label="Units in scope (optional)"><Num value={units} onChange={setUnits} /></Field>
          <Field label="Unit name"><input className={inputCls} value={unitName} onChange={(e) => setUnitName(e.target.value)} /></Field>
        </div>
      </Panel>
      <Panel title="Quote summary" actions={
        <div className="flex gap-2">
          <button type="button" className={btnCls} onClick={() => { download('ndt-quote.csv', toCSV([['Item', 'USD'], ...rows.map(([k, v]) => [k, Math.round(v)]), ['Total cost', Math.round(r.cost)], ['Quoted price', Math.round(r.price)], ['Gross profit', Math.round(r.profit)]]), 'text/csv'); track('lead_tool_export', { tool: 'ndt-job-quote-builder', kind: 'csv' }); }}><Download className="h-4 w-4" />CSV</button>
          <button type="button" className={btnPrimaryCls} onClick={() => { track('lead_tool_export', { tool: 'ndt-job-quote-builder', kind: 'print' }); window.print(); }}><Printer className="h-4 w-4" />Print / save PDF</button>
        </div>}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Quoted price" value={money(r.price)} sub={`${marginPct}% margin = ${r.markup.toFixed(1)}% markup on cost`} tone="good" />
          <Stat label="Total cost" value={money(r.cost)} sub={`Direct ${money(r.direct)}`} />
          <Stat label="Gross profit" value={money(r.profit)} tone={r.profit > 0 ? 'default' : 'bad'} />
          <Stat label={units ? `Price per ${unitName.replace(/s$/, '') || 'unit'}` : 'Effective price per day'} value={money(units ? r.perUnit : r.perDay)} sub={`${r.heads} people · ${r.maxDays} days`} />
        </div>
        <table className="mt-5 w-full text-sm"><tbody>{rows.map(([k, val]) => <tr key={k} className="border-b border-slate-100"><td className="py-1.5 text-slate-600">{k}</td><td className="text-right font-medium">{money(val)}</td></tr>)}
          <tr><td className="py-2 font-semibold">Total cost</td><td className="text-right font-semibold">{money(r.cost)}</td></tr>
          <tr><td className="py-2 font-bold text-brand">Quoted price</td><td className="text-right text-lg font-bold text-brand">{money(r.price)}</td></tr></tbody></table>
        <p className="mt-3 text-xs text-slate-500">{client ? `${client} — ` : ''}{scope}. Rates are yours: this tool does not supply market prices. Margin is profit as a share of price; markup is profit as a share of cost.</p>
      </Panel>
    </div>
  );
}
