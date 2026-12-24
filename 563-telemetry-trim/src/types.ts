export type SegmentKind = 'plain' | 'wordy' | 'essential';

export interface PhraseSegment {
  id: string;
  kind: SegmentKind;
  /** Original displayed text for this segment. */
  text: string;
  /** Concise replacement text for 'wordy' segments (empty string if pure redundant modifier removed). */
  replacement?: string;
  /** Short category tag for educational feedback (e.g. 'Wordy Phrase', 'Redundancy'). */
  category?: string;
  /** Explanation shown in the telemetry log when trimmed or when an essential fact is protected. */
  note?: string;
}

export interface DispatchMission {
  id: string;
  code: string;
  title: string;
  priority: 'URGENT' | 'CRITICAL' | 'PRIORITY';
  channel: string;
  /** Brief context line shown above the dispatch strip. */
  briefing: string;
  /** Maximum byte budget required to transmit the dispatch. */
  targetBytes: number;
  /** Maximum word budget shown alongside bytes for clarity. */
  targetWords: number;
  segments: PhraseSegment[];
}

export interface DispatchRecord {
  missionId: string;
  originalBytes: number;
  finalBytes: number;
  originalWords: number;
  finalWords: number;
  errors: number;
  hintsUsed: number;
}

export type ScreenMode = 'title' | 'playing' | 'gameover';

export interface SavedStats {
  bestScore: number;
  missionsCompleted: number;
  totalBytesSaved: number;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  lives: number;
  dispatchIndex: number;
  totalDispatches: number;
  missionCode: string;
  currentBytes: number;
  originalBytes: number;
  targetBytes: number;
  currentWords: number;
  originalWords: number;
  targetWords: number;
  meaningPct: number;
  trimmedCount: number;
  totalTrims: number;
  errorsCount: number;
  stamped: boolean;
  muted: boolean;
  player: {
    rank: string;
    bytesSaved: number;
    cleanDispatches: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startMission(): void;
  activateSegment(segmentId: string): boolean;
  nextDispatch(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
