import Phaser from 'phaser';
import { GOLDEN_RUSH_POOL, LEVELS, UPGRADES } from './data/puzzles';
import { SoundController } from './audio';
import { bindAutoSave, DEFAULT_SAVE, hydrateSave, persistSave } from './storage';
import { WorkshopScene } from './scenes/WorkshopScene';
import { HudOverlay } from './ui/HudOverlay';
import type { ClausePuzzle, GameRuntimeState, SaveData, UpgradeId } from './types';

class ClauseCraneApp {
  private sound = new SoundController();
  private save: SaveData = structuredClone(DEFAULT_SAVE);
  private scene!: WorkshopScene;
  private hud!: HudOverlay;
  private phaserGame!: Phaser.Game;
  private sceneReady = false;
  private paused = false;

  private screen: GameRuntimeState['screen'] = 'title';
  private currentLevel = 1;
  private puzzleIndex = 0;
  private score = 0;
  private streak = 0;
  private lives = 3;
  private rushCharge = 0;

  private isHoisted = false;
  private commasOn = false;
  private selectedPronoun: 'that' | 'which' = 'that';
  private waitingForNext = false;

  // Golden Rush mode
  private goldenRushActive = false;
  private goldenRushTimer = 0;
  private goldenRushDeck: ClausePuzzle[] = [];
  private goldenRushSolved = 0;
  private rushIntervalHandle: number | null = null;

  public async init(): Promise<void> {
    await Promise.all([
      document.fonts?.ready ?? Promise.resolve(),
      this.sound.preload(),
      hydrateSave().then((s) => {
        this.save = s;
        this.currentLevel = Math.min(LEVELS.length, Math.max(1, s.unlockedLevel));
      }),
    ]);

    const overlayEl = document.getElementById('ui-overlay')!;
    this.hud = new HudOverlay(overlayEl, {
      onStartGame: () => this.startGame(),
      onToggleHoist: () => this.toggleHoist(),
      onToggleCommas: () => this.toggleCommas(),
      onTogglePronoun: () => this.togglePronoun(),
      onSteady: () => this.steadyCrane(),
      onStamp: () => this.submitAnswer(),
      onNextAfterFeedback: () => this.advancePuzzle(),
      onSelectLevel: (lvl) => this.selectLevel(lvl),
      onBuyUpgrade: (id) => this.buyUpgrade(id),
      onToggleMute: () => this.sound.toggleMute(),
      onStartGoldenRush: () => this.startGoldenRush(),
    });
    this.hud.setMutedVisual(this.sound.isMuted());

    this.scene = new WorkshopScene();
    this.scene.setOnReady(() => {
      this.sceneReady = true;
      this.loadCurrentPuzzle(true);
      this.syncUi();
    });

    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#1c2c3f',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [this.scene],
    });

    // Handle WebGL context loss gracefully
    this.phaserGame.canvas?.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault();
    });

    this.bindKeyboard();
    bindAutoSave(() => this.save);
    this.registerWindowGame();

    // Tick Golden Rush timer cleanly
    this.rushIntervalHandle = window.setInterval(() => {
      if (!this.paused && this.screen === 'playing' && this.goldenRushActive) {
        this.tickGoldenRush(0.1);
      }
    }, 100);
  }

  private getCurrentLevelConfig() {
    return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, this.currentLevel - 1))];
  }

  private getCurrentPuzzle(): ClausePuzzle {
    if (this.goldenRushActive) {
      return this.goldenRushDeck[this.puzzleIndex % this.goldenRushDeck.length];
    }
    const lvl = this.getCurrentLevelConfig();
    return lvl.puzzles[Math.max(0, Math.min(lvl.puzzles.length - 1, this.puzzleIndex))];
  }

  private loadCurrentPuzzle(isNew = true): void {
    const p = this.getCurrentPuzzle();
    this.isHoisted = false;
    this.commasOn = false;
    this.selectedPronoun = p.defaultPronoun ?? 'that';
    this.waitingForNext = false;
    this.hud.hideFeedback();
    this.pushSceneState(isNew);
    this.syncUi();
  }

  private pushSceneState(isNewPuzzle = false): void {
    if (!this.sceneReady) return;
    const lvl = this.getCurrentLevelConfig();
    const puzzle = this.getCurrentPuzzle();
    this.scene.applyState(
      {
        environment: this.goldenRushActive ? 'outdoor' : lvl.environment,
        puzzle,
        isHoisted: this.isHoisted,
        commasOn: this.commasOn,
        selectedPronoun: this.selectedPronoun,
        windStrength: this.goldenRushActive ? 0.35 : lvl.windStrength,
        gustIntervalSec: this.goldenRushActive ? 5.0 : lvl.gustIntervalSec,
        goldenRushActive: this.goldenRushActive,
        upgrades: this.save.upgrades,
        onWindGust: () => {
          if (this.screen === 'playing') {
            this.sound.playSfx('wind_gust', 0.45, 0.08);
          }
        },
      },
      isNewPuzzle,
    );
  }

  public startGame(): void {
    this.sound.unlockAndStartBgm();
    this.sound.playSfx('toggle_click', 0.65);
    this.screen = 'playing';
    this.goldenRushActive = false;
    this.puzzleIndex = 0;
    this.lives = 3;
    this.loadCurrentPuzzle(true);
    this.syncUi();
  }

  public selectLevel(level: number): void {
    this.sound.unlockAndStartBgm();
    this.sound.playSfx('toggle_click', 0.65);
    this.goldenRushActive = false;
    this.currentLevel = Math.max(1, Math.min(LEVELS.length, level));
    this.puzzleIndex = 0;
    this.screen = 'playing';
    this.loadCurrentPuzzle(true);
  }

  public startGoldenRush(): void {
    this.sound.unlockAndStartBgm();
    this.sound.playSfx('rush_fanfare', 0.8);
    this.screen = 'playing';
    this.goldenRushActive = true;
    this.goldenRushTimer = 35;
    this.goldenRushSolved = 0;
    this.rushCharge = 0;
    this.puzzleIndex = 0;
    // Shuffle rush deck
    this.goldenRushDeck = [...GOLDEN_RUSH_POOL].sort(() => Math.random() - 0.5);
    this.loadCurrentPuzzle(true);
    this.hud.showFeedback(
      'info',
      'GOLDEN RUSH!',
      '35 seconds of rapid-fire clauses — 2x Coins & Score!',
      false,
    );
    window.setTimeout(() => {
      if (!this.waitingForNext && this.goldenRushActive) {
        this.hud.hideFeedback();
      }
    }, 2200);
  }

  private tickGoldenRush(dtSec: number): void {
    this.goldenRushTimer = Math.max(0, this.goldenRushTimer - dtSec);
    if (this.goldenRushTimer <= 0) {
      this.goldenRushActive = false;
      this.sound.playSfx('rush_fanfare', 0.7);
      void persistSave(this.save);
      this.hud.openSummaryModal(
        'Golden Clause Rush Complete!',
        `You stamped ${this.goldenRushSolved} golden clauses in 35 seconds! Total Blueprint Coins: 🪙 ${this.save.coins}.`,
        'Return to Course',
        () => {
          this.puzzleIndex = 0;
          this.loadCurrentPuzzle(true);
        },
      );
    }
    this.syncUi();
  }

  public toggleHoist(): void {
    if (this.screen !== 'playing' || this.waitingForNext) return;
    this.sound.unlockAndStartBgm();
    this.isHoisted = !this.isHoisted;
    this.sound.playSfx(this.isHoisted ? 'lift_up' : 'lift_down', 0.72);
    this.pushSceneState(false);
    this.syncUi();
  }

  public toggleCommas(): void {
    if (this.screen !== 'playing' || this.waitingForNext) return;
    this.sound.unlockAndStartBgm();
    this.commasOn = !this.commasOn;
    this.sound.playSfx('comma_snap', 0.75);
    this.pushSceneState(false);
    this.syncUi();
  }

  public togglePronoun(): void {
    if (this.screen !== 'playing' || this.waitingForNext) return;
    const p = this.getCurrentPuzzle();
    if (!p.hasThatWhich) return;
    this.sound.unlockAndStartBgm();
    this.selectedPronoun = this.selectedPronoun === 'that' ? 'which' : 'that';
    this.sound.playSfx('toggle_click', 0.7);
    this.pushSceneState(false);
    this.syncUi();
  }

  public steadyCrane(): void {
    if (this.screen !== 'playing' || !this.isHoisted) return;
    this.sound.unlockAndStartBgm();
    this.sound.playSfx('comma_snap', 0.55);
    this.scene.dampWindSway();
    this.syncUi();
  }

  public submitAnswer(): void {
    if (this.screen !== 'playing' || this.waitingForNext) return;
    this.sound.unlockAndStartBgm();

    // If outdoors and hoisted with heavy wind sway, warn player to steady or lower first!
    const wind = this.scene.getWindTelemetry();
    if (this.isHoisted && wind.swayMagnitude > 0.22) {
      this.sound.playSfx('stamp_error', 0.65);
      this.hud.showFeedback(
        'error',
        'WIND SWAY!',
        'The hoisted block is swaying in the gust! Tap STEADY or LOWER it into the track before stamping.',
        false,
      );
      return;
    }

    // Seat block smoothly on track for stamping
    if (this.isHoisted) {
      this.isHoisted = false;
      this.pushSceneState(false);
    }

    const p = this.getCurrentPuzzle();
    const expectedCommas = !p.isEssential;
    const expectedPronoun = p.isEssential ? 'that' : 'which';

    const commasCorrect = this.commasOn === expectedCommas;
    const pronounCorrect = !p.hasThatWhich || this.selectedPronoun === expectedPronoun;
    const isCorrect = commasCorrect && pronounCorrect;

    if (isCorrect) {
      this.streak += 1;
      const mult = this.goldenRushActive ? 2 : 1;
      const pts = (100 + Math.min(5, this.streak) * 20) * mult;
      const coinGain = (10 + (this.streak >= 3 ? 5 : 0)) * mult;

      this.score += pts;
      this.save.coins += coinGain;
      this.save.highScore = Math.max(this.save.highScore, this.score);
      this.save.bestStreak = Math.max(this.save.bestStreak, this.streak);
      if (!this.goldenRushActive) {
        this.rushCharge = Math.min(3, this.rushCharge + 1);
      } else {
        this.goldenRushSolved += 1;
      }

      this.sound.playSfx('stamp_success', 0.8);
      this.scene.playStampEffect(true);
      void persistSave(this.save);

      if (this.goldenRushActive) {
        this.hud.showFeedback('success', `+${pts} · +${coinGain}🪙`, p.explanation, false);
        this.waitingForNext = true;
        window.setTimeout(() => {
          if (this.waitingForNext && this.goldenRushActive) {
            this.advancePuzzle();
          }
        }, 650);
      } else {
        this.waitingForNext = true;
        this.hud.showFeedback(
          'success',
          `BLUEPRINT STAMPED! +${pts}`,
          p.explanation,
          true,
        );
      }
    } else {
      this.streak = 0;
      this.sound.playSfx('stamp_error', 0.78);
      this.scene.playStampEffect(false);

      let tip = p.explanation;
      if (!commasCorrect && !pronounCorrect) {
        tip = `Check both Commas and that/which! ${p.explanation}`;
      } else if (!pronounCorrect) {
        tip = `Almost! Check "that" vs. "which" — ${p.explanation}`;
      } else {
        tip = `Hoist the clause to test the core meaning! ${p.explanation}`;
      }
      this.hud.showFeedback('error', 'RECHECK CLAUSE', tip, false);
    }

    this.syncUi();
  }

  public advancePuzzle(): void {
    if (!this.waitingForNext) return;
    this.waitingForNext = false;
    this.hud.hideFeedback();

    if (this.goldenRushActive) {
      this.puzzleIndex += 1;
      this.loadCurrentPuzzle(true);
      return;
    }

    const lvl = this.getCurrentLevelConfig();
    if (this.puzzleIndex + 1 < lvl.puzzles.length) {
      this.puzzleIndex += 1;
      this.loadCurrentPuzzle(true);
    } else {
      // Level complete!
      if (!this.save.completedLevels.includes(this.currentLevel)) {
        this.save.completedLevels.push(this.currentLevel);
      }
      const nextLvl = Math.min(LEVELS.length, this.currentLevel + 1);
      this.save.unlockedLevel = Math.max(this.save.unlockedLevel, nextLvl);
      this.save.coins += 20;
      void persistSave(this.save);
      this.sound.playSfx('rush_fanfare', 0.75);

      const isGraduating = this.currentLevel === 4;
      const isFinale = this.currentLevel === LEVELS.length;
      const title = isFinale
        ? 'Master Syntax Crane Operator!'
        : isGraduating
          ? 'Workshop Certified! Outdoor Yard Unlocked!'
          : `Level ${this.currentLevel} Complete!`;
      const subtitle = isFinale
        ? `You completed all 10 courses with a score of ${this.score} and 🪙 ${this.save.coins} Blueprint Coins! Try Golden Clause Rush or replay any course.`
        : isGraduating
          ? `Great work! You earned +20 bonus coins. Next up: Outdoor Courses with gusty crosswinds — consider buying the Stabilizer Gyro-Hook in Upgrades!`
          : `You earned +20 bonus Blueprint Coins! Ready for Level ${nextLvl}: ${LEVELS[nextLvl - 1].title}?`;

      this.hud.openSummaryModal(
        title,
        subtitle,
        isFinale ? 'Play Golden Rush' : `Start Level ${nextLvl}`,
        () => {
          if (isFinale) {
            this.startGoldenRush();
          } else {
            this.selectLevel(nextLvl);
          }
        },
      );
      this.syncUi();
    }
  }

  public buyUpgrade(id: UpgradeId): void {
    const def = UPGRADES.find((u) => u.id === id);
    if (!def || this.save.upgrades[id] || this.save.coins < def.cost) return;
    this.save.coins -= def.cost;
    this.save.upgrades[id] = true;
    this.sound.playSfx('upgrade_buy', 0.8);
    void persistSave(this.save);
    this.pushSceneState(false);
    this.syncUi();
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (this.hud.isModalOpen()) {
        if (e.key === 'Escape') this.hud.closeModal();
        return;
      }
      if (this.screen === 'title') {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          this.startGame();
        }
        return;
      }
      if (this.screen !== 'playing') return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (this.waitingForNext) {
          this.advancePuzzle();
        } else {
          this.toggleHoist();
        }
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        this.toggleCommas();
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        this.togglePronoun();
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        this.steadyCrane();
      } else if (e.code === 'Enter') {
        e.preventDefault();
        if (this.waitingForNext) {
          this.advancePuzzle();
        } else {
          this.submitAnswer();
        }
      }
    });
  }

  private buildRuntimeState(): GameRuntimeState {
    const lvl = this.getCurrentLevelConfig();
    const p = this.getCurrentPuzzle();
    const wind = this.sceneReady
      ? this.scene.getWindTelemetry()
      : { windActive: false, swayMagnitude: 0 };

    return {
      screen: this.screen,
      score: this.score,
      lives: this.lives,
      level: this.currentLevel,
      puzzleIndex: this.puzzleIndex,
      totalPuzzlesInLevel: lvl.puzzles.length,
      streak: this.streak,
      coins: this.save.coins,
      isHoisted: this.isHoisted,
      commasOn: this.commasOn,
      selectedPronoun: this.selectedPronoun,
      hasThatWhich: p.hasThatWhich,
      environment: this.goldenRushActive ? 'outdoor' : lvl.environment,
      windActive: wind.windActive,
      swayMagnitude: wind.swayMagnitude,
      goldenRushActive: this.goldenRushActive,
      goldenRushTimer: this.goldenRushTimer,
      rushCharge: this.rushCharge,
      canSubmit: !this.waitingForNext,
      player: { x: 0.5, y: this.isHoisted ? 0.35 : 0.6 },
    };
  }

  private syncUi(): void {
    const state = this.buildRuntimeState();
    this.hud.sync(state, this.save);
    if (window.game) {
      window.game.state = state;
    }
  }

  private registerWindowGame(): void {
    window.game = {
      state: this.buildRuntimeState(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          if (this.sceneReady) {
            this.scene.stepSimulation(dt);
          }
          if (this.goldenRushActive && this.screen === 'playing') {
            this.tickGoldenRush(dt);
          }
        }
        this.syncUi();
      },
      pause: () => {
        this.paused = true;
        this.phaserGame?.scene.pause('WorkshopScene');
      },
      resume: () => {
        this.paused = false;
        this.phaserGame?.scene.resume('WorkshopScene');
      },
      startGame: () => this.startGame(),
      toggleHoist: () => this.toggleHoist(),
      toggleCommas: () => this.toggleCommas(),
      togglePronoun: () => this.togglePronoun(),
      steadyCrane: () => this.steadyCrane(),
      submitAnswer: () => this.submitAnswer(),
      selectLevel: (lvl: number) => this.selectLevel(lvl),
      startGoldenRush: () => this.startGoldenRush(),
    };
  }
}

const app = new ClauseCraneApp();
void app.init();
