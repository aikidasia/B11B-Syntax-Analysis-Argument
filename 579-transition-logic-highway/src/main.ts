import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { HighwayScene } from './scenes/HighwayScene';
import { HudController } from './ui/HudController';
import { SoundController } from './systems/audio';
import { PUZZLE_ROUNDS } from './data/puzzles';
import {
  CategoryScore,
  GameScreen,
  GameStateSnapshot,
  LogicCategory,
  TransitionOption,
} from './types';

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (n: string) => any } })?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite');
  const texturer = nodes?.getNode?.('TexturerTileSprite');
  if (!submitter || !texturer || texturer._hwRepeatPatched) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (this: any, ctx: any, go: any, el: any) {
    origRun.call(this, ctx, go, el);
    const f = this.frame;
    const glTex = f?.source?.glTexture;
    const hwRepeat =
      !go.isCropped &&
      glTex?.wrapS === Phaser.Textures.WrapMode.REPEAT &&
      glTex?.wrapT === Phaser.Textures.WrapMode.REPEAT &&
      f.u0 === 0 &&
      f.v0 === 1 &&
      f.u1 === 1 &&
      f.v1 === 0;
    submitter._renderOptions.wrapFrame = !hwRepeat;
    if (hwRepeat) {
      const q = this.uvMatrix.quad;
      q[1] = 1 - q[1];
      q[3] = 1 - q[3];
      q[5] = 1 - q[5];
      q[7] = 1 - q[7];
    }
  };
}

function createEmptyCategoryStats(): Record<LogicCategory, CategoryScore> {
  return {
    addition: { correct: 0, attempts: 0 },
    contrast: { correct: 0, attempts: 0 },
    cause_effect: { correct: 0, attempts: 0 },
    example: { correct: 0, attempts: 0 },
    concession: { correct: 0, attempts: 0 },
  };
}

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

class TransitionHighwayGame {
  private readonly hud = new HudController();
  private readonly sound = new SoundController();
  private readonly highwayScene = new HighwayScene();
  private phaserGame!: Phaser.Game;

  private screen: GameScreen = 'title';
  private score = 0;
  private highScore = 0;
  private roundIndex = 0;
  private streak = 0;
  private bestStreak = 0;
  private firstTryCorrect = 0;
  private totalAttempts = 0;
  private roadblocksCleared = 0;
  private bridgeLocked = false;
  private wrongTriesThisRound = 0;
  private runCount = 0;
  private currentOptions: TransitionOption[] = [];
  private categoryStats = createEmptyCategoryStats();

  public async boot(): Promise<void> {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness errors on older engines
    }

    const savedHigh = await loadState<number>('tlh_high_score', 0);
    this.highScore = Number.isFinite(savedHigh) ? savedHigh : 0;

    void this.sound.preload();
    this.hud.setMutedIcon(this.sound.isMuted());

    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-root',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#dce3ec',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      callbacks: {
        postBoot: enableTileSpriteHardwareRepeat,
      },
      scene: [this.highwayScene],
    });

    this.bindEvents();
    this.registerWindowHandle();

    registerAutoSave(
      () => ({
        tlh_high_score: Math.max(this.highScore, this.score),
      }),
      { intervalMs: 12000 },
    );

    // Poll hardware gamepad gently each animation frame
    const pollLoop = () => {
      this.hud.pollGamepad();
      requestAnimationFrame(pollLoop);
    };
    requestAnimationFrame(pollLoop);
  }

  private bindEvents(): void {
    this.hud.bus.on('start-shift', () => this.startShift());
    this.hud.bus.on('select-option', (index) => this.selectOption(index));
    this.hud.bus.on('clear-roadblock-click', () => this.clearRoadblock());
    this.hud.bus.on('toggle-mute', () => {
      const muted = this.sound.toggleMute();
      this.hud.setMutedIcon(muted);
    });

    this.highwayScene.bus.on('roadblock-spawned', (exampleText) => {
      this.sound.playRoadblockAppear();
      this.hud.setRoadblockAlert(true, exampleText);
      this.syncWindowState();
    });

    this.highwayScene.bus.on('roadblock-cleared', () => {
      this.sound.playRoadblockClear();
      this.roadblocksCleared++;
      this.score += 25;
      this.hud.setRoadblockAlert(false);
      this.hud.showFeedback('Roadblock cleared! +25 bonus points — traffic resuming.', 'correct', 1800);
      this.syncHudStats();
      this.syncWindowState();
    });

    this.highwayScene.bus.on('traffic-surge-complete', () => {
      if (this.screen !== 'playing') return;
      this.advanceRound();
    });

    // Handle WebGL context loss cleanly
    window.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  }

  public startShift(): void {
    this.sound.unlockAndStartBgm();
    this.sound.playClick();

    this.runCount++;
    this.screen = 'playing';
    this.score = 0;
    this.roundIndex = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.firstTryCorrect = 0;
    this.totalAttempts = 0;
    this.roadblocksCleared = 0;
    this.categoryStats = createEmptyCategoryStats();

    this.hud.setScreen('playing');
    this.loadRound(0);
    this.syncWindowState();
  }

  private loadRound(index: number): void {
    const round = PUZZLE_ROUNDS[index];
    this.roundIndex = index;
    this.bridgeLocked = false;
    this.wrongTriesThisRound = 0;

    this.currentOptions = deterministicShuffle(round.options, 1009 + index * 37 + this.runCount * 13);
    this.hud.renderRound(round, this.currentOptions);
    this.hud.setRoadblockAlert(false);
    this.syncHudStats();

    this.highwayScene.prepareRound(round.hasRoadblock, round.roadblockExample);
    this.syncWindowState();
  }

  public selectOption(index: number): void {
    if (this.screen !== 'playing' || this.bridgeLocked) return;
    const option = this.currentOptions[index];
    if (!option) return;

    this.sound.unlockAndStartBgm();
    const round = PUZZLE_ROUNDS[this.roundIndex];
    const catStat = this.categoryStats[round.targetCategory];

    this.totalAttempts++;
    catStat.attempts++;

    if (option.isCorrect) {
      this.bridgeLocked = true;
      catStat.correct++;
      if (this.wrongTriesThisRound === 0) {
        this.firstTryCorrect++;
      }

      this.streak++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);

      const basePts = this.wrongTriesThisRound === 0 ? 100 : 60;
      const streakBonus = this.streak >= 2 ? (this.streak - 1) * 25 : 0;
      const gained = basePts + streakBonus;
      this.score += gained;

      if (this.score > this.highScore) {
        this.highScore = this.score;
        void saveState('tlh_high_score', this.highScore);
      }

      this.sound.playSnap();
      this.sound.playWhoosh();
      if (this.streak >= 2) {
        this.sound.playStreak();
      }

      this.hud.markOptionResult(index, option, true);
      this.hud.setRoadblockAlert(false);
      const bonusNote = streakBonus > 0 ? ` (+${gained} · ${this.streak}x Streak!)` : ` (+${gained})`;
      this.hud.showFeedback(`${option.feedback}${bonusNote}`, 'correct', 2200);
      this.syncHudStats();

      this.highwayScene.placeCorrectBridge(option.category, option.text);
    } else {
      this.wrongTriesThisRound++;
      this.streak = 0;

      this.sound.playUturn();
      this.hud.markOptionResult(index, option, false);
      this.hud.showFeedback(`Logical U-Turn! ${option.feedback}`, 'wrong', 3200);
      this.syncHudStats();

      this.highwayScene.triggerWrongBridge(option.text);
    }

    this.syncWindowState();
  }

  public clearRoadblock(): boolean {
    if (this.screen !== 'playing') return false;
    this.sound.unlockAndStartBgm();
    return this.highwayScene.clearRoadblock(true);
  }

  private advanceRound(): void {
    const next = this.roundIndex + 1;
    if (next >= PUZZLE_ROUNDS.length) {
      this.finishShift();
    } else {
      this.loadRound(next);
    }
  }

  private finishShift(): void {
    this.screen = 'gameover';
    this.bridgeLocked = true;
    this.sound.playComplete();

    if (this.score > this.highScore) {
      this.highScore = this.score;
      void saveState('tlh_high_score', this.highScore);
    }

    const accuracyPct =
      this.totalAttempts > 0
        ? Math.round((PUZZLE_ROUNDS.length / this.totalAttempts) * 100)
        : 100;

    this.highwayScene.setDemoMode(true);
    this.hud.renderSummary(
      this.score,
      Math.min(100, accuracyPct),
      this.bestStreak,
      this.roadblocksCleared,
      this.categoryStats,
    );
    this.hud.setScreen('gameover');
    this.syncWindowState();
  }

  private syncHudStats(): void {
    this.hud.updateStats(
      Math.min(this.roundIndex + 1, PUZZLE_ROUNDS.length),
      PUZZLE_ROUNDS.length,
      this.score,
      this.streak,
      this.highScore,
    );
  }

  private buildStateSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      highScore: this.highScore,
      lives: 3,
      roundIndex: this.roundIndex,
      totalRounds: PUZZLE_ROUNDS.length,
      streak: this.streak,
      bestStreak: this.bestStreak,
      firstTryCorrect: this.firstTryCorrect,
      totalAttempts: this.totalAttempts,
      roadblocksCleared: this.roadblocksCleared,
      activeRoadblock: this.highwayScene.hasActiveRoadblock(),
      bridgeLocked: this.bridgeLocked,
      player: {
        x: Math.round(window.innerWidth / 2),
        y: Math.round(window.innerHeight * 0.53),
        vehiclesActive: this.highwayScene.getVehicleCount(),
      },
    };
  }

  private syncWindowState(): void {
    if (window.game) {
      window.game.state = this.buildStateSnapshot();
    }
  }

  private registerWindowHandle(): void {
    window.game = {
      state: this.buildStateSnapshot(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.highwayScene.stepSimulation(dt);
        }
        this.syncWindowState();
      },
      pause: () => {
        this.phaserGame.scene.pause('HighwayScene');
      },
      resume: () => {
        this.phaserGame.scene.resume('HighwayScene');
      },
      startShift: () => this.startShift(),
      selectOption: (index: number) => this.selectOption(index),
      clearRoadblock: () => this.clearRoadblock(),
    };
  }
}

const app = new TransitionHighwayGame();
void app.boot();
