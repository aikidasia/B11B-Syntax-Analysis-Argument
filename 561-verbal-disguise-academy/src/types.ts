export type VerbalType = 'gerund' | 'participle' | 'infinitive';

export interface SentenceItem {
  id: string;
  before: string;
  verbal: string;
  after: string;
  answer: VerbalType;
  difficulty: 1 | 2 | 3;
  isMixUp?: boolean;
  xrayTest: string;
  scrambledClue?: string;
  tipOnWrong: string;
}

export interface ShiftConfig {
  shift: number;
  cardsPerShift: number;
  timeLimitSec: number;
  conveyorSpeed: number; // fraction of belt width per second
  mixUpChance: number;
  maxDifficulty: 1 | 2 | 3;
}

export interface PersistentData {
  schemaVersion: number;
  bestScore: number;
  highestShift: number;
  totalUnmasked: number;
  bestStreak: number;
}

export interface ShiftSummary {
  shift: number;
  score: number;
  correct: number;
  total: number;
  accuracy: number;
  bestStreak: number;
  timedOut: boolean;
  passed: boolean;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  lives: number;
  shift: number;
  streak: number;
  bestStreak: number;
  correct: number;
  totalCards: number;
  cardsRemaining: number;
  timeLeft: number;
  xrayActive: boolean;
  activeCardId: string | null;
  activeCardAnswer: VerbalType | null;
  player: {
    score: number;
    streak: number;
    lives: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  routeActiveCard?(vault: VerbalType): boolean;
  toggleXray?(force?: boolean): void;
  startShift?(shift?: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
