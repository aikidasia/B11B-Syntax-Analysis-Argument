interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
  shape: 'circle' | 'spark' | 'shard';
  rot: number;
  vrot: number;
}

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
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

export class ForgeVfxCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement;
  private bgReady = false;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;
  private particles: Particle[] = [];
  private rings: PulseRing[] = [];
  private motes: DustMote[] = [];
  private rafId = 0;
  private lastTs = 0;
  private paused = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context for ForgeVfxCanvas');
    }
    this.ctx = ctx;

    this.bgImg = new Image();
    this.bgImg.onload = () => {
      this.bgReady = true;
    };
    this.bgImg.src = 'assets/backgrounds/workshop_bg.png';

    this.resize();
    this.seedDustMotes();
    window.addEventListener('resize', this.handleResize);
    this.startLoop();
  }

  private handleResize = (): void => {
    this.resize();
  };

  resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(240, window.innerHeight);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  private seedDustMotes(): void {
    this.motes = [];
    for (let i = 0; i < 36; i++) {
      this.motes.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 1 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 12,
        vy: -5 - Math.random() * 10,
        alpha: 0.14 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  emitSparks(x: number, y: number, color: string, count = 20): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 220;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: 2.2 + Math.random() * 3.5,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.4,
        color,
        gravity: 340,
        shape: i % 2 === 0 ? 'spark' : 'circle',
        rot: angle,
        vrot: (Math.random() - 0.5) * 8,
      });
    }
    this.rings.push({
      x,
      y,
      radius: 10,
      maxRadius: 90,
      life: 0,
      maxLife: 0.42,
      color,
    });
  }

  emitChiselShavings(x: number, y: number): void {
    const colors = ['#f7d979', '#e5a336', '#fff2c2', '#c88d2c'];
    for (let i = 0; i < 28; i++) {
      const angle = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const speed = 90 + Math.random() * 240;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 80,
        y: y + (Math.random() - 0.5) * 16,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 4.5,
        life: 0,
        maxLife: 0.5 + Math.random() * 0.45,
        color: colors[i % colors.length],
        gravity: 460,
        shape: 'shard',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 14,
      });
    }
    this.rings.push({
      x,
      y,
      radius: 14,
      maxRadius: 130,
      life: 0,
      maxLife: 0.5,
      color: '#f4c762',
    });
  }

  emitSealBurst(x: number, y: number): void {
    const colors = ['#e5484d', '#f4c762', '#fff3cf', '#3ec48f'];
    for (let i = 0; i < 42; i++) {
      const angle = (i / 42) * Math.PI * 2 + Math.random() * 0.12;
      const speed = 110 + Math.random() * 260;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 4.5,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.45,
        color: colors[i % colors.length],
        gravity: 190,
        shape: i % 3 === 0 ? 'shard' : 'spark',
        rot: angle,
        vrot: (Math.random() - 0.5) * 10,
      });
    }
    this.rings.push({
      x,
      y,
      radius: 16,
      maxRadius: 210,
      life: 0,
      maxLife: 0.65,
      color: '#f4c762',
    });
  }

  step(dt: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(0.05, Math.max(0, dt));
    this.time += clampedDt;

    for (const m of this.motes) {
      m.x += m.vx * clampedDt + Math.sin(this.time * 0.9 + m.phase) * 4 * clampedDt;
      m.y += m.vy * clampedDt;
      if (m.y < -10) {
        m.y = this.height + 10;
        m.x = Math.random() * this.width;
      }
      if (m.x < -10) m.x = this.width + 10;
      if (m.x > this.width + 10) m.x = -10;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += clampedDt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * clampedDt;
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.rot += p.vrot * clampedDt;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += clampedDt;
      if (r.life >= r.maxLife) {
        this.rings.splice(i, 1);
        continue;
      }
      const t = r.life / r.maxLife;
      r.radius = 12 + (r.maxRadius - 12) * (1 - (1 - t) * (1 - t));
    }

    this.render();
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.clearRect(0, 0, w, h);

    // Base background image (cover fit)
    if (this.bgReady) {
      const imgAspect = this.bgImg.naturalWidth / Math.max(1, this.bgImg.naturalHeight);
      const viewAspect = w / Math.max(1, h);
      let drawW = w;
      let drawH = h;
      let dx = 0;
      let dy = 0;
      if (viewAspect > imgAspect) {
        drawW = w;
        drawH = w / imgAspect;
        dy = (h - drawH) * 0.5;
      } else {
        drawH = h;
        drawW = h * imgAspect;
        dx = (w - drawW) * 0.5;
      }
      ctx.drawImage(this.bgImg, dx, dy, drawW, drawH);
    } else {
      ctx.fillStyle = '#132036';
      ctx.fillRect(0, 0, w, h);
    }

    // Warm animated desk lamp glow + dark editorial vignette
    const pulse = 0.05 * Math.sin(this.time * 1.4);
    const lampGrad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.14,
      20,
      w * 0.5,
      h * 0.48,
      Math.max(w, h) * 0.78
    );
    lampGrad.addColorStop(0, `rgba(244, 199, 98, ${0.14 + pulse})`);
    lampGrad.addColorStop(0.55, 'rgba(15, 25, 44, 0.24)');
    lampGrad.addColorStop(1, 'rgba(7, 11, 20, 0.62)');
    ctx.fillStyle = lampGrad;
    ctx.fillRect(0, 0, w, h);

    // Floating warm dust motes
    for (const m of this.motes) {
      const twinkle = 0.6 + 0.4 * Math.sin(this.time * 2.1 + m.phase);
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(250, 224, 160, ${m.alpha * twinkle})`;
      ctx.fill();
    }

    // Pulse rings
    for (const r of this.rings) {
      const alpha = Math.max(0, 1 - r.life / r.maxLife);
      ctx.save();
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = alpha * 0.75;
      ctx.lineWidth = 3 * alpha + 1;
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.shape === 'spark') {
        ctx.fillRect(-p.size * 1.4, -p.size * 0.35, p.size * 2.8, p.size * 0.7);
      } else if (p.shape === 'shard') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.85, p.size * 0.7);
        ctx.lineTo(-p.size * 0.85, p.size * 0.5);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private startLoop(): void {
    const tick = (ts: number) => {
      const dt = this.lastTs ? (ts - this.lastTs) / 1000 : 1 / 60;
      this.lastTs = ts;
      this.step(dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
  }
}
