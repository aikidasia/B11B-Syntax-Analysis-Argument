import { ACTORS } from './data/scenes';
import type { ActorId, ExpressionIndex } from './types';

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

interface SparkleMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface StageVisualState {
  leftActor: ActorId;
  rightActor: ActorId;
  activeSpeaker: ActorId;
  leftExpr: ExpressionIndex;
  rightExpr: ExpressionIndex;
  spotlightTint: string;
  thoughtGlow: number; // 0 = dormant, 1 = illuminated gold
  shakeTimer: number;
  applauseMode: boolean;
  showCast: boolean;
}

export class StageRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImage: HTMLImageElement | null = null;
  private actorSheets: Partial<Record<ActorId, HTMLImageElement>> = {};
  private motes: DustMote[] = [];
  private sparkles: SparkleMote[] = [];
  private time = 0;
  private width = 1280;
  private height = 720;
  private dpr = 1;

  public visual: StageVisualState = {
    leftActor: 'clara',
    rightActor: 'julian',
    activeSpeaker: 'clara',
    leftExpr: 0,
    rightExpr: 0,
    spotlightTint: '#f2b866',
    thoughtGlow: 0,
    shakeTimer: 0,
    applauseMode: false,
    showCast: true,
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = ctx;
    this.initDustMotes();
    this.loadImages();
    this.resize();
  }

  private initDustMotes(): void {
    this.motes = [];
    for (let i = 0; i < 42; i++) {
      this.motes.push({
        x: Math.random(),
        y: Math.random() * 0.72,
        vx: (Math.random() - 0.5) * 0.008,
        vy: -0.004 - Math.random() * 0.008,
        r: 1.1 + Math.random() * 2.2,
        alpha: 0.16 + Math.random() * 0.34,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private loadImages(): void {
    const bg = new Image();
    bg.src = 'assets/backgrounds/theater_stage.png';
    bg.onload = () => {
      this.bgImage = bg;
    };

    (Object.keys(ACTORS) as ActorId[]).forEach((id) => {
      const img = new Image();
      img.src = ACTORS[id].sheetPath;
      img.onload = () => {
        this.actorSheets[id] = img;
      };
    });
  }

  resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    this.width = Math.max(320, Math.floor(rect?.width || window.innerWidth));
    this.height = Math.max(240, Math.floor(rect?.height || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  burstGoldSparkles(isLeftSpeaker: boolean, count = 26): void {
    const cx = this.width * (isLeftSpeaker ? 0.24 : 0.76);
    const cy = this.height * 0.25;
    const palette = ['#ffd98a', '#f7b955', '#fff2cc', '#e59a54'];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 125;
      this.sparkles.push({
        x: cx + (Math.random() - 0.5) * 60,
        y: cy + (Math.random() - 0.5) * 35,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        life: 0,
        maxLife: 0.8 + Math.random() * 0.7,
        size: 2 + Math.random() * 3.5,
        color: palette[i % palette.length],
      });
    }
  }

  burstApplauseConfetti(): void {
    const palette = ['#ffd98a', '#f0b254', '#d65d4f', '#fff3d6', '#e0a96d'];
    for (let i = 0; i < 48; i++) {
      this.sparkles.push({
        x: this.width * (0.1 + Math.random() * 0.8),
        y: -10 - Math.random() * 60,
        vx: (Math.random() - 0.5) * 42,
        vy: 55 + Math.random() * 90,
        life: 0,
        maxLife: 2.2 + Math.random() * 1.4,
        size: 3 + Math.random() * 4,
        color: palette[i % palette.length],
      });
    }
  }

  triggerConfusionShake(): void {
    this.visual.shakeTimer = 0.36;
  }

  step(dt: number): void {
    const safeDt = Math.min(Math.max(dt, 0), 0.1);
    this.time += safeDt;

    if (this.visual.shakeTimer > 0) {
      this.visual.shakeTimer = Math.max(0, this.visual.shakeTimer - safeDt);
    }

    // Update dust motes
    for (const m of this.motes) {
      m.x += m.vx * safeDt + Math.sin(this.time * 0.7 + m.phase) * 0.002 * safeDt;
      m.y += m.vy * safeDt;
      if (m.y < -0.05) {
        m.y = 0.72;
        m.x = 0.12 + Math.random() * 0.76;
      }
      if (m.x < 0) m.x = 1;
      if (m.x > 1) m.x = 0;
    }

    // Spawn gentle ambient applause sparkles during mastery
    if (this.visual.applauseMode && Math.random() < safeDt * 14) {
      this.sparkles.push({
        x: this.width * (0.12 + Math.random() * 0.76),
        y: -6,
        vx: (Math.random() - 0.5) * 28,
        vy: 42 + Math.random() * 65,
        life: 0,
        maxLife: 2.4,
        size: 2.5 + Math.random() * 3,
        color: Math.random() > 0.3 ? '#ffd98a' : '#fff0c2',
      });
    }

    // Update sparkles
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.life += safeDt;
      s.x += s.vx * safeDt;
      s.y += s.vy * safeDt;
      s.vy += 45 * safeDt;
      if (s.life >= s.maxLife) {
        this.sparkles.splice(i, 1);
      }
    }
  }

  render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.save();
    // Apply subtle confusion camera shake
    if (this.visual.shakeTimer > 0) {
      const intensity = (this.visual.shakeTimer / 0.36) * 5;
      ctx.translate(
        Math.sin(this.time * 65) * intensity,
        Math.cos(this.time * 52) * intensity * 0.5
      );
    }

    // 1. Rich dark theater base + painted stage background
    ctx.fillStyle = '#120c0d';
    ctx.fillRect(0, 0, w, h);

    if (this.bgImage && this.bgImage.complete && this.bgImage.naturalWidth > 0) {
      const imgAspect = this.bgImage.naturalWidth / this.bgImage.naturalHeight;
      const canvasAspect = w / h;
      let drawW = w;
      let drawH = h;
      let offsetX = 0;
      let offsetY = 0;
      if (canvasAspect > imgAspect) {
        drawW = w;
        drawH = w / imgAspect;
        offsetY = (h - drawH) * 0.32;
      } else {
        drawH = h;
        drawW = h * imgAspect;
        offsetX = (w - drawW) * 0.5;
      }
      ctx.drawImage(this.bgImage, offsetX, offsetY, drawW, drawH);
    }

    // 2. Atmospheric vignette & lower script-desk dimming gradient
    const lowerGrad = ctx.createLinearGradient(0, h * 0.25, 0, h);
    lowerGrad.addColorStop(0, 'rgba(14, 9, 10, 0.14)');
    lowerGrad.addColorStop(0.45, 'rgba(14, 9, 10, 0.52)');
    lowerGrad.addColorStop(1, 'rgba(10, 7, 8, 0.90)');
    ctx.fillStyle = lowerGrad;
    ctx.fillRect(0, 0, w, h);

    // 3. Dynamic animated spotlight cones
    const leftActive = this.visual.activeSpeaker === this.visual.leftActor;
    const rightActive = this.visual.activeSpeaker === this.visual.rightActor;
    const leftBoost = this.visual.applauseMode ? 0.36 : leftActive ? 0.32 : 0.11;
    const rightBoost = this.visual.applauseMode ? 0.36 : rightActive ? 0.32 : 0.11;

    this.drawSpotlightBeam(w * 0.28, 0, w * 0.22, h * 0.58, w * 0.22, leftBoost, Math.sin(this.time * 0.65) * 14);
    this.drawSpotlightBeam(w * 0.72, 0, w * 0.78, h * 0.58, w * 0.22, rightBoost, Math.cos(this.time * 0.58) * 14);

    // 4. Floating golden dust motes
    for (const m of this.motes) {
      const twinkle = 0.55 + 0.45 * Math.sin(this.time * 2.2 + m.phase);
      ctx.fillStyle = `rgba(255, 224, 158, ${(m.alpha * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Expressive actor portraits on stage (positioned cleanly above script desk)
    if (this.visual.showCast) {
      const compact = h < 500;
      const portraitSize = compact
        ? Math.min(118, h * 0.29)
        : Math.min(180, Math.max(132, Math.min(w * 0.19, h * 0.255)));
      const stageY = compact ? h * 0.23 : h * 0.245;
      const sideOffset = w < 700 ? w * 0.24 : Math.min(w * 0.245, 315);

      this.drawActorPortrait(
        this.visual.leftActor,
        this.visual.leftExpr,
        w * 0.5 - sideOffset,
        stageY,
        portraitSize,
        leftActive || this.visual.applauseMode,
        false
      );
      this.drawActorPortrait(
        this.visual.rightActor,
        this.visual.rightExpr,
        w * 0.5 + sideOffset,
        stageY,
        portraitSize,
        rightActive || this.visual.applauseMode,
        true
      );
    }

    // 6. Sparkles / Applause confetti
    for (const s of this.sparkles) {
      const alpha = Math.max(0, 1 - s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawSpotlightBeam(
    topX: number,
    topY: number,
    botX: number,
    botY: number,
    spread: number,
    alpha: number,
    sway: number
  ): void {
    const ctx = this.ctx;
    ctx.save();
    const grad = ctx.createLinearGradient(topX, topY, botX + sway, botY);
    grad.addColorStop(0, `rgba(255, 224, 152, ${(alpha * 1.15).toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(242, 184, 102, ${(alpha * 0.55).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(242, 184, 102, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(topX - 24, topY);
    ctx.lineTo(topX + 24, topY);
    ctx.lineTo(botX + spread + sway, botY);
    ctx.lineTo(botX - spread + sway, botY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawActorPortrait(
    actorId: ActorId,
    expr: ExpressionIndex,
    cx: number,
    cy: number,
    size: number,
    isActive: boolean,
    isRightSide: boolean
  ): void {
    const ctx = this.ctx;
    const sheet = this.actorSheets[actorId];
    const breathe = Math.sin(this.time * 2.1 + (isRightSide ? 1.8 : 0)) * 2.5;
    const scale = isActive ? 1.05 : 0.9;
    const drawSize = size * scale;

    ctx.save();
    ctx.translate(cx, cy + breathe);

    // Subtle warm spotlight halo behind active actor
    const haloRadius = drawSize * 0.62;
    const halo = ctx.createRadialGradient(0, -4, drawSize * 0.1, 0, -4, haloRadius);
    if (isActive) {
      const goldBoost = this.visual.thoughtGlow > 0.1 ? 0.42 : 0.28;
      halo.addColorStop(0, `rgba(255, 214, 130, ${goldBoost})`);
      halo.addColorStop(0.65, 'rgba(220, 150, 74, 0.10)');
      halo.addColorStop(1, 'rgba(220, 150, 74, 0)');
    } else {
      halo.addColorStop(0, 'rgba(30, 22, 26, 0.28)');
      halo.addColorStop(1, 'rgba(30, 22, 26, 0)');
    }
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -4, haloRadius, 0, Math.PI * 2);
    ctx.fill();

    // Draw theatrical portrait frame medallion
    ctx.globalAlpha = isActive ? 1 : 0.62;
    if (sheet && sheet.complete && sheet.naturalWidth >= 1024) {
      const frameW = sheet.naturalWidth / 4;
      const frameH = sheet.naturalHeight;
      const sx = expr * frameW;

      ctx.save();
      // Circular/oval theater vignette clipping at bottom shoulder edge
      ctx.beginPath();
      ctx.arc(0, 0, drawSize * 0.48, 0, Math.PI * 2);
      ctx.clip();

      ctx.drawImage(
        sheet,
        sx,
        0,
        frameW,
        frameH,
        -drawSize * 0.5,
        -drawSize * 0.5,
        drawSize,
        drawSize
      );
      ctx.restore();

      // Subtle antique brass portrait ring
      ctx.strokeStyle = isActive
        ? this.visual.thoughtGlow > 0.1
          ? 'rgba(255, 224, 130, 0.95)'
          : 'rgba(232, 186, 108, 0.85)'
        : 'rgba(140, 118, 96, 0.42)';
      ctx.lineWidth = isActive ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, drawSize * 0.48, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Actor name plaque beneath portrait
    const profile = ACTORS[actorId];
    ctx.globalAlpha = isActive ? 0.96 : 0.68;
    const labelY = drawSize * 0.48 + 16;
    ctx.font = `600 ${Math.max(12, Math.round(size * 0.082))}px "Spectral", Georgia, serif`;
    const textW = ctx.measureText(profile.name).width;
    const padX = 12;
    const boxW = textW + padX * 2;
    const boxH = 22;

    ctx.fillStyle = isActive ? 'rgba(26, 17, 16, 0.86)' : 'rgba(18, 12, 13, 0.68)';
    ctx.beginPath();
    ctx.roundRect(-boxW / 2, labelY - boxH / 2, boxW, boxH, 11);
    ctx.fill();
    ctx.strokeStyle = isActive ? 'rgba(232, 186, 108, 0.65)' : 'rgba(150, 125, 98, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = isActive ? '#f7e6c4' : '#b7a690';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(profile.name, 0, labelY + 0.5);

    ctx.restore();
  }
}
