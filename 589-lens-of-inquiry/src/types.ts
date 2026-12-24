export type FilterCategory = 'time' | 'region' | 'causal' | 'broaden';

export type StartingDiagnosis = 'too_broad' | 'too_narrow';

export type OpticalState = 'too_broad' | 'too_narrow' | 'calibrating' | 'locked';

export interface ScopeFilter {
  id: string;
  category: FilterCategory;
  label: string;
  /** Short phrase shown inside the optical slot when active */
  slotText: string;
  /** True if this filter belongs to the puzzle's valid solution */
  isCorrect: boolean;
  /** Micro-hint shown when this filter triggers Glitch Fuzz */
  glitchHint?: string;
}

export interface MeterSnapshot {
  focus: number;        // 0..100 (target: 95..100)
  sourceDepth: number;  // 0..100 (target sweet spot: 68..82; >88 flooded, <30 starved)
  openEnded: number;    // 0..100 (target: 90..100)
  focusLabel: string;
  depthLabel: string;
  openLabel: string;
  opticalState: OpticalState;
}

export interface InquiryPuzzle {
  id: string;
  subject: string;
  startingPrompt: string;
  diagnosis: StartingDiagnosis;
  requiredCategories: FilterCategory[];
  filters: ScopeFilter[];
  /** Builds a live intermediate question string from currently active correct filter IDs */
  buildDraft: (activeIds: Set<string>) => string;
  /** Final polished "Just Right" inquiry question displayed upon Lock-In */
  finalQuestion: string;
  /** Concise explanation of why this final question is researchable */
  lockInExplanation: string;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  lives: number;
  puzzleIndex: number;
  totalPuzzles: number;
  puzzleId: string;
  opticalState: OpticalState;
  slottedCount: number;
  glitches: number;
  isLocked: boolean;
  meters: MeterSnapshot;
  player: {
    rank: string;
    accuracy: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectFilter(filterId: string): boolean;
  nextPuzzle(): void;
  restartGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
