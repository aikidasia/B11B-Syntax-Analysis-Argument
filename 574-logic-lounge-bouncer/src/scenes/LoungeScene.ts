import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import {
  ActiveCustomerData,
  CustomerType,
  ExposedGameState,
  FallacyId,
  GameScreen,
  JudgmentResult,
  QuoteItem,
  ShiftStats,
  VerdictId,
} from '../types';
import { QUOTES } from '../data/quotes';
import { FALLACY_MAP, VERDICT_LABELS } from '../data/fallacies';
import { SoundController } from '../audio';

export const gameEvents = new EventEmitter();

interface WorldRect {
  x: number;
  y: number;
  w: number;
  h: number;
  scale: number;
}

interface EjectingGuest {
  sprite: Phaser.GameObjects.Image;
  aura?: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  rotSpeed: number;
  life: number;
  maxLife: number;
  mode: 'admit' | 'eject';
}

interface FloatingStamp {
  container: Phaser.GameObjects.Container;
  life: number;
  maxLife: number;
}

const MAX_STRIKES = 3;
const SHIFT_GOAL_WAVES = 4; // endless after wave 4, or continuous shift with wave-ups every 5 sorted

export class LoungeScene extends Phaser.Scene {
  private soundCtrl!: SoundController;
  private screen: GameScreen = 'title';
  private paused = false;

  // Run state
  private score = 0;
  private highScore = 0;
  private strikesLeft = MAX_STRIKES;
  private streak = 0;
  private bestStreak = 0;
  private sortedCount = 0;
  private correctCount = 0;
  private wrongCount = 0;
  private masterSorted = 0;
  private wave = 1;
  private nextUid = 1;

  // Deck of shuffled quotes so players see variety without immediate repeats
  private quoteQueue: QuoteItem[] = [];
  private activeCustomer: ActiveCustomerData | null = null;
  private spawnCooldown = 0;

  // Attract mode timer (runs on title screen)
  private attractTimer = 0;
  private attractGuest: {
    sprite: Phaser.GameObjects.Image;
    progress: number;
    admit: boolean;
  } | null = null;

  // World layout & display objects
  private world: WorldRect = { x: 0, y: 0, w: 1280, h: 720, scale: 1 };
  private bgImage!: Phaser.GameObjects.Image;
  private bouncerSprite!: Phaser.GameObjects.Image;
  private ropeSprite!: Phaser.GameObjects.Image;
  private conveyorChevrons: Phaser.GameObjects.Triangle[] = [];
  private chevronPhase = 0;
  private ropeGlow!: Phaser.GameObjects.Rectangle;
  private chuteGlow!: Phaser.GameObjects.Rectangle;
  private vipLabel!: Phaser.GameObjects.Text;
  private chuteLabel!: Phaser.GameObjects.Text;

  // Active customer visuals
  private guestSprite: Phaser.GameObjects.Image | null = null;
  private guestAura: Phaser.GameObjects.Arc | null = null;
  private guestBobPhase = 0;

  // Transient FX
  private ejectingGuests: EjectingGuest[] = [];
  private floatingStamps: FloatingStamp[] = [];
  private particles: {
    dot: Phaser.GameObjects.Arc;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
  }[] = [];

  private ropeOpenTimer = 0;
  private bouncerPunchTimer = 0;
  private chuteFlashTimer = 0;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'LoungeScene' });
  }

  init(data?: { soundCtrl?: SoundController }): void {
    if (data?.soundCtrl) {
      this.soundCtrl = data.soundCtrl;
    }
    this.screen = 'title';
    this.paused = false;
    this.score = 0;
    this.strikesLeft = MAX_STRIKES;
    this.streak = 0;
    this.bestStreak = 0;
    this.sortedCount = 0;
    this.correctCount = 0;
    this.wrongCount = 0;
    this.masterSorted = 0;
    this.wave = 1;
    this.spawnCooldown = 0;
    this.quoteQueue = [];
    this.activeCustomer = null;
    this.ejectingGuests = [];
    this.floatingStamps = [];
    this.particles = [];
    this.attractGuest = null;
  }

  preload(): void {
    this.load.image('lounge_floor', 'assets/backgrounds/lounge_floor.png');
    this.load.image('bouncer', 'assets/sprites/bouncer.png');
    this.load.image('guest_regular', 'assets/sprites/guest_regular.png');
    this.load.image('guest_influencer', 'assets/sprites/guest_influencer.png');
    this.load.image('guest_master', 'assets/sprites/guest_master.png');
    this.load.image('velvet_rope', 'assets/sprites/velvet_rope.png');
  }

  create(): void {
    // Load persisted high score safely
    loadState<number>('high_score', 0).then((val) => {
      if (Number.isFinite(val) && val > this.highScore) {
        this.highScore = val;
        gameEvents.emit('highscore', this.highScore);
      }
    });

    // Background floor
    this.bgImage = this.add.image(0, 0, 'lounge_floor').setOrigin(0.5, 0.5).setDepth(0);

    // Subtle animated conveyor chevrons along the red carpet lane
    this.conveyorChevrons = [];
    for (let i = 0; i < 6; i++) {
      const tri = this.add
        .triangle(0, 0, 0, -10, 14, 0, 0, 10, 0x38bdf8, 0.35)
        .setDepth(2);
      this.conveyorChevrons.push(tri);
    }

    // Neon floor glows for rope gate & rejection chute
    this.ropeGlow = this.add
      .rectangle(0, 0, 14, 150, 0x2dd4bf, 0.22)
      .setDepth(3);
    this.chuteGlow = this.add
      .rectangle(0, 0, 180, 90, 0xff2a85, 0.12)
      .setDepth(3);

    // Diegetic floor labels
    this.vipLabel = this.add
      .text(0, 0, 'VIP LOGIC\nLOUNGE', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#facc15',
        align: 'center',
        stroke: '#120826',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(4);

    this.chuteLabel = this.add
      .text(0, 0, 'REJECTION CHUTE', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ff6bb5',
        stroke: '#120826',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(4);

    // Velvet rope stanchion
    this.ropeSprite = this.add.image(0, 0, 'velvet_rope').setOrigin(0.5, 0.5).setDepth(12);

    // Bouncer standing at the VIP threshold
    this.bouncerSprite = this.add.image(0, 0, 'bouncer').setOrigin(0.5, 0.5).setDepth(15);

    // Responsive layout
    this.layoutScene(this.scale.width, this.scale.height);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
    });

    // Notify UI that scene is ready
    gameEvents.emit('ready', this.getExposedState());
  }

  private nx(normX: number): number {
    return this.world.x + normX * this.world.w;
  }

  private ny(normY: number): number {
    return this.world.y + normY * this.world.h;
  }

  private layoutScene(viewW: number, viewH: number): void {
    const bgW = 2048;
    const bgH = 1024;
    // Cover viewport while keeping the central action band well-framed
    const coverScale = Math.max(viewW / bgW, viewH / bgH);
    const drawW = bgW * coverScale;
    const drawH = bgH * coverScale;

    this.world = {
      x: (viewW - drawW) * 0.5,
      y: (viewH - drawH) * 0.5,
      w: drawW,
      h: drawH,
      scale: coverScale,
    };

    if (this.bgImage) {
      this.bgImage.setPosition(viewW * 0.5, viewH * 0.5);
      this.bgImage.setDisplaySize(drawW, drawH);
    }

    const spriteScale = Math.max(0.28, Math.min(0.68, (viewH / 720) * 0.46));

    if (this.bouncerSprite) {
      this.bouncerSprite.setPosition(this.nx(0.66), this.ny(0.32));
      this.bouncerSprite.setScale(spriteScale * 1.08);
    }

    if (this.ropeSprite) {
      this.ropeSprite.setPosition(this.nx(0.74), this.ny(0.50));
      this.ropeSprite.setScale(spriteScale * 1.12);
    }

    if (this.ropeGlow) {
      this.ropeGlow.setPosition(this.nx(0.74), this.ny(0.50));
      this.ropeGlow.setSize(16 * spriteScale * 2, 220 * spriteScale);
    }

    if (this.chuteGlow) {
      this.chuteGlow.setPosition(this.nx(0.55), this.ny(0.86));
      this.chuteGlow.setSize(this.world.w * 0.18, this.world.h * 0.16);
    }

    if (this.vipLabel) {
      this.vipLabel.setPosition(this.nx(0.90), this.ny(0.27));
      this.vipLabel.setFontSize(Math.max(13, Math.round(20 * (viewH / 720))));
    }

    if (this.chuteLabel) {
      this.chuteLabel.setPosition(this.nx(0.55), this.ny(0.73));
      this.chuteLabel.setFontSize(Math.max(11, Math.round(14 * (viewH / 720))));
    }

    if (this.guestSprite && this.activeCustomer) {
      this.guestSprite.setScale(this.getGuestScale(this.activeCustomer.type));
      this.updateActiveGuestTransform();
    }
  }

  private getGuestScale(type: CustomerType): number {
    const viewH = this.scale.height || 720;
    const base = Math.max(0.28, Math.min(0.66, (viewH / 720) * 0.45));
    if (type === 'master') return base * 1.08;
    if (type === 'influencer') return base * 1.02;
    return base;
  }

  public startNewShift(): void {
    this.soundCtrl?.unlockAndStartBgm();
    this.soundCtrl?.playClick();

    // Clear attract guest
    if (this.attractGuest) {
      this.attractGuest.sprite.destroy();
      this.attractGuest = null;
    }

    this.clearActiveGuestVisuals();
    this.clearTransients();

    this.screen = 'playing';
    this.paused = false;
    this.score = 0;
    this.strikesLeft = MAX_STRIKES;
    this.streak = 0;
    this.bestStreak = 0;
    this.sortedCount = 0;
    this.correctCount = 0;
    this.wrongCount = 0;
    this.masterSorted = 0;
    this.wave = 1;
    this.spawnCooldown = 0.25;
    this.refillQuoteQueue();

    gameEvents.emit('shiftStart', this.getExposedState());
    this.spawnNextCustomer();
  }

  public setPaused(p: boolean): void {
    if (this.screen !== 'playing') return;
    this.paused = p;
    gameEvents.emit('pauseChange', this.paused);
  }

  public isPaused(): boolean {
    return this.paused;
  }

  private refillQuoteQueue(): void {
    const pool = [...QUOTES];
    // Fisher-Yates shuffle
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    this.quoteQueue = pool;
  }

  private spawnNextCustomer(): void {
    if (this.screen !== 'playing') return;
    if (this.quoteQueue.length === 0) {
      this.refillQuoteQueue();
    }

    const quote = this.quoteQueue.pop()!;
    const type: CustomerType = quote.preferredCustomer;

    // Speed scales gently with wave; influencers move ~22% faster!
    const baseSpeed = Math.min(0.088, 0.046 + (this.wave - 1) * 0.0065);
    const speedMult = type === 'influencer' ? 1.24 : type === 'master' ? 0.94 : 1.0;

    this.activeCustomer = {
      uid: this.nextUid++,
      type,
      quote,
      progress: 0.02,
      speed: baseSpeed * speedMult,
    };

    const textureKey =
      type === 'influencer'
        ? 'guest_influencer'
        : type === 'master'
          ? 'guest_master'
          : 'guest_regular';

    const auraColor =
      type === 'master' ? 0xfacc15 : type === 'influencer' ? 0x38bdf8 : 0xa855f7;
    const auraAlpha = type === 'regular' ? 0.16 : 0.34;

    this.guestAura = this.add.circle(0, 0, 56, auraColor, auraAlpha).setDepth(9);
    this.guestSprite = this.add
      .image(0, 0, textureKey)
      .setOrigin(0.5, 0.5)
      .setScale(this.getGuestScale(type))
      .setDepth(10);

    this.updateActiveGuestTransform();
    gameEvents.emit('customerSpawn', this.activeCustomer);
  }

  private clearActiveGuestVisuals(): void {
    if (this.guestSprite) {
      this.guestSprite.destroy();
      this.guestSprite = null;
    }
    if (this.guestAura) {
      this.guestAura.destroy();
      this.guestAura = null;
    }
  }

  private clearTransients(): void {
    for (const g of this.ejectingGuests) {
      g.sprite.destroy();
      g.aura?.destroy();
    }
    this.ejectingGuests = [];
    for (const s of this.floatingStamps) {
      s.container.destroy();
    }
    this.floatingStamps = [];
    for (const p of this.particles) {
      p.dot.destroy();
    }
    this.particles = [];
  }

  public submitVerdict(chosen: VerdictId, timedOut = false): void {
    if (this.screen !== 'playing' || this.paused || !this.activeCustomer) return;

    this.soundCtrl?.unlockAndStartBgm();

    const customer = this.activeCustomer;
    const expected = customer.quote.verdict;
    const correct = !timedOut && chosen === expected;

    this.sortedCount++;
    let pointsAwarded = 0;

    if (correct) {
      this.correctCount++;
      this.streak++;
      if (this.streak > this.bestStreak) this.bestStreak = this.streak;
      if (customer.type === 'master') this.masterSorted++;

      const multiplier = Math.min(4, 1 + Math.floor(this.streak / 3));
      const basePts = customer.type === 'master' ? 250 : customer.type === 'influencer' ? 150 : 100;
      const speedBonus = Math.round((1 - customer.progress) * 50);
      pointsAwarded = (basePts + speedBonus) * multiplier;
      this.score += pointsAwarded;

      if (this.score > this.highScore) {
        this.highScore = this.score;
        saveState('high_score', this.highScore);
        gameEvents.emit('highscore', this.highScore);
      }

      // Level up wave every 5 correct sorts
      const newWave = 1 + Math.floor(this.correctCount / 5);
      if (newWave > this.wave) {
        this.wave = newWave;
        this.soundCtrl?.playCombo();
      } else if (this.streak > 0 && this.streak % 3 === 0) {
        this.soundCtrl?.playCombo();
      }
    } else {
      this.wrongCount++;
      this.streak = 0;
      this.strikesLeft = Math.max(0, this.strikesLeft - 1);
      this.soundCtrl?.playError();
      this.cameras.main.shake(180, 0.008);
    }

    // Trigger bouncer stamp punch & visual animation
    this.bouncerPunchTimer = 0.24;

    const guestX = this.guestSprite?.x ?? this.nx(0.5);
    const guestY = this.guestSprite?.y ?? this.ny(0.5);

    if (chosen === 'valid') {
      // Admit guest into VIP Lounge
      if (correct) {
        this.soundCtrl?.playAdmit();
        this.spawnFloatingStamp(guestX, guestY - 26, 'VIP VALID ✓', '#2dd4bf');
        this.spawnBurst(guestX, guestY, 0x2dd4bf, 14);
      } else {
        this.spawnFloatingStamp(
          guestX,
          guestY - 26,
          timedOut ? 'BARGED IN!' : 'WRONG CALL!',
          '#ff4d6d',
        );
        this.spawnBurst(guestX, guestY, 0xff4d6d, 14);
      }
      this.ropeOpenTimer = 0.55;
      this.launchGuestTransition('admit');
    } else {
      // Stamp fallacy & eject into rejection chute
      this.soundCtrl?.playStamp();
      if (correct) {
        this.soundCtrl?.playEject();
        const def = FALLACY_MAP[chosen as FallacyId];
        this.spawnFloatingStamp(guestX, guestY - 26, `${VERDICT_LABELS[chosen]}!`, def.color);
        this.spawnBurst(guestX, guestY, Phaser.Display.Color.HexStringToColor(def.color).color, 16);
      } else {
        this.spawnFloatingStamp(guestX, guestY - 26, 'MISSTAMPED!', '#ff4d6d');
        this.spawnBurst(guestX, guestY, 0xff4d6d, 16);
      }
      this.chuteFlashTimer = 0.5;
      this.launchGuestTransition('eject');
    }

    const multiplier = Math.min(4, 1 + Math.floor(this.streak / 3));
    const result: JudgmentResult = {
      correct,
      chosen,
      expected,
      customerType: customer.type,
      quote: customer.quote,
      pointsAwarded,
      streak: this.streak,
      multiplier,
      strikesLeft: this.strikesLeft,
      timedOut,
    };

    this.activeCustomer = null;
    this.spawnCooldown = 0.65;

    gameEvents.emit('judgment', result, this.getExposedState());

    if (this.strikesLeft <= 0) {
      this.endShift('strikes');
    }
  }

  private launchGuestTransition(mode: 'admit' | 'eject'): void {
    if (!this.guestSprite) return;
    const sprite = this.guestSprite;
    const aura = this.guestAura ?? undefined;
    this.guestSprite = null;
    this.guestAura = null;

    const targetX = mode === 'admit' ? this.nx(0.95) : this.nx(0.55);
    const targetY = mode === 'admit' ? this.ny(0.50) : this.ny(0.89);
    const dur = mode === 'admit' ? 0.55 : 0.48;

    this.ejectingGuests.push({
      sprite,
      aura,
      vx: (targetX - sprite.x) / dur,
      vy: (targetY - sprite.y) / dur,
      rotSpeed: mode === 'eject' ? 9.5 : 0,
      life: 0,
      maxLife: dur,
      mode,
    });
  }

  private spawnFloatingStamp(x: number, y: number, label: string, hexColor: string): void {
    const stampW = label.length * 12 + 28;
    const minX = stampW * 0.5 + 24;
    const maxX = Math.max(minX, this.scale.width - stampW * 0.5 - 24);
    const clampedX = Phaser.Math.Clamp(x, minX, maxX);

    const bg = this.add.rectangle(0, 0, stampW, 34, 0x100824, 0.92);
    bg.setStrokeStyle(3, Phaser.Display.Color.HexStringToColor(hexColor).color, 1);

    const txt = this.add
      .text(0, 0, label, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: hexColor,
      })
      .setOrigin(0.5);

    const container = this.add.container(clampedX, y, [bg, txt]).setDepth(30);
    container.setAngle(Phaser.Math.Between(-10, 10));
    container.setScale(1.45);

    this.floatingStamps.push({
      container,
      life: 0,
      maxLife: 0.95,
    });
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 80 + Math.random() * 170;
      const dot = this.add.circle(x, y, 3 + Math.random() * 3.5, color, 1).setDepth(25);
      this.particles.push({
        dot,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
      });
    }
  }

  private endShift(reason: 'strikes' | 'completed'): void {
    this.screen = 'gameover';
    this.paused = false;
    this.activeCustomer = null;

    const isNewHigh = this.score > 0 && this.score >= this.highScore;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      saveState('high_score', this.highScore);
    }

    const accuracy =
      this.sortedCount > 0 ? Math.round((this.correctCount / this.sortedCount) * 100) : 0;

    const stats: ShiftStats = {
      score: this.score,
      highScore: this.highScore,
      isNewHighScore: isNewHigh,
      sortedCount: this.sortedCount,
      correctCount: this.correctCount,
      wrongCount: this.wrongCount,
      bestStreak: this.bestStreak,
      wave: this.wave,
      masterSorted: this.masterSorted,
      accuracy,
      endedReason: reason,
    };

    gameEvents.emit('gameover', stats, this.getExposedState());
  }

  private updateActiveGuestTransform(): void {
    if (!this.activeCustomer || !this.guestSprite) return;
    const gx = this.nx(0.05 + this.activeCustomer.progress * 0.59);
    const bob = Math.sin(this.guestBobPhase * 7) * 4;
    const gy = this.ny(0.50) + bob;
    this.guestSprite.setPosition(gx, gy);
    if (this.guestAura) {
      this.guestAura.setPosition(gx, gy);
      const pulse = 1 + Math.sin(this.guestBobPhase * 5) * 0.1;
      this.guestAura.setScale(pulse);
    }
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.stepSim(dt);
  }

  public stepSim(dt: number): void {
    if (dt <= 0) return;

    // Always animate conveyor chevrons & ambient club pulse (unless paused)
    if (!this.paused) {
      this.chevronPhase = (this.chevronPhase + dt * 0.65) % 1;
      for (let i = 0; i < this.conveyorChevrons.length; i++) {
        const t = (i / this.conveyorChevrons.length + this.chevronPhase) % 1;
        const cx = this.nx(0.04 + t * 0.40);
        const cy = this.ny(0.50);
        this.conveyorChevrons[i].setPosition(cx, cy);
        this.conveyorChevrons[i].setAlpha(Math.sin(t * Math.PI) * 0.42);
      }

      // Bouncer stamp punch & idle breathing
      if (this.bouncerSprite) {
        const baseY = this.ny(0.32);
        if (this.bouncerPunchTimer > 0) {
          this.bouncerPunchTimer = Math.max(0, this.bouncerPunchTimer - dt);
          const punch = Math.sin((this.bouncerPunchTimer / 0.24) * Math.PI) * 14;
          this.bouncerSprite.setY(baseY + punch);
        } else {
          this.bouncerSprite.setY(baseY + Math.sin(this.guestBobPhase * 2.4) * 2.5);
        }
      }

      // Velvet rope swing open animation
      if (this.ropeSprite && this.ropeGlow) {
        if (this.ropeOpenTimer > 0) {
          this.ropeOpenTimer = Math.max(0, this.ropeOpenTimer - dt);
          const openRatio = Math.sin((this.ropeOpenTimer / 0.55) * Math.PI);
          this.ropeSprite.setAngle(-38 * openRatio);
          this.ropeSprite.setY(this.ny(0.50) - 24 * openRatio);
          this.ropeGlow.setFillStyle(0x2dd4bf, 0.22 + 0.45 * openRatio);
        } else {
          this.ropeSprite.setAngle(0);
          this.ropeSprite.setY(this.ny(0.50));
          this.ropeGlow.setFillStyle(0x2dd4bf, 0.16);
        }
      }

      // Rejection chute flash
      if (this.chuteGlow) {
        if (this.chuteFlashTimer > 0) {
          this.chuteFlashTimer = Math.max(0, this.chuteFlashTimer - dt);
          const flash = this.chuteFlashTimer / 0.5;
          this.chuteGlow.setFillStyle(0xff2a85, 0.14 + 0.55 * flash);
        } else {
          this.chuteGlow.setFillStyle(0xff2a85, 0.12);
        }
      }

      this.guestBobPhase += dt;
    }

    // Update ejecting / admitted guests
    for (let i = this.ejectingGuests.length - 1; i >= 0; i--) {
      const g = this.ejectingGuests[i];
      g.life += dt;
      g.sprite.x += g.vx * dt;
      g.sprite.y += g.vy * dt;
      g.sprite.rotation += g.rotSpeed * dt;
      const frac = Math.min(1, g.life / g.maxLife);
      if (g.mode === 'eject') {
        g.sprite.setScale(g.sprite.scaleX * (1 - dt * 1.4));
        g.sprite.setAlpha(1 - frac * 0.85);
      } else {
        g.sprite.setAlpha(1 - frac * 0.9);
      }
      if (g.aura) {
        g.aura.setPosition(g.sprite.x, g.sprite.y);
        g.aura.setAlpha((1 - frac) * 0.3);
      }
      if (g.life >= g.maxLife) {
        g.sprite.destroy();
        g.aura?.destroy();
        this.ejectingGuests.splice(i, 1);
      }
    }

    // Update floating stamp ink labels
    for (let i = this.floatingStamps.length - 1; i >= 0; i--) {
      const s = this.floatingStamps[i];
      s.life += dt;
      const frac = Math.min(1, s.life / s.maxLife);
      const pop = frac < 0.14 ? 1.45 - (frac / 0.14) * 0.45 : 1.0;
      s.container.setScale(pop);
      s.container.y -= dt * 24;
      s.container.setAlpha(frac > 0.6 ? 1 - (frac - 0.6) / 0.4 : 1);
      if (s.life >= s.maxLife) {
        s.container.destroy();
        this.floatingStamps.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.dot.x += p.vx * dt;
      p.dot.y += p.vy * dt;
      p.vx *= 0.95;
      p.vy *= 0.95;
      p.dot.setAlpha(Math.max(0, 1 - p.life / p.maxLife));
      if (p.life >= p.maxLife) {
        p.dot.destroy();
        this.particles.splice(i, 1);
      }
    }

    // Title screen attract mode animation
    if (this.screen === 'title') {
      this.updateAttractMode(dt);
      return;
    }

    if (this.screen !== 'playing' || this.paused) return;

    // Active gameplay customer progression
    if (this.activeCustomer) {
      this.activeCustomer.progress += this.activeCustomer.speed * dt;
      this.updateActiveGuestTransform();
      gameEvents.emit('progress', this.activeCustomer.progress);

      if (this.activeCustomer.progress >= 1.0) {
        // Customer barged past the rope without being checked -> strike!
        this.submitVerdict('valid', true);
      }
    } else if (this.spawnCooldown > 0) {
      this.spawnCooldown -= dt;
      if (this.spawnCooldown <= 0) {
        this.spawnNextCustomer();
      }
    }
  }

  private updateAttractMode(dt: number): void {
    if (!this.attractGuest) {
      this.attractTimer -= dt;
      if (this.attractTimer <= 0) {
        const types: CustomerType[] = ['regular', 'influencer', 'master'];
        const pick = types[Math.floor(Math.random() * types.length)];
        const key =
          pick === 'influencer'
            ? 'guest_influencer'
            : pick === 'master'
              ? 'guest_master'
              : 'guest_regular';
        const spr = this.add
          .image(this.nx(0.04), this.ny(0.50), key)
          .setScale(this.getGuestScale(pick))
          .setDepth(10);
        this.attractGuest = {
          sprite: spr,
          progress: 0,
          admit: Math.random() > 0.5,
        };
      }
    } else {
      this.attractGuest.progress += dt * 0.28;
      this.attractGuest.sprite.setPosition(
        this.nx(0.04 + this.attractGuest.progress * 0.58),
        this.ny(0.50) + Math.sin(this.guestBobPhase * 7) * 4,
      );
      if (this.attractGuest.progress >= 1) {
        const g = this.attractGuest;
        this.attractGuest = null;
        this.attractTimer = 0.8;
        const targetX = g.admit ? this.nx(0.95) : this.nx(0.55);
        const targetY = g.admit ? this.ny(0.50) : this.ny(0.89);
        if (g.admit) this.ropeOpenTimer = 0.5;
        else this.chuteFlashTimer = 0.45;
        this.bouncerPunchTimer = 0.22;
        this.ejectingGuests.push({
          sprite: g.sprite,
          vx: (targetX - g.sprite.x) / 0.52,
          vy: (targetY - g.sprite.y) / 0.52,
          rotSpeed: g.admit ? 0 : 8,
          life: 0,
          maxLife: 0.52,
          mode: g.admit ? 'admit' : 'eject',
        });
      }
    }
  }

  public getExposedState(): ExposedGameState {
    return {
      screen: this.screen,
      score: this.score,
      highScore: this.highScore,
      lives: this.strikesLeft,
      streak: this.streak,
      wave: this.wave,
      paused: this.paused,
      activeCustomer: this.activeCustomer
        ? {
            type: this.activeCustomer.type,
            verdict: this.activeCustomer.quote.verdict,
            speaker: this.activeCustomer.quote.speaker,
            progress: Math.round(this.activeCustomer.progress * 1000) / 1000,
          }
        : null,
      player: {
        x: Math.round(this.bouncerSprite?.x ?? 0),
        y: Math.round(this.bouncerSprite?.y ?? 0),
      },
    };
  }
}
