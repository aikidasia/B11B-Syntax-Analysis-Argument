import { deskBus } from '../events';
import { buildShiftDeck } from '../scenarios';
import {
  isMuted,
  playPublishFeedback,
  playShiftComplete,
  playTypewriterClick,
  toggleMute,
  unlockAndStartBgm,
} from '../audio';
import type {
  ConnotationLevel,
  GameStateSnapshot,
  HeadlineScenario,
  PublishResult,
  ScreenMode,
  ToneCategory,
} from '../types';

const TOTAL_ROUNDS = 8;
const STARTING_TRUST = 100;
const STARTING_CIRCULATION = 50000;

const LEVEL_META: Record<
  ConnotationLevel,
  { label: string; color: string; mood: string; cssClass: string }
> = {
  [-2]: { label: '-2 • ICY CRITICAL', color: '#38bdf8', mood: 'Sharp & Critical', cssClass: 'lvl-neg2' },
  [-1]: { label: '-1 • COOL SKEPTICAL', color: '#7dd3fc', mood: 'Skeptical Edge', cssClass: 'lvl-neg1' },
  [0]: { label: '0 • BALANCED NEUTRAL', color: '#e2e8f0', mood: 'Just the Facts', cssClass: 'lvl-0' },
  [1]: { label: '+1 • WARM FAVORABLE', color: '#fbbf24', mood: 'Warm & Upbeat', cssClass: 'lvl-pos1' },
  [2]: { label: '+2 • GLOWING PRAISE', color: '#fb923c', mood: 'Glowing Praise', cssClass: 'lvl-pos2' },
};

export class DeskUI {
  private screen: ScreenMode = 'title';
  private deck: HeadlineScenario[] = [];
  private roundIndex = 0;
  private selectedIndex = 2;
  private roundResolved = false;
  private shiftOutcome: 'none' | 'complete' | 'failed' = 'none';

  private trust = STARTING_TRUST;
  private circulation = STARTING_CIRCULATION;
  private score = 0;
  private streak = 0;
  private bestStreak = 0;
  private hits = 0;
  private draggingSlider = false;
  private paused = false;

  // Gamepad polling state
  private gpPrevLeft = false;
  private gpPrevRight = false;
  private gpPrevA = false;

  // DOM references
  private hudBar!: HTMLElement;
  private deskStage!: HTMLElement;
  private titleModal!: HTMLElement;
  private summaryModal!: HTMLElement;

  private hudRound!: HTMLElement;
  private hudTrust!: HTMLElement;
  private hudTrustBar!: HTMLElement;
  private hudCirc!: HTMLElement;
  private hudScore!: HTMLElement;
  private btnMute!: HTMLButtonElement;

  private avatarMood!: HTMLElement;
  private briefBadge!: HTMLElement;
  private briefPub!: HTMLElement;
  private briefGoal!: HTMLElement;
  private coreFact!: HTMLElement;

  private proofEdition!: HTMLElement;
  private proofHeadline!: HTMLElement;
  private proofNuance!: HTMLElement;

  private thermoReadout!: HTMLElement;
  private sliderZone!: HTMLElement;
  private targetBracket!: HTMLElement;
  private sliderThumb!: HTMLElement;
  private wordStopsEl!: HTMLElement;
  private feedbackBanner!: HTMLElement;
  private controlHint!: HTMLElement;
  private btnPublish!: HTMLButtonElement;

  private btnStart!: HTMLButtonElement;
  private btnReplay!: HTMLButtonElement;
  private summaryKicker!: HTMLElement;
  private summaryGrade!: HTMLElement;
  private summaryTitle!: HTMLElement;
  private summarySubtitle!: HTMLElement;
  private sumTrust!: HTMLElement;
  private sumCirc!: HTMLElement;
  private sumAcc!: HTMLElement;
  private sumScore!: HTMLElement;

  constructor() {
    this.cacheDom();
    this.bindEvents();
    this.updateDevicePrompt();
    this.syncMuteIcon();
  }

  private cacheDom(): void {
    const get = <T extends HTMLElement>(id: string): T => {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing DOM element #${id}`);
      return el as T;
    };

    this.hudBar = get('hud-bar');
    this.deskStage = get('desk-stage');
    this.titleModal = get('title-modal');
    this.summaryModal = get('summary-modal');

    this.hudRound = get('hud-round');
    this.hudTrust = get('hud-trust');
    this.hudTrustBar = get('hud-trust-bar');
    this.hudCirc = get('hud-circ');
    this.hudScore = get('hud-score');
    this.btnMute = get<HTMLButtonElement>('btn-mute');

    this.avatarMood = get('avatar-mood');
    this.briefBadge = get('brief-badge');
    this.briefPub = get('brief-pub');
    this.briefGoal = get('brief-goal');
    this.coreFact = get('core-fact');

    this.proofEdition = get('proof-edition');
    this.proofHeadline = get('proof-headline');
    this.proofNuance = get('proof-nuance');

    this.thermoReadout = get('thermo-readout');
    this.sliderZone = get('slider-zone');
    this.targetBracket = get('target-bracket');
    this.sliderThumb = get('slider-thumb');
    this.wordStopsEl = get('word-stops');
    this.feedbackBanner = get('feedback-banner');
    this.controlHint = get('control-hint');
    this.btnPublish = get<HTMLButtonElement>('btn-publish');

    this.btnStart = get<HTMLButtonElement>('btn-start');
    this.btnReplay = get<HTMLButtonElement>('btn-replay');
    this.summaryKicker = get('summary-kicker');
    this.summaryGrade = get('summary-grade');
    this.summaryTitle = get('summary-title');
    this.summarySubtitle = get('summary-subtitle');
    this.sumTrust = get('sum-trust');
    this.sumCirc = get('sum-circ');
    this.sumAcc = get('sum-acc');
    this.sumScore = get('sum-score');
  }

  private updateDevicePrompt(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    this.controlHint.textContent = isCoarse
      ? 'Drag spectrum bar or tap any word stop'
      : 'Drag slider or ← / → keys • Enter to Publish';
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      unlockAndStartBgm();
      playTypewriterClick(1);
      this.startShift();
    });

    this.btnReplay.addEventListener('click', () => {
      unlockAndStartBgm();
      playTypewriterClick(1);
      this.startShift();
    });

    this.btnMute.addEventListener('click', () => {
      unlockAndStartBgm();
      toggleMute();
      this.syncMuteIcon();
    });

    this.btnPublish.addEventListener('click', () => {
      unlockAndStartBgm();
      if (this.screen !== 'playing') return;
      if (this.roundResolved) {
        this.nextRound();
      } else {
        this.publish();
      }
    });

    // Tactile Pointer Drag & Tap on Spectrum Slider
    const updateFromClientX = (clientX: number) => {
      if (this.screen !== 'playing' || this.roundResolved) return;
      const rect = this.sliderZone.getBoundingClientRect();
      const pad = 14;
      const usableW = Math.max(1, rect.width - pad * 2);
      const ratio = Math.max(0, Math.min(1, (clientX - (rect.left + pad)) / usableW));
      const idx = Math.round(ratio * 4);
      this.selectIndex(idx);
    };

    this.sliderZone.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing' || this.roundResolved) return;
      unlockAndStartBgm();
      this.draggingSlider = true;
      this.sliderZone.setPointerCapture?.(e.pointerId);
      updateFromClientX(e.clientX);
    });

    this.sliderZone.addEventListener('pointermove', (e) => {
      if (!this.draggingSlider) return;
      updateFromClientX(e.clientX);
    });

    const endDrag = () => {
      this.draggingSlider = false;
    };
    this.sliderZone.addEventListener('pointerup', endDrag);
    this.sliderZone.addEventListener('pointercancel', endDrag);

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      if (this.paused) return;
      if (e.key === 'm' || e.key === 'M') {
        toggleMute();
        this.syncMuteIcon();
        return;
      }

      if (this.screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          unlockAndStartBgm();
          this.startShift();
        }
        return;
      }

      if (this.screen === 'gameover') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          unlockAndStartBgm();
          this.startShift();
        }
        return;
      }

      // Playing screen
      if (!this.roundResolved) {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          e.preventDefault();
          unlockAndStartBgm();
          this.selectIndex(Math.max(0, this.selectedIndex - 1));
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          e.preventDefault();
          unlockAndStartBgm();
          this.selectIndex(Math.min(4, this.selectedIndex + 1));
        } else if (e.key >= '1' && e.key <= '5') {
          e.preventDefault();
          unlockAndStartBgm();
          this.selectIndex(Number(e.key) - 1);
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          unlockAndStartBgm();
          this.publish();
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.nextRound();
      }
    });
  }

  public pollGamepad(): void {
    if (this.paused || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const gp = pads && (pads[0] || pads[1]);
    if (!gp) return;

    const axisX = gp.axes[0] ?? 0;
    const left = (gp.buttons[14]?.pressed ?? false) || axisX < -0.55;
    const right = (gp.buttons[15]?.pressed ?? false) || axisX > 0.55;
    const btnA = gp.buttons[0]?.pressed ?? false;

    if (this.screen === 'playing' && !this.roundResolved) {
      if (left && !this.gpPrevLeft) this.selectIndex(Math.max(0, this.selectedIndex - 1));
      if (right && !this.gpPrevRight) this.selectIndex(Math.min(4, this.selectedIndex + 1));
    }

    if (btnA && !this.gpPrevA) {
      unlockAndStartBgm();
      if (this.screen === 'title' || this.screen === 'gameover') {
        this.startShift();
      } else if (this.roundResolved) {
        this.nextRound();
      } else {
        this.publish();
      }
    }

    this.gpPrevLeft = left;
    this.gpPrevRight = right;
    this.gpPrevA = btnA;
  }

  private syncMuteIcon(): void {
    const muted = isMuted();
    this.btnMute.textContent = muted ? '🔇' : '🔊';
  }

  public startShift(): void {
    this.deck = buildShiftDeck(TOTAL_ROUNDS);
    this.roundIndex = 0;
    this.trust = STARTING_TRUST;
    this.circulation = STARTING_CIRCULATION;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.hits = 0;
    this.shiftOutcome = 'none';
    this.roundResolved = false;

    this.screen = 'playing';
    this.titleModal.classList.add('hidden');
    this.summaryModal.classList.add('hidden');
    this.hudBar.classList.remove('hidden');
    this.deskStage.classList.remove('hidden');

    deskBus.emit('screen:change', 'playing');
    this.loadCurrentRound();
  }

  private get currentScenario(): HeadlineScenario | null {
    return this.deck[this.roundIndex] ?? null;
  }

  private loadCurrentRound(): void {
    const sc = this.currentScenario;
    if (!sc) return;

    this.roundResolved = false;
    this.feedbackBanner.classList.add('hidden');
    this.btnPublish.textContent = 'Publish Headline';
    this.btnPublish.classList.remove('next-mode');

    // Start slider on a non-target stop so the player must actively calibrate
    if (sc.briefType === 'positive') {
      this.selectedIndex = 1; // -1 (cool)
    } else if (sc.briefType === 'negative') {
      this.selectedIndex = 3; // +1 (warm)
    } else {
      this.selectedIndex = this.roundIndex % 2 === 0 ? 0 : 4; // -2 or +2
    }

    // Populate brief & fact
    const toneLabel =
      sc.briefType === 'positive'
        ? 'Positive Tone'
        : sc.briefType === 'negative'
          ? 'Negative Tone'
          : 'Neutral Tone';
    this.briefBadge.textContent = `${sc.briefTitle} • ${toneLabel}`;
    this.briefBadge.className = `brief-badge tone-${sc.briefType}`;
    this.briefPub.textContent = sc.publication;
    this.briefGoal.textContent = sc.briefDescription;
    this.coreFact.textContent = sc.coreFact;
    this.proofEdition.textContent = `Edition #${this.roundIndex + 1}`;

    // Position Target Zone bracket over the connotation spectrum
    this.targetBracket.className = `target-zone-bracket tone-${sc.briefType}`;
    if (sc.briefType === 'negative') {
      this.targetBracket.style.left = '2%';
      this.targetBracket.style.width = '34%';
      this.targetBracket.textContent = 'Target: Critical (-2 to -1)';
    } else if (sc.briefType === 'neutral') {
      this.targetBracket.style.left = '39%';
      this.targetBracket.style.width = '22%';
      this.targetBracket.textContent = 'Target: Neutral (0)';
    } else {
      this.targetBracket.style.left = '64%';
      this.targetBracket.style.width = '34%';
      this.targetBracket.textContent = 'Target: Flattering (+1 to +2)';
    }

    // Build 5 interactive word-stop buttons
    this.wordStopsEl.innerHTML = '';
    sc.words.forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'word-stop-btn';
      btn.dataset.index = String(idx);
      const sign = choice.level > 0 ? `+${choice.level}` : String(choice.level);
      btn.innerHTML = `<span class="word-stop-num">${sign}</span><span>${choice.word}</span>`;
      btn.addEventListener('click', () => {
        if (this.roundResolved) return;
        unlockAndStartBgm();
        this.selectIndex(idx);
      });
      this.wordStopsEl.appendChild(btn);
    });

    const initialLevel = sc.words[this.selectedIndex].level;
    this.renderSelection(false);
    this.updateHud();
    deskBus.emit('round:start', this.roundIndex, initialLevel);
  }

  public selectIndex(index: number): void {
    const clamped = Math.max(0, Math.min(4, index));
    if (clamped === this.selectedIndex || this.roundResolved) return;
    this.selectedIndex = clamped;

    const sc = this.currentScenario;
    if (!sc) return;
    const choice = sc.words[this.selectedIndex];
    playTypewriterClick(choice.level);
    this.renderSelection(true);
    deskBus.emit('slider:change', choice.level, this.selectedIndex);
  }

  private renderSelection(animatePop: boolean): void {
    const sc = this.currentScenario;
    if (!sc) return;

    const choice = sc.words[this.selectedIndex];
    const meta = LEVEL_META[choice.level];

    // Move slider thumb (0..4 -> 2%..98%)
    const pct = (this.selectedIndex / 4) * 100;
    this.sliderThumb.style.left = `${pct}%`;
    this.sliderThumb.style.borderColor = meta.color;
    this.sliderZone.setAttribute('aria-valuenow', String(choice.level));

    this.thermoReadout.textContent = meta.label;
    this.thermoReadout.style.color = meta.color;
    this.thermoReadout.style.borderColor = meta.color;
    this.avatarMood.textContent = meta.mood;

    // Update live headline proof
    const wordSpan = document.createElement('span');
    wordSpan.className = `headline-word ${meta.cssClass}${animatePop ? ' pop' : ''}`;
    wordSpan.textContent = choice.word;

    this.proofHeadline.innerHTML = '';
    this.proofHeadline.append(
      document.createTextNode(`${sc.headlineBefore} `),
      wordSpan,
      document.createTextNode(` ${sc.headlineAfter}`)
    );

    if (animatePop) {
      window.setTimeout(() => wordSpan.classList.remove('pop'), 150);
    }

    this.proofNuance.textContent = `Nuance: ${choice.nuance}`;

    // Highlight active word stop button
    const buttons = this.wordStopsEl.querySelectorAll<HTMLButtonElement>('.word-stop-btn');
    buttons.forEach((btn, idx) => {
      btn.classList.toggle('active', idx === this.selectedIndex);
    });
  }

  private evaluateChoice(level: ConnotationLevel, target: ToneCategory): { hit: boolean; exactPeak: boolean } {
    if (target === 'positive') {
      return { hit: level >= 1, exactPeak: level === 2 };
    }
    if (target === 'negative') {
      return { hit: level <= -1, exactPeak: level === -2 };
    }
    return { hit: level === 0, exactPeak: level === 0 };
  }

  public publish(): void {
    if (this.screen !== 'playing' || this.roundResolved) return;
    const sc = this.currentScenario;
    if (!sc) return;

    this.roundResolved = true;
    const choice = sc.words[this.selectedIndex];
    const { hit, exactPeak } = this.evaluateChoice(choice.level, sc.briefType);

    let trustDelta = 0;
    let circDelta = 0;
    let scoreDelta = 0;
    let explanation = '';

    if (hit) {
      this.hits += 1;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      trustDelta = Math.min(100 - this.trust, 5);
      circDelta = (exactPeak ? 8500 : 6000) + (this.streak - 1) * 1000;
      scoreDelta = (exactPeak ? 150 : 110) + (this.streak - 1) * 25;

      this.trust = Math.min(100, this.trust + 5);
      this.circulation += circDelta;
      this.score += scoreDelta;

      explanation = exactPeak
        ? `Spot-on! "${choice.word}" hits the ideal ${sc.briefType} connotation for a ${sc.briefTitle} (+${circDelta.toLocaleString()} readers).`
        : `Nice fit! "${choice.word}" matches the ${sc.briefTitle} tone while preserving the core fact (+${circDelta.toLocaleString()} readers).`;
      this.avatarMood.textContent = exactPeak ? 'Front-page gold!' : 'Solid calibration!';
    } else {
      this.streak = 0;
      trustDelta = -25;
      circDelta = -9000;
      scoreDelta = 0;

      this.trust = Math.max(0, this.trust - 25);
      this.circulation = Math.max(5000, this.circulation - 9000);

      const suggested =
        sc.briefType === 'positive'
          ? `"${sc.words[3].word}" or "${sc.words[4].word}"`
          : sc.briefType === 'negative'
            ? `"${sc.words[0].word}" or "${sc.words[1].word}"`
            : `"${sc.words[2].word}"`;

      const actualTone =
        choice.level > 0 ? 'positive' : choice.level < 0 ? 'negative' : 'neutral';

      explanation = `Tone mismatch! "${choice.word}" feels ${actualTone}, which clashes with a ${sc.briefTitle}. Try ${suggested}. (-25% Trust)`;
      this.avatarMood.textContent = 'Reader backlash!';
    }

    const result: PublishResult = {
      hit,
      exactPeak,
      chosenWord: choice,
      targetTone: sc.briefType,
      trustDelta,
      circDelta,
      scoreDelta,
      explanation,
    };

    playPublishFeedback(hit);
    deskBus.emit('headline:publish', result);

    const stampText = hit ? (exactPeak ? 'PERFECT!' : 'PUBLISHED') : 'BACKLASH!';
    this.feedbackBanner.innerHTML = `<span class="stamp-pill">${stampText}</span><span>${explanation}</span>`;
    this.feedbackBanner.className = `feedback-banner ${hit ? 'hit' : 'miss'}`;
    this.updateHud();

    const shiftEnded = this.trust <= 0 || this.roundIndex >= this.deck.length - 1;
    this.btnPublish.textContent = shiftEnded ? 'View Shift Report →' : 'Next Brief →';
    this.btnPublish.classList.add('next-mode');
  }

  public nextRound(): void {
    if (this.screen !== 'playing' || !this.roundResolved) return;

    if (this.trust <= 0) {
      this.finishShift('failed');
      return;
    }

    if (this.roundIndex >= this.deck.length - 1) {
      this.finishShift('complete');
      return;
    }

    this.roundIndex += 1;
    playTypewriterClick(0);
    this.loadCurrentRound();
  }

  private finishShift(outcome: 'complete' | 'failed'): void {
    this.screen = 'gameover';
    this.shiftOutcome = outcome;

    this.deskStage.classList.add('hidden');
    this.summaryModal.classList.remove('hidden');

    const accuracy = this.hits / Math.max(1, this.roundIndex + 1);
    let grade = 'C';
    if (outcome === 'failed') {
      grade = 'F';
    } else if (accuracy >= 0.9 && this.trust >= 85) {
      grade = 'S';
    } else if (accuracy >= 0.75) {
      grade = 'A';
    } else if (accuracy >= 0.5) {
      grade = 'B';
    }

    this.summaryKicker.textContent =
      outcome === 'complete' ? 'Editorial Shift Complete' : 'Public Trust Collapsed';
    this.summaryGrade.textContent = grade;
    this.summaryTitle.textContent =
      outcome === 'complete' ? 'Edition Sent to Press!' : 'Presses Halted!';
    this.summarySubtitle.textContent =
      outcome === 'complete'
        ? 'Your connotation calibration kept readers engaged and every brief on target.'
        : 'Too many tone mismatches eroded public trust. Recalibrate your connotation meter and try another shift!';

    this.sumTrust.textContent = `${this.trust}%`;
    this.sumCirc.textContent = this.circulation.toLocaleString();
    this.sumAcc.textContent = `${this.hits} / ${this.roundIndex + 1}`;
    this.sumScore.textContent = this.score.toLocaleString();

    if (outcome === 'complete') {
      playShiftComplete();
    }

    deskBus.emit('shift:end', outcome);
    deskBus.emit('screen:change', 'gameover');
  }

  private updateHud(): void {
    this.hudRound.textContent = `${Math.min(this.roundIndex + 1, TOTAL_ROUNDS)} / ${TOTAL_ROUNDS}`;
    this.hudTrust.textContent = `${this.trust}%`;
    this.hudTrustBar.style.width = `${this.trust}%`;
    this.hudTrustBar.style.backgroundColor =
      this.trust >= 70 ? '#10b981' : this.trust >= 40 ? '#f59e0b' : '#ef4444';
    this.hudCirc.textContent = this.circulation.toLocaleString();
    this.hudScore.textContent = this.score.toLocaleString();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public getSnapshot(): GameStateSnapshot {
    const sc = this.currentScenario;
    const choice = sc ? sc.words[this.selectedIndex] : null;
    return {
      screen: this.screen,
      score: this.score,
      lives: Math.ceil(this.trust / 25),
      trust: this.trust,
      circulation: this.circulation,
      round: this.roundIndex + 1,
      totalRounds: TOTAL_ROUNDS,
      streak: this.streak,
      bestStreak: this.bestStreak,
      hits: this.hits,
      selectedIndex: this.selectedIndex,
      selectedLevel: choice ? choice.level : 0,
      roundResolved: this.roundResolved,
      shiftOutcome: this.shiftOutcome,
      player: {
        selectedWord: choice ? choice.word : '',
        targetTone: sc ? sc.briefType : null,
        muted: isMuted(),
      },
    };
  }
}
