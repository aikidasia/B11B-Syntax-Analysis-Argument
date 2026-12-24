import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { DocumentaryAudio } from './audio';
import { BoardAssets, BoardRenderer, ROLE_COLORS } from './boardRenderer';
import { HISTORICAL_CASES } from './data/cases';
import {
  CaseNode,
  CaseResult,
  CausalRole,
  GameHandle,
  GameStateSnapshot,
  HistoricalCase,
  LinkEvaluation,
  PlayerLink,
  ReplayState,
  ReplayStep,
  ScreenMode,
} from './types';

interface SavedProgress {
  bestScores: Record<string, number>;
}

export class GameController {
  private renderer: BoardRenderer;
  private audio: DocumentaryAudio;
  private canvas: HTMLCanvasElement;
  private stageEl: HTMLElement;

  // DOM elements
  private caseTabsEl: HTMLElement;
  private caseCodeEl: HTMLElement;
  private caseTitleEl: HTMLElement;
  private passageBodyEl: HTMLElement;
  private linksCounterEl: HTMLElement;
  private timerDisplayEl: HTMLElement;
  private lockBtnEl: HTMLButtonElement;
  private muteBtnEl: HTMLButtonElement;
  private boardBannerEl: HTMLElement;
  private tooltipEl: HTMLElement;
  private qtNameEl: HTMLElement;
  private qtCatEl: HTMLElement;
  private qtQuoteEl: HTMLElement;
  private popoverEl: HTMLElement;
  private rpPairEl: HTMLElement;
  private rpDeleteBtn: HTMLButtonElement;
  private replayCaptionEl: HTMLElement;
  private rcStepEl: HTMLElement;
  private rcRoleEl: HTMLElement;
  private rcTextEl: HTMLElement;
  private scoreDrawerEl: HTMLElement;
  private sdRankEl: HTMLElement;
  private sdScoreEl: HTMLElement;
  private sdExactEl: HTMLElement;
  private sdPartialEl: HTMLElement;
  private sdMissedEl: HTMLElement;
  private sdListEl: HTMLElement;
  private sdReplayBtn: HTMLButtonElement;
  private sdRetryBtn: HTMLButtonElement;
  private sdNextBtn: HTMLButtonElement;
  private sdCloseBtn: HTMLButtonElement;
  private titleOverlayEl: HTMLElement;
  private startBtnEl: HTMLButtonElement;
  private controlsHintEl: HTMLElement;

  // Game State
  private screen: ScreenMode = 'title';
  private caseIndex = 0;
  private links: PlayerLink[] = [];
  private timeRemaining = 90;
  private lastWholeSecond = 90;
  private locked = false;
  private paused = false;
  private result: CaseResult | null = null;
  private bestScores: Record<string, number> = {};
  private simTime = 0;
  private nextLinkSeq = 1;

  // Interaction State
  private hoveredNodeId: string | null = null;
  private selectedNodeId: string | null = null;
  private highlightedNodeId: string | null = null;
  private hoveredLinkId: string | null = null;
  private activePopoverLinkId: string | null = null;
  private dragFromId: string | null = null;
  private dragStartPos: { x: number; y: number } | null = null;
  private dragPointer: { x: number; y: number } | null = null;
  private dragSnapTargetId: string | null = null;
  private isDraggingWire = false;

  // Replay State
  private replay: ReplayState = {
    active: false,
    steps: [],
    currentIndex: 0,
    stepElapsed: 0,
    stepDuration: 2.6,
  };

  private rafId = 0;
  private lastFrameTs = 0;

  constructor(canvas: HTMLCanvasElement, assets: BoardAssets) {
    this.canvas = canvas;
    this.stageEl = document.getElementById('board-stage')!;
    this.renderer = new BoardRenderer(canvas, assets);
    this.audio = new DocumentaryAudio();

    this.caseTabsEl = document.getElementById('case-tabs')!;
    this.caseCodeEl = document.getElementById('case-code')!;
    this.caseTitleEl = document.getElementById('case-title')!;
    this.passageBodyEl = document.getElementById('passage-body')!;
    this.linksCounterEl = document.getElementById('links-counter')!;
    this.timerDisplayEl = document.getElementById('timer-display')!;
    this.lockBtnEl = document.getElementById('lock-btn') as HTMLButtonElement;
    this.muteBtnEl = document.getElementById('mute-btn') as HTMLButtonElement;
    this.boardBannerEl = document.getElementById('board-banner')!;
    this.tooltipEl = document.getElementById('quote-tooltip')!;
    this.qtNameEl = document.getElementById('qt-name')!;
    this.qtCatEl = document.getElementById('qt-cat')!;
    this.qtQuoteEl = document.getElementById('qt-quote')!;
    this.popoverEl = document.getElementById('role-popover')!;
    this.rpPairEl = document.getElementById('rp-pair')!;
    this.rpDeleteBtn = document.getElementById('rp-delete-btn') as HTMLButtonElement;
    this.replayCaptionEl = document.getElementById('replay-caption')!;
    this.rcStepEl = document.getElementById('rc-step')!;
    this.rcRoleEl = document.getElementById('rc-role')!;
    this.rcTextEl = document.getElementById('rc-text')!;
    this.scoreDrawerEl = document.getElementById('score-drawer')!;
    this.sdRankEl = document.getElementById('sd-rank')!;
    this.sdScoreEl = document.getElementById('sd-score')!;
    this.sdExactEl = document.getElementById('sd-exact')!;
    this.sdPartialEl = document.getElementById('sd-partial')!;
    this.sdMissedEl = document.getElementById('sd-missed')!;
    this.sdListEl = document.getElementById('sd-list')!;
    this.sdReplayBtn = document.getElementById('sd-replay-btn') as HTMLButtonElement;
    this.sdRetryBtn = document.getElementById('sd-retry-btn') as HTMLButtonElement;
    this.sdNextBtn = document.getElementById('sd-next-btn') as HTMLButtonElement;
    this.sdCloseBtn = document.getElementById('sd-close-btn') as HTMLButtonElement;
    this.titleOverlayEl = document.getElementById('title-overlay')!;
    this.startBtnEl = document.getElementById('start-btn') as HTMLButtonElement;
    this.controlsHintEl = document.getElementById('controls-hint')!;

    this.initControlCopy();
    this.buildCaseTabs();
    this.bindEvents();
    this.loadSavedProgress();
    this.loadCase(0, false);
    this.handleResize();
    this.startLoop();
  }

  public refreshAssets(assets: BoardAssets): void {
    this.renderer.refreshAssets(assets);
  }

  private initControlCopy(): void {
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    if (isCoarse) {
      this.controlsHintEl.textContent =
        'Drag or tap two nodes to wire an arrow. Tap any arrow badge to tag or remove.';
    }
  }

  private async loadSavedProgress(): Promise<void> {
    const saved = await loadState<SavedProgress>('cause_chain_progress_v1', { bestScores: {} });
    if (saved && saved.bestScores) {
      this.bestScores = saved.bestScores;
    }
  }

  private saveProgress(): void {
    void saveState<SavedProgress>('cause_chain_progress_v1', { bestScores: this.bestScores });
  }

  private get currentCase(): HistoricalCase {
    return HISTORICAL_CASES[this.caseIndex];
  }

  private buildCaseTabs(): void {
    this.caseTabsEl.innerHTML = '';
    HISTORICAL_CASES.forEach((c, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'case-tab' + (idx === this.caseIndex ? ' active' : '');
      btn.textContent = c.shortTitle;
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.audio.playNodeClick();
        if (this.screen === 'title') {
          this.titleOverlayEl.classList.add('hidden');
        }
        this.loadCase(idx, true);
      });
      this.caseTabsEl.appendChild(btn);
    });
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.handleResize());

    this.startBtnEl.addEventListener('click', () => this.startGame());
    this.titleOverlayEl.addEventListener('click', (e) => {
      if (e.target === this.titleOverlayEl) {
        this.startGame();
      }
    });

    this.lockBtnEl.addEventListener('click', () => {
      if (this.screen === 'playing' && !this.locked) {
        this.lockBoard();
      } else if (this.locked && this.result) {
        this.scoreDrawerEl.classList.toggle('open');
      }
    });

    this.muteBtnEl.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.muteBtnEl.textContent = muted ? 'MUTE' : 'AUDIO';
    });

    // Role picker buttons
    this.popoverEl.querySelectorAll<HTMLButtonElement>('.rp-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const role = btn.dataset.role as CausalRole;
        if (this.activePopoverLinkId && !this.locked) {
          const link = this.links.find((l) => l.id === this.activePopoverLinkId);
          if (link) {
            link.role = role;
            this.audio.playTagSelect(role);
            this.closePopover();
            this.updateHud();
          }
        }
      });
    });

    this.rpDeleteBtn.addEventListener('click', () => {
      if (this.activePopoverLinkId && !this.locked) {
        this.links = this.links.filter((l) => l.id !== this.activePopoverLinkId);
        this.audio.playDelete();
        this.closePopover();
        this.updateHud();
      }
    });

    // Score drawer actions
    this.sdReplayBtn.addEventListener('click', () => this.triggerReplay());
    this.sdRetryBtn.addEventListener('click', () => {
      this.audio.playNodeClick();
      this.loadCase(this.caseIndex, true);
    });
    this.sdNextBtn.addEventListener('click', () => {
      this.audio.playNodeClick();
      const nextIdx = (this.caseIndex + 1) % HISTORICAL_CASES.length;
      this.loadCase(nextIdx, true);
    });
    this.sdCloseBtn.addEventListener('click', () => {
      this.scoreDrawerEl.classList.remove('open');
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closePopover();
        this.selectedNodeId = null;
        this.hideTooltip();
      } else if (e.key === 'Enter' && this.screen === 'title') {
        this.startGame();
      }
    });

    // Canvas pointer events (mouse + touch)
    this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('pointerup', (e) => this.onPointerUp(e));
  }

  public startGame(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playNodeClick();
    this.titleOverlayEl.classList.add('hidden');
    document.getElementById('app')?.classList.remove('on-title');
    if (this.screen === 'title') {
      this.screen = 'playing';
      this.updateHud();
    }
  }

  public loadCase(index: number, startPlaying = true): void {
    this.caseIndex = Math.max(0, Math.min(HISTORICAL_CASES.length - 1, index));
    this.links = [];
    this.timeRemaining = this.currentCase.durationSeconds;
    this.lastWholeSecond = Math.ceil(this.timeRemaining);
    this.locked = false;
    this.result = null;
    this.selectedNodeId = null;
    this.hoveredNodeId = null;
    this.highlightedNodeId = null;
    this.hoveredLinkId = null;
    this.dragFromId = null;
    this.dragPointer = null;
    this.dragSnapTargetId = null;
    this.isDraggingWire = false;
    this.replay.active = false;
    this.replay.steps = [];
    this.replay.currentIndex = 0;

    if (startPlaying) {
      this.screen = 'playing';
      this.titleOverlayEl.classList.add('hidden');
      document.getElementById('app')?.classList.remove('on-title');
    } else {
      document.getElementById('app')?.classList.add('on-title');
    }

    this.closePopover();
    this.hideTooltip();
    this.replayCaptionEl.classList.remove('active');
    this.scoreDrawerEl.classList.remove('open');
    this.boardBannerEl.classList.remove('hidden');
    this.boardBannerEl.textContent =
      'Drag from one node to another to trace a causal link — map 3+ valid links to unlock Timeline Replay.';

    // Update case tabs active state
    const tabs = this.caseTabsEl.querySelectorAll('.case-tab');
    tabs.forEach((t, i) => t.classList.toggle('active', i === this.caseIndex));

    // Populate passage panel
    this.caseCodeEl.textContent = this.currentCase.code;
    this.caseTitleEl.textContent = this.currentCase.title;
    this.renderPassage();
    this.updateHud();
  }

  private renderPassage(): void {
    this.passageBodyEl.innerHTML = '';
    const p = document.createElement('p');
    for (const seg of this.currentCase.passage) {
      if (seg.nodeId) {
        const node = this.currentCase.nodes.find((n) => n.id === seg.nodeId);
        const span = document.createElement('span');
        span.className = 'evidence-phrase';
        span.dataset.nodeId = seg.nodeId;
        if (node) span.dataset.cat = node.category;
        span.textContent = seg.text;

        span.addEventListener('mouseenter', () => {
          this.highlightedNodeId = seg.nodeId!;
        });
        span.addEventListener('mouseleave', () => {
          if (this.highlightedNodeId === seg.nodeId) this.highlightedNodeId = null;
        });
        span.addEventListener('click', () => {
          this.audio.unlockAndStartBgm();
          this.audio.playNodeClick();
          this.highlightedNodeId = seg.nodeId!;
          const nr = this.renderer.nodeRects.find((r) => r.node.id === seg.nodeId);
          if (nr) {
            this.showTooltip(nr.node, nr.cx, nr.cy - nr.h * 0.5);
          }
        });
        p.appendChild(span);
      } else {
        p.appendChild(document.createTextNode(seg.text));
      }
    }
    this.passageBodyEl.appendChild(p);
  }

  private highlightPassagePhrase(nodeId: string | null): void {
    this.passageBodyEl.querySelectorAll<HTMLElement>('.evidence-phrase').forEach((el) => {
      el.classList.toggle('highlighted', nodeId !== null && el.dataset.nodeId === nodeId);
    });
  }

  private handleResize(): void {
    const rect = this.stageEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.renderer.resize(rect.width, rect.height);
    }
  }

  private getCanvasPoint(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  private onPointerDown(e: PointerEvent): void {
    if (this.screen === 'title') return;
    this.audio.unlockAndStartBgm();

    const pt = this.getCanvasPoint(e);
    const hitNode = this.renderer.hitTestNode(pt.x, pt.y);
    const hitLink = !hitNode ? this.renderer.hitTestLink(pt.x, pt.y) : null;

    if (this.locked) {
      if (hitNode) {
        this.audio.playNodeClick();
        const nr = this.renderer.nodeRects.find((r) => r.node.id === hitNode.id);
        if (nr) this.showTooltip(hitNode, nr.cx, nr.cy - nr.h * 0.5);
      } else {
        this.hideTooltip();
      }
      return;
    }

    if (hitLink) {
      this.audio.playNodeClick();
      this.selectedNodeId = null;
      this.hideTooltip();
      this.openPopoverForLink(hitLink);
      return;
    }

    this.closePopover();

    if (hitNode) {
      // Begin drag from this node
      this.dragFromId = hitNode.id;
      this.dragStartPos = pt;
      this.dragPointer = pt;
      this.dragSnapTargetId = null;
      this.isDraggingWire = false;
      this.audio.playNodeClick();
      const nr = this.renderer.nodeRects.find((r) => r.node.id === hitNode.id);
      if (nr) this.showTooltip(hitNode, nr.cx, nr.cy - nr.h * 0.5);
      this.highlightPassagePhrase(hitNode.id);
      return;
    }

    // Clicked empty board space
    this.selectedNodeId = null;
    this.hideTooltip();
    this.highlightPassagePhrase(null);
  }

  private onPointerMove(e: PointerEvent): void {
    const pt = this.getCanvasPoint(e);
    const rect = this.canvas.getBoundingClientRect();
    const inside =
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom;

    if (this.dragFromId && this.dragStartPos && !this.locked) {
      this.dragPointer = pt;
      const dist = Math.hypot(pt.x - this.dragStartPos.x, pt.y - this.dragStartPos.y);
      if (dist > 12 && !this.isDraggingWire) {
        this.isDraggingWire = true;
        this.hideTooltip();
        this.audio.playWireStart();
      }
      if (this.isDraggingWire) {
        const target = this.renderer.hitTestNode(pt.x, pt.y);
        this.dragSnapTargetId = target && target.id !== this.dragFromId ? target.id : null;
        this.canvas.style.cursor = 'grabbing';
      }
      return;
    }

    if (!inside) {
      if (this.hoveredNodeId) {
        this.hoveredNodeId = null;
        this.highlightPassagePhrase(null);
      }
      this.hoveredLinkId = null;
      return;
    }

    const hitNode = this.renderer.hitTestNode(pt.x, pt.y);
    const hitLink = !hitNode ? this.renderer.hitTestLink(pt.x, pt.y) : null;

    this.hoveredLinkId = hitLink ? hitLink.id : null;

    if (hitNode) {
      if (this.hoveredNodeId !== hitNode.id) {
        this.hoveredNodeId = hitNode.id;
        this.highlightPassagePhrase(hitNode.id);
        if (!this.activePopoverLinkId && !this.replay.active) {
          const nr = this.renderer.nodeRects.find((r) => r.node.id === hitNode.id);
          if (nr) this.showTooltip(hitNode, nr.cx, nr.cy - nr.h * 0.5);
        }
      }
      this.canvas.style.cursor = this.locked ? 'pointer' : 'grab';
    } else {
      if (this.hoveredNodeId) {
        this.hoveredNodeId = null;
        this.highlightPassagePhrase(null);
        if (!this.selectedNodeId) this.hideTooltip();
      }
      this.canvas.style.cursor = hitLink && !this.locked ? 'pointer' : 'default';
    }
  }

  private onPointerUp(e: PointerEvent): void {
    if (!this.dragFromId) return;

    const fromId = this.dragFromId;
    const wasDragging = this.isDraggingWire;
    const pt = this.getCanvasPoint(e);
    const targetNode = this.renderer.hitTestNode(pt.x, pt.y);

    this.dragFromId = null;
    this.dragStartPos = null;
    this.dragPointer = null;
    this.dragSnapTargetId = null;
    this.isDraggingWire = false;
    this.canvas.style.cursor = 'default';

    if (this.locked) return;

    if (wasDragging) {
      if (targetNode && targetNode.id !== fromId) {
        const created = this.createOrSelectLink(fromId, targetNode.id, 'catalyst');
        if (created) {
          this.openPopoverForLink(created);
        }
      }
      this.selectedNodeId = null;
    } else {
      // Tap/click fallback for connecting nodes cleanly on mobile or desktop
      if (this.selectedNodeId && this.selectedNodeId !== fromId) {
        const created = this.createOrSelectLink(this.selectedNodeId, fromId, 'catalyst');
        this.selectedNodeId = null;
        if (created) {
          this.openPopoverForLink(created);
        }
      } else if (this.selectedNodeId === fromId) {
        this.selectedNodeId = null;
      } else {
        this.selectedNodeId = fromId;
      }
    }
  }

  public addLink(fromId: string, toId: string, role: CausalRole): boolean {
    if (this.locked || fromId === toId) return false;
    const validFrom = this.currentCase.nodes.some((n) => n.id === fromId);
    const validTo = this.currentCase.nodes.some((n) => n.id === toId);
    if (!validFrom || !validTo) return false;

    const existing = this.links.find((l) => l.from === fromId && l.to === toId);
    if (existing) {
      existing.role = role;
      this.updateHud();
      return true;
    }
    this.links.push({
      id: `link-${this.nextLinkSeq++}`,
      from: fromId,
      to: toId,
      role,
    });
    this.updateHud();
    return true;
  }

  private createOrSelectLink(fromId: string, toId: string, defaultRole: CausalRole): PlayerLink | null {
    const existing = this.links.find((l) => l.from === fromId && l.to === toId);
    if (existing) {
      this.audio.playWireSnap();
      return existing;
    }
    const newLink: PlayerLink = {
      id: `link-${this.nextLinkSeq++}`,
      from: fromId,
      to: toId,
      role: defaultRole,
    };
    this.links.push(newLink);
    this.audio.playWireSnap();
    this.boardBannerEl.classList.add('hidden');
    this.updateHud();
    return newLink;
  }

  private openPopoverForLink(link: PlayerLink): void {
    this.activePopoverLinkId = link.id;
    this.hideTooltip();

    const fromNode = this.currentCase.nodes.find((n) => n.id === link.from);
    const toNode = this.currentCase.nodes.find((n) => n.id === link.to);
    this.rpPairEl.textContent = `${fromNode?.shortLabel ?? ''} → ${toNode?.shortLabel ?? ''}`;

    this.popoverEl.querySelectorAll<HTMLButtonElement>('.rp-btn').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.role === link.role);
    });

    // Position near link midpoint, clamped inside board-stage
    this.popoverEl.classList.add('open');
    const geom = this.renderer.linkGeoms.find((g) => g.link.id === link.id);
    const stageSize = this.renderer.getSize();
    const popW = this.popoverEl.offsetWidth || 210;
    const popH = this.popoverEl.offsetHeight || 195;

    let left = (geom ? geom.midX : stageSize.width * 0.5) - popW * 0.5;
    let top = (geom ? geom.midY : stageSize.height * 0.5) + 16;

    if (top + popH > stageSize.height - 10) {
      top = (geom ? geom.midY : stageSize.height * 0.5) - popH - 16;
    }
    left = Math.max(10, Math.min(stageSize.width - popW - 10, left));
    top = Math.max(10, Math.min(stageSize.height - popH - 10, top));

    this.popoverEl.style.left = `${Math.round(left)}px`;
    this.popoverEl.style.top = `${Math.round(top)}px`;
  }

  private closePopover(): void {
    this.activePopoverLinkId = null;
    this.popoverEl.classList.remove('open');
  }

  private showTooltip(node: CaseNode, anchorX: number, anchorY: number): void {
    this.qtNameEl.textContent = node.label;
    this.qtCatEl.textContent = node.category.toUpperCase();
    this.qtQuoteEl.textContent = node.quote;

    const stageSize = this.renderer.getSize();
    const tipW = 268;
    const tipH = 104;

    let left = anchorX - tipW * 0.5;
    let top = anchorY - tipH - 12;
    if (top < 10) {
      top = anchorY + 86;
    }
    left = Math.max(10, Math.min(stageSize.width - tipW - 10, left));
    top = Math.max(10, Math.min(stageSize.height - tipH - 10, top));

    this.tooltipEl.style.left = `${Math.round(left)}px`;
    this.tooltipEl.style.top = `${Math.round(top)}px`;
    this.tooltipEl.classList.add('visible');
  }

  private hideTooltip(): void {
    this.tooltipEl.classList.remove('visible');
  }

  public lockBoard(): void {
    if (this.locked) return;
    this.locked = true;
    this.closePopover();
    this.hideTooltip();
    this.selectedNodeId = null;
    this.dragFromId = null;
    this.boardBannerEl.classList.add('hidden');
    this.audio.playLockStamp();

    this.result = this.evaluateBoard();
    const prevBest = this.bestScores[this.currentCase.id] ?? 0;
    if (this.result.score > prevBest) {
      this.bestScores[this.currentCase.id] = this.result.score;
      this.saveProgress();
    }

    this.populateScoreDrawer(this.result);
    this.updateHud();

    if (this.result.replayUnlocked) {
      this.triggerReplay();
    } else {
      this.screen = 'gameover';
      this.audio.playScoreReveal(false);
      this.scoreDrawerEl.classList.add('open');
    }
  }

  private evaluateBoard(): CaseResult {
    const canonical = this.currentCase.canonicalLinks;
    const alternates = this.currentCase.alternateLinks;
    const allValid = [...canonical, ...alternates];

    const evaluations: LinkEvaluation[] = [];
    const matchedCanonicalIds = new Set<string>();
    let score = 0;
    let exactCount = 0;
    let partialCount = 0;
    let wrongCount = 0;

    for (const pl of this.links) {
      const directMatch = allValid.find((c) => c.from === pl.from && c.to === pl.to);
      if (directMatch) {
        matchedCanonicalIds.add(directMatch.id);
        if (directMatch.role === pl.role) {
          exactCount++;
          score += 200;
          evaluations.push({
            link: pl,
            status: 'exact',
            points: 200,
            expectedRole: directMatch.role,
            matchedCanonical: directMatch,
            feedback: directMatch.explanation,
          });
        } else {
          partialCount++;
          score += 100;
          evaluations.push({
            link: pl,
            status: 'partial',
            points: 100,
            expectedRole: directMatch.role,
            matchedCanonical: directMatch,
            feedback: `Right link! Passage evidence marks this as a ${ROLE_COLORS[directMatch.role].label}: ${directMatch.explanation}`,
          });
        }
        continue;
      }

      // Check reversed direction
      const revMatch = allValid.find((c) => c.from === pl.to && c.to === pl.from);
      if (revMatch) {
        partialCount++;
        score += 75;
        evaluations.push({
          link: pl,
          status: 'partial',
          points: 75,
          expectedRole: revMatch.role,
          matchedCanonical: revMatch,
          feedback: `Direction reversed — in the passage, the influence flows the opposite way: ${revMatch.explanation}`,
        });
        continue;
      }

      wrongCount++;
      evaluations.push({
        link: pl,
        status: 'wrong',
        points: 0,
        feedback: 'Not directly supported as a primary causal arrow in this passage.',
      });
    }

    const missedLinks = canonical.filter((c) => !matchedCanonicalIds.has(c.id));
    const maxScore = canonical.length * 200;
    const validCount = exactCount + partialCount;
    const replayUnlocked = validCount >= 3;

    let rank = 'Apprentice Researcher';
    if (score >= maxScore * 0.9) rank = 'Master Archivist';
    else if (score >= maxScore * 0.65) rank = 'Lead Documentary Historian';
    else if (validCount >= 3) rank = 'Field Researcher';

    return {
      score,
      maxScore,
      rank,
      exactCount,
      partialCount,
      wrongCount,
      validCount,
      evaluations,
      missedLinks,
      replayUnlocked,
    };
  }

  public triggerReplay(): void {
    if (!this.result || !this.result.replayUnlocked) return;

    // Build chronological replay steps from the player's valid mapped links
    const validSteps: ReplayStep[] = this.result.evaluations
      .filter((ev) => ev.status === 'exact' || ev.status === 'partial')
      .map((ev) => {
        const canon = ev.matchedCanonical!;
        return {
          stepIndex: canon.step,
          fromId: ev.link.from,
          toId: ev.link.to,
          role: ev.link.role,
          caption: canon.explanation,
          quote: canon.quote,
        };
      })
      .sort((a, b) => a.stepIndex - b.stepIndex);

    if (validSteps.length === 0) return;

    this.scoreDrawerEl.classList.remove('open');
    this.screen = 'replaying';
    this.replay = {
      active: true,
      steps: validSteps,
      currentIndex: 0,
      stepElapsed: 0,
      stepDuration: 2.5,
    };
    this.showReplayStep(0);
  }

  private showReplayStep(idx: number): void {
    const step = this.replay.steps[idx];
    if (!step) return;
    this.audio.playReplayStep(idx);
    this.rcStepEl.textContent = `TIMELINE REPLAY // STEP ${idx + 1} OF ${this.replay.steps.length}`;
    this.rcRoleEl.textContent = ROLE_COLORS[step.role].label;
    this.rcTextEl.textContent = `${step.caption} ${step.quote}`;
    this.replayCaptionEl.classList.add('active');
    this.highlightPassagePhrase(step.toId);
  }

  private finishReplay(): void {
    this.replay.active = false;
    this.screen = 'gameover';
    this.replayCaptionEl.classList.remove('active');
    this.highlightPassagePhrase(null);
    this.audio.playScoreReveal((this.result?.score ?? 0) >= (this.result?.maxScore ?? 1000) * 0.65);
    this.scoreDrawerEl.classList.add('open');
  }

  private populateScoreDrawer(res: CaseResult): void {
    this.sdRankEl.textContent = res.rank;
    this.sdScoreEl.textContent = `${res.score} / ${res.maxScore} PTS`;
    this.sdExactEl.textContent = String(res.exactCount);
    this.sdPartialEl.textContent = String(res.partialCount);
    this.sdMissedEl.textContent = String(res.missedLinks.length);

    this.sdReplayBtn.style.display = res.replayUnlocked ? 'inline-flex' : 'none';

    this.sdListEl.innerHTML = '';
    const nodeLabel = (id: string) =>
      this.currentCase.nodes.find((n) => n.id === id)?.shortLabel ?? id;

    for (const ev of res.evaluations) {
      const div = document.createElement('div');
      div.className = `ev-item ${ev.status}`;
      const statusText =
        ev.status === 'exact'
          ? `✓ +${ev.points}`
          : ev.status === 'partial'
            ? `~ +${ev.points}`
            : '× 0';
      div.innerHTML = `
        <div class="ev-top">
          <span>${nodeLabel(ev.link.from)} → ${nodeLabel(ev.link.to)} (${ROLE_COLORS[ev.link.role].short})</span>
          <span>${statusText}</span>
        </div>
        <div class="ev-quote">${ev.feedback}</div>
      `;
      this.sdListEl.appendChild(div);
    }

    for (const m of res.missedLinks) {
      const div = document.createElement('div');
      div.className = 'ev-item missed';
      div.innerHTML = `
        <div class="ev-top">
          <span>MISSED: ${nodeLabel(m.from)} → ${nodeLabel(m.to)} (${ROLE_COLORS[m.role].short})</span>
          <span>EVIDENCE</span>
        </div>
        <div class="ev-quote">${m.explanation}</div>
      `;
      this.sdListEl.appendChild(div);
    }

    if (res.evaluations.length === 0) {
      const note = document.createElement('div');
      note.className = 'ev-item wrong';
      note.textContent = 'No causal arrows were wired before the board locked. Review the missed passage links below and retry!';
      this.sdListEl.prepend(note);
    }
  }

  private updateHud(): void {
    const target = this.currentCase.canonicalLinks.length;
    this.linksCounterEl.textContent = `LINKS ${this.links.length}/${target}`;

    const secs = Math.max(0, Math.ceil(this.timeRemaining));
    const mm = Math.floor(secs / 60);
    const ss = secs % 60;
    this.timerDisplayEl.textContent = `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
    this.timerDisplayEl.classList.toggle('timer-urgent', this.screen === 'playing' && secs <= 15 && secs > 0);

    if (this.locked) {
      this.lockBtnEl.textContent = 'Evidence Report';
    } else {
      this.lockBtnEl.textContent = 'Lock & Score';
    }
  }

  public stepSimulation(dt: number): void {
    if (this.paused) return;
    this.simTime += dt;

    if (this.screen === 'playing' && !this.locked) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      const whole = Math.ceil(this.timeRemaining);
      if (whole !== this.lastWholeSecond) {
        this.lastWholeSecond = whole;
        if (whole <= 10 && whole > 0) {
          this.audio.playTick();
        }
        this.updateHud();
      }
      if (this.timeRemaining <= 0) {
        this.lockBoard();
      }
    } else if (this.screen === 'replaying' && this.replay.active) {
      this.replay.stepElapsed += dt;
      if (this.replay.stepElapsed >= this.replay.stepDuration) {
        this.replay.stepElapsed = 0;
        this.replay.currentIndex++;
        if (this.replay.currentIndex >= this.replay.steps.length) {
          this.finishReplay();
        } else {
          this.showReplayStep(this.replay.currentIndex);
        }
      }
    }
  }

  private renderFrame(): void {
    this.renderer.render({
      currentCase: this.currentCase,
      links: this.links,
      hoveredNodeId: this.hoveredNodeId,
      selectedNodeId: this.selectedNodeId,
      highlightedNodeId: this.highlightedNodeId,
      hoveredLinkId: this.hoveredLinkId,
      activePopoverLinkId: this.activePopoverLinkId,
      dragFromId: this.isDraggingWire ? this.dragFromId : null,
      dragPointer: this.dragPointer,
      dragSnapTargetId: this.dragSnapTargetId,
      locked: this.locked,
      result: this.result,
      replay: this.replay,
      time: this.simTime,
    });
  }

  private startLoop(): void {
    const tick = (ts: number) => {
      if (this.lastFrameTs === 0) this.lastFrameTs = ts;
      const dt = Math.min(0.1, Math.max(0, (ts - this.lastFrameTs) / 1000));
      this.lastFrameTs = ts;

      this.stepSimulation(dt);
      this.renderFrame();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public getHandle(): GameHandle {
    const controller = this;
    return {
      get state(): GameStateSnapshot {
        return {
          screen: controller.screen,
          caseIndex: controller.caseIndex,
          caseId: controller.currentCase.id,
          score: controller.result?.score ?? 0,
          bestScore: controller.bestScores[controller.currentCase.id] ?? 0,
          lives: 1,
          timeRemaining: Math.round(controller.timeRemaining * 10) / 10,
          linksCount: controller.links.length,
          targetLinksCount: controller.currentCase.canonicalLinks.length,
          locked: controller.locked,
          replayActive: controller.replay.active,
          replayStep: controller.replay.currentIndex,
          player: {
            selectedNodeId: controller.selectedNodeId,
            draggingFromId: controller.dragFromId,
            links: controller.links.map((l) => ({ ...l })),
          },
        };
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          controller.stepSimulation(dt);
        }
        controller.renderFrame();
      },
      pause(): void {
        controller.paused = true;
      },
      resume(): void {
        controller.paused = false;
      },
      startGame(): void {
        controller.startGame();
      },
      loadCase(index: number): void {
        controller.loadCase(index, true);
      },
      addLink(fromId: string, toId: string, role: CausalRole): boolean {
        return controller.addLink(fromId, toId, role);
      },
      lockBoard(): void {
        controller.lockBoard();
      },
      triggerReplay(): void {
        controller.triggerReplay();
      },
    };
  }
}
