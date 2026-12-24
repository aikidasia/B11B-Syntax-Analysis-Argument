import type { GameStateSnapshot, SpanPuzzle } from '../types';

export interface WorkbenchCallbacks {
  onStart: () => void;
  onReplay: () => void;
  onSelectSentence: (index: number) => void;
  onSelectDeduction: (id: string) => void;
  onAttemptLock: () => void;
  onToggleMute: () => boolean;
}

const DEDUCTION_KEYS = ['Q', 'W', 'E'];

export class WorkbenchUI {
  private hudBar: HTMLElement;
  private bottomDock: HTMLElement;
  private titleOverlay: HTMLElement;
  private victoryOverlay: HTMLElement;
  private startBtn: HTMLButtonElement;
  private replayBtn: HTMLButtonElement;
  private muteBtn: HTMLButtonElement;
  private lockBtn: HTMLButtonElement;

  private hudSpan: HTMLElement;
  private caseTitlePill: HTMLElement;
  private hudScore: HTMLElement;
  private hudStreak: HTMLElement;

  private sentenceList: HTMLElement;
  private deductionList: HTMLElement;
  private inferenceClaim: HTMLElement;

  private chipEvidence: HTMLElement;
  private chipKeystone: HTMLElement;
  private chipHerrings: HTMLElement;

  private feedbackBanner: HTMLElement;
  private feedbackTag: HTMLElement;
  private feedbackText: HTMLElement;

  private statScore: HTMLElement;
  private statStreak: HTMLElement;
  private statZapped: HTMLElement;
  private victorySummary: HTMLElement;

  private evidenceHintKey: HTMLElement;
  private deductionHintKey: HTMLElement;

  private currentSpan: SpanPuzzle | null = null;
  private hintSentenceIndex: number | null = null;
  private callbacks: WorkbenchCallbacks;
  private isCoarsePointer: boolean;

  constructor(callbacks: WorkbenchCallbacks) {
    this.callbacks = callbacks;
    this.isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;

    this.hudBar = document.getElementById('hud-bar')!;
    this.bottomDock = document.getElementById('bottom-dock')!;
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.victoryOverlay = document.getElementById('victory-overlay')!;
    this.startBtn = document.getElementById('start-btn') as HTMLButtonElement;
    this.replayBtn = document.getElementById('replay-btn') as HTMLButtonElement;
    this.muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;
    this.lockBtn = document.getElementById('lock-btn') as HTMLButtonElement;

    this.hudSpan = document.getElementById('hud-span')!;
    this.caseTitlePill = document.getElementById('case-title-pill')!;
    this.hudScore = document.getElementById('hud-score')!;
    this.hudStreak = document.getElementById('hud-streak')!;

    this.sentenceList = document.getElementById('sentence-list')!;
    this.deductionList = document.getElementById('deduction-list')!;
    this.inferenceClaim = document.getElementById('inference-claim')!;

    this.chipEvidence = document.getElementById('chip-evidence')!;
    this.chipKeystone = document.getElementById('chip-keystone')!;
    this.chipHerrings = document.getElementById('chip-herrings')!;

    this.feedbackBanner = document.getElementById('feedback-banner')!;
    this.feedbackTag = document.getElementById('feedback-tag')!;
    this.feedbackText = document.getElementById('feedback-text')!;

    this.statScore = document.getElementById('stat-score')!;
    this.statStreak = document.getElementById('stat-streak')!;
    this.statZapped = document.getElementById('stat-zapped')!;
    this.victorySummary = document.getElementById('victory-summary')!;

    this.evidenceHintKey = document.getElementById('evidence-hint-key')!;
    this.deductionHintKey = document.getElementById('deduction-hint-key')!;

    if (this.isCoarsePointer) {
      this.evidenceHintKey.textContent = 'Tap to select';
      this.deductionHintKey.textContent = 'Tap to fit';
    }

    this.startBtn.disabled = true;
    this.bindEvents();
  }

  public setReady(ready: boolean): void {
    this.startBtn.disabled = !ready;
  }

  public setMuteLabel(muted: boolean): void {
    this.muteBtn.textContent = muted ? 'AUDIO OFF' : 'AUDIO ON';
  }

  private bindEvents(): void {
    this.startBtn.addEventListener('click', () => {
      this.callbacks.onStart();
    });

    this.replayBtn.addEventListener('click', () => {
      this.callbacks.onReplay();
    });

    this.muteBtn.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.setMuteLabel(muted);
    });

    this.lockBtn.addEventListener('click', () => {
      this.callbacks.onAttemptLock();
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();

      if (!this.titleOverlay.classList.contains('hidden')) {
        if ((key === 'enter' || key === ' ') && !this.startBtn.disabled) {
          e.preventDefault();
          this.callbacks.onStart();
        }
        return;
      }

      if (!this.victoryOverlay.classList.contains('hidden')) {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          this.callbacks.onReplay();
        }
        return;
      }

      if (!this.currentSpan) return;

      if (key >= '1' && key <= '4') {
        const idx = parseInt(key, 10) - 1;
        if (idx < this.currentSpan.sentences.length) {
          e.preventDefault();
          this.callbacks.onSelectSentence(idx);
        }
      } else if (key === 'q' || key === 'w' || key === 'e') {
        const idx = DEDUCTION_KEYS.indexOf(key.toUpperCase());
        if (idx >= 0 && idx < this.currentSpan.deductions.length) {
          e.preventDefault();
          this.callbacks.onSelectDeduction(this.currentSpan.deductions[idx].id);
        }
      } else if (key === 'enter' || key === ' ') {
        if (!this.lockBtn.disabled) {
          e.preventDefault();
          this.callbacks.onAttemptLock();
        }
      } else if (key === 'm') {
        const muted = this.callbacks.onToggleMute();
        this.setMuteLabel(muted);
      }
    });
  }

  public renderSpan(span: SpanPuzzle): void {
    this.currentSpan = span;
    this.hintSentenceIndex = null;
    this.caseTitlePill.textContent = `${span.title} · ${span.genre}`;
    this.inferenceClaim.textContent = `“${span.inferenceClaim}”`;

    this.sentenceList.innerHTML = '';
    span.sentences.forEach((sentence, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.dataset.sentenceIndex = String(idx);
      btn.innerHTML = `<span class="choice-key">${idx + 1}</span><span>${sentence}</span>`;
      btn.addEventListener('click', () => this.callbacks.onSelectSentence(idx));
      this.sentenceList.appendChild(btn);
    });

    this.deductionList.innerHTML = '';
    span.deductions.forEach((ded, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.dataset.deductionId = ded.id;
      const keyLabel = DEDUCTION_KEYS[idx] ?? String(idx + 1);
      btn.innerHTML = `<span class="choice-key">${keyLabel}</span><span>${ded.text}</span>`;
      btn.addEventListener('click', () => this.callbacks.onSelectDeduction(ded.id));
      this.deductionList.appendChild(btn);
    });

    this.clearFeedback();
  }

  public highlightHintSentence(index: number | null): void {
    this.hintSentenceIndex = index;
    const buttons = this.sentenceList.querySelectorAll<HTMLButtonElement>('.choice-btn');
    buttons.forEach((btn) => {
      const idx = Number(btn.dataset.sentenceIndex);
      btn.classList.toggle('hint-glow', index !== null && idx === index);
    });
  }

  public showFeedback(kind: 'error' | 'warn' | 'success', tag: string, message: string): void {
    this.feedbackBanner.className = `visible kind-${kind}`;
    this.feedbackTag.textContent = tag;
    this.feedbackText.textContent = message;
  }

  public clearFeedback(): void {
    this.feedbackBanner.className = '';
    this.feedbackTag.textContent = '';
    this.feedbackText.textContent = '';
  }

  public syncState(state: GameStateSnapshot): void {
    const isTitle = state.screen === 'title';
    const isVictory = state.screen === 'gameover';
    const isPlaying = state.screen === 'playing' || state.screen === 'crossing';

    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.victoryOverlay.classList.toggle('hidden', !isVictory);
    this.hudBar.classList.toggle('hidden', !isPlaying);
    this.bottomDock.classList.toggle('hidden', !isPlaying);

    this.hudSpan.textContent = `${Math.min(state.spanIndex + 1, state.totalSpans)} / ${state.totalSpans}`;
    this.hudScore.textContent = String(state.score);
    this.hudStreak.textContent = String(state.streak);

    // Highlight selected sentence & deduction
    const sBtns = this.sentenceList.querySelectorAll<HTMLButtonElement>('.choice-btn');
    sBtns.forEach((btn) => {
      const idx = Number(btn.dataset.sentenceIndex);
      btn.classList.toggle('selected', state.selectedSentence === idx);
      btn.classList.toggle('hint-glow', this.hintSentenceIndex !== null && idx === this.hintSentenceIndex);
      btn.disabled = state.screen === 'crossing';
    });

    const dBtns = this.deductionList.querySelectorAll<HTMLButtonElement>('.choice-btn');
    dBtns.forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.deductionId === state.selectedDeductionId);
      btn.disabled = state.screen === 'crossing';
    });

    const hasEvidence = state.selectedSentence !== null;
    const hasKeystone = state.selectedDeductionId !== null;
    const herringsClear = state.remainingHerrings === 0;

    this.chipEvidence.className = `status-chip ${hasEvidence ? 'ready' : ''}`;
    this.chipEvidence.textContent = hasEvidence
      ? `Evidence #${(state.selectedSentence ?? 0) + 1}`
      : 'Pick Evidence';

    this.chipKeystone.className = `status-chip ${hasKeystone ? 'ready' : ''}`;
    this.chipKeystone.textContent = hasKeystone ? 'Keystone Set' : 'Pick Keystone';

    this.chipHerrings.className = `status-chip ${herringsClear ? 'ready' : 'alert'}`;
    this.chipHerrings.textContent = herringsClear
      ? 'Path Clear'
      : `Zap Herrings: ${state.remainingHerrings}`;

    this.lockBtn.disabled = !(hasEvidence && hasKeystone) || state.screen === 'crossing';
    if (state.screen === 'crossing') {
      this.lockBtn.textContent = 'SPAN LOCKED ✓';
    } else if (!herringsClear && hasEvidence && hasKeystone) {
      this.lockBtn.textContent = 'CLEAR HERRINGS OR TEST';
    } else {
      this.lockBtn.textContent = this.isCoarsePointer ? 'LOCK BRIDGE' : 'LOCK BRIDGE [SPACE]';
    }

    if (isVictory) {
      this.statScore.textContent = String(state.score);
      this.statStreak.textContent = String(state.bestStreak);
      this.statZapped.textContent = String(state.herringsZapped);
      this.victorySummary.textContent =
        state.collapses === 0
          ? 'Flawless engineering! Every inference bridge locked on the first try with zero unsupported leaps.'
          : `All ${state.totalSpans} spans bridged! You recovered cleanly from ${state.collapses} bridge collapse${state.collapses === 1 ? '' : 's'} by tightening each deduction to the text.`;
    }
  }
}
