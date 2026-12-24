import Phaser from 'phaser';
import { RHYME_COLORS } from './poems';
import { LineVisualRect, LoomBridge, RhymeLetter } from './types';

interface PulseWave {
  lineIndex: number;
  x: number;
  y: number;
  leftX: number;
  rightX: number;
  color: number;
  glow: number;
  age: number;
  maxAge: number;
}

interface SparkMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  alpha: number;
  age: number;
  maxAge: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
}

interface ShuttleSweep {
  y: number;
  startX: number;
  endX: number;
  progress: number;
  duration: number;
  color: number;
}

export function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (k: string) => Record<string, unknown> } })
    ?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite') as
    | { _renderOptions?: { wrapFrame?: boolean } }
    | undefined;
  const texturer = nodes?.getNode?.('TexturerTileSprite') as
    | {
        _hwRepeatPatched?: boolean;
        run?: (ctx: unknown, go: { isCropped?: boolean }, el: unknown) => void;
        frame?: {
          source?: { glTexture?: { wrapS?: number; wrapT?: number } };
          u0: number;
          v0: number;
          u1: number;
          v1: number;
        };
        uvMatrix?: { quad: number[] };
      }
    | undefined;
  if (!submitter || !texturer || texturer._hwRepeatPatched || !texturer.run) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (ctx: unknown, go: { isCropped?: boolean }, el: unknown) {
    origRun.call(this, ctx, go, el);
    const f = this.frame;
    const glTex = f?.source?.glTexture;
    const hwRepeat =
      !go.isCropped &&
      glTex?.wrapS === Phaser.Textures.WrapMode.REPEAT &&
      glTex?.wrapT === Phaser.Textures.WrapMode.REPEAT &&
      f?.u0 === 0 &&
      f?.v0 === 1 &&
      f?.u1 === 1 &&
      f?.v1 === 0;
    if (submitter._renderOptions) {
      submitter._renderOptions.wrapFrame = !hwRepeat;
    }
    if (hwRepeat && this.uvMatrix?.quad) {
      const q = this.uvMatrix.quad;
      q[1] = 1 - q[1];
      q[3] = 1 - q[3];
      q[5] = 1 - q[5];
      q[7] = 1 - q[7];
    }
  };
}

export class LoomScene extends Phaser.Scene implements LoomBridge {
  private linenTile!: Phaser.GameObjects.TileSprite;
  private frameGfx!: Phaser.GameObjects.Graphics;
  private threadGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private corners: Phaser.GameObjects.Image[] = [];
  private shuttle!: Phaser.GameObjects.Image;

  private lineRects: LineVisualRect[] = [];
  private illuminatedCount = 0;
  private elapsed = 0;
  private borderFlashAge = 99;

  private pulseWaves: PulseWave[] = [];
  private sparks: SparkMote[] = [];
  private ambientMotes: AmbientMote[] = [];
  private shuttleQueue: ShuttleSweep[] = [];
  private activeShuttle: ShuttleSweep | null = null;

  private onReadyCallback?: () => void;

  constructor(onReady?: () => void) {
    super('LoomScene');
    this.onReadyCallback = onReady;
  }

  preload(): void {
    this.load.image('linen_loom', 'assets/backgrounds/linen_loom.png');
    this.load.image('corner_filigree', 'assets/sprites/corner_filigree.png');
    this.load.image('loom_shuttle', 'assets/sprites/loom_shuttle.png');
    this.load.image('tangle_knot', 'assets/sprites/tangle_knot.png');
    this.load.image('volta_seal', 'assets/sprites/volta_seal.png');
    this.load.image('golden_book_cover', 'assets/sprites/golden_book_cover.png');
  }

  create(): void {
    this.elapsed = 0;
    this.pulseWaves = [];
    this.sparks = [];
    this.shuttleQueue = [];
    this.activeShuttle = null;
    this.corners = [];

    const w = this.scale.width;
    const h = this.scale.height;

    this.linenTile = this.add.tileSprite(0, 0, w, h, 'linen_loom').setOrigin(0, 0).setDepth(0);
    this.threadGfx = this.add.graphics().setDepth(2);
    this.frameGfx = this.add.graphics().setDepth(4);
    this.fxGfx = this.add.graphics().setDepth(6);

    // 4 illuminated gold-leaf corner flourishes
    for (let i = 0; i < 4; i++) {
      const img = this.add.image(0, 0, 'corner_filigree').setOrigin(0, 0).setDepth(5).setAlpha(0.9);
      this.corners.push(img);
    }

    // Carved walnut weaving shuttle (hidden until weaving sweep)
    this.shuttle = this.add
      .image(-200, -200, 'loom_shuttle')
      .setOrigin(0.5, 0.5)
      .setDepth(7)
      .setVisible(false);

    // Seed warm floating gilded dust motes
    this.ambientMotes = [];
    for (let i = 0; i < 28; i++) {
      this.ambientMotes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 14,
        vy: -5 - Math.random() * 10,
        size: 1.5 + Math.random() * 2.4,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.layoutFrame(w, h);

    const handleResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutFrame(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', handleResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', handleResize);
    });

    this.onReadyCallback?.();
  }

  private layoutFrame(w: number, h: number): void {
    if (!this.linenTile) return;
    this.linenTile.setSize(w, h);

    const frameThick = Math.max(10, Math.min(20, Math.round(Math.min(w, h) * 0.024)));
    const cornerSize = Math.max(46, Math.min(92, Math.round(Math.min(w, h) * 0.13)));
    const scale = cornerSize / 256;

    // Top-left
    this.corners[0].setPosition(frameThick - 2, frameThick - 2).setScale(scale, scale).setFlip(false, false);
    // Top-right
    this.corners[1]
      .setPosition(w - frameThick + 2, frameThick - 2)
      .setScale(scale, scale)
      .setFlip(true, false)
      .setOrigin(1, 0);
    // Bottom-left
    this.corners[2]
      .setPosition(frameThick - 2, h - frameThick + 2)
      .setScale(scale, scale)
      .setFlip(false, true)
      .setOrigin(0, 1);
    // Bottom-right
    this.corners[3]
      .setPosition(w - frameThick + 2, h - frameThick + 2)
      .setScale(scale, scale)
      .setFlip(true, true)
      .setOrigin(1, 1);

    const shuttleScale = Math.max(0.24, Math.min(0.42, Math.min(w, h) / 1600));
    this.shuttle.setScale(shuttleScale);
  }

  setLineRects(rects: LineVisualRect[]): void {
    this.lineRects = rects;
  }

  setIlluminatedCount(count: number): void {
    this.illuminatedCount = Math.max(0, Math.min(4, count));
  }

  triggerBeatPulse(lineIndex: number, screenX: number, screenY: number, rhyme: RhymeLetter | null): void {
    const line = this.lineRects.find((r) => r.lineIndex === lineIndex);
    const palette = rhyme ? RHYME_COLORS[rhyme] : { hex: 0xd9a441, glow: 0xffe48f };
    this.pulseWaves.push({
      lineIndex,
      x: screenX,
      y: screenY,
      leftX: line ? line.x : Math.max(40, screenX - 240),
      rightX: line ? line.x + line.width : Math.min(this.scale.width - 40, screenX + 240),
      color: palette.hex,
      glow: palette.glow,
      age: 0,
      maxAge: 0.72,
    });
    this.spawnSparks(screenX, screenY, 10, palette.glow, 90);
  }

  triggerRhymeWeave(lineIndex: number, rhyme: RhymeLetter): void {
    const line = this.lineRects.find((r) => r.lineIndex === lineIndex);
    if (!line) return;
    const palette = RHYME_COLORS[rhyme];
    this.shuttleQueue.push({
      y: line.y + line.height * 0.5,
      startX: line.x - 24,
      endX: line.x + line.width + 24,
      progress: 0,
      duration: 0.45,
      color: palette.glow,
    });
    this.spawnSparks(line.x + line.width - 28, line.y + line.height * 0.5, 16, palette.glow, 130);
  }

  triggerKnotUntie(screenX: number, screenY: number): void {
    this.spawnSparks(screenX, screenY, 18, 0xf7d674, 145);
    this.spawnSparks(screenX, screenY, 8, 0xc93f32, 110);
  }

  triggerVoltaSeal(screenX: number, screenY: number): void {
    this.spawnSparks(screenX, screenY, 26, 0xffe58c, 175);
    this.pulseWaves.push({
      lineIndex: -1,
      x: screenX,
      y: screenY,
      leftX: screenX - 180,
      rightX: screenX + 180,
      color: 0xd9a441,
      glow: 0xfff0a8,
      age: 0,
      maxAge: 0.9,
    });
  }

  triggerStitchBurst(completedCount: number): void {
    this.illuminatedCount = Math.max(this.illuminatedCount, Math.min(4, completedCount));
    this.borderFlashAge = 0;

    // Queue shuttle sweeps across every line + burst golden sparks
    for (const line of this.lineRects) {
      const palette = line.rhyme ? RHYME_COLORS[line.rhyme] : { glow: 0xf7d674 };
      this.shuttleQueue.push({
        y: line.y + line.height * 0.5,
        startX: line.x - 30,
        endX: line.x + line.width + 30,
        progress: 0,
        duration: 0.34,
        color: palette.glow,
      });
      for (let i = 0; i < 4; i++) {
        const sx = line.x + (line.width * (i + 0.5)) / 4;
        this.spawnSparks(sx, line.y + line.height * 0.5, 10, palette.glow, 160);
      }
    }

    // Also burst sparks along the newly illuminated border
    const w = this.scale.width;
    const h = this.scale.height;
    for (let i = 0; i < 36; i++) {
      const angle = (i / 36) * Math.PI * 2;
      const bx = w * 0.5 + Math.cos(angle) * (w * 0.42);
      const by = h * 0.5 + Math.sin(angle) * (h * 0.42);
      this.spawnSparks(bx, by, 2, 0xffe48f, 120);
    }
  }

  private spawnSparks(x: number, y: number, count: number, color: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.35 + Math.random() * 0.75) * speed;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 15,
        size: 2 + Math.random() * 3.2,
        color,
        alpha: 1,
        age: 0,
        maxAge: 0.45 + Math.random() * 0.45,
      });
    }
  }

  stepSim(seconds: number): void {
    const dt = Math.max(0, Math.min(0.1, seconds));
    this.advanceSimulation(dt);
    this.renderVisuals();
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.advanceSimulation(dt);
    this.renderVisuals();
  }

  private advanceSimulation(dt: number): void {
    this.elapsed += dt;
    if (this.borderFlashAge < 2.0) {
      this.borderFlashAge += dt;
    }

    const w = this.scale.width;
    const h = this.scale.height;

    // Ambient golden motes
    for (const m of this.ambientMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < -10) {
        m.y = h + 10;
        m.x = Math.random() * w;
      }
      if (m.x < -10) m.x = w + 10;
      if (m.x > w + 10) m.x = -10;
    }

    // Pulse waves
    for (let i = this.pulseWaves.length - 1; i >= 0; i--) {
      const p = this.pulseWaves[i];
      p.age += dt;
      if (p.age >= p.maxAge) {
        this.pulseWaves.splice(i, 1);
      }
    }

    // Sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.94;
      s.vy = s.vy * 0.94 + 45 * dt;
      s.alpha = Math.max(0, 1 - s.age / s.maxAge);
      if (s.age >= s.maxAge) {
        this.sparks.splice(i, 1);
      }
    }

    // Shuttle glide queue
    if (!this.activeShuttle && this.shuttleQueue.length > 0) {
      this.activeShuttle = this.shuttleQueue.shift() ?? null;
    }
    if (this.activeShuttle) {
      this.activeShuttle.progress += dt / this.activeShuttle.duration;
      const t = Math.min(1, this.activeShuttle.progress);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const sx = Phaser.Math.Linear(this.activeShuttle.startX, this.activeShuttle.endX, eased);
      this.shuttle.setVisible(true).setPosition(sx, this.activeShuttle.y);

      if (Math.random() < 0.65) {
        this.sparks.push({
          x: sx - 16,
          y: this.activeShuttle.y + (Math.random() - 0.5) * 6,
          vx: -25 - Math.random() * 25,
          vy: (Math.random() - 0.5) * 20,
          size: 2.2,
          color: this.activeShuttle.color,
          alpha: 0.9,
          age: 0,
          maxAge: 0.35,
        });
      }

      if (this.activeShuttle.progress >= 1) {
        this.activeShuttle = null;
        if (this.shuttleQueue.length === 0) {
          this.shuttle.setVisible(false);
        }
      }
    }
  }

  private renderVisuals(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    this.threadGfx.clear();
    this.frameGfx.clear();
    this.fxGfx.clear();

    // 1. Subtle vertical warp threads spanning the linen tapestry
    const warpSpacing = 38;
    for (let x = warpSpacing; x < w; x += warpSpacing) {
      const shimmer = 0.05 + 0.03 * Math.sin(this.elapsed * 1.4 + x * 0.02);
      this.threadGfx.lineStyle(1, 0xa87c3b, shimmer);
      this.threadGfx.lineBetween(x, 18, x, h - 18);
    }

    // 2. Horizontal glowing weft threads synced to each poem line
    for (const line of this.lineRects) {
      const cy = line.y + line.height * 0.5;
      const left = Math.max(16, line.x - 14);
      const right = Math.min(w - 16, line.x + line.width + 14);

      if (line.rhyme) {
        const pal = RHYME_COLORS[line.rhyme];
        const pulse = 0.65 + 0.25 * Math.sin(this.elapsed * 3.0 + line.lineIndex * 0.9);
        // Outer soft glow ribbon
        this.threadGfx.lineStyle(12, pal.glow, 0.16 * pulse);
        this.threadGfx.lineBetween(left, cy, right, cy);
        // Core colored silk thread
        this.threadGfx.lineStyle(3.5, pal.hex, 0.78);
        this.threadGfx.lineBetween(left, cy, right, cy);
        // Bright gold inner filament
        this.threadGfx.lineStyle(1.2, 0xfff2c2, 0.55 * pulse);
        this.threadGfx.lineBetween(left, cy - 1, right, cy - 1);
      } else {
        // Unwoven guide thread
        this.threadGfx.lineStyle(1.5, 0x8c6942, 0.24);
        this.threadGfx.lineBetween(left, cy, right, cy);
      }

      if (line.voltaFound) {
        const gPulse = 0.5 + 0.35 * Math.sin(this.elapsed * 4.0);
        this.threadGfx.lineStyle(2, 0xf7d674, 0.55 * gPulse);
        this.threadGfx.strokeRoundedRect(line.x - 3, line.y - 3, line.width + 6, line.height + 6, 13);
      }
    }

    // 3. Carved walnut wooden loom frame & Illuminated Decorative Border (4 segments)
    const frameThick = Math.max(10, Math.min(18, Math.round(Math.min(w, h) * 0.022)));
    this.frameGfx.fillStyle(0x3a2112, 1);
    this.frameGfx.fillRect(0, 0, w, frameThick);
    this.frameGfx.fillRect(0, h - frameThick, w, frameThick);
    this.frameGfx.fillRect(0, 0, frameThick, h);
    this.frameGfx.fillRect(w - frameThick, 0, frameThick, h);

    // Inner bevel gold trim
    this.frameGfx.lineStyle(2, 0x8a5b26, 0.85);
    this.frameGfx.strokeRect(frameThick, frameThick, w - frameThick * 2, h - frameThick * 2);

    // 4 Illuminated Border Segments: Top (1), Right (2), Bottom (3), Left (4)
    const inset = frameThick * 0.5;
    const flashBoost = this.borderFlashAge < 1.4 ? Math.sin((1 - this.borderFlashAge / 1.4) * Math.PI) * 0.5 : 0;
    const segments: Array<{ x1: number; y1: number; x2: number; y2: number; lit: boolean; color: number }> = [
      { x1: frameThick + 28, y1: inset, x2: w - frameThick - 28, y2: inset, lit: this.illuminatedCount >= 1, color: 0xf7c966 },
      { x1: w - inset, y1: frameThick + 28, x2: w - inset, y2: h - frameThick - 28, lit: this.illuminatedCount >= 2, color: 0x74e5e8 },
      { x1: w - frameThick - 28, y1: h - inset, x2: frameThick + 28, y2: h - inset, lit: this.illuminatedCount >= 3, color: 0xe4a8ff },
      { x1: inset, y1: h - frameThick - 28, x2: inset, y2: frameThick + 28, lit: this.illuminatedCount >= 4, color: 0x83e8b0 },
    ];

    segments.forEach((seg, idx) => {
      if (seg.lit) {
        const glowAlpha = Math.min(1, 0.52 + 0.25 * Math.sin(this.elapsed * 3.2 + idx) + flashBoost);
        this.frameGfx.lineStyle(8, 0xf7d674, glowAlpha * 0.35);
        this.frameGfx.lineBetween(seg.x1, seg.y1, seg.x2, seg.y2);
        this.frameGfx.lineStyle(3, 0xfff0b3, 0.92);
        this.frameGfx.lineBetween(seg.x1, seg.y1, seg.x2, seg.y2);

        // Glowing jewel beads along the illuminated border
        const steps = 7;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const bx = Phaser.Math.Linear(seg.x1, seg.x2, t);
          const by = Phaser.Math.Linear(seg.y1, seg.y2, t);
          this.frameGfx.fillStyle(s % 2 === 0 ? 0xffe48f : seg.color, 0.95);
          this.frameGfx.fillCircle(bx, by, s % 2 === 0 ? 3.2 : 2.5);
        }
      } else {
        this.frameGfx.lineStyle(1.5, 0x704a26, 0.45);
        this.frameGfx.lineBetween(seg.x1, seg.y1, seg.x2, seg.y2);
      }
    });

    // 4. Rhythmic Beat Pulse Waves + Sparks + Ambient Motes
    for (const p of this.pulseWaves) {
      const t = p.age / p.maxAge;
      const alpha = (1 - t) * 0.85;
      const radius = 14 + t * 52;
      this.fxGfx.lineStyle(3 * (1 - t) + 1, p.glow, alpha);
      this.fxGfx.strokeCircle(p.x, p.y, radius);

      // Traveling horizontal beat wave along the line thread
      const spread = t * Math.max(p.x - p.leftX, p.rightX - p.x);
      const lx = Math.max(p.leftX, p.x - spread);
      const rx = Math.min(p.rightX, p.x + spread);
      this.fxGfx.lineStyle(6 * (1 - t) + 1.5, p.glow, alpha * 0.8);
      this.fxGfx.lineBetween(lx, p.y, rx, p.y);
      this.fxGfx.fillStyle(0xfff7d6, alpha);
      this.fxGfx.fillCircle(lx, p.y, 4.5 * (1 - t) + 1.5);
      this.fxGfx.fillCircle(rx, p.y, 4.5 * (1 - t) + 1.5);
    }

    for (const s of this.sparks) {
      this.fxGfx.fillStyle(s.color, s.alpha);
      this.fxGfx.fillCircle(s.x, s.y, s.size * (0.4 + 0.6 * s.alpha));
    }

    for (const m of this.ambientMotes) {
      const a = 0.16 + 0.16 * Math.sin(this.elapsed * 2.0 + m.phase);
      this.fxGfx.fillStyle(0xf7d674, a);
      this.fxGfx.fillCircle(m.x, m.y, m.size);
    }
  }
}
