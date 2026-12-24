export type ExhibitCategory = 'strong' | 'anecdote' | 'distractor';

export interface ExhibitItem {
  id: string;
  code: string;
  source: string;
  text: string;
  category: ExhibitCategory;
  /** Shown when player sorts correctly */
  correctNote: string;
  /** Shown when player sorts into the wrong tray */
  wrongNote: string;
}

export interface ReasoningOption {
  id: string;
  label: string;
  text: string;
  isCorrect: boolean;
  feedback: string;
}

export interface CaseData {
  id: string;
  number: number;
  title: string;
  tierLabel: string;
  claim: string;
  exhibits: ExhibitItem[];
  reasoningOptions: ReasoningOption[];
}

export type GameScreen = 'title' | 'playing' | 'gameover';
export type GamePhase = 'sorting' | 'reasoning' | 'verdict';

export interface SaveData {
  schemaVersion: number;
  unlockedCases: number;
  caseStars: Record<string, number>;
  highScore: number;
  totalCasesSolved: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  phase: GamePhase;
  caseIndex: number;
  caseId: string;
  score: number;
  lives: number;
  mistakes: number;
  sortedCount: number;
  totalExhibits: number;
  scaleTilt: number;
  unlockedCases: number;
  player: {
    rank: string;
    casesSolved: number;
    starsEarned: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startCase(caseIndex: number): void;
  sortExhibit(exhibitId: string, category: ExhibitCategory): boolean;
  selectReasoning(optionId: string): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
