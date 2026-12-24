export type FallacyId =
  | 'strawman'
  | 'ad_hominem'
  | 'slippery_slope'
  | 'bandwagon'
  | 'false_dilemma'
  | 'circular_reasoning';

export type VerdictId = 'valid' | FallacyId;

export type CustomerType = 'regular' | 'influencer' | 'master';

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface FallacyDefinition {
  id: FallacyId;
  name: string;
  shortName: string;
  keyHint: string;
  color: string;
  bgTint: string;
  tagline: string;
  definition: string;
  example: string;
  iconSvg: string;
}

export interface QuoteItem {
  id: string;
  speaker: string;
  role: string;
  text: string;
  verdict: VerdictId;
  explanation: string;
  preferredCustomer: CustomerType;
}

export interface ActiveCustomerData {
  uid: number;
  type: CustomerType;
  quote: QuoteItem;
  progress: number; // 0 (left spawn) -> 1 (velvet rope)
  speed: number; // progress per second
}

export interface JudgmentResult {
  correct: boolean;
  chosen: VerdictId;
  expected: VerdictId;
  customerType: CustomerType;
  quote: QuoteItem;
  pointsAwarded: number;
  streak: number;
  multiplier: number;
  strikesLeft: number;
  timedOut?: boolean;
}

export interface ShiftStats {
  score: number;
  highScore: number;
  isNewHighScore: boolean;
  sortedCount: number;
  correctCount: number;
  wrongCount: number;
  bestStreak: number;
  wave: number;
  masterSorted: number;
  accuracy: number;
  endedReason: 'strikes' | 'completed';
}

export interface ExposedGameState {
  screen: GameScreen;
  score: number;
  highScore: number;
  lives: number;
  streak: number;
  wave: number;
  paused: boolean;
  activeCustomer: {
    type: CustomerType;
    verdict: VerdictId;
    speaker: string;
    progress: number;
  } | null;
  player: {
    x: number;
    y: number;
  };
}

export interface GameHandle {
  state: ExposedGameState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  submitVerdict(verdict: VerdictId): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
