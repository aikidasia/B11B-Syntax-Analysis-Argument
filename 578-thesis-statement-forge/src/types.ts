export type SlotKind = 'topic' | 'claim' | 'reasoning';

export type FlawType =
  | 'none'
  | 'bare_fact'
  | 'announcement'
  | 'vague'
  | 'unprovable'
  | 'wrong_slot';

export interface TileData {
  id: string;
  kind: SlotKind;
  text: string;
  isValid: boolean;
  flaw: FlawType;
  /** Which checklist criteria fail when this tile is used */
  fails?: {
    debatable?: boolean;
    specific?: boolean;
    provable?: boolean;
  };
  /** Helpful diagnostic clue shown on stress-test bounce-back */
  diagnostic?: string;
}

export interface ChiselEdit {
  clunkyPhrase: string;
  polishedPhrase: string;
  explanation: string;
}

export interface OutlinePoint {
  heading: string;
  detail: string;
}

export interface BlueprintLevel {
  id: string;
  title: string;
  category: string;
  prompt: string;
  tiles: TileData[];
  /** Assembled clunky version (before chisel) and chisel edit target */
  chisel: ChiselEdit;
  /** Final polished thesis after chisel */
  polishedThesis: string;
  /** Unlocked 3-paragraph essay outline */
  outline: OutlinePoint[];
}

export type CheckStatus = 'idle' | 'pass' | 'fail';

export interface ChecklistState {
  debatable: CheckStatus;
  specific: CheckStatus;
  provable: CheckStatus;
}

export type GameScreen = 'title' | 'playing' | 'gameover';
export type PlayPhase = 'assembling' | 'testing' | 'chiseling' | 'sealed';

export interface SavedProgress {
  highScore: number;
  bestStreak: number;
  completedBlueprints: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  phase: PlayPhase;
  score: number;
  highScore: number;
  streak: number;
  lives: number;
  levelIndex: number;
  totalLevels: number;
  placed: Record<SlotKind, string | null>;
  checklist: ChecklistState;
  chiselDone: boolean;
  muted: boolean;
  player: {
    x: number;
    y: number;
    score: number;
    streak: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectTile?(tileId: string, slot?: SlotKind): void;
  stressTest?(): void;
  chiselTrim?(): void;
  stampSeal?(): void;
  nextBlueprint?(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
