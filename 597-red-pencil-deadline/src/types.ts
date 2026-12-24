export type ErrorCategory =
  | 'homophone'
  | 'subject-verb'
  | 'comma-splice'
  | 'dangling-modifier'
  | 'spelling-caps'
  | 'concision';

export interface CategoryMeta {
  id: ErrorCategory;
  label: string;
  shortTag: string;
}

export const ERROR_CATEGORIES: CategoryMeta[] = [
  { id: 'homophone', label: 'Homophone', shortTag: 'HOM' },
  { id: 'subject-verb', label: 'Subject-Verb', shortTag: 'S-V' },
  { id: 'comma-splice', label: 'Comma Splice', shortTag: 'CS' },
  { id: 'dangling-modifier', label: 'Dangling Modifier', shortTag: 'DM' },
  { id: 'spelling-caps', label: 'Spelling / Caps', shortTag: 'SP/CAP' },
  { id: 'concision', label: 'Concision', shortTag: 'CONC' },
];

export interface FixOption {
  text: string;
  isCorrect: boolean;
}

export interface InspectableSpan {
  id: string;
  originalText: string;
  isError: boolean;
  category?: ErrorCategory;
  options?: FixOption[];
  explanation: string;
}

export type ParagraphSegment =
  | { type: 'text'; text: string }
  | { type: 'span'; span: InspectableSpan };

export interface GalleyEdition {
  id: string;
  masthead: string;
  volumeLine: string;
  editionLine: string;
  priceLine: string;
  proofCode: string;
  headline: string;
  byline: string;
  dateline: string;
  deadlineSeconds: number;
  paragraphs: ParagraphSegment[][];
}

export type SpanStatus = 'unmarked' | 'shimmering' | 'corrected' | 'stet';

export type GameScreen = 'title' | 'playing' | 'printing' | 'summary' | 'gameover';

export interface RoundStats {
  editionIndex: number;
  errorsTotal: number;
  errorsCaught: number;
  decoysTotal: number;
  decoysStet: number;
  falsePositives: number;
  wrongAttempts: number;
  correctAttempts: number;
  timeRemaining: number;
  stress: number;
  editionScore: number;
}

export interface SaveData {
  schemaVersion: number;
  bestScore: number;
  editionsCompleted: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  bestScore: number;
  lives: number;
  stress: number;
  editionIndex: number;
  totalEditions: number;
  errorsCaught: number;
  errorsTotal: number;
  timeRemaining: number;
  falsePositives: number;
  streak: number;
  muted: boolean;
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
  startPressRun(): void;
  submitGalley(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
