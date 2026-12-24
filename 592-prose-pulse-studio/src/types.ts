export type PunctuationMark = 'none' | ',' | '.' | '—' | ';' | '...';

export type SceneGenre = 'memoir' | 'thriller';

export type ScreenMode = 'title' | 'playing' | 'clear' | 'gameover';

export interface ToolInfo {
  mark: PunctuationMark;
  symbol: string;
  label: string;
  hotkey: string;
  unlockRound: number; // 1-indexed scene where this tool becomes available
  description: string;
  rhythmEffect: string;
}

export interface SceneData {
  id: string;
  round: number;
  genre: SceneGenre;
  title: string;
  directorNote: string;
  masterSummary: string;
  segments: string[];
  endingPunctuation: string;
  initialMarks: PunctuationMark[];
  targetMarks: PunctuationMark[];
  /** Optional indices of segments that should always stay capitalized (e.g. "I", proper nouns) */
  keepCapitalized?: number[];
  unlocksNext?: PunctuationMark;
}

export interface WaveformData {
  samples: Float32Array;
  slotPositions: number[]; // Normalized [0, 1] x-position of each punctuation slot
  segmentBounds: Array<{ start: number; end: number }>;
}

export interface MatchAnalysis {
  matchPercent: number;
  isLocked: boolean;
  slotMatches: boolean[];
  rmsError: number;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  bestScore: number;
  lives: number;
  round: number;
  totalRounds: number;
  sceneTitle: string;
  genre: SceneGenre;
  matchPercent: number;
  isLocked: boolean;
  selectedSlot: number;
  marks: PunctuationMark[];
  unlockedTools: PunctuationMark[];
  auditioning: boolean;
  muted: boolean;
  player: {
    selectedSlot: number;
    edits: number;
    matchPercent: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setSlot(index: number, mark: PunctuationMark): void;
  solveScene(): void;
  startAudition(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
