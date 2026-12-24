export type ToneOption = 'Sarcastic' | 'Reverent' | 'Anxious' | 'Playful' | 'Cynical';
export type MoodOption = 'Eerie' | 'Triumphant' | 'Melancholic' | 'Tense' | 'Whimsical';

export type ScreenState = 'title' | 'playing' | 'feedback' | 'gameover';

export interface ExcerptSegment {
  text: string;
  clueId?: string;
  clueType?: 'tone' | 'mood';
  clueNote?: string;
}

export interface CueData {
  id: string;
  actNumber: string;
  title: string;
  propKey: string;
  segments: ExcerptSegment[];
  targetTone: ToneOption;
  targetMood: MoodOption;
  directorSuccessNote: string;
  directorMismatchNote: string;
  timeLimitSeconds: number;
}

export interface LightingProfile {
  washColor: number;
  beamColor: number;
  intensity: number;
  particleStyle: 'motes' | 'mist' | 'sparks' | 'rain' | 'stars';
  chordHz: [number, number, number];
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  bestScore: number;
  lives: number;
  actIndex: number;
  totalActs: number;
  rank: string;
  timeLeft: number;
  selectedTone: ToneOption;
  selectedMood: MoodOption;
  cluesFound: number;
  cluesTotal: number;
  totalCluesFound: number;
  totalCluesPossible: number;
  perfectMixes: number;
  player: {
    tone: ToneOption;
    mood: MoodOption;
    cluesFound: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  setFaders(tone: ToneOption, mood: MoodOption): void;
  lockMix(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
