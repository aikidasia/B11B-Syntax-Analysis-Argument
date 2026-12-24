export type ModifierKind = 'misplaced' | 'dangling';
export type StageBackdropKey = 'stage_street' | 'stage_kitchen' | 'stage_city';
export type AssistantMood = 'helpful' | 'eureka' | 'shocked';

export interface PhraseTile {
  id: string;
  text: string;
  isModifier?: boolean;
  locked?: boolean;
  isSubjectSlot?: boolean;
}

export interface SupplyOption {
  id: string;
  text: string;
  isCorrect: boolean;
  sceneVariant: string;
  literalCaption: string;
  diagnosis: string;
}

export interface LiteralEvalResult {
  isFixed: boolean;
  sceneVariant: string;
  literalCaption: string;
  diagnosis: string;
  highlightTileId: string;
}

export interface LevelDef {
  id: number;
  title: string;
  kind: ModifierKind;
  backdrop: StageBackdropKey;
  directive: string;
  initialTiles: PhraseTile[];
  supplyOptions?: SupplyOption[];
  hintText: string;
  fixedExplanation: string;
  evaluate: (tiles: PhraseTile[], selectedSupplyId: string | null) => LiteralEvalResult;
  getSolution: () => { tileOrder: string[]; supplyId: string | null };
}

export interface StageRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  levelIndex: number;
  totalLevels: number;
  score: number;
  lives: number;
  timeRemaining: number;
  buggedTakes: number;
  scenesFixed: number;
  currentVariant: string;
  isCurrentSentenceFixed: boolean;
  player: {
    role: string;
    hintsUsed: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectLevel(index: number): void;
  solveCurrentLevel(): void;
  submitAction(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
