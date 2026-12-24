import {
  BlobChoiceRecord,
  DraftLevel,
  GremlinEntity,
  PublicGameState,
  SaveData,
} from '../types';

export interface UIActions {
  onStartGame: () => void;
  onSelectBlob: (blobId: string) => void;
  onChooseOption: (blobId: string, optionId: string, clientX?: number, clientY?: number) => void;
  onActivateEspresso: () => void;
  onPublishNow: () => void;
  onNextDraft: () => void;
  onRetryDraft: () => void;
  onPlayAgain: () => void;
  onToggleMute: () => void;
  onSwatGremlin: (gremlinId: string, clientX: number, clientY: number) => void;
}

export interface UIRenderContext {
  state: PublicGameState;
  draft: DraftLevel;
  choices: Record<string, BlobChoiceRecord>;
  feedbackText: string;
  feedbackTone: 'neutral' | 'exact' | 'good' | 'weak' | 'info';
  saveData: SaveData;
  lastGrade: string;
  lastTimeBonus: number;
  lastMorphedBlobId: string | null;
}

export class EditorialUI {
  private overlayEl: HTMLElement;
  private gremlinLayerEl: HTMLElement;
  private actions: UIActions;
  private gremlinButtons = new Map<string, HTMLButtonElement>();
  private lastScreen: string = '';

  constructor(overlayEl: HTMLElement, gremlinLayerEl: HTMLElement, actions: UIActions) {
    this.overlayEl = overlayEl;
    this.gremlinLayerEl = gremlinLayerEl;
    this.actions = actions;
  }

  public formatMidnightClock(timeRemaining: number): string {
    const secsLeft = Math.max(0, Math.ceil(timeRemaining));
    if (secsLeft <= 0) return '12:00:00 AM';
    const totalSecsBeforeMidnight = 12 * 3600 - secsLeft;
    const hours = Math.floor(totalSecsBeforeMidnight / 3600);
    const mins = Math.floor((totalSecsBeforeMidnight % 3600) / 60);
    const secs = totalSecsBeforeMidnight % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${hours}:${pad(mins)}:${pad(secs)} PM`;
  }

  public render(ctx: UIRenderContext): void {
    const { state } = ctx;
    this.lastScreen = state.screen;

    if (state.screen === 'title') {
      this.clearGremlins();
      this.renderTitle(ctx);
      return;
    }

    this.renderPlayingHud(ctx);

    if (state.screen === 'published') {
      this.clearGremlins();
      this.renderPublishedModal(ctx, false);
    } else if (state.screen === 'victory') {
      this.clearGremlins();
      this.renderPublishedModal(ctx, true);
    } else if (state.screen === 'gameover') {
      this.clearGremlins();
      this.renderMissedDeadlineModal(ctx);
    }
  }

  private renderTitle(ctx: UIRenderContext): void {
    const { saveData } = ctx;
    const publishedCount = Object.keys(saveData.draftGrades).length;

    this.overlayEl.innerHTML = `
      <div class="title-screen">
        <div class="title-card">
          <img class="title-emblem" src="assets/sprites/scalpel_badge.png" alt="Clarity Catalyst emblem" />
          <div class="title-kicker">Editorial Precision Lab · Midnight Press</div>
          <h1 class="title-heading">CLARITY CATALYST</h1>
          <p class="title-premise">
            Upgrade vague science &amp; history drafts into crisp academic precision before the midnight deadline—and swat away typo gremlins.
          </p>
          <div class="title-meta">
            <span class="title-pill">5 Editorial Drafts</span>
            <span class="title-pill">Best Score: ${saveData.highScore}</span>
            ${publishedCount > 0 ? `<span class="title-pill">Published: ${publishedCount}/5</span>` : ''}
          </div>
          <button id="start-btn" class="primary-btn" type="button">Start Editing</button>
        </div>
      </div>
    `;

    const startBtn = this.overlayEl.querySelector('#start-btn') as HTMLButtonElement | null;
    startBtn?.addEventListener('click', () => this.actions.onStartGame());
  }

  private renderPlayingHud(ctx: UIRenderContext): void {
    const { state, draft, choices, feedbackText, feedbackTone, lastMorphedBlobId } = ctx;
    const clarityPct = Math.round(state.clarity);
    const isPubReady = clarityPct >= state.targetClarity;
    const clockClass =
      state.espressoActiveRemaining > 0
        ? 'slowed'
        : state.timeRemaining <= 10
          ? 'danger'
          : state.timeRemaining <= 20
            ? 'warn'
            : '';

    const selectedBlob = state.selectedBlobId ? draft.blobs[state.selectedBlobId] : null;
    const selectedChoice = state.selectedBlobId ? choices[state.selectedBlobId] : undefined;

    const proseHtml = draft.segments
      .map((seg) => {
        if (seg.type === 'text') {
          return this.escapeHtml(seg.value);
        }
        const blob = draft.blobs[seg.blobId];
        const choice = choices[seg.blobId];
        const isSelected = state.selectedBlobId === seg.blobId;
        const statusClass = choice ? choice.quality : 'vague';
        const morphClass = lastMorphedBlobId === seg.blobId ? 'morphing' : '';
        const displayText = choice ? choice.text : blob.vagueText;
        return `<button type="button" class="word-blob ${statusClass} ${isSelected ? 'selected' : ''} ${morphClass}" data-blob-id="${blob.id}">${this.escapeHtml(displayText)}</button>`;
      })
      .join('');

    const optionsHtml = selectedBlob
      ? selectedBlob.options
          .map((opt, idx) => {
            const isChosen = selectedChoice?.optionId === opt.id;
            const showBeacon = state.espressoActiveRemaining > 0 && opt.quality === 'exact';
            return `
              <button
                type="button"
                class="option-card ${isChosen ? 'chosen' : ''} ${showBeacon ? 'espresso-hint' : ''}"
                data-option-id="${opt.id}"
                data-blob-id="${selectedBlob.id}"
              >
                <span class="option-word">${this.escapeHtml(opt.text)}</span>
                <span class="option-sub">
                  <span>${this.escapeHtml(selectedBlob.category)}</span>
                  ${showBeacon ? `<span class="option-beacon">★ EXACT</span>` : `<span class="option-key">${idx + 1}</span>`}
                </span>
              </button>
            `;
          })
          .join('')
      : '';

    const espressoLabel =
      state.espressoActiveRemaining > 0
        ? `${Math.ceil(state.espressoActiveRemaining)}s SLOW`
        : `${state.espressoCharges}/2 READY`;

    this.overlayEl.innerHTML = `
      <div class="espresso-vignette ${state.espressoActiveRemaining > 0 ? 'active' : ''}"></div>

      <header class="hud-bar interactive">
        <div class="hud-left">
          <div class="draft-badge">
            <span class="draft-num">DRAFT ${state.draftIndex + 1}/${state.draftTotal}</span>
            <span class="draft-domain">${this.escapeHtml(draft.domain)}</span>
          </div>
          <div class="score-pill">
            <span>PTS ${state.score}</span>
            <span class="streak-chip ${state.streak >= 3 ? 'hot' : ''}">x${Math.max(1, state.streak)}</span>
          </div>
        </div>

        <div class="clarity-meter-wrap">
          <div class="clarity-header">
            <span class="clarity-label">CLARITY &amp; AUTHORITY</span>
            <span class="clarity-readout ${isPubReady ? 'ready' : ''}">${clarityPct}% / ${state.targetClarity}% PUB</span>
          </div>
          <div class="clarity-track" role="progressbar" aria-valuenow="${clarityPct}" aria-valuemin="0" aria-valuemax="100">
            <div class="clarity-fill" style="width: ${Math.min(100, Math.max(0, clarityPct))}%"></div>
            <div class="clarity-target-pin" style="left: ${state.targetClarity}%"></div>
          </div>
        </div>

        <div class="hud-right">
          <div class="clock-box ${clockClass}">
            <span class="clock-label">DEADLINE 12:00 AM</span>
            <span class="clock-time">${this.formatMidnightClock(state.timeRemaining)}</span>
          </div>
          <button
            id="espresso-btn"
            type="button"
            class="espresso-btn ${state.espressoActiveRemaining > 0 ? 'active' : ''}"
            ${state.espressoCharges <= 0 && state.espressoActiveRemaining <= 0 ? 'disabled' : ''}
            title="Espresso Boost: Slows deadline & highlights best match (E)"
          >
            <img src="assets/sprites/espresso_cup.png" alt="Espresso Boost" />
            <span class="espresso-info">
              <span>ESPRESSO</span>
              <span class="espresso-sub">${espressoLabel}</span>
            </span>
          </button>
          <button id="mute-btn" type="button" class="icon-btn" aria-label="Toggle audio">
            ${state.muted ? '🔇' : '🔊'}
          </button>
        </div>
      </header>

      <main class="stage-center">
        <section class="manuscript-panel interactive" aria-label="Editorial Draft">
          <div class="manuscript-header">
            <div class="manuscript-title-group">
              <span class="manuscript-kicker">FEATURE DRAFT · ${this.escapeHtml(draft.domain.toUpperCase())}</span>
              <h2 class="manuscript-headline">${this.escapeHtml(draft.headline)}</h2>
            </div>
            ${
              isPubReady
                ? `<button id="publish-now-btn" type="button" class="publish-now-btn">Send to Press ✓</button>`
                : `<span class="manuscript-progress-chip">Refined ${state.replacedCount}/${state.totalBlobs}</span>`
            }
          </div>
          <p class="manuscript-prose">${proseHtml}</p>
        </section>

        <div class="feedback-toast ${feedbackTone}" role="status" aria-live="polite">
          ${this.escapeHtml(feedbackText)}
        </div>
      </main>

      <section class="precision-tray interactive" aria-label="Precision Word Tray">
        <div class="tray-header">
          <span class="tray-target">
            ${
              selectedBlob
                ? `PRECISION SCALPEL · REPLACING <strong>"${this.escapeHtml(selectedBlob.vagueText)}"</strong> (${this.escapeHtml(selectedBlob.category)})`
                : 'Tap any highlighted phrase above to refine its precision'
            }
          </span>
          <span class="tray-hint">${state.espressoActiveRemaining > 0 ? 'ESPRESSO ACTIVE · 0.35× CLOCK' : 'Swat gremlins · Reach Publication Range'}</span>
        </div>
        <div class="tray-options">${optionsHtml}</div>
      </section>
    `;

    // Wire interactive listeners
    this.overlayEl.querySelectorAll<HTMLButtonElement>('.word-blob').forEach((btn) => {
      btn.addEventListener('click', () => {
        const blobId = btn.dataset.blobId;
        if (blobId) this.actions.onSelectBlob(blobId);
      });
    });

    this.overlayEl.querySelectorAll<HTMLButtonElement>('.option-card').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        const blobId = btn.dataset.blobId;
        const optionId = btn.dataset.optionId;
        if (blobId && optionId) {
          this.actions.onChooseOption(blobId, optionId, ev.clientX, ev.clientY);
        }
      });
    });

    this.overlayEl.querySelector('#espresso-btn')?.addEventListener('click', () => {
      this.actions.onActivateEspresso();
    });

    this.overlayEl.querySelector('#mute-btn')?.addEventListener('click', () => {
      this.actions.onToggleMute();
    });

    this.overlayEl.querySelector('#publish-now-btn')?.addEventListener('click', () => {
      this.actions.onPublishNow();
    });
  }

  private renderPublishedModal(ctx: UIRenderContext, isFinalVictory: boolean): void {
    const { state, draft, choices, lastGrade, lastTimeBonus } = ctx;
    const finalText = draft.segments
      .map((seg) => {
        if (seg.type === 'text') return seg.value;
        const choice = choices[seg.blobId];
        return choice ? choice.text : draft.blobs[seg.blobId].vagueText;
      })
      .join('');

    const modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-card published">
        <div class="modal-top">
          <span class="modal-stamp published">${isFinalVictory ? 'SPECIAL EDITION COMPLETE' : 'PUBLISHED ON TIME'}</span>
          <span class="grade-badge">${this.escapeHtml(lastGrade)}</span>
        </div>
        <h2 class="modal-title">${isFinalVictory ? 'All 5 Issues Sent to Press!' : `${this.escapeHtml(draft.domain)} Published!`}</h2>
        <div class="modal-stats">
          <div class="stat-tile">
            <div class="stat-tile-label">CLARITY</div>
            <div class="stat-tile-val">${Math.round(state.clarity)}%</div>
          </div>
          <div class="stat-tile">
            <div class="stat-tile-label">TIME BONUS</div>
            <div class="stat-tile-val">+${lastTimeBonus}</div>
          </div>
          <div class="stat-tile">
            <div class="stat-tile-label">TOTAL SCORE</div>
            <div class="stat-tile-val">${state.score}</div>
          </div>
        </div>
        <div class="modal-excerpt">"${this.escapeHtml(finalText)}"</div>
        <div class="modal-actions">
          ${
            isFinalVictory
              ? `<button id="play-again-btn" type="button" class="primary-btn">Edit New Issue</button>`
              : `<button id="next-draft-btn" type="button" class="primary-btn">Next Draft →</button>`
          }
        </div>
      </div>
    `;

    this.overlayEl.appendChild(modal);

    modal.querySelector('#next-draft-btn')?.addEventListener('click', () => this.actions.onNextDraft());
    modal.querySelector('#play-again-btn')?.addEventListener('click', () => this.actions.onPlayAgain());
  }

  private renderMissedDeadlineModal(ctx: UIRenderContext): void {
    const { state, draft } = ctx;
    const modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-card missed">
        <div class="modal-top">
          <span class="modal-stamp missed">12:00:00 AM · PRESS STOPPED</span>
        </div>
        <h2 class="modal-title">Missed Midnight Deadline</h2>
        <div class="modal-stats">
          <div class="stat-tile">
            <div class="stat-tile-label">FINAL CLARITY</div>
            <div class="stat-tile-val">${Math.round(state.clarity)}%</div>
          </div>
          <div class="stat-tile">
            <div class="stat-tile-label">TARGET</div>
            <div class="stat-tile-val">${state.targetClarity}%</div>
          </div>
          <div class="stat-tile">
            <div class="stat-tile-label">SWATTED</div>
            <div class="stat-tile-val">${state.swattedGremlins}</div>
          </div>
        </div>
        <p class="title-premise">
          Draft ${state.draftIndex + 1} (${this.escapeHtml(draft.domain)}) needed ${Math.max(0, state.targetClarity - Math.round(state.clarity))}% more Clarity to clear publication range. Use Espresso Boost to slow the clock!
        </p>
        <div class="modal-actions">
          <button id="retry-draft-btn" type="button" class="primary-btn">Retry Draft</button>
        </div>
      </div>
    `;

    this.overlayEl.appendChild(modal);
    modal.querySelector('#retry-draft-btn')?.addEventListener('click', () => this.actions.onRetryDraft());
  }

  public syncGremlins(gremlins: GremlinEntity[]): void {
    if (this.lastScreen !== 'playing') {
      this.clearGremlins();
      return;
    }

    const activeIds = new Set(gremlins.map((g) => g.id));
    for (const [id, btn] of this.gremlinButtons.entries()) {
      if (!activeIds.has(id)) {
        btn.remove();
        this.gremlinButtons.delete(id);
      }
    }

    for (const g of gremlins) {
      let btn = this.gremlinButtons.get(g.id);
      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gremlin-btn';
        btn.setAttribute('aria-label', 'Swat Typo Gremlin');
        btn.innerHTML = `
          <span class="gremlin-sprite-wrap"><img src="assets/sprites/typo_gremlin.png" alt="Typo Gremlin" /></span>
          <span class="gremlin-tag">SWAT!</span>
        `;
        btn.addEventListener('pointerdown', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          this.actions.onSwatGremlin(g.id, ev.clientX, ev.clientY);
        });
        this.gremlinLayerEl.appendChild(btn);
        this.gremlinButtons.set(g.id, btn);
      }
      btn.style.left = `${(g.x * 100).toFixed(2)}%`;
      btn.style.top = `${(g.y * 100).toFixed(2)}%`;
      const wrap = btn.querySelector('.gremlin-sprite-wrap') as HTMLElement | null;
      if (wrap) {
        wrap.style.transform = g.facingLeft ? 'scaleX(-1)' : 'scaleX(1)';
      }
    }
  }

  public spawnFloatingLabel(normX: number, normY: number, text: string, isHit = false): void {
    const el = document.createElement('div');
    el.className = `gremlin-pop-label ${isHit ? 'hit' : ''}`;
    el.textContent = text;
    el.style.left = `${(normX * 100).toFixed(1)}%`;
    el.style.top = `${(normY * 100).toFixed(1)}%`;
    this.gremlinLayerEl.appendChild(el);
    window.setTimeout(() => el.remove(), 880);
  }

  public clearGremlins(): void {
    for (const btn of this.gremlinButtons.values()) {
      btn.remove();
    }
    this.gremlinButtons.clear();
  }

  public updateClockAndMeterFast(state: PublicGameState): void {
    if (this.lastScreen !== 'playing') return;
    const clockTimeEl = this.overlayEl.querySelector('.clock-time');
    if (clockTimeEl) {
      clockTimeEl.textContent = this.formatMidnightClock(state.timeRemaining);
    }
    const clockBox = this.overlayEl.querySelector('.clock-box');
    if (clockBox) {
      clockBox.classList.toggle('slowed', state.espressoActiveRemaining > 0);
      clockBox.classList.toggle('danger', state.espressoActiveRemaining <= 0 && state.timeRemaining <= 10);
      clockBox.classList.toggle(
        'warn',
        state.espressoActiveRemaining <= 0 && state.timeRemaining > 10 && state.timeRemaining <= 20
      );
    }
    const espressoSub = this.overlayEl.querySelector('.espresso-sub');
    if (espressoSub) {
      espressoSub.textContent =
        state.espressoActiveRemaining > 0
          ? `${Math.ceil(state.espressoActiveRemaining)}s SLOW`
          : `${state.espressoCharges}/2 READY`;
    }
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
