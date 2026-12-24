export type VerbMood =
  | 'indicative'
  | 'imperative'
  | 'interrogative'
  | 'conditional'
  | 'subjunctive';

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface MoodMeta {
  id: VerbMood;
  index: number;
  label: string;
  shortHint: string;
  example: string;
  keyHint: string;
  colorHex: string;
  glowHex: string;
  colorInt: number;
  glowInt: number;
  badgeBg: string;
  /** Switch states [J0, J1, J2, J3] needed to connect Intake -> this channel (null = don't care) */
  valvePath: [0 | 1, (0 | 1) | null, (0 | 1) | null, (0 | 1) | null];
}

export interface MoodRepair {
  /** Text before the faulty segment */
  prefix: string;
  /** The broken mood-shift segment shown initially */
  faulty: string;
  /** Text after the faulty segment */
  suffix: string;
  /** 3 candidate fixes */
  options: [string, string, string];
  /** Index into options (0..2) that restores consistent verb mood */
  correctIndex: number;
  /** Short grammar rationale shown on repair or failure */
  repairHint: string;
}

export interface DispatchCard {
  id: string;
  serial: string;
  origin: string;
  mood: VerbMood;
  /** Full clean sentence (for clean cards) or repaired sentence (for broken cards) */
  cleanText: string;
  /** Present when the dispatch contains a broken mid-sentence mood shift */
  repair?: MoodRepair;
  /** Brief educational note explaining the verb mood */
  explanation: string;
  /** Minimum shift tier (1..3) */
  tier: 1 | 2 | 3;
}

export interface ActiveDispatch {
  card: DispatchCard;
  repaired: boolean;
  repairOpen: boolean;
  resolvedFaultText: string | null;
}

export interface FeedbackMessage {
  kind: 'success' | 'error' | 'info' | 'recess';
  title: string;
  detail: string;
  timestamp: number;
}

export interface ValveStates {
  j0: 0 | 1;
  j1: 0 | 1;
  j2: 0 | 1;
  j3: 0 | 1;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  bestScore: number;
  lives: number;
  suspicion: number; // 0..100
  shift: number;
  cleared: number;
  attempts: number;
  streak: number;
  bestStreak: number;
  stamps: number; // 0..5
  recessCharge: number; // 0..100
  recessTimeLeft: number; // seconds
  selectedMood: VerbMood;
  valves: ValveStates;
  activeDispatch: ActiveDispatch | null;
  muted: boolean;
  paused: boolean;
  player: {
    x: number;
    y: number;
    selectedMood: VerbMood;
    stamps: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  startGame(): void;
  restartGame(): void;
  routeToMood(mood: VerbMood): void;
  toggleValve(valveIndex: 0 | 1 | 2 | 3): void;
  transmitCurrent(): void;
  openRepair(): void;
  applyRepair(optionIndex: number): void;
  triggerRecess(): void;
  toggleMute(): void;
  pause(): void;
  resume(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
