import { ArrowUpRight } from 'lucide-react';

// Two sites, one funnel (US consulting & training track, 2026-12-12): NDT-Connect owns directory intent
// (compare schools / find providers); atlantisndt.com owns provider intent (enrol / hire a Level III).
// This box hands buyers across with a disclosed relationship and UTM tags so referred enquiries are counted.
const A = 'https://atlantisndt.com';
const LINKS = {
  training: [
    { path: '/ndt-training-online', name: 'Online NDT training (Level I and II)', desc: 'Self-paced and instructor-supported courses for technicians who cannot attend a local school.' },
    { path: '/asnt-level-iii-training', name: 'ASNT NDT Level III exam preparation', desc: 'Basic, method and practical preparation for candidates moving into Level III roles.' },
    { path: '/api-510-training', name: 'API 510, 570 and 653 exam preparation', desc: 'Inspector exam prep for pressure vessel, piping and tank certifications.' },
    { path: '/aws-cwi-training', name: 'AWS CWI exam preparation', desc: 'Six-day preparation for the Certified Welding Inspector exam, online or in person.' },
  ],
  consulting: [
    { path: '/consulting/ndt-consulting-level-iii', name: 'Outsourced ASNT NDT Level III', desc: 'Remote Level III support for companies certifying personnel under SNT-TC-1A or CP-189.' },
    { path: '/ndt-written-practice-development', name: 'Written practice development', desc: 'Drafting or reviewing the written practice your certification programme runs on.' },
    { path: '/consulting/ndt-technical-procedure-development', name: 'NDT procedure writing and review', desc: 'UT, RT, MT, PT and VT procedures and technique sheets written to your codes.' },
    { path: '/consulting-usa', name: 'NDT consulting across the US', desc: 'Audit readiness, code questions and inspection programme support for US companies.' },
  ],
};

export default function AtlantisHandoff({ kind, place, slug }: { kind: 'training' | 'consulting'; place: string; slug: string }) {
  const utm = `utm_source=ndt-connect&utm_medium=referral&utm_campaign=${kind}-handoff&utm_content=${slug}`;
  const heading = kind === 'training' ? `Can't attend a school near ${place}?` : `Need an NDT Level III for your ${place} operation?`;
  const intro = kind === 'training'
    ? 'If none of the local programmes fit your schedule, these online and exam-prep courses are available nationwide.'
    : 'If you are building or auditing a certification programme rather than buying inspection, these consulting services help.';
  return (
    <section id={`${kind}-options`} className="scroll-mt-24 rounded-2xl border border-slate-200 p-6 sm:p-8">
      <h2 className="text-2xl font-bold">{heading}</h2>
      <p className="mt-2 max-w-2xl text-slate-700">{intro}</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {LINKS[kind].map(l => (
          <a key={l.path} href={`${A}${l.path}?${utm}`} target="_blank" rel="noopener" className="group rounded-xl border border-slate-200 bg-white p-4 transition hover:border-brand hover:shadow-sm">
            <p className="flex items-center gap-1 font-semibold group-hover:text-brand">{l.name}<ArrowUpRight className="h-4 w-4" aria-hidden /></p>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{l.desc}</p>
          </a>
        ))}
      </div>
      <p className="mt-4 text-xs text-slate-500">Offered by Atlantis NDT, a company owned by NDT-Connect&apos;s founder. Listed here for transparency; compare it with the other options on this page.</p>
    </section>
  );
}
