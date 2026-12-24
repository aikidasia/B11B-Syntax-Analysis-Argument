import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { StudioAudio } from './audio';
import { CHANNELS, CHANNEL_MAP, DRAFTS, TIER_NAMES, getAgencyRank } from './content';
import { StudioWaveRenderer } from './waveRenderer';
import type {
  ChannelId,
  DraftAssignment,
  GameHandle,
  GameStateSnapshot,
  RegisterTier,
  SavedProgress,
  ScreenMode,
} from './types';

const DEFAULT_SAVE: SavedProgress = {
  schemaVersion: 1,
  highRep: 0,
  bestRating: 1.0,
  totalBroadcasts: 0,
  unlockedGrant: false,
};

const MAX_STRIKES = 3;
const SHIFT_GOAL_BROADCASTS = 6;

class ToneTunerGame {
  private readonly audio = new StudioAudio();
  private readonly renderer: StudioWaveRenderer;

  // DOM references
  private readonly appRoot = document.getElementById('app-root') as HTMLDivElement;
  private readonly titleOverlay = document.getElementById('title-overlay') as HTMLDivElement;
  private readonly endOverlay = document.getElementById('end-overlay') as HTMLDivElement;
  private readonly startBtn = document.getElementById('start-btn') as HTMLButtonElement;
  private readonly restartBtn = document.getElementById('restart-btn') as HTMLButtonElement;
  private readonly continueBtn = document.getElementById('continue-btn') as HTMLButtonElement;
  private readonly titleRecordEl = document.getElementById('title-record') as HTMLDivElement;
  private readonly channelsListEl = document.getElementById('channels-list') as HTMLDivElement;
  private readonly draftBodyEl = document.getElementById('draft-body') as HTMLDivElement;
  private readonly topicPillEl = document.getElementById('topic-pill') as HTMLSpanElement;
  private readonly targetPillEl = document.getElementById('target-pill') as HTMLSpanElement;
  private readonly slotProgressEl = document.getElementById('slot-progress') as HTMLDivElement;
  private readonly coachBarEl = document.getElementById('coach-bar') as HTMLDivElement;
  private readonly coachTagEl = document.querySelector('#coach-bar .coach-tag') as HTMLSpanElement;
  private readonly coachTipEl = document.getElementById('coach-tip-text') as HTMLSpanElement;
  private readonly dialSlotIndicatorEl = document.getElementById('dial-slot-indicator') as HTMLSpanElement;
  private readonly dialHintEl = document.getElementById('dial-hint') as HTMLDivElement;
  private readonly sliderRailEl = document.getElementById('slider-rail') as HTMLDivElement;
  private readonly sliderFillEl = document.getElementById('slider-fill') as HTMLDivElement;
  private readonly sliderThumbEl = document.getElementById('slider-thumb') as HTMLDivElement;
  private readonly sliderTargetMarkerEl = document.getElementById('slider-target-marker') as HTMLDivElement;
  private readonly targetFlagEl = document.getElementById('target-flag') as HTMLSpanElement;
  private readonly tierButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.tier-btn'));
  private readonly prevSlotBtn = document.getElementById('prev-slot-btn') as HTMLButtonElement;
  private readonly nextSlotBtn = document.getElementById('next-slot-btn') as HTMLButtonElement;
  private readonly broadcastBtn = document.getElementById('broadcast-btn') as HTMLButtonElement;
  private readonly broadcastBtnLabel = document.getElementById('broadcast-btn-label') as HTMLSpanElement;
  private readonly muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;
  private readonly muteIcon = document.getElementById('mute-icon') as HTMLSpanElement;
  private readonly repValueEl = document.getElementById('rep-value') as HTMLSpanElement;
  private readonly streakValueEl = document.getElementById('streak-value') as HTMLSpanElement;
  private readonly strikesDotsEl = document.getElementById('strikes-dots') as HTMLSpanElement;
  private readonly agencyRankEl = document.getElementById('agency-rank') as HTMLDivElement;
  private readonly waveMonitorEl = document.getElementById('wave-monitor') as HTMLDivElement;
  private readonly waveStatusLabelEl = document.getElementById('wave-status-label') as HTMLSpanElement;
  private readonly consistencyPctEl = document.getElementById('consistency-pct') as HTMLSpanElement;
  private readonly slangBannerEl = document.getElementById('slang-banner') as HTMLDivElement;
  private readonly slangBannerTextEl = document.getElementById('slang-banner-text') as HTMLSpanElement;
  private readonly toastBannerEl = document.getElementById('toast-banner') as HTMLDivElement;

  // End overlay elements
  private readonly endEyebrowEl = document.getElementById('end-eyebrow') as HTMLDivElement;
  private readonly endHeadingEl = document.getElementById('end-heading') as HTMLHeadingElement;
  private readonly endDescEl = document.getElementById('end-desc') as HTMLParagraphElement;
  private readonly endRepEl = document.getElementById('end-rep') as HTMLSpanElement;
  private readonly endRatingEl = document.getElementById('end-rating') as HTMLSpanElement;
  private readonly endBroadcastsEl = document.getElementById('end-broadcasts') as HTMLSpanElement;
  private readonly endStreakEl = document.getElementById('end-streak') as HTMLSpanElement;

  // Game state
  private screen: ScreenMode = 'title';
  private paused = false;
  private endlessMode = false;
  private rep = 0;
  private strikes = 0;
  private streak = 0;
  private bestStreak = 0;
  private broadcastsCompleted = 0;
  private activeChannel: ChannelId = 'chat';
  private currentDraft: DraftAssignment = DRAFTS[0];
  private slotValues: Record<string, RegisterTier> = {};
  private selectedSlotIndex = 0;
  private tuneMovesInDraft = 0;
  private slangShiftActive = false;
  private slangShiftEligible = false;
  private completedDraftIds = new Set<string>();
  private grantUnlocked = false;
  private saved: SavedProgress = structuredClone(DEFAULT_SAVE);

  private toastTimer = 0;
  private coachAlertMessage: string | null = null;
  private coachAlertError = false;
  private draggingSlider = false;
  private lastRafTime = 0;
  private gamepadCooldown = 0;

  constructor() {
    const bgCanvas = document.getElementById('studio-canvas') as HTMLCanvasElement;
    const waveCanvas = document.getElementById('wave-canvas') as HTMLCanvasElement;
    this.renderer = new StudioWaveRenderer(bgCanvas, waveCanvas);

    this.updateDeviceHint();
    this.bindEvents();
    this.loadDraftForChannel('chat', false);
    this.renderAll();
    this.registerWindowHandle();
    void this.initAsync();

    this.lastRafTime = performance.now();
    requestAnimationFrame(this.loop);
  }

  private async initAsync(): Promise<void> {
    await Promise.allSettled([
      document.fonts?.ready,
      this.audio.preload(),
      this.hydrateSave(),
    ]);
    this.renderer.resize();
    this.renderAll();
  }

  private async hydrateSave(): Promise<void> {
    const raw = await loadState<Partial<SavedProgress>>('tone_tuner_progress', DEFAULT_SAVE);
    if (raw && typeof raw === 'object') {
      this.saved = {
        ...DEFAULT_SAVE,
        ...raw,
        highRep: Number.isFinite(raw.highRep) ? Number(raw.highRep) : 0,
        bestRating: Number.isFinite(raw.bestRating) ? Number(raw.bestRating) : 1.0,
        totalBroadcasts: Number.isFinite(raw.totalBroadcasts) ? Number(raw.totalBroadcasts) : 0,
        unlockedGrant: Boolean(raw.unlockedGrant),
      };
    }
    if (this.saved.highRep > 0) {
      this.titleRecordEl.textContent = `STUDIO RECORD: ${this.saved.highRep} REP • ${this.saved.bestRating.toFixed(1)} ★`;
    } else {
      this.titleRecordEl.textContent = 'UNLOCK GRANT PROPOSAL AT 120 STUDIO REP';
    }
    registerAutoSave(() => ({
      tone_tuner_progress: this.buildSaveSnapshot(),
    }), { intervalMs: 12000 });
  }

  private buildSaveSnapshot(): SavedProgress {
    const rank = getAgencyRank(this.rep);
    return {
      schemaVersion: 1,
      highRep: Math.max(this.saved.highRep, this.rep),
      bestRating: Math.max(this.saved.bestRating, rank.stars),
      totalBroadcasts: this.saved.totalBroadcasts,
      unlockedGrant: this.saved.unlockedGrant || this.grantUnlocked,
    };
  }

  private persistProgress(): void {
    this.saved = this.buildSaveSnapshot();
    void saveState('tone_tuner_progress', this.saved);
  }

  private updateDeviceHint(): void {
    const coarse = window.matchMedia?.('(pointer: coarse)')?.matches;
    this.dialHintEl.textContent = coarse
      ? 'Drag slider or tap tier'
      : 'Slide, click, or press 1–3';
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.renderer.resize());

    this.startBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.startNewShift();
    });

    this.restartBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.startNewShift();
    });

    this.continueBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.endlessMode = true;
      this.screen = 'playing';
      this.appRoot.classList.remove('hidden');
      this.endOverlay.classList.add('hidden');
      this.renderer.resize();
      this.loadNextDraft();
      this.renderer.triggerNeonPulse(0.95, '#00E5FF');
      this.audio.playPulse();
      this.renderAll();
    });

    this.muteBtn.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.muteIcon.textContent = muted ? '🔇' : '🔊';
    });

    this.prevSlotBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.selectSlot(this.selectedSlotIndex - 1);
    });

    this.nextSlotBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.selectSlot(this.selectedSlotIndex + 1);
    });

    this.broadcastBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.attemptBroadcast();
    });

    for (const btn of this.tierButtons) {
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        const tier = Number(btn.dataset.tier) as RegisterTier;
        this.setDialTier(tier);
      });
    }

    // Pointer dragging on the 3-Tier Formality Dial Number Line Slider
    const updateFromPointer = (clientX: number) => {
      const rect = this.sliderRailEl.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const tier: RegisterTier = ratio < 0.33 ? 0 : ratio < 0.67 ? 1 : 2;
      this.setDialTier(tier);
    };

    this.sliderRailEl.addEventListener('pointerdown', (e) => {
      this.audio.unlockAndStartBgm();
      this.draggingSlider = true;
      this.sliderRailEl.setPointerCapture?.(e.pointerId);
      updateFromPointer(e.clientX);
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.draggingSlider) return;
      updateFromPointer(e.clientX);
    });

    window.addEventListener('pointerup', () => {
      this.draggingSlider = false;
    });

    // Keyboard controls for crisp desktop play
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.startNewShift();
        }
        return;
      }
      if (this.screen !== 'playing') return;

      if (e.key === '1') {
        this.setDialTier(0);
      } else if (e.key === '2') {
        this.setDialTier(1);
      } else if (e.key === '3') {
        this.setDialTier(2);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const cur = this.getSelectedTier();
        if (cur > 0) this.setDialTier((cur - 1) as RegisterTier);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const cur = this.getSelectedTier();
        if (cur < 2) this.setDialTier((cur + 1) as RegisterTier);
      } else if (e.key === 'ArrowUp' || e.key === 'Tab') {
        e.preventDefault();
        this.selectSlot(this.selectedSlotIndex + (e.shiftKey ? -1 : 1));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.selectSlot(this.selectedSlotIndex + 1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.attemptBroadcast();
      }
    });
  }

  public startNewShift(): void {
    this.screen = 'playing';
    this.endlessMode = false;
    this.rep = 0;
    this.strikes = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.broadcastsCompleted = 0;
    this.grantUnlocked = false;
    this.completedDraftIds.clear();

    this.titleOverlay.classList.add('hidden');
    this.endOverlay.classList.add('hidden');
    this.appRoot.classList.remove('hidden');
    this.coachAlertMessage = null;
    this.toastTimer = 0;
    this.renderer.resize();

    this.loadDraftForChannel('chat', false);
    this.renderer.triggerNeonPulse(1.0, '#00E5FF');
    this.audio.playPulse();
    this.renderAll();
  }

  public selectChannel(channelId: ChannelId): void {
    if (this.screen !== 'playing') return;
    const cfg = CHANNEL_MAP[channelId];
    if (cfg.unlockRep > 0 && !this.grantUnlocked) {
      this.audio.playClash();
      this.showToast(`Earn ${cfg.unlockRep} Studio Rep to unlock ${cfg.shortTitle}!`, true);
      return;
    }
    if (channelId === this.activeChannel) return;
    this.audio.playSelect();
    this.loadDraftForChannel(channelId, this.broadcastsCompleted >= 1);
    this.renderer.triggerNeonPulse(0.65, '#00E5FF');
    this.renderAll();
  }

  private loadDraftForChannel(channelId: ChannelId, allowSlangShift: boolean): void {
    this.activeChannel = channelId;
    const pool = DRAFTS.filter((d) => d.channelId === channelId);
    const unseen = pool.filter((d) => !this.completedDraftIds.has(d.id));
    const chosen = unseen.length > 0 ? unseen[0] : pool[this.broadcastsCompleted % pool.length];

    this.currentDraft = chosen;
    this.slotValues = {};
    for (const slot of chosen.slots) {
      this.slotValues[slot.id] = slot.initialTier;
    }
    this.selectedSlotIndex = 0;
    this.tuneMovesInDraft = 0;
    this.slangShiftActive = false;
    // Trigger Slang Shifts on Broadcast #2, #4, #6, and every 2nd broadcast in endless mode
    this.slangShiftEligible = allowSlangShift && (this.broadcastsCompleted % 2 === 1 || channelId === 'grant');
  }

  private loadNextDraft(): void {
    const available: ChannelId[] = this.grantUnlocked
      ? ['chat', 'newsletter', 'grant']
      : ['chat', 'newsletter'];
    const currentIdx = available.indexOf(this.activeChannel);
    const nextChannel = available[(currentIdx + 1) % available.length];
    this.loadDraftForChannel(nextChannel, true);
  }

  public getTargetTierForSlot(slotId: string): RegisterTier {
    const baseTarget = CHANNEL_MAP[this.activeChannel].targetRegister;
    if (!this.slangShiftActive) return baseTarget;

    const shift = this.currentDraft.slangShift;
    if (shift.kind === 'channel_shift') {
      return shift.newTargetTier;
    }
    if (shift.kind === 'slot_shift' && shift.affectedSlotId === slotId) {
      return shift.newTargetTier;
    }
    return baseTarget;
  }

  public getActiveChannelTarget(): RegisterTier {
    const baseTarget = CHANNEL_MAP[this.activeChannel].targetRegister;
    if (this.slangShiftActive && this.currentDraft.slangShift.kind === 'channel_shift') {
      return this.currentDraft.slangShift.newTargetTier;
    }
    return baseTarget;
  }

  private getSelectedSlot() {
    return this.currentDraft.slots[this.selectedSlotIndex] ?? this.currentDraft.slots[0];
  }

  private getSelectedTier(): RegisterTier {
    const slot = this.getSelectedSlot();
    return this.slotValues[slot.id] ?? 1;
  }

  public selectSlot(index: number): void {
    if (this.screen !== 'playing') return;
    const count = this.currentDraft.slots.length;
    if (count === 0) return;
    this.selectedSlotIndex = ((index % count) + count) % count;
    this.audio.playSelect();
    this.renderAll();
  }

  public setDialTier(tier: RegisterTier): void {
    if (this.screen !== 'playing') return;
    const slot = this.getSelectedSlot();
    if (!slot) return;
    const prev = this.slotValues[slot.id];
    if (prev === tier) return;

    this.slotValues[slot.id] = tier;
    this.tuneMovesInDraft += 1;
    this.audio.playDial(tier);

    const target = this.getTargetTierForSlot(slot.id);
    if (tier === target) {
      this.audio.playLock();
      this.renderer.triggerNeonPulse(0.7, '#00E5FF');
      navigator.vibrate?.(12);
    }

    // Check if mid-run Slang Shift should fire now
    if (
      this.slangShiftEligible &&
      !this.slangShiftActive &&
      this.tuneMovesInDraft >= this.currentDraft.slangShift.triggerAfterTunes
    ) {
      this.triggerSlangShiftNow();
    }

    this.renderAll();
  }

  public triggerSlangShiftNow(): void {
    if (this.slangShiftActive) return;
    this.slangShiftActive = true;
    this.audio.playSlangShift();
    this.renderer.triggerNeonPulse(1.15, '#00E5FF');
    navigator.vibrate?.([18, 40, 24]);

    // If a specific slot shifted, select it so the player immediately sees the change
    const shift = this.currentDraft.slangShift;
    if (shift.kind === 'slot_shift' && shift.affectedSlotId) {
      const idx = this.currentDraft.slots.findIndex((s) => s.id === shift.affectedSlotId);
      if (idx >= 0) this.selectedSlotIndex = idx;
    }

    this.showToast(`⚡ SLANG SHIFT: ${shift.headline}`, false);
    this.renderAll();
  }

  private getConsistency(): { tuned: number; total: number; ratio: number } {
    const slots = this.currentDraft.slots;
    let tuned = 0;
    for (const s of slots) {
      if (this.slotValues[s.id] === this.getTargetTierForSlot(s.id)) {
        tuned += 1;
      }
    }
    const total = Math.max(1, slots.length);
    return { tuned, total, ratio: tuned / total };
  }

  public attemptBroadcast(): boolean {
    if (this.screen !== 'playing') return false;
    const { tuned, total } = this.getConsistency();

    if (tuned < total) {
      this.strikes += 1;
      this.streak = 0;
      this.audio.playClash();
      this.renderer.triggerNeonPulse(0.8, '#FF5C77');
      navigator.vibrate?.(30);

      // Focus the first clashing slot
      const badIdx = this.currentDraft.slots.findIndex(
        (s) => this.slotValues[s.id] !== this.getTargetTierForSlot(s.id),
      );
      if (badIdx >= 0) this.selectedSlotIndex = badIdx;

      if (this.strikes >= MAX_STRIKES) {
        this.finishShift(false);
        return false;
      }

      const remaining = total - tuned;
      this.showToast(
        `${remaining} phrase${remaining > 1 ? 's' : ''} still clash! Check the Coach Tip.`,
        true,
      );
      this.renderAll();
      return false;
    }

    // Successful Broadcast!
    this.completedDraftIds.add(this.currentDraft.id);
    this.broadcastsCompleted += 1;
    this.streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);

    const baseRep = this.activeChannel === 'grant' ? 85 : this.activeChannel === 'newsletter' ? 70 : 60;
    const streakBonus = Math.min(45, (this.streak - 1) * 15);
    const shiftBonus = this.slangShiftActive ? 25 : 0;
    const earned = baseRep + streakBonus + shiftBonus;
    this.rep += earned;
    this.saved.totalBroadcasts += 1;

    let unlockedNow = false;
    if (!this.grantUnlocked && this.rep >= CHANNEL_MAP.grant.unlockRep) {
      this.grantUnlocked = true;
      unlockedNow = true;
    }

    this.audio.playPublish();
    if (unlockedNow) {
      setTimeout(() => this.audio.playUnlock(), 220);
    }
    this.renderer.triggerNeonPulse(1.2, '#00E5FF');
    navigator.vibrate?.([15, 30, 20]);
    this.persistProgress();

    if (unlockedNow) {
      this.showToast(`ON AIR! +${earned} REP • GRANT PROPOSAL UNLOCKED!`, false);
    } else if (shiftBonus > 0) {
      this.showToast(`ON AIR! +${earned} REP (Includes +${shiftBonus} Slang Shift Bonus!)`, false);
    } else {
      this.showToast(`ON AIR! +${earned} STUDIO REP`, false);
    }

    if (!this.endlessMode && this.broadcastsCompleted >= SHIFT_GOAL_BROADCASTS) {
      this.finishShift(true);
      return true;
    }

    this.loadNextDraft();
    this.renderAll();
    return true;
  }

  private finishShift(victory: boolean): void {
    this.screen = 'gameover';
    this.persistProgress();

    const rank = getAgencyRank(this.rep);
    this.endEyebrowEl.textContent = victory ? 'PRIME SHIFT COMPLETE' : 'SIGNAL LOST • 3 STRIKES';
    this.endHeadingEl.textContent = victory ? 'STUDIO ON AIR!' : 'BROADCAST HALTED';
    this.endDescEl.textContent = victory
      ? `Outstanding coaching! You tuned ${this.broadcastsCompleted} multi-channel drafts and elevated the agency to ${rank.label}.`
      : `Too many register clashes slipped through on air. Review each channel's target tone and launch a fresh shift!`;

    this.endRepEl.textContent = String(this.rep);
    this.endRatingEl.textContent = `${rank.stars.toFixed(1)} ★`;
    this.endBroadcastsEl.textContent = String(this.broadcastsCompleted);
    this.endStreakEl.textContent = String(this.bestStreak);

    if (victory) {
      this.continueBtn.classList.remove('hidden');
    } else {
      this.continueBtn.classList.add('hidden');
    }

    this.appRoot.classList.add('hidden');
    this.endOverlay.classList.remove('hidden');
    this.renderAll();
  }

  private showToast(message: string, isError: boolean): void {
    this.coachAlertMessage = message;
    this.coachAlertError = isError;
    this.toastTimer = 2.6;
    this.toastBannerEl.classList.add('hidden');
  }

  private renderAll(): void {
    const { tuned, total, ratio } = this.getConsistency();
    const rank = getAgencyRank(this.rep);
    const selectedSlot = this.getSelectedSlot();
    const selectedTier = this.getSelectedTier();
    const slotTargetTier = this.getTargetTierForSlot(selectedSlot.id);
    const channelTargetTier = this.getActiveChannelTarget();

    // Update Wave Renderer state
    this.renderer.setState(ratio, this.slangShiftActive);

    // Top HUD
    this.repValueEl.textContent = String(this.rep);
    this.streakValueEl.textContent = String(this.streak);
    this.agencyRankEl.textContent = `${rank.label} • ${rank.stars.toFixed(1)} ★`;

    const livesLeft = Math.max(0, MAX_STRIKES - this.strikes);
    this.strikesDotsEl.textContent = '●'.repeat(livesLeft) + '○'.repeat(this.strikes);
    this.strikesDotsEl.style.color = livesLeft <= 1 ? '#ff5c77' : livesLeft === 2 ? '#ffb300' : '#2ef2b8';

    // Tone-Wave Monitor HUD
    const pct = Math.round(ratio * 100);
    this.consistencyPctEl.textContent = `${pct}%`;
    this.waveMonitorEl.classList.toggle('locked', ratio >= 1);
    this.waveMonitorEl.classList.toggle('shifted', this.slangShiftActive && ratio < 1);
    this.waveStatusLabelEl.textContent = ratio >= 1
      ? 'SIGNAL LOCKED • READY TO BROADCAST'
      : this.slangShiftActive
        ? 'SLANG SHIFT ACTIVE • RE-TUNING'
        : 'TONE-WAVE MONITOR • SCANNING';

    if (this.slangShiftActive) {
      this.slangBannerEl.classList.remove('hidden');
      const shift = this.currentDraft.slangShift;
      const scope = shift.kind === 'channel_shift' ? 'ALL SLOTS' : '⚡ SLOT';
      this.slangBannerTextEl.textContent = `${shift.headline} (${scope} → ${TIER_NAMES[shift.newTargetTier]})`;
    } else {
      this.slangBannerEl.classList.add('hidden');
    }

    // Channels Rail
    this.channelsListEl.innerHTML = '';
    for (const ch of CHANNELS) {
      const isLocked = ch.unlockRep > 0 && !this.grantUnlocked;
      const isActive = ch.id === this.activeChannel;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `channel-card${isActive ? ' active' : ''}${isLocked ? ' locked' : ''}`;
      card.dataset.channel = ch.id;

      const effectiveTier = isActive ? channelTargetTier : ch.targetRegister;
      const tierLabel = isLocked
        ? `🔒 ${this.rep}/${ch.unlockRep} REP`
        : `${TIER_NAMES[effectiveTier]}${isActive && this.slangShiftActive && this.currentDraft.slangShift.kind === 'channel_shift' ? ' ⚡' : ''}`;

      const unlockPct = isLocked ? Math.min(100, Math.round((this.rep / ch.unlockRep) * 100)) : 100;

      card.innerHTML = `
        <img class="channel-icon" src="${ch.icon}" alt="" width="48" height="48">
        <div class="channel-info">
          <div class="channel-name">${ch.shortTitle}</div>
          <div class="channel-audience">${ch.audience}</div>
          <span class="channel-tier-tag tier-tag-${effectiveTier}">${tierLabel}</span>
          ${isLocked ? `<div class="unlock-bar"><div class="unlock-bar-fill" style="width:${unlockPct}%"></div></div>` : ''}
        </div>
      `;
      card.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.selectChannel(ch.id);
      });
      this.channelsListEl.appendChild(card);
    }

    // Draft Header
    this.topicPillEl.textContent = this.currentDraft.topic.toUpperCase();
    this.targetPillEl.textContent = `TARGET: ${TIER_NAMES[channelTargetTier]}${
      this.slangShiftActive && this.currentDraft.slangShift.kind === 'channel_shift' ? ' ⚡ SHIFTED' : ''
    }`;
    this.targetPillEl.className = `target-pill tier-${channelTargetTier}${
      this.slangShiftActive ? ' shifted-pulse' : ''
    }`;
    this.slotProgressEl.textContent = `${tuned} / ${total} TUNED`;

    // Draft Body with clickable inline Tone-Breaker slots
    this.draftBodyEl.innerHTML = '';
    for (const seg of this.currentDraft.segments) {
      if (typeof seg === 'string') {
        this.draftBodyEl.appendChild(document.createTextNode(seg));
      } else {
        const slotIdx = this.currentDraft.slots.findIndex((s) => s.id === seg.slotId);
        const slot = this.currentDraft.slots[slotIdx];
        const val = this.slotValues[slot.id];
        const target = this.getTargetTierForSlot(slot.id);
        const isTuned = val === target;
        const isSelected = slotIdx === this.selectedSlotIndex;
        const isShiftedSlot =
          this.slangShiftActive &&
          this.currentDraft.slangShift.kind === 'slot_shift' &&
          this.currentDraft.slangShift.affectedSlotId === slot.id;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `phrase-slot${isTuned ? ' tuned' : ''}${isSelected ? ' selected' : ''}${isShiftedSlot ? ' shifted-slot' : ''}`;
        btn.dataset.slotIndex = String(slotIdx);

        const badgeText = isShiftedSlot
          ? `⚡ ${TIER_NAMES[target]}`
          : isTuned
            ? '✓'
            : `${slotIdx + 1}`;
        btn.innerHTML = `<span>${slot.options[val]}</span><span class="slot-badge">${badgeText}</span>`;
        btn.addEventListener('click', () => {
          this.audio.unlockAndStartBgm();
          this.selectSlot(slotIdx);
        });
        this.draftBodyEl.appendChild(btn);
      }
    }

    // Coach Tip Bar (doubles as non-overlapping status/alert bar)
    const reason = selectedSlot.clashReasons[selectedTier];
    const targetName = TIER_NAMES[slotTargetTier];
    if (this.coachAlertMessage) {
      this.coachTagEl.textContent = this.coachAlertError ? 'SIGNAL CLASH' : 'STUDIO ALERT';
      this.coachTipEl.textContent = this.coachAlertMessage;
      this.coachBarEl.classList.toggle('alert-error', this.coachAlertError);
      this.coachBarEl.classList.toggle('alert-cyan', !this.coachAlertError);
    } else {
      this.coachTagEl.textContent = 'COACH TIP';
      this.coachBarEl.classList.remove('alert-error', 'alert-cyan');
      if (selectedTier === slotTargetTier) {
        this.coachTipEl.textContent = `✓ Locked to ${targetName}! ${reason}`;
      } else {
        this.coachTipEl.textContent = `${reason} Dial this slot to ${targetName}.`;
      }
    }

    // 3-Tier Formality Dial Slider
    const isShiftedSelected =
      this.slangShiftActive &&
      this.currentDraft.slangShift.kind === 'slot_shift' &&
      this.currentDraft.slangShift.affectedSlotId === selectedSlot.id;

    this.dialSlotIndicatorEl.textContent = `PHRASE ${this.selectedSlotIndex + 1} OF ${total}${isShiftedSelected ? ' • ⚡ SHIFTED' : ''}`;

    const thumbPct = selectedTier === 0 ? 0 : selectedTier === 1 ? 50 : 100;
    const targetPct = slotTargetTier === 0 ? 0 : slotTargetTier === 1 ? 50 : 100;
    this.sliderThumbEl.style.left = `${thumbPct}%`;
    this.sliderThumbEl.setAttribute('aria-valuenow', String(selectedTier));
    this.sliderFillEl.style.width = `${Math.max(8, thumbPct)}%`;
    this.sliderTargetMarkerEl.style.left = `${targetPct}%`;
    this.targetFlagEl.textContent = isShiftedSelected ? '⚡ TARGET' : 'TARGET';

    for (const btn of this.tierButtons) {
      const t = Number(btn.dataset.tier) as RegisterTier;
      btn.classList.toggle('selected', t === selectedTier);
      btn.classList.toggle('is-target', t === slotTargetTier);
    }

    // Broadcast Button
    const ready = ratio >= 1;
    this.broadcastBtn.classList.toggle('ready', ready);
    this.broadcastBtnLabel.textContent = ready ? 'BROADCAST ON AIR' : `BROADCAST (${tuned}/${total} TUNED)`;
  }

  private pollGamepad(dt: number): void {
    if (this.gamepadCooldown > 0) {
      this.gamepadCooldown -= dt;
      return;
    }
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    for (const pad of pads) {
      if (!pad) continue;
      if (this.screen === 'title' && pad.buttons[0]?.pressed) {
        this.audio.unlockAndStartBgm();
        this.startNewShift();
        this.gamepadCooldown = 0.35;
        return;
      }
      if (this.screen !== 'playing') continue;
      const axX = pad.axes[0] ?? 0;
      if (pad.buttons[14]?.pressed || axX < -0.6) {
        const cur = this.getSelectedTier();
        if (cur > 0) this.setDialTier((cur - 1) as RegisterTier);
        this.gamepadCooldown = 0.22;
      } else if (pad.buttons[15]?.pressed || axX > 0.6) {
        const cur = this.getSelectedTier();
        if (cur < 2) this.setDialTier((cur + 1) as RegisterTier);
        this.gamepadCooldown = 0.22;
      } else if (pad.buttons[4]?.pressed || pad.buttons[12]?.pressed) {
        this.selectSlot(this.selectedSlotIndex - 1);
        this.gamepadCooldown = 0.22;
      } else if (pad.buttons[5]?.pressed || pad.buttons[13]?.pressed) {
        this.selectSlot(this.selectedSlotIndex + 1);
        this.gamepadCooldown = 0.22;
      } else if (pad.buttons[0]?.pressed) {
        this.attemptBroadcast();
        this.gamepadCooldown = 0.35;
      }
    }
  }

  public step(dt: number): void {
    if (this.paused) return;
    this.renderer.update(dt);
    this.pollGamepad(dt);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.coachAlertMessage = null;
        this.renderAll();
      }
    }
  }

  private readonly loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastRafTime) / 1000));
    this.lastRafTime = now;
    this.step(dt);
    this.renderer.render();
    requestAnimationFrame(this.loop);
  };

  private getStateSnapshot(): GameStateSnapshot {
    const { ratio } = this.getConsistency();
    const slot = this.getSelectedSlot();
    const rank = getAgencyRank(this.rep);
    return {
      screen: this.screen,
      score: this.rep,
      rep: this.rep,
      lives: Math.max(0, MAX_STRIKES - this.strikes),
      strikes: this.strikes,
      streak: this.streak,
      bestStreak: this.bestStreak,
      broadcastsCompleted: this.broadcastsCompleted,
      agencyRating: rank.stars,
      activeChannel: this.activeChannel,
      targetRegister: this.getActiveChannelTarget(),
      consistency: Math.round(ratio * 100),
      selectedSlotIndex: this.selectedSlotIndex,
      slangShiftActive: this.slangShiftActive,
      grantUnlocked: this.grantUnlocked,
      draftId: this.currentDraft.id,
      player: {
        selectedSlotId: slot.id,
        selectedTier: this.getSelectedTier(),
      },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state() {
        return self.getStateSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
        self.renderer.render();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      start() {
        self.startNewShift();
      },
      selectChannel(channelId: ChannelId) {
        self.selectChannel(channelId);
      },
      selectSlot(index: number) {
        self.selectSlot(index);
      },
      setDialTier(tier: RegisterTier) {
        self.setDialTier(tier);
      },
      broadcast() {
        return self.attemptBroadcast();
      },
      triggerSlangShiftNow() {
        self.triggerSlangShiftNow();
      },
    };
    window.game = handle;
  }
}

new ToneTunerGame();
