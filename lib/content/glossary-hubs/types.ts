import type { GuideSection } from '../buyers-guide/types';
export interface GlossaryHub {
  slug: string; term: string; title: string; metaTitle: string; description: string; updated: string;
  category: string;
  shortDefinition: string;           // 40–60 word answer for the featured snippet
  keyFacts: { label: string; value: string }[];
  sections: GuideSection[];
  faqs: { q: string; a: string }[];
  references: { title: string; url: string }[];
  related: { label: string; href: string }[];
}
