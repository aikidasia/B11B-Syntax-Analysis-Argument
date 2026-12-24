import type { AnalogyTypeId, AnalogyTypeMeta, TumblerOption, VaultPuzzle, WordPair } from '../types';

export const ANALOGY_TYPES: Record<AnalogyTypeId, AnalogyTypeMeta> = {
  tool_user: {
    id: 'tool_user',
    label: 'Tool : User',
    shortLabel: 'Tool : User',
    description: 'Instrument used by a professional',
    directional: true,
    accentHex: '#ffbe4f',
    accentColor: 0xffbe4f,
  },
  part_whole: {
    id: 'part_whole',
    label: 'Part : Whole',
    shortLabel: 'Part : Whole',
    description: 'Component belonging to a larger whole',
    directional: true,
    accentHex: '#f5a642',
    accentColor: 0xf5a642,
  },
  cause_effect: {
    id: 'cause_effect',
    label: 'Cause : Effect',
    shortLabel: 'Cause : Effect',
    description: 'Action or event that produces a result',
    directional: true,
    accentHex: '#ff8a5c',
    accentColor: 0xff8a5c,
  },
  degree: {
    id: 'degree',
    label: 'Degree : Intensity',
    shortLabel: 'Degree',
    description: 'Milder form scaling to an extreme',
    directional: true,
    accentHex: '#57e2ff',
    accentColor: 0x57e2ff,
  },
  function: {
    id: 'function',
    label: 'Function : Purpose',
    shortLabel: 'Function',
    description: 'Object paired with what it measures or does',
    directional: true,
    accentHex: '#4be3c1',
    accentColor: 0x4be3c1,
  },
  antonym: {
    id: 'antonym',
    label: 'Antonym',
    shortLabel: 'Antonym',
    description: 'Words with opposite meanings',
    directional: false,
    accentHex: '#ff7fa8',
    accentColor: 0xff7fa8,
  },
  synonym: {
    id: 'synonym',
    label: 'Synonym',
    shortLabel: 'Synonym',
    description: 'Words with nearly the same meaning',
    directional: false,
    accentHex: '#52f09c',
    accentColor: 0x52f09c,
  },
  category_example: {
    id: 'category_example',
    label: 'Category : Example',
    shortLabel: 'Category',
    description: 'Broad class paired with a specific member',
    directional: true,
    accentHex: '#c7a4ff',
    accentColor: 0xc7a4ff,
  },
};

export const ALL_ANALOGY_TYPE_IDS: AnalogyTypeId[] = [
  'tool_user',
  'part_whole',
  'cause_effect',
  'degree',
  'function',
  'antonym',
  'synonym',
  'category_example',
];

export const WORD_PAIR_BANK: WordPair[] = [
  // 1. Tool : User
  { first: 'scalpel', second: 'surgeon', type: 'tool_user', hint: 'Instrument' },
  { first: 'brush', second: 'painter', type: 'tool_user', hint: 'Instrument' },
  { first: 'telescope', second: 'astronomer', type: 'tool_user', hint: 'Instrument' },
  { first: 'gavel', second: 'judge', type: 'tool_user', hint: 'Instrument' },
  { first: 'stethoscope', second: 'physician', type: 'tool_user', hint: 'Instrument' },
  { first: 'chisel', second: 'sculptor', type: 'tool_user', hint: 'Instrument' },
  { first: 'anvil', second: 'blacksmith', type: 'tool_user', hint: 'Instrument' },
  { first: 'baton', second: 'conductor', type: 'tool_user', hint: 'Instrument' },
  { first: 'trowel', second: 'gardener', type: 'tool_user', hint: 'Instrument' },
  { first: 'sextant', second: 'navigator', type: 'tool_user', hint: 'Instrument' },
  { first: 'wrench', second: 'mechanic', type: 'tool_user', hint: 'Instrument' },

  // 2. Part : Whole
  { first: 'petal', second: 'flower', type: 'part_whole', hint: 'Piece' },
  { first: 'spoke', second: 'wheel', type: 'part_whole', hint: 'Piece' },
  { first: 'stanza', second: 'poem', type: 'part_whole', hint: 'Piece' },
  { first: 'chapter', second: 'novel', type: 'part_whole', hint: 'Piece' },
  { first: 'rung', second: 'ladder', type: 'part_whole', hint: 'Piece' },
  { first: 'constellation', second: 'galaxy', type: 'part_whole', hint: 'Piece' },
  { first: 'nucleus', second: 'cell', type: 'part_whole', hint: 'Piece' },
  { first: 'arch', second: 'bridge', type: 'part_whole', hint: 'Piece' },
  { first: 'pendulum', second: 'clock', type: 'part_whole', hint: 'Piece' },
  { first: 'hull', second: 'ship', type: 'part_whole', hint: 'Piece' },
  { first: 'blade', second: 'turbine', type: 'part_whole', hint: 'Piece' },

  // 3. Cause : Effect
  { first: 'spark', second: 'fire', type: 'cause_effect', hint: 'Trigger' },
  { first: 'drought', second: 'famine', type: 'cause_effect', hint: 'Trigger' },
  { first: 'friction', second: 'heat', type: 'cause_effect', hint: 'Trigger' },
  { first: 'earthquake', second: 'tsunami', type: 'cause_effect', hint: 'Trigger' },
  { first: 'virus', second: 'infection', type: 'cause_effect', hint: 'Trigger' },
  { first: 'erosion', second: 'canyon', type: 'cause_effect', hint: 'Trigger' },
  { first: 'negligence', second: 'accident', type: 'cause_effect', hint: 'Trigger' },
  { first: 'gravity', second: 'orbit', type: 'cause_effect', hint: 'Trigger' },
  { first: 'practice', second: 'mastery', type: 'cause_effect', hint: 'Trigger' },
  { first: 'moisture', second: 'rust', type: 'cause_effect', hint: 'Trigger' },
  { first: 'frost', second: 'wither', type: 'cause_effect', hint: 'Trigger' },

  // 4. Degree / Intensity
  { first: 'drizzle', second: 'downpour', type: 'degree', hint: 'Intensity' },
  { first: 'breeze', second: 'hurricane', type: 'degree', hint: 'Intensity' },
  { first: 'chuckle', second: 'roar', type: 'degree', hint: 'Intensity' },
  { first: 'warm', second: 'scorching', type: 'degree', hint: 'Intensity' },
  { first: 'chilly', second: 'frigid', type: 'degree', hint: 'Intensity' },
  { first: 'annoyed', second: 'furious', type: 'degree', hint: 'Intensity' },
  { first: 'pebble', second: 'boulder', type: 'degree', hint: 'Intensity' },
  { first: 'whisper', second: 'bellow', type: 'degree', hint: 'Intensity' },
  { first: 'jog', second: 'sprint', type: 'degree', hint: 'Intensity' },
  { first: 'ripple', second: 'tidal wave', type: 'degree', hint: 'Intensity' },
  { first: 'sip', second: 'gulp', type: 'degree', hint: 'Intensity' },

  // 5. Function / Purpose
  { first: 'thermometer', second: 'temperature', type: 'function', hint: 'Purpose' },
  { first: 'compass', second: 'direction', type: 'function', hint: 'Purpose' },
  { first: 'barometer', second: 'pressure', type: 'function', hint: 'Purpose' },
  { first: 'anchor', second: 'stability', type: 'function', hint: 'Purpose' },
  { first: 'shield', second: 'protection', type: 'function', hint: 'Purpose' },
  { first: 'sieve', second: 'filtering', type: 'function', hint: 'Purpose' },
  { first: 'glossary', second: 'definitions', type: 'function', hint: 'Purpose' },
  { first: 'lighthouse', second: 'guidance', type: 'function', hint: 'Purpose' },
  { first: 'odometer', second: 'distance', type: 'function', hint: 'Purpose' },
  { first: 'prism', second: 'refraction', type: 'function', hint: 'Purpose' },
  { first: 'furnace', second: 'heating', type: 'function', hint: 'Purpose' },

  // 6. Antonym
  { first: 'scarce', second: 'abundant', type: 'antonym', hint: 'Opposite' },
  { first: 'fragile', second: 'sturdy', type: 'antonym', hint: 'Opposite' },
  { first: 'ancient', second: 'modern', type: 'antonym', hint: 'Opposite' },
  { first: 'opaque', second: 'transparent', type: 'antonym', hint: 'Opposite' },
  { first: 'cautious', second: 'reckless', type: 'antonym', hint: 'Opposite' },
  { first: 'expand', second: 'contract', type: 'antonym', hint: 'Opposite' },
  { first: 'humble', second: 'arrogant', type: 'antonym', hint: 'Opposite' },
  { first: 'vivid', second: 'faded', type: 'antonym', hint: 'Opposite' },
  { first: 'ascend', second: 'descend', type: 'antonym', hint: 'Opposite' },
  { first: 'permanent', second: 'temporary', type: 'antonym', hint: 'Opposite' },
  { first: 'chaos', second: 'order', type: 'antonym', hint: 'Opposite' },

  // 7. Synonym
  { first: 'tranquil', second: 'peaceful', type: 'synonym', hint: 'Alike' },
  { first: 'swift', second: 'rapid', type: 'synonym', hint: 'Alike' },
  { first: 'keen', second: 'sharp', type: 'synonym', hint: 'Alike' },
  { first: 'peculiar', second: 'unusual', type: 'synonym', hint: 'Alike' },
  { first: 'resilient', second: 'tough', type: 'synonym', hint: 'Alike' },
  { first: 'luminous', second: 'radiant', type: 'synonym', hint: 'Alike' },
  { first: 'reluctant', second: 'hesitant', type: 'synonym', hint: 'Alike' },
  { first: 'vast', second: 'immense', type: 'synonym', hint: 'Alike' },
  { first: 'clever', second: 'ingenious', type: 'synonym', hint: 'Alike' },
  { first: 'weary', second: 'exhausted', type: 'synonym', hint: 'Alike' },
  { first: 'precise', second: 'exact', type: 'synonym', hint: 'Alike' },

  // 8. Category : Example
  { first: 'mammal', second: 'whale', type: 'category_example', hint: 'Group' },
  { first: 'reptile', second: 'iguana', type: 'category_example', hint: 'Group' },
  { first: 'metal', second: 'copper', type: 'category_example', hint: 'Group' },
  { first: 'polygon', second: 'hexagon', type: 'category_example', hint: 'Group' },
  { first: 'citrus', second: 'tangerine', type: 'category_example', hint: 'Group' },
  { first: 'gemstone', second: 'emerald', type: 'category_example', hint: 'Group' },
  { first: 'currency', second: 'euro', type: 'category_example', hint: 'Group' },
  { first: 'planet', second: 'neptune', type: 'category_example', hint: 'Group' },
  { first: 'herb', second: 'rosemary', type: 'category_example', hint: 'Group' },
  { first: 'constellation', second: 'orion', type: 'category_example', hint: 'Group' },
  { first: 'woodwind', second: 'clarinet', type: 'category_example', hint: 'Group' },
];

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildRightOptions(
  targetType: AnalogyTypeId,
  excludePair: WordPair,
  excludeRightFirst?: string
): TumblerOption[] {
  const sameType = WORD_PAIR_BANK.filter(
    (p) =>
      p.type === targetType &&
      p.first !== excludePair.first &&
      p.first !== excludeRightFirst
  );
  const pickedCorrect = sameType[Math.floor(Math.random() * sameType.length)];

  const options: TumblerOption[] = [
    {
      first: pickedCorrect.first,
      second: pickedCorrect.second,
      isCorrect: true,
      isReversedDistractor: false,
      actualType: targetType,
    },
  ];

  // Add reversed-order distractors for directional analogy types
  const meta = ANALOGY_TYPES[targetType];
  if (meta.directional) {
    const remainingSame = shuffle(sameType.filter((p) => p.first !== pickedCorrect.first));
    // Reversed version of the correct pair or another pair of the same type
    const revSource1 = remainingSame[0] ?? pickedCorrect;
    options.push({
      first: revSource1.second,
      second: revSource1.first,
      isCorrect: false,
      isReversedDistractor: true,
      actualType: targetType,
    });
    if (remainingSame[1]) {
      options.push({
        first: remainingSame[1].second,
        second: remainingSame[1].first,
        isCorrect: false,
        isReversedDistractor: true,
        actualType: targetType,
      });
    }
  }

  // Fill remaining slots up to 5 total tumbler faces with other analogy types
  const otherPairs = shuffle(WORD_PAIR_BANK.filter((p) => p.type !== targetType));
  for (const op of otherPairs) {
    if (options.length >= 5) break;
    options.push({
      first: op.first,
      second: op.second,
      isCorrect: false,
      isReversedDistractor: false,
      actualType: op.type,
    });
  }

  // Shuffle so the correct option isn't always at index 0
  const shuffled = shuffle(options);
  if (shuffled[0].isCorrect && shuffled.length > 1) {
    const swapIdx = 1 + Math.floor(Math.random() * (shuffled.length - 1));
    [shuffled[0], shuffled[swapIdx]] = [shuffled[swapIdx], shuffled[0]];
  }
  return shuffled;
}

export function generateVaultPuzzle(
  vaultNumber: number,
  tutorialEnabled: boolean,
  recentKeys: Set<string>
): VaultPuzzle {
  // Guided Tutorial Vaults 1 & 2
  if (tutorialEnabled && vaultNumber === 1) {
    const leftPair = WORD_PAIR_BANK[0]; // scalpel : surgeon
    const bridgeOptions: AnalogyTypeId[] = ['tool_user', 'part_whole', 'cause_effect', 'antonym'];
    const rightOptions: TumblerOption[] = [
      { first: 'painter', second: 'brush', isCorrect: false, isReversedDistractor: true, actualType: 'tool_user' },
      { first: 'petal', second: 'flower', isCorrect: false, isReversedDistractor: false, actualType: 'part_whole' },
      { first: 'brush', second: 'painter', isCorrect: true, isReversedDistractor: false, actualType: 'tool_user' },
      { first: 'spark', second: 'fire', isCorrect: false, isReversedDistractor: false, actualType: 'cause_effect' },
      { first: 'scarce', second: 'abundant', isCorrect: false, isReversedDistractor: false, actualType: 'antonym' },
    ];
    return {
      vaultNumber,
      isTutorial: true,
      isRusted: false,
      rustStage: 0,
      rustTotal: 1,
      leftPair,
      bridgeOptions,
      rightOptions,
      tutorialHint: leftPair.hint,
    };
  }

  if (tutorialEnabled && vaultNumber === 2) {
    const leftPair = WORD_PAIR_BANK.find((p) => p.first === 'petal')!; // petal : flower
    const bridgeOptions: AnalogyTypeId[] = ['part_whole', 'degree', 'synonym', 'function'];
    const rightOptions: TumblerOption[] = [
      { first: 'wheel', second: 'spoke', isCorrect: false, isReversedDistractor: true, actualType: 'part_whole' },
      { first: 'drizzle', second: 'downpour', isCorrect: false, isReversedDistractor: false, actualType: 'degree' },
      { first: 'spoke', second: 'wheel', isCorrect: true, isReversedDistractor: false, actualType: 'part_whole' },
      { first: 'tranquil', second: 'peaceful', isCorrect: false, isReversedDistractor: false, actualType: 'synonym' },
      { first: 'compass', second: 'direction', isCorrect: false, isReversedDistractor: false, actualType: 'function' },
    ];
    return {
      vaultNumber,
      isTutorial: true,
      isRusted: false,
      rustStage: 0,
      rustTotal: 1,
      leftPair,
      bridgeOptions,
      rightOptions,
      tutorialHint: leftPair.hint,
    };
  }

  // Rotate through all 8 analogy types cleanly so every player experiences all 8
  const targetType = ALL_ANALOGY_TYPE_IDS[(vaultNumber - 1) % ALL_ANALOGY_TYPE_IDS.length];
  let candidates = WORD_PAIR_BANK.filter(
    (p) => p.type === targetType && !recentKeys.has(`${p.first}:${p.second}`)
  );
  if (candidates.length === 0) {
    candidates = WORD_PAIR_BANK.filter((p) => p.type === targetType);
  }
  const leftPair = candidates[Math.floor(Math.random() * candidates.length)];

  // Scale bridge choices: 4 on vaults 1-3, 6 on vaults 4-6, all 8 on vaults 7+
  const bridgeCount = vaultNumber <= 3 ? 4 : vaultNumber <= 6 ? 6 : 8;
  const otherTypes = shuffle(ALL_ANALOGY_TYPE_IDS.filter((id) => id !== targetType)).slice(
    0,
    bridgeCount - 1
  );
  const bridgeOptions = shuffle([targetType, ...otherTypes]);

  // Rusted tumblers appear every 3rd vault starting at Vault 3
  const isRusted = vaultNumber >= 3 && (vaultNumber % 3 === 0 || (vaultNumber >= 7 && Math.random() < 0.35));
  const rustTotal = isRusted ? 2 : 1;

  const rightOptions = buildRightOptions(targetType, leftPair);

  return {
    vaultNumber,
    isTutorial: tutorialEnabled && vaultNumber <= 2,
    isRusted,
    rustStage: 0,
    rustTotal,
    leftPair,
    bridgeOptions,
    rightOptions,
    tutorialHint: leftPair.hint,
  };
}
