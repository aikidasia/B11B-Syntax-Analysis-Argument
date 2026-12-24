export type MotifId = 'compass' | 'fog' | 'cage';

export type ScreenState = 'title' | 'playing' | 'gameover';

export interface ThemeChoice {
  id: string;
  title: string;
  description: string;
  correct: boolean;
  hint: string;
}

export interface MotifDefinition {
  id: MotifId;
  name: string;
  spriteKey: string;
  spritePath: string;
  colorHex: string;
  colorInt: number;
  arcSummary: string;
  themeLabel: string;
  epigraph: string;
  insight: string;
  choices: ThemeChoice[];
}

export interface ChapterDefinition {
  index: number; // 0..3
  numeral: 'I' | 'II' | 'III' | 'IV';
  title: string;
  /** HTML-safe snippet with <span class="motif-term ..."> highlights */
  excerptHtml: string;
  /** Emotional context note per motif in this chapter */
  emotionalContext: Record<MotifId, string>;
}

export interface StarNodeData {
  id: string; // e.g. "compass-0"
  motifId: MotifId;
  chapterIndex: number; // 0..3
  /** Polar offset inside the quadrant: radius factor (0.28..0.85), angle in radians */
  orbitRadiusFactor: number;
  orbitAngleRad: number;
}

export interface ConstellationLink {
  motifId: MotifId;
  fromNodeId: string;
  toNodeId: string;
  fromChapter: number;
  toChapter: number;
}

export interface GameSnapshotState {
  screen: ScreenState;
  score: number;
  lives: number;
  mappedCount: number;
  totalMotifs: number;
  linksFormed: number;
  mismatches: number;
  activeChapter: number;
  selectedNodeId: string | null;
  pendingThemeMotif: MotifId | null;
  muted: boolean;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameSnapshotState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  triggerHint(): void;
  linkNodes(fromNodeId: string, toNodeId: string): boolean;
  selectTheme(motifId: MotifId, choiceId: string): boolean;
  resetGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
