import type { CaseData, OriginCard } from '../types';

export const ORIGINS: Record<string, OriginCard> = {
  trojan_horse: {
    id: 'trojan_horse',
    title: 'The Trojan Horse',
    era: 'Ancient Greek Myth',
    category: 'Mythology',
    medallionPath: 'assets/sprites/medallion_trojan_horse.png',
    summary:
      'A giant hollow wooden horse left as a peace gift that secretly hid soldiers inside to infiltrate Troy.',
    accentColor: '#38e8d6',
  },
  icarus: {
    id: 'icarus',
    title: 'Wings of Icarus',
    era: 'Ancient Greek Myth',
    category: 'Mythology',
    medallionPath: 'assets/sprites/medallion_icarus.png',
    summary:
      'Ignoring warnings, Icarus flew too close to the sun; his wax-bound wings melted and he plunged into the sea.',
    accentColor: '#ffbe3b',
  },
  pandora: {
    id: 'pandora',
    title: "Pandora's Box",
    era: 'Ancient Greek Myth',
    category: 'Mythology',
    medallionPath: 'assets/sprites/medallion_pandora.png',
    summary:
      'Opening a forbidden jar out of curiosity unleashed a storm of unforeseen troubles that could never be recaptured.',
    accentColor: '#9b7bff',
  },
  achilles: {
    id: 'achilles',
    title: "Achilles' Heel",
    era: 'Ancient Greek Myth',
    category: 'Mythology',
    medallionPath: 'assets/sprites/medallion_achilles.png',
    summary:
      'An otherwise invincible warrior had one single unprotected spot on his heel—his fatal vulnerability.',
    accentColor: '#ff5e6c',
  },
  midas: {
    id: 'midas',
    title: 'The Midas Touch',
    era: 'Ancient Greek Myth',
    category: 'Mythology',
    medallionPath: 'assets/sprites/medallion_midas.png',
    summary:
      'King Midas was granted a wish that everything he touched turned into gleaming gold—instant, effortless fortune.',
    accentColor: '#4be38a',
  },
  rubicon: {
    id: 'rubicon',
    title: 'Crossing the Rubicon',
    era: 'Ancient Roman History',
    category: 'History',
    medallionPath: 'assets/sprites/medallion_rubicon.png',
    summary:
      'Marching a Roman legion across the forbidden Rubicon River committed the army to an irreversible point of no return.',
    accentColor: '#48b8ff',
  },
  sisyphus: {
    id: 'sisyphus',
    title: "Sisyphus's Boulder",
    era: 'Ancient Greek Myth',
    category: 'Mythology',
    medallionPath: 'assets/sprites/medallion_sisyphus.png',
    summary:
      'Condemned to push a heavy boulder uphill forever only to watch it roll back down—an endless, futile task.',
    accentColor: '#ff8a4c',
  },
  hercules: {
    id: 'hercules',
    title: 'Herculean Task',
    era: 'Ancient Greek Myth',
    category: 'Mythology',
    medallionPath: 'assets/sprites/medallion_hercules.png',
    summary:
      'Twelve legendary labors demanding extraordinary strength, courage, and endurance against impossible odds.',
    accentColor: '#f5c242',
  },
};

export const CASES: CaseData[] = [
  {
    id: 'case-01',
    caseNumber: 'CASE #01',
    sectionTag: 'TECH & CAMPUS DESK',
    headline: 'POPULAR "FREE" STUDY APP CAUGHT HARVESTING STUDENT DATA',
    byline: 'By M. Alvarez  •  Metro Chronicle',
    passageTemplate:
      'Cybersecurity analysts warned middle schools today that the viral homework helper is actually {{a1}}, disguising hidden ad-trackers inside a cheerful study timer.',
    allusions: [
      {
        id: 'a1',
        phrase: 'a Trojan horse app',
        originId: 'trojan_horse',
        color: '#38e8d6',
        flashlightClue:
          'Look for a classic myth about a friendly-looking gift hiding a secret threat inside.',
        choices: [
          {
            id: 'c1',
            tone: 'Warning',
            text: 'The app looks helpful on the outside but conceals a harmful threat within.',
            isCorrect: true,
            explanation:
              'Like the wooden horse at Troy, the free timer masks hidden data-harvesting code.',
          },
          {
            id: 'c2',
            tone: 'Praise',
            text: 'The app is built with sturdy, classic engineering that never crashes.',
            isCorrect: false,
            explanation: 'A Trojan horse signals deception, not reliable craftsmanship.',
          },
          {
            id: 'c3',
            tone: 'Warning',
            text: 'The app runs too slowly on older classroom tablets.',
            isCorrect: false,
            explanation: 'The allusion warns about hidden danger, not slow hardware speed.',
          },
        ],
      },
    ],
    drawerOriginIds: ['trojan_horse', 'icarus', 'midas', 'sisyphus'],
    newsFlashHeadline: 'SCHOOLS BAN "TROJAN HORSE" STUDY APP AFTER ARCHIVE AUDIT',
    newsFlashSubhead: 'District IT locks down disguised trackers across 42 campuses.',
    deeperInsight:
      'Modern tech reporting uses "Trojan horse" to warn readers that an inviting free download hides malicious code.',
  },
  {
    id: 'case-02',
    caseNumber: 'CASE #02',
    sectionTag: 'BUSINESS & INNOVATION',
    headline: 'JETPACK DELIVERY FIRM COLLAPSES WEEKS AFTER RECORD FUNDING',
    byline: 'By D. Okafor  •  Daily Ledger',
    passageTemplate:
      'Investors called AeroDash {{a1}} after its founders ignored safety reviews and burned through billions trying to launch nationwide overnight.',
    allusions: [
      {
        id: 'a1',
        phrase: 'an Icarus startup',
        originId: 'icarus',
        color: '#ffbe3b',
        flashlightClue:
          'Search the archive for a myth about reckless ambition soaring too high before crashing.',
        choices: [
          {
            id: 'c1',
            tone: 'Praise',
            text: 'The company invented a historic breakthrough in personal flight.',
            isCorrect: false,
            explanation: 'Icarus is a cautionary tale about hubris, not a praise of invention.',
          },
          {
            id: 'c2',
            tone: 'Warning',
            text: 'Reckless overconfidence and pushing too far caused the company to fail.',
            isCorrect: true,
            explanation:
              'Just as Icarus ignored warnings and flew too close to the sun, AeroDash overreached.',
          },
          {
            id: 'c3',
            tone: 'Consequence',
            text: 'Summer heat waves damaged the plastic frames of the jetpacks.',
            isCorrect: false,
            explanation: 'The melting wings are figurative—representing overreach, not weather.',
          },
        ],
      },
    ],
    drawerOriginIds: ['achilles', 'icarus', 'rubicon', 'hercules'],
    newsFlashHeadline: 'RECKLESS "ICARUS" JETPACK FIRM GROUNDS ENTIRE FLEET',
    newsFlashSubhead: 'Investors cite overconfidence after skipped safety trials.',
    deeperInsight:
      'Calling a venture "an Icarus startup" warns that ignoring limits in pursuit of rapid glory leads to a sharp fall.',
  },
  {
    id: 'case-03',
    caseNumber: 'CASE #03',
    sectionTag: 'CITY TRANSIT WATCH',
    headline: 'SOLAR SUBWAY PASSES EVERY STORM TEST—EXCEPT ONE TINY BUG',
    byline: 'By S. Lin  •  Civic Wire',
    passageTemplate:
      'Engineers praised the new transit line’s flood-proof tunnels, yet a single unpatched ticket-gate sensor proved to be {{a1}} during morning rush hour.',
    allusions: [
      {
        id: 'a1',
        phrase: "their Achilles' heel",
        originId: 'achilles',
        color: '#ff5e6c',
        flashlightClue:
          'Find the origin card about one small vulnerability on an otherwise unbeatable hero.',
        choices: [
          {
            id: 'c1',
            tone: 'Warning',
            text: 'One tiny hidden flaw can bring down an otherwise strong system.',
            isCorrect: true,
            explanation:
              'Despite armored tunnels, a single unpatched sensor halted the entire subway.',
          },
          {
            id: 'c2',
            tone: 'Praise',
            text: 'The solar trains accelerate faster than any rival rail network.',
            isCorrect: false,
            explanation: "Achilles' heel highlights a weakness, not speed.",
          },
          {
            id: 'c3',
            tone: 'Consequence',
            text: 'Commuters tripped on uneven tiles near the station escalator.',
            isCorrect: false,
            explanation: 'The phrase is metaphorical for a system weakness, not a literal foot injury.',
          },
        ],
      },
    ],
    drawerOriginIds: ['pandora', 'trojan_horse', 'achilles', 'midas'],
    newsFlashHeadline: 'METRO PATCHES SENSOR—SEALING ITS "ACHILLES\' HEEL"',
    newsFlashSubhead: 'Rush-hour gates reopen after overnight software fix.',
    deeperInsight:
      'Journalists use "Achilles\' heel" to spotlight the one overlooked weakness inside a powerful plan or machine.',
  },
  {
    id: 'case-04',
    caseNumber: 'CASE #04',
    sectionTag: 'GLOBAL MEDIA BRIEF',
    headline: 'AI VOICE-CLONING TOOL SPARKS WORLDWIDE COPYRIGHT STORM',
    byline: 'By R. Castellano  •  World Desk',
    passageTemplate:
      'Critics argue that releasing the unchecked voice-cloner has {{a1}}, unleashing waves of fake calls; now that millions have downloaded it, the industry has {{a2}}.',
    allusions: [
      {
        id: 'a1',
        phrase: "opened Pandora's box",
        originId: 'pandora',
        color: '#9b7bff',
        flashlightClue:
          'Look for a forbidden Greek vessel that unleashed uncontrollable troubles once opened.',
        choices: [
          {
            id: 'c1',
            tone: 'Warning',
            text: 'One reckless release unleashed a flood of unpredictable, hard-to-contain problems.',
            isCorrect: true,
            explanation:
              'Like Pandora’s jar, releasing the tool triggered widespread scams that cannot be put back.',
          },
          {
            id: 'c2',
            tone: 'Praise',
            text: 'The developers delivered a box full of exciting creative surprises.',
            isCorrect: false,
            explanation: "Pandora's box implies unforeseen trouble rather than a welcome gift.",
          },
          {
            id: 'c3',
            tone: 'Consequence',
            text: 'The software was shipped inside antique decorative packaging.',
            isCorrect: false,
            explanation: 'The allusion is figurative for unleashing consequences, not literal packaging.',
          },
        ],
      },
      {
        id: 'a2',
        phrase: 'crossed the Rubicon',
        originId: 'rubicon',
        color: '#48b8ff',
        flashlightClue:
          'Look for an ancient Roman history card about passing an irreversible river boundary.',
        choices: [
          {
            id: 'c1',
            tone: 'Praise',
            text: 'The company expanded its offices into southern Italy.',
            isCorrect: false,
            explanation: 'Crossing the Rubicon is a metaphor for commitment, not geography.',
          },
          {
            id: 'c2',
            tone: 'Consequence',
            text: 'The industry has passed a point of no return that cannot simply be undone.',
            isCorrect: true,
            explanation:
              'Once millions downloaded the code, there was no way to roll back the decision.',
          },
          {
            id: 'c3',
            tone: 'Warning',
            text: 'Engineers built a temporary bridge between two audio apps.',
            isCorrect: false,
            explanation: 'It signifies an irreversible turning point, not a technical bridge.',
          },
        ],
      },
    ],
    drawerOriginIds: ['pandora', 'rubicon', 'icarus', 'sisyphus'],
    newsFlashHeadline: 'REGULATORS FACE "PANDORA\'S BOX" AS VOICE TECH CROSSES RUBICON',
    newsFlashSubhead: 'Global summits convene on watermarking after irreversible rollout.',
    deeperInsight:
      'Pairing "Pandora\'s box" with "crossed the Rubicon" layers two ideas: unleashed chaos AND no turning back.',
  },
  {
    id: 'case-05',
    caseNumber: 'CASE #05',
    sectionTag: 'LOCAL CULTURE & PARKS',
    headline: 'TEEN BAKER’S POP-UP CAFES SELL OUT DAILY—AS PARK CREWS STRUGGLE',
    byline: 'By T. Brooks  •  Neighborhood Gazette',
    passageTemplate:
      'Every pastry shop Maya opens sells out before noon, proving she has {{a1}} for flavor—though sweeping up the endless river of napkin litter outside has become {{a2}} for park staff.',
    allusions: [
      {
        id: 'a1',
        phrase: 'a Midas touch',
        originId: 'midas',
        color: '#4be38a',
        flashlightClue:
          'Find the myth about a royal gift that turns everything touched into gleaming gold.',
        choices: [
          {
            id: 'c1',
            tone: 'Praise',
            text: 'Everything she creates turns into an immediate, effortless success.',
            isCorrect: true,
            explanation:
              'In modern praise, "a Midas touch" means a knack for turning every venture into gold.',
          },
          {
            id: 'c2',
            tone: 'Warning',
            text: 'Her pastries are coated in expensive edible gold leaf.',
            isCorrect: false,
            explanation: 'The allusion praises her reliable success, not literal gold ingredients.',
          },
          {
            id: 'c3',
            tone: 'Consequence',
            text: 'She refuses to share her recipes with neighborhood bakers.',
            isCorrect: false,
            explanation: 'Nothing in the allusion suggests secrecy—it celebrates consistent success.',
          },
        ],
      },
      {
        id: 'a2',
        phrase: 'a Sisyphean chore',
        originId: 'sisyphus',
        color: '#ff8a4c',
        flashlightClue:
          'Look for a myth about pushing a giant stone uphill only to watch it roll back down.',
        choices: [
          {
            id: 'c1',
            tone: 'Praise',
            text: 'Park staff enjoy a quick morning workout before opening the gates.',
            isCorrect: false,
            explanation: 'A Sisyphean task is frustrating and unending, not a pleasant workout.',
          },
          {
            id: 'c2',
            tone: 'Warning',
            text: 'The cleanup feels like exhausting, repetitive work that never stays finished.',
            isCorrect: true,
            explanation:
              'Just as Sisyphus’s boulder rolls back down, fresh litter piles up as fast as crews sweep.',
          },
          {
            id: 'c3',
            tone: 'Consequence',
            text: 'The park installed decorative stone boulders beside the cafe.',
            isCorrect: false,
            explanation: 'The boulder is symbolic of endless futility, not park landscaping.',
          },
        ],
      },
    ],
    drawerOriginIds: ['midas', 'sisyphus', 'hercules', 'trojan_horse'],
    newsFlashHeadline: '"MIDAS TOUCH" BAKER FUNDS REUSABLE CUPS TO END SISYPHEAN LITTER',
    newsFlashSubhead: 'Pop-up profits sponsor zero-waste bins across the plaza.',
    deeperInsight:
      'Contrasting "Midas touch" (praise) with "Sisyphean chore" (warning) lets one sentence capture both triumph and frustration.',
  },
  {
    id: 'case-06',
    caseNumber: 'CASE #06',
    sectionTag: 'COMMUNITY HEROES',
    headline: 'VOLUNTEERS RESTORE FLOODED TOWN LIBRARY IN 48 HOURS',
    byline: 'By K. Patel  •  Archive Weekly',
    passageTemplate:
      'Neighbors hauled ten thousand soaked books to drying racks in {{a1}}, saving the town’s century-old archive before mold could set in.',
    allusions: [
      {
        id: 'a1',
        phrase: 'a Herculean effort',
        originId: 'hercules',
        color: '#f5c242',
        flashlightClue:
          'Search the drawer for the classic legend of twelve near-impossible trials of strength.',
        choices: [
          {
            id: 'c1',
            tone: 'Praise',
            text: 'The rescue required extraordinary strength, grit, and teamwork against huge odds.',
            isCorrect: true,
            explanation:
              'Comparing the rescue to Hercules’s labors honors the exhausting scale of what neighbors achieved.',
          },
          {
            id: 'c2',
            tone: 'Warning',
            text: 'The volunteers accidentally knocked over bookshelves by rushing.',
            isCorrect: false,
            explanation: 'Herculean praises heroic scale and endurance, not clumsiness.',
          },
          {
            id: 'c3',
            tone: 'Praise',
            text: 'The library’s rare wing specializes in ancient Greek statues.',
            isCorrect: false,
            explanation: 'The allusion describes the volunteers’ effort, not the book collection.',
          },
        ],
      },
    ],
    drawerOriginIds: ['hercules', 'achilles', 'pandora', 'rubicon'],
    newsFlashHeadline: '"HERCULEAN" VOLUNTEERS REOPEN HISTORIC TOWN LIBRARY',
    newsFlashSubhead: 'Ten thousand volumes rescued in record 48-hour community push.',
    deeperInsight:
      '"Herculean" elevates ordinary teamwork into mythic praise when a challenge looks nearly impossible.',
  },
];
