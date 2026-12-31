import type { Metadata } from 'next';
import { searchTitle } from '@/lib/seo-title';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ComponentType } from 'react';
import { CalendarDays, Wrench } from 'lucide-react';
import { LEAD_TOOLS, getLeadTool, SEGMENTS } from '@/lib/content/lead-tools';
import { RichText } from '@/components/buyers-guide/RichText';
import { LeadCTA } from '@/components/lead-tools/LeadCTA';
import { EmailSignup } from '@/components/lead-tools/EmailSignup';
import CertRenewalCalculator from '@/components/lead-tools/CertRenewalCalculator';
import TofdPcsCalculator from '@/components/lead-tools/TofdPcsCalculator';
import JobQuoteBuilder from '@/components/lead-tools/JobQuoteBuilder';
import CalibrationPlanner from '@/components/lead-tools/CalibrationPlanner';
import RfqBuilder from '@/components/lead-tools/RfqBuilder';
import SamplingPlanner from '@/components/lead-tools/SamplingPlanner';

const TOOLS: Record<string, ComponentType> = {
  'ndt-certification-renewal-calculator': CertRenewalCalculator,
  'tofd-pcs-calculator': TofdPcsCalculator,
  'ndt-job-quote-builder': JobQuoteBuilder,
  'calibration-due-date-planner': CalibrationPlanner,
  'ndt-rfq-builder': RfqBuilder,
  'weld-nde-sampling-planner': SamplingPlanner,
};
const BASE = 'https://ndt-connect.com';
export const dynamicParams = false;
export function generateStaticParams() { return LEAD_TOOLS.map((t) => ({ slug: t.slug })); }
export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const t = getLeadTool(params.slug); if (!t) return {};
  const url = `${BASE}/tools/${t.slug}`;
  return { title: searchTitle(t.metaTitle), description: t.description, alternates: { canonical: url }, openGraph: { title: t.title, description: t.description, url, type: 'website' } };
}

export default function LeadToolPage({ params }: { params: { slug: string } }) {
  const t = getLeadTool(params.slug); const Tool = TOOLS[params.slug];
  if (!t || !Tool) notFound();
  const url = `${BASE}/tools/${t.slug}`;
  const strip = (s: string) => s.replace(/\*\*/g, '').replace(/\[\d+\]/g, '');
  const seg = SEGMENTS[t.segment];
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebApplication', name: t.name, url, description: t.description, applicationCategory: 'BusinessApplication', operatingSystem: 'Any (web browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, audience: { '@type': 'Audience', audienceType: seg.label }, dateModified: t.updated,
      publisher: { '@type': 'Organization', name: 'NDT Connect', url: BASE } },
    { '@type': 'FAQPage', mainEntity: t.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: strip(f.a) } })) },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
      { '@type': 'ListItem', position: 2, name: 'Free NDT tools', item: `${BASE}/tools` },
      { '@type': 'ListItem', position: 3, name: t.name, item: url } ] },
  ] };
  return (
    <div className="mx-auto max-w-6xl py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <nav className="mb-4 text-sm text-muted-foreground print:hidden" aria-label="Breadcrumb">
        <Link href="/" className="hover:underline">Home</Link> / <Link href="/tools" className="hover:underline">Free NDT tools</Link> / <span className="text-foreground">{t.name}</span>
      </nav>
      <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wider text-brand"><Wrench className="h-4 w-4" />Free tool for {seg.plural.toLowerCase()}</p>
      <h1 className="text-3xl font-bold leading-tight md:text-4xl">{t.title}</h1>
      <p className="mt-3 max-w-3xl text-lg text-slate-600">{t.intro}</p>
      <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground"><CalendarDays className="h-4 w-4" />Updated {new Date(t.updated).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })} · Free, no signup to use</p>

      <div className="mt-6"><Tool /></div>
      <div className="mt-6 print:hidden"><LeadCTA segment={t.segment} slug={t.slug} /></div>
      {(t.segment === 'provider' || t.alsoFor?.includes('provider')) && <div className="mt-6 print:hidden"><EmailSignup slug={t.slug} /></div>}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_280px]">
        <article className="min-w-0 space-y-8">
          {t.sections.map((s) => (
            <section key={s.id} id={s.id}>
              <h2 className="mb-3 text-2xl font-bold">{s.h2}</h2>
              {s.paragraphs.map((p, i) => <p key={i} className="mb-3 leading-relaxed text-slate-700"><RichText text={p} /></p>)}
              {s.bullets && <ul className="ml-5 list-disc space-y-1 text-slate-700">{s.bullets.map((b, i) => <li key={i}><RichText text={b} /></li>)}</ul>}
            </section>
          ))}
          <section id="faq">
            <h2 className="mb-3 text-2xl font-bold">Frequently asked questions</h2>
            <div className="divide-y rounded-xl border">{t.faqs.map((f) => (
              <details key={f.q} className="group p-4"><summary className="cursor-pointer font-semibold">{f.q}</summary><p className="mt-2 text-slate-700"><RichText text={f.a} /></p></details>))}</div>
          </section>
          {t.references.length > 0 && (
            <section id="references">
              <h2 className="mb-3 text-xl font-bold">References</h2>
              <ol className="ml-5 list-decimal space-y-1 text-sm text-slate-600">{t.references.map((r, i) => (
                <li key={r.url} id={`ref-${i + 1}`}><a href={r.url} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">{r.title}</a></li>))}</ol>
            </section>
          )}
        </article>
        <aside className="space-y-6 print:hidden">
          <div className="rounded-xl border p-4">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Related</p>
            <ul className="space-y-1.5 text-sm">{t.related.map((r) => <li key={r.href}><Link href={r.href} className="text-brand hover:underline">{r.label}</Link></li>)}
              <li><Link href="/tools" className="font-semibold text-brand hover:underline">All free NDT tools →</Link></li></ul>
          </div>
          <div className="lg:sticky lg:top-28"><LeadCTA segment={t.segment} slug={t.slug} compact /></div>
        </aside>
      </div>
    </div>
  );
}
