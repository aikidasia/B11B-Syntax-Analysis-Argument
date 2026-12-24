import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { buildShuffledDeck } from '../data/scenes';
import type { SoundController } from '../audio';
import type {
  FeedbackBanner,
  GameScreen,
  GameStateSnapshot,
  IronyType,
  ScenePrompt,
  TypeBreakdown,
} from '../types';

export interface StageEvents {
  stateChange: (snapshot: GameStateSnapshot) => void;
  ready: () => void;
}

interface PlaybillProjectile {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  rotSpeed: number;
  targetY: number;
  bounced: boolean;
  life: number;
}

interface GateLaneVisual {
  type: IronyType;
  y: number;
  color: number;
  glow: Phaser.GameObjects.Rectangle;
  emblem: Phaser.GameObjects.Sprite;
  label: Phaser.GameObjects.Text;
  flashAlpha: number;
}

const TOTAL_SCENES = 12;
const MAX_LIVES = 5;
const BASE_TIME_LIMIT = 18;
const MIN_TIME_LIMIT = 11.5;
const SPOTLIGHT_DURATION = 5.5;
const SPOTLIGHT_SLOW_FACTOR = 0.35;
const TRANSITION_DELAY = 1.25;

const TYPE_META: Record<IronyType, { label: string; color: number; frame: number }> = {
  verbal: { label: 'VERBAL', color: 0x38bdf8, frame: 0 },
  situational: { label: 'SITUATIONAL', color: 0xfbbf24, frame: 1 },
  dramatic: { label: 'DRAMATIC', color: 0xc084fc, frame: 2 },
};

export class StageScene extends Phaser.Scene {
  public readonly bus = new EventEmitter<StageEvents>();
  private soundCtrl!: SoundController;
  private bestScore = 0;
  private onBestScoreChanged?: (score: number) => void;

  // Core simulation state
  private screen: GameScreen = 'title';
  private score = 0;
  private streak = 0;
  private maxStreak = 0;
  private lives = MAX_LIVES;
  private deck: ScenePrompt[] = [];
  private sceneIndex = 0;
  private currentScene: ScenePrompt | null = null;
  private timeRemaining = BASE_TIME_LIMIT;
  private timeLimit = BASE_TIME_LIMIT;
  private radarOpen = false;
  private spotlightActive = false;
  private spotlightTimeRemaining = 0;
  private spotlightCharge = 100;
  private transitionTimer = 0;
  private feedbackTimer = 0;
  private lastFeedback: FeedbackBanner | null = null;
  private victory = false;
  private paused = false;
  private lastWholeTick = -1;
  private stats: Record<IronyType, TypeBreakdown> = {
    verbal: { correct: 0, total: 0 },
    situational: { correct: 0, total: 0 },
    dramatic: { correct: 0, total: 0 },
  };

  // Layout metrics
  private viewW = 1280;
  private viewH = 720;
  private beltY = 460;
  private beltH = 132;
  private beltLeft = 64;
  private beltRight = 980;
  private gateX = 1045;

  // Visual objects
  private bgImage!: Phaser.GameObjects.Image;
  private radarGraphics!: Phaser.GameObjects.Graphics;
  private conveyorBelt!: Phaser.GameObjects.TileSprite;
  private beltFrameGraphics!: Phaser.GameObjects.Graphics;
  private curtainGraphics!: Phaser.GameObjects.Graphics;
  private spotlightGraphics!: Phaser.GameObjects.Graphics;
  private audienceGraphics!: Phaser.GameObjects.Graphics;
  private sparkGraphics!: Phaser.GameObjects.Graphics;

  private trayContainer!: Phaser.GameObjects.Container;
  private trayBaseGraphics!: Phaser.GameObjects.Graphics;
  private trayPropSprite!: Phaser.GameObjects.Sprite;
  private trayCueText!: Phaser.GameObjects.Text;
  private trayX = 180;
  private trayY = 460;
  private trayRouting = false;
  private trayRouteTargetX = 1050;
  private trayRouteTargetY = 460;
  private trayScale = 1;

  private gateLanes: GateLaneVisual[] = [];
  private playbills: PlaybillProjectile[] = [];
  private sparks: Array<{ x: number; y: number; vx: number; vy: number; color: number; life: number; maxLife: number }> = [];
  private heckleTexts: Array<{ text: Phaser.GameObjects.Text; vy: number; life: number }> = [];

  private radarAngle = 0;
  private beltScroll = 0;
  private audienceBounce = 0;
  private curtainSlamFlash = 0;
  private resizeBound?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'StageScene' });
  }

  public configure(
    soundCtrl: SoundController,
    initialBestScore: number,
    onBestScoreChanged: (score: number) => void,
  ): void {
    this.soundCtrl = soundCtrl;
    this.bestScore = initialBestScore;
    this.onBestScoreChanged = onBestScoreChanged;
  }

  preload(): void {
    this.load.image('stage_blueprint', 'assets/backgrounds/stage_blueprint.png');
    this.load.image('conveyor_tile', 'assets/backgrounds/conveyor_tile.png');
    this.load.image('playbill_wad', 'assets/sprites/playbill_wad.png');
    this.load.spritesheet('irony_emblems', 'assets/sprites/irony_emblems_4x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('diorama_props', 'assets/sprites/scene_diorama_props_4x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
  }

  create(): void {
    // Reset transient visual arrays for safe restart
    this.gateLanes = [];
    this.playbills = [];
    this.sparks = [];
    this.heckleTexts = [];
    this.radarAngle = 0;
    this.beltScroll = 0;
    this.audienceBounce = 0;
    this.curtainSlamFlash = 0;
    this.paused = false;

    this.viewW = this.scale.width || 1280;
    this.viewH = this.scale.height || 720;

    // 1. Background stage blueprint
    this.bgImage = this.add.image(this.viewW / 2, this.viewH / 2, 'stage_blueprint').setDepth(0);

    // 2. Animated radar sweep & blueprint grid overlay
    this.radarGraphics = this.add.graphics().setDepth(2);

    // 3. Tileable conveyor belt
    this.conveyorBelt = this.add.tileSprite(
      this.viewW / 2,
      this.beltY,
      this.viewW,
      this.beltH,
      'conveyor_tile',
    ).setDepth(4);

    // 4. Belt rails, arrows, gate divider lines
    this.beltFrameGraphics = this.add.graphics().setDepth(5);

    // 5. Sorter gate lanes (3 vertical chutes on right side)
    const types: IronyType[] = ['verbal', 'situational', 'dramatic'];
    for (const type of types) {
      const meta = TYPE_META[type];
      const glow = this.add
        .rectangle(0, 0, 120, 44, meta.color, 0.14)
        .setStrokeStyle(2, meta.color, 0.7)
        .setDepth(6);
      const emblem = this.add
        .sprite(0, 0, 'irony_emblems', meta.frame)
        .setDepth(7);
      const label = this.add
        .text(0, 0, meta.label, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#e2e8f0',
        })
        .setOrigin(0, 0.5)
        .setDepth(7);
      this.gateLanes.push({
        type,
        y: 0,
        color: meta.color,
        glow,
        emblem,
        label,
        flashAlpha: 0,
      });
    }

    // 6. Moving diorama tray on the conveyor
    this.trayBaseGraphics = this.add.graphics();
    this.trayPropSprite = this.add.sprite(0, -4, 'diorama_props', 0);
    this.trayCueText = this.add
      .text(0, 42, 'CUE #01', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#38bdf8',
      })
      .setOrigin(0.5);

    this.trayContainer = this.add
      .container(this.beltLeft, this.beltY, [
        this.trayBaseGraphics,
        this.trayPropSprite,
        this.trayCueText,
      ])
      .setDepth(9);

    // 7. Falling curtain threshold bar
    this.curtainGraphics = this.add.graphics().setDepth(12);

    // 8. Volumetric spotlight cones
    this.spotlightGraphics = this.add.graphics().setDepth(14);

    // 9. Audience silhouette row at bottom edge
    this.audienceGraphics = this.add.graphics().setDepth(15);

    // 10. Sparks layer
    this.sparkGraphics = this.add.graphics().setDepth(18);

    // Layout & resize listener
    this.applyLayout(this.viewW, this.viewH);
    this.resizeBound = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeBound);
    this.events.once('shutdown', () => {
      if (this.resizeBound) {
        this.scale.off('resize', this.resizeBound);
      }
    });

    this.drawTrayVisual(false);
    this.trayContainer.setVisible(false);
    this.emitSnapshot();
    this.bus.emit('ready');
  }

  private applyLayout(width: number, height: number): void {
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(280, height);
    const compact = this.viewH < 480;

    // Cover background
    const bgScale = Math.max(this.viewW / 2048, this.viewH / 1024);
    this.bgImage.setPosition(this.viewW / 2, this.viewH / 2).setScale(bgScale);

    // Conveyor geometry — positioned cleanly between center card and bottom gate console
    this.beltY = compact ? Math.round(this.viewH * 0.64) : Math.round(this.viewH * 0.65);
    this.beltH = compact ? Math.round(Math.min(82, this.viewH * 0.21)) : Math.round(Math.min(138, this.viewH * 0.195));
    this.beltLeft = Math.round(this.viewW * 0.08);
    const gateAreaW = compact ? 132 : Math.min(195, Math.round(this.viewW * 0.17));
    this.beltRight = Math.max(this.beltLeft + 180, this.viewW - gateAreaW - 24);
    this.gateX = this.beltRight + Math.round(gateAreaW * 0.52);

    const beltSpan = this.beltRight - this.beltLeft;
    this.conveyorBelt
      .setPosition(this.beltLeft + beltSpan / 2, this.beltY)
      .setSize(beltSpan, this.beltH);

    // Tile scale so the 1024x1024 conveyor belt fits vertically with its rails aligned
    const tileScale = this.beltH / 1024;
    this.conveyorBelt.setTileScale(tileScale, tileScale);

    // Position 3 gate chutes along the right side of the conveyor
    const laneSpacing = compact ? Math.round(this.beltH * 0.36) : Math.round(this.beltH * 0.44);
    const laneH = compact ? 26 : 38;
    const laneW = Math.max(106, gateAreaW - 14);
    const emblemSize = compact ? 22 : 32;

    this.gateLanes.forEach((lane, idx) => {
      const offsetY = (idx - 1) * laneSpacing;
      lane.y = this.beltY + offsetY;
      lane.glow.setPosition(this.gateX, lane.y).setSize(laneW, laneH);
      lane.emblem
        .setPosition(this.gateX - laneW / 2 + emblemSize * 0.62, lane.y)
        .setDisplaySize(emblemSize, emblemSize);
      lane.label
        .setPosition(this.gateX - laneW / 2 + emblemSize * 1.25, lane.y)
        .setFontSize(compact ? '10px' : '12px');
    });

    // Scale diorama tray proportionally to belt height
    this.trayScale = compact ? 0.66 : 1.0;
    this.trayContainer.setScale(this.trayScale);
    if (!this.trayRouting) {
      this.trayY = this.beltY;
    }

    this.drawStaticBeltFrame();
  }

  private drawStaticBeltFrame(): void {
    const g = this.beltFrameGraphics;
    g.clear();

    const left = this.beltLeft;
    const right = this.beltRight;
    const top = this.beltY - this.beltH / 2;
    const bottom = this.beltY + this.beltH / 2;

    // Outer cyan blueprint technical border around conveyor
    g.lineStyle(2, 0x38bdf8, 0.55);
    g.strokeRect(left - 2, top - 2, right - left + 4, this.beltH + 4);

    // Entrance & exit brackets
    g.fillStyle(0x0f172a, 0.92);
    g.fillRect(left - 14, top - 6, 14, this.beltH + 12);
    g.lineStyle(2, 0xfbbf24, 0.85);
    g.strokeRect(left - 14, top - 6, 14, this.beltH + 12);

    // Routing connector lines from conveyor exit to each of the 3 chutes
    for (const lane of this.gateLanes) {
      g.lineStyle(2, lane.color, 0.4);
      g.beginPath();
      g.moveTo(right, this.beltY);
      g.lineTo(right + 16, lane.y);
      g.lineTo(this.gateX - lane.glow.width / 2, lane.y);
      g.strokePath();
    }

    // Technical tick marks above belt
    g.lineStyle(1, 0x38bdf8, 0.35);
    const ticks = 12;
    for (let i = 0; i <= ticks; i++) {
      const tx = left + ((right - left) * i) / ticks;
      const th = i % 3 === 0 ? 10 : 5;
      g.beginPath();
      g.moveTo(tx, top - 4);
      g.lineTo(tx, top - 4 - th);
      g.strokePath();
    }
  }

  private drawTrayVisual(radarActive: boolean): void {
    const g = this.trayBaseGraphics;
    g.clear();

    // Metallic blueprint stage tray
    const w = 104;
    const h = 92;
    g.fillStyle(0x0b1528, 0.92);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
    g.lineStyle(2.5, radarActive ? 0xfbbf24 : 0x38bdf8, 0.95);
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, 12);

    // Dual-layer glowing radar rings around diorama prop
    if (radarActive) {
      g.lineStyle(2, 0x38bdf8, 0.7);
      g.strokeCircle(0, -4, 42);
      g.lineStyle(2, 0xfbbf24, 0.7);
      g.strokeCircle(0, -4, 34);
    }

    // Corner rivets
    g.fillStyle(0xfbbf24, 0.9);
    for (const [rx, ry] of [
      [-w / 2 + 8, -h / 2 + 8],
      [w / 2 - 8, -h / 2 + 8],
      [-w / 2 + 8, h / 2 - 8],
      [w / 2 - 8, h / 2 - 8],
    ]) {
      g.fillCircle(rx, ry, 2.5);
    }

    this.trayPropSprite.setDisplaySize(66, 66);
  }

  // ===================== PUBLIC GAME ACTIONS =====================

  public startNewShow(): void {
    this.soundCtrl.playClick();
    this.soundCtrl.startBgm();

    this.screen = 'playing';
    this.score = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.lives = MAX_LIVES;
    this.deck = buildShuffledDeck(TOTAL_SCENES);
    this.sceneIndex = 0;
    this.spotlightCharge = 100;
    this.spotlightActive = false;
    this.spotlightTimeRemaining = 0;
    this.lastFeedback = null;
    this.feedbackTimer = 0;
    this.victory = false;
    this.paused = false;
    this.stats = {
      verbal: { correct: 0, total: 0 },
      situational: { correct: 0, total: 0 },
      dramatic: { correct: 0, total: 0 },
    };

    // Clear old projectiles
    this.clearPlaybills();
    this.loadSceneAtIndex(0);
    this.emitSnapshot();
  }

  private loadSceneAtIndex(idx: number): void {
    if (idx >= this.deck.length) {
      this.finishShow(true);
      return;
    }

    this.sceneIndex = idx;
    this.currentScene = this.deck[idx];
    // Gently tighten clock as show progresses
    this.timeLimit = Math.max(MIN_TIME_LIMIT, BASE_TIME_LIMIT - idx * 0.55);
    this.timeRemaining = this.timeLimit;
    this.radarOpen = this.spotlightActive;
    this.transitionTimer = 0;
    this.trayRouting = false;
    this.lastWholeTick = Math.ceil(this.timeRemaining);

    this.trayX = this.beltLeft + 46;
    this.trayY = this.beltY;
    this.trayContainer.setPosition(this.trayX, this.trayY).setAlpha(1).setVisible(true);
    this.trayPropSprite.setFrame(this.currentScene.propFrame);
    this.trayCueText.setText(`CUE #${String(idx + 1).padStart(2, '0')}`);
    this.drawTrayVisual(this.radarOpen);
  }

  public toggleRadar(): void {
    if (this.screen !== 'playing' || !this.currentScene || this.transitionTimer > 0) return;
    this.radarOpen = !this.radarOpen;
    this.soundCtrl.playScan();
    this.drawTrayVisual(this.radarOpen);
    this.emitSnapshot();
  }

  public triggerSpotlight(): void {
    if (this.screen !== 'playing' || !this.currentScene || this.transitionTimer > 0) return;
    if (this.spotlightActive || this.spotlightCharge < 100) return;

    this.spotlightCharge = 0;
    this.spotlightActive = true;
    this.spotlightTimeRemaining = SPOTLIGHT_DURATION;
    this.radarOpen = true;
    this.soundCtrl.playSpotlight();
    this.drawTrayVisual(true);
    this.spawnSparks(this.trayX, this.trayY, 0xfbbf24, 18);
    this.emitSnapshot();
  }

  public classify(chosenType: IronyType): void {
    if (this.screen !== 'playing' || !this.currentScene || this.transitionTimer > 0) return;

    const scene = this.currentScene;
    const isCorrect = chosenType === scene.ironyType;
    this.stats[scene.ironyType].total += 1;

    if (isCorrect) {
      this.stats[scene.ironyType].correct += 1;
      this.streak += 1;
      if (this.streak > this.maxStreak) this.maxStreak = this.streak;

      const timeBonus = Math.round((this.timeRemaining / this.timeLimit) * 60);
      const streakBonus = Math.min(150, (this.streak - 1) * 25);
      const points = 100 + timeBonus + streakBonus;
      this.score += points;

      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        this.onBestScoreChanged?.(this.bestScore);
      }

      this.spotlightCharge = Math.min(100, this.spotlightCharge + 26);
      this.soundCtrl.playCorrect(this.streak);

      // Route tray cleanly into matching chute
      const lane = this.gateLanes.find((l) => l.type === chosenType);
      if (lane) {
        lane.flashAlpha = 1.0;
        this.trayRouting = true;
        this.trayRouteTargetX = this.gateX;
        this.trayRouteTargetY = lane.y;
        this.spawnSparks(this.gateX - 30, lane.y, lane.color, 20);
      }

      this.lastFeedback = {
        correct: true,
        expectedType: scene.ironyType,
        chosenType,
        pointsDelta: points,
        effect: scene.effect,
        headline: `${TYPE_META[scene.ironyType].label} IRONY! +${points}`,
      };
      this.feedbackTimer = 2.6;
      this.transitionTimer = TRANSITION_DELAY;
    } else {
      this.triggerHeckle(chosenType, scene);
    }

    this.emitSnapshot();
  }

  private triggerHeckle(chosenType: IronyType | 'timeout', scene: ScenePrompt): void {
    this.streak = 0;
    this.lives = Math.max(0, this.lives - 1);
    this.curtainSlamFlash = 1.0;
    this.audienceBounce = 1.0;
    this.soundCtrl.playWrong();

    // Launch playful wadded playbills from the audience onto the conveyor stage
    this.launchPlaybills(5);
    this.spawnHeckleCallout(chosenType === 'timeout' ? 'CURTAIN!' : 'GROAN!');

    if (this.cameras?.main) {
      this.cameras.main.shake(180, 0.0045);
    }

    const prefix = chosenType === 'timeout' ? 'CURTAIN DROPPED!' : 'HECKLED!';
    this.lastFeedback = {
      correct: false,
      expectedType: scene.ironyType,
      chosenType,
      pointsDelta: 0,
      effect: scene.effect,
      headline: `${prefix} It was ${TYPE_META[scene.ironyType].label} IRONY`,
    };
    this.feedbackTimer = 3.1;
    this.transitionTimer = TRANSITION_DELAY + 0.35;
  }

  private finishShow(victory: boolean): void {
    this.screen = 'gameover';
    this.victory = victory;
    this.currentScene = null;
    this.spotlightActive = false;
    this.trayContainer.setVisible(false);
    this.soundCtrl.playCurtain();

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.onBestScoreChanged?.(this.bestScore);
    }
    this.emitSnapshot();
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    this.emitSnapshot();
  }

  public toggleMute(): void {
    this.soundCtrl.toggleMute();
    this.emitSnapshot();
  }

  // ===================== SIMULATION LOOP =====================

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    if (this.paused || dt <= 0) return;

    this.radarAngle = (this.radarAngle + dt * 0.85) % (Math.PI * 2);
    const speedFactor = this.spotlightActive ? SPOTLIGHT_SLOW_FACTOR : 1.0;

    // Conveyor scrolling even on title screen for live animated world
    const scrollPxPerSec = this.screen === 'playing' ? 78 * speedFactor : 38;
    this.beltScroll += scrollPxPerSec * dt;
    this.conveyorBelt.tilePositionX = -this.beltScroll / Math.max(0.05, this.conveyorBelt.tileScaleX);

    // Update feedback toast lifetime
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
      if (this.feedbackTimer === 0 && this.lastFeedback) {
        this.lastFeedback = null;
        this.emitSnapshot();
      }
    }

    // Update gameplay timers
    if (this.screen === 'playing') {
      if (this.spotlightActive) {
        this.spotlightTimeRemaining = Math.max(0, this.spotlightTimeRemaining - dt);
        if (this.spotlightTimeRemaining <= 0) {
          this.spotlightActive = false;
        }
      } else if (this.spotlightCharge < 100) {
        this.spotlightCharge = Math.min(100, this.spotlightCharge + dt * 8.5);
      }

      if (this.transitionTimer > 0) {
        this.transitionTimer = Math.max(0, this.transitionTimer - dt);
        if (this.trayRouting) {
          const lerp = Math.min(1, dt * 10);
          this.trayX = Phaser.Math.Linear(this.trayX, this.trayRouteTargetX, lerp);
          this.trayY = Phaser.Math.Linear(this.trayY, this.trayRouteTargetY, lerp);
          this.trayContainer.setPosition(this.trayX, this.trayY);
          if (Math.abs(this.trayX - this.trayRouteTargetX) < 18) {
            this.trayContainer.setAlpha(Math.max(0, this.trayContainer.alpha - dt * 4));
          }
        }
        if (this.transitionTimer <= 0) {
          if (this.lives <= 0) {
            this.finishShow(false);
          } else {
            this.loadSceneAtIndex(this.sceneIndex + 1);
            this.emitSnapshot();
          }
        }
      } else if (this.currentScene) {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt * speedFactor);
        const progress = 1 - this.timeRemaining / this.timeLimit;
        const startX = this.beltLeft + 54;
        const endX = this.beltRight - 44;
        this.trayX = Phaser.Math.Linear(startX, endX, Math.min(1, Math.max(0, progress)));
        this.trayY = this.beltY + Math.sin(this.beltScroll * 0.08) * 1.5;
        this.trayContainer.setPosition(this.trayX, this.trayY);

        // Urgent clock tick under 5 seconds
        const wholeSec = Math.ceil(this.timeRemaining);
        if (wholeSec !== this.lastWholeTick && wholeSec <= 5 && wholeSec > 0) {
          this.lastWholeTick = wholeSec;
          this.soundCtrl.playTick(wholeSec <= 3);
        }

        if (this.timeRemaining <= 0) {
          this.stats[this.currentScene.ironyType].total += 1;
          this.triggerHeckle('timeout', this.currentScene);
          this.emitSnapshot();
        }
      }
    }

    // Decay visual pulses
    this.curtainSlamFlash = Math.max(0, this.curtainSlamFlash - dt * 2.4);
    this.audienceBounce = Math.max(0, this.audienceBounce - dt * 2.2);
    for (const lane of this.gateLanes) {
      if (lane.flashAlpha > 0) {
        lane.flashAlpha = Math.max(0, lane.flashAlpha - dt * 2.2);
        lane.glow.setFillStyle(lane.color, 0.14 + lane.flashAlpha * 0.45);
      }
    }

    this.updatePlaybills(dt);
    this.updateSparks(dt);
    this.updateHeckleTexts(dt);

    // Redraw dynamic blueprint overlays
    this.drawRadarSweep();
    this.drawFallingCurtain();
    this.drawSpotlights();
    this.drawAudience();
  }

  // ===================== DYNAMIC GRAPHICS =====================

  private drawRadarSweep(): void {
    const g = this.radarGraphics;
    g.clear();

    const cx = this.beltLeft + (this.beltRight - this.beltLeft) * 0.5;
    const cy = this.beltY;
    const maxR = Math.min(this.viewW * 0.36, this.viewH * 0.42);

    // Subtle concentric blueprint radar rings
    g.lineStyle(1, 0x38bdf8, 0.16);
    g.strokeCircle(cx, cy, maxR * 0.45);
    g.strokeCircle(cx, cy, maxR * 0.78);
    g.strokeCircle(cx, cy, maxR);

    // Crosshairs
    g.beginPath();
    g.moveTo(cx - maxR, cy);
    g.lineTo(cx + maxR, cy);
    g.moveTo(cx, cy - maxR * 0.65);
    g.lineTo(cx, cy + maxR * 0.65);
    g.strokePath();

    // Sweeping radar wedge
    const sweepColor = this.spotlightActive ? 0xfbbf24 : 0x38bdf8;
    g.fillStyle(sweepColor, 0.08);
    g.slice(cx, cy, maxR, this.radarAngle - 0.32, this.radarAngle, false);
    g.fillPath();

    g.lineStyle(2, sweepColor, 0.45);
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(this.radarAngle) * maxR, cy + Math.sin(this.radarAngle) * maxR);
    g.strokePath();
  }

  private drawFallingCurtain(): void {
    const g = this.curtainGraphics;
    g.clear();

    const x = this.beltRight - 4;
    const top = this.beltY - this.beltH / 2 - 6;
    const totalH = this.beltH + 12;

    // Progress of curtain drop based on remaining time
    let dropRatio = 0.12;
    if (this.screen === 'playing' && this.currentScene) {
      dropRatio = Math.min(1, Math.max(0.08, 1 - this.timeRemaining / this.timeLimit));
    }
    if (this.curtainSlamFlash > 0.2) {
      dropRatio = 1.0;
    }

    const curtainH = totalH * dropRatio;

    // Crimson velvet curtain gate bar descending from top of conveyor exit
    g.fillStyle(0x991b1b, 0.92);
    g.fillRoundedRect(x - 10, top, 20, curtainH, 4);
    g.lineStyle(2, 0xfbbf24, 0.9);
    g.strokeRoundedRect(x - 10, top, 20, curtainH, 4);

    // Gold tassel fringe along bottom edge of falling curtain
    g.fillStyle(0xfbbf24, 0.95);
    g.fillRect(x - 11, top + curtainH - 5, 22, 5);

    // Flash red hazard beam when slammed
    if (this.curtainSlamFlash > 0) {
      g.fillStyle(0xef4444, this.curtainSlamFlash * 0.35);
      g.fillRect(this.beltLeft, this.beltY - this.beltH / 2, this.beltRight - this.beltLeft, this.beltH);
    }
  }

  private drawSpotlights(): void {
    const g = this.spotlightGraphics;
    g.clear();
    if (!this.spotlightActive || this.screen !== 'playing') return;

    const tx = this.trayX;
    const ty = this.trayY;
    const pulse = 0.17 + Math.sin(this.radarAngle * 5) * 0.04;

    // Left & right golden volumetric spotlight beams from top stage corners
    g.fillStyle(0xfbbf24, pulse);
    g.beginPath();
    g.moveTo(this.viewW * 0.14, 0);
    g.lineTo(tx - 68, ty + 40);
    g.lineTo(tx + 68, ty + 40);
    g.closePath();
    g.fillPath();

    g.beginPath();
    g.moveTo(this.viewW * 0.86, 0);
    g.lineTo(tx - 68, ty + 40);
    g.lineTo(tx + 68, ty + 40);
    g.closePath();
    g.fillPath();

    // Illuminated spotlight pool on the conveyor tray
    g.fillStyle(0xfef08a, 0.18);
    g.fillCircle(tx, ty, 74);
    g.lineStyle(2.5, 0xfbbf24, 0.75);
    g.strokeCircle(tx, ty, 74);
  }

  private drawAudience(): void {
    const g = this.audienceGraphics;
    g.clear();

    const baseY = this.viewH - 4;
    const bounce = Math.sin(this.audienceBounce * Math.PI * 3) * 9 * this.audienceBounce;
    const headCount = Math.max(8, Math.floor(this.viewW / 92));
    const step = this.viewW / headCount;

    g.fillStyle(0x060b16, 0.72);
    for (let i = 0; i < headCount; i++) {
      const hx = step * (i + 0.5);
      const hy = baseY - 12 - Math.abs(bounce) * (i % 2 === 0 ? 1 : 0.65);
      g.fillCircle(hx, hy - 14, 13);
      g.fillEllipse(hx, hy + 6, 40, 24);
    }
  }

  // ===================== PLAYBILL HECKLING & PARTICLES =====================

  private launchPlaybills(count: number): void {
    for (let i = 0; i < count; i++) {
      const startX = Phaser.Math.Between(Math.round(this.viewW * 0.15), Math.round(this.viewW * 0.82));
      const startY = this.viewH - 12;
      const targetX = Phaser.Math.Clamp(
        this.trayX + Phaser.Math.Between(-150, 150),
        this.beltLeft + 30,
        this.beltRight - 30,
      );
      const targetY = this.beltY + Phaser.Math.Between(-Math.round(this.beltH * 0.34), Math.round(this.beltH * 0.34));

      const sprite = this.add
        .image(startX, startY, 'playbill_wad')
        .setDisplaySize(34, 34)
        .setDepth(16)
        .setRotation(Math.random() * Math.PI * 2);

      const flightTime = 0.45 + Math.random() * 0.22;
      this.playbills.push({
        sprite,
        vx: (targetX - startX) / flightTime,
        vy: (targetY - startY - 0.5 * 980 * flightTime * flightTime) / flightTime,
        rotSpeed: (Math.random() > 0.5 ? 1 : -1) * (6 + Math.random() * 6),
        targetY,
        bounced: false,
        life: 2.2 + Math.random() * 0.5,
      });
    }
  }

  private updatePlaybills(dt: number): void {
    for (let i = this.playbills.length - 1; i >= 0; i--) {
      const p = this.playbills[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.sprite.destroy();
        this.playbills.splice(i, 1);
        continue;
      }

      if (!p.bounced) {
        p.vy += 980 * dt;
        p.sprite.x += p.vx * dt;
        p.sprite.y += p.vy * dt;
        p.sprite.rotation += p.rotSpeed * dt;
        if (p.vy > 0 && p.sprite.y >= p.targetY) {
          p.sprite.y = p.targetY;
          p.bounced = true;
          p.vx *= 0.25;
          p.vy = -120;
          p.rotSpeed *= 0.4;
        }
      } else {
        // Gentle settle and ride along conveyor
        p.sprite.x += (38 + p.vx) * dt;
        p.vx *= 0.92;
        if (p.sprite.y < p.targetY) {
          p.vy += 650 * dt;
          p.sprite.y = Math.min(p.targetY, p.sprite.y + p.vy * dt);
        }
        p.sprite.rotation += p.rotSpeed * dt * 0.3;
        if (p.life < 0.5) {
          p.sprite.setAlpha(p.life / 0.5);
        }
      }
    }
  }

  private clearPlaybills(): void {
    for (const p of this.playbills) {
      p.sprite.destroy();
    }
    this.playbills = [];
  }

  private spawnHeckleCallout(label: string): void {
    const t = this.add
      .text(this.trayX, this.beltY - 46, label, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#fca5a5',
        stroke: '#450a0a',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(19);
    this.heckleTexts.push({ text: t, vy: -42, life: 1.0 });
  }

  private updateHeckleTexts(dt: number): void {
    for (let i = this.heckleTexts.length - 1; i >= 0; i--) {
      const h = this.heckleTexts[i];
      h.life -= dt;
      h.text.y += h.vy * dt;
      h.text.setAlpha(Math.max(0, h.life));
      if (h.life <= 0) {
        h.text.destroy();
        this.heckleTexts.splice(i, 1);
      }
    }
  }

  private spawnSparks(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 170;
      const maxLife = 0.35 + Math.random() * 0.3;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        life: maxLife,
        maxLife,
      });
    }
  }

  private updateSparks(dt: number): void {
    const g = this.sparkGraphics;
    g.clear();
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.94;
      s.vy *= 0.94;
      const alpha = s.life / s.maxLife;
      g.fillStyle(s.color, alpha);
      g.fillCircle(s.x, s.y, 3.5 * alpha + 1);
    }
  }

  // ===================== SNAPSHOT =====================

  public getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      bestScore: this.bestScore,
      streak: this.streak,
      maxStreak: this.maxStreak,
      lives: this.lives,
      maxLives: MAX_LIVES,
      sceneIndex: this.sceneIndex,
      totalScenes: TOTAL_SCENES,
      timeRemaining: Number(this.timeRemaining.toFixed(2)),
      timeLimit: Number(this.timeLimit.toFixed(2)),
      radarOpen: this.radarOpen,
      spotlightActive: this.spotlightActive,
      spotlightTimeRemaining: Number(this.spotlightTimeRemaining.toFixed(2)),
      spotlightCharge: Math.round(this.spotlightCharge),
      currentScene: this.currentScene,
      lastFeedback: this.lastFeedback,
      victory: this.victory,
      stats: {
        verbal: { ...this.stats.verbal },
        situational: { ...this.stats.situational },
        dramatic: { ...this.stats.dramatic },
      },
      muted: this.soundCtrl ? this.soundCtrl.isMuted() : false,
      paused: this.paused,
      player: { x: Math.round(this.trayX), y: Math.round(this.trayY) },
    };
  }

  private emitSnapshot(): void {
    this.bus.emit('stateChange', this.getSnapshot());
  }
}
