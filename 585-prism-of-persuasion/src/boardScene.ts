import Phaser from 'phaser';
import type { AppealType, MeterState, PrismScreenPos } from './types';

interface BeamParticle {
  appeal: AppealType;
  t: number;
  speed: number;
  size: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

const APPEAL_COLORS: Record<AppealType, { main: number; light: number; hex: string }> = {
  ethos: { main: 0xf5b82e, light: 0xffe599, hex: '#f5b82e' },
  pathos: { main: 0xf43f5e, light: 0xff9eb0, hex: '#f43f5e' },
  logos: { main: 0x06d6d6, light: 0x99f6ff, hex: '#06d6d6' },
};

export interface BoardSceneCallbacks {
  onReady: () => void;
  onPrismClick: (appeal: AppealType) => void;
  onLayoutChange: (positions: Record<AppealType, PrismScreenPos>, fulcrum: { x: number; y: number; radius: number }) => void;
}

export class BoardScene extends Phaser.Scene {
  private callbacks: BoardSceneCallbacks;
  private bgImage!: Phaser.GameObjects.Image;
  private fulcrumSprite!: Phaser.GameObjects.Image;
  private prismSprites!: Record<AppealType, Phaser.GameObjects.Image>;
  private streamGfx!: Phaser.GameObjects.Graphics;
  private fulcrumGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;

  private meters: MeterState = { ethos: 0, pathos: 0, logos: 0 };
  private hoverAppeal: AppealType | null = null;
  private imbalanceActive = false;
  private isBalanced = false;
  private elapsed = 0;

  private fulcrumX = 640;
  private fulcrumY = 210;
  private fulcrumRadius = 64;
  private currentTilt = 0;
  private targetTilt = 0;
  private shakeTimer = 0;

  private prismPositions: Record<AppealType, PrismScreenPos> = {
    ethos: { appeal: 'ethos', x: 300, y: 340, radius: 48 },
    pathos: { appeal: 'pathos', x: 640, y: 380, radius: 48 },
    logos: { appeal: 'logos', x: 980, y: 340, radius: 48 },
  };

  private prismPulse: Record<AppealType, number> = { ethos: 0, pathos: 0, logos: 0 };
  private beamParticles: BeamParticle[] = [];
  private burstParticles: BurstParticle[] = [];

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor(callbacks: BoardSceneCallbacks) {
    super({ key: 'BoardScene' });
    this.callbacks = callbacks;
  }

  preload(): void {
    this.load.image('studio_board', 'assets/backgrounds/studio_board.png');
    this.load.image('prism_ethos', 'assets/sprites/prism_ethos.png');
    this.load.image('prism_pathos', 'assets/sprites/prism_pathos.png');
    this.load.image('prism_logos', 'assets/sprites/prism_logos.png');
    this.load.image('fulcrum_core', 'assets/sprites/fulcrum_core.png');
  }

  create(): void {
    this.elapsed = 0;
    this.currentTilt = 0;
    this.targetTilt = 0;
    this.shakeTimer = 0;
    this.burstParticles = [];
    this.initBeamParticles();

    // Background drafting table
    this.bgImage = this.add.image(0, 0, 'studio_board').setOrigin(0.5, 0.5).setDepth(0);

    // Graphics layer for energy streams & blueprint rings behind sprites
    this.streamGfx = this.add.graphics().setDepth(2);

    // Central Balance Fulcrum Core
    this.fulcrumSprite = this.add.image(0, 0, 'fulcrum_core').setOrigin(0.5, 0.5).setDepth(5);

    // Balance Scale Beam & warning overlay drawn above fulcrum
    this.fulcrumGfx = this.add.graphics().setDepth(6);

    // Three Prism Nodes
    this.prismSprites = {
      ethos: this.add.image(0, 0, 'prism_ethos').setOrigin(0.5, 0.5).setDepth(7),
      pathos: this.add.image(0, 0, 'prism_pathos').setOrigin(0.5, 0.5).setDepth(7),
      logos: this.add.image(0, 0, 'prism_logos').setOrigin(0.5, 0.5).setDepth(7),
    };

    (['ethos', 'pathos', 'logos'] as AppealType[]).forEach((appeal) => {
      const sprite = this.prismSprites[appeal];
      sprite.setInteractive({ useHandCursor: true });
      sprite.on('pointerover', () => {
        this.hoverAppeal = appeal;
      });
      sprite.on('pointerout', () => {
        if (this.hoverAppeal === appeal) this.hoverAppeal = null;
      });
      sprite.on('pointerdown', () => {
        this.callbacks.onPrismClick(appeal);
      });
    });

    // Particle burst foreground layer
    this.fxGfx = this.add.graphics().setDepth(10);

    this.layoutBoard(this.scale.width, this.scale.height);

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutBoard(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
    });

    this.callbacks.onReady();
  }

  private initBeamParticles(): void {
    this.beamParticles = [];
    (['ethos', 'pathos', 'logos'] as AppealType[]).forEach((appeal) => {
      for (let i = 0; i < 6; i++) {
        this.beamParticles.push({
          appeal,
          t: i / 6,
          speed: 0.36 + (i % 3) * 0.08,
          size: 3 + (i % 2) * 1.5,
        });
      }
    });
  }

  layoutBoard(width: number, height: number): void {
    if (!this.bgImage || !this.fulcrumSprite || !this.prismSprites) return;
    const w = Math.max(width, 320);
    const h = Math.max(height, 300);

    // Cover-scale background
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);

    const compact = h < 480;
    const topSafe = compact ? 46 : 64;
    const bottomDock = compact ? 132 : Math.min(228, Math.max(185, h * 0.31));
    const arenaTop = topSafe;
    const arenaH = Math.max(150, h - topSafe - bottomDock);

    // Position Central Balance Scale Fulcrum Core
    this.fulcrumX = w * 0.5;
    this.fulcrumY = arenaTop + arenaH * (compact ? 0.34 : 0.35);

    const fulcrumDisplay = Math.min(compact ? 94 : 152, arenaH * 0.44, w * 0.16);
    this.fulcrumRadius = fulcrumDisplay * 0.5;
    // fulcrum_core.png has 320px body inside 512px canvas -> scale relative to 320px core
    this.fulcrumSprite
      .setPosition(this.fulcrumX, this.fulcrumY)
      .setScale(fulcrumDisplay / 320);

    // Position the 3 Prisms in a wide, clean civic-studio crescent below/flanking the fulcrum
    const prismDisplay = Math.min(compact ? 64 : 104, arenaH * 0.30, w * 0.12);
    const prismScale = prismDisplay / 248;
    const spreadX = Math.min(w * 0.30, compact ? 225 : 320);
    const sideY = arenaTop + arenaH * (compact ? 0.56 : 0.55);
    const centerY = arenaTop + arenaH * (compact ? 0.70 : 0.68);

    const coords: Record<AppealType, { x: number; y: number }> = {
      ethos: { x: this.fulcrumX - spreadX, y: sideY },
      pathos: { x: this.fulcrumX, y: centerY },
      logos: { x: this.fulcrumX + spreadX, y: sideY },
    };

    (['ethos', 'pathos', 'logos'] as AppealType[]).forEach((appeal) => {
      const { x, y } = coords[appeal];
      this.prismSprites[appeal].setPosition(x, y).setScale(prismScale);
      this.prismPositions[appeal] = {
        appeal,
        x,
        y,
        radius: prismDisplay * 0.55,
      };
    });

    this.callbacks.onLayoutChange(this.prismPositions, {
      x: this.fulcrumX,
      y: this.fulcrumY,
      radius: this.fulcrumRadius,
    });
  }

  setMeters(meters: MeterState, imbalanceActive: boolean, isBalanced: boolean): void {
    this.meters = { ...meters };
    this.imbalanceActive = imbalanceActive;
    this.isBalanced = isBalanced;

    // Tilt balance beam toward Logos (+right) or Ethos (-left), with Pathos adding wobble
    const total = meters.ethos + meters.pathos + meters.logos;
    if (total === 0) {
      this.targetTilt = 0;
    } else {
      const lrDiff = (meters.logos - meters.ethos) / Math.max(2, total);
      const pathosBias = meters.pathos > 0 && meters.logos === 0 ? -0.22 : 0;
      this.targetTilt = Phaser.Math.Clamp(lrDiff * 0.65 + pathosBias, -0.42, 0.42);
    }
  }

  setHoverAppeal(appeal: AppealType | null): void {
    this.hoverAppeal = appeal;
  }

  triggerTagFeedback(appeal: AppealType, correct: boolean): void {
    this.prismPulse[appeal] = 1.0;
    const pos = this.prismPositions[appeal];
    const col = correct ? APPEAL_COLORS[appeal].main : 0xff5555;
    const count = correct ? 22 : 12;

    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const spd = correct ? 90 + Math.random() * 140 : 60 + Math.random() * 80;
      this.burstParticles.push({
        x: pos.x,
        y: pos.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
        color: i % 3 === 0 ? 0xffffff : col,
        size: correct ? 3 + Math.random() * 3 : 2.5,
      });
    }

    if (correct) {
      // Also burst a few sparks at the central fulcrum core
      for (let i = 0; i < 12; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 90;
        this.burstParticles.push({
          x: this.fulcrumX,
          y: this.fulcrumY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.4 + Math.random() * 0.2,
          color: APPEAL_COLORS[appeal].light,
          size: 2.5 + Math.random() * 2,
        });
      }
    } else {
      this.shakeTimer = 0.28;
    }
  }

  triggerImbalanceShockwave(): void {
    this.shakeTimer = 0.38;
    for (let i = 0; i < 24; i++) {
      const ang = (Math.PI * 2 * i) / 24;
      const spd = 110 + Math.random() * 70;
      this.burstParticles.push({
        x: this.fulcrumX,
        y: this.fulcrumY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.55,
        color: 0xf43f5e,
        size: 3.5,
      });
    }
  }

  stepVisuals(dt: number): void {
    this.elapsed += dt;

    // Smoothly interpolate balance fulcrum tilt
    const wobble = this.imbalanceActive ? Math.sin(this.elapsed * 9) * 0.06 : Math.sin(this.elapsed * 1.8) * 0.015;
    this.currentTilt = Phaser.Math.Linear(this.currentTilt, this.targetTilt + wobble, Math.min(1, dt * 6));

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    // Decay prism pulses & apply gentle breathing scale
    (['ethos', 'pathos', 'logos'] as AppealType[]).forEach((appeal) => {
      this.prismPulse[appeal] = Math.max(0, this.prismPulse[appeal] - dt * 2.4);
      const sprite = this.prismSprites[appeal];
      if (!sprite) return;
      const pos = this.prismPositions[appeal];
      const baseScale = (pos.radius / 0.55) / 248;
      const hoverBoost = this.hoverAppeal === appeal ? 1.1 : 1.0;
      const pulseBoost = 1 + this.prismPulse[appeal] * 0.16;
      const breathe = 1 + Math.sin(this.elapsed * 2.4 + (appeal === 'ethos' ? 0 : appeal === 'pathos' ? 2 : 4)) * 0.02;
      sprite.setScale(baseScale * hoverBoost * pulseBoost * breathe);
    });

    // Subtle rotation on fulcrum core
    if (this.fulcrumSprite) {
      const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * 8 * (this.shakeTimer / 0.35) : 0;
      const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * 6 * (this.shakeTimer / 0.35) : 0;
      this.fulcrumSprite.setPosition(this.fulcrumX + shakeX, this.fulcrumY + shakeY);
      this.fulcrumSprite.setRotation(this.currentTilt * 0.5);
    }

    // Advance beam particles
    for (const p of this.beamParticles) {
      const charge = this.meters[p.appeal];
      const speedMul = 0.55 + Math.min(charge, 4) * 0.35;
      p.t = (p.t + dt * p.speed * speedMul) % 1;
    }

    // Advance burst particles
    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const bp = this.burstParticles[i];
      bp.life += dt;
      if (bp.life >= bp.maxLife) {
        this.burstParticles.splice(i, 1);
      } else {
        bp.x += bp.vx * dt;
        bp.y += bp.vy * dt;
        bp.vx *= 0.94;
        bp.vy *= 0.94;
      }
    }

    this.drawStreamsAndRings();
    this.drawFulcrumOverlay();
    this.drawBurstParticles();
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepVisuals(dt);
  }

  private drawStreamsAndRings(): void {
    if (!this.streamGfx) return;
    const g = this.streamGfx;
    g.clear();

    // Subtle outer telemetry ring around fulcrum
    const ringR = this.fulcrumRadius * 1.42;
    const ringColor = this.imbalanceActive ? 0xf43f5e : this.isBalanced ? 0x34d399 : 0xf5b82e;
    const ringAlpha = this.imbalanceActive
      ? 0.35 + Math.sin(this.elapsed * 8) * 0.25
      : this.isBalanced
        ? 0.42 + Math.sin(this.elapsed * 3) * 0.12
        : 0.18;

    g.lineStyle(this.imbalanceActive ? 3 : 2, ringColor, ringAlpha);
    g.strokeCircle(this.fulcrumX, this.fulcrumY, ringR);

    // Draw glowing energy streams from each prism to the central fulcrum
    (['ethos', 'pathos', 'logos'] as AppealType[]).forEach((appeal) => {
      const pos = this.prismPositions[appeal];
      const charge = this.meters[appeal];
      const col = APPEAL_COLORS[appeal];
      const isHovered = this.hoverAppeal === appeal;

      // Halo behind prism
      const haloAlpha = isHovered ? 0.36 : 0.12 + Math.min(charge, 4) * 0.06 + this.prismPulse[appeal] * 0.25;
      g.fillStyle(col.main, haloAlpha);
      g.fillCircle(pos.x, pos.y, pos.radius * (isHovered ? 1.32 : 1.12));

      if (isHovered) {
        g.lineStyle(3, col.light, 0.9);
        g.strokeCircle(pos.x, pos.y, pos.radius * 1.18);
      }

      // Curved quadratic-like energy beam (sampled polyline)
      const midX = (pos.x + this.fulcrumX) * 0.5;
      const midY = (pos.y + this.fulcrumY) * 0.5 - (appeal === 'pathos' ? 0 : 28);

      const baseWidth = 2.5 + Math.min(charge, 4) * 2.2 + this.prismPulse[appeal] * 4;
      const baseAlpha = charge > 0 ? 0.45 + Math.min(charge, 4) * 0.12 : 0.16;

      // Outer glow beam
      g.lineStyle(baseWidth * 2.6, col.main, baseAlpha * 0.32);
      this.strokeQuadCurve(g, pos.x, pos.y, midX, midY, this.fulcrumX, this.fulcrumY);

      // Core luminous beam
      g.lineStyle(baseWidth, col.light, baseAlpha * 0.9);
      this.strokeQuadCurve(g, pos.x, pos.y, midX, midY, this.fulcrumX, this.fulcrumY);
    });

    // Flowing light motes along beams
    for (const p of this.beamParticles) {
      const charge = this.meters[p.appeal];
      const pos = this.prismPositions[p.appeal];
      const midX = (pos.x + this.fulcrumX) * 0.5;
      const midY = (pos.y + this.fulcrumY) * 0.5 - (p.appeal === 'pathos' ? 0 : 28);
      const t = p.t;
      const inv = 1 - t;
      const x = inv * inv * pos.x + 2 * inv * t * midX + t * t * this.fulcrumX;
      const y = inv * inv * pos.y + 2 * inv * t * midY + t * t * this.fulcrumY;

      const alpha = charge > 0 ? 0.85 : 0.25;
      g.fillStyle(APPEAL_COLORS[p.appeal].light, alpha);
      g.fillCircle(x, y, p.size + Math.min(charge, 3) * 0.55);
    }
  }

  private strokeQuadCurve(
    g: Phaser.GameObjects.Graphics,
    x0: number,
    y0: number,
    cx: number,
    cy: number,
    x1: number,
    y1: number
  ): void {
    const steps = 14;
    g.beginPath();
    g.moveTo(x0, y0);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const inv = 1 - t;
      const x = inv * inv * x0 + 2 * inv * t * cx + t * t * x1;
      const y = inv * inv * y0 + 2 * inv * t * cy + t * t * y1;
      g.lineTo(x, y);
    }
    g.strokePath();
  }

  private drawFulcrumOverlay(): void {
    if (!this.fulcrumGfx) return;
    const g = this.fulcrumGfx;
    g.clear();

    // Balance Scale Fulcrum Beam across the reactor center
    const beamHalf = this.fulcrumRadius * 1.28;
    const cos = Math.cos(this.currentTilt);
    const sin = Math.sin(this.currentTilt);
    const lx = this.fulcrumX - cos * beamHalf;
    const ly = this.fulcrumY - sin * beamHalf;
    const rx = this.fulcrumX + cos * beamHalf;
    const ry = this.fulcrumY + sin * beamHalf;

    // Subtle dark backing under beam for crisp silhouette
    g.lineStyle(8, 0x0b1220, 0.75);
    g.lineBetween(lx, ly, rx, ry);

    // Metallic brass/emerald/crimson beam
    const beamColor = this.imbalanceActive ? 0xf43f5e : this.isBalanced ? 0x34d399 : 0xe2c275;
    g.lineStyle(4, beamColor, 0.95);
    g.lineBetween(lx, ly, rx, ry);

    // Endcaps (Gold left = Ethos side, Cyan right = Logos side)
    g.fillStyle(APPEAL_COLORS.ethos.main, 0.95);
    g.fillCircle(lx, ly, 6);
    g.fillStyle(APPEAL_COLORS.logos.main, 0.95);
    g.fillCircle(rx, ry, 6);

    // Center equilibrium diamond
    g.fillStyle(beamColor, 1);
    g.fillCircle(this.fulcrumX, this.fulcrumY, 6);
  }

  private drawBurstParticles(): void {
    if (!this.fxGfx) return;
    const g = this.fxGfx;
    g.clear();
    for (const bp of this.burstParticles) {
      const alpha = 1 - bp.life / bp.maxLife;
      g.fillStyle(bp.color, alpha);
      g.fillCircle(bp.x, bp.y, bp.size * (0.6 + alpha * 0.5));
    }
  }

  getPrismPositions(): Record<AppealType, PrismScreenPos> {
    return this.prismPositions;
  }
}
