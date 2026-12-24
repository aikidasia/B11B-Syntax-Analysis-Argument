import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { MYSTERY_CASES } from './cases';
import { NoirAudio } from './audio';
import { BoardCanvas, type Point } from './boardCanvas';
import type {
  AuthorPurposeOption,
  CaseProgress,
  DetectiveNote,
  GameStateSnapshot,
  LinkKind,
  MysteryCase,
  PlayerLink,
  RequiredLink,
  ScreenState,
  StoryCard,
} from './types';

const SAVE_KEY = 'corkboard_chronology_progress_v1';

const DEFAULT_PROGRESS: CaseProgress = {
  solvedCaseIds: [],
  unlockedNoteIds: [],
  bestScore: 0,
  currentCaseIndex: 0,
};

interface PendingLinkDraft {
  kind: LinkKind;
  fromCard: StoryCard;
  toCard: StoryCard;
  matchedReq: RequiredLink | null;
  options: AuthorPurposeOption[];
  prompt: string;
}

class CorkboardChronologyGame {
  private canvasEl: HTMLCanvasElement;
  private board: BoardCanvas;
  private audio: NoirAudio;

  private screen: ScreenState = 'title';
  private paused = false;
  private score = 0;
  private lives = 3;
  private caseIndex = 0;
  private progress: CaseProgress = { ...DEFAULT_PROGRESS };

  private links: PlayerLink[] = [];
  private activeSourceId: string | null = null;
  private dragStartPoint: Point | null = null;
  private isDraggingYarn = false;
  private pointer: Point = { x: 640, y: 360 };
  private pointerInside = false;
  private magnifyingGlassActive = false;
  private hoveredLinkId: string | null = null;
  private pendingDraft: PendingLinkDraft | null = null;

  private pinAnchors = new Map<string, Point>();
  private badgeElements = new Map<string, HTMLButtonElement>();
  private lastTime = performance.now();
  private rafId = 0;
  private unsubscribeAutoSave: (() => void) | null = null;

  // DOM refs
  private caseTabsEl = document.getElementById('case-tabs')!;
  private caseTitleEl = document.getElementById('case-title')!;
  private caseSubEl = document.getElementById('case-sub')!;
  private pinCountTextEl = document.getElementById('pin-count-text')!;
  private statusStripEl = document.getElementById('status-strip')!;
  private statusTextEl = document.getElementById('status-text')!;
  private narrativeRailEl = document.getElementById('narrative-rail')!;
  private chronologicalRailEl = document.getElementById('chronological-rail')!;
  private midChannelEl = document.getElementById('mid-channel')!;
  private badgesLayerEl = document.getElementById('link-badges-layer')!;

  private btnLensEl = document.getElementById('btn-lens')!;
  private lensLabelEl = document.getElementById('lens-label')!;
  private btnNotesEl = document.getElementById('btn-notes')!;
  private notesLabelEl = document.getElementById('notes-label')!;
  private btnAuditEl = document.getElementById('btn-audit')!;
  private btnHelpEl = document.getElementById('btn-help')!;
  private btnMuteEl = document.getElementById('btn-mute')!;

  private notesDrawerEl = document.getElementById('notes-drawer')!;
  private notesListEl = document.getElementById('notes-list')!;
  private btnCloseNotesEl = document.getElementById('btn-close-notes')!;

  private purposeModalEl = document.getElementById('purpose-modal')!;
  private purposeEyebrowEl = document.getElementById('purpose-eyebrow')!;
  private purposeTitleEl = document.getElementById('purpose-title')!;
  private purposeDescEl = document.getElementById('purpose-desc')!;
  private purposeOptionsEl = document.getElementById('purpose-options')!;
  private btnCancelPurposeEl = document.getElementById('btn-cancel-purpose')!;

  private helpModalEl = document.getElementById('help-modal')!;
  private btnCloseHelpEl = document.getElementById('btn-close-help')!;

  private completeModalEl = document.getElementById('complete-modal')!;
  private completeEyebrowEl = document.getElementById('complete-eyebrow')!;
  private completeTitleEl = document.getElementById('complete-title')!;
  private completeDescEl = document.getElementById('complete-desc')!;
  private completeNotesPreviewEl = document.getElementById('complete-notes-preview')!;
  private btnReviewBoardEl = document.getElementById('btn-review-board')!;
  private btnNextCaseEl = document.getElementById('btn-next-case')!;

  private titleOverlayEl = document.getElementById('title-overlay')!;
  private btnStartGameEl = document.getElementById('btn-start-game')!;

  constructor() {
    this.canvasEl = document.getElementById('board-canvas') as HTMLCanvasElement;
    const yarnCanvasEl = document.getElementById('yarn-canvas') as HTMLCanvasElement;
    this.board = new BoardCanvas(this.canvasEl, yarnCanvasEl);
    this.audio = new NoirAudio();

    document.body.classList.add('on-title');
    this.bindEvents();
    this.renderCaseTabs();
    this.loadCase(0, false);
    this.exposeWindowGame();
    this.hydrateSave();

    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private get currentCase(): MysteryCase {
    return MYSTERY_CASES[this.caseIndex] ?? MYSTERY_CASES[0];
  }

  private get pinsRemaining(): number {
    return Math.max(0, this.currentCase.pinBudget - this.links.length);
  }

  private async hydrateSave(): Promise<void> {
    try {
      const saved = await loadState<CaseProgress>(SAVE_KEY, DEFAULT_PROGRESS);
      if (saved && typeof saved === 'object') {
        this.progress = {
          solvedCaseIds: Array.isArray(saved.solvedCaseIds) ? saved.solvedCaseIds : [],
          unlockedNoteIds: Array.isArray(saved.unlockedNoteIds) ? saved.unlockedNoteIds : [],
          bestScore: Number.isFinite(saved.bestScore) ? saved.bestScore : 0,
          currentCaseIndex:
            Number.isFinite(saved.currentCaseIndex) &&
            saved.currentCaseIndex >= 0 &&
            saved.currentCaseIndex < MYSTERY_CASES.length
              ? saved.currentCaseIndex
              : 0,
        };
        this.score = this.progress.bestScore;
        this.renderCaseTabs();
        this.updateNotesUI();
      }
    } catch {
      // Ignore storage errors and keep defaults
    }

    this.unsubscribeAutoSave = registerAutoSave(
      () => ({
        [SAVE_KEY]: {
          ...this.progress,
          bestScore: Math.max(this.progress.bestScore, this.score),
          currentCaseIndex: this.caseIndex,
        },
      }),
      { intervalMs: 15000 },
    );
  }

  private persistProgress(): void {
    this.progress.bestScore = Math.max(this.progress.bestScore, this.score);
    this.progress.currentCaseIndex = this.caseIndex;
    void saveState(SAVE_KEY, this.progress);
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      this.board.resize();
      this.measureAnchors();
      this.syncLinkBadges();
    });

    this.narrativeRailEl.addEventListener('scroll', () => {
      this.measureAnchors();
      this.syncLinkBadges();
    });
    this.chronologicalRailEl.addEventListener('scroll', () => {
      this.measureAnchors();
      this.syncLinkBadges();
    });

    window.addEventListener('pointermove', (e) => {
      this.pointer = { x: e.clientX, y: e.clientY };
      this.pointerInside = true;
      if (this.activeSourceId && this.dragStartPoint) {
        if (Math.hypot(e.clientX - this.dragStartPoint.x, e.clientY - this.dragStartPoint.y) > 12) {
          this.isDraggingYarn = true;
        }
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (this.activeSourceId && this.isDraggingYarn) {
        const target = document.elementFromPoint(e.clientX, e.clientY);
        const cardEl = target?.closest('.story-card') as HTMLElement | null;
        if (cardEl && cardEl.dataset.cardId && cardEl.dataset.cardId !== this.activeSourceId) {
          this.attemptCreateLink(this.activeSourceId, cardEl.dataset.cardId);
        }
        this.activeSourceId = null;
        this.dragStartPoint = null;
        this.isDraggingYarn = false;
        this.refreshCardStates();
      } else {
        this.dragStartPoint = null;
      }
    });

    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startFromTitle();
        return;
      }
      if (e.key === 'Escape') {
        if (this.purposeModalEl.classList.contains('open')) {
          this.closePurposeModal();
        } else if (this.helpModalEl.classList.contains('open')) {
          this.helpModalEl.classList.remove('open');
        } else if (this.completeModalEl.classList.contains('open')) {
          this.completeModalEl.classList.remove('open');
        } else if (this.activeSourceId) {
          this.activeSourceId = null;
          this.refreshCardStates();
          this.setStatus('Pin selection canceled.', 'neutral');
        }
      } else if ((e.key === 'm' || e.key === 'M') && this.screen === 'playing') {
        this.toggleMagnifyingGlass();
      }
    });

    this.btnStartGameEl.addEventListener('click', () => this.startFromTitle());
    // Also allow tapping anywhere on title backdrop to start seamlessly on touch/desktop
    this.titleOverlayEl.addEventListener('click', (e) => {
      if (e.target === this.titleOverlayEl) {
        this.startFromTitle();
      }
    });

    this.btnLensEl.addEventListener('click', () => {
      void this.audio.initOnGesture();
      this.toggleMagnifyingGlass();
    });

    this.btnNotesEl.addEventListener('click', () => {
      void this.audio.initOnGesture();
      this.audio.playCardFlip();
      this.notesDrawerEl.classList.toggle('open');
    });

    this.btnCloseNotesEl.addEventListener('click', () => {
      this.audio.playCardFlip();
      this.notesDrawerEl.classList.remove('open');
    });

    this.btnAuditEl.addEventListener('click', () => {
      void this.audio.initOnGesture();
      this.auditCase();
    });

    this.btnHelpEl.addEventListener('click', () => {
      void this.audio.initOnGesture();
      this.audio.playCardFlip();
      this.helpModalEl.classList.add('open');
    });

    this.btnCloseHelpEl.addEventListener('click', () => {
      this.audio.playCardFlip();
      this.helpModalEl.classList.remove('open');
    });

    this.btnMuteEl.addEventListener('click', () => {
      void this.audio.initOnGesture();
      const muted = this.audio.toggleMute();
      this.btnMuteEl.textContent = muted ? 'MUTED' : 'SFX ON';
    });

    this.btnCancelPurposeEl.addEventListener('click', () => {
      this.audio.playPinRemove();
      this.closePurposeModal();
    });

    this.btnReviewBoardEl.addEventListener('click', () => {
      this.audio.playCardFlip();
      this.completeModalEl.classList.remove('open');
      this.screen = 'playing';
      this.syncWindowState();
    });

    this.btnNextCaseEl.addEventListener('click', () => {
      this.audio.playCardFlip();
      this.completeModalEl.classList.remove('open');
      const nextIdx = (this.caseIndex + 1) % MYSTERY_CASES.length;
      this.loadCase(nextIdx, true);
    });

    window.addEventListener('beforeunload', () => {
      this.unsubscribeAutoSave?.();
      cancelAnimationFrame(this.rafId);
    });
  }

  private startFromTitle(): void {
    void this.audio.initOnGesture();
    this.audio.playCardFlip();
    document.body.classList.remove('on-title');
    this.titleOverlayEl.classList.add('hidden');
    this.screen = 'playing';
    this.btnMuteEl.textContent = this.audio.isMuted() ? 'MUTED' : 'SFX ON';
    this.loadCase(this.caseIndex, false);
    this.syncWindowState();
  }

  private isCaseUnlocked(index: number): boolean {
    if (index === 0) return true;
    const prevCase = MYSTERY_CASES[index - 1];
    return this.progress.solvedCaseIds.includes(prevCase.id);
  }

  private renderCaseTabs(): void {
    this.caseTabsEl.innerHTML = '';
    MYSTERY_CASES.forEach((mc, idx) => {
      const btn = document.createElement('button');
      btn.className = 'case-tab';
      if (idx === this.caseIndex) btn.classList.add('active');
      if (this.progress.solvedCaseIds.includes(mc.id)) btn.classList.add('solved');
      const unlocked = this.isCaseUnlocked(idx);
      btn.disabled = !unlocked;
      btn.textContent = unlocked ? mc.caseNumber : `🔒 ${mc.caseNumber}`;
      btn.title = unlocked ? mc.title : `Solve ${MYSTERY_CASES[idx - 1].caseNumber} to unlock`;
      btn.addEventListener('click', () => {
        if (!unlocked) return;
        void this.audio.initOnGesture();
        this.audio.playCardFlip();
        this.loadCase(idx, true);
      });
      this.caseTabsEl.appendChild(btn);
    });
  }

  loadCase(index: number, announce = true): void {
    this.caseIndex = Math.max(0, Math.min(MYSTERY_CASES.length - 1, index));
    this.links = [];
    this.activeSourceId = null;
    this.hoveredLinkId = null;
    this.pendingDraft = null;
    this.completeModalEl.classList.remove('open');
    this.purposeModalEl.classList.remove('open');
    if (this.screen === 'gameover') {
      this.screen = 'playing';
    }

    const mc = this.currentCase;
    this.caseTitleEl.textContent = mc.title;
    this.caseSubEl.textContent = mc.subtitle;
    this.renderCaseTabs();
    this.renderCards();
    this.updatePinCounter();
    this.updateNotesUI();
    this.setStatus(mc.briefing, 'neutral');

    requestAnimationFrame(() => {
      this.measureAnchors();
      this.syncLinkBadges();
    });

    if (announce) {
      this.persistProgress();
    }
    this.syncWindowState();
  }

  private renderCards(): void {
    const mc = this.currentCase;
    this.narrativeRailEl.innerHTML = '';
    this.chronologicalRailEl.innerHTML = '';

    for (const card of mc.narrativeCards) {
      this.narrativeRailEl.appendChild(this.createCardElement(card));
    }
    for (const card of mc.chronologicalCards) {
      this.chronologicalRailEl.appendChild(this.createCardElement(card));
    }
    this.refreshCardStates();
  }

  private createCardElement(card: StoryCard): HTMLElement {
    const el = document.createElement('article');
    el.className = 'story-card';
    if (card.isFlashback) el.classList.add('is-flashback');
    el.dataset.cardId = card.id;
    el.dataset.rail = card.rail;

    el.innerHTML = `
      <div class="card-pin-anchor" data-pin-anchor="${card.id}">
        <div class="card-pin-socket"></div>
      </div>
      <div class="card-code">
        <span>${card.code}</span>
        ${card.isClimaxPeak ? '<span title="High narrative tension">★</span>' : ''}
      </div>
      <div class="card-title">${card.title}</div>
      <p class="card-summary">${card.summary}</p>
      <div class="card-pacing-reveal">
        <strong>${card.pacingTag}</strong> · ${card.pacingHint}
      </div>
    `;

    el.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing') return;
      void this.audio.initOnGesture();
      if (card.rail === 'narrative' && !this.activeSourceId) {
        this.dragStartPoint = { x: e.clientX, y: e.clientY };
        this.isDraggingYarn = false;
      }
    });

    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.screen !== 'playing') return;
      void this.audio.initOnGesture();
      this.handleCardClick(card);
    });

    el.addEventListener('pointerenter', () => {
      if (this.magnifyingGlassActive && this.screen === 'playing') {
        this.setStatus(`PACING LENS [${card.code} · ${card.pacingTag}]: ${card.pacingHint}`, 'neutral');
      }
    });

    return el;
  }

  private handleCardClick(card: StoryCard): void {
    // If clicking the currently selected source card, deselect it
    if (this.activeSourceId === card.id) {
      this.activeSourceId = null;
      this.audio.playPinRemove();
      this.refreshCardStates();
      this.setStatus('Selection cleared. Choose a Top Rail card to start a new link.', 'neutral');
      return;
    }

    // Starting a new link: must start from Top Rail (Narrative Presentation Order)
    if (!this.activeSourceId) {
      if (card.rail === 'chronological') {
        this.audio.playAuditWarn();
        this.setStatus(
          'Start from a card on the TOP RAIL (Narrative Order), then link it to a later payoff (Top Rail) or its true chronological slot (Bottom Rail).',
          'warn',
        );
        return;
      }
      if (this.pinsRemaining <= 0) {
        this.audio.playAuditWarn();
        this.setStatus(
          'No amber pins left! Click any yarn badge on the board to unpin and reclaim a pin.',
          'warn',
        );
        return;
      }
      this.activeSourceId = card.id;
      this.audio.playPinPlace();
      const anchor = this.pinAnchors.get(card.id);
      if (anchor) this.board.spawnBurst(anchor.x, anchor.y, '#f4be55', 10);
      this.refreshCardStates();
      const hint = card.isFlashback
        ? `Pinned "${card.title}" (Flashback). Now click its true Chronological Slot on the BOTTOM RAIL.`
        : `Pinned "${card.title}". Click a later Top Rail card to link Foreshadowing→Payoff, or a Bottom Rail slot for a Flashback.`;
      this.setStatus(hint, 'neutral');
      return;
    }

    // Completing a link from activeSourceId -> card.id
    this.attemptCreateLink(this.activeSourceId, card.id);
    this.activeSourceId = null;
    this.refreshCardStates();
  }

  private findCardById(id: string): StoryCard | undefined {
    const mc = this.currentCase;
    return (
      mc.narrativeCards.find((c) => c.id === id) ??
      mc.chronologicalCards.find((c) => c.id === id)
    );
  }

  private attemptCreateLink(fromId: string, toId: string): void {
    const fromCard = this.findCardById(fromId);
    const toCard = this.findCardById(toId);
    if (!fromCard || !toCard) return;

    if (fromCard.rail !== 'narrative') {
      this.audio.playAuditWarn();
      return;
    }

    // Prevent duplicate link between same pair
    const duplicate = this.links.find(
      (l) =>
        (l.fromId === fromId && l.toId === toId) ||
        (l.fromId === toId && l.toId === fromId),
    );
    if (duplicate) {
      this.audio.playAuditWarn();
      this.setStatus('Those two cards are already linked! Click the yarn badge to remove or edit it.', 'warn');
      return;
    }

    if (this.pinsRemaining <= 0) {
      this.audio.playAuditWarn();
      this.setStatus('Out of amber pins! Click an existing yarn badge to reclaim a pin.', 'warn');
      return;
    }

    let kind: LinkKind = 'foreshadowing';
    let orderedFrom = fromCard;
    let orderedTo = toCard;

    if (toCard.rail === 'chronological') {
      kind = 'flashback';
    } else {
      // Ensure foreshadowing flows earlier -> later along the top rail
      const idxA = this.currentCase.narrativeCards.findIndex((c) => c.id === fromId);
      const idxB = this.currentCase.narrativeCards.findIndex((c) => c.id === toId);
      if (idxA > idxB) {
        orderedFrom = toCard;
        orderedTo = fromCard;
      }
    }

    // Find matching required link (if any) to offer tailored Author's Purpose prompt
    const matchedReq =
      this.currentCase.requiredLinks.find(
        (r) =>
          r.kind === kind &&
          r.fromId === orderedFrom.id &&
          r.toId === orderedTo.id,
      ) ?? null;

    const options = matchedReq
      ? matchedReq.purposeOptions
      : kind === 'foreshadowing'
        ? this.currentCase.genericForeshadowPurposes
        : this.currentCase.genericFlashbackPurposes;

    const prompt = matchedReq
      ? matchedReq.purposePrompt
      : kind === 'foreshadowing'
        ? `Why did the author link "${orderedFrom.title}" to "${orderedTo.title}"?`
        : `Why did the author insert "${orderedFrom.title}" at this point instead of in chronological order at "${orderedTo.title}"?`;

    this.pendingDraft = {
      kind,
      fromCard: orderedFrom,
      toCard: orderedTo,
      matchedReq,
      options,
      prompt,
    };

    this.audio.playYarnSnap();
    this.openPurposeModal(this.pendingDraft);
  }

  private openPurposeModal(draft: PendingLinkDraft): void {
    this.purposeEyebrowEl.textContent =
      draft.kind === 'foreshadowing'
        ? 'FORESHADOWING LINK · AUTHOR’S PURPOSE'
        : 'FLASHBACK LINK · AUTHOR’S PURPOSE';
    this.purposeTitleEl.textContent = `${draft.fromCard.code} → ${draft.toCard.code}`;
    this.purposeDescEl.textContent = draft.prompt;

    this.purposeOptionsEl.innerHTML = '';
    const shuffled = [...draft.options].sort(() => Math.random() - 0.5);
    for (const opt of shuffled) {
      const btn = document.createElement('button');
      btn.className = 'purpose-option-btn';
      btn.dataset.purposeId = opt.id;
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        this.finalizePendingLink(opt);
      });
      this.purposeOptionsEl.appendChild(btn);
    }

    this.purposeModalEl.classList.add('open');
  }

  private closePurposeModal(): void {
    this.pendingDraft = null;
    this.purposeModalEl.classList.remove('open');
  }

  private finalizePendingLink(chosen: AuthorPurposeOption): void {
    if (!this.pendingDraft) return;
    const { kind, fromCard, toCard } = this.pendingDraft;

    const newLink: PlayerLink = {
      id: `link_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind,
      fromId: fromCard.id,
      toId: toCard.id,
      purposeId: chosen.id,
      purposeLabel: chosen.label,
      status: 'pending',
    };

    this.links.push(newLink);
    this.pendingDraft = null;
    this.purposeModalEl.classList.remove('open');

    this.audio.playPinPlace();
    const toPt = this.pinAnchors.get(toCard.id);
    if (toPt) {
      this.board.spawnBurst(
        toPt.x,
        toPt.y,
        kind === 'foreshadowing' ? '#f0b649' : '#d94b3d',
        16,
      );
    }

    this.updatePinCounter();
    this.refreshCardStates();
    this.measureAnchors();
    this.syncLinkBadges();
    this.setStatus(
      `Pinned ${kind === 'foreshadowing' ? 'Foreshadowing' : 'Flashback'} link (${fromCard.code} → ${toCard.code}). Click AUDIT CASE when ready to evaluate!`,
      'neutral',
    );
    this.syncWindowState();
  }

  private removeLink(linkId: string): void {
    const idx = this.links.findIndex((l) => l.id === linkId);
    if (idx === -1) return;
    this.links.splice(idx, 1);
    this.hoveredLinkId = null;
    this.audio.playPinRemove();
    this.updatePinCounter();
    this.refreshCardStates();
    this.syncLinkBadges();
    this.setStatus('Amber pin reclaimed. You can re-pin another clue or flashback.', 'neutral');
    this.syncWindowState();
  }

  toggleMagnifyingGlass(): void {
    this.magnifyingGlassActive = !this.magnifyingGlassActive;
    document.body.classList.toggle('lens-active', this.magnifyingGlassActive);
    this.btnLensEl.classList.toggle('active-tool', this.magnifyingGlassActive);
    this.lensLabelEl.textContent = this.magnifyingGlassActive ? 'LENS: ON' : 'PACING LENS';
    this.audio.playLensChime();

    if (this.magnifyingGlassActive) {
      this.setStatus(
        'Magnifying Glass Pacing Audit active: tension curve revealed across chapters! Inspect cards for structural hints.',
        'neutral',
      );
    } else {
      this.setStatus('Magnifying Glass stowed. Pin clues and click AUDIT CASE to evaluate.', 'neutral');
    }
    this.syncWindowState();
  }

  auditCase(): void {
    const mc = this.currentCase;
    if (this.links.length === 0) {
      this.audio.playAuditWarn();
      this.setStatus(
        'Pin at least one Foreshadowing or Flashback connection before auditing the case!',
        'warn',
      );
      return;
    }

    let verifiedCount = 0;
    let newlyUnlockedNotes = 0;
    const feedbackMessages: string[] = [];

    for (const link of this.links) {
      const req = mc.requiredLinks.find(
        (r) =>
          r.kind === link.kind &&
          r.fromId === link.fromId &&
          r.toId === link.toId,
      );

      if (!req) {
        link.status = 'wrong_pair';
        const fromCard = this.findCardById(link.fromId);
        const toCard = this.findCardById(link.toId);
        link.feedback = `${fromCard?.code ?? ''} → ${toCard?.code ?? ''} isn't a primary structural link. Unpin to reclaim your pin.`;
        feedbackMessages.push(link.feedback);
        continue;
      }

      if (link.purposeId === req.correctPurposeId) {
        link.status = 'verified';
        verifiedCount++;
        const anchor = this.pinAnchors.get(link.toId);
        if (anchor) this.board.spawnBurst(anchor.x, anchor.y, '#67d894', 20);

        if (!this.progress.unlockedNoteIds.includes(req.note.id)) {
          this.progress.unlockedNoteIds.push(req.note.id);
          newlyUnlockedNotes++;
          this.score += 250;
        }
      } else {
        link.status = 'wrong_purpose';
        link.feedback = `Right connection (${link.fromId.split('_')[1]?.toUpperCase()}), but rethink the Author's Purpose: ${req.purposeHint}`;
        feedbackMessages.push(link.feedback);
      }
    }

    this.syncLinkBadges();
    this.updateNotesUI();
    this.persistProgress();

    const totalRequired = mc.requiredLinks.length;
    if (verifiedCount === totalRequired) {
      // Case solved!
      if (!this.progress.solvedCaseIds.includes(mc.id)) {
        this.progress.solvedCaseIds.push(mc.id);
        this.score += 500;
      }
      this.audio.playAuditPass();
      this.renderCaseTabs();
      this.persistProgress();
      this.setStatus(
        `CASE VERIFIED! All ${totalRequired} structural links confirmed and ${totalRequired} Hidden Detective Notes unlocked.`,
        'ok',
      );
      this.openCompleteModal();
    } else {
      if (newlyUnlockedNotes > 0) {
        this.audio.playNoteUnlock();
      } else {
        this.audio.playAuditWarn();
      }
      const remaining = totalRequired - verifiedCount;
      const firstHint = feedbackMessages[0]
        ? ` Tip: ${feedbackMessages[0]}`
        : ` Toggle the Pacing Lens to spot the remaining ${remaining} structural link${remaining > 1 ? 's' : ''}.`;
      this.setStatus(
        `Audit Result: ${verifiedCount} / ${totalRequired} core links verified.${newlyUnlockedNotes > 0 ? ` Unlocked ${newlyUnlockedNotes} Hidden Detective Note${newlyUnlockedNotes > 1 ? 's' : ''}!` : ''}${firstHint}`,
        newlyUnlockedNotes > 0 ? 'ok' : 'warn',
      );
    }

    this.syncWindowState();
  }

  private openCompleteModal(): void {
    const mc = this.currentCase;
    const allSolved = MYSTERY_CASES.every((c) => this.progress.solvedCaseIds.includes(c.id));
    this.screen = 'gameover';

    this.completeEyebrowEl.textContent = allSolved
      ? 'ALL MYSTERY DOSSIERS SOLVED'
      : `${mc.caseNumber} VERIFIED`;
    this.completeTitleEl.textContent = mc.title;
    this.completeDescEl.textContent = allSolved
      ? `Master Narrative Analyst! You mapped every foreshadowing payoff and pre-climax flashback across all 3 mystery cases. Final Analyst Score: ${this.score}.`
      : `Clean structural analysis! You uncovered all ${mc.requiredLinks.length} narrative links and unlocked every Hidden Detective Note in this dossier.`;

    this.completeNotesPreviewEl.innerHTML = '';
    for (const req of mc.requiredLinks) {
      const noteEl = document.createElement('div');
      noteEl.className = 'sticky-note';
      noteEl.innerHTML = `<h4>${req.note.title}</h4><p>${req.note.body}</p>`;
      this.completeNotesPreviewEl.appendChild(noteEl);
    }

    const hasNext = this.caseIndex < MYSTERY_CASES.length - 1;
    this.btnNextCaseEl.textContent = hasNext ? `NEXT: ${MYSTERY_CASES[this.caseIndex + 1].caseNumber}` : 'REPLAY CASE I';
    this.completeModalEl.classList.add('open');
    this.syncWindowState();
  }

  private updatePinCounter(): void {
    const mc = this.currentCase;
    this.pinCountTextEl.textContent = `${this.pinsRemaining} / ${mc.pinBudget} PINS`;
  }

  private getUnlockedNotesForCurrentCase(): DetectiveNote[] {
    return this.currentCase.requiredLinks
      .map((r) => r.note)
      .filter((n) => this.progress.unlockedNoteIds.includes(n.id));
  }

  private updateNotesUI(): void {
    const unlocked = this.getUnlockedNotesForCurrentCase();
    const total = this.currentCase.requiredLinks.length;
    this.notesLabelEl.textContent = `NOTES (${unlocked.length}/${total})`;

    this.notesListEl.innerHTML = '';
    if (unlocked.length === 0) {
      const p = document.createElement('p');
      p.className = 'empty-notes';
      p.textContent =
        'No Hidden Detective Notes unlocked for this case yet. Link clues or flashbacks with the right Author’s Purpose and click AUDIT CASE!';
      this.notesListEl.appendChild(p);
      return;
    }

    for (const note of unlocked) {
      const el = document.createElement('div');
      el.className = 'sticky-note';
      el.innerHTML = `<h4>${note.title}</h4><p>${note.body}</p>`;
      this.notesListEl.appendChild(el);
    }
  }

  private refreshCardStates(): void {
    const pinnedCardIds = new Set<string>();
    for (const l of this.links) {
      pinnedCardIds.add(l.fromId);
      pinnedCardIds.add(l.toId);
    }

    const cards = document.querySelectorAll<HTMLElement>('.story-card');
    cards.forEach((el) => {
      const id = el.dataset.cardId ?? '';
      const isSelected = this.activeSourceId === id;
      const isPinned = pinnedCardIds.has(id) || isSelected;

      el.classList.toggle('is-selected', isSelected);
      el.classList.toggle(
        'is-valid-target',
        Boolean(this.activeSourceId && this.activeSourceId !== id),
      );

      const anchorEl = el.querySelector<HTMLElement>('.card-pin-anchor');
      if (anchorEl) {
        if (isPinned) {
          anchorEl.innerHTML = `<img class="card-pin-img" src="assets/sprites/pin_amber.png" alt="Pinned" />`;
        } else {
          anchorEl.innerHTML = `<div class="card-pin-socket"></div>`;
        }
      }
    });
  }

  private setStatus(msg: string, tone: 'neutral' | 'ok' | 'warn'): void {
    this.statusTextEl.textContent = msg;
    this.statusStripEl.classList.remove('status-ok', 'status-warn');
    if (tone === 'ok') this.statusStripEl.classList.add('status-ok');
    if (tone === 'warn') this.statusStripEl.classList.add('status-warn');
  }

  private measureAnchors(): void {
    this.pinAnchors.clear();
    const anchors = document.querySelectorAll<HTMLElement>('[data-pin-anchor]');
    anchors.forEach((el) => {
      const id = el.dataset.pinAnchor;
      if (!id) return;
      const rect = el.getBoundingClientRect();
      this.pinAnchors.set(id, {
        x: rect.left + rect.width * 0.5,
        y: rect.top + rect.height * 0.5,
      });
    });
  }

  private syncLinkBadges(): void {
    // Remove stale badges
    const activeIds = new Set(this.links.map((l) => l.id));
    for (const [id, el] of this.badgeElements.entries()) {
      if (!activeIds.has(id)) {
        el.remove();
        this.badgeElements.delete(id);
      }
    }

    // Create/update active badges
    this.links.forEach((link, idx) => {
      let badge = this.badgeElements.get(link.id);
      if (!badge) {
        badge = document.createElement('button');
        badge.className = 'yarn-badge';
        badge.addEventListener('pointerenter', () => {
          this.hoveredLinkId = link.id;
        });
        badge.addEventListener('pointerleave', () => {
          if (this.hoveredLinkId === link.id) this.hoveredLinkId = null;
        });
        badge.addEventListener('click', (e) => {
          e.stopPropagation();
          void this.audio.initOnGesture();
          this.removeLink(link.id);
        });
        this.badgesLayerEl.appendChild(badge);
        this.badgeElements.set(link.id, badge);
      }

      badge.className = 'yarn-badge';
      if (link.kind === 'flashback') badge.classList.add('kind-flashback');
      if (link.status === 'verified') badge.classList.add('status-verified');
      if (link.status === 'wrong_pair' || link.status === 'wrong_purpose') {
        badge.classList.add('status-warn');
      }

      const icon =
        link.status === 'verified'
          ? '✓'
          : link.status === 'wrong_pair' || link.status === 'wrong_purpose'
            ? '!'
            : '•';
      const label = link.kind === 'foreshadowing' ? 'CLUE' : 'FLASHBACK';
      badge.innerHTML = `<span>${icon} ${label}</span><span class="unpin-x" title="Click to unpin">×</span>`;
      badge.title = `${link.purposeLabel} (Click to unpin)`;

      const from = this.pinAnchors.get(link.fromId);
      const to = this.pinAnchors.get(link.toId);
      if (from && to) {
        const { mid } = this.board.computeLinkCurve(from, to, link.kind, idx);
        badge.style.left = `${mid.x}px`;
        badge.style.top = `${mid.y}px`;
      }
    });
  }

  private buildNarrativeCenters() {
    return this.currentCase.narrativeCards.map((card) => {
      const pt = this.pinAnchors.get(card.id) ?? { x: 0, y: 0 };
      return {
        id: card.id,
        x: pt.x,
        y: pt.y,
        tension: card.tension,
        code: card.code,
        isClimaxPeak: card.isClimaxPeak,
        isFlashback: card.isFlashback,
      };
    });
  }

  private renderFrame(dt: number): void {
    if (!this.paused) {
      this.board.step(dt);
    }

    // Keep badge positions subtly animated with yarn sway
    if (this.pinAnchors.size === 0) {
      this.measureAnchors();
    }
    this.links.forEach((link, idx) => {
      const badge = this.badgeElements.get(link.id);
      const from = this.pinAnchors.get(link.fromId);
      const to = this.pinAnchors.get(link.toId);
      if (badge && from && to) {
        const { mid } = this.board.computeLinkCurve(from, to, link.kind, idx);
        badge.style.left = `${mid.x}px`;
        badge.style.top = `${mid.y}px`;
      }
    });

    const midRect = this.midChannelEl.getBoundingClientRect();
    this.board.render({
      currentCase: this.currentCase,
      links: this.links,
      pinAnchors: this.pinAnchors,
      activeSourceId: this.activeSourceId,
      pointer: this.pointer,
      magnifyingGlassActive: this.magnifyingGlassActive,
      pointerInside: this.pointerInside,
      hoveredLinkId: this.hoveredLinkId,
      narrativeCenters: this.buildNarrativeCenters(),
      midChannelTop: midRect.top,
      midChannelBottom: midRect.bottom,
    });
  }

  private loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.renderFrame(dt);
    this.rafId = requestAnimationFrame(this.loop);
  };

  private getStateSnapshot(): GameStateSnapshot {
    const verifiedCount = this.links.filter((l) => l.status === 'verified').length;
    return {
      screen: this.screen,
      score: this.score,
      lives: this.lives,
      caseIndex: this.caseIndex,
      caseId: this.currentCase.id,
      pinsRemaining: this.pinsRemaining,
      pinBudget: this.currentCase.pinBudget,
      linksCount: this.links.length,
      verifiedCount,
      requiredCount: this.currentCase.requiredLinks.length,
      unlockedNotesCount: this.progress.unlockedNoteIds.length,
      magnifyingGlassActive: this.magnifyingGlassActive,
      player: { x: Math.round(this.pointer.x), y: Math.round(this.pointer.y) },
    };
  }

  private syncWindowState(): void {
    if (window.game) {
      window.game.state = this.getStateSnapshot();
    }
  }

  private exposeWindowGame(): void {
    window.game = {
      state: this.getStateSnapshot(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.renderFrame(1 / 60);
        }
        this.syncWindowState();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startCase: (index = 0) => {
        document.body.classList.remove('on-title');
        this.titleOverlayEl.classList.add('hidden');
        this.screen = 'playing';
        this.loadCase(index, false);
      },
      toggleMagnifyingGlass: () => {
        this.toggleMagnifyingGlass();
      },
      auditCase: () => {
        this.auditCase();
      },
    };
  }
}

document.addEventListener('DOMContentLoaded', () => {
  void document.fonts?.ready.finally(() => {
    new CorkboardChronologyGame();
  });
});
