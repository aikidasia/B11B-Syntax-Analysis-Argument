import type { FilterCategory, InquiryPuzzle, MeterSnapshot, OpticalState } from './types';

export const CATEGORY_META: Record<FilterCategory, { label: string; short: string; icon: string }> = {
  time: { label: 'Time Period', short: 'Time', icon: '◷' },
  region: { label: 'Region / Population', short: 'Region', icon: '◎' },
  causal: { label: 'Causal Variable', short: 'Cause', icon: '⚡' },
  broaden: { label: 'Broaden Lens', short: 'Broaden', icon: '⤢' },
};

export const PUZZLES: InquiryPuzzle[] = [
  {
    id: 'climate-coastal',
    subject: 'Earth Science',
    startingPrompt: 'Climate change',
    diagnosis: 'too_broad',
    requiredCategories: ['time', 'region', 'causal'],
    filters: [
      {
        id: 'p1-time',
        category: 'time',
        label: 'Between 2010 and 2025',
        slotText: '2010–2025',
        isCorrect: true,
      },
      {
        id: 'p1-region',
        category: 'region',
        label: 'Pacific coastal cities',
        slotText: 'Pacific coast cities',
        isCorrect: true,
      },
      {
        id: 'p1-causal',
        category: 'causal',
        label: 'Rising sea levels → stormwater drains',
        slotText: 'Sea level → drains',
        isCorrect: true,
      },
      {
        id: 'p1-bad-broad',
        category: 'time',
        label: 'All of Earth’s geological history',
        slotText: 'All of history',
        isCorrect: false,
        glitchHint: 'Glitch! Spanning billions of years makes a broad topic even more overexposed.',
      },
      {
        id: 'p1-bad-yesno',
        category: 'causal',
        label: 'Is climate change real? (Yes/No)',
        slotText: 'Yes / No check',
        isCorrect: false,
        glitchHint: 'Glitch! A yes/no prompt shuts down deep evidence-based investigation.',
      },
      {
        id: 'p1-bad-off',
        category: 'region',
        label: 'Ancient Roman aqueducts',
        slotText: 'Ancient Rome',
        isCorrect: false,
        glitchHint: 'Glitch! Off-target spectrum — keep the region aligned with modern climate.',
      },
    ],
    buildDraft: (ids) => {
      const parts: string[] = [];
      if (ids.has('p1-causal')) parts.push('How rising sea levels affect stormwater drains');
      else parts.push('Climate change');
      if (ids.has('p1-region')) parts.push('in Pacific coastal cities');
      if (ids.has('p1-time')) parts.push('between 2010 and 2025');
      return parts.join(' ') + (ids.has('p1-causal') ? '?' : '…');
    },
    finalQuestion:
      'How have rising sea levels affected stormwater drainage systems in Pacific coastal cities between 2010 and 2025?',
    lockInExplanation:
      'Anchored to a specific 15-year window, a defined coastal region, and a measurable cause-and-effect relationship.',
  },
  {
    id: 'mars-dust',
    subject: 'Space Science',
    startingPrompt: 'Is Mars red?',
    diagnosis: 'too_narrow',
    requiredCategories: ['broaden', 'time', 'causal'],
    filters: [
      {
        id: 'p2-broaden',
        category: 'broaden',
        label: 'Shift Yes/No → “How & Why” mechanism',
        slotText: 'Open “How/Why”',
        isCorrect: true,
      },
      {
        id: 'p2-time',
        category: 'time',
        label: '2004–2024 Mars rover missions',
        slotText: '2004–2024 rovers',
        isCorrect: true,
      },
      {
        id: 'p2-causal',
        category: 'causal',
        label: 'Iron-oxide dust storms → surface geology',
        slotText: 'Dust → geology',
        isCorrect: true,
      },
      {
        id: 'p2-bad-narrow',
        category: 'causal',
        label: 'Exact color code of one Martian pebble',
        slotText: 'One pebble',
        isCorrect: false,
        glitchHint: 'Glitch! This prompt is already too narrow — zooming in further starves your sources.',
      },
      {
        id: 'p2-bad-broad',
        category: 'broaden',
        label: 'Everything in outer space',
        slotText: 'All of space',
        isCorrect: false,
        glitchHint: 'Glitch! Jumping to all of space floods the lens — widen with a focused angle.',
      },
      {
        id: 'p2-bad-fact',
        category: 'region',
        label: 'Name Mars’s two moons',
        slotText: 'List moons',
        isCorrect: false,
        glitchHint: 'Glitch! A quick trivia fact still leaves no room for scientific analysis.',
      },
    ],
    buildDraft: (ids) => {
      if (!ids.has('p2-broaden') && !ids.has('p2-causal') && !ids.has('p2-time')) {
        return 'Is Mars red?';
      }
      const lead = ids.has('p2-broaden') ? 'How do ' : 'Mars: ';
      const core = ids.has('p2-causal') ? 'iron-oxide dust storms shape surface geology' : 'red surface dust';
      const time = ids.has('p2-time') ? ' (2004–2024 rover data)' : '';
      return `${lead}${core}${time}?`;
    },
    finalQuestion:
      'How do iron-oxide dust storms observed by 2004–2024 Mars rovers reshape the planet’s surface geology?',
    lockInExplanation:
      'Opened from a 1-word yes/no fact into an evidence-rich mechanism backed by two decades of rover observations.',
  },
  {
    id: 'social-media-sleep',
    subject: 'Media & Society',
    startingPrompt: 'Social media',
    diagnosis: 'too_broad',
    requiredCategories: ['region', 'time', 'causal'],
    filters: [
      {
        id: 'p3-region',
        category: 'region',
        label: 'U.S. middle school students',
        slotText: 'Middle schoolers',
        isCorrect: true,
      },
      {
        id: 'p3-time',
        category: 'time',
        label: 'Over the past 5 years',
        slotText: 'Past 5 years',
        isCorrect: true,
      },
      {
        id: 'p3-causal',
        category: 'causal',
        label: 'Late-night scrolling → sleep quality',
        slotText: 'Scrolling → sleep',
        isCorrect: true,
      },
      {
        id: 'p3-bad-broad',
        category: 'region',
        label: 'Everyone on the internet',
        slotText: 'Everyone online',
        isCorrect: false,
        glitchHint: 'Glitch! Too wide — pick a specific population you can study with data.',
      },
      {
        id: 'p3-bad-narrow',
        category: 'time',
        label: 'What year was the first app launched?',
        slotText: 'Single date',
        isCorrect: false,
        glitchHint: 'Glitch! A single lookup date turns inquiry into a dead-end trivia question.',
      },
      {
        id: 'p3-bad-off',
        category: 'causal',
        label: 'Deep-sea coral reef bleaching',
        slotText: 'Coral reefs',
        isCorrect: false,
        glitchHint: 'Glitch! Signal mismatch — that variable belongs to marine biology, not media habits.',
      },
    ],
    buildDraft: (ids) => {
      const parts: string[] = [];
      if (ids.has('p3-causal')) parts.push('How late-night social media scrolling affects sleep quality');
      else parts.push('Social media');
      if (ids.has('p3-region')) parts.push('among U.S. middle school students');
      if (ids.has('p3-time')) parts.push('over the past 5 years');
      return parts.join(' ') + (ids.has('p3-causal') ? '?' : '…');
    },
    finalQuestion:
      'How has late-night social media scrolling affected sleep quality among U.S. middle school students over the past 5 years?',
    lockInExplanation:
      'Focuses on a clear age group, a recent 5-year timeframe, and a testable link between screen habits and rest.',
  },
  {
    id: 'printing-press',
    subject: 'World History',
    startingPrompt: 'When was the printing press invented?',
    diagnosis: 'too_narrow',
    requiredCategories: ['broaden', 'region', 'causal'],
    filters: [
      {
        id: 'p4-broaden',
        category: 'broaden',
        label: 'Open date lookup → cause & impact',
        slotText: 'Open to impact',
        isCorrect: true,
      },
      {
        id: 'p4-region',
        category: 'region',
        label: '15th–16th century European towns',
        slotText: '15th–16th c. Europe',
        isCorrect: true,
      },
      {
        id: 'p4-causal',
        category: 'causal',
        label: 'Cheaper books → public literacy rates',
        slotText: 'Books → literacy',
        isCorrect: true,
      },
      {
        id: 'p4-bad-narrow',
        category: 'time',
        label: 'Exact day the first workshop opened',
        slotText: 'One exact day',
        isCorrect: false,
        glitchHint: 'Glitch! Another single-date lookup — use a Broaden lens to open the question up.',
      },
      {
        id: 'p4-bad-broad',
        category: 'broaden',
        label: 'All human inventions ever made',
        slotText: 'All inventions',
        isCorrect: false,
        glitchHint: 'Glitch! Way too broad — keep the focus anchored on the printing press era.',
      },
      {
        id: 'p4-bad-off',
        category: 'causal',
        label: 'Modern e-reader battery life',
        slotText: 'E-reader battery',
        isCorrect: false,
        glitchHint: 'Glitch! Wrong century — align your causal angle with historical printing.',
      },
    ],
    buildDraft: (ids) => {
      if (!ids.has('p4-broaden') && !ids.has('p4-causal') && !ids.has('p4-region')) {
        return 'When was the printing press invented?';
      }
      const lead = ids.has('p4-broaden') ? 'How did ' : 'Printing press: ';
      const core = ids.has('p4-causal') ? 'affordable printed books change public literacy rates' : 'the printing press';
      const reg = ids.has('p4-region') ? ' in 15th–16th century European towns' : '';
      return `${lead}${core}${reg}?`;
    },
    finalQuestion:
      'How did the spread of affordable printed books change public literacy rates in 15th–16th century European towns?',
    lockInExplanation:
      'Transforms a 1-second lookup date into a rich historical investigation of cause, region, and societal change.',
  },
  {
    id: 'ancient-rome',
    subject: 'Ancient History',
    startingPrompt: 'Ancient Rome',
    diagnosis: 'too_broad',
    requiredCategories: ['time', 'region', 'causal'],
    filters: [
      {
        id: 'p5-time',
        category: 'time',
        label: '1st–2nd century CE (Pax Romana)',
        slotText: '1st–2nd c. CE',
        isCorrect: true,
      },
      {
        id: 'p5-region',
        category: 'region',
        label: 'Roman urban neighborhoods',
        slotText: 'Roman cities',
        isCorrect: true,
      },
      {
        id: 'p5-causal',
        category: 'causal',
        label: 'Aqueduct engineering → public health',
        slotText: 'Aqueducts → health',
        isCorrect: true,
      },
      {
        id: 'p5-bad-yesno',
        category: 'causal',
        label: 'Was Rome a powerful empire? (Yes/No)',
        slotText: 'Yes / No check',
        isCorrect: false,
        glitchHint: 'Glitch! Yes/no questions stall historical analysis — look for how or why.',
      },
      {
        id: 'p5-bad-broad',
        category: 'region',
        label: 'Every ancient empire worldwide',
        slotText: 'All empires',
        isCorrect: false,
        glitchHint: 'Glitch! Expanding to every empire floods the lens with millions of sources.',
      },
      {
        id: 'p5-bad-off',
        category: 'time',
        label: '21st-century high-speed rail',
        slotText: 'Modern rail',
        isCorrect: false,
        glitchHint: 'Glitch! Out of era — pick a timeframe inside Ancient Rome.',
      },
    ],
    buildDraft: (ids) => {
      const parts: string[] = [];
      if (ids.has('p5-causal')) parts.push('How aqueduct engineering improved public health');
      else parts.push('Ancient Rome');
      if (ids.has('p5-region')) parts.push('in Roman urban neighborhoods');
      if (ids.has('p5-time')) parts.push('during the 1st–2nd century CE');
      return parts.join(' ') + (ids.has('p5-causal') ? '?' : '…');
    },
    finalQuestion:
      'How did aqueduct engineering during the Pax Romana (1st–2nd century CE) improve public health in Roman urban neighborhoods?',
    lockInExplanation:
      'Narrows a thousand-year empire down to one era, city life, and a concrete engineering-to-health impact.',
  },
  {
    id: 'school-recycling',
    subject: 'Environmental Studies',
    startingPrompt: 'Recycling',
    diagnosis: 'too_broad',
    requiredCategories: ['region', 'time', 'causal'],
    filters: [
      {
        id: 'p6-region',
        category: 'region',
        label: 'Suburban school cafeterias',
        slotText: 'School cafeterias',
        isCorrect: true,
      },
      {
        id: 'p6-time',
        category: 'time',
        label: 'Over one full school year',
        slotText: 'One school year',
        isCorrect: true,
      },
      {
        id: 'p6-causal',
        category: 'causal',
        label: 'Color-coded sorting bins → plastic waste',
        slotText: 'Bins → less waste',
        isCorrect: true,
      },
      {
        id: 'p6-bad-yesno',
        category: 'causal',
        label: 'Do students recycle? (Yes/No)',
        slotText: 'Yes / No check',
        isCorrect: false,
        glitchHint: 'Glitch! A simple yes/no won’t produce an evidence-rich comparison.',
      },
      {
        id: 'p6-bad-broad',
        category: 'region',
        label: 'All global waste everywhere',
        slotText: 'All global waste',
        isCorrect: false,
        glitchHint: 'Glitch! Still way too huge — choose a manageable setting to measure.',
      },
      {
        id: 'p6-bad-off',
        category: 'time',
        label: 'Volcanic eruptions on Jupiter’s moon',
        slotText: 'Space volcanoes',
        isCorrect: false,
        glitchHint: 'Glitch! Off-topic lens — stay grounded in school recycling.',
      },
    ],
    buildDraft: (ids) => {
      const parts: string[] = [];
      if (ids.has('p6-causal')) parts.push('How color-coded sorting bins affect plastic waste');
      else parts.push('Recycling');
      if (ids.has('p6-region')) parts.push('in suburban school cafeterias');
      if (ids.has('p6-time')) parts.push('over one full school year');
      return parts.join(' ') + (ids.has('p6-causal') ? '?' : '…');
    },
    finalQuestion:
      'How do color-coded sorting bins affect plastic waste reduction in suburban school cafeterias over one full school year?',
    lockInExplanation:
      'Turns a massive global concept into a measurable, local investigation with clear timeframe and evidence.',
  },
];

/**
 * Computes live Focus, Source Depth, and Open-Endedness meters
 * based on the puzzle's starting diagnosis and active valid filters.
 */
export function computeMeters(puzzle: InquiryPuzzle, activeIds: Set<string>): MeterSnapshot {
  const activeFilters = puzzle.filters.filter((f) => f.isCorrect && activeIds.has(f.id));
  const count = activeFilters.length;
  const hasCausal = activeFilters.some((f) => f.category === 'causal');
  const hasBroaden = activeFilters.some((f) => f.category === 'broaden');

  let focus = 18;
  let sourceDepth = puzzle.diagnosis === 'too_broad' ? 96 : 10;
  let openEnded = puzzle.diagnosis === 'too_broad' ? 40 : 12;

  if (count === 1) {
    focus = 48;
    sourceDepth = puzzle.diagnosis === 'too_broad' ? 88 : 38;
    openEnded = puzzle.diagnosis === 'too_broad' ? (hasCausal ? 76 : 54) : (hasBroaden ? 68 : 34);
  } else if (count === 2) {
    focus = 76;
    sourceDepth = puzzle.diagnosis === 'too_broad' ? 82 : 62;
    openEnded = puzzle.diagnosis === 'too_broad' ? (hasCausal ? 88 : 66) : (hasBroaden ? 84 : 58);
  } else if (count >= 3) {
    focus = 98;
    sourceDepth = 76; // Right inside the 62..86 sweet spot!
    openEnded = 96;
  }

  let opticalState: OpticalState;
  if (count >= 3) {
    opticalState = 'locked';
  } else if (count === 0) {
    opticalState = puzzle.diagnosis;
  } else {
    opticalState = 'calibrating';
  }

  const focusLabel =
    count >= 3
      ? `${focus}% · Sharp Lock-In`
      : count === 0
      ? `${focus}% · ${puzzle.diagnosis === 'too_broad' ? 'Overexposed' : 'Pinched'}`
      : `${focus}% · Sharpening (${count}/3)`;

  const depthLabel =
    sourceDepth > 86
      ? `${sourceDepth}% · Flooded (10M+ hits)`
      : sourceDepth < 35
      ? `${sourceDepth}% · Starved (1 fact)`
      : count >= 3
      ? `${sourceDepth}% · Rich Evidence Sweet Spot`
      : `${sourceDepth}% · Converging`;

  const openLabel =
    openEnded >= 90
      ? `${openEnded}% · Evidence-Rich Inquiry`
      : openEnded < 30
      ? `${openEnded}% · Dead-End Fact / Yes-No`
      : `${openEnded}% · Building Inquiry Angle`;

  return {
    focus,
    sourceDepth,
    openEnded,
    focusLabel,
    depthLabel,
    openLabel,
    opticalState,
  };
}
