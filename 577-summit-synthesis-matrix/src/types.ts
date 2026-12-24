export type DropZoneId = 'authorA' | 'shared' | 'authorB';

export type GameScreen = 'title' | 'playing' | 'gameover';

export type RoundPhase = 'sorting' | 'statistic' | 'ratified';

export interface AuthorPassage {
  id: 'authorA' | 'authorB';
  name: string;
  publication: string;
  headline: string;
  stanceTag: string;
  paragraphs: string[];
  highlightedStat: string;
}

export interface StatementToken {
  id: string;
  text: string;
  correctZone: DropZoneId;
  hint: string;
  evidenceTag: string;
}

export interface StatOption {
  id: string;
  label: string;
  text: string;
  isCorrect: boolean;
  feedback: string;
}

export interface StatisticChallenge {
  statQuote: string;
  question: string;
  options: StatOption[];
  synthesisTakeaway: string;
}

export interface DebateTopic {
  id: string;
  summitNumber: string;
  title: string;
  subtitle: string;
  treatyName: string;
  authorA: AuthorPassage;
  authorB: AuthorPassage;
  tokens: StatementToken[];
  statisticChallenge: StatisticChallenge;
}

export interface PersistedProgress {
  schemaVersion: number;
  bestScore: number;
  ratifiedTopicIds: string[];
  totalCorrectPlacements: number;
  totalMistakes: number;
}

export interface SummitGameState {
  screen: GameScreen;
  score: number;
  lives: number;
  streak: number;
  bestScore: number;
  topicIndex: number;
  topicCount: number;
  topicId: string;
  phase: RoundPhase;
  placedCount: number;
  totalTokens: number;
  mistakesInRound: number;
  totalMistakes: number;
  ratifiedCount: number;
  muted: boolean;
  player: {
    role: string;
    selectedTokenId: string | null;
  };
}

export interface GameHandle {
  state: SummitGameState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectTopic?(index: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
