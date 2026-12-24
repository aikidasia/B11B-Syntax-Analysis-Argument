export type ScreenMode = 'title' | 'playing' | 'calm' | 'gameover';

export type PropKey =
  | 'mic'
  | 'folder'
  | 'calendar'
  | 'extinguisher'
  | 'magnifier'
  | 'rulebook'
  | 'megaphone'
  | 'phone';

export type ReporterPose = 0 | 1 | 2 | 3; // 0: confident, 1: shocked/mishap, 2: curious/investigating, 3: celebrating

export type AnimMotionStyle =
  | 'refuse_quit'
  | 'surrender_stamp'
  | 'leak_secret'
  | 'postpone_calendar'
  | 'extinguish_fire'
  | 'inspect_clue'
  | 'lookup_book'
  | 'execute_plan'
  | 'keep_broadcasting'
  | 'follow_rules'
  | 'cancel_event'
  | 'reject_offer'
  // Mishap animations
  | 'mishap_handout_secrets'
  | 'mishap_wave_flag'
  | 'mishap_power_out'
  | 'mishap_stink_mug'
  | 'mishap_walk_off'
  | 'mishap_return_mic'
  | 'mishap_spray_calendar'
  | 'mishap_wear_calendar'
  | 'mishap_hang_high'
  | 'mishap_delay_fire'
  | 'mishap_set_down'
  | 'mishap_stuff_drawer'
  | 'mishap_stare_ceiling'
  | 'mishap_duck_danger'
  | 'mishap_tuck_baby'
  | 'mishap_head_inside'
  | 'mishap_glance_over'
  | 'mishap_stare_shoes'
  | 'mishap_talk_dark'
  | 'mishap_lift_desk'
  | 'mishap_stack_boxes'
  | 'mishap_carry_mic_out'
  | 'mishap_party_wild'
  | 'mishap_squeeze_door'
  | 'mishap_glue_wall'
  | 'mishap_bow_book'
  | 'mishap_stand_book'
  | 'mishap_shout_megaphone'
  | 'mishap_call_sick'
  | 'mishap_chat_lunch'
  | 'mishap_blast_speaker'
  | 'mishap_nap_desk'
  | 'mishap_empty_pockets';

export interface ParticleOption {
  particle: string;
  isCorrect: boolean;
  mishapAnim: AnimMotionStyle;
  mishapProp: PropKey;
  mishapCaption: string;
  explanation: string;
}

export interface DispatchScenario {
  id: string;
  shift: number;
  region: string;
  headlineTag: string;
  baseVerb: string;
  targetParticle: string;
  sentenceBefore: string;
  sentenceAfter: string;
  briefCue: string;
  briefAnim: AnimMotionStyle;
  briefProp: PropKey;
  briefPose: ReporterPose;
  successCaption: string;
  meaningTip: string;
  options: ParticleOption[];
}

export interface AnchorTip {
  title: string;
  subtitle: string;
  tip: string;
  example: string;
}

export interface SaveProgress {
  schemaVersion: number;
  bestScore: number;
  bestAccuracy: number;
  broadcastsCompleted: number;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  lives: number;
  streak: number;
  bestStreak: number;
  dispatchIndex: number;
  totalDispatches: number;
  correctCount: number;
  attemptsCount: number;
  timeRemaining: number;
  maxTime: number;
  lowTimeAlert: boolean;
  muted: boolean;
  activeDispatchId: string | null;
  player: {
    selectedVerb: string;
    lastWiredParticle: string | null;
    inMishap: boolean;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startBroadcast(): void;
  wireParticle(particle: string): void;
  nextFromCalm(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
