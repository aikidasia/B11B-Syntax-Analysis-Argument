import { loadState, saveState } from '@pillowfort/web-kit/platform';
import {
  ERROR_CATEGORIES,
  type ErrorCategory,
  type FixOption,
  type GalleyEdition,
  type GameScreen,
  type GameStateSnapshot,
  type InspectableSpan,
  type RoundStats,
  type SaveData,
  type SpanStatus,
} from './types';
import { GALLEY_EDITIONS, countEditionSpans } from './data/editions';
import { SoundController } from './audio';
import { DeskScene } from './deskScene';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  bestScore: 0,
  editionsCompleted: 0,
};

const SUPERVISOR_WARNINGS = [
  'Watch those false marks, Chief! Presses roll in minutes!',
  'Hold the red pencil! Check the grammar before you ink!',
  'The publisher is pacing upstairs—keep that proof clean!',
  'Too many slips, Chief! One more and I halt the press!',
];

export class UIController {
  private sound: SoundController;
  private deskScene: DeskScene;

  private screen: GameScreen = 'title';
  private paused = false;
  private editionIndex = 0;
  private totalScore = 0;
  private bestScore = 0;
  private editionsCompleted = 0;
  private streak = 0;

  private stress = 0;
  private timeRemaining = 150;
  private errorsTotal = 0;
  private errorsCaught = 0;
  private decoysTotal = 0;
  private decoysStet = 0;
  private falsePositives = 0;
  private wrongAttempts = 0;
  private correctAttempts = 0;
  private editionScore = 0;

  private spanStatuses = new Map<string, SpanStatus>();
  private spanCorrections = new Map<string, { fixedText: string; shortTag: string }>();
  private spanElements = new Map<string, HTMLSpanElement>();
  private spanLookup = new Map<string, InspectableSpan>();

  private activeSpan: InspectableSpan | null = null;
  private activeSpanEl: HTMLSpanElement | null = null;
  private activeStep: 1 | 2 = 1;
  private printingCountdown = 0;
  private supervisorBubbleTimer = 0;
  private pointerPos = { x: 640, y: 360 };

  // DOM elements
  private hudBar = document.getElementById('hud-bar')!;
  private hudEdition = document.getElementById('hud-edition')!;
  private hudErrors = document.getElementById('hud-errors')!;
  private hudTimer = document.getElementById('hud-timer')!;
  private hudStressPct = document.getElementById('hud-stress-pct')!;
  private hudStressFill = document.getElementById('hud-stress-fill')!;
  private hudScore = document.getElementById('hud-score')!;
  private muteBtn = document.getElementById('mute-btn')!;

  private galleySheet = document.getElementById('galley-sheet')!;
  private galleyProofCode = document.getElementById('galley-proof-code')!;
  private galleyHintChip = document.getElementById('galley-hint-chip')!;
  private galleyMasthead = document.getElementById('galley-masthead')!;
  private galleyVol = document.getElementById('galley-vol')!;
  private galleyDate = document.getElementById('galley-date')!;
  private galleyPrice = document.getElementById('galley-price')!;
  private galleyHeadline = document.getElementById('galley-headline')!;
  private galleyByline = document.getElementById('galley-byline')!;
  private galleyBody = document.getElementById('galley-body')!;

  private bottomDock = document.getElementById('bottom-dock')!;
  private feedbackToast = document.getElementById('feedback-toast')!;
  private sendPressBtn = document.getElementById('send-press-btn')!;

  private supervisorBubble = document.getElementById('supervisor-bubble')!;
  private supervisorMsg = document.getElementById('supervisor-msg')!;
  private printingBanner = document.getElementById('printing-banner')!;
  private printingSub = document.getElementById('printing-sub')!;

  private proofBackdrop = document.getElementById('proof-card-backdrop')!;
  private proofQuote = document.getElementById('proof-quote')!;
  private proofNote = document.getElementById('proof-card-note')!;
  private proofStep1 = document.getElementById('proof-step-1')!;
  private proofStep2 = document.getElementById('proof-step-2')!;
  private proofStep2Label = document.getElementById('proof-step-2-label')!;
  private proofCatGrid = document.getElementById('proof-cat-grid')!;
  private proofFixList = document.getElementById('proof-fix-list')!;
  private proofStetBtn = document.getElementById('proof-stet-btn')!;
  private proofBackBtn = document.getElementById('proof-back-btn')!;
  private proofCloseBtn = document.getElementById('proof-close-btn')!;

  private titleOverlay = document.getElementById('title-overlay')!;
  private startBtn = document.getElementById('start-btn')!;
  private titleBestScore = document.getElementById('title-best-score')!;

  private magnifierFollower = document.getElementById('magnifier-follower') as HTMLImageElement;
  private isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches === true;

  private summaryOverlay = document.getElementById('summary-overlay')!;
  private summaryKicker = document.getElementById('summary-kicker')!;
  private summaryTitle = document.getElementById('summary-title')!;
  private summaryGrade = document.getElementById('summary-grade')!;
  private summarySub = document.getElementById('summary-sub')!;
  private sumCaught = document.getElementById('sum-caught')!;
  private sumAccuracy = document.getElementById('sum-accuracy')!;
  private sumFalse = document.getElementById('sum-false')!;
  private sumTime = document.getElementById('sum-time')!;
  private summaryPrimaryBtn = document.getElementById('summary-primary-btn')!;
  private summarySecondaryBtn = document.getElementById('summary-secondary-btn')!;

  constructor(sound: SoundController, deskScene: DeskScene) {
    this.sound = sound;
    this.deskScene = deskScene;
    this.bindEvents();
    this.updateDeviceCopy();
    this.hydrateSave();
  }

  private async hydrateSave(): Promise<void> {
    const raw = await loadState<SaveData>('red_pencil_save', DEFAULT_SAVE);
    this.bestScore = Number.isFinite(raw?.bestScore) ? raw.bestScore : 0;
    this.editionsCompleted = Number.isFinite(raw?.editionsCompleted) ? raw.editionsCompleted : 0;
    this.titleBestScore.textContent = `Best Shift Score: ${this.bestScore}`;
  }

  private async persistBestScore(): Promise<void> {
    if (this.totalScore > this.bestScore) {
      this.bestScore = this.totalScore;
    }
    this.titleBestScore.textContent = `Best Shift Score: ${this.bestScore}`;
    await saveState<SaveData>('red_pencil_save', {
      schemaVersion: 1,
      bestScore: this.bestScore,
      editionsCompleted: this.editionsCompleted,
    });
  }

  private updateDeviceCopy(): void {
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches === true;
    this.galleyHintChip.textContent = isTouch ? 'Tap underlined copy' : 'Click underlined copy';
  }

  private bindEvents(): void {
    this.startBtn.addEventListener('click', () => {
      this.startShift(0);
    });

    this.muteBtn.addEventListener('click', () => {
      const muted = this.sound.toggleMute();
      this.muteBtn.textContent = muted ? 'SFX OFF' : 'SFX ON';
    });

    this.sendPressBtn.addEventListener('click', () => {
      this.submitGalley();
    });

    this.proofCloseBtn.addEventListener('click', () => {
      this.sound.play('ui_click');
      this.closeProofCard();
    });

    this.proofBackdrop.addEventListener('click', (e) => {
      if (e.target === this.proofBackdrop) {
        this.sound.play('ui_click');
        this.closeProofCard();
      }
    });

    this.proofBackBtn.addEventListener('click', () => {
      this.sound.play('ui_click');
      this.showStep1();
    });

    this.proofStetBtn.addEventListener('click', () => {
      this.handleStetChoice();
    });

    this.summaryPrimaryBtn.addEventListener('click', () => {
      this.sound.play('ui_click');
      if (this.screen === 'gameover') {
        this.startEdition(this.editionIndex);
      } else if (this.editionIndex + 1 < GALLEY_EDITIONS.length) {
        this.startEdition(this.editionIndex + 1);
      } else {
        this.startShift(0);
      }
    });

    this.summarySecondaryBtn.addEventListener('click', () => {
      this.sound.play('ui_click');
      this.startShift(0);
    });

    window.addEventListener('pointermove', (e) => {
      this.pointerPos.x = e.clientX;
      this.pointerPos.y = e.clientY;
      this.deskScene.setPointerScreenPosition(e.clientX, e.clientY);
      if (!this.isCoarsePointer && this.screen === 'playing' && !this.activeSpan) {
        this.magnifierFollower.classList.remove('hidden');
        this.deskScene.setDeskMagnifierVisible(false);
        this.magnifierFollower.style.transform = `translate3d(${Math.round(e.clientX + 14)}px, ${Math.round(e.clientY + 10)}px, 0)`;
      } else {
        this.magnifierFollower.classList.add('hidden');
        this.deskScene.setDeskMagnifierVisible(true);
      }
    });

    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startShift(0);
        return;
      }
      if (this.screen === 'playing' && this.activeSpan) {
        if (e.key === 'Escape') {
          this.closeProofCard();
          return;
        }
        if (e.key.toLowerCase() === 's') {
          this.handleStetChoice();
          return;
        }
        const num = Number(e.key);
        if (this.activeStep === 1 && num >= 1 && num <= ERROR_CATEGORIES.length) {
          this.handleCategoryPick(ERROR_CATEGORIES[num - 1].id);
        } else if (this.activeStep === 2 && num >= 1 && num <= 3) {
          const btn = this.proofFixList.children[num - 1] as HTMLButtonElement | undefined;
          btn?.click();
        }
      }
    });
  }

  startShift(startIdx = 0): void {
    this.sound.unlockAndStartBgm();
    this.sound.play('ui_click');
    this.totalScore = 0;
    this.streak = 0;
    this.startEdition(startIdx);
  }

  startEdition(idx: number): void {
    this.editionIndex = Math.max(0, Math.min(idx, GALLEY_EDITIONS.length - 1));
    const edition = GALLEY_EDITIONS[this.editionIndex];
    const counts = countEditionSpans(edition);

    this.screen = 'playing';
    this.stress = 0;
    this.timeRemaining = edition.deadlineSeconds;
    this.errorsTotal = counts.errors;
    this.errorsCaught = 0;
    this.decoysTotal = counts.decoys;
    this.decoysStet = 0;
    this.falsePositives = 0;
    this.wrongAttempts = 0;
    this.correctAttempts = 0;
    this.editionScore = 0;
    this.printingCountdown = 0;

    this.spanStatuses.clear();
    this.spanCorrections.clear();
    this.spanElements.clear();
    this.spanLookup.clear();
    this.closeProofCard();
    this.hideSupervisorBubble();
    this.deskScene.dismissSupervisor();

    this.titleOverlay.classList.add('hidden');
    this.summaryOverlay.classList.add('hidden');
    this.printingBanner.classList.add('hidden');
    this.hudBar.classList.remove('hidden');
    this.bottomDock.classList.remove('hidden');
    this.galleySheet.classList.remove('hidden', 'rolling-out');

    this.renderGalley(edition);
    this.updateHud();
    this.setToast(
      `Edition ${this.editionIndex + 1} on desk! Catch all ${this.errorsTotal} errors and leave clean copy STET.`,
      'neutral'
    );

    // Trigger roll-in animation + paper rustle SFX
    this.galleySheet.classList.add('rolling-in');
    this.galleySheet.scrollTop = 0;
    requestAnimationFrame(() => {
      this.galleySheet.classList.remove('rolling-in');
    });
    this.sound.play('paper_rustle', { volume: 0.72 });
  }

  private renderGalley(edition: GalleyEdition): void {
    this.galleyProofCode.textContent = edition.proofCode;
    this.galleyMasthead.textContent = edition.masthead;
    this.galleyVol.textContent = edition.volumeLine;
    this.galleyDate.textContent = edition.editionLine;
    this.galleyPrice.textContent = edition.priceLine;
    this.galleyHeadline.textContent = edition.headline;
    this.galleyByline.textContent = edition.byline;
    this.galleyBody.innerHTML = '';

    edition.paragraphs.forEach((segments, pIdx) => {
      const p = document.createElement('p');
      if (pIdx === 0) {
        const dl = document.createElement('span');
        dl.className = 'dateline';
        dl.textContent = edition.dateline;
        p.appendChild(dl);
      }

      for (const seg of segments) {
        if (seg.type === 'text') {
          p.appendChild(document.createTextNode(seg.text));
        } else {
          const span = seg.span;
          this.spanStatuses.set(span.id, 'unmarked');
          this.spanLookup.set(span.id, span);

          const el = document.createElement('span');
          el.className = 'inspect-span';
          el.textContent = span.originalText;
          el.dataset.spanId = span.id;
          el.tabIndex = 0;

          const openHandler = (ev: Event) => {
            ev.stopPropagation();
            this.openProofCard(span, el);
          };
          el.addEventListener('click', openHandler);
          el.addEventListener('keydown', (ke) => {
            if (ke.key === 'Enter' || ke.key === ' ') {
              ke.preventDefault();
              this.openProofCard(span, el);
            }
          });

          this.spanElements.set(span.id, el);
          p.appendChild(el);
        }
      }
      this.galleyBody.appendChild(p);
    });
  }

  private openProofCard(span: InspectableSpan, el: HTMLSpanElement): void {
    if (this.screen !== 'playing') return;
    const status = this.spanStatuses.get(span.id);
    if (status && status !== 'unmarked') return;

    this.sound.unlockAndStartBgm();
    this.sound.play('ui_click', { volume: 0.55 });
    this.deskScene.pulseMagnifierMark();

    if (this.activeSpanEl) {
      this.activeSpanEl.classList.remove('active-inspect');
    }
    this.activeSpan = span;
    this.activeSpanEl = el;
    el.classList.add('active-inspect');

    this.proofQuote.textContent = `“${span.originalText}”`;
    this.proofNote.textContent = '';
    this.buildCategoryButtons();
    this.showStep1();
    this.proofBackdrop.classList.remove('hidden');
    this.galleySheet.classList.add('modal-paused');
    this.magnifierFollower.classList.add('hidden');
  }

  private closeProofCard(): void {
    if (this.activeSpanEl) {
      this.activeSpanEl.classList.remove('active-inspect');
    }
    this.activeSpan = null;
    this.activeSpanEl = null;
    this.proofBackdrop.classList.add('hidden');
    this.galleySheet.classList.remove('modal-paused');
  }

  private buildCategoryButtons(): void {
    this.proofCatGrid.innerHTML = '';
    ERROR_CATEGORIES.forEach((cat, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat-btn';
      btn.textContent = `${idx + 1}. ${cat.label}`;
      btn.addEventListener('click', () => this.handleCategoryPick(cat.id));
      this.proofCatGrid.appendChild(btn);
    });
  }

  private showStep1(): void {
    this.activeStep = 1;
    this.proofStep1.classList.remove('hidden');
    this.proofStep2.classList.add('hidden');
    this.proofBackBtn.classList.add('hidden');
  }

  private showStep2(span: InspectableSpan): void {
    this.activeStep = 2;
    this.proofStep1.classList.add('hidden');
    this.proofStep2.classList.remove('hidden');
    this.proofBackBtn.classList.remove('hidden');

    const catMeta = ERROR_CATEGORIES.find((c) => c.id === span.category);
    this.proofStep2Label.textContent = `Step 2 — Tagged [${catMeta?.label ?? 'Error'}]. Pick the cleanest fix:`;

    this.proofFixList.innerHTML = '';
    const options = this.shuffleOptions(span.options ?? [], span.id);
    options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fix-btn';
      btn.textContent = `${idx + 1}. ${opt.text}`;
      btn.addEventListener('click', () => this.handleFixPick(opt));
      this.proofFixList.appendChild(btn);
    });
  }

  private shuffleOptions(options: FixOption[], seedKey: string): FixOption[] {
    const copy = [...options];
    let hash = 0;
    for (let i = 0; i < seedKey.length; i++) {
      hash = (hash * 31 + seedKey.charCodeAt(i)) | 0;
    }
    for (let i = copy.length - 1; i > 0; i--) {
      hash = (hash * 1664525 + 1013904223) | 0;
      const j = Math.abs(hash) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  private getElementCenter(el: HTMLElement | null): { x: number; y: number } {
    if (!el) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const rect = el.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  private handleCategoryPick(picked: ErrorCategory): void {
    const span = this.activeSpan;
    const el = this.activeSpanEl;
    if (!span || !el) return;

    // False positive: player tried to flag an already-correct sentence!
    if (!span.isError) {
      this.falsePositives++;
      this.wrongAttempts++;
      this.streak = 0;
      this.applyStress(18, `False mark! That sentence was already correct. ${span.explanation}`);
      this.flashMistake(el);
      this.closeProofCard();
      return;
    }

    if (span.category === picked) {
      this.sound.play('pencil_mark', { volume: 0.72 });
      this.proofNote.textContent = '';
      this.showStep2(span);
    } else {
      this.wrongAttempts++;
      this.streak = 0;
      this.applyStress(12, `Wrong category tag! Look closer at what makes the phrase faulty.`);
      this.proofNote.textContent = 'Not quite that error type — check the sentence carefully or press STET.';
    }
  }

  private handleFixPick(opt: FixOption): void {
    const span = this.activeSpan;
    const el = this.activeSpanEl;
    if (!span || !el) return;

    if (opt.isCorrect) {
      this.correctAttempts++;
      this.errorsCaught++;
      this.streak++;
      const streakBonus = Math.min(this.streak - 1, 5) * 20;
      const gained = 120 + streakBonus;
      this.editionScore += gained;
      this.totalScore += gained;
      this.stress = Math.max(0, this.stress - 6);

      const catMeta = ERROR_CATEGORIES.find((c) => c.id === span.category);
      const shortTag = catMeta?.shortTag ?? 'FIX';
      this.spanStatuses.set(span.id, 'shimmering');
      this.spanCorrections.set(span.id, { fixedText: opt.text, shortTag });

      const center = this.getElementCenter(el);
      this.closeProofCard();

      // Gold ink shimmer first!
      el.classList.remove('active-inspect', 'mistake-flash');
      el.classList.add('shimmering');
      el.textContent = opt.text;

      this.sound.play('gold_shimmer', { volume: 0.85 });
      this.deskScene.pulseMagnifierMark();
      this.deskScene.emitGoldBurst(center.x, center.y);

      this.setToast(`+${gained} Gold Ink! ${span.explanation}`, 'good');
      this.updateHud();

      // Settle into crisp red editorial proofreader marks after gold shimmer
      window.setTimeout(() => {
        if (this.spanStatuses.get(span.id) !== 'shimmering') return;
        this.spanStatuses.set(span.id, 'corrected');
        el.classList.remove('shimmering');
        el.classList.add('corrected');
        el.innerHTML = '';

        const del = document.createElement('span');
        del.className = 'proof-del';
        del.textContent = span.originalText;

        const caret = document.createElement('span');
        caret.className = 'proof-caret';
        caret.textContent = '^';

        const ins = document.createElement('span');
        ins.className = 'proof-ins';
        ins.textContent = opt.text;

        const badge = document.createElement('span');
        badge.className = 'proof-tag-mini';
        badge.textContent = shortTag;

        el.append(del, caret, ins, badge);
      }, 1050);

      if (this.errorsCaught >= this.errorsTotal) {
        this.setToast('All errors caught! Hit SEND TO PRESS to roll the edition!', 'good');
      }
    } else {
      this.wrongAttempts++;
      this.streak = 0;
      this.applyStress(14, 'That fix still leaves a flaw. Choose the cleanest editorial correction!');
      this.proofNote.textContent = 'Still not the cleanest fix — try another option.';
    }
  }

  private handleStetChoice(): void {
    const span = this.activeSpan;
    const el = this.activeSpanEl;
    if (!span || !el) return;

    if (!span.isError) {
      // Correctly identified an already-correct decoy!
      this.correctAttempts++;
      this.decoysStet++;
      this.editionScore += 35;
      this.totalScore += 35;
      this.stress = Math.max(0, this.stress - 3);
      this.spanStatuses.set(span.id, 'stet');

      const center = this.getElementCenter(el);
      this.closeProofCard();

      el.classList.remove('active-inspect', 'mistake-flash');
      el.classList.add('stet');
      const badge = document.createElement('span');
      badge.className = 'stet-badge';
      badge.textContent = 'STET';
      el.appendChild(badge);

      this.sound.play('stet_stamp', { volume: 0.72 });
      this.deskScene.emitGoldBurst(center.x, center.y);
      this.setToast(`+35 Sharp Eye (STET)! ${span.explanation}`, 'good');
      this.updateHud();
    } else {
      // Missed a real error by stamping STET
      this.wrongAttempts++;
      this.streak = 0;
      this.applyStress(14, 'Wait—there really IS an error in that phrase! Inspect it again.');
      this.proofNote.textContent = 'Not STET! This phrase contains a genuine copy error.';
      this.flashMistake(el);
    }
  }

  private flashMistake(el: HTMLElement): void {
    el.classList.add('mistake-flash');
    const center = this.getElementCenter(el);
    this.deskScene.emitRedBurst(center.x, center.y);
    window.setTimeout(() => el.classList.remove('mistake-flash'), 650);
  }

  private applyStress(amount: number, toastMsg: string): void {
    this.stress = Math.min(100, this.stress + amount);
    this.sound.play('supervisor_alert', { volume: 0.72 });
    this.setToast(toastMsg, 'bad');
    this.updateHud();

    if (this.stress >= 100) {
      this.triggerGameOver('Stress maxed out! The Managing Editor halted the press run.');
      return;
    }

    if (this.stress >= 50 || amount >= 16) {
      const warnIdx = Math.min(
        SUPERVISOR_WARNINGS.length - 1,
        Math.floor((this.stress / 100) * SUPERVISOR_WARNINGS.length)
      );
      this.showSupervisorBubble(SUPERVISOR_WARNINGS[warnIdx], false);
    }
  }

  private showSupervisorBubble(message: string, pin: boolean): void {
    this.supervisorMsg.textContent = message;
    this.supervisorBubble.classList.remove('hidden');
    this.supervisorBubbleTimer = pin ? 999 : 3.4;
    this.deskScene.triggerSupervisorRush(pin);
  }

  private hideSupervisorBubble(): void {
    this.supervisorBubble.classList.add('hidden');
    this.supervisorBubbleTimer = 0;
  }

  private setToast(msg: string, tone: 'neutral' | 'good' | 'bad'): void {
    this.feedbackToast.textContent = msg;
    this.feedbackToast.classList.remove('toast-good', 'toast-bad');
    if (tone === 'good') this.feedbackToast.classList.add('toast-good');
    if (tone === 'bad') this.feedbackToast.classList.add('toast-bad');
  }

  submitGalley(): void {
    if (this.screen !== 'playing') return;
    this.closeProofCard();
    this.magnifierFollower.classList.add('hidden');
    this.hideSupervisorBubble();
    this.deskScene.dismissSupervisor();

    this.screen = 'printing';
    this.printingCountdown = 2.05;

    // Trigger rotary press roar + mechanical clank + rolling sheet out!
    this.sound.play('press_roar', { volume: 0.92, jitter: 0 });
    this.deskScene.triggerPressRun();
    this.galleySheet.classList.add('rolling-out');

    const edition = GALLEY_EDITIONS[this.editionIndex];
    this.printingSub.textContent = `Locking ${edition.masthead} plates & rolling rotary presses...`;
    this.printingBanner.classList.remove('hidden');
  }

  private finishPrinting(): void {
    this.printingBanner.classList.add('hidden');
    this.screen = 'summary';

    const timeBonus = Math.round(this.timeRemaining) * 4;
    const cleanBonus = this.falsePositives === 0 && this.errorsCaught === this.errorsTotal ? 250 : 0;
    const missedPenalty = (this.errorsTotal - this.errorsCaught) * 40;
    const roundNet = Math.max(0, timeBonus + cleanBonus - missedPenalty);
    this.editionScore += roundNet;
    this.totalScore += roundNet;

    if (this.errorsCaught === this.errorsTotal) {
      this.editionsCompleted = Math.max(this.editionsCompleted, this.editionIndex + 1);
    }
    this.persistBestScore();

    const stats: RoundStats = {
      editionIndex: this.editionIndex,
      errorsTotal: this.errorsTotal,
      errorsCaught: this.errorsCaught,
      decoysTotal: this.decoysTotal,
      decoysStet: this.decoysStet,
      falsePositives: this.falsePositives,
      wrongAttempts: this.wrongAttempts,
      correctAttempts: this.correctAttempts,
      timeRemaining: this.timeRemaining,
      stress: this.stress,
      editionScore: this.editionScore,
    };

    this.renderSummary(stats, false);
    this.updateHud();
  }

  private triggerGameOver(reason: string): void {
    this.closeProofCard();
    this.screen = 'gameover';
    this.showSupervisorBubble('STOP THE PRESSES! Take a breather and try that proof again!', true);
    this.persistBestScore();

    const stats: RoundStats = {
      editionIndex: this.editionIndex,
      errorsTotal: this.errorsTotal,
      errorsCaught: this.errorsCaught,
      decoysTotal: this.decoysTotal,
      decoysStet: this.decoysStet,
      falsePositives: this.falsePositives,
      wrongAttempts: this.wrongAttempts,
      correctAttempts: this.correctAttempts,
      timeRemaining: this.timeRemaining,
      stress: this.stress,
      editionScore: this.editionScore,
    };

    this.renderSummary(stats, true, reason);
  }

  private renderSummary(stats: RoundStats, isGameOver: boolean, reason?: string): void {
    const totalTries = stats.correctAttempts + stats.wrongAttempts;
    const accuracy = totalTries > 0 ? Math.round((stats.correctAttempts / totalTries) * 100) : 100;
    const catchRatio = stats.errorsTotal > 0 ? stats.errorsCaught / stats.errorsTotal : 1;

    let grade = 'C — LATE EDITION';
    if (isGameOver) {
      grade = 'PRESS HALTED';
    } else if (catchRatio === 1 && stats.falsePositives === 0 && accuracy >= 90) {
      grade = 'S — GOLD PENCIL CHIEF';
    } else if (catchRatio >= 0.85 && accuracy >= 75) {
      grade = 'A — FRONT-PAGE READY';
    } else if (catchRatio >= 0.65) {
      grade = 'B — CLEAN PROOF';
    }

    const isFinalEdition = this.editionIndex + 1 >= GALLEY_EDITIONS.length;

    this.summaryKicker.textContent = isGameOver
      ? 'Supervisor Intervention'
      : `Edition ${this.editionIndex + 1} of ${GALLEY_EDITIONS.length} Printed`;
    this.summaryTitle.textContent = isGameOver
      ? 'PRESS RUN HALTED'
      : isFinalEdition
        ? 'FULL SHIFT COMPLETE'
        : 'EDITION PRINTED';
    this.summaryGrade.textContent = grade;
    this.summarySub.textContent = isGameOver
      ? reason ?? 'Stress reached maximum before the galley cleared.'
      : stats.errorsCaught === stats.errorsTotal
        ? `Every copy error caught before press lock! Total Shift Score: ${this.totalScore}.`
        : `${stats.errorsTotal - stats.errorsCaught} error(s) slipped into print. Total Shift Score: ${this.totalScore}.`;

    this.sumCaught.textContent = `${stats.errorsCaught} / ${stats.errorsTotal}`;
    this.sumAccuracy.textContent = `${accuracy}%`;
    this.sumFalse.textContent = stats.falsePositives === 0 ? '0 False!' : `${stats.falsePositives} False`;
    this.sumTime.textContent = this.formatTime(stats.timeRemaining);

    if (isGameOver) {
      this.summaryPrimaryBtn.textContent = 'Retry Edition';
    } else if (isFinalEdition) {
      this.summaryPrimaryBtn.textContent = 'Play New Shift';
    } else {
      this.summaryPrimaryBtn.textContent = 'Next Edition';
    }

    this.summaryOverlay.classList.remove('hidden');
  }

  private formatTime(sec: number): string {
    const clamped = Math.max(0, Math.ceil(sec));
    const m = Math.floor(clamped / 60);
    const s = clamped % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  private updateHud(): void {
    this.hudEdition.textContent = `${this.editionIndex + 1} / ${GALLEY_EDITIONS.length}`;
    this.hudErrors.textContent = `${this.errorsCaught} / ${this.errorsTotal}`;
    this.hudTimer.textContent = this.formatTime(this.timeRemaining);
    this.hudTimer.classList.toggle('urgent', this.timeRemaining <= 30 && this.screen === 'playing');

    const pct = Math.round(this.stress);
    this.hudStressPct.textContent = `${pct}%`;
    this.hudStressFill.style.width = `${pct}%`;
    this.hudStressFill.classList.toggle('danger', pct >= 70);

    this.hudScore.textContent = String(this.totalScore);
    this.sendPressBtn.classList.toggle(
      'ready-glow',
      this.screen === 'playing' && this.errorsCaught >= this.errorsTotal && this.errorsTotal > 0
    );
  }

  tick(dtSeconds: number): void {
    if (this.paused) return;

    if (this.supervisorBubbleTimer > 0 && this.supervisorBubbleTimer < 500) {
      this.supervisorBubbleTimer -= dtSeconds;
      if (this.supervisorBubbleTimer <= 0) {
        this.hideSupervisorBubble();
      }
    }

    if (this.screen === 'playing') {
      this.timeRemaining = Math.max(0, this.timeRemaining - dtSeconds);
      this.updateHud();
      if (this.timeRemaining <= 0) {
        this.submitGalley();
      }
    } else if (this.screen === 'printing') {
      this.printingCountdown -= dtSeconds;
      if (this.printingCountdown <= 0) {
        this.finishPrinting();
      }
    }
  }

  pause(): void {
    this.paused = true;
  }

  resume(): void {
    this.paused = false;
  }

  getStateSnapshot(): GameStateSnapshot {
    const lives = Math.max(0, Math.ceil((100 - this.stress) / 25));
    return {
      screen: this.screen,
      score: this.totalScore,
      bestScore: this.bestScore,
      lives,
      stress: Math.round(this.stress),
      editionIndex: this.editionIndex,
      totalEditions: GALLEY_EDITIONS.length,
      errorsCaught: this.errorsCaught,
      errorsTotal: this.errorsTotal,
      timeRemaining: Math.round(this.timeRemaining * 10) / 10,
      falsePositives: this.falsePositives,
      streak: this.streak,
      muted: this.sound.isMuted(),
      player: {
        x: Math.round(this.pointerPos.x),
        y: Math.round(this.pointerPos.y),
      },
    };
  }
}
