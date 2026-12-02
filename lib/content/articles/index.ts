import type { Article } from './types';
import { ALL_ARTICLES } from './all';
export const ARTICLES: Article[] = ALL_ARTICLES;
export const getArticle = (slug: string) => ARTICLES.find((a) => a.slug === slug);
export type { Article } from './types';
