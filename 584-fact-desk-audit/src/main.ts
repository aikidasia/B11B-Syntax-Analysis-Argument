import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { DeskAudio } from './audio';
import { BackdropCanvas } from './backdropCanvas';
import { AUDIT_CASES } from './cases';
import { ChartRenderer } from './chartRenderer';
import type {
  AuditCase,
  CaseResult,
  GameScreen,
  GameStateSnapshot,
  MediumChoice,
  SavedStats,
} from './types';

const SHIFT_SECONDS = 180;
const STORAGE_KEY = 'fact_desk_audit_stats_v1';

class FactDeskGame {
  private readonly audio = new DeskAudio();
  private readonly backdrop: BackdropCanvas;
  private readonly chart: ChartRenderer;

  private screen: GameScreen = 'title';
  private paused = false;
  private inFeedback = false;

  private caseIndex = 0;
  private score = 0;
  private streak = 0;
  private lives = 3;
  private timeRemaining = SHIFT_SECONDS;
  private lastWholeSecond = SHIFT_SECONDS;

  private selectedVerdict: string | null = null;
  private selectedMedium: MediumChoice | null = null;
  private tool1Active = false;
  private tool2Active = false;

  private results: CaseResult[] = [];
  private savedStats: SavedStats = {
    bestScore: 0,
    shiftsCompleted: 0,
    bestAccuracy: 0,
  };

  private lastTimestamp = 0;
  private rafId = 0;

  // DOM elements
  private readonly elProofCounter = document.getElementById('proof-counter') as HTMLElement;
  private readonly elDeadlineTime = document.getElementById('deadline-time') as HTMLElement;
  private readonly elDeadlineFill = document.getElementById('deadline-fill') as HTMLElement;
  private readonly elHudScore = document.getElementById('hud-score') as HTMLElement;
  private readonly elHudStreak = document.getElementById('hud-streak') as HTMLElement;
  private readonly elBtnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private readonly elCaseSection = document.getElementById('case-section') as HTMLElement;
  private readonly elCaseIssue = document.getElementById('case-issue') as HTMLElement;
  private readonly elCaseHeadline = document.getElementById('case-headline') as HTMLElement;
  private readonly elCaseByline = document.getElementById('case-byline') as HTMLElement;
  private readonly elCaseLead = document.getElementById('case-lead') as HTMLElement;
  private readonly elClaimsList = document.getElementById('claims-list') as HTMLElement;
  private readonly elBtnAligned = document.getElementById('btn-aligned') as HTMLButtonElement;

  private readonly elGraphicTitle = document.getElementById('graphic-title') as HTMLElement;
  private readonly elGraphicSubtitle = document.getElementById('graphic-subtitle') as HTMLElement;
  private readonly elBtnTool1 = document.getElementById('btn-tool-1') as HTMLButtonElement;
  private readonly elBtnTool2 = document.getElementById('btn-tool-2') as HTMLButtonElement;

  private readonly elMediumPrompt = document.getElementById('medium-prompt') as HTMLElement;
  private readonly elMediumBtns = Array.from(
    document.querySelectorAll<HTMLButtonElement>('.medium-btn')
  );
  private readonly elBtnSubmit = document.getElementById('btn-submit') as HTMLButtonElement;

  private readonly elOverlayTitle = document.getElementById('overlay-title') as HTMLElement;
  private readonly elOverlayFeedback = document.getElementById('overlay-feedback') as HTMLElement;
  private readonly elOverlaySummary = document.getElementById('overlay-summary') as HTMLElement;

  private readonly elBtnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private readonly elBtnNext = document.getElementById('btn-next') as HTMLButtonElement;
  private readonly elBtnReplay = document.getElementById('btn-replay') as HTMLButtonElement;
  private readonly elTitleBestRecord = document.getElementById('title-best-record') as HTMLElement;

  // Feedback elements
  private readonly elFbKicker = document.getElementById('fb-kicker') as HTMLElement;
  private readonly elFbPoints = document.getElementById('fb-points') as HTMLElement;
  private readonly elFbTitle = document.getElementById('fb-title') as HTMLElement;
  private readonly elFbVerdictCard = document.getElementById('fb-verdict-card') as HTMLElement;
  private readonly elFbVerdictLabel = document.getElementById('fb-verdict-label') as HTMLElement;
  private readonly elFbVerdictBody = document.getElementById('fb-verdict-body') as HTMLElement;
  private readonly elFbMediumCard = document.getElementById('fb-medium-card') as HTMLElement;
  private readonly elFbMediumLabel = document.getElementById('fb-medium-label') as HTMLElement;
  private readonly elFbMediumBody = document.getElementById('fb-medium-body') as HTMLElement;
  private readonly elFbBonusNote = document.getElementById('fb-bonus-note') as HTMLElement;

  // Summary elements
  private readonly elSumKicker = document.getElementById('sum-kicker') as HTMLElement;
  private readonly elSumRank = document.getElementById('sum-rank') as HTMLElement;
  private readonly elSumTitle = document.getElementById('sum-title') as HTMLElement;
  private readonly elSumScore = document.getElementById('sum-score') as HTMLElement;
  private readonly elSumAccuracy = document.getElementById('sum-accuracy') as HTMLElement;
  private readonly elSumCleared = document.getElementById('sum-cleared') as HTMLElement;
  private readonly elSumLedger = document.getElementById('sum-ledger') as HTMLElement;
  private readonly elSumBestRecord = document.getElementById('sum-best-record') as HTMLElement;

  constructor() {
    const backdropCanvas = document.getElementById('backdrop-canvas') as HTMLCanvasElement;
    const chartCanvas = document.getElementById('chart-canvas') as HTMLCanvasElement;

    this.backdrop = new BackdropCanvas(backdropCanvas);
    this.chart = new ChartRenderer(chartCanvas, (hoveredId) => {
      if (hoveredId && this.screen === 'playing' && !this.inFeedback) {
        this.audio.play('tick', { volume: 0.35, jitter: 0.06, minGapMs: 55 });
      }
    });

    this.bindEvents();
    this.hydrateSavedStats();
    this.loadCase(0, false);
    this.updateHud();
    this.updateMuteButton();

    this.exposeHandle();
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private async hydrateSavedStats(): Promise<void> {
    try {
      const loaded = await loadState<SavedStats>(STORAGE_KEY, this.savedStats);
      if (loaded && typeof loaded.bestScore === 'number') {
        this.savedStats = loaded;
        this.refreshBestRecordText();
      }
    } catch {
      // Ignore storage errors
    }
  }

  private refreshBestRecordText(): void {
    if (this.savedStats.shiftsCompleted > 0) {
      this.elTitleBestRecord.textContent = `BEST SHIFT: ${this.savedStats.bestScore} PTS (${this.savedStats.bestAccuracy}% ACC)`;
    } else {
      this.elTitleBestRecord.textContent = 'FIRST SHIFT · READY FOR PRESS';
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      this.backdrop.resize();
      this.chart.resize();
    });

    this.elBtnStart.addEventListener('click', () => {
      this.startShift();
    });

    this.elBtnReplay.addEventListener('click', () => {
      this.startShift();
    });

    this.elBtnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteButton();
    });

    this.elBtnAligned.addEventListener('click', () => {
      if (this.screen !== 'playing' || this.inFeedback) return;
      this.audio.unlockAndStartBgm();
      this.selectVerdict('aligned');
    });

    this.elBtnTool1.addEventListener('click', () => {
      if (this.screen !== 'playing' || this.inFeedback) return;
      this.audio.unlockAndStartBgm();
      this.tool1Active = !this.tool1Active;
      this.elBtnTool1.classList.toggle('active', this.tool1Active);
      this.chart.setToolStates(this.tool1Active, this.tool2Active);
      this.audio.play('toggle', { volume: 0.5 });
    });

    this.elBtnTool2.addEventListener('click', () => {
      if (this.screen !== 'playing' || this.inFeedback) return;
      this.audio.unlockAndStartBgm();
      this.tool2Active = !this.tool2Active;
      this.elBtnTool2.classList.toggle('active', this.tool2Active);
      this.chart.setToolStates(this.tool1Active, this.tool2Active);
      this.audio.play('toggle', { volume: 0.5, rate: 1.1 });
    });

    for (const btn of this.elMediumBtns) {
      btn.addEventListener('click', () => {
        if (this.screen !== 'playing' || this.inFeedback) return;
        this.audio.unlockAndStartBgm();
        const choice = btn.dataset.medium as MediumChoice;
        this.selectMedium(choice);
      });
    }

    this.elBtnSubmit.addEventListener('click', () => {
      if (this.screen !== 'playing' || this.inFeedback) return;
      this.submitCurrentCase();
    });

    this.elBtnNext.addEventListener('click', () => {
      if (!this.inFeedback) return;
      this.advanceToNextCase();
    });

    // Keyboard shortcuts for snappy desktop play
    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        this.audio.toggleMute();
        this.updateMuteButton();
        return;
      }
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startShift();
        return;
      }
      if (this.screen === 'playing' && this.inFeedback && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.advanceToNextCase();
        return;
      }
      if (this.screen === 'playing' && !this.inFeedback) {
        if (e.key === '1') this.selectVerdict('A');
        else if (e.key === '2') this.selectVerdict('B');
        else if (e.key === '3') this.selectVerdict('C');
        else if (e.key === '0' || e.key === 'a' || e.key === 'A') this.selectVerdict('aligned');
        else if (e.key === 'Enter' && this.selectedVerdict && this.selectedMedium) {
          e.preventDefault();
          this.submitCurrentCase();
        }
      }
    });
  }

  public startShift(): void {
    this.audio.unlockAndStartBgm();
    this.audio.play('paper', { volume: 0.65 });

    this.screen = 'playing';
    this.inFeedback = false;
    this.caseIndex = 0;
    this.score = 0;
    this.streak = 0;
    this.lives = 3;
    this.timeRemaining = SHIFT_SECONDS;
    this.lastWholeSecond = SHIFT_SECONDS;
    this.results = [];

    document.getElementById('app')?.classList.add('is-playing');
    document.getElementById('backdrop-canvas')?.classList.add('hidden');
    this.elOverlayTitle.classList.add('hidden');
    this.elOverlayFeedback.classList.add('hidden');
    this.elOverlaySummary.classList.add('hidden');

    this.loadCase(0, false);
    this.updateHud();
    // Ensure chart canvas sizes accurately now that workspace is visible
    this.chart.resize();
  }

  private getCurrentCase(): AuditCase {
    return AUDIT_CASES[Math.min(this.caseIndex, AUDIT_CASES.length - 1)];
  }

  private loadCase(index: number, playSfx: boolean): void {
    this.caseIndex = index;
    const c = this.getCurrentCase();

    this.selectedVerdict = null;
    this.selectedMedium = null;
    this.tool1Active = false;
    this.tool2Active = false;
    this.inFeedback = false;

    this.elCaseSection.textContent = c.deskSection;
    this.elCaseIssue.textContent = c.issueNumber;
    this.elCaseHeadline.textContent = c.headline;
    this.elCaseByline.textContent = c.byline;
    this.elCaseLead.textContent = c.leadContext;

    // Render clickable claims
    this.elClaimsList.innerHTML = '';
    for (const claim of c.claims) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'claim-btn';
      btn.dataset.claimId = claim.id;

      const badge = document.createElement('span');
      badge.className = 'claim-badge';
      badge.textContent = claim.label;

      const text = document.createElement('span');
      text.className = 'claim-text';
      text.textContent = claim.text;

      const flag = document.createElement('span');
      flag.className = 'claim-flag-tag';
      flag.textContent = 'FLAGGED';

      btn.append(badge, text, flag);
      btn.addEventListener('click', () => {
        if (this.screen !== 'playing' || this.inFeedback) return;
        this.audio.unlockAndStartBgm();
        this.selectVerdict(claim.id);
      });
      this.elClaimsList.appendChild(btn);
    }

    this.elBtnAligned.classList.remove('selected');

    // Graphic header & tools
    this.elGraphicTitle.textContent = c.graphic.title;
    this.elGraphicSubtitle.textContent = c.graphic.subtitle;
    this.elBtnTool1.textContent = c.graphic.tool1Label;
    this.elBtnTool2.textContent = c.graphic.tool2Label;
    this.elBtnTool1.classList.remove('active');
    this.elBtnTool2.classList.remove('active');

    // Medium prompt
    this.elMediumPrompt.textContent = c.mediumPrompt;
    for (const btn of this.elMediumBtns) {
      btn.classList.remove('selected');
    }

    this.updateSubmitState();
    this.chart.setGraphic(c.graphic);
    this.updateHud();

    if (playSfx) {
      this.audio.play('paper', { volume: 0.6 });
    }
  }

  private selectVerdict(verdictId: string): void {
    this.selectedVerdict = verdictId;
    const claimBtns = this.elClaimsList.querySelectorAll<HTMLButtonElement>('.claim-btn');
    claimBtns.forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.claimId === verdictId);
    });
    this.elBtnAligned.classList.toggle('selected', verdictId === 'aligned');
    this.audio.play('stamp', { volume: 0.45, rate: 1.15 });
    this.updateSubmitState();
  }

  private selectMedium(choice: MediumChoice): void {
    this.selectedMedium = choice;
    for (const btn of this.elMediumBtns) {
      btn.classList.toggle('selected', btn.dataset.medium === choice);
    }
    this.audio.play('tick', { volume: 0.55, rate: 0.9 });
    this.updateSubmitState();
  }

  private updateSubmitState(): void {
    const ready = this.selectedVerdict !== null && this.selectedMedium !== null;
    this.elBtnSubmit.disabled = !ready;
  }

  private submitCurrentCase(): void {
    if (!this.selectedVerdict || !this.selectedMedium) return;
    const c = this.getCurrentCase();

    const verdictCorrect = this.selectedVerdict === c.correctVerdict;
    const mediumCorrect = this.selectedMedium === c.correctMedium;

    let points = 0;
    if (verdictCorrect) points += 100;
    if (mediumCorrect) points += 50;

    if (verdictCorrect && mediumCorrect) {
      this.streak += 1;
      points += Math.min(this.streak * 25, 100);
      this.timeRemaining = Math.min(SHIFT_SECONDS, this.timeRemaining + 10);
    } else if (!verdictCorrect) {
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
    } else {
      this.streak = 0;
    }

    this.score += points;
    this.results.push({
      caseId: c.id,
      headline: c.headline,
      flawTag: c.flawTag,
      verdictCorrect,
      mediumCorrect,
      pointsEarned: points,
    });

    // Stamp the chart canvas
    if (this.selectedVerdict === 'aligned') {
      this.chart.triggerStamp('APPROVED', 'READY FOR PRESS', 'teal');
    } else {
      this.chart.triggerStamp('HOLD PRESS', `CLAIM ${this.selectedVerdict} FLAGGED`, 'coral');
    }

    // Play audio feedback
    this.audio.play('stamp', { volume: 0.7 });
    if (verdictCorrect && mediumCorrect) {
      this.audio.play('correct', { volume: 0.7 });
    } else if (!verdictCorrect) {
      this.audio.play('error', { volume: 0.65 });
    } else {
      this.audio.play('correct', { volume: 0.45, rate: 0.92 });
    }

    // Populate feedback modal
    this.inFeedback = true;
    this.elFbKicker.textContent = `${c.issueNumber} · ${c.flawTag.toUpperCase()}`;
    this.elFbPoints.textContent = `+${points} PTS`;

    if (verdictCorrect && mediumCorrect) {
      this.elFbTitle.textContent = 'Sharp Audit — Clean Catch!';
      this.elFbBonusNote.textContent = '+10s Press Deadline Bonus';
    } else if (verdictCorrect) {
      this.elFbTitle.textContent = 'Alignment Caught · Review Best Medium';
      this.elFbBonusNote.textContent = 'Verdict right, medium missed';
    } else {
      this.elFbTitle.textContent = 'Editorial Miss — Check the Hidden Math';
      this.elFbBonusNote.textContent = 'Review the chart evidence below';
    }

    this.elFbVerdictCard.className = `fb-card ${verdictCorrect ? 'ok' : 'miss'}`;
    this.elFbVerdictLabel.textContent = verdictCorrect
      ? '✓ ALIGNMENT VERDICT CORRECT'
      : `✗ EXPECTED: ${c.correctVerdict === 'aligned' ? 'NO MISMATCH (ALIGNED)' : `FLAG CLAIM ${c.correctVerdict}`}`;
    this.elFbVerdictBody.textContent = c.verdictExplanation;

    const mediumNames: Record<MediumChoice, string> = {
      text: 'Article Text',
      graphic: 'Chart / Map',
      both: 'Both Needed',
    };
    this.elFbMediumCard.className = `fb-card ${mediumCorrect ? 'ok' : 'miss'}`;
    this.elFbMediumLabel.textContent = mediumCorrect
      ? '✓ BEST MEDIUM CORRECT'
      : `✗ BEST MEDIUM: ${mediumNames[c.correctMedium].toUpperCase()}`;
    this.elFbMediumBody.textContent = c.mediumExplanation;

    const isLast = this.caseIndex >= AUDIT_CASES.length - 1;
    this.elBtnNext.textContent = isLast ? 'SEND ISSUE TO PRESS →' : 'NEXT PROOF →';

    this.elOverlayFeedback.classList.remove('hidden');
    this.updateHud();
  }

  private advanceToNextCase(): void {
    this.elOverlayFeedback.classList.add('hidden');
    this.chart.clearStamp();
    this.inFeedback = false;

    if (this.caseIndex >= AUDIT_CASES.length - 1) {
      this.finishShift(false);
    } else {
      this.loadCase(this.caseIndex + 1, true);
    }
  }

  private finishShift(timedOut: boolean): void {
    this.screen = 'gameover';
    this.inFeedback = false;
    this.elOverlayFeedback.classList.add('hidden');

    const totalChecks = AUDIT_CASES.length * 2;
    const correctChecks = this.results.reduce(
      (acc, r) => acc + (r.verdictCorrect ? 1 : 0) + (r.mediumCorrect ? 1 : 0),
      0
    );
    const accuracyPct = Math.round((correctChecks / totalChecks) * 100);
    const cleared = this.results.length;

    // Update persistent stats
    const updated: SavedStats = {
      bestScore: Math.max(this.savedStats.bestScore, this.score),
      shiftsCompleted: this.savedStats.shiftsCompleted + 1,
      bestAccuracy: Math.max(this.savedStats.bestAccuracy, accuracyPct),
    };
    this.savedStats = updated;
    saveState(STORAGE_KEY, updated).catch(() => {});
    this.refreshBestRecordText();

    // Populate summary
    this.elSumKicker.textContent = timedOut
      ? 'PRESS DEADLINE EXPIRED'
      : 'EDITION SENT TO PRESS';
    this.elSumTitle.textContent = timedOut ? 'Out of Time!' : 'Shift Complete';
    this.elSumRank.textContent =
      accuracyPct >= 90
        ? 'RANK: CHIEF FACT AUDITOR'
        : accuracyPct >= 70
          ? 'RANK: SENIOR COPY EDITOR'
          : 'RANK: JUNIOR DESK REPORTER';

    this.elSumScore.textContent = String(this.score);
    this.elSumAccuracy.textContent = `${accuracyPct}%`;
    this.elSumCleared.textContent = `${cleared} / ${AUDIT_CASES.length}`;
    this.elSumBestRecord.textContent = `ALL-TIME BEST: ${this.savedStats.bestScore} PTS`;

    this.elSumLedger.innerHTML = '';
    for (let i = 0; i < AUDIT_CASES.length; i++) {
      const c = AUDIT_CASES[i];
      const res = this.results[i];
      const row = document.createElement('div');
      row.className = 'ledger-row';

      const tag = document.createElement('span');
      tag.className = 'ledger-tag';
      tag.textContent = `${c.issueNumber} · ${c.flawTag}`;

      const badges = document.createElement('span');
      badges.className = 'ledger-badges';

      if (res) {
        const vSpan = document.createElement('span');
        vSpan.className = res.verdictCorrect ? 'ok-text' : 'miss-text';
        vSpan.textContent = res.verdictCorrect ? 'ALIGN ✓' : 'ALIGN ✗';

        const mSpan = document.createElement('span');
        mSpan.className = res.mediumCorrect ? 'ok-text' : 'miss-text';
        mSpan.textContent = res.mediumCorrect ? 'MEDIUM ✓' : 'MEDIUM ✗';

        badges.append(vSpan, mSpan);
      } else {
        const uSpan = document.createElement('span');
        uSpan.className = 'miss-text';
        uSpan.textContent = 'UNAUDITED';
        badges.appendChild(uSpan);
      }

      row.append(tag, badges);
      this.elSumLedger.appendChild(row);
    }

    document.getElementById('app')?.classList.remove('is-playing');
    document.getElementById('backdrop-canvas')?.classList.remove('hidden');
    this.elOverlaySummary.classList.remove('hidden');
    this.audio.play(timedOut ? 'error' : 'press', { volume: 0.7 });
    this.updateHud();
  }

  private updateHud(): void {
    this.elProofCounter.textContent = `PROOF ${Math.min(this.caseIndex + 1, AUDIT_CASES.length)} / ${AUDIT_CASES.length}`;
    this.elHudScore.textContent = String(this.score);
    this.elHudStreak.textContent = String(this.streak);

    const secs = Math.max(0, Math.ceil(this.timeRemaining));
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');
    this.elDeadlineTime.textContent = `${mm}:${ss}`;

    const pct = Math.max(0, Math.min(100, (this.timeRemaining / SHIFT_SECONDS) * 100));
    this.elDeadlineFill.style.width = `${pct}%`;

    const isUrgent = this.timeRemaining <= 15;
    const isWarn = !isUrgent && this.timeRemaining <= 45;
    this.elDeadlineTime.classList.toggle('warn', isWarn);
    this.elDeadlineTime.classList.toggle('urgent', isUrgent);
    this.elDeadlineFill.classList.toggle('warn', isWarn);
    this.elDeadlineFill.classList.toggle('urgent', isUrgent);
  }

  private updateMuteButton(): void {
    const muted = this.audio.isMuted();
    this.elBtnMute.textContent = muted ? 'MUTED' : 'SFX ON';
  }

  public step(dt: number): void {
    if (this.paused) return;

    if (this.screen === 'title' || this.screen === 'gameover') {
      this.backdrop.update(dt);
    }

    if (this.screen === 'playing') {
      this.chart.update(dt);
      if (!this.inFeedback) {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        const whole = Math.ceil(this.timeRemaining);
        if (whole < this.lastWholeSecond) {
          this.lastWholeSecond = whole;
          if (whole > 0 && whole <= 15) {
            this.audio.play('deadline', { volume: 0.4 });
          }
        }
        this.updateHud();
        if (this.timeRemaining <= 0) {
          this.finishShift(true);
        }
      }
    }
  }

  private readonly loop = (now: number): void => {
    const dt = Math.min(0.1, Math.max(0, (now - this.lastTimestamp) / 1000));
    this.lastTimestamp = now;
    this.step(dt);
    this.rafId = requestAnimationFrame(this.loop);
  };

  public getSnapshot(): GameStateSnapshot {
    const totalChecks = Math.max(1, this.results.length * 2);
    const correctVerdicts = this.results.filter((r) => r.verdictCorrect).length;
    const correctMediums = this.results.filter((r) => r.mediumCorrect).length;
    const accuracyPct =
      this.results.length === 0
        ? 100
        : Math.round(((correctVerdicts + correctMediums) / totalChecks) * 100);

    return {
      screen: this.screen,
      score: this.score,
      lives: this.lives,
      streak: this.streak,
      caseIndex: this.caseIndex,
      totalCases: AUDIT_CASES.length,
      timeRemaining: Number(this.timeRemaining.toFixed(2)),
      maxTime: SHIFT_SECONDS,
      inFeedback: this.inFeedback,
      selectedVerdict: this.selectedVerdict,
      selectedMedium: this.selectedMedium,
      tool1Active: this.tool1Active,
      tool2Active: this.tool2Active,
      accuracyPct,
      player: {
        casesCleared: this.results.length,
        correctVerdicts,
        correctMediums,
      },
    };
  }

  private exposeHandle(): void {
    const self = this;
    window.game = {
      get state(): GameStateSnapshot {
        return self.getSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.ceil(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
      },
      pause(): void {
        self.paused = true;
      },
      resume(): void {
        self.paused = false;
        self.lastTimestamp = performance.now();
      },
      startShift(): void {
        self.startShift();
      },
    };
  }
}

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }
  new FactDeskGame();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    void boot();
  });
} else {
  void boot();
}
