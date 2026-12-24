import type { CitationEntry, MilestoneRank } from '../types';

export const MILESTONE_RANKS: MilestoneRank[] = [
  { title: 'Junior Proofreader', minReputation: 0, badgeColor: '#5B7A67' },
  { title: 'Desk Copy-Editor', minReputation: 450, badgeColor: '#2E7D5B' },
  { title: 'Senior Bibliographer', minReputation: 1050, badgeColor: '#1E6B7B' },
  { title: 'Managing Editor', minReputation: 1850, badgeColor: '#9C6F23' },
  { title: 'Chief Citation Fellow', minReputation: 2900, badgeColor: '#8B3A2B' },
];

export function getRankForReputation(rep: number): MilestoneRank {
  let current = MILESTONE_RANKS[0];
  for (const rank of MILESTONE_RANKS) {
    if (rep >= rank.minReputation) {
      current = rank;
    }
  }
  return current;
}

export function getNextRank(rep: number): MilestoneRank | null {
  for (const rank of MILESTONE_RANKS) {
    if (rep < rank.minReputation) {
      return rank;
    }
  }
  return null;
}

export const MLA_CITATIONS: CitationEntry[] = [
  {
    id: 'mla-garcia',
    style: 'MLA',
    sourceType: 'Web Article',
    sortKey: 'garcia',
    slots: [
      { role: 'author', label: 'Author', text: 'Garcia, Elena', prefixPunct: '', suffixPunct: '.' },
      { role: 'title', label: 'Article Title', text: 'Urban Bees on Rooftops', prefixPunct: '“', suffixPunct: '.”' },
      { role: 'container', label: 'Website', text: 'Civic Ecology Weekly', italic: true, prefixPunct: '', suffixPunct: ',' },
      { role: 'date', label: 'Date', text: '14 May 2024', prefixPunct: '', suffixPunct: ',' },
      { role: 'url', label: 'URL', text: 'civicecology.org/rooftop-bees', mono: true, prefixPunct: '', suffixPunct: '.' },
    ],
    inTextTag: '(Garcia 42)',
    excerpt: 'Rooftop clover beds boosted neighborhood bee visits by thirty percent ____.',
  },
  {
    id: 'mla-brooks',
    style: 'MLA',
    sourceType: 'Print Book',
    sortKey: 'brooks',
    slots: [
      { role: 'author', label: 'Author', text: 'Brooks, Jordan', prefixPunct: '', suffixPunct: '.' },
      { role: 'title', label: 'Book Title', text: 'Maps of the Ancient Seas', italic: true, prefixPunct: '', suffixPunct: '.' },
      { role: 'publisher', label: 'Publisher', text: 'Harbor Press', prefixPunct: '', suffixPunct: ',' },
      { role: 'date', label: 'Year', text: '2022', prefixPunct: '', suffixPunct: '.' },
    ],
    inTextTag: '(Brooks 118)',
    excerpt: 'Early harbor charts relied on knotted ropes and coastal landmarks ____.',
  },
  {
    id: 'mla-tanaka',
    style: 'MLA',
    sourceType: 'Web Article',
    sortKey: 'tanaka',
    slots: [
      { role: 'author', label: 'Author', text: 'Tanaka, Kenji', prefixPunct: '', suffixPunct: '.' },
      { role: 'title', label: 'Article Title', text: 'Origami Hinges in Space', prefixPunct: '“', suffixPunct: '.”' },
      { role: 'container', label: 'Website', text: 'Orbital Design Review', italic: true, prefixPunct: '', suffixPunct: ',' },
      { role: 'date', label: 'Date', text: '8 Nov. 2023', prefixPunct: '', suffixPunct: ',' },
      { role: 'url', label: 'URL', text: 'orbitaldesign.org/origami', mono: true, prefixPunct: '', suffixPunct: '.' },
    ],
    inTextTag: '(Tanaka 19)',
    excerpt: 'Foldable solar panels unpack smoothly without heavy metal joints ____.',
  },
  {
    id: 'mla-okafor',
    style: 'MLA',
    sourceType: 'Web Article',
    sortKey: 'okafor',
    slots: [
      { role: 'author', label: 'Author', text: 'Okafor, David', prefixPunct: '', suffixPunct: '.' },
      { role: 'title', label: 'Article Title', text: 'Acoustic Reefs at Dawn', prefixPunct: '“', suffixPunct: '.”' },
      { role: 'container', label: 'Website', text: 'Marine Field Notes', italic: true, prefixPunct: '', suffixPunct: ',' },
      { role: 'date', label: 'Date', text: '3 Mar. 2025', prefixPunct: '', suffixPunct: ',' },
      { role: 'url', label: 'URL', text: 'marinefield.org/coral-sound', mono: true, prefixPunct: '', suffixPunct: '.' },
    ],
    inTextTag: '(Okafor 7)',
    excerpt: 'Healthy coral reefs crackle with shrimp clicks that guide young fish home ____.',
  },
  {
    id: 'mla-alvarez',
    style: 'MLA',
    sourceType: 'Print Book',
    sortKey: 'alvarez',
    slots: [
      { role: 'author', label: 'Author', text: 'Alvarez, Mateo', prefixPunct: '', suffixPunct: '.' },
      { role: 'title', label: 'Book Title', text: 'Glaciers of the High Andes', italic: true, prefixPunct: '', suffixPunct: '.' },
      { role: 'publisher', label: 'Publisher', text: 'Summit Books', prefixPunct: '', suffixPunct: ',' },
      { role: 'date', label: 'Year', text: '2021', prefixPunct: '', suffixPunct: '.' },
    ],
    inTextTag: '(Alvarez 64)',
    excerpt: 'Ice cores preserve volcanic ash layers from centuries of mountain eruptions ____.',
  },
  {
    id: 'mla-hassan',
    style: 'MLA',
    sourceType: 'Web Article',
    sortKey: 'hassan',
    slots: [
      { role: 'author', label: 'Author', text: 'Hassan, Nadia', prefixPunct: '', suffixPunct: '.' },
      { role: 'title', label: 'Article Title', text: 'Solar Microgrids for Islands', prefixPunct: '“', suffixPunct: '.”' },
      { role: 'container', label: 'Website', text: 'Clean Grid Digest', italic: true, prefixPunct: '', suffixPunct: ',' },
      { role: 'date', label: 'Date', text: '22 Aug. 2024', prefixPunct: '', suffixPunct: ',' },
      { role: 'url', label: 'URL', text: 'cleangrid.org/islands', mono: true, prefixPunct: '', suffixPunct: '.' },
    ],
    inTextTag: '(Hassan 31)',
    excerpt: 'Battery banks allow coastal towns to keep clinics powered during storms ____.',
  },
  {
    id: 'mla-lindqvist',
    style: 'MLA',
    sourceType: 'Web Article',
    sortKey: 'lindqvist',
    slots: [
      { role: 'author', label: 'Author', text: 'Lindqvist, Hannah', prefixPunct: '', suffixPunct: '.' },
      { role: 'title', label: 'Article Title', text: 'Tracking Arctic Terns', prefixPunct: '“', suffixPunct: '.”' },
      { role: 'container', label: 'Website', text: 'Flyway Journal', italic: true, prefixPunct: '', suffixPunct: ',' },
      { role: 'date', label: 'Date', text: '19 Jan. 2024', prefixPunct: '', suffixPunct: ',' },
      { role: 'url', label: 'URL', text: 'flywayjournal.org/terns', mono: true, prefixPunct: '', suffixPunct: '.' },
    ],
    inTextTag: '(Lindqvist 55)',
    excerpt: 'Tiny geolocators reveal the longest pole-to-pole migration on Earth ____.',
  },
  {
    id: 'mla-novak',
    style: 'MLA',
    sourceType: 'Print Book',
    sortKey: 'novak',
    slots: [
      { role: 'author', label: 'Author', text: 'Novak, Claire', prefixPunct: '', suffixPunct: '.' },
      { role: 'title', label: 'Book Title', text: 'Glassworks of the Bronze Age', italic: true, prefixPunct: '', suffixPunct: '.' },
      { role: 'publisher', label: 'Publisher', text: 'Kiln & Loom', prefixPunct: '', suffixPunct: ',' },
      { role: 'date', label: 'Year', text: '2020', prefixPunct: '', suffixPunct: '.' },
    ],
    inTextTag: '(Novak 93)',
    excerpt: 'Cobalt pigments traded across river routes gave early beads their deep blue hue ____.',
  },
  {
    id: 'mla-patel',
    style: 'MLA',
    sourceType: 'Web Article',
    sortKey: 'patel',
    slots: [
      { role: 'author', label: 'Author', text: 'Patel, Priya', prefixPunct: '', suffixPunct: '.' },
      { role: 'title', label: 'Article Title', text: 'Mycelium Bricks in Architecture', prefixPunct: '“', suffixPunct: '.”' },
      { role: 'container', label: 'Website', text: 'Timber & Earth', italic: true, prefixPunct: '', suffixPunct: ',' },
      { role: 'date', label: 'Date', text: '6 Oct. 2024', prefixPunct: '', suffixPunct: ',' },
      { role: 'url', label: 'URL', text: 'timberearth.org/mycelium', mono: true, prefixPunct: '', suffixPunct: '.' },
    ],
    inTextTag: '(Patel 14)',
    excerpt: 'Fungal root networks bind agricultural husks into lightweight acoustic panels ____.',
  },
  {
    id: 'mla-sato',
    style: 'MLA',
    sourceType: 'Web Article',
    sortKey: 'sato',
    slots: [
      { role: 'author', label: 'Author', text: 'Sato, Ren', prefixPunct: '', suffixPunct: '.' },
      { role: 'title', label: 'Article Title', text: 'Volcanic Vents on the Seafloor', prefixPunct: '“', suffixPunct: '.”' },
      { role: 'container', label: 'Website', text: 'Abyssal Atlas', italic: true, prefixPunct: '', suffixPunct: ',' },
      { role: 'date', label: 'Date', text: '11 Feb. 2025', prefixPunct: '', suffixPunct: ',' },
      { role: 'url', label: 'URL', text: 'abyssalatlas.org/vents', mono: true, prefixPunct: '', suffixPunct: '.' },
    ],
    inTextTag: '(Sato 28)',
    excerpt: 'Mineral chimneys nourish tube worms miles below the reach of sunlight ____.',
  },
];

export const APA_CITATIONS: CitationEntry[] = [
  {
    id: 'apa-chen',
    style: 'APA',
    sourceType: 'Journal Article',
    sortKey: 'chen',
    slots: [
      { role: 'author', label: 'Author', text: 'Chen, M.', prefixPunct: '', suffixPunct: '' },
      { role: 'date', label: 'Year', text: '2023', prefixPunct: '(', suffixPunct: ').' },
      { role: 'title', label: 'Article Title', text: 'Kinetic origami in micro-robotics', prefixPunct: '', suffixPunct: '.' },
      { role: 'container', label: 'Journal', text: 'Journal of Kinetic Design', italic: true, prefixPunct: '', suffixPunct: '.' },
      { role: 'url', label: 'URL', text: 'https://kineticdesign.org/origami', mono: true, prefixPunct: '', suffixPunct: '' },
    ],
    inTextTag: '(Chen, 2023)',
    excerpt: 'Paper-inspired flexures reduce joint wear inside surgical micro-tools ____.',
  },
  {
    id: 'apa-morales',
    style: 'APA',
    sourceType: 'Web Article',
    sortKey: 'morales',
    slots: [
      { role: 'author', label: 'Author', text: 'Morales, S.', prefixPunct: '', suffixPunct: '' },
      { role: 'date', label: 'Year', text: '2024', prefixPunct: '(', suffixPunct: ').' },
      { role: 'title', label: 'Article Title', text: 'Rain gardens and urban flood control', prefixPunct: '', suffixPunct: '.' },
      { role: 'container', label: 'Website', text: 'Watershed Science Hub', italic: true, prefixPunct: '', suffixPunct: '.' },
      { role: 'url', label: 'URL', text: 'https://watershedhub.org/rain-gardens', mono: true, prefixPunct: '', suffixPunct: '' },
    ],
    inTextTag: '(Morales, 2024)',
    excerpt: 'Native sedge basins absorb storm runoff before it overwhelms city drains ____.',
  },
  {
    id: 'apa-keller',
    style: 'APA',
    sourceType: 'Journal Article',
    sortKey: 'keller',
    slots: [
      { role: 'author', label: 'Author', text: 'Keller, A.', prefixPunct: '', suffixPunct: '' },
      { role: 'date', label: 'Year', text: '2022', prefixPunct: '(', suffixPunct: ').' },
      { role: 'title', label: 'Article Title', text: 'Memory palaces in middle-school study', prefixPunct: '', suffixPunct: '.' },
      { role: 'container', label: 'Journal', text: 'Learning Science Quarterly', italic: true, prefixPunct: '', suffixPunct: '.' },
      { role: 'url', label: 'URL', text: 'https://learnsci.org/memory-palace', mono: true, prefixPunct: '', suffixPunct: '' },
    ],
    inTextTag: '(Keller, 2022)',
    excerpt: 'Linking vocabulary to familiar room layouts improved recall after two weeks ____.',
  },
  {
    id: 'apa-mensah',
    style: 'APA',
    sourceType: 'Web Article',
    sortKey: 'mensah',
    slots: [
      { role: 'author', label: 'Author', text: 'Mensah, K.', prefixPunct: '', suffixPunct: '' },
      { role: 'date', label: 'Year', text: '2025', prefixPunct: '(', suffixPunct: ').' },
      { role: 'title', label: 'Article Title', text: 'Listening to whales with fiber cables', prefixPunct: '', suffixPunct: '.' },
      { role: 'container', label: 'Website', text: 'Ocean Acoustics Today', italic: true, prefixPunct: '', suffixPunct: '.' },
      { role: 'url', label: 'URL', text: 'https://oceanacoustics.org/cables', mono: true, prefixPunct: '', suffixPunct: '' },
    ],
    inTextTag: '(Mensah, 2025)',
    excerpt: 'Undersea telecom fibers double as quiet listening arrays for whale songs ____.',
  },
  {
    id: 'apa-dubois',
    style: 'APA',
    sourceType: 'Journal Article',
    sortKey: 'dubois',
    slots: [
      { role: 'author', label: 'Author', text: 'Dubois, L.', prefixPunct: '', suffixPunct: '' },
      { role: 'date', label: 'Year', text: '2021', prefixPunct: '(', suffixPunct: ').' },
      { role: 'title', label: 'Article Title', text: 'Tree rings and medieval drought maps', prefixPunct: '', suffixPunct: '.' },
      { role: 'container', label: 'Journal', text: 'Historical Climate Notes', italic: true, prefixPunct: '', suffixPunct: '.' },
      { role: 'url', label: 'URL', text: 'https://climatehistory.org/rings', mono: true, prefixPunct: '', suffixPunct: '' },
    ],
    inTextTag: '(Dubois, 2021)',
    excerpt: 'Narrow oak growth rings align closely with fourteenth-century harvest records ____.',
  },
  {
    id: 'apa-farah',
    style: 'APA',
    sourceType: 'Web Article',
    sortKey: 'farah',
    slots: [
      { role: 'author', label: 'Author', text: 'Farah, R.', prefixPunct: '', suffixPunct: '' },
      { role: 'date', label: 'Year', text: '2024', prefixPunct: '(', suffixPunct: ').' },
      { role: 'title', label: 'Article Title', text: 'Bioluminescent fungi in damp forests', prefixPunct: '', suffixPunct: '.' },
      { role: 'container', label: 'Website', text: 'Canopy Field Archive', italic: true, prefixPunct: '', suffixPunct: '.' },
      { role: 'url', label: 'URL', text: 'https://canopyarchive.org/glow-fungi', mono: true, prefixPunct: '', suffixPunct: '' },
    ],
    inTextTag: '(Farah, 2024)',
    excerpt: 'Soft green lantern glow attracts nocturnal beetles that scatter fungal spores ____.',
  },
  {
    id: 'apa-williams',
    style: 'APA',
    sourceType: 'Journal Article',
    sortKey: 'williams',
    slots: [
      { role: 'author', label: 'Author', text: 'Williams, T.', prefixPunct: '', suffixPunct: '' },
      { role: 'date', label: 'Year', text: '2023', prefixPunct: '(', suffixPunct: ').' },
      { role: 'title', label: 'Article Title', text: 'Cool pavements in desert neighborhoods', prefixPunct: '', suffixPunct: '.' },
      { role: 'container', label: 'Journal', text: 'Urban Heat Review', italic: true, prefixPunct: '', suffixPunct: '.' },
      { role: 'url', label: 'URL', text: 'https://urbanheatreview.org/cool-roads', mono: true, prefixPunct: '', suffixPunct: '' },
    ],
    inTextTag: '(Williams, 2023)',
    excerpt: 'Reflective street coatings lowered afternoon asphalt temperatures by six degrees ____.',
  },
  {
    id: 'apa-park',
    style: 'APA',
    sourceType: 'Web Article',
    sortKey: 'park',
    slots: [
      { role: 'author', label: 'Author', text: 'Park, J.', prefixPunct: '', suffixPunct: '' },
      { role: 'date', label: 'Year', text: '2025', prefixPunct: '(', suffixPunct: ').' },
      { role: 'title', label: 'Article Title', text: 'Bamboo bridges and tensile strength', prefixPunct: '', suffixPunct: '.' },
      { role: 'container', label: 'Website', text: 'Structural Craft Weekly', italic: true, prefixPunct: '', suffixPunct: '.' },
      { role: 'url', label: 'URL', text: 'https://structuralcraft.org/bamboo', mono: true, prefixPunct: '', suffixPunct: '' },
    ],
    inTextTag: '(Park, 2025)',
    excerpt: 'Laminated bamboo culms flex gracefully under monsoon wind gusts ____.',
  },
  {
    id: 'apa-rossi',
    style: 'APA',
    sourceType: 'Journal Article',
    sortKey: 'rossi',
    slots: [
      { role: 'author', label: 'Author', text: 'Rossi, C.', prefixPunct: '', suffixPunct: '' },
      { role: 'date', label: 'Year', text: '2022', prefixPunct: '(', suffixPunct: ').' },
      { role: 'title', label: 'Article Title', text: 'Restoring ink on parchment scrolls', prefixPunct: '', suffixPunct: '.' },
      { role: 'container', label: 'Journal', text: 'Archival Imaging Letters', italic: true, prefixPunct: '', suffixPunct: '.' },
      { role: 'url', label: 'URL', text: 'https://archivalimaging.org/scrolls', mono: true, prefixPunct: '', suffixPunct: '' },
    ],
    inTextTag: '(Rossi, 2022)',
    excerpt: 'Multispectral cameras uncover faded marginal notes without touching the vellum ____.',
  },
  {
    id: 'apa-zhao',
    style: 'APA',
    sourceType: 'Web Article',
    sortKey: 'zhao',
    slots: [
      { role: 'author', label: 'Author', text: 'Zhao, Y.', prefixPunct: '', suffixPunct: '' },
      { role: 'date', label: 'Year', text: '2024', prefixPunct: '(', suffixPunct: ').' },
      { role: 'title', label: 'Article Title', text: 'Kelp forests as coastal carbon sinks', prefixPunct: '', suffixPunct: '.' },
      { role: 'container', label: 'Website', text: 'Pacific Kelp Monitor', italic: true, prefixPunct: '', suffixPunct: '.' },
      { role: 'url', label: 'URL', text: 'https://pacifickelp.org/carbon-sinks', mono: true, prefixPunct: '', suffixPunct: '' },
    ],
    inTextTag: '(Zhao, 2024)',
    excerpt: 'Giant kelp blades grow up to half a meter per day in nutrient-rich currents ____.',
  },
];

export function formatEntryPlainSegments(
  entry: CitationEntry
): Array<{ text: string; italic?: boolean; mono?: boolean }> {
  const segs: Array<{ text: string; italic?: boolean; mono?: boolean }> = [];
  entry.slots.forEach((slot, idx) => {
    if (idx > 0) {
      segs.push({ text: ' ' });
    }
    if (slot.prefixPunct) {
      segs.push({ text: slot.prefixPunct });
    }
    segs.push({ text: slot.text, italic: slot.italic, mono: slot.mono });
    if (slot.suffixPunct) {
      segs.push({ text: slot.suffixPunct });
    }
  });
  return segs;
}
