export type MorphemeKind = 'prefix' | 'root' | 'suffix';

export type ToolMode = 'slot' | 'chisel' | 'compass';

export type GameScreen = 'title' | 'playing' | 'headline' | 'gameover' | 'victory';

export interface MorphemeShardConfig {
  id: string;
  text: string;
  kind: MorphemeKind;
  meaning: string;
  encrusted?: boolean;
}

export interface TargetWordConfig {
  word: string;
  prefix: string | null;
  root: string;
  suffix: string | null;
  definition: string;
  breakdown: string;
  /** Normalized coordinates inside the constellation dome (0..1) */
  starX: number;
  starY: number;
}

export interface BonusWordConfig {
  word: string;
  prefix: string | null;
  root: string;
  suffix: string | null;
  definition: string;
}

export interface HeadlineChallengeConfig {
  publication: string;
  headline: string;
  targetWord: string;
  choices: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanation: string;
}

export interface DigSiteConfig {
  id: string;
  root: string;
  origin: 'Greek' | 'Latin';
  meaning: string;
  siteName: string;
  accentColor: number;
  shards: MorphemeShardConfig[];
  targetWords: TargetWordConfig[];
  bonusWords: BonusWordConfig[];
  headline: HeadlineChallengeConfig;
}

export interface SaveData {
  schemaVersion: number;
  siteIndex: number;
  score: number;
  lives: number;
  completedSites: string[];
  decodedHeadlines: string[];
  foundWordsBySite: Record<string, string[]>;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  highScore: number;
  lives: number;
  stability: number;
  siteIndex: number;
  siteId: string;
  activeRoot: string;
  toolMode: ToolMode;
  constellationsCompleted: number;
  headlinesDecoded: number;
  forgedWordsInSite: number;
  totalWordsInSite: number;
  slotted: {
    prefix: string | null;
    root: string | null;
    suffix: string | null;
  };
  player: {
    x: number;
    y: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectTool(mode: ToolMode): void;
  forgeCurrentAnvil(): void;
  clearAnvil(): void;
  openSite(index: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
