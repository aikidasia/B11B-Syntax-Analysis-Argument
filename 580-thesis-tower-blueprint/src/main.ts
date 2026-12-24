import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { SoundController } from './audio';
import { BlueprintCanvasRenderer } from './canvas/blueprintRenderer';
import { getRejectionReason, shuffleCards, TOWER_BLUEPRINTS } from './data/blueprints';
import type {
  GameHandle,
  GameScreen,
  OutlineCard,
  ProngId,
  SaveData,
  SlotRole,
  TowerBlueprint,
} from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  completedTowers: [],
  currentTowerIndex: 0,
};

const PRONG_HEX: Record<ProngId, string> = {
  1: '#f59e0b',
  2: '#10b981',
  3: '#a855f7',
};

class ThesisTowerGame {
  private canvas: HTMLCanvasElement;
  private renderer: BlueprintCanvasRenderer;
  private sound: SoundController;

  // DOM Elements
  private uiRoot: HTMLElement;
  private hudTowerCode: HTMLElement;
  private hudTowerTitle: HTMLElement;
  private hudLevel: HTMLElement;
  private hudProgress: HTMLElement;
  private hudScore: HTMLElement;
  private btnHint: HTMLButtonElement;
  private btnReset: HTMLButtonElement;
  private btnMute: HTMLButtonElement;
  private towerFrame: HTMLElement;
  private trayCount: HTMLElement;
  private trayCardsEl: HTMLElement;
  private dragGhost: HTMLElement;
  private feedbackToast: HTMLElement;
  private titleOverlay: HTMLElement;
  private btnStart: HTMLButtonElement;
  private completeOverlay: HTMLElement;
  private completeKicker: HTMLElement;
  private completeTitle: HTMLElement;
  private completeDesc: HTMLElement;
  private completeScore: HTMLElement;
  private completeAccuracy: HTMLElement;
  private completeTowers: HTMLElement;
  private btnNextTower: HTMLButtonElement;

  // Game State
  private phase: 'title' | 'playing' | 'level_complete' | 'all_complete' = 'title';
  private levelIndex = 0;
  private blueprint: TowerBlueprint = TOWER_BLUEPRINTS[0];
  private trayCards: OutlineCard[] = [];
  private placedSlots: Partial<Record<SlotRole, OutlineCard>> = {};
  private selectedCardId: string | null = null;
  private score = 0;
  private attempts = 0;
  private mistakes = 0;
  private completedTowers = new Set<string>();
  private highScore = 0;
  private paused = false;
  private toastTimer: number | null = null;
  private hintSlotId: SlotRole | null = null;
  private hintTimer: number | null = null;

  // Drag State
  private draggingCardId: string | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private isDragging = false;
  private hoveredSlotEl: HTMLElement | null = null;

  // Loop
  private rafId = 0;
  private lastFrameTs = 0;

  constructor() {
    this.canvas = document.getElementById('blueprint-canvas') as HTMLCanvasElement;
    this.renderer = new BlueprintCanvasRenderer(this.canvas);
    this.sound = new SoundController();

    this.uiRoot = document.getElementById('ui-root')!;
    this.hudTowerCode = document.getElementById('hud-tower-code')!;
    this.hudTowerTitle = document.getElementById('hud-tower-title')!;
    this.hudLevel = document.getElementById('hud-level')!;
    this.hudProgress = document.getElementById('hud-progress')!;
    this.hudScore = document.getElementById('hud-score')!;
    this.btnHint = document.getElementById('btn-hint') as HTMLButtonElement;
    this.btnReset = document.getElementById('btn-reset') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.towerFrame = document.getElementById('tower-frame')!;
    this.trayCount = document.getElementById('tray-count')!;
    this.trayCardsEl = document.getElementById('tray-cards')!;
    this.dragGhost = document.getElementById('drag-ghost')!;
    this.feedbackToast = document.getElementById('feedback-toast')!;
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    this.completeOverlay = document.getElementById('complete-overlay')!;
    this.completeKicker = document.getElementById('complete-kicker')!;
    this.completeTitle = document.getElementById('complete-title')!;
    this.completeDesc = document.getElementById('complete-desc')!;
    this.completeScore = document.getElementById('complete-score')!;
    this.completeAccuracy = document.getElementById('complete-accuracy')!;
    this.completeTowers = document.getElementById('complete-towers')!;
    this.btnNextTower = document.getElementById('btn-next-tower') as HTMLButtonElement;

    this.bindEvents();
    this.loadLevel(0, false);
    this.registerWindowHandle();
    void this.hydrateSave();

    // Update touch copy for coarse pointers
    if (window.matchMedia('(pointer: coarse)').matches) {
      const instr = document.getElementById('tray-instruction');
      if (instr) instr.textContent = 'Tap card → tap slot, or drag';
    }

    this.lastFrameTs = performance.now();
    this.rafId = requestAnimationFrame((ts) => this.tick(ts));
  }

  private async hydrateSave(): Promise<void> {
    try {
      const saved = await loadState<SaveData>('thesis_tower_save', DEFAULT_SAVE);
      if (saved && typeof saved === 'object') {
        this.highScore = Number.isFinite(saved.highScore) ? saved.highScore : 0;
        if (Array.isArray(saved.completedTowers)) {
          saved.completedTowers.forEach((id) => this.completedTowers.add(id));
        }
      }
      registerAutoSave(
        () => ({
          thesis_tower_save: this.buildSaveSnapshot(),
        }),
        { intervalMs: 15000 },
      );
    } catch {
      // Ignore storage errors
    }
  }

  private buildSaveSnapshot(): SaveData {
    return {
      schemaVersion: 1,
      highScore: Math.max(this.highScore, this.score),
      completedTowers: Array.from(this.completedTowers),
      currentTowerIndex: this.levelIndex,
    };
  }

  private persistProgress(): void {
    this.highScore = Math.max(this.highScore, this.score);
    void saveState('thesis_tower_save', this.buildSaveSnapshot());
  }

  private bindEvents(): void {
    const startFromTitle = () => {
      if (this.phase !== 'title') return;
      void this.sound.unlockAndStartBgm();
      this.sound.playClick();
      this.phase = 'playing';
      this.titleOverlay.classList.add('hidden');
      this.uiRoot.classList.remove('ui-hidden');
      requestAnimationFrame(() => this.syncCanvasLayout());
      this.updateWindowState();
    };

    this.btnStart.addEventListener('click', startFromTitle);
    this.titleOverlay.addEventListener('click', (ev) => {
      if (ev.target === this.titleOverlay) {
        startFromTitle();
      }
    });

    this.btnNextTower.addEventListener('click', () => {
      void this.sound.unlockAndStartBgm();
      this.sound.playClick();
      this.completeOverlay.classList.add('hidden');
      if (this.levelIndex + 1 < TOWER_BLUEPRINTS.length) {
        this.loadLevel(this.levelIndex + 1, true);
      } else {
        // Restart campaign from Tower 1
        this.score = 0;
        this.loadLevel(0, true);
      }
    });

    this.btnMute.addEventListener('click', () => {
      void this.sound.unlockAndStartBgm();
      const muted = this.sound.toggleMute();
      this.btnMute.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
      this.btnMute.classList.toggle('active', muted);
    });

    this.btnReset.addEventListener('click', () => {
      void this.sound.unlockAndStartBgm();
      this.sound.playSwoosh();
      this.loadLevel(this.levelIndex, true);
      this.showToast('Tower blueprint reset. Draft from Foundation to Roof!', 'info');
    });

    this.btnHint.addEventListener('click', () => {
      void this.sound.unlockAndStartBgm();
      this.sound.playClick();
      this.triggerHint();
    });

    // Global Pointer Move / Up for smooth Drag-and-Drop
    window.addEventListener('pointermove', (ev) => this.onPointerMove(ev));
    window.addEventListener('pointerup', (ev) => this.onPointerUp(ev));
    window.addEventListener('pointercancel', () => this.cancelDrag());

    // Keyboard controls
    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        this.selectedCardId = null;
        this.cancelDrag();
        this.renderTray();
      } else if (ev.key === 'm' || ev.key === 'M') {
        this.btnMute.click();
      } else if ((ev.key === 'Enter' || ev.key === ' ') && this.phase === 'title') {
        ev.preventDefault();
        startFromTitle();
      } else if (
        (ev.key === 'Enter' || ev.key === ' ') &&
        (this.phase === 'level_complete' || this.phase === 'all_complete')
      ) {
        ev.preventDefault();
        this.btnNextTower.click();
      }
    });

    window.addEventListener('resize', () => {
      this.renderer.resize();
      this.syncCanvasLayout();
    });

    const towerStage = document.getElementById('tower-stage');
    towerStage?.addEventListener('scroll', () => this.syncCanvasLayout(), { passive: true });
  }

  private loadLevel(index: number, enterPlaying: boolean): void {
    const safeIndex = ((index % TOWER_BLUEPRINTS.length) + TOWER_BLUEPRINTS.length) % TOWER_BLUEPRINTS.length;
    this.levelIndex = safeIndex;
    this.blueprint = TOWER_BLUEPRINTS[safeIndex];
    this.trayCards = shuffleCards(this.blueprint.cards, 1009 + safeIndex * 313);
    this.placedSlots = {};
    this.selectedCardId = null;
    this.attempts = 0;
    this.mistakes = 0;
    this.hintSlotId = null;

    if (enterPlaying) {
      this.phase = 'playing';
      this.titleOverlay.classList.add('hidden');
      this.completeOverlay.classList.add('hidden');
      this.uiRoot.classList.remove('ui-hidden');
    }

    this.renderAll();
    this.updateWindowState();
  }

  private renderAll(): void {
    this.renderHud();
    this.renderTower();
    this.renderTray();
    this.syncRendererState();
    requestAnimationFrame(() => this.syncCanvasLayout());
  }

  private renderHud(): void {
    const lockedCount = Object.keys(this.placedSlots).length;
    this.hudTowerCode.textContent = this.blueprint.code;
    this.hudTowerTitle.textContent = this.blueprint.title;
    this.hudLevel.textContent = `${this.levelIndex + 1}/${TOWER_BLUEPRINTS.length}`;
    this.hudProgress.textContent = `${lockedCount}/9`;
    this.hudScore.textContent = String(this.score);
    this.trayCount.textContent = String(this.trayCards.length);
  }

  private isFloorLocked(floor: 1 | 2 | 3 | 4 | 5): boolean {
    const spec = this.blueprint.floors.find((f) => f.floor === floor);
    if (!spec) return false;
    return spec.slots.every((s) => Boolean(this.placedSlots[s.id]));
  }

  private isTowerComplete(): boolean {
    return Object.keys(this.placedSlots).length >= 9;
  }

  private formatCardTextHtml(card: OutlineCard): string {
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    let html = esc(card.text);
    if (card.kind === 'thesis' && card.thesisProngs) {
      for (const p of card.thesisProngs) {
        const escapedPhrase = esc(p.phrase);
        html = html.replace(
          escapedPhrase,
          `<span class="prong-hl p${p.prong}">${escapedPhrase}</span>`,
        );
      }
    }
    return html;
  }

  private renderTower(): void {
    const complete = this.isTowerComplete();
    this.towerFrame.innerHTML = '';

    for (const floorSpec of this.blueprint.floors) {
      const floorLocked = this.isFloorLocked(floorSpec.floor);
      const row = document.createElement('div');
      row.className = 'floor-row';
      row.dataset.floor = String(floorSpec.floor);
      if (floorSpec.prong) {
        row.dataset.prong = String(floorSpec.prong);
      }
      if (floorLocked) row.classList.add('floor-locked');
      if (complete) row.classList.add('tower-complete');

      // Cable terminal node on Body floors
      if (floorSpec.prong) {
        const node = document.createElement('div');
        const topicSlotId = `topic_${floorSpec.prong}` as SlotRole;
        const isLit = Boolean(this.placedSlots.thesis && this.placedSlots[topicSlotId]);
        node.className = `cable-node p${floorSpec.prong}${isLit ? ' lit' : ''}`;
        row.appendChild(node);
      }

      const header = document.createElement('div');
      header.className = 'floor-header';

      const labelWrap = document.createElement('div');
      labelWrap.className = 'floor-label';
      labelWrap.innerHTML = `<span>${floorSpec.title}</span><span class="prong-badge ${floorSpec.badgeClass}">${floorSpec.badgeText}</span>`;

      const status = document.createElement('div');
      status.className = 'floor-status';
      status.textContent = floorLocked ? 'LOCKED ✓' : `${floorSpec.elevation}`;

      header.appendChild(labelWrap);
      header.appendChild(status);
      row.appendChild(header);

      const slotsGrid = document.createElement('div');
      slotsGrid.className = `slots-grid ${floorSpec.slots.length === 1 ? 'one-col' : 'two-col'}`;

      for (const slotSpec of floorSpec.slots) {
        const placed = this.placedSlots[slotSpec.id];
        const slotEl = document.createElement('div');
        slotEl.className = 'slot-box';
        slotEl.dataset.slot = slotSpec.id;
        if (slotSpec.prong) {
          slotEl.dataset.prong = String(slotSpec.prong);
        }
        if (placed) {
          slotEl.classList.add('locked');
          slotEl.innerHTML = `
            <div class="slot-card-tag">${slotSpec.label} · LOCKED</div>
            <div class="slot-card-text">${this.formatCardTextHtml(placed)}</div>
          `;
        } else {
          if (this.hintSlotId === slotSpec.id) {
            slotEl.classList.add('hint-pulse');
          }
          slotEl.innerHTML = `
            <div class="slot-placeholder-title">${slotSpec.label}</div>
            <div class="slot-placeholder-sub">${slotSpec.placeholder}</div>
          `;
          slotEl.addEventListener('click', () => {
            if (this.phase !== 'playing') return;
            if (this.selectedCardId) {
              this.attemptPlacement(this.selectedCardId, slotSpec.id);
            } else {
              this.sound.playClick();
              this.showToast(`Select an outline card from the Drafting Tray, then tap ${slotSpec.label}.`, 'info');
            }
          });
        }
        slotsGrid.appendChild(slotEl);
      }

      row.appendChild(slotsGrid);
      this.towerFrame.appendChild(row);
    }
  }

  private renderTray(): void {
    this.trayCardsEl.innerHTML = '';
    this.trayCount.textContent = String(this.trayCards.length);

    if (this.trayCards.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'slot-placeholder-sub';
      empty.style.padding = '16px 8px';
      empty.style.textAlign = 'center';
      empty.textContent = 'All outline cards placed!';
      this.trayCardsEl.appendChild(empty);
      return;
    }

    for (const card of this.trayCards) {
      const el = document.createElement('div');
      el.className = 'outline-card';
      el.dataset.cardId = card.id;
      if (this.selectedCardId === card.id) {
        el.classList.add('selected');
      }
      el.innerHTML = `
        <div class="card-meta">
          <span class="card-code">${card.code}</span>
          <span class="card-grip">DRAG / TAP</span>
        </div>
        <div class="card-body">${card.text}</div>
      `;

      el.addEventListener('pointerdown', (ev) => this.onCardPointerDown(ev, card, el));
      this.trayCardsEl.appendChild(el);
    }
  }

  private onCardPointerDown(ev: PointerEvent, card: OutlineCard, el: HTMLElement): void {
    if (this.phase !== 'playing') return;
    if (ev.button !== 0 && ev.pointerType === 'mouse') return;

    void this.sound.unlockAndStartBgm();
    this.draggingCardId = card.id;
    this.dragStartX = ev.clientX;
    this.dragStartY = ev.clientY;
    this.isDragging = false;
    el.setPointerCapture?.(ev.pointerId);
  }

  private onPointerMove(ev: PointerEvent): void {
    if (!this.draggingCardId) return;
    const dx = ev.clientX - this.dragStartX;
    const dy = ev.clientY - this.dragStartY;

    if (!this.isDragging && Math.hypot(dx, dy) > 8) {
      this.isDragging = true;
      const card = this.trayCards.find((c) => c.id === this.draggingCardId);
      if (card) {
        this.sound.playSwoosh();
        this.dragGhost.textContent = card.text;
        this.dragGhost.style.display = 'block';
        const srcEl = this.trayCardsEl.querySelector<HTMLElement>(`[data-card-id="${card.id}"]`);
        srcEl?.classList.add('dragging-source');
      }
    }

    if (this.isDragging) {
      this.dragGhost.style.left = `${ev.clientX}px`;
      this.dragGhost.style.top = `${ev.clientY}px`;
      this.updateHoveredSlot(ev.clientX, ev.clientY);
    }
  }

  private onPointerUp(ev: PointerEvent): void {
    if (!this.draggingCardId) return;
    const cardId = this.draggingCardId;

    if (this.isDragging) {
      const slotEl = this.findSlotAtPoint(ev.clientX, ev.clientY);
      this.cancelDrag();
      if (slotEl && slotEl.dataset.slot && !slotEl.classList.contains('locked')) {
        this.attemptPlacement(cardId, slotEl.dataset.slot as SlotRole);
      } else {
        this.sound.playSwoosh();
      }
    } else {
      // Treat as tap/click to select
      this.cancelDrag();
      this.sound.playClick();
      this.selectedCardId = this.selectedCardId === cardId ? null : cardId;
      this.renderTray();
    }
  }

  private cancelDrag(): void {
    if (this.draggingCardId) {
      const srcEl = this.trayCardsEl.querySelector<HTMLElement>(`[data-card-id="${this.draggingCardId}"]`);
      srcEl?.classList.remove('dragging-source');
    }
    this.draggingCardId = null;
    this.isDragging = false;
    this.dragGhost.style.display = 'none';
    if (this.hoveredSlotEl) {
      this.hoveredSlotEl.classList.remove('drop-hover');
      this.hoveredSlotEl = null;
    }
  }

  private findSlotAtPoint(x: number, y: number): HTMLElement | null {
    const els = document.elementsFromPoint(x, y);
    for (const el of els) {
      const slot = (el as HTMLElement).closest?.('.slot-box') as HTMLElement | null;
      if (slot) return slot;
    }
    return null;
  }

  private updateHoveredSlot(x: number, y: number): void {
    const slot = this.findSlotAtPoint(x, y);
    if (this.hoveredSlotEl && this.hoveredSlotEl !== slot) {
      this.hoveredSlotEl.classList.remove('drop-hover');
    }
    if (slot && !slot.classList.contains('locked')) {
      slot.classList.add('drop-hover');
      this.hoveredSlotEl = slot;
    } else {
      this.hoveredSlotEl = null;
    }
  }

  public attemptPlacement(cardId: string, slotId: SlotRole): boolean {
    if (this.phase !== 'playing') return false;
    if (this.placedSlots[slotId]) return false;

    const cardIndex = this.trayCards.findIndex((c) => c.id === cardId);
    if (cardIndex < 0) return false;

    const card = this.trayCards[cardIndex];
    this.attempts += 1;

    const slotEl = this.towerFrame.querySelector<HTMLElement>(`.slot-box[data-slot="${slotId}"]`);
    const floorEl = slotEl?.closest<HTMLElement>('.floor-row');
    const rect = slotEl?.getBoundingClientRect();
    const fx = rect ? rect.left + rect.width * 0.5 : window.innerWidth * 0.35;
    const fy = rect ? rect.top + rect.height * 0.5 : window.innerHeight * 0.5;

    if (card.targetSlot === slotId) {
      // Correct placement!
      this.placedSlots[slotId] = card;
      this.trayCards.splice(cardIndex, 1);
      this.selectedCardId = null;
      this.hintSlotId = null;
      this.score += 120;

      // Determine spark color & whether a thesis-to-topic cable just illuminated
      const sparkColor = card.prong ? PRONG_HEX[card.prong] : '#22d3ee';
      const cableJustLit =
        (card.kind === 'thesis' &&
          (Boolean(this.placedSlots.topic_1) ||
            Boolean(this.placedSlots.topic_2) ||
            Boolean(this.placedSlots.topic_3))) ||
        (card.kind === 'topic' && Boolean(this.placedSlots.thesis));

      this.sound.playSnap();
      if (cableJustLit) {
        this.sound.playCable();
      }
      navigator.vibrate?.(14);
      this.renderer.emitSnapSparks(fx, fy, sparkColor);

      if (card.kind === 'thesis') {
        this.showToast('3-Prong Thesis locked! Follow the Amber, Emerald, and Violet guide cables.', 'success');
      } else if (cableJustLit && card.prong) {
        this.showToast(`Prong ${card.prong} guide cable illuminated! Now link matching Evidence.`, 'success');
      } else if (card.kind === 'conclusion_synthesis') {
        this.showToast('Synthesis Conclusion verified! Roof structure locked.', 'success');
      } else {
        this.showToast('Structural card locked in!', 'success');
      }

      this.renderAll();

      if (this.isTowerComplete()) {
        this.onTowerCompleted();
      } else {
        this.updateWindowState();
      }
      return true;
    }

    // Wrong placement -> shake floor, jolting buzzer, paper swoosh reject back to tray
    this.mistakes += 1;
    this.score = Math.max(0, this.score - 25);
    this.sound.playBuzzer();
    window.setTimeout(() => this.sound.playSwoosh(), 130);
    navigator.vibrate?.([22, 35, 22]);
    this.renderer.emitRejectSparks(fx, fy);

    if (floorEl) {
      floorEl.classList.remove('shake');
      void floorEl.offsetWidth;
      floorEl.classList.add('shake');
      window.setTimeout(() => floorEl.classList.remove('shake'), 460);
    }

    const cardEl = this.trayCardsEl.querySelector<HTMLElement>(`[data-card-id="${cardId}"]`);
    if (cardEl) {
      cardEl.classList.remove('rejected-flash');
      void cardEl.offsetWidth;
      cardEl.classList.add('rejected-flash');
    }

    this.selectedCardId = null;
    this.renderHud();
    this.renderTray();
    this.showToast(getRejectionReason(card, slotId), 'error');
    this.updateWindowState();
    return false;
  }

  private triggerHint(): void {
    if (this.phase !== 'playing') return;

    // If a card is selected and has a valid target slot, highlight that slot
    let card = this.selectedCardId
      ? this.trayCards.find((c) => c.id === this.selectedCardId && c.targetSlot !== null)
      : undefined;

    if (!card) {
      // Pick logical next valid card: thesis -> hook -> topic_1..3 -> evidence_1..3 -> conclusion
      const priority: SlotRole[] = [
        'thesis',
        'hook',
        'topic_1',
        'evidence_1',
        'topic_2',
        'evidence_2',
        'topic_3',
        'evidence_3',
        'conclusion',
      ];
      for (const slot of priority) {
        if (!this.placedSlots[slot]) {
          card = this.trayCards.find((c) => c.targetSlot === slot);
          if (card) break;
        }
      }
    }

    if (!card || !card.targetSlot) return;

    this.selectedCardId = card.id;
    this.hintSlotId = card.targetSlot;
    this.renderTower();
    this.renderTray();

    const selectedEl = this.trayCardsEl.querySelector<HTMLElement>(`[data-card-id="${card.id}"]`);
    selectedEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    this.showToast(`Hint: ${card.code} fits into the highlighted gold slot!`, 'info');

    if (this.hintTimer) window.clearTimeout(this.hintTimer);
    this.hintTimer = window.setTimeout(() => {
      this.hintSlotId = null;
      this.renderTower();
    }, 3500);
  }

  private onTowerCompleted(): void {
    // Remove leftover distractor card visually after locking all 9 slots
    this.completedTowers.add(this.blueprint.id);
    const accuracy = this.attempts > 0 ? Math.round(((this.attempts - this.mistakes) / this.attempts) * 100) : 100;
    const bonus = Math.round(accuracy * 3);
    this.score += bonus;
    this.persistProgress();

    this.sound.playComplete();
    this.syncRendererState();
    this.renderHud();

    const isLast = this.levelIndex + 1 >= TOWER_BLUEPRINTS.length;
    this.phase = isLast ? 'all_complete' : 'level_complete';
    this.updateWindowState();

    // Let the glowing blueprint transformation play for 950ms before showing modal
    window.setTimeout(() => {
      if (this.phase !== 'level_complete' && this.phase !== 'all_complete') return;
      this.completeKicker.textContent = isLast
        ? 'ALL 3 ESSAY TOWERS CERTIFIED'
        : `${this.blueprint.code} · COMPLETE`;
      this.completeTitle.textContent = isLast ? 'MASTER ARCHITECT!' : 'BLUEPRINT ILLUMINATED!';
      this.completeDesc.textContent = isLast
        ? 'You engineered all three 5-paragraph essay skyscrapers with balanced thesis prongs, linked evidence, and original synthesis conclusions.'
        : `"${this.blueprint.title}" passed structural review! Every thesis prong, topic sentence, evidence link, and conclusion locked cleanly.`;
      this.completeScore.textContent = String(this.score);
      this.completeAccuracy.textContent = `${accuracy}%`;
      this.completeTowers.textContent = `${this.completedTowers.size}/${TOWER_BLUEPRINTS.length}`;
      this.btnNextTower.textContent = isLast ? 'DRAFT AGAIN' : 'NEXT BLUEPRINT';
      this.completeOverlay.classList.remove('hidden');
    }, 950);
  }

  private showToast(message: string, variant: 'error' | 'success' | 'info'): void {
    this.feedbackToast.textContent = message;
    this.feedbackToast.className = `show ${variant}`;
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.feedbackToast.classList.remove('show');
    }, 3400);
  }

  private syncRendererState(): void {
    const thesisLocked = Boolean(this.placedSlots.thesis);
    this.renderer.setState({
      thesisLocked,
      linkedProngs: {
        1: thesisLocked && Boolean(this.placedSlots.topic_1),
        2: thesisLocked && Boolean(this.placedSlots.topic_2),
        3: thesisLocked && Boolean(this.placedSlots.topic_3),
      },
      lockedFloors: {
        1: this.isFloorLocked(1),
        2: this.isFloorLocked(2),
        3: this.isFloorLocked(3),
        4: this.isFloorLocked(4),
        5: this.isFloorLocked(5),
      },
      isComplete: this.isTowerComplete(),
    });
  }

  private syncCanvasLayout(): void {
    this.renderer.syncLayout(this.towerFrame);
  }

  private tick(ts: number): void {
    const dt = Math.min((ts - this.lastFrameTs) / 1000, 0.1);
    this.lastFrameTs = ts;
    if (!this.paused) {
      this.renderer.step(dt);
      this.renderer.render();
    }
    this.rafId = requestAnimationFrame((nextTs) => this.tick(nextTs));
  }

  private getPublicScreen(): GameScreen {
    if (this.phase === 'title') return 'title';
    if (this.phase === 'all_complete') return 'gameover';
    return 'playing';
  }

  private updateWindowState(): void {
    if (!window.game) return;
    window.game.state = {
      screen: this.getPublicScreen(),
      phase: this.phase,
      score: this.score,
      lives: Math.max(0, 5 - this.mistakes),
      levelIndex: this.levelIndex,
      towerId: this.blueprint.id,
      lockedSlots: Object.keys(this.placedSlots).length,
      totalSlots: 9,
      mistakes: this.mistakes,
      player: { x: 0, y: Object.keys(this.placedSlots).length },
    };
  }

  private registerWindowHandle(): void {
    const handle: GameHandle = {
      state: {
        screen: this.getPublicScreen(),
        phase: this.phase,
        score: this.score,
        lives: 5,
        levelIndex: this.levelIndex,
        towerId: this.blueprint.id,
        lockedSlots: 0,
        totalSlots: 9,
        mistakes: 0,
        player: { x: 0, y: 0 },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds * 60));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.renderer.step(stepDt);
        }
        this.renderer.render();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
        this.lastFrameTs = performance.now();
      },
      selectLevel: (idx: number) => {
        this.loadLevel(idx, true);
      },
      placeCard: (cardId: string, slotId: SlotRole) => this.attemptPlacement(cardId, slotId),
      getCards: () => [...this.trayCards],
    };
    window.game = handle;
  }
}

async function boot(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Fallback if fonts API unavailable
  }
  new ThesisTowerGame();
}

void boot();
