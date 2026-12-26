import type { Metadata } from 'next';
import { searchTitle } from '@/lib/seo-title';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CalendarDays, BookOpen, CheckCircle2, Scale, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { COMPARE_HUBS, getCompareHub } from '@/lib/content/compare-hubs';
import { RichText } from '@/components/buyers-guide/RichText';

const BASE = 'https://ndt-connect.com';
export const dynamicParams = false;
export function generateStaticParams() { return COMPARE_HUBS.map(c => ({ slug: c.slug })); }

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const c = getCompareHub(params.slug); if (!c) return {};
  const url = `${BASE}/compare/${c.slug}`;
  return {
    title: searchTitle(c.metaTitle), description: c.description, alternates: { canonical: url },
    openGraph: { title: c.title, description: c.description, url, type: 'article', modifiedTime: c.updated },
  };
}

export default function CompareHubPage({ params }: { params: { slug: string } }) {
  const c = getCompareHub(params.slug); if (!c) notFound();
  const url = `${BASE}/compare/${c.slug}`;
  const strip = (s: string) => s.replace(/\*\*/g, '').replace(/\[\d+\]/g, '');
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Article', headline: c.title, description: c.description, dateModified: c.updated, datePublished: c.updated,
        mainEntityOfPage: url, about: [{ '@type': 'Thing', name: c.methodA }, { '@type': 'Thing', name: c.methodB }],
        author: { '@type': 'Organization', name: 'NDT-Connect Editorial Team', url: BASE },
        publisher: { '@type': 'Organization', name: 'NDT Connect', url: BASE }, citation: c.references.map(r => r.url) },
      { '@type': 'FAQPage', mainEntity: c.faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: strip(f.a) } })) },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
        { '@type': 'ListItem', position: 2, name: 'Compare NDT methods', item: `${BASE}/compare` },
        { '@type': 'ListItem', position: 3, name: `${c.shortA} vs ${c.shortB}`, item: url } ] },
    ],
  };
  return (
    <div className="mx-auto max-w-6xl py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <nav className="mb-4 text-sm text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/" className="hover:underline">Home</Link> / <Link href="/compare" className="hover:underline">Compare NDT methods</Link> / <span className="text-foreground">{c.shortA} vs {c.shortB}</span>
      </nav>
      <div className="grid gap-10 lg:grid-cols-[1fr_280px]">
        <article className="min-w-0">
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wider text-brand"><Scale className="h-4 w-4" />Method comparison</p>
          <h1 className="text-3xl font-bold leading-tight md:text-4xl">{c.title}</h1>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4" />Updated {new Date(c.updated).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
            <span className="flex items-center gap-1.5"><BookOpen className="h-4 w-4" />NDT-Connect Editorial Team · {c.references.length} cited sources</span>
          </div>

          <div className="mt-6 rounded-xl border-l-4 border-brand bg-blue-50/60 p-5">
            <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-brand">Short answer</p>
            <p className="leading-relaxed text-slate-800"><RichText text={c.quickAnswer} /></p>
          </div>

          <dl className="mt-6 grid gap-3 sm:grid-cols-2">
            {c.keyFacts.map(f => (
              <div key={f.label} className="rounded-lg border p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{f.label}</dt><dd className="mt-1 text-slate-800"><RichText text={f.value} /></dd></div>
            ))}
          </dl>

          <section id="matrix" className="mt-8 scroll-mt-24">
            <h2 className="mb-3 text-2xl font-bold">{c.shortA} vs {c.shortB}: side-by-side</h2>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-left text-sm">
                <caption className="bg-slate-50 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">{c.matrix.caption}</caption>
                <thead className="bg-slate-100"><tr><th className="px-3 py-2 font-semibold">Criterion</th><th className="px-3 py-2 font-semibold">{c.methodA} ({c.shortA})</th><th className="px-3 py-2 font-semibold">{c.methodB} ({c.shortB})</th></tr></thead>
                <tbody>{c.matrix.rows.map((r, i) => <tr key={i} className="border-t align-top">{r.map((v, j) => <td key={j} className={`px-3 py-2 ${j === 0 ? 'font-medium' : ''}`}><RichText text={v} /></td>)}</tr>)}</tbody>
              </table>
            </div>
          </section>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {[{ h: `Choose ${c.shortA} when…`, items: c.chooseA }, { h: `Choose ${c.shortB} when…`, items: c.chooseB }].map(b => (
              <div key={b.h} className="rounded-xl border p-5">
                <p className="mb-3 font-semibold">{b.h}</p>
                <ul className="space-y-2 text-sm text-slate-700">{b.items.map((t, i) => <li key={i} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" /><span><RichText text={t} /></span></li>)}</ul>
              </div>
            ))}
          </div>

          <div className="prose-slate mt-10 space-y-10">
            {c.sections.map(s => (
              <section key={s.id} id={s.id} className="scroll-mt-24">
                <h2 className="mb-3 text-2xl font-bold">{s.h2}</h2>
                {s.paragraphs.map((p, i) => <p key={i} className="mb-4 leading-relaxed text-slate-700"><RichText text={p} /></p>)}
                {s.table && (
                  <div className="my-5 overflow-x-auto rounded-lg border">
                    <table className="w-full text-left text-sm">
                      <caption className="bg-slate-50 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">{s.table.caption}</caption>
                      <thead className="bg-slate-100"><tr>{s.table.head.map(h => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
                      <tbody>{s.table.rows.map((r, i) => <tr key={i} className="border-t align-top">{r.map((v, j) => <td key={j} className={`px-3 py-2 ${j === 0 ? 'font-medium' : ''}`}><RichText text={v} /></td>)}</tr>)}</tbody>
                    </table>
                  </div>
                )}
                {s.bullets && <ul className="mb-4 list-disc space-y-2 pl-6 text-slate-700">{s.bullets.map((b, i) => <li key={i}><RichText text={b} /></li>)}</ul>}
              </section>
            ))}

            <section id="faq" className="scroll-mt-24">
              <h2 className="mb-3 text-2xl font-bold">Frequently asked questions: {c.shortA} vs {c.shortB}</h2>
              <div className="space-y-3">{c.faqs.map(f => (
                <details key={f.q} className="rounded-lg border p-4"><summary className="cursor-pointer font-medium">{f.q}</summary><p className="mt-2 leading-relaxed text-slate-700"><RichText text={f.a} /></p></details>
              ))}</div>
            </section>

            <section className="rounded-2xl bg-brand p-8 text-white">
              <h2 className="text-2xl font-bold">Need {c.shortA} or {c.shortB} on a real job?</h2>
              <p className="mt-2 max-w-2xl opacity-90">Describe the component, material and code, and NDT-Connect matches you with qualified inspection companies — or create a free profile to list your own {c.shortA}/{c.shortB} services and receive requests.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button asChild size="lg" variant="secondary"><Link href="/request-service">Request an inspection <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>
                <Button asChild size="lg" variant="outline" className="border-white bg-transparent text-white hover:bg-white hover:text-brand"><Link href={`/register?redirect=/compare/${c.slug}`}>List your NDT company free</Link></Button>
              </div>
            </section>

            <section id="references" className="scroll-mt-24">
              <h2 className="mb-3 text-xl font-bold">References</h2>
              <ol className="list-decimal space-y-1.5 pl-6 text-sm text-slate-600">
                {c.references.map((r, i) => <li key={i} id={`ref-${i + 1}`} className="scroll-mt-24"><a href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="hover:underline">{r.title}</a></li>)}
              </ol>
              <p className="mt-4 text-xs text-muted-foreground">Technique selection must follow the governing code, the client specification and a qualified procedure. Code editions change; confirm the edition your contract invokes. Cost notes are qualitative — get quotes for your scope.</p>
            </section>
          </div>
        </article>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl border p-5">
            <p className="mb-3 font-semibold">On this page</p>
            <ul className="space-y-1.5 text-sm"><li><a href="#matrix" className="text-slate-600 hover:text-brand">Side-by-side matrix</a></li>{c.sections.map(s => <li key={s.id}><a href={`#${s.id}`} className="text-slate-600 hover:text-brand">{s.h2}</a></li>)}
              <li><a href="#faq" className="text-slate-600 hover:text-brand">FAQs</a></li><li><a href="#references" className="text-slate-600 hover:text-brand">References</a></li></ul>
          </div>
          <div className="rounded-xl border p-5">
            <p className="mb-3 flex items-center gap-1.5 font-semibold"><Wrench className="h-4 w-4 text-brand" />Related guides and tools</p>
            <ul className="space-y-1.5 text-sm">{c.related.map(r => <li key={r.href}><Link href={r.href} className="text-slate-600 hover:text-brand">{r.label}</Link></li>)}
              <li><Link href="/compare" className="font-medium text-brand hover:underline">All method comparisons →</Link></li></ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
