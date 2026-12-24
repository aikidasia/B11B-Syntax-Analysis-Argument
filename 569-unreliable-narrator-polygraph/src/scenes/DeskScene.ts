import Phaser from 'phaser';

export interface LinkedPinCoords {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  verified: boolean;
}

export interface DragStringState {
  active: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  errorFlash: number;
}

interface DustMote {
  sprite: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  baseAlpha: number;
  phase: number;
}

interface PaperScrapParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  scale: number;
  life: number;
  maxLife: number;
  flutterPhase: number;
}

interface StampWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export interface DeskSceneCallbacks {
  onSceneReady: () => void;
  getLinks: () => LinkedPinCoords[];
  getDragString: () => DragStringState;
  getReliabilityTarget: () => number;
  onGamepadAction: (action: 'claimNext' | 'evNext' | 'confirm' | 'cancel') => void;
}

export class DeskScene extends Phaser.Scene {
  private callbacks?: DeskSceneCallbacks;
  private deskBg?: Phaser.GameObjects.Image;
  private lampGlow?: Phaser.GameObjects.Graphics;
  private alertOverlay?: Phaser.GameObjects.Rectangle;
  private dustMotes: DustMote[] = [];
  private cornerPins: Phaser.GameObjects.Image[] = [];

  private fxCanvas: HTMLCanvasElement | null = null;
  private fxCtx: CanvasRenderingContext2D | null = null;
  private polyCanvas: HTMLCanvasElement | null = null;
  private polyCtx: CanvasRenderingContext2D | null = null;
  private scrapImg: HTMLImageElement | null = null;

  private scraps: PaperScrapParticle[] = [];
  private stampWaves: StampWave[] = [];

  private polySamples: number[] = [];
  private polyPhase = 0;
  private polySpike = 0;
  private displayedReliability = 100;
  private alertAlpha = 0;
  private simTime = 0;
  private paused = false;

  // Gamepad edge-detection state
  private gpPrevButtons: boolean[] = [];
  private gpAxisCooldown = 0;

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'DeskScene' });
  }

  setCallbacks(callbacks: DeskSceneCallbacks): void {
    this.callbacks = callbacks;
  }

  preload(): void {
    this.load.image('noir_desk', 'assets/backgrounds/noir_desk.png');
    this.load.image('pin_brass', 'assets/sprites/pin_brass.png');
    this.load.image('pin_red', 'assets/sprites/pin_red.png');
    this.load.image('paper_scrap', 'assets/sprites/paper_scrap.png');
    this.load.image('seal_stamp', 'assets/sprites/seal_stamp.png');
  }

  create(): void {
    this.dustMotes = [];
    this.cornerPins = [];
    this.scraps = [];
    this.stampWaves = [];
    this.polySamples = new Array(90).fill(0);
    this.polySpike = 0;
    this.displayedReliability = 100;
    this.alertAlpha = 0;
    this.paused = false;

    this.fxCanvas = document.getElementById('fx-canvas') as HTMLCanvasElement | null;
    this.fxCtx = this.fxCanvas ? this.fxCanvas.getContext('2d') : null;
    this.polyCanvas = document.getElementById('polygraph-canvas') as HTMLCanvasElement | null;
    this.polyCtx = this.polyCanvas ? this.polyCanvas.getContext('2d') : null;

    if (!this.scrapImg) {
      const img = new Image();
      img.src = 'assets/sprites/paper_scrap.png';
      this.scrapImg = img;
    }

    const w = this.scale.width;
    const h = this.scale.height;

    this.deskBg = this.add.image(w / 2, h / 2, 'noir_desk').setDepth(0);
    this.lampGlow = this.add.graphics().setDepth(1);

    // Subtle brass desk pins on the blotter corners
    for (let i = 0; i < 4; i++) {
      const pin = this.add
        .image(0, 0, i % 2 === 0 ? 'pin_brass' : 'pin_red')
        .setDepth(2)
        .setAlpha(0.75)
        .setScale(0.11);
      this.cornerPins.push(pin);
    }

    // Floating warm dust motes in the noir desk lamp beam
    for (let i = 0; i < 24; i++) {
      const mx = Phaser.Math.Between(0, Math.max(100, w));
      const my = Phaser.Math.Between(0, Math.max(100, h));
      const radius = Phaser.Math.FloatBetween(1.1, 2.5);
      const baseAlpha = Phaser.Math.FloatBetween(0.12, 0.36);
      const sprite = this.add.circle(mx, my, radius, 0xf7cf86, baseAlpha).setDepth(3);
      this.dustMotes.push({
        sprite,
        vx: Phaser.Math.FloatBetween(-8, 8),
        vy: Phaser.Math.FloatBetween(-6, 5),
        baseAlpha,
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }

    this.alertOverlay = this.add
      .rectangle(w / 2, h / 2, w, h, 0xe03a3e, 0)
      .setDepth(10);

    this.layoutScene(w, h);

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
      this.dustMotes = [];
      this.cornerPins = [];
      this.scraps = [];
      this.stampWaves = [];
    });

    this.callbacks?.onSceneReady();
  }

  private layoutScene(width: number, height: number): void {
    const w = Math.max(320, width);
    const h = Math.max(240, height);

    if (this.deskBg) {
      this.deskBg.setPosition(w / 2, h / 2);
      const scaleX = w / this.deskBg.width;
      const scaleY = h / this.deskBg.height;
      const coverScale = Math.max(scaleX, scaleY) * 1.04;
      this.deskBg.setScale(coverScale);
    }

    if (this.lampGlow) {
      this.lampGlow.clear();
      this.lampGlow.fillStyle(0xf5b856, 0.08);
      this.lampGlow.fillEllipse(w * 0.5, h * 0.14, w * 0.72, h * 0.52);
      this.lampGlow.fillStyle(0xf5a623, 0.05);
      this.lampGlow.fillEllipse(w * 0.5, h * 0.45, w * 0.85, h * 0.75);
    }

    if (this.alertOverlay) {
      this.alertOverlay.setPosition(w / 2, h / 2);
      this.alertOverlay.setSize(w, h);
    }

    const padX = Math.max(18, w * 0.025);
    const padY = Math.max(18, h * 0.04);
    const coords = [
      [padX, padY],
      [w - padX, padY],
      [padX, h - padY],
      [w - padX, h - padY],
    ];
    this.cornerPins.forEach((pin, idx) => {
      pin.setPosition(coords[idx][0], coords[idx][1]);
    });

    if (this.fxCanvas) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.fxCanvas.width = Math.round(w * dpr);
      this.fxCanvas.height = Math.round(h * dpr);
      if (this.fxCtx) {
        this.fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
  }

  triggerContradictionJolt(impactX: number, impactY: number): void {
    this.polySpike = 1.0;
    this.alertAlpha = 0.24;
    this.cameras.main.shake(380, 0.011);

    // Glowing stamp shockwave ring
    this.stampWaves.push({
      x: impactX,
      y: impactY,
      radius: 18,
      maxRadius: 150,
      alpha: 0.95,
    });

    // Scatter loose paper scraps across the workspace
    const w = this.scale.width;
    const h = this.scale.height;
    const count = 16;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.25, 0.25);
      const speed = Phaser.Math.FloatBetween(220, 560);
      const originX = i < 10 ? impactX : Phaser.Math.FloatBetween(w * 0.15, w * 0.85);
      const originY = i < 10 ? impactY : Phaser.Math.FloatBetween(h * 0.2, h * 0.7);
      this.scraps.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - Phaser.Math.FloatBetween(60, 180),
        angle: Phaser.Math.FloatBetween(0, Math.PI * 2),
        vAngle: Phaser.Math.FloatBetween(-7.5, 7.5),
        scale: Phaser.Math.FloatBetween(0.16, 0.3),
        life: 0,
        maxLife: Phaser.Math.FloatBetween(1.15, 1.85),
        flutterPhase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }
  }

  triggerWrongPulse(): void {
    this.polySpike = Math.max(this.polySpike, 0.35);
    this.cameras.main.shake(150, 0.0035);
  }

  setPaused(p: boolean): void {
    this.paused = p;
  }

  override update(_time: number, delta: number): void {
    if (this.paused) return;
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
    this.pollGamepad(dt);
  }

  stepSimulation(dt: number): void {
    this.simTime += dt;
    const w = this.scale.width;
    const h = this.scale.height;

    // 1. Dust motes drift
    for (const m of this.dustMotes) {
      m.sprite.x += m.vx * dt;
      m.sprite.y += m.vy * dt;
      if (m.sprite.x < -10) m.sprite.x = w + 10;
      if (m.sprite.x > w + 10) m.sprite.x = -10;
      if (m.sprite.y < -10) m.sprite.y = h + 10;
      if (m.sprite.y > h + 10) m.sprite.y = -10;
      const flicker = 0.65 + 0.35 * Math.sin(this.simTime * 1.8 + m.phase);
      m.sprite.setAlpha(m.baseAlpha * flicker);
    }

    // 2. Crimson warning flash decay
    if (this.alertAlpha > 0) {
      this.alertAlpha = Math.max(0, this.alertAlpha - dt * 0.65);
    }
    if (this.alertOverlay) {
      this.alertOverlay.setFillStyle(0xe03a3e, this.alertAlpha);
    }

    // 3. Polygraph needle & seismograph update
    const targetRel = this.callbacks?.getReliabilityTarget() ?? 100;
    this.displayedReliability += (targetRel - this.displayedReliability) * Math.min(1, dt * 8);
    this.polySpike = Math.max(0, this.polySpike - dt * 1.15);
    this.polyPhase += dt * (8 + this.polySpike * 28);

    const instability = (100 - this.displayedReliability) / 100;
    const baseWave =
      Math.sin(this.polyPhase) * (0.14 + instability * 0.25) +
      Math.sin(this.polyPhase * 2.7) * (0.06 + instability * 0.16);
    const spikeWave =
      this.polySpike > 0.01
        ? Math.sin(this.polyPhase * 4.5) * this.polySpike * 0.92
        : 0;
    const sample = Math.max(-0.96, Math.min(0.96, baseWave + spikeWave));
    this.polySamples.push(sample);
    if (this.polySamples.length > 90) {
      this.polySamples.shift();
    }

    this.renderPolygraph();

    // 4. Update paper scraps & stamp shockwaves
    for (let i = this.scraps.length - 1; i >= 0; i--) {
      const p = this.scraps[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scraps.splice(i, 1);
        continue;
      }
      p.vx *= Math.pow(0.24, dt);
      p.vy += 320 * dt;
      p.vy *= Math.pow(0.45, dt);
      p.x += (p.vx + Math.sin(this.simTime * 8 + p.flutterPhase) * 32) * dt;
      p.y += p.vy * dt;
      p.angle += p.vAngle * dt;
    }

    for (let i = this.stampWaves.length - 1; i >= 0; i--) {
      const sw = this.stampWaves[i];
      sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 7);
      sw.alpha -= dt * 1.9;
      if (sw.alpha <= 0.02) {
        this.stampWaves.splice(i, 1);
      }
    }

    this.renderFxOverlay(w, h);
  }

  private renderPolygraph(): void {
    const ctx = this.polyCtx;
    const canvas = this.polyCanvas;
    if (!ctx || !canvas) return;
    const cw = canvas.width;
    const ch = canvas.height;

    ctx.clearRect(0, 0, cw, ch);

    // Subtle oscilloscope grid
    ctx.strokeStyle = 'rgba(130, 175, 150, 0.14)';
    ctx.lineWidth = 1;
    const step = 16;
    for (let x = 0; x < cw; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, ch);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, ch / 2);
    ctx.lineTo(cw, ch / 2);
    ctx.stroke();

    // Waveform color shifts green -> amber -> crimson
    let stroke = '#62df8d';
    if (this.polySpike > 0.25 || this.displayedReliability <= 35) {
      stroke = '#ff4c52';
    } else if (this.displayedReliability <= 70) {
      stroke = '#f5a623';
    }

    ctx.save();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.shadowColor = stroke;
    ctx.shadowBlur = this.polySpike > 0.15 ? 10 : 5;
    ctx.beginPath();
    const len = this.polySamples.length;
    for (let i = 0; i < len; i++) {
      const x = (i / Math.max(1, len - 1)) * (cw - 14);
      const y = ch / 2 + this.polySamples[i] * (ch * 0.42);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Glowing stylus tip
    const lastSample = this.polySamples[len - 1] ?? 0;
    const tipX = cw - 14;
    const tipY = ch / 2 + lastSample * (ch * 0.42);
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(tipX, tipY, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private renderFxOverlay(w: number, h: number): void {
    const ctx = this.fxCtx;
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);

    // 1. Draw locked & active red evidence strings
    const links = this.callbacks?.getLinks() ?? [];
    for (const link of links) {
      this.drawRedString(ctx, link.x1, link.y1, link.x2, link.y2, '#e03a3e', 3.0, false);
    }

    const drag = this.callbacks?.getDragString();
    if (drag && drag.active) {
      const color = drag.errorFlash > 0 ? '#ff6b6b' : '#f5a623';
      this.drawRedString(ctx, drag.x1, drag.y1, drag.x2, drag.y2, color, 2.8, true);
    }

    // 2. Glowing stamp shockwaves
    for (const sw of this.stampWaves) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 118, 92, ${sw.alpha})`;
      ctx.lineWidth = 3.5;
      ctx.shadowColor = '#ff4c52';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Scattering loose paper scraps
    if (this.scrapImg && this.scrapImg.complete && this.scrapImg.naturalWidth > 0) {
      for (const p of this.scraps) {
        const t = p.life / p.maxLife;
        const alpha = t < 0.72 ? 1 : Math.max(0, 1 - (t - 0.72) / 0.28);
        const size = 256 * p.scale;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 5;
        ctx.drawImage(this.scrapImg, -size / 2, -size / 2, size, size);
        ctx.restore();
      }
    }
  }

  private drawRedString(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    width: number,
    dashed: boolean
  ): void {
    const midX = (x1 + x2) / 2;
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const sag = Math.min(48, dist * 0.14);
    const midY = (y1 + y2) / 2 + sag;

    ctx.save();
    // Soft drop shadow on desk
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.lineWidth = width + 2;
    ctx.lineCap = 'round';
    if (dashed) ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(x1, y1 + 5);
    ctx.quadraticCurveTo(midX, midY + 7, x2, y2 + 5);
    ctx.stroke();

    // Glowing crimson/amber cord
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(midX, midY, x2, y2);
    ctx.stroke();

    // Pin anchor knots
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffe3a8';
    ctx.beginPath();
    ctx.arc(x1, y1, 4.2, 0, Math.PI * 2);
    ctx.arc(x2, y2, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private pollGamepad(dt: number): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const gp = pads?.[0];
    if (!gp) return;

    this.gpAxisCooldown = Math.max(0, this.gpAxisCooldown - dt);
    const isPressed = (idx: number) => Boolean(gp.buttons[idx]?.pressed);
    const justPressed = (idx: number) => isPressed(idx) && !this.gpPrevButtons[idx];

    if (justPressed(0)) this.callbacks?.onGamepadAction('confirm');
    if (justPressed(1)) this.callbacks?.onGamepadAction('cancel');
    if (justPressed(12) || justPressed(13)) this.callbacks?.onGamepadAction('claimNext');
    if (justPressed(14) || justPressed(15)) this.callbacks?.onGamepadAction('evNext');

    if (this.gpAxisCooldown <= 0) {
      if (Math.abs(gp.axes[1] ?? 0) > 0.65) {
        this.callbacks?.onGamepadAction('claimNext');
        this.gpAxisCooldown = 0.25;
      } else if (Math.abs(gp.axes[0] ?? 0) > 0.65) {
        this.callbacks?.onGamepadAction('evNext');
        this.gpAxisCooldown = 0.25;
      }
    }

    this.gpPrevButtons = gp.buttons.map((b) => b.pressed);
  }
}
