// Cost pages only (split from sitemap-guides.xml so Search Console reports their indexing separately).
// Lists exactly the pages app/cost-guide/[city]/[service] lets Google index: same city list, same
// shouldIndexCity(…, 'cost') rule, so no noindex page is ever listed.
import { PUBLISHABLE_CITIES } from '@/data/cities';
import { shouldIndexCity } from '@/lib/seo/indexability';
export const dynamic = 'force-static';
const BASE = 'https://ndt-connect.com';
// Date the published-rates content last changed (lib/content/published-rates.ts). Update with the rates.
const LASTMOD = '2026-12-31';
const METHODS = ['ultrasonic-testing', 'radiographic-testing', 'magnetic-particle-testing', 'penetrant-testing', 'visual-testing', 'phased-array-ut'];
export function GET() {
  const paths = [
    '/cost-guide',
    '/learn/ndt-inspection-cost-index',
    ...PUBLISHABLE_CITIES.filter((c) => shouldIndexCity(c.slug, 'cost')).flatMap((c) => METHODS.map((m) => `/cost-guide/${c.slug}/${m}`)),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${BASE}${p}</loc><lastmod>${LASTMOD}</lastmod></url>`).join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
