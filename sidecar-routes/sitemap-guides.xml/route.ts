import { ARTICLES } from '@/lib/content/articles';
import { PAGE_HUBS } from '@/lib/content/page-hubs';
import { LEAD_TOOLS } from '@/lib/content/lead-tools';
import { DT_HUB, DT_PAGES } from '@/lib/content/dt-hubs';
export const dynamic = 'force-static';
const BASE = 'https://ndt-connect.com';
export function GET() {
  const urls = [
    { loc: `${BASE}/tools`, lastmod: '2026-12-02' },
    { loc: `${BASE}/ndt-jobs`, lastmod: '2026-12-31' },
    ...LEAD_TOOLS.map((t) => ({ loc: `${BASE}/tools/${t.slug}`, lastmod: t.updated })),
    ...ARTICLES.map((a) => ({ loc: `${BASE}/blog/${a.slug}`, lastmod: a.updated })),
    ...PAGE_HUBS.map((p) => ({ loc: `${BASE}${p.path}`, lastmod: p.updated })),
    ...(DT_HUB ? [{ loc: `${BASE}/digital-twin-reporting`, lastmod: DT_HUB.updated }] : []),
    ...DT_PAGES.map((d) => ({ loc: `${BASE}/digital-twin-reporting/${d.slug}`, lastmod: d.updated })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u.loc}</loc><lastmod>${u.lastmod}</lastmod></url>`).join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
