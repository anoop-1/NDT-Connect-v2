import type { LearnArticleContent } from '../types';

// National price index. Every figure comes from a public guide cited below;
// the ranges are kept in step with lib/content/published-rates.ts.
const content: LearnArticleContent = {
  slug: 'ndt-inspection-cost-index',
  category: 'concept',
  metaTitle: 'NDT Inspection Cost Index [2026]: Rates by Method & Region',
  metaDescription:
    'What NDT inspection costs in 2026: published US hourly and day rates for UT, PAUT, RT, MT, PT, ET and VT, regional ranges, add-ons and how to budget a job.',
  heroLede:
    'NDT providers rarely publish prices. This index puts two public 2026 US price guides side by side, shows where they agree, and lists the add-ons that often change the final bill more than the hourly rate does.',
  audience: 'Plant and maintenance engineers, project buyers, and NDT providers comparing rates',
  prerequisiteKnowledge: [],
  sections: [
    {
      heading: 'NDT rates by method (2026, US)',
      level: 2,
      paragraphs: [
        'The table shows the figures from Industrial Imaging (October 2026) and NDTIntel (2026 edition). Units differ, so check the basis before you compare. Neither guide explains its sample in detail. Use the figures for planning, not as quotes.',
      ],
      table: {
        caption: 'Published US NDT rates by method, checked December 2026',
        headers: ['Method', 'Industrial Imaging', 'NDTIntel, hourly'],
        rows: [
          ['Visual (VT)', '$75–$150 per hour', '$65–$120'],
          ['Liquid Penetrant (PT)', '$75–$150 per hour', '$75–$130'],
          ['Magnetic Particle (MT)', '$75–$160 per hour', '$75–$140'],
          ['Ultrasonic (UT)', '$80–$160 thickness, $90–$180 welds, per hour', '$85–$175'],
          ['Eddy Current (ET)', '$1,000–$3,000 per day, tubing', '$90–$175'],
          ['Radiographic (RT)', '$1,200–$3,500 per two-person shift', '$95–$200 film, $125–$275 digital'],
          ['Phased Array (PAUT)', '$1,200–$3,000 per day', '$125–$250'],
        ],
      },
      callout: {
        kind: 'info',
        title: 'Hourly, daily or unit price',
        body: 'Short scopes are billed by the hour with a minimum charge. Full days use a day rate, and repeat weld work is often priced per weld or per foot. Always confirm which basis a quote uses.',
      },
    },
    {
      heading: 'What is charged on top',
      level: 2,
      paragraphs: ['NDTIntel lists these add-ons for 2026 and advises budgeting 25 to 40 percent extra for them.'],
      list: {
        ordered: false,
        items: [
          'Mobilization and demobilization: $500 to $5,000 or more per project.',
          'Overtime and weekends: 1.5 to 2 times the hourly rate.',
          'Emergency callout: $500 to $1,500 minimum.',
          'Standby or waiting time: $50 to $100 per hour.',
          'Report writing: $50 to $100 per hour, or 10 to 20 percent of the job.',
        ],
      },
    },
    {
      heading: 'How region changes the rate',
      level: 2,
      paragraphs: [
        'NDTIntel publishes ranges for a Level II technician in several regions. We do not calculate city prices from them, because no public source supports that level of detail.',
      ],
      table: {
        caption: 'Level II technician, hourly, by region (NDTIntel, 2026)',
        headers: ['Region', 'Hourly range'],
        rows: [
          ['Southeast', '$80–$140'],
          ['Gulf Coast', '$85–$150'],
          ['California', '$110–$200'],
          ['Alaska and offshore', '$150–$300'],
        ],
      },
    },
    {
      heading: 'How to budget and compare quotes',
      level: 2,
      paragraphs: [
        'Multiply the expected hours, days or welds by a rate inside the published range. Add mobilization, reporting and any overtime. Then ask at least two providers to quote the same written scope, and compare the total, the billing unit, what is included and the certification level.',
      ],
    },
  ],
  commonMistakes: [
    'Comparing an hourly quote with a day rate without converting them to the same basis.',
    'Ignoring mobilization. On a two-hour job it can exceed the labor cost.',
    'Reading a two-person radiography shift as if it were one technician.',
    'Not stating the certification level in the request.',
  ],
  relatedFaqs: [
    { q: 'How much does NDT inspection cost in 2026?', a: 'Published US guides run from $65–$150 per hour for visual testing to $125–$250 per hour for phased array. Field radiography is often sold at $1,200–$3,500 per two-person shift. Travel, overtime, waiting time and reporting are extra.' },
    { q: 'Why does phased array or radiography cost more than magnetic particle or penetrant testing?', a: 'The instruments cost more and the training takes longer. Radiography also needs radiation safety controls, an exclusion zone and usually two people.' },
    { q: 'How do regional rates differ?', a: 'NDTIntel lists $80–$140 per hour for a Level II technician in the Southeast, $85–$150 on the Gulf Coast, $110–$200 in California and $150–$300 in Alaska or offshore.' },
    { q: 'How can I reduce the cost of NDT?', a: 'Combine small jobs into one visit, have access and surfaces ready, schedule day shifts and send the same written scope to several providers.' },
  ],
  internalLinks: [
    { href: '/blog/ndt-inspection-cost-guide', label: 'NDT inspection cost guide', context: 'Worked budgets and quote checks.' },
    { href: '/cost-guide', label: 'Cost pages by city and method', context: 'Published ranges with local context.' },
    { href: '/tools/inspection-cost-estimator', label: 'Inspection cost estimator', context: 'Estimate your specific job.' },
    { href: '/find-providers', label: 'Get quotes from providers', context: 'Compare real offers.' },
  ],
  citations: [
    { id: 'industrial-imaging', source: 'Industrial Imaging — NDT inspection cost and price list by method (October 2026).', url: 'https://industrialimaging.com/blog/ndt-inspection-cost' },
    { id: 'ndtintel', source: 'NDTIntel — NDT Inspection Rate Guide 2026 (PDF).', url: 'https://www.ndtintel.com/guides/pdf/ndt-inspection-rate-guide-2026.pdf' },
  ],
};

export default content;
