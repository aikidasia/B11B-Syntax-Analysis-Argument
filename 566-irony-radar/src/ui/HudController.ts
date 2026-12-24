import type { StageScene } from '../game/StageScene';
import type { GameStateSnapshot, IronyType } from '../types';

export class HudController {
  private scene: StageScene;
  private isTouch = false;
  private lastSceneId: string | null = null;
  private lastScreen: string | null = null;
  private rafId = 0;
  private prevGamepadButtons: boolean[] = [];

  // Cached DOM references
  private titleScreen = document.getElementById('title-screen') as HTMLElement;
  private startBtn = document.getElementById('btn-start') as HTMLButtonElement;
  private titleBestEl = document.getElementById('title-best') as HTMLElement;

  private hudRoot = document.getElementById('hud-root') as HTMLElement;
  private sceneCounterEl = document.getElementById('hud-scene-counter') as HTMLElement;
  private starsEl = document.getElementById('hud-stars') as HTMLElement;
  private timerFillEl = document.getElementById('hud-timer-fill') as HTMLElement;
  private timerTextEl = document.getElementById('hud-timer-text') as HTMLElement;
  private scoreEl = document.getElementById('hud-score') as HTMLElement;
  private streakEl = document.getElementById('hud-streak') as HTMLElement;
  private muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;

  private sceneCard = document.getElementById('scene-card') as HTMLElement;
  private cueTagEl = document.getElementById('card-cue-tag') as HTMLElement;
  private scanBtn = document.getElementById('btn-scan') as HTMLButtonElement;
  private sceneTextEl = document.getElementById('card-scene-text') as HTMLElement;
  private radarOverlay = document.getElementById('radar-overlay') as HTMLElement;
  private expectationEl = document.getElementById('radar-expectation') as HTMLElement;
  private realityEl = document.getElementById('radar-reality') as HTMLElement;
  private spotlightCueEl = document.getElementById('spotlight-cue') as HTMLElement;

  private feedbackToast = document.getElementById('feedback-toast') as HTMLElement;
  private feedbackHeadEl = document.getElementById('feedback-headline') as HTMLElement;
  private feedbackEffectEl = document.getElementById('feedback-effect') as HTMLElement;

  private gateButtons: Record<IronyType, HTMLButtonElement> = {
    verbal: document.getElementById('btn-gate-verbal') as HTMLButtonElement,
    situational: document.getElementById('btn-gate-situational') as HTMLButtonElement,
    dramatic: document.getElementById('btn-gate-dramatic') as HTMLButtonElement,
  };
  private spotlightBtn = document.getElementById('btn-spotlight') as HTMLButtonElement;
  private spotlightFillEl = document.getElementById('spotlight-charge-fill') as HTMLElement;
  private spotlightLabelEl = document.getElementById('spotlight-label') as HTMLElement;

  private gameoverScreen = document.getElementById('gameover-screen') as HTMLElement;
  private goTitleEl = document.getElementById('go-title') as HTMLElement;
  private goSubtitleEl = document.getElementById('go-subtitle') as HTMLElement;
  private goScoreEl = document.getElementById('go-score') as HTMLElement;
  private goBestEl = document.getElementById('go-best') as HTMLElement;
  private goStreakEl = document.getElementById('go-streak') as HTMLElement;
  private goBreakdownEl = document.getElementById('go-breakdown') as HTMLElement;
  private restartBtn = document.getElementById('btn-restart') as HTMLButtonElement;

  constructor(scene: StageScene) {
    this.scene = scene;
    this.isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.bindEvents();
    this.startTimerSyncLoop();
  }

  private bindEvents(): void {
    // Enable Start once Phaser scene is ready
    this.startBtn.disabled = false;

    this.startBtn.addEventListener('click', () => {
      this.scene.startNewShow();
    });

    this.restartBtn.addEventListener('click', () => {
      this.scene.startNewShow();
    });

    this.scanBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.scene.toggleRadar();
    });

    this.sceneCard.addEventListener('click', () => {
      this.scene.toggleRadar();
    });

    this.gateButtons.verbal.addEventListener('click', () => this.scene.classify('verbal'));
    this.gateButtons.situational.addEventListener('click', () => this.scene.classify('situational'));
    this.gateButtons.dramatic.addEventListener('click', () => this.scene.classify('dramatic'));

    this.spotlightBtn.addEventListener('click', () => this.scene.triggerSpotlight());
    this.muteBtn.addEventListener('click', () => this.scene.toggleMute());

    // Keyboard shortcuts (1/2/3, R/Tab, Space, M, Enter)
    window.addEventListener('keydown', (e) => {
      const snap = this.scene.getSnapshot();
      if (snap.screen === 'title' || snap.screen === 'gameover') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          this.scene.startNewShow();
        }
        return;
      }

      if (e.code === 'Digit1' || e.code === 'Numpad1') {
        e.preventDefault();
        this.scene.classify('verbal');
      } else if (e.code === 'Digit2' || e.code === 'Numpad2') {
        e.preventDefault();
        this.scene.classify('situational');
      } else if (e.code === 'Digit3' || e.code === 'Numpad3') {
        e.preventDefault();
        this.scene.classify('dramatic');
      } else if (e.code === 'KeyR' || e.code === 'Tab') {
        e.preventDefault();
        this.scene.toggleRadar();
      } else if (e.code === 'Space') {
        e.preventDefault();
        this.scene.triggerSpotlight();
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        this.scene.toggleMute();
      }
    });

    this.scene.bus.on('stateChange', (snap) => this.render(snap));
  }

  private startTimerSyncLoop(): void {
    const tick = () => {
      const snap = this.scene.getSnapshot();
      if (snap.screen === 'playing') {
        this.updateLiveMeters(snap);
      }
      this.pollGamepad(snap);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private pollGamepad(snap: GameStateSnapshot): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads.find((p) => p && p.connected);
    if (!pad) return;

    const pressed = (idx: number): boolean => {
      const now = Boolean(pad.buttons[idx]?.pressed);
      const prev = Boolean(this.prevGamepadButtons[idx]);
      return now && !prev;
    };

    if (snap.screen === 'title' || snap.screen === 'gameover') {
      if (pressed(0) || pressed(9)) {
        this.scene.startNewShow();
      }
    } else if (snap.screen === 'playing') {
      if (pressed(2)) this.scene.classify('verbal'); // X
      else if (pressed(0)) this.scene.classify('situational'); // A
      else if (pressed(1)) this.scene.classify('dramatic'); // B
      else if (pressed(3)) this.scene.toggleRadar(); // Y
      else if (pressed(4) || pressed(5)) this.scene.triggerSpotlight(); // LB/RB
    }

    this.prevGamepadButtons = pad.buttons.map((b) => Boolean(b.pressed));
  }

  private updateLiveMeters(snap: GameStateSnapshot): void {
    const pct = snap.timeLimit > 0 ? Math.max(0, Math.min(100, (snap.timeRemaining / snap.timeLimit) * 100)) : 0;
    this.timerFillEl.style.width = `${pct.toFixed(1)}%`;
    this.timerTextEl.textContent = `${snap.timeRemaining.toFixed(1)}s`;

    const urgent = snap.timeRemaining <= 5 && !snap.spotlightActive;
    this.timerFillEl.classList.toggle('urgent', urgent);
    this.timerFillEl.classList.toggle('spotlight', snap.spotlightActive);
    this.timerTextEl.classList.toggle('urgent', urgent);

    // Spotlight charge bar
    const chargePct = snap.spotlightActive
      ? Math.max(0, (snap.spotlightTimeRemaining / 5.5) * 100)
      : snap.spotlightCharge;
    this.spotlightFillEl.style.width = `${chargePct.toFixed(0)}%`;

    const ready = !snap.spotlightActive && snap.spotlightCharge >= 100;
    this.spotlightBtn.classList.toggle('ready', ready);
    this.spotlightBtn.classList.toggle('active', snap.spotlightActive);
    this.spotlightBtn.disabled = !ready && !snap.spotlightActive;

    if (snap.spotlightActive) {
      this.spotlightLabelEl.textContent = `SPOTLIGHT ${snap.spotlightTimeRemaining.toFixed(1)}s`;
    } else if (ready) {
      this.spotlightLabelEl.textContent = this.isTouch ? 'SPOTLIGHT READY' : 'SPOTLIGHT [SPACE]';
    } else {
      this.spotlightLabelEl.textContent = `CHARGING ${snap.spotlightCharge}%`;
    }
  }

  public render(snap: GameStateSnapshot): void {
    // Screen visibility transitions
    if (snap.screen !== this.lastScreen) {
      this.lastScreen = snap.screen;
      this.titleScreen.classList.toggle('hidden', snap.screen !== 'title');
      this.hudRoot.classList.toggle('hidden', snap.screen !== 'playing');
      this.gameoverScreen.classList.toggle('hidden', snap.screen !== 'gameover');

      if (snap.screen === 'gameover') {
        this.renderGameOver(snap);
      }
    }

    // Best score on title
    if (snap.bestScore > 0) {
      this.titleBestEl.textContent = `BEST CRITIC SCORE: ${snap.bestScore}`;
      this.titleBestEl.classList.remove('hidden');
    } else {
      this.titleBestEl.classList.add('hidden');
    }

    // Mute button icon (crisp SVG)
    this.muteBtn.innerHTML = snap.muted
      ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>'
      : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
    this.muteBtn.setAttribute('aria-label', snap.muted ? 'Unmute audio' : 'Mute audio');

    if (snap.screen !== 'playing') return;

    // Top HUD stats
    this.sceneCounterEl.textContent = `SCENE ${Math.min(snap.sceneIndex + 1, snap.totalScenes)}/${snap.totalScenes}`;
    this.scoreEl.textContent = String(snap.score);
    this.streakEl.textContent = snap.streak > 0 ? `${snap.streak}x STREAK` : '0x STREAK';
    this.streakEl.classList.toggle('hot', snap.streak >= 3);

    // Review stars
    let starsHtml = '';
    for (let i = 0; i < snap.maxLives; i++) {
      starsHtml += `<span class="star ${i < snap.lives ? 'lit' : 'dim'}">★</span>`;
    }
    this.starsEl.innerHTML = starsHtml;

    // Scene card content
    if (snap.currentScene) {
      if (snap.currentScene.id !== this.lastSceneId) {
        this.lastSceneId = snap.currentScene.id;
        this.cueTagEl.textContent = `CUE #${String(snap.sceneIndex + 1).padStart(2, '0')} • ${snap.currentScene.title}`;
        this.sceneTextEl.textContent = snap.currentScene.sceneText;
        this.expectationEl.textContent = snap.currentScene.expectation;
        this.realityEl.textContent = snap.currentScene.reality;
        this.sceneCard.classList.remove('card-enter');
        void this.sceneCard.offsetWidth;
        this.sceneCard.classList.add('card-enter');
      }

      this.radarOverlay.classList.toggle('open', snap.radarOpen);
      this.sceneCard.classList.toggle('radar-active', snap.radarOpen);
      this.sceneCard.classList.toggle('spotlight-active', snap.spotlightActive);
      this.spotlightCueEl.classList.toggle('hidden', !snap.spotlightActive);

      this.scanBtn.textContent = snap.radarOpen
        ? 'RADAR ACTIVE'
        : this.isTouch
          ? 'TAP TO SCAN'
          : 'RADAR SCAN [R]';
      this.scanBtn.classList.toggle('active', snap.radarOpen);
    }

    // Feedback toast
    if (snap.lastFeedback) {
      this.feedbackToast.classList.remove('hidden', 'good', 'bad');
      this.feedbackToast.classList.add(snap.lastFeedback.correct ? 'good' : 'bad');
      this.feedbackHeadEl.textContent = snap.lastFeedback.headline;
      this.feedbackEffectEl.textContent = snap.lastFeedback.effect;
    } else {
      this.feedbackToast.classList.add('hidden');
    }

    this.updateLiveMeters(snap);
  }

  private renderGameOver(snap: GameStateSnapshot): void {
    this.goTitleEl.textContent = snap.victory ? 'STANDING OVATION!' : 'CURTAIN CALL!';
    this.goTitleEl.classList.toggle('victory', snap.victory);
    this.goSubtitleEl.textContent = snap.victory
      ? 'All 12 narrative expectation gaps scanned and routed.'
      : 'The audience ran out of patience and pelted the stage with playbills!';

    this.goScoreEl.textContent = String(snap.score);
    this.goBestEl.textContent = String(snap.bestScore);
    this.goStreakEl.textContent = `${snap.maxStreak}x`;

    const rows: Array<{ key: IronyType; name: string; colorClass: string }> = [
      { key: 'verbal', name: 'Verbal Irony', colorClass: 'cyan' },
      { key: 'situational', name: 'Situational Irony', colorClass: 'amber' },
      { key: 'dramatic', name: 'Dramatic Irony', colorClass: 'violet' },
    ];

    this.goBreakdownEl.innerHTML = rows
      .map((r) => {
        const st = snap.stats[r.key];
        const pct = st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0;
        const ratio = st.total > 0 ? `${st.correct}/${st.total} (${pct}%)` : '—';
        return `
          <div class="breakdown-row">
            <div class="breakdown-meta">
              <span class="breakdown-name ${r.colorClass}">${r.name}</span>
              <span class="breakdown-val">${ratio}</span>
            </div>
            <div class="breakdown-bar">
              <div class="breakdown-fill ${r.colorClass}" style="width: ${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
  }
}
