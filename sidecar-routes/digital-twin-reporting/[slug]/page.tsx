import type { Metadata } from 'next';
import { searchTitle } from '@/lib/seo-title';
import { notFound } from 'next/navigation';
import DtArticle from '@/components/dt/DtArticle';
import { DT_PAGES, getDtPage } from '@/lib/content/dt-hubs';

const BASE = 'https://ndt-connect.com/digital-twin-reporting';
export const dynamicParams = false;
export function generateStaticParams() { return DT_PAGES.map(c => ({ slug: c.slug })); }
export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const c = getDtPage(params.slug); if (!c) return {};
  const url = `${BASE}/${c.slug}`;
  return { title: searchTitle(c.metaTitle), description: c.description, alternates: { canonical: url },
    openGraph: { title: c.title, description: c.description, url, type: 'article', modifiedTime: c.updated } };
}
export default function DtPage({ params }: { params: { slug: string } }) {
  const c = getDtPage(params.slug); if (!c) notFound(); return <DtArticle c={c} />;
}
