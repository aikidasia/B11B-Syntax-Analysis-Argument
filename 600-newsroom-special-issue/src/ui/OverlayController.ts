import { DESK_CONFIGS, DESK_ORDER, SPREAD_SLOTS } from '../data/editorialContent';
import type { GameStore } from '../state/gameStore';
import type { SoundManager } from '../audio/soundManager';
import type { DeskId, NewsroomState } from '../types';

export class OverlayController {
  private root: HTMLElement;
  private store: GameStore;
  private sfx: SoundManager;

  // Per-question transient UI state inside Desk panel
  private lastFeedback: { correct: boolean; text: string; selectedIdx: number } | null = null;
  private showingStampForDesk: DeskId | null = null;
  private wrongSlotShake: DeskId | null = null;

  constructor(root: HTMLElement, store: GameStore, sfx: SoundManager) {
    this.root = root;
    this.store = store;
    this.sfx = sfx;

    this.store.on('change', (state) => {
      this.render(state);
    });

    this.render(this.store.state);
  }

  public clearTransient(): void {
    this.lastFeedback = null;
    this.showingStampForDesk = null;
    this.wrongSlotShake = null;
  }

  public render(state: NewsroomState): void {
    this.root.innerHTML = '';

    if (state.phase === 'title') {
      this.renderTitle(state);
      return;
    }

    // Render Top HUD only on the Newsroom Hub (desk/deadline/published modals have their own headers)
    if (state.phase === 'hub') {
      this.renderTopHud(state);
    }

    if (state.phase === 'hub') {
      const hint = document.createElement('div');
      hint.className = 'bottom-hint';
      hint.textContent = this.store.allDesksApproved()
        ? 'All 4 desks approved! Click the glowing central Layout Table or "Go to Layout" to begin Deadline Rush.'
        : 'Click any glowing editorial desk to edit its story and unlock its slot on the Live Print Preview.';
      this.root.appendChild(hint);
    } else if (state.phase === 'desk' && state.activeDesk) {
      this.renderDeskModal(state, state.activeDesk);
    } else if (state.phase === 'deadline') {
      this.renderDeadlineRush(state);
    } else if (state.phase === 'published') {
      this.renderPublishedIssue(state);
    }
  }

  private renderTitle(_state: NewsroomState): void {
    const backdrop = document.createElement('div');
    backdrop.className = 'title-backdrop';

    const card = document.createElement('div');
    card.className = 'masthead-card';
    card.innerHTML = `
      <div class="masthead-kicker">THE MERIDIAN · GRADE 8 ELA CAPSTONE</div>
      <h1 class="masthead-title">Newsroom: Special Issue</h1>
      <p class="masthead-subtitle">
        You are Editor-in-Chief. Rotate across four editorial desks, stamp every article
        publication-ready, and beat the Deadline Rush to print the award-winning issue.
      </p>
      <div class="desk-preview-strip">
        <div class="desk-preview-pill" style="--accent: #D97706">
          <strong>1. Literary Desk</strong>
          <span>Close reading, symbolism &amp; theme</span>
        </div>
        <div class="desk-preview-pill" style="--accent: #E11D48">
          <strong>2. Op-Ed Audit</strong>
          <span>Fallacies &amp; fact vs. opinion</span>
        </div>
        <div class="desk-preview-pill" style="--accent: #0D9488">
          <strong>3. Copy &amp; Syntax</strong>
          <span>Active voice, modifiers &amp; craft</span>
        </div>
        <div class="desk-preview-pill" style="--accent: #4F46E5">
          <strong>4. Fact-Check</strong>
          <span>Primary sources &amp; citations</span>
        </div>
      </div>
    `;

    const startBtn = document.createElement('button');
    startBtn.type = 'button';
    startBtn.className = 'primary-cta';
    startBtn.textContent = 'Enter Newsroom';
    startBtn.addEventListener('click', () => {
      void this.sfx.unlockAndStart();
      this.sfx.play('click');
      this.store.enterNewsroom();
    });

    card.appendChild(startBtn);
    backdrop.appendChild(card);
    this.root.appendChild(backdrop);
  }

  private renderTopHud(state: NewsroomState): void {
    const bar = document.createElement('div');
    bar.className = 'top-hud';

    // Left HUD group: Brand + 4 Desk progress chips
    const leftGroup = document.createElement('div');
    leftGroup.className = 'hud-group';

    const brand = document.createElement('div');
    brand.className = 'hud-brand';
    brand.textContent = 'THE MERIDIAN';
    leftGroup.appendChild(brand);

    const chips = document.createElement('div');
    chips.className = 'hud-desk-chips';

    for (const id of DESK_ORDER) {
      const cfg = DESK_CONFIGS[id];
      const approved = state.approvedDesks.includes(id);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `hud-chip ${approved ? 'approved' : ''}`;
      chip.style.setProperty('--chip-color', cfg.accentHex);
      chip.title = `Open ${cfg.name}`;
      chip.innerHTML = `<span class="dot"></span><span>${cfg.shortLabel}${approved ? ' ✓' : ''}</span>`;
      chip.addEventListener('click', () => {
        void this.sfx.unlockAndStart();
        this.sfx.play('click');
        this.clearTransient();
        this.store.openDesk(id);
      });
      chips.appendChild(chip);
    }

    leftGroup.appendChild(chips);

    // Right HUD group: Stats + Go to Layout CTA + Mute
    const rightGroup = document.createElement('div');
    rightGroup.className = 'hud-group';

    rightGroup.innerHTML = `
      <div class="hud-stat">
        <span class="hud-stat-label">Accuracy</span>
        <span class="hud-stat-val">${state.accuracy}%</span>
      </div>
      <div class="hud-stat">
        <span class="hud-stat-label">Score</span>
        <span class="hud-stat-val">${state.score}</span>
      </div>
    `;

    if (this.store.allDesksApproved()) {
      const layoutBtn = document.createElement('button');
      layoutBtn.type = 'button';
      layoutBtn.className = 'hud-btn publish-ready';
      layoutBtn.textContent = 'Go to Layout →';
      layoutBtn.addEventListener('click', () => {
        void this.sfx.unlockAndStart();
        this.sfx.play('page_flip');
        this.clearTransient();
        this.store.startDeadlineRush();
      });
      rightGroup.appendChild(layoutBtn);
    }

    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.className = 'hud-btn';
    muteBtn.setAttribute('aria-label', state.muted ? 'Unmute audio' : 'Mute audio');
    muteBtn.textContent = state.muted ? '🔇 Muted' : '🔊 Sound';
    muteBtn.addEventListener('click', () => {
      void this.sfx.unlockAndStart();
      const nextMuted = this.sfx.toggleMute();
      this.store.setMuted(nextMuted);
    });
    rightGroup.appendChild(muteBtn);

    bar.appendChild(leftGroup);
    bar.appendChild(rightGroup);
    this.root.appendChild(bar);
  }

  private renderDeskModal(state: NewsroomState, deskId: DeskId): void {
    const cfg = DESK_CONFIGS[deskId];
    const prog = state.deskProgress[deskId];
    const challenge = cfg.challenges[prog.currentIndex];

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';

    const panel = document.createElement('div');
    panel.className = 'desk-panel';
    panel.style.setProperty('--desk-accent', cfg.accentHex);

    // Header
    const header = document.createElement('div');
    header.className = 'desk-header';
    header.innerHTML = `
      <div class="desk-header-left">
        <span class="desk-tag">${cfg.shortLabel} DESK</span>
        <div class="desk-title-wrap">
          <h2>${cfg.name}</h2>
          <p>${cfg.roleSubtitle}</p>
        </div>
      </div>
      <div class="desk-header-right">
        <span class="step-badge">Task ${Math.min(prog.currentIndex + 1, cfg.challenges.length)} / ${cfg.challenges.length}</span>
      </div>
    `;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'close-btn';
    closeBtn.textContent = '← Newsroom';
    closeBtn.addEventListener('click', () => {
      this.sfx.play('click');
      this.clearTransient();
      this.store.closeDesk();
    });
    header.querySelector('.desk-header-right')?.appendChild(closeBtn);
    panel.appendChild(header);

    // Body: Left Passage + Right Notebook
    const body = document.createElement('div');
    body.className = 'desk-body';

    // Left Pane: Article / Draft / Source Drawer
    const passagePane = document.createElement('div');
    passagePane.className = 'passage-pane';

    const passageHtmlParts: string[] = [
      `<div class="article-kicker">${cfg.articleKicker}</div>`,
      `<h3 class="article-headline">${cfg.articleHeadline}</h3>`,
      `<div class="article-byline">${cfg.articleByline}</div>`,
      `<div class="passage-text">`,
    ];

    for (const para of cfg.paragraphs) {
      passageHtmlParts.push('<p>');
      for (const seg of para.segments) {
        const isFocus = Boolean(seg.id && challenge?.focusSegmentId === seg.id);
        // Check if corresponding challenge was solved (for Copy & Syntax live revision)
        const solvedChallengeForSeg = seg.id
          ? cfg.challenges.find((c) => c.focusSegmentId === seg.id && prog.solvedIds.includes(c.id))
          : undefined;

        if (seg.isRough && solvedChallengeForSeg && seg.revisedText) {
          passageHtmlParts.push(
            `<span class="hl-span revised-ok">${this.escapeHtml(seg.revisedText)}</span>`
          );
        } else if (seg.id) {
          const classes = ['hl-span'];
          if (isFocus) classes.push('active-focus');
          else if (seg.isRough) classes.push('draft-rough');
          passageHtmlParts.push(
            `<span class="${classes.join(' ')}">${this.escapeHtml(seg.text)}</span>`
          );
        } else {
          passageHtmlParts.push(this.escapeHtml(seg.text));
        }
      }
      passageHtmlParts.push('</p>');
    }
    passageHtmlParts.push('</div>');

    // Source-Card Drawer for Fact-Check Desk
    if (cfg.sourceCards && cfg.sourceCards.length > 0) {
      passageHtmlParts.push(
        `<div class="source-drawer-title"><span>SOURCE-CARD DRAWER</span><span>4 FILED CARDS</span></div>`
      );
      passageHtmlParts.push('<div class="source-cards-grid">');
      for (const card of cfg.sourceCards) {
        passageHtmlParts.push(`
          <div class="source-card">
            <div class="source-card-head">
              <span class="source-card-id">${card.id} · ${card.label}</span>
              <span class="source-card-meta">${card.authorAndDate}</span>
            </div>
            <strong>${this.escapeHtml(card.title)}</strong>
            <div>${this.escapeHtml(card.excerpt)}</div>
          </div>
        `);
      }
      passageHtmlParts.push('</div>');
    }

    passagePane.innerHTML = passageHtmlParts.join('');
    body.appendChild(passagePane);

    // Right Pane: Interactive Challenge Notebook
    const notebookPane = document.createElement('div');
    notebookPane.className = 'notebook-pane';

    if (prog.completed && this.showingStampForDesk !== deskId) {
      // Review mode when reopening an already-approved desk
      notebookPane.innerHTML = `
        <span class="skill-pill">DESK APPROVED ✓</span>
        <h3 class="challenge-prompt">${cfg.articleHeadline} is cleared for publication!</h3>
        <div class="feedback-box">
          <strong>Editorial Summary:</strong> ${this.escapeHtml(cfg.spreadSummary)}
        </div>
        <p style="font-size:14px; color:var(--ink-muted); margin:4px 0;">
          First-try accuracy on this desk: <strong>${prog.firstTryCorrect} / ${cfg.challenges.length}</strong>.
        </p>
      `;
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'primary-cta';
      backBtn.textContent = 'Return to Newsroom';
      backBtn.addEventListener('click', () => {
        this.sfx.play('click');
        this.clearTransient();
        this.store.closeDesk();
      });
      const footer = document.createElement('div');
      footer.className = 'notebook-footer';
      footer.appendChild(backBtn);
      notebookPane.appendChild(footer);
    } else if (challenge) {
      const skillPill = document.createElement('span');
      skillPill.className = 'skill-pill';
      skillPill.textContent = challenge.skillLabel;
      notebookPane.appendChild(skillPill);

      const promptEl = document.createElement('h3');
      promptEl.className = 'challenge-prompt';
      promptEl.textContent = challenge.prompt;
      notebookPane.appendChild(promptEl);

      const optionsList = document.createElement('div');
      optionsList.className = 'options-list';

      const alreadySolvedThis = prog.solvedIds.includes(challenge.id);
      const letters = ['A', 'B', 'C', 'D'];

      challenge.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'option-btn';

        if (alreadySolvedThis && idx === challenge.correctIndex) {
          btn.classList.add('correct');
        } else if (
          this.lastFeedback &&
          !this.lastFeedback.correct &&
          this.lastFeedback.selectedIdx === idx
        ) {
          btn.classList.add('wrong');
        }

        btn.disabled = alreadySolvedThis;
        btn.innerHTML = `<span class="option-key">${letters[idx]}</span><span>${this.escapeHtml(opt)}</span>`;

        btn.addEventListener('click', () => {
          void this.sfx.unlockAndStart();
          const res = this.store.submitAnswer(deskId, idx);
          this.lastFeedback = { correct: res.correct, text: res.feedback, selectedIdx: idx };
          if (res.correct) {
            if (res.deskJustCompleted) {
              this.showingStampForDesk = deskId;
              this.sfx.play('stamp');
            } else {
              this.sfx.play('correct');
            }
          } else {
            this.sfx.play('error');
          }
          this.render(this.store.state);
        });

        optionsList.appendChild(btn);
      });

      notebookPane.appendChild(optionsList);

      if (this.lastFeedback) {
        const fb = document.createElement('div');
        fb.className = `feedback-box ${this.lastFeedback.correct ? '' : 'error'}`;
        fb.innerHTML = `<strong>${this.lastFeedback.correct ? 'Editor’s Note: ' : 'Try Again: '}</strong>${this.escapeHtml(this.lastFeedback.text)}`;
        notebookPane.appendChild(fb);
      }

      if (alreadySolvedThis && !prog.completed) {
        const footer = document.createElement('div');
        footer.className = 'notebook-footer';
        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'primary-cta';
        nextBtn.textContent = 'Next Editorial Check →';
        nextBtn.addEventListener('click', () => {
          this.sfx.play('click');
          this.lastFeedback = null;
          this.store.advanceDeskQuestion(deskId);
        });
        footer.appendChild(nextBtn);
        notebookPane.appendChild(footer);
      }
    }

    body.appendChild(notebookPane);
    panel.appendChild(body);

    // Approved Stamp Celebration Overlay
    if (this.showingStampForDesk === deskId) {
      const stampOv = document.createElement('div');
      stampOv.className = 'stamp-overlay';
      stampOv.innerHTML = `
        <div class="approved-stamp-badge">APPROVED</div>
        <h3 style="font-family:var(--font-serif); font-size:24px; margin:0 0 8px;">
          ${this.escapeHtml(cfg.articleHeadline)} Cleared for Print!
        </h3>
        <p style="max-width:480px; color:var(--ink-muted); font-size:15px; margin:0 0 20px;">
          ${this.escapeHtml(cfg.spreadSummary)}
        </p>
      `;
      const continueBtn = document.createElement('button');
      continueBtn.type = 'button';
      continueBtn.className = 'primary-cta gold';
      continueBtn.textContent = this.store.allDesksApproved()
        ? 'All 4 Approved! Return to Publish →'
        : 'Send Proof to Layout Table →';
      continueBtn.addEventListener('click', () => {
        this.sfx.play('page_flip');
        this.clearTransient();
        this.store.closeDesk();
      });
      stampOv.appendChild(continueBtn);
      panel.appendChild(stampOv);
    }

    backdrop.appendChild(panel);
    this.root.appendChild(backdrop);
  }

  private renderDeadlineRush(state: NewsroomState): void {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';

    const panel = document.createElement('div');
    panel.className = 'deadline-panel';

    const secs = Math.ceil(state.deadlineRemaining);
    const urgent = secs <= 10 && !this.store.allSlotsPlaced();

    const header = document.createElement('div');
    header.className = 'deadline-header';
    header.innerHTML = `
      <div>
        <div style="font-size:11px; letter-spacing:0.14em; text-transform:uppercase; color:#FDE68A; font-weight:700;">
          FINAL LAYOUT · DEADLINE RUSH
        </div>
        <div style="font-family:var(--font-serif); font-size:21px; font-weight:700;">
          Assemble the Special Issue Spread Before Press Lock
        </div>
      </div>
      <div class="deadline-timer ${urgent ? 'urgent' : ''}">
        ${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}
      </div>
    `;
    panel.appendChild(header);

    const body = document.createElement('div');
    body.className = 'deadline-body';

    // Left: Approved Proofs Tray
    const tray = document.createElement('div');
    tray.className = 'proof-tray';
    tray.innerHTML = `
      <div style="font-size:11px; font-weight:700; letter-spacing:0.12em; text-transform:uppercase; color:var(--ink-muted);">
        APPROVED PROOFS (SELECT OR DRAG)
      </div>
    `;

    // Present proofs in a slightly shuffled deterministic order so matching is engaging
    const proofDisplayOrder: DeskId[] = ['syntax', 'literary', 'citations', 'oped'];
    for (const id of proofDisplayOrder) {
      const cfg = DESK_CONFIGS[id];
      const isPlaced = Boolean(state.placedSlots[id]);
      const isSelected = state.selectedProof === id;

      const card = document.createElement('div');
      card.className = `proof-card ${isSelected ? 'selected' : ''} ${isPlaced ? 'placed' : ''}`;
      card.style.setProperty('--accent', cfg.accentHex);
      card.draggable = !isPlaced;
      card.innerHTML = `
        <div class="proof-card-tag">${cfg.articleKicker}</div>
        <h4>${this.escapeHtml(cfg.articleHeadline)}</h4>
        <p>${this.escapeHtml(cfg.spreadSlotBlurb)}</p>
      `;

      card.addEventListener('click', () => {
        if (isPlaced) return;
        this.sfx.play('click');
        this.store.selectProof(id);
      });

      card.addEventListener('dragstart', (ev) => {
        ev.dataTransfer?.setData('text/plain', id);
        if (state.selectedProof !== id) {
          this.store.selectProof(id);
        }
      });

      tray.appendChild(card);
    }

    body.appendChild(tray);

    // Right: Interactive 2-Page Spread Board
    const wrap = document.createElement('div');
    wrap.className = 'spread-canvas-wrap';

    const board = document.createElement('div');
    board.className = 'magazine-spread-board';

    const leftPage = document.createElement('div');
    leftPage.className = 'spread-page';
    leftPage.innerHTML = `<div class="spread-folio"><span>THE MERIDIAN · SPECIAL ISSUE</span><span>PAGE 2</span></div>`;

    const rightPage = document.createElement('div');
    rightPage.className = 'spread-page';
    rightPage.innerHTML = `<div class="spread-folio"><span>CAMPUS &amp; VERIFICATION</span><span>PAGE 3</span></div>`;

    for (const slot of SPREAD_SLOTS) {
      const filledId = state.placedSlots[slot.slotDeskId];
      const slotEl = document.createElement('div');
      slotEl.className = 'spread-slot';

      if (filledId) {
        const cfg = DESK_CONFIGS[filledId];
        slotEl.classList.add('filled');
        slotEl.style.setProperty('--slot-accent', cfg.accentHex);
        slotEl.innerHTML = `
          <div style="font-size:10px; font-weight:700; letter-spacing:0.12em; color:${cfg.accentHex}; text-transform:uppercase;">
            ${cfg.articleKicker} · LOCKED ✓
          </div>
          <div style="font-family:var(--font-serif); font-weight:700; font-size:18px; margin:3px 0 4px;">
            ${this.escapeHtml(cfg.articleHeadline)}
          </div>
          <div style="font-size:12.5px; color:var(--ink-muted); line-height:1.38;">
            ${this.escapeHtml(cfg.spreadSummary)}
          </div>
        `;
      } else {
        if (state.selectedProof) {
          slotEl.classList.add('highlight-target');
        }
        if (this.wrongSlotShake === slot.slotDeskId) {
          slotEl.classList.add('wrong-shake');
        }
        slotEl.innerHTML = `
          <div style="font-size:11px; font-weight:700; letter-spacing:0.08em; text-transform:uppercase; color:var(--ink-muted);">
            SLOT ${slot.slotNumber} · ${slot.label}
          </div>
          <div style="font-family:var(--font-serif); font-size:15px; color:var(--ink); margin-top:4px;">
            ${slot.hint}
          </div>
          <div style="font-size:11.5px; color:var(--ink-light); margin-top:6px;">
            ${state.selectedProof ? 'Tap here to snap selected proof into place' : 'Select a proof on the left, then tap its matching slot'}
          </div>
        `;

        const tryPlace = (incoming?: DeskId) => {
          const ok = this.store.placeProofInSlot(slot.slotDeskId, incoming);
          if (ok) {
            this.wrongSlotShake = null;
            this.sfx.play('page_flip');
          } else if (incoming || this.store.state.selectedProof) {
            this.wrongSlotShake = slot.slotDeskId;
            this.sfx.play('error');
            this.render(this.store.state);
            setTimeout(() => {
              this.wrongSlotShake = null;
            }, 380);
          }
        };

        slotEl.addEventListener('click', () => tryPlace());
        slotEl.addEventListener('dragover', (ev) => ev.preventDefault());
        slotEl.addEventListener('drop', (ev) => {
          ev.preventDefault();
          const dragged = ev.dataTransfer?.getData('text/plain') as DeskId | undefined;
          if (dragged) tryPlace(dragged);
        });
      }

      if (slot.pageSide === 'left') {
        leftPage.appendChild(slotEl);
      } else {
        rightPage.appendChild(slotEl);
      }
    }

    board.appendChild(leftPage);
    board.appendChild(rightPage);
    wrap.appendChild(board);

    const publishBtn = document.createElement('button');
    publishBtn.type = 'button';
    publishBtn.className = 'primary-cta gold';
    publishBtn.disabled = !this.store.allSlotsPlaced();
    publishBtn.textContent = this.store.allSlotsPlaced()
      ? 'GO TO PRINT! Publish Special Issue →'
      : `Place All 4 Proofs (${Object.keys(state.placedSlots).length}/4)`;
    publishBtn.addEventListener('click', () => {
      if (!this.store.allSlotsPlaced()) return;
      this.sfx.play('publish');
      this.store.publishIssue();
    });
    wrap.appendChild(publishBtn);

    body.appendChild(wrap);
    panel.appendChild(body);
    backdrop.appendChild(panel);
    this.root.appendChild(backdrop);
  }

  private renderPublishedIssue(state: NewsroomState): void {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';

    const panel = document.createElement('div');
    panel.className = 'published-panel';

    const pageLabels = [
      'Cover · Special Issue',
      'Spread 1 · Literary & Op-Ed',
      'Spread 2 · Science & Verification',
      'Editor-in-Chief Scorecard',
    ];

    const topbar = document.createElement('div');
    topbar.className = 'published-topbar';
    topbar.innerHTML = `
      <div>
        <span style="font-size:11px; letter-spacing:0.14em; text-transform:uppercase; color:#FDE68A; font-weight:700;">
          HOT OFF THE PRESS
        </span>
        <div style="font-family:var(--font-serif); font-size:19px; font-weight:700;">
          THE MERIDIAN — ${pageLabels[state.publishedPage]}
        </div>
      </div>
      <span style="font-family:var(--font-mono); font-size:13px; color:#D6D3D1;">
        Page ${state.publishedPage + 1} / 4
      </span>
    `;
    panel.appendChild(topbar);

    const stage = document.createElement('div');
    stage.className = 'magazine-stage';

    const sheet = document.createElement('div');
    sheet.className = 'mag-sheet';

    if (state.publishedPage === 0) {
      sheet.innerHTML = `
        <div style="border-top:3px solid var(--ink); border-bottom:1px solid var(--rule); padding:6px 0; display:flex; justify-content:space-between; font-size:11px; font-weight:700; letter-spacing:0.14em; text-transform:uppercase; color:var(--ink-muted);">
          <span>OAKRIDGE MIDDLE SCHOOL PRESS</span>
          <span>SPECIAL CAPSTONE ISSUE</span>
          <span>VOL. VIII</span>
        </div>
        <div style="text-align:center; padding:18px 0 12px;">
          <h1 style="font-family:var(--font-serif); font-size:clamp(34px, 5vw, 54px); margin:0; letter-spacing:-0.02em; line-height:1;">
            THE MERIDIAN
          </h1>
          <p style="font-family:var(--font-serif); font-size:17px; color:var(--ink-muted); margin:6px 0 18px;">
            Edited &amp; Published by the Grade 8 Editor-in-Chief · All 4 Desks Verified
          </p>
        </div>
        <div class="mag-cover-grid">
          <div style="background:var(--paper-card); border:1.5px solid var(--ink); border-top:5px solid #D97706; padding:16px; border-radius:4px;">
            <div style="font-size:11px; font-weight:700; letter-spacing:0.12em; color:#D97706;">COVER FEATURE</div>
            <h2 style="font-family:var(--font-serif); font-size:24px; margin:4px 0 6px;">The Glass Tide</h2>
            <p style="font-family:var(--font-serif); font-size:14.5px; line-height:1.5; margin:0; color:var(--ink-muted);">
              ${this.escapeHtml(DESK_CONFIGS.literary.spreadSummary)}
            </p>
          </div>
          <div style="display:flex; flex-direction:column; gap:10px;">
            <div style="border-left:4px solid #E11D48; padding-left:10px;">
              <strong style="font-size:13px; display:block;">Voices &amp; Debate</strong>
              <span style="font-size:13px; color:var(--ink-muted);">Hallways Aren't Scroll Zones (Fallacy-Audited)</span>
            </div>
            <div style="border-left:4px solid #0D9488; padding-left:10px;">
              <strong style="font-size:13px; display:block;">Campus Science</strong>
              <span style="font-size:13px; color:var(--ink-muted);">Rooftop Pollinators Take Flight (Copy-Revised)</span>
            </div>
            <div style="border-left:4px solid #4F46E5; padding-left:10px;">
              <strong style="font-size:13px; display:block;">Fact-Check Ledger</strong>
              <span style="font-size:13px; color:var(--ink-muted);">100% Primary Source &amp; MLA Citation Verified</span>
            </div>
          </div>
        </div>
      `;
    } else if (state.publishedPage === 1) {
      sheet.innerHTML = `
        <div class="mag-spread-grid">
          <div>
            <div style="font-size:11px; font-weight:700; letter-spacing:0.12em; color:#D97706;">PAGE 2 · FICTION SPOTLIGHT</div>
            <h2 style="font-family:var(--font-serif); font-size:24px; margin:4px 0 6px;">The Glass Tide</h2>
            <p style="font-family:var(--font-serif); font-size:14.5px; line-height:1.55;">
              “A broken dial feels kinder than a rising flood,” Mara muttered, wiping salt from the glass face,
              “until the water reaches the doorstep.” With two sharp turns of the wrench, she freed the jammed gear.
            </p>
            <div style="background:#FEF3C7; border-left:4px solid #D97706; padding:10px 12px; font-size:13px; border-radius:4px;">
              <strong>Literary Desk Note:</strong> Symbolism of the stalled tide-clock and Mara’s choice of truth over denial verified.
            </div>
          </div>
          <div>
            <div style="font-size:11px; font-weight:700; letter-spacing:0.12em; color:#E11D48;">PAGE 2 · VOICES &amp; DEBATE</div>
            <h2 style="font-family:var(--font-serif); font-size:24px; margin:4px 0 6px;">Hallways Aren't Scroll Zones</h2>
            <p style="font-family:var(--font-serif); font-size:14.5px; line-height:1.55;">
              Attendance office records show hallway tardies rose 18% after phone rules were relaxed. Rather than
              extreme bans, our audited op-ed proposes balanced phone-free passing zones.
            </p>
            <div style="background:#FFE4E6; border-left:4px solid #E11D48; padding:10px 12px; font-size:13px; border-radius:4px;">
              <strong>Op-Ed Audit Seal:</strong> Strawman, ad hominem, and false dilemma claims flagged and corrected.
            </div>
          </div>
        </div>
      `;
    } else if (state.publishedPage === 2) {
      sheet.innerHTML = `
        <div class="mag-spread-grid">
          <div>
            <div style="font-size:11px; font-weight:700; letter-spacing:0.12em; color:#0D9488;">PAGE 3 · CAMPUS SCIENCE</div>
            <h2 style="font-family:var(--font-serif); font-size:24px; margin:4px 0 6px;">Rooftop Pollinators Take Flight</h2>
            <p style="font-family:var(--font-serif); font-size:14.5px; line-height:1.55;">
              Science club volunteers planted native milkweed on the roof. The seventh-graders watched the mason bees
              buzzing loudly over the solar panels. Although the first-season harvest was small, the cafeteria still
              served fresh mint tea.
            </p>
            <div style="background:#CCFBF1; border-left:4px solid #0D9488; padding:10px 12px; font-size:13px; border-radius:4px;">
              <strong>Copy Desk Seal:</strong> Active voice, modifier placement, subject-verb agreement, and syntax polished.
            </div>
          </div>
          <div>
            <div style="font-size:11px; font-weight:700; letter-spacing:0.12em; color:#4F46E5;">PAGE 3 · SOURCES &amp; MASTHEAD</div>
            <h2 style="font-family:var(--font-serif); font-size:24px; margin:4px 0 6px;">Verified Citations</h2>
            <ul style="font-size:13.5px; line-height:1.55; padding-left:18px; margin:8px 0;">
              <li>Oakridge Library Annual Media Survey (n = 240): 42% monthly print readership.</li>
              <li>Principal Rosa Alvarez interview: “verify before they amplify” (Alvarez).</li>
              <li>Facilities Thermal Log: Confirmed 3.5°F rooftop cooling under planter beds.</li>
            </ul>
            <div style="background:#E0E7FF; border-left:4px solid #4F46E5; padding:10px 12px; font-size:13px; border-radius:4px;">
              <strong>Fact-Check Seal:</strong> Unreliable blog rejected; decimal typo corrected prior to press.
            </div>
          </div>
        </div>
      `;
    } else {
      sheet.innerHTML = `
        <div style="text-align:center;">
          <div style="font-size:12px; font-weight:700; letter-spacing:0.16em; text-transform:uppercase; color:#B45309;">
            EDITOR-IN-CHIEF SCORECARD
          </div>
          <h2 style="font-family:var(--font-serif); font-size:clamp(26px, 4vw, 38px); margin:6px 0 4px;">
            ${this.escapeHtml(state.rankTitle)}
          </h2>
          <p style="font-size:14.5px; color:var(--ink-muted); margin:0 0 14px;">
            The Meridian Special Issue is officially published and hitting campus newsstands!
          </p>
        </div>
        <div class="scorecard-grid">
          <div class="score-box">
            <div class="label">First-Try ELA Accuracy</div>
            <div class="val">${state.accuracy}%</div>
          </div>
          <div class="score-box">
            <div class="label">Deadline Rush Bonus</div>
            <div class="val">+${state.deadlineBonus}</div>
          </div>
          <div class="score-box">
            <div class="label">Total Editorial Score</div>
            <div class="val" style="color:#B45309;">${state.score}</div>
          </div>
        </div>
        <div style="display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:8px; margin-top:10px;">
          ${DESK_ORDER.map((id) => {
            const cfg = DESK_CONFIGS[id];
            const p = state.deskProgress[id];
            return `
              <div style="background:var(--paper-card); border:1px solid var(--rule); border-top:3px solid ${cfg.accentHex}; border-radius:4px; padding:8px 10px; text-align:center;">
                <div style="font-size:11px; font-weight:700; color:var(--ink);">${cfg.name}</div>
                <div style="font-family:var(--font-mono); font-size:13px; color:#15803D; font-weight:700; margin-top:3px;">
                  ${p.firstTryCorrect}/${cfg.challenges.length} First-Try
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    stage.appendChild(sheet);
    panel.appendChild(stage);

    // Footer with Flip Page controls & Replay
    const footer = document.createElement('div');
    footer.className = 'published-footer';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'hud-btn';
    prevBtn.disabled = state.publishedPage === 0;
    prevBtn.textContent = '← Flip Back';
    prevBtn.addEventListener('click', () => {
      this.sfx.play('page_flip');
      this.store.setPublishedPage(state.publishedPage - 1);
    });

    const rightControls = document.createElement('div');
    rightControls.style.display = 'flex';
    rightControls.style.gap = '10px';

    if (state.publishedPage < 3) {
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'primary-cta gold';
      nextBtn.style.minHeight = '42px';
      nextBtn.style.fontSize = '16px';
      nextBtn.textContent = state.publishedPage === 2 ? 'View Scorecard →' : 'Flip Page →';
      nextBtn.addEventListener('click', () => {
        this.sfx.play('page_flip');
        this.store.setPublishedPage(state.publishedPage + 1);
      });
      rightControls.appendChild(nextBtn);
    } else {
      const replayBtn = document.createElement('button');
      replayBtn.type = 'button';
      replayBtn.className = 'primary-cta gold';
      replayBtn.style.minHeight = '42px';
      replayBtn.style.fontSize = '16px';
      replayBtn.textContent = 'Publish Another Issue (Replay)';
      replayBtn.addEventListener('click', () => {
        this.sfx.play('click');
        this.clearTransient();
        this.store.reset();
      });
      rightControls.appendChild(replayBtn);
    }

    footer.appendChild(prevBtn);
    footer.appendChild(rightControls);
    panel.appendChild(footer);

    backdrop.appendChild(panel);
    this.root.appendChild(backdrop);
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
