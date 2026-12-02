import type { GuideSection } from '../buyers-guide/types';
export interface ArticleAuthor { name: string; jobTitle: string; credentials: string[]; bio: string; url?: string; sameAs?: string[] }
export interface Article {
  slug: string; title: string; metaTitle: string; description: string;
  published: string; updated: string; category: string;
  author: ArticleAuthor;
  quickAnswer: string; keyTakeaways: string[];
  sections: GuideSection[];
  faqs: { q: string; a: string }[];
  references: { title: string; url: string }[];
  related: { label: string; href: string }[];
}
