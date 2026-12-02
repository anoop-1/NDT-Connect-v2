import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Building2, HardHat, Factory, Sparkles } from 'lucide-react';
import { LEAD_TOOLS, SEGMENTS, type Segment } from '@/lib/content/lead-tools';

const BASE = 'https://ndt-connect.com';
export const metadata: Metadata = {
  title: 'Free NDT Calculators, Quote Builders & Planning Tools',
  description: '30+ free NDT tools for technicians, inspection companies and asset owners: UT, RT, MT, PT and ET calculators, quote and RFQ builders, certification and calibration planners.',
  alternates: { canonical: `${BASE}/tools` },
  openGraph: { title: 'Free NDT Calculators & Planning Tools | NDT Connect', url: `${BASE}/tools`, type: 'website' },
};

type Card = { href: string; name: string; desc: string; isNew?: boolean };
const CALC: { group: string; items: Card[] }[] = [
  { group: 'Ultrasonic testing', items: [
    { href: '/tools/ut-thickness', name: 'UT thickness calculator', desc: 'Time of flight to wall thickness, mm and inches.' },
    { href: '/tools/skip-distance', name: 'UT skip distance', desc: 'Half-skip, full-skip and beam path for angle-beam weld scans.' },
    { href: '/tools/snells-law-angle', name: "Snell's law angle", desc: 'Refracted angle in steel from wedge incidence angle.' },
    { href: '/tools/ut-near-field', name: 'UT near-field length', desc: 'Fresnel zone from probe diameter, frequency and velocity.' },
    { href: '/tools/ut-decibel-gain', name: 'UT decibel calculator', desc: 'Amplitude ratios to dB and back.' },
    { href: '/tools/dac-tcg', name: 'DAC / TCG curve generator', desc: 'Build DAC or TCG from reference reflectors.' },
    { href: '/tools/ut-temperature-correction', name: 'UT temperature correction', desc: 'Correct thickness readings on hot surfaces.' },
    { href: '/tools/tofd-pcs-calculator', name: 'TOFD PCS & depth', desc: 'Probe separation, arrival times and tip depth.', isNew: true },
  ] },
  { group: 'Radiography & radiation safety', items: [
    { href: '/tools/rt-exposure-time', name: 'RT exposure time', desc: 'Gamma exposure time for common film classes.' },
    { href: '/tools/rt-geometric-unsharpness', name: 'Geometric unsharpness', desc: 'Ug from focal spot and geometry.' },
    { href: '/tools/half-value-layer', name: 'Half-value layer', desc: 'HVL and TVL for Ir-192, Co-60 and Se-75.' },
    { href: '/tools/source-decay', name: 'Source decay', desc: 'Current activity of a radiography source.' },
    { href: '/tools/radiation-safe-distance', name: 'Radiation safe distance', desc: 'Boundary distance for a dose-rate limit.' },
  ] },
  { group: 'MT, PT and eddy current', items: [
    { href: '/tools/mt-coil-amperage', name: 'MT coil amperage', desc: 'Ampere-turns for longitudinal magnetization.' },
    { href: '/tools/mt-field-strength', name: 'MT field strength', desc: 'Applied field for coil and yoke set-ups.' },
    { href: '/tools/pt-dwell-time', name: 'PT dwell time', desc: 'Penetrant and developer dwell times.' },
    { href: '/tools/ec-skin-depth', name: 'Eddy current skin depth', desc: 'Standard depth of penetration.' },
    { href: '/tools/ec-frequency', name: 'Eddy current frequency', desc: 'Test frequency for a target depth.' },
    { href: '/tools/ec-fill-factor', name: 'EC fill factor', desc: 'Bobbin probe fill factor for tube inspection.' },
  ] },
  { group: 'Integrity, welding & materials', items: [
    { href: '/tools/corrosion-rate-remaining-life', name: 'Corrosion rate & remaining life', desc: 'Long- and short-term rates and remaining life.' },
    { href: '/tools/inspection-interval', name: 'Inspection interval', desc: 'Next inspection date from thickness data.' },
    { href: '/tools/weld-metal-weight', name: 'Weld metal weight', desc: 'Deposited metal and filler consumption.' },
    { href: '/tools/hardness-conversion', name: 'Hardness conversion', desc: 'HB, HRC, HRB and HV conversion.' },
    { href: '/tools/ndt-method-selector', name: 'NDT method selector', desc: 'Pick a method by material, defect and access.' },
  ] },
];
const lead = (seg: Segment) => LEAD_TOOLS.filter((t) => t.segment === seg || t.alsoFor?.includes(seg));
const PATHS: { seg: Segment; icon: typeof Building2; extra: Card[] }[] = [
  { seg: 'client', icon: Factory, extra: [
    { href: '/tools/inspection-cost-estimator', name: 'Inspection quote comparison', desc: 'Compare provider quotes like for like.' },
    { href: '/tools/ndt-method-selector', name: 'NDT method selector', desc: 'Not sure which method? Start here.' },
    { href: '/request-service', name: 'Post an inspection request', desc: 'Free — reach qualified NDT providers.' } ] },
  { seg: 'provider', icon: Building2, extra: [
    { href: '/free-erp', name: 'Free NDT ERP', desc: 'Jobs, quotes, invoices and technicians in one place.' },
    { href: '/tools/ndt-procedure-generator', name: 'AI NDT procedure generator', desc: 'Draft procedures for Level III review.' },
    { href: '/free-tools/digital-ndt-reporting', name: 'Free digital NDT reporting', desc: 'Professional reports without paper.' } ] },
  { seg: 'inspector', icon: HardHat, extra: [
    { href: '/tools/certification-pathway', name: 'Qualification evidence planner', desc: 'Training and experience hours to your next level.' },
    { href: '/tools/ndt-contract-offer-comparison', name: 'Contract offer comparison', desc: 'Compare rotation and day-rate offers.' },
    { href: '/tools/ndt-training-comparison', name: 'Training course comparison', desc: 'Compare NDT courses side by side.' } ] },
];

function CardLink({ c }: { c: Card }) {
  return (
    <Link href={c.href} className="group flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4 transition hover:border-brand hover:shadow-md">
      <span className="flex items-center gap-2 font-semibold text-slate-900 group-hover:text-brand">{c.name}{c.isNew && <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">NEW</span>}</span>
      <span className="mt-1 text-sm text-slate-600">{c.desc}</span>
    </Link>
  );
}

export default function ToolsHub() {
  const all = [...LEAD_TOOLS.map((t) => ({ href: `/tools/${t.slug}`, name: t.name })), ...CALC.flatMap((g) => g.items)];
  const uniq = Array.from(new Map(all.map((x) => [x.href, x])).values());
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', name: 'Free NDT tools', url: `${BASE}/tools`, description: metadata.description },
    { '@type': 'ItemList', itemListElement: uniq.map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: `${BASE}${x.href}`, name: x.name })) },
  ] };
  return (
    <div className="mx-auto max-w-6xl py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wider text-brand"><Sparkles className="h-4 w-4" />Free · no signup to use</p>
      <h1 className="text-3xl font-bold leading-tight md:text-5xl">Free NDT calculators, quote builders and planning tools</h1>
      <p className="mt-4 max-w-3xl text-lg text-slate-600">Practical tools for every side of the inspection job: field calculators for technicians, quoting and compliance tools for NDT companies, and scoping tools for the people who buy inspection. Pick your path.</p>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {PATHS.map(({ seg, icon: Icon }) => (
          <a key={seg} href={`#${seg}`} className="group rounded-2xl border-2 border-slate-200 bg-white p-5 transition hover:border-brand">
            <Icon className="h-7 w-7 text-brand" />
            <p className="mt-3 text-lg font-bold">{SEGMENTS[seg].label}</p>
            <p className="mt-1 text-sm text-slate-600">{SEGMENTS[seg].blurb}</p>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand">See tools <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
          </a>
        ))}
      </div>

      {PATHS.map(({ seg, icon: Icon, extra }) => (
        <section key={seg} id={seg} className="mt-14 scroll-mt-28">
          <h2 className="flex items-center gap-2 text-2xl font-bold"><Icon className="h-6 w-6 text-brand" />For {SEGMENTS[seg].label.toLowerCase()}</h2>
          <p className="mt-1 text-slate-600">{SEGMENTS[seg].blurb}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {lead(seg).map((t) => <CardLink key={t.slug} c={{ href: `/tools/${t.slug}`, name: t.name, desc: t.description.split('.')[0] + '.', isNew: true }} />)}
            {extra.map((c) => <CardLink key={c.href} c={c} />)}
          </div>
        </section>
      ))}

      <section className="mt-14">
        <h2 className="text-2xl font-bold">All NDT calculators by method</h2>
        <p className="mt-1 text-slate-600">Formula-based calculators with the equations and standards shown on each page.</p>
        {CALC.map((g) => (
          <div key={g.group} className="mt-6">
            <h3 className="mb-3 text-lg font-semibold text-slate-800">{g.group}</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{g.items.map((c) => <CardLink key={c.href} c={c} />)}</div>
          </div>
        ))}
      </section>

      <section className="mt-14 rounded-2xl bg-slate-900 p-6 text-white md:p-8">
        <h2 className="text-2xl font-bold">Save your work and get reminders — free</h2>
        <p className="mt-2 max-w-2xl text-slate-300">A free NDT-Connect account adds certificate and calibration expiry emails, an equipment tracker, digital reporting and the AI procedure generator. Companies get a free directory listing and client requests.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/register?role=inspector&redirect=%2Ftools" className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-100">I’m a technician</Link>
          <Link href="/register?role=provider&redirect=%2Ftools" className="rounded-lg border border-white/40 px-4 py-2.5 text-sm font-semibold hover:bg-white/10">I run an NDT company</Link>
          <Link href="/request-service" className="rounded-lg border border-white/40 px-4 py-2.5 text-sm font-semibold hover:bg-white/10">I need inspection</Link>
        </div>
      </section>
    </div>
  );
}
