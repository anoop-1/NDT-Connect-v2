'use client';
import { useMemo, useState } from 'react';
import { Panel, Field, Num, Stat, inputCls } from './ui';
import { track } from './LeadCTA';

export default function TofdPcsCalculator() {
  const [t, setT] = useState(25);          // thickness mm
  const [angle, setAngle] = useState(60);  // deg
  const [frac, setFrac] = useState(2 / 3);
  const [v, setV] = useState(5920);        // m/s longitudinal
  const [time, setTime] = useState(NaN);   // µs, measured tip arrival after lateral-wave reference? (absolute in material)
  const [used, setUsed] = useState(false);
  const touch = () => { if (!used) { setUsed(true); track('lead_tool_use', { tool: 'tofd-pcs-calculator' }); } };
  const r = useMemo(() => {
    const d = t * frac; const th = (angle * Math.PI) / 180;
    const pcs = 2 * d * Math.tan(th); const S = pcs / 2; const vmm = v / 1000; // mm/µs
    const tl = pcs / vmm; const tb = (2 * Math.sqrt(S * S + t * t)) / vmm;
    const depthAt = (tt: number) => { const x = (vmm * tt) / 2; return x > S ? Math.sqrt(x * x - S * S) : NaN; };
    const timeAt = (dd: number) => (2 * Math.sqrt(S * S + dd * dd)) / vmm;
    const rows = [0.1, 0.25, 0.5, 2 / 3, 0.75, 0.9, 1].map((f) => ({ f, d: t * f, tt: timeAt(t * f) }));
    return { d, pcs, S, tl, tb, depth: Number.isFinite(time) ? depthAt(time) : NaN, rows, window: tb - tl };
  }, [t, angle, frac, v, time]);
  const f1 = (n: number) => (Number.isFinite(n) ? n.toFixed(1) : '—');
  const f2 = (n: number) => (Number.isFinite(n) ? n.toFixed(2) : '—');
  return (
    <Panel title="TOFD set-up">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onInput={touch}>
        <Field label="Wall thickness (mm)"><Num value={t} onChange={setT} min={1} /></Field>
        <Field label="Probe refracted angle (°)"><select className={inputCls} value={angle} onChange={(e) => setAngle(Number(e.target.value))}>{[45, 50, 55, 60, 65, 70].map((a) => <option key={a} value={a}>{a}°</option>)}</select></Field>
        <Field label="Beam intersection depth" hint="2/3 of wall is the usual single-pair choice"><select className={inputCls} value={frac} onChange={(e) => setFrac(Number(e.target.value))}>{[[0.5, '1/2 t'], [2 / 3, '2/3 t'], [0.75, '3/4 t'], [1, 'Full t']].map(([f, l]) => <option key={String(f)} value={f as number}>{l as string}</option>)}</select></Field>
        <Field label="Longitudinal velocity (m/s)" hint="5,920 m/s for carbon steel"><Num value={v} onChange={setV} min={1000} /></Field>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Probe centre separation (PCS)" value={`${f1(r.pcs)} mm`} sub={`Focus depth ${f1(r.d)} mm`} tone="good" />
        <Stat label="Lateral wave arrival" value={`${f2(r.tl)} µs`} sub="Path in material, excl. wedge delay" />
        <Stat label="Back-wall arrival" value={`${f2(r.tb)} µs`} sub="Path in material, excl. wedge delay" />
        <Stat label="Time window LW → BW" value={`${f2(r.window)} µs`} sub="Set the gate a little wider" />
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-700">Depth ↔ arrival time (non-linear)</h3>
          <table className="w-full text-sm"><thead><tr className="border-b text-left text-slate-500"><th className="py-1">Depth</th><th>mm</th><th>Arrival (µs)</th></tr></thead>
            <tbody>{r.rows.map((x) => <tr key={x.f} className="border-b border-slate-100"><td className="py-1">{x.f === 2 / 3 ? '2/3 t' : `${Math.round(x.f * 100)}% t`}</td><td>{f1(x.d)}</td><td>{f2(x.tt)}</td></tr>)}</tbody></table>
        </div>
        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-700">Convert a tip signal to depth</h3>
          <Field label="Arrival time in material (µs)" hint="Measured time minus the probe (wedge) delay"><Num value={time} onChange={(n) => { setTime(n); touch(); }} /></Field>
          <p className="mt-3 text-sm">Depth of diffraction tip (centred between probes): <strong className="text-lg">{f1(r.depth)} mm</strong></p>
          <p className="mt-2 text-xs text-slate-500">Assumes the tip lies midway between the probes; off-axis tips read slightly deeper or shallower. Use a calibration block for production settings.</p>
        </div>
      </div>
    </Panel>
  );
}
