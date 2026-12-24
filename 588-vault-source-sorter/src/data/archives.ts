import type { ArtifactDef, EraDef, EraId, ResearchQuestionDef } from '../types';

export const ERAS: EraDef[] = [
  {
    id: 'maritime',
    name: 'Maritime Trade & Treaties',
    years: '1750–1830',
    unlockPairings: 0,
    badgeColor: '#c88d3a',
  },
  {
    id: 'industrial',
    name: 'Industrial Mills & Labor',
    years: '1840–1910',
    unlockPairings: 2,
    badgeColor: '#a66238',
  },
  {
    id: 'civic',
    name: 'Civic Voices & Homefront',
    years: '1915–1965',
    unlockPairings: 4,
    badgeColor: '#3f7c78',
  },
];

export const RESEARCH_QUESTIONS: ResearchQuestionDef[] = [
  // Era 1: Maritime
  {
    id: 'rq_harbor_treaty',
    eraId: 'maritime',
    topicKey: 'harbor_treaty',
    question: 'Why did the 1791 Oakhaven Port Treaty spark debate among local dockworkers?',
    hint: 'Pair a 1791 port treaty or eyewitness harbor record with a later trade history analysis.',
  },
  {
    id: 'rq_lighthouse_log',
    eraId: 'maritime',
    topicKey: 'lighthouse_log',
    question: 'How did winter gales test coastal shipping routes along Cape Marrow in 1814?',
    hint: 'Pair a firsthand keeper diary/log from 1814 with a modern maritime summary.',
  },
  {
    id: 'rq_spice_ledger',
    eraId: 'maritime',
    topicKey: 'spice_ledger',
    question: 'What goods drove the 1784 merchant boom at Saltwind Wharf?',
    hint: 'Pair an original 1784 merchant letter with a later economic textbook chapter.',
  },
  // Era 2: Industrial
  {
    id: 'rq_mill_apprentice',
    eraId: 'industrial',
    topicKey: 'mill_apprentice',
    question: 'How did steam-powered looms change daily life for young mill workers in 1882?',
    hint: 'Pair an 1882 worker letter with a modern labor-history analysis.',
  },
  {
    id: 'rq_rail_charter',
    eraId: 'industrial',
    topicKey: 'rail_charter',
    question: 'How did the 1869 Ironridge Rail Charter reshape small farming towns?',
    hint: 'Pair the 1869 rail agreement with a later documentary or textbook overview.',
  },
  {
    id: 'rq_foundry_diary',
    eraId: 'industrial',
    topicKey: 'foundry_diary',
    question: 'What safety hazards led foundry crews to organize in 1897?',
    hint: 'Pair an 1897 worker journal with a modern industrial reform study.',
  },
  // Era 3: Civic & Homefront
  {
    id: 'rq_homefront_diary',
    eraId: 'civic',
    topicKey: 'homefront_diary',
    question: 'How did 1943 neighborhood ration boards affect family kitchens on the homefront?',
    hint: 'Pair a 1943 wartime diary with a later social-history documentary transcript.',
  },
  {
    id: 'rq_transit_letter',
    eraId: 'civic',
    topicKey: 'transit_letter',
    question: 'How did riders coordinate the 1956 Cedarline Civic Transit Boycott?',
    hint: 'Pair a 1956 eyewitness organizer letter with a modern civic-history chapter.',
  },
  {
    id: 'rq_armistice_accord',
    eraId: 'civic',
    topicKey: 'armistice_accord',
    question: 'What relief terms were promised in the 1919 Riverbend Reconstruction Accord?',
    hint: 'Pair the signed 1919 accord with a modern diplomatic historian review.',
  },
];

export const ARTIFACTS: ArtifactDef[] = [
  // --- Topic: harbor_treaty ---
  {
    id: 'art_harbor_treaty_p',
    title: 'Treaty of Oakhaven Port',
    shortLabel: '1791 Port Treaty',
    type: 'primary',
    eraId: 'maritime',
    topicKey: 'harbor_treaty',
    spriteKey: 'treaty_scroll',
    author: 'Oakhaven Trade Council & Guild Envoys',
    date: 'June 12, 1791',
    proximity: 'Original signed agreement drafted at the port assembly',
    purpose: 'Set tariff rates and foreign docking rights for five years',
    excerpt:
      '"All visiting merchant sloops shall pay half-toll at Oakhaven Quay, while guild stewards oversee cargo weighing."',
    blindSpot:
      'Reflects merchant council priorities; omits grievances from unpaid dock laborers.',
    lensCue: 'EYEWITNESS RECORD — Created directly during the 1791 negotiations.',
    sortReason:
      'Signed in 1791 as the original legal agreement—this is a Primary Witness source.',
  },
  {
    id: 'art_harbor_treaty_s',
    title: 'Ports & Tariffs: An Economic Review',
    shortLabel: '2018 Trade Review',
    type: 'secondary',
    eraId: 'maritime',
    topicKey: 'harbor_treaty',
    spriteKey: 'textbook_chapter',
    author: 'Dr. Helena Marlowe, Maritime Historian',
    date: 'Published 2018 (227 years later)',
    proximity: 'Later scholar interpreting port ledgers and town petitions',
    purpose: 'Textbook chapter explaining how 1790s tariff deals affected coastal wages',
    excerpt:
      '"Historians now observe that the 1791 Oakhaven Treaty boosted import volume, yet sparked protests among local stevedores."',
    blindSpot:
      'Condenses complex local debates into a brief summary for middle-school readers.',
    lensCue: 'RETROSPECTIVE ANALYSIS — Written 227 years later by a historian.',
    sortReason:
      'Written in 2018 by a historian analyzing past treaties—this is Secondary Analysis.',
  },

  // --- Topic: lighthouse_log ---
  {
    id: 'art_lighthouse_log_p',
    title: 'Cape Marrow Keeper’s Storm Diary',
    shortLabel: '1814 Keeper Diary',
    type: 'primary',
    eraId: 'maritime',
    topicKey: 'lighthouse_log',
    spriteKey: 'wartime_diary',
    author: 'Thomas Brine, Head Lighthouse Keeper',
    date: 'November 19, 1814',
    proximity: 'Eyewitness stationed in the lantern tower during the gale',
    purpose: 'Daily operational journal recording lamp oil use and ship sightings',
    excerpt:
      '"Waves struck the lower gallery at midnight; we trimmed the whale-oil wicks twice to guide two brigantines clear of the shoals."',
    blindSpot:
      'Only captures what was visible from one headland; cannot confirm outcomes at sea.',
    lensCue: 'EYEWITNESS RECORD — Handwritten on the night of the 1814 storm.',
    sortReason:
      'Written firsthand in 1814 by the lighthouse keeper on duty—this is a Primary Witness source.',
  },
  {
    id: 'art_lighthouse_log_s',
    title: 'Microfiche: Northern Gale Routes',
    shortLabel: '2009 Storm Study',
    type: 'secondary',
    eraId: 'maritime',
    topicKey: 'lighthouse_log',
    spriteKey: 'microfiche_card',
    author: 'Coastal Archive Documentary Unit',
    date: 'Recorded 2009 (195 years later)',
    proximity: 'Modern documentary transcript comparing 1800s shipwrecks',
    purpose: 'Educate museum visitors on how early lighthouses cut winter losses',
    excerpt:
      '"By cross-referencing 1814 harbor logs with insurer claims, researchers estimate Cape Marrow’s beam saved six hulls that season."',
    blindSpot:
      'Relies on surviving insurance claims, which may undercount smaller fishing boats.',
    lensCue: 'RETROSPECTIVE ANALYSIS — Documentary compiled 195 years later.',
    sortReason:
      'Produced in 2009 from multiple historical records—this is Secondary Analysis.',
  },

  // --- Topic: spice_ledger ---
  {
    id: 'art_spice_ledger_p',
    title: 'Letter from Saltwind Wharf',
    shortLabel: '1784 Wharf Letter',
    type: 'primary',
    eraId: 'maritime',
    topicKey: 'spice_ledger',
    spriteKey: 'letter_envelope',
    author: 'Nadia Alvarez, Cargo Clerk',
    date: 'April 4, 1784',
    proximity: 'Firsthand clerk inspecting crates unloaded on the pier',
    purpose: 'Private letter advising her cousin on which goods sell fastest',
    excerpt:
      '"Casks of salt cod and bolts of indigo linen sold before noon; warehouse space near the bell tower has doubled in rent."',
    blindSpot:
      'Offers one clerk’s personal impression of a single busy week at the wharf.',
    lensCue: 'EYEWITNESS RECORD — Sent directly from the wharf in 1784.',
    sortReason:
      'A personal letter written by an eyewitness in 1784—this is a Primary Witness source.',
  },
  {
    id: 'art_spice_ledger_s',
    title: 'Chapter 4: Colonial Coastal Booms',
    shortLabel: '2021 History Ch. 4',
    type: 'secondary',
    eraId: 'maritime',
    topicKey: 'spice_ledger',
    spriteKey: 'textbook_chapter',
    author: 'Prof. Owen Takahashi, Historian',
    date: 'Published 2021 (237 years later)',
    proximity: 'Modern scholar synthesizing 18th-century customs tallies',
    purpose: 'Explain broad regional trade shifts for classroom study',
    excerpt:
      '"Saltwind Wharf grew rapidly in the 1780s as salted fish, indigo, and timber linked rural workshops to overseas ports."',
    blindSpot:
      'Focuses on major export commodities and overlooks small local barter markets.',
    lensCue: 'RETROSPECTIVE ANALYSIS — Textbook chapter written 237 years later.',
    sortReason:
      'Published in 2021 to summarize 1780s trade—this is Secondary Analysis.',
  },

  // --- Topic: mill_apprentice ---
  {
    id: 'art_mill_apprentice_p',
    title: 'Weaver’s Letter Home',
    shortLabel: '1882 Mill Letter',
    type: 'primary',
    eraId: 'industrial',
    topicKey: 'mill_apprentice',
    spriteKey: 'letter_envelope',
    author: 'Cora Vance, Textile Mill Apprentice',
    date: 'October 14, 1882',
    proximity: 'Eyewitness working 12-hour shifts beside steam looms',
    purpose: 'Warn her younger sister about factory noise and strict bells',
    excerpt:
      '"The brass bell rings before dawn, and the clatter of forty steam looms fills our ears until lantern-light."',
    blindSpot:
      'Reflects one young worker’s harsh experience; may not describe every mill town.',
    lensCue: 'EYEWITNESS RECORD — Handwritten by a mill worker in 1882.',
    sortReason:
      'Written firsthand in 1882 by an apprentice in the mill—this is a Primary Witness source.',
  },
  {
    id: 'art_mill_apprentice_s',
    title: 'Steam & Shuttles: Labor History',
    shortLabel: '2019 Labor Ch.',
    type: 'secondary',
    eraId: 'industrial',
    topicKey: 'mill_apprentice',
    spriteKey: 'textbook_chapter',
    author: 'Dr. Samuel Osei, Economic Historian',
    date: 'Published 2019 (137 years later)',
    proximity: 'Later historian comparing census tables and worker letters',
    purpose: 'Analyze how mechanization altered youth labor in the 1880s',
    excerpt:
      '"While steam looms tripled cloth output by 1885, archival letters reveal grueling schedules that eventually spurred labor laws."',
    blindSpot:
      'Broad statistical trends can smooth over individual workers’ daily emotions.',
    lensCue: 'RETROSPECTIVE ANALYSIS — Published 137 years after the event.',
    sortReason:
      'Written in 2019 by a historian 137 years later—this is Secondary Analysis.',
  },

  // --- Topic: rail_charter ---
  {
    id: 'art_rail_charter_p',
    title: 'Ironridge Rail Right-of-Way Charter',
    shortLabel: '1869 Rail Charter',
    type: 'primary',
    eraId: 'industrial',
    topicKey: 'rail_charter',
    spriteKey: 'treaty_scroll',
    author: 'Ironridge County Commissioners',
    date: 'March 3, 1869',
    proximity: 'Original legal grant issued before track construction',
    purpose: 'Authorize land parcels for a freight depot and grain siding',
    excerpt:
      '"The Valley Line Company is granted sixty feet of grading across Meadow Creek in exchange for a public grain platform."',
    blindSpot:
      'Written by town boosters who favored rail expansion over displaced pasture owners.',
    lensCue: 'EYEWITNESS RECORD — Original 1869 municipal charter document.',
    sortReason:
      'An original legal charter signed in 1869—this is a Primary Witness source.',
  },
  {
    id: 'art_rail_charter_s',
    title: 'Microfiche: Rails Across the Valley',
    shortLabel: '2014 Rail Doc',
    type: 'secondary',
    eraId: 'industrial',
    topicKey: 'rail_charter',
    spriteKey: 'microfiche_card',
    author: 'Midland Heritage Film Series',
    date: 'Aired 2014 (145 years later)',
    proximity: 'Modern documentary script interviewing rail historians',
    purpose: 'Trace how 1869 rail charters shifted rural farm markets',
    excerpt:
      '"Towns along the 1869 Ironridge depot doubled their wheat shipments within a decade, while off-line villages shrank."',
    blindSpot:
      'Dramatizes economic winners and losers for television pacing.',
    lensCue: 'RETROSPECTIVE ANALYSIS — Modern documentary aired 145 years later.',
    sortReason:
      'A 2014 documentary transcript analyzing 1869 events—this is Secondary Analysis.',
  },

  // --- Topic: foundry_diary ---
  {
    id: 'art_foundry_diary_p',
    title: 'Ironworks Shift Notebook',
    shortLabel: '1897 Shift Diary',
    type: 'primary',
    eraId: 'industrial',
    topicKey: 'foundry_diary',
    spriteKey: 'wartime_diary',
    author: 'Martin Kowalski, Furnace Tender',
    date: 'August 22, 1897',
    proximity: 'Eyewitness worker logging floor hazards after shifts',
    purpose: 'Record safety incidents to present to the shop committee',
    excerpt:
      '"No spark shields were hung by Ladle Three today; two apprentices blistered their boots before the foreman halted pouring."',
    blindSpot:
      'Compiled to build a case for safety reforms, emphasizing the worst incidents.',
    lensCue: 'EYEWITNESS RECORD — Kept directly by a foundry worker in 1897.',
    sortReason:
      'A firsthand workplace notebook written in 1897—this is a Primary Witness source.',
  },
  {
    id: 'art_foundry_diary_s',
    title: 'Forging Safer Shops (1880–1910)',
    shortLabel: '2020 Safety Study',
    type: 'secondary',
    eraId: 'industrial',
    topicKey: 'foundry_diary',
    spriteKey: 'textbook_chapter',
    author: 'Dr. Priya Nair, Industrial Historian',
    date: 'Published 2020 (123 years later)',
    proximity: 'Scholar reviewing factory inspection reports and diaries',
    purpose: 'Explain how worker petitions led to early safety standards',
    excerpt:
      '"Late-1890s shop journals like Kowalski’s gave state inspectors concrete evidence to require protective ladle guards."',
    blindSpot:
      'Focuses on legislative outcomes rather than everyday camaraderie among crews.',
    lensCue: 'RETROSPECTIVE ANALYSIS — Scholarly book published 123 years later.',
    sortReason:
      'A 2020 scholarly study interpreting 1897 diaries—this is Secondary Analysis.',
  },

  // --- Topic: homefront_diary ---
  {
    id: 'art_homefront_diary_p',
    title: 'Ration Kitchen Field Diary',
    shortLabel: '1943 Kitchen Diary',
    type: 'primary',
    eraId: 'civic',
    topicKey: 'homefront_diary',
    spriteKey: 'wartime_diary',
    author: 'Evelyn Cho, Neighborhood Block Warden',
    date: 'February 9, 1943',
    proximity: 'Eyewitness resident managing ration books during wartime',
    purpose: 'Personal wartime journal noting recipes and neighborhood morale',
    excerpt:
      '"Traded two sugar stamps with Mrs. Halvorsen for extra canning lids; our street planted six new garden plots behind the school."',
    blindSpot:
      'Describes one tight-knit city block; rural households faced different shortages.',
    lensCue: 'EYEWITNESS RECORD — Personal diary kept during 1943 rationing.',
    sortReason:
      'A wartime diary written firsthand in 1943—this is a Primary Witness source.',
  },
  {
    id: 'art_homefront_diary_s',
    title: 'Microfiche: Homefront Rationing',
    shortLabel: '2016 Homefront Doc',
    type: 'secondary',
    eraId: 'civic',
    topicKey: 'homefront_diary',
    spriteKey: 'microfiche_card',
    author: 'Civic History Broadcast Archive',
    date: 'Produced 2016 (73 years later)',
    proximity: 'Modern documentary transcript synthesizing wartime archives',
    purpose: 'Show students how national ration quotas worked in everyday homes',
    excerpt:
      '"Historians highlight how 1943 ration stamps and neighborhood victory gardens turned household cooking into a civic effort."',
    blindSpot:
      'Emphasizes patriotic cooperation and mentions black-market frustration only briefly.',
    lensCue: 'RETROSPECTIVE ANALYSIS — Documentary produced 73 years later.',
    sortReason:
      'A 2016 documentary summarizing 1943 rationing—this is Secondary Analysis.',
  },

  // --- Topic: transit_letter ---
  {
    id: 'art_transit_letter_p',
    title: 'Cedarline Carpool Organizer Letter',
    shortLabel: '1956 Transit Letter',
    type: 'primary',
    eraId: 'civic',
    topicKey: 'transit_letter',
    spriteKey: 'letter_envelope',
    author: 'Marcus Bell, Community Driver',
    date: 'May 17, 1956',
    proximity: 'Firsthand participant coordinating volunteer rides',
    purpose: 'Share pickup corners and schedules with fellow commuters',
    excerpt:
      '"Meet by the Elm Street bakery at 6:40 sharp; twelve volunteer station wagons are covering the morning mill run."',
    blindSpot:
      'Focuses on logistics and morale; does not include statements from transit officials.',
    lensCue: 'EYEWITNESS RECORD — Written by a participant during the 1956 boycott.',
    sortReason:
      'A firsthand organizer letter from 1956—this is a Primary Witness source.',
  },
  {
    id: 'art_transit_letter_s',
    title: 'Chapter 9: Grassroots Civic Action',
    shortLabel: '2022 Civic Ch. 9',
    type: 'secondary',
    eraId: 'civic',
    topicKey: 'transit_letter',
    spriteKey: 'textbook_chapter',
    author: 'Dr. Miriam Delgado, Civic Historian',
    date: 'Published 2022 (66 years later)',
    proximity: 'Modern textbook author reviewing interviews and flyers',
    purpose: 'Teach middle-schoolers how coordinated carpools sustained boycotts',
    excerpt:
      '"The 1956 Cedarline transit boycott succeeded largely because volunteer dispatch networks kept commuters moving for eleven weeks."',
    blindSpot:
      'Summarizes eleven weeks of effort in two pages, leaving out individual setbacks.',
    lensCue: 'RETROSPECTIVE ANALYSIS — Textbook chapter published 66 years later.',
    sortReason:
      'A 2022 textbook chapter summarizing the 1956 boycott—this is Secondary Analysis.',
  },

  // --- Topic: armistice_accord ---
  {
    id: 'art_armistice_accord_p',
    title: 'Riverbend Reconstruction Accord',
    shortLabel: '1919 Relief Accord',
    type: 'primary',
    eraId: 'civic',
    topicKey: 'armistice_accord',
    spriteKey: 'treaty_scroll',
    author: 'Joint Municipal Relief Delegates',
    date: 'October 28, 1919',
    proximity: 'Official signed document drafted at the postwar council',
    purpose: 'Establish bridge repair funds and grain relief across three counties',
    excerpt:
      '"Delegates pledge joint timber and rail shipments to rebuild the Riverbend crossing before the spring thaw."',
    blindSpot:
      'States formal promises on paper, not whether every shipment arrived on time.',
    lensCue: 'EYEWITNESS RECORD — Original signed 1919 reconstruction accord.',
    sortReason:
      'The original 1919 accord signed by delegates—this is a Primary Witness source.',
  },
  {
    id: 'art_armistice_accord_s',
    title: 'Microfiche: Rebuilding After 1919',
    shortLabel: '2015 Accord Review',
    type: 'secondary',
    eraId: 'civic',
    topicKey: 'armistice_accord',
    spriteKey: 'microfiche_card',
    author: 'Institute for Diplomatic Studies',
    date: 'Published 2015 (96 years later)',
    proximity: 'Modern scholars evaluating postwar budget ledgers',
    purpose: 'Assess how effectively the 1919 accord delivered promised aid',
    excerpt:
      '"Audit records reviewed decades later show bridge repairs finished ahead of schedule, though grain deliveries lagged in mountain parishes."',
    blindSpot:
      'Evaluates success mainly through budget figures rather than residents’ stories.',
    lensCue: 'RETROSPECTIVE ANALYSIS — Scholarly review written 96 years later.',
    sortReason:
      'A 2015 scholarly review evaluating the 1919 accord—this is Secondary Analysis.',
  },
];

export function getArtifactById(id: string): ArtifactDef | undefined {
  return ARTIFACTS.find((a) => a.id === id);
}

export function getEraById(id: EraId): EraDef {
  return ERAS.find((e) => e.id === id) ?? ERAS[0];
}
