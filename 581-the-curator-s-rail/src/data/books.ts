import type { BookEntry, GenreConfig, GenreId } from '../types';

export const GENRES: GenreConfig[] = [
  {
    id: 'memoir',
    name: 'Memoir',
    shortName: 'Memoir',
    keyNumber: 1,
    accentHex: 0xa83a4b,
    accentCss: '#a83a4b',
    row: 'top',
    col: 0,
    hallmark: 'First-person lived memories & personal reflection',
  },
  {
    id: 'allegory',
    name: 'Allegory',
    shortName: 'Allegory',
    keyNumber: 2,
    accentHex: 0x6f4b9c,
    accentCss: '#6f4b9c',
    row: 'top',
    col: 1,
    hallmark: 'Symbolic characters & settings standing for deeper truths',
  },
  {
    id: 'satire',
    name: 'Satire',
    shortName: 'Satire',
    keyNumber: 3,
    accentHex: 0xc97b1e,
    accentCss: '#c97b1e',
    row: 'top',
    col: 2,
    hallmark: 'Exaggerated irony & humor critiquing folly',
  },
  {
    id: 'editorial',
    name: 'Editorial',
    shortName: 'Editorial',
    keyNumber: 4,
    accentHex: 0x2c6e58,
    accentCss: '#2c6e58',
    row: 'bottom',
    col: 0,
    hallmark: 'Persuasive civic opinion backed by reasons & calls to action',
  },
  {
    id: 'technical_manual',
    name: 'Technical Manual',
    shortName: 'Tech Manual',
    keyNumber: 5,
    accentHex: 0x355c7d,
    accentCss: '#355c7d',
    row: 'bottom',
    col: 1,
    hallmark: 'Step-by-step instructions, tolerances & safety specs',
  },
  {
    id: 'biography',
    name: 'Biography',
    shortName: 'Biography',
    keyNumber: 6,
    accentHex: 0x9e532b,
    accentCss: '#9e532b',
    row: 'bottom',
    col: 2,
    hallmark: 'Third-person researched account of another person’s life',
  },
];

export const GENRE_MAP: Record<GenreId, GenreConfig> = Object.fromEntries(
  GENRES.map((g) => [g.id, g]),
) as Record<GenreId, GenreConfig>;

export const BOOK_LIBRARY: BookEntry[] = [
  // ======================== MEMOIR ========================
  {
    id: 'mem-1',
    title: 'Salt on the Porch Steps',
    author: 'Clara Holloway',
    genre: 'memoir',
    tier: 1,
    coverKey: 'book_burgundy',
    excerpt:
      'Every July of my childhood, I sat on my grandmother’s creaking porch listening to freight trains rattle past the orchard. Looking back now, I realize those humid evenings taught me how to wait without impatience. My grandfather would hand me a chipped mug of cider and ask what I had noticed that day. Even decades later, the scent of warm cedar still pulls me straight back to that wooden bench.',
    clues: [
      { id: 'c1', phrase: 'my childhood', label: '1st-person memory' },
      { id: 'c2', phrase: 'Looking back now, I realize', label: 'Personal reflection' },
    ],
  },
  {
    id: 'mem-2',
    title: 'Notes from the Practice Room',
    author: 'Devon Alvarez',
    genre: 'memoir',
    tier: 1,
    coverKey: 'book_emerald',
    excerpt:
      'When I first carried my borrowed cello up the school stairwell, the case bumped every concrete step. My fingers ached after twenty minutes, and I nearly quit before October ended. What changed my mind was the afternoon I finally played a clean scale without glancing at the tape marks. That small victory stayed with me long after I left middle school behind.',
    clues: [
      { id: 'c1', phrase: 'When I first carried', label: '1st-person experience' },
      { id: 'c2', phrase: 'stayed with me long after', label: 'Reflective hindsight' },
    ],
  },
  {
    id: 'mem-3',
    title: 'The Bakery Before Dawn',
    author: 'Mina Park',
    genre: 'memoir',
    tier: 2,
    coverKey: 'book_navy',
    excerpt:
      'At four in the morning, the flour dust hung like snow beneath our shop’s yellow lamps. I used to resent waking while the whole neighborhood slept, though I never said so aloud. Watching my father score each sourdough loaf with steady hands slowly reshaped my own sense of craft. Now, whenever I begin a difficult project, I still hear the quiet rhythm of his kneading table.',
    clues: [
      { id: 'c1', phrase: 'I used to resent waking', label: 'Intimate 1st-person voice' },
      { id: 'c2', phrase: 'slowly reshaped my own sense of craft', label: 'Growth & reflection' },
    ],
  },
  {
    id: 'mem-4',
    title: 'Two Winters in the North Wing',
    author: 'Arthur Pendelton',
    genre: 'memoir',
    tier: 2,
    coverKey: 'book_burgundy',
    excerpt:
      'My family moved to the lighthouse station in November, just as the harbor froze solid. For weeks I measured time by the sweep of the beacon across my bedroom ceiling. Isolation felt heavy at twelve years old, yet it also sharpened my curiosity for every passing ship. Today I keep that weathered brass logbook on my desk to remind myself where my writing began.',
    clues: [
      { id: 'c1', phrase: 'My family moved', label: 'Autobiographical event' },
      { id: 'c2', phrase: 'Today I keep that weathered brass logbook', label: 'Present-day reflection' },
    ],
  },
  {
    id: 'mem-5',
    title: 'Drafting Table Memories',
    author: 'Nadia Okafor',
    genre: 'memoir',
    tier: 3,
    coverKey: 'book_emerald',
    blendedNote: 'Mentions technical tools, yet centers on personal memory.',
    excerpt:
      'My mother’s workshop smelled of graphite, pine shavings, and brass calipers lined up to the millimeter. I still remember sneaking onto her tall stool to trace bridge blueprints after supper. Years later, I understood that she wasn’t only measuring steel beams—she was showing me how patience holds a life together. Every sketch I make still begins with the crooked triangle she gave me.',
    clues: [
      { id: 'rh1', phrase: 'brass calipers lined up to the millimeter', label: 'Red Herring (Tech detail)', isRedHerring: true },
      { id: 'c1', phrase: 'I still remember sneaking', label: '1st-person recollection' },
      { id: 'c2', phrase: 'Years later, I understood', label: 'Memoir reflection' },
    ],
  },
  {
    id: 'mem-6',
    title: 'Postcards from the Ferry Dock',
    author: 'Owen Takahashi',
    genre: 'memoir',
    tier: 3,
    coverKey: 'book_navy',
    blendedNote: 'Mentions town debate, yet focuses on personal coming-of-age.',
    excerpt:
      'The town council argued for months over whether the wooden ferry pier should be replaced with steel. To me, that creaking dock was simply where I learned to tie a bowline knot beside my older sister. We spent entire Saturdays dropping crab lines and trading terrible riddles over the tide. Even now, the clang of harbor bells brings back the exact sound of her laugh.',
    clues: [
      { id: 'rh1', phrase: 'The town council argued for months', label: 'Red Herring (Civic tone)', isRedHerring: true },
      { id: 'c1', phrase: 'where I learned to tie a bowline', label: 'Lived personal memory' },
      { id: 'c2', phrase: 'Even now, the clang of harbor bells brings back', label: 'Nostalgic reflection' },
    ],
  },

  // ======================== ALLEGORY ========================
  {
    id: 'all-1',
    title: 'The Valley of Glass Mirrors',
    author: 'Eleanor Vance',
    genre: 'allegory',
    tier: 1,
    coverKey: 'book_navy',
    excerpt:
      'In the Kingdom of Pride, every citizen carried a polished mirror instead of a lantern. When the Great Fog rolled down from the mountain of Doubt, no one could see the road ahead because they only stared at their own reflections. Only a small traveler named Humility set her mirror down and felt for the cobblestones with her boots. One by one, the lost villagers followed the tap of her staff out of the mist.',
    clues: [
      { id: 'c1', phrase: 'Kingdom of Pride', label: 'Symbolic setting' },
      { id: 'c2', phrase: 'a small traveler named Humility', label: 'Personified virtue' },
    ],
  },
  {
    id: 'all-2',
    title: 'The Clockwork Orchard',
    author: 'Bramwell Finch',
    genre: 'allegory',
    tier: 1,
    coverKey: 'book_emerald',
    excerpt:
      'A greedy merchant replaced every living apple tree in the valley with golden clockwork trees that chimed on the hour. At first the townsfolk applauded the glittering leaves, which represented wealth without labor. Yet when winter arrived, the brass branches offered neither fruit nor warmth, and the people grew hungry beneath the shining canopy. In the end, they melted a single golden gear to buy back real seeds.',
    clues: [
      { id: 'c1', phrase: 'which represented wealth without labor', label: 'Explicit moral symbol' },
      { id: 'c2', phrase: 'brass branches offered neither fruit nor warmth', label: 'Extended metaphor' },
    ],
  },
  {
    id: 'all-3',
    title: 'The Bridge of Two Tides',
    author: 'Soren Lindqvist',
    genre: 'allegory',
    tier: 2,
    coverKey: 'book_burgundy',
    excerpt:
      'Two rival villages, Haste and Patience, built separate halves of a bridge across the River of Time. Haste hammered soft pine planks overnight and mocked the slow stonemasons on the opposite bank. When the autumn flood surged, the wooden span splintered into foam while the stone arches stood firm. Across the roaring water, Haste finally asked Patience for the blueprint of enduring craft.',
    clues: [
      { id: 'c1', phrase: 'Two rival villages, Haste and Patience', label: 'Abstract personification' },
      { id: 'c2', phrase: 'across the River of Time', label: 'Allegorical geography' },
    ],
  },
  {
    id: 'all-4',
    title: 'The Weaver of Borrowed Shadows',
    author: 'Tamsin Reid',
    genre: 'allegory',
    tier: 2,
    coverKey: 'book_navy',
    excerpt:
      'Inside the City of Rumor, a shadowy weaver stitched whispers into heavy cloaks that grew darker with each telling. Anyone who wore one forgot the face of their neighbor and saw only monsters in the square. A young lantern-keeper named Candor opened the shutters at noon, and the woven shadows unraveled into harmless thread. The citizens marveled at how easily bright truth undid a loom of fear.',
    clues: [
      { id: 'c1', phrase: 'Inside the City of Rumor', label: 'Symbolic realm' },
      { id: 'c2', phrase: 'bright truth undid a loom of fear', label: 'Moral symbolism' },
    ],
  },
  {
    id: 'all-5',
    title: 'The Chronicle of the Iron Beehives',
    author: 'Gideon Marsh',
    genre: 'allegory',
    tier: 3,
    coverKey: 'book_emerald',
    blendedNote: 'Reads like a historical tale, but represents a deeper moral lesson.',
    excerpt:
      'In the year of the Great Silence, the Queen of the Meadow ordered all bees to build identical iron hives with no windows. Though the metal walls kept out the wind, the colony soon forgot the colors of the wildflowers beyond. Each locked chamber stood for a mind closed to new ideas, growing colder as the seasons passed. Only when a single worker pried open a skylight did the meadow return to bloom.',
    clues: [
      { id: 'rh1', phrase: 'In the year of the Great Silence', label: 'Red Herring (Historical cue)', isRedHerring: true },
      { id: 'c1', phrase: 'stood for a mind closed to new ideas', label: 'Symbolic meaning' },
      { id: 'c2', phrase: 'pried open a skylight did the meadow return to bloom', label: 'Allegorical resolution' },
    ],
  },
  {
    id: 'all-6',
    title: 'The Lanterns of the Dry Harbor',
    author: 'Beatrice Sterling',
    genre: 'allegory',
    tier: 3,
    coverKey: 'book_burgundy',
    blendedNote: 'Includes ship terms, yet the entire voyage is a symbolic parable.',
    excerpt:
      'Captain Envy steered his gilded vessel across a desert of dust, insisting the dunes were an ocean. His crew, named Boast and Grudge, rowed furiously with silver oars that never moved the hull an inch. Nearby, a humble skiff called Goodwill drifted effortlessly down a narrow stream they had been too proud to notice. The dry harbor remains a monument to those who chase illusion instead of water.',
    clues: [
      { id: 'rh1', phrase: 'steered his gilded vessel', label: 'Red Herring (Adventure cue)', isRedHerring: true },
      { id: 'c1', phrase: 'His crew, named Boast and Grudge', label: 'Personified traits' },
      { id: 'c2', phrase: 'a monument to those who chase illusion', label: 'Moral parable' },
    ],
  },

  // ======================== SATIRE ========================
  {
    id: 'sat-1',
    title: 'A Modest Plan to Ban Mondays',
    author: 'Percival Snark',
    genre: 'satire',
    tier: 1,
    coverKey: 'book_burgundy',
    excerpt:
      'After exhaustive research conducted during three afternoon naps, the Committee on Productivity proudly proposes eliminating Monday altogether. Clearly, if we simply rename Monday "Second Sunday," every citizen will leap out of bed whistling opera tunes. Critics worry that Tuesday might become equally unpopular, so we recommend scheduling Tuesday only in leap years. Surely no serious problem in modern life cannot be solved by printing a friendlier calendar.',
    clues: [
      { id: 'c1', phrase: 'conducted during three afternoon naps', label: 'Absurd irony' },
      { id: 'c2', phrase: 'scheduling Tuesday only in leap years', label: 'Exaggerated critique' },
    ],
  },
  {
    id: 'sat-2',
    title: 'The Luxury Umbrella for Indoor Use',
    author: 'Willa Quip',
    genre: 'satire',
    tier: 1,
    coverKey: 'book_navy',
    excerpt:
      'Why settle for a plain ceiling when you can purchase our diamond-stitched Indoor Umbrella for only nine hundred dollars? Fashion experts agree that carrying a velvet canopy from the sofa to the refrigerator signals effortless sophistication. Should a stray crumb fall from the ceiling fan, you will remain triumphantly unbothered while your neighbors look on in envy. After all, nothing proves common sense quite like paying a fortune to solve a problem that does not exist.',
    clues: [
      { id: 'c1', phrase: 'diamond-stitched Indoor Umbrella for only nine hundred dollars', label: 'Ridiculous exaggeration' },
      { id: 'c2', phrase: 'paying a fortune to solve a problem that does not exist', label: 'Mocking consumer folly' },
    ],
  },
  {
    id: 'sat-3',
    title: 'Minutes of the Committee on Committees',
    author: 'Barnaby Quibble',
    genre: 'satire',
    tier: 2,
    coverKey: 'book_emerald',
    excerpt:
      'To address the alarming delay in repairing one loose park bench, Town Hall has heroically formed seven new subcommittees. The first panel will spend six months debating whether the bench is technically "wobbly" or merely "enthusiastically tilted." Meanwhile, three consultants have been hired to design a commemorative plaque honoring the future tightening of the bolt. Progress, as any seasoned bureaucrat knows, is best measured in binders rather than screwdrivers.',
    clues: [
      { id: 'c1', phrase: 'heroically formed seven new subcommittees', label: 'Ironic praise' },
      { id: 'c2', phrase: 'best measured in binders rather than screwdrivers', label: 'Witty social critique' },
    ],
  },
  {
    id: 'sat-4',
    title: 'Guide to Looking Busy at All Costs',
    author: 'Felix Droll',
    genre: 'satire',
    tier: 2,
    coverKey: 'book_burgundy',
    excerpt:
      'In our tireless age, actually finishing a task is far less impressive than sighing loudly while carrying a thick clipboard. Walk briskly down every hallway as though rescuing a priceless painting, even if you are merely heading for a muffin. Whenever someone asks how your project is going, frown thoughtfully and murmur "synergy" until they back away. True mastery lies in turning five minutes of work into an epic three-hour performance.',
    clues: [
      { id: 'c1', phrase: 'even if you are merely heading for a muffin', label: 'Comic deflation' },
      { id: 'c2', phrase: 'turning five minutes of work into an epic three-hour performance', label: 'Satirical exaggeration' },
    ],
  },
  {
    id: 'sat-5',
    title: 'Step-by-Step Care for Your Pet Rock Pro',
    author: 'Clarissa Wry',
    genre: 'satire',
    tier: 3,
    coverKey: 'book_navy',
    blendedNote: 'Mimics a technical manual format, but mocks absurd gadget trends!',
    excerpt:
      'Step 1: Connect your Smart Granite Companion to Wi-Fi so it can send hourly alerts confirming it is still a rock. Step 2: Subscribe to the Platinum Pebble Plan to unlock advanced features such as "sitting quietly on a shelf." If the device fails to bark or fetch, do not panic—simply upgrade to the Titanium Boulder Edition for twice the price. Modern innovation truly shines when it charges monthly fees for geology.',
    clues: [
      { id: 'rh1', phrase: 'Step 1: Connect your Smart Granite Companion', label: 'Red Herring (Manual format)', isRedHerring: true },
      { id: 'c1', phrase: 'send hourly alerts confirming it is still a rock', label: 'Absurd parody' },
      { id: 'c2', phrase: 'charges monthly fees for geology', label: 'Satirical punchline' },
    ],
  },
  {
    id: 'sat-6',
    title: 'Why Homework Should Be Assigned to Pets',
    author: 'Hector Irony',
    genre: 'satire',
    tier: 3,
    coverKey: 'book_emerald',
    blendedNote: 'Uses persuasive editorial framing to make an absurd joke.',
    excerpt:
      'Our community must immediately pass a bylaw requiring household golden retrievers to complete middle-school algebra worksheets. Dogs lounge on sunny rugs for fourteen hours a day while students toil over fractions, a glaring injustice no fair society can ignore. Critics claim a beagle cannot hold a pencil, yet we have never once tested their graphing skills with peanut-butter ink. Clearly, equal academic responsibility for every paw is the only sensible path forward.',
    clues: [
      { id: 'rh1', phrase: 'Our community must immediately pass a bylaw', label: 'Red Herring (Editorial tone)', isRedHerring: true },
      { id: 'c1', phrase: 'golden retrievers to complete middle-school algebra', label: 'Absurd proposal' },
      { id: 'c2', phrase: 'tested their graphing skills with peanut-butter ink', label: 'Comedic exaggeration' },
    ],
  },

  // ======================== EDITORIAL ========================
  {
    id: 'ed-1',
    title: 'Keep the Neighborhood Library Open Late',
    author: 'The Oakridge Chronicle Board',
    genre: 'editorial',
    tier: 1,
    coverKey: 'book_emerald',
    excerpt:
      'Closing our branch library at five o’clock cuts off working families and students just when they need quiet study space most. Surveys from neighboring towns show that extending evening hours by just two hours boosts youth reading programs by thirty percent. While utility costs are a fair concern, modest volunteer staffing can easily keep budgets balanced. The city council should vote yes this Thursday to keep the reading lamps shining until eight.',
    clues: [
      { id: 'c1', phrase: 'Surveys from neighboring towns show', label: 'Supporting evidence' },
      { id: 'c2', phrase: 'The city council should vote yes', label: 'Civic call to action' },
    ],
  },
  {
    id: 'ed-2',
    title: 'Shade Trees Belong on Every Schoolyard',
    author: 'Elena Morales, Opinion Desk',
    genre: 'editorial',
    tier: 1,
    coverKey: 'book_burgundy',
    excerpt:
      'Too many local playgrounds remain wide slabs of dark asphalt that radiate sweltering heat each spring. Planting native oaks and maples along recess borders lowers surface temperatures and gives students healthier places to gather. Some argue trees require pruning budgets, yet the long-term savings in cooling nearby classrooms far outweigh maintenance costs. Our school board must prioritize green canopies in next year’s facilities plan.',
    clues: [
      { id: 'c1', phrase: 'Some argue trees require pruning budgets, yet', label: 'Counterargument rebuttal' },
      { id: 'c2', phrase: 'Our school board must prioritize', label: 'Persuasive claim' },
    ],
  },
  {
    id: 'ed-3',
    title: 'Safer Crosswalks Before Faster Roads',
    author: 'Marcus Vance, Civic Column',
    genre: 'editorial',
    tier: 2,
    coverKey: 'book_navy',
    excerpt:
      'Widening Elm Avenue to shave ninety seconds off commuter traffic is a shortsighted trade if it endangers children walking to school. Raised crosswalks and timed pedestrian signals have cut intersection accidents in half across comparable districts. Convenience for drivers should never outrank basic safety for cyclists and families on foot. Residents ought to attend Tuesday’s planning hearing and demand pedestrian-first streets.',
    clues: [
      { id: 'c1', phrase: 'is a shortsighted trade if it endangers', label: 'Value judgment stance' },
      { id: 'c2', phrase: 'Residents ought to attend Tuesday’s planning hearing', label: 'Call to civic action' },
    ],
  },
  {
    id: 'ed-4',
    title: 'Why Repair Cafes Deserve Public Grants',
    author: 'Priya Nair, Guest Columnist',
    genre: 'editorial',
    tier: 2,
    coverKey: 'book_emerald',
    excerpt:
      'Every month, tons of fixable toasters, bicycles, and lamps end up in landfills simply because replacement feels easier than repair. Community repair cafes pair skilled volunteers with neighbors, teaching practical troubleshooting while cutting municipal waste. Critics worry these workshops compete with retail stores, but most repaired items are older models no longer sold. Funding one tool library per district is a smart, sustainable investment for our city.',
    clues: [
      { id: 'c1', phrase: 'Critics worry these workshops compete', label: 'Addresses opposing view' },
      { id: 'c2', phrase: 'is a smart, sustainable investment for our city', label: 'Editorial thesis' },
    ],
  },
  {
    id: 'ed-5',
    title: 'Restore the Riverfront Trail',
    author: 'Samuel Cho, Opinion',
    genre: 'editorial',
    tier: 3,
    coverKey: 'book_burgundy',
    blendedNote: 'Opens with a personal memory, then pivots into a public policy argument.',
    excerpt:
      'I still remember riding my bicycle along the old cedar boardwalk beside the river before the storm washed it out. Today, however, that broken footpath represents a missed economic and health opportunity for the entire county. Restoring the trail with permeable stone would connect three neighborhoods to downtown shops without adding a single car to Main Street. Commissioners should approve the trail grant immediately so every family can reclaim the waterfront.',
    clues: [
      { id: 'rh1', phrase: 'I still remember riding my bicycle', label: 'Red Herring (Memoir hook)', isRedHerring: true },
      { id: 'c1', phrase: 'a missed economic and health opportunity', label: 'Civic argument' },
      { id: 'c2', phrase: 'Commissioners should approve the trail grant immediately', label: 'Editorial call to action' },
    ],
  },
  {
    id: 'ed-6',
    title: 'Keep Music Classes in the Core Schedule',
    author: 'The Harbor Gazette Editorial',
    genre: 'editorial',
    tier: 3,
    coverKey: 'book_navy',
    blendedNote: 'Cites a famous composer’s life, yet argues for a school policy change.',
    excerpt:
      'History reminds us that composer Clara Schumann began practicing at five years old and performed across Europe by her teens. While not every student will tour concert halls, cutting middle-school band to add extra test-prep blocks is a serious mistake. Studies consistently link ensemble music training with stronger focus, teamwork, and math fluency. District leaders should protect arts funding rather than treating music as an optional luxury.',
    clues: [
      { id: 'rh1', phrase: 'composer Clara Schumann began practicing at five', label: 'Red Herring (Bio fact)', isRedHerring: true },
      { id: 'c1', phrase: 'is a serious mistake', label: 'Opinion thesis' },
      { id: 'c2', phrase: 'District leaders should protect arts funding', label: 'Policy recommendation' },
    ],
  },

  // ======================== TECHNICAL MANUAL ========================
  {
    id: 'tech-1',
    title: 'Model 4B Espresso Valve Servicing',
    author: 'Brassworks Engineering Dept.',
    genre: 'technical_manual',
    tier: 1,
    coverKey: 'book_navy',
    excerpt:
      'CAUTION: Disconnect the main power cord and verify boiler pressure reads 0.0 bar before removing the top housing. Step 1: Loosen the four M4 hex bolts counterclockwise using a 3 mm Allen wrench. Step 2: Inspect the silicone gasket for cracks exceeding 0.5 mm and replace if worn. Reassemble the flange to a torque specification of 4.2 N·m before restoring power.',
    clues: [
      { id: 'c1', phrase: 'CAUTION: Disconnect the main power cord', label: 'Safety protocol' },
      { id: 'c2', phrase: 'torque specification of 4.2 N·m', label: 'Precise technical spec' },
    ],
  },
  {
    id: 'tech-2',
    title: 'Brass Sorting Conveyor Maintenance Guide',
    author: 'Railcraft Industrial Systems',
    genre: 'technical_manual',
    tier: 1,
    coverKey: 'book_emerald',
    excerpt:
      'Operate the conveyor belt only within an ambient temperature range of 10°C to 35°C. To adjust belt tension, turn the rear brass alignment screw in quarter-turn increments until belt deflection measures 6 mm at mid-span. Apply two drops of synthetic light machine oil to each roller bearing every 250 operating hours. If the drive motor stalls, inspect Fuse F2 (5A slow-blow) inside the lower control panel.',
    clues: [
      { id: 'c1', phrase: 'turn the rear brass alignment screw in quarter-turn increments', label: 'Procedural instruction' },
      { id: 'c2', phrase: 'Fuse F2 (5A slow-blow)', label: 'Component specification' },
    ],
  },
  {
    id: 'tech-3',
    title: 'Solar Weather Station Calibration v2.4',
    author: 'AeroMetric Instruments',
    genre: 'technical_manual',
    tier: 2,
    coverKey: 'book_burgundy',
    excerpt:
      'Mount the anemometer mast vertically using the included spirit level so tilt error remains below 1.5 degrees. Connect the shielded RJ-11 sensor cable to Port B until the retention clip clicks securely. Press and hold the CAL button for 3 seconds to zero the barometric pressure sensor against local sea-level data. Refer to Appendix C for troubleshooting Error Codes E01 through E09.',
    clues: [
      { id: 'c1', phrase: 'tilt error remains below 1.5 degrees', label: 'Tolerance spec' },
      { id: 'c2', phrase: 'troubleshooting Error Codes E01 through E09', label: 'Diagnostic reference' },
    ],
  },
  {
    id: 'tech-4',
    title: 'Hydraulic Bookbinding Press Operations',
    author: 'Folio Press Machinery',
    genre: 'technical_manual',
    tier: 2,
    coverKey: 'book_navy',
    excerpt:
      'Verify that the platen surface is free of dried adhesive and metal staples prior to loading signatures. Center the book block within the alignment guides so clamping force distributes evenly across the spine. Pump the lever steadily until the pressure gauge enters the green zone (12–15 PSI); never exceed 18 PSI. Open the brass release valve slowly counterclockwise to retract the ram safely.',
    clues: [
      { id: 'c1', phrase: 'pressure gauge enters the green zone (12–15 PSI)', label: 'Operating range' },
      { id: 'c2', phrase: 'Open the brass release valve slowly counterclockwise', label: 'Step-by-step operation' },
    ],
  },
  {
    id: 'tech-5',
    title: 'Vintage Gramophone Spring Replacement',
    author: 'Acoustica Repair Archive',
    genre: 'technical_manual',
    tier: 3,
    coverKey: 'book_emerald',
    blendedNote: 'Mentions vintage history, but gives strict repair procedures & safety specs.',
    excerpt:
      'Though brass-horn gramophones delighted parlors over a century ago, their coiled mainsprings store hazardous mechanical energy. WARNING: Wear leather gloves and eye protection before opening the steel spring barrel. Release all tension by allowing the turntable to spin freely until completely stopped, then unscrew the three slotted retaining pins. Pack the replacement 19 mm steel spring with graphite grease before sealing the barrel lid.',
    clues: [
      { id: 'rh1', phrase: 'delighted parlors over a century ago', label: 'Red Herring (Historical hook)', isRedHerring: true },
      { id: 'c1', phrase: 'WARNING: Wear leather gloves and eye protection', label: 'Safety warning' },
      { id: 'c2', phrase: 'replacement 19 mm steel spring with graphite grease', label: 'Technical repair spec' },
    ],
  },
  {
    id: 'tech-6',
    title: 'Observatory Refractor Lens Alignment',
    author: 'OptiCore Manuals',
    genre: 'technical_manual',
    tier: 3,
    coverKey: 'book_burgundy',
    blendedNote: 'Uses poetic stargazing phrasing in sentence 1, then strict calibration steps.',
    excerpt:
      'Clear autumn skies invite astronomers to peer deep into distant star clusters, provided the optics are properly collimated. Step 1: Insert the 1.25-inch laser collimator into the focuser drawtube and tighten the thumbscrew lightly. Step 2: Adjust the three push-pull cell screws in 1/8-turn increments until the return beam centers on the target reticle. Clean exterior glass only with 70% isopropyl solution and lint-free lens tissue.',
    clues: [
      { id: 'rh1', phrase: 'peer deep into distant star clusters', label: 'Red Herring (Poetic opener)', isRedHerring: true },
      { id: 'c1', phrase: 'Step 1: Insert the 1.25-inch laser collimator', label: 'Numbered procedure' },
      { id: 'c2', phrase: 'in 1/8-turn increments until the return beam centers', label: 'Calibration spec' },
    ],
  },

  // ======================== BIOGRAPHY ========================
  {
    id: 'bio-1',
    title: 'Charting the Deep: The Life of Dr. Mae Lin',
    author: 'Jonathan Brooks',
    genre: 'biography',
    tier: 1,
    coverKey: 'book_navy',
    excerpt:
      'Born in a coastal fishing village in 1948, Mae Lin spent her youth sketching tide-pool creatures in borrowed notebooks. After earning her doctorate in oceanography at age twenty-six, she designed the first lightweight sonar buoy for reef mapping. Colleagues recalled her calm resolve during the stormy 1982 Pacific expedition that doubled known coral habitats. By the time she retired, her charts had guided three generations of marine biologists.',
    clues: [
      { id: 'c1', phrase: 'Born in a coastal fishing village in 1948', label: 'Biographical timeline' },
      { id: 'c2', phrase: 'Colleagues recalled her calm resolve', label: '3rd-person researched account' },
    ],
  },
  {
    id: 'bio-2',
    title: 'The Bridge Builder of Cedar Falls',
    author: 'Hannah Lindholm',
    genre: 'biography',
    tier: 1,
    coverKey: 'book_burgundy',
    excerpt:
      'When civil engineer Tomas Delgado arrived in Cedar Falls in 1912, spring floods routinely washed away the town’s timber crossings. Drawing on years of apprenticeship in railway yards, he drafted a cantilevered stone-and-steel span that skeptics called impossible. Newspapers from 1915 documented crowds cheering as the first locomotive rolled safely across his completed bridge. His notebooks remain preserved today in the state engineering museum.',
    clues: [
      { id: 'c1', phrase: 'arrived in Cedar Falls in 1912', label: '3rd-person life milestone' },
      { id: 'c2', phrase: 'Newspapers from 1915 documented', label: 'Archival source evidence' },
    ],
  },
  {
    id: 'bio-3',
    title: 'Seeds Across the Prairie: Ruth K. Vance',
    author: 'David Osei',
    genre: 'biography',
    tier: 2,
    coverKey: 'book_emerald',
    excerpt:
      'Botanist Ruth K. Vance began her career cataloging wild grasses from the back of a dusty mail wagon in 1931. Over four decades, she collected more than twelve thousand pressed specimens and corresponded with universities on three continents. Historians credit her drought-resistant seed archive with saving dozens of regional farms during the dry years of the 1950s. Her lifelong dedication earned her the National Botanical Medal in 1974.',
    clues: [
      { id: 'c1', phrase: 'Over four decades, she collected', label: '3rd-person career arc' },
      { id: 'c2', phrase: 'Historians credit her drought-resistant seed archive', label: 'External historical perspective' },
    ],
  },
  {
    id: 'bio-4',
    title: 'Ink and Courage: Printer Elias Thorne',
    author: 'Miriam K. Sato',
    genre: 'biography',
    tier: 2,
    coverKey: 'book_navy',
    excerpt:
      'Elias Thorne learned to set lead type at fourteen, sweeping the floor of a crowded Boston print shop before sunrise. In 1869, he founded an independent weekly paper dedicated to reporting factory safety conditions and public school budgets. Letters archived by his family reveal that he often worked through the night to verify every statistic before going to press. Readers across New England remembered him as a tireless voice for accuracy.',
    clues: [
      { id: 'c1', phrase: 'Elias Thorne learned to set lead type at fourteen', label: 'Subject’s early life' },
      { id: 'c2', phrase: 'Letters archived by his family reveal', label: 'Researched primary sources' },
    ],
  },
  {
    id: 'bio-5',
    title: 'Wings Over the Ridge: Aviator Nora Bell',
    author: 'Caleb Mercer',
    genre: 'biography',
    tier: 3,
    coverKey: 'book_burgundy',
    blendedNote: 'Quotes a first-person diary line, but the narrator is a third-person biographer.',
    excerpt:
      '"I knew the wind would lift me if I trusted the rudder," pioneer aviator Nora Bell wrote in her 1929 flight journal. Born in rural Kansas, she repaired farm tractors to fund her first flying lessons at nineteen. Biographers note that her solo winter mail route across the Rockies set an endurance record that stood for eleven years. Even after grounding her biplane in 1945, she mentored over eighty young pilots.',
    clues: [
      { id: 'rh1', phrase: '"I knew the wind would lift me if I trusted the rudder,"', label: 'Red Herring (Quoted 1st-person)', isRedHerring: true },
      { id: 'c1', phrase: 'Born in rural Kansas, she repaired farm tractors', label: '3rd-person biography' },
      { id: 'c2', phrase: 'Biographers note that her solo winter mail route', label: 'Researched life record' },
    ],
  },
  {
    id: 'bio-6',
    title: 'The Clockmaker’s Daughter: Sofia Conti',
    author: 'Rachel Whitman',
    genre: 'biography',
    tier: 3,
    coverKey: 'book_emerald',
    blendedNote: 'Mentions precision gears, yet tells the researched life story of an inventor.',
    excerpt:
      'Sofia Conti grew up surrounded by brass escapements and 2 mm balance wheels in her father’s Milan repair shop. In 1904, she patented a self-lubricating marine chronometer that resisted salt air on long ocean voyages. Patent office records show she defended her designs in court twice before opening her own workshop employing twenty apprentices. Her inventions transformed navigation accuracy throughout the early twentieth century.',
    clues: [
      { id: 'rh1', phrase: 'brass escapements and 2 mm balance wheels', label: 'Red Herring (Tech detail)', isRedHerring: true },
      { id: 'c1', phrase: 'In 1904, she patented a self-lubricating marine chronometer', label: 'Biographical achievement' },
      { id: 'c2', phrase: 'Patent office records show she defended her designs', label: 'Historical documentation' },
    ],
  },
];

export function pickBookForWave(wave: number, recentIds: string[]): BookEntry {
  const maxTier = wave <= 1 ? 1 : wave === 2 ? 2 : 3;
  let pool = BOOK_LIBRARY.filter((b) => b.tier <= maxTier && !recentIds.includes(b.id));
  if (pool.length === 0) {
    pool = BOOK_LIBRARY.filter((b) => b.tier <= maxTier);
  }
  // In wave 3+, bias slightly toward tier 2 and 3 so blended red-herring excerpts appear often
  if (wave >= 3) {
    const weighted: BookEntry[] = [];
    for (const b of pool) {
      const weight = b.tier === 3 ? 3 : b.tier === 2 ? 2 : 1;
      for (let i = 0; i < weight; i++) weighted.push(b);
    }
    return weighted[Math.floor(Math.random() * weighted.length)];
  }
  return pool[Math.floor(Math.random() * pool.length)];
}
