export type LensMode = 'skim' | 'scan' | 'close';

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface PassageParagraph {
  heading?: string;
  /** Opening topic sentence highlighted cleanly in SKIM mode */
  topic: string;
  /** Dense supporting prose (blurred/dimmed in SKIM; supports [[scan:...]] and [[qual:...]] tags) */
  body: string;
}

export interface DossierTask {
  id: string;
  archiveCode: string;
  sector: string;
  title: string;
  subtitle: string;
  optimalLens: LensMode;
  /** Base clock seconds (drained at 0.75x in SKIM, 1.0x in SCAN, 2.1x in CLOSE READ) */
  timeLimit: number;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  /** Short quote or cue highlighted in the post-answer debrief */
  evidenceCue: string;
  /** Explains why the optimal lens beats the others here */
  tacticalNote: string;
  paragraphs: PassageParagraph[];
}

export interface LensConfig {
  id: LensMode;
  label: string;
  shortLabel: string;
  keyHint: string;
  tagline: string;
  drainMultiplier: number;
  drainLabel: string;
  accentHex: string;
}

export interface RoundOutcome {
  taskId: string;
  optimalLens: LensMode;
  usedLens: LensMode;
  correct: boolean;
  timedOut: boolean;
  optimalMatch: boolean;
  pointsEarned: number;
  timeRemaining: number;
}

export interface SprintStats {
  score: number;
  highScore: number;
  streak: number;
  bestStreak: number;
  multiplier: number;
  progress: number; // 0..100
  correctCount: number;
  optimalLensCount: number;
  totalCompleted: number;
  outcomes: RoundOutcome[];
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  highScore: number;
  lives: number;
  streak: number;
  multiplier: number;
  progress: number;
  activeLens: LensMode;
  roundIndex: number;
  totalRounds: number;
  timeLeft: number;
  timeLimit: number;
  awaitingNext: boolean;
  player: {
    lens: LensMode;
    streak: number;
    multiplier: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startSprint(): void;
  setLens(lens: LensMode): void;
  selectAnswer(optionIndex: number): void;
  nextDossier(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
