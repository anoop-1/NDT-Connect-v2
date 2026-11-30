// NDT method comparison hubs — 2,000+ word, cited, decision-oriented guides served at /compare/<slug>
// by the side-car (nginx routes only these slugs; all other /compare URLs stay on the main app).
// Quality bar: NDT-CONNECT-CONTEXT.md §8 — every code/standard/physics claim cited [n]; no invented prices.
import type { GuideSection } from '../buyers-guide/types';
export interface CompareHub {
  slug: string;                 // must equal the live main-app slug it replaces
  methodA: string; methodB: string;   // full names
  shortA: string; shortB: string;     // UT, PAUT ...
  updated: string;              // ISO date
  title: string;                // H1
  metaTitle: string;            // <title>
  description: string;          // <=160 chars
  quickAnswer: string;          // the verdict, first thing on the page
  keyFacts: { label: string; value: string }[];
  matrix: { caption: string; rows: [string, string, string][] };   // criterion | A | B
  chooseA: string[]; chooseB: string[];                             // "Choose X when…"
  sections: GuideSection[];
  faqs: { q: string; a: string }[];
  references: { title: string; url: string }[];
  related: { label: string; href: string }[];
}
