import type { SentenceItem, ShiftConfig, VerbalType } from '../types';

export const VAULT_META: Record<
  VerbalType,
  {
    label: string;
    shortLabel: string;
    roleTag: string;
    keyHint: string;
    colorHex: number;
    cssColor: string;
    darkHex: number;
    textureKey: string;
    stampWord: string;
  }
> = {
  gerund: {
    label: 'GERUND',
    shortLabel: 'Gerund',
    roleTag: 'Noun Disguise ("it" test)',
    keyHint: '1',
    colorHex: 0x149696,
    cssColor: '#149696',
    darkHex: 0x0b575a,
    textureKey: 'vault_gerund',
    stampWord: 'UNMASKED!',
  },
  participle: {
    label: 'PARTICIPLE',
    shortLabel: 'Participle',
    roleTag: 'Adjective (describes noun)',
    keyHint: '2',
    colorHex: 0xe08215,
    cssColor: '#e08215',
    darkHex: 0x8a4807,
    textureKey: 'vault_participle',
    stampWord: 'VERIFIED!',
  },
  infinitive: {
    label: 'INFINITIVE',
    shortLabel: 'Infinitive',
    roleTag: 'to + base verb',
    keyHint: '3',
    colorHex: 0x9333ea,
    cssColor: '#9333ea',
    darkHex: 0x581c87,
    textureKey: 'vault_infinitive',
    stampWord: 'CASE SOLVED!',
  },
};

export const SENTENCE_BANK: SentenceItem[] = [
  // ==================== GERUNDS (NOUN DISGUISE) ====================
  {
    id: 'g01',
    before: '',
    verbal: 'Swimming',
    after: ' is my favorite summer sport.',
    answer: 'gerund',
    difficulty: 1,
    xrayTest: 'Replace with "it": "It is my favorite summer sport." ✓ → Acts as a NOUN!',
    tipOnWrong: '"Swimming" is the subject of the sentence — swap in "it" to spot a Gerund!',
  },
  {
    id: 'g02',
    before: 'She enjoys ',
    verbal: 'painting',
    after: ' watercolor landscapes.',
    answer: 'gerund',
    difficulty: 1,
    xrayTest: 'Replace with "it": "She enjoys it." ✓ → Direct object NOUN!',
    tipOnWrong: '"painting" answers "enjoys what?" — a verb-in-disguise acting as a noun is a Gerund!',
  },
  {
    id: 'g03',
    before: 'Before ',
    verbal: 'leaving',
    after: ', lock the evidence locker.',
    answer: 'gerund',
    difficulty: 2,
    xrayTest: 'Object of "before": "Before it, lock the locker." ✓ → NOUN role!',
    tipOnWrong: 'After a preposition like "Before", an -ing word acting as a noun is a Gerund!',
  },
  {
    id: 'g04',
    before: 'His biggest hobby is ',
    verbal: 'collecting',
    after: ' vintage badges.',
    answer: 'gerund',
    difficulty: 2,
    xrayTest: 'Replace with "it": "His biggest hobby is it." ✓ → Predicate NOUN!',
    tipOnWrong: '"collecting" names the hobby (a thing!), so it wears the Gerund noun disguise.',
  },
  {
    id: 'g05',
    before: '',
    verbal: 'Whispering',
    after: ' in the library broke the silence.',
    answer: 'gerund',
    difficulty: 2,
    isMixUp: true,
    scrambledClue: 'DECOY ALERT: Looks like a describer? Scan with X-Ray!',
    xrayTest: 'Replace with "it": "It broke the silence." ✓ → Subject NOUN!',
    tipOnWrong: 'Sneaky mix-up! Here "Whispering" is the subject doing the breaking — Gerund!',
  },
  {
    id: 'g06',
    before: 'Detective Maya practiced ',
    verbal: 'decoding',
    after: ' secret ciphers.',
    answer: 'gerund',
    difficulty: 1,
    xrayTest: 'Replace with "it": "Maya practiced it." ✓ → Direct object NOUN!',
    tipOnWrong: '"decoding" is the thing Maya practiced — that makes it a Gerund!',
  },
  {
    id: 'g07',
    before: 'They talked about ',
    verbal: 'traveling',
    after: ' to the coast.',
    answer: 'gerund',
    difficulty: 1,
    xrayTest: 'Object of "about": "They talked about it." ✓ → NOUN role!',
    tipOnWrong: 'Follows the preposition "about" as a thing they discussed — Gerund!',
  },
  {
    id: 'g08',
    before: '',
    verbal: 'Sketching',
    after: ' suspects requires a sharp eye.',
    answer: 'gerund',
    difficulty: 1,
    xrayTest: 'Replace with "it": "It requires a sharp eye." ✓ → Subject NOUN!',
    tipOnWrong: '"Sketching" is the subject of "requires" — swap in "it" for a Gerund!',
  },
  {
    id: 'g09',
    before: 'We finished ',
    verbal: 'dusting',
    after: ' the vault for prints.',
    answer: 'gerund',
    difficulty: 2,
    xrayTest: 'Replace with "it": "We finished it." ✓ → Direct object NOUN!',
    tipOnWrong: '"dusting" names what we finished — a classic Gerund!',
  },
  {
    id: 'g10',
    before: 'Without ',
    verbal: 'hesitating',
    after: ', the owl opened the dossier.',
    answer: 'gerund',
    difficulty: 2,
    xrayTest: 'Object of "Without": "Without it, the owl opened..." ✓ → NOUN!',
    tipOnWrong: 'After "Without", "hesitating" acts as a noun — send it to the Gerund Vault!',
  },
  {
    id: 'g11',
    before: '',
    verbal: 'Running',
    after: ' every morning builds stamina.',
    answer: 'gerund',
    difficulty: 2,
    isMixUp: true,
    scrambledClue: 'MIX-UP! Compare with "Running water" — check the role!',
    xrayTest: 'Replace with "it": "It builds stamina." ✓ → Subject NOUN!',
    tipOnWrong: 'Tricky twin! "Running" here is the subject activity ("It builds stamina") — Gerund!',
  },
  {
    id: 'g12',
    before: '',
    verbal: 'Baking',
    after: ' sourdough became his weekend mission.',
    answer: 'gerund',
    difficulty: 1,
    xrayTest: 'Replace with "it": "It became his mission." ✓ → Subject NOUN!',
    tipOnWrong: '"Baking" is the subject of "became", acting as a noun — Gerund!',
  },
  {
    id: 'g13',
    before: 'Thank you for ',
    verbal: 'solving',
    after: ' the mystery so fast.',
    answer: 'gerund',
    difficulty: 2,
    xrayTest: 'Object of "for": "Thank you for it." ✓ → NOUN role!',
    tipOnWrong: 'Right after "for", "solving" names the action you are thanked for — Gerund!',
  },
  {
    id: 'g14',
    before: '',
    verbal: 'Juggling',
    after: ' three clues at once is tricky.',
    answer: 'gerund',
    difficulty: 2,
    xrayTest: 'Replace with "it": "It is tricky." ✓ → Subject NOUN!',
    tipOnWrong: '"Juggling" is the subject of "is tricky" — passes the "it" test → Gerund!',
  },
  {
    id: 'g15',
    before: 'The witness admitted ',
    verbal: 'hiding',
    after: ' the golden key.',
    answer: 'gerund',
    difficulty: 3,
    isMixUp: true,
    scrambledClue: 'SCRAMBLED FILE: Is "hiding" describing the key or naming an act?',
    xrayTest: 'Replace with "it": "The witness admitted it." ✓ → Object NOUN!',
    tipOnWrong: 'The witness admitted the act of hiding ("admitted it") — that is a Gerund!',
  },
  {
    id: 'g16',
    before: '',
    verbal: 'Singing',
    after: ' off-key startled the alley cats.',
    answer: 'gerund',
    difficulty: 3,
    xrayTest: 'Replace with "it": "It startled the alley cats." ✓ → Subject NOUN!',
    tipOnWrong: '"Singing" is the subject that startled the cats — Gerund!',
  },

  // ==================== PARTICIPLES (ADJECTIVE DISGUISE) ====================
  {
    id: 'p01',
    before: 'The ',
    verbal: 'barking',
    after: ' dog alerted the night guard.',
    answer: 'participle',
    difficulty: 1,
    xrayTest: 'Describes a noun? "barking" modifies "dog" ✓ → Acts as ADJECTIVE!',
    tipOnWrong: '"barking" tells us WHICH dog — a verbal acting as an adjective is a Participle!',
  },
  {
    id: 'p02',
    before: 'A ',
    verbal: 'flickering',
    after: ' lantern lit the dusty hallway.',
    answer: 'participle',
    difficulty: 1,
    xrayTest: 'Describes a noun? "flickering" modifies "lantern" ✓ → ADJECTIVE!',
    tipOnWrong: '"flickering" describes the lantern! Adjectives in verbal disguise are Participles.',
  },
  {
    id: 'p03',
    before: 'She picked up the ',
    verbal: 'shattered',
    after: ' magnifying glass.',
    answer: 'participle',
    difficulty: 1,
    xrayTest: 'Past participle: "shattered" describes "glass" ✓ → ADJECTIVE!',
    tipOnWrong: 'Participles can end in -ed too! "shattered" describes the glass → Participle!',
  },
  {
    id: 'p04',
    before: 'The ',
    verbal: 'glowing',
    after: ' clues revealed a hidden message.',
    answer: 'participle',
    difficulty: 1,
    xrayTest: 'Describes a noun? "glowing" modifies "clues" ✓ → ADJECTIVE!',
    tipOnWrong: '"glowing" describes the noun "clues" — route it to the Participle Vault!',
  },
  {
    id: 'p05',
    before: '',
    verbal: 'Exhausted',
    after: ' by the chase, the runner sat down.',
    answer: 'participle',
    difficulty: 2,
    isMixUp: true,
    scrambledClue: 'DECOY ALERT: Starts the sentence! Does it describe "runner"?',
    xrayTest: 'Describes a noun? "Exhausted" modifies "runner" ✓ → ADJECTIVE!',
    tipOnWrong: 'Intro participial phrase! "Exhausted" describes the runner → Participle!',
  },
  {
    id: 'p06',
    before: 'Watch out for that ',
    verbal: 'creaking',
    after: ' door near the vault.',
    answer: 'participle',
    difficulty: 1,
    xrayTest: 'Describes a noun? "creaking" modifies "door" ✓ → ADJECTIVE!',
    tipOnWrong: '"creaking" describes the door, not a thing by itself — Participle!',
  },
  {
    id: 'p07',
    before: 'The ',
    verbal: 'stolen',
    after: ' blueprint was taped under the desk.',
    answer: 'participle',
    difficulty: 2,
    xrayTest: 'Past participle: "stolen" describes "blueprint" ✓ → ADJECTIVE!',
    tipOnWrong: '"stolen" is an irregular past participle modifying "blueprint" → Participle!',
  },
  {
    id: 'p08',
    before: '',
    verbal: 'Running',
    after: ' water echoed through the old pipes.',
    answer: 'participle',
    difficulty: 2,
    isMixUp: true,
    scrambledClue: 'MIX-UP! Can you say "It water"? Check what "Running" describes!',
    xrayTest: 'Describes a noun? "Running" modifies "water" ✓ → ADJECTIVE!',
    tipOnWrong: 'Gotcha! You cannot say "It water" — "Running" describes the water → Participle!',
  },
  {
    id: 'p09',
    before: 'A ',
    verbal: 'smiling',
    after: ' suspect rarely fools Inspector Quill.',
    answer: 'participle',
    difficulty: 1,
    xrayTest: 'Describes a noun? "smiling" modifies "suspect" ✓ → ADJECTIVE!',
    tipOnWrong: '"smiling" describes the suspect — that is the Participle adjective disguise!',
  },
  {
    id: 'p10',
    before: '',
    verbal: 'Frozen',
    after: ' in surprise, Leo dropped his notebook.',
    answer: 'participle',
    difficulty: 3,
    xrayTest: 'Describes a noun? "Frozen" modifies "Leo" ✓ → ADJECTIVE!',
    tipOnWrong: '"Frozen" tells us how Leo looked — a past Participle describing a noun!',
  },
  {
    id: 'p11',
    before: 'The ',
    verbal: 'cracked',
    after: ' teacup held a tiny folded note.',
    answer: 'participle',
    difficulty: 1,
    xrayTest: 'Describes a noun? "cracked" modifies "teacup" ✓ → ADJECTIVE!',
    tipOnWrong: '"cracked" describes the teacup — Participle!',
  },
  {
    id: 'p12',
    before: '',
    verbal: 'Whispering',
    after: ' winds rattled the academy shutters.',
    answer: 'participle',
    difficulty: 3,
    isMixUp: true,
    scrambledClue: 'MIX-UP! Is "Whispering" a noun or describing "winds"?',
    xrayTest: 'Describes a noun? "Whispering" modifies "winds" ✓ → ADJECTIVE!',
    tipOnWrong: 'Sneaky twin! Here "Whispering" describes "winds" (not "It winds") → Participle!',
  },
  {
    id: 'p13',
    before: 'The ',
    verbal: 'painted',
    after: ' mask hung on the brass coat rack.',
    answer: 'participle',
    difficulty: 2,
    xrayTest: 'Describes a noun? "painted" modifies "mask" ✓ → ADJECTIVE!',
    tipOnWrong: '"painted" describes the mask — Participle!',
  },
  {
    id: 'p14',
    before: '',
    verbal: 'Barking',
    after: ' loudly, the terrier chased the shadow.',
    answer: 'participle',
    difficulty: 3,
    isMixUp: true,
    scrambledClue: 'SCRAMBLED FILE: Comma after the phrase — who is barking?',
    xrayTest: 'Describes a noun? "Barking loudly" modifies "terrier" ✓ → ADJECTIVE!',
    tipOnWrong: '"Barking loudly" describes the terrier — a participial phrase → Participle!',
  },
  {
    id: 'p15',
    before: 'The ',
    verbal: 'bubbling',
    after: ' potion turned bright emerald green.',
    answer: 'participle',
    difficulty: 2,
    xrayTest: 'Describes a noun? "bubbling" modifies "potion" ✓ → ADJECTIVE!',
    tipOnWrong: '"bubbling" modifies "potion" — Participle!',
  },
  {
    id: 'p16',
    before: '',
    verbal: 'Hidden',
    after: ' behind the clock, the switch clicked open.',
    answer: 'participle',
    difficulty: 3,
    xrayTest: 'Describes a noun? "Hidden" modifies "switch" ✓ → ADJECTIVE!',
    tipOnWrong: '"Hidden" describes the switch — past Participle!',
  },

  // ==================== INFINITIVES (TO + BASE VERB) ====================
  {
    id: 'i01',
    before: 'She loves ',
    verbal: 'to read',
    after: ' detective novels at night.',
    answer: 'infinitive',
    difficulty: 1,
    xrayTest: '"to" + base verb ("read") ✓ → Infinitive acting as a noun!',
    tipOnWrong: '"to + base verb" ("to read") is always an Infinitive!',
  },
  {
    id: 'i02',
    before: '',
    verbal: 'To solve',
    after: ' the puzzle, check the brass dial.',
    answer: 'infinitive',
    difficulty: 1,
    xrayTest: '"to" + base verb ("solve") ✓ → Infinitive acting as an adverb!',
    tipOnWrong: '"To solve" is "to + base verb" explaining why — Infinitive Vault!',
  },
  {
    id: 'i03',
    before: 'He has a secret plan ',
    verbal: 'to test',
    after: ' tomorrow.',
    answer: 'infinitive',
    difficulty: 2,
    xrayTest: '"to" + base verb ("test") ✓ → Infinitive describing "plan"!',
    tipOnWrong: 'Even when it describes a noun, "to + base verb" ("to test") is an Infinitive!',
  },
  {
    id: 'i04',
    before: 'Our mission is ',
    verbal: 'to unmask',
    after: ' every verbal.',
    answer: 'infinitive',
    difficulty: 1,
    xrayTest: '"to" + base verb ("unmask") ✓ → Infinitive acting as a noun!',
    tipOnWrong: 'Spot "to + base verb" ("to unmask")? Straight to the Infinitive Vault!',
  },
  {
    id: 'i05',
    before: 'They hurried ',
    verbal: 'to catch',
    after: ' the last express train.',
    answer: 'infinitive',
    difficulty: 1,
    xrayTest: '"to" + base verb ("catch") ✓ → Infinitive explaining why!',
    tipOnWrong: '"to catch" is "to + base verb" — classic Infinitive!',
  },
  {
    id: 'i06',
    before: '',
    verbal: 'To hesitate',
    after: ' now could cost us the case.',
    answer: 'infinitive',
    difficulty: 2,
    isMixUp: true,
    scrambledClue: 'DECOY ALERT: Acting as the subject! Is it -ing or to + verb?',
    xrayTest: '"to" + base verb ("hesitate") ✓ → Infinitive as subject!',
    tipOnWrong: 'Both gerunds and infinitives can be subjects — "To hesitate" is "to + verb" → Infinitive!',
  },
  {
    id: 'i07',
    before: 'I brought a lantern ',
    verbal: 'to light',
    after: ' the corridor.',
    answer: 'infinitive',
    difficulty: 2,
    xrayTest: '"to" + base verb ("light") ✓ → Infinitive showing purpose!',
    tipOnWrong: '"to light" = "to" + action verb "light" → Infinitive!',
  },
  {
    id: 'i08',
    before: 'The rookie wanted ',
    verbal: 'to inspect',
    after: ' the top hat.',
    answer: 'infinitive',
    difficulty: 1,
    xrayTest: '"to" + base verb ("inspect") ✓ → Infinitive as direct object!',
    tipOnWrong: '"to inspect" is "to + base verb" — Infinitive Vault!',
  },
  {
    id: 'i09',
    before: 'She studied hard ',
    verbal: 'to earn',
    after: ' her gold badge.',
    answer: 'infinitive',
    difficulty: 1,
    xrayTest: '"to" + base verb ("earn") ✓ → Infinitive acting as adverb!',
    tipOnWrong: '"to earn" combines "to" + base verb — Infinitive!',
  },
  {
    id: 'i10',
    before: 'There is still one more clue ',
    verbal: 'to decode',
    after: '.',
    answer: 'infinitive',
    difficulty: 2,
    isMixUp: true,
    scrambledClue: 'MIX-UP! Describes "clue", but check its form: to + verb!',
    xrayTest: '"to" + base verb ("decode") ✓ → Infinitive acting as adjective!',
    tipOnWrong: 'Tricky! Infinitives are versatile — "to decode" describes "clue" using "to + verb" → Infinitive!',
  },
  {
    id: 'i11',
    before: '',
    verbal: 'To win',
    after: ' the trophy requires steady focus.',
    answer: 'infinitive',
    difficulty: 2,
    xrayTest: '"to" + base verb ("win") ✓ → Infinitive as subject!',
    tipOnWrong: '"To win" is "to + base verb" acting as the subject — Infinitive!',
  },
  {
    id: 'i12',
    before: 'He forgot ',
    verbal: 'to lock',
    after: ' the disguise cabinet.',
    answer: 'infinitive',
    difficulty: 1,
    xrayTest: '"to" + base verb ("lock") ✓ → Infinitive as object!',
    tipOnWrong: '"to lock" is "to + base verb" — Infinitive!',
  },
  {
    id: 'i13',
    before: 'We need a ladder ',
    verbal: 'to reach',
    after: ' the high shelf.',
    answer: 'infinitive',
    difficulty: 2,
    xrayTest: '"to" + base verb ("reach") ✓ → Infinitive showing purpose!',
    tipOnWrong: '"to reach" = "to" + base verb → Infinitive Vault!',
  },
  {
    id: 'i14',
    before: 'The suspect tried ',
    verbal: 'to escape',
    after: ' through the alley.',
    answer: 'infinitive',
    difficulty: 1,
    xrayTest: '"to" + base verb ("escape") ✓ → Infinitive as direct object!',
    tipOnWrong: '"to escape" is "to + base verb" — Infinitive!',
  },
  {
    id: 'i15',
    before: 'It is wise ',
    verbal: 'to double-check',
    after: ' every witness.',
    answer: 'infinitive',
    difficulty: 3,
    xrayTest: '"to" + base verb ("double-check") ✓ → Infinitive!',
    tipOnWrong: '"to double-check" is "to + base verb" — route to Infinitive!',
  },
  {
    id: 'i16',
    before: 'She paused ',
    verbal: 'to listen',
    after: ' for footsteps upstairs.',
    answer: 'infinitive',
    difficulty: 2,
    xrayTest: '"to" + base verb ("listen") ✓ → Infinitive acting as adverb!',
    tipOnWrong: '"to listen" is "to + base verb" explaining why she paused — Infinitive!',
  },
];

export function getShiftConfig(shift: number): ShiftConfig {
  if (shift <= 1) {
    return {
      shift: 1,
      cardsPerShift: 8,
      timeLimitSec: 95,
      conveyorSpeed: 0.058,
      mixUpChance: 0.15,
      maxDifficulty: 2,
    };
  }
  if (shift === 2) {
    return {
      shift: 2,
      cardsPerShift: 9,
      timeLimitSec: 90,
      conveyorSpeed: 0.072,
      mixUpChance: 0.3,
      maxDifficulty: 3,
    };
  }
  return {
    shift,
    cardsPerShift: 10,
    timeLimitSec: Math.max(68, 88 - (shift - 3) * 4),
    conveyorSpeed: Math.min(0.115, 0.084 + (shift - 3) * 0.008),
    mixUpChance: Math.min(0.5, 0.38 + (shift - 3) * 0.05),
    maxDifficulty: 3,
  };
}

export function buildShiftDeck(config: ShiftConfig): SentenceItem[] {
  const pool = SENTENCE_BANK.filter((s) => s.difficulty <= config.maxDifficulty);
  const byType: Record<VerbalType, SentenceItem[]> = {
    gerund: pool.filter((s) => s.answer === 'gerund'),
    participle: pool.filter((s) => s.answer === 'participle'),
    infinitive: pool.filter((s) => s.answer === 'infinitive'),
  };

  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  byType.gerund = shuffle(byType.gerund);
  byType.participle = shuffle(byType.participle);
  byType.infinitive = shuffle(byType.infinitive);

  // Ensure balanced coverage of all 3 verbal types every shift
  const deck: SentenceItem[] = [];
  const types: VerbalType[] = ['gerund', 'participle', 'infinitive'];
  for (let i = 0; i < config.cardsPerShift; i++) {
    const type = types[i % 3];
    const bucket = byType[type];
    const picked = bucket.pop() ?? SENTENCE_BANK.find((s) => s.answer === type)!;
    deck.push(picked);
  }

  return shuffle(deck);
}

export const MENTOR_QUIPS = {
  welcome: [
    'Eyes sharp, Inspector! Unmask those verbals before they slip off the belt!',
    'Remember: Gerunds = Nouns ("it"), Participles = Adjectives, Infinitives = "to + verb"!',
    'Tap X-Ray or press SPACE anytime to test a suspect\'s disguise!',
  ],
  correct: [
    'Bullseye! That verbal\'s disguise is blown wide open!',
    'CLANK! Vault sealed — another crafty verbal unmasked!',
    'Textbook sleuthing, Inspector! Keep that streak rolling!',
    'Aha! Not even a fake mustache can fool your grammar radar!',
    'Splendid deduction! The Academy badge shines brighter already!',
  ],
  streak: [
    'WHOA! Look at that detective streak! You\'re on fire!',
    'Unstoppable! The verbals are trembling in their costumes!',
    'Master Inspector energy! Zero disguises getting past you!',
  ],
  xray: [
    'X-Ray Lens engaged! Check the role test on the dossier!',
    'Scanning verbal DNA... read the blueprint clue!',
  ],
  mixup: [
    'Careful! A Mix-Up suspect just rolled in — shine the X-Ray Lens!',
    'Ooh, a sneaky twin disguise! Check its job in the sentence!',
  ],
  missedBelt: [
    'Yikes! That dossier slipped off the conveyor! Sort faster next time!',
    'Whoops! A verbal escaped the belt — stay sharp!',
  ],
};

export function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
