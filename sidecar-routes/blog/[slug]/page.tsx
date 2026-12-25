import type { Metadata } from 'next';
import { searchTitle } from '@/lib/seo-title';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CalendarDays, Clock, BadgeCheck, BookOpen } from 'lucide-react';
import { ARTICLES, getArticle } from '@/lib/content/articles';
import { RichText } from '@/components/buyers-guide/RichText';

const BASE = 'https://ndt-connect.com';
export const dynamicParams = false;
export function generateStaticParams() { return ARTICLES.map((a) => ({ slug: a.slug })); }
const words = (a: NonNullable<ReturnType<typeof getArticle>>) => [a.quickAnswer, ...a.keyTakeaways, ...a.sections.flatMap((s) => [s.h2, ...s.paragraphs, ...(s.bullets || [])]), ...a.faqs.flatMap((f) => [f.q, f.a])].join(' ').split(/\s+/).length;

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const a = getArticle(params.slug); if (!a) return {};
  const url = `${BASE}/blog/${a.slug}`;
  return { title: searchTitle(a.metaTitle), description: a.description, alternates: { canonical: url }, authors: [{ name: a.author.name, url: a.author.url }],
    openGraph: { title: a.title, description: a.description, url, type: 'article', publishedTime: a.published, modifiedTime: a.updated, authors: [a.author.name] } };
}

export default function ArticlePage({ params }: { params: { slug: string } }) {
  const a = getArticle(params.slug); if (!a) notFound();
  const url = `${BASE}/blog/${a.slug}`; const n = words(a); const mins = Math.max(1, Math.round(n / 230));
  const strip = (s: string) => s.replace(/\*\*/g, '').replace(/\[\d+\]/g, '');
  const date = (d: string) => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const person = { '@type': 'Person', name: a.author.name, jobTitle: a.author.jobTitle, description: a.author.bio, url: a.author.url, sameAs: a.author.sameAs,
    knowsAbout: ['Nondestructive testing', 'Ultrasonic testing', 'Radiographic testing', 'Magnetic particle testing', 'Penetrant testing', 'Visual testing'],
    hasCredential: a.author.credentials.map((c) => ({ '@type': 'EducationalOccupationalCredential', name: c })),
    worksFor: { '@type': 'Organization', name: 'Atlantis NDT', url: 'https://atlantisndt.com' } };
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'TechArticle', headline: a.title, description: a.description, datePublished: a.published, dateModified: a.updated, mainEntityOfPage: url,
      articleSection: a.category, wordCount: n, author: person, publisher: { '@type': 'Organization', name: 'NDT Connect', url: BASE, logo: { '@type': 'ImageObject', url: `${BASE}/logo.png` } },
      citation: a.references.map((r) => r.url) },
    { '@type': 'FAQPage', mainEntity: a.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: strip(f.a) } })) },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
      { '@type': 'ListItem', position: 2, name: 'Articles', item: `${BASE}/blog` },
      { '@type': 'ListItem', position: 3, name: a.title, item: url } ] },
  ] };
  return (
    <div className="mx-auto max-w-6xl py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <nav className="mb-4 text-sm text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/" className="hover:underline">Home</Link> / <Link href="/blog" className="hover:underline">Articles</Link> / <span className="text-foreground">{a.category}</span>
      </nav>
      <div className="grid gap-10 lg:grid-cols-[1fr_280px]">
        <article className="min-w-0">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-brand">{a.category}</p>
          <h1 className="text-3xl font-bold leading-tight md:text-4xl">{a.title}</h1>
          <div className="mt-4 flex items-center gap-3 rounded-xl border bg-slate-50 p-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-base font-bold text-white" aria-hidden="true">AR</div>
            <div className="min-w-0 text-sm">
              <p className="font-semibold text-slate-900">By {a.author.name} <BadgeCheck className="inline h-4 w-4 text-brand" aria-label="Verified credentials" /></p>
              <p className="text-slate-600">{a.author.jobTitle}</p>
              <p className="mt-0.5 flex flex-wrap gap-x-4 text-xs text-slate-500">
                <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />Updated {date(a.updated)}</span>
                <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{mins} min read</span>
                <span className="flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" />{a.references.length} sources</span>
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-xl border-l-4 border-brand bg-blue-50/60 p-5">
            <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-brand">In short</p>
            <p className="leading-relaxed text-slate-800"><RichText text={a.quickAnswer} /></p>
          </div>
          <div className="mt-5 rounded-xl border p-5">
            <p className="mb-2 font-semibold">Key takeaways</p>
            <ul className="ml-5 list-disc space-y-1 text-slate-700">{a.keyTakeaways.map((k, i) => <li key={i}><RichText text={k} /></li>)}</ul>
          </div>

          {a.sections.map((s) => (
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
            <div className="divide-y rounded-xl border">{a.faqs.map((f) => (
              <details key={f.q} className="p-4"><summary className="cursor-pointer font-semibold">{f.q}</summary><p className="mt-2 text-slate-700"><RichText text={f.a} /></p></details>))}</div>
          </section>

          <section className="mt-10 rounded-2xl border bg-slate-50 p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">About the author</p>
            <p className="mt-1 text-lg font-bold">{a.author.name}</p>
            <p className="text-sm text-slate-600">{a.author.jobTitle}</p>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">{a.author.bio}</p>
            <ul className="mt-2 flex flex-wrap gap-2">{a.author.credentials.map((c) => <li key={c} className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200">{c}</li>)}</ul>
          </section>

          <section id="references" className="mt-10">
            <h2 className="mb-3 text-xl font-bold">References</h2>
            <ol className="ml-5 list-decimal space-y-1 text-sm text-slate-600">{a.references.map((r, i) => (
              <li key={r.url} id={`ref-${i + 1}`}><a href={r.url} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">{r.title}</a></li>))}</ol>
          </section>
        </article>
        <aside className="space-y-6">
          <div className="rounded-xl border p-4 lg:sticky lg:top-28">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">On this page</p>
            <ul className="space-y-1.5 text-sm">{a.sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className="text-slate-700 hover:text-brand">{s.h2}</a></li>)}<li><a href="#faq" className="text-slate-700 hover:text-brand">FAQs</a></li></ul>
            <p className="mb-2 mt-5 text-sm font-semibold uppercase tracking-wide text-slate-500">Related</p>
            <ul className="space-y-1.5 text-sm">{a.related.map((r) => <li key={r.href}><Link href={r.href} className="text-brand hover:underline">{r.label}</Link></li>)}</ul>
            <div className="mt-5 rounded-lg bg-brand/5 p-3 text-sm">
              <p className="font-semibold text-slate-900">Free NDT tools</p>
              <p className="mt-1 text-slate-600">Calculators, quote builders and certification planners.</p>
              <Link href="/tools" className="mt-2 inline-block font-semibold text-brand hover:underline">Browse tools →</Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
