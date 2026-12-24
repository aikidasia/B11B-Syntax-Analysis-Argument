export type RegisterTier = 0 | 1 | 2;

export type ChannelId = 'chat' | 'newsletter' | 'grant';

export type ScreenMode = 'title' | 'playing' | 'gameover';

export interface ChannelConfig {
  id: ChannelId;
  title: string;
  shortTitle: string;
  audience: string;
  targetRegister: RegisterTier;
  icon: string;
  unlockRep: number;
  toneGuide: string;
}

export interface PhraseSlot {
  id: string;
  options: [string, string, string]; // [Informal, Neutral, Formal]
  initialTier: RegisterTier;
  clashReasons: [string, string, string];
}

export type DraftSegment = string | { slotId: string };

export interface SlangShiftRule {
  headline: string;
  detail: string;
  kind: 'channel_shift' | 'slot_shift';
  newTargetTier: RegisterTier;
  affectedSlotId?: string;
  triggerAfterTunes: number;
}

export interface DraftAssignment {
  id: string;
  topic: string;
  channelId: ChannelId;
  segments: DraftSegment[];
  slots: PhraseSlot[];
  slangShift: SlangShiftRule;
}

export interface SavedProgress {
  schemaVersion: number;
  highRep: number;
  bestRating: number;
  totalBroadcasts: number;
  unlockedGrant: boolean;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  rep: number;
  lives: number;
  strikes: number;
  streak: number;
  bestStreak: number;
  broadcastsCompleted: number;
  agencyRating: number;
  activeChannel: ChannelId;
  targetRegister: RegisterTier;
  consistency: number;
  selectedSlotIndex: number;
  slangShiftActive: boolean;
  grantUnlocked: boolean;
  draftId: string;
  player: {
    selectedSlotId: string;
    selectedTier: RegisterTier;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  selectChannel(channelId: ChannelId): void;
  selectSlot(index: number): void;
  setDialTier(tier: RegisterTier): void;
  broadcast(): boolean;
  triggerSlangShiftNow(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
