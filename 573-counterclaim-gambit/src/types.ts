export type GameScreen = 'title' | 'playing' | 'gameover';

export type RoundPhase = 'concession' | 'rebuttal' | 'resolved';

export type OptionQuality = 'correct' | 'strawman' | 'offtopic' | 'anecdotal' | 'mismatched';

export interface ConcessionOption {
  id: string;
  text: string;
  quality: 'correct' | 'strawman' | 'offtopic';
  feedback: string;
}

export interface RebuttalOption {
  id: string;
  exhibitLabel: string;
  text: string;
  quality: 'correct' | 'anecdotal' | 'mismatched';
  feedback: string;
}

export interface DebateRound {
  id: string;
  topic: string;
  playerPosition: string;
  counterclaim: string;
  concessions: [ConcessionOption, ConcessionOption, ConcessionOption];
  rebuttals: [RebuttalOption, RebuttalOption, RebuttalOption];
  successExplanation: string;
}

export interface RoundOutcome {
  roundId: string;
  won: boolean;
  reason: 'rebutted' | 'timeout';
  mistakes: number;
  pointsEarned: number;
}

export interface SavedStats {
  highScore: number;
  bestRoundsWon: number;
  matchesPlayed: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  phase: RoundPhase;
  roundIndex: number;
  totalRounds: number;
  roundsWon: number;
  score: number;
  credibility: number;
  timeRemaining: number;
  roundDuration: number;
  lives: number;
  mistakesThisRound: number;
  muted: boolean;
  player: {
    concessionSelected: boolean;
    focusIndex: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startMatch(): void;
  selectOption(index: number): void;
  nextRound(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
