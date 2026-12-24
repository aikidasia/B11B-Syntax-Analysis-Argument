export type RhymeLetter = 'A' | 'B' | 'C' | 'D';

export type PoemForm = 'Haiku' | 'Limerick' | 'Sonnet' | 'Free Verse';

export type GameScreen = 'title' | 'playing' | 'poem_complete' | 'gameover';

export interface SyllableSpec {
  text: string;
  stressed: boolean;
  /** True if this syllable continues the previous syllable within the same word */
  joinPrev?: boolean;
  /** True if this syllable is part of the end-rhyme word */
  isEndWord?: boolean;
  /** True if a stray tangle knot initially blocks this tile */
  hasKnot?: boolean;
}

export interface PoemLineSpec {
  syllables: SyllableSpec[];
  rhyme: RhymeLetter;
  isVolta?: boolean;
}

export interface PoemSpec {
  id: string;
  index: number;
  form: PoemForm;
  title: string;
  meterLabel: string;
  rhymeSchemeLabel: string;
  availableLetters: RhymeLetter[];
  voltaHint: string;
  meaningInsight: string;
  lines: PoemLineSpec[];
}

export interface PoemProgress {
  poemId: string;
  /** Cleared knot keys: `${lineIdx}:${sylIdx}` */
  clearedKnots: Set<string>;
  /** Correctly tagged line indices -> RhymeLetter */
  taggedRhymes: Record<number, RhymeLetter>;
  /** Correctly tapped stressed syllable keys: `${lineIdx}:${sylIdx}` */
  markedBeats: Set<string>;
  /** Whether the pattern break / volta line has been spotted */
  voltaFound: boolean;
  /** Whether the whole poem is woven */
  completed: boolean;
}

export interface SaveState {
  schemaVersion: number;
  highScore: number;
  completedPoemIds: string[];
  score: number;
  currentPoemIndex: number;
}

export interface LineVisualRect {
  lineIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rhyme: RhymeLetter | null;
  voltaFound: boolean;
}

export interface LoomBridge {
  setLineRects(rects: LineVisualRect[]): void;
  setIlluminatedCount(count: number): void;
  triggerBeatPulse(lineIndex: number, screenX: number, screenY: number, rhyme: RhymeLetter | null): void;
  triggerRhymeWeave(lineIndex: number, rhyme: RhymeLetter): void;
  triggerKnotUntie(screenX: number, screenY: number): void;
  triggerVoltaSeal(screenX: number, screenY: number): void;
  triggerStitchBurst(completedCount: number): void;
  stepSim(seconds: number): void;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    poemIndex: number;
    poemId: string;
    completedPoems: number;
    totalPoems: number;
    knotsRemaining: number;
    rhymesTagged: number;
    beatsMarked: number;
    voltaFound: boolean;
    player: {
      activeLetter: RhymeLetter;
      stitchesWoven: number;
      mistakes: number;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  /** Helper for deterministic verification */
  completeCurrentPoem?(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
