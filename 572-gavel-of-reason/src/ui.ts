import type { CaseData, ExhibitCategory, ExhibitItem, GamePhase, GameScreen, SaveData } from './types';

export interface CourtroomUICallbacks {
  onStartCourt: () => void;
  onSelectCase: (caseIndex: number) => void;
  onSortExhibit: (exhibitId: string, category: ExhibitCategory) => { ok: boolean; message: string };
  onSelectReasoning: (optionId: string) => { ok: boolean; message: string };
  onNextCase: () => void;
  onReplayCase: () => void;
  onToggleMute: () => boolean;
  onPickupCard: () => void;
  onUiClick: () => void;
}

export interface UIRenderState {
  screen: GameScreen;
  phase: GamePhase;
  cases: CaseData[];
  caseIndex: number;
  score: number;
  caseScore: number;
  caseStars: number;
  accuracyPct: number;
  mistakes: number;
  sortedMap: Record<string, ExhibitCategory>;
  wrongReasoningIds: string[];
  correctReasoningId: string | null;
  feedbackText: string;
  feedbackTone: 'info' | 'correct' | 'wrong';
  save: SaveData;
  isMuted: boolean;
}

const TRAY_META: Array<{ category: ExhibitCategory; title: string; key: string; desc: string }> = [
  {
    category: 'strong',
    title: 'Strong Evidence',
    key: '1',
    desc: 'Verified data, studies, or concrete facts proving the claim'
  },
  {
    category: 'anecdote',
    title: 'Weak Anecdote',
    key: '2',
    desc: 'Personal stories or emotional appeals lacking factual backing'
  },
  {
    category: 'distractor',
    title: 'Off-Topic Distractor',
    key: '3',
    desc: 'Unrelated trivia or tangential facts off the claim'
  }
];

export class CourtroomUI {
  private root: HTMLElement;
  private cb: CourtroomUICallbacks;
  private selectedExhibitId: string | null = null;
  private docketOpen = false;
  private lastState: UIRenderState | null = null;

  // Pointer drag state
  private draggingId: string | null = null;
  private dragGhost: HTMLElement | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;

  // DOM refs
  private titleOverlay!: HTMLElement;
  private hudBar!: HTMLElement;
  private deskStage!: HTMLElement;
  private verdictBackdrop!: HTMLElement;
  private docketBackdrop!: HTMLElement;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerUp: (e: PointerEvent) => void;

  constructor(root: HTMLElement, callbacks: CourtroomUICallbacks) {
    this.root = root;
    this.cb = callbacks;
    this.buildShell();

    this.boundKeyDown = (e: KeyboardEvent) => this.handleKeyDown(e);
    this.boundPointerMove = (e: PointerEvent) => this.handlePointerMove(e);
    this.boundPointerUp = (e: PointerEvent) => this.handlePointerUp(e);

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('pointermove', this.boundPointerMove);
    window.addEventListener('pointerup', this.boundPointerUp);
    window.addEventListener('pointercancel', this.boundPointerUp);
  }

  private buildShell(): void {
    this.root.innerHTML = '';

    this.titleOverlay = document.createElement('div');
    this.titleOverlay.id = 'title-overlay';
    this.root.appendChild(this.titleOverlay);

    this.hudBar = document.createElement('header');
    this.hudBar.className = 'hud-bar';
    this.root.appendChild(this.hudBar);

    this.deskStage = document.createElement('main');
    this.deskStage.className = 'desk-stage';
    this.root.appendChild(this.deskStage);

    this.verdictBackdrop = document.createElement('div');
    this.verdictBackdrop.className = 'modal-backdrop hidden';
    this.root.appendChild(this.verdictBackdrop);

    this.docketBackdrop = document.createElement('div');
    this.docketBackdrop.className = 'modal-backdrop hidden';
    this.root.appendChild(this.docketBackdrop);
  }

  public render(state: UIRenderState): void {
    this.lastState = state;
    const currentCase = state.cases[state.caseIndex];
    const unsorted = currentCase.exhibits.filter((ex) => !state.sortedMap[ex.id]);

    // Ensure selectedExhibitId stays valid during sorting
    if (state.phase === 'sorting') {
      if (!this.selectedExhibitId || !unsorted.some((ex) => ex.id === this.selectedExhibitId)) {
        this.selectedExhibitId = unsorted.length > 0 ? unsorted[0].id : null;
      }
    } else {
      this.selectedExhibitId = null;
    }

    this.renderTitleOverlay(state);
    this.renderHud(state, currentCase);
    this.renderDeskStage(state, currentCase, unsorted);
    this.renderVerdictModal(state, currentCase);
    this.renderDocketModal(state);
  }

  private renderTitleOverlay(state: UIRenderState): void {
    if (state.screen !== 'title') {
      this.titleOverlay.classList.add('hidden');
      return;
    }
    this.titleOverlay.classList.remove('hidden');

    const totalStars = Object.values(state.save.caseStars).reduce((a, b) => a + b, 0);
    const maxStars = state.cases.length * 3;
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    const controlHint = isCoarse
      ? 'Tap or drag exhibit folders into the desk trays.'
      : 'Drag exhibit folders into trays, or click & press 1–3.';

    this.titleOverlay.innerHTML = `
      <div class="title-plaque">
        <img class="title-seal" src="assets/sprites/wax_seal.png" alt="Judicial Wax Seal" />
        <p class="title-kicker">Appellate Moot Court · CER Bench</p>
        <h1 class="title-heading">Gavel of Reason</h1>
        <p class="title-subtitle">
          Weigh each persuasive brief from the judge’s desk. Separate verified evidence from emotional appeals, then link the strongest proof to a sound Reasoning warrant.
        </p>
        <div class="title-pillars">
          <div class="pillar-chip">
            <strong>1. Claim</strong>
            <span>Inspect the pinned brief</span>
          </div>
          <div class="pillar-chip">
            <strong>2. Evidence</strong>
            <span>Sort data vs. anecdotes</span>
          </div>
          <div class="pillar-chip">
            <strong>3. Reasoning</strong>
            <span>Bridge proof to verdict</span>
          </div>
        </div>
        <button id="btn-start-court" class="btn-brass interactive" type="button">
          ${state.save.totalCasesSolved > 0 ? 'Resume Court' : 'Open Court'}
        </button>
        <p class="title-progress-note">
          ${controlHint}${totalStars > 0 ? ` · Bench Record: ${totalStars}/${maxStars} ★` : ''}
        </p>
      </div>
    `;

    const startBtn = this.titleOverlay.querySelector<HTMLButtonElement>('#btn-start-court');
    startBtn?.addEventListener('click', () => {
      this.cb.onStartCourt();
    });
  }

  private renderHud(state: UIRenderState, currentCase: CaseData): void {
    if (state.screen === 'title') {
      this.hudBar.style.visibility = 'hidden';
      return;
    }
    this.hudBar.style.visibility = 'visible';

    const phaseLabel =
      state.phase === 'sorting'
        ? 'Phase 1 · Sort Exhibits'
        : state.phase === 'reasoning'
          ? 'Phase 2 · Reasoning Bridge'
          : 'Verdict Delivered';

    this.hudBar.innerHTML = `
      <div class="hud-group">
        <div class="hud-pill interactive" id="hud-case-pill" title="Open Case Docket" style="cursor:pointer;">
          <span>Case <span class="accent">${currentCase.number}/${state.cases.length}</span></span>
          <span>· ${this.escapeHtml(currentCase.title)}</span>
        </div>
        <div class="hud-pill phase-badge">${phaseLabel}</div>
      </div>
      <div class="hud-group">
        <div class="hud-pill">
          <span>Score <span class="accent">${state.score}</span></span>
        </div>
        <button type="button" class="btn-secondary hud-btn interactive" id="btn-docket">Docket</button>
        <button type="button" class="btn-secondary hud-btn interactive" id="btn-mute" aria-label="Toggle Sound">
          ${state.isMuted ? 'Muted' : 'Audio On'}
        </button>
      </div>
    `;

    this.hudBar.querySelector('#hud-case-pill')?.addEventListener('click', () => {
      this.cb.onUiClick();
      this.docketOpen = true;
      if (this.lastState) this.renderDocketModal(this.lastState);
    });
    this.hudBar.querySelector('#btn-docket')?.addEventListener('click', () => {
      this.cb.onUiClick();
      this.docketOpen = true;
      if (this.lastState) this.renderDocketModal(this.lastState);
    });
    this.hudBar.querySelector('#btn-mute')?.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      const btn = this.hudBar.querySelector('#btn-mute');
      if (btn) btn.textContent = muted ? 'Muted' : 'Audio On';
    });
  }

  private renderDeskStage(state: UIRenderState, currentCase: CaseData, unsorted: ExhibitItem[]): void {
    if (state.screen === 'title') {
      this.deskStage.style.visibility = 'hidden';
      return;
    }
    this.deskStage.style.visibility = 'visible';

    const sortedCount = Object.keys(state.sortedMap).length;
    const totalCount = currentCase.exhibits.length;

    const strongExhibits = currentCase.exhibits.filter((ex) => ex.category === 'strong');

    const isSorting = state.phase === 'sorting';
    const isReasoning = state.phase === 'reasoning' || state.phase === 'verdict';

    this.deskStage.innerHTML = `
      <section class="claim-brief interactive" aria-label="Case Claim">
        <div class="claim-header">
          <span class="claim-label">Debatable Claim · Brief #0${currentCase.number}</span>
          <span class="claim-case-meta">${this.escapeHtml(currentCase.tierLabel)} · ${sortedCount}/${totalCount} Exhibits Filed</span>
        </div>
        <h2 class="claim-text">“${this.escapeHtml(currentCase.claim)}”</h2>
      </section>

      <div class="feedback-slot">
        <div class="feedback-banner ${state.feedbackTone}" role="status" aria-live="polite">
          ${this.escapeHtml(state.feedbackText)}
        </div>
      </div>

      <!-- PHASE 1: EXHIBIT SORTING -->
      <section class="phase-container ${isSorting ? '' : 'hidden'}" id="phase-sorting">
        <div class="exhibit-deck-wrap">
          <div class="exhibit-cards-row" id="exhibit-cards-row">
            ${unsorted
              .map(
                (ex) => `
              <article
                class="exhibit-card interactive ${ex.id === this.selectedExhibitId ? 'selected' : ''}"
                data-exhibit-id="${ex.id}"
                tabindex="0"
              >
                <div class="exhibit-top">
                  <span class="exhibit-code">${this.escapeHtml(ex.code)}</span>
                  <span class="exhibit-source">${this.escapeHtml(ex.source)}</span>
                </div>
                <p class="exhibit-body">${this.escapeHtml(ex.text)}</p>
              </article>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="trays-grid" id="trays-grid">
          ${TRAY_META.map((tray) => {
            const filed = currentCase.exhibits.filter((ex) => state.sortedMap[ex.id] === tray.category);
            return `
              <div class="desk-tray interactive" data-category="${tray.category}" role="button" tabindex="0">
                <div>
                  <div class="tray-head">
                    <h3 class="tray-title">${tray.title}</h3>
                    <span class="tray-key">${tray.key}</span>
                  </div>
                  <p class="tray-desc">${tray.desc}</p>
                </div>
                <div class="tray-filed-list">
                  ${
                    filed.length > 0
                      ? filed.map((ex) => `<span class="filed-chip">${this.escapeHtml(ex.code)} ✓</span>`).join('')
                      : `<span style="font-size:11px;color:#9d8a6e;">Drop or tap to file</span>`
                  }
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- PHASE 2: REASONING BRIDGE -->
      <section class="phase-container ${isReasoning ? '' : 'hidden'}" id="phase-reasoning">
        <div class="bridge-evidence-strip interactive">
          <p class="bridge-strip-title">Verified Strong Evidence — Link to Claim</p>
          <div class="bridge-evidence-items">
            ${strongExhibits
              .map(
                (ex) => `
              <div class="bridge-ev-card">
                <strong>${this.escapeHtml(ex.code)} (${this.escapeHtml(ex.source)}):</strong>
                <span>${this.escapeHtml(ex.text)}</span>
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        <p class="bridge-prompt">Select the Reasoning Warrant that explains WHY this evidence proves the Claim:</p>

        <div class="warrants-grid" id="warrants-grid">
          ${currentCase.reasoningOptions
            .map((opt, idx) => {
              const wrongPicked = state.wrongReasoningIds.includes(opt.id);
              const correctPicked = state.correctReasoningId === opt.id;
              return `
              <button
                type="button"
                class="warrant-card interactive ${wrongPicked ? 'wrong-picked' : ''} ${correctPicked ? 'correct-picked' : ''}"
                data-option-id="${opt.id}"
                ${state.phase === 'verdict' ? 'disabled' : ''}
              >
                <div class="warrant-head">
                  <span>${this.escapeHtml(opt.label)}</span>
                  <span>Key ${idx + 1}</span>
                </div>
                <p class="warrant-text">${this.escapeHtml(opt.text)}</p>
                <span class="warrant-cta">${
                  correctPicked ? 'Warrant Sustained ✓' : wrongPicked ? 'Overruled — Try Another' : 'Link Reasoning →'
                }</span>
              </button>
            `;
            })
            .join('')}
        </div>
      </section>
    `;

    this.bindSortingEvents();
    this.bindReasoningEvents();
  }

  private bindSortingEvents(): void {
    const cards = this.deskStage.querySelectorAll<HTMLElement>('.exhibit-card');
    cards.forEach((card) => {
      const exId = card.dataset.exhibitId;
      if (!exId) return;

      card.addEventListener('pointerdown', (e: PointerEvent) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        this.selectedExhibitId = exId;
        this.draggingId = exId;
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        this.dragMoved = false;

        // Highlight selected immediately
        cards.forEach((c) => c.classList.toggle('selected', c.dataset.exhibitId === exId));
        this.cb.onPickupCard();
      });
    });

    const trays = this.deskStage.querySelectorAll<HTMLElement>('.desk-tray');
    trays.forEach((tray) => {
      const cat = tray.dataset.category as ExhibitCategory | undefined;
      if (!cat) return;

      tray.addEventListener('click', () => {
        if (!this.selectedExhibitId) return;
        this.attemptSort(this.selectedExhibitId, cat);
      });
    });
  }

  private bindReasoningEvents(): void {
    const buttons = this.deskStage.querySelectorAll<HTMLButtonElement>('.warrant-card');
    buttons.forEach((btn) => {
      const optId = btn.dataset.optionId;
      if (!optId) return;
      btn.addEventListener('click', () => {
        this.cb.onSelectReasoning(optId);
      });
    });
  }

  private handlePointerMove(e: PointerEvent): void {
    if (!this.draggingId) return;

    const dx = e.clientX - this.dragStartX;
    const dy = e.clientY - this.dragStartY;
    if (!this.dragMoved && Math.hypot(dx, dy) > 8) {
      this.dragMoved = true;
      this.spawnDragGhost(this.draggingId, e.clientX, e.clientY);
    }

    if (this.dragMoved && this.dragGhost) {
      this.dragGhost.style.left = `${e.clientX}px`;
      this.dragGhost.style.top = `${e.clientY}px`;

      // Highlight hovered tray
      const trays = this.deskStage.querySelectorAll<HTMLElement>('.desk-tray');
      trays.forEach((tray) => {
        const rect = tray.getBoundingClientRect();
        const over =
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom;
        tray.classList.toggle('drop-hover', over);
      });
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    if (!this.draggingId) return;
    const exId = this.draggingId;
    const moved = this.dragMoved;

    this.draggingId = null;
    this.dragMoved = false;

    if (this.dragGhost) {
      this.dragGhost.remove();
      this.dragGhost = null;
    }

    const sourceEl = this.deskStage.querySelector<HTMLElement>(`.exhibit-card[data-exhibit-id="${exId}"]`);
    sourceEl?.classList.remove('dragging-source');

    let droppedCategory: ExhibitCategory | null = null;
    const trays = this.deskStage.querySelectorAll<HTMLElement>('.desk-tray');
    trays.forEach((tray) => {
      tray.classList.remove('drop-hover');
      if (moved) {
        const rect = tray.getBoundingClientRect();
        if (
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom
        ) {
          droppedCategory = (tray.dataset.category as ExhibitCategory) || null;
        }
      }
    });

    if (moved && droppedCategory) {
      this.attemptSort(exId, droppedCategory);
    }
  }

  private spawnDragGhost(exhibitId: string, x: number, y: number): void {
    const sourceEl = this.deskStage.querySelector<HTMLElement>(`.exhibit-card[data-exhibit-id="${exhibitId}"]`);
    if (!sourceEl) return;
    sourceEl.classList.add('dragging-source');

    const ghost = sourceEl.cloneNode(true) as HTMLElement;
    ghost.classList.remove('dragging-source');
    ghost.classList.add('drag-ghost');
    ghost.style.left = `${x}px`;
    ghost.style.top = `${y}px`;
    document.body.appendChild(ghost);
    this.dragGhost = ghost;
  }

  private attemptSort(exhibitId: string, category: ExhibitCategory): void {
    const result = this.cb.onSortExhibit(exhibitId, category);
    if (!result.ok) {
      const card = this.deskStage.querySelector<HTMLElement>(`.exhibit-card[data-exhibit-id="${exhibitId}"]`);
      if (card) {
        card.classList.remove('shake');
        void card.offsetWidth;
        card.classList.add('shake');
      }
    }
  }

  private renderVerdictModal(state: UIRenderState, currentCase: CaseData): void {
    if (state.phase !== 'verdict' || state.screen === 'title') {
      this.verdictBackdrop.classList.add('hidden');
      return;
    }
    this.verdictBackdrop.classList.remove('hidden');

    const starsStr = '★'.repeat(state.caseStars) + '☆'.repeat(3 - state.caseStars);
    const hasNext = state.caseIndex < state.cases.length - 1;
    const strongEx = currentCase.exhibits.filter((e) => e.category === 'strong');
    const correctWarrant = currentCase.reasoningOptions.find((r) => r.isCorrect);

    this.verdictBackdrop.innerHTML = `
      <div class="verdict-card interactive" role="dialog" aria-modal="true">
        <div class="verdict-top">
          <div>
            <p class="verdict-kicker">Verdict Delivered · Case #0${currentCase.number}</p>
            <h2 class="verdict-title">${hasNext ? 'Brief Sustained!' : 'Appellate Bench Mastered!'}</h2>
          </div>
          <img class="verdict-seal" src="assets/sprites/wax_seal.png" alt="Wax Seal" />
        </div>

        <div class="verdict-stats">
          <div class="stat-box">
            <span class="label">Judicial Rating</span>
            <span class="value stars-gold">${starsStr}</span>
          </div>
          <div class="stat-box">
            <span class="label">Accuracy</span>
            <span class="value">${state.accuracyPct}%</span>
          </div>
          <div class="stat-box">
            <span class="label">Case Score</span>
            <span class="value">+${state.caseScore}</span>
          </div>
        </div>

        <div class="cer-recap">
          <div class="cer-recap-row"><strong>Claim:</strong> ${this.escapeHtml(currentCase.claim)}</div>
          <div class="cer-recap-row"><strong>Strong Evidence:</strong> ${strongEx
            .map((e) => `${e.code} (${e.source})`)
            .join(' & ')}</div>
          <div class="cer-recap-row"><strong>Reasoning Warrant:</strong> ${this.escapeHtml(
            correctWarrant?.text ?? ''
          )}</div>
        </div>

        <div class="verdict-actions">
          <button type="button" class="btn-secondary interactive" id="btn-verdict-replay">Replay Case</button>
          <button type="button" class="btn-brass interactive" id="btn-verdict-next">
            ${hasNext ? `Next Case (#0${currentCase.number + 1}) →` : 'View Case Docket'}
          </button>
        </div>
      </div>
    `;

    this.verdictBackdrop.querySelector('#btn-verdict-replay')?.addEventListener('click', () => {
      this.cb.onReplayCase();
    });
    this.verdictBackdrop.querySelector('#btn-verdict-next')?.addEventListener('click', () => {
      if (hasNext) {
        this.cb.onNextCase();
      } else {
        this.cb.onUiClick();
        this.docketOpen = true;
        if (this.lastState) this.renderDocketModal(this.lastState);
      }
    });
  }

  private renderDocketModal(state: UIRenderState): void {
    if (!this.docketOpen) {
      this.docketBackdrop.classList.add('hidden');
      return;
    }
    this.docketBackdrop.classList.remove('hidden');

    this.docketBackdrop.innerHTML = `
      <div class="verdict-card interactive" role="dialog" aria-modal="true">
        <div class="verdict-top">
          <div>
            <p class="verdict-kicker">Appellate Courtroom</p>
            <h2 class="verdict-title">Case Docket</h2>
          </div>
          <button type="button" class="btn-secondary interactive" id="btn-close-docket">Close</button>
        </div>
        <div class="docket-list">
          ${state.cases
            .map((c, idx) => {
              const unlocked = idx < state.save.unlockedCases;
              const stars = state.save.caseStars[c.id] ?? 0;
              const starsLabel = unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : 'Locked';
              return `
                <button
                  type="button"
                  class="docket-item interactive ${idx === state.caseIndex ? 'active' : ''}"
                  data-case-idx="${idx}"
                  ${unlocked ? '' : 'disabled'}
                >
                  <div>
                    <div style="font-size:15px;font-weight:700;color:var(--ink-dark);">
                      Case #0${c.number} · ${this.escapeHtml(c.title)}
                    </div>
                    <div style="font-size:12px;color:var(--ink-muted);">
                      ${this.escapeHtml(c.tierLabel)} — ${this.escapeHtml(c.claim)}
                    </div>
                  </div>
                  <span class="${unlocked ? 'stars-gold' : ''}" style="font-size:15px;font-weight:700;white-space:nowrap;">
                    ${starsLabel}
                  </span>
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    this.docketBackdrop.querySelector('#btn-close-docket')?.addEventListener('click', () => {
      this.cb.onUiClick();
      this.docketOpen = false;
      this.docketBackdrop.classList.add('hidden');
    });

    this.docketBackdrop.querySelectorAll<HTMLButtonElement>('.docket-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.caseIdx);
        if (Number.isFinite(idx)) {
          this.docketOpen = false;
          this.docketBackdrop.classList.add('hidden');
          this.cb.onSelectCase(idx);
        }
      });
    });
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const state = this.lastState;
    if (!state) return;

    if (e.key === 'm' || e.key === 'M') {
      const muted = this.cb.onToggleMute();
      const btn = this.hudBar.querySelector('#btn-mute');
      if (btn) btn.textContent = muted ? 'Muted' : 'Audio On';
      return;
    }

    if (e.key === 'Escape' && this.docketOpen) {
      this.docketOpen = false;
      this.docketBackdrop.classList.add('hidden');
      return;
    }

    if (state.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      this.cb.onStartCourt();
      return;
    }

    if (state.screen !== 'playing' || this.docketOpen) return;

    if (state.phase === 'sorting' && this.selectedExhibitId) {
      if (e.key === '1') this.attemptSort(this.selectedExhibitId, 'strong');
      else if (e.key === '2') this.attemptSort(this.selectedExhibitId, 'anecdote');
      else if (e.key === '3') this.attemptSort(this.selectedExhibitId, 'distractor');
    } else if (state.phase === 'reasoning') {
      const opts = state.cases[state.caseIndex].reasoningOptions;
      if (e.key === '1' && opts[0]) this.cb.onSelectReasoning(opts[0].id);
      else if (e.key === '2' && opts[1]) this.cb.onSelectReasoning(opts[1].id);
      else if (e.key === '3' && opts[2]) this.cb.onSelectReasoning(opts[2].id);
    } else if (state.phase === 'verdict' && e.key === 'Enter') {
      if (state.caseIndex < state.cases.length - 1) {
        this.cb.onNextCase();
      }
    }
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('pointermove', this.boundPointerMove);
    window.removeEventListener('pointerup', this.boundPointerUp);
    window.removeEventListener('pointercancel', this.boundPointerUp);
    if (this.dragGhost) {
      this.dragGhost.remove();
      this.dragGhost = null;
    }
  }
}
