export type ToneCategory = 'negative' | 'neutral' | 'positive';

export type ConnotationLevel = -2 | -1 | 0 | 1 | 2;

export interface WordChoice {
  word: string;
  level: ConnotationLevel;
  nuance: string;
}

export interface HeadlineScenario {
  id: string;
  publication: string;
  coreFact: string;
  briefType: ToneCategory;
  briefTitle: 'Flattering Profile' | 'Objective Report' | 'Critical Review';
  briefDescription: string;
  headlineBefore: string;
  headlineAfter: string;
  words: [WordChoice, WordChoice, WordChoice, WordChoice, WordChoice];
}

export type ScreenMode = 'title' | 'playing' | 'gameover';

export interface PublishResult {
  hit: boolean;
  exactPeak: boolean;
  chosenWord: WordChoice;
  targetTone: ToneCategory;
  trustDelta: number;
  circDelta: number;
  scoreDelta: number;
  explanation: string;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  lives: number;
  trust: number;
  circulation: number;
  round: number;
  totalRounds: number;
  streak: number;
  bestStreak: number;
  hits: number;
  selectedIndex: number;
  selectedLevel: ConnotationLevel;
  roundResolved: boolean;
  shiftOutcome: 'none' | 'complete' | 'failed';
  player: {
    selectedWord: string;
    targetTone: ToneCategory | null;
    muted: boolean;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(): void;
  selectIndex(index: number): void;
  publish(): void;
  nextRound(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
