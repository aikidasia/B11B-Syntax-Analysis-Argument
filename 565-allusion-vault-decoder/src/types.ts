export type AllusionCategory = 'Mythology' | 'History' | 'Literature';

export interface OriginCard {
  id: string;
  title: string;
  era: string;
  category: AllusionCategory;
  medallionPath: string;
  summary: string;
  accentColor: string;
}

export interface MeaningChoice {
  id: string;
  tone: 'Warning' | 'Praise' | 'Consequence';
  text: string;
  isCorrect: boolean;
  explanation: string;
}

export interface AllusionTarget {
  id: string;
  phrase: string;
  originId: string;
  color: string;
  flashlightClue: string;
  choices: MeaningChoice[];
}

export interface CaseData {
  id: string;
  caseNumber: string;
  sectionTag: string;
  headline: string;
  byline: string;
  /** Passage text with tokens like {{a1}} marking highlighted allusion spans */
  passageTemplate: string;
  allusions: AllusionTarget[];
  /** 4 origin card IDs shown in the archive drawer (includes all correct origins + decoys) */
  drawerOriginIds: string[];
  newsFlashHeadline: string;
  newsFlashSubhead: string;
  deeperInsight: string;
}

export interface CompletedLink {
  allusionId: string;
  originId: string;
  color: string;
  decoded: boolean;
}

export interface CaseResult {
  caseId: string;
  caseNumber: string;
  headline: string;
  newsFlashHeadline: string;
  newsFlashSubhead: string;
  scoreEarned: number;
  mistakes: number;
  cluesUsed: number;
  allusionPhrases: string[];
}

export type ScreenMode = 'title' | 'playing' | 'gameover';

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  bestScore: number;
  lives: number;
  caseIndex: number;
  totalCases: number;
  flashlightCharges: number;
  maxFlashlightCharges: number;
  linkedCount: number;
  decodedCount: number;
  totalAllusionsInCase: number;
  mistakesInCase: number;
  muted: boolean;
  player: {
    activeAllusionId: string | null;
    dragging: boolean;
    casesSolved: number;
    focusedIndex: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectAllusion?: (id: string) => void;
  attemptLink?: (allusionId: string, originId: string) => boolean;
  selectMeaning?: (choiceId: string) => boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
