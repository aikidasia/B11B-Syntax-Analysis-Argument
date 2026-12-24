import type {
  AppealType,
  CampaignCase,
  CaseResult,
  ExcerptSegment,
  GameRuntimeState,
  PrismScreenPos,
  VerdictId,
} from './types';
import { VERDICT_OPTIONS } from './data/cases';

export interface UICallbacks {
  onStartGame: (timedMode: boolean) => void;
  onSelectSegment: (id: string) => void;
  onTagSegment: (segmentId: string, appeal: AppealType) => void;
  onDragHover: (appeal: AppealType | null) => void;
  onSubmitVerdict: (verdict: VerdictId) => void;
  onNextCase: () => void;
  onRestartAll: () => void;
  onTogglePause: () => void;
  onToggleMute: () => boolean;
}

const APPEAL_META: Record<AppealType, { label: string; sub: string; key: string; colorClass: string }> = {
  ethos: { label: 'ETHOS', sub: 'Credibility', key: '1', colorClass: 'ethos' },
  pathos: { label: 'PATHOS', sub: 'Emotion', key: '2', colorClass: 'pathos' },
  logos: { label: 'LOGOS', sub: 'Logic / Data', key: '3', colorClass: 'logos' },
};

export class UIManager {
  private root: HTMLElement;
  private cb: UICallbacks;

  private titleOverlay!: HTMLElement;
  private startBtn!: HTMLButtonElement;
  private timedToggle!: HTMLButtonElement;
  private timedMode = true;

  private hudBar!: HTMLElement;
  private hudCase!: HTMLElement;
  private hudTitle!: HTMLElement;
  private hudBalance!: HTMLElement;
  private hudTimer!: HTMLElement;
  private hudScore!: HTMLElement;
  private hudAcc!: HTMLElement;
  private pauseBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private helpBtn!: HTMLButtonElement;

  private prismLabelsLayer!: HTMLElement;
  private prismBadges!: Record<AppealType, HTMLElement>;
  private prismCounts!: Record<AppealType, HTMLElement>;
  private prismFills!: Record<AppealType, HTMLElement>;

  private feedbackToast!: HTMLElement;
  private toastTimer: number | null = null;

  private dock!: HTMLElement;
  private dockBriefing!: HTMLElement;
  private dockCards!: HTMLElement;

  private pauseOverlay!: HTMLElement;
  private helpOverlay!: HTMLElement;
  private verdictOverlay!: HTMLElement;
  private debriefOverlay!: HTMLElement;
  private gameoverOverlay!: HTMLElement;

  private prismPositions: Record<AppealType, PrismScreenPos> | null = null;
  private draggingSegmentId: string | null = null;
  private dragGhost: HTMLElement | null = null;
  private lastDragHover: AppealType | null = null;
  private isCoarsePointer = false;

  constructor(root: HTMLElement, callbacks: UICallbacks) {
    this.root = root;
    this.cb = callbacks;
    this.isCoarsePointer =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;

    this.buildDOM();
    this.bindGlobalDrag();
  }

  private buildDOM(): void {
    this.root.innerHTML = `
      <!-- Top Civic Studio HUD -->
      <header class="hud-bar hidden" id="hud-bar">
        <div class="hud-left">
          <span class="hud-pill" id="hud-case">CASE 01/06</span>
          <span class="hud-campaign-title" id="hud-title">Harborview Clean Water</span>
        </div>
        <div class="hud-center">
          <div class="balance-badge neutral" id="hud-balance">CALIBRATING PRISM</div>
          <div class="timer-pill" id="hud-timer">01:15</div>
        </div>
        <div class="hud-right">
          <div class="stat-chip"><span class="stat-lbl">SCORE</span><strong id="hud-score">0</strong></div>
          <div class="stat-chip"><span class="stat-lbl">ACC</span><strong id="hud-acc">100%</strong></div>
          <button class="icon-btn" id="btn-pause" title="Pause / Review (P)" aria-label="Pause">⏸</button>
          <button class="icon-btn" id="btn-mute" title="Toggle Audio" aria-label="Toggle Audio">🔊</button>
          <button class="icon-btn" id="btn-help" title="Rhetorical Guide" aria-label="Rhetorical Guide">?</button>
        </div>
      </header>

      <!-- Synced Prism Badges positioned beneath each Phaser Prism -->
      <div class="prism-labels-layer hidden" id="prism-labels-layer">
        ${(['ethos', 'pathos', 'logos'] as AppealType[])
          .map(
            (a) => `
          <button class="prism-badge ${a}" data-appeal="${a}" id="prism-badge-${a}">
            <div class="prism-badge-top">
              <span class="prism-name">${APPEAL_META[a].label}</span>
              <span class="prism-sub">${APPEAL_META[a].sub}</span>
              <span class="prism-key">${this.isCoarsePointer ? 'TAP' : '[' + APPEAL_META[a].key + ']'}</span>
            </div>
            <div class="prism-meter-track">
              <div class="prism-meter-fill ${a}" id="prism-fill-${a}" style="width:0%"></div>
            </div>
            <div class="prism-count" id="prism-count-${a}">0 streams</div>
          </button>`
          )
          .join('')}
      </div>

      <!-- Immediate Feedback Toast -->
      <div class="feedback-toast hidden" id="feedback-toast"></div>

      <!-- Bottom Excerpt Sorting Dock -->
      <section class="excerpt-dock hidden" id="excerpt-dock">
        <div class="dock-header">
          <span class="dock-briefing" id="dock-briefing"></span>
          <span class="dock-hint" id="dock-hint">${
            this.isCoarsePointer
              ? 'Drag or tap a card, then tap a Prism'
              : 'Drag card to a Prism, or click card + press [1] Ethos · [2] Pathos · [3] Logos'
          }</span>
        </div>
        <div class="dock-cards" id="dock-cards"></div>
      </section>

      <!-- Title Overlay (transparent over live animated Phaser board) -->
      <div class="modal-backdrop title-backdrop" id="title-overlay">
        <div class="studio-panel title-panel">
          <div class="civic-eyebrow">CIVIC AD-REVIEW BOARD · ANALYST TERMINAL</div>
          <h1 class="game-title">PRISM OF PERSUASION</h1>
          <p class="title-sub">
            Dissect speeches and futuristic product ads into three glowing rhetorical streams—spot ethical balance vs. manipulative extremes.
          </p>
          <div class="appeal-legend">
            <div class="legend-item ethos">
              <strong>ETHOS</strong>
              <span>Credibility, credentials &amp; authority</span>
            </div>
            <div class="legend-item pathos">
              <strong>PATHOS</strong>
              <span>Emotion, fear, pride &amp; urgency</span>
            </div>
            <div class="legend-item logos">
              <strong>LOGOS</strong>
              <span>Data, lab tests &amp; logical proof</span>
            </div>
          </div>
          <div class="title-controls">
            <button class="mode-toggle active" id="btn-timed-toggle">
              ⏱ Timed Pressure: ON
            </button>
            <button class="primary-btn" id="btn-start" disabled>
              LOADING STUDIO...
            </button>
          </div>
        </div>
      </div>

      <!-- Pause / Review Overlay -->
      <div class="modal-backdrop hidden" id="pause-overlay">
        <div class="studio-panel compact-panel">
          <div class="civic-eyebrow">ANALYSIS PAUSED</div>
          <h2 class="panel-title">Review Mode</h2>
          <p class="panel-copy">Take a breather and review the three rhetorical pillars before resuming your live board audit.</p>
          <div class="appeal-legend compact">
            <div class="legend-item ethos"><strong>ETHOS</strong><span>Who is speaking &amp; why trust them?</span></div>
            <div class="legend-item pathos"><strong>PATHOS</strong><span>What emotion is being triggered?</span></div>
            <div class="legend-item logos"><strong>LOGOS</strong><span>What verifiable data or math is cited?</span></div>
          </div>
          <div class="panel-actions">
            <button class="primary-btn" id="btn-resume">RESUME ANALYSIS</button>
          </div>
        </div>
      </div>

      <!-- Quick Guide Overlay -->
      <div class="modal-backdrop hidden" id="help-overlay">
        <div class="studio-panel compact-panel">
          <div class="civic-eyebrow">ANALYST FIELD GUIDE</div>
          <h2 class="panel-title">Spotting Manipulative Extremes</h2>
          <ul class="guide-list">
            <li><strong class="txt-balanced">Ethically Balanced:</strong> Blends credible Ethos, human Pathos, and real Logos data.</li>
            <li><strong class="txt-pathos">Fear-Mongering Trap:</strong> Overloads panic and dread with zero Logos evidence.</li>
            <li><strong class="txt-logos">Hype Mirage:</strong> Flashy buzzwords, FOMO, and celebrity endorsements with no real data.</li>
            <li><strong class="txt-ethos">False Authority:</strong> Stacks prestigious titles and VIP status with zero proof.</li>
          </ul>
          <div class="panel-actions">
            <button class="primary-btn" id="btn-close-help">GOT IT</button>
          </div>
        </div>
      </div>

      <!-- Board Review Verdict Overlay -->
      <div class="modal-backdrop hidden" id="verdict-overlay"></div>

      <!-- Case Debrief Overlay -->
      <div class="modal-backdrop hidden" id="debrief-overlay"></div>

      <!-- Final Certification / Game Over Overlay -->
      <div class="modal-backdrop hidden" id="gameover-overlay"></div>
    `;

    this.titleOverlay = this.q('#title-overlay');
    this.startBtn = this.q('#btn-start') as HTMLButtonElement;
    this.timedToggle = this.q('#btn-timed-toggle') as HTMLButtonElement;

    this.hudBar = this.q('#hud-bar');
    this.hudCase = this.q('#hud-case');
    this.hudTitle = this.q('#hud-title');
    this.hudBalance = this.q('#hud-balance');
    this.hudTimer = this.q('#hud-timer');
    this.hudScore = this.q('#hud-score');
    this.hudAcc = this.q('#hud-acc');
    this.pauseBtn = this.q('#btn-pause') as HTMLButtonElement;
    this.muteBtn = this.q('#btn-mute') as HTMLButtonElement;
    this.helpBtn = this.q('#btn-help') as HTMLButtonElement;

    this.prismLabelsLayer = this.q('#prism-labels-layer');
    this.prismBadges = {
      ethos: this.q('#prism-badge-ethos'),
      pathos: this.q('#prism-badge-pathos'),
      logos: this.q('#prism-badge-logos'),
    };
    this.prismCounts = {
      ethos: this.q('#prism-count-ethos'),
      pathos: this.q('#prism-count-pathos'),
      logos: this.q('#prism-count-logos'),
    };
    this.prismFills = {
      ethos: this.q('#prism-fill-ethos'),
      pathos: this.q('#prism-fill-pathos'),
      logos: this.q('#prism-fill-logos'),
    };

    this.feedbackToast = this.q('#feedback-toast');
    this.dock = this.q('#excerpt-dock');
    this.dockBriefing = this.q('#dock-briefing');
    this.dockCards = this.q('#dock-cards');

    this.pauseOverlay = this.q('#pause-overlay');
    this.helpOverlay = this.q('#help-overlay');
    this.verdictOverlay = this.q('#verdict-overlay');
    this.debriefOverlay = this.q('#debrief-overlay');
    this.gameoverOverlay = this.q('#gameover-overlay');

    // Wire static controls
    this.timedToggle.addEventListener('click', () => {
      this.timedMode = !this.timedMode;
      this.timedToggle.classList.toggle('active', this.timedMode);
      this.timedToggle.textContent = this.timedMode
        ? '⏱ Timed Pressure: ON'
        : '⏱ Timed Pressure: OFF (Relaxed)';
    });

    this.startBtn.addEventListener('click', () => {
      if (this.startBtn.disabled) return;
      this.cb.onStartGame(this.timedMode);
    });

    this.pauseBtn.addEventListener('click', () => this.cb.onTogglePause());
    this.q('#btn-resume').addEventListener('click', () => this.cb.onTogglePause());
    this.muteBtn.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.setMuteIcon(muted);
    });
    this.helpBtn.addEventListener('click', () => {
      this.helpOverlay.classList.remove('hidden');
    });
    this.q('#btn-close-help').addEventListener('click', () => {
      this.helpOverlay.classList.add('hidden');
    });

    (['ethos', 'pathos', 'logos'] as AppealType[]).forEach((appeal) => {
      this.prismBadges[appeal].addEventListener('click', () => {
        const selectedCard = this.dockCards.querySelector('.excerpt-card.selected') as HTMLElement | null;
        if (selectedCard?.dataset.id) {
          this.cb.onTagSegment(selectedCard.dataset.id, appeal);
        }
      });
    });
  }

  private q(selector: string): HTMLElement {
    const el = this.root.querySelector(selector);
    if (!el) throw new Error(`Missing UI element ${selector}`);
    return el as HTMLElement;
  }

  setSceneReady(): void {
    this.startBtn.disabled = false;
    this.startBtn.textContent = 'START ANALYSIS';
  }

  setMuteIcon(muted: boolean): void {
    this.muteBtn.innerHTML = muted
      ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>'
      : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>';
  }

  updatePrismLayout(positions: Record<AppealType, PrismScreenPos>): void {
    this.prismPositions = positions;
    const compact = window.innerHeight < 480;
    (['ethos', 'pathos', 'logos'] as AppealType[]).forEach((appeal) => {
      const pos = positions[appeal];
      const badge = this.prismBadges[appeal];
      const offsetY = pos.radius + (compact ? 22 : 30);
      badge.style.left = `${Math.round(pos.x)}px`;
      badge.style.top = `${Math.round(pos.y + offsetY)}px`;
    });
  }

  renderState(
    state: GameRuntimeState,
    currentCase: CampaignCase,
    remainingSegments: ExcerptSegment[]
  ): void {
    const playing = state.screen === 'playing';
    const inGame = state.screen !== 'title';

    this.titleOverlay.classList.toggle('hidden', state.screen !== 'title');
    this.hudBar.classList.toggle('hidden', !playing);
    this.prismLabelsLayer.classList.toggle('hidden', !playing);
    this.dock.classList.toggle('hidden', !playing);
    this.pauseOverlay.classList.toggle('hidden', !(playing && state.paused));
    if (!playing) {
      this.feedbackToast.classList.add('hidden');
    }

    if (state.screen !== 'verdict') this.verdictOverlay.classList.add('hidden');
    if (state.screen !== 'debrief') this.debriefOverlay.classList.add('hidden');
    if (state.screen !== 'gameover') this.gameoverOverlay.classList.add('hidden');

    if (!inGame) return;

    // HUD fields
    this.hudCase.textContent = `CASE 0${currentCase.caseNumber}/0${state.totalCases} · ${currentCase.difficulty.toUpperCase()}`;
    this.hudTitle.textContent = currentCase.title;
    this.hudScore.textContent = `${state.score}`;
    const acc =
      state.totalTags > 0 ? Math.round((state.correctTags / state.totalTags) * 100) : 100;
    this.hudAcc.textContent = `${acc}%`;

    // Timer
    if (state.timedMode) {
      const secs = Math.max(0, Math.ceil(state.timeRemaining));
      const mm = String(Math.floor(secs / 60)).padStart(2, '0');
      const ss = String(secs % 60).padStart(2, '0');
      this.hudTimer.textContent = `⏱ ${mm}:${ss}`;
      this.hudTimer.classList.toggle('urgent', secs <= 15 && playing);
    } else {
      this.hudTimer.textContent = '⏱ RELAXED';
      this.hudTimer.classList.remove('urgent');
    }

    // Balance readout
    this.hudBalance.className = 'balance-badge';
    if (state.imbalanceWarning) {
      this.hudBalance.classList.add('warning');
      this.hudBalance.textContent = `⚠ ${state.imbalanceWarning}`;
    } else if (state.meters.ethos > 0 && state.meters.pathos > 0 && state.meters.logos > 0) {
      this.hudBalance.classList.add('balanced');
      this.hudBalance.textContent = '✦ BALANCED SIGNAL';
    } else {
      this.hudBalance.classList.add('neutral');
      this.hudBalance.textContent = `SORTING (${state.remainingSegments} LEFT)`;
    }

    // Prism meters
    const maxMeter = Math.max(3, currentCase.segments.length - 1);
    (['ethos', 'pathos', 'logos'] as AppealType[]).forEach((appeal) => {
      const val = state.meters[appeal];
      const pct = Math.min(100, Math.round((val / maxMeter) * 100));
      this.prismFills[appeal].style.width = `${pct}%`;
      this.prismCounts[appeal].textContent = `${val} ${val === 1 ? 'stream' : 'streams'}`;
    });

    // Excerpt dock
    if (playing) {
      this.dockBriefing.textContent = currentCase.briefing;
      this.renderCards(remainingSegments, state.player.selectedSegmentId);
    }
  }

  private renderCards(segments: ExcerptSegment[], selectedId: string | null): void {
    this.dockCards.innerHTML = '';
    for (const seg of segments) {
      const card = document.createElement('div');
      card.className = `excerpt-card${seg.id === selectedId ? ' selected' : ''}`;
      card.dataset.id = seg.id;
      card.tabIndex = 0;
      card.innerHTML = `
        <div class="card-quote">${seg.text}</div>
        <div class="card-footer">
          <span class="card-action">${seg.id === selectedId ? 'SELECTED · CHOOSE PRISM' : 'TAP OR DRAG TO PRISM'}</span>
        </div>
      `;

      card.addEventListener('pointerdown', (ev) => {
        if (ev.button !== 0 && ev.pointerType === 'mouse') return;
        this.cb.onSelectSegment(seg.id);
        this.startCardDrag(ev, seg, card);
      });

      this.dockCards.appendChild(card);
    }
  }

  private startCardDrag(ev: PointerEvent, seg: ExcerptSegment, cardEl: HTMLElement): void {
    const startX = ev.clientX;
    const startY = ev.clientY;
    let moved = false;

    const onMove = (moveEv: PointerEvent) => {
      const dx = moveEv.clientX - startX;
      const dy = moveEv.clientY - startY;
      if (!moved && Math.hypot(dx, dy) > 10) {
        moved = true;
        this.draggingSegmentId = seg.id;
        cardEl.classList.add('dragging');
        this.createDragGhost(seg.text, moveEv.clientX, moveEv.clientY);
      }
      if (moved && this.dragGhost) {
        this.dragGhost.style.left = `${moveEv.clientX}px`;
        this.dragGhost.style.top = `${moveEv.clientY}px`;
        const hit = this.hitTestPrism(moveEv.clientX, moveEv.clientY);
        if (hit !== this.lastDragHover) {
          this.lastDragHover = hit;
          this.cb.onDragHover(hit);
          (['ethos', 'pathos', 'logos'] as AppealType[]).forEach((a) => {
            this.prismBadges[a].classList.toggle('drop-hover', a === hit);
          });
        }
      }
    };

    const onUp = (upEv: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);

      cardEl.classList.remove('dragging');
      if (moved) {
        const hit = this.hitTestPrism(upEv.clientX, upEv.clientY);
        this.cleanupDrag();
        if (hit) {
          this.cb.onTagSegment(seg.id, hit);
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  private createDragGhost(text: string, x: number, y: number): void {
    this.removeDragGhost();
    const ghost = document.createElement('div');
    ghost.className = 'drag-ghost';
    ghost.textContent = text;
    ghost.style.left = `${x}px`;
    ghost.style.top = `${y}px`;
    document.body.appendChild(ghost);
    this.dragGhost = ghost;
  }

  private removeDragGhost(): void {
    if (this.dragGhost) {
      this.dragGhost.remove();
      this.dragGhost = null;
    }
  }

  private cleanupDrag(): void {
    this.draggingSegmentId = null;
    this.lastDragHover = null;
    this.cb.onDragHover(null);
    (['ethos', 'pathos', 'logos'] as AppealType[]).forEach((a) => {
      this.prismBadges[a].classList.remove('drop-hover');
    });
    this.removeDragGhost();
  }

  private bindGlobalDrag(): void {
    window.addEventListener('blur', () => {
      if (this.draggingSegmentId) this.cleanupDrag();
    });
  }

  private hitTestPrism(clientX: number, clientY: number): AppealType | null {
    // First check DOM prism badges
    for (const appeal of ['ethos', 'pathos', 'logos'] as AppealType[]) {
      const rect = this.prismBadges[appeal].getBoundingClientRect();
      const pad = 16;
      if (
        clientX >= rect.left - pad &&
        clientX <= rect.right + pad &&
        clientY >= rect.top - pad &&
        clientY <= rect.bottom + pad
      ) {
        return appeal;
      }
    }
    // Then check Phaser prism circle coordinates
    if (this.prismPositions) {
      for (const appeal of ['ethos', 'pathos', 'logos'] as AppealType[]) {
        const p = this.prismPositions[appeal];
        if (Math.hypot(clientX - p.x, clientY - p.y) <= p.radius * 1.45) {
          return appeal;
        }
      }
    }
    return null;
  }

  showToast(message: string, kind: 'correct' | 'wrong' | 'warning'): void {
    this.feedbackToast.textContent = message;
    this.feedbackToast.className = `feedback-toast ${kind}`;
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.feedbackToast.classList.add('hidden');
    }, 3200);
  }

  showVerdictModal(currentCase: CampaignCase, state: GameRuntimeState, timedOut: boolean): void {
    const total = Math.max(1, state.meters.ethos + state.meters.pathos + state.meters.logos);
    const pct = (n: number) => Math.round((n / total) * 100);

    this.verdictOverlay.innerHTML = `
      <div class="studio-panel verdict-panel">
        <div class="civic-eyebrow">BOARD REVIEW SHOWDOWN · CASE 0${currentCase.caseNumber}</div>
        <h2 class="panel-title">${timedOut ? 'Time Expired — Deliver Your Verdict' : 'Advise the Civic Ad-Review Board'}</h2>
        <p class="panel-copy">
          Based on the prism energy streams for <strong>${currentCase.title}</strong>, how should the board classify this campaign?
        </p>
        <div class="verdict-telemetry">
          <div class="vt-bar ethos"><span>ETHOS</span><strong>${state.meters.ethos} (${pct(state.meters.ethos)}%)</strong></div>
          <div class="vt-bar pathos"><span>PATHOS</span><strong>${state.meters.pathos} (${pct(state.meters.pathos)}%)</strong></div>
          <div class="vt-bar logos"><span>LOGOS</span><strong>${state.meters.logos} (${pct(state.meters.logos)}%)</strong></div>
        </div>
        <div class="verdict-grid">
          ${VERDICT_OPTIONS.map(
            (opt) => `
            <button class="verdict-btn ${opt.id}" data-verdict="${opt.id}">
              <span class="verdict-tag">${opt.tag}</span>
              <strong class="verdict-title">${opt.title}</strong>
              <span class="verdict-sub">${opt.subtitle}</span>
            </button>`
          ).join('')}
        </div>
      </div>
    `;

    this.verdictOverlay.querySelectorAll('.verdict-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const verdict = (btn as HTMLElement).dataset.verdict as VerdictId;
        this.cb.onSubmitVerdict(verdict);
      });
    });

    this.verdictOverlay.classList.remove('hidden');
  }

  showDebriefModal(
    currentCase: CampaignCase,
    result: CaseResult,
    chosenVerdict: VerdictId,
    hasNext: boolean
  ): void {
    const chosenObj = VERDICT_OPTIONS.find((v) => v.id === chosenVerdict);
    const correctObj = VERDICT_OPTIONS.find((v) => v.id === currentCase.correctVerdict);
    const tagAcc =
      result.totalTags > 0 ? Math.round((result.correctTags / result.totalTags) * 100) : 0;

    this.debriefOverlay.innerHTML = `
      <div class="studio-panel debrief-panel">
        <div class="civic-eyebrow">CASE 0${currentCase.caseNumber} BOARD DEBRIEF</div>
        <h2 class="panel-title ${result.verdictCorrect ? 'txt-balanced' : 'txt-pathos'}">
          ${result.verdictCorrect ? '✓ BOARD VERDICT CONFIRMED' : '✕ BOARD REVISED YOUR VERDICT'}
        </h2>
        <div class="debrief-verdict-box">
          <div><strong>Official Classification:</strong> ${correctObj?.title ?? ''}</div>
          ${
            !result.verdictCorrect
              ? `<div class="muted-line">Your Call: ${chosenObj?.title ?? ''}</div>`
              : ''
          }
          <p class="debrief-explain">${currentCase.verdictExplanation}</p>
        </div>
        <div class="score-breakdown">
          <div class="sb-cell"><span>TAG ACCURACY</span><strong>${result.correctTags}/${result.totalTags} (${tagAcc}%)</strong></div>
          <div class="sb-cell"><span>VERDICT BONUS</span><strong>${result.verdictCorrect ? '+300' : '+0'}</strong></div>
          <div class="sb-cell"><span>SPEED BONUS</span><strong>+${result.timeBonus}</strong></div>
          <div class="sb-cell highlight"><span>CASE SCORE</span><strong>+${result.caseScore}</strong></div>
        </div>
        <div class="panel-actions">
          <button class="primary-btn" id="btn-next-case">
            ${hasNext ? 'NEXT CAMPAIGN →' : 'VIEW CERTIFICATION →'}
          </button>
        </div>
      </div>
    `;

    this.debriefOverlay.querySelector('#btn-next-case')?.addEventListener('click', () => {
      this.cb.onNextCase();
    });

    this.debriefOverlay.classList.remove('hidden');
  }

  showGameOverModal(
    state: GameRuntimeState,
    results: CaseResult[]
  ): void {
    const acc =
      state.totalTags > 0 ? Math.round((state.correctTags / state.totalTags) * 100) : 0;
    const verdictsRight = results.filter((r) => r.verdictCorrect).length;
    const rank =
      acc >= 85 && verdictsRight >= 5
        ? 'Chief Media-Literacy Strategist'
        : acc >= 65 && verdictsRight >= 3
          ? 'Senior Civic Prism Analyst'
          : 'Junior Ad-Review Fellow';

    this.gameoverOverlay.innerHTML = `
      <div class="studio-panel gameover-panel">
        <div class="civic-eyebrow">CIVIC AD-REVIEW BOARD · FINAL AUDIT COMPLETE</div>
        <h2 class="panel-title">${rank}</h2>
        <div class="score-breakdown">
          <div class="sb-cell highlight"><span>TOTAL SCORE</span><strong>${state.score}</strong></div>
          <div class="sb-cell"><span>BEST SCORE</span><strong>${state.highScore}</strong></div>
          <div class="sb-cell"><span>TAG ACCURACY</span><strong>${acc}%</strong></div>
          <div class="sb-cell"><span>VERDICTS</span><strong>${verdictsRight}/${results.length}</strong></div>
        </div>
        <div class="case-summary-list">
          ${results
            .map(
              (r, i) => `
            <div class="cs-row">
              <span>0${i + 1}. ${r.title}</span>
              <span class="${r.verdictCorrect ? 'txt-balanced' : 'txt-pathos'}">
                ${r.correctTags}/${r.totalTags} tags · ${r.verdictCorrect ? 'Verdict ✓' : 'Verdict ✕'}
              </span>
            </div>`
            )
            .join('')}
        </div>
        <div class="panel-actions">
          <button class="primary-btn" id="btn-play-again">PLAY AGAIN</button>
        </div>
      </div>
    `;

    this.gameoverOverlay.querySelector('#btn-play-again')?.addEventListener('click', () => {
      this.cb.onRestartAll();
    });

    this.gameoverOverlay.classList.remove('hidden');
  }
}
