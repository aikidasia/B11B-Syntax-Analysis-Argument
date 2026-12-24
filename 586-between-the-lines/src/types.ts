export type ActorId = 'clara' | 'julian' | 'eleanor' | 'arthur';

export type ExpressionIndex = 0 | 1 | 2 | 3;
// 0 = guarded/neutral, 1 = subtext revealed/intense, 2 = confused/flustered, 3 = confident/applause

export interface ActorProfile {
  id: ActorId;
  name: string;
  role: string;
  sheetPath: string;
  accentColor: string;
}

export interface SubtextOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface StageDirectionOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface DialogueBeat {
  id: string;
  beatNumber: number;
  speaker: ActorId;
  listener: ActorId;
  priorContext: string;
  spokenLine: string; // Supports *italics* for vocal emphasis
  clueHint: string;
  motives: SubtextOption[];
  stageDirections: StageDirectionOption[];
  directorInsight: string;
  actorDelivery: string;
  confusedReaction: string;
  runThroughWords: [string, string, string];
}

export interface SceneData {
  id: string;
  actLabel: string;
  title: string;
  setting: string;
  premise: string;
  leftActor: ActorId;
  rightActor: ActorId;
  spotlightTint: string;
  beats: DialogueBeat[];
}

export type ScreenMode = 'title' | 'playing' | 'runthrough' | 'scene_mastery' | 'victory' | 'gameover';

export interface BeatFeedback {
  kind: 'idle' | 'correct' | 'partial' | 'wrong';
  message: string;
  insight?: string;
}

export interface SaveData {
  schemaVersion: number;
  bestScore: number;
  scenesMastered: number;
  bestConfidenceAvg: number;
}

export interface GameSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  mode: ScreenMode;
  score: number;
  bestScore: number;
  lives: number;
  confidence: number;
  streak: number;
  sceneIndex: number;
  beatIndex: number;
  runThroughsLeft: number;
  muted: boolean;
  player: {
    activeSpeaker: ActorId;
    selectedMotiveId: string | null;
    selectedDirectionId: string | null;
  };
}

export interface GameHandle {
  state: GameSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
