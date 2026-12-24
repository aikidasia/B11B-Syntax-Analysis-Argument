export type EnvironmentType = 'workshop' | 'outdoor';

export type ScreenState = 'title' | 'playing' | 'gameover';

export type UpgradeId = 'stabilizerHook' | 'quickWinch' | 'blueprintMagnifier';

export interface ClausePuzzle {
  id: string;
  prefix: string;
  /** Clause text WITHOUT leading "that "/"which " when hasThatWhich is true. */
  clauseBody: string;
  /** True when player must choose between "that" (essential) and "which" (nonessential). */
  hasThatWhich: boolean;
  /** Starting pronoun shown on the block before player toggles. */
  defaultPronoun?: 'that' | 'which';
  suffix: string;
  /** True = Essential (Restrictive): NO commas, use "that". False = Nonessential: WRAP in commas, use "which". */
  isEssential: boolean;
  /** Short core-meaning hint displayed on the Fulcrum Gauge while hoisted. */
  coreHint: string;
  /** Brief G6-G8 grammar explanation shown after stamping. */
  explanation: string;
  /** Exact noun/subject phrase highlighted if Blueprint Magnifier is owned. */
  targetNoun: string;
}

export interface LevelConfig {
  level: number;
  title: string;
  environment: EnvironmentType;
  windStrength: number; // 0 for indoor workshop, 0.35 - 1.0 for outdoor courses
  gustIntervalSec: number;
  puzzles: ClausePuzzle[];
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  cost: number;
  description: string;
}

export interface SaveData {
  schemaVersion: number;
  unlockedLevel: number;
  completedLevels: number[];
  highScore: number;
  coins: number;
  bestStreak: number;
  upgrades: Record<UpgradeId, boolean>;
}

export interface GameRuntimeState {
  screen: ScreenState;
  score: number;
  lives: number;
  level: number;
  puzzleIndex: number;
  totalPuzzlesInLevel: number;
  streak: number;
  coins: number;
  isHoisted: boolean;
  commasOn: boolean;
  selectedPronoun: 'that' | 'which';
  hasThatWhich: boolean;
  environment: EnvironmentType;
  windActive: boolean;
  swayMagnitude: number;
  goldenRushActive: boolean;
  goldenRushTimer: number;
  rushCharge: number;
  canSubmit: boolean;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameRuntimeState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  toggleHoist(): void;
  toggleCommas(): void;
  togglePronoun(): void;
  steadyCrane(): void;
  submitAnswer(): void;
  selectLevel(level: number): void;
  startGoldenRush(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
