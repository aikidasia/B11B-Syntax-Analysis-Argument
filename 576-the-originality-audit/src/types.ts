export type FlagKind = 'lift' | 'patchwrite';

export type OptionVerdict = 'paraphrase' | 'quote' | 'patchwrite' | 'lift' | 'distorted';

export type GradeStamp = 'PASS' | 'REVISE' | 'PLAGIARIZED';

export type GamePhase = 'title' | 'playing' | 'case_report' | 'final_report';

export interface SourceMetadata {
  author: string;
  year: number;
  page: number;
  title: string;
  publication: string;
}

export interface SourceSentence {
  id: string;
  text: string;
  keyConcept?: string;
}

export interface RewriteOption {
  id: string;
  text: string;
  verdict: OptionVerdict;
  integrityDelta: number; // 0 to 100 quality score for this passage
  overlapPercent: number;
  label: string; // Shown in mentor report (e.g., "Genuine Structural Paraphrase")
  feedback: string;
}

export interface CitationOption {
  id: string;
  text: string;
  isCorrect: boolean;
  errorReason?: string;
}

export interface FlaggedPassage {
  id: string;
  sourceSentenceId: string;
  flagKind: FlagKind;
  originalDraftText: string;
  overlapPercent: number;
  diagnostic: string;
  recommendedApproach: 'paraphrase' | 'quote';
  options: RewriteOption[];
  citations: CitationOption[];
}

export interface DraftSegment {
  type: 'clean' | 'flagged';
  text?: string;
  passageId?: string;
}

export interface CaseData {
  id: string;
  caseNumber: number;
  discipline: string;
  topic: string;
  difficulty: 'Level 1' | 'Level 2' | 'Level 3' | 'Level 4' | 'Level 5';
  brief: string;
  source: SourceMetadata;
  sourceSentences: SourceSentence[];
  draftTitle: string;
  studentName: string;
  draftSegments: DraftSegment[];
  passages: FlaggedPassage[];
}

export interface PassageResolution {
  passageId: string;
  optionId: string;
  citationId: string;
  verdict: OptionVerdict;
  citationCorrect: boolean;
  passageScore: number; // 0-100
  status: 'verified' | 'quoted' | 'warning' | 'plagiarized';
}

export interface CaseResult {
  caseId: string;
  caseNumber: number;
  topic: string;
  stamp: GradeStamp;
  integrityPercent: number;
  pointsEarned: number;
  citationAccuracy: number;
  resolutions: PassageResolution[];
}

export interface SavedProgress {
  schemaVersion: number;
  bestScore: number;
  casesPassed: number;
  completedCases: Record<string, GradeStamp>;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  phase: GamePhase;
  score: number;
  lives: number;
  streak: number;
  caseIndex: number;
  totalCases: number;
  integrityPercent: number;
  resolvedCount: number;
  totalFlagsInCase: number;
  selectedPassageId: string | null;
  draftOptionId: string | null;
  draftCitationId: string | null;
  lastStamp: GradeStamp | null;
  player: {
    rank: string;
    casesPassed: number;
    bestScore: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startAudit(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
