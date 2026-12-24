import type { NeonThread } from '../types';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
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

export class DeskRenderer {
  private bgCanvas: HTMLCanvasElement;
  private fxCanvas: HTMLCanvasElement;
  private bgCtx: CanvasRenderingContext2D;
  private fxCtx: CanvasRenderingContext2D;

  private width = 1280;
  private height = 720;
  private dpr = 1;

  private deskImg: HTMLImageElement;
  private lampImg: HTMLImageElement;
  private lensImg: HTMLImageElement;
  private pinImg: HTMLImageElement;
  private deskLoaded = false;
  private lampLoaded = false;
  private lensLoaded = false;
  private pinLoaded = false;

  private threads: NeonThread[] = [];
  private sparks: Spark[] = [];
  private dust: DustMote[] = [];
  private elapsed = 0;

  public lampOn = true;
  public lensOn = false;
  public isTitleScreen = true;
  public lampTarget = { x: 480, y: 360 };
  public lampCurrent = { x: 480, y: 360 };
  public lensPos = { x: 480, y: 460 };
  public lensTarget = { x: 480, y: 460 };

  constructor(bgCanvas: HTMLCanvasElement, fxCanvas: HTMLCanvasElement) {
    this.bgCanvas = bgCanvas;
    this.fxCanvas = fxCanvas;
    const bgCtx = bgCanvas.getContext('2d');
    const fxCtx = fxCanvas.getContext('2d');
    if (!bgCtx || !fxCtx) {
      throw new Error('Could not acquire 2D canvas contexts');
    }
    this.bgCtx = bgCtx;
    this.fxCtx = fxCtx;

    this.deskImg = this.loadImage('assets/backgrounds/desk_surface.png', () => {
      this.deskLoaded = true;
      this.drawBackground();
    });
    this.lampImg = this.loadImage('assets/sprites/desk_lamp.png', () => {
      this.lampLoaded = true;
    });
    this.lensImg = this.loadImage('assets/sprites/magnifying_glass.png', () => {
      this.lensLoaded = true;
    });
    this.pinImg = this.loadImage('assets/sprites/pushpin_brass.png', () => {
      this.pinLoaded = true;
    });

    this.initDust();
    this.resize();
  }

  private loadImage(src: string, onLoad: () => void): HTMLImageElement {
    const img = new Image();
    img.onload = onLoad;
    img.src = src;
    return img;
  }

  private initDust(): void {
    this.dust = [];
    for (let i = 0; i < 24; i++) {
      this.dust.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.012,
        vy: -0.004 - Math.random() * 0.008,
        r: 1.1 + Math.random() * 1.8,
        alpha: 0.14 + Math.random() * 0.25,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public resize(): void {
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(320, window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    for (const c of [this.bgCanvas, this.fxCanvas]) {
      c.width = Math.floor(this.width * this.dpr);
      c.height = Math.floor(this.height * this.dpr);
      c.style.width = `${this.width}px`;
      c.style.height = `${this.height}px`;
    }

    this.bgCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.fxCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.lampTarget = { x: this.width * 0.38, y: this.height * 0.52 };
    this.drawBackground();
  }

  public clearThreads(): void {
    this.threads = [];
  }

  public addThread(thread: Omit<NeonThread, 'progress' | 'pulsePhase'>): void {
    this.threads.push({
      ...thread,
      progress: 0,
      pulsePhase: 0,
    });
    this.spawnSparks(thread.fromX, thread.fromY, thread.color, thread.isEvidenceLink ? 18 : 10);
    this.spawnSparks(thread.toX, thread.toY, thread.color, thread.isEvidenceLink ? 24 : 14);
  }

  public spawnSparks(x: number, y: number, color: string, count = 14): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 55 + Math.random() * 155;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        color,
        size: 2 + Math.random() * 2.6,
      });
    }
  }

  public step(dt: number): void {
    const clamped = Math.min(dt, 0.05);
    this.elapsed += clamped;

    // Smooth lamp target tracking
    const lerp = 1 - Math.exp(-clamped * 7);
    this.lampCurrent.x += (this.lampTarget.x - this.lampCurrent.x) * lerp;
    this.lampCurrent.y += (this.lampTarget.y - this.lampCurrent.y) * lerp;

    const lensLerp = 1 - Math.exp(-clamped * 16);
    this.lensPos.x += (this.lensTarget.x - this.lensPos.x) * lensLerp;
    this.lensPos.y += (this.lensTarget.y - this.lensPos.y) * lensLerp;

    for (const th of this.threads) {
      if (th.progress < 1) {
        th.progress = Math.min(1, th.progress + clamped * 3.4);
      }
      th.pulsePhase = (th.pulsePhase + clamped * (th.isEvidenceLink ? 1.15 : 0.7)) % 1;
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += clamped;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * clamped;
      s.y += s.vy * clamped;
      s.vx *= 0.94;
      s.vy *= 0.94;
    }

    for (const m of this.dust) {
      m.x += m.vx * clamped;
      m.y += m.vy * clamped;
      if (m.y < -0.05) {
        m.y = 1.05;
        m.x = Math.random();
      }
      if (m.x < -0.05) m.x = 1.05;
      if (m.x > 1.05) m.x = -0.05;
    }
  }

  public drawBackground(): void {
    const ctx = this.bgCtx;
    const w = this.width;
    const h = this.height;

    ctx.clearRect(0, 0, w, h);

    if (this.deskLoaded && this.deskImg.naturalWidth > 0) {
      const imgRatio = this.deskImg.naturalWidth / this.deskImg.naturalHeight;
      const viewRatio = w / h;
      let drawW = w;
      let drawH = h;
      let ox = 0;
      let oy = 0;
      if (viewRatio > imgRatio) {
        drawW = w;
        drawH = w / imgRatio;
        oy = (h - drawH) * 0.5;
      } else {
        drawH = h;
        drawW = h * imgRatio;
        ox = (w - drawW) * 0.5;
      }
      ctx.drawImage(this.deskImg, ox, oy, drawW, drawH);
    } else {
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
      grad.addColorStop(0, '#1f2d3d');
      grad.addColorStop(1, '#0e151f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Subtle archival vignette so foreground dossiers pop
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(6, 10, 16, 0.04)');
    vig.addColorStop(1, 'rgba(4, 7, 12, 0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  public renderFx(): void {
    const ctx = this.fxCtx;
    const w = this.width;
    const h = this.height;
    ctx.clearRect(0, 0, w, h);

    // On Title Screen, render gentle ambient neon lexicon threads in the background
    if (this.isTitleScreen) {
      this.drawAmbientTitleThreads(ctx, w, h);
    }

    // Render active solved Neon Threads
    for (const th of this.threads) {
      this.drawNeonThread(ctx, th);
    }

    // Render Desk Lamp warm spotlight + dust motes + brass lamp prop
    this.drawDeskLamp(ctx, w, h);

    // Render celebratory sparks
    for (const s of this.sparks) {
      const t = 1 - s.life / s.maxLife;
      ctx.save();
      ctx.globalAlpha = t;
      ctx.fillStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * t, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Render interactive Magnifying Glass when active
    if (this.lensOn && !this.isTitleScreen) {
      this.drawMagnifyingGlass(ctx);
    }
  }

  private drawAmbientTitleThreads(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const anchors = [
      { x: w * 0.18, y: h * 0.16, color: '#60a5fa', glow: 'rgba(96,165,250,0.5)' },
      { x: w * 0.82, y: h * 0.18, color: '#34d399', glow: 'rgba(52,211,153,0.5)' },
      { x: w * 0.16, y: h * 0.84, color: '#f472b6', glow: 'rgba(244,114,182,0.5)' },
      { x: w * 0.84, y: h * 0.82, color: '#fbbf24', glow: 'rgba(251,191,36,0.5)' },
    ];

    anchors.forEach((a, idx) => {
      const phase = (this.elapsed * 0.35 + idx * 0.25) % 1;
      const demo: NeonThread = {
        id: `demo-${idx}`,
        fromX: cx,
        fromY: cy,
        toX: a.x,
        toY: a.y,
        color: a.color,
        glow: a.glow,
        progress: 1,
        pulsePhase: phase,
        isEvidenceLink: false,
      };
      ctx.save();
      ctx.globalAlpha = 0.52;
      this.drawNeonThread(ctx, demo);
      ctx.restore();
    });
  }

  private drawNeonThread(ctx: CanvasRenderingContext2D, th: NeonThread): void {
    const p = this.easeOutBack(th.progress);
    const curX = th.fromX + (th.toX - th.fromX) * Math.min(1, p);
    const curY = th.fromY + (th.toY - th.fromY) * Math.min(1, p);

    const midX = (th.fromX + curX) * 0.5;
    const sag = th.isEvidenceLink ? -36 : 26;
    const midY = (th.fromY + curY) * 0.5 + sag;

    ctx.save();
    ctx.lineCap = 'round';

    // Outer neon bloom
    ctx.strokeStyle = th.color;
    ctx.shadowColor = th.color;
    ctx.shadowBlur = th.isEvidenceLink ? 18 : 12;
    ctx.lineWidth = th.isEvidenceLink ? 4.2 : 2.8;
    ctx.globalAlpha = th.isEvidenceLink ? 0.92 : 0.78;
    ctx.beginPath();
    ctx.moveTo(th.fromX, th.fromY);
    ctx.quadraticCurveTo(midX, midY, curX, curY);
    ctx.stroke();

    // Inner bright filament
    ctx.strokeStyle = '#ffffff';
    ctx.shadowBlur = 4;
    ctx.lineWidth = th.isEvidenceLink ? 1.5 : 1.0;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(th.fromX, th.fromY);
    ctx.quadraticCurveTo(midX, midY, curX, curY);
    ctx.stroke();

    // Animated traveling light pulse along the bezier thread
    if (th.progress >= 0.95) {
      const t = th.pulsePhase;
      const inv = 1 - t;
      const px = inv * inv * th.fromX + 2 * inv * t * midX + t * t * th.toX;
      const py = inv * inv * th.fromY + 2 * inv * t * midY + t * t * th.toY;
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = th.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(px, py, th.isEvidenceLink ? 4.2 : 3.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Brass pushpins at both anchors
    if (this.pinLoaded) {
      const pinSize = th.isEvidenceLink ? 22 : 18;
      ctx.shadowBlur = 6;
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.drawImage(this.pinImg, th.fromX - pinSize / 2, th.fromY - pinSize / 2, pinSize, pinSize);
      if (th.progress > 0.85) {
        ctx.drawImage(this.pinImg, curX - pinSize / 2, curY - pinSize / 2, pinSize, pinSize);
      }
    }

    ctx.restore();
  }

  private drawDeskLamp(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const compact = w < 900 || h < 500;
    const lampSize = compact ? 70 : 98;
    const anchorX = w - (compact ? 32 : 44);
    const anchorY = compact ? 36 : 44;

    if (this.lampOn) {
      const tx = this.lampCurrent.x;
      const ty = this.lampCurrent.y;
      const poolRadius = Math.min(w, h) * (compact ? 0.58 : 0.52);

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      // Soft warm overhead desk lamp pool (no hard polygon seam)
      const pool = ctx.createRadialGradient(tx, ty, 18, tx, ty, poolRadius);
      pool.addColorStop(0, 'rgba(255, 226, 152, 0.22)');
      pool.addColorStop(0.45, 'rgba(251, 191, 36, 0.11)');
      pool.addColorStop(0.8, 'rgba(251, 191, 36, 0.03)');
      pool.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = pool;
      ctx.fillRect(0, 0, w, h);

      // Soft warm bulb halo directly beneath lamp head
      const bulbHalo = ctx.createRadialGradient(anchorX - 18, anchorY + 14, 4, anchorX - 18, anchorY + 14, lampSize * 1.15);
      bulbHalo.addColorStop(0, 'rgba(255, 236, 178, 0.28)');
      bulbHalo.addColorStop(0.5, 'rgba(251, 191, 36, 0.08)');
      bulbHalo.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = bulbHalo;
      ctx.fillRect(anchorX - lampSize * 1.5, anchorY - lampSize, lampSize * 2.5, lampSize * 2.5);

      // Floating warm dust motes inside light
      for (const m of this.dust) {
        const mx = m.x * w;
        const my = m.y * h;
        const dist = Math.hypot(mx - tx, my - ty);
        if (dist < poolRadius * 1.1) {
          const fade = 1 - dist / (poolRadius * 1.1);
          const twinkle = 0.65 + 0.35 * Math.sin(this.elapsed * 2.2 + m.phase);
          ctx.fillStyle = `rgba(255, 238, 186, ${(m.alpha * fade * twinkle).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(mx, my, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Draw brass desk lamp sprite in top-right corner
    if (this.lampLoaded) {
      ctx.save();
      ctx.translate(anchorX, anchorY);
      const aimAngle = Math.atan2(this.lampCurrent.y - anchorY, this.lampCurrent.x - anchorX);
      // Base sprite points roughly bottom-left (~2.35 rad), so rotate subtly around that
      const rotOffset = Math.max(-0.35, Math.min(0.35, (aimAngle - 2.35) * 0.35));
      ctx.rotate(rotOffset);
      ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 6;
      ctx.globalAlpha = this.lampOn ? 1 : 0.65;
      ctx.drawImage(this.lampImg, -lampSize * 0.55, -lampSize * 0.45, lampSize, lampSize);
      ctx.restore();
    }
  }

  private drawMagnifyingGlass(ctx: CanvasRenderingContext2D): void {
    const x = this.lensPos.x;
    const y = this.lensPos.y;
    const size = this.width < 900 ? 94 : 124;

    ctx.save();
    // Subtle luminous cyan-gold inspection ring
    const ringGrad = ctx.createRadialGradient(x, y, size * 0.14, x, y, size * 0.36);
    ringGrad.addColorStop(0, 'rgba(255, 250, 224, 0.12)');
    ringGrad.addColorStop(0.75, 'rgba(251, 191, 36, 0.18)');
    ringGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = ringGrad;
    ctx.beginPath();
    ctx.arc(x, y, size * 0.36, 0, Math.PI * 2);
    ctx.fill();

    if (this.lensLoaded) {
      // Align the lens center (approx 33%, 33% of sprite) directly onto (x, y)
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 5;
      ctx.drawImage(this.lensImg, x - size * 0.34, y - size * 0.34, size, size);
    }
    ctx.restore();
  }

  private easeOutBack(t: number): number {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const x = Math.max(0, Math.min(1, t));
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }
}
