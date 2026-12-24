import { CHAPTERS } from './data/chapters';
import type { GameScreen } from './types';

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
  rotation: number;
  vRot: number;
}

export class CanvasBackdrop {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cityImg = new Image();
  private deskImg = new Image();
  private cityReady = false;
  private deskReady = false;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private elapsed = 0;
  private mode: GameScreen = 'title';
  private unlockedUpgradeIds = new Set<string>();
  private particles: Particle[] = [];
  private rafId = 0;
  private lastTs = 0;
  private paused = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D backdrop canvas');
    this.ctx = ctx;

    this.cityImg.onload = () => {
      this.cityReady = true;
    };
    this.cityImg.src = 'assets/backgrounds/city_panorama.png';

    this.deskImg.onload = () => {
      this.deskReady = true;
    };
    this.deskImg.src = 'assets/backgrounds/memo_desk.png';

    this.resize();
    window.addEventListener('resize', this.handleResize);
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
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

  setMode(screen: GameScreen, unlockedIds: string[]): void {
    this.mode = screen;
    this.unlockedUpgradeIds = new Set(unlockedIds);
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  spawnCelebrationBurst(normX = 0.5, normY = 0.45, count = 26): void {
    const cx = this.width * normX;
    const cy = this.height * normY;
    const palette = ['#c99738', '#2a7b76', '#f6f0e2', '#d97b43', '#4da39c'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 75 + Math.random() * 190;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: 4 + Math.random() * 6,
        alpha: 1,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.55,
        color: palette[i % palette.length],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 8,
      });
    }
  }

  step(dt: number): void {
    const clamped = Math.min(Math.max(dt, 0), 0.1);
    this.elapsed += clamped;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += clamped;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * clamped;
      p.y += p.vy * clamped;
      p.vy += 240 * clamped;
      p.vx *= 0.98;
      p.rotation += p.vRot * clamped;
      p.alpha = 1 - p.life / p.maxLife;
    }
    this.render();
  }

  private loop = (ts: number): void => {
    const dt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    if (!this.paused) {
      this.step(dt);
    }
    this.rafId = requestAnimationFrame(this.loop);
  };

  private drawCoverImage(img: HTMLImageElement, driftX = 0, driftY = 0, zoom = 1.03): void {
    const iw = img.naturalWidth || 1;
    const ih = img.naturalHeight || 1;
    const scale = Math.max(this.width / iw, this.height / ih) * zoom;
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (this.width - dw) * 0.5 + driftX;
    const dy = (this.height - dh) * 0.5 + driftY;
    this.ctx.drawImage(img, dx, dy, dw, dh);
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    const isDeskMode = this.mode === 'playing';

    if (isDeskMode) {
      ctx.fillStyle = '#182330';
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.deskReady) {
        this.drawCoverImage(this.deskImg, 0, 0, 1.01);
      }
      // Subtle warm brass desk lamp pulse from top-right
      const glowPulse = 0.14 + Math.sin(this.elapsed * 1.4) * 0.025;
      const grad = ctx.createRadialGradient(
        this.width * 0.92,
        this.height * 0.08,
        10,
        this.width * 0.92,
        this.height * 0.08,
        Math.max(this.width, this.height) * 0.65
      );
      grad.addColorStop(0, `rgba(255, 222, 150, ${glowPulse})`);
      grad.addColorStop(1, 'rgba(20, 28, 38, 0.28)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    } else {
      ctx.fillStyle = '#1e2c3a';
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.cityReady) {
        const driftX = Math.sin(this.elapsed * 0.18) * 14;
        const driftY = Math.cos(this.elapsed * 0.12) * 5;
        this.drawCoverImage(this.cityImg, driftX, driftY, 1.05);
      }
      // Atmospheric civic dusk vignette so overlays stay crisp and legible
      const vignette = ctx.createLinearGradient(0, 0, 0, this.height);
      vignette.addColorStop(0, 'rgba(18, 28, 40, 0.42)');
      vignette.addColorStop(0.45, 'rgba(20, 30, 42, 0.24)');
      vignette.addColorStop(1, 'rgba(16, 24, 34, 0.64)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, this.width, this.height);

      // Glowing Civic Infrastructure beacons on New Veridia panorama
      for (const ch of CHAPTERS) {
        const unlocked = this.unlockedUpgradeIds.has(ch.upgrade.id);
        const bx = ch.upgrade.mapX * this.width;
        const by = ch.upgrade.mapY * this.height;
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 2.8 + ch.number * 1.7);

        ctx.save();
        if (unlocked) {
          const r = 18 + pulse * 14;
          const g = ctx.createRadialGradient(bx, by, 2, bx, by, r);
          g.addColorStop(0, 'rgba(245, 204, 102, 0.92)');
          g.addColorStop(0.5, 'rgba(42, 155, 146, 0.45)');
          g.addColorStop(1, 'rgba(42, 155, 146, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(bx, by, r, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#f8e6b4';
          ctx.strokeStyle = '#1c2533';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(246, 240, 226, ${0.35 + pulse * 0.25})`;
          ctx.strokeStyle = 'rgba(28, 37, 51, 0.7)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(bx, by, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Celebratory particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#1c2533';
      ctx.lineWidth = 1;
      ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
      ctx.strokeRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
      ctx.restore();
    }
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
  }
}
