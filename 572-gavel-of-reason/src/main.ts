import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { CASES } from './cases';
import { CourtroomAudio } from './audio';
import { DeskScene } from './DeskScene';
import { CourtroomUI } from './ui';
import type { ExhibitCategory, GamePhase, GameScreen, GameStateSnapshot, SaveData } from './types';

const SAVE_KEY = 'gavel_of_reason_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedCases: 1,
  caseStars: {},
  highScore: 0,
  totalCasesSolved: 0
};

function hydrateSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SAVE, caseStars: {} };
  }
  const obj = raw as Partial<SaveData>;
  const unlocked = Number.isFinite(obj.unlockedCases)
    ? Math.max(1, Math.min(CASES.length, Number(obj.unlockedCases)))
    : 1;
  const highScore = Number.isFinite(obj.highScore) ? Math.max(0, Number(obj.highScore)) : 0;
  const totalCasesSolved = Number.isFinite(obj.totalCasesSolved)
    ? Math.max(0, Number(obj.totalCasesSolved))
    : 0;
  const caseStars: Record<string, number> = {};
  if (obj.caseStars && typeof obj.caseStars === 'object') {
    for (const [k, v] of Object.entries(obj.caseStars)) {
      if (Number.isFinite(v)) {
        caseStars[k] = Math.max(0, Math.min(3, Number(v)));
      }
    }
  }
  return {
    schemaVersion: 1,
    unlockedCases: unlocked,
    caseStars,
    highScore,
    totalCasesSolved
  };
}

class GavelOfReasonApp {
  private game!: Phaser.Game;
  private deskScene!: DeskScene;
  private audio: CourtroomAudio;
  private ui!: CourtroomUI;

  private save: SaveData = { ...DEFAULT_SAVE, caseStars: {} };
  private screen: GameScreen = 'title';
  private phase: GamePhase = 'sorting';
  private caseIndex = 0;
  private score = 0;
  private caseScore = 0;
  private caseStars = 3;
  private accuracyPct = 100;
  private mistakes = 0;
  private attempts = 0;
  private sortedMap: Record<string, ExhibitCategory> = {};
  private wrongReasoningIds: string[] = [];
  private correctReasoningId: string | null = null;
  private feedbackText = 'Inspect each exhibit folder and file it into the correct courtroom tray.';
  private feedbackTone: 'info' | 'correct' | 'wrong' = 'info';
  private paused = false;

  constructor() {
    this.audio = new CourtroomAudio();
  }

  public async boot(): Promise<void> {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }

    const loaded = await loadState<SaveData>(SAVE_KEY, DEFAULT_SAVE);
    this.save = hydrateSave(loaded);

    registerAutoSave(() => ({ [SAVE_KEY]: this.save }), { intervalMs: 12000 });

    const container = document.getElementById('game-container');
    const uiRoot = document.getElementById('ui-root');
    if (!container || !uiRoot) return;

    this.deskScene = new DeskScene();
    this.ui = new CourtroomUI(uiRoot, {
      onStartCourt: () => this.startCourt(),
      onSelectCase: (idx) => this.loadCase(idx),
      onSortExhibit: (exId, cat) => this.handleSortExhibit(exId, cat),
      onSelectReasoning: (optId) => this.handleSelectReasoning(optId),
      onNextCase: () => this.nextCase(),
      onReplayCase: () => this.loadCase(this.caseIndex),
      onToggleMute: () => this.audio.toggleMute(),
      onPickupCard: () => {
        this.audio.unlockAndLoad();
        this.audio.playSfx('paper_pickup', { volume: 0.65 });
      },
      onUiClick: () => {
        this.audio.unlockAndLoad();
        this.audio.playSfx('ui_click', { volume: 0.55 });
      }
    });

    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: container,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#1d0f0a',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR'
      },
      scene: [this.deskScene]
    });

    // Handle WebGL context loss gracefully
    this.game.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.registerWindowHandle();
    this.renderUI();
  }

  private startCourt(): void {
    this.audio.unlockAndLoad();
    this.audio.playSfx('ui_click', { volume: 0.7 });
    const startIdx = Math.min(this.save.unlockedCases - 1, CASES.length - 1);
    this.screen = 'playing';
    this.loadCase(Math.max(0, startIdx));
  }

  public loadCase(index: number): void {
    const clamped = Math.max(0, Math.min(CASES.length - 1, index));
    this.caseIndex = clamped;
    this.screen = 'playing';
    this.phase = 'sorting';
    this.caseScore = 0;
    this.caseStars = 3;
    this.accuracyPct = 100;
    this.mistakes = 0;
    this.attempts = 0;
    this.sortedMap = {};
    this.wrongReasoningIds = [];
    this.correctReasoningId = null;
    this.feedbackText =
      'Phase 1: Drag or tap each exhibit folder into Strong Evidence, Weak Anecdote, or Off-Topic Distractor.';
    this.feedbackTone = 'info';

    // Start scales slightly tipped to show unresolved brief
    this.deskScene?.setScaleTilt(-0.22, -0.3);
    this.renderUI();
  }

  public handleSortExhibit(exhibitId: string, category: ExhibitCategory): { ok: boolean; message: string } {
    this.audio.unlockAndLoad();
    const currentCase = CASES[this.caseIndex];
    const ex = currentCase.exhibits.find((item) => item.id === exhibitId);
    if (!ex || this.phase !== 'sorting' || this.sortedMap[exhibitId]) {
      return { ok: false, message: '' };
    }

    this.attempts += 1;

    if (ex.category === category) {
      this.sortedMap[exhibitId] = category;
      this.caseScore += 100;
      this.score += 100;
      this.feedbackText = `${ex.code} Filed Correctly — ${ex.correctNote}`;
      this.feedbackTone = 'correct';

      this.audio.playSfx('paper_place', { volume: 0.7 });
      this.audio.playSfx('chime_correct', { volume: 0.72, rate: 0.98 + Object.keys(this.sortedMap).length * 0.03 });

      // Progressively level the brass scales toward balanced as exhibits are filed
      const progress = Object.keys(this.sortedMap).length / currentCase.exhibits.length;
      const remainingTilt = -0.22 * (1 - progress * 0.78);
      this.deskScene?.setScaleTilt(remainingTilt, 0.35);

      if (Object.keys(this.sortedMap).length === currentCase.exhibits.length) {
        this.phase = 'reasoning';
        this.feedbackText =
          'All exhibits filed! Now link your Strong Evidence to the Reasoning Warrant that proves the Claim.';
        this.feedbackTone = 'info';
        this.deskScene?.setScaleTilt(-0.06, 0.2);
      }

      this.renderUI();
      return { ok: true, message: this.feedbackText };
    } else {
      this.mistakes += 1;
      this.feedbackText = `Reconsider ${ex.code}: ${ex.wrongNote}`;
      this.feedbackTone = 'wrong';

      this.audio.playSfx('thud_wrong', { volume: 0.85 });
      navigator.vibrate?.(18);

      // Tip scales off-balance with a tactile wobble
      const tiltDir = category === 'strong' ? 0.3 : -0.3;
      this.deskScene?.setScaleTilt(tiltDir, tiltDir * 2.2);

      this.renderUI();
      return { ok: false, message: this.feedbackText };
    }
  }

  public handleSelectReasoning(optionId: string): { ok: boolean; message: string } {
    this.audio.unlockAndLoad();
    const currentCase = CASES[this.caseIndex];
    if (this.phase !== 'reasoning') return { ok: false, message: '' };

    const opt = currentCase.reasoningOptions.find((o) => o.id === optionId);
    if (!opt) return { ok: false, message: '' };

    this.attempts += 1;

    if (opt.isCorrect) {
      this.correctReasoningId = opt.id;
      const firstTryBonus = this.wrongReasoningIds.length === 0 ? 200 : 100;
      const accuracy = Math.max(40, Math.round(((this.attempts - this.mistakes) / Math.max(1, this.attempts)) * 100));
      this.accuracyPct = accuracy;
      this.caseStars = this.mistakes === 0 ? 3 : this.mistakes <= 2 ? 2 : 1;
      this.caseScore += firstTryBonus + this.caseStars * 50;
      this.score += firstTryBonus + this.caseStars * 50;

      this.feedbackText = opt.feedback;
      this.feedbackTone = 'correct';

      // Balance the scales and fire the celebratory chime
      this.deskScene?.celebrateBalance();
      this.audio.playSfx('scale_balance', { volume: 0.85 });

      // Update & persist progression
      const prevStars = this.save.caseStars[currentCase.id] ?? 0;
      if (this.caseStars > prevStars) {
        this.save.caseStars[currentCase.id] = this.caseStars;
      }
      this.save.unlockedCases = Math.max(this.save.unlockedCases, Math.min(CASES.length, this.caseIndex + 2));
      this.save.highScore = Math.max(this.save.highScore, this.score);
      this.save.totalCasesSolved = Object.keys(this.save.caseStars).length;
      void saveState(SAVE_KEY, this.save);

      this.renderUI();

      // Trigger dramatic wooden gavel slam before showing the verdict decree
      this.deskScene?.triggerGavelSlam(
        () => {
          this.audio.playSfx('gavel_slam', { volume: 0.95 });
          navigator.vibrate?.([20, 40, 30]);
        },
        () => {
          this.phase = 'verdict';
          this.audio.playSfx('stamp', { volume: 0.78 });
          this.renderUI();
        }
      );

      return { ok: true, message: opt.feedback };
    } else {
      this.mistakes += 1;
      if (!this.wrongReasoningIds.includes(opt.id)) {
        this.wrongReasoningIds.push(opt.id);
      }
      this.feedbackText = opt.feedback;
      this.feedbackTone = 'wrong';
      this.audio.playSfx('thud_wrong', { volume: 0.85 });
      navigator.vibrate?.(18);
      this.deskScene?.setScaleTilt(-0.26, -0.9);
      this.renderUI();
      return { ok: false, message: opt.feedback };
    }
  }

  private nextCase(): void {
    this.audio.playSfx('ui_click', { volume: 0.7 });
    if (this.caseIndex < CASES.length - 1) {
      this.loadCase(this.caseIndex + 1);
    }
  }

  private renderUI(): void {
    this.ui.render({
      screen: this.screen,
      phase: this.phase,
      cases: CASES,
      caseIndex: this.caseIndex,
      score: this.score,
      caseScore: this.caseScore,
      caseStars: this.caseStars,
      accuracyPct: this.accuracyPct,
      mistakes: this.mistakes,
      sortedMap: this.sortedMap,
      wrongReasoningIds: this.wrongReasoningIds,
      correctReasoningId: this.correctReasoningId,
      feedbackText: this.feedbackText,
      feedbackTone: this.feedbackTone,
      save: this.save,
      isMuted: this.audio.isMuted()
    });
  }

  private buildStateSnapshot(): GameStateSnapshot {
    const currentCase = CASES[this.caseIndex];
    const totalStars = Object.values(this.save.caseStars).reduce((a, b) => a + b, 0);
    const rank =
      totalStars >= 13
        ? 'Chief Appellate Justice'
        : totalStars >= 8
          ? 'Senior Circuit Judge'
          : totalStars >= 3
            ? 'Associate Magistrate'
            : 'Junior Appellate Judge';

    return {
      screen: this.screen,
      phase: this.phase,
      caseIndex: this.caseIndex,
      caseId: currentCase.id,
      score: this.score,
      lives: Math.max(1, 3 - Math.min(2, this.mistakes)),
      mistakes: this.mistakes,
      sortedCount: Object.keys(this.sortedMap).length,
      totalExhibits: currentCase.exhibits.length,
      scaleTilt: Number((this.deskScene?.getScaleTilt() ?? 0).toFixed(3)),
      unlockedCases: this.save.unlockedCases,
      player: {
        rank,
        casesSolved: this.save.totalCasesSolved,
        starsEarned: totalStars
      }
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state(): GameStateSnapshot {
        return self.buildStateSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.deskScene?.simStep(dt);
        }
      },
      pause(): void {
        self.paused = true;
        self.game?.scene.pause('DeskScene');
      },
      resume(): void {
        self.paused = false;
        self.game?.scene.resume('DeskScene');
      },
      startCase(caseIndex: number): void {
        self.loadCase(caseIndex);
      },
      sortExhibit(exhibitId: string, category: ExhibitCategory): boolean {
        return self.handleSortExhibit(exhibitId, category).ok;
      },
      selectReasoning(optionId: string): boolean {
        return self.handleSelectReasoning(optionId).ok;
      }
    };
  }
}

const app = new GavelOfReasonApp();
void app.boot();
