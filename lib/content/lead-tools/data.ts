import type { LeadTool } from './types';

const ASNT_RECERT = { title: 'ASNT Certification — Renewal and recertification by program', url: 'https://certification.asnt.org/recertification' };

export const LEAD_TOOLS: LeadTool[] = [
{
  slug: 'ndt-certification-renewal-calculator', segment: 'inspector', alsoFor: ['provider'], updated: '2026-12-02',
  name: 'NDT Certification Renewal Calculator',
  title: 'NDT Certification Renewal & Eye-Exam Due-Date Calculator',
  metaTitle: 'NDT Certification Renewal Calculator (SNT-TC-1A, ISO 9712, ASNT)',
  description: 'Work out when your NDT certificates and eye exams expire under SNT-TC-1A, CP-189, ISO 9712 and ASNT Level III, and export the dates to your calendar.',
  intro: 'Add each method and level you hold. The calculator applies the renewal rules of your scheme, flags anything due within 90 days and exports the dates to your calendar.',
  sections: [
    { id: 'how', h2: 'How the dates are calculated', paragraphs: [
      'Each certification scheme counts its validity period differently, which is why technicians holding certificates under several schemes so often miss a date. This calculator applies the rule for each scheme separately and shows three things per certificate: when it expires, when to start the renewal so paperwork or an exam does not run past the expiry date, and when the next near-vision examination is due.',
      'For employer certification under ASNT Recommended Practice SNT-TC-1A, recertification is mandatory and the recommended maximum interval is five years [1]. Your employer’s written practice can set a shorter interval and decides whether recertification is by evidence of continued satisfactory performance or by re-examination [8], so the calculator lets you enter the interval your written practice uses. ANSI/ASNT CP-189 also caps the interval and, unlike SNT-TC-1A, is commonly read as requiring re-examination at recertification [9].',
      'ASNT NDT Level III certificates must be renewed every five years and expire on the last day of the month shown on the digital badge; ASNT accepts renewal applications up to six months before that date [2]. Renewal by application needs a minimum of 25 points earned during the 60-month period, or you can renew by examination [3]. ASNT 9712 Level II certificates renew every five years, and every ten years recertification is by examination [4].',
      'Under ISO 9712 the maximum period of validity of an NDT certificate is five years [5]. Certification bodies run a cycle of renewal at five years and recertification at ten [6]. Lateness matters: the European co-operation for Accreditation notes that recertification applied for more than 12 months after expiry requires a complete examination [5], and CSWIP no longer accepts five-year renewal applications after 12 months have passed [7].'
    ] },
    { id: 'vision', h2: 'Eye examinations are part of staying certified', paragraphs: [
      'A valid certificate is not enough if the vision record has lapsed. SNT-TC-1A calls for an annual near-vision examination and a colour-contrast check at intervals set by the written practice [8]. ISO 9712 includes vision requirements for all levels as part of maintaining certification [10]. The calculator sets the next near-vision date 12 months after your last test; if your employer or certification body uses a different interval, follow theirs.'
    ] },
    { id: 'use', h2: 'Using the results', paragraphs: [
      'Download the .ics file to put expiry dates, renewal start dates and eye-exam reminders into Google Calendar, Outlook or Apple Calendar, each with a 30-day alert. The CSV export suits a training matrix or an audit file. If you manage certificates for a team, a free NDT-Connect account stores every technician’s certificates and sends expiry emails automatically, so nobody has to remember to open a spreadsheet.'
    ], bullets: [
      'Start ISO 9712 renewals well before expiry: structured-credit routes need logged experience evidence.',
      'Keep evidence of continuous NDT activity; some schemes require employment logs every 12 months [7].',
      'Clients and auditors check both certificate dates and the last eye exam, so track both.'
    ] },
  ],
  faqs: [
    { q: 'How often does SNT-TC-1A certification need renewing?', a: 'SNT-TC-1A recommends recertification at a maximum interval of five years [1]. Your employer’s written practice sets the actual interval and method [8].' },
    { q: 'When does an ASNT NDT Level III certificate expire?', a: 'Every five years, on the last day of the month shown on your digital badge. You can apply up to six months early [2].' },
    { q: 'What is the difference between ISO 9712 renewal and recertification?', a: 'Renewal extends a certificate at the five-year point; recertification follows at ten years and is a fuller process. Certificates are valid for a maximum of five years [5][6].' },
    { q: 'Can I renew an ISO 9712 certificate after it expires?', a: 'Only within limits. Recertification applied for more than 12 months after expiry requires a complete examination [5], and some bodies refuse late renewals outright after 12 months [7].' },
    { q: 'How often do NDT technicians need an eye exam?', a: 'Near-vision acuity is checked annually under SNT-TC-1A, with colour-contrast checks at the written practice’s interval [8]. ISO 9712 also sets vision requirements for all levels [10].' },
    { q: 'Is my data stored?', a: 'No. Dates you type stay in your browser. Create a free account only if you want automatic expiry emails.' },
  ],
  references: [
    { title: 'ASNT — 10 key SHALLS of SNT-TC-1A (recertification interval)', url: 'https://www.asnt.org/standards-publications/blog/10-key-shalls-of-snt-tc-1a' },
    { title: 'ASNT — ASNT NDT Level III renewal guidelines', url: 'https://certification.asnt.org/recertification/asnt-ndt-level-iii' },
    { title: 'ASNT — NDT Level III renewal point categories and structure', url: 'https://certification.asnt.org/recertification/point-categories-and-structure' },
    { title: 'ASNT — ASNT 9712 Level II renewal', url: 'https://certification.asnt.org/recertification/asnt-9712-level-ii' },
    { title: 'European co-operation for Accreditation — FAQ 42.8, ISO 9712 recertification after expiry', url: 'https://european-accreditation.org/sp_accordion_faqs/question-42-8-recertification-after-expiry-date-for-iso-9712-qualification-and-certification-of-ndt-personnel/' },
    { title: 'Natural Resources Canada — Recertifying your NDT certification', url: 'https://natural-resources.canada.ca/science-data/science-research/recertifying-your-ndt-certification' },
    { title: 'CSWIP — ISO 9712 updates to five-year renewals (2025)', url: 'https://www.cswip.com/press-releases/2025/iso-9712-updates-5-year-renewals' },
    { title: 'SNT-TC-1A study guide — certification interval and vision requirements', url: 'https://open-exam-prep.com/study-guides/asnt-ndt-iii/certification-programs/snt-tc-1a-recommended-practice' },
    { title: 'CP-189 study guide — mandatory requirements and recertification', url: 'https://open-exam-prep.com/study-guides/asnt-ndt-iii-basic/cp-189/cp189-requirements' },
    { title: 'ISO 9712:2021 — Qualification and certification of NDT personnel', url: 'https://www.iso.org/standard/75614.html' },
  ],
  related: [
    { label: 'Qualification evidence planner', href: '/tools/certification-pathway' },
    { label: 'NDT certification schemes compared', href: '/blog/ndt-certification-schemes-compared' },
    { label: 'Calibration due-date planner', href: '/tools/calibration-due-date-planner' },
    { label: 'NDT training near you', href: '/training' },
    { label: 'NDT jobs', href: '/jobs' },
  ],
},
{
  slug: 'tofd-pcs-calculator', segment: 'inspector', updated: '2026-12-02',
  name: 'TOFD PCS & Depth Calculator',
  title: 'TOFD Probe Centre Separation (PCS) & Depth Calculator',
  metaTitle: 'TOFD PCS Calculator — Probe Separation, Time & Depth',
  description: 'Free TOFD calculator: probe centre separation from thickness and angle, lateral-wave and back-wall arrival times, and tip-signal depth from time of flight.',
  intro: 'Enter wall thickness, probe angle and where the beams should intersect. You get the probe centre separation, the expected lateral-wave and back-wall times, and a depth conversion for any tip signal.',
  sections: [
    { id: 'pcs', h2: 'Probe centre separation', paragraphs: [
      'In time-of-flight diffraction a transmitter and receiver face each other across the weld. For weld inspection with a single probe pair, the probes are normally positioned so that their beam axes intersect at about two-thirds of the wall thickness [1]. With the intersection depth d and refracted angle θ, the probe centre separation is PCS = 2·d·tan θ, measured between the probe index (exit) points. That is the formula this calculator uses; change the intersection depth if your procedure focuses elsewhere or uses several probe pairs to cover zones.',
      'Thicker sections and near-surface sensitivity usually call for more than one pair. ISO 10863 covers TOFD set-ups for fusion welds in steel of at least 6 mm [3], and ASTM E2373 sets requirements for developing TOFD procedures, noting the technique has proven effective from 9 to 300 mm with demonstration needed outside that range [4].'
    ] },
    { id: 'time-depth', h2: 'Why time and depth are not linear', paragraphs: [
      'A diffracted signal travels from the transmitter to the flaw tip and on to the receiver. For a tip midway between the probes at depth d, with half separation S and velocity c, the arrival time is t = 2·√(S² + d²)/c. Rearranged, depth is d = √((c·t/2)² − S²). The relationship is hyperbolic rather than linear [1], so equal time steps near the surface cover far more depth than equal steps near the back wall. The table in the tool shows this for your set-up.',
      'The lateral wave travels just under the surface over the distance PCS, and the back-wall echo travels 2·√(S² + T²). Signals between those two times come from the weld volume. Near-surface flaws can be hidden by the lateral wave, which is why TOFD is often paired with pulse-echo or a surface method when near-surface sizing matters [5].'
    ] },
    { id: 'practice', h2: 'Practical notes', paragraphs: [
      'Times in the tool are paths in the material only. Your instrument adds the delay in the wedges, so subtract the probe delay before converting a measured time to depth, or calibrate depth using the lateral wave and back wall on a reference block. Velocity matters: use the longitudinal velocity of the material being tested, not the wedge.'
    ], bullets: [
      'Smaller PCS improves near-surface resolution but reduces coverage per scan.',
      'Off-centre tips (not midway between probes) read with a small depth error.',
      'Record PCS, angle, frequency and probe delay on the technique sheet for repeatability.'
    ] },
  ],
  faqs: [
    { q: 'What is the formula for TOFD PCS?', a: 'PCS = 2 × d × tan θ, where d is the depth at which the beams should intersect (often 2/3 of the thickness) and θ is the refracted angle [1].' },
    { q: 'Why focus TOFD at two-thirds of the thickness?', a: 'For weld inspection with one probe pair, intersecting the beams at about two-thirds of the wall gives practical coverage of the weld volume [1].' },
    { q: 'How do I convert TOFD time to depth?', a: 'Depth = √((c·t/2)² − S²), with t the arrival time in the material, c the velocity and S half the probe separation. The relationship is non-linear [1].' },
    { q: 'What thickness range is TOFD used on?', a: 'ISO 10863 applies from 6 mm [3]; an ASTM E2373 edition notes proven use from 9 to 300 mm [4].' },
    { q: 'Why does TOFD miss some near-surface flaws?', a: 'The lateral wave can obscure signals from flaws just below the scanning surface [5]. Use a smaller PCS, an extra probe pair or a complementary technique.' },
  ],
  references: [
    { title: 'Baker Hughes — What is time of flight diffraction (TOFD)?', url: 'https://www.bakerhughes.com/blog/what-is-time-of-flight-diffraction-tofd' },
    { title: 'TWI — Time of Flight Diffraction (ToFD)', url: 'https://www.twi-global.com/what-we-do/services-and-support/asset-management/non-destructive-testing/ndt-techniques/time-of-flight-diffraction' },
    { title: 'ISO 10863:2020 — Ultrasonic testing of welds, TOFD', url: 'https://www.iso.org/standard/75443.html' },
    { title: 'ASTM E2373-09 — Use of the ultrasonic TOFD technique (significance and use)', url: 'https://store.astm.org/e2373-09.html' },
    { title: 'TWI — FAQ: TOFD for rapid weld inspection and its limitations', url: 'https://www.twi-global.com/technical-knowledge/faqs/faq-i-understand-that-the-ultrasonic-time-of-flight-diffraction-tofd-technique-can-be-used-to-rapidly-inspect-welds' },
  ],
  related: [
    { label: 'PAUT vs TOFD', href: '/compare/phased-array-ut-vs-tofd-testing' },
    { label: "Snell's law angle calculator", href: '/tools/snells-law-angle' },
    { label: 'UT near-field calculator', href: '/tools/ut-near-field' },
    { label: 'TOFD method guide', href: '/methods/tofd-testing' },
  ],
},
{
  slug: 'ndt-job-quote-builder', segment: 'provider', updated: '2026-12-02',
  name: 'NDT Job Quote Builder',
  title: 'NDT Job Quote Builder — Price Inspection Jobs with the Right Margin',
  metaTitle: 'NDT Job Quote Builder — Free Inspection Pricing Calculator',
  description: 'Build an NDT inspection quote from crew, equipment, per diem, mobilization, overhead and margin. Get price per day or per weld, then print or save as PDF.',
  intro: 'Enter your own rates for crew, equipment and expenses. The builder adds overhead and contingency, prices to a target margin, and shows the effective day or unit price you are offering.',
  sections: [
    { id: 'structure', h2: 'How an NDT quote is built', paragraphs: [
      'Most inspection quotes combine the same building blocks: technician and supervisor day rates, equipment charges, travel and mobilization, per diem for crews away from home, consumables such as film, couplant, particles and penetrant kits, overtime, and reporting time. The builder totals these as direct cost, then adds overhead for insurance, administration, calibration and training, and a contingency for the things that always happen on site.',
      'Per diem and mileage are often tied to public reference rates. US federal travel per diem rates are published by the General Services Administration by location [1], and the IRS publishes the standard mileage rate used by many businesses [2]. Use whatever your contracts specify; the builder does not insert any market prices.'
    ] },
    { id: 'margin', h2: 'Margin versus markup', paragraphs: [
      'The most common pricing error in small inspection companies is confusing margin with markup. Margin is profit as a share of the price; markup is profit as a share of cost. A 20% margin needs a 25% markup on cost. The builder prices to the margin you enter and shows the equivalent markup so the two can never be confused in a bid review.',
      'Compare the effective day rate against your break-even day rate before sending the quote. If the per-weld or per-day figure looks out of line with what the client expects, change the scope or the crew mix, not just the margin.'
    ], bullets: [
      'Quote mobilization and standby explicitly; they are where disputes start.',
      'State overtime rules, shift length and minimum call-out in the quote.',
      'List exclusions: scaffolding, surface preparation, permits and access equipment.'
    ] },
  ],
  faqs: [
    { q: 'How do I price an NDT inspection job?', a: 'Add crew, equipment, travel, per diem, consumables and overtime as direct cost; add overhead and contingency; then price to a target margin. The builder does each step and shows price per day or per unit.' },
    { q: 'What is the difference between margin and markup?', a: 'Margin is profit divided by price; markup is profit divided by cost. A 20% margin equals a 25% markup.' },
    { q: 'Where do per diem rates come from?', a: 'Many contracts use the US GSA per diem rates by location [1]; mileage often follows the IRS standard rate [2].' },
    { q: 'Does the tool include market rates?', a: 'No. You enter your own rates; the tool does not publish or suggest prices.' },
    { q: 'Can I send the quote to a client?', a: 'Yes. Print it or save it as a PDF from your browser. A free provider listing also lets clients send you inspection requests directly.' },
  ],
  references: [
    { title: 'US General Services Administration — Per diem rates', url: 'https://www.gsa.gov/travel/plan-book/per-diem-rates' },
    { title: 'IRS — Standard mileage rates', url: 'https://www.irs.gov/tax-professionals/standard-mileage-rates' },
  ],
  related: [
    { label: 'Inspection quote comparison (for clients)', href: '/tools/inspection-cost-estimator' },
    { label: 'Free NDT ERP for companies', href: '/free-erp' },
    { label: 'NDT inspection cost guide', href: '/blog/ndt-inspection-cost-guide' },
    { label: 'Calibration due-date planner', href: '/tools/calibration-due-date-planner' },
  ],
},
{
  slug: 'calibration-due-date-planner', segment: 'provider', alsoFor: ['inspector'], updated: '2026-12-02',
  name: 'Calibration Due-Date Planner',
  title: 'NDT Equipment Calibration Due-Date Planner',
  metaTitle: 'NDT Calibration Due-Date Planner — Free Equipment Tracker',
  description: 'Track calibration due dates for UT flaw detectors, survey meters, yokes, UV lamps and more. See what is overdue, export a CSV register or calendar reminders.',
  intro: 'List your instruments with their last calibration date and interval. The planner sorts them by due date, flags anything overdue or due soon, and exports a register for audits.',
  sections: [
    { id: 'why', h2: 'Why calibration dates sink audits', paragraphs: [
      'An expired calibration sticker can invalidate every report produced with that instrument since the due date. Auditors, clients and regulators all check it, and in radiography some intervals are set by law. Under US NRC rules for industrial radiography, radiation survey instruments must be calibrated at intervals not exceeding six months and after servicing [1], sealed sources must be leak tested at intervals not exceeding six months [1], and radiographic equipment needs routine maintenance at intervals not exceeding three months [1]. The planner pre-fills those intervals when you choose those item types.',
      'For ultrasonic instruments, intervals usually come from the procedure, the governing code or the manufacturer, and performance checks are described in standards such as ASTM E317 for evaluating pulse-echo instruments and systems [2]. Enter the interval your procedure uses; the planner does not assume one.'
    ] },
    { id: 'use', h2: 'Running a simple register', paragraphs: [
      'Set a warning window that suits how long recalibration takes, including shipping. Thirty days is a common starting point for instruments sent to a lab. Export the CSV as the register for your quality file, and add the .ics reminders to a shared calendar so the due dates are visible to the whole team.',
      'A free NDT-Connect account keeps the register online with automatic email alerts before each due date, alongside technician certificate expiry tracking.'
    ], bullets: [
      'Record the certificate number and lab for each calibration.',
      'Quarantine and tag overdue equipment until it is recalibrated.',
      'Keep daily or pre-use checks separate from periodic calibration.'
    ] },
  ],
  faqs: [
    { q: 'How often must radiation survey meters be calibrated?', a: 'Under US NRC 10 CFR Part 34, at intervals not exceeding six months and after servicing other than battery changes [1]. Agreement State rules can differ.' },
    { q: 'How often are sealed sources leak tested?', a: 'At intervals not exceeding six months under 10 CFR 34.27 [1].' },
    { q: 'How often should a UT flaw detector be calibrated?', a: 'Follow your procedure, governing code and the manufacturer. Performance evaluation methods are given in standards such as ASTM E317 [2].' },
    { q: 'Does the planner store my equipment list?', a: 'No, it runs in your browser. Export a CSV or create a free account for automatic reminders.' },
    { q: 'Can I track personnel certificates too?', a: 'Use the NDT certification renewal calculator for certificates and eye exams.' },
  ],
  references: [
    { title: 'eCFR — 10 CFR Part 34 Subpart C, equipment requirements (34.25, 34.27, 34.31)', url: 'https://www.ecfr.gov/current/title-10/chapter-I/part-34/subpart-C' },
    { title: 'ASTM E317-21 — Evaluating performance characteristics of ultrasonic pulse-echo testing instruments and systems', url: 'https://store.astm.org/e0317-21.html' },
  ],
  related: [
    { label: 'NDT certification renewal calculator', href: '/tools/ndt-certification-renewal-calculator' },
    { label: 'Radiation safe-distance calculator', href: '/tools/radiation-safe-distance' },
    { label: 'Source decay calculator', href: '/tools/source-decay' },
    { label: 'UT calibration & reference blocks guide', href: '/blog/ut-calibration-reference-blocks-guide' },
  ],
},
{
  slug: 'ndt-rfq-builder', segment: 'client', updated: '2026-12-02',
  name: 'NDT Inspection RFQ Builder',
  title: 'NDT Inspection RFQ & Scope Builder',
  metaTitle: 'NDT RFQ Builder — Write an Inspection Scope Providers Can Quote',
  description: 'Build a complete NDT request for quotation: methods, code, acceptance criteria, quantities, access, personnel qualifications and deliverables. Copy it or post it free.',
  intro: 'Answer a few questions about the job. The builder writes a structured request for quotation, scores how complete it is, and lets you copy it or post it to NDT providers in one click.',
  sections: [
    { id: 'why', h2: 'Why vague scopes cost money', paragraphs: [
      'Inspection quotes vary most when the scope is vague. If a request says "UT of welds" without the code, acceptance criteria, quantities or access, every provider fills the gaps with different assumptions, so prices cannot be compared and change orders follow. A good request for quotation states what is being inspected, to which code and acceptance criteria, how much of it, who is qualified to do it, under what site conditions, and what must be delivered.',
      'The governing code usually decides the NDT requirements. ASME Section V sets examination methods that construction codes invoke [1], while personnel qualification is commonly to an employer written practice under ASNT SNT-TC-1A [2] or to ISO 9712 certification. Name both in the request so providers price the right people and procedures.'
    ] },
    { id: 'checklist', h2: 'What the builder checks', paragraphs: [
      'The completeness score tracks nine items buyers most often leave out: location and dates; asset, material and thickness; methods; governing code; acceptance criteria; quantities; access and safety requirements; personnel qualification; and deliverables with a report deadline. Aim for 100% before sending.'
    ], bullets: [
      'Ask for Level III-approved procedures and certification records with the quote.',
      'Ask providers to quote day and unit rates, mobilization, per diem and overtime separately.',
      'State who supplies scaffolding, surface preparation and permits.'
    ] },
  ],
  faqs: [
    { q: 'What should an NDT request for quotation include?', a: 'Location and dates, asset and material, methods, governing code and acceptance criteria, quantities, access and safety requirements, personnel qualifications and deliverables.' },
    { q: 'What if I do not know which NDT method I need?', a: 'Select "Not sure — advise" and describe the defects you are worried about, or use the NDT method selector and our method comparisons.' },
    { q: 'Which personnel certifications should I ask for?', a: 'Commonly an employer certification to SNT-TC-1A [2] or ISO 9712 certification, plus Level III procedure approval. Your code or client specification may require more.' },
    { q: 'Is posting the request free?', a: 'Yes. Posting an inspection request on NDT-Connect is free for asset owners.' },
    { q: 'Is my information stored by this tool?', a: 'No. The RFQ is built in your browser. It is only shared if you post it.' },
  ],
  references: [
    { title: 'ASME BPVC Section V — Nondestructive Examination', url: 'https://www.asme.org/codes-standards/find-codes-standards/bpvc-v-bpvc-section-v-nondestructive-examination/2023/print-book' },
    { title: 'ASNT — 10 key SHALLS of SNT-TC-1A', url: 'https://www.asnt.org/standards-publications/blog/10-key-shalls-of-snt-tc-1a' },
  ],
  related: [
    { label: 'NDT method selector', href: '/tools/ndt-method-selector' },
    { label: 'Inspection quote comparison', href: '/tools/inspection-cost-estimator' },
    { label: 'Compare NDT methods', href: '/compare' },
    { label: 'Find NDT providers', href: '/find-providers' },
  ],
},
{
  slug: 'weld-nde-sampling-planner', segment: 'client', alsoFor: ['provider'], updated: '2026-12-02',
  name: 'Weld NDE Sampling Planner',
  title: 'Weld NDE Sampling Planner — Random Weld Selection for Spot Examination',
  metaTitle: 'Weld NDE Sampling Planner — Random Spot RT/UT Selection',
  description: 'Plan random weld selection for spot or percentage NDE: weld counts per welder, a reproducible random sample with seed, and a CSV weld map for the inspector.',
  intro: 'Enter the number of welds, the examination extent your code requires and how many welders or lots there are. The planner picks a reproducible random sample per welder and exports a weld map.',
  sections: [
    { id: 'what', h2: 'What percentage examination means in practice', paragraphs: [
      'Many piping and structural codes require only a percentage of welds to be examined by RT or UT, with the sample chosen to represent each welder’s work. ASME B31.3, for example, sets examination requirements that vary by fluid service category, and the inspector selects which welds are examined [1]. Turning a percentage into a defensible list of welds is where projects get it wrong: samples are rounded down, some welders are never sampled, or the selection is not random.',
      'The planner applies the extent you enter per welder or lot, rounds up, applies a minimum per welder if you set one, and chooses welds with a seeded random generator. Recording the seed means anyone can reproduce exactly the same selection later, which is useful evidence that the sample was not cherry-picked.'
    ] },
    { id: 'limits', h2: 'What the planner does not decide', paragraphs: [
      'It does not choose the examination extent or the acceptance criteria; those come from your code, specification and inspector. It also does not apply progressive examination rules, which in codes such as ASME B31.3 require further examination when a sampled weld is rejected [1]. Use the CSV weld map to plan, then follow the code and the inspector’s direction.'
    ], bullets: [
      'Replace the round-robin split with your real weld map before issuing.',
      'Keep the seed and CSV with the NDE records.',
      'Re-run the plan per lot as welding progresses rather than once at the end.'
    ] },
  ],
  faqs: [
    { q: 'How do I pick welds for 5% random radiography?', a: 'Group welds by welder or lot, take 5% of each rounded up, and select them randomly. The planner does this and records the seed so the selection can be reproduced.' },
    { q: 'Who decides which welds are examined?', a: 'Under codes such as ASME B31.3 the inspector selects the welds to be examined [1]. Use the planner to support that selection.' },
    { q: 'Why record the random seed?', a: 'It lets anyone regenerate the same list later, showing the sample was random.' },
    { q: 'Does it apply progressive sampling after a reject?', a: 'No. Follow the progressive examination rules of your code [1].' },
    { q: 'Can providers use this too?', a: 'Yes. NDT companies use it to agree the sample with the client before mobilizing.' },
  ],
  references: [
    { title: 'ASME B31.3 — Process Piping', url: 'https://www.asme.org/codes-standards/find-codes-standards/b31-3-process-piping' },
  ],
  related: [
    { label: 'NDT inspection RFQ builder', href: '/tools/ndt-rfq-builder' },
    { label: 'RT vs PAUT for welds', href: '/compare/radiographic-testing-vs-phased-array-ut' },
    { label: 'UT vs MT', href: '/compare/ultrasonic-testing-vs-magnetic-particle-testing' },
    { label: 'Find NDT providers', href: '/find-providers' },
  ],
},
];
export { ASNT_RECERT };
