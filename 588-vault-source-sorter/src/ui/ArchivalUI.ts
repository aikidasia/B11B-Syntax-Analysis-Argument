import { audio } from '../audio';
import { getArtifactById, getEraById } from '../data/archives';
import { gameBus } from '../events';
import type { ArtifactDef, FeedbackPayload, GameStateSnapshot } from '../types';

export class ArchivalUI {
  private titleOverlay: HTMLElement;
  private hudRoot: HTMLElement;
  private summaryOverlay: HTMLElement;
  private pauseOverlay: HTMLElement;
  private feedbackToast: HTMLElement;

  // HUD elements
  private timerEl: HTMLElement;
  private eraBadgeEl: HTMLElement;
  private scoreEl: HTMLElement;
  private streakEl: HTMLElement;
  private muteBtn: HTMLButtonElement;
  private pauseBtn: HTMLButtonElement;
  private titleBestEl: HTMLElement;

  // Research Question panel
  private rqTextEl: HTMLElement;
  private rqProgressEl: HTMLElement;
  private slotPrimaryEl: HTMLElement;
  private slotSecondaryEl: HTMLElement;
  private pairBtn: HTMLButtonElement;

  // Inspection Card elements
  private inspectCardEl: HTMLElement;
  private inspectTitleEl: HTMLElement;
  private inspectAuthorEl: HTMLElement;
  private inspectDateEl: HTMLElement;
  private inspectProximityEl: HTMLElement;
  private inspectPurposeEl: HTMLElement;
  private inspectExcerptEl: HTMLElement;
  private inspectBlindspotEl: HTMLElement;
  private inspectLensCueEl: HTMLElement;
  private btnSortPrimary: HTMLButtonElement;
  private btnSortSecondary: HTMLButtonElement;
  private btnLens: HTMLButtonElement;
  private btnSeal: HTMLButtonElement;
  private btnNextArtifact: HTMLButtonElement;

  // Sorted Bin Trays
  private primaryListEl: HTMLElement;
  private secondaryListEl: HTMLElement;

  // Summary elements
  private summaryRankEl: HTMLElement;
  private summaryScoreEl: HTMLElement;
  private summaryBestEl: HTMLElement;
  private summarySortedEl: HTMLElement;
  private summaryPairsEl: HTMLElement;
  private summaryAccuracyEl: HTMLElement;
  private summaryErasEl: HTMLElement;

  private toastTimer: number | null = null;
  private lastSnapshot: GameStateSnapshot | null = null;
  private gamepadRaf: number | null = null;
  private prevGamepadButtons: boolean[] = [];

  constructor() {
    this.titleOverlay = this.mustEl('title-overlay');
    this.hudRoot = this.mustEl('hud-root');
    this.summaryOverlay = this.mustEl('summary-overlay');
    this.pauseOverlay = this.mustEl('pause-overlay');
    this.feedbackToast = this.mustEl('feedback-toast');

    this.timerEl = this.mustEl('hud-timer');
    this.eraBadgeEl = this.mustEl('hud-era');
    this.scoreEl = this.mustEl('hud-score');
    this.streakEl = this.mustEl('hud-streak');
    this.muteBtn = this.mustEl('btn-mute') as HTMLButtonElement;
    this.pauseBtn = this.mustEl('btn-pause') as HTMLButtonElement;
    this.titleBestEl = this.mustEl('title-best-score');

    this.rqTextEl = this.mustEl('rq-question');
    this.rqProgressEl = this.mustEl('rq-progress');
    this.slotPrimaryEl = this.mustEl('slot-primary');
    this.slotSecondaryEl = this.mustEl('slot-secondary');
    this.pairBtn = this.mustEl('btn-pair') as HTMLButtonElement;

    this.inspectCardEl = this.mustEl('inspection-card');
    this.inspectTitleEl = this.mustEl('inspect-title');
    this.inspectAuthorEl = this.mustEl('inspect-author');
    this.inspectDateEl = this.mustEl('inspect-date');
    this.inspectProximityEl = this.mustEl('inspect-proximity');
    this.inspectPurposeEl = this.mustEl('inspect-purpose');
    this.inspectExcerptEl = this.mustEl('inspect-excerpt');
    this.inspectBlindspotEl = this.mustEl('inspect-blindspot');
    this.inspectLensCueEl = this.mustEl('inspect-lens-cue');
    this.btnSortPrimary = this.mustEl('btn-sort-primary') as HTMLButtonElement;
    this.btnSortSecondary = this.mustEl('btn-sort-secondary') as HTMLButtonElement;
    this.btnLens = this.mustEl('btn-tool-lens') as HTMLButtonElement;
    this.btnSeal = this.mustEl('btn-tool-seal') as HTMLButtonElement;
    this.btnNextArtifact = this.mustEl('btn-next-artifact') as HTMLButtonElement;

    this.primaryListEl = this.mustEl('tray-primary-list');
    this.secondaryListEl = this.mustEl('tray-secondary-list');

    this.summaryRankEl = this.mustEl('summary-rank');
    this.summaryScoreEl = this.mustEl('summary-score');
    this.summaryBestEl = this.mustEl('summary-best');
    this.summarySortedEl = this.mustEl('summary-sorted');
    this.summaryPairsEl = this.mustEl('summary-pairs');
    this.summaryAccuracyEl = this.mustEl('summary-accuracy');
    this.summaryErasEl = this.mustEl('summary-eras');

    this.bindDOM();
    this.bindEvents();
    this.updateControlCopyForPointer();
    this.startGamepadPolling();
  }

  private mustEl(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing required UI element #${id}`);
    return el;
  }

  private updateControlCopyForPointer(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    const hintEl = document.getElementById('title-controls-hint');
    if (hintEl && isCoarse) {
      hintEl.textContent =
        'Tap an artifact on the belt to inspect it, tap or drag it into Primary vs. Secondary, then tap one source from each tray to pair.';
    }
  }

  private bindDOM(): void {
    const startBtn = this.mustEl('btn-start');
    startBtn.addEventListener('click', () => {
      gameBus.emit('ui:start');
    });

    const replayBtn = this.mustEl('btn-replay');
    replayBtn.addEventListener('click', () => {
      gameBus.emit('ui:restart');
    });

    const resumeBtn = this.mustEl('btn-resume');
    resumeBtn.addEventListener('click', () => {
      gameBus.emit('ui:toggle-pause');
    });

    const pauseRestartBtn = this.mustEl('btn-pause-restart');
    pauseRestartBtn.addEventListener('click', () => {
      gameBus.emit('ui:restart');
    });

    this.btnSortPrimary.addEventListener('click', () => gameBus.emit('ui:sort', 'primary'));
    this.btnSortSecondary.addEventListener('click', () => gameBus.emit('ui:sort', 'secondary'));
    this.btnLens.addEventListener('click', () => gameBus.emit('ui:toggle-lens'));
    this.btnSeal.addEventListener('click', () => gameBus.emit('ui:toggle-seal'));
    this.btnNextArtifact.addEventListener('click', () => gameBus.emit('ui:cycle-select'));
    this.pairBtn.addEventListener('click', () => gameBus.emit('ui:pair-submit'));

    this.muteBtn.addEventListener('click', () => {
      const muted = audio.toggleMute();
      this.muteBtn.textContent = muted ? 'Muted' : 'Audio';
      this.muteBtn.classList.toggle('is-muted', muted);
    });

    this.pauseBtn.addEventListener('click', () => gameBus.emit('ui:toggle-pause'));

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (!this.lastSnapshot) return;
      if (this.lastSnapshot.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        gameBus.emit('ui:start');
        return;
      }
      if (this.lastSnapshot.screen === 'gameover' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        gameBus.emit('ui:restart');
        return;
      }
      if (this.lastSnapshot.screen !== 'playing') return;

      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        e.preventDefault();
        gameBus.emit('ui:toggle-pause');
        return;
      }
      if (this.lastSnapshot.paused) return;

      const k = e.key.toLowerCase();
      if (k === '1' || k === 'a' || e.key === 'ArrowLeft') {
        e.preventDefault();
        gameBus.emit('ui:sort', 'primary');
      } else if (k === '2' || k === 'd' || e.key === 'ArrowRight') {
        e.preventDefault();
        gameBus.emit('ui:sort', 'secondary');
      } else if (k === 'm') {
        e.preventDefault();
        gameBus.emit('ui:toggle-lens');
      } else if (k === 'c') {
        e.preventDefault();
        gameBus.emit('ui:toggle-seal');
      } else if (e.key === 'Tab') {
        e.preventDefault();
        gameBus.emit('ui:cycle-select');
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (this.lastSnapshot.selectedPrimaryId && this.lastSnapshot.selectedSecondaryId) {
          e.preventDefault();
          gameBus.emit('ui:pair-submit');
        }
      }
    });
  }

  private startGamepadPolling(): void {
    const poll = () => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads[0];
      if (pad && this.lastSnapshot) {
        const pressed = (idx: number) => Boolean(pad.buttons[idx]?.pressed);
        const justPressed = (idx: number) => pressed(idx) && !this.prevGamepadButtons[idx];

        if (this.lastSnapshot.screen === 'title' && (justPressed(0) || justPressed(9))) {
          gameBus.emit('ui:start');
        } else if (this.lastSnapshot.screen === 'gameover' && (justPressed(0) || justPressed(9))) {
          gameBus.emit('ui:restart');
        } else if (this.lastSnapshot.screen === 'playing' && !this.lastSnapshot.paused) {
          if (justPressed(14) || justPressed(4)) gameBus.emit('ui:sort', 'primary'); // D-pad Left / LB
          if (justPressed(15) || justPressed(5)) gameBus.emit('ui:sort', 'secondary'); // D-pad Right / RB
          if (justPressed(2)) gameBus.emit('ui:toggle-lens'); // X
          if (justPressed(3)) gameBus.emit('ui:cycle-select'); // Y
          if (justPressed(0)) gameBus.emit('ui:pair-submit'); // A
          if (justPressed(9)) gameBus.emit('ui:toggle-pause'); // Start
        }

        this.prevGamepadButtons = pad.buttons.map((b) => b.pressed);
      }
      this.gamepadRaf = requestAnimationFrame(poll);
    };
    this.gamepadRaf = requestAnimationFrame(poll);
  }

  private bindEvents(): void {
    gameBus.on('state:changed', (snap) => this.render(snap));
    gameBus.on('feedback', (payload) => this.showToast(payload));
  }

  private render(snap: GameStateSnapshot): void {
    this.lastSnapshot = snap;

    // Screen visibility
    this.titleOverlay.classList.toggle('is-hidden', snap.screen !== 'title');
    this.hudRoot.classList.toggle('is-hidden', snap.screen === 'title');
    this.summaryOverlay.classList.toggle('is-hidden', snap.screen !== 'gameover');
    this.pauseOverlay.classList.toggle('is-hidden', !(snap.screen === 'playing' && snap.paused));

    // Title best score
    this.titleBestEl.textContent =
      snap.bestScore > 0 ? `Best Shift Score: ${snap.bestScore.toLocaleString()}` : 'Ready for Shift 01';

    // Top HUD
    const mins = Math.floor(snap.timeLeft / 60);
    const secs = Math.floor(snap.timeLeft % 60);
    this.timerEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    this.timerEl.classList.toggle('is-low', snap.timeLeft <= 20);

    const era = getEraById(snap.currentEraId);
    this.eraBadgeEl.textContent = `${era.name}`;
    this.eraBadgeEl.style.borderColor = era.badgeColor;

    this.scoreEl.textContent = snap.score.toLocaleString();
    const mult = Math.min(4, 1 + Math.floor(snap.streak / 3));
    this.streakEl.textContent = `Streak ${snap.streak} (×${mult})`;

    // Research Question Panel
    this.rqProgressEl.textContent = `Q ${Math.min(snap.pairingsCompleted + 1, snap.totalQuestions)}/${snap.totalQuestions}`;
    if (snap.activeQuestion) {
      this.rqTextEl.textContent = snap.activeQuestion.question;
    } else {
      this.rqTextEl.textContent = 'All archival inquiries answered!';
    }

    const selP = snap.selectedPrimaryId ? getArtifactById(snap.selectedPrimaryId) : null;
    const selS = snap.selectedSecondaryId ? getArtifactById(snap.selectedSecondaryId) : null;

    this.slotPrimaryEl.textContent = selP ? selP.shortLabel : 'Pick Primary';
    this.slotPrimaryEl.classList.toggle('is-filled', Boolean(selP));

    this.slotSecondaryEl.textContent = selS ? selS.shortLabel : 'Pick Secondary';
    this.slotSecondaryEl.classList.toggle('is-filled', Boolean(selS));

    const readyToPair = Boolean(selP && selS);
    this.pairBtn.disabled = !readyToPair;
    this.pairBtn.classList.toggle('is-ready', readyToPair);

    // Inspection Card
    const selectedArt: ArtifactDef | null = snap.selectedArtifactId
      ? getArtifactById(snap.selectedArtifactId) ?? null
      : null;
    this.renderInspectionCard(selectedArt, snap);

    // Tool Buttons
    this.btnLens.classList.toggle('is-active', snap.magnifyingGlassActive);
    this.btnLens.setAttribute('aria-pressed', String(snap.magnifyingGlassActive));

    this.btnSeal.disabled = !snap.chronologySealUnlocked;
    this.btnSeal.classList.toggle('is-locked', !snap.chronologySealUnlocked);
    this.btnSeal.classList.toggle('is-active', snap.chronologySealUnlocked && snap.chronologySealActive);
    this.btnSeal.textContent = snap.chronologySealUnlocked
      ? snap.chronologySealActive
        ? 'Seal: ON [C]'
        : 'Seal: OFF [C]'
      : 'Seal (2 Pairs)';

    // Sorted Bin Trays
    this.renderBinTray(this.primaryListEl, snap.primaryBin, snap.selectedPrimaryId, 'primary');
    this.renderBinTray(this.secondaryListEl, snap.secondaryBin, snap.selectedSecondaryId, 'secondary');

    // Summary Overlay
    if (snap.screen === 'gameover') {
      this.renderSummary(snap);
    }
  }

  private renderInspectionCard(art: ArtifactDef | null, snap: GameStateSnapshot): void {
    const lensOn = snap.magnifyingGlassActive;
    this.inspectCardEl.classList.toggle('lens-active', lensOn);

    if (!art) {
      this.inspectTitleEl.textContent = 'Select an artifact on the conveyor…';
      this.inspectAuthorEl.textContent = '—';
      this.inspectDateEl.textContent = '—';
      this.inspectProximityEl.textContent = '—';
      this.inspectPurposeEl.textContent = '—';
      this.inspectExcerptEl.textContent = 'Incoming historical documents arrive on the brass conveyor above.';
      this.inspectBlindspotEl.textContent = 'Activate Magnifying Glass [M] to inspect hidden biases & date cues.';
      this.inspectLensCueEl.textContent = '';
      this.inspectLensCueEl.classList.add('is-hidden');
      this.btnSortPrimary.disabled = true;
      this.btnSortSecondary.disabled = true;
      return;
    }

    this.inspectTitleEl.textContent = art.title;
    this.inspectAuthorEl.textContent = art.author;
    this.inspectDateEl.textContent = art.date;
    this.inspectProximityEl.textContent = art.proximity;
    this.inspectPurposeEl.textContent = art.purpose;
    this.inspectExcerptEl.textContent = art.excerpt;
    this.inspectBlindspotEl.textContent = art.blindSpot;

    if (lensOn) {
      this.inspectLensCueEl.textContent = art.lensCue;
      this.inspectLensCueEl.classList.remove('is-hidden');
    } else {
      this.inspectLensCueEl.classList.add('is-hidden');
    }

    this.btnSortPrimary.disabled = false;
    this.btnSortSecondary.disabled = false;
  }

  private renderBinTray(
    container: HTMLElement,
    items: GameStateSnapshot['primaryBin'],
    selectedId: string | null,
    bin: 'primary' | 'secondary'
  ): void {
    const openItems = items.filter((i) => !i.paired);
    if (openItems.length === 0) {
      container.innerHTML = `<div class="tray-empty">Sort ${
        bin === 'primary' ? 'Primary Witness' : 'Secondary Analysis'
      } sources here to pair them.</div>`;
      return;
    }

    container.innerHTML = '';
    for (const entry of openItems) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tray-chip tray-chip--${bin}${
        entry.artifact.id === selectedId ? ' is-selected' : ''
      }`;
      btn.innerHTML = `<span class="chip-title">${entry.artifact.shortLabel}</span><span class="chip-sub">${entry.artifact.title}</span>`;
      btn.addEventListener('click', () => {
        gameBus.emit('ui:select-bin-item', bin, entry.artifact.id);
      });
      container.appendChild(btn);
    }
  }

  private renderSummary(snap: GameStateSnapshot): void {
    const totalAttempts = snap.sortedCount + snap.mistakesCount;
    const accuracy = totalAttempts > 0 ? Math.round((snap.sortedCount / totalAttempts) * 100) : 100;

    let rank = 'Junior Cataloger';
    if (snap.pairingsCompleted >= snap.totalQuestions) rank = 'Master Vault Curator';
    else if (snap.pairingsCompleted >= 5) rank = 'Senior Archivist';
    else if (snap.pairingsCompleted >= 2) rank = 'Research Archivist';

    this.summaryRankEl.textContent = rank;
    this.summaryScoreEl.textContent = snap.score.toLocaleString();
    this.summaryBestEl.textContent = snap.bestScore.toLocaleString();
    this.summarySortedEl.textContent = String(snap.sortedCount);
    this.summaryPairsEl.textContent = `${snap.pairingsCompleted} / ${snap.totalQuestions}`;
    this.summaryAccuracyEl.textContent = `${accuracy}%`;
    this.summaryErasEl.textContent = `${snap.unlockedEras.length} / 3 Wings`;
  }

  private showToast(payload: FeedbackPayload): void {
    this.feedbackToast.className = `feedback-toast toast--${payload.kind}`;
    const deltaStr =
      payload.scoreDelta && payload.timeDelta
        ? ` (+${payload.scoreDelta} pts, +${payload.timeDelta}s)`
        : payload.scoreDelta
          ? ` (+${payload.scoreDelta} pts)`
          : '';
    this.feedbackToast.innerHTML = `<strong>${payload.title}${deltaStr}</strong><span>${payload.detail}</span>`;

    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.feedbackToast.classList.add('is-hidden');
      this.toastTimer = null;
    }, payload.kind === 'error' ? 4200 : 3200);
  }

  dispose(): void {
    if (this.gamepadRaf !== null) {
      cancelAnimationFrame(this.gamepadRaf);
    }
  }
}
