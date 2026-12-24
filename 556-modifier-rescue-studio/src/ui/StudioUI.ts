import { LEVELS } from '../levels';
import { StudioAudio } from '../audio';
import { StoryboardScene } from '../scenes/StoryboardScene';
import { AssistantMood, GameStateSnapshot, LevelDef, LiteralEvalResult, PhraseTile } from '../types';

export class StudioUI {
  private audio: StudioAudio;
  private scene: StoryboardScene;

  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private levelIndex = 0;
  private score = 0;
  private timeRemaining = 180; // 3:00 studio clock
  private buggedTakes = 0;
  private scenesFixed = 0;
  private hintsUsed = 0;
  private levelHintsUsed = 0;
  private paused = false;
  private advancing = false;

  private tiles: PhraseTile[] = [];
  private selectedSupplyId: string | null = null;
  private selectedTileIndex: number | null = null;
  private highlightTileId: string | null = null;
  private lastEval!: LiteralEvalResult;

  // Pointer drag state
  private dragSource:
    | { kind: 'tile'; index: number; text: string; isModifier: boolean }
    | { kind: 'supply'; supplyId: string; text: string }
    | null = null;
  private dragMoved = false;
  private dragStartX = 0;
  private dragStartY = 0;

  // DOM elements
  private uiLayer = document.getElementById('ui-layer') as HTMLElement;
  private titleOverlay = document.getElementById('title-overlay') as HTMLElement;
  private summaryOverlay = document.getElementById('summary-overlay') as HTMLElement;
  private stageFrame = document.getElementById('stage-frame') as HTMLElement;
  private stageTitle = document.getElementById('stage-title') as HTMLElement;
  private literalBanner = document.getElementById('literal-banner') as HTMLElement;
  private hudTake = document.getElementById('hud-take') as HTMLElement;
  private hudType = document.getElementById('hud-type') as HTMLElement;
  private hudScore = document.getElementById('hud-score') as HTMLElement;
  private hudClock = document.getElementById('hud-clock') as HTMLElement;
  private directiveText = document.getElementById('directive-text') as HTMLElement;
  private sentenceGrid = document.getElementById('sentence-grid') as HTMLElement;
  private supplyTray = document.getElementById('supply-tray') as HTMLElement;
  private supplyOptionsEl = document.getElementById('supply-options') as HTMLElement;
  private assistantAvatar = document.getElementById('assistant-avatar') as HTMLElement;
  private assistantText = document.getElementById('assistant-text') as HTMLElement;
  private dragGhost = document.getElementById('drag-ghost') as HTMLElement;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnReplay = document.getElementById('btn-replay') as HTMLButtonElement;
  private btnAction = document.getElementById('btn-action') as HTMLButtonElement;
  private btnReset = document.getElementById('btn-reset') as HTMLButtonElement;
  private btnHint = document.getElementById('btn-hint') as HTMLButtonElement;
  private btnAssistSwap = document.getElementById('btn-assist-swap') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private clockInterval: number | null = null;
  private advanceTimeout: number | null = null;

  constructor(scene: StoryboardScene, audio: StudioAudio) {
    this.scene = scene;
    this.audio = audio;
    this.bindEvents();
    this.syncMuteButton();
    this.syncStageRect();
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.audio.initAndUnlock();
      this.audio.playSfx('snap');
      this.startGame();
    });

    this.btnReplay.addEventListener('click', () => {
      this.audio.initAndUnlock();
      this.audio.playSfx('snap');
      this.startGame();
    });

    this.btnAction.addEventListener('click', () => {
      this.audio.initAndUnlock();
      this.submitAction();
    });

    this.btnReset.addEventListener('click', () => {
      this.audio.initAndUnlock();
      this.audio.playSfx('pickup');
      this.loadLevel(this.levelIndex);
    });

    this.btnHint.addEventListener('click', () => {
      this.audio.initAndUnlock();
      this.triggerHint();
    });

    this.btnAssistSwap.addEventListener('click', () => {
      this.audio.initAndUnlock();
      this.audio.playSfx('snap');
      this.applySolutionTiles();
      this.setAssistant(
        'eureka',
        'I slid the phrase into place! Now hit ACTION! to roll the fixed take!'
      );
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.initAndUnlock();
      this.audio.toggleMute();
      this.syncMuteButton();
    });

    window.addEventListener('resize', () => this.syncStageRect());
    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('pointerup', (e) => this.onPointerUp(e));
    window.addEventListener('pointercancel', () => this.cancelDrag());

    this.clockInterval = window.setInterval(() => {
      if (this.screen === 'playing' && !this.paused && !this.advancing) {
        this.tickClock(1);
      }
    }, 1000);
  }

  syncStageRect(): void {
    if (!this.stageFrame) return;
    const rect = this.stageFrame.getBoundingClientRect();
    if (rect.width > 40 && rect.height > 40) {
      this.scene.updateStageRect({
        x: rect.left,
        y: rect.top,
        width: rect.width,
        height: rect.height,
      });
    }
  }

  startGame(): void {
    this.screen = 'playing';
    this.levelIndex = 0;
    this.score = 0;
    this.timeRemaining = 180;
    this.buggedTakes = 0;
    this.scenesFixed = 0;
    this.hintsUsed = 0;
    this.advancing = false;
    if (this.advanceTimeout !== null) {
      window.clearTimeout(this.advanceTimeout);
      this.advanceTimeout = null;
    }

    this.titleOverlay.classList.add('hidden');
    this.summaryOverlay.classList.add('hidden');
    this.uiLayer.style.visibility = 'visible';

    this.loadLevel(0);
    window.requestAnimationFrame(() => this.syncStageRect());
  }

  loadLevel(idx: number): void {
    const clamped = Math.max(0, Math.min(LEVELS.length - 1, idx));
    this.levelIndex = clamped;
    this.levelHintsUsed = 0;
    this.selectedTileIndex = null;
    this.highlightTileId = null;
    this.advancing = false;
    this.btnAssistSwap.classList.remove('visible');

    const level = this.currentLevel();
    this.tiles = level.initialTiles.map((t) => ({ ...t }));
    this.selectedSupplyId = level.supplyOptions ? level.supplyOptions[0].id : null;

    this.hudTake.textContent = `TAKE ${this.levelIndex + 1} / ${LEVELS.length}`;
    this.hudType.textContent = level.kind === 'dangling' ? 'DANGLING MODIFIER' : 'MISPLACED MODIFIER';
    this.hudType.classList.toggle('dangling', level.kind === 'dangling');
    this.stageTitle.textContent = level.title;
    this.directiveText.textContent = level.directive;

    this.setAssistant(
      'helpful',
      level.kind === 'dangling'
        ? 'That opening modifier is dangling! Pick the true subject from the tray below.'
        : 'Drag or tap tiles to move the yellow modifier next to what it actually describes!'
    );

    this.updateClockDisplay();
    this.updateScoreDisplay();
    this.renderWorkspace();
    this.evaluateAndSyncStage();
    window.requestAnimationFrame(() => this.syncStageRect());
  }

  private currentLevel(): LevelDef {
    return LEVELS[this.levelIndex];
  }

  private renderWorkspace(): void {
    const level = this.currentLevel();
    this.sentenceGrid.innerHTML = '';

    this.tiles.forEach((tile, index) => {
      const slot = document.createElement('div');
      slot.className = 'phrase-slot';
      slot.dataset.slotIndex = String(index);

      const tileEl = document.createElement('div');
      tileEl.className = 'phrase-tile';
      if (tile.isModifier) tileEl.classList.add('modifier-tile');
      if (tile.locked) tileEl.classList.add('locked-tile');
      if (tile.isSubjectSlot) tileEl.classList.add('subject-slot-tile');
      if (this.selectedTileIndex === index) tileEl.classList.add('selected');
      if (this.highlightTileId === tile.id) tileEl.classList.add('hint-glow');

      // Format display capitalization cleanly based on slot position
      let displayText = tile.text;
      if (index === 0) {
        displayText = displayText.charAt(0).toUpperCase() + displayText.slice(1);
      } else if (
        displayText.startsWith('The ') ||
        displayText.startsWith('A ') ||
        displayText.startsWith('Wearing ')
      ) {
        displayText = displayText.charAt(0).toLowerCase() + displayText.slice(1);
      }

      if (tile.isModifier) {
        const tag = document.createElement('span');
        tag.className = 'tile-tag';
        tag.textContent = 'MOD';
        tileEl.appendChild(tag);
      }

      const txt = document.createElement('span');
      txt.textContent = displayText;
      tileEl.appendChild(txt);

      if (!tile.locked && level.kind === 'misplaced') {
        tileEl.addEventListener('pointerdown', (e) => {
          this.audio.initAndUnlock();
          this.startTileDrag(e, index, displayText, Boolean(tile.isModifier));
        });
      } else if (tile.isSubjectSlot) {
        slot.dataset.subjectDrop = 'true';
      }

      slot.appendChild(tileEl);
      this.sentenceGrid.appendChild(slot);
    });

    const period = document.createElement('span');
    period.className = 'sentence-period';
    period.textContent = '.';
    this.sentenceGrid.appendChild(period);

    // Subject Supply Tray for dangling modifier levels
    if (level.kind === 'dangling' && level.supplyOptions) {
      this.supplyTray.classList.add('visible');
      this.supplyOptionsEl.innerHTML = '';
      level.supplyOptions.forEach((opt) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'supply-chip';
        if (this.selectedSupplyId === opt.id) chip.classList.add('active-choice');
        chip.textContent = opt.text;
        chip.addEventListener('pointerdown', (e) => {
          this.audio.initAndUnlock();
          this.startSupplyDrag(e, opt.id, opt.text);
        });
        this.supplyOptionsEl.appendChild(chip);
      });
    } else {
      this.supplyTray.classList.remove('visible');
    }
  }

  private startTileDrag(e: PointerEvent, index: number, text: string, isModifier: boolean): void {
    if (this.advancing) return;
    e.preventDefault();
    this.dragSource = { kind: 'tile', index, text, isModifier };
    this.dragMoved = false;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.audio.playSfx('pickup');
  }

  private startSupplyDrag(e: PointerEvent, supplyId: string, text: string): void {
    if (this.advancing) return;
    e.preventDefault();
    this.dragSource = { kind: 'supply', supplyId, text };
    this.dragMoved = false;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.audio.playSfx('pickup');
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.dragSource) return;
    const dx = e.clientX - this.dragStartX;
    const dy = e.clientY - this.dragStartY;
    if (!this.dragMoved && Math.hypot(dx, dy) > 8) {
      this.dragMoved = true;
      this.dragGhost.textContent = this.dragSource.text;
      this.dragGhost.className =
        'phrase-tile' +
        (this.dragSource.kind === 'tile' && this.dragSource.isModifier ? ' modifier-tile' : '');
      this.dragGhost.style.display = 'inline-flex';
    }
    if (this.dragMoved) {
      this.dragGhost.style.left = `${e.clientX}px`;
      this.dragGhost.style.top = `${e.clientY}px`;
      this.highlightDropTarget(e.clientX, e.clientY);
    }
  }

  private highlightDropTarget(cx: number, cy: number): void {
    const slots = this.sentenceGrid.querySelectorAll('.phrase-slot');
    slots.forEach((el) => {
      const r = el.getBoundingClientRect();
      const hit = cx >= r.left - 8 && cx <= r.right + 8 && cy >= r.top - 12 && cy <= r.bottom + 12;
      el.classList.toggle('drop-hover', hit);
    });
  }

  private onPointerUp(e: PointerEvent): void {
    if (!this.dragSource) return;
    const source = this.dragSource;
    const moved = this.dragMoved;
    this.cancelDrag();

    if (source.kind === 'supply') {
      // Tap OR drop onto sentence grid applies the subject option immediately!
      this.applySupplyChoice(source.supplyId);
      return;
    }

    // Tile drag or click-to-swap
    if (moved) {
      const targetIndex = this.findDropSlotIndex(e.clientX, e.clientY);
      if (targetIndex !== null && targetIndex !== source.index) {
        this.moveTile(source.index, targetIndex);
      }
      this.selectedTileIndex = null;
    } else {
      // Tap/Click-to-select & tap-target-to-move
      if (this.selectedTileIndex === null) {
        this.selectedTileIndex = source.index;
        this.renderWorkspace();
      } else if (this.selectedTileIndex === source.index) {
        this.selectedTileIndex = null;
        this.renderWorkspace();
      } else {
        this.moveTile(this.selectedTileIndex, source.index);
        this.selectedTileIndex = null;
      }
    }
  }

  private cancelDrag(): void {
    this.dragSource = null;
    this.dragMoved = false;
    this.dragGhost.style.display = 'none';
    this.sentenceGrid.querySelectorAll('.drop-hover').forEach((el) => el.classList.remove('drop-hover'));
  }

  private findDropSlotIndex(cx: number, cy: number): number | null {
    const slots = Array.from(this.sentenceGrid.querySelectorAll('.phrase-slot')) as HTMLElement[];
    for (const slot of slots) {
      const r = slot.getBoundingClientRect();
      if (cx >= r.left - 10 && cx <= r.right + 10 && cy >= r.top - 18 && cy <= r.bottom + 18) {
        const idx = Number(slot.dataset.slotIndex);
        if (!Number.isNaN(idx) && !this.tiles[idx]?.locked) return idx;
      }
    }
    return null;
  }

  private moveTile(fromIndex: number, toIndex: number): void {
    if (this.tiles[fromIndex]?.locked || this.tiles[toIndex]?.locked) return;
    const [moved] = this.tiles.splice(fromIndex, 1);
    this.tiles.splice(toIndex, 0, moved);
    this.highlightTileId = null;
    this.audio.playSfx('snap');
    this.renderWorkspace();
    this.evaluateAndSyncStage();
  }

  private applySupplyChoice(supplyId: string): void {
    const level = this.currentLevel();
    const opt = level.supplyOptions?.find((o) => o.id === supplyId);
    if (!opt) return;
    this.selectedSupplyId = supplyId;
    const subjTile = this.tiles.find((t) => t.isSubjectSlot);
    if (subjTile) subjTile.text = opt.text;
    this.highlightTileId = null;
    this.audio.playSfx('snap');
    this.renderWorkspace();
    this.evaluateAndSyncStage();
  }

  private evaluateAndSyncStage(): void {
    const level = this.currentLevel();
    this.lastEval = level.evaluate(this.tiles, this.selectedSupplyId);
    this.scene.setSceneState(level.backdrop, this.lastEval.sceneVariant);

    this.literalBanner.textContent = this.lastEval.literalCaption;
    this.literalBanner.classList.toggle('fixed', this.lastEval.isFixed);
    this.literalBanner.classList.toggle('bugged', !this.lastEval.isFixed);
  }

  submitAction(): void {
    if (this.screen !== 'playing' || this.advancing) return;
    const result = this.lastEval;

    if (result.isFixed) {
      this.advancing = true;
      this.scenesFixed += 1;
      const bonus = Math.max(100, 250 - this.levelHintsUsed * 50);
      this.score += bonus;
      this.updateScoreDisplay();

      this.audio.playSfx('fixed');
      this.scene.triggerStamp('fixed');
      this.setAssistant('eureka', this.currentLevel().fixedExplanation);

      this.advanceTimeout = window.setTimeout(() => {
        if (this.levelIndex + 1 < LEVELS.length) {
          this.loadLevel(this.levelIndex + 1);
        } else {
          this.finishGame(true);
        }
      }, 1550);
    } else {
      this.buggedTakes += 1;
      this.tickClock(10);
      this.flashClockPenalty();
      this.highlightTileId = result.highlightTileId;
      this.renderWorkspace();

      this.audio.playSfx('bugged');
      this.scene.triggerStamp('bugged', '-10s');
      this.setAssistant('shocked', result.diagnosis);
    }
  }

  private triggerHint(): void {
    if (this.screen !== 'playing' || this.advancing) return;
    this.hintsUsed += 1;
    this.levelHintsUsed += 1;
    this.highlightTileId = this.lastEval.highlightTileId;
    this.audio.playSfx('hint');
    this.setAssistant('eureka', this.currentLevel().hintText);
    if (this.levelHintsUsed >= 2) {
      this.btnAssistSwap.classList.add('visible');
    }
    this.renderWorkspace();
  }

  applySolutionTiles(): void {
    const level = this.currentLevel();
    const sol = level.getSolution();
    if (level.kind === 'dangling' && sol.supplyId) {
      this.applySupplyChoice(sol.supplyId);
      return;
    }
    const byId = new Map(this.tiles.map((t) => [t.id, t]));
    this.tiles = sol.tileOrder.map((id) => byId.get(id)!).filter(Boolean);
    this.highlightTileId = null;
    this.renderWorkspace();
    this.evaluateAndSyncStage();
  }

  private setAssistant(mood: AssistantMood, text: string): void {
    this.assistantAvatar.className = 'assistant-avatar' + (mood === 'helpful' ? '' : ` ${mood}`);
    this.assistantText.textContent = `SKETCH: ${text}`;
  }

  tickClock(seconds: number): void {
    this.timeRemaining = Math.max(0, this.timeRemaining - seconds);
    this.updateClockDisplay();
    if (this.timeRemaining <= 0 && this.screen === 'playing') {
      this.finishGame(false);
    }
  }

  private flashClockPenalty(): void {
    this.hudClock.classList.add('penalty');
    window.setTimeout(() => this.hudClock.classList.remove('penalty'), 550);
  }

  private formatClock(sec: number): string {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  private updateClockDisplay(): void {
    this.hudClock.textContent = this.formatClock(this.timeRemaining);
  }

  private updateScoreDisplay(): void {
    this.hudScore.textContent = `★ ${this.score}`;
  }

  private syncMuteButton(): void {
    this.btnMute.textContent = this.audio.isMuted() ? '🔇 MUTE' : '🔊 SFX';
  }

  private finishGame(won: boolean): void {
    this.screen = 'gameover';
    this.advancing = false;
    const heading = document.getElementById('summary-heading') as HTMLElement;
    const sub = document.getElementById('summary-sub') as HTMLElement;
    const statFixed = document.getElementById('stat-fixed') as HTMLElement;
    const statScore = document.getElementById('stat-score') as HTMLElement;
    const statTime = document.getElementById('stat-time') as HTMLElement;

    heading.textContent = won ? "THAT'S A WRAP!" : 'STUDIO CLOCK EXPIRED!';
    sub.textContent = won
      ? 'Every misplaced and dangling modifier is right next to its true subject—bravo, Clarity Director!'
      : 'Great effort! Give the studio another run to rescue every animated scene.';
    statFixed.textContent = `${this.scenesFixed} / ${LEVELS.length}`;
    statScore.textContent = String(this.score);
    statTime.textContent = this.formatClock(this.timeRemaining);

    this.summaryOverlay.classList.remove('hidden');
  }

  setPaused(p: boolean): void {
    this.paused = p;
  }

  getStateSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      levelIndex: this.levelIndex,
      totalLevels: LEVELS.length,
      score: this.score,
      lives: Math.max(0, Math.ceil(this.timeRemaining / 30)),
      timeRemaining: this.timeRemaining,
      buggedTakes: this.buggedTakes,
      scenesFixed: this.scenesFixed,
      currentVariant: this.lastEval?.sceneVariant ?? 'lvl1_absurd_rain',
      isCurrentSentenceFixed: this.lastEval?.isFixed ?? false,
      player: {
        role: 'Clarity Director',
        hintsUsed: this.hintsUsed,
      },
    };
  }

  dispose(): void {
    if (this.clockInterval !== null) window.clearInterval(this.clockInterval);
    if (this.advanceTimeout !== null) window.clearTimeout(this.advanceTimeout);
  }
}
