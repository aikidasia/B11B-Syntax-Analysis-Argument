export type SourceType = 'primary' | 'secondary';

export type EraId = 'maritime' | 'industrial' | 'civic';

export type SpriteKey =
  | 'wartime_diary'
  | 'treaty_scroll'
  | 'textbook_chapter'
  | 'microfiche_card'
  | 'letter_envelope';

export interface EraDef {
  id: EraId;
  name: string;
  years: string;
  unlockPairings: number;
  badgeColor: string;
}

export interface ArtifactDef {
  id: string;
  title: string;
  shortLabel: string;
  type: SourceType;
  eraId: EraId;
  topicKey: string;
  spriteKey: SpriteKey;
  author: string;
  date: string;
  proximity: string;
  purpose: string;
  excerpt: string;
  blindSpot: string;
  lensCue: string;
  sortReason: string;
}

export interface ResearchQuestionDef {
  id: string;
  eraId: EraId;
  topicKey: string;
  question: string;
  hint: string;
}

export interface SortedArtifactState {
  artifact: ArtifactDef;
  sortedAt: number;
  paired: boolean;
}

export type ScreenMode = 'title' | 'playing' | 'gameover';

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  bestScore: number;
  streak: number;
  maxStreak: number;
  timeLeft: number;
  shiftDuration: number;
  sortedCount: number;
  mistakesCount: number;
  pairingsCompleted: number;
  totalQuestions: number;
  unlockedEras: EraId[];
  currentEraId: EraId;
  magnifyingGlassActive: boolean;
  chronologySealUnlocked: boolean;
  chronologySealActive: boolean;
  selectedArtifactId: string | null;
  selectedPrimaryId: string | null;
  selectedSecondaryId: string | null;
  activeQuestion: ResearchQuestionDef | null;
  primaryBin: SortedArtifactState[];
  secondaryBin: SortedArtifactState[];
  conveyorCount: number;
  paused: boolean;
  lives: number;
  player: { x: number; y: number };
}

export interface FeedbackPayload {
  kind: 'success' | 'pair' | 'error' | 'unlock' | 'info';
  title: string;
  detail: string;
  timeDelta?: number;
  scoreDelta?: number;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(): void;
  sortSelected(bin: SourceType): void;
  toggleMagnifyingGlass(): void;
  toggleChronologySeal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
