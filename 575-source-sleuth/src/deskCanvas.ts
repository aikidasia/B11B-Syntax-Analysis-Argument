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
}

export class DeskCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement;
  private bgLoaded = false;
  private width = 1280;
  private height = 720;
  private elapsed = 0;
  private particles: Particle[] = [];
  private botGlitchIntensity = 0;
  private staticHoverActive = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;

    this.bgImg = new Image();
    this.bgImg.onload = () => {
      this.bgLoaded = true;
    };
    this.bgImg.src = 'assets/backgrounds/desk_bg.png';

    this.resize();
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(240, window.innerHeight);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public setBotGlitch(active: boolean): void {
    this.botGlitchIntensity = active ? 1 : 0;
  }

  public setStaticHover(active: boolean): void {
    this.staticHoverActive = active;
  }

  public spawnStampBurst(kind: 'verify' | 'reject' | 'retraction' | 'quarantine'): void {
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const palette =
      kind === 'verify'
        ? ['#10b981', '#34d399', '#fbbf24']
        : kind === 'quarantine'
          ? ['#38bdf8', '#10b981', '#e0f2fe']
          : ['#ef4444', '#f97316', '#fca5a5'];

    const count = kind === 'retraction' ? 38 : 28;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 110 + Math.random() * 260;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 40,
        y: cy + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        size: 3 + Math.random() * 5,
        alpha: 1,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45,
        color: palette[i % palette.length]
      });
    }
  }

  public step(dt: number): void {
    this.elapsed += dt;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 240 * dt;
      p.vx *= 0.97;
      p.alpha = 1 - p.life / p.maxLife;
    }
  }

  public render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.clearRect(0, 0, w, h);

    // Base deep slate fill
    ctx.fillStyle = '#0d1524';
    ctx.fillRect(0, 0, w, h);

    // Cover-fit desk illustration
    if (this.bgLoaded && this.bgImg.naturalWidth > 0) {
      const imgAspect = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
      const viewAspect = w / h;
      let drawW = w;
      let drawH = h;
      let ox = 0;
      let oy = 0;
      if (viewAspect > imgAspect) {
        drawW = w;
        drawH = w / imgAspect;
        oy = (h - drawH) * 0.5;
      } else {
        drawH = h;
        drawW = h * imgAspect;
        ox = (w - drawW) * 0.5;
      }
      ctx.drawImage(this.bgImg, ox, oy, drawW, drawH);
    }

    // Subtle animated desk-lamp warm glow breathing
    const pulse = 0.08 + Math.sin(this.elapsed * 0.85) * 0.025;
    const lampGrad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.38,
      Math.min(w, h) * 0.06,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.72
    );
    lampGrad.addColorStop(0, `rgba(251, 191, 36, ${pulse.toFixed(3)})`);
    lampGrad.addColorStop(0.55, 'rgba(15, 23, 42, 0.25)');
    lampGrad.addColorStop(1, 'rgba(6, 10, 19, 0.68)');
    ctx.fillStyle = lampGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle newsroom live signal waveform along bottom desk margin
    ctx.save();
    const waveY = h - 18;
    ctx.strokeStyle = this.botGlitchIntensity > 0
      ? 'rgba(239, 68, 68, 0.34)'
      : this.staticHoverActive
        ? 'rgba(245, 158, 11, 0.42)'
        : 'rgba(56, 189, 248, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const amp = this.botGlitchIntensity > 0 ? 7 : this.staticHoverActive ? 5.5 : 3;
    const freq = this.staticHoverActive ? 0.09 : 0.025;
    for (let x = 0; x <= w; x += 12) {
      const jitter = this.staticHoverActive || this.botGlitchIntensity > 0
        ? Math.sin(x * 0.37 + this.elapsed * 29) * 2.5
        : 0;
      const y = waveY + Math.sin(x * freq + this.elapsed * 2.4) * amp + jitter;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // Bot surge peripheral scanline interference
    if (this.botGlitchIntensity > 0) {
      ctx.save();
      const stripeY = ((this.elapsed * 180) % (h + 60)) - 30;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.08)';
      ctx.fillRect(0, stripeY, w, 18);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.06)';
      ctx.fillRect(0, (stripeY + h * 0.45) % h, w, 8);
      ctx.restore();
    }

    // Stamp & clue burst particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
