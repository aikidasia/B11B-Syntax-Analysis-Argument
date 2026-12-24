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

export class BalanceScaleRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly mode: 'hero' | 'compact';

  private width = 320;
  private height = 92;
  private dpr = 1;

  // Physics state: integrity in [0, 100], 0 = full left (plagiarized), 100 = full right (pass)
  private targetIntegrity = 35;
  private displayIntegrity = 35;
  private angle = -0.18; // radians, negative = tipped left (risk), positive = tipped right (original)
  private angularVelocity = 0;

  private riskWeights = 2;
  private verifiedWeights = 0;

  private time = 0;
  private scanProgress = -1;
  private scanColor = '#0D8566';
  private particles: Particle[] = [];

  constructor(canvas: HTMLCanvasElement, mode: 'hero' | 'compact') {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('2D canvas context unavailable');
    }
    this.ctx = context;
    this.mode = mode;
    this.resize();
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(160, Math.round(rect.width || (this.mode === 'hero' ? 960 : 320)));
    const h = Math.max(72, Math.round(rect.height || (this.mode === 'hero' ? 540 : 92)));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.width !== w || this.height !== h || this.canvas.width !== Math.round(w * this.dpr)) {
      this.width = w;
      this.height = h;
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
    }
  }

  public setMetrics(integrityPercent: number, riskCount: number, verifiedCount: number, immediate = false): void {
    const clamped = Math.max(0, Math.min(100, integrityPercent));
    this.targetIntegrity = clamped;
    this.riskWeights = Math.max(0, riskCount);
    this.verifiedWeights = Math.max(0, verifiedCount);
    if (immediate) {
      this.displayIntegrity = clamped;
      this.angle = this.integrityToAngle(clamped);
      this.angularVelocity = 0;
    } else {
      // Nudge velocity so the scale visibly reacts like a physical brass balance
      const targetAngle = this.integrityToAngle(clamped);
      this.angularVelocity += (targetAngle - this.angle) * 2.4;
    }
  }

  public triggerScan(color = '#0D8566'): void {
    this.scanProgress = 0;
    this.scanColor = color;
  }

  public triggerBurst(color: string, count = 16): void {
    const cx = this.width * 0.5;
    const cy = this.mode === 'hero' ? this.height * 0.44 : this.height * 0.48;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 45 + Math.random() * 95;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 30,
        y: cy + (Math.random() - 0.5) * 14,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 24,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        size: 2.2 + Math.random() * 2.6,
        color,
      });
    }
  }

  private integrityToAngle(integrity: number): number {
    // 0 -> -0.26 rad (heavy left/plagiarized), 50 -> 0, 100 -> +0.26 rad (heavy right/original)
    return ((integrity - 50) / 50) * 0.25;
  }

  public update(dt: number): void {
    const clampedDt = Math.min(dt, 0.05);
    this.time += clampedDt;

    if (this.mode === 'hero') {
      // Gentle living oscillation on the title screen
      this.targetIntegrity = 52 + Math.sin(this.time * 0.85) * 28;
      this.riskWeights = this.targetIntegrity < 50 ? 2 : 1;
      this.verifiedWeights = this.targetIntegrity > 50 ? 2 : 1;
    }

    // Smooth integrity display
    this.displayIntegrity += (this.targetIntegrity - this.displayIntegrity) * Math.min(1, clampedDt * 6);

    // Damped spring physics for beam angle
    const targetAngle = this.integrityToAngle(this.targetIntegrity);
    const stiffness = 34;
    const damping = 6.2;
    const accel = (targetAngle - this.angle) * stiffness - this.angularVelocity * damping;
    this.angularVelocity += accel * clampedDt;
    this.angle += this.angularVelocity * clampedDt;

    // Scanner sweep
    if (this.scanProgress >= 0) {
      this.scanProgress += clampedDt * 1.9;
      if (this.scanProgress > 1.2) {
        this.scanProgress = -1;
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += clampedDt;
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.vy += 180 * clampedDt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }
  }

  public render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, this.width, this.height);

    if (this.mode === 'hero') {
      this.renderHeroBackdrop(ctx);
    } else {
      this.renderCompactScale(ctx);
    }

    // Render ink particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  private renderHeroBackdrop(ctx: CanvasRenderingContext2D): void {
    const w = this.width;
    const h = this.height;

    // Subtle scanner drafting lines across the title backdrop
    ctx.strokeStyle = 'rgba(27, 35, 44, 0.055)';
    ctx.lineWidth = 1;
    const step = 36;
    for (let x = 0; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Animated vertical optical scanline slowly drifting
    const sweepX = ((this.time * 48) % (w + 180)) - 90;
    const grad = ctx.createLinearGradient(sweepX - 70, 0, sweepX + 18, 0);
    grad.addColorStop(0, 'rgba(13, 133, 102, 0)');
    grad.addColorStop(0.85, 'rgba(13, 133, 102, 0.09)');
    grad.addColorStop(1, 'rgba(13, 133, 102, 0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(sweepX - 70, 0, 88, h);

    // Large architectural watermark balance scale behind the title card
    const cx = w * 0.5;
    const baseY = h * 0.78;
    const pivotY = h * 0.34;
    const beamHalf = Math.min(w * 0.28, 220);

    ctx.save();
    ctx.globalAlpha = 0.24;
    this.drawBalanceMechanism(ctx, cx, pivotY, baseY, beamHalf, 1.35, false);
    ctx.restore();
  }

  private renderCompactScale(ctx: CanvasRenderingContext2D): void {
    const w = this.width;
    const h = this.height;

    // Subtle recessed instrument plate
    ctx.fillStyle = '#F3ECE0';
    ctx.strokeStyle = '#C9BDA8';
    ctx.lineWidth = 1.25;
    this.roundRect(ctx, 1, 1, w - 2, h - 2, 8);
    ctx.fill();
    ctx.stroke();

    // Subtle horizontal scanner ticks
    ctx.strokeStyle = 'rgba(27, 35, 44, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 16; x < w - 16; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 6);
      ctx.lineTo(x, h - 6);
      ctx.stroke();
    }

    const cx = w * 0.5;
    const pivotY = h * 0.35;
    const baseY = h * 0.77;
    const beamHalf = Math.min(w * 0.31, 94);

    this.drawBalanceMechanism(ctx, cx, pivotY, baseY, beamHalf, 0.78, true);

    // Side zone labels
    ctx.font = '700 9px "SpaceMono", monospace';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#B82130';
    ctx.fillText('RISK', 10, 7);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#0D8566';
    ctx.fillText('ORIGINAL', w - 10, 7);

    // Center numeric integrity badge
    const pct = Math.round(this.displayIntegrity);
    const badgeColor = pct >= 80 ? '#0D8566' : pct >= 50 ? '#C96A09' : '#B82130';
    ctx.font = '700 11px "SpaceMono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = badgeColor;
    ctx.fillText(`${pct}% INTEGRITY`, cx, h - 4);

    // Optical scanner sweep overlay
    if (this.scanProgress >= 0 && this.scanProgress <= 1.1) {
      const sx = this.scanProgress * w;
      const g = ctx.createLinearGradient(sx - 34, 0, sx + 4, 0);
      g.addColorStop(0, 'rgba(13, 133, 102, 0)');
      g.addColorStop(0.85, this.hexWithAlpha(this.scanColor, 0.22));
      g.addColorStop(1, this.hexWithAlpha(this.scanColor, 0.72));
      ctx.fillStyle = g;
      ctx.fillRect(Math.max(2, sx - 34), 2, Math.min(38, w - 4), h - 4);
    }
  }

  private drawBalanceMechanism(
    ctx: CanvasRenderingContext2D,
    cx: number,
    pivotY: number,
    baseY: number,
    beamHalf: number,
    scale: number,
    showArc: boolean
  ): void {
    // Engraved arc meter above pivot
    if (showArc) {
      const r = 24 * scale;
      const startA = Math.PI + 0.35;
      const endA = Math.PI * 2 - 0.35;
      const mid1 = startA + (endA - startA) * 0.42;
      const mid2 = startA + (endA - startA) * 0.74;

      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';

      ctx.strokeStyle = '#D94B56';
      ctx.beginPath();
      ctx.arc(cx, pivotY + 2, r, startA, mid1);
      ctx.stroke();

      ctx.strokeStyle = '#E08A1E';
      ctx.beginPath();
      ctx.arc(cx, pivotY + 2, r, mid1, mid2);
      ctx.stroke();

      ctx.strokeStyle = '#0D8566';
      ctx.beginPath();
      ctx.arc(cx, pivotY + 2, r, mid2, endA);
      ctx.stroke();
    }

    // Central brass pillar & triangular fulcrum base
    ctx.strokeStyle = '#3B424D';
    ctx.fillStyle = '#3B424D';
    ctx.lineWidth = 2.6 * scale;
    ctx.beginPath();
    ctx.moveTo(cx, pivotY);
    ctx.lineTo(cx, baseY - 8 * scale);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - 18 * scale, baseY - 6 * scale);
    ctx.lineTo(cx + 18 * scale, baseY - 6 * scale);
    ctx.lineTo(cx + 12 * scale, baseY - 12 * scale);
    ctx.lineTo(cx - 12 * scale, baseY - 12 * scale);
    ctx.closePath();
    ctx.fill();

    // Tilting beam endpoints
    // Note: positive angle means RIGHT side is heavier (tips right-down, original > risk)
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const lx = cx - cos * beamHalf;
    const ly = pivotY - sin * beamHalf;
    const rx = cx + cos * beamHalf;
    const ry = pivotY + sin * beamHalf;

    // Fulcrum needle pointing up into the arc gauge
    const needleLen = 22 * scale;
    const nx = cx + Math.sin(this.angle * 2.6) * needleLen;
    const ny = pivotY - Math.cos(this.angle * 2.6) * needleLen;
    ctx.strokeStyle = '#1B232C';
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.moveTo(cx, pivotY);
    ctx.lineTo(nx, ny);
    ctx.stroke();

    // Main brass beam
    ctx.strokeStyle = '#2B333E';
    ctx.lineWidth = 3.2 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(rx, ry);
    ctx.stroke();

    // Left pan (Plagiarism / Overlap Risk)
    this.drawPan(ctx, lx, ly, scale, '#C42432', this.riskWeights);

    // Right pan (Originality & Citations)
    this.drawPan(ctx, rx, ry, scale, '#0D8566', this.verifiedWeights);

    // Center brass pivot rivet
    ctx.fillStyle = '#B8893A';
    ctx.strokeStyle = '#1B232C';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, pivotY, 4.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  private drawPan(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    weightColor: string,
    weightCount: number
  ): void {
    const drop = 20 * scale;
    const panW = 24 * scale;

    // Suspension chains
    ctx.strokeStyle = 'rgba(43, 51, 62, 0.55)';
    ctx.lineWidth = 1.2 * scale;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - panW * 0.45, y + drop);
    ctx.moveTo(x, y);
    ctx.lineTo(x + panW * 0.45, y + drop);
    ctx.stroke();

    // Pan dish
    ctx.fillStyle = '#D2C4AC';
    ctx.strokeStyle = '#2B333E';
    ctx.lineWidth = 1.5 * scale;
    ctx.beginPath();
    ctx.moveTo(x - panW * 0.55, y + drop);
    ctx.lineTo(x + panW * 0.55, y + drop);
    ctx.quadraticCurveTo(x, y + drop + 7 * scale, x - panW * 0.55, y + drop);
    ctx.fill();
    ctx.stroke();

    // Stacked weights on pan
    const capped = Math.min(3, weightCount);
    for (let i = 0; i < capped; i++) {
      const bw = (11 - i * 1.4) * scale;
      const bh = 4.6 * scale;
      const bx = x - bw * 0.5;
      const by = y + drop - (i + 1) * (bh + 1.2 * scale);
      ctx.fillStyle = weightColor;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = 'rgba(27, 35, 44, 0.45)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(bx, by, bw, bh);
    }
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  private hexWithAlpha(hex: string, alpha: number): string {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return `rgba(13, 133, 102, ${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
}
