import type { ProngId } from '../types';

interface RectBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
  cy: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  shape: 'spark' | 'ring' | 'plus';
}

export interface TowerVisualState {
  thesisLocked: boolean;
  linkedProngs: Record<ProngId, boolean>;
  lockedFloors: Record<1 | 2 | 3 | 4 | 5, boolean>;
  isComplete: boolean;
}

const PRONG_COLORS: Record<ProngId, string> = {
  1: '#f59e0b',
  2: '#10b981',
  3: '#a855f7',
};

export class BlueprintCanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;
  private completionGlow = 0;
  private scanWaveProgress = 0;
  private particles: Particle[] = [];

  private towerRect: RectBox | null = null;
  private floorRects: Partial<Record<1 | 2 | 3 | 4 | 5, RectBox>> = {};

  private state: TowerVisualState = {
    thesisLocked: false,
    linkedProngs: { 1: false, 2: false, 3: false },
    lockedFloors: { 1: false, 2: false, 3: false, 4: false, 5: false },
    isComplete: false,
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D context for blueprint canvas');
    }
    this.ctx = context;
    this.resize();
  }

  resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  syncLayout(towerEl: HTMLElement | null): void {
    if (!towerEl) return;
    const tr = towerEl.getBoundingClientRect();
    if (tr.width <= 0 || tr.height <= 0) return;

    this.towerRect = {
      left: tr.left,
      top: tr.top,
      right: tr.right,
      bottom: tr.bottom,
      width: tr.width,
      height: tr.height,
      cy: tr.top + tr.height * 0.5,
    };

    const floors = towerEl.querySelectorAll<HTMLElement>('.floor-row[data-floor]');
    const next: Partial<Record<1 | 2 | 3 | 4 | 5, RectBox>> = {};
    floors.forEach((el) => {
      const f = Number(el.dataset.floor) as 1 | 2 | 3 | 4 | 5;
      const r = el.getBoundingClientRect();
      next[f] = {
        left: r.left,
        top: r.top,
        right: r.right,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
        cy: r.top + r.height * 0.5,
      };
    });
    this.floorRects = next;
  }

  setState(next: TowerVisualState): void {
    const justCompleted = !this.state.isComplete && next.isComplete;
    this.state = {
      thesisLocked: next.thesisLocked,
      linkedProngs: { ...next.linkedProngs },
      lockedFloors: { ...next.lockedFloors },
      isComplete: next.isComplete,
    };
    if (justCompleted) {
      this.scanWaveProgress = 0.001;
      this.emitCompletionBurst();
    }
    if (!next.isComplete) {
      this.completionGlow = 0;
      this.scanWaveProgress = 0;
    }
  }

  emitSnapSparks(x: number, y: number, color = '#38bdf8'): void {
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.3;
      const speed = 55 + Math.random() * 120;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.25,
        size: 2.2 + Math.random() * 2.4,
        color,
        shape: i % 3 === 0 ? 'plus' : 'spark',
      });
    }
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.36,
      size: 10,
      color,
      shape: 'ring',
    });
  }

  emitRejectSparks(x: number, y: number): void {
    for (let i = 0; i < 14; i++) {
      const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.4;
      const speed = 70 + Math.random() * 110;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.2,
        size: 2.5 + Math.random() * 2,
        color: i % 2 === 0 ? '#f43f5e' : '#fb923c',
        shape: 'spark',
      });
    }
  }

  emitCompletionBurst(): void {
    const tr = this.towerRect;
    const cx = tr ? (tr.left + tr.right) * 0.5 : this.width * 0.35;
    const topY = tr ? tr.top - 12 : this.height * 0.18;
    const colors = ['#38bdf8', '#fbbf24', '#10b981', '#a855f7', '#ffffff'];
    for (let i = 0; i < 48; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 220;
      const y = tr ? tr.top + Math.random() * tr.height : topY + Math.random() * 260;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * (tr ? tr.width * 0.8 : 240),
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        life: 0,
        maxLife: 0.8 + Math.random() * 0.7,
        size: 2.5 + Math.random() * 3.5,
        color: colors[i % colors.length],
        shape: i % 4 === 0 ? 'plus' : 'spark',
      });
    }
  }

  step(dt: number): void {
    const clampedDt = Math.min(Math.max(dt, 0), 0.1);
    this.time += clampedDt;

    if (this.state.isComplete) {
      this.completionGlow = Math.min(1, this.completionGlow + clampedDt * 1.4);
      if (this.scanWaveProgress > 0 && this.scanWaveProgress < 1.25) {
        this.scanWaveProgress += clampedDt * 0.9;
      }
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
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
  }

  render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // 1. Deep blueprint navy/slate gradient backdrop
    const grad = ctx.createRadialGradient(w * 0.36, h * 0.45, 40, w * 0.45, h * 0.5, Math.max(w, h) * 0.9);
    if (this.completionGlow > 0.01) {
      grad.addColorStop(0, '#0d2e57');
      grad.addColorStop(0.55, '#081d3a');
      grad.addColorStop(1, '#040e1f');
    } else {
      grad.addColorStop(0, '#0b2242');
      grad.addColorStop(0.6, '#07172e');
      grad.addColorStop(1, '#040d1c');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 2. Subtle architectural drafting grid
    this.drawDraftingGrid(ctx, w, h);

    // 3. Skyscraper elevation structural frame
    if (this.towerRect) {
      this.drawTowerElevation(ctx, this.towerRect);
      this.drawGuideCables(ctx, this.towerRect);
    }

    // 4. Particles
    this.drawParticles(ctx);
  }

  private drawDraftingGrid(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const minor = 24;
    const major = 120;

    ctx.save();
    // Minor lines
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.06 + this.completionGlow * 0.04})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= w; x += minor) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = 0; y <= h; y += minor) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();

    // Major lines
    ctx.strokeStyle = `rgba(125, 211, 252, ${0.13 + this.completionGlow * 0.08})`;
    ctx.beginPath();
    for (let x = 0; x <= w; x += major) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = 0; y <= h; y += major) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();

    // Subtle registration crosshairs at major intersections
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.22)';
    for (let x = major; x < w; x += major * 2) {
      for (let y = major; y < h; y += major * 2) {
        ctx.beginPath();
        ctx.moveTo(x - 4, y + 0.5);
        ctx.lineTo(x + 5, y + 0.5);
        ctx.moveTo(x + 0.5, y - 4);
        ctx.lineTo(x + 0.5, y + 5);
        ctx.stroke();
      }
    }

    // Outer blueprint border lines
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.22 + this.completionGlow * 0.25})`;
    ctx.lineWidth = 1;
    ctx.strokeRect(6.5, 6.5, w - 13, h - 13);
    ctx.restore();
  }

  private drawTowerElevation(ctx: CanvasRenderingContext2D, tr: RectBox): void {
    ctx.save();
    const glow = this.completionGlow;
    const padX = 10;
    const leftX = tr.left - padX;
    const rightX = tr.right + padX;
    const topY = tr.top - 10;
    const bottomY = tr.bottom + 8;

    // Completion ambient blueprint aura behind tower
    if (glow > 0.01) {
      const aura = ctx.createRadialGradient(
        (leftX + rightX) * 0.5,
        (topY + bottomY) * 0.5,
        20,
        (leftX + rightX) * 0.5,
        (topY + bottomY) * 0.5,
        Math.max(tr.width, tr.height) * 0.72,
      );
      aura.addColorStop(0, `rgba(34, 211, 238, ${0.22 * glow})`);
      aura.addColorStop(0.6, `rgba(251, 191, 36, ${0.09 * glow})`);
      aura.addColorStop(1, 'rgba(6, 18, 36, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(leftX - 70, topY - 60, rightX - leftX + 140, bottomY - topY + 110);
    }

    // Outer steel elevation columns
    ctx.strokeStyle = glow > 0.1
      ? `rgba(125, 211, 252, ${0.55 + glow * 0.4})`
      : 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = glow > 0.1 ? 2.2 : 1.5;

    // Left and right structural column shafts
    ctx.strokeRect(leftX - 5, topY, 5, bottomY - topY);
    ctx.strokeRect(rightX, topY, 5, bottomY - topY);

    // Roof cornice & architectural spire above Floor 5
    const midX = (leftX + rightX) * 0.5;
    ctx.beginPath();
    ctx.moveTo(leftX - 10, topY);
    ctx.lineTo(rightX + 10, topY);
    ctx.moveTo(leftX + tr.width * 0.18, topY);
    ctx.lineTo(leftX + tr.width * 0.24, topY - 12);
    ctx.lineTo(rightX - tr.width * 0.24, topY - 12);
    ctx.lineTo(rightX - tr.width * 0.18, topY);
    // Spire
    ctx.moveTo(midX, topY - 12);
    ctx.lineTo(midX, Math.max(54, topY - 34));
    ctx.stroke();

    // Spire beacon
    const beaconY = Math.max(54, topY - 34);
    const pulse = 0.55 + 0.45 * Math.sin(this.time * (glow > 0.1 ? 5.5 : 2.5));
    ctx.fillStyle = glow > 0.1
      ? `rgba(251, 191, 36, ${0.65 + 0.35 * pulse})`
      : `rgba(56, 189, 248, ${0.45 + 0.4 * pulse})`;
    ctx.beginPath();
    ctx.arc(midX, beaconY, glow > 0.1 ? 4.5 : 3, 0, Math.PI * 2);
    ctx.fill();

    // Concrete foundation footing & blueprint diagonal ground hatching under Floor 1
    ctx.beginPath();
    ctx.moveTo(leftX - 24, bottomY);
    ctx.lineTo(rightX + 24, bottomY);
    ctx.moveTo(leftX - 14, bottomY + 5);
    ctx.lineTo(rightX + 14, bottomY + 5);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.lineWidth = 1;
    for (let x = leftX - 20; x <= rightX + 16; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, bottomY + 5);
      ctx.lineTo(x - 7, bottomY + 13);
      ctx.stroke();
    }

    // Elevation markers along left ruler
    ctx.font = '700 10px "Space Mono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const elevations: Array<[1 | 2 | 3 | 4 | 5, string]> = [
      [1, '+00'],
      [2, '+12'],
      [3, '+24'],
      [4, '+36'],
      [5, '+48'],
    ];
    for (const [f, label] of elevations) {
      const fr = this.floorRects[f];
      if (!fr) continue;
      const locked = this.state.lockedFloors[f];
      ctx.fillStyle = locked ? '#67e8f9' : 'rgba(147, 197, 253, 0.52)';
      const tickX = Math.max(34, leftX - 46);
      ctx.fillText(label, tickX, fr.cy);
    }

    // Completion upward scanline wave
    if (this.scanWaveProgress > 0 && this.scanWaveProgress < 1.2) {
      const waveY = bottomY - (bottomY - topY) * Math.min(1, this.scanWaveProgress);
      const scanGrad = ctx.createLinearGradient(0, waveY - 26, 0, waveY + 26);
      scanGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
      scanGrad.addColorStop(0.5, 'rgba(103, 232, 249, 0.55)');
      scanGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = scanGrad;
      ctx.fillRect(leftX - 8, waveY - 26, rightX - leftX + 16, 52);
    }

    ctx.restore();
  }

  private drawGuideCables(ctx: CanvasRenderingContext2D, tr: RectBox): void {
    const f1 = this.floorRects[1];
    if (!f1) return;

    const targets: Array<{ prong: ProngId; floor: 2 | 3 | 4; channelOffset: number; startYOffset: number }> = [
      { prong: 1, floor: 2, channelOffset: 18, startYOffset: -10 },
      { prong: 2, floor: 3, channelOffset: 30, startYOffset: 0 },
      { prong: 3, floor: 4, channelOffset: 42, startYOffset: 10 },
    ];

    ctx.save();
    for (const t of targets) {
      const targetFloor = this.floorRects[t.floor];
      if (!targetFloor) continue;

      const color = PRONG_COLORS[t.prong];
      const active = this.state.linkedProngs[t.prong];
      const startX = tr.left - 2;
      const startY = f1.cy + t.startYOffset;
      const railX = Math.max(12, tr.left - t.channelOffset);
      const endX = tr.left - 2;
      const endY = targetFloor.cy;

      // Draw orthogonal blueprint conduit path with rounded corners
      const drawPath = () => {
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(railX + 6, startY);
        ctx.quadraticCurveTo(railX, startY, railX, startY - 6);
        ctx.lineTo(railX, endY + 6);
        ctx.quadraticCurveTo(railX, endY, railX + 6, endY);
        ctx.lineTo(endX, endY);
      };

      if (active) {
        // Outer glow
        ctx.save();
        ctx.strokeStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 12 + this.completionGlow * 8;
        ctx.lineWidth = 3.2;
        ctx.setLineDash([]);
        drawPath();
        ctx.stroke();

        // Bright inner core
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.1;
        drawPath();
        ctx.stroke();
        ctx.restore();

        // Traveling energy pulse along the vertical rail
        const cycle = (this.time * 0.75 + t.prong * 0.31) % 1;
        const pulseY = startY + (endY - startY) * cycle;
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(railX, pulseY, 3.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Unlinked dashed blueprint guide trace
        ctx.strokeStyle = color;
        ctx.globalAlpha = this.state.thesisLocked ? 0.42 : 0.22;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 5]);
        drawPath();
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.setLineDash([]);
      }

      // Origin node on Floor 1
      ctx.fillStyle = active || this.state.thesisLocked ? color : 'rgba(147, 197, 253, 0.35)';
      ctx.beginPath();
      ctx.arc(startX - 2, startY, active ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const p of this.particles) {
      const progress = p.life / p.maxLife;
      const alpha = Math.max(0, 1 - progress);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = p.color;
      ctx.fillStyle = p.color;

      if (p.shape === 'ring') {
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + progress * 34, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'plus') {
        const s = p.size * (1 - progress * 0.4);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(p.x - s, p.y);
        ctx.lineTo(p.x + s, p.y);
        ctx.moveTo(p.x, p.y - s);
        ctx.lineTo(p.x, p.y + s);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - progress * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
