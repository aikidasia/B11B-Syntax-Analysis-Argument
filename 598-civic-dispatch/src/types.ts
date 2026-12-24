export type GameScreen = 'title' | 'overview' | 'playing' | 'chapter_complete' | 'gameover';

export type CharacterId =
  | 'vance'
  | 'lin'
  | 'okafor'
  | 'morales'
  | 'novak'
  | 'castillo';

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  title: string;
  department: string;
  accentColor: string;
  portraitPath: string;
}

export interface VocabWord {
  id: string;
  word: string;
  partOfSpeech: 'verb' | 'noun' | 'adjective';
  definition: string;
  usageHint: string;
  example: string;
}

export interface MemoSlot {
  id: string;
  correctWordId: string;
  contextHint: string;
}

export interface MisunderstandingEntry {
  replyHeadline: string;
  replyBody: string;
  vocabInsight: string;
}

export interface MemoData {
  id: string;
  code: string;
  timestamp: string;
  senderId: CharacterId;
  recipientId: CharacterId;
  subject: string;
  urgency: 'PRIORITY' | 'URGENT' | 'CRITICAL';
  incomingBriefing: string[];
  /** Segments alternating static text and slot placeholders like "{{slot0}}". */
  draftTemplate: string;
  slots: MemoSlot[];
  wordBankIds: string[];
  successHeadline: string;
  successReply: string;
  successTakeaway: string;
  /** Keyed by `${slotId}:${wrongWordId}` with fallback by `wrongWordId`. */
  misunderstandings: Record<string, MisunderstandingEntry>;
}

export interface CivicUpgrade {
  id: string;
  name: string;
  departmentTag: string;
  description: string;
  /** Normalized position (0..1) on the city panorama canvas for the glowing landmark beacon. */
  mapX: number;
  mapY: number;
}

export interface ChapterData {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  departments: string;
  focusWords: string[];
  leadCharacterId: CharacterId;
  partnerCharacterId: CharacterId;
  briefingSummary: string;
  upgrade: CivicUpgrade;
  memos: MemoData[];
}

export interface SaveState {
  schemaVersion: number;
  unlockedChapterIndex: number;
  completedMemoIds: string[];
  completedChapterIds: string[];
  unlockedUpgradeIds: string[];
  masteredWordIds: string[];
  civicTrust: number;
  clarityStreak: number;
  highScore: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  civicTrust: number;
  clarityStreak: number;
  chapterIndex: number;
  memoIndex: number;
  slotsFilled: number;
  slotsTotal: number;
  unlockedUpgrades: number;
  masteredWords: number;
  player: {
    role: string;
    activeChapterId: string | null;
    activeMemoId: string | null;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectWordForNextSlot?(wordId: string): boolean;
  dispatchMemo?(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
