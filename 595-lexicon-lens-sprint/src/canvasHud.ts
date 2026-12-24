import { GameScreen, LensMode } from './types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const LENS_RGB: Record<LensMode, [number, number, number]> = {
  skim: [56, 189, 248],
  scan: [245, 158, 11],
  close: [52, 211, 153],
};

export class ScannerCanvasHUD {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement;
  private emblemImg: HTMLImageElement;
  private bgReady = false;
  private emblemReady = false;

  private width = 1280;
  private height = 720;
  private dpr = 1;

  private elapsed = 0;
  private activeLens: LensMode = 'skim';
  private screen: GameScreen = 'title';
  private lensPulse = 0; // 0..1 burst on lens switch
  private feedbackFlash = 0; // >0 green/cyan, <0 red
  private urgency = 0; // 0..1 when timer is low
  private particles: Particle[] = [];

  // Smoothly interpolated RGB accent
  private curR = 56;
  private curG = 189;
  private curB = 248;

  private onResizeBound: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;

    this.bgImg = new Image();
    this.bgImg.onload = () => {
      this.bgReady = true;
    };
    this.bgImg.src = 'assets/backgrounds/scanner_desk.png';

    this.emblemImg = new Image();
    this.emblemImg.onload = () => {
      this.emblemReady = true;
    };
    this.emblemImg.src = 'assets/sprites/lens_emblem.png';

    this.onResizeBound = () => this.resize();
    window.addEventListener('resize', this.onResizeBound);
    this.resize();
  }

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(320, window.innerHeight);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  public setScreen(screen: GameScreen): void {
    this.screen = screen;
  }

  public setLens(lens: LensMode, triggerPulse = true): void {
    this.activeLens = lens;
    if (triggerPulse) {
      this.lensPulse = 1.0;
    }
  }

  public setUrgency(u: number): void {
    this.urgency = Math.max(0, Math.min(1, u));
  }

  public triggerFeedback(positive: boolean, streakBoost = false): void {
    this.feedbackFlash = positive ? 1.0 : -1.0;
    const count = streakBoost ? 28 : positive ? 16 : 12;
    const color = positive
      ? streakBoost
        ? '#fde047'
        : `rgb(${LENS_RGB[this.activeLens].join(',')})`
      : '#fb7185';
    const cx = this.width * 0.5;
    const cy = this.height * 0.45;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 90 + Math.random() * (streakBoost ? 240 : 160);
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 140,
        y: cy + (Math.random() - 0.5) * 60,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
        size: 2 + Math.random() * 3.5,
        color,
      });
    }
  }

  public step(dt: number): void {
    const safeDt = Math.min(Math.max(dt, 0), 0.1);
    this.elapsed += safeDt;

    const [tr, tg, tb] = LENS_RGB[this.activeLens];
    const lerp = Math.min(1, safeDt * 10);
    this.curR += (tr - this.curR) * lerp;
    this.curG += (tg - this.curG) * lerp;
    this.curB += (tb - this.curB) * lerp;

    if (this.lensPulse > 0) {
      this.lensPulse = Math.max(0, this.lensPulse - safeDt * 2.8);
    }
    if (this.feedbackFlash > 0) {
      this.feedbackFlash = Math.max(0, this.feedbackFlash - safeDt * 2.4);
    } else if (this.feedbackFlash < 0) {
      this.feedbackFlash = Math.min(0, this.feedbackFlash + safeDt * 2.4);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += safeDt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }

    this.render();
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Base dark slate fill
    ctx.fillStyle = '#080e1a';
    ctx.fillRect(0, 0, w, h);

    // 2. Cover-fit raster scanner_desk.png background
    if (this.bgReady) {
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
      ctx.globalAlpha = 0.88;
      ctx.drawImage(this.bgImg, ox, oy, drawW, drawH);
      ctx.globalAlpha = 1;
    }

    const accent = `${Math.round(this.curR)}, ${Math.round(this.curG)}, ${Math.round(this.curB)}`;

    // 3. Optical lens ambient vignette & mode-specific scanner geometry
    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxR = Math.hypot(w, h) * 0.55;

    const grad = ctx.createRadialGradient(cx, cy, maxR * 0.15, cx, cy, maxR);
    grad.addColorStop(0, `rgba(${accent}, 0.03)`);
    grad.addColorStop(0.65, `rgba(6, 11, 22, 0.28)`);
    grad.addColorStop(
      1,
      this.activeLens === 'close'
        ? `rgba(4, 18, 16, 0.78)`
        : `rgba(5, 9, 18, 0.65)`
    );
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 4. Mode-specific animated optical scanner lines
    ctx.save();
    if (this.activeLens === 'skim') {
      // Wide horizontal sweep bar + broad aperture arcs
      const sweepY = ((this.elapsed * 95) % (h + 120)) - 60;
      const barGrad = ctx.createLinearGradient(0, sweepY - 36, 0, sweepY + 36);
      barGrad.addColorStop(0, 'rgba(56,189,248,0)');
      barGrad.addColorStop(0.5, 'rgba(56,189,248,0.12)');
      barGrad.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = barGrad;
      ctx.fillRect(0, sweepY - 36, w, 72);

      // Wide outer arcs
      ctx.strokeStyle = `rgba(${accent}, 0.18)`;
      ctx.lineWidth = 1.5;
      const r = Math.min(w, h) * 0.44;
      ctx.beginPath();
      ctx.arc(cx, cy, r, -0.45, 0.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI - 0.45, Math.PI + 0.45);
      ctx.stroke();
    } else if (this.activeLens === 'scan') {
      // Crisp targeting reticle grid + sweeping vertical radar beam
      const sweepX = ((this.elapsed * 220) % (w + 160)) - 80;
      const beamGrad = ctx.createLinearGradient(sweepX - 48, 0, sweepX + 12, 0);
      beamGrad.addColorStop(0, 'rgba(245,158,11,0)');
      beamGrad.addColorStop(0.85, 'rgba(245,158,11,0.13)');
      beamGrad.addColorStop(1, 'rgba(245,158,11,0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(sweepX - 48, 0, 60, h);

      // Rotating dashed target ring
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.elapsed * 0.22);
      ctx.strokeStyle = `rgba(${accent}, 0.2)`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(w, h) * 0.36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else {
      // CLOSE READ: Tight concentric macro iris rings + precision ticks
      const baseR = Math.min(w, h) * 0.32;
      const pulse = Math.sin(this.elapsed * 3.2) * 5;
      ctx.strokeStyle = `rgba(${accent}, 0.24)`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR + pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${accent}, 0.14)`;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 1.18 - pulse * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 5. Title screen rotating optical emblem watermark behind title card
    if (this.screen === 'title' && this.emblemReady) {
      const size = Math.min(w, h) * 0.52;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.elapsed * 0.12);
      ctx.globalAlpha = 0.24;
      ctx.drawImage(this.emblemImg, -size * 0.5, -size * 0.5, size, size);
      ctx.restore();
    }

    // 6. Lens-shift aperture shockwave
    if (this.lensPulse > 0.01) {
      const r = (1 - this.lensPulse) * Math.min(w, h) * 0.65 + 40;
      ctx.strokeStyle = `rgba(${accent}, ${this.lensPulse * 0.55})`;
      ctx.lineWidth = 3 * this.lensPulse + 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 7. Urgency red edge pulse when countdown < 4s
    if (this.urgency > 0.01 && this.screen === 'playing') {
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 10);
      const alpha = this.urgency * (0.14 + 0.14 * pulse);
      const uGrad = ctx.createRadialGradient(cx, cy, maxR * 0.45, cx, cy, maxR);
      uGrad.addColorStop(0, 'rgba(244,63,94,0)');
      uGrad.addColorStop(1, `rgba(244,63,94,${alpha.toFixed(3)})`);
      ctx.fillStyle = uGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // 8. Feedback flash
    if (Math.abs(this.feedbackFlash) > 0.01) {
      const pos = this.feedbackFlash > 0;
      const a = Math.abs(this.feedbackFlash) * 0.16;
      ctx.fillStyle = pos ? `rgba(52,211,153,${a})` : `rgba(244,63,94,${a})`;
      ctx.fillRect(0, 0, w, h);
    }

    // 9. Particles
    for (const p of this.particles) {
      const t = 1 - p.life / p.maxLife;
      ctx.globalAlpha = t;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * t, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  public dispose(): void {
    window.removeEventListener('resize', this.onResizeBound);
  }
}
