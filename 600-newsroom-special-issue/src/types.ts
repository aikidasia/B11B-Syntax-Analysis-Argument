export type DeskId = 'literary' | 'oped' | 'syntax' | 'citations';

export type GamePhase = 'title' | 'hub' | 'desk' | 'deadline' | 'published';

export interface PassageSegment {
  id?: string;
  text: string;
  /** For Copy & Syntax desk: revised text shown once solved */
  revisedText?: string;
  /** Whether this segment is rough draft text in Copy & Syntax desk */
  isRough?: boolean;
}

export interface PassageParagraph {
  segments: PassageSegment[];
}

export interface SourceCard {
  id: string;
  label: string;
  title: string;
  authorAndDate: string;
  type: 'Primary Source' | 'Secondary Source' | 'Unverified Blog' | 'Facilities Log';
  excerpt: string;
}

export interface EditorialChallenge {
  id: string;
  skillLabel: string;
  focusSegmentId?: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  correctFeedback: string;
  wrongFeedback: string;
}

export interface DeskConfig {
  id: DeskId;
  shortLabel: string;
  name: string;
  roleSubtitle: string;
  accentHex: string;
  accentInt: number;
  spriteKey: string;
  articleKicker: string;
  articleHeadline: string;
  articleByline: string;
  spreadSlotTitle: string;
  spreadSlotBlurb: string;
  spreadSummary: string;
  paragraphs: PassageParagraph[];
  sourceCards?: SourceCard[];
  challenges: EditorialChallenge[];
}

export interface DeskProgress {
  completed: boolean;
  currentIndex: number;
  solvedIds: string[];
  firstTryCorrect: number;
  attempts: number;
}

export interface NewsroomState {
  screen: 'title' | 'playing' | 'gameover';
  phase: GamePhase;
  score: number;
  lives: number;
  activeDesk: DeskId | null;
  approvedDesks: DeskId[];
  deskProgress: Record<DeskId, DeskProgress>;
  deadlineRemaining: number;
  deadlineTotal: number;
  placedSlots: Partial<Record<DeskId, DeskId>>;
  selectedProof: DeskId | null;
  publishedPage: number;
  accuracy: number;
  deadlineBonus: number;
  rankTitle: string;
  muted: boolean;
  player: {
    role: string;
    desksCompleted: number;
    totalDesks: number;
  };
}

export interface GameHandle {
  state: NewsroomState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  openDesk(deskId: DeskId): void;
  startDeadlineRush(): void;
  resetGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
