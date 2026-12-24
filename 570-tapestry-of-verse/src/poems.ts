import { PoemSpec, RhymeLetter } from './types';

export const RHYME_COLORS: Record<RhymeLetter, { hex: number; css: string; glow: number; name: string }> = {
  A: { hex: 0xd94b3d, css: '#c93f32', glow: 0xf7b955, name: 'Crimson Gold' },
  B: { hex: 0x269296, css: '#217b7e', glow: 0x74e5e8, name: 'Teal Sapphire' },
  C: { hex: 0x8e4cb5, css: '#7c3f9e', glow: 0xd89eff, name: 'Royal Plum' },
  D: { hex: 0x35915f, css: '#2e7d52', glow: 0x83e8b0, name: 'Forest Emerald' },
};

export const ANTHOLOGY_POEMS: PoemSpec[] = [
  {
    id: 'haiku',
    index: 0,
    form: 'Haiku',
    title: 'Lantern on the Pond',
    meterLabel: '5-7-5 Syllables',
    rhymeSchemeLabel: 'A-B-C (Unrhymed)',
    availableLetters: ['A', 'B', 'C'],
    voltaHint: 'Look for the line where the warm scene suddenly shifts to winter chill.',
    meaningInsight:
      'Haiku uses a 5-7-5 syllable frame with unrhymed ends (A-B-C) to sharpen a single vivid image—then Line 3 delivers a seasonal turn (kireji) from warm lantern glow to sudden frost.',
    lines: [
      {
        rhyme: 'A',
        syllables: [
          { text: 'Gold', stressed: true },
          { text: 'en', stressed: false, joinPrev: true },
          { text: 'lan', stressed: true },
          { text: 'tern', stressed: false, joinPrev: true },
          { text: 'glows', stressed: true, isEndWord: true },
        ],
      },
      {
        rhyme: 'B',
        syllables: [
          { text: 'rip', stressed: true },
          { text: 'ples', stressed: false, joinPrev: true },
          { text: 'drift', stressed: true, hasKnot: true },
          { text: 'a', stressed: false },
          { text: 'cross', stressed: true, joinPrev: true },
          { text: 'the', stressed: false },
          { text: 'pond', stressed: true, isEndWord: true },
        ],
      },
      {
        rhyme: 'C',
        isVolta: true,
        syllables: [
          { text: 'sud', stressed: true },
          { text: 'den', stressed: false, joinPrev: true },
          { text: 'frost', stressed: true },
          { text: 'takes', stressed: false },
          { text: 'hold', stressed: true, isEndWord: true },
        ],
      },
    ],
  },
  {
    id: 'limerick',
    index: 1,
    form: 'Limerick',
    title: 'The Weaver of Looms',
    meterLabel: 'Bouncy 3-3-2-2-3 Beats',
    rhymeSchemeLabel: 'A-A-B-B-A',
    availableLetters: ['A', 'B'],
    voltaHint: 'Look for the final line that snaps back to the A rhyme for a playful twist.',
    meaningInsight:
      'Limericks pair an A-A-B-B-A rhyme scheme with bouncy triple-time beats; the two short B lines build comic suspense before Line 5 snaps back to A with the punchline.',
    lines: [
      {
        rhyme: 'A',
        syllables: [
          { text: 'A', stressed: false },
          { text: 'weav', stressed: true },
          { text: 'er', stressed: false, joinPrev: true },
          { text: 'who', stressed: false },
          { text: 'worked', stressed: true },
          { text: 'in', stressed: false },
          { text: 'the', stressed: false },
          { text: 'night', stressed: true, isEndWord: true },
        ],
      },
      {
        rhyme: 'A',
        syllables: [
          { text: 'spun', stressed: false },
          { text: 'rib', stressed: true },
          { text: 'bons', stressed: false, joinPrev: true },
          { text: 'of', stressed: false },
          { text: 'sil', stressed: true, hasKnot: true },
          { text: 'ver', stressed: false, joinPrev: true },
          { text: 'and', stressed: false },
          { text: 'light', stressed: true, isEndWord: true },
        ],
      },
      {
        rhyme: 'B',
        syllables: [
          { text: 'The', stressed: false },
          { text: 'threads', stressed: true },
          { text: 'start', stressed: false },
          { text: 'ed', stressed: false, joinPrev: true },
          { text: 'hum', stressed: true, isEndWord: true },
          { text: 'ming,', stressed: false, joinPrev: true, isEndWord: true },
        ],
      },
      {
        rhyme: 'B',
        syllables: [
          { text: 'a', stressed: false },
          { text: 'mel', stressed: true },
          { text: 'o', stressed: false, joinPrev: true },
          { text: 'dy', stressed: false, joinPrev: true },
          { text: 'strum', stressed: true, hasKnot: true, isEndWord: true },
          { text: 'ming,', stressed: false, joinPrev: true, isEndWord: true },
        ],
      },
      {
        rhyme: 'A',
        isVolta: true,
        syllables: [
          { text: 'till', stressed: false },
          { text: 'sun', stressed: true },
          { text: 'rise', stressed: false, joinPrev: true },
          { text: 'stole', stressed: false },
          { text: 'all', stressed: true },
          { text: 'of', stressed: false },
          { text: 'her', stressed: false },
          { text: 'sight', stressed: true, isEndWord: true },
        ],
      },
    ],
  },
  {
    id: 'sonnet',
    index: 2,
    form: 'Sonnet',
    title: 'The Loom of Autumn',
    meterLabel: 'Iambic (da-DUM)',
    rhymeSchemeLabel: 'A-B-A-B + C-C Volta',
    availableLetters: ['A', 'B', 'C'],
    voltaHint: 'Spot the Volta turn ("Yet still...") where alternating rhymes shift into a hopeful couplet.',
    meaningInsight:
      'Steady iambic meter (da-DUM) and alternating A-B-A-B rhymes mirror autumn’s quiet fading—until Line 5’s Volta ("Yet still") breaks into a bright C-C couplet of enduring hope.',
    lines: [
      {
        rhyme: 'A',
        syllables: [
          { text: 'The', stressed: false },
          { text: 'sum', stressed: true },
          { text: 'mer', stressed: false, joinPrev: true },
          { text: 'gold', stressed: true },
          { text: 'be', stressed: false },
          { text: 'gins', stressed: true, joinPrev: true },
          { text: 'to', stressed: false },
          { text: 'fade', stressed: true, isEndWord: true },
        ],
      },
      {
        rhyme: 'B',
        syllables: [
          { text: 'as', stressed: false },
          { text: 'au', stressed: true },
          { text: 'tumn', stressed: false, joinPrev: true },
          { text: 'winds', stressed: true },
          { text: 'be', stressed: false },
          { text: 'gin', stressed: true, joinPrev: true },
          { text: 'to', stressed: false },
          { text: 'blow', stressed: true, isEndWord: true },
        ],
      },
      {
        rhyme: 'A',
        syllables: [
          { text: 'We', stressed: false },
          { text: 'watch', stressed: true },
          { text: 'the', stressed: false },
          { text: 'leaves', stressed: true, hasKnot: true },
          { text: 'turn', stressed: false },
          { text: 'deep', stressed: true },
          { text: 'er', stressed: false, joinPrev: true },
          { text: 'shade', stressed: true, isEndWord: true },
        ],
      },
      {
        rhyme: 'B',
        syllables: [
          { text: 'and', stressed: false },
          { text: 'hide', stressed: true },
          { text: 'the', stressed: false },
          { text: 'path', stressed: true },
          { text: 'of', stressed: false },
          { text: 'sun', stressed: true },
          { text: 'be', stressed: false, isEndWord: true },
          { text: 'low', stressed: true, joinPrev: true, isEndWord: true },
        ],
      },
      {
        rhyme: 'C',
        isVolta: true,
        syllables: [
          { text: 'Yet', stressed: false },
          { text: 'still', stressed: true },
          { text: 'our', stressed: false },
          { text: 'loom', stressed: true, hasKnot: true },
          { text: 'will', stressed: false },
          { text: 'keep', stressed: true },
          { text: 'the', stressed: false },
          { text: 'spark', stressed: true, isEndWord: true },
        ],
      },
      {
        rhyme: 'C',
        syllables: [
          { text: 'and', stressed: false },
          { text: 'shine', stressed: true },
          { text: 'with', stressed: false },
          { text: 'gold', stressed: true },
          { text: 'a', stressed: false },
          { text: 'cross', stressed: true, joinPrev: true },
          { text: 'the', stressed: false },
          { text: 'dark', stressed: true, isEndWord: true },
        ],
      },
    ],
  },
  {
    id: 'free_verse',
    index: 3,
    form: 'Free Verse',
    title: 'Unbound Thread',
    meterLabel: 'Organic Shifting Rhythm',
    rhymeSchemeLabel: 'A-B-C-D (No Fixed Rhyme)',
    availableLetters: ['A', 'B', 'C', 'D'],
    voltaHint: 'Spot the abrupt, short line that breaks the flowing cadence to command stillness.',
    meaningInsight:
      'Free verse releases fixed rhyme (A-B-C-D) and uniform meter so line length itself carries meaning: Line 3’s sudden two-word break ("Stop. Listen.") creates an unmistakable hush.',
    lines: [
      {
        rhyme: 'A',
        syllables: [
          { text: 'No', stressed: false },
          { text: 'rule', stressed: true },
          { text: 'can', stressed: false },
          { text: 'bind', stressed: true },
          { text: 'the', stressed: false },
          { text: 'o', stressed: true, hasKnot: true },
          { text: 'cean', stressed: false, joinPrev: true },
          { text: 'tide', stressed: true, isEndWord: true },
        ],
      },
      {
        rhyme: 'B',
        syllables: [
          { text: 'or', stressed: false },
          { text: 'mea', stressed: true },
          { text: 'sure', stressed: false, joinPrev: true },
          { text: 'how', stressed: false },
          { text: 'the', stressed: false },
          { text: 'wild', stressed: true },
          { text: 'wind', stressed: false },
          { text: 'speaks', stressed: true, isEndWord: true },
        ],
      },
      {
        rhyme: 'C',
        isVolta: true,
        syllables: [
          { text: 'Stop.', stressed: true },
          { text: 'Lis', stressed: true, isEndWord: true },
          { text: 'ten.', stressed: false, joinPrev: true, isEndWord: true },
        ],
      },
      {
        rhyme: 'D',
        syllables: [
          { text: 'E', stressed: true },
          { text: 'ven', stressed: false, joinPrev: true },
          { text: 'si', stressed: true },
          { text: 'lence', stressed: false, joinPrev: true },
          { text: 'weaves', stressed: true, hasKnot: true },
          { text: 'its', stressed: false },
          { text: 'own', stressed: false },
          { text: 'song', stressed: true, isEndWord: true },
        ],
      },
    ],
  },
];

export function countPoemTargets(poem: PoemSpec): {
  knots: number;
  rhymes: number;
  beats: number;
  volta: number;
} {
  let knots = 0;
  let beats = 0;
  for (const line of poem.lines) {
    for (const syl of line.syllables) {
      if (syl.hasKnot) knots++;
      if (syl.stressed) beats++;
    }
  }
  return {
    knots,
    rhymes: poem.lines.length,
    beats,
    volta: 1,
  };
}
