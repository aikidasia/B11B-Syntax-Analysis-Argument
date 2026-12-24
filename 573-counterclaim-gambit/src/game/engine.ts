import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { DEBATE_ROUNDS } from '../data/rounds';
import { SoundManager } from '../audio/soundManager';
import { TableCanvas } from '../vfx/tableCanvas';
import {
  ConcessionOption,
  DebateRound,
  GameScreen,
  GameStateSnapshot,
  RebuttalOption,
  RoundOutcome,
  RoundPhase,
  SavedStats,
} from '../types';

const ROUND_DURATION_SECONDS = 30;
const STATS_STORAGE_KEY = 'counterclaim_gambit_stats_v1';
const DEFAULT_STATS: SavedStats = {
  highScore: 0,
  bestRoundsWon: 0,
  matchesPlayed: 0,
};

function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export class DebateEngine {
  private sound: SoundManager;
  private tableVfx: TableCanvas;

  private screen: GameScreen = 'title';
  private phase: RoundPhase = 'concession';
  private paused = false;

  private matchRounds: DebateRound[] = [];
  private roundIndex = 0;
  private outcomes: RoundOutcome[] = [];

  private score = 0;
  private credibility = 50;
  private timeRemaining = ROUND_DURATION_SECONDS;
  private lastWholeSecond = ROUND_DURATION_SECONDS;
  private mistakesThisRound = 0;

  private shuffledConcessions: ConcessionOption[] = [];
  private shuffledRebuttals: RebuttalOption[] = [];
  private eliminatedIds = new Set<string>();
  private chosenConcession: ConcessionOption | null = null;
  private focusIndex = 0;
  private feedbackTimer = 0;
  private resolutionLock = false;

  private savedStats: SavedStats = { ...DEFAULT_STATS };
  private gamepadCooldown = 0;

  // DOM References
  private elTitleScreen = document.getElementById('title-screen') as HTMLDivElement;
  private elSummaryScreen = document.getElementById('summary-screen') as HTMLDivElement;
  private elHudBar = document.getElementById('hud-bar') as HTMLElement;
  private elArena = document.getElementById('arena') as HTMLElement;
  private elTitleBest = document.getElementById('title-best') as HTMLDivElement;

  private elHudRound = document.getElementById('hud-round') as HTMLSpanElement;
  private elHudPips = document.getElementById('hud-pips') as HTMLDivElement;
  private elHudCredPct = document.getElementById('hud-credibility-pct') as HTMLSpanElement;
  private elHudCredFill = document.getElementById('hud-credibility-fill') as HTMLDivElement;
  private elHudTimerPill = document.getElementById('hud-timer-pill') as HTMLDivElement;
  private elHudTimer = document.getElementById('hud-timer') as HTMLSpanElement;
  private elHudScore = document.getElementById('hud-score') as HTMLSpanElement;
  private elBtnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private elTopicName = document.getElementById('topic-name') as HTMLSpanElement;
  private elTopicStance = document.getElementById('topic-stance') as HTMLSpanElement;
  private elAmberCard = document.getElementById('amber-card') as HTMLDivElement;
  private elAmberClaim = document.getElementById('amber-claim-text') as HTMLParagraphElement;
  private elStampUnchallenged = document.getElementById('stamp-unchallenged') as HTMLDivElement;

  private elStepIndicator = document.getElementById('step-indicator') as HTMLDivElement;
  private elStepBadge = document.getElementById('step-badge') as HTMLSpanElement;
  private elStepPrompt = document.getElementById('step-prompt') as HTMLSpanElement;
  private elConcessionLocked = document.getElementById('concession-locked') as HTMLDivElement;
  private elFeedbackToast = document.getElementById('feedback-toast') as HTMLDivElement;

  private elResolutionCard = document.getElementById('resolution-card') as HTMLDivElement;
  private elResolutionTitle = document.getElementById('resolution-title') as HTMLHeadingElement;
  private elResolutionQuote = document.getElementById('resolution-quote') as HTMLDivElement;
  private elResolutionWhy = document.getElementById('resolution-why') as HTMLParagraphElement;
  private elBtnNextRound = document.getElementById('btn-next-round') as HTMLButtonElement;

  private elPlayerHand = document.getElementById('player-hand') as HTMLElement;

  private elBtnPlay = document.getElementById('btn-play') as HTMLButtonElement;
  private elBtnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;

  private elSummaryRank = document.getElementById('summary-rank') as HTMLDivElement;
  private elSummaryHeading = document.getElementById('summary-heading') as HTMLHeadingElement;
  private elSummaryRounds = document.getElementById('summary-rounds') as HTMLDivElement;
  private elSummaryCredibility = document.getElementById('summary-credibility') as HTMLDivElement;
  private elSummaryScore = document.getElementById('summary-score') as HTMLDivElement;
  private elSummaryNote = document.getElementById('summary-note') as HTMLParagraphElement;

  private onKeyDownBound: (e: KeyboardEvent) => void;

  constructor(sound: SoundManager, tableVfx: TableCanvas) {
    this.sound = sound;
    this.tableVfx = tableVfx;

    this.onKeyDownBound = (e) => this.handleKeyDown(e);
    window.addEventListener('keydown', this.onKeyDownBound);

    this.bindButtons();
    this.updateMuteButton();
    void this.hydrateStats();
  }

  private async hydrateStats(): Promise<void> {
    try {
      const raw = await loadState<Partial<SavedStats>>(STATS_STORAGE_KEY, DEFAULT_STATS);
      this.savedStats = {
        highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
        bestRoundsWon: Number.isFinite(raw.bestRoundsWon) ? Number(raw.bestRoundsWon) : 0,
        matchesPlayed: Number.isFinite(raw.matchesPlayed) ? Number(raw.matchesPlayed) : 0,
      };
      this.renderTitleBest();
    } catch {
      // Ignore storage failures
    }
  }

  private renderTitleBest(): void {
    if (this.savedStats.highScore > 0) {
      this.elTitleBest.textContent = `Best Record: ${this.savedStats.highScore} pts • ${this.savedStats.bestRoundsWon}/${DEBATE_ROUNDS.length} Rounds Won`;
    } else {
      this.elTitleBest.textContent = `${DEBATE_ROUNDS.length} Timed Rounds • 30s per Round • Tap or Press 1–3`;
    }
  }

  private bindButtons(): void {
    const startAction = () => {
      this.sound.unlockAndStartBgm();
      this.startMatch();
    };

    this.elBtnPlay.addEventListener('click', startAction);
    this.elBtnPlayAgain.addEventListener('click', startAction);

    this.elBtnNextRound.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.nextRound();
    });

    this.elBtnMute.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.toggleMute();
      this.updateMuteButton();
    });
  }

  private updateMuteButton(): void {
    const muted = this.sound.isMuted();
    this.elBtnMute.textContent = muted ? 'MUTE' : 'SFX';
    this.elBtnMute.style.opacity = muted ? '0.6' : '1';
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.repeat) return;
    const key = e.key.toLowerCase();

    if (key === 'm') {
      this.sound.unlockAndStartBgm();
      this.sound.toggleMute();
      this.updateMuteButton();
      return;
    }

    if (this.screen === 'title' && (key === 'enter' || key === ' ')) {
      e.preventDefault();
      this.sound.unlockAndStartBgm();
      this.startMatch();
      return;
    }

    if (this.screen === 'gameover' && (key === 'enter' || key === ' ')) {
      e.preventDefault();
      this.sound.unlockAndStartBgm();
      this.startMatch();
      return;
    }

    if (this.screen === 'playing') {
      if (this.phase === 'resolved') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          this.nextRound();
        }
        return;
      }

      if (key === '1' || key === '2' || key === '3') {
        e.preventDefault();
        this.sound.unlockAndStartBgm();
        this.selectOption(Number(key) - 1);
      } else if (key === 'arrowleft' || key === 'a') {
        this.focusIndex = (this.focusIndex + 2) % 3;
        this.highlightGamepadFocus();
      } else if (key === 'arrowright' || key === 'd') {
        this.focusIndex = (this.focusIndex + 1) % 3;
        this.highlightGamepadFocus();
      } else if (key === 'enter' || key === ' ') {
        e.preventDefault();
        this.sound.unlockAndStartBgm();
        this.selectOption(this.focusIndex);
      }
    }
  }

  private pollGamepad(dt: number): void {
    if (this.gamepadCooldown > 0) {
      this.gamepadCooldown = Math.max(0, this.gamepadCooldown - dt);
      return;
    }
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads?.[0];
    if (!pad) return;

    const axisX = pad.axes[0] ?? 0;
    const left = pad.buttons[14]?.pressed || axisX < -0.5;
    const right = pad.buttons[15]?.pressed || axisX > 0.5;
    const confirm = pad.buttons[0]?.pressed || pad.buttons[9]?.pressed;

    if (this.screen === 'title' || this.screen === 'gameover') {
      if (confirm) {
        this.gamepadCooldown = 0.35;
        this.sound.unlockAndStartBgm();
        this.startMatch();
      }
      return;
    }

    if (this.screen === 'playing') {
      if (this.phase === 'resolved') {
        if (confirm) {
          this.gamepadCooldown = 0.35;
          this.nextRound();
        }
        return;
      }

      if (left) {
        this.focusIndex = (this.focusIndex + 2) % 3;
        this.highlightGamepadFocus();
        this.gamepadCooldown = 0.2;
      } else if (right) {
        this.focusIndex = (this.focusIndex + 1) % 3;
        this.highlightGamepadFocus();
        this.gamepadCooldown = 0.2;
      } else if (confirm) {
        this.gamepadCooldown = 0.3;
        this.sound.unlockAndStartBgm();
        this.selectOption(this.focusIndex);
      }
    }
  }

  private highlightGamepadFocus(): void {
    const cards = this.elPlayerHand.querySelectorAll<HTMLButtonElement>('.strategy-card');
    cards.forEach((btn, idx) => {
      btn.classList.toggle('gamepad-focus', idx === this.focusIndex);
    });
  }

  startMatch(): void {
    this.screen = 'playing';
    this.matchRounds = [...DEBATE_ROUNDS];
    this.roundIndex = 0;
    this.outcomes = [];
    this.score = 0;
    this.credibility = 50;
    this.tableVfx.setCredibility(this.credibility);

    this.elTitleScreen.classList.add('hidden');
    this.elSummaryScreen.classList.add('hidden');
    this.elHudBar.classList.remove('hidden');
    this.elArena.classList.remove('hidden');

    this.beginRound(0);
  }

  private beginRound(index: number): void {
    this.roundIndex = index;
    this.phase = 'concession';
    this.timeRemaining = ROUND_DURATION_SECONDS;
    this.lastWholeSecond = ROUND_DURATION_SECONDS;
    this.mistakesThisRound = 0;
    this.eliminatedIds.clear();
    this.chosenConcession = null;
    this.focusIndex = 0;
    this.feedbackTimer = 0;
    this.resolutionLock = false;

    const round = this.matchRounds[this.roundIndex];
    this.shuffledConcessions = shuffleArray(round.concessions);
    this.shuffledRebuttals = shuffleArray(round.rebuttals);

    // Reset visuals
    this.elAmberCard.classList.remove('shattered', 'unchallenged');
    this.elStampUnchallenged.classList.add('hidden');
    this.elConcessionLocked.classList.add('hidden');
    this.elFeedbackToast.classList.add('hidden');
    this.elResolutionCard.classList.add('hidden');
    this.elStepIndicator.classList.remove('hidden');
    this.elPlayerHand.classList.remove('hidden');

    this.elTopicName.textContent = `Topic: ${round.topic}`;
    this.elTopicStance.textContent = round.playerPosition;
    this.elAmberClaim.textContent = `“${round.counterclaim}”`;

    this.updateStepHeader();
    this.renderHand();
    this.renderHud();
  }

  private updateStepHeader(): void {
    if (this.phase === 'concession') {
      this.elStepBadge.textContent = 'STEP 1 / 2';
      this.elStepPrompt.textContent = 'Select a fair concession transition';
    } else if (this.phase === 'rebuttal') {
      this.elStepBadge.textContent = 'STEP 2 / 2';
      this.elStepPrompt.textContent = 'Deploy a targeted rebuttal exhibit';
    }
  }

  private renderHand(): void {
    this.elPlayerHand.innerHTML = '';

    if (this.phase === 'concession') {
      this.shuffledConcessions.forEach((opt, idx) => {
        const isElim = this.eliminatedIds.has(opt.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `strategy-card${isElim ? ' eliminated' : ''}`;
        btn.disabled = isElim;
        btn.dataset.index = String(idx);
        btn.innerHTML = `
          <div>
            <div class="card-top-row">
              <span class="card-type-label">
                <img class="card-mini-seal" src="assets/sprites/blue_seal.png" alt="" />
                Concession Transition
              </span>
              <span class="card-hotkey">${idx + 1}</span>
            </div>
            <p class="card-copy">“${opt.text}”</p>
          </div>
          ${isElim ? `<div class="card-status-tag">${opt.quality === 'strawman' ? '✗ Strawman' : '✗ Off-Topic'}</div>` : ''}
        `;

        btn.addEventListener('mouseenter', () => {
          if (!btn.disabled) this.sound.playHover();
        });
        btn.addEventListener('click', () => {
          this.sound.unlockAndStartBgm();
          this.selectOption(idx);
        });
        this.elPlayerHand.appendChild(btn);
      });
    } else if (this.phase === 'rebuttal') {
      this.shuffledRebuttals.forEach((opt, idx) => {
        const isElim = this.eliminatedIds.has(opt.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `strategy-card${isElim ? ' eliminated' : ''}`;
        btn.disabled = isElim;
        btn.dataset.index = String(idx);
        btn.innerHTML = `
          <div>
            <div class="card-top-row">
              <span class="card-type-label">
                <img class="card-mini-seal" src="assets/sprites/blue_seal.png" alt="" />
                Rebuttal Exhibit
              </span>
              <span class="card-hotkey">${idx + 1}</span>
            </div>
            <div class="card-title-sub">${opt.exhibitLabel}</div>
            <p class="card-copy">“…${opt.text}”</p>
          </div>
          ${isElim ? `<div class="card-status-tag">${opt.quality === 'anecdotal' ? '✗ Anecdotal' : '✗ Mismatched'}</div>` : ''}
        `;

        btn.addEventListener('mouseenter', () => {
          if (!btn.disabled) this.sound.playHover();
        });
        btn.addEventListener('click', () => {
          this.sound.unlockAndStartBgm();
          this.selectOption(idx);
        });
        this.elPlayerHand.appendChild(btn);
      });
    }
  }

  selectOption(index: number): void {
    if (this.screen !== 'playing' || this.phase === 'resolved' || this.resolutionLock) return;
    if (index < 0 || index > 2) return;

    const cardEl = this.elPlayerHand.children[index] as HTMLElement | undefined;
    const cardRect = cardEl?.getBoundingClientRect();
    const originX = cardRect ? cardRect.left + cardRect.width * 0.5 : window.innerWidth * 0.5;
    const originY = cardRect ? cardRect.top + cardRect.height * 0.4 : window.innerHeight * 0.78;

    if (this.phase === 'concession') {
      const opt = this.shuffledConcessions[index];
      if (!opt || this.eliminatedIds.has(opt.id)) return;

      if (opt.quality === 'correct') {
        this.chosenConcession = opt;
        this.score += 50;
        this.adjustCredibility(5);
        this.sound.playConcession();
        navigator.vibrate?.(12);

        this.tableVfx.triggerConcessionSpark(originX, originY);
        this.showFeedback(opt.feedback, 'success', 2.4);

        this.elConcessionLocked.innerHTML = `<strong>Concession Locked:</strong> “${opt.text}”`;
        this.elConcessionLocked.classList.remove('hidden');

        this.phase = 'rebuttal';
        this.eliminatedIds.clear();
        this.focusIndex = 0;
        this.updateStepHeader();
        this.renderHand();
        this.renderHud();
      } else {
        this.eliminatedIds.add(opt.id);
        this.mistakesThisRound += 1;
        this.timeRemaining = Math.max(0.5, this.timeRemaining - 4);
        this.adjustCredibility(-6);
        this.sound.playWrong();
        navigator.vibrate?.(25);

        this.tableVfx.triggerPenaltyPulse(originX, originY, '-4s • CREDIBILITY');
        this.showFeedback(opt.feedback, 'error', 3.5);
        this.renderHand();
        const updatedCard = this.elPlayerHand.children[index] as HTMLElement | undefined;
        updatedCard?.classList.add('shake');
        this.renderHud();
      }
      return;
    }

    if (this.phase === 'rebuttal') {
      const opt = this.shuffledRebuttals[index];
      if (!opt || this.eliminatedIds.has(opt.id)) return;

      if (opt.quality === 'correct') {
        this.resolutionLock = true;
        const round = this.matchRounds[this.roundIndex];
        const timeBonus = Math.round(this.timeRemaining) * 5;
        const cleanBonus = this.mistakesThisRound === 0 ? 75 : 0;
        const earned = 200 + timeBonus + cleanBonus;

        this.score += earned;
        this.adjustCredibility(this.mistakesThisRound === 0 ? 12 : 8);

        const amberRect = this.elAmberCard.getBoundingClientRect();
        this.sound.playShatter();
        navigator.vibrate?.([18, 24, 30]);

        this.tableVfx.launchRebuttalAndShatter(
          originX,
          originY,
          amberRect,
          `+${earned} SHATTERED!`,
          () => {
            this.elAmberCard.classList.add('shattered');
            this.finishRoundWin(round, opt, earned);
          }
        );

        // Hide hand during launch so clicks don't double-fire
        this.elPlayerHand.classList.add('hidden');
        this.elStepIndicator.classList.add('hidden');
        this.elFeedbackToast.classList.add('hidden');
        this.renderHud();
      } else {
        this.eliminatedIds.add(opt.id);
        this.mistakesThisRound += 1;
        this.timeRemaining = Math.max(0.5, this.timeRemaining - 5);
        this.adjustCredibility(-7);
        this.sound.playWrong();
        navigator.vibrate?.(25);

        this.tableVfx.triggerPenaltyPulse(originX, originY, '-5s • WEAK DATA');
        this.showFeedback(opt.feedback, 'error', 3.5);
        this.renderHand();
        const updatedCard = this.elPlayerHand.children[index] as HTMLElement | undefined;
        updatedCard?.classList.add('shake');
        this.renderHud();
      }
    }
  }

  private finishRoundWin(round: DebateRound, rebuttal: RebuttalOption, pointsEarned: number): void {
    this.phase = 'resolved';
    this.resolutionLock = false;

    this.outcomes.push({
      roundId: round.id,
      won: true,
      reason: 'rebutted',
      mistakes: this.mistakesThisRound,
      pointsEarned,
    });

    this.elConcessionLocked.classList.add('hidden');
    this.elResolutionCard.classList.remove('hidden', 'loss');
    this.elResolutionCard.classList.add('win');

    const cleanTag = this.mistakesThisRound === 0 ? ' • Clean Sweep +75' : '';
    this.elResolutionTitle.textContent = `Counterclaim Neutralized! (+${pointsEarned} pts${cleanTag})`;
    this.elResolutionQuote.textContent = `“${this.chosenConcession?.text ?? ''} ${rebuttal.text}”`;
    this.elResolutionWhy.textContent = round.successExplanation;
    this.elBtnNextRound.textContent =
      this.roundIndex + 1 < this.matchRounds.length ? 'Next Round' : 'View Match Summary';

    this.renderHud();
  }

  private triggerRoundTimeout(): void {
    if (this.phase === 'resolved' || this.resolutionLock) return;
    this.phase = 'resolved';
    this.timeRemaining = 0;

    const round = this.matchRounds[this.roundIndex];
    this.adjustCredibility(-14);
    this.sound.playLose();

    const amberRect = this.elAmberCard.getBoundingClientRect();
    this.tableVfx.triggerPenaltyPulse(
      amberRect.left + amberRect.width * 0.5,
      amberRect.top + amberRect.height * 0.5,
      'TIME EXPIRED'
    );

    this.outcomes.push({
      roundId: round.id,
      won: false,
      reason: 'timeout',
      mistakes: this.mistakesThisRound,
      pointsEarned: 0,
    });

    this.elAmberCard.classList.add('unchallenged');
    this.elStampUnchallenged.classList.remove('hidden');
    this.elPlayerHand.classList.add('hidden');
    this.elStepIndicator.classList.add('hidden');
    this.elConcessionLocked.classList.add('hidden');
    this.elFeedbackToast.classList.add('hidden');

    const bestConcession = round.concessions.find((c) => c.quality === 'correct')!;
    const bestRebuttal = round.rebuttals.find((r) => r.quality === 'correct')!;

    this.elResolutionCard.classList.remove('hidden', 'win');
    this.elResolutionCard.classList.add('loss');
    this.elResolutionTitle.textContent = 'Time Expired — Counterclaim Stood Unchallenged';
    this.elResolutionQuote.textContent = `Winning Rebuttal: “${bestConcession.text} ${bestRebuttal.text}”`;
    this.elResolutionWhy.textContent =
      'When the clock runs out, the opponent’s point remains standing. Lock a fair concession first, then counter with targeted data.';
    this.elBtnNextRound.textContent =
      this.roundIndex + 1 < this.matchRounds.length ? 'Next Round' : 'View Match Summary';

    this.renderHud();
  }

  nextRound(): void {
    if (this.screen !== 'playing' || this.phase !== 'resolved') return;
    if (this.roundIndex + 1 < this.matchRounds.length) {
      this.beginRound(this.roundIndex + 1);
    } else {
      this.finishMatch();
    }
  }

  private finishMatch(): void {
    this.screen = 'gameover';
    this.elHudBar.classList.add('hidden');
    this.elArena.classList.add('hidden');
    this.elSummaryScreen.classList.remove('hidden');

    const wins = this.outcomes.filter((o) => o.won).length;
    const total = this.matchRounds.length;

    let rank = 'Debate Apprentice';
    let heading = 'Treaty Table Closed';
    let note = 'Keep practicing fair concessions before launching evidence—never attack strawmen.';

    if (wins === total && this.credibility >= 80) {
      rank = 'Grand Civic Strategist';
      heading = 'Decisive Debate Victory!';
      note = 'Every counterclaim shattered with respectful nuance and targeted evidence. Exemplary civic persuasion!';
      this.sound.playVictory();
    } else if (wins >= Math.ceil(total * 0.66)) {
      rank = 'Senior Treaty Envoy';
      heading = 'Treaty Majority Secured';
      note = 'Strong command of respectful transitions and targeted exhibits across the table.';
      this.sound.playVictory();
    } else if (wins >= Math.ceil(total * 0.5)) {
      rank = 'Council Debater';
      heading = 'Balanced Debate Finish';
      note = 'You countered half the floor—watch the round clock and verify each exhibit matches the counterclaim.';
    } else {
      this.sound.playLose();
    }

    this.elSummaryRank.textContent = rank;
    this.elSummaryHeading.textContent = heading;
    this.elSummaryRounds.textContent = `${wins} / ${total}`;
    this.elSummaryCredibility.textContent = `${Math.round(this.credibility)}%`;
    this.elSummaryScore.textContent = String(this.score);
    this.elSummaryNote.textContent = note;

    this.savedStats = {
      highScore: Math.max(this.savedStats.highScore, this.score),
      bestRoundsWon: Math.max(this.savedStats.bestRoundsWon, wins),
      matchesPlayed: this.savedStats.matchesPlayed + 1,
    };
    this.renderTitleBest();
    void saveState(STATS_STORAGE_KEY, this.savedStats);
  }

  private adjustCredibility(delta: number): void {
    this.credibility = Math.max(0, Math.min(100, this.credibility + delta));
    this.tableVfx.setCredibility(this.credibility);
  }

  private showFeedback(msg: string, tone: 'error' | 'success', durationSec: number): void {
    this.elFeedbackToast.textContent = msg;
    this.elFeedbackToast.className = `feedback-toast ${tone}`;
    this.elFeedbackToast.classList.remove('hidden');
    this.feedbackTimer = durationSec;
  }

  private renderHud(): void {
    const total = this.matchRounds.length || DEBATE_ROUNDS.length;
    this.elHudRound.textContent = `${Math.min(this.roundIndex + 1, total)} / ${total}`;
    this.elHudScore.textContent = String(this.score);

    const credRounded = Math.round(this.credibility);
    this.elHudCredPct.textContent = `${credRounded}%`;
    this.elHudCredFill.style.width = `${credRounded}%`;

    const sec = Math.ceil(this.timeRemaining);
    this.elHudTimer.textContent = `${sec}s`;
    this.elHudTimerPill.classList.toggle('warning', sec <= 10 && sec > 5);
    this.elHudTimerPill.classList.toggle('critical', sec <= 5);

    // Round outcome pips
    this.elHudPips.innerHTML = '';
    for (let i = 0; i < total; i++) {
      const pip = document.createElement('span');
      const outcome = this.outcomes[i];
      if (outcome) {
        pip.className = `round-pip ${outcome.won ? 'won' : 'lost'}`;
      } else if (i === this.roundIndex) {
        pip.className = 'round-pip current';
      } else {
        pip.className = 'round-pip';
      }
      this.elHudPips.appendChild(pip);
    }
  }

  update(dt: number): void {
    if (this.paused) return;

    this.pollGamepad(dt);
    this.tableVfx.update(dt);

    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
      if (this.feedbackTimer === 0) {
        this.elFeedbackToast.classList.add('hidden');
      }
    }

    if (this.screen === 'playing' && this.phase !== 'resolved' && !this.resolutionLock) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      const whole = Math.ceil(this.timeRemaining);
      if (whole !== this.lastWholeSecond) {
        this.lastWholeSecond = whole;
        if (whole > 0 && whole <= 7) {
          this.sound.playWarn();
        } else if (whole > 7 && whole <= 15) {
          this.sound.playTick();
        }
        this.renderHud();
      }
      if (this.timeRemaining <= 0) {
        this.triggerRoundTimeout();
      }
    }
  }

  pause(): void {
    this.paused = true;
  }

  resume(): void {
    this.paused = false;
  }

  getState(): GameStateSnapshot {
    const wins = this.outcomes.filter((o) => o.won).length;
    const losses = this.outcomes.filter((o) => !o.won).length;
    return {
      screen: this.screen,
      phase: this.phase,
      roundIndex: this.roundIndex,
      totalRounds: this.matchRounds.length || DEBATE_ROUNDS.length,
      roundsWon: wins,
      score: this.score,
      credibility: Math.round(this.credibility),
      timeRemaining: Number(this.timeRemaining.toFixed(2)),
      roundDuration: ROUND_DURATION_SECONDS,
      lives: Math.max(0, (this.matchRounds.length || DEBATE_ROUNDS.length) - losses),
      mistakesThisRound: this.mistakesThisRound,
      muted: this.sound.isMuted(),
      player: {
        concessionSelected: this.chosenConcession !== null,
        focusIndex: this.focusIndex,
      },
    };
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
  }
}
