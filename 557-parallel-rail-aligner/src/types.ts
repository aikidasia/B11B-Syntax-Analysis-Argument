export type GrammarCategory = 'LIST' | 'CORRELATIVE' | 'COMPARISON';

export type GameScreen = 'title' | 'playing' | 'paused' | 'gameover';

export interface TrackSlotOption {
  text: string;
  /** Abstract geometric form ID (0 = triangle, 1 = diamond, 2 = square) matching grammatical shape */
  shapeId: number;
}

export interface TrackSlotDefinition {
  type: 'slot';
  options: [TrackSlotOption, TrackSlotOption, TrackSlotOption];
  correctIndex: number;
  initialIndex: number;
}

export interface TrackTextPart {
  type: 'text';
  value: string;
}

export type SegmentPart = TrackTextPart | TrackSlotDefinition;

export interface TrackSegmentDefinition {
  id: string;
  category: GrammarCategory;
  ruleHint: string;
  parts: SegmentPart[];
}

export type SegmentStatus = 'upcoming' | 'aligned' | 'delayed';

export interface ActiveSegmentState {
  index: number;
  definition: TrackSegmentDefinition;
  isTunnel: boolean;
  startX: number;
  endX: number;
  slotIndices: number[];
  status: SegmentStatus;
  passed: boolean;
  alignedOnTime: boolean;
}

export interface HudSnapshot {
  screen: GameScreen;
  won: boolean;
  timer: number;
  maxTimer: number;
  score: number;
  streak: number;
  bestStreak: number;
  currentStation: number;
  totalStations: number;
  alignedCount: number;
  delayedCount: number;
  segmentStatuses: SegmentStatus[];
  inTunnel: boolean;
  muted: boolean;
  highScore: number;
  runsCleared: number;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  runsCleared: number;
  bestTimeLeft: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    timer: number;
    streak: number;
    alignedCount: number;
    totalStations: number;
    inTunnel: boolean;
    won: boolean;
    player: {
      x: number;
      y: number;
      speed: number;
      halted: boolean;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startRun(): void;
  solveNextSegment(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
