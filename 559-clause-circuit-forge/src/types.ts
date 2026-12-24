export type PunctuationType = 'semicolon' | 'colon' | 'emdash';

export type GameScreen = 'title' | 'playing' | 'shop' | 'victory';

export type ClauseKind = 'independent' | 'fragment' | 'list' | 'explanation' | 'aside' | 'dependent';

export interface ShortRuleInfo {
  headline: string;
  badSchematic: string;
  goodSchematic: string;
}

export interface SocketSpec {
  id: string;
  expected: PunctuationType;
  magnifierHint: string;
  /** Specific rule diagram for each wrong punctuation tool */
  shortDiagrams: Partial<Record<PunctuationType, ShortRuleInfo>>;
}

export type ManuscriptSegment =
  | { type: 'text'; text: string; clauseKind?: ClauseKind }
  | { type: 'socket'; socketId: string };

export interface Manuscript {
  id: string;
  folio: string;
  title: string;
  inkEnabled: boolean;
  inkIntervalSec: number;
  baseReward: number;
  segments: ManuscriptSegment[];
  sockets: Record<string, SocketSpec>;
}

export type UpgradeId = 'insulated' | 'repellent' | 'magnifier';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  maxLevel: number;
  costs: number[];
  descriptions: string[];
}

export type UpgradeLevels = Record<UpgradeId, number>;

export interface InkBlot {
  id: number;
  /** Percentage 0..100 within manuscript-body-wrap */
  xPct: number;
  yPct: number;
  widthPx: number;
  heightPx: number;
  tapsLeft: number;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestStreak: number;
  manuscriptsMastered: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    streak: number;
    bestStreak: number;
    manuscriptIndex: number;
    manuscriptCount: number;
    activeSocketId: string | null;
    selectedTool: PunctuationType;
    filledSockets: number;
    totalSockets: number;
    inkCount: number;
    shortLockSec: number;
    insulatorCharges: number;
    upgrades: UpgradeLevels;
    attempts: number;
    correctCount: number;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  spawnInkNow(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
