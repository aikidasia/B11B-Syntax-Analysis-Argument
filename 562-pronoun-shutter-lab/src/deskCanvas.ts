interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  rot: number;
  vrot: number;
  shape: 'circle' | 'rect';
}

interface DustMote {
  x: number;
  y: number;
  r: number;
  speedX: number;
  speedY: number;
  phase: number;
}

export class DeskCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement;
  private bgLoaded = false;
  private width = 1280;
  private height = 720;
  private time = 0;
  private particles: Particle[] = [];
  private dust: DustMote[] = [];
  private shakeTime = 0;
  private shakeMag = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;

    this.bgImg = new Image();
    this.bgImg.onload = () => {
      this.bgLoaded = true;
    };
    this.bgImg.src = 'assets/backgrounds/editorial_desk.png';

    for (let i = 0; i < 24; i++) {
      this.dust.push({
        x: Math.random(),
        y: Math.random(),
        r: 1 + Math.random() * 2,
        speedX: 0.004 + Math.random() * 0.006,
        speedY: -0.002 + Math.random() * 0.004,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.resize();
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, window.innerWidth);
    this.height = Math.max(1, window.innerHeight);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  spawnStampBurst(normX = 0.65, normY = 0.64): void {
    const cx = this.width * normX;
    const cy = this.height * normY;
    const colors = ['#196b4d', '#2b9970', '#ebd08c', '#f7f1e3'];
    for (let i = 0; i < 22; i++) {
      const angle = (Math.PI * 2 * i) / 22 + (Math.random() - 0.5) * 0.25;
      const speed = 60 + Math.random() * 140;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        size: 3 + Math.random() * 4,
        alpha: 1,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 8,
        shape: i % 2 === 0 ? 'circle' : 'rect',
      });
    }
    this.shakeTime = 0.16;
    this.shakeMag = 3.5;
  }

  spawnErrorSparks(): void {
    const cx = this.width * 0.5;
    const cy = this.height * 0.55;
    const colors = ['#b8322a', '#e36459', '#f2b7a9'];
    for (let i = 0; i < 14; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 110;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 120,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 3,
        alpha: 1,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.2,
        color: colors[i % colors.length],
        rot: 0,
        vrot: (Math.random() - 0.5) * 10,
        shape: 'rect',
      });
    }
    this.shakeTime = 0.14;
    this.shakeMag = 4;
  }

  spawnCelebration(): void {
    const colors = ['#ebd08c', '#c99b43', '#2b9970', '#f7f1e3', '#e05d4f'];
    for (let i = 0; i < 48; i++) {
      const fromLeft = i % 2 === 0;
      const x = fromLeft ? this.width * 0.18 : this.width * 0.82;
      const y = this.height * 0.65;
      const vx = (fromLeft ? 1 : -1) * (110 + Math.random() * 200);
      const vy = -(220 + Math.random() * 240);
      this.particles.push({
        x,
        y,
        vx,
        vy,
        size: 5 + Math.random() * 5,
        alpha: 1,
        life: 0,
        maxLife: 1.4 + Math.random() * 0.8,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 9,
        shape: 'rect',
      });
    }
  }

  step(dt: number): void {
    const clampedDt = Math.min(Math.max(dt, 0), 0.1);
    this.time += clampedDt;

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - clampedDt);
    }

    for (const m of this.dust) {
      m.x = (m.x + m.speedX * clampedDt) % 1;
      m.y = (m.y + m.speedY * clampedDt + 1) % 1;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += clampedDt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.vy += 260 * clampedDt;
      p.vx *= 0.985;
      p.rot += p.vrot * clampedDt;
      p.alpha = 1 - p.life / p.maxLife;
    }

    this.render();
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.save();
    if (this.shakeTime > 0) {
      const ratio = this.shakeTime / 0.16;
      const ox = (Math.random() - 0.5) * 2 * this.shakeMag * ratio;
      const oy = (Math.random() - 0.5) * 2 * this.shakeMag * ratio;
      ctx.translate(ox, oy);
    }

    // Fallback warm walnut background
    ctx.fillStyle = '#2d2016';
    ctx.fillRect(0, 0, w, h);

    // Draw raster editorial drafting desk background (cover fit)
    if (this.bgLoaded && this.bgImg.naturalWidth > 0) {
      const imgAspect = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
      const viewAspect = w / h;
      let drawW = w;
      let drawH = h;
      let drawX = 0;
      let drawY = 0;
      if (viewAspect > imgAspect) {
        drawW = w;
        drawH = w / imgAspect;
        drawY = (h - drawH) * 0.5;
      } else {
        drawH = h;
        drawW = h * imgAspect;
        drawX = (w - drawW) * 0.5;
      }
      ctx.drawImage(this.bgImg, drawX, drawY, drawW, drawH);
    }

    // Warm animated overhead desk lamp glow
    const lampPulse = 0.045 + Math.sin(this.time * 1.1) * 0.012;
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.44, 40, w * 0.5, h * 0.44, Math.max(w, h) * 0.65);
    grad.addColorStop(0, `rgba(255, 240, 200, ${lampPulse})`);
    grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.04)');
    grad.addColorStop(1, 'rgba(12, 8, 4, 0.42)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Gentle floating archival dust motes in the lamp cone
    for (const m of this.dust) {
      const a = 0.12 + 0.1 * Math.sin(this.time * 1.6 + m.phase);
      ctx.fillStyle = `rgba(255, 242, 206, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Active particles (stamp ink bursts, celebration confetti, error sparks)
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
      }
      ctx.restore();
    }

    ctx.restore();
  }
}
