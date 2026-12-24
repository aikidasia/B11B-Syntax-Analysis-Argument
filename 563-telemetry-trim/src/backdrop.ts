interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface StarPoint {
  x: number;
  y: number;
  radius: number;
  phase: number;
  speed: number;
}

/**
 * Full-viewport live 2D Canvas aerospace backdrop:
 * - Renders the illustrated orbital bridge scene with subtle breathing motion
 * - Draws tactical coordinate grid, orbital telemetry sweep, and live oscilloscope
 * - Emits crisp cyan/emerald/crimson particle bursts in sync with gameplay actions
 */
export class TelemetryBackdrop {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly bgImage = new Image();
  private bgReady = false;
  private width = 1280;
  private height = 720;
  private elapsed = 0;
  private signalEnergy = 0.25;
  private errorFlash = 0;
  private stampWave = 0;
  private particles: SparkParticle[] = [];
  private stars: StarPoint[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D canvas context unavailable');
    }
    this.ctx = ctx;

    this.bgImage.onload = () => {
      this.bgReady = true;
    };
    this.bgImage.src = 'assets/bg_orbital_bridge.png';

    for (let i = 0; i < 42; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random() * 0.72,
        radius: 0.7 + Math.random() * 1.3,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.4,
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

  emitTrimBurst(clientX: number, clientY: number): void {
    this.signalEnergy = Math.min(1, this.signalEnergy + 0.45);
    const colors = ['#38bdf8', '#34d399', '#e0f2fe'];
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.3;
      const speed = 55 + Math.random() * 130;
      this.particles.push({
        x: clientX,
        y: clientY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.25,
        size: 1.8 + Math.random() * 2.2,
        color: colors[i % colors.length],
      });
    }
  }

  emitErrorPulse(clientX: number, clientY: number): void {
    this.errorFlash = 1;
    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 90;
      this.particles.push({
        x: clientX,
        y: clientY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.2,
        size: 2 + Math.random() * 2,
        color: '#f87171',
      });
    }
  }

  emitStampWave(): void {
    this.stampWave = 1;
    this.signalEnergy = 1;
    const cx = this.width * 0.5;
    const cy = this.height * 0.52;
    for (let i = 0; i < 28; i++) {
      const angle = (Math.PI * 2 * i) / 28;
      const speed = 90 + Math.random() * 190;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.35,
        size: 2.2 + Math.random() * 2.5,
        color: i % 2 === 0 ? '#34d399' : '#38bdf8',
      });
    }
  }

  step(dt: number): void {
    const safeDt = Math.min(Math.max(dt, 0), 0.1);
    this.elapsed += safeDt;
    this.signalEnergy = Math.max(0.22, this.signalEnergy - safeDt * 0.55);
    this.errorFlash = Math.max(0, this.errorFlash - safeDt * 2.6);
    this.stampWave = Math.max(0, this.stampWave - safeDt * 1.35);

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

    // Base deep space slate-navy fill
    ctx.fillStyle = '#060c18';
    ctx.fillRect(0, 0, w, h);

    // Illustrated orbital bridge backdrop (cover-fit with subtle orbital drift)
    if (this.bgReady) {
      const imgW = this.bgImage.naturalWidth || 2048;
      const imgH = this.bgImage.naturalHeight || 1024;
      const scale = Math.max(w / imgW, h / imgH) * 1.03;
      const drawW = imgW * scale;
      const drawH = imgH * scale;
      const driftX = Math.sin(this.elapsed * 0.14) * 10;
      const driftY = Math.cos(this.elapsed * 0.11) * 5;
      ctx.save();
      ctx.globalAlpha = 0.78;
      ctx.drawImage(
        this.bgImage,
        (w - drawW) * 0.5 + driftX,
        (h - drawH) * 0.5 + driftY,
        drawW,
        drawH
      );
      ctx.restore();
    }

    // Subtle twinkling stars
    for (const s of this.stars) {
      const alpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(this.elapsed * s.speed + s.phase));
      ctx.fillStyle = `rgba(186, 230, 253, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Aerospace tactical grid
    const gridSize = w < 640 ? 48 : 64;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.045)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = (this.elapsed * 6) % gridSize; x < w; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = 0; y < h; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Subtle orbital arc sweep in upper sky
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 1.18, w * 0.62, h * 0.96, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();

    // Live telemetry waveform oscilloscope along bottom edge
    const waveY = h - (h < 500 ? 18 : 28);
    const waveAmp = (h < 500 ? 6 : 11) * (0.45 + this.signalEnergy * 0.9);
    ctx.save();
    ctx.beginPath();
    const waveColor =
      this.errorFlash > 0.1
        ? `rgba(248, 113, 113, ${0.45 + this.errorFlash * 0.45})`
        : this.stampWave > 0.05
          ? `rgba(52, 211, 153, ${0.5 + this.stampWave * 0.45})`
          : 'rgba(56, 189, 248, 0.36)';
    ctx.strokeStyle = waveColor;
    ctx.lineWidth = 1.6;
    const step = Math.max(8, Math.floor(w / 96));
    for (let x = 0; x <= w; x += step) {
      const nx = x / w;
      const envelope = Math.sin(nx * Math.PI);
      const y =
        waveY +
        Math.sin(nx * 24 - this.elapsed * 4.2) * waveAmp * envelope +
        Math.sin(nx * 52 + this.elapsed * 7.5) * (waveAmp * 0.35) * envelope;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // Expanding green transmission wave on dispatch clear
    if (this.stampWave > 0.01) {
      const progress = 1 - this.stampWave;
      const radius = progress * Math.max(w, h) * 0.55;
      ctx.save();
      ctx.strokeStyle = `rgba(52, 211, 153, ${(this.stampWave * 0.45).toFixed(3)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Subtle red edge vignette on essential-fact warning
    if (this.errorFlash > 0.01) {
      ctx.save();
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.2, w * 0.5, h * 0.5, w * 0.7);
      grad.addColorStop(0, 'rgba(239, 68, 68, 0)');
      grad.addColorStop(1, `rgba(239, 68, 68, ${(this.errorFlash * 0.28).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Spark particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
