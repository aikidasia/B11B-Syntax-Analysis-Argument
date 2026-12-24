import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { CAMPAIGN_CASES } from './data/cases';
import { BoardScene } from './boardScene';
import { UIManager } from './uiManager';
import { StudioAudio } from './audio';
import type {
  AppealType,
  CampaignCase,
  CaseResult,
  ExcerptSegment,
  GameRuntimeState,
  VerdictId,
} from './types';

const HIGH_SCORE_KEY = 'prism_persuasion_highscore_v1';

class PrismGameController {
  private audio = new StudioAudio();
  private ui!: UIManager;
  private scene!: BoardScene;
  private phaserGame!: Phaser.Game;

  private remainingSegments: ExcerptSegment[] = [];
  private caseResults: CaseResult[] = [];
  private caseCorrectTags = 0;
  private caseTotalTags = 0;
  private caseScoreAccum = 0;
  private lastTickSecond = -1;
  private lastWarning: string | null = null;
  private timerHandle: number | null = null;
  private lastFrameTs = 0;
  private prevGamepadButtons: boolean[] = [];

  state: GameRuntimeState = {
    screen: 'title',
    score: 0,
    highScore: 0,
    lives: 3,
    caseIndex: 0,
    totalCases: CAMPAIGN_CASES.length,
    timeRemaining: CAMPAIGN_CASES[0].timeLimit,
    timedMode: true,
    paused: false,
    meters: { ethos: 1, pathos: 1, logos: 1 },
    remainingSegments: 0,
    taggedCount: 0,
    correctTags: 0,
    totalTags: 0,
    imbalanceWarning: null,
    player: {
      selectedSegmentId: null,
      streak: 0,
    },
  };

  async boot(): Promise<void> {
    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => undefined);
    }

    const savedBest = await loadState<number>(HIGH_SCORE_KEY, 0);
    this.state.highScore = typeof savedBest === 'number' ? savedBest : 0;

    // Preload audio buffers in background
    void this.audio.init();

    const uiRoot = document.getElementById('ui-root');
    if (!uiRoot) throw new Error('Missing #ui-root');

    this.ui = new UIManager(uiRoot, {
      onStartGame: (timedMode) => this.startNewRun(timedMode),
      onSelectSegment: (id) => this.selectSegment(id),
      onTagSegment: (segId, appeal) => this.handleTagSegment(segId, appeal),
      onDragHover: (appeal) => this.scene?.setHoverAppeal(appeal),
      onSubmitVerdict: (verdict) => this.handleSubmitVerdict(verdict),
      onNextCase: () => this.advanceToNextCase(),
      onRestartAll: () => this.startNewRun(this.state.timedMode),
      onTogglePause: () => this.togglePause(),
      onToggleMute: () => this.audio.toggleMute(),
    });
    this.ui.setMuteIcon(this.audio.isMuted());

    this.scene = new BoardScene({
      onReady: () => {
        this.scene.setMeters({ ethos: 1, pathos: 1, logos: 1 }, false, true);
        this.ui.setSceneReady();
        this.registerCanvasContextLoss();
      },
      onPrismClick: (appeal) => {
        if (this.state.screen !== 'playing' || this.state.paused) return;
        const targetId =
          this.state.player.selectedSegmentId ?? this.remainingSegments[0]?.id ?? null;
        if (targetId) {
          this.handleTagSegment(targetId, appeal);
        }
      },
      onLayoutChange: (positions) => {
        this.ui.updatePrismLayout(positions);
      },
    });

    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#0d1424',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [this.scene],
    });

    this.bindKeyboard();
    this.registerWindowHandle();
    this.startLoop();
  }

  private registerCanvasContextLoss(): void {
    const canvas = this.phaserGame.canvas;
    if (!canvas) return;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  }

  private registerWindowHandle(): void {
    window.game = {
      state: this.state,
      sim: (seconds: number) => this.stepSimulation(seconds),
      pause: () => {
        if (this.state.screen === 'playing' && !this.state.paused) {
          this.togglePause();
        }
      },
      resume: () => {
        if (this.state.screen === 'playing' && this.state.paused) {
          this.togglePause();
        }
      },
      startCase: (index: number) => {
        const clamped = Math.max(0, Math.min(CAMPAIGN_CASES.length - 1, index));
        this.state.screen = 'playing';
        this.loadCase(clamped);
      },
    };
  }

  private currentCase(): CampaignCase {
    return CAMPAIGN_CASES[this.state.caseIndex] ?? CAMPAIGN_CASES[0];
  }

  private startNewRun(timedMode: boolean): void {
    this.audio.unlockAndStartBgm();
    this.audio.play('click');

    this.state.timedMode = timedMode;
    this.state.score = 0;
    this.state.lives = 3;
    this.state.correctTags = 0;
    this.state.totalTags = 0;
    this.state.taggedCount = 0;
    this.state.player.streak = 0;
    this.caseResults = [];

    this.loadCase(0);
  }

  private loadCase(index: number): void {
    this.state.caseIndex = index;
    const c = this.currentCase();

    this.state.screen = 'playing';
    this.state.paused = false;
    this.state.timeRemaining = c.timeLimit;
    this.state.meters = { ethos: 0, pathos: 0, logos: 0 };
    this.state.imbalanceWarning = null;
    this.lastWarning = null;
    this.lastTickSecond = -1;
    this.caseCorrectTags = 0;
    this.caseTotalTags = c.segments.length;
    this.caseScoreAccum = 0;

    this.remainingSegments = [...c.segments];
    this.state.remainingSegments = this.remainingSegments.length;
    this.state.player.selectedSegmentId = this.remainingSegments[0]?.id ?? null;

    this.scene.setMeters(this.state.meters, false, false);
    this.ui.renderState(this.state, c, this.remainingSegments);
  }

  private selectSegment(id: string): void {
    if (this.state.screen !== 'playing' || this.state.paused) return;
    if (this.state.player.selectedSegmentId === id) return;
    this.state.player.selectedSegmentId = id;
    this.audio.play('click', { volume: 0.45 });
    this.ui.renderState(this.state, this.currentCase(), this.remainingSegments);
  }

  private handleTagSegment(segmentId: string, chosenAppeal: AppealType): void {
    if (this.state.screen !== 'playing' || this.state.paused) return;
    const idx = this.remainingSegments.findIndex((s) => s.id === segmentId);
    if (idx === -1) return;

    const seg = this.remainingSegments[idx];
    this.remainingSegments.splice(idx, 1);

    const correct = seg.appeal === chosenAppeal;
    this.state.taggedCount += 1;
    this.state.totalTags += 1;

    // Channel the excerpt's true rhetorical appeal into the prism meter so the board verdict stays accurate
    this.state.meters[seg.appeal] += 1;

    if (correct) {
      this.caseCorrectTags += 1;
      this.state.correctTags += 1;
      this.state.player.streak += 1;
      const gain = 120 + Math.min(4, this.state.player.streak - 1) * 25;
      this.state.score += gain;
      this.caseScoreAccum += gain;

      this.audio.play('tagCorrect');
      this.scene.triggerTagFeedback(seg.appeal, true);
      this.ui.showToast(`✓ +${gain} · ${seg.explanation}`, 'correct');
    } else {
      this.state.player.streak = 0;
      this.audio.play('tagWrong');
      this.scene.triggerTagFeedback(chosenAppeal, false);
      this.ui.showToast(
        `✕ Tagged ${chosenAppeal.toUpperCase()} — Actually ${seg.explanation}`,
        'wrong'
      );
    }

    // Evaluate live balance / imbalance
    const warning = this.detectImbalanceWarning();
    const isBalanced =
      !warning &&
      this.state.meters.ethos > 0 &&
      this.state.meters.pathos > 0 &&
      this.state.meters.logos > 0;
    this.state.imbalanceWarning = warning;
    this.scene.setMeters(this.state.meters, Boolean(warning), isBalanced);

    if (warning && warning !== this.lastWarning) {
      this.lastWarning = warning;
      this.audio.play('warning');
      this.scene.triggerImbalanceShockwave();
    } else if (isBalanced && this.remainingSegments.length === 0) {
      this.audio.play('prismSurge');
    }

    this.state.remainingSegments = this.remainingSegments.length;
    this.state.player.selectedSegmentId = this.remainingSegments[0]?.id ?? null;

    this.ui.renderState(this.state, this.currentCase(), this.remainingSegments);

    if (this.remainingSegments.length === 0) {
      this.enterVerdictPhase(false);
    }
  }

  private detectImbalanceWarning(): string | null {
    const { ethos, pathos, logos } = this.state.meters;
    const total = ethos + pathos + logos;
    if (total < 3) return null;

    if (pathos >= 3 && logos === 0) {
      return 'EXTREME PATHOS · ZERO LOGOS';
    }
    if (ethos >= 3 && logos === 0) {
      return 'AUTHORITY OVERLOAD · ZERO LOGOS';
    }
    if (ethos + pathos >= 4 && logos === 0) {
      return 'NO LOGICAL DATA DETECTED';
    }
    return null;
  }

  private enterVerdictPhase(timedOut: boolean): void {
    this.state.screen = 'verdict';
    this.state.paused = false;

    // If timed out with unsorted segments, auto-populate remaining meters so telemetry is accurate
    if (timedOut && this.remainingSegments.length > 0) {
      for (const seg of this.remainingSegments) {
        this.state.meters[seg.appeal] += 1;
        this.state.totalTags += 1;
      }
      this.remainingSegments = [];
      this.state.remainingSegments = 0;
      const warning = this.detectImbalanceWarning();
      this.state.imbalanceWarning = warning;
      this.scene.setMeters(
        this.state.meters,
        Boolean(warning),
        !warning && this.state.meters.ethos > 0 && this.state.meters.pathos > 0 && this.state.meters.logos > 0
      );
    }

    const c = this.currentCase();
    this.ui.renderState(this.state, c, []);
    this.ui.showVerdictModal(c, this.state, timedOut);
  }

  private handleSubmitVerdict(verdict: VerdictId): void {
    if (this.state.screen !== 'verdict') return;
    const c = this.currentCase();
    const verdictCorrect = verdict === c.correctVerdict;
    const verdictBonus = verdictCorrect ? 300 : 0;
    const timeBonus =
      verdictCorrect && this.state.timedMode
        ? Math.max(0, Math.round(this.state.timeRemaining * 3))
        : 0;

    this.state.score += verdictBonus + timeBonus;
    const caseTotalScore = this.caseScoreAccum + verdictBonus + timeBonus;

    if (this.state.score > this.state.highScore) {
      this.state.highScore = this.state.score;
      void saveState(HIGH_SCORE_KEY, this.state.highScore);
    }

    const result: CaseResult = {
      caseId: c.id,
      title: c.title,
      correctTags: this.caseCorrectTags,
      totalTags: this.caseTotalTags,
      verdictCorrect,
      timeBonus,
      caseScore: caseTotalScore,
    };
    this.caseResults.push(result);

    if (verdictCorrect) {
      this.audio.play('verdictWin');
    } else {
      this.audio.play('verdictFail');
      this.state.lives = Math.max(1, this.state.lives - 1);
    }

    this.state.screen = 'debrief';
    this.ui.renderState(this.state, c, []);
    this.ui.showDebriefModal(
      c,
      result,
      verdict,
      this.state.caseIndex < CAMPAIGN_CASES.length - 1
    );
  }

  private advanceToNextCase(): void {
    this.audio.play('click');
    if (this.state.caseIndex + 1 < CAMPAIGN_CASES.length) {
      this.loadCase(this.state.caseIndex + 1);
    } else {
      this.state.screen = 'gameover';
      this.ui.renderState(this.state, this.currentCase(), []);
      this.ui.showGameOverModal(this.state, this.caseResults);
    }
  }

  private togglePause(): void {
    if (this.state.screen !== 'playing') return;
    this.state.paused = !this.state.paused;
    this.audio.play('click');
    this.ui.renderState(this.state, this.currentCase(), this.remainingSegments);
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        const muted = this.audio.toggleMute();
        this.ui.setMuteIcon(muted);
        return;
      }

      if (this.state.screen !== 'playing') return;

      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        this.togglePause();
        return;
      }
      if (this.state.paused) return;

      const selected =
        this.state.player.selectedSegmentId ?? this.remainingSegments[0]?.id ?? null;

      if (e.key === '1' && selected) {
        this.handleTagSegment(selected, 'ethos');
      } else if (e.key === '2' && selected) {
        this.handleTagSegment(selected, 'pathos');
      } else if (e.key === '3' && selected) {
        this.handleTagSegment(selected, 'logos');
      } else if (
        (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Tab') &&
        this.remainingSegments.length > 1
      ) {
        e.preventDefault();
        const curIdx = this.remainingSegments.findIndex((s) => s.id === selected);
        const dir = e.key === 'ArrowLeft' ? -1 : 1;
        const nextIdx =
          (curIdx + dir + this.remainingSegments.length) % this.remainingSegments.length;
        this.selectSegment(this.remainingSegments[nextIdx].id);
      }
    });
  }

  private pollGamepad(): void {
    if (this.state.screen !== 'playing' || this.state.paused) return;
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    const pressed = (idx: number) => Boolean(pad.buttons[idx]?.pressed);
    const justPressed = (idx: number) => pressed(idx) && !this.prevGamepadButtons[idx];

    const selected =
      this.state.player.selectedSegmentId ?? this.remainingSegments[0]?.id ?? null;

    if (justPressed(2) && selected) this.handleTagSegment(selected, 'ethos'); // X
    else if (justPressed(3) && selected) this.handleTagSegment(selected, 'pathos'); // Y
    else if (justPressed(1) && selected) this.handleTagSegment(selected, 'logos'); // B
    else if ((justPressed(14) || justPressed(15)) && this.remainingSegments.length > 1) {
      const curIdx = this.remainingSegments.findIndex((s) => s.id === selected);
      const dir = justPressed(14) ? -1 : 1;
      const nextIdx =
        (curIdx + dir + this.remainingSegments.length) % this.remainingSegments.length;
      this.selectSegment(this.remainingSegments[nextIdx].id);
    }

    this.prevGamepadButtons = pad.buttons.map((b) => b.pressed);
  }

  stepSimulation(seconds: number): void {
    const dt = Math.max(0, seconds);
    if (this.state.screen === 'playing' && !this.state.paused && this.state.timedMode) {
      this.state.timeRemaining = Math.max(0, this.state.timeRemaining - dt);
      const secCeil = Math.ceil(this.state.timeRemaining);
      if (secCeil <= 10 && secCeil > 0 && secCeil !== this.lastTickSecond) {
        this.lastTickSecond = secCeil;
        this.audio.play('tick', { volume: 0.4 });
      }
      if (this.state.timeRemaining <= 0) {
        this.enterVerdictPhase(true);
      } else {
        // Lightweight timer text update without rebuilding cards
        const timerEl = document.getElementById('hud-timer');
        if (timerEl) {
          const mm = String(Math.floor(secCeil / 60)).padStart(2, '0');
          const ss = String(secCeil % 60).padStart(2, '0');
          timerEl.textContent = `⏱ ${mm}:${ss}`;
          timerEl.classList.toggle('urgent', secCeil <= 15);
        }
      }
    }
    this.scene?.stepVisuals(Math.min(dt, 0.05));
  }

  private startLoop(): void {
    const tick = (ts: number) => {
      if (this.lastFrameTs === 0) this.lastFrameTs = ts;
      const dt = Math.min((ts - this.lastFrameTs) / 1000, 0.1);
      this.lastFrameTs = ts;

      this.pollGamepad();

      if (this.state.screen === 'playing' && !this.state.paused && this.state.timedMode) {
        this.state.timeRemaining = Math.max(0, this.state.timeRemaining - dt);
        const secCeil = Math.ceil(this.state.timeRemaining);
        if (secCeil <= 10 && secCeil > 0 && secCeil !== this.lastTickSecond) {
          this.lastTickSecond = secCeil;
          this.audio.play('tick', { volume: 0.4 });
        }
        const timerEl = document.getElementById('hud-timer');
        if (timerEl) {
          const mm = String(Math.floor(secCeil / 60)).padStart(2, '0');
          const ss = String(secCeil % 60).padStart(2, '0');
          timerEl.textContent = `⏱ ${mm}:${ss}`;
          timerEl.classList.toggle('urgent', secCeil <= 15);
        }
        if (this.state.timeRemaining <= 0) {
          this.enterVerdictPhase(true);
        }
      }

      this.timerHandle = requestAnimationFrame(tick);
    };
    this.timerHandle = requestAnimationFrame(tick);
  }
}

const controller = new PrismGameController();
void controller.boot();
