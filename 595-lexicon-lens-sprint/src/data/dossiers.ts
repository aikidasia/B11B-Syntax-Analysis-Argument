import { DossierTask, LensConfig, LensMode } from '../types';

export const LENS_CONFIGS: Record<LensMode, LensConfig> = {
  skim: {
    id: 'skim',
    label: 'SKIM',
    shortLabel: 'Wide / Gist',
    keyHint: '1',
    tagline: 'Headings & Topic Sentences',
    drainMultiplier: 0.75,
    drainLabel: '0.75× CLOCK',
    accentHex: '#38bdf8',
  },
  scan: {
    id: 'scan',
    label: 'SCAN',
    shortLabel: 'Target / Specifics',
    keyHint: '2',
    tagline: 'Dates, Names & Figures',
    drainMultiplier: 1.0,
    drainLabel: '1.0× CLOCK',
    accentHex: '#f59e0b',
  },
  close: {
    id: 'close',
    label: 'CLOSE READ',
    shortLabel: 'Macro / Nuance',
    keyHint: '3',
    tagline: 'Qualifiers, Tone & Irony',
    drainMultiplier: 2.1,
    drainLabel: '2.1× DRAIN',
    accentHex: '#34d399',
  },
};

export const DOSSIERS: DossierTask[] = [
  // 1. SKIM — Big-picture gist
  {
    id: 'harbor-charter',
    archiveCode: 'ARC-1742-A',
    sector: 'SECTOR I · CIVIC ARCHIVES',
    title: 'The Third Pier Charter of Port Verdan',
    subtitle: 'Municipal Trade Ledger & Guild Commentary',
    optimalLens: 'skim',
    timeLimit: 16,
    question: 'What is the central argument of this historical essay?',
    options: [
      'Expanding the harbor piers solved congestion only after the city reformed how unloading fees were shared.',
      'Storm damage in 1742 forced Port Verdan to abandon maritime trade in favor of overland caravans.',
      'Local shipwrights protested the charter because timber imports exceeded 900 tons per season.',
      'The Harbor Master secretly owned all three stone warehouses along the eastern quay.',
    ],
    correctIndex: 0,
    evidenceCue: 'Headings + Topic Sentences: Building new stone piers failed until the 1742 fee-sharing charter cleared dockside delays.',
    tacticalNote: 'SKIM highlights headings and opening topic sentences while dimming dense tonnage figures—ideal for main-idea gist.',
    paragraphs: [
      {
        heading: 'I. Limits of Physical Expansion',
        topic: 'Constructing two longer granite piers in the 1730s failed to relieve Port Verdan’s notorious shipping bottlenecks.',
        body: 'Between [[scan:1731]] and [[scan:1738]], city masons laid [[scan:4,200]] dressed blocks along [[scan:East Basin]], extending berths by [[scan:180 paces]]. Merchants celebrated the extra moorings, [[qual:yet]] cargo brigs still waited six days at anchor while cranes stood idle behind tangled customs ledgers and rival wharfingers argued over ballast permits.',
      },
      {
        heading: 'II. The Fee-Sharing Turning Point',
        topic: 'True efficiency arrived only when the Charter of 1742 unified dockyard tariffs and paid porters by completed turnaround.',
        body: 'Drafted by Magistrate [[scan:Clara Holt]] on [[scan:October 14, 1742]], the compact replaced [[scan:eleven]] overlapping pier tolls with a single harbor assessment. Within [[scan:nine months]], average unloading times fell from [[scan:118 hours]] to [[scan:29 hours]], proving that administrative reform—[[qual:not]] stonework alone—unlocked the port’s prosperity.',
      },
    ],
  },

  // 2. SCAN — Rapid date / specific fact extraction
  {
    id: 'meridian-clock',
    archiveCode: 'ARC-1819-C',
    sector: 'SECTOR I · CIVIC ARCHIVES',
    title: 'The Brass Meridian Clock of Belltower Square',
    subtitle: 'Observatory Inspection Minutes',
    optimalLens: 'scan',
    timeLimit: 12,
    question: 'In what year was the clock’s mercury-compensated pendulum installed?',
    options: [
      '1804',
      '1819',
      '1827',
      '1833',
    ],
    correctIndex: 2,
    evidenceCue: 'Target Scan: "...installed a mercury-compensated pendulum in [1827]..."',
    tacticalNote: 'SCAN snaps directly to dates and numbers in seconds; Close Read drains this tight 12-second clock far too rapidly.',
    paragraphs: [
      {
        heading: 'I. Early Synchronization Trials',
        topic: 'Civic timekeeping in Northbridge originally relied on a single iron turret clock exposed to winter frosts.',
        body: 'Commissioned in [[scan:1804]] by the [[scan:Northbridge Watch Council]], the original gear train drifted by nearly [[scan:four minutes]] each week. When Master Horologist [[scan:Gideon Marsh]] surveyed the belfry in [[scan:1819]], he cataloged [[scan:34]] worn pinion teeth and drafted a blueprint for a temperature-stable escapement.',
      },
      {
        heading: 'II. Calibration & Public Adoption',
        topic: 'Subsequent upgrades turned the square’s dial into the standard reference for regional stagecoaches.',
        body: 'After funding stalled during the [[scan:1822]] grain shortage, workshop apprentices finally installed a mercury-compensated pendulum in [[scan:1827]], cutting seasonal drift to [[scan:3.5 seconds]] per month. By [[scan:1833]], [[scan:fourteen]] neighboring post towns set their dispatch horns to Belltower Square.',
      },
    ],
  },

  // 3. CLOSE READ — Crucial qualifier word flips meaning
  {
    id: 'salt-road-relay',
    archiveCode: 'ARC-1688-F',
    sector: 'SECTOR I · CIVIC ARCHIVES',
    title: 'Dispatch Riders of the Salt-Road Relay',
    subtitle: 'Inspector-General’s Field Report',
    optimalLens: 'close',
    timeLimit: 24,
    question: 'According to the report, how effective were the new iron-shod relay carts along the high pass?',
    options: [
      'They consistently outperformed pack mules in every season, including winter blizzards.',
      'They rarely completed the steep pass without unloading half their satchels onto pack mules.',
      'They were banned by the Guild of Wayfarers after a single bridge collapsed in 1688.',
      'They doubled the speed of dispatches once the eastern tollgate was widened.',
    ],
    correctIndex: 1,
    evidenceCue: 'Qualifier Word: "...iron-shod carts [rarely] cleared the switchbacks without transferring half their leather satchels back onto pack mules."',
    tacticalNote: 'CLOSE READ reveals the buried qualifier "rarely" that reverses the glowing opening praise; SKIM blurs that exact sentence.',
    paragraphs: [
      {
        heading: 'I. The Commissioner’s Showcase',
        topic: 'On flat valley cobbles, the brightly painted iron-shod relay carts drew enthusiastic applause from treasury officials.',
        body: 'Ordered in [[scan:1688]] from the [[scan:Kestrel Foundry]] at a cost of [[scan:640 silver crowns]], the [[scan:twelve]] spring-mounted carriages gleamed during the summer parade through [[scan:Oakhaven]]. Pamphlets boasted that wheeled couriers would soon retire every highland mule team along the [[scan:210-mile]] salt corridor.',
      },
      {
        heading: 'II. Field Reality on the Switchbacks',
        topic: 'Station logs from the upper ridge tell a markedly less triumphant story about mountain operations.',
        body: 'Once autumn sleet glazed the [[scan:Slate Ridge]] grades, the heavy iron-shod carts [[qual:rarely]] cleared the switchbacks without transferring half their leather satchels back onto pack mules. Waystation keepers noted—[[qual:ironically]]—that the boasted "mule-replacing" carriages required two extra teams of mules just to haul their empty frames downhill.',
      },
    ],
  },

  // 4. SCAN — Proper noun / figure extraction under tight clock
  {
    id: 'canal-lock-system',
    archiveCode: 'ARC-1788-M',
    sector: 'SECTOR II · MARITIME & ENGINEERING',
    title: 'The Northern Canal Lock Staircase',
    subtitle: 'Chief Surveyor’s Construction Dossier',
    optimalLens: 'scan',
    timeLimit: 11,
    question: 'Which engineer designed the counterweighted sluice valves at Ashmere Rise?',
    options: [
      'Alden Pike',
      'Miriam Vance',
      'Tomas Lind',
      'Corin Bell',
    ],
    correctIndex: 1,
    evidenceCue: 'Target Scan: "...counterweighted sluice valves engineered by [Miriam Vance]..."',
    tacticalNote: 'SCAN illuminates every proper noun in glowing amber brackets so you can isolate Miriam Vance before the 11-second timer expires.',
    paragraphs: [
      {
        heading: 'I. Surveying the Ridge',
        topic: 'Lifting grain barges over Ashmere Rise required five stepped basins carved directly into limestone.',
        body: 'In [[scan:1785]], Parliamentary Commissioner [[scan:Alden Pike]] rejected two tunnel proposals drafted by [[scan:Tomas Lind]] as too costly. Excavation began under foreman [[scan:Corin Bell]] with [[scan:380]] laborers working in alternating lantern shifts along the [[scan:Ashmere Rise]] cut.',
      },
      {
        heading: 'II. Hydraulic Valves & Opening Day',
        topic: 'Rapid chamber filling depended on low-friction iron gates that a single lockkeeper could crank.',
        body: 'Water transfer sped up dramatically thanks to counterweighted sluice valves engineered by [[scan:Miriam Vance]] in [[scan:1788]], which flooded each [[scan:74-foot]] basin in [[scan:six minutes]]. The inaugural wheat barge cleared all [[scan:five]] chambers on [[scan:June 3, 1789]].',
      },
    ],
  },

  // 5. CLOSE READ — Subtle irony & tone detection
  {
    id: 'signal-tower-telegraph',
    archiveCode: 'ARC-1794-S',
    sector: 'SECTOR II · MARITIME & ENGINEERING',
    title: 'Shutter Towers of the Coastal Signal Line',
    subtitle: 'Admiralty Clerk’s Marginalia',
    optimalLens: 'close',
    timeLimit: 25,
    question: 'What is the author’s attitude toward the committee’s "economical" decision to omit oiled-glass shutters?',
    options: [
      'Admiring—the author praises the committee for saving 1,400 florins during wartime.',
      'Skeptical and ironic—the author hints that the cheap shortcut crippled the towers whenever mist rolled in.',
      'Indifferent—the author believes coastal fog had no measurable impact on semaphore visibility.',
      'Enthusiastic—the author recommends adopting unpainted pine louvers on every inland hill.',
    ],
    correctIndex: 1,
    evidenceCue: 'Nuance & Irony: "[Supposedly] an economical triumph... [except] that coastal mist blinded the unglazed frames nearly half the year."',
    tacticalNote: 'CLOSE READ catches the ironic qualifiers "supposedly" and "except", exposing the clerk’s sharp criticism beneath polite language.',
    paragraphs: [
      {
        heading: 'I. Rapid Relay Along the Cliffs',
        topic: 'On cloudless afternoons, the chain of hilltop semaphore towers flashed fleet orders eighty miles in twelve minutes.',
        body: 'Built between [[scan:1792]] and [[scan:1794]], the [[scan:eighteen]] timber stations used six hinged wooden louvers read through brass spyglasses. In dry July air, operators along [[scan:Cape Harrow]] transmitted [[scan:42]] coded dispatches before a courier horse could saddle.',
      },
      {
        heading: 'II. The Cost of "Economy"',
        topic: 'Budget revisions from the Treasury Board reshaped the final fittings of every coastal station.',
        body: 'Dropping the oiled-glass lantern shutters was [[qual:supposedly]] an "economical triumph" that shaved [[scan:1,400 florins]] off the ledger—[[qual:except]] that coastal mist blinded the unglazed frames [[qual:nearly]] half the year. The admiralty thus saved a modest sum on glass while paying [[scan:three times]] as much to hire emergency dispatch sloops every autumn.',
      },
    ],
  },

  // 6. SKIM — Big-picture synthesis across 3 sections
  {
    id: 'glasshouse-archive',
    archiveCode: 'ARC-1864-B',
    sector: 'SECTOR II · MARITIME & ENGINEERING',
    title: 'The Glasshouse Botanical Archive',
    subtitle: 'Curatorial Retrospective',
    optimalLens: 'skim',
    timeLimit: 15,
    question: 'How is this essay organized to present its main idea?',
    options: [
      'It contrasts early decorative glasshouses with the archive’s later shift toward preserving medicinal and crop specimens.',
      'It gives a chronological biography of a single head gardener from childhood to retirement.',
      'It argues that iron-framed conservatories should be dismantled to recover coal fuel.',
      'It lists every orchid species cataloged between 1864 and 1871 in alphabetical order.',
    ],
    correctIndex: 0,
    evidenceCue: 'Structure via SKIM: Section I (ornamental curiosity) → Section II (shift to hardy medicinal & crop preservation).',
    tacticalNote: 'SKIM lets you read all headings and topic sentences in 4 seconds to map the essay’s contrast structure without getting bogged down in details.',
    paragraphs: [
      {
        heading: 'I. Pavilions of Ornamental Rarity',
        topic: 'When the Royal Glasshouse first opened in 1848, patrons treated it largely as a fashionable salon for exotic blooms.',
        body: 'Coal-fired boilers maintained [[scan:78 degrees]] beneath [[scan:3,600]] curved panes so aristocrats from [[scan:Valecrest]] could stroll past towering ferns and crimson orchids. Curators tracked visitor ticket counts more closely than seed viability, [[qual:merely]] pressing spare petals into velvet souvenir albums.',
      },
      {
        heading: 'II. Pivot to Agricultural Preservation',
        topic: 'Following the blight winters of the 1860s, directors transformed the conservatory into a living seed bank for resilient crops and medicinal herbs.',
        body: 'Under botanist [[scan:Dr. Helena Orlov]], the [[scan:1864]] charter dedicated [[scan:seventy percent]] of heated benches to frost-tolerant barley strains, quinine bark saplings, and blight-resistant tubers. Free packets distributed to [[scan:240]] provincial farms turned an elite showpiece into a public lifeline.',
      },
    ],
  },

  // 7. SCAN — Fast numerical comparison
  {
    id: 'silver-press-almanac',
    archiveCode: 'ARC-1695-P',
    sector: 'SECTOR III · GUILD & SCIENTIFIC CHRONICLES',
    title: 'The Silver-Press Almanac of 1695',
    subtitle: 'Printshop Ledger & Circulation Audit',
    optimalLens: 'scan',
    timeLimit: 11,
    question: 'How many copies of the revised tide-table edition were printed in the winter run?',
    options: [
      '1,250 copies',
      '3,800 copies',
      '6,400 copies',
      '9,100 copies',
    ],
    correctIndex: 2,
    evidenceCue: 'Target Scan: "...winter run of [6,400] stitched copies of the revised tide-table edition..."',
    tacticalNote: 'SCAN spotlights all four numbers cleanly so you can match "winter run / revised tide-table" immediately under the 11-second clock.',
    paragraphs: [
      {
        heading: 'I. Foundry Type & Paper Supply',
        topic: 'High-volume almanac printing depended on durable alloy type and steady rag-paper shipments.',
        body: 'In [[scan:1693]], [[scan:Bramwell Press]] issued an initial autumn batch of [[scan:1,250]] pocket calendars using soft lead letters that blurred after [[scan:two weeks]]. After importing tin-hardened matrices from [[scan:Lindenburg]], foreman [[scan:Soren Vale]] expanded the spring broadsheet output to [[scan:3,800]] sheets.',
      },
      {
        heading: 'II. The 1695 Winter Surge',
        topic: 'Mariners’ demand for corrected lunar tables drove the workshop’s largest press run of the decade.',
        body: 'Working two oak screw presses around the clock in [[scan:January 1695]], journeymen completed a winter run of [[scan:6,400]] stitched copies of the revised tide-table edition, outpacing the rival [[scan:Mercer Guild]]’s annual total of [[scan:9,100]] mixed pamphlets.',
      },
    ],
  },

  // 8. CLOSE READ — Negation / exception qualifier trap
  {
    id: 'steam-loom-petition',
    archiveCode: 'ARC-1831-G',
    sector: 'SECTOR III · GUILD & SCIENTIFIC CHRONICLES',
    title: 'The Weavers’ Cooperative Petition of 1831',
    subtitle: 'Mill-District Parliamentary Testimony',
    optimalLens: 'close',
    timeLimit: 25,
    question: 'Which statement accurately reflects the cooperative’s position on mechanical power looms?',
    options: [
      'They demanded the complete destruction of all steam-driven looms across the valley.',
      'They did not oppose steam looms outright, provided mills funded safety guards and apprenticeship stipends.',
      'They claimed handlooms were faster than steam machinery for weaving coarse sailcloth.',
      'They agreed to lower wages by thirty percent in exchange for shorter winter hours.',
    ],
    correctIndex: 1,
    evidenceCue: 'Qualifier Words: "...petitioners did [not] call for banning steam looms... [despite] newspaper caricatures..."',
    tacticalNote: 'CLOSE READ uncovers "not" and "despite", defeating the trick option that repeats the sensational newspaper caricature.',
    paragraphs: [
      {
        heading: 'I. Headlines Versus Testimony',
        topic: 'City broadsheets portrayed the 1831 mill-district march as a reckless crusade to smash every new engine.',
        body: 'Cartoonists in [[scan:Redford]] sketched angry guild elders hurling shuttles at brass boilers after [[scan:four]] workshops installed [[scan:28]] steam looms along [[scan:River Mill Lane]]. Readers who saw only the front-page woodcuts assumed the weavers rejected all industrial change.',
      },
      {
        heading: 'II. The Actual Clauses of the Petition',
        topic: 'The signed parchment delivered to the assembly reveals a far more measured set of conditions.',
        body: '[[qual:Despite]] newspaper caricatures, the [[scan:412]] petitioners did [[qual:not]] call for banning steam looms; rather, they welcomed mechanized weaving for heavy sailcloth [[qual:provided]] mill owners installed iron shuttle guards and reserved [[scan:five percent]] of profits for displaced-apprentice retraining.',
      },
    ],
  },

  // 9. SKIM — Final high-speed synthesis
  {
    id: 'polar-barometer-network',
    archiveCode: 'ARC-1879-W',
    sector: 'SECTOR III · GUILD & SCIENTIFIC CHRONICLES',
    title: 'The Boreal Barometer Station Network',
    subtitle: 'Meteorological Congress Final Brief',
    optimalLens: 'skim',
    timeLimit: 15,
    question: 'What is the overall takeaway of the Meteorological Congress brief?',
    options: [
      'Coordinating simultaneous daily readings across scattered stations made storm forecasting possible for the first time.',
      'Mercury barometers broke too frequently in sub-zero weather to be used anywhere north of 55 degrees.',
      'Only coastal lighthouses contributed useful wind measurements during the 1879 winter season.',
      'The Congress voted to replace telegraph wires with carrier pigeons in mountain valleys.',
    ],
    correctIndex: 0,
    evidenceCue: 'Headings + Topic Sentences: Isolated logs were useless; synchronized 07:00 readings across stations turned raw pressure drops into storm warnings.',
    tacticalNote: 'SKIM immediately surfaces the two-step arc from isolated diaries to synchronized network forecasting—maximum speed multiplier!',
    paragraphs: [
      {
        heading: 'I. The Blindness of Isolated Logs',
        topic: 'For decades, solitary weather observers recorded meticulous pressure readings that could never warn anyone of an approaching gale.',
        body: 'Between [[scan:1840]] and [[scan:1872]], lighthouse keepers at [[scan:Cape Fen]] and schoolmasters in [[scan:Varn]] filled [[scan:190]] leather notebooks with mercury heights. Because each ledger traveled by monthly mail coach, scientists could [[qual:only]] analyze storms weeks after roofs had already blown away.',
      },
      {
        heading: 'II. Synchronized Forecasting at Dawn',
        topic: 'Linking thirty-two stations to wire simultaneous morning readings finally let mapmakers track storm fronts in real time.',
        body: 'Launched in [[scan:November 1879]], the [[scan:Boreal Compact]] required every observer to telegraph barometric pressure and wind bearing at exactly [[scan:07:00]]. Within [[scan:one winter]], coastal ports received [[scan:eighteen hours]] of advance gale warning, slashing fishing-fleet losses by [[scan:forty-two percent]].',
      },
    ],
  },
];
