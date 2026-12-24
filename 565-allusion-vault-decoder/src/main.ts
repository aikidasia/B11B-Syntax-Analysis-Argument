import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { VaultAudio } from './audio';
import { CASES, ORIGINS } from './data/cases';
import { DeskCanvas, type Point, type RenderedLink } from './deskCanvas';
import type {
  AllusionTarget,
  CaseData,
  CaseResult,
  CompletedLink,
  GameStateSnapshot,
  ScreenMode,
} from './types';

const BEST_SCORE_KEY = 'allusion_vault_best_score_v1';
const MAX_FLASHLIGHT = 3;

interface ActiveDrag {
  allusionId: string;
  pointerId: number;
  startX: number;
  startY: number;
  curX: number;
  curY: number;
  moved: boolean;
  hoveredOriginId: string | null;
}

class AllusionVaultGame {
  private readonly audio = new VaultAudio();
  private readonly canvas: DeskCanvas;

  private screen: ScreenMode = 'title';
  private paused = false;
  private rafId = 0;
  private lastTs = 0;

  private caseIndex = 0;
  private score = 0;
  private bestScore = 0;
  private flashlightCharges = MAX_FLASHLIGHT;
  private cluesUsedInCase = 0;
  private mistakesInCase = 0;
  private caseSolved = false;

  private selectedAllusionId: string | null = null;
  private decodingAllusionId: string | null = null;
  private links = new Map<string, CompletedLink>();
  private eliminatedDecoys = new Set<string>();
  private revealedClueText: string | null = null;
  private results: CaseResult[] = [];
  private activeDrag: ActiveDrag | null = null;
  private stampTimeout = 0;
  private kbFocusIndex = 0;

  // DOM references
  private readonly rootEl: HTMLElement;
  private readonly titleOverlay: HTMLElement;
  private readonly deskWorkspace: HTMLElement;
  private readonly pressOverlay: HTMLElement;

  private readonly hudCase: HTMLElement;
  private readonly hudScore: HTMLElement;
  private readonly hudBest: HTMLElement;
  private readonly hudFlashBtn: HTMLButtonElement;
  private readonly hudFlashCount: HTMLElement;
  private readonly hudMuteBtn: HTMLButtonElement;

  private readonly clippingEl: HTMLElement;
  private readonly clipCaseNum: HTMLElement;
  private readonly clipSection: HTMLElement;
  private readonly clipHeadline: HTMLElement;
  private readonly clipByline: HTMLElement;
  private readonly clipPassage: HTMLElement;
  private readonly clipStepBanner: HTMLElement;
  private readonly clueBanner: HTMLElement;
  private readonly stampOverlay: HTMLElement;
  private readonly errorStampEl: HTMLElement;

  private readonly drawerGrid: HTMLElement;
  private readonly decodePanel: HTMLElement;
  private readonly decodeHeader: HTMLElement;
  private readonly decodeOriginPill: HTMLElement;
  private readonly decodeChoicesEl: HTMLElement;
  private readonly decodeFeedback: HTMLElement;

  private readonly caseSolvedBar: HTMLElement;
  private readonly solvedInsightText: HTMLElement;
  private readonly nextCaseBtn: HTMLButtonElement;

  private readonly pressScoreEl: HTMLElement;
  private readonly pressRankEl: HTMLElement;
  private readonly pressBestEl: HTMLElement;
  private readonly pressEditionList: HTMLElement;

  constructor() {
    this.rootEl = this.mustEl('app');
    const bgCanvas = this.mustEl('bg-canvas') as HTMLCanvasElement;
    const fxCanvas = this.mustEl('fx-canvas') as HTMLCanvasElement;
    this.canvas = new DeskCanvas(bgCanvas, fxCanvas);

    this.titleOverlay = this.mustEl('title-overlay');
    this.deskWorkspace = this.mustEl('desk-workspace');
    this.pressOverlay = this.mustEl('press-overlay');

    this.hudCase = this.mustEl('hud-case');
    this.hudScore = this.mustEl('hud-score');
    this.hudBest = this.mustEl('hud-best');
    this.hudFlashBtn = this.mustEl('btn-flashlight') as HTMLButtonElement;
    this.hudFlashCount = this.mustEl('hud-flash-count');
    this.hudMuteBtn = this.mustEl('btn-mute') as HTMLButtonElement;

    this.clippingEl = this.mustEl('news-clipping');
    this.clipCaseNum = this.mustEl('clip-case-num');
    this.clipSection = this.mustEl('clip-section');
    this.clipHeadline = this.mustEl('clip-headline');
    this.clipByline = this.mustEl('clip-byline');
    this.clipPassage = this.mustEl('clip-passage');
    this.clipStepBanner = this.mustEl('clip-step-banner');
    this.clueBanner = this.mustEl('clue-banner');
    this.stampOverlay = this.mustEl('stamp-decoded');
    this.errorStampEl = this.mustEl('stamp-error');

    this.drawerGrid = this.mustEl('drawer-grid');
    this.decodePanel = this.mustEl('decode-panel');
    this.decodeHeader = this.mustEl('decode-header');
    this.decodeOriginPill = this.mustEl('decode-origin-pill');
    this.decodeChoicesEl = this.mustEl('decode-choices');
    this.decodeFeedback = this.mustEl('decode-feedback');

    this.caseSolvedBar = this.mustEl('case-solved-bar');
    this.solvedInsightText = this.mustEl('solved-insight-text');
    this.nextCaseBtn = this.mustEl('btn-next-case') as HTMLButtonElement;

    this.pressScoreEl = this.mustEl('press-score');
    this.pressRankEl = this.mustEl('press-rank');
    this.pressBestEl = this.mustEl('press-best');
    this.pressEditionList = this.mustEl('press-edition-list');

    this.bindEvents();
    this.exposeWindowHandle();
    void this.hydrateBestScore();
    this.updateMuteButton();
    this.renderCase();
    this.syncScreens();
    this.startLoop();
  }

  private mustEl(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing required element #${id}`);
    return el;
  }

  private async hydrateBestScore(): Promise<void> {
    this.bestScore = await loadState<number>(BEST_SCORE_KEY, 0);
    this.updateHud();
  }

  private bindEvents(): void {
    const startBtn = this.mustEl('btn-start');
    startBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.startNewRun();
    });

    // Allow keyboard start + full keyboard play (Arrows/WASD + Enter/Space, F flashlight, M mute)
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.startNewRun();
        return;
      }
      if (this.screen !== 'playing') return;

      const key = e.key.toLowerCase();
      if (key === 'f') {
        this.useFlashlight();
      } else if (key === 'm') {
        this.toggleMute();
      } else if (
        key === 'arrowdown' ||
        key === 'arrowup' ||
        key === 'arrowright' ||
        key === 'arrowleft' ||
        key === 'w' ||
        key === 's' ||
        key === 'a' ||
        key === 'd'
      ) {
        e.preventDefault();
        const delta = key === 'arrowup' || key === 'arrowleft' || key === 'w' || key === 'a' ? -1 : 1;
        this.moveKeyboardFocus(delta);
      } else if (key === 'enter' || key === ' ') {
        e.preventDefault();
        this.activateKeyboardFocus();
      }
    });

    this.hudFlashBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.useFlashlight();
    });

    this.hudMuteBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.toggleMute();
    });

    this.nextCaseBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.advanceCase();
    });

    const replayBtn = this.mustEl('btn-replay');
    replayBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.startNewRun();
    });

    window.addEventListener('resize', () => {
      this.canvas.resize();
      this.recomputeLinkGeometry();
    });

    // Global pointer move/up for smooth neon wire dragging
    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('pointerup', (e) => this.onPointerUp(e));
    window.addEventListener('pointercancel', (e) => this.onPointerUp(e));
  }

  private toggleMute(): void {
    this.audio.toggleMute();
    this.updateMuteButton();
  }

  private updateMuteButton(): void {
    const muted = this.audio.isMuted();
    this.hudMuteBtn.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
    this.hudMuteBtn.setAttribute('aria-pressed', String(muted));
  }

  private get currentCase(): CaseData {
    return CASES[Math.min(this.caseIndex, CASES.length - 1)];
  }

  private startNewRun(): void {
    this.screen = 'playing';
    this.caseIndex = 0;
    this.score = 0;
    this.results = [];
    this.audio.playPaper();
    this.loadCase(0);
    this.syncScreens();
  }

  private loadCase(index: number): void {
    this.caseIndex = index;
    this.flashlightCharges = MAX_FLASHLIGHT;
    this.cluesUsedInCase = 0;
    this.mistakesInCase = 0;
    this.caseSolved = false;
    this.links.clear();
    this.eliminatedDecoys.clear();
    this.revealedClueText = null;
    this.activeDrag = null;
    this.decodingAllusionId = null;
    this.selectedAllusionId = this.currentCase.allusions[0]?.id ?? null;

    this.stampOverlay.classList.remove('visible', 'slam');
    this.errorStampEl.classList.remove('visible');
    this.caseSolvedBar.classList.add('hidden');
    this.decodePanel.classList.add('hidden');
    this.clueBanner.classList.add('hidden');
    this.canvas.setDragLine(null);

    this.renderCase();
    this.updateHud();
    requestAnimationFrame(() => this.recomputeLinkGeometry());
  }

  private syncScreens(): void {
    this.titleOverlay.classList.toggle('hidden', this.screen !== 'title');
    this.deskWorkspace.classList.toggle('blurred', this.screen !== 'playing');
    this.pressOverlay.classList.toggle('hidden', this.screen !== 'gameover');
    this.updateHud();
    if (this.screen === 'playing') {
      requestAnimationFrame(() => {
        this.canvas.resize();
        this.recomputeLinkGeometry();
      });
    }
  }

  private updateHud(): void {
    this.hudCase.textContent = `CASE ${this.caseIndex + 1} / ${CASES.length}`;
    this.hudScore.textContent = String(this.score);
    this.hudBest.textContent = String(Math.max(this.bestScore, this.score));
    this.hudFlashCount.textContent = `${this.flashlightCharges}/${MAX_FLASHLIGHT}`;
    this.hudFlashBtn.disabled =
      this.screen !== 'playing' || this.caseSolved || this.flashlightCharges <= 0;
  }

  private renderCase(): void {
    const c = this.currentCase;
    this.clipCaseNum.textContent = c.caseNumber;
    this.clipSection.textContent = c.sectionTag;
    this.clipHeadline.textContent = c.headline;
    this.clipByline.textContent = c.byline;

    // Build passage with interactive highlighted allusion buttons
    this.clipPassage.innerHTML = '';
    const parts = c.passageTemplate.split(/(\{\{a\d+\}\})/g);
    for (const part of parts) {
      const match = part.match(/^\{\{(a\d+)\}\}$/);
      if (!match) {
        this.clipPassage.appendChild(document.createTextNode(part));
        continue;
      }
      const id = match[1];
      const target = c.allusions.find((a) => a.id === id);
      if (!target) continue;

      const linkState = this.links.get(id);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'allusion-chip';
      chip.dataset.allusionId = id;
      chip.style.setProperty('--chip-color', target.color);
      if (this.selectedAllusionId === id && !linkState?.decoded) {
        chip.classList.add('selected');
      }
      if (linkState) {
        chip.classList.add('linked');
      }
      if (linkState?.decoded) {
        chip.classList.add('decoded');
      }

      const labelSpan = document.createElement('span');
      labelSpan.className = 'chip-text';
      labelSpan.textContent = target.phrase;

      const pin = document.createElement('span');
      pin.className = 'chip-pin';
      pin.setAttribute('aria-hidden', 'true');

      chip.appendChild(labelSpan);
      chip.appendChild(pin);

      chip.addEventListener('pointerdown', (e) => this.onAllusionPointerDown(e, target));
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onAllusionClick(target);
      });

      this.clipPassage.appendChild(chip);
    }

    // Update step instruction banner
    this.updateStepBanner();

    // Clue banner
    if (this.revealedClueText) {
      this.clueBanner.textContent = `VAULT FLASHLIGHT: ${this.revealedClueText}`;
      this.clueBanner.classList.remove('hidden');
    } else {
      this.clueBanner.classList.add('hidden');
    }

    // Render archive drawer cards
    this.renderDrawer();
    this.recomputeLinkGeometry();
  }

  private updateStepBanner(): void {
    const c = this.currentCase;
    const total = c.allusions.length;
    const decodedCount = Array.from(this.links.values()).filter((l) => l.decoded).length;
    const isTouch = window.matchMedia('(pointer: coarse)').matches;

    if (this.caseSolved) {
      this.clipStepBanner.textContent = 'DOSSIER VERIFIED & ARCHIVED — READY FOR NEXT CASE';
      this.clipStepBanner.className = 'step-banner solved';
      return;
    }

    if (this.decodingAllusionId) {
      const target = c.allusions.find((a) => a.id === this.decodingAllusionId);
      this.clipStepBanner.textContent = `STEP 2 OF 2: DECODE IMPLIED MEANING FOR "${target?.phrase.toUpperCase() ?? ''}"`;
      this.clipStepBanner.className = 'step-banner decode';
      return;
    }

    const active = c.allusions.find((a) => a.id === this.selectedAllusionId);
    const verb = isTouch ? 'Tap or drag' : 'Drag or click';
    this.clipStepBanner.textContent = active
      ? `STEP 1 OF 2 (${decodedCount}/${total}): ${verb} "${active.phrase}" → matching Archive Card`
      : `STEP 1 OF 2 (${decodedCount}/${total}): Select a highlighted allusion to link`;
    this.clipStepBanner.className = 'step-banner link';
  }

  private renderDrawer(): void {
    const c = this.currentCase;
    this.drawerGrid.innerHTML = '';

    for (const originId of c.drawerOriginIds) {
      const origin = ORIGINS[originId];
      if (!origin) continue;

      const linkedEntry = Array.from(this.links.values()).find((l) => l.originId === originId);
      const isEliminated = this.eliminatedDecoys.has(originId);

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'archive-card';
      card.dataset.originId = originId;
      card.style.setProperty('--accent', origin.accentColor);
      if (linkedEntry) card.classList.add('linked');
      if (linkedEntry?.decoded) card.classList.add('decoded');
      if (isEliminated) card.classList.add('eliminated');

      const pin = document.createElement('span');
      pin.className = 'card-pin';
      pin.setAttribute('aria-hidden', 'true');

      const medWrap = document.createElement('div');
      medWrap.className = 'medallion-wrap';
      const img = document.createElement('img');
      img.src = origin.medallionPath;
      img.alt = origin.title;
      img.draggable = false;
      medWrap.appendChild(img);

      const body = document.createElement('div');
      body.className = 'card-body';

      const meta = document.createElement('div');
      meta.className = 'card-meta';
      meta.textContent = `${origin.category.toUpperCase()} • ${origin.era}`;

      const title = document.createElement('div');
      title.className = 'card-title';
      title.textContent = origin.title;

      const summary = document.createElement('p');
      summary.className = 'card-summary';
      summary.textContent = origin.summary;

      body.appendChild(meta);
      body.appendChild(title);
      body.appendChild(summary);

      card.appendChild(pin);
      card.appendChild(medWrap);
      card.appendChild(body);

      card.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.onArchiveCardClick(originId);
      });

      this.drawerGrid.appendChild(card);
    }
  }

  private onAllusionPointerDown(e: PointerEvent, target: AllusionTarget): void {
    if (this.screen !== 'playing' || this.caseSolved) return;
    this.audio.unlockAndStartBgm();

    const existing = this.links.get(target.id);
    if (existing?.decoded) return;
    if (existing && !existing.decoded) {
      this.openDecodePanel(target);
      return;
    }

    this.selectedAllusionId = target.id;
    this.audio.playLinkHum();

    const startPt = this.getAllusionPinPoint(target.id) ?? { x: e.clientX, y: e.clientY };
    this.activeDrag = {
      allusionId: target.id,
      pointerId: e.pointerId,
      startX: startPt.x,
      startY: startPt.y,
      curX: e.clientX,
      curY: e.clientY,
      moved: false,
      hoveredOriginId: null,
    };

    this.highlightSelectedAllusion();
    this.updateStepBanner();
  }

  private onAllusionClick(target: AllusionTarget): void {
    if (this.screen !== 'playing' || this.caseSolved) return;
    const existing = this.links.get(target.id);
    if (existing?.decoded) return;
    if (existing && !existing.decoded) {
      this.openDecodePanel(target);
      return;
    }
    this.selectedAllusionId = target.id;
    this.highlightSelectedAllusion();
    this.updateStepBanner();
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.activeDrag || e.pointerId !== this.activeDrag.pointerId) return;
    const dx = e.clientX - this.activeDrag.startX;
    const dy = e.clientY - this.activeDrag.startY;
    if (Math.hypot(dx, dy) > 8) {
      this.activeDrag.moved = true;
    }
    this.activeDrag.curX = e.clientX;
    this.activeDrag.curY = e.clientY;

    const hoveredOriginId = this.hitTestOriginCard(e.clientX, e.clientY);
    this.activeDrag.hoveredOriginId = hoveredOriginId;
    this.updateCardHoverStates(hoveredOriginId);

    const target = this.currentCase.allusions.find((a) => a.id === this.activeDrag?.allusionId);
    if (target && this.activeDrag.moved) {
      const from = this.getAllusionPinPoint(target.id) ?? {
        x: this.activeDrag.startX,
        y: this.activeDrag.startY,
      };
      const hoveredTarget = hoveredOriginId ? this.getCardPinPoint(hoveredOriginId) : null;
      this.canvas.setDragLine({
        from,
        to: { x: e.clientX, y: e.clientY },
        color: target.color,
        hoveredTarget,
      });
    }
  }

  private onPointerUp(e: PointerEvent): void {
    if (!this.activeDrag || e.pointerId !== this.activeDrag.pointerId) return;
    const drag = this.activeDrag;
    this.activeDrag = null;
    this.canvas.setDragLine(null);
    this.updateCardHoverStates(null);

    if (drag.moved) {
      const dropOriginId = this.hitTestOriginCard(e.clientX, e.clientY);
      if (dropOriginId) {
        this.attemptLink(drag.allusionId, dropOriginId);
      }
    }
  }

  private onArchiveCardClick(originId: string): void {
    if (this.screen !== 'playing' || this.caseSolved || this.decodingAllusionId) return;
    if (this.eliminatedDecoys.has(originId)) return;

    // Pick selected allusion or first unlinked allusion
    let targetId = this.selectedAllusionId;
    if (!targetId || this.links.has(targetId)) {
      const nextUnlinked = this.currentCase.allusions.find((a) => !this.links.has(a.id));
      targetId = nextUnlinked?.id ?? null;
    }
    if (!targetId) return;

    this.attemptLink(targetId, originId);
  }

  private attemptLink(allusionId: string, originId: string): boolean {
    const target = this.currentCase.allusions.find((a) => a.id === allusionId);
    if (!target) return false;
    if (this.links.has(allusionId)) return false;

    const cardEl = this.drawerGrid.querySelector<HTMLElement>(
      `.archive-card[data-origin-id="${originId}"]`
    );

    if (target.originId === originId) {
      this.links.set(allusionId, {
        allusionId,
        originId,
        color: target.color,
        decoded: false,
      });
      this.score += 100;
      this.audio.playLinkSnap();
      navigator.vibrate?.(18);

      const pinPt = this.getCardPinPoint(originId);
      if (pinPt) {
        this.canvas.spawnBurst(pinPt, target.color, 22);
      }

      this.renderCase();
      this.openDecodePanel(target);
      this.updateHud();
      return true;
    }

    // Mismatched link -> noisy typewriter error stamp + shake
    this.mistakesInCase += 1;
    this.score = Math.max(0, this.score - 25);
    this.audio.playError();
    navigator.vibrate?.([20, 35, 25]);
    this.triggerTypewriterError(cardEl);
    this.updateHud();
    return false;
  }

  private triggerTypewriterError(cardEl: HTMLElement | null): void {
    this.clippingEl.classList.remove('shake');
    void this.clippingEl.offsetWidth;
    this.clippingEl.classList.add('shake');

    if (cardEl) {
      cardEl.classList.remove('card-error');
      void cardEl.offsetWidth;
      cardEl.classList.add('card-error');
      const pt = this.getCardPinPoint(cardEl.dataset.originId || '');
      if (pt) this.canvas.spawnBurst(pt, '#ff4d4d', 14);
    }

    this.errorStampEl.textContent = this.mistakesInCase % 2 === 1 ? 'MISFILED // ERR' : 'WRONG ARCHIVE';
    this.errorStampEl.classList.remove('visible');
    void this.errorStampEl.offsetWidth;
    this.errorStampEl.classList.add('visible');

    window.clearTimeout(this.stampTimeout);
    this.stampTimeout = window.setTimeout(() => {
      this.errorStampEl.classList.remove('visible');
    }, 950);
  }

  private openDecodePanel(target: AllusionTarget): void {
    this.decodingAllusionId = target.id;
    const origin = ORIGINS[target.originId];

    this.decodeHeader.textContent = `What does "${target.phrase}" imply in this passage?`;
    this.decodeOriginPill.textContent = `LINKED TO: ${origin.title.toUpperCase()}`;
    this.decodeOriginPill.style.borderColor = target.color;
    this.decodeOriginPill.style.color = target.color;

    this.decodeFeedback.textContent = '';
    this.decodeFeedback.className = 'decode-feedback';

    this.decodeChoicesEl.innerHTML = '';
    for (const choice of target.choices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.dataset.choiceId = choice.id;

      const badge = document.createElement('span');
      badge.className = `tone-badge tone-${choice.tone.toLowerCase()}`;
      badge.textContent = choice.tone.toUpperCase();

      const text = document.createElement('span');
      text.className = 'choice-text';
      text.textContent = choice.text;

      btn.appendChild(badge);
      btn.appendChild(text);

      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.selectMeaningChoice(target, choice.id);
      });

      this.decodeChoicesEl.appendChild(btn);
    }

    this.decodePanel.classList.remove('hidden');
    this.updateStepBanner();
    requestAnimationFrame(() => this.recomputeLinkGeometry());
  }

  private selectMeaningChoice(target: AllusionTarget, choiceId: string): boolean {
    const choice = target.choices.find((c) => c.id === choiceId);
    if (!choice) return false;

    const btn = this.decodeChoicesEl.querySelector<HTMLButtonElement>(
      `button[data-choice-id="${choiceId}"]`
    );

    if (choice.isCorrect) {
      const link = this.links.get(target.id);
      if (link) link.decoded = true;

      // Clue penalty: first clue is gentle (-15), additional clues trim more
      const cluePenalty = this.cluesUsedInCase * 20;
      const earned = Math.max(60, 150 - cluePenalty);
      this.score += earned;
      this.audio.playDecode();
      navigator.vibrate?.(25);

      if (btn) btn.classList.add('correct');
      this.decodeFeedback.textContent = `DECODED! ${choice.explanation}`;
      this.decodeFeedback.className = 'decode-feedback ok';

      const chipPt = this.getAllusionPinPoint(target.id);
      if (chipPt) this.canvas.spawnBurst(chipPt, '#5df2a6', 24);

      // Lock buttons briefly then advance to next allusion or slam archival stamp
      const allBtns = this.decodeChoicesEl.querySelectorAll('button');
      allBtns.forEach((b) => (b.disabled = true));

      this.decodingAllusionId = null;
      this.revealedClueText = null;
      this.updateHud();

      const nextUnlinked = this.currentCase.allusions.find((a) => !this.links.get(a.id)?.decoded);
      if (nextUnlinked) {
        this.selectedAllusionId = nextUnlinked.id;
        window.setTimeout(() => {
          this.decodePanel.classList.add('hidden');
          this.renderCase();
        }, 700);
      } else {
        window.setTimeout(() => {
          this.decodePanel.classList.add('hidden');
          this.completeCurrentCase();
        }, 550);
      }
      return true;
    }

    // Wrong meaning choice
    this.mistakesInCase += 1;
    this.score = Math.max(0, this.score - 20);
    this.audio.playError();
    if (btn) {
      btn.classList.add('wrong');
      btn.disabled = true;
    }
    this.decodeFeedback.textContent = `NOT QUITE: ${choice.explanation}`;
    this.decodeFeedback.className = 'decode-feedback err';
    this.triggerTypewriterError(null);
    this.updateHud();
    return false;
  }

  private useFlashlight(): void {
    if (this.screen !== 'playing' || this.caseSolved || this.flashlightCharges <= 0) return;

    this.flashlightCharges -= 1;
    this.cluesUsedInCase += 1;
    this.audio.playFlashlight();

    // Find active unlinked or undecoded allusion
    const active =
      this.currentCase.allusions.find((a) => a.id === (this.decodingAllusionId ?? this.selectedAllusionId)) ??
      this.currentCase.allusions.find((a) => !this.links.get(a.id)?.decoded);

    if (active) {
      this.revealedClueText = active.flashlightClue;
      this.clueBanner.textContent = `VAULT FLASHLIGHT: ${active.flashlightClue}`;
      this.clueBanner.classList.remove('hidden');

      // Eliminate one remaining decoy card from the archive drawer
      const correctOrigins = new Set(this.currentCase.allusions.map((a) => a.originId));
      const decoy = this.currentCase.drawerOriginIds.find(
        (id) => !correctOrigins.has(id) && !this.eliminatedDecoys.has(id)
      );
      if (decoy) {
        this.eliminatedDecoys.add(decoy);
        this.renderDrawer();
      }

      // Cast golden flashlight spotlight onto the matching origin card
      const targetPt = this.getCardCenterPoint(active.originId);
      if (targetPt) {
        this.canvas.triggerFlashlightBeam(targetPt);
      }
    }

    this.updateHud();
    this.recomputeLinkGeometry();
  }

  private completeCurrentCase(): void {
    if (this.caseSolved) return;
    this.caseSolved = true;

    const flawlessBonus = this.mistakesInCase === 0 && this.cluesUsedInCase === 0 ? 75 : 0;
    this.score += flawlessBonus;

    const c = this.currentCase;
    this.results.push({
      caseId: c.id,
      caseNumber: c.caseNumber,
      headline: c.headline,
      newsFlashHeadline: c.newsFlashHeadline,
      newsFlashSubhead: c.newsFlashSubhead,
      scoreEarned: flawlessBonus,
      mistakes: this.mistakesInCase,
      cluesUsed: this.cluesUsedInCase,
      allusionPhrases: c.allusions.map((a) => a.phrase),
    });

    // Slam loud archival ink stamp across solved dossier
    this.audio.playStamp();
    navigator.vibrate?.([35, 25, 50]);
    this.stampOverlay.classList.add('visible', 'slam');

    const clipRect = this.clippingEl.getBoundingClientRect();
    this.canvas.spawnBurst(
      { x: clipRect.left + clipRect.width * 0.55, y: clipRect.top + clipRect.height * 0.5 },
      '#f5c242',
      28
    );

    this.solvedInsightText.textContent = `${c.deeperInsight}${
      flawlessBonus > 0 ? '  (+75 Flawless Archive Bonus!)' : ''
    }`;
    this.nextCaseBtn.textContent =
      this.caseIndex < CASES.length - 1 ? 'NEXT CASE DOSSIER →' : 'PRINT NEWS FLASH EDITION →';
    this.caseSolvedBar.classList.remove('hidden');

    this.renderCase();
    this.updateHud();
  }

  private advanceCase(): void {
    if (this.caseIndex < CASES.length - 1) {
      this.audio.playPaper();
      this.loadCase(this.caseIndex + 1);
    } else {
      this.finishRound();
    }
  }

  private finishRound(): void {
    this.screen = 'gameover';
    this.audio.playPress();

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      void saveState(BEST_SCORE_KEY, this.bestScore);
    }

    const totalMistakes = this.results.reduce((acc, r) => acc + r.mistakes, 0);
    const rank =
      totalMistakes === 0
        ? 'CHIEF ARCHIVIST'
        : totalMistakes <= 2
          ? 'SENIOR DESK EDITOR'
          : 'CULTURAL RESEARCHER';

    this.pressScoreEl.textContent = String(this.score);
    this.pressBestEl.textContent = String(this.bestScore);
    this.pressRankEl.textContent = rank;

    this.pressEditionList.innerHTML = '';
    for (const r of this.results) {
      const item = document.createElement('article');
      item.className = 'flash-story';

      const k = document.createElement('div');
      k.className = 'flash-kicker';
      k.textContent = `${r.caseNumber} • DECODED: ${r.allusionPhrases.join(' & ')}`;

      const h = document.createElement('h3');
      h.className = 'flash-headline';
      h.textContent = r.newsFlashHeadline;

      const sub = document.createElement('p');
      sub.className = 'flash-subhead';
      sub.textContent = r.newsFlashSubhead;

      item.appendChild(k);
      item.appendChild(h);
      item.appendChild(sub);
      this.pressEditionList.appendChild(item);
    }

    this.canvas.setLinks([]);
    this.syncScreens();
  }

  private highlightSelectedAllusion(): void {
    const chips = this.clipPassage.querySelectorAll<HTMLElement>('.allusion-chip');
    chips.forEach((chip) => {
      const id = chip.dataset.allusionId;
      chip.classList.toggle('selected', id === this.selectedAllusionId && !this.links.get(id || '')?.decoded);
    });
  }

  private hitTestOriginCard(clientX: number, clientY: number): string | null {
    const cards = this.drawerGrid.querySelectorAll<HTMLElement>('.archive-card');
    for (const card of cards) {
      if (card.classList.contains('eliminated')) continue;
      const r = card.getBoundingClientRect();
      if (clientX >= r.left - 8 && clientX <= r.right + 8 && clientY >= r.top - 8 && clientY <= r.bottom + 8) {
        return card.dataset.originId ?? null;
      }
    }
    return null;
  }

  private updateCardHoverStates(hoveredOriginId: string | null): void {
    const cards = this.drawerGrid.querySelectorAll<HTMLElement>('.archive-card');
    cards.forEach((card) => {
      card.classList.toggle('drop-hover', card.dataset.originId === hoveredOriginId);
    });
  }

  private getAllusionPinPoint(allusionId: string): Point | null {
    const chip = this.clipPassage.querySelector<HTMLElement>(
      `.allusion-chip[data-allusion-id="${allusionId}"] .chip-pin`
    );
    if (!chip) return null;
    const r = chip.getBoundingClientRect();
    return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
  }

  private getCardPinPoint(originId: string): Point | null {
    const pin = this.drawerGrid.querySelector<HTMLElement>(
      `.archive-card[data-origin-id="${originId}"] .card-pin`
    );
    if (!pin) return null;
    const r = pin.getBoundingClientRect();
    return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
  }

  private getCardCenterPoint(originId: string): Point | null {
    const card = this.drawerGrid.querySelector<HTMLElement>(
      `.archive-card[data-origin-id="${originId}"]`
    );
    if (!card) return null;
    const r = card.getBoundingClientRect();
    return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
  }

  private recomputeLinkGeometry(): void {
    if (this.screen !== 'playing') {
      this.canvas.setLinks([]);
      return;
    }
    const rendered: RenderedLink[] = [];
    for (const link of this.links.values()) {
      const from = this.getAllusionPinPoint(link.allusionId);
      const to = this.getCardPinPoint(link.originId);
      if (from && to) {
        rendered.push({ from, to, color: link.color, decoded: link.decoded });
      }
    }
    this.canvas.setLinks(rendered);
  }

  private moveKeyboardFocus(delta: number): void {
    if (this.caseSolved) return;
    const selector = this.decodingAllusionId
      ? '#decode-choices .choice-btn:not(:disabled)'
      : '#drawer-grid .archive-card:not(.eliminated)';
    const items = Array.from(document.querySelectorAll<HTMLElement>(selector));
    if (items.length === 0) return;
    items.forEach((el) => el.classList.remove('kb-focus'));
    this.kbFocusIndex = (this.kbFocusIndex + delta + items.length) % items.length;
    const active = items[this.kbFocusIndex];
    active.classList.add('kb-focus');
    active.scrollIntoView?.({ block: 'nearest' });

    // Show a subtle preview neon cord when navigating archive cards with keyboard
    if (!this.decodingAllusionId && this.selectedAllusionId) {
      const originId = active.dataset.originId;
      const target = this.currentCase.allusions.find((a) => a.id === this.selectedAllusionId);
      if (originId && target && !this.links.has(target.id)) {
        const from = this.getAllusionPinPoint(target.id);
        const to = this.getCardPinPoint(originId);
        if (from && to) {
          this.canvas.setDragLine({ from, to, color: target.color, hoveredTarget: to });
        }
      }
    }
  }

  private activateKeyboardFocus(): void {
    if (this.caseSolved) {
      this.advanceCase();
      return;
    }
    const selector = this.decodingAllusionId
      ? '#decode-choices .choice-btn:not(:disabled)'
      : '#drawer-grid .archive-card:not(.eliminated)';
    const items = Array.from(document.querySelectorAll<HTMLElement>(selector));
    if (items.length === 0) return;
    const idx = Math.max(0, Math.min(this.kbFocusIndex, items.length - 1));
    this.canvas.setDragLine(null);
    items[idx].click();
  }

  private getSnapshot(): GameStateSnapshot {
    const c = this.currentCase;
    const decodedCount = Array.from(this.links.values()).filter((l) => l.decoded).length;
    return {
      screen: this.screen,
      score: this.score,
      bestScore: Math.max(this.bestScore, this.score),
      lives: this.flashlightCharges,
      caseIndex: this.caseIndex,
      totalCases: CASES.length,
      flashlightCharges: this.flashlightCharges,
      maxFlashlightCharges: MAX_FLASHLIGHT,
      linkedCount: this.links.size,
      decodedCount,
      totalAllusionsInCase: c.allusions.length,
      mistakesInCase: this.mistakesInCase,
      muted: this.audio.isMuted(),
      player: {
        activeAllusionId: this.selectedAllusionId,
        dragging: this.activeDrag !== null,
        casesSolved: this.results.length,
        focusedIndex: this.kbFocusIndex,
      },
    };
  }

  private exposeWindowHandle(): void {
    window.game = {
      get state() {
        return gameInstance.getSnapshot();
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.canvas.update(dt);
        }
        this.recomputeLinkGeometry();
        this.canvas.render();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      selectAllusion: (id: string) => {
        this.selectedAllusionId = id;
        this.highlightSelectedAllusion();
      },
      attemptLink: (allusionId: string, originId: string) => {
        return this.attemptLink(allusionId, originId);
      },
      selectMeaning: (choiceId: string) => {
        const id = this.decodingAllusionId;
        if (!id) return false;
        const target = this.currentCase.allusions.find((a) => a.id === id);
        if (!target) return false;
        return this.selectMeaningChoice(target, choiceId);
      },
    };
  }

  private startLoop(): void {
    const tick = (ts: number) => {
      if (!this.lastTs) this.lastTs = ts;
      const dt = (ts - this.lastTs) / 1000;
      this.lastTs = ts;

      if (!this.paused) {
        this.canvas.update(dt);
        this.canvas.render();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }
}

let gameInstance: AllusionVaultGame;

async function boot(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Fallback if fonts API unavailable
  }
  gameInstance = new AllusionVaultGame();
}

void boot();
