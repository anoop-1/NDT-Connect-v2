import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  PUBLISHABLE_CITIES,
  findPublishableCity,
  type City,
} from '@/data/cities';
import { nearestCities, buildAlternates } from '@/lib/seo-helpers';
import { DollarSign, AlertCircle, ArrowRight } from 'lucide-react';
import { BreadcrumbListSchema } from '@/components/seo/SchemaMarkup';
import { CornerstoneLinks } from '@/components/seo/CornerstoneLinks';
import { CityDataAnchors } from '@/components/seo/CityDataAnchors';
import { shouldIndexCity, robotsFor } from '@/lib/seo/indexability';
import JoinCTA from '@/components/seo/JoinCTA';
import { CityMethodContentBlocks } from '@/components/seo/CityMethodContent';
import {
  composeCityMethodContent,
  findMethodProfile,
} from '@/lib/content/city-method';
// V2 SEO content stack — reads the rich datasets in data/cities.json and
// data/methods.json to produce per-(city, method) unique blocks. Returns
// null when both rich entries are absent (the v1 composer above carries the
// page in that case). See lib/seo/generate-page-content.ts for shape.
import { generateCityMethodContent } from '@/lib/seo/generate-page-content';
import { CityMethodContentBlocksV2 } from '@/components/seo/content-blocks';
import { RATE_SOURCES, formatRate, publishedRate, rateScopeNote, regionalLevel2Range } from '@/lib/content/published-rates';

// ============================================================================
// /cost-guide/[city]/[service]
//
// Cost guide for a (city, method) pair. Prices come from two public 2026 US
// guides (lib/content/published-rates.ts) and are cited on the page. No city
// multiplier is applied, because no public source gives one.
//
// 700+ words of commentary explains the range, the
// city's industrial substrate (real named operators), and the cost levers
// any procurement reader will weigh.
// ============================================================================

interface Props {
  params: { city: string; service: string };
}

interface MethodCost {
  slug: string;
  name: string;
  abbreviation: string;
  description: string;
  longDescription: string;
  driver: string;
  applications: string[];
}

// Method descriptions. Prices live in lib/content/published-rates.ts.
const METHOD_COSTS: MethodCost[] = [
  {
    slug: 'ultrasonic-testing',
    name: 'Ultrasonic Testing',
    abbreviation: 'UT',
    description:
      'Wall-thickness, weld and pressure-equipment inspection per ASME Section V and API 510/570/653.',
    longDescription:
      'Conventional UT (0.5–25 MHz contact or immersion) is the workhorse method on in-service pressure equipment. Costs scale with crew rotation length, instrument count, and access cost (rope access, scaffold, confined-space entry).',
    driver:
      'Crew rotation and equipment count drive cost; couplant and consumables are negligible.',
    applications: [
      'Pipe and vessel wall-thickness surveys (API 570 / 510)',
      'Weld inspection per ASME Section V',
      'Storage tank shell and floor scanning (API 653)',
    ],
  },
  {
    slug: 'radiographic-testing',
    name: 'Radiographic Testing',
    abbreviation: 'RT',
    description:
      'Film or digital RT for new construction and in-service welds per ASME Section V and API 1104.',
    longDescription:
      "RT costs include source rental (Ir-192 or Co-60), film/DDA, processing, exclusion-zone setup, and radiation safety officer overhead. Night-shift premiums are common because exclusion zones can't coexist with other site work.",
    driver:
      'Source licensing, exclusion-zone management, and night-shift premiums are the primary cost levers.',
    applications: [
      'Pipeline girth welds per API 1104',
      'Pressure vessel welds per ASME Section VIII',
      'Casting volumetric inspection',
    ],
  },
  {
    slug: 'magnetic-particle-testing',
    name: 'Magnetic Particle Testing',
    abbreviation: 'MT',
    description:
      'Surface and near-surface crack detection on ferromagnetic welds per ASTM E709 / E1444.',
    longDescription:
      'MT is one of the lower-cost methods because equipment is portable, consumables are inexpensive, and a single technician can cover a structural-weld scope quickly. Costs trend up with fluorescent (wet-mag) work that requires darkroom conditions.',
    driver:
      'Dry vs wet mag, AC vs DC yoke, and shift premium are the main cost differentiators.',
    applications: [
      'AWS D1.1 weld surface examination',
      'In-service fatigue-crack screening',
      'Forging and casting surface inspection',
    ],
  },
  {
    slug: 'penetrant-testing',
    name: 'Liquid Penetrant Testing',
    abbreviation: 'PT',
    description:
      'Capillary-action surface flaw detection on non-porous materials per ASTM E165 / E1417.',
    longDescription:
      'PT is comparable to MT on cost. The cost shifts upward on aerospace fluorescent (Type I) procedures where qualified consumable lot tracking, controlled-light booth, and AMS 2644-rated penetrants add overhead.',
    driver:
      'Fluorescent or visible dye, part count and cleaning are the main cost drivers.',
    applications: [
      'Stainless and non-ferromagnetic weld surface inspection',
      'Aerospace component fluorescent PT (AMS 2644)',
      'Forging and casting acceptance',
    ],
  },
  {
    slug: 'visual-testing',
    name: 'Visual Testing',
    abbreviation: 'VT',
    description:
      'Code-required visual inspection per AWS D1.1, ASME Section V and API 510/570/653.',
    longDescription:
      'Direct VT is the lowest-cost NDT method. Remote VT (RVI) with borescope, drone, or crawler equipment shifts the band toward the high end and can add daily equipment rental charges.',
    driver:
      'Direct vs remote (RVI) is the primary cost lever; certification level (CWI vs API inspector) is secondary.',
    applications: [
      'Pre-weld fit-up per AWS D1.1',
      'API 510/570/653 program walks',
      'Internal tank inspection via borescope or drone',
    ],
  },
  {
    slug: 'phased-array-ut',
    name: 'Phased Array Ultrasonic Testing',
    abbreviation: 'PAUT',
    description:
      'Encoded, imaged weld inspection per ISO 13588 and ASME Section V Mandatory Appendix.',
    longDescription:
      'PAUT carries a premium over conventional UT for equipment cost, procedure development, and Level II PAUT-credentialed technician availability. It can replace RT where the code allows, which removes exclusion zones and some night work.',
    driver:
      'Procedure development and PAUT-Level II tech availability drive cost.',
    applications: [
      'Code-case RT substitution on pipeline girth welds',
      'Critical-weld inspection on heavy-wall vessels',
      'Encoded corrosion mapping (C-scan)',
    ],
  },
];

function findMethodCost(slug: string): MethodCost | undefined {
  return METHOD_COSTS.find((m) => m.slug === slug);
}

// Free-tier: fully static — no on-demand ISR (params below are exhaustive).
export const dynamicParams = false;

export async function generateStaticParams() {
  const params: Array<{ city: string; service: string }> = [];
  for (const city of PUBLISHABLE_CITIES) {
    for (const method of METHOD_COSTS) {
      params.push({ city: city.slug, service: method.slug });
    }
  }
  return params;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const city = findPublishableCity(params.city);
  const method = findMethodCost(params.service);
  if (!city || !method) return {};

  const stateLabel = city.country === 'US' || city.country === 'CA' ? city.state : city.country;
  const rate = publishedRate(method.slug);
  if (!rate) return {};
  const range = formatRate(rate);
  const title = city.country === 'US'
    ? `${method.abbreviation} Inspection Cost ${city.name} [2026]: ${range} US Range`
    : `${method.abbreviation} Inspection Cost ${city.name} [2026]: US Benchmark ${range}`;
  const description =
    `${method.name} (${method.abbreviation}) costs ${range} in published 2026 US price guides. ` +
    `See add-ons, sources and how to budget a job in ${city.name}, ${stateLabel}.`;

  return {
    title,
    description,
    keywords: [
      `NDT inspection cost ${city.name}`,
      `NDT cost in ${city.name}`,
      `${method.abbreviation} inspection cost ${city.name}`,
      `${method.name} pricing ${city.name}`,
      `${method.abbreviation} rate ${city.name} ${stateLabel}`,
      `${method.abbreviation} per hour ${city.name}`,
      `NDT services cost ${city.name}`,
    ],
    openGraph: {
      title,
      description,
      url: `https://ndt-connect.com/cost-guide/${params.city}/${params.service}`,
      type: 'article',
      siteName: 'NDT Connect',
      images: ['https://ndt-connect.com/opengraph-image'],
    },
    twitter: { card: 'summary_large_image', title, description, images: ['https://ndt-connect.com/opengraph-image'] },
    alternates: {
      canonical: `https://ndt-connect.com/cost-guide/${params.city}/${params.service}`,
      languages: buildAlternates(params.city, `https://ndt-connect.com/cost-guide/${params.city}/${params.service}`),
    },
    robots: robotsFor(shouldIndexCity(params.city, 'cost')),
  };
}

export default function CostGuidePage({ params }: Props) {
  const city = findPublishableCity(params.city);
  const method = findMethodCost(params.service);
  if (!city || !method) notFound();

  const stateLabel = city.country === 'US' || city.country === 'CA' ? city.state : city.country;
  const rate = publishedRate(method.slug);
  if (!rate) notFound();
  const regional = regionalLevel2Range(city);
  const scopeNote = rateScopeNote(city.name, city);
  const inUs = city.country === 'US';
  const nearby = nearestCities(city.slug, 5);

  // Pull the per-(city, method) unique content body composed by
  // lib/content/city-method.ts. The same hash key (city.slug + method.code)
  // always returns the same prose, so the FAQ JSON-LD below stays in sync
  // with the rendered FAQ accordion on every render.
  const methodProfile = findMethodProfile(method.slug);
  const uniqueContent = methodProfile ? composeCityMethodContent(city, methodProfile) : null;

  // V2 content stack — rich-data driven. Preferred when available; the v1
  // composer above is the fallback for cities/methods not yet present in
  // data/cities.json or data/methods.json.
  const v2Content = generateCityMethodContent(city.slug, method.slug);

  // (Legacy `factorsAffectingCost` and `costSavingTips` arrays were
  // removed alongside the static cards they fed — the composer's
  // pricingBreakdown block now carries the equivalent content with
  // per-(city, method) lexical variation. Recover from git history if a
  // future block needs them back.)

  // FAQ source priority: v2 rich-data FAQs > v1 composer FAQs > legacy static.
  // The same source feeds both the rendered FAQ accordion and the FAQPage
  // JSON-LD below, so they never drift out of sync.
  const faqs: { q: string; a: string }[] = v2Content
    ? v2Content.cityFAQ.map((f) => ({ q: f.question, a: f.answer }))
    : uniqueContent
    ? uniqueContent.faqs
    : [
    {
      q: `How much does ${method.name} (${method.abbreviation}) cost in ${city.name}?`,
      a: `Two public 2026 guides put ${method.abbreviation} at ${formatRate(rate)} in the US. ${scopeNote} Travel, overtime, waiting time and reporting are extra.`,
    },
    {
      q: `How do I get an accurate ${method.abbreviation} quote for a ${city.name} job?`,
      a: `Send the component details, access conditions, applicable code and working hours to several providers. Compare the total cost of the same scope, including mobilization and reporting, not only the hourly rate.`,
    },
  ];

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-8 sm:py-12 lg:py-16">
      <BreadcrumbListSchema
        items={[
          { name: 'Home', url: 'https://ndt-connect.com' },
          { name: 'Cost Guide', url: 'https://ndt-connect.com/cost-guide' },
          { name: city.name, url: `https://ndt-connect.com/cost-guide/${params.city}` },
          {
            name: method.name,
            url: `https://ndt-connect.com/cost-guide/${params.city}/${params.service}`,
          },
        ]}
      />
      <div className="container max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <div className="mb-8 flex items-center gap-2 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-primary">
            Home
          </Link>
          <span>/</span>
          <Link href="/cost-guide" className="hover:text-primary">
            Cost Guide
          </Link>
          <span>/</span>
          <Link href={`/cost-guide/${params.city}`} className="hover:text-primary">
            {city.name}
          </Link>
          <span>/</span>
          <span>{method.name}</span>
        </div>

        {/* Header */}
        <div className="mb-8 rounded-lg bg-white p-6 sm:p-8 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <DollarSign className="h-3 w-3" />
              Pricing guide · published 2026 ranges
            </div>
            <div className="inline-flex items-center gap-2 rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
              {city.name}, {stateLabel}
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-primary mb-3">
            NDT inspection cost in {city.name}: {method.name} rates
          </h1>
          <p className="text-lg text-slate-700 leading-relaxed mb-4">
            {method.name} ({method.abbreviation}) costs {formatRate(rate)} in the US, according to two public 2026
            price guides. {scopeNote} Travel, overtime, waiting time and reporting are charged on top.
          </p>
          <blockquote className="border-l-4 border-primary/50 pl-4 italic text-slate-700 mb-6">
            {city.localPainQuote}
          </blockquote>

          {/* Pricing table */}
          <div className="grid sm:grid-cols-3 gap-4 pt-6 border-t border-primary/10">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">{inUs ? 'Published US range' : 'US benchmark'}</p>
              <p className="text-3xl font-bold text-primary">${rate.low}–${rate.high}</p>
              <p className="text-xs text-muted-foreground">per hour</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Industrial Imaging</p>
              <p className="text-sm font-semibold text-primary">{rate.industrialImaging}</p>
              <p className="text-xs text-muted-foreground">October 2026 price list</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">NDTIntel</p>
              <p className="text-sm font-semibold text-primary">{rate.ndtIntel}</p>
              <p className="text-xs text-muted-foreground">2026 rate guide</p>
            </div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Sources, checked December 2026:{' '}
            <a href={RATE_SOURCES.industrialImaging.url} target="_blank" rel="noopener noreferrer" className="underline">{RATE_SOURCES.industrialImaging.name}</a>;{' '}
            <a href={RATE_SOURCES.ndtIntel.url} target="_blank" rel="noopener noreferrer" className="underline">{RATE_SOURCES.ndtIntel.name}</a>.
          </p>
        </div>

        {/* Main grid — body now sourced from the per-(city, method) composer
            in lib/content/city-method.ts. The previous static cards (method
            overview, factors, tips, applications) collapsed to <50% lexical
            uniqueness across sibling pages and were replaced wholesale by
            the seven composer blocks rendered inside CityMethodContentBlocks. */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="md:col-span-2 space-y-6">
            {v2Content ? (
              // V2 stack — rich-data per-(city, method) blocks. Renders its
              // own FAQ accordion as the seventh block, so the standalone
              // FAQ at the bottom of the page is suppressed below.
              <CityMethodContentBlocksV2 content={v2Content} />
            ) : uniqueContent && methodProfile ? (
              <CityMethodContentBlocks
                city={city}
                method={methodProfile}
                prebuilt={uniqueContent}
                variant="full"
              />
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{method.abbreviation} overview</CardTitle>
                </CardHeader>
                <CardContent className="prose prose-sm max-w-none">
                  <p className="mb-4">{method.description}</p>
                  <p className="text-slate-700 text-sm">{method.longDescription}</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick reference</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">
                    Method
                  </p>
                  <p className="font-semibold text-primary">{method.name}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">
                    Abbreviation
                  </p>
                  <p className="font-semibold text-primary">{method.abbreviation}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">
                    {regional ? 'Regional Level II range' : 'Published US range'}
                  </p>
                  <p className="font-semibold text-primary">
                    {formatRate(regional ?? rate)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">
                    Code authority
                  </p>
                  <p className="text-sm text-slate-700">{city.codeAuthorities[0]}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
              <CardContent className="pt-6">
                <h3 className="font-semibold text-primary mb-3">Get a quote</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Post a {method.abbreviation} scope and receive parallel quotes from certified{' '}
                  {city.name} providers.
                </p>
                <Link
                  href={`/request-inspection?city=${params.city}&service=${params.service}`}
                  className="inline-flex items-center justify-center w-full px-4 py-2 bg-primary text-white rounded-lg font-medium text-sm hover:bg-primary/90 transition-colors"
                >
                  Request a quote
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </CardContent>
            </Card>

            <Card className="border-amber-200 bg-amber-50">
              <CardContent className="pt-6">
                <div className="flex gap-3">
                  <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
                  <div>
                    <p className="font-semibold text-amber-900 text-sm mb-1">Pricing caveat</p>
                    <p className="text-xs text-amber-800">
                      These are published ranges, not a quote. The guides explain little about their samples, and
                      real prices depend on scope, access, shift and location. Get at least two written quotes.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Nearby cities pricing */}
        {nearby.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-primary mb-4">
              Compare {method.abbreviation} rates in nearby cities
            </h2>
            <div className="grid md:grid-cols-3 lg:grid-cols-5 gap-4">
              {nearby.map((c) => (
                <Link
                  key={c.slug}
                  href={`/cost-guide/${c.slug}/${method.slug}`}
                  className="block p-4 bg-white rounded-lg border border-slate-200 hover:border-primary/40 transition-all"
                >
                  <p className="font-semibold text-primary text-sm">{c.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {c.country === 'US' || c.country === 'CA' ? c.state : c.country}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* FAQ — only rendered as a standalone block when neither the v2
            stack nor the v1 composer is available (legacy fallback path).
            Both stacks render their own FAQ accordion as the final block,
            so we skip the standalone version here to avoid double-rendering. */}
        {!v2Content && !uniqueContent && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-primary mb-4">
              {method.abbreviation} cost FAQ — {city.name}
            </h2>
            <div className="space-y-3">
              {faqs.map((f, idx) => (
                <details
                  key={idx}
                  className="bg-white rounded-lg border border-slate-200 p-4 open:shadow-sm"
                >
                  <summary className="font-semibold text-primary cursor-pointer text-sm">
                    {f.q}
                  </summary>
                  <p className="mt-3 text-sm text-slate-700 leading-relaxed">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        )}

        <CityDataAnchors citySlug={params.city} methodAbbr={method.abbreviation} />
        <CornerstoneLinks methodAbbr={method.abbreviation} />
        <JoinCTA context={`Get ${method.abbreviation} inspection quotes in ${city.name}, or list your services — free on NDT Connect.`} />

        {/* No Offer or AggregateOffer: these are third-party benchmark ranges, not prices we offer. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Service',
              name: `${method.name} (${method.abbreviation}) Inspection in ${city.name}, ${stateLabel}`,
              serviceType: `${method.name} (${method.abbreviation}) Inspection`,
              description: `${method.name} inspection services in ${city.name}, ${stateLabel}. Published US range ${formatRate(rate)}.`,
              url: `https://ndt-connect.com/cost-guide/${params.city}/${params.service}`,
              dateModified: new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)).toISOString().slice(0, 10),
              provider: {
                '@type': 'Organization',
                name: 'NDT Connect Provider Network',
                url: 'https://ndt-connect.com',
              },
              areaServed: {
                '@type': city.country === 'US' || city.country === 'CA' ? 'City' : 'Place',
                name: city.name,
                ...(city.country === 'US' || city.country === 'CA'
                  ? {
                      containedInPlace: {
                        '@type': 'AdministrativeArea',
                        name: stateLabel,
                      },
                    }
                  : {}),
              },
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      </div>
    </div>
  );
}




