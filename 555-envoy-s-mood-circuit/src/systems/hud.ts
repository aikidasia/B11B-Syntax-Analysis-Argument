import { MOODS, MOOD_BY_ID } from '../data/moods';
import type {
  ActiveDispatch,
  FeedbackMessage,
  GameStateSnapshot,
  VerbMood,
} from '../types';

export interface HudCallbacks {
  onStart: () => void;
  onRestart: () => void;
  onOpenRepair: () => void;
  onApplyRepair: (optionIndex: number) => void;
  onTransmit: () => void;
  onTriggerRecess: () => void;
  onToggleMute: () => void;
  onSelectMoodQuick: (mood: VerbMood) => void;
}

export class EmbassyHud {
  private callbacks: HudCallbacks;

  private titleOverlay: HTMLElement;
  private startBtn: HTMLButtonElement;
  private gameoverOverlay: HTMLElement;
  private playAgainBtn: HTMLButtonElement;

  private topHud: HTMLElement;
  private shiftBadge: HTMLElement;
  private scoreValue: HTMLElement;
  private bestValue: HTMLElement;
  private streakBadge: HTMLElement;

  private suspicionFill: HTMLElement;
  private suspicionPct: HTMLElement;
  private suspicionStatus: HTMLElement;
  private suspicionBarWrap: HTMLElement;

  private stampsRow: HTMLElement;
  private stampBonusLabel: HTMLElement;
  private recessBtn: HTMLButtonElement;
  private recessLabel: HTMLElement;
  private muteBtn: HTMLButtonElement;

  private deskLeftPanel: HTMLElement;
  private dispatchCardEl: HTMLElement;
  private dispatchSerialEl: HTMLElement;
  private dispatchOriginEl: HTMLElement;
  private faultRibbonEl: HTMLElement;
  private dispatchBodyEl: HTMLElement;
  private repairDrawerEl: HTMLElement;
  private transmitBtn: HTMLButtonElement;
  private transmitMoodLabel: HTMLElement;
  private feedbackBannerEl: HTMLElement;
  private feedbackTitleEl: HTMLElement;
  private feedbackDetailEl: HTMLElement;

  // Summary fields
  private sumScoreEl: HTMLElement;
  private sumBestEl: HTMLElement;
  private sumClearedEl: HTMLElement;
  private sumAccuracyEl: HTMLElement;
  private sumStampsEl: HTMLElement;
  private sumShiftEl: HTMLElement;

  private lastCardRenderKey = '';
  private lastScreen: string = '';

  constructor(callbacks: HudCallbacks) {
    this.callbacks = callbacks;

    this.titleOverlay = this.req('title-overlay');
    this.startBtn = this.req('btn-start') as HTMLButtonElement;
    this.gameoverOverlay = this.req('gameover-overlay');
    this.playAgainBtn = this.req('btn-play-again') as HTMLButtonElement;

    this.topHud = this.req('top-hud');
    this.shiftBadge = this.req('hud-shift');
    this.scoreValue = this.req('hud-score');
    this.bestValue = this.req('hud-best');
    this.streakBadge = this.req('hud-streak');

    this.suspicionFill = this.req('suspicion-fill');
    this.suspicionPct = this.req('suspicion-pct');
    this.suspicionStatus = this.req('suspicion-status');
    this.suspicionBarWrap = this.req('suspicion-wrap');

    this.stampsRow = this.req('stamps-row');
    this.stampBonusLabel = this.req('stamp-bonus');
    this.recessBtn = this.req('btn-recess') as HTMLButtonElement;
    this.recessLabel = this.req('recess-label');
    this.muteBtn = this.req('btn-mute') as HTMLButtonElement;

    this.deskLeftPanel = this.req('desk-left-panel');
    this.dispatchCardEl = this.req('dispatch-card');
    this.dispatchSerialEl = this.req('dispatch-serial');
    this.dispatchOriginEl = this.req('dispatch-origin');
    this.faultRibbonEl = this.req('fault-ribbon');
    this.dispatchBodyEl = this.req('dispatch-body');
    this.repairDrawerEl = this.req('repair-drawer');
    this.transmitBtn = this.req('btn-transmit') as HTMLButtonElement;
    this.transmitMoodLabel = this.req('transmit-mood-label');
    this.feedbackBannerEl = this.req('feedback-banner');
    this.feedbackTitleEl = this.req('feedback-title');
    this.feedbackDetailEl = this.req('feedback-detail');

    this.sumScoreEl = this.req('sum-score');
    this.sumBestEl = this.req('sum-best');
    this.sumClearedEl = this.req('sum-cleared');
    this.sumAccuracyEl = this.req('sum-accuracy');
    this.sumStampsEl = this.req('sum-stamps');
    this.sumShiftEl = this.req('sum-shift');

    this.bindEvents();
    this.renderTitleMoodKey();
    this.updatePointerCopy();
  }

  private req(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing HUD element #${id}`);
    return el;
  }

  private bindEvents(): void {
    this.startBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onStart();
    });
    // Allow tapping anywhere on title overlay to start cleanly
    this.titleOverlay.addEventListener('click', () => {
      this.callbacks.onStart();
    });

    this.playAgainBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onRestart();
    });

    this.transmitBtn.addEventListener('click', () => {
      this.callbacks.onTransmit();
    });

    this.recessBtn.addEventListener('click', () => {
      this.callbacks.onTriggerRecess();
    });

    this.muteBtn.addEventListener('click', () => {
      this.callbacks.onToggleMute();
    });

    this.faultRibbonEl.addEventListener('click', () => {
      this.callbacks.onOpenRepair();
    });
  }

  private renderTitleMoodKey(): void {
    const strip = document.getElementById('title-mood-strip');
    if (!strip) return;
    strip.innerHTML = '';
    for (const m of MOODS) {
      const pill = document.createElement('div');
      pill.className = 'mood-pill';
      pill.style.borderColor = m.glowHex;
      pill.style.background = m.badgeBg;
      pill.innerHTML = `<span class="mood-dot" style="background:${m.glowHex}"></span><span class="mood-pill-name">${m.label}</span><span class="mood-pill-hint">${m.shortHint}</span>`;
      strip.appendChild(pill);
    }
  }

  private updatePointerCopy(): void {
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    const hintEl = document.getElementById('title-control-hint');
    if (hintEl) {
      hintEl.textContent = coarse
        ? 'Tap brass valves or mood channels to route • Tap highlighted clauses to repair shifts'
        : 'Click brass valves or mood channels (Keys 1–5) to route • Click highlighted clauses to repair shifts';
    }
  }

  setReady(): void {
    this.startBtn.disabled = false;
    this.startBtn.textContent = 'BEGIN BRIEFING';
  }

  render(state: GameStateSnapshot, feedback: FeedbackMessage | null): void {
    // Screen visibility
    if (state.screen !== this.lastScreen) {
      this.lastScreen = state.screen;
      this.titleOverlay.classList.toggle('hidden', state.screen !== 'title');
      this.gameoverOverlay.classList.toggle(
        'hidden',
        state.screen !== 'gameover',
      );
      this.topHud.classList.toggle('hidden', state.screen === 'title');
      this.deskLeftPanel.classList.toggle(
        'hidden',
        state.screen !== 'playing',
      );

      if (state.screen === 'gameover') {
        const acc =
          state.attempts > 0
            ? Math.round((state.cleared / state.attempts) * 100)
            : 0;
        this.sumScoreEl.textContent = state.score.toLocaleString();
        this.sumBestEl.textContent = state.bestScore.toLocaleString();
        this.sumClearedEl.textContent = String(state.cleared);
        this.sumAccuracyEl.textContent = `${acc}%`;
        this.sumStampsEl.textContent = `${state.stamps} / 5`;
        this.sumShiftEl.textContent = `SHIFT ${state.shift}`;
      }
    }

    // Top HUD stats
    this.shiftBadge.textContent = `SHIFT ${state.shift}`;
    this.scoreValue.textContent = state.score.toLocaleString();
    this.bestValue.textContent = state.bestScore.toLocaleString();

    if (state.streak >= 2) {
      this.streakBadge.classList.remove('hidden');
      this.streakBadge.textContent = `${state.streak}× STREAK`;
    } else {
      this.streakBadge.classList.add('hidden');
    }

    // Suspicion meter
    const susp = Math.max(0, Math.min(100, state.suspicion));
    this.suspicionFill.style.width = `${susp.toFixed(1)}%`;
    this.suspicionPct.textContent = `${Math.round(susp)}%`;

    let statusText = 'CALM';
    let statusClass = 'calm';
    if (state.recessTimeLeft > 0) {
      statusText = `RECESS ${Math.ceil(state.recessTimeLeft)}s`;
      statusClass = 'recess';
    } else if (susp >= 75) {
      statusText = 'CRITICAL';
      statusClass = 'critical';
    } else if (susp >= 45) {
      statusText = 'TENSE';
      statusClass = 'tense';
    } else if (susp >= 20) {
      statusText = 'GUARDED';
      statusClass = 'guarded';
    }
    this.suspicionStatus.textContent = statusText;
    this.suspicionBarWrap.dataset.level = statusClass;

    // Embassy stamps (0..5)
    this.renderStamps(state.stamps);

    // Emergency Recess button
    const recessReady =
      state.recessCharge >= 100 && state.recessTimeLeft <= 0;
    this.recessBtn.disabled = !recessReady;
    this.recessBtn.classList.toggle('ready', recessReady);
    this.recessBtn.classList.toggle('active-recess', state.recessTimeLeft > 0);
    if (state.recessTimeLeft > 0) {
      this.recessLabel.textContent = `RECESS ${Math.ceil(state.recessTimeLeft)}s`;
    } else if (recessReady) {
      this.recessLabel.textContent = 'RECESS [R]';
    } else {
      this.recessLabel.textContent = `RECESS ${Math.floor(state.recessCharge)}%`;
    }

    // Mute button
    this.muteBtn.textContent = state.muted ? 'MUTED' : 'AUDIO';
    this.muteBtn.classList.toggle('is-muted', state.muted);

    // Dispatch card
    if (state.screen === 'playing' && state.activeDispatch) {
      this.renderDispatchCard(state.activeDispatch, state.selectedMood);
    }

    // Feedback banner
    if (feedback) {
      this.feedbackBannerEl.classList.remove('hidden');
      this.feedbackBannerEl.dataset.kind = feedback.kind;
      this.feedbackTitleEl.textContent = feedback.title;
      this.feedbackDetailEl.textContent = feedback.detail;
    } else {
      this.feedbackBannerEl.classList.add('hidden');
    }
  }

  private renderStamps(stamps: number): void {
    if (this.stampsRow.dataset.count === String(stamps)) return;
    this.stampsRow.dataset.count = String(stamps);
    this.stampsRow.innerHTML = '';
    for (let i = 0; i < 5; i++) {
      const slot = document.createElement('div');
      slot.className = i < stamps ? 'stamp-slot earned' : 'stamp-slot empty';
      if (i < stamps) {
        const img = document.createElement('img');
        img.src = 'assets/sprites/embassy_stamp.png';
        img.alt = 'Embassy Stamp';
        slot.appendChild(img);
      }
      this.stampsRow.appendChild(slot);
    }
    const slowPct = stamps * 12;
    this.stampBonusLabel.textContent =
      stamps > 0 ? `-${slowPct}% RISE` : 'STAMPS';
  }

  private renderDispatchCard(
    active: ActiveDispatch,
    selectedMood: VerbMood,
  ): void {
    const moodMeta = MOOD_BY_ID[selectedMood];
    this.transmitMoodLabel.textContent = moodMeta.label;
    this.transmitBtn.style.setProperty('--mood-color', moodMeta.colorHex);
    this.transmitBtn.style.setProperty('--mood-glow', moodMeta.glowHex);

    const cardKey = `${active.card.id}|${active.repaired}|${active.repairOpen}|${active.resolvedFaultText ?? ''}`;
    if (cardKey === this.lastCardRenderKey) return;
    this.lastCardRenderKey = cardKey;

    const { card, repaired, repairOpen } = active;
    this.dispatchSerialEl.textContent = card.serial;
    this.dispatchOriginEl.textContent = card.origin;

    const needsRepair = Boolean(card.repair && !repaired);
    this.dispatchCardEl.classList.toggle('has-fault', needsRepair);
    this.dispatchCardEl.classList.toggle(
      'is-repaired',
      Boolean(card.repair && repaired),
    );

    if (needsRepair) {
      this.faultRibbonEl.classList.remove('hidden');
      this.faultRibbonEl.dataset.state = 'fault';
      this.faultRibbonEl.textContent = repairOpen
        ? 'SELECT CONSISTENT VERB MOOD BELOW'
        : 'MOOD SHIFT FAULT — CLICK RED CLAUSE TO REPAIR';
    } else if (card.repair && repaired) {
      this.faultRibbonEl.classList.remove('hidden');
      this.faultRibbonEl.dataset.state = 'fixed';
      this.faultRibbonEl.textContent = 'MOOD SHIFT REPAIRED — READY TO ROUTE';
    } else {
      this.faultRibbonEl.classList.add('hidden');
    }

    // Build sentence body
    this.dispatchBodyEl.innerHTML = '';
    if (card.repair) {
      const prefixSpan = document.createElement('span');
      prefixSpan.textContent = card.repair.prefix;
      this.dispatchBodyEl.appendChild(prefixSpan);

      if (!repaired) {
        const faultBtn = document.createElement('button');
        faultBtn.type = 'button';
        faultBtn.className = 'fault-segment';
        faultBtn.textContent = card.repair.faulty;
        faultBtn.title = 'Click to repair broken verb mood shift';
        faultBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onOpenRepair();
        });
        this.dispatchBodyEl.appendChild(faultBtn);
      } else {
        const fixedSpan = document.createElement('span');
        fixedSpan.className = 'repaired-segment';
        fixedSpan.textContent =
          active.resolvedFaultText ??
          card.repair.options[card.repair.correctIndex];
        this.dispatchBodyEl.appendChild(fixedSpan);
      }

      const suffixSpan = document.createElement('span');
      suffixSpan.textContent = card.repair.suffix;
      this.dispatchBodyEl.appendChild(suffixSpan);
    } else {
      this.dispatchBodyEl.textContent = card.cleanText;
    }

    // Repair options drawer
    this.repairDrawerEl.innerHTML = '';
    if (card.repair && !repaired && repairOpen) {
      this.repairDrawerEl.classList.remove('hidden');
      card.repair.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'repair-option-btn';
        btn.textContent = opt;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onApplyRepair(idx);
        });
        this.repairDrawerEl.appendChild(btn);
      });
    } else {
      this.repairDrawerEl.classList.add('hidden');
    }
  }

  pulseCardStamp(kind: 'cleared' | 'rejected'): void {
    this.dispatchCardEl.classList.remove('anim-cleared', 'anim-rejected', 'anim-deal');
    void this.dispatchCardEl.offsetWidth;
    this.dispatchCardEl.classList.add(
      kind === 'cleared' ? 'anim-cleared' : 'anim-rejected',
    );
  }

  pulseCardDeal(): void {
    this.dispatchCardEl.classList.remove('anim-cleared', 'anim-rejected', 'anim-deal');
    void this.dispatchCardEl.offsetWidth;
    this.dispatchCardEl.classList.add('anim-deal');
  }
}
