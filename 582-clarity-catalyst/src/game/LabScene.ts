import Phaser from 'phaser';

export interface LabSceneCallbacks {
  onStep: (dtSeconds: number) => void;
  onReady: () => void;
}

interface AmbientMote {
  sprite: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  baseAlpha: number;
  phase: number;
}

export class LabScene extends Phaser.Scene {
  private callbacks: LabSceneCallbacks;
  private bgImage: Phaser.GameObjects.Image | null = null;
  private leftGlow: Phaser.GameObjects.Image | null = null;
  private rightGlow: Phaser.GameObjects.Image | null = null;
  private motes: AmbientMote[] = [];
  private elapsed = 0;
  private clarityRatio = 0.2;
  private espressoActive = false;

  constructor(callbacks: LabSceneCallbacks) {
    super({ key: 'LabScene' });
    this.callbacks = callbacks;
  }

  public preload(): void {
    this.load.image('lab_bench', 'assets/backgrounds/lab_bench.png');
    this.load.image('scalpel_badge', 'assets/sprites/scalpel_badge.png');
    this.load.image('espresso_cup', 'assets/sprites/espresso_cup.png');
    this.load.image('typo_gremlin', 'assets/sprites/typo_gremlin.png');
  }

  public create(): void {
    this.motes = [];
    this.elapsed = 0;

    // Create tiny soft glow texture for particles if not already created
    if (!this.textures.exists('spark_dot')) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0xffffff, 1);
      g.fillCircle(8, 8, 7);
      g.generateTexture('spark_dot', 16, 16);
      g.destroy();
    }

    // Create smooth radial-gradient glow texture for lab flasks (no hard edges)
    if (!this.textures.exists('soft_radial_glow')) {
      const canvasTex = this.textures.createCanvas('soft_radial_glow', 256, 256);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
        grad.addColorStop(0, 'rgba(255,255,255,0.65)');
        grad.addColorStop(0.45, 'rgba(255,255,255,0.22)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);
        canvasTex.refresh();
      }
    }

    this.bgImage = this.add.image(0, 0, 'lab_bench').setOrigin(0.5, 0.5).setDepth(0);

    // Soft atmospheric glows aligned to the lab flasks on left & right shelves
    this.leftGlow = this.add
      .image(0, 0, 'soft_radial_glow')
      .setTint(0x38e8ff)
      .setAlpha(0.24)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(1);

    this.rightGlow = this.add
      .image(0, 0, 'soft_radial_glow')
      .setTint(0xffb84d)
      .setAlpha(0.24)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(1);

    // Floating editorial-lab data/dust motes
    const w = this.scale.width || 1280;
    const h = this.scale.height || 720;
    for (let i = 0; i < 24; i++) {
      const isCyan = i % 3 !== 0;
      const arc = this.add
        .circle(
          Phaser.Math.Between(0, w),
          Phaser.Math.Between(0, h),
          Phaser.Math.FloatBetween(1.4, 3.2),
          isCyan ? 0x38e8ff : 0xffb84d,
          Phaser.Math.FloatBetween(0.18, 0.55)
        )
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(2);
      this.motes.push({
        sprite: arc,
        vx: Phaser.Math.FloatBetween(-10, 10),
        vy: Phaser.Math.FloatBetween(-18, -6),
        baseAlpha: arc.alpha,
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }

    this.layout(this.scale.width, this.scale.height);
    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
    });

    this.callbacks.onReady();
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.layout(gameSize.width, gameSize.height);
  }

  private layout(width: number, height: number): void {
    const w = Math.max(1, width);
    const h = Math.max(1, height);

    if (this.bgImage) {
      const tex = this.bgImage.texture.getSourceImage() as HTMLImageElement | null;
      const imgW = tex?.width || 2048;
      const imgH = tex?.height || 1024;
      const scale = Math.max(w / imgW, h / imgH);
      this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(scale);
    }

    const glowSize = Math.min(w, h) * 0.65;
    if (this.leftGlow) {
      this.leftGlow.setPosition(w * 0.06, h * 0.52).setDisplaySize(glowSize, glowSize);
    }

    if (this.rightGlow) {
      this.rightGlow.setPosition(w * 0.94, h * 0.52).setDisplaySize(glowSize, glowSize);
    }
  }

  public setLabMood(clarityRatio: number, espressoActive: boolean): void {
    this.clarityRatio = Phaser.Math.Clamp(clarityRatio, 0, 1);
    this.espressoActive = espressoActive;
  }

  public emitBurst(normX: number, normY: number, color: number, count = 18): void {
    if (!this.scene.isActive()) return;
    const x = Phaser.Math.Clamp(normX, 0.05, 0.95) * this.scale.width;
    const y = Phaser.Math.Clamp(normY, 0.05, 0.95) * this.scale.height;

    const emitter = this.add.particles(x, y, 'spark_dot', {
      speed: { min: 70, max: 230 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.75, end: 0 },
      alpha: { start: 0.95, end: 0 },
      tint: color,
      lifespan: { min: 320, max: 620 },
      blendMode: 'ADD',
      emitting: false,
    });
    emitter.setDepth(10);
    emitter.explode(count);
    this.time.delayedCall(750, () => emitter.destroy());
  }

  public pulseCamera(intensity = 0.004, duration = 120): void {
    if (!this.scene.isActive() || !this.cameras?.main) return;
    this.cameras.main.shake(duration, intensity);
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.elapsed += dt;

    const w = this.scale.width || 1280;
    const h = this.scale.height || 720;

    // Breathing flask glow scaled by clarity progress & espresso boost
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * (this.espressoActive ? 5.0 : 2.2));
    if (this.leftGlow) {
      this.leftGlow.setAlpha(0.18 + this.clarityRatio * 0.22 + pulse * 0.08);
      this.leftGlow.setTint(this.espressoActive ? 0xffb84d : 0x38e8ff);
    }
    if (this.rightGlow) {
      this.rightGlow.setAlpha(0.18 + this.clarityRatio * 0.2 + (1 - pulse) * 0.08);
      this.rightGlow.setTint(this.clarityRatio >= 0.8 ? 0x34f5a8 : 0xffb84d);
    }

    for (const m of this.motes) {
      m.sprite.x += m.vx * dt;
      m.sprite.y += m.vy * dt;
      m.sprite.alpha = m.baseAlpha * (0.65 + 0.35 * Math.sin(this.elapsed * 2.5 + m.phase));
      if (m.sprite.y < -10) {
        m.sprite.y = h + 10;
        m.sprite.x = Phaser.Math.Between(0, w);
      }
      if (m.sprite.x < -10) m.sprite.x = w + 10;
      if (m.sprite.x > w + 10) m.sprite.x = -10;
    }

    this.callbacks.onStep(dt);
  }
}
