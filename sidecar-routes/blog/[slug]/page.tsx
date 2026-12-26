import type { Metadata } from 'next';
import { searchTitle } from '@/lib/seo-title';
import { notFound } from 'next/navigation';
import { ArticleView } from '@/components/articles/ArticleView';
import { ARTICLES, getArticle } from '@/lib/content/articles';

const BASE = 'https://ndt-connect.com';
export const dynamicParams = false;
export function generateStaticParams() { return ARTICLES.map((a) => ({ slug: a.slug })); }

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const a = getArticle(params.slug); if (!a) return {};
  const url = `${BASE}/blog/${a.slug}`;
  return { title: searchTitle(a.metaTitle), description: a.description, alternates: { canonical: url }, authors: [{ name: a.author.name, url: a.author.url }],
    openGraph: { title: a.title, description: a.description, url, type: 'article', publishedTime: a.published, modifiedTime: a.updated, authors: [a.author.name] } };
}

export default function ArticlePage({ params }: { params: { slug: string } }) {
  const a = getArticle(params.slug); if (!a) notFound();
  return <ArticleView a={a} path={`/blog/${a.slug}`} crumb={{ name: 'Articles', href: '/blog' }} />;
}
