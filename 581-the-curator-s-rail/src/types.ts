export type GenreId =
  | 'memoir'
  | 'allegory'
  | 'satire'
  | 'editorial'
  | 'technical_manual'
  | 'biography';

export type PowerUpId = 'cat' | 'magnify' | 'magnet';

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface GenreConfig {
  id: GenreId;
  name: string;
  shortName: string;
  keyNumber: number; // 1..6
  accentHex: number;
  accentCss: string;
  row: 'top' | 'bottom';
  col: 0 | 1 | 2;
  hallmark: string;
}

export interface ExcerptClue {
  id: string;
  phrase: string;
  label: string;
  isRedHerring?: boolean;
}

export interface BookEntry {
  id: string;
  title: string;
  author: string;
  genre: GenreId;
  tier: 1 | 2 | 3;
  coverKey: 'book_burgundy' | 'book_emerald' | 'book_navy';
  excerpt: string;
  clues: ExcerptClue[];
  blendedNote?: string;
}

export interface ActiveBookInspection {
  instanceId: number;
  entry: BookEntry;
  foundClueIds: string[];
  hitRedHerringIds: string[];
  magnified: boolean;
}

export interface PowerUpState {
  cat: number;
  magnify: number;
  magnet: number;
  catActiveSeconds: number;
}

export interface HudSnapshot {
  screen: GameScreen;
  score: number;
  bestScore: number;
  streak: number;
  multiplier: number;
  bestStreak: number;
  wave: number;
  lives: number;
  maxLives: number;
  shelvedCount: number;
  mistakesCount: number;
  queueCount: number;
  overflowRatio: number; // 0..1
  pauseLockSeconds: number;
  selectedGenre: GenreId;
  powerUps: PowerUpState;
  activeBook: ActiveBookInspection | null;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    bestScore: number;
    lives: number;
    streak: number;
    multiplier: number;
    wave: number;
    shelvedCount: number;
    queueCount: number;
    selectedGenre: GenreId;
    activeBookGenre: GenreId | null;
    player: { x: number; y: number };
    powerUps: PowerUpState;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  routeTo(genre: GenreId): void;
  triggerPowerUp(id: PowerUpId): void;
  startGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
