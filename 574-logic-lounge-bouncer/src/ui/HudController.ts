import { FALLACIES, FALLACY_MAP, VERDICT_LABELS } from '../data/fallacies';
import {
  ActiveCustomerData,
  ExposedGameState,
  JudgmentResult,
  ShiftStats,
  VerdictId,
} from '../types';
import { LoungeScene, gameEvents } from '../scenes/LoungeScene';
import { SoundController } from '../audio';

export class HudController {
  private scene: LoungeScene;
  private soundCtrl: SoundController;

  // DOM elements
  private titleOverlay: HTMLElement;
  private startBtn: HTMLButtonElement;
  private titleHighScore: HTMLElement;

  private hudLayer: HTMLElement;
  private scoreVal: HTMLElement;
  private streakPill: HTMLElement;
  private waveVal: HTMLElement;
  private strikesBox: HTMLElement;
  private guideBtn: HTMLButtonElement;
  private muteBtn: HTMLButtonElement;

  private ticketCard: HTMLElement;
  private customerBadge: HTMLElement;
  private speakerName: HTMLElement;
  private quoteText: HTMLElement;
  private urgencyFill: HTMLElement;

  private feedbackToast: HTMLElement;
  private stampGrid: HTMLElement;
  private admitBtn: HTMLButtonElement;

  private guideModal: HTMLElement;
  private guideCloseBtn: HTMLButtonElement;
  private guideList: HTMLElement;

  private gameoverOverlay: HTMLElement;
  private goScore: HTMLElement;
  private goBest: HTMLElement;
  private goAccuracy: HTMLElement;
  private goStreak: HTMLElement;
  private goSorted: HTMLElement;
  private goMasters: HTMLElement;
  private goNewRecord: HTMLElement;
  private playAgainBtn: HTMLButtonElement;

  private toastTimer: number | null = null;
  private guideOpen = false;
  private isTouchDevice = false;

  constructor(scene: LoungeScene, soundCtrl: SoundController) {
    this.scene = scene;
    this.soundCtrl = soundCtrl;
    this.isTouchDevice = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;

    this.titleOverlay = document.getElementById('title-overlay')!;
    this.startBtn = document.getElementById('btn-start') as HTMLButtonElement;
    this.titleHighScore = document.getElementById('title-high-score')!;

    this.hudLayer = document.getElementById('hud-layer')!;
    this.scoreVal = document.getElementById('hud-score')!;
    this.streakPill = document.getElementById('hud-streak')!;
    this.waveVal = document.getElementById('hud-wave')!;
    this.strikesBox = document.getElementById('hud-strikes')!;
    this.guideBtn = document.getElementById('btn-guide') as HTMLButtonElement;
    this.muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;

    this.ticketCard = document.getElementById('ticket-card')!;
    this.customerBadge = document.getElementById('customer-badge')!;
    this.speakerName = document.getElementById('speaker-name')!;
    this.quoteText = document.getElementById('quote-text')!;
    this.urgencyFill = document.getElementById('urgency-fill')!;

    this.feedbackToast = document.getElementById('feedback-toast')!;
    this.stampGrid = document.getElementById('stamp-grid')!;
    this.admitBtn = document.getElementById('btn-admit') as HTMLButtonElement;

    this.guideModal = document.getElementById('guide-modal')!;
    this.guideCloseBtn = document.getElementById('btn-guide-close') as HTMLButtonElement;
    this.guideList = document.getElementById('guide-list')!;

    this.gameoverOverlay = document.getElementById('gameover-overlay')!;
    this.goScore = document.getElementById('go-score')!;
    this.goBest = document.getElementById('go-best')!;
    this.goAccuracy = document.getElementById('go-accuracy')!;
    this.goStreak = document.getElementById('go-streak')!;
    this.goSorted = document.getElementById('go-sorted')!;
    this.goMasters = document.getElementById('go-masters')!;
    this.goNewRecord = document.getElementById('go-new-record')!;
    this.playAgainBtn = document.getElementById('btn-play-again') as HTMLButtonElement;

    this.buildStampButtons();
    this.buildGuideList();
    this.bindEvents();
    this.updateMuteLabel();
  }

  private buildStampButtons(): void {
    this.stampGrid.innerHTML = '';
    for (const f of FALLACIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stamp-btn';
      btn.dataset.verdict = f.id;
      btn.style.setProperty('--stamp-color', f.color);
      btn.style.setProperty('--stamp-tint', f.bgTint);
      btn.title = `${f.name}: ${f.tagline}`;

      const keyBadge = this.isTouchDevice
        ? ''
        : `<span class="key-hint">${f.keyHint}</span>`;

      btn.innerHTML = `
        <span class="stamp-icon">${f.iconSvg}</span>
        <span class="stamp-text">
          <span class="stamp-head">
            <span class="stamp-name">${f.shortName}</span>
            ${keyBadge}
          </span>
          <span class="stamp-sub">${f.tagline}</span>
        </span>
      `;
      btn.addEventListener('click', () => this.handleVerdictClick(f.id));
      this.stampGrid.appendChild(btn);
    }

    const admitHint = this.isTouchDevice ? '' : '<span class="key-hint">SPACE</span>';
    this.admitBtn.innerHTML = `
      <span class="admit-check">✓</span>
      <span class="admit-label">
        <span class="admit-head"><span>ADMIT</span>${admitHint}</span>
        <small>Sound Logic</small>
      </span>
    `;
  }

  private buildGuideList(): void {
    this.guideList.innerHTML = '';
    for (const f of FALLACIES) {
      const item = document.createElement('div');
      item.className = 'guide-item';
      item.style.setProperty('--stamp-color', f.color);
      item.innerHTML = `
        <div class="guide-item-head">
          <span class="guide-icon">${f.iconSvg}</span>
          <strong>${f.name}</strong>
          <span class="guide-key">Key ${f.keyHint}</span>
        </div>
        <p class="guide-def">${f.definition}</p>
        <p class="guide-ex">${f.example}</p>
      `;
      this.guideList.appendChild(item);
    }
  }

  private bindEvents(): void {
    // Enable Start CTA only after scene ready
    this.startBtn.disabled = false;
    this.startBtn.addEventListener('click', () => {
      this.scene.startNewShift();
    });

    this.playAgainBtn.addEventListener('click', () => {
      this.scene.startNewShift();
    });

    this.admitBtn.addEventListener('click', () => {
      this.handleVerdictClick('valid');
    });

    this.guideBtn.addEventListener('click', () => {
      this.soundCtrl.playClick();
      this.toggleGuide(!this.guideOpen);
    });

    this.guideCloseBtn.addEventListener('click', () => {
      this.soundCtrl.playClick();
      this.toggleGuide(false);
    });

    this.muteBtn.addEventListener('click', () => {
      this.soundCtrl.toggleMute();
      this.updateMuteLabel();
    });

    // Keyboard shortcuts: 1-6 for fallacies, Space/Enter for Admit, G/? for Guide, M for Mute
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const key = e.key;
      const state = this.scene.getExposedState();

      if (key === 'm' || key === 'M') {
        this.soundCtrl.toggleMute();
        this.updateMuteLabel();
        return;
      }

      if (state.screen === 'title') {
        if (key === ' ' || key === 'Enter') {
          e.preventDefault();
          this.scene.startNewShift();
        }
        return;
      }

      if (state.screen === 'gameover') {
        if (key === ' ' || key === 'Enter') {
          e.preventDefault();
          this.scene.startNewShift();
        }
        return;
      }

      if (key === 'Escape' && this.guideOpen) {
        this.toggleGuide(false);
        return;
      }

      if (key === '?' || key === 'g' || key === 'G' || key === 'h' || key === 'H') {
        this.toggleGuide(!this.guideOpen);
        return;
      }

      if (this.guideOpen) return;

      if (key === ' ' || key === 'Enter') {
        e.preventDefault();
        this.handleVerdictClick('valid');
      } else if (key >= '1' && key <= '6') {
        const idx = parseInt(key, 10) - 1;
        if (FALLACIES[idx]) {
          this.handleVerdictClick(FALLACIES[idx].id);
        }
      }
    });

    // Subscribe to Phaser scene events
    gameEvents.on('ready', (state: ExposedGameState) => {
      this.startBtn.disabled = false;
      this.updateHighScoreDisplay(state.highScore);
    });

    gameEvents.on('highscore', (hs: number) => {
      this.updateHighScoreDisplay(hs);
    });

    gameEvents.on('shiftStart', (state: ExposedGameState) => {
      this.titleOverlay.classList.add('hidden');
      this.gameoverOverlay.classList.add('hidden');
      this.hudLayer.classList.remove('hidden');
      this.toggleGuide(false);
      this.hideFeedbackToast();
      this.syncHud(state);
    });

    gameEvents.on('customerSpawn', (customer: ActiveCustomerData) => {
      this.renderCustomerTicket(customer);
    });

    gameEvents.on('progress', (progress: number) => {
      const pct = Math.min(100, Math.max(0, Math.round(progress * 100)));
      this.urgencyFill.style.width = `${pct}%`;
      this.urgencyFill.classList.toggle('urgent', progress > 0.72);
    });

    gameEvents.on('judgment', (result: JudgmentResult, state: ExposedGameState) => {
      this.syncHud(state);
      this.showFeedbackToast(result);
      this.ticketCard.classList.add('ticket-leaving');
      window.setTimeout(() => {
        this.ticketCard.classList.remove('ticket-leaving');
      }, 220);
    });

    gameEvents.on('gameover', (stats: ShiftStats) => {
      this.toggleGuide(false);
      this.hudLayer.classList.add('hidden');
      this.showGameOver(stats);
    });
  }

  private handleVerdictClick(verdict: VerdictId): void {
    if (this.guideOpen) return;
    this.scene.submitVerdict(verdict);
  }

  private toggleGuide(open: boolean): void {
    this.guideOpen = open;
    this.guideModal.classList.toggle('hidden', !open);
    this.scene.setPaused(open);
  }

  private updateMuteLabel(): void {
    const muted = this.soundCtrl.isMuted();
    this.muteBtn.textContent = muted ? '🔇 OFF' : '🔊 ON';
    this.muteBtn.setAttribute('aria-pressed', String(muted));
  }

  private updateHighScoreDisplay(hs: number): void {
    if (hs > 0) {
      this.titleHighScore.textContent = `BEST SHIFT: ${hs.toLocaleString()} PTS`;
      this.titleHighScore.classList.remove('hidden');
    } else {
      this.titleHighScore.classList.add('hidden');
    }
  }

  private syncHud(state: ExposedGameState): void {
    this.scoreVal.textContent = state.score.toLocaleString();
    this.waveVal.textContent = `WAVE ${state.wave}`;

    const mult = Math.min(4, 1 + Math.floor(state.streak / 3));
    if (state.streak >= 2) {
      this.streakPill.textContent = `${state.streak} STREAK · ${mult}x`;
      this.streakPill.classList.remove('hidden');
    } else {
      this.streakPill.classList.add('hidden');
    }

    // Render 3 strike badges
    this.strikesBox.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const pip = document.createElement('span');
      pip.className = i < state.lives ? 'strike-pip alive' : 'strike-pip lost';
      pip.textContent = i < state.lives ? '★' : '✕';
      this.strikesBox.appendChild(pip);
    }
  }

  private renderCustomerTicket(customer: ActiveCustomerData): void {
    this.ticketCard.classList.remove('type-regular', 'type-influencer', 'type-master');
    this.ticketCard.classList.add(`type-${customer.type}`);

    if (customer.type === 'influencer') {
      this.customerBadge.textContent = '⚡ INFLUENCER · FAST';
    } else if (customer.type === 'master') {
      this.customerBadge.textContent = '★ MASTER DEBATER · 2.5x PTS';
    } else {
      this.customerBadge.textContent = 'CLUB PATRON';
    }

    this.speakerName.textContent = `${customer.quote.speaker} · ${customer.quote.role}`;
    this.quoteText.textContent = customer.quote.text;
    this.urgencyFill.style.width = '2%';
    this.urgencyFill.classList.remove('urgent');
  }

  private showFeedbackToast(result: JudgmentResult): void {
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }

    this.feedbackToast.classList.remove('hidden', 'ok', 'err');
    this.feedbackToast.classList.add(result.correct ? 'ok' : 'err');

    if (result.correct) {
      const label = VERDICT_LABELS[result.expected];
      this.feedbackToast.innerHTML = `
        <strong>✓ ${label}! +${result.pointsAwarded}</strong>
        <span>${result.quote.explanation}</span>
      `;
    } else {
      const expectedLabel = VERDICT_LABELS[result.expected];
      const prefix = result.timedOut
        ? '✗ TOO SLOW! They slipped past the rope.'
        : `✗ OOPS! That was ${expectedLabel}.`;
      this.feedbackToast.innerHTML = `
        <strong>${prefix}</strong>
        <span>${result.quote.explanation}</span>
      `;
    }

    const duration = result.correct ? 2200 : 3800;
    this.toastTimer = window.setTimeout(() => {
      this.hideFeedbackToast();
    }, duration);
  }

  private hideFeedbackToast(): void {
    this.feedbackToast.classList.add('hidden');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
  }

  private showGameOver(stats: ShiftStats): void {
    this.goScore.textContent = stats.score.toLocaleString();
    this.goBest.textContent = stats.highScore.toLocaleString();
    this.goAccuracy.textContent = `${stats.accuracy}%`;
    this.goStreak.textContent = String(stats.bestStreak);
    this.goSorted.textContent = `${stats.correctCount} / ${stats.sortedCount}`;
    this.goMasters.textContent = String(stats.masterSorted);
    this.goNewRecord.classList.toggle('hidden', !stats.isNewHighScore);
    this.gameoverOverlay.classList.remove('hidden');
  }
}
