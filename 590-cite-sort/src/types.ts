export type CitationStyle = 'MLA' | 'APA';
export type GameMode = 'MLA' | 'APA' | 'MIXED';
export type GameScreen = 'title' | 'playing' | 'shift_complete' | 'gameover';
export type ShiftPhase = 'build' | 'match';

export type TileRole =
  | 'author'
  | 'title'
  | 'container'
  | 'date'
  | 'url'
  | 'publisher';

export interface CitationSlotDef {
  role: TileRole;
  label: string;
  text: string;
  italic?: boolean;
  mono?: boolean;
  prefixPunct: string;
  suffixPunct: string;
}

export interface CitationEntry {
  id: string;
  style: CitationStyle;
  sourceType: 'Web Article' | 'Journal Article' | 'Print Book';
  sortKey: string;
  slots: CitationSlotDef[];
  inTextTag: string;
  excerpt: string;
}

export interface MilestoneRank {
  title: string;
  minReputation: number;
  badgeColor: string;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  reputation: number;
  totalPublished: number;
  bestShift: number;
  preferredMode: GameMode;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  mode: GameMode;
  style: CitationStyle;
  phase: ShiftPhase;
  shift: number;
  score: number;
  highScore: number;
  reputation: number;
  rank: string;
  streak: number;
  timeRemaining: number;
  timeMax: number;
  draftPile: number;
  maxDraftPile: number;
  lives: number;
  citationIndex: number;
  citationsTarget: number;
  matchIndex: number;
  matchesTarget: number;
  muted: boolean;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(mode?: GameMode): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
