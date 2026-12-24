import { CATEGORY_META, PUZZLES, computeMeters } from '../puzzles';
import type { GameStateSnapshot, InquiryPuzzle, ScopeFilter } from '../types';
import type { ObservatoryAudio } from '../audio';
import type { ObservatoryScene } from '../scenes/ObservatoryScene';

export class HudController {
  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private puzzleIndex = 0;
  private score = 0;
  private glitches = 0;
  private totalAttempts = 0;
  private correctAttempts = 0;
  private activeFilterIds = new Set<string>();
  private isLocked = false;
  private solvedQuestions: { subject: string; question: string }[] = [];
  private hintTimeout: number | null = null;
  private draggedFilterId: string | null = null;

  // DOM refs
  private titleOverlay = document.getElementById('title-overlay') as HTMLElement;
  private startBtn = document.getElementById('start-btn') as HTMLButtonElement;
  private topBar = document.getElementById('top-bar') as HTMLElement;
  private playGrid = document.getElementById('play-grid') as HTMLElement;
  private hudProgress = document.getElementById('hud-progress') as HTMLElement;
  private hudSubject = document.getElementById('hud-subject') as HTMLElement;
  private hudScore = document.getElementById('hud-score') as HTMLElement;
  private hudStreak = document.getElementById('hud-streak') as HTMLElement;
  private muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;

  private lensDropZone = document.getElementById('lens-target-zone') as HTMLElement;
  private statusChip = document.getElementById('status-chip') as HTMLElement;
  private questionPlate = document.getElementById('question-plate') as HTMLElement;
  private questionLabel = document.getElementById('question-label') as HTMLElement;
  private questionText = document.getElementById('question-text') as HTMLElement;
  private hintToast = document.getElementById('hint-toast') as HTMLElement;
  private lensSlots = document.getElementById('lens-slots') as HTMLElement;

  private readoutFocus = document.getElementById('readout-focus') as HTMLElement;
  private readoutDepth = document.getElementById('readout-depth') as HTMLElement;
  private readoutOpen = document.getElementById('readout-open') as HTMLElement;
  private barFocus = document.getElementById('bar-focus') as HTMLElement;
  private barDepth = document.getElementById('bar-depth') as HTMLElement;
  private barOpen = document.getElementById('bar-open') as HTMLElement;

  private trayTitle = document.getElementById('tray-title') as HTMLElement;
  private trayHint = document.getElementById('tray-hint') as HTMLElement;
  private filterTray = document.getElementById('filter-tray') as HTMLElement;
  private lockInPanel = document.getElementById('lockin-panel') as HTMLElement;
  private lockInWhy = document.getElementById('lockin-why') as HTMLElement;
  private nextBtn = document.getElementById('next-btn') as HTMLButtonElement;

  private summaryOverlay = document.getElementById('summary-overlay') as HTMLElement;
  private summaryRank = document.getElementById('summary-rank') as HTMLElement;
  private statScore = document.getElementById('stat-score') as HTMLElement;
  private statAccuracy = document.getElementById('stat-accuracy') as HTMLElement;
  private statSolved = document.getElementById('stat-solved') as HTMLElement;
  private summaryLog = document.getElementById('summary-log') as HTMLElement;
  private replayBtn = document.getElementById('replay-btn') as HTMLButtonElement;

  constructor(
    private scene: ObservatoryScene,
    private audio: ObservatoryAudio,
  ) {
    this.bindEvents();
    this.syncMuteLabel();
  }

  private get currentPuzzle(): InquiryPuzzle {
    return PUZZLES[Math.min(this.puzzleIndex, PUZZLES.length - 1)];
  }

  private bindEvents(): void {
    this.startBtn.addEventListener('click', () => {
      this.startGame();
    });

    this.nextBtn.addEventListener('click', () => {
      this.audio.playUiClick();
      this.nextPuzzle();
    });

    this.replayBtn.addEventListener('click', () => {
      this.audio.playUiClick();
      this.restartGame();
    });

    this.muteBtn.addEventListener('click', () => {
      this.audio.toggleMute();
      this.syncMuteLabel();
    });

    // Drag-and-drop onto Optical Lens Drop Zone
    this.lensDropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      this.lensDropZone.classList.add('drag-over');
    });
    this.lensDropZone.addEventListener('dragleave', () => {
      this.lensDropZone.classList.remove('drag-over');
    });
    this.lensDropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      this.lensDropZone.classList.remove('drag-over');
      const id = e.dataTransfer?.getData('text/plain') || this.draggedFilterId;
      if (id) this.applyFilter(id);
      this.draggedFilterId = null;
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        this.audio.toggleMute();
        this.syncMuteLabel();
        return;
      }
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startGame();
        return;
      }
      if (this.screen === 'playing') {
        if (this.isLocked && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          this.audio.playUiClick();
          this.nextPuzzle();
          return;
        }
        const num = Number(e.key);
        if (num >= 1 && num <= 6 && !this.isLocked) {
          const chips = this.filterTray.querySelectorAll<HTMLButtonElement>('.filter-chip');
          const chip = chips[num - 1];
          if (chip && !chip.classList.contains('used')) {
            const id = chip.dataset.filterId;
            if (id) this.applyFilter(id);
          }
        }
      }
      if (this.screen === 'gameover' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.audio.playUiClick();
        this.restartGame();
      }
    });

    // Keep Phaser telescope ring aligned on window resize
    window.addEventListener('resize', () => {
      requestAnimationFrame(() => {
        this.scene.layoutScene(this.scene.scale.width, this.scene.scale.height);
      });
    });
  }

  private syncMuteLabel(): void {
    const muted = this.audio.isMuted();
    this.muteBtn.textContent = muted ? '🔇 Muted' : '🔊 Sound';
  }

  startGame(): void {
    if (this.screen === 'playing') return;
    this.audio.unlockAndStartBgm();
    this.audio.playUiClick();

    this.screen = 'playing';
    this.puzzleIndex = 0;
    this.score = 0;
    this.glitches = 0;
    this.totalAttempts = 0;
    this.correctAttempts = 0;
    this.solvedQuestions = [];

    this.titleOverlay.classList.add('hidden');
    this.summaryOverlay.classList.remove('visible');
    this.topBar.classList.add('visible');
    this.playGrid.classList.add('visible');

    this.loadPuzzle(0);

    requestAnimationFrame(() => {
      this.scene.setPlayingLayout(true);
    });
  }

  restartGame(): void {
    this.screen = 'title';
    this.startGame();
  }

  private loadPuzzle(index: number): void {
    this.puzzleIndex = index;
    this.activeFilterIds.clear();
    this.isLocked = false;
    this.questionPlate.classList.remove('glitch');
    this.hideToast();

    const puzzle = this.currentPuzzle;
    this.hudProgress.textContent = `${index + 1} / ${PUZZLES.length}`;
    this.hudSubject.textContent = puzzle.subject;
    this.updateScoreHud();

    this.lockInPanel.classList.remove('visible');
    this.filterTray.style.display = 'grid';
    this.trayTitle.textContent = 'Scope Filters';
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    this.trayHint.textContent = isCoarse ? 'Tap a lens filter to slot' : 'Click or drag into lens';

    this.renderFilterTray(puzzle);
    this.renderLensState();
  }

  private renderFilterTray(puzzle: InquiryPuzzle): void {
    this.filterTray.innerHTML = '';

    // Deterministic varied ordering per puzzle so correct filters aren't clustered
    const ordered = [...puzzle.filters];
    const swapOrder = [0, 3, 1, 4, 2, 5];
    const arranged = swapOrder
      .map((i) => ordered[(i + this.puzzleIndex) % ordered.length])
      .filter((v, idx, arr) => arr.indexOf(v) === idx);
    for (const f of ordered) {
      if (!arranged.includes(f)) arranged.push(f);
    }

    for (const filter of arranged) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-chip';
      btn.draggable = true;
      btn.dataset.filterId = filter.id;

      const meta = CATEGORY_META[filter.category];
      btn.innerHTML = `
        <span class="chip-tag ${filter.category}">${meta.icon} ${meta.label}</span>
        <span class="chip-label">${filter.label}</span>
      `;

      btn.addEventListener('click', () => {
        this.applyFilter(filter.id);
      });

      btn.addEventListener('dragstart', (e) => {
        this.draggedFilterId = filter.id;
        e.dataTransfer?.setData('text/plain', filter.id);
      });

      btn.addEventListener('dragend', () => {
        this.draggedFilterId = null;
        this.lensDropZone.classList.remove('drag-over');
      });

      this.filterTray.appendChild(btn);
    }
  }

  applyFilter(filterId: string): boolean {
    if (this.screen !== 'playing' || this.isLocked) return false;
    const puzzle = this.currentPuzzle;
    const filter = puzzle.filters.find((f) => f.id === filterId);
    if (!filter) return false;
    if (this.activeFilterIds.has(filter.id)) return false;

    this.totalAttempts += 1;

    if (!filter.isCorrect) {
      // Trigger Glitch Fuzz static stutter + bounce back!
      this.glitches += 1;
      this.audio.playGlitchFuzz();
      this.scene.triggerGlitchFuzz();
      navigator.vibrate?.(25);

      this.questionPlate.classList.remove('glitch');
      void this.questionPlate.offsetWidth;
      this.questionPlate.classList.add('glitch');
      window.setTimeout(() => {
        this.questionPlate.classList.remove('glitch');
      }, 450);

      const chip = this.filterTray.querySelector<HTMLElement>(`[data-filter-id="${filter.id}"]`);
      if (chip) {
        chip.classList.remove('rejected');
        void chip.offsetWidth;
        chip.classList.add('rejected');
        window.setTimeout(() => {
          chip.classList.remove('rejected');
        }, 450);
      }

      this.showToast(
        filter.glitchHint || 'Glitch! That filter pulls the inquiry out of focus — try a sharper scope.',
        false,
      );
      this.updateScoreHud();
      return false;
    }

    // Valid filter slotted!
    this.correctAttempts += 1;
    this.activeFilterIds.add(filter.id);
    this.score += 100;
    this.audio.playLensClick();
    navigator.vibrate?.(12);

    const chip = this.filterTray.querySelector<HTMLElement>(`[data-filter-id="${filter.id}"]`);
    chip?.classList.add('used');

    const meters = computeMeters(puzzle, this.activeFilterIds);
    if (meters.opticalState === 'locked') {
      this.handleLockIn(puzzle);
    } else {
      this.showToast(
        `Lens calibrated: ${CATEGORY_META[filter.category].label} locked. Add ${3 - this.activeFilterIds.size} more filter${3 - this.activeFilterIds.size === 1 ? '' : 's'}.`,
        true,
      );
      this.renderLensState();
    }

    this.updateScoreHud();
    return true;
  }

  private removeSlottedFilter(filterId: string): void {
    if (this.isLocked || !this.activeFilterIds.has(filterId)) return;
    this.activeFilterIds.delete(filterId);
    this.score = Math.max(0, this.score - 100);
    this.audio.playDialTick();

    const chip = this.filterTray.querySelector<HTMLElement>(`[data-filter-id="${filterId}"]`);
    chip?.classList.remove('used');

    this.renderLensState();
    this.updateScoreHud();
  }

  private handleLockIn(puzzle: InquiryPuzzle): void {
    this.isLocked = true;
    this.questionPlate.classList.remove('glitch');
    const bonus = this.glitches === 0 ? 150 : 100;
    this.score += bonus;
    this.solvedQuestions.push({
      subject: puzzle.subject,
      question: puzzle.finalQuestion,
    });

    this.audio.playLockIn();
    this.scene.triggerLockInBurst();
    this.hideToast();

    this.renderLensState();

    this.filterTray.style.display = 'none';
    this.trayTitle.textContent = 'Resonance Locked';
    this.trayHint.textContent = `+${bonus} calibration bonus`;
    this.lockInWhy.textContent = puzzle.lockInExplanation;
    this.nextBtn.textContent =
      this.puzzleIndex + 1 >= PUZZLES.length ? 'View Research Summary →' : 'Next Inquiry →';
    this.lockInPanel.classList.add('visible');
  }

  nextPuzzle(): void {
    if (this.screen !== 'playing') return;
    if (this.puzzleIndex + 1 >= PUZZLES.length) {
      this.showSummary();
    } else {
      this.loadPuzzle(this.puzzleIndex + 1);
    }
  }

  private showSummary(): void {
    this.screen = 'gameover';
    const accuracy = this.getAccuracy();
    const rank = this.getRank(accuracy);

    this.summaryRank.textContent = rank;
    this.statScore.textContent = String(this.score);
    this.statAccuracy.textContent = `${accuracy}%`;
    this.statSolved.textContent = `${this.solvedQuestions.length} / ${PUZZLES.length}`;

    this.summaryLog.innerHTML = this.solvedQuestions
      .map(
        (item, i) => `
          <div class="summary-log-item">
            <span>${i + 1}. ${item.subject}</span>
            “${item.question}”
          </div>
        `,
      )
      .join('');

    this.summaryOverlay.classList.add('visible');
  }

  private renderLensState(): void {
    const puzzle = this.currentPuzzle;
    const meters = computeMeters(puzzle, this.activeFilterIds);

    // Update Phaser Optics
    this.scene.setOpticalTelemetry(meters.opticalState, meters.focus);

    // Status Chip
    this.statusChip.className = 'status-chip';
    if (meters.opticalState === 'too_broad') {
      this.statusChip.classList.add('broad');
      this.statusChip.textContent = 'TOO BROAD · OVEREXPOSED';
    } else if (meters.opticalState === 'too_narrow') {
      this.statusChip.classList.add('narrow');
      this.statusChip.textContent = 'TOO NARROW · FLATLINE';
    } else if (meters.opticalState === 'calibrating') {
      this.statusChip.classList.add('calibrating');
      this.statusChip.textContent = `CALIBRATING · ${this.activeFilterIds.size} / 3 LENSES`;
    } else {
      this.statusChip.classList.add('locked');
      this.statusChip.textContent = 'JUST RIGHT · LOCKED IN';
    }

    // Question Plate
    this.questionPlate.classList.toggle('locked', meters.opticalState === 'locked');
    this.questionLabel.textContent =
      meters.opticalState === 'locked'
        ? 'Focused Inquiry Question'
        : this.activeFilterIds.size === 0
        ? 'Starting Prompt'
        : 'Live Draft Inquiry';

    const displayPrompt =
      meters.opticalState === 'locked'
        ? puzzle.finalQuestion
        : this.activeFilterIds.size === 0
        ? puzzle.startingPrompt
        : puzzle.buildDraft(this.activeFilterIds);

    this.questionText.textContent = `“${displayPrompt}”`;
    this.questionText.classList.toggle('fuzzy', this.activeFilterIds.size === 0);

    // Render 3 Optical Slots
    this.lensSlots.innerHTML = '';
    for (const cat of puzzle.requiredCategories) {
      const active = puzzle.filters.find(
        (f) => f.isCorrect && f.category === cat && this.activeFilterIds.has(f.id),
      );
      const slot = document.createElement('div');
      slot.className = active ? 'lens-slot filled' : 'lens-slot';
      const meta = CATEGORY_META[cat];
      slot.innerHTML = `
        <div class="slot-cat">${meta.icon} ${meta.short}</div>
        <div class="slot-val">${active ? active.slotText : 'Empty lens'}</div>
      `;
      if (active && !this.isLocked) {
        slot.title = 'Click to remove filter';
        slot.addEventListener('click', () => this.removeSlottedFilter(active.id));
      }
      this.lensSlots.appendChild(slot);
    }

    // Update Live Meters
    this.readoutFocus.textContent = meters.focusLabel;
    this.barFocus.style.width = `${meters.focus}%`;
    this.barFocus.className = `meter-fill ${
      meters.opticalState === 'locked' ? 'good' : meters.opticalState === 'too_narrow' ? 'narrow' : 'broad'
    }`;

    this.readoutDepth.textContent = meters.depthLabel;
    this.barDepth.style.width = `${meters.sourceDepth}%`;
    this.barDepth.className = `meter-fill ${
      meters.sourceDepth >= 62 && meters.sourceDepth <= 86
        ? 'good'
        : meters.sourceDepth > 86
        ? 'broad'
        : 'narrow'
    }`;

    this.readoutOpen.textContent = meters.openLabel;
    this.barOpen.style.width = `${meters.openEnded}%`;
    this.barOpen.className = `meter-fill ${
      meters.openEnded >= 84 ? 'good' : meters.openEnded < 35 ? 'narrow' : 'broad'
    }`;
  }

  private showToast(message: string, isInfo: boolean): void {
    if (this.hintTimeout !== null) {
      window.clearTimeout(this.hintTimeout);
      this.hintTimeout = null;
    }
    this.hintToast.textContent = message;
    this.hintToast.classList.toggle('info', isInfo);
    this.hintToast.classList.add('visible');
    this.hintTimeout = window.setTimeout(() => {
      this.hideToast();
    }, 3600);
  }

  private hideToast(): void {
    this.hintToast.classList.remove('visible');
  }

  private getAccuracy(): number {
    if (this.totalAttempts === 0) return 100;
    return Math.round((this.correctAttempts / this.totalAttempts) * 100);
  }

  private getRank(accuracy: number): string {
    if (accuracy >= 90) return 'Master Astronomer of Inquiry';
    if (accuracy >= 72) return 'Senior Observatory Fellow';
    return 'Junior Optics Researcher';
  }

  private updateScoreHud(): void {
    this.hudScore.textContent = String(this.score);
    this.hudStreak.textContent = `${this.getAccuracy()}%`;
  }

  getStateSnapshot(): GameStateSnapshot {
    const puzzle = this.currentPuzzle;
    const meters = computeMeters(puzzle, this.activeFilterIds);
    const accuracy = this.getAccuracy();
    return {
      screen: this.screen,
      score: this.score,
      lives: 3,
      puzzleIndex: this.puzzleIndex,
      totalPuzzles: PUZZLES.length,
      puzzleId: puzzle.id,
      opticalState: meters.opticalState,
      slottedCount: this.activeFilterIds.size,
      glitches: this.glitches,
      isLocked: this.isLocked,
      meters,
      player: {
        rank: this.getRank(accuracy),
        accuracy,
      },
    };
  }
}
