export type ProngId = 1 | 2 | 3;

export type SlotRole =
  | 'hook'
  | 'thesis'
  | 'topic_1'
  | 'evidence_1'
  | 'topic_2'
  | 'evidence_2'
  | 'topic_3'
  | 'evidence_3'
  | 'conclusion';

export type CardKind =
  | 'hook'
  | 'thesis'
  | 'topic'
  | 'evidence'
  | 'conclusion_synthesis'
  | 'conclusion_copypaste';

export interface ThesisProngSpan {
  prong: ProngId;
  phrase: string;
}

export interface OutlineCard {
  id: string;
  code: string;
  kind: CardKind;
  targetSlot: SlotRole | null; // null for copy-paste distractor
  prong?: ProngId;
  text: string;
  thesisProngs?: ThesisProngSpan[];
}

export interface SlotSpec {
  id: SlotRole;
  floor: 1 | 2 | 3 | 4 | 5;
  label: string;
  placeholder: string;
  prong?: ProngId;
}

export interface FloorSpec {
  floor: 1 | 2 | 3 | 4 | 5;
  elevation: string;
  title: string;
  badgeText: string;
  badgeClass: 'base' | 'p1' | 'p2' | 'p3' | 'roof';
  prong?: ProngId;
  slots: SlotSpec[];
}

export interface TowerBlueprint {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  floors: FloorSpec[];
  cards: OutlineCard[];
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  completedTowers: string[];
  currentTowerIndex: number;
}

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface GameHandle {
  state: {
    screen: GameScreen;
    phase: 'title' | 'playing' | 'level_complete' | 'all_complete';
    score: number;
    lives: number;
    levelIndex: number;
    towerId: string;
    lockedSlots: number;
    totalSlots: number;
    mistakes: number;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectLevel(index: number): void;
  placeCard(cardId: string, slotId: SlotRole): boolean;
  getCards(): OutlineCard[];
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
