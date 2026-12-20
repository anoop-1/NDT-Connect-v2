// Digital twin reporting landing pages (Atlantis NDT tool, hosted unchanged at https://dt.atlantisndt.com).
// Served by the side-car at /digital-twin-reporting (hub) and /digital-twin-reporting/<slug> (city/asset pages).
// Same JSON shape and quality bar as city hubs: 2,000+ words, every fact cited [n].
import type { CityHub } from '../city-hubs/types';
export interface DtHub extends CityHub {
  kind: 'hub' | 'asset' | 'city';
  asset?: string;                // asset pages: 'Storage tank', 'Heat exchanger' ...
}
