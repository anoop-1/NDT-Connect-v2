// lib/seo/generate-page-content.ts
//
// Content blocks for /cost-guide/[city]/[service].
//
// Rewritten 2026-12-31. The earlier version filled templates with claims nobody
// had checked (which named companies buy which method, 24 to 72 hour
// mobilisation, ready-qualified providers, wrong training hours, unrelated local
// rules). Rules for this file:
//   - Say nothing about a named company, a response time or a number of quotes.
//   - Numbers come only from lib/content/published-rates.ts.
//   - From data/cities.json use only the city name and its industry names.
//   - Method guidance is general inspection practice.

import { findRichCity, topIndustries, type RichCity } from './cities-rich';
import { findRichMethodBySlug, type RichMethod } from './methods-rich';
import {
  PUBLISHED_ADDONS,
  formatRate,
  publishedRate,
  rateScopeNote,
  regionalLevel2Range,
} from '@/lib/content/published-rates';

// ----------------------------------------------------------------------------
// Output shape
// ----------------------------------------------------------------------------

export interface GeneratedTableRow {
  label: string;
  value: string;
  detail?: string;
}

export interface GeneratedFAQ {
  question: string;
  answer: string;
}

export interface GeneratedContent {
  // Identity
  citySlug: string;
  methodSlug: string;
  cityName: string;
  methodCode: string;
  methodName: string;

  // Block 1
  localMarketOverview: string[]; // 2-3 paragraphs, 150-220 words combined

  // Block 2
  regionalCodeContext: {
    paragraph: string; // 120-180 words
    codes: string[]; // bullet list
  };

  // Block 3
  localPricingBreakdown: {
    paragraph: string; // 100-150 words
    table: GeneratedTableRow[];
  };

  // Block 4
  topLocalProviders: {
    paragraph: string; // 80-120 words
    employerHighlights: string[];
    ctaHref: string;
    ctaLabel: string;
  };

  // Block 5
  methodInThisCity: string[]; // 2-3 paragraphs, 200-300 words combined (most-unique block)

  // Block 6
  localCertificationPath: {
    paragraph: string; // 100-150 words
    asntChapter?: string;
    awsSection?: string;
    apiExamCenter: boolean;
  };

  // Block 7
  cityFAQ: GeneratedFAQ[]; // exactly 6
}

interface MethodNotes {
  finds: string;
  limit: string;
  drivers: string;
  prep: string;
  send: string;
  article: string;
  deliverable: string;
}

const NOTES: Record<string, MethodNotes> = {
  UT: {
    finds: 'wall loss, laminations and flaws inside welds, plate, pipe and forgings',
    limit: 'It needs a coupled, reasonably smooth surface, and coarse-grained materials such as austenitic welds are harder to examine.',
    drivers: 'the number of thickness points or metres of weld, how they are reached, and how much insulation, coating or scale has to come off first',
    prep: 'Mark the test points or weld numbers in advance and have the surface cleaned, because time spent grinding or waiting for scaffolding is billed like inspection time.',
    send: 'material, thickness range, weld list or thickness point list, surface and coating condition, and metal temperature',
    article: 'Article 4 (welds) and Article 5 (materials and components)',
    deliverable: 'a report that identifies the instrument, probes, calibration block and settings, with each reading or indication located on the part',
  },
  RT: {
    finds: 'porosity, inclusions, incomplete penetration and other volumetric flaws in welds and castings',
    limit: 'It uses ionising radiation, so the area must be controlled, and tight planar flaws at an angle to the beam can be missed.',
    drivers: 'the number of exposures, pipe diameter and wall thickness, the size of the radiation boundary, and whether the work has to be done at night',
    prep: 'Group welds so that one barricade covers several shots, and keep other trades out of the boundary during the shift.',
    send: 'weld count, diameters, thicknesses, joint types, working hours allowed and site radiation rules',
    article: 'Article 2',
    deliverable: 'a reader sheet for every exposure with the image quality indicator result, and the films or digital images',
  },
  MT: {
    finds: 'surface and near-surface cracks in ferromagnetic steel',
    limit: 'It does not work on austenitic stainless steel, aluminium or other non-magnetic materials.',
    drivers: 'weld length, access, coating removal and whether fluorescent particles in a darkened area are required',
    prep: 'Agree who removes paint and restores it, and give the crew a power source and safe access to both ends of each weld.',
    send: 'material, weld length, coating type and thickness, and whether fluorescent testing is specified',
    article: 'Article 7',
    deliverable: 'a report naming the technique, equipment, particles, lighting and each relevant indication with its size and position',
  },
  PT: {
    finds: 'flaws that are open to the surface in non-porous materials, including stainless steel and aluminium',
    limit: 'It cannot find anything below the surface, and paint, oil or smeared metal can hide a crack.',
    drivers: 'surface area, cleaning time, penetrant dwell and development time, and the temperature of the part',
    prep: 'Have parts degreased and cooled before the crew arrives, and lay out small items so that several can be processed in one batch.',
    send: 'material, area or weld length, surface finish, part temperature and any limits on halogens or sulfur in consumables',
    article: 'Article 6',
    deliverable: 'a report naming the penetrant family, dwell time, surface temperature and each relevant indication',
  },
  VT: {
    finds: 'weld profile defects, corrosion, mechanical damage and assembly errors that can be seen directly or with aids',
    limit: 'It only judges what can be seen, so it is often the first step before another method.',
    drivers: 'the number of items, travel between them, lighting, access and whether remote visual equipment is needed',
    prep: 'Clean the surfaces, provide light and access, and hand over drawings so that each finding can be located.',
    send: 'component list, drawings, the acceptance criteria and whether a borescope or drone is expected',
    article: 'Article 9',
    deliverable: 'a checklist or report with photographs, measurements and the acceptance decision for each item',
  },
  PAUT: {
    finds: 'weld flaws and corrosion with a stored, position-referenced record of the data',
    limit: 'It needs a written scan plan and trained analysts, and setup time weighs heavily on very small jobs.',
    drivers: 'the number of different thicknesses and joint shapes, procedure and demonstration work, scanning access and data analysis time',
    prep: 'Send drawings early so the scan plan can be agreed before mobilisation, and have weld caps and adjacent surfaces ready for the probe.',
    send: 'weld drawings, bevel angles, thicknesses, materials, access on each side and whether raw data files are required',
    article: 'Article 4',
    deliverable: 'the scan plan, calibration records, raw data files and a report that locates each indication',
  },
};

function industryList(city: RichCity): string {
  const names = topIndustries(city, 3).map((i) => i.name);
  if (names.length === 0) return 'local industry';
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

const ratePlace = (city: RichCity) => ({ country: city.country, state: city.state, region: city.region ?? undefined });

function certificationText(city: RichCity, method: RichMethod): string {
  if (city.country === 'US') {
    return `In the United States most ${method.code} technicians are certified by their employer under a written practice based on ASNT SNT-TC-1A, or under ANSI/ASNT CP-189. Ask for the written practice, the technician's method certificate and level, and the current vision test. Work on pressure vessels, piping or tanks may also call for an inspector certified to API 510, API 570 or API 653, and structural welding under AWS D1.1 commonly involves a certified welding inspector.`;
  }
  const scheme =
    city.country === 'CA' ? 'the Canadian certification scheme to CAN/CGSB-48.9712 / ISO 9712'
    : 'a third-party scheme to ISO 9712, or employer certification based on ASNT SNT-TC-1A where the contract allows it';
  return `Ask which certification the contract requires for ${method.code} work in ${city.displayName}. That is often ${scheme}. Check the technician's certificate, level, method and expiry date, and the current vision test, before the job starts.`;
}

export function generateCityMethodContent(
  citySlug: string,
  methodSlug: string,
): GeneratedContent | null {
  const city = findRichCity(citySlug);
  const method = findRichMethodBySlug(methodSlug);
  if (!city || !method) return null;
  const n = NOTES[method.code];
  if (!n) return null;

  const rate = publishedRate(method.code);
  const place = ratePlace(city);
  const regional = regionalLevel2Range(place);
  const scope = rateScopeNote(city.displayName, place);
  const rateLead = rate
    ? `${method.name} (${method.code}) costs ${formatRate(rate)} in the US, according to two public 2026 price guides.`
    : `We have not found a reliable published hourly rate for ${method.name} (${method.code}).`;

  const table: GeneratedTableRow[] = [
    ...(rate
      ? [
          { label: `${method.code}, published US range`, value: formatRate(rate), detail: 'lowest to highest hourly figure in the two guides' },
          { label: 'Industrial Imaging price list', value: rate.industrialImaging, detail: 'October 2026' },
          { label: 'NDTIntel rate guide', value: rate.ndtIntel, detail: '2026 edition' },
        ]
      : []),
    ...(regional
      ? [{ label: `Level II technician, ${regional.label.replace(/^the /, '')}`, value: formatRate(regional), detail: 'NDTIntel, all methods' }]
      : []),
    ...PUBLISHED_ADDONS.map((a) => ({ label: a.label, value: a.amount, detail: a.detail })),
  ];

  const standard = `ASME BPVC Section V, ${n.article}`;

  return {
    citySlug,
    methodSlug,
    cityName: city.displayName,
    methodCode: method.code,
    methodName: method.name,
    localMarketOverview: [
      `Main industries around ${city.displayName} include ${industryList(city)}. ${method.name} (${method.code}) is used to find ${n.finds}. ${n.limit}`,
      `The price of a ${method.code} job depends mostly on ${n.drivers}. ${n.prep}`,
    ],
    regionalCodeContext: {
      paragraph: `The contract, construction code or in-service code decides the procedure and the acceptance limits, not the city. Where ASME rules apply, the examination method is described in ${standard}, and the referencing code says what is acceptable. Confirm the code edition and any state, provincial or national rules with the asset owner before you ask for prices.`,
      codes: [standard],
    },
    localPricingBreakdown: {
      paragraph: `${rateLead} ${scope} Travel, overtime, waiting time and reporting are charged on top. Compare quotes on the total cost of the same scope, not on the hourly rate alone.`,
      table,
    },
    topLocalProviders: {
      paragraph: `Ask each provider for the same things: the written procedure for your job, technician certificates, equipment calibration records, proof of insurance and a sample report. A usable ${method.code} deliverable is ${n.deliverable}.`,
      employerHighlights: [],
      ctaHref: `/find-providers?city=${city.slug}&method=${method.code.toLowerCase()}`,
      ctaLabel: `Search providers for ${city.displayName}`,
    },
    methodInThisCity: [
      `To get a ${method.code} quote you can compare, send the ${n.send}. Add the site location, access arrangements, required working hours, the applicable code and the date you need the report.`,
      `Ask each quote to state the crew size, what is included in the day rate, the minimum charge, travel from the provider's base to ${city.displayName}, report preparation and the rate for standby time.`,
    ],
    localCertificationPath: {
      paragraph: certificationText(city, method),
      apiExamCenter: false,
    },
    cityFAQ: [
      {
        question: `How much does ${method.code} cost in ${city.displayName}?`,
        answer: `${rate ? `Two public 2026 guides put ${method.code} at ${formatRate(rate)} in the US.` : `We have not found a reliable published hourly rate for ${method.code}.`} ${scope} Travel, overtime, waiting time and reporting are extra. Get at least two written quotes.`,
      },
      { question: `What can ${method.code} find, and what can it miss?`, answer: `It is used to find ${n.finds}. ${n.limit}` },
      { question: `What should I send to get an accurate ${method.code} quote?`, answer: `Send the ${n.send}, with the site location, applicable code and required dates.` },
      { question: `What should a ${method.code} report contain?`, answer: `Expect ${n.deliverable}. Ask for a sample before you award the work.` },
      { question: `Which standard covers ${method.code} examination?`, answer: `Where ASME rules apply, ${standard} describes the method. The construction or in-service code named in your contract sets the acceptance limits.` },
    ],
  };
}
