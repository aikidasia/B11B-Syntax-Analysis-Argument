export type ActNumber = 1 | 2 | 3;

export type GameScreen = 'title' | 'playing' | 'gameover';
export type PlayPhase = 'pinning' | 'synthesis' | 'report';

export interface QuoteExcerpt {
  id: string;
  text: string;
  isTurningPoint: boolean;
  /** Short category badge shown after evaluation */
  tag: string;
  /** Literary feedback explaining why this quote does or does not shift the theme */
  feedback: string;
}

export interface ChapterData {
  chapterNumber: number; // 1..6
  act: ActNumber;
  actTitle: string; // e.g., "Belief Tested"
  title: string; // e.g., "The Qualifier"
  context: string; // 1-sentence scene setup
  /** Radial coordinate on the radar (0.28 = rigid initial belief, 0.94 = transformed insight) */
  radarDepth: number;
  /** Short shift label displayed on the radar node once pinned */
  shiftLabel: string;
  excerpts: QuoteExcerpt[];
}

export interface ThemeCandidate {
  id: string;
  statement: string;
  isCorrect: boolean;
  scopeLabel: string; // e.g., "Chapter 1 Only", "Full 3-Act Arc"
  feedback: string;
}

export interface StoryCase {
  id: string;
  title: string;
  protagonist: string;
  role: string;
  initialBelief: string;
  chapters: ChapterData[];
  themeCandidates: ThemeCandidate[];
}

export interface PinnedRecord {
  chapterNumber: number;
  act: ActNumber;
  quote: QuoteExcerpt;
  firstTry: boolean;
}

export interface RadarNodePoint {
  chapterNumber: number;
  act: ActNumber;
  x: number;
  y: number;
  angle: number;
  radius: number;
}

export interface DragPreview {
  active: boolean;
  excerptId: string | null;
  pointerX: number;
  pointerY: number;
  overTarget: boolean;
}

export interface SavedProgress {
  completedCases: Record<string, { bestScore: number; bestAccuracy: number; rank: string }>;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  phase: PlayPhase;
  caseId: string;
  caseTitle: string;
  chapterIndex: number; // 0..5
  pinnedCount: number;
  score: number;
  lives: number;
  attempts: number;
  correctPins: number;
  accuracy: number;
  themeMastered: boolean;
  muted: boolean;
  player: {
    rank: string;
    activeChapter: number;
    activeAct: ActNumber;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startCase(caseId?: string): void;
  /** Helper for automated verification */
  pinActiveCorrect(): boolean;
  selectCorrectTheme(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
