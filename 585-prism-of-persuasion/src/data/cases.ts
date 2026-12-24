import type { CampaignCase, VerdictOption } from '../types';

export const VERDICT_OPTIONS: VerdictOption[] = [
  {
    id: 'balanced',
    title: 'Ethically Balanced Persuasion',
    subtitle: 'Combines credible voices, human stakes, and verifiable evidence.',
    tag: 'APPROVED · ETHICAL',
  },
  {
    id: 'fear_mongering',
    title: 'Fear-Mongering Trap',
    subtitle: 'Overloads panic and emotional dread with zero logical evidence.',
    tag: 'FLAGGED · HIGH PATHOS',
  },
  {
    id: 'hype_mirage',
    title: 'Hype Mirage',
    subtitle: 'Flashy buzzwords, celebrity glitz, and FOMO with no real data.',
    tag: 'FLAGGED · ZERO LOGOS',
  },
  {
    id: 'false_authority',
    title: 'False Authority',
    subtitle: 'Leans almost entirely on prestige and status titles without proof.',
    tag: 'FLAGGED · ALL ETHOS',
  },
];

export const CAMPAIGN_CASES: CampaignCase[] = [
  {
    id: 'case-01-harborview',
    caseNumber: 1,
    title: 'Harborview Clean Water Initiative',
    sourceType: 'Civic Town Hall Speech',
    difficulty: 'Tutorial',
    timeLimit: 75,
    briefing:
      'A municipal water proposal presented to city residents. Tag each excerpt into Ethos (Credibility), Pathos (Emotion), or Logos (Logic/Data), then advise the board.',
    segments: [
      {
        id: 'c1-s1',
        text: '“As Harborview’s chief hydrologist for 18 years, I have personally audited every watershed station in our district.”',
        appeal: 'ethos',
        cue: 'Professional credentials & experience',
        explanation:
          'ETHOS — Establishes speaker credibility through 18 years of direct hydrological expertise.',
      },
      {
        id: 'c1-s2',
        text: '“Independent lab tests confirm permeable storm drains cut harbor runoff pollutants by 42% within two seasons.”',
        appeal: 'logos',
        cue: 'Independent lab statistics',
        explanation:
          'LOGOS — Uses measurable, verifiable lab data (42% reduction) to support the claim.',
      },
      {
        id: 'c1-s3',
        text: '“Our children deserve to splash along a clear, safe shoreline just like the generations who grew up here before us.”',
        appeal: 'pathos',
        cue: 'Shared community warmth & family values',
        explanation:
          'PATHOS — Connects emotionally to listeners’ care for children and neighborhood heritage.',
      },
      {
        id: 'c1-s4',
        text: '“At $1.40 per household monthly, upgrading now prevents an estimated $11 million in emergency flood repairs.”',
        appeal: 'logos',
        cue: 'Cost-benefit financial comparison',
        explanation:
          'LOGOS — Presents a logical cost-benefit calculation comparing monthly cost to long-term savings.',
      },
    ],
    correctVerdict: 'balanced',
    verdictExplanation:
      'This civic speech blends verified expert credibility (Ethos), authentic community care (Pathos), and concrete lab/budget evidence (Logos) — a model of ethical persuasion.',
  },
  {
    id: 'case-02-voltpulse',
    caseNumber: 2,
    title: 'VoltPulse Ultra-Sleep Patch',
    sourceType: 'Futuristic Tech Startup Ad',
    difficulty: 'Standard',
    timeLimit: 70,
    briefing:
      'A glossy launch commercial for a wearable “instant rest” patch. Dissect the claims carefully—look for whether any real testing backs up the buzz.',
    segments: [
      {
        id: 'c2-s1',
        text: '“Don’t wake up groggy while your rivals sprint ahead—feel superhuman energy from sunrise to midnight!”',
        appeal: 'pathos',
        cue: 'FOMO & aspirational excitement',
        explanation:
          'PATHOS — Triggers fear of missing out and excitement without offering factual proof.',
      },
      {
        id: 'c2-s2',
        text: '“Endorsed by viral lifestyle icon Kaelen Vance and featured backstage at the Neon Summit.”',
        appeal: 'ethos',
        cue: 'Celebrity & event endorsement',
        explanation:
          'ETHOS — Borrows social credibility from a famous personality rather than scientific study.',
      },
      {
        id: 'c2-s3',
        text: '“Imagine tossing your alarm clock forever and floating through every morning like a champion!”',
        appeal: 'pathos',
        cue: 'Vivid daydream imagery',
        explanation:
          'PATHOS — Paints an idealized emotional fantasy instead of explaining how the patch works.',
      },
      {
        id: 'c2-s4',
        text: '“Created by the visionary founders of NeoVibe Studios, winners of the Style Disruptor Trophy.”',
        appeal: 'ethos',
        cue: 'Founder prestige & design awards',
        explanation:
          'ETHOS — Highlights glamorous startup awards unrelated to sleep medicine or health safety.',
      },
      {
        id: 'c2-s5',
        text: '“Exhausted nights are stealing your joy—grab our limited-edition launch pack before tonight’s countdown hits zero!”',
        appeal: 'pathos',
        cue: 'Urgency & emotional guilt',
        explanation:
          'PATHOS — Uses artificial scarcity and emotional pressure to rush a purchase decision.',
      },
    ],
    correctVerdict: 'hype_mirage',
    verdictExplanation:
      'Classic Hype Mirage: VoltPulse combines flashy celebrity Ethos with heavy FOMO Pathos, but provides ZERO Logos—no clinical trials, sleep metrics, or safety data.',
  },
  {
    id: 'case-03-shadowgrid',
    caseNumber: 3,
    title: 'ShadowGrid Home Fortress',
    sourceType: 'Late-Night Broadcast Ad',
    difficulty: 'Standard',
    timeLimit: 65,
    briefing:
      'A high-volume security subscription ad airing during evening news breaks. Watch how the prism fulcrum tilts as you sort each line.',
    segments: [
      {
        id: 'c3-s1',
        text: '“Every single unguarded second after sundown is an open invitation to unseen intruders.”',
        appeal: 'pathos',
        cue: 'Dramatic threat & anxiety',
        explanation:
          'PATHOS — Amplifies nighttime dread using alarming language with no crime statistics.',
      },
      {
        id: 'c3-s2',
        text: '“Could your quiet street be the next headline? Don’t wait until a siren wakes your family.”',
        appeal: 'pathos',
        cue: 'Panic about family safety',
        explanation:
          'PATHOS — Exploits parental fear with a terrifying hypothetical rather than real risk data.',
      },
      {
        id: 'c3-s3',
        text: '“ShadowGrid is recommended by the Concerned Neighbors Alliance of Westbridge.”',
        appeal: 'ethos',
        cue: 'Community group endorsement',
        explanation:
          'ETHOS — Cites a named neighborhood group to project trustworthiness.',
      },
      {
        id: 'c3-s4',
        text: '“Shadows move faster than you think—one careless night can shatter your peace forever.”',
        appeal: 'pathos',
        cue: 'Catastrophic fear-mongering',
        explanation:
          'PATHOS — Uses ominous, catastrophic imagery designed to bypass calm logical evaluation.',
      },
      {
        id: 'c3-s5',
        text: '“Act before midnight or lie awake wondering what is lurking beyond your porch light.”',
        appeal: 'pathos',
        cue: 'Fear-driven deadline pressure',
        explanation:
          'PATHOS — Weaponizes insomnia and dread to force an immediate emotional reaction.',
      },
    ],
    correctVerdict: 'fear_mongering',
    verdictExplanation:
      'Fear-Mongering Trap: 4 out of 5 segments hammer anxiety and catastrophe (extreme Pathos) with zero Logos—no actual burglary rates, response-time data, or independent testing.',
  },
  {
    id: 'case-04-solarrail',
    caseNumber: 4,
    title: 'Metro Solar-Rail Corridor',
    sourceType: 'Regional Civic Address',
    difficulty: 'Advanced',
    timeLimit: 65,
    briefing:
      'A regional transit board speech advocating for an electric commuter rail line. Evaluate whether the persuasive streams stay in healthy equilibrium.',
    segments: [
      {
        id: 'c4-s1',
        text: '“Peer-reviewed traffic simulations show the corridor cuts average rush-hour commutes by 28 minutes each way.”',
        appeal: 'logos',
        cue: 'Peer-reviewed traffic modeling',
        explanation:
          'LOGOS — Provides concrete, testable commute-time data from traffic simulations.',
      },
      {
        id: 'c4-s2',
        text: '“Our engineering consortium has delivered four zero-overrun public rail lines audited by the Civic Transit Commission.”',
        appeal: 'ethos',
        cue: 'Verified track record & public audit',
        explanation:
          'ETHOS — Demonstrates competence and accountability through audited past performance.',
      },
      {
        id: 'c4-s3',
        text: '“That means parents sitting at dinner tables helping with homework instead of staring at brake lights.”',
        appeal: 'pathos',
        cue: 'Relatable everyday family impact',
        explanation:
          'PATHOS — Translates time savings into meaningful human moments with family.',
      },
      {
        id: 'c4-s4',
        text: '“Solar-powered trains will offset 14,000 metric tons of carbon annually—equivalent to removing 3,100 cars.”',
        appeal: 'logos',
        cue: 'Quantified environmental metrics',
        explanation:
          'LOGOS — Uses clear environmental math and an understandable unit comparison.',
      },
      {
        id: 'c4-s5',
        text: '“Every contract ledger and safety inspection report is published online for any resident to verify.”',
        appeal: 'ethos',
        cue: 'Radical institutional transparency',
        explanation:
          'ETHOS — Builds earned trust by inviting open public verification.',
      },
    ],
    correctVerdict: 'balanced',
    verdictExplanation:
      'Ethically Balanced Persuasion: Audited credibility (Ethos), tangible commute & emissions data (Logos), and relatable daily life benefits (Pathos) reinforce each other responsibly.',
  },
  {
    id: 'case-05-apexbio',
    caseNumber: 5,
    title: 'ApexBio Longevity Elixir',
    sourceType: 'Executive Keynote Promo',
    difficulty: 'Advanced',
    timeLimit: 60,
    briefing:
      'A sleek biotech promotional reel packed with impressive-sounding titles. Sort carefully—prestigious credentials alone are not scientific proof!',
    segments: [
      {
        id: 'c5-s1',
        text: '“Developed under the personal direction of billionaire founder Marcus Sterling, named Innovator of the Decade.”',
        appeal: 'ethos',
        cue: 'Founder wealth & prestige title',
        explanation:
          'ETHOS — Appeals to celebrity executive status rather than clinical evidence.',
      },
      {
        id: 'c5-s2',
        text: '“Endorsed by our Exclusive Advisory Council of twelve luxury wellness ambassadors and keynote speakers.”',
        appeal: 'ethos',
        cue: 'Prestigious-sounding council',
        explanation:
          'ETHOS — Uses impressive titles (“advisory council”) without independent medical verification.',
      },
      {
        id: 'c5-s3',
        text: '“Featured on the cover of three international luxury lifestyle magazines this quarter alone.”',
        appeal: 'ethos',
        cue: 'Media prestige & social proof',
        explanation:
          'ETHOS — Confuses glossy magazine publicity with peer-reviewed scientific credibility.',
      },
      {
        id: 'c5-s4',
        text: '“Step into an elite inner circle that refuses to settle for ordinary aging.”',
        appeal: 'pathos',
        cue: 'Status aspiration & exclusivity',
        explanation:
          'PATHOS — Appeals to pride and the emotional desire to feel elite and ageless.',
      },
      {
        id: 'c5-s5',
        text: '“Backed by the prestigious 20-year heritage of the Sterling Luxury Holdings brand.”',
        appeal: 'ethos',
        cue: 'Corporate brand heritage',
        explanation:
          'ETHOS — Relies on brand age and prestige instead of ingredient data or trial results.',
      },
    ],
    correctVerdict: 'false_authority',
    verdictExplanation:
      'False Authority: The campaign piles on 4 status-heavy Ethos claims (founders, magazine covers, VIP councils) with ZERO Logos—no clinical trials, dosage facts, or peer-reviewed results.',
  },
  {
    id: 'case-06-novamind',
    caseNumber: 6,
    title: 'NovaMind AI Tutor Pro',
    sourceType: 'Futuristic EdTech Launch Ad',
    difficulty: 'Master',
    timeLimit: 60,
    briefing:
      'Final Board Showdown! A futuristic education startup promises miraculous grades. Separate authentic logic from buzzword hype and status drops.',
    segments: [
      {
        id: 'c6-s1',
        text: '“Built by Silicon Spire visionaries voted Most Exciting Future Brand at the Tech Gala.”',
        appeal: 'ethos',
        cue: 'Industry gala popularity award',
        explanation:
          'ETHOS — Uses a flashy popularity trophy as a stand-in for educational credibility.',
      },
      {
        id: 'c6-s2',
        text: '“Don’t let your student get left behind while classmates rocket into the future without them!”',
        appeal: 'pathos',
        cue: 'Parental anxiety & FOMO',
        explanation:
          'PATHOS — Pressures families with fear of falling behind rather than learning outcomes.',
      },
      {
        id: 'c6-s3',
        text: '“Top gaming streamer NovaK calls it the ultimate brain-upgrade hack for busy students.”',
        appeal: 'ethos',
        cue: 'Influencer endorsement',
        explanation:
          'ETHOS — Relies on an entertainer’s popularity instead of educator or student-outcome evidence.',
      },
      {
        id: 'c6-s4',
        text: '“Picture effortless straight-A report cards and stress-free nights filled with triumphant smiles.”',
        appeal: 'pathos',
        cue: 'Idealized emotional promise',
        explanation:
          'PATHOS — Sells a dreamy emotional outcome without explaining how actual learning occurs.',
      },
      {
        id: 'c6-s5',
        text: '“Join the unstoppable wave of next-gen achievers before our founding-member doors close forever!”',
        appeal: 'pathos',
        cue: 'Bandwagon hype & scarcity',
        explanation:
          'PATHOS — Combines bandwagon pressure and artificial scarcity to rush sign-ups.',
      },
      {
        id: 'c6-s6',
        text: '“Trusted by over forty celebrity podcasters who talk about productivity every single week.”',
        appeal: 'ethos',
        cue: 'Celebrity social proof',
        explanation:
          'ETHOS — Cites famous podcasters rather than classroom trials, test scores, or teacher reviews.',
      },
    ],
    correctVerdict: 'hype_mirage',
    verdictExplanation:
      'Hype Mirage Exposed! NovaMind stacks flashy influencer Ethos and FOMO-driven Pathos to sound futuristic, while offering ZERO Logos—no independent learning gains, curriculum benchmarks, or classroom data.',
  },
];
