export type VoiceMode = 'active' | 'passive_by' | 'passive_omit';

export type ScreenState = 'title' | 'playing' | 'shift_complete' | 'gameover' | 'victory';

export interface StoryBrief {
  id: string;
  shift: 1 | 2 | 3;
  desk: string;
  isBreaking: boolean;
  briefTitle: string;
  briefText: string;
  doer: string;
  receiver: string;
  activeVerb: string;
  passiveVerb: string;
  passiveByVerb: string;
  startVoice: VoiceMode;
  targetVoice: VoiceMode;
  successNote: string;
}

export interface ShiftMeta {
  shift: 1 | 2 | 3;
  name: string;
  subtitle: string;
}

export interface SaveData {
  highScore: number;
  bestStreak: number;
  editionsCompleted: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  highScore: number;
  lives: number;
  maxLives: number;
  streak: number;
  bestStreak: number;
  shift: number;
  storyIndex: number;
  totalStories: number;
  storiesPublished: number;
  attempts: number;
  currentVoice: VoiceMode;
  targetVoice: VoiceMode;
  isBreaking: boolean;
  breakingTimeLeft: number;
  muted: boolean;
  player: {
    x: number;
    y: number;
    voice: VoiceMode;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setVoice?: (mode: VoiceMode) => void;
  submitStamp?: () => void;
  startGame?: () => void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
