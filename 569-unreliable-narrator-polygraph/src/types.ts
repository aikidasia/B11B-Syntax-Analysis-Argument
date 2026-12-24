export type GameScreen = 'title' | 'playing' | 'verdict' | 'gameover';

export interface TestimonySegment {
  text: string;
  claimId?: string;
  claimCode?: string;
}

export interface ClaimItem {
  id: string;
  code: string;
  shortLabel: string;
  matchingEvidenceId: string;
  sealText: string;
  citationText: string;
  wrongHint: string;
}

export interface EvidenceItem {
  id: string;
  source: string;
  category: 'PHYSICAL CLUE' | 'WITNESS REACTION' | 'MARGIN RECORD' | 'BACKGROUND NOTE';
  text: string;
  isRedHerring?: boolean;
  redHerringHint?: string;
  tiltDeg: number;
  pinVariant: 'red' | 'brass';
}

export interface CaseData {
  id: string;
  numberLabel: string;
  title: string;
  narratorName: string;
  narratorRole: string;
  documentType: string;
  segments: TestimonySegment[];
  claims: ClaimItem[];
  evidence: EvidenceItem[];
  biasType: string;
  biasSummary: string;
}

export interface SaveData {
  schemaVersion: number;
  bestScore: number;
  casesCleared: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  caseIndex: number;
  totalCases: number;
  reliability: number;
  matchedCount: number;
  totalContradictions: number;
  attempts: number;
  correctCount: number;
  selectedClaimId: string | null;
  selectedEvidenceId: string | null;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startCase?(index: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
