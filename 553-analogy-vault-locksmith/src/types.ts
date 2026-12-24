export type AnalogyTypeId =
  | 'part_whole'
  | 'cause_effect'
  | 'degree'
  | 'function'
  | 'antonym'
  | 'synonym'
  | 'tool_user'
  | 'category_example';

export interface AnalogyTypeMeta {
  id: AnalogyTypeId;
  label: string;
  shortLabel: string;
  description: string;
  directional: boolean;
  accentHex: string;
  accentColor: number;
}

export interface WordPair {
  first: string;
  second: string;
  type: AnalogyTypeId;
  hint: string;
}

export interface TumblerOption {
  first: string;
  second: string;
  isCorrect: boolean;
  isReversedDistractor: boolean;
  actualType: AnalogyTypeId;
}

export interface VaultPuzzle {
  vaultNumber: number;
  isTutorial: boolean;
  isRusted: boolean;
  rustStage: number;
  rustTotal: number;
  leftPair: WordPair;
  bridgeOptions: AnalogyTypeId[];
  rightOptions: TumblerOption[];
  tutorialHint: string;
}

export type VaultStep = 'bridge' | 'tumbler' | 'unlocking' | 'error_delay';
export type GameScreen = 'title' | 'playing' | 'gameover';

export interface GameSnapshot {
  screen: GameScreen;
  score: number;
  highScore: number;
  lives: number;
  vaultsOpened: number;
  streak: number;
  bestStreak: number;
  elapsedSec: number;
  avgSpeedSec: number;
  step: VaultStep;
  tutorialMode: boolean;
  selectedBridge: AnalogyTypeId | null;
  tumblerIndex: number;
  puzzle: VaultPuzzle | null;
  feedbackText: string;
  feedbackKind: 'neutral' | 'success' | 'error' | 'rusted';
  wrongBridgeId: AnalogyTypeId | null;
  muted: boolean;
  player: {
    vaultsOpened: number;
    streak: number;
    step: VaultStep;
  };
}

export interface PersistedRecords {
  schemaVersion: number;
  highScore: number;
  bestStreak: number;
  totalVaultsOpened: number;
  bestAvgSpeedSec: number;
}

export interface GameHandle {
  state: GameSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectBridge(typeId: AnalogyTypeId): void;
  rotateTumbler(delta: number): void;
  lockTumbler(): void;
  toggleTutorial(): void;
  toggleMute(): void;
  endSession(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
