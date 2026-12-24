export type ScreenState = 'title' | 'playing' | 'debrief' | 'victory' | 'gameover';

export type TabId = 'article' | 'about' | 'wireA' | 'wireB';

export type ClueCategory =
  | 'domain'
  | 'author'
  | 'date'
  | 'study'
  | 'funding'
  | 'corroboration';

export type ClueSignal = 'credible' | 'red_flag';

export type VerdictChoice = 'verify' | 'reject';

export interface EvidenceClue {
  id: string;
  tab: TabId;
  category: ClueCategory;
  signal: ClueSignal;
  label: string;
  snippet: string;
  explanation: string;
  weight: number;
}

export interface WireItem {
  id: string;
  source: string;
  timestamp: string;
  headline: string;
  body: string;
  clueId?: string;
  isBot?: boolean;
  botHandle?: string;
  accountAge?: string;
}

export interface BotSurgeConfig {
  triggerDelaySec: number;
  headline: string;
  summary: string;
  tellHint: string;
  fakePosts: WireItem[];
}

export interface CaseData {
  id: string;
  caseNumber: number;
  difficulty: 'Rookie' | 'Standard' | 'Senior' | 'Lead' | 'Chief';
  title: string;
  thumbnail: string;
  domain: string;
  urlPath: string;
  domainSuspicious: boolean;
  domainTooltip: string;
  outletName: string;
  outletTagline: string;
  headline: string;
  subhead: string;
  authorName: string;
  authorRole: string;
  authorClueId?: string;
  publishDate: string;
  dateClueId?: string;
  articleLead: string;
  articleBody: string[];
  citedStudyTitle: string;
  citedStudyMeta: string;
  studyClueId: string;
  aboutOrgName: string;
  aboutRegistered: string;
  aboutFundingTitle: string;
  aboutFundingText: string;
  aboutPolicyText: string;
  aboutClueId: string;
  aboutExtraClueId?: string;
  wireAName: string;
  wireAItems: WireItem[];
  wireBName: string;
  wireBItems: WireItem[];
  clues: EvidenceClue[];
  botSurge?: BotSurgeConfig;
  correctVerdict: VerdictChoice;
  debriefSummary: string;
  debriefBullets: string[];
}

export interface CaseResult {
  caseId: string;
  caseNumber: number;
  verdict: VerdictChoice;
  correct: boolean;
  retractionPenalty: boolean;
  trustDelta: number;
  scoreEarned: number;
  cluesFound: number;
  totalClues: number;
  botQuarantined: boolean;
}

export interface SaveData {
  schemaVersion: number;
  bestScore: number;
  bestTrust: number;
  shiftsCompleted: number;
  casesSolvedTotal: number;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  uiScreen: ScreenState;
  score: number;
  lives: number;
  trust: number;
  caseIndex: number;
  totalCases: number;
  activeTab: TabId;
  cluesFound: number;
  totalClues: number;
  credibilityEstimate: number;
  botSurgeActive: boolean;
  botQuarantined: boolean;
  player: {
    x: number;
    y: number;
    rank: string;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(): void;
  selectTab(tab: TabId): void;
  inspectClue(clueId: string): void;
  quarantineBots(): void;
  submitVerdict(choice: VerdictChoice): void;
  nextCase(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
