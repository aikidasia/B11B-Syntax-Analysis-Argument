import gsap from 'gsap';
import { BLUEPRINT_LEVELS } from './data/blueprints';
import { ForgeAudio } from './systems/audio';
import { ForgeVfxCanvas } from './systems/vfx';
import { loadProgress, saveProgress, setupAutoSave } from './systems/storage';
import type {
  BlueprintLevel,
  ChecklistState,
  GameHandle,
  GameScreen,
  GameStateSnapshot,
  PlayPhase,
  SavedProgress,
  SlotKind,
  TileData,
} from './types';

const SLOT_ORDER: SlotKind[] = ['topic', 'claim', 'reasoning'];

const SLOT_LABELS: Record<SlotKind, string> = {
  topic: 'TOPIC',
  claim: 'CLAIM',
  reasoning: 'LINE OF REASONING',
};

const SLOT_COLORS: Record<SlotKind, string> = {
  topic: '#e5a336',
  claim: '#4aa8f0',
  reasoning: '#3ec48f',
};

export class ThesisForgeGame {
  private vfx: ForgeVfxCanvas;
  private audio: ForgeAudio;

  private screen: GameScreen = 'title';
  private phase: PlayPhase = 'assembling';
  private levelIndex = 0;
  private score = 0;
  private streak = 0;
  private bestRunStreak = 0;
  private attemptsThisLevel = 0;
  private chiselDone = false;
  private forgedTheses: { title: string; thesis: string }[] = [];

  private progress: SavedProgress = {
    highScore: 0,
    bestStreak: 0,
    completedBlueprints: 0,
  };

  private placed: Record<SlotKind, TileData | null> = {
    topic: null,
    claim: null,
    reasoning: null,
  };
  private shuffledTiles: TileData[] = [];
  private selectedSlot: SlotKind | null = null;
  private checklist: ChecklistState = {
    debatable: 'idle',
    specific: 'idle',
    provable: 'idle',
  };

  // Drag state
  private dragTile: TileData | null = null;
  private dragGhost: HTMLDivElement | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;
  private dragSourceEl: HTMLElement | null = null;

  // DOM refs
  private workbenchEl: HTMLElement;
  private titleOverlayEl: HTMLElement;
  private outlineOverlayEl: HTMLElement;
  private summaryOverlayEl: HTMLElement;
  private helpOverlayEl: HTMLElement;
  private forgeStageEl: HTMLElement;
  private trayPanelEl: HTMLElement;
  private trayGridEl: HTMLElement;
  private chiselPanelEl: HTMLElement;
  private chiselSentenceEl: HTMLElement;
  private chiselSubtitleEl: HTMLElement;
  private hudLevelEl: HTMLElement;
  private hudTopicTagEl: HTMLElement;
  private hudPromptEl: HTMLElement;
  private hudScoreEl: HTMLElement;
  private hudStreakEl: HTMLElement;
  private btnMuteEl: HTMLButtonElement;
  private btnStressTestEl: HTMLButtonElement;
  private btnClearEl: HTMLButtonElement;
  private btnChiselTrimEl: HTMLButtonElement;
  private btnStampSealEl: HTMLButtonElement;
  private thesisPreviewEl: HTMLElement;
  private diagnosticBannerEl: HTMLElement;
  private titleBestEl: HTMLElement;

  private slotEls: Record<SlotKind, HTMLElement>;
  private slotTextEls: Record<SlotKind, HTMLElement>;
  private slotHintEls: Record<SlotKind, HTMLElement>;
  private checkEls: Record<keyof ChecklistState, HTMLElement>;

  constructor(vfx: ForgeVfxCanvas, audio: ForgeAudio) {
    this.vfx = vfx;
    this.audio = audio;

    this.workbenchEl = this.mustEl('workbench');
    this.titleOverlayEl = this.mustEl('title-overlay');
    this.outlineOverlayEl = this.mustEl('outline-overlay');
    this.summaryOverlayEl = this.mustEl('summary-overlay');
    this.helpOverlayEl = this.mustEl('help-overlay');
    this.forgeStageEl = this.mustEl('forge-stage');
    this.trayPanelEl = this.mustEl('tray-panel');
    this.trayGridEl = this.mustEl('tray-grid');
    this.chiselPanelEl = this.mustEl('chisel-panel');
    this.chiselSentenceEl = this.mustEl('chisel-sentence');
    this.chiselSubtitleEl = this.mustEl('chisel-subtitle');
    this.hudLevelEl = this.mustEl('hud-level');
    this.hudTopicTagEl = this.mustEl('hud-topic-tag');
    this.hudPromptEl = this.mustEl('hud-prompt');
    this.hudScoreEl = this.mustEl('hud-score');
    this.hudStreakEl = this.mustEl('hud-streak');
    this.btnMuteEl = this.mustEl('btn-mute') as HTMLButtonElement;
    this.btnStressTestEl = this.mustEl('btn-stress-test') as HTMLButtonElement;
    this.btnClearEl = this.mustEl('btn-clear') as HTMLButtonElement;
    this.btnChiselTrimEl = this.mustEl('btn-chisel-trim') as HTMLButtonElement;
    this.btnStampSealEl = this.mustEl('btn-stamp-seal') as HTMLButtonElement;
    this.thesisPreviewEl = this.mustEl('thesis-preview');
    this.diagnosticBannerEl = this.mustEl('diagnostic-banner');
    this.titleBestEl = this.mustEl('title-best');

    this.slotEls = {
      topic: this.mustEl('slot-topic'),
      claim: this.mustEl('slot-claim'),
      reasoning: this.mustEl('slot-reasoning'),
    };
    this.slotTextEls = {
      topic: this.mustEl('slot-topic-text'),
      claim: this.mustEl('slot-claim-text'),
      reasoning: this.mustEl('slot-reasoning-text'),
    };
    this.slotHintEls = {
      topic: this.mustEl('slot-topic-hint'),
      claim: this.mustEl('slot-claim-hint'),
      reasoning: this.mustEl('slot-reasoning-hint'),
    };
    this.checkEls = {
      debatable: this.mustEl('check-debatable'),
      specific: this.mustEl('check-specific'),
      provable: this.mustEl('check-provable'),
    };

    this.bindEvents();
    this.registerWindowHandle();
  }

  private mustEl(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing DOM element #${id}`);
    return el;
  }

  async init(): Promise<void> {
    await this.audio.init();
    this.progress = await loadProgress();
    this.updateTitleBest();
    this.updateMuteButton();

    setupAutoSave(() => ({
      highScore: Math.max(this.progress.highScore, this.score),
      bestStreak: Math.max(this.progress.bestStreak, this.bestRunStreak),
      completedBlueprints: Math.max(this.progress.completedBlueprints, this.forgedTheses.length),
    }));

    // Adapt tray hint for touch vs desktop
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    const hintEl = document.getElementById('tray-hint');
    if (hintEl && isCoarse) {
      hintEl.textContent = 'Drag a tile into a lock slot, or tap a tile to snap it in.';
    }
  }

  private updateTitleBest(): void {
    if (this.progress.highScore > 0) {
      this.titleBestEl.textContent = `BEST FORGE SCORE: ${this.progress.highScore}  •  BEST STREAK: ${this.progress.bestStreak}`;
    } else {
      this.titleBestEl.textContent = '6 ESSAY BLUEPRINTS READY ON THE DRAFTING TABLE';
    }
  }

  private updateMuteButton(): void {
    const muted = this.audio.isMuted();
    this.btnMuteEl.innerHTML = muted
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>`
      : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>`;
    this.btnMuteEl.setAttribute('aria-pressed', String(muted));
  }

  private bindEvents(): void {
    this.mustEl('btn-start').addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('click');
      this.startNewRun();
    });

    this.mustEl('btn-play-again').addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('click');
      this.startNewRun();
    });

    this.mustEl('btn-next-blueprint').addEventListener('click', () => {
      this.audio.play('click');
      this.advanceBlueprint();
    });

    this.btnMuteEl.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.toggleMute();
      this.updateMuteButton();
    });

    this.mustEl('btn-help').addEventListener('click', () => {
      this.audio.play('click');
      this.helpOverlayEl.classList.remove('hidden');
    });

    this.mustEl('btn-close-help').addEventListener('click', () => {
      this.audio.play('click');
      this.helpOverlayEl.classList.add('hidden');
    });

    this.btnClearEl.addEventListener('click', () => {
      if (this.phase !== 'assembling') return;
      this.audio.play('click');
      this.clearSlots();
    });

    this.btnStressTestEl.addEventListener('click', () => {
      if (this.phase !== 'assembling') return;
      this.runStressTest();
    });

    this.btnChiselTrimEl.addEventListener('click', () => {
      if (this.phase !== 'chiseling') return;
      this.applyChiselTrim();
    });

    this.btnStampSealEl.addEventListener('click', () => {
      if (this.phase !== 'chiseling') return;
      this.stampBlueprintSeal();
    });

    // Slot click interactions (remove tile or select slot)
    for (const kind of SLOT_ORDER) {
      const slotEl = this.slotEls[kind];
      slotEl.addEventListener('click', () => {
        if (this.phase !== 'assembling') return;
        if (this.placed[kind]) {
          this.placed[kind] = null;
          this.selectedSlot = kind;
          this.audio.play('click', { rate: 0.9 });
          this.resetChecklistUI();
          this.renderSlots();
          this.renderTray();
        } else {
          this.selectedSlot = this.selectedSlot === kind ? null : kind;
          this.audio.play('click', { rate: 1.05 });
          this.renderSlots();
        }
      });
    }

    // Global pointer move/up for smooth drag-and-drop
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.audio.play('click');
        this.startNewRun();
        return;
      }
      if (!this.helpOverlayEl.classList.contains('hidden') && e.key === 'Escape') {
        this.helpOverlayEl.classList.add('hidden');
        return;
      }
      if (this.screen === 'playing' && this.phase === 'assembling' && e.key === 'Enter') {
        if (!this.btnStressTestEl.disabled) {
          this.runStressTest();
        }
      }
    });
  }

  startNewRun(): void {
    this.screen = 'playing';
    this.levelIndex = 0;
    this.score = 0;
    this.streak = 0;
    this.bestRunStreak = 0;
    this.forgedTheses = [];

    this.titleOverlayEl.classList.add('hidden');
    this.summaryOverlayEl.classList.add('hidden');
    this.outlineOverlayEl.classList.add('hidden');
    this.helpOverlayEl.classList.add('hidden');
    this.workbenchEl.classList.remove('hidden');

    this.loadLevel(0);
  }

  private get currentLevel(): BlueprintLevel {
    return BLUEPRINT_LEVELS[this.levelIndex] ?? BLUEPRINT_LEVELS[0];
  }

  private loadLevel(index: number): void {
    this.levelIndex = index;
    this.phase = 'assembling';
    this.attemptsThisLevel = 0;
    this.chiselDone = false;
    this.selectedSlot = null;
    this.placed = { topic: null, claim: null, reasoning: null };

    const level = this.currentLevel;
    // Deterministic-friendly interleaved order (not grouped purely by valid/invalid)
    this.shuffledTiles = this.interleaveTiles(level.tiles, index);

    this.hudLevelEl.textContent = `BLUEPRINT ${index + 1} / ${BLUEPRINT_LEVELS.length}`;
    this.hudTopicTagEl.textContent = `ESSAY PROMPT • ${level.category}`;
    this.hudPromptEl.textContent = level.prompt;

    this.trayPanelEl.classList.remove('hidden');
    this.chiselPanelEl.classList.add('hidden');
    this.outlineOverlayEl.classList.add('hidden');

    this.resetChecklistUI();
    this.setDiagnostic(
      'Snap Topic + Claim + Line of Reasoning into the 3 locks. Watch out for bare facts, announcements, and vague claims!',
      'neutral'
    );
    this.updateHudStats();
    this.renderSlots();
    this.renderTray();
    this.syncHandle();
  }

  private interleaveTiles(tiles: TileData[], seed: number): TileData[] {
    const arr = [...tiles];
    // Deterministic Fisher-Yates using level seed so each level has a varied layout
    let s = (seed + 1) * 9301 + 49297;
    for (let i = arr.length - 1; i > 0; i--) {
      s = (s * 9301 + 49297) % 233280;
      const j = s % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  private updateHudStats(): void {
    this.hudScoreEl.textContent = String(this.score);
    this.hudStreakEl.textContent = String(this.streak);
  }

  private resetChecklistUI(): void {
    this.checklist = { debatable: 'idle', specific: 'idle', provable: 'idle' };
    this.renderChecklist();
    for (const kind of SLOT_ORDER) {
      this.slotEls[kind].classList.remove('slot-error', 'slot-locked');
    }
  }

  private renderChecklist(): void {
    (['debatable', 'specific', 'provable'] as const).forEach((key) => {
      const el = this.checkEls[key];
      el.classList.remove('pass', 'fail');
      if (this.checklist[key] === 'pass') el.classList.add('pass');
      if (this.checklist[key] === 'fail') el.classList.add('fail');
    });
  }

  private setDiagnostic(message: string, tone: 'neutral' | 'error' | 'success'): void {
    this.diagnosticBannerEl.textContent = message;
    this.diagnosticBannerEl.classList.remove('error', 'success');
    if (tone !== 'neutral') {
      this.diagnosticBannerEl.classList.add(tone);
    }
  }

  private renderSlots(): void {
    for (const kind of SLOT_ORDER) {
      const el = this.slotEls[kind];
      const tile = this.placed[kind];
      el.classList.toggle('filled', Boolean(tile));
      el.classList.toggle('selected', this.selectedSlot === kind && !tile);

      if (tile) {
        this.slotTextEls[kind].textContent = tile.text;
        this.slotHintEls[kind].textContent = this.phase === 'assembling' ? 'Click to return' : 'Locked ✓';
      } else {
        this.slotTextEls[kind].textContent = `Drop or click a ${SLOT_LABELS[kind]} tile...`;
        this.slotHintEls[kind].textContent = '';
      }
    }

    const allFilled = SLOT_ORDER.every((k) => this.placed[k] !== null);
    this.btnStressTestEl.disabled = !allFilled || this.phase !== 'assembling';

    if (this.placed.topic || this.placed.claim || this.placed.reasoning) {
      const parts = SLOT_ORDER.map((k) =>
        this.placed[k] ? this.placed[k]!.text : `[${SLOT_LABELS[k]}]`
      );
      this.thesisPreviewEl.innerHTML = `<span class="preview-label">THESIS BEAM:</span> ${this.escapeHtml(parts.join(' '))}`;
    } else {
      this.thesisPreviewEl.innerHTML =
        '<span class="preview-label">THESIS BEAM:</span> <span class="placeholder">Snap Topic + Claim + Line of Reasoning into the 3 locks above.</span>';
    }
    this.syncHandle();
  }

  private renderTray(): void {
    this.trayGridEl.innerHTML = '';
    const placedIds = new Set(
      SLOT_ORDER.map((k) => this.placed[k]?.id).filter((id): id is string => Boolean(id))
    );

    for (const tile of this.shuffledTiles) {
      if (placedIds.has(tile.id)) continue;

      const card = document.createElement('div');
      card.className = 'phrase-tile';
      card.dataset.tileId = tile.id;
      card.dataset.kind = tile.kind;
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');

      const kindLabel = SLOT_LABELS[tile.kind];
      card.innerHTML = `
        <div class="tile-meta">
          <span>${kindLabel}</span>
          <span>DRAG / TAP</span>
        </div>
        <div class="tile-text">${this.escapeHtml(tile.text)}</div>
      `;

      card.addEventListener('pointerdown', (ev) => this.onTilePointerDown(ev, tile, card));
      card.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          this.placeTileSmart(tile);
        }
      });

      this.trayGridEl.appendChild(card);
    }
  }

  private onTilePointerDown(ev: PointerEvent, tile: TileData, cardEl: HTMLElement): void {
    if (this.phase !== 'assembling') return;
    ev.preventDefault();
    this.audio.unlockAndStartBgm();

    this.dragTile = tile;
    this.dragStartX = ev.clientX;
    this.dragStartY = ev.clientY;
    this.dragMoved = false;
    this.dragSourceEl = cardEl;
  }

  private handlePointerMove = (ev: PointerEvent): void => {
    if (!this.dragTile) return;
    const dx = ev.clientX - this.dragStartX;
    const dy = ev.clientY - this.dragStartY;

    if (!this.dragMoved && Math.hypot(dx, dy) > 8) {
      this.dragMoved = true;
      this.dragSourceEl?.classList.add('dragging-source');
      this.dragGhost = document.createElement('div');
      this.dragGhost.className = 'drag-ghost';
      this.dragGhost.textContent = this.dragTile.text;
      document.body.appendChild(this.dragGhost);
    }

    if (this.dragMoved && this.dragGhost) {
      this.dragGhost.style.left = `${ev.clientX}px`;
      this.dragGhost.style.top = `${ev.clientY}px`;
      const hovered = this.findSlotAtPoint(ev.clientX, ev.clientY);
      for (const kind of SLOT_ORDER) {
        this.slotEls[kind].classList.toggle('drag-over', hovered === kind);
      }
    }
  };

  private handlePointerUp = (ev: PointerEvent): void => {
    if (!this.dragTile) return;
    const tile = this.dragTile;
    const moved = this.dragMoved;

    this.dragTile = null;
    this.dragMoved = false;
    this.dragSourceEl?.classList.remove('dragging-source');
    this.dragSourceEl = null;

    if (this.dragGhost) {
      this.dragGhost.remove();
      this.dragGhost = null;
    }

    for (const kind of SLOT_ORDER) {
      this.slotEls[kind].classList.remove('drag-over');
    }

    if (moved) {
      const targetSlot = this.findSlotAtPoint(ev.clientX, ev.clientY);
      if (targetSlot) {
        this.placeTileInSlot(tile, targetSlot);
      }
    } else {
      // Tap / click-to-place!
      this.placeTileSmart(tile);
    }
  };

  private findSlotAtPoint(x: number, y: number): SlotKind | null {
    for (const kind of SLOT_ORDER) {
      const rect = this.slotEls[kind].getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        return kind;
      }
    }
    return null;
  }

  private placeTileSmart(tile: TileData): void {
    if (this.phase !== 'assembling') return;
    // If user explicitly selected an empty slot, use it; otherwise snap into matching kind slot
    let target: SlotKind = tile.kind;
    if (this.selectedSlot && !this.placed[this.selectedSlot]) {
      target = this.selectedSlot;
    }
    this.placeTileInSlot(tile, target);
  }

  placeTileInSlot(tile: TileData, slot: SlotKind): void {
    if (this.phase !== 'assembling') return;
    // Remove if tile was already placed elsewhere
    for (const k of SLOT_ORDER) {
      if (this.placed[k]?.id === tile.id) {
        this.placed[k] = null;
      }
    }
    this.placed[slot] = tile;
    this.selectedSlot = null;
    this.resetChecklistUI();
    this.renderSlots();
    this.renderTray();

    this.audio.play('snap', { rate: slot === 'topic' ? 0.96 : slot === 'claim' ? 1.04 : 1.12 });
    const rect = this.slotEls[slot].getBoundingClientRect();
    this.vfx.emitSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, SLOT_COLORS[slot], 16);

    gsap.fromTo(
      this.slotEls[slot],
      { scale: 0.95 },
      { scale: 1, duration: 0.22, ease: 'back.out(2)' }
    );
  }

  private clearSlots(): void {
    this.placed = { topic: null, claim: null, reasoning: null };
    this.selectedSlot = null;
    this.resetChecklistUI();
    this.setDiagnostic('Slots cleared. Snap a fresh Topic, Claim, and Line of Reasoning!', 'neutral');
    this.renderSlots();
    this.renderTray();
  }

  runStressTest(): void {
    if (this.phase !== 'assembling') return;
    const topic = this.placed.topic;
    const claim = this.placed.claim;
    const reasoning = this.placed.reasoning;
    if (!topic || !claim || !reasoning) return;

    this.attemptsThisLevel += 1;
    this.phase = 'testing';
    this.btnStressTestEl.disabled = true;

    // Evaluate slot placement & content flaws
    const badSlots: SlotKind[] = [];
    let failDebatable = false;
    let failSpecific = false;
    let failProvable = false;
    let clue = '';

    for (const kind of SLOT_ORDER) {
      const tile = this.placed[kind]!;
      if (tile.kind !== kind) {
        badSlots.push(kind);
        failSpecific = true;
        if (!clue) {
          clue = `Misaligned lock! That tile is a ${SLOT_LABELS[tile.kind]}—move it to the ${SLOT_LABELS[tile.kind]} slot.`;
        }
      } else if (!tile.isValid) {
        badSlots.push(kind);
        if (tile.fails?.debatable) failDebatable = true;
        if (tile.fails?.specific) failSpecific = true;
        if (tile.fails?.provable) failProvable = true;
        if (!clue && tile.diagnostic) {
          clue = tile.diagnostic;
        }
      }
    }

    this.checklist = {
      debatable: failDebatable ? 'fail' : 'pass',
      specific: failSpecific ? 'fail' : 'pass',
      provable: failProvable ? 'fail' : 'pass',
    };
    this.renderChecklist();

    if (badSlots.length > 0) {
      // Bounce-back rejection!
      this.streak = 0;
      this.updateHudStats();
      this.audio.play('bounce');
      this.setDiagnostic(clue || 'Thesis draft failed the Stress-Test—swap out the weak lock!', 'error');

      for (const s of badSlots) {
        this.slotEls[s].classList.add('slot-error');
        const rect = this.slotEls[s].getBoundingClientRect();
        this.vfx.emitSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, '#ff6b6b', 22);
      }

      gsap.fromTo(
        this.forgeStageEl,
        { x: -10 },
        {
          x: 0,
          duration: 0.42,
          ease: 'elastic.out(1.2, 0.35)',
          onComplete: () => {
            this.phase = 'assembling';
            this.renderSlots();
          },
        }
      );
      this.syncHandle();
      return;
    }

    // All 3 checks PASSED!
    this.audio.play('unlock');
    for (const kind of SLOT_ORDER) {
      this.slotEls[kind].classList.add('slot-locked');
      const rect = this.slotEls[kind].getBoundingClientRect();
      this.vfx.emitSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, '#46e09c', 20);
    }

    this.setDiagnostic(
      'Stress-Test PASSED! Debatable, Specific, and Provable. Use the Refining Chisel to polish clunky phrasing for +150!',
      'success'
    );

    this.enterChiselPhase();
  }

  private enterChiselPhase(): void {
    this.phase = 'chiseling';
    this.chiselDone = false;
    this.trayPanelEl.classList.add('hidden');
    this.chiselPanelEl.classList.remove('hidden');

    this.btnChiselTrimEl.disabled = false;
    this.btnChiselTrimEl.textContent = 'Chisel Clunky Phrasing (+150)';
    this.btnStampSealEl.textContent = 'Skip Polish & Stamp Seal →';
    this.chiselSubtitleEl.textContent =
      'Your thesis passed! Click the highlighted clunky phrase below (or the Chisel button) to trim it razor-sharp.';

    this.renderChiselSentence();
    this.renderSlots();
    this.syncHandle();
  }

  private renderChiselSentence(): void {
    const level = this.currentLevel;
    const rawSentence = `${this.placed.topic!.text} ${this.placed.claim!.text} ${this.placed.reasoning!.text}`;
    const { clunkyPhrase, polishedPhrase } = level.chisel;

    if (!this.chiselDone) {
      const idx = rawSentence.indexOf(clunkyPhrase);
      if (idx >= 0) {
        const before = this.escapeHtml(rawSentence.slice(0, idx));
        const target = this.escapeHtml(clunkyPhrase);
        const after = this.escapeHtml(rawSentence.slice(idx + clunkyPhrase.length));
        this.chiselSentenceEl.innerHTML = `${before}<span class="clunky-target" id="clunky-phrase-btn" role="button" tabindex="0" title="Click to chisel!">${target}</span>${after}`;
        const spanBtn = document.getElementById('clunky-phrase-btn');
        spanBtn?.addEventListener('click', () => this.applyChiselTrim());
        spanBtn?.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.applyChiselTrim();
          }
        });
      } else {
        this.chiselSentenceEl.textContent = rawSentence;
      }
    } else {
      const idx = level.polishedThesis.indexOf(polishedPhrase);
      if (idx >= 0) {
        const before = this.escapeHtml(level.polishedThesis.slice(0, idx));
        const clean = this.escapeHtml(polishedPhrase);
        const after = this.escapeHtml(level.polishedThesis.slice(idx + polishedPhrase.length));
        this.chiselSentenceEl.innerHTML = `${before}<span class="polished-span">${clean}</span>${after}`;
      } else {
        this.chiselSentenceEl.textContent = level.polishedThesis;
      }
    }
  }

  applyChiselTrim(): void {
    if (this.phase !== 'chiseling' || this.chiselDone) return;
    this.chiselDone = true;
    this.audio.play('chisel');

    const rect = this.chiselSentenceEl.getBoundingClientRect();
    this.vfx.emitChiselShavings(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5);

    this.renderChiselSentence();
    this.chiselSubtitleEl.textContent = `Polished! ${this.currentLevel.chisel.explanation}`;
    this.btnChiselTrimEl.disabled = true;
    this.btnChiselTrimEl.textContent = 'Chisel Polish Applied (+150) ✓';
    this.btnStampSealEl.textContent = 'Stamp Blueprint Seal →';
    this.btnStampSealEl.className = 'btn-primary';

    gsap.fromTo(
      this.chiselSentenceEl,
      { scale: 0.98 },
      { scale: 1, duration: 0.25, ease: 'back.out(2)' }
    );
    this.syncHandle();
  }

  stampBlueprintSeal(): void {
    if (this.phase !== 'chiseling') return;
    this.phase = 'sealed';

    const level = this.currentLevel;
    const basePoints = 300;
    const firstTryBonus = this.attemptsThisLevel === 1 ? 100 : 0;
    const chiselBonus = this.chiselDone ? 150 : 0;
    this.streak += 1;
    this.bestRunStreak = Math.max(this.bestRunStreak, this.streak);
    const streakBonus = this.streak > 1 ? (this.streak - 1) * 50 : 0;
    const roundTotal = basePoints + firstTryBonus + chiselBonus + streakBonus;

    this.score += roundTotal;
    this.updateHudStats();

    const finalThesis = this.chiselDone
      ? level.polishedThesis
      : `${this.placed.topic!.text} ${this.placed.claim!.text} ${this.placed.reasoning!.text}`;
    this.forgedTheses.push({ title: level.title, thesis: finalThesis });

    // Persist lifetime high score
    this.progress.highScore = Math.max(this.progress.highScore, this.score);
    this.progress.bestStreak = Math.max(this.progress.bestStreak, this.bestRunStreak);
    this.progress.completedBlueprints = Math.max(
      this.progress.completedBlueprints,
      this.forgedTheses.length
    );
    void saveProgress(this.progress);

    // Populate Unlocked Essay Outline modal
    this.mustEl('outline-heading').textContent = level.title;
    this.mustEl('sealed-thesis-box').textContent = `"${finalThesis}"`;

    const outlineList = this.mustEl('outline-list');
    outlineList.innerHTML = level.outline
      .map(
        (pt) => `
        <div class="outline-item">
          <div class="outline-item-title">${this.escapeHtml(pt.heading)}</div>
          <div class="outline-item-desc">${this.escapeHtml(pt.detail)}</div>
        </div>
      `
      )
      .join('');

    const breakdownEl = this.mustEl('score-breakdown');
    breakdownEl.innerHTML = [
      `<span class="score-chip">FORGE BASE +${basePoints}</span>`,
      firstTryBonus > 0 ? `<span class="score-chip">FIRST-TRY +${firstTryBonus}</span>` : '',
      chiselBonus > 0 ? `<span class="score-chip">CHISEL POLISH +${chiselBonus}</span>` : '',
      streakBonus > 0 ? `<span class="score-chip">STREAK ×${this.streak} +${streakBonus}</span>` : '',
      `<span class="score-chip"><strong>ROUND +${roundTotal}</strong></span>`,
    ]
      .filter(Boolean)
      .join('');

    const nextBtn = this.mustEl('btn-next-blueprint');
    nextBtn.textContent =
      this.levelIndex + 1 < BLUEPRINT_LEVELS.length
        ? 'Next Blueprint →'
        : 'View Master Smith Folio →';

    // Reset stamp button class for next level
    this.btnStampSealEl.className = 'btn-secondary';

    // Show modal and slam wax seal animation!
    this.outlineOverlayEl.classList.remove('hidden');
    this.audio.play('stamp');

    const sealImg = this.mustEl('wax-seal-img');
    gsap.fromTo(
      sealImg,
      { scale: 2.3, rotation: -24, opacity: 0 },
      {
        scale: 1,
        rotation: 0,
        opacity: 1,
        duration: 0.42,
        ease: 'back.out(1.7)',
        onComplete: () => {
          const r = sealImg.getBoundingClientRect();
          this.vfx.emitSealBurst(r.left + r.width / 2, r.top + r.height / 2);
        },
      }
    );

    this.syncHandle();
  }

  advanceBlueprint(): void {
    if (this.levelIndex + 1 < BLUEPRINT_LEVELS.length) {
      this.loadLevel(this.levelIndex + 1);
    } else {
      this.showSummary();
    }
  }

  private showSummary(): void {
    this.screen = 'gameover';
    this.outlineOverlayEl.classList.add('hidden');
    this.workbenchEl.classList.add('hidden');
    this.summaryOverlayEl.classList.remove('hidden');
    this.audio.play('fanfare');

    const rank =
      this.score >= 3200
        ? 'Grandmaster Essay Smith'
        : this.score >= 2400
          ? 'Master Thesis Smith'
          : 'Journeyman Thesis Smith';

    this.mustEl('summary-rank').textContent = rank;
    this.mustEl('summary-stats').innerHTML = `
      <span class="score-chip">FINAL SCORE: <strong>${this.score}</strong></span>
      <span class="score-chip">BEST SCORE: <strong>${this.progress.highScore}</strong></span>
      <span class="score-chip">BEST STREAK: <strong>${this.bestRunStreak}</strong></span>
      <span class="score-chip">BLUEPRINTS SEALED: <strong>${this.forgedTheses.length} / ${BLUEPRINT_LEVELS.length}</strong></span>
    `;

    this.mustEl('summary-theses').innerHTML = this.forgedTheses
      .map(
        (item, idx) => `
        <div class="outline-item">
          <div class="outline-item-title">${idx + 1}. ${this.escapeHtml(item.title)}</div>
          <div class="outline-item-desc">${this.escapeHtml(item.thesis)}</div>
        </div>
      `
      )
      .join('');

    this.vfx.emitSealBurst(window.innerWidth * 0.5, window.innerHeight * 0.35);
    this.syncHandle();
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  private getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      phase: this.phase,
      score: this.score,
      highScore: this.progress.highScore,
      streak: this.streak,
      lives: 3,
      levelIndex: this.levelIndex,
      totalLevels: BLUEPRINT_LEVELS.length,
      placed: {
        topic: this.placed.topic?.id ?? null,
        claim: this.placed.claim?.id ?? null,
        reasoning: this.placed.reasoning?.id ?? null,
      },
      checklist: { ...this.checklist },
      chiselDone: this.chiselDone,
      muted: this.audio.isMuted(),
      player: {
        x: Math.round(window.innerWidth * 0.5),
        y: Math.round(window.innerHeight * 0.5),
        score: this.score,
        streak: this.streak,
      },
    };
  }

  private syncHandle(): void {
    if (window.game) {
      window.game.state = this.getSnapshot();
    }
  }

  private registerWindowHandle(): void {
    const handle: GameHandle = {
      state: this.getSnapshot(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.vfx.step(1 / 60);
        }
        this.syncHandle();
      },
      pause: () => this.vfx.setPaused(true),
      resume: () => this.vfx.setPaused(false),
      startGame: () => this.startNewRun(),
      selectTile: (tileId: string, slot?: SlotKind) => {
        const found = this.currentLevel.tiles.find((t) => t.id === tileId);
        if (found) {
          this.placeTileInSlot(found, slot ?? found.kind);
        }
      },
      stressTest: () => this.runStressTest(),
      chiselTrim: () => this.applyChiselTrim(),
      stampSeal: () => this.stampBlueprintSeal(),
      nextBlueprint: () => this.advanceBlueprint(),
    };
    window.game = handle;
  }
}
