import { ARTICLES } from '@/lib/content/articles';
import { LEAD_TOOLS } from '@/lib/content/lead-tools';
export const dynamic = 'force-static';
const BASE = 'https://ndt-connect.com';
export function GET() {
  const urls = [
    { loc: `${BASE}/tools`, lastmod: '2026-12-02' },
    ...LEAD_TOOLS.map((t) => ({ loc: `${BASE}/tools/${t.slug}`, lastmod: t.updated })),
    ...ARTICLES.map((a) => ({ loc: `${BASE}/blog/${a.slug}`, lastmod: a.updated })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u.loc}</loc><lastmod>${u.lastmod}</lastmod></url>`).join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
