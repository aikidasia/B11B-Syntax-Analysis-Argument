export type ScreenState = 'title' | 'playing' | 'summary' | 'gameover';

export type ContractKind = 'pronoun-case' | 'reflexive-check';

export interface ChoiceOption {
  id: string;
  label: string;
  sublabel?: string;
  isCorrect: boolean;
  /** Text that replaces the pronoun slot in the sentence once solved */
  resolvedText: string;
}

export interface EditorialContract {
  id: string;
  code: string;
  tag: string;
  kind: ContractKind;
  prompt: string;
  /** Text before the shutter-covered phrase */
  beforeShutter: string;
  /** Phrase covered by the sliding privacy shutter (compound noun or removable -self pronoun) */
  shutterPhrase: string;
  /** Text between shutter phrase and pronoun slot (usually empty or space) */
  betweenText: string;
  /** Display inside the pronoun slot before resolution (e.g. "I / me" or "myself") */
  slotDisplay: string;
  /** Individual inline option tokens for pronoun-case red slide-out animation */
  inlineOptions?: [string, string];
  /** Text after the pronoun slot */
  afterSlot: string;
  /** Whether the shutter itself covers the pronoun slot (for Tier 3 Intensive/Reflexive removal test) */
  shutterCoversSlot?: boolean;
  /** What the Audio-Check bar reads aloud/displays when the shutter is locked */
  audioCheckIsolated: string;
  /** Brief grammar hint shown on an incorrect selection */
  errorHint: string;
  /** Brief confirmation note shown on approval */
  successNote: string;
  options: ChoiceOption[];
}

export interface EditorialTier {
  id: number;
  name: string;
  shortLabel: string;
  badgeId: string;
  badgeName: string;
  badgeImage: string;
  unlockRequirement: string;
  contracts: EditorialContract[];
}

export interface BadgeDef {
  id: string;
  name: string;
  description: string;
  image: string;
}

export interface SaveData {
  schemaVersion: number;
  unlockedTiers: number[];
  earnedBadges: string[];
  highScore: number;
  totalCleared: number;
  totalShutterChecks: number;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  lives: number;
  player: {
    tierIndex: number;
    contractIndex: number;
    shutterLocked: boolean;
    streak: number;
    accuracy: number;
  };
  unlockedTiers: number[];
  earnedBadges: string[];
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startTier(tierIndex?: number): void;
  toggleShutter(force?: boolean): void;
  selectOption(optionIndex: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
