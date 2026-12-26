import type { Metadata } from 'next';
import { searchTitle } from '@/lib/seo-title';
import { notFound } from 'next/navigation';
import { ArticleView } from '@/components/articles/ArticleView';
import { inSection, getPageHub } from '@/lib/content/page-hubs';

const BASE = 'https://ndt-connect.com';
export const dynamicParams = false;
export function generateStaticParams() { return inSection('certifications').map((p) => ({ slug: p.path.split('/').pop()! })); }

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = getPageHub(`/certifications/${params.slug}`); if (!p) return {};
  const url = `${BASE}${p.path}`;
  return { title: searchTitle(p.metaTitle), description: p.description, alternates: { canonical: url }, authors: [{ name: p.author.name, url: p.author.url }],
    openGraph: { title: p.title, description: p.description, url, type: 'article', publishedTime: p.published, modifiedTime: p.updated, authors: [p.author.name] } };
}

export default function Page({ params }: { params: { slug: string } }) {
  const p = getPageHub(`/certifications/${params.slug}`); if (!p) notFound();
  return <ArticleView a={p} path={p.path} crumb={{ name: 'Certifications', href: '/certifications' }} />;
}
