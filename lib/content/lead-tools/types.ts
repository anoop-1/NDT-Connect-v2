export type Segment = 'client' | 'provider' | 'inspector';
export interface LeadToolSection { id: string; h2: string; paragraphs: string[]; bullets?: string[] }
export interface LeadTool {
  slug: string;
  segment: Segment;
  /** Secondary audiences shown as tags on the hub. */
  alsoFor?: Segment[];
  updated: string;
  name: string;          // short card name
  title: string;         // H1
  metaTitle: string;
  description: string;   // <=160 chars
  intro: string;         // 1-2 sentences above the tool
  sections: LeadToolSection[];
  faqs: { q: string; a: string }[];
  references: { title: string; url: string }[];
  related: { label: string; href: string }[];
}
export const SEGMENTS: Record<Segment, { label: string; plural: string; role: string; blurb: string }> = {
  client: { label: 'Asset owners & buyers', plural: 'Clients', role: 'client', blurb: 'Plan, scope and buy inspection with confidence.' },
  provider: { label: 'NDT companies', plural: 'Providers', role: 'provider', blurb: 'Quote faster, stay audit-ready and win more work.' },
  inspector: { label: 'Technicians & Level IIIs', plural: 'Technicians', role: 'inspector', blurb: 'Field calculators and certification tools for working inspectors.' },
};
