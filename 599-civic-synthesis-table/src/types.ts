export type SourceId = 'science' | 'interview' | 'cost' | 'case_study';

export type PitchRole = 'claim' | 'evidence' | 'counterclaim';

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface ChartBar {
  label: string;
  value: number;
  displayValue: string;
  accent?: 'primary' | 'positive' | 'warning';
}

export interface EvidenceSnippet {
  id: string;
  sourceId: SourceId;
  shortLabel: string;
  text: string;
  bestRole: PitchRole;
  conflictTag?: boolean;
  fitFeedback: Record<PitchRole, string>;
}

export interface SourceDocument {
  id: SourceId;
  tabTitle: string;
  categoryLabel: string;
  colorHex: string;
  summary: string;
  attribution: string;
  chartBars?: ChartBar[];
  snippets: EvidenceSnippet[];
}

export interface ContradictionOption {
  id: string;
  label: string;
  text: string;
  isTransparent: boolean;
  feedback: string;
}

export interface ContradictionChallenge {
  sourceA: SourceId;
  sourceB: SourceId;
  title: string;
  excerptA: string;
  excerptB: string;
  prompt: string;
  options: ContradictionOption[];
}

export interface CommitteeObjection {
  id: string;
  speaker: string;
  roleTitle: string;
  question: string;
  missingHint: string;
  requiredSource: SourceId;
  citeOptionText: string;
  weakOptionText: string;
  defendUnderFireLine: string;
}

export interface RebuttalPrompt {
  id: string;
  rivalAttack: string;
  options: {
    text: string;
    sourceId: SourceId;
    isStrong: boolean;
  }[];
}

export interface PolicyScenario {
  id: string;
  billNumber: string;
  title: string;
  subtitle: string;
  passThreshold: number;
  durationSeconds: number;
  sources: SourceDocument[];
  contradiction: ContradictionChallenge;
  objections: CommitteeObjection[];
  rebuttals: RebuttalPrompt[];
}

export interface PitchSlotState {
  role: PitchRole;
  snippetId: string | null;
  sourceId: SourceId | null;
  isStrongFit: boolean;
}

export interface ActiveObjectionState {
  objection: CommitteeObjection;
  timeRemaining: number;
  totalDuration: number;
}

export interface FloorDominanceState {
  active: boolean;
  completed: boolean;
  timeRemaining: number;
  totalDuration: number;
  currentPromptIndex: number;
  hits: number;
  bonusEarned: number;
}

export interface ActiveLinkVisual {
  sourceId: SourceId;
  targetSlot: PitchRole | 'reconcile';
  colorHex: string;
  isStrong: boolean;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  scenarioIndex: number;
  scenarioId: string;
  score: number;
  approval: number;
  passThreshold: number;
  lives: number;
  credibilityTokens: number;
  maxCredibilityTokens: number;
  timeRemaining: number;
  sourcesLinked: SourceId[];
  contradictionResolved: boolean;
  objectionsCleared: number;
  floorDominanceHits: number;
  passed: boolean;
  rank: string;
  player: {
    activeTargetSlot: PitchRole;
    selectedSnippetId: string | null;
    muted: boolean;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startScenario(index?: number): void;
  triggerObjectionNow(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
