export type AppealType = 'ethos' | 'pathos' | 'logos';

export type VerdictId =
  | 'balanced'
  | 'fear_mongering'
  | 'hype_mirage'
  | 'false_authority';

export type ScreenState = 'title' | 'playing' | 'verdict' | 'debrief' | 'gameover';

export interface ExcerptSegment {
  id: string;
  text: string;
  appeal: AppealType;
  cue: string;
  explanation: string;
}

export interface VerdictOption {
  id: VerdictId;
  title: string;
  subtitle: string;
  tag: string;
}

export interface CampaignCase {
  id: string;
  caseNumber: number;
  title: string;
  sourceType: string;
  difficulty: 'Tutorial' | 'Standard' | 'Advanced' | 'Master';
  timeLimit: number;
  briefing: string;
  segments: ExcerptSegment[];
  correctVerdict: VerdictId;
  verdictExplanation: string;
}

export interface MeterState {
  ethos: number;
  pathos: number;
  logos: number;
}

export interface CaseResult {
  caseId: string;
  title: string;
  correctTags: number;
  totalTags: number;
  verdictCorrect: boolean;
  timeBonus: number;
  caseScore: number;
}

export interface PrismScreenPos {
  appeal: AppealType;
  x: number;
  y: number;
  radius: number;
}

export interface GameRuntimeState {
  screen: ScreenState;
  score: number;
  highScore: number;
  lives: number;
  caseIndex: number;
  totalCases: number;
  timeRemaining: number;
  timedMode: boolean;
  paused: boolean;
  meters: MeterState;
  remainingSegments: number;
  taggedCount: number;
  correctTags: number;
  totalTags: number;
  imbalanceWarning: string | null;
  player: {
    selectedSegmentId: string | null;
    streak: number;
  };
}

export interface GameHandle {
  state: GameRuntimeState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startCase?(index: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
