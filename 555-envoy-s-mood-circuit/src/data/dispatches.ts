import type { DispatchCard } from '../types';

export const DISPATCH_BANK: DispatchCard[] = [
  // ========================
  // TIER 1 — CLEAN DISPATCHES
  // ========================
  {
    id: 'ind-1',
    serial: 'DIP-101',
    origin: 'NORTHERN CONSULATE',
    mood: 'indicative',
    cleanText: 'The envoy arrived at the summit hall at dawn.',
    explanation: 'Indicative states a clear fact or observation.',
    tier: 1,
  },
  {
    id: 'imp-1',
    serial: 'DIP-102',
    origin: 'CHANCERY DESK',
    mood: 'imperative',
    cleanText: 'Deliver the sealed treaty to the chamber immediately.',
    explanation: 'Imperative issues a direct command or request.',
    tier: 1,
  },
  {
    id: 'int-1',
    serial: 'DIP-103',
    origin: 'COUNCIL ARCHIVE',
    mood: 'interrogative',
    cleanText: 'Did the council ratify the maritime trade accord?',
    explanation: 'Interrogative asks a direct question.',
    tier: 1,
  },
  {
    id: 'con-1',
    serial: 'DIP-104',
    origin: 'PORT AUTHORITY',
    mood: 'conditional',
    cleanText: 'If the border opens tonight, grain shipments will resume.',
    explanation: 'Conditional describes an if-then outcome that depends on a condition.',
    tier: 1,
  },
  {
    id: 'sub-1',
    serial: 'DIP-105',
    origin: 'AMBASSADOR SUITE',
    mood: 'subjunctive',
    cleanText: 'If I were the ambassador, I would sign the ceasefire today.',
    explanation: 'Subjunctive uses "were" for a contrary-to-fact hypothetical.',
    tier: 1,
  },
  {
    id: 'ind-2',
    serial: 'DIP-106',
    origin: 'TELEGRAPH OFFICE',
    mood: 'indicative',
    cleanText: 'Three foreign delegates signed the guest ledger before noon.',
    explanation: 'Indicative reports a factual event.',
    tier: 1,
  },
  {
    id: 'imp-2',
    serial: 'DIP-107',
    origin: 'PROTOCOL OFFICE',
    mood: 'imperative',
    cleanText: 'Please verify the wax seal on every courier pouch.',
    explanation: 'Polite requests with an implied "you" are still Imperative.',
    tier: 1,
  },
  {
    id: 'int-2',
    serial: 'DIP-108',
    origin: 'PRESS GALLERY',
    mood: 'interrogative',
    cleanText: 'Will the foreign minister address the assembly after recess?',
    explanation: 'Interrogative poses a question about a future event.',
    tier: 1,
  },
  {
    id: 'con-2',
    serial: 'DIP-109',
    origin: 'TRADE DELEGATION',
    mood: 'conditional',
    cleanText: 'Tariffs could drop by spring if both ministries approve.',
    explanation: 'Conditional expresses a likely result tied to a condition.',
    tier: 1,
  },
  {
    id: 'sub-2',
    serial: 'DIP-110',
    origin: 'ENVOY QUARTERS',
    mood: 'subjunctive',
    cleanText: 'The envoy wishes the winter crossing were calmer.',
    explanation: 'Subjunctive expresses a wish contrary to current reality ("were").',
    tier: 1,
  },

  // ======================================
  // TIER 1 — INTRO BROKEN MOOD-SHIFT CARDS
  // ======================================
  {
    id: 'fix-imp-1',
    serial: 'DIP-201',
    origin: 'BRIEFING ANNEX',
    mood: 'imperative',
    cleanText: 'Finish the report, and send it to the envoy.',
    repair: {
      prefix: 'Finish the report, and ',
      faulty: 'you should send it',
      suffix: ' to the envoy.',
      options: ['send it', 'you might send it', 'you were sending it'],
      correctIndex: 0,
      repairHint: 'Keep both clauses in consistent Imperative mood: "Finish... and send it."',
    },
    explanation: 'Consistent Imperative avoids shifting from a command into a statement.',
    tier: 1,
  },
  {
    id: 'fix-sub-1',
    serial: 'DIP-202',
    origin: 'TREATY DRAFTING',
    mood: 'subjunctive',
    cleanText: 'If I were you, I would reconsider the harbor clause.',
    repair: {
      prefix: 'If I ',
      faulty: 'was',
      suffix: ' you, I would reconsider the harbor clause.',
      options: ['am', 'were', 'had been'],
      correctIndex: 1,
      repairHint: 'Use "were" for a contrary-to-fact Subjunctive hypothesis.',
    },
    explanation: 'Subjunctive uses "If I were" rather than indicative "was".',
    tier: 1,
  },
  {
    id: 'fix-ind-1',
    serial: 'DIP-203',
    origin: 'ARCHIVES DESK',
    mood: 'indicative',
    cleanText: 'The courier locked the vault and logged the key.',
    repair: {
      prefix: 'The courier locked the vault and ',
      faulty: 'log the key',
      suffix: '.',
      options: ['logging the key', 'logged the key', 'would log the key'],
      correctIndex: 1,
      repairHint: 'Match the Indicative past-tense fact: "locked... and logged."',
    },
    explanation: 'Consistent Indicative keeps both actions as factual statements.',
    tier: 1,
  },
  {
    id: 'fix-int-1',
    serial: 'DIP-204',
    origin: 'FLOOR GALLERY',
    mood: 'interrogative',
    cleanText: 'Did the envoy arrive early, or did she delay her flight?',
    repair: {
      prefix: 'Did the envoy arrive early, or ',
      faulty: 'she delayed her flight',
      suffix: '?',
      options: ['delay her flight', 'did she delay her flight', 'she would delay it'],
      correctIndex: 1,
      repairHint: 'Keep both halves in Interrogative question form.',
    },
    explanation: 'Consistent Interrogative maintains question structure across clauses.',
    tier: 1,
  },

  // ========================
  // TIER 2 — CLEAN DISPATCHES
  // ========================
  {
    id: 'ind-3',
    serial: 'DIP-301',
    origin: 'MARITIME BUREAU',
    mood: 'indicative',
    cleanText: 'The harbor lighthouse remains lit throughout the summit.',
    explanation: 'Indicative states an ongoing fact.',
    tier: 2,
  },
  {
    id: 'imp-3',
    serial: 'DIP-302',
    origin: 'SECURITY DETAIL',
    mood: 'imperative',
    cleanText: 'Escort the visiting envoys through the east colonnade.',
    explanation: 'Imperative gives a clear directive.',
    tier: 2,
  },
  {
    id: 'int-3',
    serial: 'DIP-303',
    origin: 'TRANSLATION WING',
    mood: 'interrogative',
    cleanText: 'Have the interpreters reviewed appendix four yet?',
    explanation: 'Interrogative asks for confirmation.',
    tier: 2,
  },
  {
    id: 'con-3',
    serial: 'DIP-304',
    origin: 'CUSTOMS MINISTRY',
    mood: 'conditional',
    cleanText: 'When the accord takes effect, rail freight might double.',
    explanation: 'Conditional links a condition to a possible consequence ("might").',
    tier: 2,
  },
  {
    id: 'sub-3',
    serial: 'DIP-305',
    origin: 'LEGAL COUNSEL',
    mood: 'subjunctive',
    cleanText: 'The charter requires that every delegate be present at roll call.',
    explanation: 'Mandative Subjunctive uses base verb "be" after "requires that".',
    tier: 2,
  },
  {
    id: 'con-4',
    serial: 'DIP-306',
    origin: 'ENERGY ATTACHÉ',
    mood: 'conditional',
    cleanText: 'If the reservoir fills by May, power exports will stabilize.',
    explanation: 'Conditional states a realistic cause-and-effect plan.',
    tier: 2,
  },
  {
    id: 'sub-4',
    serial: 'DIP-307',
    origin: 'CULTURAL ATTACHÉ',
    mood: 'subjunctive',
    cleanText: 'The chair suggested that the envoy remain seated during the vote.',
    explanation: 'Subjunctive uses base form "remain" after "suggested that".',
    tier: 2,
  },
  {
    id: 'ind-4',
    serial: 'DIP-308',
    origin: 'PRESS ATTACHÉ',
    mood: 'indicative',
    cleanText: 'Both delegations published a joint statement before midnight.',
    explanation: 'Indicative records a completed factual event.',
    tier: 2,
  },

  // ======================================
  // TIER 2 — BROKEN MOOD-SHIFT DISPATCHES
  // ======================================
  {
    id: 'fix-imp-2',
    serial: 'DIP-401',
    origin: 'CIPHER ROOM',
    mood: 'imperative',
    cleanText: 'Encode the dispatch, and file the carbon copy.',
    repair: {
      prefix: 'Encode the dispatch, and ',
      faulty: 'you must file the carbon copy',
      suffix: '.',
      options: ['you filed the carbon copy', 'file the carbon copy', 'be filing the copy'],
      correctIndex: 1,
      repairHint: 'Use a matching Imperative command: "Encode... and file."',
    },
    explanation: 'Avoid shifting from Imperative to Indicative mid-sentence.',
    tier: 2,
  },
  {
    id: 'fix-sub-2',
    serial: 'DIP-402',
    origin: 'LEGAL COUNSEL',
    mood: 'subjunctive',
    cleanText: 'Protocol demands that the diplomatic seal be unbroken.',
    repair: {
      prefix: 'Protocol demands that the diplomatic seal ',
      faulty: 'is',
      suffix: ' unbroken.',
      options: ['was', 'be', 'will be'],
      correctIndex: 1,
      repairHint: 'After "demands that", Subjunctive requires the base verb "be".',
    },
    explanation: 'Mandative Subjunctive uses "be" for formal requirements.',
    tier: 2,
  },
  {
    id: 'fix-con-1',
    serial: 'DIP-403',
    origin: 'TRADE COUNCIL',
    mood: 'conditional',
    cleanText: 'If the summit succeeds, customs fees will drop next quarter.',
    repair: {
      prefix: 'If the summit succeeds, customs fees ',
      faulty: 'dropped',
      suffix: ' next quarter.',
      options: ['will drop', 'drop them', 'were dropping'],
      correctIndex: 0,
      repairHint: 'Pair a present condition with a future Conditional result ("will drop").',
    },
    explanation: 'Conditional aligns the "if" condition with its resulting verb mood.',
    tier: 2,
  },
  {
    id: 'fix-sub-3',
    serial: 'DIP-404',
    origin: 'ENVOY LOG',
    mood: 'subjunctive',
    cleanText: 'I wish the ferry crossing were open this evening.',
    repair: {
      prefix: 'I wish the ferry crossing ',
      faulty: 'was',
      suffix: ' open this evening.',
      options: ['is', 'were', 'will be'],
      correctIndex: 1,
      repairHint: 'Wishes contrary to fact require Subjunctive "were".',
    },
    explanation: 'Subjunctive expresses wishes with "were" instead of "was".',
    tier: 2,
  },
  {
    id: 'fix-ind-2',
    serial: 'DIP-405',
    origin: 'SUMMIT CLERK',
    mood: 'indicative',
    cleanText: 'The ambassador read the memo and initialed the margin.',
    repair: {
      prefix: 'The ambassador read the memo and ',
      faulty: 'initial the margin',
      suffix: '.',
      options: ['initialed the margin', 'should initial it', 'were initialing it'],
      correctIndex: 0,
      repairHint: 'Keep both verbs in Indicative past tense: "read... and initialed."',
    },
    explanation: 'Indicative reports both facts without slipping into a command.',
    tier: 2,
  },
  {
    id: 'fix-int-2',
    serial: 'DIP-406',
    origin: 'COUNCIL CLERK',
    mood: 'interrogative',
    cleanText: 'Who drafted the annex, and when will it circulate?',
    repair: {
      prefix: 'Who drafted the annex, and ',
      faulty: 'it will circulate soon',
      suffix: '?',
      options: ['circulate it soon', 'when will it circulate', 'if it circulates'],
      correctIndex: 1,
      repairHint: 'Keep the second clause in Interrogative mood.',
    },
    explanation: 'Consistent Interrogative keeps both clauses as questions.',
    tier: 2,
  },

  // ======================================
  // TIER 3 — ADVANCED NUANCE & TRICKY SHIFTS
  // ======================================
  {
    id: 'sub-5',
    serial: 'DIP-501',
    origin: 'HIGH CHANCERY',
    mood: 'subjunctive',
    cleanText: 'The envoy acted as though the treaty were already signed.',
    explanation: '"As though... were" signals a contrary-to-fact Subjunctive.',
    tier: 3,
  },
  {
    id: 'con-5',
    serial: 'DIP-502',
    origin: 'MARITIME DESK',
    mood: 'conditional',
    cleanText: 'Should fog delay the ferry, the briefing will start at nine.',
    explanation: 'Inverted Conditional ("Should fog delay...") expresses a real condition.',
    tier: 3,
  },
  {
    id: 'imp-4',
    serial: 'DIP-503',
    origin: 'DIPLOMATIC POUCH',
    mood: 'imperative',
    cleanText: 'Do not release the draft communiqué before the bell rings.',
    explanation: 'Negative commands ("Do not release...") are Imperative.',
    tier: 3,
  },
  {
    id: 'int-4',
    serial: 'DIP-504',
    origin: 'ENVOY BRIEFING',
    mood: 'interrogative',
    cleanText: 'Could the northern envoy attend the evening reception?',
    explanation: 'A polite inquiry ending with a question mark is Interrogative.',
    tier: 3,
  },
  {
    id: 'ind-5',
    serial: 'DIP-505',
    origin: 'ARCHIVE LEDGER',
    mood: 'indicative',
    cleanText: 'Every clause in section six carries the council stamp.',
    explanation: 'Indicative makes a direct factual claim.',
    tier: 3,
  },
  {
    id: 'fix-sub-4',
    serial: 'DIP-506',
    origin: 'TREATY BOARD',
    mood: 'subjunctive',
    cleanText: 'It is essential that the courier arrive before sunset.',
    repair: {
      prefix: 'It is essential that the courier ',
      faulty: 'arrives',
      suffix: ' before sunset.',
      options: ['arrived', 'arrive', 'is arriving'],
      correctIndex: 1,
      repairHint: 'After "It is essential that", Subjunctive uses base verb "arrive".',
    },
    explanation: 'Mandative Subjunctive drops the "-s" ("that the courier arrive").',
    tier: 3,
  },
  {
    id: 'fix-imp-3',
    serial: 'DIP-507',
    origin: 'PRESS DESK',
    mood: 'imperative',
    cleanText: 'Trim the opening paragraph, and clarify the final pledge.',
    repair: {
      prefix: 'Trim the opening paragraph, and ',
      faulty: 'you can clarify the final pledge',
      suffix: '.',
      options: ['clarify the final pledge', 'you clarified the pledge', 'clarifying the pledge'],
      correctIndex: 0,
      repairHint: 'Keep both clauses parallel in Imperative mood.',
    },
    explanation: 'Consistent Imperative avoids mixing commands with modal statements.',
    tier: 3,
  },
  {
    id: 'fix-con-2',
    serial: 'DIP-508',
    origin: 'FINANCE ATTACHÉ',
    mood: 'conditional',
    cleanText: 'If the port expands, regional exports could double by autumn.',
    repair: {
      prefix: 'If the port expands, regional exports ',
      faulty: 'doubled',
      suffix: ' by autumn.',
      options: ['could double', 'double them', 'were doubling'],
      correctIndex: 0,
      repairHint: 'Use a Conditional modal ("could double") to match the "if" clause.',
    },
    explanation: 'Conditional links a possible condition to its projected outcome.',
    tier: 3,
  },
  {
    id: 'fix-sub-5',
    serial: 'DIP-509',
    origin: 'AMBASSADOR DESK',
    mood: 'subjunctive',
    cleanText: 'If the envoy were fluent in both tongues, talks would move faster.',
    repair: {
      prefix: 'If the envoy ',
      faulty: 'was',
      suffix: ' fluent in both tongues, talks would move faster.',
      options: ['is', 'were', 'has been'],
      correctIndex: 1,
      repairHint: 'Hypothetical contrary-to-fact clauses take Subjunctive "were".',
    },
    explanation: 'Subjunctive uses "were" with singular subjects in unreal conditions.',
    tier: 3,
  },
  {
    id: 'fix-imp-4',
    serial: 'DIP-510',
    origin: 'CHANCERY SEAL',
    mood: 'imperative',
    cleanText: 'Lower the brass switch, and confirm the green indicator.',
    repair: {
      prefix: 'Lower the brass switch, and ',
      faulty: 'you should confirm the green indicator',
      suffix: '.',
      options: ['confirm the green indicator', 'you confirmed it', 'were confirming it'],
      correctIndex: 0,
      repairHint: 'Keep both steps in clean Imperative mood.',
    },
    explanation: 'Consistent Imperative keeps instructions crisp and unambiguous.',
    tier: 3,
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

export class DispatchDeck {
  private usedIds = new Set<string>();
  private dealtCount = 0;

  reset(): void {
    this.usedIds.clear();
    this.dealtCount = 0;
  }

  next(shift: number): DispatchCard {
    this.dealtCount += 1;

    // First 2 dispatches of a new game are clean Tier-1 cards so players immediately feel the circuit routing
    const forceClean = this.dealtCount <= 2;
    // 3rd dispatch introduces Broken Mood-Shift Repair!
    const forceRepair = this.dealtCount === 3;

    const maxTier = shift === 1 ? 1 : shift === 2 ? 2 : 3;
    let pool = DISPATCH_BANK.filter(
      (c) => c.tier <= maxTier && !this.usedIds.has(c.id),
    );

    if (pool.length === 0) {
      this.usedIds.clear();
      pool = DISPATCH_BANK.filter((c) => c.tier <= maxTier);
    }

    let candidates = pool;
    if (forceClean) {
      const cleanPool = pool.filter((c) => !c.repair);
      if (cleanPool.length > 0) candidates = cleanPool;
    } else if (forceRepair) {
      const repairPool = pool.filter((c) => Boolean(c.repair));
      if (repairPool.length > 0) candidates = repairPool;
    } else {
      // Shift 1: ~35% repair, Shift 2: ~50% repair, Shift 3+: ~60% repair
      const wantRepair =
        Math.random() < (shift === 1 ? 0.35 : shift === 2 ? 0.5 : 0.6);
      const filtered = pool.filter((c) => Boolean(c.repair) === wantRepair);
      if (filtered.length > 0) candidates = filtered;
    }

    const picked = shuffle(candidates)[0];
    this.usedIds.add(picked.id);
    return picked;
  }
}
