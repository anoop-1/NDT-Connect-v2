import type { Metadata } from 'next';
import { searchTitle } from '@/lib/seo-title';
import { notFound } from 'next/navigation';
import DtArticle from '@/components/dt/DtArticle';
import { DT_HUB } from '@/lib/content/dt-hubs';

const URL = 'https://ndt-connect.com/digital-twin-reporting';
export function generateMetadata(): Metadata {
  const c = DT_HUB; if (!c) return {};
  return { title: searchTitle(c.metaTitle), description: c.description, alternates: { canonical: URL },
    openGraph: { title: c.title, description: c.description, url: URL, type: 'article', modifiedTime: c.updated } };
}
export default function DtHubPage() { if (!DT_HUB) notFound(); return <DtArticle c={DT_HUB} />; }
