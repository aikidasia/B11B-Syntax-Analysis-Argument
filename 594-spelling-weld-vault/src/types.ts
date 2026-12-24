export type RuleId = 'double' | 'drop_e' | 'keep_e' | 'exception';

export interface RuleDefinition {
  id: RuleId;
  index: number;
  keyNum: string;
  keyAlpha: string;
  shortLabel: string;
  subLabel: string;
  colorHex: string;
  colorInt: number;
  accentHex: string;
}

export interface WordEntry {
  id: string;
  prompt: string;          // Displayed on the ingot, e.g. "re·FÉR + ed" or "run + ing"
  phoneticTag: string;     // Subtle phonetic/stress cue badge, e.g. "C-V-C · STRESSED"
  welded: string;          // Resulting certified spelling, e.g. "referred"
  rule: RuleId;
  explanation: string;     // Brief rule explanation on error or success
  tier: 1 | 2 | 3;         // Minimum vault difficulty tier
  isExceptionBadge?: boolean;
  badgeId?: string;
  badgeTitle?: string;
  memoryHook?: string;
}

export interface CollectorBadgeInfo {
  badgeId: string;
  badgeTitle: string;
  word: string;
  memoryHook: string;
}

export interface VaultLevelConfig {
  vaultNumber: number;
  name: string;
  targetWelds: number;
  timeLimitSec: number;
  baseBeltSpeed: number;   // px per second in logical units (normalized to belt length)
  spawnIntervalSec: number;
  maxTier: 1 | 2 | 3;
  overdriveIntervalSec: number;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  highestVault: number;
  totalWeldsCertified: number;
  collectedBadgeIds: string[];
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'cleared' | 'gameover';
  vault: number;
  score: number;
  highScore: number;
  lives: number;
  weldsDone: number;
  weldsTarget: number;
  timeLeft: number;
  streak: number;
  overdriveActive: boolean;
  chronoActive: boolean;
  chronoCharge: number;
  collectedBadges: number;
  activeToken: { prompt: string; rule: RuleId; welded: string } | null;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startVault(vaultNumber?: number): void;
  routeGate(rule: RuleId): boolean;
  triggerChrono(): boolean;
  triggerOverdrive(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
