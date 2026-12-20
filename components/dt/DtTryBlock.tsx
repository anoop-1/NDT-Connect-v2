import { ArrowRight, Box, Download, FileSpreadsheet, Palette, Save, Upload } from 'lucide-react';
import { DT_APP_URL, DT_SIGNUP_URL, DT_SAMPLE_CSV } from '@/lib/content/dt-hubs';

// "Try it free" panel for the Atlantis NDT digital twin reporting tool. The tool itself stays at
// dt.atlantisndt.com; this block only explains it and links out. Claims limited to what the live build does.
const STEPS = [
  { icon: FileSpreadsheet, t: 'Export your readings', d: 'Save your UT thickness sheet from Excel as CSV: one row per elevation (h1, h2 ...) and one column per reading position (S1, S2 ...).' },
  { icon: Upload, t: 'Upload to a twin', d: 'Pick the asset type (tank, heat exchanger, pipeline, boiler, condenser or your own model) and enter the nominal thickness.' },
  { icon: Palette, t: 'See it colour-coded', d: 'Wall loss is worked out for every reading and painted on the 3D model in minor, moderate, severe and critical bands you can adjust.' },
  { icon: Save, t: 'Save to your account', d: 'Twins stay in your account, so the next survey of the same asset can be loaded and compared.' },
  { icon: Download, t: 'Export and share', d: 'Download a PDF report, the data as CSV or JSON, or the 3D model as a GLB file.' },
  { icon: Box, t: 'Bring your own model', d: 'Upload a GLB model of a custom asset when the built-in shapes do not fit.' },
];

export default function DtTryBlock({ place }: { place?: string }) {
  return (
    <section id="try-digital-twin" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white sm:p-8">
      <p className="text-sm font-semibold uppercase tracking-wide text-sky-300">Digital Twin Reporting by Atlantis NDT</p>
      <h2 className="mt-1 text-2xl font-bold">Turn a thickness survey{place ? ` in ${place}` : ''} into a colour-coded 3D twin</h2>
      <p className="mt-2 max-w-2xl text-slate-200">Free to try for NDT service providers and asset owners. Create a free Atlantis account, upload your readings and get a 3D model your client can read at a glance.</p>
      <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.t} className="rounded-xl bg-white/10 p-4">
            <s.icon className="h-5 w-5 text-sky-300" aria-hidden />
            <p className="mt-2 font-semibold">{i + 1}. {s.t}</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-200">{s.d}</p>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href={DT_APP_URL} className="inline-flex items-center rounded-md bg-sky-400 px-5 py-2.5 font-semibold text-slate-900 hover:bg-sky-300">Try it free <ArrowRight className="ml-1 h-4 w-4" /></a>
        <a href={DT_SAMPLE_CSV} download className="inline-flex items-center rounded-md border border-white/60 px-5 py-2.5 font-semibold hover:bg-white hover:text-slate-900"><Download className="mr-1.5 h-4 w-4" />Sample thickness CSV</a>
        <a href={DT_SIGNUP_URL} className="inline-flex items-center px-2 py-2.5 font-semibold text-sky-200 hover:underline">Create a free Atlantis account</a>
      </div>
      <p className="mt-4 text-xs text-slate-300">Hosted by Atlantis NDT at dt.atlantisndt.com. First-time users sign in through the Atlantis portal. Excel files are uploaded as CSV.</p>
    </section>
  );
}
