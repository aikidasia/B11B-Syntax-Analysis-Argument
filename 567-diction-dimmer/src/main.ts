import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { SoundEngine } from './audio/SoundEngine';
import {
  getDesignerRank,
  MOOD_LIGHTING,
  MOOD_OPTIONS,
  THEATER_CUES,
  TONE_LIGHTING,
  TONE_OPTIONS,
} from './data/cues';
import { StageScene } from './scenes/StageScene';
import { GameStateSnapshot, MoodOption, ScreenState, ToneOption } from './types';
import { BoothUI } from './ui/BoothUI';

const SAVE_KEY = 'diction_dimmer_stats_v1';

interface SavedStats {
  bestScore: number;
}

class DictionDimmerApp {
  private phaserGame!: Phaser.Game;
  private stageScene: StageScene | null = null;
  private sound = new SoundEngine();
  private ui!: BoothUI;

  private screen: ScreenState = 'title';
  private paused = false;
  private actIndex = 0;
  private score = 0;
  private bestScore = 0;
  private timeLeft = 45;
  private lastTickWhole = 45;
  private selectedTone: ToneOption = TONE_OPTIONS[0];
  private selectedMood: MoodOption = MOOD_OPTIONS[0];
  private foundCluesInAct = new Set<string>();
  private totalCluesFound = 0;
  private totalCluesPossible = 0;
  private perfectMixes = 0;
  private channelMatches = 0;
  private retriesRemaining = 1;
  private elapsed = 0;
  private lastRafTime = 0;
  private gamepadCooldown = 0;

  constructor() {
    for (const cue of THEATER_CUES) {
      for (const seg of cue.segments) {
        if (seg.clueId) this.totalCluesPossible++;
      }
    }
  }

  public async boot(): Promise<void> {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed if fonts.ready unavailable
    }

    const saved = await loadState<SavedStats>(SAVE_KEY, { bestScore: 0 });
    this.bestScore = saved.bestScore ?? 0;

    void this.sound.preload();

    this.ui = new BoothUI({
      onStartGame: () => this.startGame(),
      onPlayAgain: () => this.startGame(),
      onToggleMute: () => {
        this.sound.toggleMute();
        this.refreshHud();
      },
      onToneChange: (tone) => this.setTone(tone),
      onMoodChange: (mood) => this.setMood(mood),
      onClueTap: (id, type, note) => this.handleClueTap(id, type, note),
      onNonClueTap: () => this.sound.playMissTap(),
      onCueStage: () => this.lockMix(),
      onRetryCue: () => this.retryCurrentCue(),
      onNextAct: () => this.advanceAct(),
    });

    const stageScene = new StageScene();
    this.stageScene = stageScene;

    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-root',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#0d090a',
      render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
        antialias: true,
      },
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      scene: [stageScene],
    });

    // Handle WebGL context loss gracefully
    this.phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    window.addEventListener('keydown', (e) => this.handleKeyDown(e));

    this.ui.showTitle();
    this.refreshHud();
    this.registerWindowHandle();

    this.lastRafTime = performance.now();
    requestAnimationFrame((now) => this.loop(now));
  }

  private registerWindowHandle(): void {
    const app = this;
    window.game = {
      get state(): GameStateSnapshot {
        return app.getStateSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          app.step(dt);
          app.stageScene?.stepSimulation(dt);
        }
      },
      pause(): void {
        app.paused = true;
      },
      resume(): void {
        app.paused = false;
      },
      startGame(): void {
        app.startGame();
      },
      setFaders(tone: ToneOption, mood: MoodOption): void {
        app.setTone(tone);
        app.setMood(mood);
      },
      lockMix(): void {
        app.lockMix();
      },
    };
  }

  public getStateSnapshot(): GameStateSnapshot {
    const cue = THEATER_CUES[this.actIndex] ?? THEATER_CUES[0];
    const cluesInCue = cue.segments.filter((s) => Boolean(s.clueId)).length;
    return {
      screen: this.screen === 'feedback' ? 'playing' : this.screen,
      score: this.score,
      bestScore: this.bestScore,
      lives: this.retriesRemaining + 1,
      actIndex: this.actIndex,
      totalActs: THEATER_CUES.length,
      rank: getDesignerRank(this.score),
      timeLeft: Number(this.timeLeft.toFixed(2)),
      selectedTone: this.selectedTone,
      selectedMood: this.selectedMood,
      cluesFound: this.foundCluesInAct.size,
      cluesTotal: cluesInCue,
      totalCluesFound: this.totalCluesFound,
      totalCluesPossible: this.totalCluesPossible,
      perfectMixes: this.perfectMixes,
      player: {
        tone: this.selectedTone,
        mood: this.selectedMood,
        cluesFound: this.foundCluesInAct.size,
      },
    };
  }

  public startGame(): void {
    this.sound.unlockAndStartBgm();
    this.sound.playButton();

    this.actIndex = 0;
    this.score = 0;
    this.totalCluesFound = 0;
    this.perfectMixes = 0;
    this.channelMatches = 0;
    this.loadAct(0);
  }

  private loadAct(index: number): void {
    this.actIndex = index;
    const cue = THEATER_CUES[this.actIndex];
    this.screen = 'playing';
    this.timeLeft = cue.timeLimitSeconds;
    this.lastTickWhole = Math.ceil(this.timeLeft);
    this.foundCluesInAct.clear();
    this.retriesRemaining = 1;

    // Start faders away from the answer so the player actively mixes
    const defaultToneIdx = (TONE_OPTIONS.indexOf(cue.targetTone) + 2) % TONE_OPTIONS.length;
    const defaultMoodIdx = (MOOD_OPTIONS.indexOf(cue.targetMood) + 2) % MOOD_OPTIONS.length;
    this.selectedTone = TONE_OPTIONS[defaultToneIdx];
    this.selectedMood = MOOD_OPTIONS[defaultMoodIdx];

    const cluesTotal = cue.segments.filter((s) => Boolean(s.clueId)).length;
    this.ui.showPlaying();
    this.ui.renderCue(cue, this.foundCluesInAct, cluesTotal);
    this.ui.syncFaders(this.selectedTone, this.selectedMood);

    const deckEl = document.getElementById('booth-deck');
    const deckTop = deckEl ? deckEl.getBoundingClientRect().top : window.innerHeight * 0.56;
    const ratio = Math.min(0.62, Math.max(0.36, (deckTop + 6) / Math.max(1, window.innerHeight)));
    this.stageScene?.setStageHeightRatio(ratio);
    this.stageScene?.setCueProp(cue.propKey);
    this.stageScene?.applyLighting(this.selectedTone, this.selectedMood);
    this.sound.updateAmbience(this.selectedTone, this.selectedMood);
    this.refreshHud();
  }

  private setTone(tone: ToneOption): void {
    if (this.screen !== 'playing') return;
    if (this.selectedTone === tone) return;
    this.selectedTone = tone;
    const idx = TONE_OPTIONS.indexOf(tone);
    this.sound.playFaderClick(0.9 + idx * 0.06);
    this.ui.syncFaders(this.selectedTone, this.selectedMood);
    this.stageScene?.applyLighting(this.selectedTone, this.selectedMood);
    this.sound.updateAmbience(this.selectedTone, this.selectedMood);
  }

  private setMood(mood: MoodOption): void {
    if (this.screen !== 'playing') return;
    if (this.selectedMood === mood) return;
    this.selectedMood = mood;
    const idx = MOOD_OPTIONS.indexOf(mood);
    this.sound.playFaderClick(0.88 + idx * 0.06);
    this.ui.syncFaders(this.selectedTone, this.selectedMood);
    this.stageScene?.applyLighting(this.selectedTone, this.selectedMood);
    this.sound.updateAmbience(this.selectedTone, this.selectedMood);
  }

  private handleClueTap(clueId: string, _type: 'tone' | 'mood', _note: string): boolean {
    if (this.screen !== 'playing') return false;
    if (this.foundCluesInAct.has(clueId)) return false;

    this.foundCluesInAct.add(clueId);
    this.totalCluesFound++;
    this.score += 75;
    this.sound.playClueFound();

    const cue = THEATER_CUES[this.actIndex];
    const total = cue.segments.filter((s) => Boolean(s.clueId)).length;
    this.ui.updateClueCount(this.foundCluesInAct.size, total);
    this.refreshHud();
    return true;
  }

  public lockMix(timedOut = false): void {
    if (this.screen !== 'playing') return;
    const cue = THEATER_CUES[this.actIndex];
    const toneMatch = this.selectedTone === cue.targetTone;
    const moodMatch = this.selectedMood === cue.targetMood;
    const isPerfect = toneMatch && moodMatch;
    const isPartial = !isPerfect && (toneMatch || moodMatch);

    this.screen = 'feedback';
    this.sound.playSpotlight();

    let earned = 0;
    if (toneMatch) earned += 200;
    if (moodMatch) earned += 200;
    if (isPerfect) {
      const timeBonus = Math.round(this.timeLeft * 3);
      earned += 150 + timeBonus;
      this.perfectMixes++;
      this.channelMatches += 2;
      this.score += earned;
      this.sound.playOvation();
      this.ui.flashMarquee();
      this.ui.setStageStatus(`STANDING OVATION \u2022 ${getDesignerRank(this.score).toUpperCase()}`, true);
      this.stageScene?.applyLighting(cue.targetTone, cue.targetMood);
      this.stageScene?.triggerCueSpotlight(true);
    } else {
      if (isPartial) {
        this.channelMatches += 1;
        this.score += earned;
      }
      this.sound.playDirectorNote();
      this.ui.setStageStatus(timedOut ? 'CURTAIN CALL \u2022 TIME UP' : 'DIRECTOR NOTE', true);
      this.stageScene?.triggerCueSpotlight(false);
    }

    this.refreshHud();

    const canRetry = !isPerfect && this.retriesRemaining > 0 && !timedOut;
    this.ui.showFeedback({
      verdict: isPerfect
        ? 'Standing Ovation!'
        : timedOut
        ? 'Curtain Call Reached'
        : isPartial
        ? 'Close Mix — One Channel Off'
        : 'Stage Lights Misaligned',
      verdictClass: isPerfect ? 'perfect' : isPartial ? 'partial' : 'miss',
      pointsText: earned > 0 ? `+${earned} PTS` : '+0 PTS',
      selectedTone: this.selectedTone,
      targetTone: cue.targetTone,
      selectedMood: this.selectedMood,
      targetMood: cue.targetMood,
      note: isPerfect ? cue.directorSuccessNote : cue.directorMismatchNote,
      canRetry,
      isLastAct: this.actIndex >= THEATER_CUES.length - 1,
    });
  }

  private retryCurrentCue(): void {
    if (this.screen !== 'feedback' || this.retriesRemaining <= 0) return;
    this.retriesRemaining--;
    this.sound.playButton();
    this.screen = 'playing';
    this.timeLeft = Math.max(this.timeLeft, 20);
    this.lastTickWhole = Math.ceil(this.timeLeft);
    this.ui.showPlaying();
    this.refreshHud();
  }

  private advanceAct(): void {
    this.sound.playButton();
    if (this.actIndex + 1 < THEATER_CUES.length) {
      this.loadAct(this.actIndex + 1);
    } else {
      this.finishShow();
    }
  }

  private finishShow(): void {
    this.screen = 'gameover';
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      void saveState<SavedStats>(SAVE_KEY, { bestScore: this.bestScore });
    }

    const totalChannels = THEATER_CUES.length * 2;
    const accuracyPct = Math.min(100, Math.round((this.channelMatches / totalChannels) * 100));
    const rank = getDesignerRank(this.score);

    this.sound.playOvation();
    this.ui.flashMarquee();
    this.stageScene?.triggerCueSpotlight(true);
    this.ui.setStageStatus(`CURTAIN CALL \u2022 ${rank.toUpperCase()}`, true);
    this.ui.showSummary({
      rank,
      score: this.score,
      bestScore: this.bestScore,
      accuracyPct,
      cluesFound: this.totalCluesFound,
      cluesPossible: this.totalCluesPossible,
    });
    this.refreshHud();
  }

  private refreshHud(): void {
    const cue = THEATER_CUES[this.actIndex] ?? THEATER_CUES[0];
    this.ui.updateHud(
      `${cue.actNumber} / VI`,
      getDesignerRank(this.score),
      this.score,
      this.timeLeft,
      this.sound.isMuted()
    );
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      this.startGame();
      return;
    }
    if (this.screen === 'gameover' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      this.startGame();
      return;
    }
    if (this.screen === 'feedback' && e.key === 'Enter') {
      e.preventDefault();
      this.advanceAct();
      return;
    }
    if (this.screen === 'playing') {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.lockMix();
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        const idx = Math.max(0, TONE_OPTIONS.indexOf(this.selectedTone) - 1);
        this.setTone(TONE_OPTIONS[idx]);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        const idx = Math.min(TONE_OPTIONS.length - 1, TONE_OPTIONS.indexOf(this.selectedTone) + 1);
        this.setTone(TONE_OPTIONS[idx]);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        const idx = Math.min(MOOD_OPTIONS.length - 1, MOOD_OPTIONS.indexOf(this.selectedMood) + 1);
        this.setMood(MOOD_OPTIONS[idx]);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        const idx = Math.max(0, MOOD_OPTIONS.indexOf(this.selectedMood) - 1);
        this.setMood(MOOD_OPTIONS[idx]);
      } else if (e.key === 'm' || e.key === 'M') {
        this.sound.toggleMute();
        this.refreshHud();
      }
    }
  }

  private pollGamepad(dt: number): void {
    if (this.gamepadCooldown > 0) {
      this.gamepadCooldown -= dt;
      return;
    }
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads.find((p) => p && p.connected);
    if (!pad) return;

    const ax0 = pad.axes[0] ?? 0;
    const ax1 = pad.axes[1] ?? 0;
    const btnA = pad.buttons[0]?.pressed;

    if (this.screen === 'title' && btnA) {
      this.startGame();
      this.gamepadCooldown = 0.35;
      return;
    }
    if (this.screen === 'feedback' && btnA) {
      this.advanceAct();
      this.gamepadCooldown = 0.35;
      return;
    }
    if (this.screen === 'gameover' && btnA) {
      this.startGame();
      this.gamepadCooldown = 0.35;
      return;
    }
    if (this.screen === 'playing') {
      if (btnA) {
        this.lockMix();
        this.gamepadCooldown = 0.35;
        return;
      }
      if (Math.abs(ax0) > 0.55) {
        const dir = ax0 > 0 ? 1 : -1;
        const idx = Phaser.Math.Clamp(
          TONE_OPTIONS.indexOf(this.selectedTone) + dir,
          0,
          TONE_OPTIONS.length - 1
        );
        this.setTone(TONE_OPTIONS[idx]);
        this.gamepadCooldown = 0.22;
      } else if (Math.abs(ax1) > 0.55) {
        const dir = ax1 > 0 ? 1 : -1;
        const idx = Phaser.Math.Clamp(
          MOOD_OPTIONS.indexOf(this.selectedMood) + dir,
          0,
          MOOD_OPTIONS.length - 1
        );
        this.setMood(MOOD_OPTIONS[idx]);
        this.gamepadCooldown = 0.22;
      }
    }
  }

  private step(dt: number): void {
    if (this.paused) return;
    this.elapsed += dt;

    if (this.screen === 'playing') {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      const whole = Math.ceil(this.timeLeft);
      if (whole !== this.lastTickWhole) {
        this.lastTickWhole = whole;
        if (whole <= 10 && whole > 0) {
          this.sound.playTick(true);
        }
        this.refreshHud();
      }
      if (this.timeLeft <= 0) {
        this.lockMix(true);
      }

      const toneEnergy = TONE_LIGHTING[this.selectedTone].warmth;
      const moodEnergy = MOOD_LIGHTING[this.selectedMood].intensity;
      this.ui.updateMeters(this.elapsed, toneEnergy, moodEnergy);
    }

    this.pollGamepad(dt);
  }

  private loop(now: number): void {
    const dt = Math.min(0.1, Math.max(0, (now - this.lastRafTime) / 1000));
    this.lastRafTime = now;
    this.step(dt);
    requestAnimationFrame((t) => this.loop(t));
  }
}

const app = new DictionDimmerApp();
void app.boot();
