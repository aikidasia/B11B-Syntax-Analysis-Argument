interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

interface StampRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  rotation: number;
  vRot: number;
  shape: 'circle' | 'rect';
}

export class DeskFX {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;

  private deskImg: HTMLImageElement | null = null;
  private deskLoaded = false;

  private motes: DustMote[] = [];
  private rings: StampRing[] = [];
  private sparks: SparkParticle[] = [];

  private resizeHandler: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D context for desk canvas');
    }
    this.ctx = context;

    this.resizeHandler = () => this.resize();
    window.addEventListener('resize', this.resizeHandler);
    this.resize();
    this.initMotes();
    this.loadDeskImage();
  }

  private loadDeskImage(): void {
    const img = new Image();
    img.onload = () => {
      this.deskImg = img;
      this.deskLoaded = true;
    };
    img.src = 'assets/backgrounds/summit_desk.png';
  }

  private initMotes(): void {
    this.motes = [];
    for (let i = 0; i < 32; i++) {
      this.motes.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 1.0 + Math.random() * 2.0,
        vx: (Math.random() - 0.5) * 9,
        vy: -3 - Math.random() * 8,
        alpha: 0.08 + Math.random() * 0.16,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  public resize(): void {
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(240, window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public emitStampBurst(x: number, y: number, color = '#1e8a52'): void {
    this.rings.push({
      x,
      y,
      radius: 10,
      maxRadius: 92,
      alpha: 0.9,
      color,
      lineWidth: 4.5
    });
    this.rings.push({
      x,
      y,
      radius: 6,
      maxRadius: 62,
      alpha: 0.75,
      color: '#d4af37',
      lineWidth: 2.5
    });

    for (let i = 0; i < 20; i++) {
      const angle = (Math.PI * 2 * i) / 20 + (Math.random() - 0.5) * 0.25;
      const speed = 55 + Math.random() * 145;
      const isGold = i % 3 === 0;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: isGold ? 3 + Math.random() * 3 : 2.5 + Math.random() * 3,
        alpha: 1,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.28,
        color: isGold ? '#e6c25b' : color,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 7,
        shape: isGold ? 'rect' : 'circle'
      });
    }
  }

  public emitMismatchPulse(x: number, y: number): void {
    this.rings.push({
      x,
      y,
      radius: 8,
      maxRadius: 56,
      alpha: 0.75,
      color: '#c94a4a',
      lineWidth: 3
    });
  }

  public emitRatifyCelebration(cx?: number, cy?: number): void {
    const x = cx ?? this.width * 0.5;
    const y = cy ?? this.height * 0.5;

    this.rings.push({
      x,
      y,
      radius: 18,
      maxRadius: 210,
      alpha: 0.95,
      color: '#229954',
      lineWidth: 6
    });
    this.rings.push({
      x,
      y,
      radius: 12,
      maxRadius: 155,
      alpha: 0.85,
      color: '#e6c25b',
      lineWidth: 3.5
    });

    const palette = ['#229954', '#e6c25b', '#f8efd4', '#2e8b57', '#d4af37'];
    for (let i = 0; i < 48; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * 260;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        size: 4 + Math.random() * 5,
        alpha: 1,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.65,
        color: palette[i % palette.length],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 9,
        shape: i % 2 === 0 ? 'rect' : 'circle'
      });
    }
  }

  public step(dt: number): void {
    const safeDt = Math.min(Math.max(dt, 0), 0.1);
    this.time += safeDt;

    for (const m of this.motes) {
      m.x += m.vx * safeDt + Math.sin(this.time * 0.7 + m.phase) * 3 * safeDt;
      m.y += m.vy * safeDt;
      if (m.y < -8) {
        m.y = this.height + 8;
        m.x = Math.random() * this.width;
      }
      if (m.x < -8) m.x = this.width + 8;
      if (m.x > this.width + 8) m.x = -8;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.radius += (r.maxRadius - r.radius) * Math.min(1, safeDt * 7.5) + 45 * safeDt;
      r.alpha -= safeDt * 1.9;
      if (r.alpha <= 0.01 || r.radius >= r.maxRadius) {
        this.rings.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += safeDt;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.vx *= Math.pow(0.18, safeDt);
      s.vy = s.vy * Math.pow(0.28, safeDt) + 120 * safeDt;
      s.x += s.vx * safeDt;
      s.y += s.vy * safeDt;
      s.rotation += s.vRot * safeDt;
      s.alpha = 1 - s.life / s.maxLife;
    }
  }

  public render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // Base rich walnut fallback
    ctx.fillStyle = '#241710';
    ctx.fillRect(0, 0, w, h);

    // Draw summit desk artwork cover-fitted
    if (this.deskLoaded && this.deskImg) {
      const imgRatio = this.deskImg.naturalWidth / Math.max(1, this.deskImg.naturalHeight);
      const canvasRatio = w / Math.max(1, h);
      let drawW = w;
      let drawH = h;
      let offsetX = 0;
      let offsetY = 0;
      if (canvasRatio > imgRatio) {
        drawW = w;
        drawH = w / imgRatio;
        offsetY = (h - drawH) * 0.5;
      } else {
        drawH = h;
        drawW = h * imgRatio;
        offsetX = (w - drawW) * 0.5;
      }
      ctx.drawImage(this.deskImg, offsetX, offsetY, drawW, drawH);
    }

    // Subtle breathing overhead warm desk-lamp light
    const lampPulse = 0.14 + Math.sin(this.time * 1.1) * 0.025;
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.32, 40, w * 0.5, h * 0.45, Math.max(w, h) * 0.72);
    grad.addColorStop(0, `rgba(255, 224, 165, ${lampPulse})`);
    grad.addColorStop(0.55, 'rgba(32, 18, 10, 0.12)');
    grad.addColorStop(1, 'rgba(12, 7, 4, 0.52)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Ambient warm dust motes
    for (const m of this.motes) {
      const twinkle = 0.65 + 0.35 * Math.sin(this.time * 1.6 + m.phase);
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 232, 185, ${(m.alpha * twinkle).toFixed(3)})`;
      ctx.fill();
    }

    // Expanding ink-stamp rings
    for (const r of this.rings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Ink & gold spark particles
    for (const s of this.sparks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rotation);
      ctx.fillStyle = s.color;
      if (s.shape === 'rect') {
        ctx.fillRect(-s.size * 0.6, -s.size * 0.35, s.size * 1.2, s.size * 0.7);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, s.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  public dispose(): void {
    window.removeEventListener('resize', this.resizeHandler);
  }
}
