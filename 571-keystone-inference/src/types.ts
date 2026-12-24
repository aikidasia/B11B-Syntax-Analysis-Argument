export type ScreenState = 'title' | 'playing' | 'crossing' | 'gameover';

export interface DeductionOption {
  id: string;
  text: string;
  isSound: boolean;
  collapseReason: string;
}

export interface RedHerringSpec {
  id: string;
  label: string;
}

export interface SpanPuzzle {
  id: number;
  title: string;
  genre: string;
  inferenceClaim: string;
  sentences: string[];
  correctSentenceIndex: number;
  wrongSentenceHint: string;
  deductions: DeductionOption[];
  redHerrings: RedHerringSpec[];
}

export interface GameStateSnapshot {
  screen: ScreenState;
  spanIndex: number;
  totalSpans: number;
  score: number;
  lives: number;
  streak: number;
  bestStreak: number;
  herringsZapped: number;
  remainingHerrings: number;
  selectedSentence: number | null;
  selectedDeductionId: string | null;
  bridgeLocked: boolean;
  collapses: number;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectSentence(index: number): void;
  selectDeduction(id: string): void;
  zapHerring(id?: string): boolean;
  attemptLock(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
