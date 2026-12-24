import { BADGE_DEFS, EDITORIAL_TIERS } from './data/contracts';
import { LabAudio } from './audio';
import { DeskCanvas } from './deskCanvas';
import { PrivacyShutter } from './shutter';
import { bindLabAutoSave, DEFAULT_SAVE, loadLabSave, persistLabSave } from './storage';
import { ChoiceOption, EditorialContract, EditorialTier, SaveData, ScreenState } from './types';

class PronounShutterLabGame {
  private audio = new LabAudio();
  private deskCanvas: DeskCanvas;
  private shutter: PrivacyShutter;

  private save: SaveData = {
    ...DEFAULT_SAVE,
    unlockedTiers: [...DEFAULT_SAVE.unlockedTiers],
    earnedBadges: [],
  };

  private screen: ScreenState = 'title';
  private selectedTierIndex = 0;
  private contractIndex = 0;
  private lives = 3;
  private score = 0;
  private streak = 0;
  private bestStreakInTier = 0;
  private attemptsInTier = 0;
  private correctInTier = 0;
  private solvedCurrent = false;
  private usedShutterOnCurrent = false;
  private paused = false;
  private advanceTimer: number | null = null;
  private newlyEarnedBadges: string[] = [];

  // DOM refs
  private hudBar = document.getElementById('hud-bar') as HTMLElement;
  private hudTierLabel = document.getElementById('hud-tier-label') as HTMLElement;
  private hudContractCount = document.getElementById('hud-contract-count') as HTMLElement;
  private hudSeals = document.getElementById('hud-seals') as HTMLElement;
  private hudStreak = document.getElementById('hud-streak') as HTMLElement;
  private hudScore = document.getElementById('hud-score') as HTMLElement;
  private hudBadgeCount = document.getElementById('hud-badge-count') as HTMLElement;
  private muteIcon = document.getElementById('mute-icon') as HTMLElement;

  private titleScreen = document.getElementById('title-screen') as HTMLElement;
  private titleTierCards = document.getElementById('title-tier-cards') as HTMLElement;
  private titleControlsHint = document.getElementById('title-controls-hint') as HTMLElement;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;

  private contractArea = document.getElementById('contract-area') as HTMLElement;
  private contractCard = document.getElementById('contract-card') as HTMLElement;
  private contractIdEl = document.getElementById('contract-id') as HTMLElement;
  private contractTagEl = document.getElementById('contract-tag') as HTMLElement;
  private contractPromptEl = document.getElementById('contract-prompt') as HTMLElement;
  private sentenceStage = document.getElementById('sentence-stage') as HTMLElement;
  private sentenceLine = document.getElementById('sentence-line') as HTMLElement;
  private shutterAssembly = document.getElementById('shutter-assembly') as HTMLElement;
  private shutterHandleCaption = document.getElementById('shutter-handle-caption') as HTMLElement;
  private shutterStatusPill = document.getElementById('shutter-status-pill') as HTMLElement;
  private shutterStatusText = document.getElementById('shutter-status-text') as HTMLElement;
  private audioCheckBar = document.getElementById('audio-check-bar') as HTMLElement;
  private audioCheckLabel = document.getElementById('audio-check-label') as HTMLElement;
  private audioCheckText = document.getElementById('audio-check-text') as HTMLElement;
  private btnToggleShutter = document.getElementById('btn-toggle-shutter') as HTMLButtonElement;
  private choiceTray = document.getElementById('choice-tray') as HTMLElement;
  private feedbackBar = document.getElementById('feedback-bar') as HTMLElement;
  private approvedStamp = document.getElementById('approved-stamp') as HTMLImageElement;

  private summaryModal = document.getElementById('summary-modal') as HTMLElement;
  private summaryKicker = document.getElementById('summary-kicker') as HTMLElement;
  private summaryTitle = document.getElementById('summary-title') as HTMLElement;
  private summaryBadgeShowcase = document.getElementById('summary-badge-showcase') as HTMLElement;
  private summaryBadgeImg = document.getElementById('summary-badge-img') as HTMLImageElement;
  private summaryBadgeName = document.getElementById('summary-badge-name') as HTMLElement;
  private summaryBadgeDesc = document.getElementById('summary-badge-desc') as HTMLElement;
  private summaryScore = document.getElementById('summary-score') as HTMLElement;
  private summaryAccuracy = document.getElementById('summary-accuracy') as HTMLElement;
  private summaryStreak = document.getElementById('summary-streak') as HTMLElement;
  private summaryExtraBadges = document.getElementById('summary-extra-badges') as HTMLElement;
  private btnSummaryPrimary = document.getElementById('btn-summary-primary') as HTMLButtonElement;
  private btnSummaryReplay = document.getElementById('btn-summary-replay') as HTMLButtonElement;
  private btnSummaryMenu = document.getElementById('btn-summary-menu') as HTMLButtonElement;

  private drawerModal = document.getElementById('drawer-modal') as HTMLElement;
  private drawerTitle = document.getElementById('drawer-title') as HTMLElement;
  private drawerContent = document.getElementById('drawer-content') as HTMLElement;

  // Gamepad edge-trigger state
  private prevGpButtons: boolean[] = [];
  private lastRafTime = 0;

  constructor() {
    const canvas = document.getElementById('desk-canvas') as HTMLCanvasElement;
    this.deskCanvas = new DeskCanvas(canvas);
    this.shutter = new PrivacyShutter(
      this.sentenceStage,
      this.shutterAssembly,
      this.shutterHandleCaption,
      {
        onSlideStart: () => {
          this.audio.unlockAndStartBgm();
          this.audio.play('shutter_slide', { volume: 0.55 });
        },
        onLockChange: (locked) => this.handleShutterLockChange(locked),
      },
    );

    this.bindUI();
    this.updateDeviceCopy();
    this.exposeWindowHandle();
    void this.initAsync();
    this.startLoop();
  }

  private async initAsync(): Promise<void> {
    await Promise.all([
      this.audio.preload(),
      loadLabSave().then((s) => {
        this.save = s;
      }),
      document.fonts?.ready?.catch(() => undefined) ?? Promise.resolve(),
    ]);

    bindLabAutoSave(() => this.save);
    this.renderTitleTiers();
    this.updateHud();
    this.updateMuteLabel();
  }

  private updateDeviceCopy(): void {
    const coarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
    if (coarse) {
      this.titleControlsHint.textContent =
        'Drag or tap the brass shutter • Tap your editorial decision • Audio unlocks on start';
    }
  }

  private bindUI(): void {
    this.btnStart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('ui_click');
      this.startTier(this.selectedTierIndex);
    });

    this.btnToggleShutter.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('shutter_slide', { volume: 0.5 });
      this.shutter.setLocked(!this.shutter.isLocked(), true);
    });

    document.getElementById('btn-mute')?.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteLabel();
    });

    document.getElementById('btn-tier-menu')?.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('ui_click');
      this.openDrawer('tiers');
    });

    document.getElementById('btn-badges')?.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('ui_click');
      this.openDrawer('badges');
    });

    document.getElementById('btn-drawer-close')?.addEventListener('click', () => {
      this.audio.play('ui_click');
      this.drawerModal.classList.add('hidden');
    });

    this.btnSummaryPrimary.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('ui_click');
      if (this.screen === 'gameover') {
        this.startTier(this.selectedTierIndex);
      } else {
        const nextTier = Math.min(EDITORIAL_TIERS.length - 1, this.selectedTierIndex + 1);
        this.startTier(nextTier);
      }
    });

    this.btnSummaryReplay.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('ui_click');
      this.startTier(this.selectedTierIndex);
    });

    this.btnSummaryMenu.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('ui_click');
      this.showTitle();
    });

    window.addEventListener('resize', () => {
      this.deskCanvas.resize();
      if (this.screen === 'playing') {
        this.shutter.measureAndPlace(false);
      }
    });

    window.addEventListener('keydown', (e: KeyboardEvent) => {
      if (!this.drawerModal.classList.contains('hidden')) {
        if (e.key === 'Escape') {
          this.drawerModal.classList.add('hidden');
        }
        return;
      }

      if (this.screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.audio.play('ui_click');
          this.startTier(this.selectedTierIndex);
        }
        return;
      }

      if (this.screen === 'summary' || this.screen === 'gameover') {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.btnSummaryPrimary.click();
        }
        return;
      }

      if (this.screen === 'playing') {
        if (e.key === ' ' || e.key.toLowerCase() === 's') {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.audio.play('shutter_slide', { volume: 0.5 });
          this.shutter.setLocked(!this.shutter.isLocked(), true);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.shutter.setLocked(true, true);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.shutter.setLocked(false, true);
        } else if (e.key === '1' || e.key === '2' || e.key === '3') {
          const idx = Number(e.key) - 1;
          this.audio.unlockAndStartBgm();
          this.selectOption(idx);
        } else if (e.key.toLowerCase() === 'm') {
          this.audio.toggleMute();
          this.updateMuteLabel();
        }
      }
    });
  }

  private renderTitleTiers(): void {
    this.titleTierCards.innerHTML = '';
    EDITORIAL_TIERS.forEach((tier, idx) => {
      const unlocked = this.save.unlockedTiers.includes(idx);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tier-chip${unlocked ? '' : ' locked'}${idx === this.selectedTierIndex ? ' selected' : ''}`;
      btn.disabled = !unlocked;
      btn.innerHTML = `
        <img class="tier-chip-img" src="${tier.badgeImage}" alt="${tier.badgeName}" />
        <div class="tier-chip-meta">
          <div class="tier-chip-num">${unlocked ? `TIER ${idx + 1}` : 'LOCKED'}</div>
          <div class="tier-chip-name">${tier.name}</div>
        </div>
      `;
      btn.addEventListener('click', () => {
        if (!unlocked) return;
        this.audio.unlockAndStartBgm();
        this.audio.play('ui_click');
        this.selectedTierIndex = idx;
        this.renderTitleTiers();
      });
      this.titleTierCards.appendChild(btn);
    });
  }

  private showTitle(): void {
    this.clearAdvanceTimer();
    this.screen = 'title';
    this.hudBar.classList.add('hidden');
    this.contractArea.classList.add('hidden');
    this.summaryModal.classList.add('hidden');
    this.drawerModal.classList.add('hidden');
    this.titleScreen.classList.remove('hidden');
    this.renderTitleTiers();
    this.syncWindowState();
  }

  startTier(tierIndex = 0): void {
    this.clearAdvanceTimer();
    const clamped = Math.max(0, Math.min(EDITORIAL_TIERS.length - 1, tierIndex));
    this.selectedTierIndex = clamped;
    this.contractIndex = 0;
    this.lives = 3;
    this.score = 0;
    this.streak = 0;
    this.bestStreakInTier = 0;
    this.attemptsInTier = 0;
    this.correctInTier = 0;
    this.newlyEarnedBadges = [];
    this.screen = 'playing';

    this.titleScreen.classList.add('hidden');
    this.summaryModal.classList.add('hidden');
    this.drawerModal.classList.add('hidden');
    this.hudBar.classList.remove('hidden');
    this.contractArea.classList.remove('hidden');

    this.loadCurrentContract(false);
    this.updateHud();
    this.syncWindowState();
  }

  private getCurrentTier(): EditorialTier {
    return EDITORIAL_TIERS[this.selectedTierIndex] ?? EDITORIAL_TIERS[0];
  }

  private getCurrentContract(): EditorialContract {
    const tier = this.getCurrentTier();
    return tier.contracts[this.contractIndex] ?? tier.contracts[0];
  }

  private loadCurrentContract(animatePaper: boolean): void {
    this.clearAdvanceTimer();
    this.solvedCurrent = false;
    this.usedShutterOnCurrent = false;

    const contract = this.getCurrentContract();
    this.contractIdEl.textContent = contract.code;
    this.contractTagEl.textContent = contract.tag;
    this.contractPromptEl.textContent = contract.prompt;

    this.approvedStamp.classList.add('hidden');
    this.approvedStamp.classList.remove('stamp-slam');

    this.feedbackBar.textContent = '';
    this.feedbackBar.className = 'feedback-bar';

    this.renderSentence(contract);
    this.renderChoices(contract);
    this.updateAudioCheckBar(false);

    if (animatePaper) {
      this.contractCard.classList.add('slide-in-prep');
      void this.contractCard.offsetWidth;
      this.contractCard.classList.remove('slide-in-prep');
      this.audio.play('paper_slide', { volume: 0.72 });
    }

    // Measure shutter alignment after layout settles
    requestAnimationFrame(() => {
      const target = this.sentenceLine.querySelector('[data-shutter-target]') as HTMLElement | null;
      this.shutter.attachTarget(target);
      this.shutter.setLocked(false, false);
      this.updateShutterVisualState(false);
    });

    this.updateHud();
    this.syncWindowState();
  }

  private renderSentence(contract: EditorialContract): void {
    this.sentenceLine.innerHTML = '';

    if (contract.beforeShutter) {
      this.sentenceLine.appendChild(document.createTextNode(contract.beforeShutter));
    }

    if (contract.shutterCoversSlot) {
      // Tier 3 Removal Test: shutter covers the -self pronoun slot itself
      const slot = document.createElement('span');
      slot.className = 'pronoun-slot reflexive-target shutter-target';
      slot.setAttribute('data-shutter-target', 'true');
      slot.setAttribute('data-pronoun-slot', 'true');
      slot.textContent = contract.slotDisplay;
      this.sentenceLine.appendChild(slot);
    } else {
      const targetSpan = document.createElement('span');
      targetSpan.className = 'shutter-target';
      targetSpan.setAttribute('data-shutter-target', 'true');
      targetSpan.textContent = contract.shutterPhrase;
      this.sentenceLine.appendChild(targetSpan);

      if (contract.betweenText) {
        this.sentenceLine.appendChild(document.createTextNode(contract.betweenText));
      }

      const slot = document.createElement('span');
      slot.className = `pronoun-slot${contract.kind === 'reflexive-check' ? ' reflexive-target' : ''}`;
      slot.setAttribute('data-pronoun-slot', 'true');

      if (contract.inlineOptions) {
        const [optA, optB] = contract.inlineOptions;
        slot.innerHTML = `<span class="inline-opt" data-opt="${optA}">${optA}</span><span class="inline-slash">/</span><span class="inline-opt" data-opt="${optB}">${optB}</span>`;
      } else {
        slot.innerHTML = `<span class="inline-opt" data-opt="${contract.slotDisplay}">${contract.slotDisplay}</span>`;
      }
      this.sentenceLine.appendChild(slot);
    }

    if (contract.afterSlot) {
      this.sentenceLine.appendChild(document.createTextNode(contract.afterSlot));
    }
  }

  private renderChoices(contract: EditorialContract): void {
    this.choiceTray.innerHTML = '';
    contract.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.dataset.optionIndex = String(idx);
      btn.innerHTML = `
        <span class="choice-key">${idx + 1}</span>
        <span>
          ${opt.label}
          ${opt.sublabel ? `<span class="choice-sub">${opt.sublabel}</span>` : ''}
        </span>
      `;
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.selectOption(idx);
      });
      this.choiceTray.appendChild(btn);
    });
  }

  private handleShutterLockChange(locked: boolean): void {
    if (locked) {
      this.audio.play('shutter_lock', { volume: 0.85 });
      if (!this.usedShutterOnCurrent) {
        this.usedShutterOnCurrent = true;
        this.save.totalShutterChecks += 1;
        if (this.save.totalShutterChecks >= 5) {
          this.awardBadge('shutter_pro');
        }
      }
    } else {
      this.audio.play('shutter_slide', { volume: 0.45 });
    }

    this.updateShutterVisualState(locked);
    this.updateAudioCheckBar(locked);
    this.syncWindowState();
  }

  private updateShutterVisualState(locked: boolean): void {
    this.shutterStatusPill.classList.toggle('locked', locked);
    this.shutterStatusText.textContent = locked ? 'SHUTTER LOCKED' : 'SHUTTER OPEN';
    this.btnToggleShutter.textContent = locked ? 'Open Shutter' : 'Lock Shutter';

    const slot = this.sentenceLine.querySelector('[data-pronoun-slot]');
    if (slot) {
      slot.classList.toggle('isolated', locked);
    }
  }

  private updateAudioCheckBar(locked: boolean): void {
    const contract = this.getCurrentContract();
    this.audioCheckBar.classList.toggle('active', locked);
    if (locked) {
      this.audioCheckLabel.textContent = 'ISOLATED AUDIO-CHECK ACTIVE';
      this.audioCheckText.textContent = contract.audioCheckIsolated;
    } else {
      this.audioCheckLabel.textContent = 'AUDIO-CHECK STANDBY';
      this.audioCheckText.textContent =
        'Slide the brass shutter over the highlighted phrase to hear the isolated pronoun.';
    }
  }

  selectOption(optionIndex: number): void {
    if (this.screen !== 'playing' || this.solvedCurrent) return;
    const contract = this.getCurrentContract();
    const opt: ChoiceOption | undefined = contract.options[optionIndex];
    if (!opt) return;

    const btn = this.choiceTray.querySelector(
      `button[data-option-index="${optionIndex}"]`,
    ) as HTMLButtonElement | null;
    if (!btn || btn.disabled) return;

    this.attemptsInTier += 1;

    if (opt.isCorrect) {
      this.solvedCurrent = true;
      this.correctInTier += 1;
      this.streak += 1;
      this.bestStreakInTier = Math.max(this.bestStreakInTier, this.streak);

      const shutterBonus = this.usedShutterOnCurrent ? 50 : 0;
      const streakBonus = Math.min(this.streak, 6) * 25;
      this.score += 100 + shutterBonus + streakBonus;
      this.save.totalCleared += 1;
      this.save.highScore = Math.max(this.save.highScore, this.score);

      btn.classList.add('correct');
      this.disableAllChoices();

      // Animate wrong inline pronoun sliding out if pronoun-case or misused reflexive fix
      this.resolveSentenceSlot(contract, opt);

      this.feedbackBar.textContent = contract.successNote;
      this.feedbackBar.className = 'feedback-bar success';

      // Crisp typewriter ding + rubber stamp thud + ink particle burst
      this.audio.play('typewriter_ding', { volume: 0.88 });
      window.setTimeout(() => {
        this.audio.play('stamp_thud', { volume: 0.82 });
        this.approvedStamp.classList.remove('hidden');
        this.approvedStamp.classList.add('stamp-slam');
        this.deskCanvas.spawnStampBurst(0.68, 0.62);
      }, 160);

      this.updateHud();
      this.syncWindowState();

      this.advanceTimer = window.setTimeout(() => {
        this.advanceToNextContract();
      }, 1450);
    } else {
      // Incorrect choice: flash red and slide out of the contract box!
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      btn.disabled = true;
      btn.classList.add('wrong-slide');

      // Also flash & slide out matching inline pronoun token if present
      const inlineToken = this.sentenceLine.querySelector(
        `.inline-opt[data-opt="${opt.id}"]`,
      ) as HTMLElement | null;
      if (inlineToken) {
        inlineToken.classList.add('rejected');
      }

      this.audio.play('error_buzz', { volume: 0.72 });
      this.deskCanvas.spawnErrorSparks();
      navigator.vibrate?.(25);

      this.feedbackBar.textContent = contract.errorHint;
      this.feedbackBar.className = 'feedback-bar error';
      this.updateHud();
      this.syncWindowState();

      if (this.lives <= 0) {
        this.disableAllChoices();
        this.advanceTimer = window.setTimeout(() => {
          this.showGameOver();
        }, 950);
      }
    }
  }

  private resolveSentenceSlot(contract: EditorialContract, chosen: ChoiceOption): void {
    const slot = this.sentenceLine.querySelector('[data-pronoun-slot]') as HTMLElement | null;
    if (!slot) return;

    if (contract.kind === 'pronoun-case') {
      const wrongTokens = slot.querySelectorAll('.inline-opt');
      wrongTokens.forEach((el) => {
        if (el.getAttribute('data-opt') !== chosen.resolvedText) {
          el.classList.add('rejected');
        }
      });
      window.setTimeout(() => {
        slot.textContent = chosen.resolvedText;
        slot.classList.add('resolved');
        this.shutter.setLocked(false, false);
        this.shutter.measureAndPlace(false);
      }, 360);
    } else {
      // Reflexive check: if we fixed a misused reflexive, slide out the old "-self" token first
      if (chosen.resolvedText !== contract.slotDisplay) {
        const oldToken = slot.querySelector('.inline-opt');
        if (oldToken) oldToken.classList.add('rejected');
        window.setTimeout(() => {
          slot.textContent = chosen.resolvedText;
          slot.classList.remove('reflexive-target');
          slot.classList.add('resolved');
          this.shutter.setLocked(false, false);
          this.shutter.measureAndPlace(false);
        }, 380);
      } else {
        slot.classList.remove('reflexive-target');
        slot.classList.add('resolved');
        this.shutter.setLocked(false, false);
        this.shutter.measureAndPlace(false);
      }
    }
  }

  private disableAllChoices(): void {
    this.choiceTray.querySelectorAll('button').forEach((b) => {
      (b as HTMLButtonElement).disabled = true;
    });
  }

  private advanceToNextContract(): void {
    const tier = this.getCurrentTier();
    if (this.contractIndex + 1 < tier.contracts.length) {
      this.contractCard.classList.add('slide-out');
      this.audio.play('paper_slide', { volume: 0.65 });
      this.advanceTimer = window.setTimeout(() => {
        this.contractIndex += 1;
        this.contractCard.classList.remove('slide-out');
        this.loadCurrentContract(true);
      }, 300);
    } else {
      this.completeTier();
    }
  }

  private completeTier(): void {
    const tier = this.getCurrentTier();
    const accuracy = this.getAccuracyPct();

    this.awardBadge(tier.badgeId);
    if (accuracy === 100) {
      this.awardBadge('flawless_desk');
    }

    const nextTierIdx = this.selectedTierIndex + 1;
    let unlockedNextLabel = 'All editorial tiers mastered!';
    if (nextTierIdx < EDITORIAL_TIERS.length) {
      if (!this.save.unlockedTiers.includes(nextTierIdx)) {
        this.save.unlockedTiers.push(nextTierIdx);
        this.save.unlockedTiers.sort((a, b) => a - b);
      }
      unlockedNextLabel = `Unlocked Tier ${nextTierIdx + 1}: ${EDITORIAL_TIERS[nextTierIdx].name}`;
    }

    this.save.highScore = Math.max(this.save.highScore, this.score);
    void persistLabSave(this.save);

    this.screen = 'summary';
    this.contractArea.classList.add('hidden');
    this.summaryModal.classList.remove('hidden');

    this.summaryKicker.textContent = `TIER ${this.selectedTierIndex + 1} CLEARED`;
    this.summaryTitle.textContent = `${tier.name} Approved!`;
    this.summaryBadgeShowcase.classList.remove('hidden');
    this.summaryBadgeImg.src = tier.badgeImage;
    this.summaryBadgeName.textContent = `${tier.badgeName} Badge Earned`;
    this.summaryBadgeDesc.textContent = unlockedNextLabel;
    this.summaryScore.textContent = String(this.score);
    this.summaryAccuracy.textContent = `${accuracy}%`;
    this.summaryStreak.textContent = String(this.bestStreakInTier);

    this.summaryExtraBadges.innerHTML = '';
    for (const badgeId of this.newlyEarnedBadges) {
      const def = BADGE_DEFS.find((b) => b.id === badgeId);
      if (def && def.id !== tier.badgeId) {
        const pill = document.createElement('span');
        pill.className = 'extra-badge-pill';
        pill.textContent = `★ Bonus Badge: ${def.name}`;
        this.summaryExtraBadges.appendChild(pill);
      }
    }

    if (nextTierIdx < EDITORIAL_TIERS.length) {
      this.btnSummaryPrimary.textContent = `Start Tier ${nextTierIdx + 1}`;
      this.btnSummaryPrimary.classList.remove('hidden');
    } else {
      this.btnSummaryPrimary.textContent = 'Play Tier 1 Again';
    }

    this.audio.play('badge_chime', { volume: 0.9 });
    this.deskCanvas.spawnCelebration();
    this.updateHud();
    this.syncWindowState();
  }

  private showGameOver(): void {
    this.screen = 'gameover';
    this.contractArea.classList.add('hidden');
    this.summaryModal.classList.remove('hidden');

    const tier = this.getCurrentTier();
    this.summaryKicker.textContent = 'INTEGRITY SEALS BROKEN';
    this.summaryTitle.textContent = 'Editorial Shift Paused';
    this.summaryBadgeShowcase.classList.add('hidden');
    this.summaryScore.textContent = String(this.score);
    this.summaryAccuracy.textContent = `${this.getAccuracyPct()}%`;
    this.summaryStreak.textContent = String(this.bestStreakInTier);
    this.summaryExtraBadges.innerHTML = `<span class="extra-badge-pill">Tip: Lock the brass shutter before choosing!</span>`;
    this.btnSummaryPrimary.textContent = `Retry ${tier.name}`;

    void persistLabSave(this.save);
    this.syncWindowState();
  }

  private awardBadge(badgeId: string): void {
    if (!this.save.earnedBadges.includes(badgeId)) {
      this.save.earnedBadges.push(badgeId);
      this.newlyEarnedBadges.push(badgeId);
    }
  }

  private openDrawer(tab: 'tiers' | 'badges'): void {
    this.drawerTitle.textContent = tab === 'tiers' ? 'Editorial Contracts' : 'Productivity Badges';
    this.drawerContent.innerHTML = '';

    const tierSectionTitle = document.createElement('div');
    tierSectionTitle.className = 'drawer-section-title';
    tierSectionTitle.textContent = 'SELECT CONTRACT TIER';
    this.drawerContent.appendChild(tierSectionTitle);

    const tierGrid = document.createElement('div');
    tierGrid.className = 'drawer-grid';
    EDITORIAL_TIERS.forEach((tier, idx) => {
      const unlocked = this.save.unlockedTiers.includes(idx);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `tier-chip${unlocked ? '' : ' locked'}${idx === this.selectedTierIndex ? ' selected' : ''}`;
      card.disabled = !unlocked;
      card.innerHTML = `
        <img class="tier-chip-img" src="${tier.badgeImage}" alt="${tier.badgeName}" />
        <div class="tier-chip-meta">
          <div class="tier-chip-num">${unlocked ? `TIER ${idx + 1}` : 'LOCKED'}</div>
          <div class="tier-chip-name">${tier.name}</div>
        </div>
      `;
      card.addEventListener('click', () => {
        this.audio.play('ui_click');
        this.drawerModal.classList.add('hidden');
        this.startTier(idx);
      });
      tierGrid.appendChild(card);
    });
    this.drawerContent.appendChild(tierGrid);

    const badgeSectionTitle = document.createElement('div');
    badgeSectionTitle.className = 'drawer-section-title';
    badgeSectionTitle.textContent = `PRODUCTIVITY BADGES (${this.save.earnedBadges.length}/${BADGE_DEFS.length})`;
    this.drawerContent.appendChild(badgeSectionTitle);

    const badgeGrid = document.createElement('div');
    badgeGrid.className = 'drawer-grid';
    for (const b of BADGE_DEFS) {
      const earned = this.save.earnedBadges.includes(b.id);
      const item = document.createElement('div');
      item.className = `badge-card${earned ? '' : ' locked'}`;
      item.innerHTML = `
        <img src="${b.image}" alt="${b.name}" />
        <div>
          <div class="badge-card-title">${b.name}</div>
          <div class="badge-card-desc">${earned ? b.description : 'Locked — keep clearing contracts'}</div>
        </div>
      `;
      badgeGrid.appendChild(item);
    }
    this.drawerContent.appendChild(badgeGrid);

    this.drawerModal.classList.remove('hidden');
  }

  private getAccuracyPct(): number {
    if (this.attemptsInTier <= 0) return 100;
    return Math.round((this.correctInTier / this.attemptsInTier) * 100);
  }

  private updateHud(): void {
    const tier = this.getCurrentTier();
    this.hudTierLabel.textContent = tier.shortLabel;
    this.hudContractCount.textContent = `${this.contractIndex + 1} / ${tier.contracts.length}`;
    this.hudStreak.textContent = String(this.streak);
    this.hudScore.textContent = String(this.score);
    this.hudBadgeCount.textContent = `${this.save.earnedBadges.length}/${BADGE_DEFS.length}`;

    this.hudSeals.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const pip = document.createElement('span');
      pip.className = `seal-pip${i >= this.lives ? ' broken' : ''}`;
      pip.title = i < this.lives ? 'Editorial Integrity Seal Intact' : 'Seal Broken';
      this.hudSeals.appendChild(pip);
    }
  }

  private updateMuteLabel(): void {
    this.muteIcon.textContent = this.audio.isMuted() ? 'MUTED' : 'SFX ON';
  }

  private clearAdvanceTimer(): void {
    if (this.advanceTimer !== null) {
      window.clearTimeout(this.advanceTimer);
      this.advanceTimer = null;
    }
  }

  private pollGamepad(): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads.find((p) => p && p.connected);
    if (!pad) return;

    const pressed = (idx: number): boolean => {
      const now = Boolean(pad.buttons[idx]?.pressed);
      const prev = Boolean(this.prevGpButtons[idx]);
      return now && !prev;
    };

    if (this.screen === 'title' && (pressed(0) || pressed(9))) {
      this.audio.unlockAndStartBgm();
      this.startTier(this.selectedTierIndex);
    } else if (this.screen === 'playing') {
      if (pressed(4) || pressed(5) || pressed(14) || pressed(15)) {
        this.audio.unlockAndStartBgm();
        this.shutter.setLocked(!this.shutter.isLocked(), true);
      } else if (pressed(0)) {
        this.selectOption(0);
      } else if (pressed(1)) {
        this.selectOption(1);
      } else if (pressed(2)) {
        this.selectOption(2);
      }
    } else if ((this.screen === 'summary' || this.screen === 'gameover') && (pressed(0) || pressed(9))) {
      this.btnSummaryPrimary.click();
    }

    this.prevGpButtons = pad.buttons.map((b) => Boolean(b.pressed));
  }

  private startLoop(): void {
    const tick = (now: number) => {
      const dt = this.lastRafTime === 0 ? 1 / 60 : (now - this.lastRafTime) / 1000;
      this.lastRafTime = now;
      if (!this.paused) {
        this.pollGamepad();
        this.deskCanvas.step(dt);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  private buildStateSnapshot() {
    const mappedScreen: 'title' | 'playing' | 'gameover' =
      this.screen === 'title'
        ? 'title'
        : this.screen === 'gameover'
          ? 'gameover'
          : 'playing';
    return {
      screen: mappedScreen,
      score: this.score,
      lives: this.lives,
      player: {
        tierIndex: this.selectedTierIndex,
        contractIndex: this.contractIndex,
        shutterLocked: this.shutter.isLocked(),
        streak: this.streak,
        accuracy: this.getAccuracyPct(),
      },
      unlockedTiers: [...this.save.unlockedTiers],
      earnedBadges: [...this.save.earnedBadges],
    };
  }

  private syncWindowState(): void {
    if (window.game) {
      window.game.state = this.buildStateSnapshot();
    }
  }

  private exposeWindowHandle(): void {
    window.game = {
      state: this.buildStateSnapshot(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.deskCanvas.step(dt);
        }
        this.syncWindowState();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startTier: (tierIndex = 0) => {
        this.startTier(tierIndex);
      },
      toggleShutter: (force?: boolean) => {
        const next = typeof force === 'boolean' ? force : !this.shutter.isLocked();
        this.shutter.setLocked(next, true);
      },
      selectOption: (optionIndex: number) => {
        this.selectOption(optionIndex);
      },
    };
  }
}

new PronounShutterLabGame();
