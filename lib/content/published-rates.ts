// Single source of truth for NDT price ranges shown on the site.
//
// Every number here is copied from one of two public 2026 US guides, checked in
// December 2026 and cited on the page. We do not apply a city multiplier: no
// public source gives one. Where NDTIntel publishes a regional Level II range
// we show it as a separate, cited line.

export const RATE_SOURCES = {
  industrialImaging: {
    name: 'Industrial Imaging — NDT inspection cost and price list by method (October 2026)',
    url: 'https://industrialimaging.com/blog/ndt-inspection-cost',
  },
  ndtIntel: {
    name: 'NDTIntel — NDT Inspection Rate Guide 2026 (PDF)',
    url: 'https://www.ndtintel.com/guides/pdf/ndt-inspection-rate-guide-2026.pdf',
  },
} as const;

export interface PublishedRate {
  /** Lowest and highest published US hourly figure across the sources (USD). */
  low: number;
  high: number;
  /** What each guide says, in its own unit. */
  industrialImaging: string;
  ndtIntel: string;
}

export const PUBLISHED_RATES: Record<string, PublishedRate> = {
  'visual-testing': { low: 65, high: 150, industrialImaging: '$75–$150 per hour, half-day minimum', ndtIntel: '$65–$120 per hour' },
  'penetrant-testing': { low: 75, high: 150, industrialImaging: '$75–$150 per hour, or per part', ndtIntel: '$75–$130 per hour' },
  'magnetic-particle-testing': { low: 75, high: 160, industrialImaging: '$75–$160 per hour, or per part', ndtIntel: '$75–$140 per hour' },
  'ultrasonic-testing': { low: 80, high: 180, industrialImaging: '$80–$160 per hour for thickness, $90–$180 for welds', ndtIntel: '$85–$175 per hour' },
  'phased-array-ut': { low: 125, high: 250, industrialImaging: '$1,200–$3,000 per day', ndtIntel: '$125–$250 per hour' },
  'radiographic-testing': { low: 95, high: 275, industrialImaging: '$1,200–$3,500 per shift for a two-person crew', ndtIntel: '$95–$200 per hour for film, $125–$275 for digital' },
  'eddy-current-testing': { low: 90, high: 175, industrialImaging: '$1,000–$3,000 per day for tubing', ndtIntel: '$90–$175 per hour' },
};

const BY_CODE: Record<string, string> = {
  VT: 'visual-testing', PT: 'penetrant-testing', MT: 'magnetic-particle-testing', UT: 'ultrasonic-testing',
  PAUT: 'phased-array-ut', RT: 'radiographic-testing', ET: 'eddy-current-testing', ECT: 'eddy-current-testing',
};

export function publishedRate(slugOrCode: string): PublishedRate | undefined {
  return PUBLISHED_RATES[slugOrCode] ?? PUBLISHED_RATES[BY_CODE[slugOrCode]];
}

export const formatRate = (r: { low: number; high: number }) => `$${r.low}–$${r.high}/hr`;

/** NDTIntel regional range for a Level II technician, where it publishes one. */
export function regionalLevel2Range(place: { country?: string; state?: string; region?: string }): { label: string; low: number; high: number } | undefined {
  const country = (place.country ?? '').toLowerCase();
  if (!['us', 'usa', 'united states'].includes(country)) return undefined;
  const state = (place.state ?? '').toLowerCase();
  if (state === 'ca' || state === 'california') return { label: 'California', low: 110, high: 200 };
  if (state === 'ak' || state === 'alaska') return { label: 'Alaska', low: 150, high: 300 };
  if (place.region === 'gulf-coast') return { label: 'the Gulf Coast', low: 85, high: 150 };
  if (place.region === 'southeast') return { label: 'the Southeast', low: 80, high: 140 };
  return undefined;
}

export function isUsPlace(place: { country?: string }): boolean {
  return ['us', 'usa', 'united states'].includes((place.country ?? '').toLowerCase());
}

/** One sentence that says how far the national figure applies to this place. */
export function rateScopeNote(name: string, place: { country?: string; state?: string; region?: string }): string {
  if (!isUsPlace(place)) {
    return `These are US figures. We have not found a reliable published rate for ${name}, so treat them as a benchmark and ask local providers for quotes.`;
  }
  const r = regionalLevel2Range(place);
  return r
    ? `For a Level II technician in ${r.label}, NDTIntel lists $${r.low}–$${r.high} an hour across methods. Neither guide publishes a separate figure for ${name}.`
    : `Neither guide publishes a separate figure for ${name}, so use the national range for a first budget and get local quotes.`;
}

/** Add-ons as listed in the NDTIntel 2026 guide. */
export const PUBLISHED_ADDONS: { label: string; amount: string; detail: string }[] = [
  { label: 'Mobilization and demobilization', amount: '$500–$5,000+', detail: 'per project' },
  { label: 'Overtime and weekends', amount: '1.5–2×', detail: 'times the hourly rate' },
  { label: 'Emergency callout', amount: '$500–$1,500', detail: 'minimum charge' },
  { label: 'Standby or waiting', amount: '$50–$100/hr', detail: 'when welds or access are not ready' },
  { label: 'Report writing', amount: '$50–$100/hr', detail: 'or 10–20 percent of the job' },
];
