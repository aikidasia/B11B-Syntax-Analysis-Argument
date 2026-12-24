export type RailType = 'narrative' | 'chronological';

export type LinkKind = 'foreshadowing' | 'flashback';

export type ScreenState = 'title' | 'playing' | 'gameover';

export interface StoryCard {
  id: string;
  rail: RailType;
  /** Short badge like "CH. 01" or "18:30" */
  code: string;
  /** Card heading */
  title: string;
  /** Concise 1-2 sentence mystery clue/scene text */
  summary: string;
  /** Structural tag shown only during Magnifying Glass Pacing Audit */
  pacingTag: string;
  /** Pacing insight revealed when inspecting this card with Magnifying Glass */
  pacingHint: string;
  /** 0-100 narrative tension value for the pacing waveform (used on narrative rail) */
  tension: number;
  /** True if this card is a flashback scene on the top rail */
  isFlashback?: boolean;
  /** True if this card is a cliffhanger or climax peak */
  isClimaxPeak?: boolean;
}

export interface AuthorPurposeOption {
  id: string;
  label: string;
}

export interface DetectiveNote {
  id: string;
  title: string;
  body: string;
}

export interface RequiredLink {
  id: string;
  kind: LinkKind;
  fromId: string;
  toId: string;
  correctPurposeId: string;
  purposePrompt: string;
  purposeOptions: AuthorPurposeOption[];
  note: DetectiveNote;
  /** Constructive hint shown if the player linked the right pair with wrong purpose */
  purposeHint: string;
}

export interface MysteryCase {
  id: string;
  caseNumber: string;
  title: string;
  subtitle: string;
  briefing: string;
  pinBudget: number;
  narrativeCards: StoryCard[];
  chronologicalCards: StoryCard[];
  requiredLinks: RequiredLink[];
  /** Fallback purpose options when a player links a non-target pair */
  genericForeshadowPurposes: AuthorPurposeOption[];
  genericFlashbackPurposes: AuthorPurposeOption[];
}

export type AuditLinkStatus = 'pending' | 'verified' | 'wrong_purpose' | 'wrong_pair';

export interface PlayerLink {
  id: string;
  kind: LinkKind;
  fromId: string;
  toId: string;
  purposeId: string;
  purposeLabel: string;
  status: AuditLinkStatus;
  feedback?: string;
}

export interface CaseProgress {
  solvedCaseIds: string[];
  unlockedNoteIds: string[];
  bestScore: number;
  currentCaseIndex: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  lives: number;
  caseIndex: number;
  caseId: string;
  pinsRemaining: number;
  pinBudget: number;
  linksCount: number;
  verifiedCount: number;
  requiredCount: number;
  unlockedNotesCount: number;
  magnifyingGlassActive: boolean;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startCase(index?: number): void;
  toggleMagnifyingGlass(): void;
  auditCase(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
