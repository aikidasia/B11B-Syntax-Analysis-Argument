interface PulseRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

export class StudioWaveRenderer {
  private readonly bgCanvas: HTMLCanvasElement;
  private readonly bgCtx: CanvasRenderingContext2D;
  private readonly waveCanvas: HTMLCanvasElement;
  private readonly waveCtx: CanvasRenderingContext2D;

  private deskImg: HTMLImageElement | null = null;
  private deskLoaded = false;

  private time = 0;
  private consistency = 0;
  private displayedConsistency = 0;
  private slangShiftActive = false;
  private pulseFlash = 0;
  private pulseColor = '#00E5FF';
  private rings: PulseRing[] = [];
  private scanSweep = -1;

  constructor(bgCanvas: HTMLCanvasElement, waveCanvas: HTMLCanvasElement) {
    this.bgCanvas = bgCanvas;
    const bCtx = bgCanvas.getContext('2d');
    if (!bCtx) throw new Error('2D context unavailable for studio canvas');
    this.bgCtx = bCtx;

    this.waveCanvas = waveCanvas;
    const wCtx = waveCanvas.getContext('2d');
    if (!wCtx) throw new Error('2D context unavailable for wave monitor');
    this.waveCtx = wCtx;

    const img = new Image();
    img.src = 'assets/backgrounds/studio_desk.png';
    img.onload = () => {
      this.deskImg = img;
      this.deskLoaded = true;
    };

    this.resize();
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const bw = Math.max(1, window.innerWidth);
    const bh = Math.max(1, window.innerHeight);
    this.bgCanvas.width = Math.round(bw * dpr);
    this.bgCanvas.height = Math.round(bh * dpr);
    this.bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const wRect = this.waveCanvas.getBoundingClientRect();
    const ww = Math.max(120, Math.round(wRect.width || 320));
    const wh = Math.max(40, Math.round(wRect.height || 58));
    this.waveCanvas.width = Math.round(ww * dpr);
    this.waveCanvas.height = Math.round(wh * dpr);
    this.waveCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public setState(consistency: number, slangShiftActive: boolean): void {
    this.consistency = Math.max(0, Math.min(1, consistency));
    this.slangShiftActive = slangShiftActive;
  }

  /**
   * Triggers the signature Neon Wave Pulse: flashes electric blue (#00E5FF / #00B0FF)
   * on the Tone-Wave Monitor and ripples across the entire screen!
   */
  public triggerNeonPulse(intensity = 1.0, color = '#00E5FF'): void {
    this.pulseFlash = Math.min(1.2, Math.max(this.pulseFlash, intensity));
    this.pulseColor = color;
    this.scanSweep = 0;

    const w = window.innerWidth;
    const h = window.innerHeight;
    const originX = w * 0.5;
    const originY = 46; // Center of Tone-Wave Monitor
    const maxR = Math.hypot(w, h) * 0.95;

    this.rings.push({
      x: originX,
      y: originY,
      radius: 18,
      maxRadius: maxR,
      alpha: Math.min(0.95, 0.72 * intensity),
      color,
      lineWidth: 3.5 * intensity,
    });

    if (intensity >= 0.85) {
      this.rings.push({
        x: originX,
        y: originY,
        radius: 4,
        maxRadius: maxR * 0.85,
        alpha: 0.55,
        color: '#00B0FF',
        lineWidth: 2.2,
      });
    }
  }

  public update(dt: number): void {
    const clampedDt = Math.min(dt, 0.1);
    this.time += clampedDt;
    this.displayedConsistency += (this.consistency - this.displayedConsistency) * Math.min(1, clampedDt * 8);

    if (this.pulseFlash > 0) {
      this.pulseFlash = Math.max(0, this.pulseFlash - clampedDt * 2.1);
    }

    if (this.scanSweep >= 0) {
      this.scanSweep += clampedDt * 1.9;
      if (this.scanSweep > 1.25) {
        this.scanSweep = -1;
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.radius += clampedDt * Math.max(760, r.maxRadius * 1.15);
      const progress = r.radius / r.maxRadius;
      r.alpha = Math.max(0, (1 - progress) * 0.85);
      if (progress >= 1) {
        this.rings.splice(i, 1);
      }
    }
  }

  public render(): void {
    this.renderBackdrop();
    this.renderWaveMonitor();
  }

  private renderBackdrop(): void {
    const ctx = this.bgCtx;
    const w = window.innerWidth;
    const h = window.innerHeight;

    ctx.clearRect(0, 0, w, h);

    if (this.deskLoaded && this.deskImg) {
      const img = this.deskImg;
      const scale = Math.max(w / img.width, h / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      const dx = (w - dw) * 0.5;
      const dy = (h - dh) * 0.5;
      ctx.drawImage(img, dx, dy, dw, dh);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#0d1626');
      grad.addColorStop(1, '#080e1a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Subtle dark vignette for crisp UI legibility
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    vig.addColorStop(0, 'rgba(6, 13, 24, 0.14)');
    vig.addColorStop(1, 'rgba(4, 8, 16, 0.55)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Subtle ambient electric-blue studio pulse along the desk edge
    const ambientGlow = 0.06 + 0.03 * Math.sin(this.time * 2.2) + this.pulseFlash * 0.14;
    const topGlow = ctx.createLinearGradient(0, 0, 0, 140);
    topGlow.addColorStop(0, `rgba(0, 229, 255, ${ambientGlow.toFixed(3)})`);
    topGlow.addColorStop(1, 'rgba(0, 229, 255, 0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, w, 140);

    // Sweeping horizontal Neon Wave Scan ripple across the screen
    if (this.scanSweep >= 0 && this.scanSweep <= 1.2) {
      const sweepY = this.scanSweep * h;
      const sweepAlpha = Math.max(0, 1 - this.scanSweep) * 0.32;
      const band = ctx.createLinearGradient(0, sweepY - 60, 0, sweepY + 60);
      band.addColorStop(0, 'rgba(0, 229, 255, 0)');
      band.addColorStop(0.5, `rgba(0, 229, 255, ${sweepAlpha.toFixed(3)})`);
      band.addColorStop(1, 'rgba(0, 176, 255, 0)');
      ctx.fillStyle = band;
      ctx.fillRect(0, sweepY - 60, w, 120);
    }

    // Expanding concentric Neon Wave Pulse rings across the viewport
    for (const r of this.rings) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = r.alpha;
      ctx.lineWidth = r.lineWidth;
      ctx.shadowColor = r.color;
      ctx.shadowBlur = 22;
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderWaveMonitor(): void {
    const ctx = this.waveCtx;
    const rect = this.waveCanvas.getBoundingClientRect();
    const w = Math.max(120, rect.width || 320);
    const h = Math.max(40, rect.height || 58);

    ctx.clearRect(0, 0, w, h);

    // Monitor recessed background
    ctx.fillStyle = '#060c17';
    ctx.fillRect(0, 0, w, h);

    // Subtle oscilloscope grid
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.1)';
    ctx.lineWidth = 1;
    const stepX = Math.max(24, w / 12);
    for (let x = stepX; x < w; x += stepX) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();

    // Flash tint inside monitor when Neon Wave Pulse triggers
    if (this.pulseFlash > 0.01) {
      const flashAlpha = Math.min(0.42, this.pulseFlash * 0.36);
      ctx.fillStyle = this.pulseColor === '#FF5C77'
        ? `rgba(255, 92, 119, ${flashAlpha.toFixed(3)})`
        : `rgba(0, 229, 255, ${flashAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    const c = this.displayedConsistency;
    const locked = c >= 0.99;
    const midY = h * 0.54;
    const amp = (h * 0.28) * (0.65 + 0.35 * c) + this.pulseFlash * 6;
    const jitter = (1 - c) * 9.5 + (this.slangShiftActive && !locked ? 2.5 : 0);

    // Secondary soft glow wave
    ctx.save();
    ctx.beginPath();
    const samples = 84;
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const x = u * w;
      const env = Math.sin(u * Math.PI);
      const baseWave = Math.sin(u * Math.PI * 4 - this.time * (locked ? 6.2 : 4.4)) * amp * 0.72;
      const harmonic = Math.sin(u * Math.PI * 8 + this.time * 3.1) * amp * 0.25 * (1 - c * 0.5);
      const y = midY + (baseWave + harmonic) * env;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = locked ? 'rgba(0, 176, 255, 0.55)' : 'rgba(255, 179, 0, 0.32)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    // Primary sharp glowing oscilloscope wave
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const x = u * w;
      const env = Math.sin(u * Math.PI);
      const sine = Math.sin(u * Math.PI * 4.5 - this.time * (locked ? 7.0 : 5.2)) * amp;
      const noise = jitter > 0.2
        ? Math.sin(u * 47 + this.time * 24) * Math.cos(u * 19 - this.time * 17) * jitter
        : 0;
      const y = midY + (sine + noise) * env;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    const waveStroke = locked
      ? '#00E5FF'
      : c >= 0.55
        ? '#38BDF8'
        : this.slangShiftActive
          ? '#FFB300'
          : '#FF6B81';

    ctx.strokeStyle = waveStroke;
    ctx.lineWidth = locked ? 2.8 : 2.2;
    ctx.shadowColor = waveStroke;
    ctx.shadowBlur = locked ? 14 : 8;
    ctx.stroke();
    ctx.restore();
  }
}
