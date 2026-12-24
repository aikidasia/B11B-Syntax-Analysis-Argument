export type DisciplineId = 'law' | 'science' | 'arts' | 'economics';

export interface DisciplineMeta {
  id: DisciplineId;
  label: string;
  color: string;
  glow: string;
  bgTint: string;
  shortCode: string;
}

export const DISCIPLINES: Record<DisciplineId, DisciplineMeta> = {
  law: {
    id: 'law',
    label: 'Law',
    color: '#60a5fa',
    glow: 'rgba(96, 165, 250, 0.72)',
    bgTint: 'rgba(37, 99, 235, 0.22)',
    shortCode: 'LAW',
  },
  science: {
    id: 'science',
    label: 'Science',
    color: '#34d399',
    glow: 'rgba(52, 211, 153, 0.72)',
    bgTint: 'rgba(16, 185, 129, 0.22)',
    shortCode: 'SCI',
  },
  arts: {
    id: 'arts',
    label: 'Arts',
    color: '#f472b6',
    glow: 'rgba(244, 114, 182, 0.72)',
    bgTint: 'rgba(236, 72, 153, 0.22)',
    shortCode: 'ART',
  },
  economics: {
    id: 'economics',
    label: 'Economics',
    color: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.72)',
    bgTint: 'rgba(245, 158, 11, 0.22)',
    shortCode: 'ECO',
  },
};

export const DISCIPLINE_ORDER: DisciplineId[] = ['law', 'science', 'arts', 'economics'];

export type TrapType = 'exact' | 'everyday' | 'cross-domain' | 'distractor';

export interface DefinitionOption {
  id: string;
  label: string;
  definition: string;
  trapType: TrapType;
  isCorrect: boolean;
  feedback: string;
}

export interface ClueToken {
  phrase: string;
  hint: string;
}

export interface LexiconCase {
  id: string;
  caseCode: string;
  word: string;
  displayWord: string;
  discipline: DisciplineId;
  subDiscipline: string;
  sourceTitle: string;
  /** Excerpt with {{target}} for the target word and [[clue phrase]] for syntax clues */
  excerpt: string;
  clueNotes: Record<string, string>;
  lampHint: string;
  footnote: string;
  linkInsight: string;
  options: DefinitionOption[];
}

export interface BriefingSet {
  id: string;
  title: string;
  subtitle: string;
  targetWords: string[];
  cases: LexiconCase[];
}

export interface SolvedRecord {
  caseId: string;
  word: string;
  discipline: DisciplineId;
  subDiscipline: string;
  firstTry: boolean;
  pointsEarned: number;
}

export interface NeonThread {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  color: string;
  glow: string;
  progress: number; // 0..1 snap-in animation
  pulsePhase: number;
  isEvidenceLink: boolean;
  label?: string;
}

export interface SavedProgress {
  schemaVersion: number;
  highScore: number;
  bestStreak: number;
  totalEvidenceLinks: number;
  completedBriefings: string[];
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  briefingIndex: number;
  briefingTitle: string;
  caseIndex: number;
  totalCases: number;
  currentWord: string;
  currentDiscipline: DisciplineId;
  score: number;
  highScore: number;
  streak: number;
  bestStreak: number;
  multiplier: number;
  lives: number;
  evidenceLinks: number;
  firstTryCorrect: number;
  lampOn: boolean;
  lensOn: boolean;
  footnoteRevealed: boolean;
  muted: boolean;
  caseSolved: boolean;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startBriefing(index?: number): void;
  toggleLamp(): void;
  toggleLens(): void;
  pinOption(optionIndex: number): void;
  nextCase(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
