import { TrackSegmentDefinition } from '../types';

/**
 * Curated Grade 7–8 Parallel Structure curriculum bank.
 * Covers:
 *  - LIST: parallel gerunds, infinitives, base verbs, and adjectives in series
 *  - CORRELATIVE: not only...but also, either...or, both...and, neither...nor
 *  - COMPARISON: more...than, rather than, as...as
 *
 * Each slot has 3 options with consistent `shapeId`:
 *  - 0: Gerund / -ing form (or Adjective)
 *  - 1: Infinitive (to + verb)
 *  - 2: Clause / mismatched finite verb form
 * When all slots in a segment have `slotIndex === slot.correctIndex`, they share
 * identical grammatical shape and the rail locks into parallel symmetry.
 */
export const SEGMENT_BANK: TrackSegmentDefinition[] = [
  // --- LISTS (6) ---
  {
    id: 'list-hiking',
    category: 'LIST',
    ruleHint: 'Parallel Gerunds (-ing)',
    parts: [
      { type: 'text', value: 'The club enjoys ' },
      {
        type: 'slot',
        options: [
          { text: 'hiking', shapeId: 0 },
          { text: 'to hike', shapeId: 1 },
          { text: 'they hike', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 0,
      },
      { type: 'text', value: ', ' },
      {
        type: 'slot',
        options: [
          { text: 'swimming', shapeId: 0 },
          { text: 'to swim', shapeId: 1 },
          { text: 'we swim', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 0,
      },
      { type: 'text', value: ', and ' },
      {
        type: 'slot',
        options: [
          { text: 'biking', shapeId: 0 },
          { text: 'to bike', shapeId: 1 },
          { text: 'bikes', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 1,
      },
      { type: 'text', value: '.' },
    ],
  },
  {
    id: 'list-infinitive-engineers',
    category: 'LIST',
    ruleHint: 'Parallel Infinitives (to + verb)',
    parts: [
      { type: 'text', value: 'Engineers plan ' },
      {
        type: 'slot',
        options: [
          { text: 'inspecting', shapeId: 0 },
          { text: 'to inspect', shapeId: 1 },
          { text: 'inspected', shapeId: 2 },
        ],
        correctIndex: 1,
        initialIndex: 1,
      },
      { type: 'text', value: ' rails, ' },
      {
        type: 'slot',
        options: [
          { text: 'calibrating', shapeId: 0 },
          { text: 'to calibrate', shapeId: 1 },
          { text: 'calibrated', shapeId: 2 },
        ],
        correctIndex: 1,
        initialIndex: 1,
      },
      { type: 'text', value: ' sensors, and ' },
      {
        type: 'slot',
        options: [
          { text: 'testing', shapeId: 0 },
          { text: 'to test', shapeId: 1 },
          { text: 'tested', shapeId: 2 },
        ],
        correctIndex: 1,
        initialIndex: 0,
      },
      { type: 'text', value: ' brakes.' },
    ],
  },
  {
    id: 'list-base-passengers',
    category: 'LIST',
    ruleHint: 'Parallel Base Verbs',
    parts: [
      { type: 'text', value: 'Passengers must ' },
      {
        type: 'slot',
        options: [
          { text: 'scanning passes', shapeId: 0 },
          { text: 'to scan passes', shapeId: 1 },
          { text: 'scan passes', shapeId: 2 },
        ],
        correctIndex: 2,
        initialIndex: 2,
      },
      { type: 'text', value: ', ' },
      {
        type: 'slot',
        options: [
          { text: 'stowing bags', shapeId: 0 },
          { text: 'to stow bags', shapeId: 1 },
          { text: 'stow bags', shapeId: 2 },
        ],
        correctIndex: 2,
        initialIndex: 0,
      },
      { type: 'text', value: ', and ' },
      {
        type: 'slot',
        options: [
          { text: 'holding rails', shapeId: 0 },
          { text: 'to hold rails', shapeId: 1 },
          { text: 'hold rails', shapeId: 2 },
        ],
        correctIndex: 2,
        initialIndex: 2,
      },
      { type: 'text', value: '.' },
    ],
  },
  {
    id: 'list-adjectives-train',
    category: 'LIST',
    ruleHint: 'Parallel Adjectives',
    parts: [
      { type: 'text', value: 'The new express line is ' },
      {
        type: 'slot',
        options: [
          { text: 'swift', shapeId: 0 },
          { text: 'to be swift', shapeId: 1 },
          { text: 'runs swiftly', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 0,
      },
      { type: 'text', value: ', ' },
      {
        type: 'slot',
        options: [
          { text: 'quiet', shapeId: 0 },
          { text: 'to stay quiet', shapeId: 1 },
          { text: 'stays quietly', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 0,
      },
      { type: 'text', value: ', and ' },
      {
        type: 'slot',
        options: [
          { text: 'reliable', shapeId: 0 },
          { text: 'to rely on', shapeId: 1 },
          { text: 'runs reliably', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 2,
      },
      { type: 'text', value: '.' },
    ],
  },
  {
    id: 'list-gerunds-weekend',
    category: 'LIST',
    ruleHint: 'Parallel Gerunds (-ing)',
    parts: [
      { type: 'text', value: 'Her hobbies include ' },
      {
        type: 'slot',
        options: [
          { text: 'sketching', shapeId: 0 },
          { text: 'to sketch', shapeId: 1 },
          { text: 'sketches', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 1,
      },
      { type: 'text', value: ', ' },
      {
        type: 'slot',
        options: [
          { text: 'coding', shapeId: 0 },
          { text: 'to code', shapeId: 1 },
          { text: 'codes', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 0,
      },
      { type: 'text', value: ', and ' },
      {
        type: 'slot',
        options: [
          { text: 'stargazing', shapeId: 0 },
          { text: 'to stargaze', shapeId: 1 },
          { text: 'stargazes', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 0,
      },
      { type: 'text', value: '.' },
    ],
  },
  {
    id: 'list-infinitives-park',
    category: 'LIST',
    ruleHint: 'Parallel Infinitives (to + verb)',
    parts: [
      { type: 'text', value: 'Volunteers arrived ' },
      {
        type: 'slot',
        options: [
          { text: 'clearing trails', shapeId: 0 },
          { text: 'to clear trails', shapeId: 1 },
          { text: 'cleared trails', shapeId: 2 },
        ],
        correctIndex: 1,
        initialIndex: 1,
      },
      { type: 'text', value: ', ' },
      {
        type: 'slot',
        options: [
          { text: 'planting trees', shapeId: 0 },
          { text: 'to plant trees', shapeId: 1 },
          { text: 'planted trees', shapeId: 2 },
        ],
        correctIndex: 1,
        initialIndex: 2,
      },
      { type: 'text', value: ', and ' },
      {
        type: 'slot',
        options: [
          { text: 'fixing signs', shapeId: 0 },
          { text: 'to fix signs', shapeId: 1 },
          { text: 'fixed signs', shapeId: 2 },
        ],
        correctIndex: 1,
        initialIndex: 1,
      },
      { type: 'text', value: '.' },
    ],
  },

  // --- CORRELATIVE CONJUNCTIONS (6) ---
  {
    id: 'corr-either-or',
    category: 'CORRELATIVE',
    ruleHint: 'either ... or',
    parts: [
      { type: 'text', value: 'Riders may either ' },
      {
        type: 'slot',
        options: [
          { text: 'tapping a card', shapeId: 0 },
          { text: 'to tap a card', shapeId: 1 },
          { text: 'tap a card', shapeId: 2 },
        ],
        correctIndex: 2,
        initialIndex: 2,
      },
      { type: 'text', value: ' or ' },
      {
        type: 'slot',
        options: [
          { text: 'scanning a phone', shapeId: 0 },
          { text: 'to scan a phone', shapeId: 1 },
          { text: 'scan a phone', shapeId: 2 },
        ],
        correctIndex: 2,
        initialIndex: 0,
      },
      { type: 'text', value: '.' },
    ],
  },
  {
    id: 'corr-not-only-but-also',
    category: 'CORRELATIVE',
    ruleHint: 'not only ... but also',
    parts: [
      { type: 'text', value: 'She hopes not only ' },
      {
        type: 'slot',
        options: [
          { text: 'designing trains', shapeId: 0 },
          { text: 'to design trains', shapeId: 1 },
          { text: 'designs trains', shapeId: 2 },
        ],
        correctIndex: 1,
        initialIndex: 1,
      },
      { type: 'text', value: ' but also ' },
      {
        type: 'slot',
        options: [
          { text: 'building stations', shapeId: 0 },
          { text: 'to build stations', shapeId: 1 },
          { text: 'builds stations', shapeId: 2 },
        ],
        correctIndex: 1,
        initialIndex: 0,
      },
      { type: 'text', value: '.' },
    ],
  },
  {
    id: 'corr-both-and',
    category: 'CORRELATIVE',
    ruleHint: 'both ... and',
    parts: [
      { type: 'text', value: 'The conductor stayed both ' },
      {
        type: 'slot',
        options: [
          { text: 'calm', shapeId: 0 },
          { text: 'to stay calm', shapeId: 1 },
          { text: 'acted calmly', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 0,
      },
      { type: 'text', value: ' and ' },
      {
        type: 'slot',
        options: [
          { text: 'clear', shapeId: 0 },
          { text: 'to speak clearly', shapeId: 1 },
          { text: 'spoke clearly', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 2,
      },
      { type: 'text', value: '.' },
    ],
  },
  {
    id: 'corr-neither-nor',
    category: 'CORRELATIVE',
    ruleHint: 'neither ... nor',
    parts: [
      { type: 'text', value: 'The storm harmed neither ' },
      {
        type: 'slot',
        options: [
          { text: 'the steel beams', shapeId: 0 },
          { text: 'to bend beams', shapeId: 1 },
          { text: 'bending beams', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 0,
      },
      { type: 'text', value: ' nor ' },
      {
        type: 'slot',
        options: [
          { text: 'the signal towers', shapeId: 0 },
          { text: 'to dim towers', shapeId: 1 },
          { text: 'dimming towers', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 2,
      },
      { type: 'text', value: '.' },
    ],
  },
  {
    id: 'corr-either-gerund',
    category: 'CORRELATIVE',
    ruleHint: 'either ... or (Gerunds)',
    parts: [
      { type: 'text', value: 'Commuters enjoy either ' },
      {
        type: 'slot',
        options: [
          { text: 'riding express', shapeId: 0 },
          { text: 'to ride express', shapeId: 1 },
          { text: 'ride express', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 1,
      },
      { type: 'text', value: ' or ' },
      {
        type: 'slot',
        options: [
          { text: 'taking the ferry', shapeId: 0 },
          { text: 'to take the ferry', shapeId: 1 },
          { text: 'take the ferry', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 0,
      },
      { type: 'text', value: '.' },
    ],
  },
  {
    id: 'corr-not-only-adj',
    category: 'CORRELATIVE',
    ruleHint: 'not only ... but also',
    parts: [
      { type: 'text', value: 'The grid is not only ' },
      {
        type: 'slot',
        options: [
          { text: 'solar-powered', shapeId: 0 },
          { text: 'to use solar', shapeId: 1 },
          { text: 'uses solar', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 0,
      },
      { type: 'text', value: ' but also ' },
      {
        type: 'slot',
        options: [
          { text: 'zero-emission', shapeId: 0 },
          { text: 'to cut smoke', shapeId: 1 },
          { text: 'cuts smoke', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 2,
      },
      { type: 'text', value: '.' },
    ],
  },

  // --- COMPARISONS (6) ---
  {
    id: 'comp-reading-watching',
    category: 'COMPARISON',
    ruleHint: 'Comparison (more ... than)',
    parts: [
      { type: 'text', value: 'Maya prefers ' },
      {
        type: 'slot',
        options: [
          { text: 'reading novels', shapeId: 0 },
          { text: 'to read novels', shapeId: 1 },
          { text: 'reads novels', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 0,
      },
      { type: 'text', value: ' more than ' },
      {
        type: 'slot',
        options: [
          { text: 'watching movies', shapeId: 0 },
          { text: 'to watch movies', shapeId: 1 },
          { text: 'watches movies', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 1,
      },
      { type: 'text', value: '.' },
    ],
  },
  {
    id: 'comp-safer-infinitive',
    category: 'COMPARISON',
    ruleHint: 'Comparison (safer ... than)',
    parts: [
      { type: 'text', value: 'It is safer ' },
      {
        type: 'slot',
        options: [
          { text: 'waiting here', shapeId: 0 },
          { text: 'to wait here', shapeId: 1 },
          { text: 'waits here', shapeId: 2 },
        ],
        correctIndex: 1,
        initialIndex: 1,
      },
      { type: 'text', value: ' than ' },
      {
        type: 'slot',
        options: [
          { text: 'rushing ahead', shapeId: 0 },
          { text: 'to rush ahead', shapeId: 1 },
          { text: 'rushes ahead', shapeId: 2 },
        ],
        correctIndex: 1,
        initialIndex: 0,
      },
      { type: 'text', value: '.' },
    ],
  },
  {
    id: 'comp-as-as-gerund',
    category: 'COMPARISON',
    ruleHint: 'Comparison (as ... as)',
    parts: [
      { type: 'text', value: '' },
      {
        type: 'slot',
        options: [
          { text: 'Traveling by rail', shapeId: 0 },
          { text: 'To travel by rail', shapeId: 1 },
          { text: 'Travel by rail', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 0,
      },
      { type: 'text', value: ' is as scenic as ' },
      {
        type: 'slot',
        options: [
          { text: 'sailing the bay', shapeId: 0 },
          { text: 'to sail the bay', shapeId: 1 },
          { text: 'sail the bay', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 1,
      },
      { type: 'text', value: '.' },
    ],
  },
  {
    id: 'comp-rather-than',
    category: 'COMPARISON',
    ruleHint: 'Comparison (rather than)',
    parts: [
      { type: 'text', value: 'Crews prefer ' },
      {
        type: 'slot',
        options: [
          { text: 'checking bolts', shapeId: 0 },
          { text: 'to check bolts', shapeId: 1 },
          { text: 'check bolts', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 0,
      },
      { type: 'text', value: ' early rather than ' },
      {
        type: 'slot',
        options: [
          { text: 'fixing delays', shapeId: 0 },
          { text: 'to fix delays', shapeId: 1 },
          { text: 'fix delays', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 1,
      },
      { type: 'text', value: ' late.' },
    ],
  },
  {
    id: 'comp-better-infinitive',
    category: 'COMPARISON',
    ruleHint: 'Comparison (better ... than)',
    parts: [
      { type: 'text', value: '' },
      {
        type: 'slot',
        options: [
          { text: 'Aligning tracks', shapeId: 0 },
          { text: 'To align tracks', shapeId: 1 },
          { text: 'Aligned tracks', shapeId: 2 },
        ],
        correctIndex: 1,
        initialIndex: 1,
      },
      { type: 'text', value: ' cleanly is better than ' },
      {
        type: 'slot',
        options: [
          { text: 'patching rails', shapeId: 0 },
          { text: 'to patch rails', shapeId: 1 },
          { text: 'patched rails', shapeId: 2 },
        ],
        correctIndex: 1,
        initialIndex: 0,
      },
      { type: 'text', value: '.' },
    ],
  },
  {
    id: 'comp-more-reliable',
    category: 'COMPARISON',
    ruleHint: 'Comparison (more ... than)',
    parts: [
      { type: 'text', value: '' },
      {
        type: 'slot',
        options: [
          { text: 'Testing signals', shapeId: 0 },
          { text: 'To test signals', shapeId: 1 },
          { text: 'Tested signals', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 1,
      },
      { type: 'text', value: ' is more reliable than ' },
      {
        type: 'slot',
        options: [
          { text: 'guessing timing', shapeId: 0 },
          { text: 'to guess timing', shapeId: 1 },
          { text: 'guessed timing', shapeId: 2 },
        ],
        correctIndex: 0,
        initialIndex: 0,
      },
      { type: 'text', value: '.' },
    ],
  },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Builds a balanced 10-segment route mixing Lists, Correlative Conjunctions,
 * and Comparisons in an escalating arc.
 */
export function buildRoute(totalSegments = 10): TrackSegmentDefinition[] {
  const lists = shuffle(SEGMENT_BANK.filter((s) => s.category === 'LIST'));
  const correlatives = shuffle(SEGMENT_BANK.filter((s) => s.category === 'CORRELATIVE'));
  const comparisons = shuffle(SEGMENT_BANK.filter((s) => s.category === 'COMPARISON'));

  const picked: TrackSegmentDefinition[] = [];
  // Order: 2 Lists -> 1 Correlative -> 1 Comparison -> repeat balanced mix
  const buckets = [lists, lists, correlatives, comparisons, lists, correlatives, comparisons, lists, correlatives, comparisons];
  const cursors = new Map<TrackSegmentDefinition[], number>([
    [lists, 0],
    [correlatives, 0],
    [comparisons, 0],
  ]);

  for (let i = 0; i < totalSegments; i++) {
    const bucket = buckets[i % buckets.length];
    const idx = cursors.get(bucket) ?? 0;
    picked.push(bucket[idx % bucket.length]);
    cursors.set(bucket, idx + 1);
  }
  return picked;
}
