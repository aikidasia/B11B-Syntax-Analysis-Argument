import EventEmitter from 'eventemitter3';
import {
  CATEGORY_META,
  CategoryScore,
  GameScreen,
  LogicCategory,
  PuzzleRound,
  TransitionOption,
} from '../types';

export interface HudEvents {
  'start-shift': () => void;
  'select-option': (index: number) => void;
  'clear-roadblock-click': () => void;
  'toggle-mute': () => void;
}

const ALL_CATEGORIES: LogicCategory[] = [
  'addition',
  'contrast',
  'cause_effect',
  'example',
  'concession',
];

export class HudController {
  public readonly bus = new EventEmitter<HudEvents>();

  private readonly topHud = document.getElementById('top-hud')!;
  private readonly sentencePanel = document.getElementById('sentence-panel')!;
  private readonly bridgeDeck = document.getElementById('bridge-deck')!;
  private readonly titleModal = document.getElementById('title-modal')!;
  private readonly summaryModal = document.getElementById('summary-modal')!;

  private readonly hudRound = document.getElementById('hud-round')!;
  private readonly hudScore = document.getElementById('hud-score')!;
  private readonly hudStreak = document.getElementById('hud-streak')!;
  private readonly hudStreakPill = document.getElementById('hud-streak-pill')!;
  private readonly hudBest = document.getElementById('hud-best')!;

  private readonly topicTag = document.getElementById('topic-tag')!;
  private readonly p1Text = document.getElementById('p1-text')!;
  private readonly p2Text = document.getElementById('p2-text')!;
  private readonly bridgeSlotPill = document.getElementById('bridge-slot-pill')!;

  private readonly feedbackToast = document.getElementById('feedback-toast')!;
  private readonly roadblockAlert = document.getElementById('roadblock-alert')!;
  private readonly roadblockActionHint = document.getElementById('roadblock-action-hint')!;
  private readonly titleControlsHint = document.getElementById('title-controls-hint')!;

  private readonly btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private readonly btnReplay = document.getElementById('btn-replay') as HTMLButtonElement;
  private readonly btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private readonly iconSoundOn = document.getElementById('icon-sound-on')!;
  private readonly iconSoundOff = document.getElementById('icon-sound-off')!;

  private readonly sumScore = document.getElementById('sum-score')!;
  private readonly sumAccuracy = document.getElementById('sum-accuracy')!;
  private readonly sumStreak = document.getElementById('sum-streak')!;
  private readonly sumRoadblocks = document.getElementById('sum-roadblocks')!;
  private readonly sumHeadline = document.getElementById('summary-headline')!;
  private readonly sumMastery = document.getElementById('summary-mastery')!;

  private optionButtons: HTMLButtonElement[] = [];
  private toastTimeout: number | null = null;
  private currentScreen: GameScreen = 'title';
  private gamepadPrevButtons: boolean[] = [];

  constructor() {
    this.setupDeviceCopy();
    this.bindEvents();
  }

  private setupDeviceCopy(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarse) {
      this.titleControlsHint.innerHTML =
        'Tap a color-coded bridge sign to connect the highway. Tap any roadblock on the lanes to clear it.';
      this.roadblockActionHint.textContent = 'Tap to Clear';
    } else {
      this.titleControlsHint.innerHTML =
        'Click a bridge sign (or press <strong>1–4</strong>) to connect the highway. Click roadblocks on the lanes (or press <strong>Space</strong>) to clear them.';
      this.roadblockActionHint.textContent = 'Click or Press Space';
    }
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => this.bus.emit('start-shift'));
    this.btnReplay.addEventListener('click', () => this.bus.emit('start-shift'));
    this.btnMute.addEventListener('click', () => this.bus.emit('toggle-mute'));
    this.roadblockAlert.addEventListener('click', () => this.bus.emit('clear-roadblock-click'));

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.code === 'KeyM') {
        this.bus.emit('toggle-mute');
        return;
      }
      if (this.currentScreen === 'title' || this.currentScreen === 'gameover') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          this.bus.emit('start-shift');
        }
        return;
      }
      if (this.currentScreen === 'playing') {
        if (e.key >= '1' && e.key <= '4') {
          const idx = Number(e.key) - 1;
          this.bus.emit('select-option', idx);
        } else if (e.code === 'Space') {
          e.preventDefault();
          this.bus.emit('clear-roadblock-click');
        }
      }
    });
  }

  public pollGamepad(): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    const pressed = (idx: number): boolean => {
      const cur = Boolean(pad.buttons[idx]?.pressed);
      const prev = Boolean(this.gamepadPrevButtons[idx]);
      return cur && !prev;
    };

    if (this.currentScreen === 'title' || this.currentScreen === 'gameover') {
      if (pressed(0) || pressed(9)) {
        this.bus.emit('start-shift');
      }
    } else if (this.currentScreen === 'playing') {
      // Standard ABXY / face buttons map to options 1-4; LB/RB clears roadblock
      if (pressed(0)) this.bus.emit('select-option', 0);
      else if (pressed(1)) this.bus.emit('select-option', 1);
      else if (pressed(2)) this.bus.emit('select-option', 2);
      else if (pressed(3)) this.bus.emit('select-option', 3);
      else if (pressed(4) || pressed(5)) this.bus.emit('clear-roadblock-click');
    }

    this.gamepadPrevButtons = pad.buttons.map((b) => Boolean(b?.pressed));
  }

  public setScreen(screen: GameScreen): void {
    this.currentScreen = screen;
    this.titleModal.classList.toggle('hidden', screen !== 'title');
    this.summaryModal.classList.toggle('hidden', screen !== 'gameover');

    const playing = screen === 'playing';
    this.topHud.classList.toggle('hidden', !playing);
    this.sentencePanel.classList.toggle('hidden', !playing);
    this.bridgeDeck.classList.toggle('hidden', !playing);
    if (!playing) {
      this.roadblockAlert.classList.add('hidden');
      this.hideFeedback();
    }
  }

  public setMutedIcon(muted: boolean): void {
    this.iconSoundOn.classList.toggle('hidden', muted);
    this.iconSoundOff.classList.toggle('hidden', !muted);
  }

  public updateStats(
    roundNum: number,
    totalRounds: number,
    score: number,
    streak: number,
    bestScore: number,
  ): void {
    this.hudRound.textContent = `${roundNum} / ${totalRounds}`;
    this.hudScore.textContent = String(score);
    this.hudStreak.textContent = `${streak}x`;
    this.hudStreakPill.classList.toggle('streak-hot', streak >= 2);
    this.hudBest.textContent = String(Math.max(bestScore, score));
  }

  public renderRound(round: PuzzleRound, shuffledOptions: TransitionOption[]): void {
    this.topicTag.textContent = round.topic;
    this.p1Text.textContent = round.p1Closing;
    this.p2Text.textContent = round.p2Opening;

    this.bridgeSlotPill.textContent = '[ Select Bridge ]';
    this.bridgeSlotPill.className = 'bridge-slot-pill';
    this.bridgeSlotPill.style.background = '';
    this.bridgeSlotPill.style.borderColor = '';

    this.bridgeDeck.innerHTML = '';
    this.optionButtons = [];

    shuffledOptions.forEach((opt, idx) => {
      const meta = CATEGORY_META[opt.category];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bridge-btn';
      btn.style.setProperty('--cat-color', meta.colorHex);
      btn.dataset.index = String(idx);

      btn.innerHTML = `
        <div class="bridge-btn-head">
          <span class="cat-badge">${meta.symbol} ${meta.shortLabel}</span>
          <span class="key-hint">${idx + 1}</span>
        </div>
        <div class="bridge-phrase">${opt.text}</div>
      `;

      btn.addEventListener('click', () => {
        this.bus.emit('select-option', idx);
      });

      this.bridgeDeck.appendChild(btn);
      this.optionButtons.push(btn);
    });
  }

  public markOptionResult(index: number, option: TransitionOption, lockAll: boolean): void {
    const meta = CATEGORY_META[option.category];
    const btn = this.optionButtons[index];

    if (option.isCorrect) {
      if (btn) btn.classList.add('selected-correct');
      this.bridgeSlotPill.textContent = option.text;
      this.bridgeSlotPill.className = 'bridge-slot-pill filled';
      this.bridgeSlotPill.style.background = meta.colorHex;
      this.bridgeSlotPill.style.borderColor = meta.colorHex;
      if (lockAll) {
        this.optionButtons.forEach((b) => {
          b.disabled = true;
        });
      }
    } else {
      if (btn) {
        btn.classList.add('selected-wrong');
        btn.disabled = true;
      }
      this.bridgeSlotPill.textContent = `↺ ${option.text}`;
      this.bridgeSlotPill.className = 'bridge-slot-pill wrong';
      this.bridgeSlotPill.style.background = '';
      this.bridgeSlotPill.style.borderColor = '';
    }
  }

  public showFeedback(message: string, tone: 'correct' | 'wrong' | 'hazard', durationMs = 2600): void {
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }
    this.feedbackToast.textContent = message;
    this.feedbackToast.className = `visible ${tone}`;
    this.toastTimeout = window.setTimeout(() => {
      this.hideFeedback();
    }, durationMs);
  }

  public hideFeedback(): void {
    this.feedbackToast.className = '';
  }

  public setRoadblockAlert(visible: boolean, exampleText?: string): void {
    this.roadblockAlert.classList.toggle('hidden', !visible);
    if (visible && exampleText) {
      this.showFeedback(exampleText, 'hazard', 3200);
    }
  }

  public renderSummary(
    score: number,
    accuracyPct: number,
    bestStreak: number,
    roadblocksCleared: number,
    categoryStats: Record<LogicCategory, CategoryScore>,
  ): void {
    this.sumScore.textContent = String(score);
    this.sumAccuracy.textContent = `${accuracyPct}%`;
    this.sumStreak.textContent = `${bestStreak}x`;
    this.sumRoadblocks.textContent = String(roadblocksCleared);

    if (accuracyPct >= 90) {
      this.sumHeadline.textContent = 'Master Discourse Engineer!';
    } else if (accuracyPct >= 75) {
      this.sumHeadline.textContent = 'Highway Flowing Smoothly!';
    } else {
      this.sumHeadline.textContent = 'Shift Complete — Keep Building!';
    }

    this.sumMastery.innerHTML = '';
    for (const cat of ALL_CATEGORIES) {
      const meta = CATEGORY_META[cat];
      const st = categoryStats[cat];
      const pct = st.attempts > 0 ? Math.round((st.correct / st.attempts) * 100) : 100;
      const item = document.createElement('div');
      item.className = 'mastery-item';
      item.style.borderColor = meta.colorHex;
      item.style.background = meta.lightBg;
      item.innerHTML = `
        <div style="color:${meta.colorHex}">${meta.symbol} ${meta.shortLabel}</div>
        <div class="m-score" style="color:#142033">${pct}%</div>
      `;
      this.sumMastery.appendChild(item);
    }
  }
}
