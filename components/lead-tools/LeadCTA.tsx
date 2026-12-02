'use client';
import Link from 'next/link';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import type { Segment } from '@/lib/content/lead-tools/types';

declare global { interface Window { gtag?: (...a: unknown[]) => void } }
export function track(event: string, params: Record<string, unknown> = {}) {
  try { window.gtag?.('event', event, params); } catch { /* analytics optional */ }
}

const COPY: Record<Segment, { kicker: string; headline: string; perks: string[]; primary: { label: string; href: (s: string) => string }; secondary: { label: string; href: string } }> = {
  inspector: {
    kicker: 'Free technician account',
    headline: 'Never miss a renewal, eye exam or calibration date again',
    perks: ['Certificate & eye-exam expiry email alerts', 'Equipment and calibration tracker', 'AI NDT procedure generator', 'Free digital NDT reporting', 'Get found by companies hiring NDT technicians'],
    primary: { label: 'Create free account', href: (s) => `/register?role=inspector&redirect=${encodeURIComponent('/tools/' + s)}` },
    secondary: { label: 'Browse NDT jobs', href: '/jobs' },
  },
  provider: {
    kicker: 'Free provider listing',
    headline: 'Turn this into revenue: get matched to client inspection requests',
    perks: ['Free company profile in the NDT provider directory', 'Receive inspection requests from asset owners', 'Free NDT ERP: jobs, quotes, invoices, technicians', 'Calibration & certificate expiry email alerts', 'Free digital NDT reporting'],
    primary: { label: 'List your company free', href: (s) => `/register?role=provider&redirect=${encodeURIComponent('/tools/' + s)}` },
    secondary: { label: 'See the free NDT ERP', href: '/free-erp' },
  },
  client: {
    kicker: 'Free for asset owners',
    headline: 'Send this scope to qualified NDT providers in one step',
    perks: ['Post an inspection request free — no fees to request quotes', 'Compare providers by method, certification and location', 'Track requests and reports in one place', 'Free method guides and buyer checklists'],
    primary: { label: 'Post an inspection request', href: () => '/request-service' },
    secondary: { label: 'Find NDT providers', href: '/find-providers' },
  },
};

export function LeadCTA({ segment, slug, compact = false }: { segment: Segment; slug: string; compact?: boolean }) {
  const c = COPY[segment];
  return (
    <aside className="rounded-2xl border border-brand/20 bg-gradient-to-br from-blue-50 to-white p-5 shadow-sm md:p-6" aria-label={c.kicker}>
      <p className="text-xs font-bold uppercase tracking-wider text-brand">{c.kicker}</p>
      <h2 className="mt-1 text-xl font-bold leading-snug text-slate-900">{c.headline}</h2>
      {!compact && (
        <ul className="mt-3 space-y-1.5">
          {c.perks.map((p) => (
            <li key={p} className="flex items-start gap-2 text-sm text-slate-700"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{p}</li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={c.primary.href(slug)} onClick={() => track('lead_cta_click', { tool: slug, segment, cta: 'primary' })}
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand/20 hover:bg-brand-dark">
          {c.primary.label}<ArrowRight className="h-4 w-4" />
        </Link>
        <Link href={c.secondary.href} onClick={() => track('lead_cta_click', { tool: slug, segment, cta: 'secondary' })}
          className="inline-flex items-center rounded-lg border border-brand/30 bg-white px-4 py-2.5 text-sm font-semibold text-brand hover:bg-brand/5">
          {c.secondary.label}
        </Link>
      </div>
      <p className="mt-2 text-xs text-slate-500">Free forever for core features. No card required.</p>
    </aside>
  );
}
