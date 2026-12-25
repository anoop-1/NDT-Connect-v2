import { NextResponse } from 'next/server';
import { PUBLISHED_RATES, RATE_SOURCES } from '@/lib/content/published-rates';

// Public CSV of the published US method rates behind /learn/ndt-inspection-cost-index.
export const dynamic = 'force-static';

const csv = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

export async function GET() {
  const rows = [
    ['method', 'hourly_low_usd', 'hourly_high_usd', 'industrial_imaging_2026', 'ndtintel_2026', 'source_1', 'source_2'],
    ...Object.entries(PUBLISHED_RATES).map(([method, r]) => [
      method, r.low, r.high, r.industrialImaging, r.ndtIntel, RATE_SOURCES.industrialImaging.url, RATE_SOURCES.ndtIntel.url,
    ]),
  ];
  return new NextResponse(rows.map((r) => r.map(csv).join(',')).join('\n') + '\n', {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="ndt-inspection-cost-index-2026.csv"',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
