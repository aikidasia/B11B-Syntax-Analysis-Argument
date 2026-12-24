export type NodeCategory = 'person' | 'idea' | 'event';

export type CausalRole = 'catalyst' | 'accelerant' | 'consequence';

export interface CaseNode {
  id: string;
  label: string;
  shortLabel: string;
  category: NodeCategory;
  eraTag: string;
  /** Normalized board coordinates [0..1] */
  nx: number;
  ny: number;
  quote: string;
}

export interface CanonicalLink {
  id: string;
  from: string;
  to: string;
  role: CausalRole;
  /** Chronological step order (1..4) for Timeline Replay */
  step: number;
  explanation: string;
  quote: string;
  /** Optional alternate valid link that counts if mapped instead of or alongside */
  isBonusAlternate?: boolean;
}

export interface PassageSegment {
  text: string;
  nodeId?: string;
}

export interface HistoricalCase {
  id: string;
  code: string;
  shortTitle: string;
  title: string;
  eraLabel: string;
  durationSeconds: number;
  passage: PassageSegment[];
  nodes: CaseNode[];
  canonicalLinks: CanonicalLink[];
  alternateLinks: CanonicalLink[];
}

export interface PlayerLink {
  id: string;
  from: string;
  to: string;
  role: CausalRole;
}

export type EvalStatus = 'exact' | 'partial' | 'wrong';

export interface LinkEvaluation {
  link: PlayerLink;
  status: EvalStatus;
  points: number;
  expectedRole?: CausalRole;
  matchedCanonical?: CanonicalLink;
  feedback: string;
}

export interface CaseResult {
  score: number;
  maxScore: number;
  rank: string;
  exactCount: number;
  partialCount: number;
  wrongCount: number;
  validCount: number;
  evaluations: LinkEvaluation[];
  missedLinks: CanonicalLink[];
  replayUnlocked: boolean;
}

export interface ReplayStep {
  stepIndex: number;
  fromId: string;
  toId: string;
  role: CausalRole;
  caption: string;
  quote: string;
}

export interface ReplayState {
  active: boolean;
  steps: ReplayStep[];
  currentIndex: number;
  stepElapsed: number;
  stepDuration: number;
}

export type ScreenMode = 'title' | 'playing' | 'replaying' | 'gameover';

export interface GameStateSnapshot {
  screen: ScreenMode;
  caseIndex: number;
  caseId: string;
  score: number;
  bestScore: number;
  lives: number;
  timeRemaining: number;
  linksCount: number;
  targetLinksCount: number;
  locked: boolean;
  replayActive: boolean;
  replayStep: number;
  player: {
    selectedNodeId: string | null;
    draggingFromId: string | null;
    links: PlayerLink[];
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  loadCase(index: number): void;
  addLink(fromId: string, toId: string, role: CausalRole): boolean;
  lockBoard(): void;
  triggerReplay(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
