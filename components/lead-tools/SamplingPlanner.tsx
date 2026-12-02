'use client';
import { useMemo, useState } from 'react';
import { Shuffle, Download } from 'lucide-react';
import { Panel, Field, Num, Stat, inputCls, btnCls, download, toCSV } from './ui';
import { track } from './LeadCTA';

// Deterministic PRNG so a selection can be reproduced and audited from its seed.
function mulberry32(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export default function SamplingPlanner() {
  const [prefix, setPrefix] = useState('W-');
  const [total, setTotal] = useState(120);
  const [pct, setPct] = useState(5);
  const [welders, setWelders] = useState(3);
  const [perWelderMin, setPerWelderMin] = useState(1);
  const [seed, setSeed] = useState(20261202);
  const [used, setUsed] = useState(false);
  const touch = () => { if (!used) { setUsed(true); track('lead_tool_use', { tool: 'weld-nde-sampling-planner' }); } };
  const r = useMemo(() => {
    const n = Math.max(0, Math.floor(total || 0)); const w = Math.max(1, Math.floor(welders || 1));
    const ids = Array.from({ length: n }, (_, i) => `${prefix}${String(i + 1).padStart(String(n).length < 3 ? 3 : String(n).length, '0')}`);
    // Split welds round-robin across welders (replace with your weld map for real lots).
    const byWelder = Array.from({ length: w }, (_, k) => ids.filter((_, i) => i % w === k));
    const rnd = mulberry32(seed || 1);
    const picks = byWelder.map((list) => {
      const need = Math.min(list.length, Math.max(Math.ceil(list.length * (pct || 0) / 100), Math.floor(perWelderMin || 0)));
      const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return { list, need, chosen: a.slice(0, need).sort() };
    });
    const totalPicked = picks.reduce((s, p) => s + p.need, 0);
    return { picks, totalPicked, effective: n ? (totalPicked / n) * 100 : 0, plain: Math.ceil(n * (pct || 0) / 100) };
  }, [prefix, total, pct, welders, perWelderMin, seed]);
  return (
    <Panel title="Sampling plan" actions={
      <button type="button" className={btnCls} onClick={() => { download('weld-nde-sample.csv', toCSV([['Welder / lot', 'Weld ID', 'Selected'], ...r.picks.flatMap((p, k) => p.list.map((id) => [`Welder ${k + 1}`, id, p.chosen.includes(id) ? 'YES' : '']))]), 'text/csv'); track('lead_tool_export', { tool: 'weld-nde-sampling-planner', kind: 'csv' }); }}><Download className="h-4 w-4" />CSV weld map</button>}>
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6" onInput={touch}>
        <Field label="Weld ID prefix"><input className={inputCls} value={prefix} onChange={(e) => setPrefix(e.target.value)} /></Field>
        <Field label="Welds in the lot"><Num value={total} onChange={setTotal} min={1} /></Field>
        <Field label="Examination extent (%)" hint="From your code / spec"><Num value={pct} onChange={setPct} min={0} /></Field>
        <Field label="Welders / lots"><Num value={welders} onChange={setWelders} min={1} /></Field>
        <Field label="Minimum per welder"><Num value={perWelderMin} onChange={setPerWelderMin} min={0} /></Field>
        <Field label="Random seed" hint="Record it for audit"><div className="flex gap-1"><Num value={seed} onChange={setSeed} /><button type="button" aria-label="New seed" className={btnCls} onClick={() => { setSeed(Math.floor(Math.random() * 1e8)); touch(); }}><Shuffle className="h-4 w-4" /></button></div></Field>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Stat label="Welds to examine" value={r.totalPicked} sub={`Straight ${pct}% of lot = ${r.plain}`} tone="good" />
        <Stat label="Effective extent" value={`${r.effective.toFixed(1)}%`} sub="After per-welder rounding and minimums" />
        <Stat label="Lots" value={r.picks.length} sub="Welds split round-robin; use your weld map in production" />
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {r.picks.map((p, k) => (
          <div key={k} className="rounded-xl border border-slate-200 p-3">
            <p className="text-sm font-semibold">Welder / lot {k + 1} <span className="font-normal text-slate-500">· {p.list.length} welds · examine {p.need}</span></p>
            <p className="mt-1 break-words font-mono text-xs text-slate-700">{p.chosen.join(', ') || '—'}</p>
          </div>))}
      </div>
      <p className="mt-3 text-xs text-slate-500">This planner applies the extent you enter; it does not decide the extent. Codes such as ASME B31.3 also set rules for which welds a sample must represent and what happens when a sampled weld is rejected (progressive examination). Follow your code and the inspector’s direction.</p>
    </Panel>
  );
}
