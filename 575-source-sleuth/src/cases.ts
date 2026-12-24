import { CaseData } from './types';

export const CASES: CaseData[] = [
  {
    id: 'case-1-kelp',
    caseNumber: 1,
    difficulty: 'Rookie',
    title: 'Viral Miracle Supplement',
    thumbnail: 'assets/sprites/case_thumb_1.png',
    domain: 'dailyvitalitybuzz.biz',
    urlPath: '/health/blue-kelp-memory-breakthrough',
    domainSuspicious: true,
    domainTooltip: 'Commercial .biz domain registered to an affiliate marketing network.',
    outletName: 'Daily Vitality Buzz',
    outletTagline: 'Trending Wellness & Lifestyle Hacks',
    headline: 'MIRACLE BLUE-KELP ELIXIR BOOSTS TEEN MEMORY BY 300% IN 48 HOURS!',
    subhead: 'Why schools are buzzing about this glowing ocean formula—order before stock runs out!',
    authorName: 'Chad Sterling',
    authorRole: 'Lifestyle Influencer & Affiliate Host',
    authorClueId: 'c1-author',
    publishDate: 'Dec 20, 2026 • 08:15 AM',
    articleLead:
      'Forget flashcards and sleep! A viral new ocean extract called VeloKelp Blue Elixir is sweeping social feeds after testers reported "instant photographic recall" in under two days.',
    articleBody: [
      'According to promotional clips circulating overnight, a single $89 bottle of VeloKelp Blue Elixir supercharges focus before exams without any side effects.',
      'Use code CHAD20 at checkout for 20% off your first monthly autoshipment while supplies last.'
    ],
    citedStudyTitle: 'Internal VeloKelp Customer Poll (2026)',
    citedStudyMeta: 'Unpublished survey of 9 paid brand ambassadors • Not peer-reviewed • Zero control group',
    studyClueId: 'c1-study',
    aboutOrgName: 'Daily Vitality Buzz Media',
    aboutRegistered: 'Domain Registered: Oct 2026 (Commercial .biz)',
    aboutFundingTitle: 'Ownership & Sponsorship Disclosure',
    aboutFundingText:
      'Daily Vitality Buzz is wholly owned by VeloKelp Supplements LLC, the manufacturer of VeloKelp Blue Elixir. Articles on this site are sponsored advertorials.',
    aboutPolicyText:
      'Editorial Standards: Content is written by paid promotional partners and is not reviewed by independent medical or scientific editors.',
    aboutClueId: 'c1-funding',
    wireAName: 'Meridian Science Wire',
    wireAItems: [
      {
        id: 'c1-wa-1',
        source: 'Meridian Science Wire',
        timestamp: 'Dec 20, 2026 • 07:40 AM',
        headline: 'Neuroscience Association Debunks Viral "300% Memory Elixir" Claim',
        body: 'Independent nutrition researchers confirm no peer-reviewed clinical trial supports claims that blue-kelp supplements improve memory or exam performance.',
        clueId: 'c1-wireA'
      },
      {
        id: 'c1-wa-2',
        source: 'Meridian Science Wire',
        timestamp: 'Dec 19, 2026 • 04:10 PM',
        headline: 'Regional Science Fair Announces Spring Robotics Finalists',
        body: 'Forty middle-school teams advanced to the coastal finals after completing autonomous sorting challenges.'
      }
    ],
    wireBName: 'Civic Fact-Desk',
    wireBItems: [
      {
        id: 'c1-wb-1',
        source: 'Civic Fact-Desk',
        timestamp: 'Dec 20, 2026 • 08:02 AM',
        headline: 'Ad-Watch Alert: dailyvitalitybuzz.biz Linked to Supplement Storefront',
        body: 'Corporate filings confirm dailyvitalitybuzz.biz operates as a native-advertising funnel for VeloKelp Supplements LLC rather than an independent newsroom.',
        clueId: 'c1-wireB'
      }
    ],
    clues: [
      {
        id: 'c1-author',
        tab: 'article',
        category: 'author',
        signal: 'red_flag',
        label: 'Unqualified Affiliate Author',
        snippet: 'Chad Sterling — Lifestyle Influencer & Affiliate Host',
        explanation: 'Author has no neuroscience or medical expertise and earns affiliate commissions from sales.',
        weight: -20
      },
      {
        id: 'c1-study',
        tab: 'article',
        category: 'study',
        signal: 'red_flag',
        label: 'No Peer-Reviewed Study',
        snippet: 'Unpublished survey of 9 paid brand ambassadors',
        explanation: 'Tiny internal poll of paid promoters with no control group or peer review.',
        weight: -25
      },
      {
        id: 'c1-funding',
        tab: 'about',
        category: 'funding',
        signal: 'red_flag',
        label: 'Direct Financial Conflict',
        snippet: 'Owned by VeloKelp Supplements LLC (sells the featured elixir)',
        explanation: 'The publisher literally sells the product being praised as a "miracle breakthrough."',
        weight: -25
      },
      {
        id: 'c1-wireA',
        tab: 'wireA',
        category: 'corroboration',
        signal: 'red_flag',
        label: 'Debunked by Science Wire',
        snippet: 'Zero peer-reviewed trials support blue-kelp memory claims',
        explanation: 'Independent scientists directly refute the sensational 300% memory claim.',
        weight: -15
      },
      {
        id: 'c1-wireB',
        tab: 'wireB',
        category: 'domain',
        signal: 'red_flag',
        label: 'Storefront Disguised as News',
        snippet: 'dailyvitalitybuzz.biz is a native-ad funnel for VeloKelp',
        explanation: 'Lateral reading confirms the site is an advertising front, not a journalism outlet.',
        weight: -15
      }
    ],
    correctVerdict: 'reject',
    debriefSummary: 'Sponsored disinformation disguised as health news.',
    debriefBullets: [
      'Conflict of Interest: The About page revealed VeloKelp Supplements LLC owns the site and sells the $89 elixir.',
      'Weak Evidence: The "study" was an unpublished poll of 9 paid brand ambassadors, not peer-reviewed research.',
      'Cross-Source Check: Both Meridian Science Wire and Civic Fact-Desk debunked the claim.'
    ]
  },
  {
    id: 'case-2-wetlands',
    caseNumber: 2,
    difficulty: 'Standard',
    title: 'Urban Rooftop Cooling Study',
    thumbnail: 'assets/sprites/case_thumb_2.png',
    domain: 'harborsciencejournal.org',
    urlPath: '/environment/rooftop-micro-wetlands-cooling-pilot',
    domainSuspicious: false,
    domainTooltip: 'Verified non-profit science newsroom (.org) with public audit records.',
    outletName: 'Harbor Science Journal',
    outletTagline: 'Independent Environmental & Civic Reporting',
    headline: 'Rooftop Micro-Wetlands Cut Summer Street Temperatures by 3.4°C in Pilot District',
    subhead: 'An 18-month municipal trial across 44 city blocks shows shallow native sedge basins reduce urban heat-island spikes.',
    authorName: 'Dr. Priya Nandakumar',
    authorRole: 'Urban Climatology Fellow & Science Reporter (11 yrs)',
    authorClueId: 'c2-author',
    publishDate: 'Dec 18, 2026 • 02:30 PM',
    dateClueId: 'c2-date',
    articleLead:
      'Installing shallow rainwater-fed micro-wetlands on commercial rooftops lowered afternoon street-level temperatures by an average of 3.4°C during peak summer heatwaves, according to new peer-reviewed findings.',
    articleBody: [
      'Researchers monitored 44 retrofitted roofs alongside 44 conventional tar roofs across two consecutive summers, publishing their raw sensor logs in an open repository.',
      'While installation costs remain higher than reflective paint, building engineers noted that stormwater retention offset 28% of municipal drainage fees.'
    ],
    citedStudyTitle: 'Journal of Applied Urban Ecology, Vol. 42 (Dec 2026)',
    citedStudyMeta: 'Peer-reviewed • 18-month controlled trial (n=88 buildings) • Open-access dataset archived',
    studyClueId: 'c2-study',
    aboutOrgName: 'Harbor Science Journal (Non-Profit 501c3)',
    aboutRegistered: 'Established: 2014 • Publicly Audited Annual Reports',
    aboutFundingTitle: 'Funding & Editorial Independence',
    aboutFundingText:
      'Funded by the Civic Literacy Endowment and reader memberships. Accepts zero corporate advertising or commercial sponsorships from construction or landscaping firms.',
    aboutPolicyText:
      'Editorial Standards: Every science report undergoes independent fact-checking and links directly to primary peer-reviewed literature.',
    aboutClueId: 'c2-funding',
    wireAName: 'Meridian Science Wire',
    wireAItems: [
      {
        id: 'c2-wa-1',
        source: 'Meridian Science Wire',
        timestamp: 'Dec 18, 2026 • 05:15 PM',
        headline: 'Independent Hydrologists Confirm 3.4°C Cooling Effect in Rooftop Wetland Trial',
        body: 'Two unaffiliated university climatologists reviewed the Vol. 42 dataset and confirmed the methodology, control group matching, and cooling measurements are rigorous.',
        clueId: 'c2-wireA'
      }
    ],
    wireBName: 'Civic Fact-Desk',
    wireBItems: [
      {
        id: 'c2-wb-1',
        source: 'Civic Fact-Desk',
        timestamp: 'Dec 19, 2026 • 09:05 AM',
        headline: 'Source Audit: Harbor Science Journal & Open Urban Ecology Dataset Verified',
        body: 'The cited dataset is publicly downloadable, peer review passed with minor revisions, and no financial conflicts were detected among study authors or publishers.',
        clueId: 'c2-wireB'
      }
    ],
    clues: [
      {
        id: 'c2-author',
        tab: 'article',
        category: 'author',
        signal: 'credible',
        label: 'Qualified Domain Expert',
        snippet: 'Dr. Priya Nandakumar — Urban Climatology Fellow, 11 yrs',
        explanation: 'Author has relevant climatology credentials and a clear track record in science journalism.',
        weight: 20
      },
      {
        id: 'c2-date',
        tab: 'article',
        category: 'date',
        signal: 'credible',
        label: 'Current Dec 2026 Publication',
        snippet: 'Published Dec 18, 2026 matching Vol. 42 journal release',
        explanation: 'Publication date aligns directly with the newly released peer-reviewed study.',
        weight: 10
      },
      {
        id: 'c2-study',
        tab: 'article',
        category: 'study',
        signal: 'credible',
        label: 'Peer-Reviewed Open Study',
        snippet: '18-month controlled trial (n=88 buildings) • Open dataset',
        explanation: 'Includes a matched control group, peer review, and transparent public sensor data.',
        weight: 25
      },
      {
        id: 'c2-funding',
        tab: 'about',
        category: 'funding',
        signal: 'credible',
        label: 'Transparent Non-Profit Funding',
        snippet: 'Civic Literacy Endowment & readers • Zero commercial sponsors',
        explanation: 'No financial stake in rooftop construction; independent fact-checking policy is clear.',
        weight: 20
      },
      {
        id: 'c2-wireA',
        tab: 'wireA',
        category: 'corroboration',
        signal: 'credible',
        label: 'Corroborated by Climatologists',
        snippet: 'Two unaffiliated university climatologists verified the 3.4°C data',
        explanation: 'Independent experts on Meridian Science Wire confirm both the data and methods.',
        weight: 15
      },
      {
        id: 'c2-wireB',
        tab: 'wireB',
        category: 'corroboration',
        signal: 'credible',
        label: 'Open Dataset Audited',
        snippet: 'Civic Fact-Desk confirmed zero conflicts & archived dataset',
        explanation: 'Cross-referencing confirms the story is accurate, balanced, and ready to publish.',
        weight: 10
      }
    ],
    correctVerdict: 'verify',
    debriefSummary: 'Trustworthy, well-corroborated science journalism.',
    debriefBullets: [
      'Author & Study: Written by an urban climatology fellow citing a Dec 2026 peer-reviewed controlled trial.',
      'Funding Transparency: Non-profit newsroom with audited funding and zero commercial sponsors.',
      'Lateral Corroboration: Both independent wires verified the 3.4°C findings and open dataset.'
    ]
  },
  {
    id: 'case-3-solar',
    caseNumber: 3,
    difficulty: 'Senior',
    title: 'The "New" Solar Runoff Alarm',
    thumbnail: 'assets/sprites/case_thumb_3.png',
    domain: 'heartlandenergywatch.net',
    urlPath: '/alerts/new-study-solar-panels-toxic-rainwater',
    domainSuspicious: true,
    domainTooltip: 'Astroturf policy blog (.net) funded by an undisclosed fossil-utility coalition.',
    outletName: 'Heartland Energy Watch',
    outletTagline: 'Protecting Local Grid Reliability',
    headline: 'NEW STUDY PROVES SOLAR PANELS LEACH TOXIC METALS INTO RAINWATER ACROSS SUBURBS',
    subhead: 'Ahead of Tuesday’s municipal clean-energy ballot, residents demand answers over hidden rooftop hazards.',
    authorName: 'Marcus Vance',
    authorRole: 'Senior Policy Fellow & Former Utility Lobbyist',
    authorClueId: 'c3-author',
    publishDate: 'Dec 19, 2026 • 11:45 PM',
    dateClueId: 'c3-date',
    articleLead:
      'A shocking "new" laboratory study warns that solar panels release heavy metals when exposed to rainfall—raising urgent alarms just 48 hours before the city council votes on school rooftop solar.',
    articleBody: [
      'The article urges voters to reject the municipal solar measure until every neighborhood watershed is tested, citing dramatic chemical leaching graphs.',
      'Notably, the post omits how the lab experiment was actually conducted or when the paper was originally published.'
    ],
    citedStudyTitle: 'Prototype Thin-Film Acid-Bath Degradation Test (2009)',
    citedStudyMeta: 'Published May 2009 (17 years old) • Tested crushed, unsealed lab prototypes in pH 2.5 acid baths',
    studyClueId: 'c3-study',
    aboutOrgName: 'Heartland Energy Watch',
    aboutRegistered: 'Sponsored Project of the Coalition for Traditional Grid Futures',
    aboutFundingTitle: 'Funder Disclosure (Fine Print)',
    aboutFundingText:
      'Heartland Energy Watch is financed by the Coalition for Traditional Grid Futures, a trade association backed by three regional coal and natural-gas power utilities.',
    aboutPolicyText:
      'Mission: Advocate for traditional baseload power policy ahead of regional utility votes.',
    aboutClueId: 'c3-funding',
    wireAName: 'Meridian Science Wire',
    wireAItems: [
      {
        id: 'c3-wa-1',
        source: 'Meridian Science Wire',
        timestamp: 'Dec 20, 2026 • 06:50 AM',
        headline: 'Context Check: 2025 Multi-State Watershed Survey Finds Zero Runoff From Intact Solar Panels',
        body: 'Environmental engineers clarify that the viral 2009 paper tested shattered, unsealed prototype cells dissolved in strong acid—not weather-sealed modern rooftop panels.',
        clueId: 'c3-wireA'
      }
    ],
    wireBName: 'Civic Fact-Desk',
    wireBItems: [
      {
        id: 'c3-wb-1',
        source: 'Civic Fact-Desk',
        timestamp: 'Dec 20, 2026 • 07:35 AM',
        headline: 'Misleading Headline Alert: 17-Year-Old Lab Paper Repackaged as "Breaking Study"',
        body: 'Heartland Energy Watch republished cherry-picked 2009 data as a "NEW STUDY" right before a local solar vote while hiding its coal-utility funding.',
        clueId: 'c3-wireB'
      }
    ],
    clues: [
      {
        id: 'c3-author',
        tab: 'article',
        category: 'author',
        signal: 'red_flag',
        label: 'Lobbyist, Not an Engineer',
        snippet: 'Marcus Vance — Former Utility Lobbyist',
        explanation: 'Author has no environmental chemistry expertise and worked for competing power utilities.',
        weight: -15
      },
      {
        id: 'c3-date',
        tab: 'article',
        category: 'date',
        signal: 'red_flag',
        label: '17-Year-Old Paper Called "NEW"',
        snippet: 'Article says "NEW STUDY" (Dec 2026) but cites a 2009 paper',
        explanation: 'Misrepresenting a 2009 paper as a brand-new 2026 breakthrough is a classic disinformation tactic.',
        weight: -20
      },
      {
        id: 'c3-study',
        tab: 'article',
        category: 'study',
        signal: 'red_flag',
        label: 'Cherry-Picked Acid-Bath Test',
        snippet: 'Crushed unsealed prototypes in acid baths ≠ intact rooftop panels',
        explanation: 'The cited experiment destroyed prototype glass in strong acid, which does not reflect normal rain on sealed panels.',
        weight: -25
      },
      {
        id: 'c3-funding',
        tab: 'about',
        category: 'funding',
        signal: 'red_flag',
        label: 'Utility Trade-Group Funding',
        snippet: 'Backed by 3 regional coal & natural-gas utilities',
        explanation: 'Direct financial incentive to oppose municipal rooftop solar adoption.',
        weight: -20
      },
      {
        id: 'c3-wireA',
        tab: 'wireA',
        category: 'corroboration',
        signal: 'red_flag',
        label: '2025 Survey Contradicts Claim',
        snippet: 'Multi-state watershed survey found zero runoff from intact panels',
        explanation: 'Recent real-world field data completely refutes the viral headline.',
        weight: -15
      },
      {
        id: 'c3-wireB',
        tab: 'wireB',
        category: 'corroboration',
        signal: 'red_flag',
        label: 'Timed Before Local Vote',
        snippet: 'Repackaged 2009 paper 48h before council solar vote',
        explanation: 'Civic Fact-Desk flags coordinated pre-vote misinformation.',
        weight: -10
      }
    ],
    correctVerdict: 'reject',
    debriefSummary: 'Cherry-picked, outdated 2009 study misrepresented by an industry-funded site.',
    debriefBullets: [
      'Date & Context Distortion: Calling a 2009 crushed-prototype acid test a "NEW STUDY" misled readers.',
      'Hidden Bias: Funded by a coal and natural-gas utility coalition ahead of a municipal solar ballot.',
      'Modern Evidence: A 2025 watershed survey confirmed sealed rooftop panels produce zero detectable runoff.'
    ]
  },
  {
    id: 'case-4-whales',
    caseNumber: 4,
    difficulty: 'Lead',
    title: 'Acoustic Whale Corridor Buoys',
    thumbnail: 'assets/sprites/case_thumb_4.png',
    domain: 'pacificmarinebulletin.org',
    urlPath: '/ocean/acoustic-buoys-ferry-whale-safety',
    domainSuspicious: false,
    domainTooltip: 'Audited marine science consortium (.org) affiliated with coastal universities.',
    outletName: 'Pacific Marine Bulletin',
    outletTagline: 'Peer-Reviewed Oceanography & Coastal Dispatch',
    headline: 'Acoustic Alert Buoys Help Coastal Ferries Cut Whale Near-Misses by 82%',
    subhead: 'Two-year automated hydrophone network gives ferry captains real-time speed advisories during migration season.',
    authorName: 'Elena Rostova',
    authorRole: 'Marine Bioacoustics Correspondent, M.S. Oceanography',
    authorClueId: 'c4-author',
    publishDate: 'Dec 17, 2026 • 10:10 AM',
    articleLead:
      'A network of solar-powered underwater listening buoys along the Pacific ferry corridor reduced vessel near-misses with migrating whales by 82% over two full migration seasons.',
    articleBody: [
      'When hydrophones detect low-frequency whale calls within 4 nautical miles, bridge displays automatically prompt ferry crews to slow to 11 knots until the pod passes.',
      'Port transit logs show average ferry crossing times increased by just 4.5 minutes during peak migration weeks.'
    ],
    citedStudyTitle: 'North Pacific Marine Telemetry Quarterly (Dec 2026)',
    citedStudyMeta: 'Peer-reviewed • 2-year trial across 19 ferry vessels & 34 hydrophone buoys • Public telemetry logs',
    studyClueId: 'c4-study',
    aboutOrgName: 'Pacific Marine Bulletin Consortium',
    aboutRegistered: 'Established: 2011 • University & Conservation Trust Funded',
    aboutFundingTitle: 'Grants & Conflict Disclosure',
    aboutFundingText:
      'Supported by the Coastal Conservation Trust and three public university oceanography departments. Publishes full grant ledgers and raw acoustic verification logs.',
    aboutPolicyText:
      'Editorial Standards: Independent peer review and mandatory maritime authority verification before publication.',
    aboutClueId: 'c4-funding',
    wireAName: 'Meridian Science Wire',
    wireAItems: [
      {
        id: 'c4-wa-1',
        source: 'Meridian Science Wire',
        timestamp: 'Dec 17, 2026 • 03:20 PM',
        headline: 'Coastal Ferry Authority Confirms Permanent Adoption of Whale-Alert Buoys',
        body: 'Port operations directors verified the 82% near-miss reduction and confirmed only a 4.5-minute average schedule impact during migration windows.',
        clueId: 'c4-wireA'
      }
    ],
    wireBName: 'Civic Fact-Desk',
    wireBItems: [
      {
        id: 'c4-wb-1',
        source: 'Civic Fact-Desk',
        timestamp: 'Dec 20, 2026 • 08:25 AM',
        headline: 'Bot-Watch Alert: Smear Campaign Against Whale Buoy Study Traced to Automated Accounts',
        body: 'Over 1,400 newly created accounts posted identical "FAKE BUOY HOAX" replies within 3 seconds. The underlying peer-reviewed study and ferry data remain fully verified.',
        clueId: 'c4-wireB'
      }
    ],
    clues: [
      {
        id: 'c4-author',
        tab: 'article',
        category: 'author',
        signal: 'credible',
        label: 'Oceanography Specialist',
        snippet: 'Elena Rostova — M.S. Oceanography, Bioacoustics beat',
        explanation: 'Author holds a graduate degree in oceanography and reports directly on marine acoustics.',
        weight: 20
      },
      {
        id: 'c4-study',
        tab: 'article',
        category: 'study',
        signal: 'credible',
        label: '2-Year Peer-Reviewed Trial',
        snippet: '19 vessels & 34 buoys • Public telemetry logs (Dec 2026)',
        explanation: 'Large real-world dataset with transparent telemetry and independent peer review.',
        weight: 25
      },
      {
        id: 'c4-funding',
        tab: 'about',
        category: 'funding',
        signal: 'credible',
        label: 'Publicly Audited Research Grants',
        snippet: 'Coastal Conservation Trust & 3 public universities',
        explanation: 'Transparent academic and conservation funding with no hidden commercial bias.',
        weight: 20
      },
      {
        id: 'c4-wireA',
        tab: 'wireA',
        category: 'corroboration',
        signal: 'credible',
        label: 'Ferry Authority Corroborates',
        snippet: 'Port directors confirmed 82% drop & 4.5-min delay',
        explanation: 'Operational ferry logs independently confirm the study’s exact numbers.',
        weight: 20
      },
      {
        id: 'c4-wireB',
        tab: 'wireB',
        category: 'corroboration',
        signal: 'credible',
        label: 'Hoax Claims Are Bot Noise',
        snippet: 'Civic Fact-Desk traced smear posts to 1,400 automated bots',
        explanation: 'Lateral reading reveals the viral outrage is manufactured bot interference, not a real flaw.',
        weight: 15
      }
    ],
    botSurge: {
      triggerDelaySec: 7,
      headline: 'COORDINATED BOT PUSH DETECTED!',
      summary: 'Automated accounts are flooding the social wires claiming the whale-buoy study is a "hoax" to pressure your desk into killing a verified story.',
      tellHint: 'Notice identical timestamps (08:42:01) & 1-day-old accounts — Quarantine the bot noise!',
      fakePosts: [
        {
          id: 'c4-bot-1',
          source: 'Social Wire Surge',
          timestamp: '08:42:01',
          headline: '🚨 TOTAL HOAX!! Whale buoys NEVER worked—shut down this fake news NOW #BuoyScam',
          body: 'Reposting immediately!! Ferry captains say buoys are completely fake!!',
          isBot: true,
          botHandle: '@CoastalTruth_9941',
          accountAge: 'Created 18 hrs ago'
        },
        {
          id: 'c4-bot-2',
          source: 'Social Wire Surge',
          timestamp: '08:42:01',
          headline: '🚨 TOTAL HOAX!! Whale buoys NEVER worked—shut down this fake news NOW #BuoyScam',
          body: 'Reposting immediately!! Ferry captains say buoys are completely fake!!',
          isBot: true,
          botHandle: '@HarborAlert_8820',
          accountAge: 'Created 18 hrs ago'
        }
      ]
    },
    correctVerdict: 'verify',
    debriefSummary: 'Solid peer-reviewed marine science targeted by a coordinated bot smear campaign.',
    debriefBullets: [
      'Don’t Let Bot Noise Fool You: Identical copy-paste posts at the exact same second came from 18-hour-old bot accounts.',
      'Primary Verification: Both the Dec 2026 peer-reviewed paper and Coastal Ferry Authority confirmed the 82% reduction.',
      'Transparent Publisher: Pacific Marine Bulletin publishes full university grant disclosures.'
    ]
  },
  {
    id: 'case-5-sleepband',
    caseNumber: 5,
    difficulty: 'Chief',
    title: 'The "Clinical" Sleep Headband',
    thumbnail: 'assets/sprites/case_thumb_5.png',
    domain: 'chronobiologyreview.co',
    urlPath: '/clinical/nightpulse-adolescent-sleep-breakthrough',
    domainSuspicious: true,
    domainTooltip: 'Lookalike academic domain (.co) registered 3 weeks ago to a consumer gadget firm.',
    outletName: 'Chronobiology Review',
    outletTagline: 'Advances in Human Sleep Performance',
    headline: 'Clinical Breakthrough: NightPulse Headband Cuts Adolescent Sleep Latency in Half',
    subhead: 'New whitepaper data suggests ultrasonic forehead pulses double deep-sleep onset speed for middle-schoolers.',
    authorName: 'Dr. Julian Mercer',
    authorRole: 'Chief Scientific Advisor (Equity Holder, NightPulse Inc.)',
    authorClueId: 'c5-author',
    publishDate: 'Dec 19, 2026 • 09:00 AM',
    articleLead:
      'Formatted to look like a prestigious medical journal, this report claims the $249 NightPulse sleep headband cuts the time it takes teens to fall asleep by 51% within one week.',
    articleBody: [
      'The article features sleek brainwave charts and formal academic jargon, urging school wellness boards to recommend the device before winter exams.',
      'However, the raw participant table tucked in the footnotes reveals that nearly half the volunteers withdrew before day seven.'
    ],
    citedStudyTitle: 'NightPulse Internal Preprint Whitepaper (Dec 2026)',
    citedStudyMeta: 'Self-hosted PDF • NOT peer-reviewed • n=14 paid volunteers • No placebo control • 6 dropouts excluded',
    studyClueId: 'c5-study',
    aboutOrgName: 'Chronobiology Review (.co)',
    aboutRegistered: 'Domain Registered: Nov 28, 2026 (3 weeks ago)',
    aboutFundingTitle: 'Corporate Ownership Registry',
    aboutFundingText:
      'chronobiologyreview.co is a newly registered marketing subsidiary of NightPulse Consumer Tech Inc. Author Dr. Julian Mercer holds 18% equity in NightPulse.',
    aboutPolicyText:
      'Review Process: Whitepapers are published directly by our internal product-engineering team.',
    aboutClueId: 'c5-funding',
    wireAName: 'Meridian Science Wire',
    wireAItems: [
      {
        id: 'c5-wa-1',
        source: 'Meridian Science Wire',
        timestamp: 'Dec 20, 2026 • 07:15 AM',
        headline: 'Sleep Researchers Flag Major Flaws in Viral NightPulse Preprint',
        body: 'Independent pediatric sleep labs warn the self-hosted NightPulse whitepaper has not passed peer review, used only 14 paid testers with no placebo group, and dropped 6 non-responders.',
        clueId: 'c5-wireA'
      }
    ],
    wireBName: 'Civic Fact-Desk',
    wireBItems: [
      {
        id: 'c5-wb-1',
        source: 'Civic Fact-Desk',
        timestamp: 'Dec 20, 2026 • 08:18 AM',
        headline: 'Lookalike Journal Alert: chronobiologyreview.co Created 3 Weeks Ago by Gadget Maker',
        body: 'WHOIS records tie the academic-sounding .co site directly to NightPulse Inc., alongside an astroturf bot campaign boosting #NeuroBandWorks.',
        clueId: 'c5-wireB'
      }
    ],
    clues: [
      {
        id: 'c5-author',
        tab: 'article',
        category: 'author',
        signal: 'red_flag',
        label: 'Author Owns 18% Equity',
        snippet: 'Dr. Julian Mercer — Chief Scientific Advisor & Equity Holder',
        explanation: 'Having "Dr." in a byline does not guarantee independence—the author profits directly from device sales.',
        weight: -20
      },
      {
        id: 'c5-study',
        tab: 'article',
        category: 'study',
        signal: 'red_flag',
        label: 'Flawed Non-Peer-Reviewed Preprint',
        snippet: 'n=14 paid testers, no placebo control, 6 dropouts excluded',
        explanation: 'Excluding dropouts and skipping a placebo control makes the 51% claim scientifically invalid.',
        weight: -25
      },
      {
        id: 'c5-funding',
        tab: 'about',
        category: 'funding',
        signal: 'red_flag',
        label: '3-Week-Old Corporate Lookalike',
        snippet: 'chronobiologyreview.co owned by NightPulse Consumer Tech Inc.',
        explanation: 'A corporate marketing site dressed up to imitate a real academic journal.',
        weight: -25
      },
      {
        id: 'c5-wireA',
        tab: 'wireA',
        category: 'corroboration',
        signal: 'red_flag',
        label: 'Sleep Labs Reject Whitepaper',
        snippet: 'Pediatric sleep labs warn it failed peer review & lacks control',
        explanation: 'Independent medical experts confirm the methodology cannot support clinical claims.',
        weight: -15
      },
      {
        id: 'c5-wireB',
        tab: 'wireB',
        category: 'domain',
        signal: 'red_flag',
        label: 'WHOIS & Botnet Link Confirmed',
        snippet: 'Domain linked to NightPulse + #NeuroBandWorks astroturf bots',
        explanation: 'Lateral reading exposes both the fake journal front and the paid bot hype.',
        weight: -15
      }
    ],
    botSurge: {
      triggerDelaySec: 6,
      headline: 'ASTROTURF BOT HYPE SURGE!',
      summary: 'Coordinated bots are flooding the wires with fake "independent doctor" praise (#NeuroBandWorks) to rush you into publishing!',
      tellHint: 'Check the copy-paste praise & 12-hour-old handles — Quarantine the bot campaign!',
      fakePosts: [
        {
          id: 'c5-bot-1',
          source: 'Social Wire Surge',
          timestamp: '08:51:12',
          headline: 'As an independent sleep expert, NightPulse changed my life!! Publish immediately! #NeuroBandWorks',
          body: '100% clinically proven miracle tech—every teen needs one tonight! #NeuroBandWorks',
          isBot: true,
          botHandle: '@SleepDoc_Real401',
          accountAge: 'Created 12 hrs ago'
        },
        {
          id: 'c5-bot-2',
          source: 'Social Wire Surge',
          timestamp: '08:51:12',
          headline: 'As an independent sleep expert, NightPulse changed my life!! Publish immediately! #NeuroBandWorks',
          body: '100% clinically proven miracle tech—every teen needs one tonight! #NeuroBandWorks',
          isBot: true,
          botHandle: '@NeuroWellness_772',
          accountAge: 'Created 12 hrs ago'
        }
      ]
    },
    correctVerdict: 'reject',
    debriefSummary: 'Polished corporate disinformation posing as a clinical journal, amplified by bots.',
    debriefBullets: [
      'Lookalike Academic Domain: chronobiologyreview.co was registered 3 weeks ago by the headband manufacturer.',
      'Bad Science Beneath Jargon: Self-hosted preprint with n=14 paid testers, no placebo group, and 6 excluded dropouts.',
      'Manufactured Consensus: Bots tried to rush publication with identical #NeuroBandWorks endorsements.'
    ]
  }
];
