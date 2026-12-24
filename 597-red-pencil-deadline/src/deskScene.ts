import Phaser from 'phaser';

interface DustMote {
  sprite: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  baseAlpha: number;
  phase: number;
}

export class DeskScene extends Phaser.Scene {
  private bg!: Phaser.GameObjects.Image;
  private rollerTop!: Phaser.GameObjects.Image;
  private propWatch!: Phaser.GameObjects.Sprite;
  private propInkwell!: Phaser.GameObjects.Sprite;
  private propWeight!: Phaser.GameObjects.Sprite;
  private supervisor!: Phaser.GameObjects.Image;
  private magnifier!: Phaser.GameObjects.Image;

  private dustMotes: DustMote[] = [];
  private pointerTarget = { x: 640, y: 360 };
  private hasPointer = false;
  private isCoarsePointer = false;

  private pressSpinTime = 0;
  private rollerBaseY = 48;
  private supervisorTimer = 0;
  private supervisorPinned = false;
  private supervisorTargetX = 2000;
  private supervisorBaseY = 480;
  private elapsed = 0;
  private onReadyCallback?: () => void;

  constructor() {
    super({ key: 'DeskScene' });
  }

  setReadyCallback(cb: () => void): void {
    this.onReadyCallback = cb;
  }

  preload(): void {
    this.load.image('copy_desk', 'assets/backgrounds/copy_desk.png');
    this.load.image('supervisor', 'assets/sprites/supervisor.png');
    this.load.image('magnifier_pencil', 'assets/sprites/magnifier_pencil.png');
    this.load.image('press_roller', 'assets/sprites/press_roller.png');
    this.load.spritesheet('desk_props', 'assets/sprites/desk_props_sheet_4x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
  }

  create(): void {
    this.elapsed = 0;
    this.pressSpinTime = 0;
    this.supervisorTimer = 0;
    this.supervisorPinned = false;
    this.dustMotes = [];
    this.isCoarsePointer =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: coarse)').matches === true;

    this.ensureParticleTextures();

    const w = this.scale.width;
    const h = this.scale.height;

    this.bg = this.add.image(w / 2, h / 2, 'copy_desk').setDepth(0);

    // Desk props around the wooden/felt border
    this.propWatch = this.add.sprite(0, 0, 'desk_props', 0).setDepth(3).setAlpha(0.95);
    this.propInkwell = this.add.sprite(0, 0, 'desk_props', 1).setDepth(3).setAlpha(0.95);
    this.propWeight = this.add.sprite(0, 0, 'desk_props', 2).setDepth(3).setAlpha(0.95);

    // Top rotary press roller cylinder
    this.rollerTop = this.add.image(w / 2, 48, 'press_roller').setDepth(5);

    // Subtle floating dust motes in the warm banker's lamp glow
    for (let i = 0; i < 18; i++) {
      const mote = this.add
        .circle(
          Phaser.Math.Between(Math.round(w * 0.12), Math.round(w * 0.88)),
          Phaser.Math.Between(Math.round(h * 0.1), Math.round(h * 0.85)),
          Phaser.Math.FloatBetween(1.4, 3.2),
          0xffe6a3,
          0.25
        )
        .setDepth(4);
      this.dustMotes.push({
        sprite: mote,
        vx: Phaser.Math.FloatBetween(-9, 9),
        vy: Phaser.Math.FloatBetween(-5, 6),
        baseAlpha: Phaser.Math.FloatBetween(0.14, 0.36),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }

    // Newsroom Supervisor (slides in from right edge when stress rises)
    this.supervisor = this.add
      .image(w + 260, h * 0.7, 'supervisor')
      .setOrigin(0.5, 1)
      .setDepth(15);

    // Red-pencil magnifier tool following pointer
    this.magnifier = this.add
      .image(w * 0.72, h * 0.65, 'magnifier_pencil')
      .setOrigin(0.28, 0.25)
      .setDepth(20)
      .setAlpha(this.isCoarsePointer ? 0 : 0.92);

    this.layoutScene(w, h);

    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);

    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
    });

    this.onReadyCallback?.();
  }

  private ensureParticleTextures(): void {
    if (!this.textures.exists('gold_spark')) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0xffe17d, 1);
      g.fillCircle(8, 8, 7);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(8, 8, 3);
      g.generateTexture('gold_spark', 16, 16);
      g.destroy();
    }
    if (!this.textures.exists('red_spark')) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0xd92b2b, 1);
      g.fillCircle(6, 6, 5);
      g.generateTexture('red_spark', 12, 12);
      g.destroy();
    }
    if (!this.textures.exists('ink_mist')) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0x2a241d, 0.75);
      g.fillCircle(10, 10, 9);
      g.generateTexture('ink_mist', 20, 20);
      g.destroy();
    }
  }

  private layoutScene(w: number, h: number): void {
    if (!this.bg) return;

    // Cover viewport with copy desk background
    const scaleX = w / this.bg.width;
    const scaleY = h / this.bg.height;
    const coverScale = Math.max(scaleX, scaleY);
    this.bg.setPosition(w / 2, h / 2).setScale(coverScale);

    // Rotary press roller centered near the top edge under the HUD
    const rollerTargetW = Math.min(w * 0.72, 740);
    const rollerScale = rollerTargetW / this.rollerTop.width;
    this.rollerBaseY = Math.max(66, h * 0.105);
    this.rollerTop.setPosition(w / 2, this.rollerBaseY).setScale(rollerScale);

    // Desk props tucked gracefully into the outer desk margins
    const compact = w < 900 || h < 500;
    const propScale = compact ? 0.24 : 0.34;
    this.propWatch.setPosition(Math.max(48, w * 0.065), Math.max(115, h * 0.22)).setScale(propScale).setAngle(-10);
    this.propInkwell.setPosition(Math.max(48, w * 0.06), h - Math.max(92, h * 0.16)).setScale(propScale * 0.95).setAngle(6);
    this.propWeight.setPosition(w - Math.max(54, w * 0.065), Math.max(122, h * 0.24)).setScale(propScale * 0.96);

    // Supervisor anchored at bottom-right
    const supScale = compact ? 0.38 : 0.56;
    this.supervisorBaseY = h - 42;
    this.supervisor.setScale(supScale);
    if (!this.supervisorPinned && this.supervisorTimer <= 0) {
      this.supervisorTargetX = w + 220;
      this.supervisor.setPosition(this.supervisorTargetX, this.supervisorBaseY);
    } else {
      this.supervisorTargetX = w - (compact ? 92 : 138);
      this.supervisor.setY(this.supervisorBaseY);
    }

    // Magnifier scale
    const magScale = compact ? 0.36 : 0.48;
    this.magnifier.setScale(magScale);
  }

  setPointerScreenPosition(clientX: number, clientY: number): void {
    this.hasPointer = true;
    this.pointerTarget.x = clientX;
    this.pointerTarget.y = clientY;
  }

  setDeskMagnifierVisible(visible: boolean): void {
    if (this.magnifier) {
      this.magnifier.setVisible(visible);
    }
  }

  pulseMagnifierMark(): void {
    if (!this.magnifier || this.isCoarsePointer) return;
    this.tweens.killTweensOf(this.magnifier);
    this.tweens.add({
      targets: this.magnifier,
      angle: -16,
      duration: 90,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  emitGoldBurst(x: number, y: number): void {
    if (!this.textures.exists('gold_spark')) return;
    const emitter = this.add.particles(x, y, 'gold_spark', {
      speed: { min: 45, max: 175 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.95, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: { min: 420, max: 820 },
      gravityY: 60,
      quantity: 20,
      emitting: false,
    });
    emitter.setDepth(25);
    emitter.explode(22);
    this.time.delayedCall(900, () => emitter.destroy());
  }

  emitRedBurst(x: number, y: number): void {
    if (!this.textures.exists('red_spark')) return;
    const emitter = this.add.particles(x, y, 'red_spark', {
      speed: { min: 55, max: 145 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.9, end: 0 },
      alpha: { start: 0.95, end: 0 },
      lifespan: 420,
      quantity: 14,
      emitting: false,
    });
    emitter.setDepth(25);
    emitter.explode(14);
    this.time.delayedCall(500, () => emitter.destroy());
    this.cameras.main.shake(180, 0.0045);
  }

  triggerSupervisorRush(pinOnScreen: boolean): void {
    const w = this.scale.width;
    const compact = w < 900 || this.scale.height < 500;
    this.supervisorPinned = pinOnScreen;
    this.supervisorTimer = pinOnScreen ? 999 : 3.4;
    this.supervisorTargetX = w - (compact ? 92 : 138);
    this.cameras.main.shake(220, 0.0055);
  }

  dismissSupervisor(): void {
    this.supervisorPinned = false;
    this.supervisorTimer = 0;
    this.supervisorTargetX = this.scale.width + 240;
  }

  triggerPressRun(): void {
    this.pressSpinTime = 2.2;
    this.cameras.main.shake(320, 0.006);

    const w = this.scale.width;
    const y = this.rollerBaseY + 12;

    if (this.textures.exists('ink_mist')) {
      const mist = this.add.particles(w / 2, y, 'ink_mist', {
        x: { min: -w * 0.28, max: w * 0.28 },
        speedY: { min: 35, max: 115 },
        speedX: { min: -40, max: 40 },
        scale: { start: 0.7, end: 1.8 },
        alpha: { start: 0.5, end: 0 },
        lifespan: 700,
        frequency: 45,
        quantity: 3,
      });
      mist.setDepth(18);
      this.time.delayedCall(1550, () => {
        mist.stop();
        this.time.delayedCall(750, () => mist.destroy());
      });
    }

    if (this.textures.exists('gold_spark')) {
      const gold = this.add.particles(w / 2, y, 'gold_spark', {
        x: { min: -w * 0.25, max: w * 0.25 },
        speedY: { min: 60, max: 190 },
        speedX: { min: -70, max: 70 },
        scale: { start: 0.9, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: 800,
        frequency: 60,
        quantity: 2,
      });
      gold.setDepth(19);
      this.time.delayedCall(1450, () => {
        gold.stop();
        this.time.delayedCall(850, () => gold.destroy());
      });
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.elapsed += dt;

    const w = this.scale.width;
    const h = this.scale.height;

    // Gentle dust mote drift
    for (const m of this.dustMotes) {
      m.sprite.x += m.vx * dt;
      m.sprite.y += m.vy * dt;
      m.sprite.alpha = m.baseAlpha + Math.sin(this.elapsed * 1.4 + m.phase) * 0.09;
      if (m.sprite.x < -10) m.sprite.x = w + 10;
      if (m.sprite.x > w + 10) m.sprite.x = -10;
      if (m.sprite.y < -10) m.sprite.y = h + 10;
      if (m.sprite.y > h + 10) m.sprite.y = -10;
    }

    // Rotary press roller animation
    if (this.pressSpinTime > 0) {
      this.pressSpinTime = Math.max(0, this.pressSpinTime - dt);
      const jitter = Math.sin(this.elapsed * 58) * 3.5;
      const scaleYWave = 1 + Math.sin(this.elapsed * 42) * 0.045;
      this.rollerTop.setY(this.rollerBaseY + jitter);
      this.rollerTop.scaleY = Math.abs(this.rollerTop.scaleX) * scaleYWave;
    } else {
      const idleHum = Math.sin(this.elapsed * 3.2) * 0.8;
      this.rollerTop.setY(this.rollerBaseY + idleHum);
      this.rollerTop.scaleY = Math.abs(this.rollerTop.scaleX);
    }

    // Supervisor slide & bob
    if (!this.supervisorPinned && this.supervisorTimer > 0) {
      this.supervisorTimer -= dt;
      if (this.supervisorTimer <= 0) {
        this.supervisorTargetX = w + 240;
      }
    }
    this.supervisor.x = Phaser.Math.Linear(this.supervisor.x, this.supervisorTargetX, Math.min(1, dt * 8));
    if (this.supervisorTimer > 0 || this.supervisorPinned) {
      this.supervisor.y = this.supervisorBaseY + Math.sin(this.elapsed * 14) * 3.5;
    }

    // Resting desk magnifier subtle idle sheen (DOM follower handles active galley inspection)
    if (this.magnifier) {
      this.magnifier.x = w - Math.max(76, w * 0.08);
      this.magnifier.y = h - Math.max(106, h * 0.17) + Math.sin(this.elapsed * 1.6) * 2;
    }
  }
}
