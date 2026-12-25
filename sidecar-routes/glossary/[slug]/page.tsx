import type { Metadata } from 'next';
import { searchTitle } from '@/lib/seo-title';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BookOpen, CalendarDays, BadgeCheck } from 'lucide-react';
import { GLOSSARY_HUBS, getGlossaryHub } from '@/lib/content/glossary-hubs';
import { RichText } from '@/components/buyers-guide/RichText';

const BASE = 'https://ndt-connect.com';
const REVIEWER = { name: 'Anoop Rayavarapu', jobTitle: 'ASNT NDT Level III (RT, UT, MT, PT, VT)', url: 'https://ndt-connect.com/ndt-leaders/anoop-rayavarapu' };
export const dynamicParams = false;
export function generateStaticParams() { return GLOSSARY_HUBS.map((g) => ({ slug: g.slug })); }
export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const g = getGlossaryHub(params.slug); if (!g) return {};
  const url = `${BASE}/glossary/${g.slug}`;
  return { title: searchTitle(g.metaTitle), description: g.description, alternates: { canonical: url }, openGraph: { title: g.title, description: g.description, url, type: 'article', modifiedTime: g.updated } };
}
export default function GlossaryTermPage({ params }: { params: { slug: string } }) {
  const g = getGlossaryHub(params.slug); if (!g) notFound();
  const url = `${BASE}/glossary/${g.slug}`;
  const strip = (s: string) => s.replace(/\*\*/g, '').replace(/\[\d+\]/g, '');
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'DefinedTerm', name: g.term, description: strip(g.shortDefinition), url, inDefinedTermSet: { '@type': 'DefinedTermSet', name: 'NDT-Connect NDT Glossary', url: `${BASE}/glossary` } },
    { '@type': 'TechArticle', headline: g.title, description: g.description, dateModified: g.updated, mainEntityOfPage: url, articleSection: g.category,
      author: { '@type': 'Person', name: REVIEWER.name, jobTitle: REVIEWER.jobTitle, url: REVIEWER.url },
      publisher: { '@type': 'Organization', name: 'NDT Connect', url: BASE }, citation: g.references.map((r) => r.url) },
    { '@type': 'FAQPage', mainEntity: g.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: strip(f.a) } })) },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
      { '@type': 'ListItem', position: 2, name: 'NDT glossary', item: `${BASE}/glossary` },
      { '@type': 'ListItem', position: 3, name: g.term, item: url } ] },
  ] };
  return (
    <div className="mx-auto max-w-6xl py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <nav className="mb-4 text-sm text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/" className="hover:underline">Home</Link> / <Link href="/glossary" className="hover:underline">NDT glossary</Link> / <span className="text-foreground">{g.term}</span>
      </nav>
      <div className="grid gap-10 lg:grid-cols-[1fr_280px]">
        <article className="min-w-0">
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wider text-brand"><BookOpen className="h-4 w-4" />NDT glossary · {g.category}</p>
          <h1 className="text-3xl font-bold leading-tight md:text-4xl">{g.title}</h1>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4" />Updated {new Date(g.updated).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
            <span className="flex items-center gap-1.5"><BadgeCheck className="h-4 w-4 text-brand" />Reviewed by <Link href={REVIEWER.url} className="text-brand hover:underline">{REVIEWER.name}</Link>, ASNT NDT Level III · {g.references.length} cited sources</span>
          </div>
          <div className="mt-6 rounded-xl border-l-4 border-brand bg-blue-50/60 p-5">
            <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-brand">Definition</p>
            <p className="text-lg leading-relaxed text-slate-800"><RichText text={g.shortDefinition} /></p>
          </div>
          <dl className="mt-6 grid gap-3 sm:grid-cols-2">
            {g.keyFacts.map((k) => (
              <div key={k.label} className="rounded-xl border p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{k.label}</dt><dd className="mt-1 text-sm text-slate-800"><RichText text={k.value} /></dd></div>
            ))}
          </dl>
          {g.sections.map((s) => (
            <section key={s.id} id={s.id} className="mt-10 scroll-mt-28">
              <h2 className="mb-3 text-2xl font-bold">{s.h2}</h2>
              {s.paragraphs.map((p, i) => <p key={i} className="mb-3 leading-relaxed text-slate-700"><RichText text={p} /></p>)}
              {s.bullets && <ul className="mb-3 ml-5 list-disc space-y-1 text-slate-700">{s.bullets.map((b, i) => <li key={i}><RichText text={b} /></li>)}</ul>}
              {s.table && (
                <div className="my-4 overflow-x-auto rounded-xl border">
                  <table className="w-full text-sm"><caption className="p-3 text-left font-semibold">{s.table.caption}</caption>
                    <thead className="bg-slate-50"><tr>{s.table.head.map((h) => <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
                    <tbody>{s.table.rows.map((r, i) => <tr key={i} className="border-t">{r.map((c, j) => <td key={j} className="px-3 py-2 align-top"><RichText text={c} /></td>)}</tr>)}</tbody></table>
                </div>)}
            </section>
          ))}
          <section id="faq" className="mt-10">
            <h2 className="mb-3 text-2xl font-bold">Frequently asked questions</h2>
            <div className="divide-y rounded-xl border">{g.faqs.map((f) => (
              <details key={f.q} className="p-4"><summary className="cursor-pointer font-semibold">{f.q}</summary><p className="mt-2 text-slate-700"><RichText text={f.a} /></p></details>))}</div>
          </section>
          <section id="references" className="mt-10">
            <h2 className="mb-3 text-xl font-bold">References</h2>
            <ol className="ml-5 list-decimal space-y-1 text-sm text-slate-600">{g.references.map((r, i) => (
              <li key={r.url} id={`ref-${i + 1}`}><a href={r.url} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">{r.title}</a></li>))}</ol>
          </section>
        </article>
        <aside className="space-y-6">
          <div className="rounded-xl border p-4 lg:sticky lg:top-28">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">On this page</p>
            <ul className="space-y-1.5 text-sm">{g.sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className="text-slate-700 hover:text-brand">{s.h2}</a></li>)}<li><a href="#faq" className="text-slate-700 hover:text-brand">FAQs</a></li></ul>
            <p className="mb-2 mt-5 text-sm font-semibold uppercase tracking-wide text-slate-500">Related</p>
            <ul className="space-y-1.5 text-sm">{g.related.map((r) => <li key={r.href}><Link href={r.href} className="text-brand hover:underline">{r.label}</Link></li>)}</ul>
            <div className="mt-5 rounded-lg bg-brand/5 p-3 text-sm">
              <p className="font-semibold text-slate-900">Free NDT tools</p>
              <p className="mt-1 text-slate-600">Calculators, certification planners and quote builders.</p>
              <Link href="/tools" className="mt-2 inline-block font-semibold text-brand hover:underline">Browse tools →</Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
