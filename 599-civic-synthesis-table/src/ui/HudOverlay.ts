import { SCENARIOS, SOURCE_META } from '../data/scenarios';
import { GameController } from '../state/GameController';
import type { PitchRole, SourceDocument, SourceId } from '../types';

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class HudOverlay {
  private root: HTMLElement;
  private controller: GameController;

  constructor(root: HTMLElement, controller: GameController) {
    this.root = root;
    this.controller = controller;

    this.root.addEventListener('click', (e) => this.handleClick(e));
    this.controller.on('update', () => this.render());
    this.controller.on('tick', () => this.updateTimersOnly());
    window.addEventListener('resize', () => this.syncSvgLinks());

    this.render();
  }

  private handleClick(e: MouseEvent): void {
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]');
    if (!target) return;
    const action = target.dataset.action;

    switch (action) {
      case 'start-game': {
        const idx = target.dataset.scenario ? Number(target.dataset.scenario) : this.controller.scenarioIndex;
        this.controller.startScenario(idx);
        break;
      }
      case 'select-scenario-title': {
        const idx = Number(target.dataset.scenario ?? 0);
        this.controller.scenarioIndex = idx;
        this.render();
        break;
      }
      case 'select-snippet': {
        const id = target.dataset.snippetId;
        if (id) this.controller.selectSnippet(id);
        break;
      }
      case 'focus-slot': {
        const role = target.dataset.role as PitchRole | undefined;
        if (role) this.controller.setTargetSlot(role);
        break;
      }
      case 'clear-slot': {
        e.stopPropagation();
        const role = target.dataset.role as PitchRole | undefined;
        if (role) this.controller.clearSlot(role);
        break;
      }
      case 'open-contradiction':
        this.controller.openContradictionModal();
        break;
      case 'close-contradiction':
        this.controller.closeContradictionModal();
        break;
      case 'choose-contradiction': {
        const optId = target.dataset.optionId;
        if (optId) this.controller.resolveContradictionChoice(optId);
        break;
      }
      case 'resolve-objection': {
        const mode = target.dataset.mode as 'cite' | 'weak' | 'defend_token' | undefined;
        if (mode) this.controller.resolveObjection(mode);
        break;
      }
      case 'answer-rebuttal': {
        const idx = Number(target.dataset.optIndex ?? -1);
        if (idx >= 0) this.controller.answerRebuttal(idx);
        break;
      }
      case 'present-pitch':
        this.controller.presentPolicyPitch();
        break;
      case 'toggle-mute':
        this.controller.toggleMute();
        break;
      case 'toggle-help':
        this.controller.toggleHelp();
        break;
      case 'next-scenario':
        this.controller.startScenario(this.controller.scenarioIndex + 1);
        break;
      case 'replay-scenario':
        this.controller.startScenario(this.controller.scenarioIndex);
        break;
      case 'return-title':
        this.controller.screen = 'title';
        this.controller.emitUpdate();
        break;
    }
  }

  private updateTimersOnly(): void {
    const mainTimer = this.root.querySelector<HTMLElement>('[data-live-timer="main"]');
    if (mainTimer) {
      mainTimer.textContent = formatTime(this.controller.timeRemaining);
      mainTimer.classList.toggle('timer-warn', this.controller.timeRemaining <= 30 && this.controller.timeRemaining > 15);
      mainTimer.classList.toggle('timer-danger', this.controller.timeRemaining <= 15);
    }

    const objBar = this.root.querySelector<HTMLElement>('[data-live-timer="objection-bar"]');
    const objText = this.root.querySelector<HTMLElement>('[data-live-timer="objection-text"]');
    if (this.controller.activeObjection && objBar && objText) {
      const pct = Math.max(0, (this.controller.activeObjection.timeRemaining / this.controller.activeObjection.totalDuration) * 100);
      objBar.style.width = `${pct}%`;
      objText.textContent = `${Math.ceil(this.controller.activeObjection.timeRemaining)}s`;
    }

    const domBar = this.root.querySelector<HTMLElement>('[data-live-timer="dominance-bar"]');
    const domText = this.root.querySelector<HTMLElement>('[data-live-timer="dominance-text"]');
    if (this.controller.floorDominance.active && domBar && domText) {
      const pct = Math.max(0, (this.controller.floorDominance.timeRemaining / this.controller.floorDominance.totalDuration) * 100);
      domBar.style.width = `${pct}%`;
      domText.textContent = `${this.controller.floorDominance.timeRemaining.toFixed(1)}s`;
    }
  }

  public render(): void {
    const screen = this.controller.screen;
    if (screen === 'title') {
      this.root.innerHTML = this.renderTitleScreen();
      return;
    }
    if (screen === 'gameover') {
      this.root.innerHTML = this.renderGameOverScreen();
      return;
    }
    this.root.innerHTML = this.renderGameplayScreen();
    requestAnimationFrame(() => this.syncSvgLinks());
  }

  private syncSvgLinks(): void {
    const svg = this.root.querySelector<SVGSVGElement>('.synthesis-svg');
    if (!svg || this.controller.screen !== 'playing') return;

    const links = this.controller.getActiveLinks();
    const parts: string[] = [];

    for (const link of links) {
      const srcEl = this.root.querySelector<HTMLElement>(`[data-source-card="${link.sourceId}"]`);
      const slotEl = this.root.querySelector<HTMLElement>(`[data-pitch-slot="${link.targetSlot}"]`);
      if (!srcEl || !slotEl) continue;

      const sr = srcEl.getBoundingClientRect();
      const tr = slotEl.getBoundingClientRect();
      if (sr.width === 0 || tr.width === 0) continue;

      const isLeft = sr.left + sr.width / 2 < tr.left + tr.width / 2;
      const x1 = isLeft ? sr.right : sr.left;
      const y1 = sr.top + sr.height * 0.5;
      const x2 = isLeft ? tr.left : tr.right;
      const y2 = tr.top + tr.height * 0.5;
      const mx = (x1 + x2) / 2;
      const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${mx.toFixed(1)} ${y1.toFixed(1)}, ${mx.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;

      parts.push(`<path class="synth-beam-glow" d="${d}" stroke="${link.colorHex}" />`);
      parts.push(`<path class="synth-beam-core" d="${d}" stroke="${link.colorHex}" />`);
      parts.push(`<circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="4.5" fill="${link.colorHex}" stroke="#ffffff" stroke-width="1.5" />`);
      parts.push(`<circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="4.5" fill="${link.colorHex}" stroke="#ffffff" stroke-width="1.5" />`);
    }

    svg.innerHTML = parts.join('');
  }

  private renderTitleScreen(): string {
    const selected = this.controller.scenario;
    const scenarioCards = SCENARIOS.map((sc, idx) => {
      const isSelected = idx === this.controller.scenarioIndex;
      const saved = this.controller.savedProgress.bestByScenario[sc.id];
      return `
        <button class="title-bill-btn ${isSelected ? 'active' : ''}" data-action="select-scenario-title" data-scenario="${idx}">
          <span class="bill-tag">${escapeHtml(sc.billNumber)}</span>
          <span class="bill-name">${escapeHtml(sc.title)}</span>
          <span class="bill-best">${saved ? `Best: ${saved.approval}% · ${escapeHtml(saved.rank)}` : 'New Briefing'}</span>
        </button>
      `;
    }).join('');

    return `
      <div class="overlay-screen title-screen">
        <div class="title-card">
          <div class="title-header">
            <img class="title-emblem" src="assets/sprites/committee_emblem.png" alt="Parliament Crest" />
            <div>
              <div class="title-eyebrow">YOUTH PARLIAMENT BRIEFING ROOM</div>
              <h1 class="title-heading">Civic Synthesis Table</h1>
              <p class="title-sub">Weave 4 sources into a unified Claim → Evidence → Counterclaim pitch, reconcile conflicting data, and win Committee Approval.</p>
            </div>
          </div>

          <div class="title-steps">
            <div class="step-pill"><span class="step-num">1</span> Link 3+ distinct sources</div>
            <div class="step-pill"><span class="step-num">2</span> Reconcile the contradiction</div>
            <div class="step-pill"><span class="step-num">3</span> Defend objections &amp; trigger 4-source Floor Dominance</div>
          </div>

          <div class="title-bills-grid">${scenarioCards}</div>

          <div class="title-footer">
            <div class="selected-brief-note">Selected: <strong>${escapeHtml(selected.title)}</strong> (Goal: ${selected.passThreshold}% Approval)</div>
            <button class="btn-primary btn-start" data-action="start-game" data-scenario="${this.controller.scenarioIndex}">
              Begin Briefing
            </button>
          </div>
        </div>
      </div>
    `;
  }

  private renderGameplayScreen(): string {
    const sc = this.controller.scenario;
    const linked = this.controller.getLinkedSources();
    const approval = this.controller.approval;
    const threshold = sc.passThreshold;
    const canPresent = this.controller.canPresentPitch();
    const isMuted = this.controller.getSnapshot().player.muted;

    const leftSources = sc.sources.filter((s) => s.id === 'science' || s.id === 'interview');
    const rightSources = sc.sources.filter((s) => s.id === 'cost' || s.id === 'case_study');

    const tokensHtml = Array.from({ length: this.controller.maxCredibilityTokens })
      .map((_, i) => {
        const active = i < this.controller.credibilityTokens;
        return `<img class="token-icon ${active ? '' : 'spent'}" src="assets/sprites/credibility_seal.png" alt="Credibility Token" />`;
      })
      .join('');

    const sourcePipsHtml = (['science', 'interview', 'cost', 'case_study'] as SourceId[])
      .map((sid) => {
        const isLinked = linked.includes(sid);
        const meta = SOURCE_META[sid];
        return `
          <span class="source-pip ${isLinked ? 'linked' : ''}" style="--src-color:${meta.color}">
            <span class="pip-dot"></span>${escapeHtml(meta.short)}
          </span>
        `;
      })
      .join('');

    return `
      <div class="gameplay-shell">
        <header class="top-hud">
          <div class="hud-bill">
            <span class="hud-bill-num">${escapeHtml(sc.billNumber)}</span>
            <span class="hud-bill-title">${escapeHtml(sc.title)}</span>
          </div>

          <div class="hud-approval">
            <div class="hud-label-row">
              <span class="hud-label">COMMITTEE APPROVAL</span>
              <span class="hud-val ${approval >= threshold ? 'pass-val' : ''}">${approval}% <small>/ ${threshold}%</small></span>
            </div>
            <div class="approval-track">
              <div class="approval-fill ${approval >= threshold ? 'passing' : ''}" style="width:${approval}%"></div>
              <div class="approval-threshold" style="left:${threshold}%" title="Pass Threshold ${threshold}%"></div>
            </div>
          </div>

          <div class="hud-tokens" title="Credibility Tokens: Spend to Defend Under Fire against Committee Objections">
            <span class="hud-label">CREDIBILITY</span>
            <div class="tokens-row">${tokensHtml}</div>
          </div>

          <div class="hud-timer-box">
            <span class="hud-label">TIME</span>
            <span class="hud-timer ${this.controller.timeRemaining <= 15 ? 'timer-danger' : this.controller.timeRemaining <= 30 ? 'timer-warn' : ''}" data-live-timer="main">${formatTime(this.controller.timeRemaining)}</span>
          </div>

          <div class="hud-controls">
            <button class="hud-icon-btn" data-action="toggle-help" title="How to Play">?</button>
            <button class="hud-icon-btn" data-action="toggle-mute" title="Toggle Audio">${isMuted ? 'Muted' : 'Sound'}</button>
            <button class="hud-icon-btn" data-action="return-title" title="Switch Bill">Bills</button>
          </div>
        </header>

        <svg class="synthesis-svg" aria-hidden="true"></svg>

        <main class="table-grid">
          <section class="source-col">
            ${leftSources.map((src) => this.renderSourceCard(src)).join('')}
          </section>

          <section class="podium-col">
            <div class="podium-card">
              <div class="podium-header">
                <div class="podium-title-row">
                  <img class="podium-crest" src="assets/sprites/committee_emblem.png" alt="" />
                  <div>
                    <div class="podium-title">Central Policy Pitch</div>
                    <div class="podium-sub">Sources Linked: <strong>${linked.length}/4</strong> ${linked.length < 3 ? '(Min 3 to present)' : linked.length === 3 ? '(Link 4th for Floor Dominance!)' : '· Floor Dominance Unlocked!'}</div>
                  </div>
                </div>
                <div class="source-pips-row">${sourcePipsHtml}</div>
              </div>

              <div class="pitch-slots">
                ${this.renderPitchSlot('claim', '1. CLAIM', 'Core policy stance')}
                ${this.renderPitchSlot('evidence', '2. EVIDENCE', 'Data or stakeholder proof')}
                ${this.renderPitchSlot('counterclaim', '3. COUNTERCLAIM', 'Address opposition or caveat')}
              </div>

              <div class="reconcile-strip ${this.controller.contradictionResolved ? 'resolved' : 'pending'}" data-pitch-slot="reconcile">
                ${
                  this.controller.contradictionResolved
                    ? `<div class="reconcile-done">✓ Contradiction Reconciled Transparently (+16% Approval · Both sources linked)</div>`
                    : `<div class="reconcile-alert">
                        <div>
                          <strong>⚡ Minor Contradiction Detected</strong>
                          <span>${escapeHtml(sc.contradiction.title)} (${escapeHtml(SOURCE_META[sc.contradiction.sourceA].short)} vs. ${escapeHtml(SOURCE_META[sc.contradiction.sourceB].short)})</span>
                        </div>
                        <button class="btn-reconcile" data-action="open-contradiction">Reconcile (+16%)</button>
                      </div>`
                }
              </div>

              <div class="advisor-banner tone-${this.controller.advisorTone}">
                ${escapeHtml(this.controller.advisorMessage)}
              </div>

              <div class="podium-actions">
                <button class="btn-primary btn-present ${canPresent ? 'ready' : 'locked'}" data-action="present-pitch">
                  ${canPresent ? 'Present Policy Pitch' : `Link ${Math.max(0, 3 - linked.length)} More Source${3 - linked.length === 1 ? '' : 's'} & Fill All 3 Slots`}
                </button>
              </div>
            </div>
          </section>

          <section class="source-col">
            ${rightSources.map((src) => this.renderSourceCard(src)).join('')}
          </section>
        </main>

        ${this.controller.contradictionModalOpen ? this.renderContradictionModal() : ''}
        ${this.controller.activeObjection ? this.renderObjectionModal() : ''}
        ${this.controller.floorDominance.active ? this.renderFloorDominanceOverlay() : ''}
        ${this.controller.helpOpen ? this.renderHelpModal() : ''}
      </div>
    `;
  }

  private renderSourceCard(src: SourceDocument): string {
    const meta = SOURCE_META[src.id];
    const linkedSources = this.controller.getLinkedSources();
    const isLinked = linkedSources.includes(src.id);
    const isConflictSrc =
      !this.controller.contradictionResolved &&
      (this.controller.scenario.contradiction.sourceA === src.id ||
        this.controller.scenario.contradiction.sourceB === src.id);

    const chartHtml = src.chartBars
      ? `<div class="mini-chart">
          ${src.chartBars
            .map(
              (bar) => `
            <div class="chart-row">
              <span class="chart-lbl">${escapeHtml(bar.label)}</span>
              <div class="chart-bar-track">
                <div class="chart-bar-fill accent-${bar.accent ?? 'primary'}" style="width:${bar.value}%"></div>
              </div>
              <span class="chart-val">${escapeHtml(bar.displayValue)}</span>
            </div>
          `
            )
            .join('')}
        </div>`
      : '';

    const snippetsHtml = src.snippets
      .map((sn) => {
        const slottedRole = (['claim', 'evidence', 'counterclaim'] as PitchRole[]).find(
          (r) => this.controller.slots[r].snippetId === sn.id
        );
        return `
          <button class="snippet-chip ${slottedRole ? 'slotted' : ''}" data-action="select-snippet" data-snippet-id="${sn.id}">
            <div class="snippet-chip-top">
              <span class="snippet-title">${escapeHtml(sn.shortLabel)}</span>
              <span class="snippet-badge">${slottedRole ? `In ${slottedRole.toUpperCase()}` : sn.conflictTag && !this.controller.contradictionResolved ? '⚡ Caveat' : '+ Slot'}</span>
            </div>
            <div class="snippet-body">${escapeHtml(sn.text)}</div>
          </button>
        `;
      })
      .join('');

    return `
      <article class="source-card ${isLinked ? 'is-linked' : ''}" data-source-card="${src.id}" style="--src-color:${meta.color}; --src-tint:${meta.bgTint}">
        <div class="source-tab-header">
          <span class="source-tab-name">${meta.icon} ${escapeHtml(src.tabTitle)}</span>
          <span class="source-tab-cat">${isConflictSrc ? '⚡ Conflict' : isLinked ? '✓ Linked' : escapeHtml(src.categoryLabel)}</span>
        </div>
        <p class="source-summary">${escapeHtml(src.summary)}</p>
        ${chartHtml}
        <div class="source-snippets">${snippetsHtml}</div>
        <div class="source-attr">— ${escapeHtml(src.attribution)}</div>
      </article>
    `;
  }

  private renderPitchSlot(role: PitchRole, title: string, placeholder: string): string {
    const slot = this.controller.slots[role];
    const snippet = this.controller.getSnippetById(slot.snippetId);
    const isTarget = this.controller.activeTargetSlot === role;
    const meta = slot.sourceId ? SOURCE_META[slot.sourceId] : null;

    return `
      <div class="pitch-slot ${isTarget ? 'is-target' : ''} ${snippet ? 'filled' : 'empty'}" data-action="focus-slot" data-role="${role}" data-pitch-slot="${role}" style="${meta ? `--src-color:${meta.color}` : ''}">
        <div class="slot-header">
          <span class="slot-role">${title}</span>
          ${
            snippet && meta
              ? `<div class="slot-meta">
                  <span class="slot-src-pill" style="background:${meta.bgTint}; color:${meta.color}; border-color:${meta.color}">${escapeHtml(meta.short)}</span>
                  <span class="slot-fit ${slot.isStrongFit ? 'strong' : 'weak'}">${slot.isStrongFit ? 'Strong Fit' : 'Partial Fit'}</span>
                  <button class="slot-clear-btn" data-action="clear-slot" data-role="${role}" title="Remove">×</button>
                </div>`
              : `<span class="slot-hint">${isTarget ? 'Tap a source card to place here' : placeholder}</span>`
          }
        </div>
        ${snippet ? `<div class="slot-text">${escapeHtml(snippet.text)}</div>` : ''}
      </div>
    `;
  }

  private renderContradictionModal(): string {
    const c = this.controller.scenario.contradiction;
    const mA = SOURCE_META[c.sourceA];
    const mB = SOURCE_META[c.sourceB];
    return `
      <div class="modal-backdrop">
        <div class="modal-panel contradiction-modal">
          <div class="modal-header">
            <div>
              <div class="modal-eyebrow">TRANSPARENT SYNTHESIS CHALLENGE</div>
              <h2 class="modal-title">⚡ ${escapeHtml(c.title)}</h2>
            </div>
            <button class="modal-close" data-action="close-contradiction">×</button>
          </div>
          <div class="conflict-compare">
            <div class="conflict-box" style="--src-color:${mA.color}">
              <strong>${mA.icon} ${escapeHtml(mA.name)}</strong>
              <p>${escapeHtml(c.excerptA)}</p>
            </div>
            <div class="conflict-vs">VS</div>
            <div class="conflict-box" style="--src-color:${mB.color}">
              <strong>${mB.icon} ${escapeHtml(mB.name)}</strong>
              <p>${escapeHtml(c.excerptB)}</p>
            </div>
          </div>
          <p class="modal-prompt">${escapeHtml(c.prompt)}</p>
          ${this.controller.contradictionFeedback ? `<div class="modal-feedback">${escapeHtml(this.controller.contradictionFeedback)}</div>` : ''}
          <div class="choice-list">
            ${c.options
              .map(
                (opt) => `
              <button class="choice-btn" data-action="choose-contradiction" data-option-id="${opt.id}">
                <span class="choice-lbl">${escapeHtml(opt.label)}</span>
                <span class="choice-txt">${escapeHtml(opt.text)}</span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  private renderObjectionModal(): string {
    const active = this.controller.activeObjection;
    if (!active) return '';
    const obj = active.objection;
    const pct = Math.max(0, (active.timeRemaining / active.totalDuration) * 100);
    const hasTokens = this.controller.credibilityTokens > 0;

    return `
      <div class="modal-backdrop">
        <div class="modal-panel objection-modal">
          <div class="objection-top">
            <img class="objection-gavel" src="assets/sprites/gavel.png" alt="Gavel" />
            <div class="objection-title-wrap">
              <div class="modal-eyebrow objection-eyebrow">COMMITTEE OBJECTION — DEFEND YOUR BRIEF</div>
              <h2 class="modal-title">${escapeHtml(obj.speaker)} <span class="speaker-role">(${escapeHtml(obj.roleTitle)})</span></h2>
            </div>
            <div class="objection-countdown" data-live-timer="objection-text">${Math.ceil(active.timeRemaining)}s</div>
          </div>
          <div class="countdown-track">
            <div class="countdown-fill objection-fill" data-live-timer="objection-bar" style="width:${pct}%"></div>
          </div>

          <blockquote class="objection-quote">"${escapeHtml(obj.question)}"</blockquote>
          <div class="objection-hint">Tip: ${escapeHtml(obj.missingHint)}</div>

          <div class="choice-list">
            <button class="choice-btn cite-btn" data-action="resolve-objection" data-mode="cite">
              <span class="choice-lbl">Cite Supporting Source (+10% if linked)</span>
              <span class="choice-txt">${escapeHtml(obj.citeOptionText)}</span>
            </button>
            <button class="choice-btn token-btn ${hasTokens ? '' : 'disabled'}" data-action="resolve-objection" data-mode="defend_token" ${hasTokens ? '' : 'disabled'}>
              <span class="choice-lbl">
                <img class="inline-seal" src="assets/sprites/credibility_seal.png" alt="" />
                Defend Under Fire (Spend 1 Credibility Token · ${this.controller.credibilityTokens} left)
              </span>
              <span class="choice-txt">${escapeHtml(obj.defendUnderFireLine)}</span>
            </button>
            <button class="choice-btn weak-btn" data-action="resolve-objection" data-mode="weak">
              <span class="choice-lbl">Improvise Without Evidence (Risky)</span>
              <span class="choice-txt">${escapeHtml(obj.weakOptionText)}</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  private renderFloorDominanceOverlay(): string {
    const fd = this.controller.floorDominance;
    const prompts = this.controller.scenario.rebuttals;
    const current = prompts[fd.currentPromptIndex % prompts.length];
    const pct = Math.max(0, (fd.timeRemaining / fd.totalDuration) * 100);

    return `
      <div class="modal-backdrop dominance-backdrop">
        <div class="modal-panel dominance-modal">
          <div class="dominance-header">
            <div>
              <div class="modal-eyebrow dominance-eyebrow">ALL 4 SOURCES LINKED · RAPID-FIRE REBUTTAL</div>
              <h2 class="modal-title">⚡ FLOOR DOMINANCE!</h2>
            </div>
            <div class="dominance-stats">
              <span class="dom-hits">Rebuttals: <strong>${fd.hits}</strong> (+${fd.bonusEarned}%)</span>
              <span class="dom-timer" data-live-timer="dominance-text">${fd.timeRemaining.toFixed(1)}s</span>
            </div>
          </div>

          <div class="countdown-track">
            <div class="countdown-fill dominance-fill" data-live-timer="dominance-bar" style="width:${pct}%"></div>
          </div>

          <div class="rival-attack-box">${escapeHtml(current.rivalAttack)}</div>

          <div class="rebuttal-grid">
            ${current.options
              .map(
                (opt, i) => `
              <button class="rebuttal-btn" data-action="answer-rebuttal" data-opt-index="${i}" style="--src-color:${SOURCE_META[opt.sourceId].color}">
                <span class="rebuttal-src">${SOURCE_META[opt.sourceId].icon} ${escapeHtml(SOURCE_META[opt.sourceId].short)}</span>
                <span class="rebuttal-txt">${escapeHtml(opt.text)}</span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  private renderHelpModal(): string {
    return `
      <div class="modal-backdrop">
        <div class="modal-panel help-modal">
          <div class="modal-header">
            <h2 class="modal-title">How to Synthesize a Winning Pitch</h2>
            <button class="modal-close" data-action="toggle-help">×</button>
          </div>
          <ul class="help-list">
            <li><strong>Build Claim → Evidence → Counterclaim:</strong> Tap evidence cards from at least <strong>3 distinct sources</strong> to fill the 3 central slots.</li>
            <li><strong>Reconcile the Contradiction:</strong> Two sources disagree slightly. Click <strong>Reconcile</strong> to explain the caveat transparently for <strong>+16% Approval</strong> and link both sources.</li>
            <li><strong>Defend Under Fire:</strong> When a committee member objects, cite the matching source or spend a <strong>Credibility Token</strong> to hold the floor.</li>
            <li><strong>Floor Dominance:</strong> Linking all <strong>4 sources</strong> triggers a 10-second rapid-fire rebuttal window for huge bonus approval!</li>
          </ul>
          <button class="btn-primary" data-action="toggle-help">Resume Briefing</button>
        </div>
      </div>
    `;
  }

  private renderGameOverScreen(): string {
    const snap = this.controller.getSnapshot();
    const sc = this.controller.scenario;
    return `
      <div class="overlay-screen gameover-screen">
        <div class="summary-card ${snap.passed ? 'passed' : 'tabled'}">
          <img class="summary-icon" src="assets/sprites/${snap.passed ? 'committee_emblem' : 'gavel'}.png" alt="" />
          <div class="summary-verdict">${snap.passed ? 'POLICY PASSED COMMITTEE!' : 'POLICY TABLED — TRY AGAIN'}</div>
          <h2 class="summary-bill">${escapeHtml(sc.title)}</h2>

          <div class="summary-score-row">
            <div class="summary-big-score">${snap.approval}%</div>
            <div class="summary-rank-wrap">
              <div class="summary-rank-lbl">BRIEFING RANK</div>
              <div class="summary-rank">${escapeHtml(snap.rank)}</div>
              <div class="summary-goal">Threshold: ${snap.passThreshold}% Approval</div>
            </div>
          </div>

          <div class="summary-stats-grid">
            <div class="stat-box"><span>Sources Synthesized</span><strong>${snap.sourcesLinked.length} / 4</strong></div>
            <div class="stat-box"><span>Contradiction</span><strong>${snap.contradictionResolved ? 'Reconciled ✓' : 'Unresolved'}</strong></div>
            <div class="stat-box"><span>Objections Cleared</span><strong>${snap.objectionsCleared}</strong></div>
            <div class="stat-box"><span>Floor Dominance Hits</span><strong>${snap.floorDominanceHits}</strong></div>
          </div>

          <div class="summary-actions">
            <button class="btn-secondary" data-action="replay-scenario">Replay Bill</button>
            <button class="btn-primary" data-action="next-scenario">Next Policy Bill →</button>
          </div>
        </div>
      </div>
    `;
  }
}
