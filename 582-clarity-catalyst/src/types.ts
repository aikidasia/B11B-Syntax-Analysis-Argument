export type ScreenState = 'title' | 'playing' | 'published' | 'gameover' | 'victory';

export type OptionQuality = 'exact' | 'good' | 'weak';

export interface ReplacementOption {
  id: string;
  text: string;
  partOfSpeech: string;
  quality: OptionQuality;
  clarityDelta: number;
  note: string;
}

export interface VagueBlob {
  id: string;
  vagueText: string;
  category: string;
  options: ReplacementOption[];
}

export type DraftSegment =
  | { type: 'text'; value: string }
  | { type: 'blob'; blobId: string };

export interface DraftLevel {
  id: string;
  number: number;
  domain: string;
  headline: string;
  timeLimitSeconds: number;
  targetClarity: number;
  startingClarity: number;
  gremlinIntervalSeconds: number;
  segments: DraftSegment[];
  blobs: Record<string, VagueBlob>;
}

export interface BlobChoiceRecord {
  optionId: string;
  text: string;
  quality: OptionQuality;
  clarityContribution: number;
  morphedAt: number;
}

export interface GremlinEntity {
  id: string;
  x: number; // normalized 0..1 viewport X
  y: number; // normalized 0..1 viewport Y
  targetX: number;
  targetY: number;
  speed: number;
  life: number;
  maxLife: number;
  facingLeft: boolean;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  highestDraftIndex: number;
  draftGrades: Record<string, string>;
}

export interface PublicGameState {
  screen: ScreenState;
  score: number;
  lives: number;
  draftIndex: number;
  draftTotal: number;
  draftDomain: string;
  clarity: number;
  targetClarity: number;
  timeRemaining: number;
  streak: number;
  bestStreak: number;
  espressoCharges: number;
  espressoActiveRemaining: number;
  activeGremlins: number;
  swattedGremlins: number;
  selectedBlobId: string | null;
  replacedCount: number;
  totalBlobs: number;
  muted: boolean;
  player: {
    clarity: number;
    streak: number;
    espressoCharges: number;
  };
}

export interface GameHandle {
  state: PublicGameState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startDraft(index?: number): void;
  spawnGremlinNow(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
