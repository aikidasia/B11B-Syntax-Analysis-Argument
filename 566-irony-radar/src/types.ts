export type IronyType = 'verbal' | 'situational' | 'dramatic';

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface ScenePrompt {
  id: string;
  title: string;
  ironyType: IronyType;
  propFrame: 0 | 1 | 2 | 3;
  sceneText: string;
  expectation: string;
  reality: string;
  effect: string;
}

export interface TypeBreakdown {
  correct: number;
  total: number;
}

export interface FeedbackBanner {
  correct: boolean;
  expectedType: IronyType;
  chosenType: IronyType | 'timeout';
  pointsDelta: number;
  effect: string;
  headline: string;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  bestScore: number;
  streak: number;
  maxStreak: number;
  lives: number;
  maxLives: number;
  sceneIndex: number;
  totalScenes: number;
  timeRemaining: number;
  timeLimit: number;
  radarOpen: boolean;
  spotlightActive: boolean;
  spotlightTimeRemaining: number;
  spotlightCharge: number; // 0 to 100
  currentScene: ScenePrompt | null;
  lastFeedback: FeedbackBanner | null;
  victory: boolean;
  stats: Record<IronyType, TypeBreakdown>;
  muted: boolean;
  paused: boolean;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  classify(type: IronyType): void;
  toggleRadar(): void;
  triggerSpotlight(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
