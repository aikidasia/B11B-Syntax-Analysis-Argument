import Phaser from 'phaser';

interface DustMote {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  baseAlpha: number;
  phase: number;
}

export class DeskScene extends Phaser.Scene {
  private deskBg!: Phaser.GameObjects.Image;
  private scalesContainer!: Phaser.GameObjects.Container;
  private scalesGlow!: Phaser.GameObjects.Image;
  private scalesStand!: Phaser.GameObjects.Image;
  private scalesBeam!: Phaser.GameObjects.Graphics;
  private leftPan!: Phaser.GameObjects.Image;
  private rightPan!: Phaser.GameObjects.Image;

  private gavelContainer!: Phaser.GameObjects.Container;
  private gavelBlock!: Phaser.GameObjects.Image;
  private gavelMallet!: Phaser.GameObjects.Image;

  private dustMotes: DustMote[] = [];
  private sparkParticles: Array<{
    sprite: Phaser.GameObjects.Image;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    spin: number;
  }> = [];

  private scaleAngle = -0.18;
  private scaleTarget = -0.18;
  private scaleVel = 0;
  private panSwing = 0;
  private beamHalfLen = 68;
  private beamPivotY = -126;
  private isBalanced = false;
  private gavelSlamming = false;
  private elapsed = 0;

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private onReadyCallback?: () => void;

  constructor() {
    super({ key: 'DeskScene' });
  }

  public setOnReady(cb: () => void): void {
    this.onReadyCallback = cb;
  }

  public preload(): void {
    this.load.image('desk_bg', 'assets/backgrounds/desk_mahogany.png');
    this.load.image('gavel_mallet', 'assets/sprites/gavel_mallet.png');
    this.load.image('gavel_block', 'assets/sprites/gavel_block.png');
    this.load.image('scales_stand', 'assets/sprites/scales_stand.png');
    this.load.image('scales_pan', 'assets/sprites/scales_pan.png');
    this.load.image('wax_seal', 'assets/sprites/wax_seal.png');
  }

  public create(): void {
    this.scaleAngle = -0.18;
    this.scaleTarget = -0.18;
    this.scaleVel = 0;
    this.panSwing = 0;
    this.isBalanced = false;
    this.gavelSlamming = false;
    this.dustMotes = [];
    this.sparkParticles = [];

    this.ensureProceduralTextures();

    const w = this.scale.width;
    const h = this.scale.height;

    this.deskBg = this.add.image(w / 2, h / 2, 'desk_bg').setOrigin(0.5);

    // Build Scales of Justice assembly (left wing)
    this.scalesContainer = this.add.container(0, 0);
    this.scalesGlow = this.add
      .image(0, -85, 'warm_glow')
      .setOrigin(0.5)
      .setAlpha(0.18)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.scalesStand = this.add.image(0, 0, 'scales_stand').setOrigin(0.5, 0.92);
    this.scalesBeam = this.add.graphics();
    this.leftPan = this.add.image(-68, -126, 'scales_pan').setOrigin(0.5, 0.06);
    this.rightPan = this.add.image(68, -126, 'scales_pan').setOrigin(0.5, 0.06);
    this.scalesContainer.add([
      this.scalesGlow,
      this.scalesStand,
      this.leftPan,
      this.rightPan,
      this.scalesBeam
    ]);

    // Build Gavel & Sounding Block assembly (right wing)
    this.gavelContainer = this.add.container(0, 0);
    this.gavelBlock = this.add.image(0, 26, 'gavel_block').setOrigin(0.5);
    this.gavelMallet = this.add.image(16, -24, 'gavel_mallet').setOrigin(0.62, 0.62);
    this.gavelMallet.setAngle(14);
    this.gavelContainer.add([this.gavelBlock, this.gavelMallet]);

    // Ambient golden lamp dust motes
    for (let i = 0; i < 18; i++) {
      const sprite = this.add
        .image(Math.random() * w, Math.random() * h, 'dust_dot')
        .setBlendMode(Phaser.BlendModes.ADD);
      const scale = 0.25 + Math.random() * 0.55;
      sprite.setScale(scale);
      const baseAlpha = 0.08 + Math.random() * 0.16;
      sprite.setAlpha(baseAlpha);
      this.dustMotes.push({
        sprite,
        vx: (Math.random() - 0.5) * 9,
        vy: -3 - Math.random() * 6,
        baseAlpha,
        phase: Math.random() * Math.PI * 2
      });
    }

    this.layoutDesk(w, h);
    this.redrawScalesBeam();

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutDesk(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
    });

    this.onReadyCallback?.();
  }

  private ensureProceduralTextures(): void {
    if (!this.textures.exists('dust_dot')) {
      const canvasTex = this.textures.createCanvas('dust_dot', 24, 24);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        const grad = ctx.createRadialGradient(12, 12, 1, 12, 12, 11);
        grad.addColorStop(0, 'rgba(255, 235, 175, 1)');
        grad.addColorStop(0.5, 'rgba(233, 194, 105, 0.45)');
        grad.addColorStop(1, 'rgba(233, 194, 105, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 24, 24);
        canvasTex.refresh();
      }
    }

    if (!this.textures.exists('warm_glow')) {
      const canvasTex = this.textures.createCanvas('warm_glow', 256, 256);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
        grad.addColorStop(0, 'rgba(248, 212, 122, 0.95)');
        grad.addColorStop(0.45, 'rgba(216, 168, 72, 0.35)');
        grad.addColorStop(1, 'rgba(180, 120, 40, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);
        canvasTex.refresh();
      }
    }
  }

  private layoutDesk(w: number, h: number): void {
    if (!this.deskBg) return;

    // Cover viewport with mahogany desk background
    const bgScale = Math.max(w / this.deskBg.width, h / this.deskBg.height);
    this.deskBg.setPosition(w / 2, h / 2).setScale(bgScale);

    // Hide/fade side props gracefully only on very narrow screens where cards need full width
    const showWings = w >= 860;
    const wingAlpha = showWings ? 1 : 0.22;

    const unit = Phaser.Math.Clamp(Math.min(w / 1280, h / 720), 0.56, 1.15);

    // Scales of Justice on left mahogany wing
    const scalesX = showWings ? Math.max(74, w * 0.088) : 56;
    const scalesY = h * 0.67;
    this.scalesContainer.setPosition(scalesX, scalesY).setAlpha(wingAlpha);

    const standScale = 0.44 * unit;
    this.scalesStand.setScale(standScale);
    this.scalesGlow.setScale(1.05 * unit).setPosition(0, -100 * unit);

    this.beamHalfLen = 62 * unit;
    this.beamPivotY = -142 * unit;

    const panScale = 0.34 * unit;
    this.leftPan.setScale(panScale);
    this.rightPan.setScale(panScale);

    // Gavel & Sounding Block on right mahogany wing
    const gavelX = showWings ? Math.min(w - 78, w * 0.912) : w - 56;
    const gavelY = h * 0.57;
    this.gavelContainer.setPosition(gavelX, gavelY).setAlpha(wingAlpha);

    this.gavelBlock.setScale(0.32 * unit).setPosition(0, 26 * unit);
    if (!this.gavelSlamming) {
      this.gavelMallet.setScale(0.36 * unit).setPosition(14 * unit, -28 * unit);
    }

    this.redrawScalesBeam();
  }

  public setScaleTilt(targetRad: number, impulseVel = 0): void {
    this.scaleTarget = Phaser.Math.Clamp(targetRad, -0.38, 0.38);
    this.scaleVel += impulseVel;
    this.isBalanced = Math.abs(this.scaleTarget) < 0.015;
  }

  public getScaleTilt(): number {
    return this.scaleAngle;
  }

  public celebrateBalance(): void {
    this.scaleTarget = 0;
    this.scaleVel = 0.45;
    this.isBalanced = true;
    this.spawnSparks(this.scalesContainer.x, this.scalesContainer.y + this.beamPivotY, 16, 0xf6d884);
  }

  public triggerGavelSlam(onImpact?: () => void, onComplete?: () => void): void {
    if (this.gavelSlamming) {
      onImpact?.();
      onComplete?.();
      return;
    }
    this.gavelSlamming = true;

    const w = this.scale.width;
    const h = this.scale.height;
    const unit = Phaser.Math.Clamp(Math.min(w / 1280, h / 720), 0.56, 1.15);

    // Bring gavel slightly more prominent during slam on narrow screens
    const origAlpha = this.gavelContainer.alpha;
    this.gavelContainer.setAlpha(1);

    const restX = 14 * unit;
    const restY = -28 * unit;
    const strikeX = 4 * unit;
    const strikeY = 14 * unit;

    // 1. Anticipation lift
    this.tweens.add({
      targets: this.gavelMallet,
      x: restX + 18 * unit,
      y: restY - 46 * unit,
      angle: 54,
      scaleX: 0.41 * unit,
      scaleY: 0.41 * unit,
      duration: 210,
      ease: 'Quad.easeOut',
      onComplete: () => {
        // 2. Fast slam onto sounding block
        this.tweens.add({
          targets: this.gavelMallet,
          x: strikeX,
          y: strikeY,
          angle: -16,
          scaleX: 0.35 * unit,
          scaleY: 0.35 * unit,
          duration: 105,
          ease: 'Cubic.easeIn',
          onComplete: () => {
            onImpact?.();
            this.cameras.main.shake(220, 0.0075);

            const impactWorldX = this.gavelContainer.x;
            const impactWorldY = this.gavelContainer.y + 26 * unit;
            this.spawnShockwave(impactWorldX, impactWorldY, unit);
            this.spawnSparks(impactWorldX, impactWorldY, 24, 0xf7d680);

            // 3. Natural recoil and settle
            this.tweens.add({
              targets: this.gavelMallet,
              x: restX + 4 * unit,
              y: restY - 12 * unit,
              angle: 22,
              scaleX: 0.36 * unit,
              scaleY: 0.36 * unit,
              duration: 140,
              ease: 'Quad.easeOut',
              onComplete: () => {
                this.tweens.add({
                  targets: this.gavelMallet,
                  x: restX,
                  y: restY,
                  angle: 14,
                  duration: 200,
                  ease: 'Sine.easeInOut',
                  onComplete: () => {
                    this.gavelSlamming = false;
                    this.gavelContainer.setAlpha(origAlpha);
                    onComplete?.();
                  }
                });
              }
            });
          }
        });
      }
    });
  }

  private spawnShockwave(x: number, y: number, unit: number): void {
    for (let i = 0; i < 2; i++) {
      const ring = this.add.circle(x, y, 16 * unit, 0xf3d47c, 0);
      ring.setStrokeStyle(3 - i, 0xf3d47c, 0.85 - i * 0.25);
      this.tweens.add({
        targets: ring,
        radius: (88 + i * 32) * unit,
        alpha: 0,
        duration: 420 + i * 140,
        delay: i * 55,
        ease: 'Cubic.easeOut',
        onComplete: () => ring.destroy()
      });
    }
  }

  private spawnSparks(x: number, y: number, count: number, tint: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 70 + Math.random() * 170;
      const sprite = this.add
        .image(x, y, 'dust_dot')
        .setTint(tint)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(0.35 + Math.random() * 0.55);
      this.sparkParticles.push({
        sprite,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        spin: (Math.random() - 0.5) * 6
      });
    }
  }

  private redrawScalesBeam(): void {
    if (!this.scalesBeam) return;
    this.scalesBeam.clear();

    const cos = Math.cos(this.scaleAngle);
    const sin = Math.sin(this.scaleAngle);
    const lx = -this.beamHalfLen * cos;
    const ly = this.beamPivotY - this.beamHalfLen * sin;
    const rx = this.beamHalfLen * cos;
    const ry = this.beamPivotY + this.beamHalfLen * sin;

    // Shadow under crossbar
    this.scalesBeam.lineStyle(6, 0x1a0c05, 0.45);
    this.scalesBeam.beginPath();
    this.scalesBeam.moveTo(lx, ly + 3);
    this.scalesBeam.lineTo(rx, ry + 3);
    this.scalesBeam.strokePath();

    // Burnished antique brass beam
    this.scalesBeam.lineStyle(5, 0xb88b35, 1);
    this.scalesBeam.beginPath();
    this.scalesBeam.moveTo(lx, ly);
    this.scalesBeam.lineTo(rx, ry);
    this.scalesBeam.strokePath();

    // Specular gold highlight along top edge of beam
    this.scalesBeam.lineStyle(2, 0xf3da8e, 0.9);
    this.scalesBeam.beginPath();
    this.scalesBeam.moveTo(lx * 0.92, ly - 1.5);
    this.scalesBeam.lineTo(rx * 0.92, ry - 1.5);
    this.scalesBeam.strokePath();

    // Center fulcrum medallion & end hooks
    this.scalesBeam.fillStyle(0xe8c369, 1);
    this.scalesBeam.fillCircle(0, this.beamPivotY, 6.5);
    this.scalesBeam.lineStyle(2, 0x5c3e10, 1);
    this.scalesBeam.strokeCircle(0, this.beamPivotY, 6.5);

    this.scalesBeam.fillStyle(0xd9ae52, 1);
    this.scalesBeam.fillCircle(lx, ly, 4);
    this.scalesBeam.fillCircle(rx, ry, 4);

    // Position hanging pans at beam ends with subtle pendulum sway
    this.leftPan.setPosition(lx, ly + 2).setRotation(this.panSwing);
    this.rightPan.setPosition(rx, ry + 2).setRotation(this.panSwing);
  }

  public simStep(dt: number): void {
    const clampedDt = Math.min(dt, 0.05);
    this.elapsed += clampedDt;

    // Damped spring physics for Scales of Justice
    const stiffness = 26;
    const damping = 5.4;
    const subtleIdle = this.isBalanced ? 0 : Math.sin(this.elapsed * 1.6) * 0.014;
    const accel = (this.scaleTarget + subtleIdle - this.scaleAngle) * stiffness - this.scaleVel * damping;
    this.scaleVel += accel * clampedDt;
    this.scaleAngle += this.scaleVel * clampedDt;
    this.panSwing = Phaser.Math.Linear(this.panSwing, -this.scaleVel * 0.14, Math.min(1, clampedDt * 10));

    this.redrawScalesBeam();

    // Warm glow pulse when balanced
    const targetGlow = this.isBalanced ? 0.42 + Math.sin(this.elapsed * 3.2) * 0.08 : 0.14;
    this.scalesGlow.setAlpha(Phaser.Math.Linear(this.scalesGlow.alpha, targetGlow, Math.min(1, clampedDt * 5)));

    // Drift ambient dust motes
    const w = this.scale.width;
    const h = this.scale.height;
    for (const mote of this.dustMotes) {
      mote.sprite.x += mote.vx * clampedDt;
      mote.sprite.y += mote.vy * clampedDt;
      mote.sprite.setAlpha(mote.baseAlpha * (0.65 + 0.35 * Math.sin(this.elapsed * 1.4 + mote.phase)));
      if (mote.sprite.y < -20) {
        mote.sprite.y = h + 20;
        mote.sprite.x = Math.random() * w;
      }
      if (mote.sprite.x < -20) mote.sprite.x = w + 20;
      if (mote.sprite.x > w + 20) mote.sprite.x = -20;
    }

    // Update impact spark particles
    for (let i = this.sparkParticles.length - 1; i >= 0; i--) {
      const p = this.sparkParticles[i];
      p.life += clampedDt;
      if (p.life >= p.maxLife) {
        p.sprite.destroy();
        this.sparkParticles.splice(i, 1);
        continue;
      }
      p.vy += 260 * clampedDt;
      p.sprite.x += p.vx * clampedDt;
      p.sprite.y += p.vy * clampedDt;
      p.sprite.rotation += p.spin * clampedDt;
      const t = 1 - p.life / p.maxLife;
      p.sprite.setAlpha(t * 0.95);
    }
  }

  public update(_time: number, delta: number): void {
    this.simStep(delta / 1000);
  }
}
