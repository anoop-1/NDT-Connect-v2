import Link from 'next/link';
import { BookOpen, CalendarDays, Factory, MapPin, Box } from 'lucide-react';
import { RichText } from '@/components/buyers-guide/RichText';
import ProviderToolsBlock from '@/components/seo/ProviderToolsBlock';
import DtTryBlock from './DtTryBlock';
import AtlantisHandoff from '@/components/seo/AtlantisHandoff';
import { DT_APP_URL, DT_PAGES, type DtHub } from '@/lib/content/dt-hubs';
import { samePlaceLinks } from '@/lib/content/cross-links';

const BASE = 'https://ndt-connect.com';
export const dtUrl = (c: DtHub) => c.kind === 'hub' ? `${BASE}/digital-twin-reporting` : `${BASE}/digital-twin-reporting/${c.slug}`;

export function dtJsonLd(c: DtHub) {
  const url = dtUrl(c);
  const strip = (s: string) => s.replace(/\*\*/g, '').replace(/\[\d+\]/g, '');
  const crumbs = [{ name: 'Home', item: BASE }, { name: 'Digital twin reporting', item: `${BASE}/digital-twin-reporting` }];
  if (c.kind !== 'hub') crumbs.push({ name: c.kind === 'city' ? c.city : (c.asset || c.city), item: url });
  return { '@context': 'https://schema.org', '@graph': [
    { '@type': 'SoftwareApplication', name: 'Digital Twin Reporting by Atlantis NDT', applicationCategory: 'BusinessApplication', operatingSystem: 'Web browser', url: DT_APP_URL,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: 'Atlantis NDT', url: 'https://atlantisndt.com' } },
    { '@type': 'Article', headline: c.title, description: c.description, dateModified: c.updated, datePublished: c.updated, mainEntityOfPage: url,
      author: { '@type': 'Organization', name: 'NDT-Connect Editorial Team', url: BASE }, publisher: { '@type': 'Organization', name: 'NDT Connect', url: BASE }, citation: c.references.map(r => r.url) },
    { '@type': 'FAQPage', mainEntity: c.faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: strip(f.a) } })) },
    { '@type': 'BreadcrumbList', itemListElement: crumbs.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, item: x.item })) },
  ] };
}

export default function DtArticle({ c }: { c: DtHub }) {
  const place = c.kind === 'city' ? c.city : undefined;
  const samePlace = c.kind === 'city' ? samePlaceLinks(c.slug, 'dt') : [];
  const assets = DT_PAGES.filter(p => p.kind === 'asset'); const cities = DT_PAGES.filter(p => p.kind === 'city');
  return (
    <div className="mx-auto max-w-6xl py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dtJsonLd(c)) }} />
      <nav className="mb-4 text-sm text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/" className="hover:underline">Home</Link> / {c.kind === 'hub' ? <span className="text-foreground">Digital twin reporting</span> : <><Link href="/digital-twin-reporting" className="hover:underline">Digital twin reporting</Link> / <span className="text-foreground">{place || c.asset}</span></>}
      </nav>
      <div className="grid gap-10 lg:grid-cols-[1fr_280px]">
        <article className="min-w-0">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-brand">Free tool · Atlantis NDT{c.kind === 'city' ? ` · ${c.region}, ${c.country}` : ''}</p>
          <h1 className="text-3xl font-bold leading-tight md:text-4xl">{c.title}</h1>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4" />Updated {new Date(c.updated).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
            <span className="flex items-center gap-1.5"><BookOpen className="h-4 w-4" />NDT-Connect Editorial Team · {c.references.length} cited sources</span>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={DT_APP_URL} className="inline-flex items-center rounded-md bg-brand px-5 py-2.5 font-semibold text-white hover:opacity-90">Try digital twin reporting free</a>
            <a href="#try-digital-twin" className="inline-flex items-center rounded-md border px-5 py-2.5 font-semibold hover:bg-slate-50">How it works</a>
          </div>
          <div className="mt-6 rounded-xl border-l-4 border-brand bg-blue-50/60 p-5">
            <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-brand">At a glance</p>
            <p className="leading-relaxed text-slate-800"><RichText text={c.quickAnswer} /></p>
          </div>
          <dl className="mt-6 grid gap-3 sm:grid-cols-2">
            {c.keyFacts.map(f => (<div key={f.label} className="rounded-lg border p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{f.label}</dt><dd className="mt-1 text-slate-800"><RichText text={f.value} /></dd></div>))}
          </dl>
          <div className="prose-slate mt-8 space-y-10">
            {c.sections.map((s, idx) => (
              <div key={s.id}>
                <section id={s.id} className="scroll-mt-24">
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
                {idx === 1 && <div className="mt-10"><DtTryBlock place={place} /></div>}
              </div>
            ))}
            <section id="faq" className="scroll-mt-24">
              <h2 className="mb-3 text-2xl font-bold">Frequently asked questions</h2>
              <div className="space-y-3">{c.faqs.map(f => (<details key={f.q} className="rounded-lg border p-4"><summary className="cursor-pointer font-medium">{f.q}</summary><p className="mt-2 leading-relaxed text-slate-700"><RichText text={f.a} /></p></details>))}</div>
            </section>
            <AtlantisHandoff kind="consulting" place={place || 'oil and gas'} slug={`dt-${c.slug}`} />
            <AtlantisHandoff kind="training" place={place || 'you'} slug={`dt-${c.slug}`} />
            <ProviderToolsBlock place={place || 'your region'} />
            <section id="references" className="scroll-mt-24">
              <h2 className="mb-3 text-xl font-bold">References</h2>
              <ol className="list-decimal space-y-1.5 pl-6 text-sm text-slate-600">{c.references.map((r, i) => <li key={i} id={`ref-${i + 1}`} className="scroll-mt-24"><a href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="hover:underline">{r.title}</a></li>)}</ol>
              <p className="mt-4 text-xs text-muted-foreground">Digital Twin Reporting is an Atlantis NDT product. It visualises thickness data you supply; acceptance, remaining-life and interval decisions stay with the qualified inspector and the governing code edition.</p>
            </section>
          </div>
        </article>
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl border p-5"><p className="mb-3 font-semibold">On this page</p>
            <ul className="space-y-1.5 text-sm">{c.sections.map(s => <li key={s.id}><a href={`#${s.id}`} className="text-slate-600 hover:text-brand">{s.h2}</a></li>)}<li><a href="#try-digital-twin" className="text-slate-600 hover:text-brand">Try it free</a></li><li><a href="#faq" className="text-slate-600 hover:text-brand">FAQs</a></li></ul></div>
          {c.industries.length > 0 && <div className="rounded-xl border p-5"><p className="mb-3 flex items-center gap-1.5 font-semibold"><Factory className="h-4 w-4 text-brand" />Assets covered</p><div className="flex flex-wrap gap-2">{c.industries.map(i => <span key={i} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">{i}</span>)}</div></div>}
          {assets.length > 0 && <div className="rounded-xl border p-5"><p className="mb-3 flex items-center gap-1.5 font-semibold"><Box className="h-4 w-4 text-brand" />Digital twins by asset</p><ul className="space-y-1.5 text-sm">{assets.map(a => <li key={a.slug}><Link href={`/digital-twin-reporting/${a.slug}`} className="text-slate-600 hover:text-brand">{a.asset}</Link></li>)}</ul></div>}
          {samePlace.length > 0 && <div className="rounded-xl border p-5"><p className="mb-3 flex items-center gap-1.5 font-semibold"><BookOpen className="h-4 w-4 text-brand" />More for {c.city}</p><ul className="space-y-1.5 text-sm">{samePlace.map(l => <li key={l.href}><Link href={l.href} className="text-slate-600 hover:text-brand">{l.label}</Link></li>)}</ul></div>}
          {cities.length > 0 && <div className="rounded-xl border p-5"><p className="mb-3 flex items-center gap-1.5 font-semibold"><MapPin className="h-4 w-4 text-brand" />Digital twin reporting by city</p><ul className="space-y-1.5 text-sm">{cities.map(a => <li key={a.slug}><Link href={`/digital-twin-reporting/${a.slug}`} className="text-slate-600 hover:text-brand">{a.city}</Link></li>)}</ul></div>}
          <div className="rounded-xl border p-5"><p className="mb-3 font-semibold">Related</p><ul className="space-y-1.5 text-sm">{c.related.map(r => <li key={r.href}><Link href={r.href} className="text-slate-600 hover:text-brand">{r.label}</Link></li>)}</ul></div>
        </aside>
      </div>
    </div>
  );
}
