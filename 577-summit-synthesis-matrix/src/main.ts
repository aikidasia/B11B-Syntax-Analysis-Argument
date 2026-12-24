import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { DEBATE_TOPICS } from './data/topics';
import { SummitAudio } from './audio/sfx';
import { DeskFX } from './canvas/DeskFX';
import type {
  AuthorPassage,
  DebateTopic,
  DropZoneId,
  PersistedProgress,
  RoundPhase,
  StatementToken,
  SummitGameState
} from './types';

const STORAGE_KEY = 'summit_synthesis_progress_v1';

const DEFAULT_PROGRESS: PersistedProgress = {
  schemaVersion: 1,
  bestScore: 0,
  ratifiedTopicIds: [],
  totalCorrectPlacements: 0,
  totalMistakes: 0
};

interface ActiveDrag {
  tokenId: string;
  pointerId: number;
  startX: number;
  startY: number;
  moved: boolean;
  sourceEl: HTMLElement;
  ghostEl: HTMLElement | null;
  hoveredZone: DropZoneId | null;
}

class SummitSynthesisGame {
  private audio = new SummitAudio();
  private deskFx: DeskFX;

  private progress: PersistedProgress = { ...DEFAULT_PROGRESS, ratifiedTopicIds: [] };
  private placedByZone: Record<DropZoneId, StatementToken[]> = {
    authorA: [],
    shared: [],
    authorB: []
  };
  private remainingTokens: StatementToken[] = [];
  private selectedTokenId: string | null = null;
  private activeDrag: ActiveDrag | null = null;
  private sessionCorrect = 0;
  private sessionMistakes = 0;
  private sessionRatified = new Set<string>();
  private statSolved = false;
  private paused = false;
  private rafId = 0;
  private lastTime = 0;

  // DOM references
  private hudBarEl!: HTMLElement;
  private workspaceEl!: HTMLElement;
  private titleOverlayEl!: HTMLElement;
  private ratifyOverlayEl!: HTMLElement;
  private summaryOverlayEl!: HTMLElement;
  private summitTabsEl!: HTMLElement;
  private hudTopicTitleEl!: HTMLElement;
  private hudProgressValEl!: HTMLElement;
  private hudScoreValEl!: HTMLElement;
  private btnMuteEl!: HTMLButtonElement;
  private opedAEl!: HTMLElement;
  private opedBEl!: HTMLElement;
  private vennStageEl!: HTMLElement;
  private feedbackStripEl!: HTMLElement;
  private feedbackTextEl!: HTMLElement;
  private feedbackShortcutEl!: HTMLElement;
  private tokenTrayEl!: HTMLElement;
  private statChallengeCardEl!: HTMLElement;
  private titleBestNoteEl!: HTMLElement;

  public state: SummitGameState;

  constructor() {
    const canvas = document.getElementById('desk-canvas') as HTMLCanvasElement;
    this.deskFx = new DeskFX(canvas);

    this.state = {
      screen: 'title',
      score: 0,
      lives: 3,
      streak: 0,
      bestScore: 0,
      topicIndex: 0,
      topicCount: DEBATE_TOPICS.length,
      topicId: DEBATE_TOPICS[0].id,
      phase: 'sorting',
      placedCount: 0,
      totalTokens: DEBATE_TOPICS[0].tokens.length,
      mistakesInRound: 0,
      totalMistakes: 0,
      ratifiedCount: 0,
      muted: this.audio.isMuted(),
      player: {
        role: 'Summit Moderator',
        selectedTokenId: null
      }
    };

    this.cacheDom();
    this.bindEvents();
    this.registerWindowHandle();
    this.updateMuteButton();
    this.updateTouchCopy();
    void this.initAsync();

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private cacheDom(): void {
    this.hudBarEl = document.getElementById('hud-bar')!;
    this.workspaceEl = document.getElementById('workspace')!;
    this.titleOverlayEl = document.getElementById('title-overlay')!;
    this.ratifyOverlayEl = document.getElementById('ratify-overlay')!;
    this.summaryOverlayEl = document.getElementById('summary-overlay')!;
    this.summitTabsEl = document.getElementById('summit-tabs')!;
    this.hudTopicTitleEl = document.getElementById('hud-topic-title')!;
    this.hudProgressValEl = document.getElementById('hud-progress-val')!;
    this.hudScoreValEl = document.getElementById('hud-score-val')!;
    this.btnMuteEl = document.getElementById('btn-mute') as HTMLButtonElement;
    this.opedAEl = document.getElementById('oped-a')!;
    this.opedBEl = document.getElementById('oped-b')!;
    this.vennStageEl = document.getElementById('venn-stage')!;
    this.feedbackStripEl = document.getElementById('feedback-strip')!;
    this.feedbackTextEl = document.getElementById('feedback-text')!;
    this.feedbackShortcutEl = document.getElementById('feedback-shortcut')!;
    this.tokenTrayEl = document.getElementById('token-tray')!;
    this.statChallengeCardEl = document.getElementById('stat-challenge-card')!;
    this.titleBestNoteEl = document.getElementById('title-best-note')!;
  }

  private async initAsync(): Promise<void> {
    await this.audio.preload();
    try {
      const saved = await loadState<PersistedProgress>(STORAGE_KEY, DEFAULT_PROGRESS);
      if (saved && typeof saved === 'object') {
        this.progress = {
          schemaVersion: 1,
          bestScore: Number.isFinite(saved.bestScore) ? saved.bestScore : 0,
          ratifiedTopicIds: Array.isArray(saved.ratifiedTopicIds)
            ? saved.ratifiedTopicIds.filter((id) => typeof id === 'string')
            : [],
          totalCorrectPlacements: Number.isFinite(saved.totalCorrectPlacements)
            ? saved.totalCorrectPlacements
            : 0,
          totalMistakes: Number.isFinite(saved.totalMistakes) ? saved.totalMistakes : 0
        };
        this.state.bestScore = this.progress.bestScore;
        if (this.progress.bestScore > 0) {
          this.titleBestNoteEl.textContent = `Best Moderator Score: ${this.progress.bestScore} · ${this.progress.ratifiedTopicIds.length}/${DEBATE_TOPICS.length} Accords Ratified`;
        }
      }
    } catch {
      // Fallback to default progress cleanly
    }

    registerAutoSave(
      () => ({
        [STORAGE_KEY]: this.buildSavePayload()
      }),
      { intervalMs: 12000 }
    );

    this.renderSummitTabs();
  }

  private buildSavePayload(): PersistedProgress {
    return {
      schemaVersion: 1,
      bestScore: Math.max(this.progress.bestScore, this.state.score),
      ratifiedTopicIds: Array.from(
        new Set([...this.progress.ratifiedTopicIds, ...Array.from(this.sessionRatified)])
      ),
      totalCorrectPlacements: this.progress.totalCorrectPlacements + this.sessionCorrect,
      totalMistakes: this.progress.totalMistakes + this.sessionMistakes
    };
  }

  private persistNow(): void {
    this.progress.bestScore = Math.max(this.progress.bestScore, this.state.score);
    this.state.bestScore = this.progress.bestScore;
    void saveState(STORAGE_KEY, this.buildSavePayload());
  }

  private updateTouchCopy(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarse) {
      this.feedbackShortcutEl.textContent = 'Tap token, then tap a Venn zone';
    }
  }

  private bindEvents(): void {
    const btnStart = document.getElementById('btn-start')!;
    btnStart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playUiClick();
      this.startNewSession();
    });

    const btnNext = document.getElementById('btn-next-summit')!;
    btnNext.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playUiClick();
      this.advanceAfterRatification();
    });

    const btnReplay = document.getElementById('btn-replay')!;
    btnReplay.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playUiClick();
      this.startNewSession();
    });

    this.btnMuteEl.addEventListener('click', () => {
      this.audio.toggleMute();
      this.state.muted = this.audio.isMuted();
      this.updateMuteButton();
    });

    // Drop zone click-to-place & keyboard activation
    const zones: DropZoneId[] = ['authorA', 'shared', 'authorB'];
    for (const zId of zones) {
      const zoneEl = document.getElementById(`zone-${zId}`)!;
      zoneEl.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        if (this.state.screen !== 'playing' || this.state.phase !== 'sorting') return;
        if (this.selectedTokenId) {
          const rect = zoneEl.getBoundingClientRect();
          this.attemptPlaceToken(
            this.selectedTokenId,
            zId,
            rect.left + rect.width * 0.5,
            rect.top + rect.height * 0.5
          );
        }
      });
      zoneEl.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && this.selectedTokenId) {
          e.preventDefault();
          const rect = zoneEl.getBoundingClientRect();
          this.attemptPlaceToken(
            this.selectedTokenId,
            zId,
            rect.left + rect.width * 0.5,
            rect.top + rect.height * 0.5
          );
        }
      });
    }

    // Global pointer events for smooth drag-and-drop
    window.addEventListener('pointermove', (e) => this.handlePointerMove(e));
    window.addEventListener('pointerup', (e) => this.handlePointerUp(e));
    window.addEventListener('pointercancel', () => this.cancelDrag());

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.state.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.audio.playUiClick();
        this.startNewSession();
        return;
      }
      if (this.state.screen === 'playing' && this.state.phase === 'ratified' && e.key === 'Enter') {
        e.preventDefault();
        this.audio.playUiClick();
        this.advanceAfterRatification();
        return;
      }
      if (this.state.screen === 'playing' && this.state.phase === 'sorting') {
        if (
          e.key === 'ArrowRight' ||
          e.key === 'ArrowDown' ||
          e.key === 'd' ||
          e.key === 'D' ||
          e.key === 'ArrowLeft' ||
          e.key === 'ArrowUp' ||
          e.key === 'a' ||
          e.key === 'A'
        ) {
          if (this.remainingTokens.length === 0) return;
          e.preventDefault();
          const dir =
            e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'a' || e.key === 'A'
              ? -1
              : 1;
          const curIdx = this.remainingTokens.findIndex((t) => t.id === this.selectedTokenId);
          const nextIdx =
            curIdx === -1
              ? 0
              : (curIdx + dir + this.remainingTokens.length) % this.remainingTokens.length;
          this.selectedTokenId = this.remainingTokens[nextIdx].id;
          this.state.player.selectedTokenId = this.selectedTokenId;
          this.renderTokenTray();
          this.setFeedback(
            'Token selected! Click Author A Only, Shared Ground, or Author B Only (or press 1, 2, or 3).',
            'neutral'
          );
          return;
        }
        if (e.key === '1' || e.key === '2' || e.key === '3') {
          const tokenId = this.selectedTokenId ?? this.remainingTokens[0]?.id ?? null;
          if (!tokenId) return;
          const zoneMap: Record<string, DropZoneId> = {
            '1': 'authorA',
            '2': 'shared',
            '3': 'authorB'
          };
          const zoneId = zoneMap[e.key];
          const zoneEl = document.getElementById(`zone-${zoneId}`);
          const rect = zoneEl?.getBoundingClientRect();
          this.attemptPlaceToken(
            tokenId,
            zoneId,
            rect ? rect.left + rect.width * 0.5 : window.innerWidth * 0.5,
            rect ? rect.top + rect.height * 0.5 : window.innerHeight * 0.5
          );
        }
      }
    });
  }

  private updateMuteButton(): void {
    const muted = this.audio.isMuted();
    this.btnMuteEl.textContent = muted ? 'Muted' : 'Sound On';
    this.btnMuteEl.setAttribute('aria-pressed', String(muted));
  }

  private startNewSession(): void {
    this.state.screen = 'playing';
    this.state.score = 0;
    this.state.streak = 0;
    this.state.lives = 3;
    this.state.totalMistakes = 0;
    this.state.ratifiedCount = 0;
    this.sessionCorrect = 0;
    this.sessionMistakes = 0;
    this.sessionRatified.clear();

    this.titleOverlayEl.classList.add('hidden');
    this.ratifyOverlayEl.classList.add('hidden');
    this.summaryOverlayEl.classList.add('hidden');
    this.hudBarEl.classList.remove('hidden');
    this.workspaceEl.classList.remove('hidden');

    this.loadTopic(0);
  }

  public loadTopic(index: number): void {
    const clamped = Math.max(0, Math.min(DEBATE_TOPICS.length - 1, index));
    const topic = DEBATE_TOPICS[clamped];

    this.state.topicIndex = clamped;
    this.state.topicId = topic.id;
    this.state.phase = 'sorting';
    this.state.placedCount = 0;
    this.state.totalTokens = topic.tokens.length;
    this.state.mistakesInRound = 0;
    this.statSolved = false;
    this.selectedTokenId = null;
    this.state.player.selectedTokenId = null;

    this.placedByZone = { authorA: [], shared: [], authorB: [] };
    this.remainingTokens = this.deterministicOrderTokens(topic.tokens);

    this.opedAEl.classList.remove('stat-phase-active');
    this.opedBEl.classList.remove('stat-phase-active');
    this.ratifyOverlayEl.classList.add('hidden');

    this.renderTopicPassages(topic);
    this.renderVennZones(topic);
    this.renderTokenTray();
    this.setPhaseUi('sorting');
    this.setFeedback(
      'Drag each statement token into Author A Only, Shared Ground, or Author B Only — or click a token and click a zone.',
      'neutral'
    );
    this.renderSummitTabs();
    this.updateHud();
  }

  private deterministicOrderTokens(tokens: StatementToken[]): StatementToken[] {
    // Interleave tokens neatly so zones aren't grouped trivially
    const order = [0, 1, 2, 3, 4, 5];
    return order.map((i) => tokens[i]).filter((t): t is StatementToken => Boolean(t));
  }

  private getCurrentTopic(): DebateTopic {
    return DEBATE_TOPICS[this.state.topicIndex];
  }

  private renderSummitTabs(): void {
    this.summitTabsEl.innerHTML = '';
    DEBATE_TOPICS.forEach((topic, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'summit-tab';
      const isRatified =
        this.sessionRatified.has(topic.id) || this.progress.ratifiedTopicIds.includes(topic.id);
      const isUnlocked = idx === 0 || idx <= this.sessionRatified.size || isRatified;
      if (idx === this.state.topicIndex && this.state.screen === 'playing') {
        btn.classList.add('active');
      }
      if (isRatified) {
        btn.classList.add('ratified');
      }
      btn.disabled = !isUnlocked;
      btn.textContent = isRatified ? `${topic.summitNumber} ✓` : topic.summitNumber;
      btn.title = topic.title;
      btn.addEventListener('click', () => {
        if (!isUnlocked) return;
        this.audio.unlockAndStartBgm();
        this.audio.playUiClick();
        if (this.state.screen !== 'playing') {
          this.state.screen = 'playing';
          this.titleOverlayEl.classList.add('hidden');
          this.summaryOverlayEl.classList.add('hidden');
          this.workspaceEl.classList.remove('hidden');
        }
        this.loadTopic(idx);
      });
      this.summitTabsEl.appendChild(btn);
    });
  }

  private renderTopicPassages(topic: DebateTopic): void {
    this.hudTopicTitleEl.textContent = topic.title;
    this.opedAEl.innerHTML = this.buildOpedHtml(topic.authorA);
    this.opedBEl.innerHTML = this.buildOpedHtml(topic.authorB);

    const surnameA = topic.authorA.name.split(' ').slice(-1)[0];
    const surnameB = topic.authorB.name.split(' ').slice(-1)[0];
    document.getElementById('zone-title-a')!.textContent = `Author A Only (${surnameA})`;
    document.getElementById('zone-sub-a')!.textContent = topic.authorA.stanceTag;
    document.getElementById('zone-title-b')!.textContent = `Author B Only (${surnameB})`;
    document.getElementById('zone-sub-b')!.textContent = topic.authorB.stanceTag;
  }

  private buildOpedHtml(author: AuthorPassage): string {
    const paragraphsHtml = author.paragraphs
      .map((p) => {
        const escapedStat = author.highlightedStat;
        if (escapedStat && p.includes(escapedStat)) {
          const parts = p.split(escapedStat);
          return `<p>${this.escapeHtml(parts[0])}<mark class="stat-mark">${this.escapeHtml(
            escapedStat
          )}</mark>${this.escapeHtml(parts.slice(1).join(escapedStat))}</p>`;
        }
        return `<p>${this.escapeHtml(p)}</p>`;
      })
      .join('');

    return `
      <div class="oped-header">
        <div class="oped-masthead">
          <div class="oped-pub">${this.escapeHtml(author.publication)}</div>
          <h2 class="oped-headline">“${this.escapeHtml(author.headline)}”</h2>
        </div>
        <div class="oped-meta">
          <div class="oped-author-name">${this.escapeHtml(author.name)}</div>
          <span class="stance-badge">${this.escapeHtml(author.stanceTag)}</span>
        </div>
      </div>
      <div class="oped-body">
        ${paragraphsHtml}
      </div>
    `;
  }

  private renderVennZones(topic: DebateTopic): void {
    const counts: Record<DropZoneId, number> = {
      authorA: topic.tokens.filter((t) => t.correctZone === 'authorA').length,
      shared: topic.tokens.filter((t) => t.correctZone === 'shared').length,
      authorB: topic.tokens.filter((t) => t.correctZone === 'authorB').length
    };

    const countIds: Record<DropZoneId, string> = {
      authorA: 'zone-count-a',
      shared: 'zone-count-shared',
      authorB: 'zone-count-b'
    };

    const placeholders: Record<DropZoneId, string> = {
      authorA: 'Place Author A unique claims here',
      shared: 'Place points both authors agree on',
      authorB: 'Place Author B unique claims here'
    };

    (['authorA', 'shared', 'authorB'] as DropZoneId[]).forEach((zId) => {
      const placed = this.placedByZone[zId];
      const countEl = document.getElementById(countIds[zId])!;
      countEl.textContent = `${placed.length}/${counts[zId]}`;

      const slotsEl = document.getElementById(`slots-${zId}`)!;
      slotsEl.innerHTML = '';

      if (placed.length === 0) {
        const ph = document.createElement('div');
        ph.className = 'zone-placeholder';
        ph.textContent = placeholders[zId];
        slotsEl.appendChild(ph);
      } else {
        for (const tok of placed) {
          const item = document.createElement('div');
          item.className = 'placed-token';
          item.innerHTML = `<span>${this.escapeHtml(tok.text)}</span><span class="stamp-badge">✓ Verified</span>`;
          slotsEl.appendChild(item);
        }
      }
    });
  }

  private renderTokenTray(): void {
    this.tokenTrayEl.innerHTML = '';
    const zones = document.querySelectorAll('.drop-zone');
    zones.forEach((z) => z.classList.toggle('target-ready', Boolean(this.selectedTokenId)));

    for (const tok of this.remainingTokens) {
      const card = document.createElement('div');
      card.className = 'statement-token';
      card.dataset.tokenId = tok.id;
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      if (this.selectedTokenId === tok.id) {
        card.classList.add('selected');
      }

      card.innerHTML = `
        <div class="token-text">${this.escapeHtml(tok.text)}</div>
        <div class="token-footer">
          <span>${this.escapeHtml(tok.evidenceTag)}</span>
          <span class="token-grip">⋮⋮ DRAG</span>
        </div>
      `;

      card.addEventListener('pointerdown', (e) => this.handleTokenPointerDown(e, tok, card));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.selectToken(tok.id);
        }
      });

      this.tokenTrayEl.appendChild(card);
    }
  }

  private selectToken(tokenId: string | null): void {
    this.selectedTokenId = this.selectedTokenId === tokenId ? null : tokenId;
    this.state.player.selectedTokenId = this.selectedTokenId;
    this.renderTokenTray();
    if (this.selectedTokenId) {
      this.audio.playPickup();
      this.setFeedback(
        'Token selected! Click Author A Only, Shared Ground, or Author B Only (or press 1, 2, or 3).',
        'neutral'
      );
    }
  }

  private handleTokenPointerDown(
    e: PointerEvent,
    token: StatementToken,
    cardEl: HTMLElement
  ): void {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (this.state.phase !== 'sorting') return;
    this.audio.unlockAndStartBgm();

    this.activeDrag = {
      tokenId: token.id,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      sourceEl: cardEl,
      ghostEl: null,
      hoveredZone: null
    };
  }

  private handlePointerMove(e: PointerEvent): void {
    const drag = this.activeDrag;
    if (!drag || e.pointerId !== drag.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.moved && Math.hypot(dx, dy) > 7) {
      drag.moved = true;
      this.audio.playPickup();
      drag.sourceEl.classList.add('dragging-source');

      const ghost = drag.sourceEl.cloneNode(true) as HTMLElement;
      ghost.classList.remove('dragging-source', 'selected');
      ghost.classList.add('drag-ghost');
      ghost.style.left = `${e.clientX}px`;
      ghost.style.top = `${e.clientY}px`;
      document.body.appendChild(ghost);
      drag.ghostEl = ghost;
    }

    if (drag.moved && drag.ghostEl) {
      drag.ghostEl.style.left = `${e.clientX}px`;
      drag.ghostEl.style.top = `${e.clientY}px`;

      const zoneId = this.findDropZoneAt(e.clientX, e.clientY);
      if (zoneId !== drag.hoveredZone) {
        drag.hoveredZone = zoneId;
        this.highlightHoveredZone(zoneId);
      }
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    const drag = this.activeDrag;
    if (!drag || e.pointerId !== drag.pointerId) return;

    const wasDrag = drag.moved;
    const tokenId = drag.tokenId;
    const dropZone = wasDrag ? this.findDropZoneAt(e.clientX, e.clientY) : null;

    this.cleanupDragVisuals();
    this.activeDrag = null;

    if (!wasDrag) {
      this.selectToken(tokenId);
      return;
    }

    if (dropZone) {
      this.attemptPlaceToken(tokenId, dropZone, e.clientX, e.clientY);
    }
  }

  private cancelDrag(): void {
    if (!this.activeDrag) return;
    this.cleanupDragVisuals();
    this.activeDrag = null;
  }

  private cleanupDragVisuals(): void {
    if (!this.activeDrag) return;
    this.activeDrag.sourceEl.classList.remove('dragging-source');
    if (this.activeDrag.ghostEl) {
      this.activeDrag.ghostEl.remove();
    }
    this.highlightHoveredZone(null);
  }

  private findDropZoneAt(x: number, y: number): DropZoneId | null {
    const zones: DropZoneId[] = ['authorA', 'shared', 'authorB'];
    for (const zId of zones) {
      const el = document.getElementById(`zone-${zId}`);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
        return zId;
      }
    }
    return null;
  }

  private highlightHoveredZone(zoneId: DropZoneId | null): void {
    (['authorA', 'shared', 'authorB'] as DropZoneId[]).forEach((zId) => {
      const el = document.getElementById(`zone-${zId}`);
      el?.classList.toggle('drag-over', zId === zoneId);
    });
  }

  private attemptPlaceToken(
    tokenId: string,
    zoneId: DropZoneId,
    fxX: number,
    fxY: number
  ): void {
    const idx = this.remainingTokens.findIndex((t) => t.id === tokenId);
    if (idx === -1) return;
    const token = this.remainingTokens[idx];
    const zoneEl = document.getElementById(`zone-${zoneId}`)!;

    if (token.correctZone === zoneId) {
      // Correct match!
      this.remainingTokens.splice(idx, 1);
      this.placedByZone[zoneId].push(token);
      this.selectedTokenId = null;
      this.state.player.selectedTokenId = null;

      this.state.placedCount += 1;
      this.state.streak += 1;
      this.sessionCorrect += 1;
      const bonus = 100 + Math.min(this.state.streak - 1, 5) * 20;
      this.state.score += bonus;

      this.audio.playDeskStamp();
      this.deskFx.emitStampBurst(fxX, fxY, '#1e8a52');
      navigator.vibrate?.(18);

      zoneEl.classList.remove('zone-flash-ok');
      void zoneEl.offsetWidth;
      zoneEl.classList.add('zone-flash-ok');

      this.renderVennZones(this.getCurrentTopic());
      this.renderTokenTray();
      this.updateHud();

      if (this.remainingTokens.length === 0) {
        this.setFeedback(
          'All statement tokens verified! Now analyze the Shared Statistic below.',
          'success'
        );
        window.setTimeout(() => {
          if (this.state.screen === 'playing' && this.state.phase === 'sorting') {
            this.enterStatisticPhase();
          }
        }, 420);
      } else {
        this.setFeedback(
          `Stamped! +${bonus} pts (${this.state.placedCount}/${this.state.totalTokens} claims sorted).`,
          'success'
        );
      }
    } else {
      // Mismatch — gentle bounce back + brief hint
      this.state.streak = 0;
      this.state.mistakesInRound += 1;
      this.state.totalMistakes += 1;
      this.sessionMistakes += 1;

      this.audio.playMismatch();
      this.deskFx.emitMismatchPulse(fxX, fxY);
      navigator.vibrate?.(10);

      zoneEl.classList.remove('zone-flash-err');
      void zoneEl.offsetWidth;
      zoneEl.classList.add('zone-flash-err');

      const cardEl = this.tokenTrayEl.querySelector(`[data-token-id="${tokenId}"]`);
      if (cardEl) {
        cardEl.classList.remove('bounce-back');
        void (cardEl as HTMLElement).offsetWidth;
        cardEl.classList.add('bounce-back');
      }

      this.setFeedback(`Not quite — Hint: ${token.hint}`, 'hint');
      this.updateHud();
    }
  }

  private setPhaseUi(phase: RoundPhase): void {
    this.state.phase = phase;
    const isSorting = phase === 'sorting';
    this.vennStageEl.classList.toggle('hidden', !isSorting);
    this.feedbackStripEl.classList.toggle('hidden', !isSorting);
    this.tokenTrayEl.classList.toggle('hidden', !isSorting);
    this.statChallengeCardEl.classList.toggle('hidden', phase !== 'statistic');
  }

  private enterStatisticPhase(): void {
    const topic = this.getCurrentTopic();
    const challenge = topic.statisticChallenge;
    this.setPhaseUi('statistic');

    this.opedAEl.classList.add('stat-phase-active');
    this.opedBEl.classList.add('stat-phase-active');

    this.statChallengeCardEl.innerHTML = `
      <div class="stat-banner">
        <span class="stat-kicker">Phase 2 · Shared Statistic Synthesis</span>
        <span style="font-size:12.5px;color:#5a4a39;font-weight:700;">Compare the gold-highlighted data in both op-eds above</span>
      </div>
      <div class="stat-quote-box">${this.escapeHtml(challenge.statQuote)}</div>
      <div class="stat-question">${this.escapeHtml(challenge.question)}</div>
      <div class="stat-options-grid" id="stat-options-grid"></div>
      <div class="stat-feedback" id="stat-feedback"></div>
    `;

    const grid = document.getElementById('stat-options-grid')!;
    const feedbackEl = document.getElementById('stat-feedback')!;

    challenge.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stat-option-btn';
      btn.innerHTML = `
        <span class="opt-letter">${this.escapeHtml(opt.label)}</span>
        <span>${this.escapeHtml(opt.text)}</span>
      `;
      btn.addEventListener('click', () => {
        if (this.statSolved) return;
        this.audio.unlockAndStartBgm();

        if (opt.isCorrect) {
          this.statSolved = true;
          btn.classList.add('correct');
          feedbackEl.className = 'stat-feedback ok';
          feedbackEl.textContent = opt.feedback;

          this.sessionCorrect += 1;
          this.state.score += 250;
          this.updateHud();

          const rect = btn.getBoundingClientRect();
          this.deskFx.emitStampBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5);
          this.audio.playDeskStamp();

          window.setTimeout(() => this.ratifyCurrentTreaty(), 520);
        } else {
          btn.classList.add('wrong');
          btn.disabled = true;
          this.state.mistakesInRound += 1;
          this.state.totalMistakes += 1;
          this.sessionMistakes += 1;
          this.audio.playMismatch();
          feedbackEl.className = 'stat-feedback';
          feedbackEl.textContent = opt.feedback;
        }
      });
      grid.appendChild(btn);
    });
  }

  private ratifyCurrentTreaty(): void {
    const topic = this.getCurrentTopic();
    this.state.phase = 'ratified';
    this.sessionRatified.add(topic.id);
    this.state.ratifiedCount = this.sessionRatified.size;
    this.persistNow();
    this.renderSummitTabs();
    this.updateHud();

    this.audio.playRatifyTreaty();
    this.deskFx.emitRatifyCelebration(window.innerWidth * 0.5, window.innerHeight * 0.44);
    navigator.vibrate?.([22, 40, 28]);

    document.getElementById('ratify-summit-num')!.textContent = `${topic.summitNumber} RATIFIED`;
    document.getElementById('ratify-treaty-name')!.textContent = topic.treatyName;
    document.getElementById('ratify-summary-line')!.textContent =
      `You mapped all ${topic.tokens.length} claims and decoded the shared statistic between ${topic.authorA.name} and ${topic.authorB.name}.`;
    document.getElementById('ratify-clause-box')!.textContent =
      topic.statisticChallenge.synthesisTakeaway;

    const btnNext = document.getElementById('btn-next-summit')!;
    const hasMore = this.state.topicIndex < DEBATE_TOPICS.length - 1;
    btnNext.textContent = hasMore ? 'Next Summit →' : 'View Summit Summary →';

    this.ratifyOverlayEl.classList.remove('hidden');
  }

  private advanceAfterRatification(): void {
    this.ratifyOverlayEl.classList.add('hidden');
    if (this.state.topicIndex < DEBATE_TOPICS.length - 1) {
      this.loadTopic(this.state.topicIndex + 1);
    } else {
      this.showCompletionSummary();
    }
  }

  private showCompletionSummary(): void {
    this.state.screen = 'gameover';
    this.persistNow();

    const totalAttempts = this.sessionCorrect + this.sessionMistakes;
    const accuracy =
      totalAttempts > 0 ? Math.round((this.sessionCorrect / totalAttempts) * 100) : 100;

    document.getElementById('sum-score')!.textContent = String(this.state.score);
    document.getElementById('sum-accuracy')!.textContent = `${accuracy}%`;
    document.getElementById('sum-best')!.textContent = String(this.state.bestScore);

    const listEl = document.getElementById('sum-treaty-list')!;
    listEl.innerHTML = DEBATE_TOPICS.map(
      (t) => `
      <div class="treaty-list-item">
        <img src="assets/sprites/ratified_seal.png" alt="Seal" />
        <div>
          <div class="treaty-list-name">${this.escapeHtml(t.summitNumber)}: ${this.escapeHtml(t.treatyName)}</div>
          <div class="treaty-list-sub">${this.escapeHtml(t.subtitle)}</div>
        </div>
      </div>
    `
    ).join('');

    this.summaryOverlayEl.classList.remove('hidden');
    this.deskFx.emitRatifyCelebration(window.innerWidth * 0.5, window.innerHeight * 0.35);
  }

  private setFeedback(text: string, tone: 'neutral' | 'hint' | 'success'): void {
    this.feedbackTextEl.textContent = text;
    this.feedbackStripEl.classList.toggle('is-hint', tone === 'hint');
    this.feedbackStripEl.classList.toggle('is-success', tone === 'success');
  }

  private updateHud(): void {
    this.hudProgressValEl.textContent = `${this.state.placedCount}/${this.state.totalTokens}`;
    this.hudScoreValEl.textContent = String(this.state.score);
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  private loop = (now: number): void => {
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;

    if (!this.paused) {
      this.deskFx.step(dt);
      this.deskFx.render();
    }

    this.rafId = window.requestAnimationFrame(this.loop);
  };

  public sim(seconds: number): void {
    const steps = Math.max(1, Math.round(seconds / (1 / 60)));
    const dt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      this.deskFx.step(dt);
    }
    this.deskFx.render();
  }

  public pause(): void {
    this.paused = true;
  }

  public resume(): void {
    this.paused = false;
    this.lastTime = performance.now();
  }

  private registerWindowHandle(): void {
    window.game = {
      state: this.state,
      sim: (seconds: number) => this.sim(seconds),
      pause: () => this.pause(),
      resume: () => this.resume(),
      selectTopic: (index: number) => this.loadTopic(index)
    };
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new SummitSynthesisGame();
});
