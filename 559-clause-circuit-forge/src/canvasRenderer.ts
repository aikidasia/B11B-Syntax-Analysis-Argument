interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
}

interface PulseRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

export interface CircuitAnchor {
  x: number;
  y: number;
  filled: boolean;
  active: boolean;
}

export class WorkshopCanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private fxCanvas: HTMLCanvasElement | null;
  private fxCtx: CanvasRenderingContext2D | null;
  private bgImg: HTMLImageElement;
  private bgLoaded = false;

  private width = 1280;
  private height = 720;
  private time = 0;

  private workshopGlow = 0;
  private targetGlow = 0;
  private redFlash = 0;

  private particles: Particle[] = [];
  private rings: PulseRing[] = [];
  private dust: DustMote[] = [];

  private activeToolAnchor: { x: number; y: number } | null = null;
  private socketAnchors: CircuitAnchor[] = [];

  constructor(canvas: HTMLCanvasElement, fxCanvas?: HTMLCanvasElement | null) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.fxCanvas = fxCanvas ?? null;
    this.fxCtx = this.fxCanvas ? this.fxCanvas.getContext('2d') : null;

    this.bgImg = new Image();
    this.bgImg.onload = () => {
      this.bgLoaded = true;
    };
    this.bgImg.src = 'assets/backgrounds/workshop_bg.png';

    this.resize();
    this.initDust();
  }

  private initDust(): void {
    this.dust = [];
    for (let i = 0; i < 28; i++) {
      this.dust.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * 12,
        vy: -5 - Math.random() * 10,
        r: 1 + Math.random() * 2.2,
        alpha: 0.14 + Math.random() * 0.24,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, window.innerWidth);
    this.height = Math.max(1, window.innerHeight);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (this.fxCanvas && this.fxCtx) {
      this.fxCanvas.width = Math.round(this.width * dpr);
      this.fxCanvas.height = Math.round(this.height * dpr);
      this.fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  setCircuitAnchors(
    toolAnchor: { x: number; y: number } | null,
    sockets: CircuitAnchor[],
  ): void {
    this.activeToolAnchor = toolAnchor;
    this.socketAnchors = sockets;
  }

  setWorkshopGlow(amount: number): void {
    this.targetGlow = Math.max(0, Math.min(1, amount));
  }

  spawnGoldBurst(x: number, y: number): void {
    this.rings.push({
      x,
      y,
      radius: 10,
      maxRadius: 96,
      life: 0.55,
      maxLife: 0.55,
      color: '#f5c76b',
    });

    for (let i = 0; i < 24; i++) {
      const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.25;
      const speed = 70 + Math.random() * 180;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        size: 2 + Math.random() * 3,
        color: i % 3 === 0 ? '#fff2c2' : '#e5a93c',
        gravity: 160,
      });
    }
  }

  spawnShortSparks(x: number, y: number, insulated: boolean): void {
    this.redFlash = insulated ? 0.25 : 0.65;
    this.rings.push({
      x,
      y,
      radius: 8,
      maxRadius: 82,
      life: 0.42,
      maxLife: 0.42,
      color: insulated ? '#5ce1e6' : '#ff4d4d',
    });

    const count = insulated ? 18 : 34;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 110 + Math.random() * 260;
      const palette = insulated
        ? ['#5ce1e6', '#b8f7fa', '#e5a93c']
        : ['#ff4d4d', '#ff9933', '#fff0b3'];
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: 0.35 + Math.random() * 0.42,
        maxLife: 0.77,
        size: 2 + Math.random() * 3.2,
        color: palette[i % palette.length],
        gravity: 420,
      });
    }
  }

  spawnInkSplash(x: number, y: number): void {
    for (let i = 0; i < 14; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 110;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        size: 3 + Math.random() * 3.5,
        color: '#2c3552',
        gravity: 180,
      });
    }
  }

  spawnWorkshopCelebration(): void {
    const cx = this.width * 0.5;
    const cy = this.height * 0.45;
    this.rings.push({
      x: cx,
      y: cy,
      radius: 30,
      maxRadius: Math.max(this.width, this.height) * 0.55,
      life: 1.0,
      maxLife: 1.0,
      color: '#f5c76b',
    });
    for (let i = 0; i < 42; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * 260;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 260,
        y: cy + (Math.random() - 0.5) * 120,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 70,
        life: 0.7 + Math.random() * 0.6,
        maxLife: 1.3,
        size: 2.5 + Math.random() * 3.5,
        color: i % 2 === 0 ? '#f5c76b' : '#fff5d1',
        gravity: 120,
      });
    }
  }

  update(dt: number): void {
    const clampedDt = Math.min(dt, 0.05);
    this.time += clampedDt;
    this.workshopGlow += (this.targetGlow - this.workshopGlow) * Math.min(1, clampedDt * 3.2);
    this.redFlash = Math.max(0, this.redFlash - clampedDt * 1.9);

    for (const d of this.dust) {
      d.x += d.vx * clampedDt;
      d.y += d.vy * clampedDt;
      if (d.y < -10) {
        d.y = this.height + 10;
        d.x = Math.random() * this.width;
      }
      if (d.x < -10) d.x = this.width + 10;
      if (d.x > this.width + 10) d.x = -10;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= clampedDt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * clampedDt;
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= clampedDt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const progress = 1 - r.life / r.maxLife;
      r.radius = 10 + (r.maxRadius - 10) * (1 - Math.pow(1 - progress, 3));
    }
  }

  render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.fillStyle = '#141820';
    ctx.fillRect(0, 0, w, h);

    // Draw generated workshop backdrop (cover mode)
    if (this.bgLoaded && this.bgImg.naturalWidth > 0) {
      const imgRatio = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
      const viewRatio = w / h;
      let drawW = w;
      let drawH = h;
      let ox = 0;
      let oy = 0;
      if (viewRatio > imgRatio) {
        drawH = w / imgRatio;
        oy = (h - drawH) * 0.5;
      } else {
        drawW = h * imgRatio;
        ox = (w - drawW) * 0.5;
      }
      ctx.save();
      ctx.globalAlpha = 0.84;
      ctx.drawImage(this.bgImg, ox, oy, drawW, drawH);
      ctx.restore();
    }

    // Subtle dark-slate center radial vignette for editorial legibility
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.12, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(20, 24, 32, 0.25)');
    vig.addColorStop(1, 'rgba(10, 13, 19, 0.62)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Warm golden workshop illumination bloom when clearing manuscripts
    if (this.workshopGlow > 0.01) {
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.45, Math.max(w, h) * 0.65);
      glow.addColorStop(0, `rgba(245, 199, 107, ${0.32 * this.workshopGlow})`);
      glow.addColorStop(0.5, `rgba(229, 169, 60, ${0.14 * this.workshopGlow})`);
      glow.addColorStop(1, 'rgba(229, 169, 60, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    }

    // Red short flash overlay
    if (this.redFlash > 0.01) {
      ctx.fillStyle = `rgba(255, 77, 77, ${this.redFlash * 0.16})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Live brass circuit traces between tool dock and sockets
    this.drawCircuitTraces(ctx);

    // Floating warm dust motes
    for (const d of this.dust) {
      const twinkle = 0.65 + 0.35 * Math.sin(this.time * 2.2 + d.phase);
      ctx.fillStyle = `rgba(245, 199, 107, ${d.alpha * twinkle * (1 + this.workshopGlow * 0.8)})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Expanding harmonic / spark rings & particles on foreground FX canvas
    const fx = this.fxCtx ?? ctx;
    if (this.fxCtx) {
      this.fxCtx.clearRect(0, 0, w, h);
    }

    for (const r of this.rings) {
      const alpha = Math.max(0, r.life / r.maxLife);
      fx.save();
      fx.strokeStyle = r.color;
      fx.globalAlpha = alpha * 0.85;
      fx.lineWidth = 2.6;
      fx.beginPath();
      fx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      fx.stroke();
      fx.restore();
    }

    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      fx.save();
      fx.globalAlpha = alpha;
      fx.fillStyle = p.color;
      fx.shadowColor = p.color;
      fx.shadowBlur = 8;
      fx.beginPath();
      fx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      fx.fill();
      fx.restore();
    }
  }

  private drawCircuitTraces(ctx: CanvasRenderingContext2D): void {
    const activeSocket = this.socketAnchors.find((s) => s.active);
    if (this.activeToolAnchor && activeSocket) {
      const x1 = this.activeToolAnchor.x;
      const y1 = this.activeToolAnchor.y;
      const x2 = activeSocket.x;
      const y2 = activeSocket.y;
      const midY = y1 - Math.max(24, (y1 - y2) * 0.35);

      ctx.save();
      ctx.strokeStyle = 'rgba(229, 169, 60, 0.38)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1, midY);
      ctx.lineTo(x2, midY);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Animated traveling golden pulse dot along the orthogonal circuit path
      const seg1 = Math.abs(y1 - midY);
      const seg2 = Math.abs(x2 - x1);
      const seg3 = Math.abs(midY - y2);
      const total = Math.max(1, seg1 + seg2 + seg3);
      const travel = ((this.time * 220) % total);

      let px = x1;
      let py = y1;
      if (travel < seg1) {
        py = y1 - travel;
      } else if (travel < seg1 + seg2) {
        py = midY;
        const t = travel - seg1;
        px = x1 + Math.sign(x2 - x1) * t;
      } else {
        px = x2;
        const t = travel - seg1 - seg2;
        py = midY - t;
      }

      ctx.fillStyle = '#fff0b3';
      ctx.shadowColor = '#f5c76b';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
