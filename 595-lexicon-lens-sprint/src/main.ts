import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { GameAudio } from './audio';
import { ScannerCanvasHUD } from './canvasHud';
import { DOSSIERS, LENS_CONFIGS } from './data/dossiers';
import {
  DossierTask,
  GameHandle,
  GameScreen,
  GameStateSnapshot,
  LensMode,
  RoundOutcome,
  SprintStats,
} from './types';

const HIGH_SCORE_KEY = 'lexicon_lens_sprint_high_score';
const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderTaggedText(raw: string): string {
  const escaped = escapeHtml(raw);
  return escaped
    .replace(/\[\[scan:(.*?)\]\]/g, '<span class="token-scan">$1</span>')
    .replace(/\[\[qual:(.*?)\]\]/g, '<span class="token-qual">$1</span>');
}

class LexiconLensGame {
  private audio = new GameAudio();
  private canvasHud: ScannerCanvasHUD;

  private screen: GameScreen = 'title';
  private paused = false;
  private activeLens: LensMode = 'skim';
  private roundIndex = 0;
  private timeLeft = DOSSIERS[0].timeLimit;
  private timeLimit = DOSSIERS[0].timeLimit;
  private awaitingNext = false;
  private lastTickSecond = -1;
  private rafId = 0;
  private lastFrameTs = 0;
  private prevGamepadButtons: boolean[] = [];

  private stats: SprintStats = {
    score: 0,
    highScore: 0,
    streak: 0,
    bestStreak: 0,
    multiplier: 1,
    progress: 0,
    correctCount: 0,
    optimalLensCount: 0,
    totalCompleted: 0,
    outcomes: [],
  };

  // DOM elements
  private elTitle: HTMLElement;
  private elPlay: HTMLElement;
  private elSummary: HTMLElement;
  private elTitleHighScore: HTMLElement;
  private elControlHint: HTMLElement;
  private elScore: HTMLElement;
  private elStreak: HTMLElement;
  private elRound: HTMLElement;
  private elProgressPct: HTMLElement;
  private elProgressFill: HTMLElement;
  private elDrainTag: HTMLElement;
  private elTimer: HTMLElement;
  private elTimerFill: HTMLElement;
  private elMuteBtn: HTMLButtonElement;
  private elDossierPanel: HTMLElement;
  private elDossierSector: HTMLElement;
  private elDossierTitle: HTMLElement;
  private elLensStatusBadge: HTMLElement;
  private elPassageViewport: HTMLElement;
  private elPromptTag: HTMLElement;
  private elPromptQuestion: HTMLElement;
  private elAnswersList: HTMLElement;
  private elDebriefCard: HTMLElement;
  private elDebriefHeadline: HTMLElement;
  private elDebriefPoints: HTMLElement;
  private elDebriefNote: HTMLElement;
  private elBtnNext: HTMLButtonElement;
  private elLensBtns: Record<LensMode, HTMLButtonElement>;

  constructor() {
    const canvas = document.getElementById('scanner-canvas') as HTMLCanvasElement;
    this.canvasHud = new ScannerCanvasHUD(canvas);

    this.elTitle = document.getElementById('title-screen')!;
    this.elPlay = document.getElementById('play-screen')!;
    this.elSummary = document.getElementById('summary-screen')!;
    this.elTitleHighScore = document.getElementById('title-high-score')!;
    this.elControlHint = document.getElementById('control-hint')!;
    this.elScore = document.getElementById('hud-score')!;
    this.elStreak = document.getElementById('hud-streak')!;
    this.elRound = document.getElementById('hud-round')!;
    this.elProgressPct = document.getElementById('hud-progress-pct')!;
    this.elProgressFill = document.getElementById('hud-progress-fill')!;
    this.elDrainTag = document.getElementById('hud-drain-tag')!;
    this.elTimer = document.getElementById('hud-timer')!;
    this.elTimerFill = document.getElementById('hud-timer-fill')!;
    this.elMuteBtn = document.getElementById('btn-mute') as HTMLButtonElement;
    this.elDossierPanel = document.getElementById('dossier-panel')!;
    this.elDossierSector = document.getElementById('dossier-sector')!;
    this.elDossierTitle = document.getElementById('dossier-title')!;
    this.elLensStatusBadge = document.getElementById('lens-status-badge')!;
    this.elPassageViewport = document.getElementById('passage-viewport')!;
    this.elPromptTag = document.getElementById('prompt-tag')!;
    this.elPromptQuestion = document.getElementById('prompt-question')!;
    this.elAnswersList = document.getElementById('answers-list')!;
    this.elDebriefCard = document.getElementById('debrief-card')!;
    this.elDebriefHeadline = document.getElementById('debrief-headline')!;
    this.elDebriefPoints = document.getElementById('debrief-points')!;
    this.elDebriefNote = document.getElementById('debrief-note')!;
    this.elBtnNext = document.getElementById('btn-next') as HTMLButtonElement;

    this.elLensBtns = {
      skim: document.getElementById('lens-btn-skim') as HTMLButtonElement,
      scan: document.getElementById('lens-btn-scan') as HTMLButtonElement,
      close: document.getElementById('lens-btn-close') as HTMLButtonElement,
    };

    this.bindEvents();
    this.updateDeviceCopy();
    this.registerWindowHandle();
    void this.initAsync();

    this.lastFrameTs = performance.now();
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  private async initAsync(): Promise<void> {
    await this.audio.preload();
    const savedHigh = await loadState<number>(HIGH_SCORE_KEY, 0);
    if (Number.isFinite(savedHigh) && savedHigh > this.stats.highScore) {
      this.stats.highScore = Math.floor(savedHigh);
      this.elTitleHighScore.textContent = String(this.stats.highScore);
    }
    this.updateMuteLabel();
  }

  private updateDeviceCopy(): void {
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (coarse) {
      this.elControlHint.innerHTML =
        'TAP <strong>LENS</strong> BELOW · TAP <strong>ANSWER</strong> TO LOCK';
    }
  }

  private bindEvents(): void {
    document.getElementById('btn-start')?.addEventListener('click', () => {
      this.startSprint();
    });
    document.getElementById('btn-replay')?.addEventListener('click', () => {
      this.startSprint();
    });
    this.elBtnNext.addEventListener('click', () => {
      this.nextDossier();
    });
    this.elMuteBtn.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteLabel();
    });

    (['skim', 'scan', 'close'] as LensMode[]).forEach((mode) => {
      this.elLensBtns[mode].addEventListener('click', () => {
        this.setLens(mode);
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();

      if (key === 'm') {
        this.audio.toggleMute();
        this.updateMuteLabel();
        return;
      }

      if (this.screen === 'title') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          this.startSprint();
        }
        return;
      }

      if (this.screen === 'gameover') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          this.startSprint();
        }
        return;
      }

      // Playing screen
      if (key === '1') {
        this.setLens('skim');
      } else if (key === '2') {
        this.setLens('scan');
      } else if (key === '3') {
        this.setLens('close');
      } else if (!this.awaitingNext) {
        const idx = OPTION_LETTERS.indexOf(key.toUpperCase() as (typeof OPTION_LETTERS)[number]);
        if (idx >= 0) {
          this.selectAnswer(idx);
        }
      } else if (key === 'enter' || key === ' ') {
        e.preventDefault();
        this.nextDossier();
      }
    });
  }

  private pollGamepad(): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads.find((p) => p && p.connected);
    if (!pad) return;

    const pressed = (idx: number): boolean => {
      const now = Boolean(pad.buttons[idx]?.pressed);
      const prev = Boolean(this.prevGamepadButtons[idx]);
      return now && !prev;
    };

    if (this.screen === 'title' || this.screen === 'gameover') {
      if (pressed(0) || pressed(9)) {
        this.startSprint();
      }
    } else if (this.screen === 'playing') {
      const order: LensMode[] = ['skim', 'scan', 'close'];
      const curIdx = order.indexOf(this.activeLens);
      if (pressed(4)) {
        // LB
        this.setLens(order[(curIdx + 2) % 3]);
      } else if (pressed(5)) {
        // RB
        this.setLens(order[(curIdx + 1) % 3]);
      } else if (this.awaitingNext && pressed(0)) {
        this.nextDossier();
      } else if (!this.awaitingNext) {
        if (pressed(0)) this.selectAnswer(0);
        else if (pressed(1)) this.selectAnswer(1);
        else if (pressed(2)) this.selectAnswer(2);
        else if (pressed(3)) this.selectAnswer(3);
      }
    }

    this.prevGamepadButtons = pad.buttons.map((b) => b.pressed);
  }

  public startSprint(): void {
    this.audio.unlockAndStartBgm();
    this.screen = 'playing';
    this.roundIndex = 0;
    this.awaitingNext = false;
    this.stats = {
      score: 0,
      highScore: this.stats.highScore,
      streak: 0,
      bestStreak: 0,
      multiplier: 1,
      progress: 0,
      correctCount: 0,
      optimalLensCount: 0,
      totalCompleted: 0,
      outcomes: [],
    };

    this.elTitle.classList.add('hidden');
    this.elSummary.classList.add('hidden');
    this.elPlay.classList.remove('hidden');
    this.canvasHud.setScreen('playing');

    this.setLens('skim', false);
    this.loadDossier(0);
    this.updateHud();
  }

  private getCurrentTask(): DossierTask {
    return DOSSIERS[Math.min(this.roundIndex, DOSSIERS.length - 1)];
  }

  private loadDossier(index: number): void {
    const task = DOSSIERS[index];
    this.roundIndex = index;
    this.timeLimit = task.timeLimit;
    this.timeLeft = task.timeLimit;
    this.awaitingNext = false;
    this.lastTickSecond = -1;

    this.elDossierPanel.dataset.reveal = 'false';
    this.elDossierPanel.dataset.optimal = task.optimalLens;
    this.elDossierSector.textContent = `${task.sector} · ${task.archiveCode}`;
    this.elDossierTitle.textContent = task.title;
    this.elPromptTag.textContent = `DOSSIER ${index + 1} OF ${DOSSIERS.length} · SHIFT LENS & ANALYZE`;
    this.elPromptQuestion.textContent = task.question;

    // Render structured passage with topic sentences & inline scan/qual tokens
    this.elPassageViewport.innerHTML = task.paragraphs
      .map((p) => {
        const headingHtml = p.heading
          ? `<h3 class="passage-heading">${escapeHtml(p.heading)}</h3>`
          : '';
        return `
          <div class="passage-section">
            ${headingHtml}
            <p class="topic-sentence">${renderTaggedText(p.topic)}</p>
            <p class="body-prose">${renderTaggedText(p.body)}</p>
          </div>
        `;
      })
      .join('');
    this.elPassageViewport.scrollTop = 0;

    // Render 4 answer buttons
    this.elAnswersList.innerHTML = '';
    task.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'answer-btn';
      btn.dataset.index = String(i);
      btn.innerHTML = `<span class="answer-key">${OPTION_LETTERS[i]}</span><span>${escapeHtml(opt)}</span>`;
      btn.addEventListener('click', () => this.selectAnswer(i));
      this.elAnswersList.appendChild(btn);
    });

    this.elDebriefCard.classList.add('hidden');
    this.canvasHud.setUrgency(0);
    this.updateHud();
  }

  public setLens(mode: LensMode, playSound = true): void {
    if (this.activeLens === mode && playSound) return;
    this.activeLens = mode;
    document.body.dataset.lens = mode;
    this.canvasHud.setLens(mode, playSound);

    const cfg = LENS_CONFIGS[mode];
    this.elLensStatusBadge.textContent = `${cfg.label} · ${cfg.shortLabel.toUpperCase()}`;
    this.elDrainTag.textContent = cfg.drainLabel;
    this.elDrainTag.classList.toggle('drain-high', mode === 'close');

    (['skim', 'scan', 'close'] as LensMode[]).forEach((m) => {
      this.elLensBtns[m].classList.toggle('active', m === mode);
    });

    if (playSound && this.screen === 'playing') {
      this.audio.playLensShift(mode);
      navigator.vibrate?.(10);
    }
  }

  public selectAnswer(optionIndex: number): void {
    if (this.screen !== 'playing' || this.awaitingNext) return;
    this.resolveRound(optionIndex, false);
  }

  private resolveRound(chosenIndex: number, timedOut: boolean): void {
    const task = this.getCurrentTask();
    this.awaitingNext = true;
    this.canvasHud.setUrgency(0);
    this.elDossierPanel.dataset.reveal = 'true';

    const correct = !timedOut && chosenIndex === task.correctIndex;
    const optimalMatch = this.activeLens === task.optimalLens;

    let pointsEarned = 0;
    let streakLevelUp = false;

    if (correct) {
      this.stats.correctCount += 1;
      const speedBonus = Math.round((this.timeLeft / this.timeLimit) * 120);
      if (optimalMatch) {
        this.stats.optimalLensCount += 1;
        this.stats.streak += 1;
        this.stats.bestStreak = Math.max(this.stats.bestStreak, this.stats.streak);
        const newMult = Math.min(5, 1 + Math.floor(this.stats.streak / 1));
        streakLevelUp = newMult > this.stats.multiplier;
        this.stats.multiplier = newMult;
        pointsEarned = (200 + speedBonus) * this.stats.multiplier;
        // Speed multiplier accelerates research progress
        const progressBoost = 11 + Math.min(8, this.stats.multiplier * 2);
        this.stats.progress = Math.min(100, this.stats.progress + progressBoost);
      } else {
        // Correct answer, suboptimal lens
        pointsEarned = Math.round((120 + speedBonus * 0.5) * this.stats.multiplier);
        this.stats.progress = Math.min(100, this.stats.progress + 9);
      }
      this.stats.score += pointsEarned;
      this.audio.playCorrect(streakLevelUp);
      this.canvasHud.triggerFeedback(true, optimalMatch && this.stats.multiplier >= 2);
      navigator.vibrate?.(optimalMatch ? 18 : 10);
    } else {
      this.stats.streak = 0;
      this.stats.multiplier = 1;
      this.audio.playWrong();
      this.canvasHud.triggerFeedback(false, false);
      navigator.vibrate?.([25, 40, 25]);
    }

    this.stats.totalCompleted += 1;
    const outcome: RoundOutcome = {
      taskId: task.id,
      optimalLens: task.optimalLens,
      usedLens: this.activeLens,
      correct,
      timedOut,
      optimalMatch,
      pointsEarned,
      timeRemaining: Math.max(0, this.timeLeft),
    };
    this.stats.outcomes.push(outcome);

    // Highlight answer buttons
    const buttons = Array.from(this.elAnswersList.querySelectorAll<HTMLButtonElement>('.answer-btn'));
    buttons.forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === task.correctIndex) {
        btn.classList.add('correct');
      } else if (!timedOut && idx === chosenIndex) {
        btn.classList.add('wrong');
      }
    });

    // Show tactical debrief
    this.elDebriefCard.classList.remove('hidden', 'status-perfect', 'status-suboptimal', 'status-error');
    const optLabel = LENS_CONFIGS[task.optimalLens].label;

    if (correct && optimalMatch) {
      this.elDebriefCard.classList.add('status-perfect');
      this.elDebriefHeadline.textContent = `PERFECT LENS SYNC · ${optLabel} (x${this.stats.multiplier})`;
      this.elDebriefPoints.textContent = `+${pointsEarned} PTS`;
      this.elDebriefNote.textContent = `${task.evidenceCue} ${task.tacticalNote}`;
    } else if (correct) {
      this.elDebriefCard.classList.add('status-suboptimal');
      this.elDebriefHeadline.textContent = `CORRECT · OPTIMAL LENS WAS ${optLabel}`;
      this.elDebriefPoints.textContent = `+${pointsEarned} PTS`;
      this.elDebriefNote.textContent = task.tacticalNote;
    } else if (timedOut) {
      this.elDebriefCard.classList.add('status-error');
      this.elDebriefHeadline.textContent = `CLOCK EXPIRED · USE ${optLabel}`;
      this.elDebriefPoints.textContent = 'STREAK RESET';
      this.elDebriefNote.textContent = `${task.evidenceCue} ${task.tacticalNote}`;
    } else {
      this.elDebriefCard.classList.add('status-error');
      this.elDebriefHeadline.textContent = `ANALYSIS MISS · OPTIMAL LENS: ${optLabel}`;
      this.elDebriefPoints.textContent = 'STREAK RESET';
      this.elDebriefNote.textContent = `${task.evidenceCue} ${task.tacticalNote}`;
    }

    this.elBtnNext.textContent =
      this.roundIndex + 1 >= DOSSIERS.length ? 'View Telemetry' : 'Next Dossier';

    this.updateHud();
  }

  public nextDossier(): void {
    if (this.screen !== 'playing' || !this.awaitingNext) return;
    if (this.roundIndex + 1 >= DOSSIERS.length) {
      this.finishSprint();
    } else {
      this.loadDossier(this.roundIndex + 1);
    }
  }

  private finishSprint(): void {
    this.screen = 'gameover';
    this.awaitingNext = false;
    this.canvasHud.setScreen('gameover');
    this.canvasHud.setUrgency(0);
    this.audio.playComplete();

    if (this.stats.score > this.stats.highScore) {
      this.stats.highScore = this.stats.score;
      void saveState(HIGH_SCORE_KEY, this.stats.highScore);
    }

    const total = DOSSIERS.length;
    const accuracyPct = Math.round((this.stats.correctCount / total) * 100);
    const efficiencyPct = Math.round((this.stats.optimalLensCount / total) * 100);

    let rank = 'C';
    if (accuracyPct >= 88 && efficiencyPct >= 75) rank = 'S';
    else if (accuracyPct >= 75 && efficiencyPct >= 55) rank = 'A';
    else if (accuracyPct >= 55) rank = 'B';

    const byLens = (m: LensMode) => {
      const subset = this.stats.outcomes.filter((o) => o.optimalLens === m);
      const hits = subset.filter((o) => o.correct && o.optimalMatch).length;
      return `${hits}/${subset.length}`;
    };

    document.getElementById('summary-rank')!.textContent = rank;
    document.getElementById('sum-score')!.textContent = String(this.stats.score);
    document.getElementById('sum-accuracy')!.textContent = `${accuracyPct}%`;
    document.getElementById('sum-efficiency')!.textContent = `${efficiencyPct}%`;
    document.getElementById('sum-streak')!.textContent = `x${Math.max(1, this.stats.bestStreak + 1 > 5 ? 5 : Math.max(1, this.stats.bestStreak))}`;
    document.getElementById('sum-skim')!.textContent = byLens('skim');
    document.getElementById('sum-scan')!.textContent = byLens('scan');
    document.getElementById('sum-close')!.textContent = byLens('close');
    document.getElementById('sum-high-score')!.textContent = String(this.stats.highScore);
    this.elTitleHighScore.textContent = String(this.stats.highScore);

    this.elPlay.classList.add('hidden');
    this.elSummary.classList.remove('hidden');
  }

  private updateHud(): void {
    this.elScore.textContent = String(this.stats.score);
    this.elStreak.textContent = `x${this.stats.multiplier}`;
    this.elStreak.classList.toggle('streak-hot', this.stats.multiplier >= 3);
    this.elRound.textContent = `${Math.min(this.roundIndex + 1, DOSSIERS.length)}/${DOSSIERS.length}`;

    const pct = Math.round(this.stats.progress);
    this.elProgressPct.textContent = `${pct}%`;
    this.elProgressFill.style.width = `${pct}%`;

    this.updateTimerDom();
  }

  private updateTimerDom(): void {
    const clamped = Math.max(0, this.timeLeft);
    const ratio = this.timeLimit > 0 ? clamped / this.timeLimit : 0;
    const urgent = clamped <= 4.0 && !this.awaitingNext;

    this.elTimer.textContent = `${clamped.toFixed(1)}s`;
    this.elTimer.classList.toggle('urgent', urgent);
    this.elTimerFill.style.width = `${Math.max(0, Math.min(100, ratio * 100))}%`;
    this.elTimerFill.classList.toggle('urgent', urgent);
  }

  private updateMuteLabel(): void {
    this.elMuteBtn.textContent = this.audio.isMuted() ? 'MUTE' : 'SFX';
  }

  public step(dt: number): void {
    this.pollGamepad();

    if (!this.paused && this.screen === 'playing' && !this.awaitingNext) {
      const drain = LENS_CONFIGS[this.activeLens].drainMultiplier;
      this.timeLeft = Math.max(0, this.timeLeft - dt * drain);

      if (this.timeLeft <= 4.0 && this.timeLeft > 0) {
        const sec = Math.ceil(this.timeLeft);
        if (sec !== this.lastTickSecond) {
          this.lastTickSecond = sec;
          this.audio.playTick();
        }
        this.canvasHud.setUrgency(1 - this.timeLeft / 4.0);
      } else {
        this.canvasHud.setUrgency(0);
      }

      this.updateTimerDom();

      if (this.timeLeft <= 0) {
        this.resolveRound(-1, true);
      }
    }

    this.canvasHud.step(dt);
  }

  private loop(ts: number): void {
    const dt = Math.min(0.05, Math.max(0, (ts - this.lastFrameTs) / 1000));
    this.lastFrameTs = ts;
    this.step(dt);
    this.rafId = requestAnimationFrame((nextTs) => this.loop(nextTs));
  }

  private getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.stats.score,
      highScore: this.stats.highScore,
      lives: Math.max(0, DOSSIERS.length - this.roundIndex),
      streak: this.stats.streak,
      multiplier: this.stats.multiplier,
      progress: Math.round(this.stats.progress),
      activeLens: this.activeLens,
      roundIndex: this.roundIndex,
      totalRounds: DOSSIERS.length,
      timeLeft: Math.round(this.timeLeft * 100) / 100,
      timeLimit: this.timeLimit,
      awaitingNext: this.awaitingNext,
      player: {
        lens: this.activeLens,
        streak: this.stats.streak,
        multiplier: this.stats.multiplier,
      },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state() {
        return self.getSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      startSprint() {
        self.startSprint();
      },
      setLens(lens: LensMode) {
        self.setLens(lens);
      },
      selectAnswer(optionIndex: number) {
        self.selectAnswer(optionIndex);
      },
      nextDossier() {
        self.nextDossier();
      },
    };
    window.game = handle;
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.canvasHud.dispose();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new LexiconLensGame();
});
