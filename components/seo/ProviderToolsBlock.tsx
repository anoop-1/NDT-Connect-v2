import Link from 'next/link';
import { ArrowRight, Box, BadgeCheck, BellRing, ClipboardList, FileText, Gauge, Wand2 } from 'lucide-react';

// Free provider-tool showcase for city / training hubs. Converts NDT companies and technicians
// reading local pages into users of the free tools (all links are live main-app routes).
const TOOLS = [
  { href: '/free-tools/certificate-manager', icon: BadgeCheck, name: 'Certificate Manager',
    desc: 'Track ASNT, PCN, ISO 9712, API and CWI certificates with automatic expiry email alerts.' },
  { href: '/free-tools/calibration-reminder', icon: BellRing, name: 'Calibration Reminders',
    desc: 'Email reminders before UT sets, probes, gauges and sources fall out of calibration.' },
  { href: '/free-tools/equipment-tracker', icon: Gauge, name: 'Equipment Tracker',
    desc: 'One register for every instrument: serial numbers, issuance and calibration dates.' },
  { href: '/free-tools/digital-ndt-reporting', icon: FileText, name: 'Digital NDT Reporting',
    desc: 'UT, RT, MT, PT and VT reports on your own letterhead, exported to Word or PDF.' },
  { href: '/digital-twin-reporting', icon: Box, name: 'Digital Twin Reporting',
    desc: 'Upload UT thickness data and see wall loss colour-coded on a 3D tank, exchanger or pipe. By Atlantis NDT.' },
  { href: '/free-erp', icon: ClipboardList, name: 'Free NDT ERP',
    desc: 'Quotes, jobs, timesheets and invoices for inspection companies. No licence fees.' },
  { href: '/free-tools/ai-procedure-generator', icon: Wand2, name: 'AI Procedure Generator',
    desc: 'Draft method procedures for Level III technical review in minutes.' },
];

export default function ProviderToolsBlock({ place }: { place: string }) {
  return (
    <section id="free-tools" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand">For NDT companies and technicians in {place}</p>
      <h2 className="mt-1 text-2xl font-bold">Free tools to run your inspection business</h2>
      <p className="mt-2 max-w-2xl text-slate-700">Stop tracking certifications and calibration in spreadsheets. These tools are free for service providers, and every account includes a free company listing on NDT Connect so buyers in {place} can find you.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map(t => (
          <Link key={t.href} href={t.href} className="group rounded-xl border border-slate-200 bg-white p-4 transition hover:border-brand hover:shadow-sm">
            <t.icon className="h-5 w-5 text-brand" aria-hidden />
            <p className="mt-2 font-semibold group-hover:text-brand">{t.name}</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{t.desc}</p>
          </Link>
        ))}
      </div>
      <Link href="/register" className="mt-5 inline-flex items-center font-semibold text-brand hover:underline">Create your free provider account <ArrowRight className="ml-1 h-4 w-4" /></Link>
    </section>
  );
}
