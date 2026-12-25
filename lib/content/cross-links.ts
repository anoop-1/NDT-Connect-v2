import { CITY_HUBS } from './city-hubs';
import { TRAINING_HUBS } from './training-hubs';
import { DT_PAGES } from './dt-hubs';

export type CrossLink = { href: string; label: string };
type Kind = 'city' | 'training' | 'dt';

const MAX_LINKED_FROM = 5;

/** The other guides for the same place: inspection, training and digital twin reporting. */
export function samePlaceLinks(slug: string, current: Kind): CrossLink[] {
  const out: CrossLink[] = [];
  const city = CITY_HUBS.find(c => c.slug === slug);
  const training = TRAINING_HUBS.find(c => c.slug === slug);
  const dt = DT_PAGES.find(c => c.slug === slug && c.kind === 'city');
  if (current !== 'city' && city) out.push({ href: `/ndt-services/${slug}`, label: `NDT services in ${city.city}` });
  if (current !== 'training' && training) out.push({ href: `/training/${slug}`, label: `NDT training in ${training.city}` });
  if (current !== 'dt' && dt) out.push({ href: `/digital-twin-reporting/${slug}`, label: `Digital twin reporting in ${dt.city}` });
  return out;
}

/** Pages that name this one as nearby, unless it already links to them. Makes "nearby" links work in both directions. */
export function linkedFrom(slug: string, current: 'city' | 'training'): CrossLink[] {
  const hubs = current === 'city' ? CITY_HUBS : TRAINING_HUBS;
  const base = current === 'city' ? '/ndt-services/' : '/training/';
  const label = current === 'city' ? 'NDT services in' : 'NDT training in';
  const own = new Set((hubs.find(h => h.slug === slug)?.nearby ?? []).map(n => n.href));
  return hubs
    .filter(h => h.slug !== slug && !own.has(base + h.slug) && h.nearby.some(n => n.href === base + slug))
    .slice(0, MAX_LINKED_FROM)
    .map(h => ({ href: base + h.slug, label: `${label} ${h.city}` }));
}
