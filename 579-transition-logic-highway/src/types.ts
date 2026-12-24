export type LogicCategory =
  | 'addition'
  | 'contrast'
  | 'cause_effect'
  | 'example'
  | 'concession';

export interface CategoryMeta {
  id: LogicCategory;
  label: string;
  shortLabel: string;
  symbol: string;
  colorHex: string;
  colorNum: number;
  lightBg: string;
  carSprite: string;
}

export const CATEGORY_META: Record<LogicCategory, CategoryMeta> = {
  addition: {
    id: 'addition',
    label: 'Addition',
    shortLabel: 'Addition',
    symbol: '＋',
    colorHex: '#0d9488',
    colorNum: 0x0d9488,
    lightBg: '#e6f7f5',
    carSprite: 'car_teal',
  },
  contrast: {
    id: 'contrast',
    label: 'Contrast',
    shortLabel: 'Contrast',
    symbol: '⇄',
    colorHex: '#ea580c',
    colorNum: 0xea580c,
    lightBg: '#fff1e6',
    carSprite: 'car_coral',
  },
  cause_effect: {
    id: 'cause_effect',
    label: 'Cause / Effect',
    shortLabel: 'Cause/Effect',
    symbol: '➔',
    colorHex: '#7c3aed',
    colorNum: 0x7c3aed,
    lightBg: '#f3ecff',
    carSprite: 'car_purple',
  },
  example: {
    id: 'example',
    label: 'Example',
    shortLabel: 'Example',
    symbol: '◎',
    colorHex: '#16a34a',
    colorNum: 0x16a34a,
    lightBg: '#eaf9ef',
    carSprite: 'car_green',
  },
  concession: {
    id: 'concession',
    label: 'Concession',
    shortLabel: 'Concession',
    symbol: '⤴',
    colorHex: '#d97706',
    colorNum: 0xd97706,
    lightBg: '#fef6e4',
    carSprite: 'car_amber',
  },
};

export interface TransitionOption {
  id: string;
  text: string;
  category: LogicCategory;
  isCorrect: boolean;
  feedback: string;
}

export interface PuzzleRound {
  id: string;
  topic: string;
  targetCategory: LogicCategory;
  p1Closing: string;
  p2Opening: string;
  options: TransitionOption[];
  hasRoadblock: boolean;
  roadblockExample?: string;
}

export interface CategoryScore {
  correct: number;
  attempts: number;
}

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  highScore: number;
  lives: number;
  roundIndex: number;
  totalRounds: number;
  streak: number;
  bestStreak: number;
  firstTryCorrect: number;
  totalAttempts: number;
  roadblocksCleared: number;
  activeRoadblock: boolean;
  bridgeLocked: boolean;
  player: {
    x: number;
    y: number;
    vehiclesActive: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(): void;
  selectOption(index: number): void;
  clearRoadblock(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
