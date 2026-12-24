import type {
  BarChartConfig,
  GraphicConfig,
  LineChartConfig,
  MapChartConfig,
  MapDistrict,
} from './types';

interface HitRegion {
  id: string;
  label: string;
  valueText: string;
  mathNote: string;
  anchorX: number;
  anchorY: number;
  kind: 'rect' | 'circle' | 'poly';
  rect?: { x: number; y: number; w: number; h: number };
  circle?: { x: number; y: number; r: number };
  poly?: Array<[number, number]>;
}

interface StampState {
  active: boolean;
  text: string;
  subtext: string;
  tone: 'teal' | 'coral';
  progress: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpHex(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  const r = Math.round(lerp(r1, r2, t));
  const g = Math.round(lerp(g1, g2, t));
  const b = Math.round(lerp(b1, b2, t));
  return `rgb(${r}, ${g}, ${b})`;
}

function pointInPoly(px: number, py: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export class ChartRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly onHoverChange: (hoveredId: string | null) => void;

  private config: GraphicConfig | null = null;
  private width = 0;
  private height = 0;

  private tool1Target = 0;
  private tool1Progress = 0;
  private tool2Active = false;
  private introProgress = 0;

  private hitRegions: HitRegion[] = [];
  private hoveredId: string | null = null;
  private pointerX = -999;
  private pointerY = -999;

  private stamp: StampState = {
    active: false,
    text: '',
    subtext: '',
    tone: 'teal',
    progress: 0,
  };

  constructor(canvas: HTMLCanvasElement, onHoverChange: (hoveredId: string | null) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context for chart canvas');
    }
    this.ctx = ctx;
    this.onHoverChange = onHoverChange;

    this.bindPointerEvents();
    this.resize();
  }

  private bindPointerEvents(): void {
    const handleMove = (clientX: number, clientY: number) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerX = clientX - rect.left;
      this.pointerY = clientY - rect.top;
      this.updateHoverHit();
    };

    this.canvas.addEventListener('pointermove', (e) => {
      handleMove(e.clientX, e.clientY);
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      handleMove(e.clientX, e.clientY);
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.pointerX = -999;
      this.pointerY = -999;
      if (this.hoveredId !== null) {
        this.hoveredId = null;
        this.onHoverChange(null);
      }
    });
  }

  private updateHoverHit(): void {
    let found: string | null = null;
    for (const r of this.hitRegions) {
      if (r.kind === 'rect' && r.rect) {
        if (
          this.pointerX >= r.rect.x &&
          this.pointerX <= r.rect.x + r.rect.w &&
          this.pointerY >= r.rect.y &&
          this.pointerY <= r.rect.y + r.rect.h
        ) {
          found = r.id;
          break;
        }
      } else if (r.kind === 'circle' && r.circle) {
        const dx = this.pointerX - r.circle.x;
        const dy = this.pointerY - r.circle.y;
        if (dx * dx + dy * dy <= r.circle.r * r.circle.r) {
          found = r.id;
          break;
        }
      } else if (r.kind === 'poly' && r.poly) {
        if (pointInPoly(this.pointerX, this.pointerY, r.poly)) {
          found = r.id;
          break;
        }
      }
    }

    if (found !== this.hoveredId) {
      this.hoveredId = found;
      this.onHoverChange(found);
      this.canvas.style.cursor = found ? 'pointer' : 'crosshair';
    }
  }

  public setGraphic(config: GraphicConfig): void {
    this.config = config;
    this.tool1Target = 0;
    this.tool1Progress = 0;
    this.tool2Active = false;
    this.introProgress = 0;
    this.hoveredId = null;
    this.stamp.active = false;
    this.stamp.progress = 0;
    this.render();
  }

  public setToolStates(tool1Active: boolean, tool2Active: boolean): void {
    this.tool1Target = tool1Active ? 1 : 0;
    this.tool2Active = tool2Active;
  }

  public triggerStamp(text: string, subtext: string, tone: 'teal' | 'coral'): void {
    this.stamp = {
      active: true,
      text,
      subtext,
      tone,
      progress: 0,
    };
  }

  public clearStamp(): void {
    this.stamp.active = false;
    this.stamp.progress = 0;
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.render();
  }

  public update(dt: number): void {
    const step = clamp(dt, 0, 0.1);
    const speed = 1 - Math.exp(-9 * step);
    this.tool1Progress = lerp(this.tool1Progress, this.tool1Target, speed);
    if (Math.abs(this.tool1Progress - this.tool1Target) < 0.002) {
      this.tool1Progress = this.tool1Target;
    }

    if (this.introProgress < 1) {
      this.introProgress = clamp(this.introProgress + step * 2.6, 0, 1);
    }

    if (this.stamp.active && this.stamp.progress < 1) {
      this.stamp.progress = clamp(this.stamp.progress + step * 5.5, 0, 1);
    }

    this.render();
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    if (w <= 10 || h <= 10) return;

    this.hitRegions = [];

    // Crisp editorial chart card paper surface
    ctx.fillStyle = '#fcfaf5';
    ctx.fillRect(0, 0, w, h);

    // Subtle inset hairline border
    ctx.strokeStyle = '#dcd4c4';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1);

    if (!this.config) return;

    if (this.config.kind === 'bar') {
      this.renderBarChart(this.config, w, h);
    } else if (this.config.kind === 'line') {
      this.renderLineChart(this.config, w, h);
    } else if (this.config.kind === 'map') {
      this.renderMapChart(this.config, w, h);
    }

    // Draw hover/tap "Hidden Math" tooltip on top
    if (this.hoveredId) {
      const target = this.hitRegions.find((r) => r.id === this.hoveredId);
      if (target) {
        this.renderTooltip(target, w, h);
      }
    }

    // Draw editorial ink stamp when submitted
    if (this.stamp.active) {
      this.renderStamp(w, h);
    }
  }

  private renderBarChart(cfg: BarChartConfig, w: number, h: number): void {
    const ctx = this.ctx;
    const compact = h < 230 || w < 360;
    const padL = compact ? 54 : 66;
    const padR = compact ? 18 : 26;
    const padT = cfg.unitCallout && this.tool2Active ? (compact ? 46 : 54) : compact ? 30 : 38;
    const padB = compact ? 38 : 46;

    const plotW = Math.max(40, w - padL - padR);
    const plotH = Math.max(40, h - padT - padB);

    const curMin = lerp(cfg.truncatedMin, cfg.trueMin, this.tool1Progress);
    const curMax = cfg.maxVal;
    const range = Math.max(1, curMax - curMin);

    // Unit warning banner when tool2 is active and callout exists
    if (cfg.unitCallout && this.tool2Active) {
      ctx.save();
      ctx.fillStyle = '#fdece8';
      ctx.strokeStyle = '#d1493b';
      ctx.lineWidth = 1;
      ctx.fillRect(10, 8, w - 20, compact ? 24 : 28);
      ctx.strokeRect(10, 8, w - 20, compact ? 24 : 28);
      ctx.fillStyle = '#a3281b';
      ctx.font = `700 ${compact ? 10 : 11}px "Space Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.unitCallout, w * 0.5, 8 + (compact ? 12 : 14), w - 34);
      ctx.restore();
    }

    // Horizontal gridlines & Y ticks
    const tickCount = 4;
    ctx.save();
    ctx.font = `400 ${compact ? 10 : 11}px "Space Mono", monospace`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (let i = 0; i <= tickCount; i++) {
      const frac = i / tickCount;
      const val = curMin + range * frac;
      const y = padT + plotH - frac * plotH;

      ctx.strokeStyle = i === 0 ? '#2b2d2f' : '#e5dfd2';
      ctx.lineWidth = i === 0 ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();

      const formatted = `${cfg.unitPrefix ?? ''}${Math.round(val).toLocaleString()}${cfg.unitSuffix && !compact ? '' : ''}`;
      ctx.fillStyle = i === 0 && curMin > 0 ? '#c0392b' : '#4a5568';
      ctx.font = `${i === 0 && curMin > 0 ? '700' : '400'} ${compact ? 10 : 11}px "Space Mono", monospace`;
      ctx.fillText(formatted, padL - 8, y);
    }

    // Y-axis label
    ctx.save();
    ctx.translate(15, padT + plotH * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.tool2Active && cfg.unitCallout ? '#c0392b' : '#5a6573';
    ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
    ctx.fillText(cfg.yAxisLabel.toUpperCase(), 0, 0);
    ctx.restore();

    // Baseline status badge (top-right inside plot)
    const isTruncatedNow = curMin > 0.5;
    const badgeText = isTruncatedNow
      ? `Y-AXIS STARTS AT ${cfg.unitPrefix ?? ''}${Math.round(curMin)}`
      : 'TRUE 0-BASELINE';
    const badgeColor = isTruncatedNow ? '#c0392b' : '#1d6b6d';
    const badgeBg = isTruncatedNow ? 'rgba(209, 73, 59, 0.11)' : 'rgba(29, 107, 109, 0.11)';

    ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
    const bw = ctx.measureText(badgeText).width + 16;
    const bh = 20;
    const bx = padL + plotW - bw;
    const by = padT - 20;
    ctx.fillStyle = badgeBg;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = badgeColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = badgeColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, bx + bw * 0.5, by + bh * 0.5);

    // Bars
    const n = cfg.data.length;
    const slotW = plotW / n;
    const barW = Math.min(compact ? 46 : 64, slotW * 0.56);
    const easeIntro = 1 - Math.pow(1 - this.introProgress, 3);

    for (let i = 0; i < n; i++) {
      const d = cfg.data[i];
      const norm = clamp((d.value - curMin) / range, 0.02, 1) * easeIntro;
      const barH = norm * plotH;
      const x = padL + i * slotW + (slotW - barW) * 0.5;
      const y = padT + plotH - barH;
      const isHovered = this.hoveredId === `bar-${i}`;

      // Bar fill
      const baseFill = d.highlight ? '#d1493b' : '#1d6b6d';
      ctx.fillStyle = isHovered ? (d.highlight ? '#e05b4d' : '#26878a') : baseFill;
      ctx.fillRect(x, y, barW, barH);

      // Subtle print hatching / top edge highlight
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(x, y, barW, 3);

      if (isHovered) {
        ctx.strokeStyle = '#181a1f';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 1, y - 1, barW + 2, barH + 2);
      }

      // X-axis label
      ctx.fillStyle = '#1d242b';
      ctx.font = `700 ${compact ? 10 : 12}px "Space Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(d.label, x + barW * 0.5, padT + plotH + 9);

      // Exact value label when tool2Active or hovered
      if (this.tool2Active || isHovered) {
        ctx.fillStyle = '#181a1f';
        ctx.font = `700 ${compact ? 10 : 11}px "Space Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(d.displayValue, x + barW * 0.5, y - 5);
      }

      this.hitRegions.push({
        id: `bar-${i}`,
        label: d.label,
        valueText: d.displayValue,
        mathNote: d.mathNote,
        anchorX: x + barW * 0.5,
        anchorY: y,
        kind: 'rect',
        rect: { x: x - 6, y: padT, w: barW + 12, h: plotH + 14 },
      });
    }

    // Zig-zag axis break indicator if truncated
    if (isTruncatedNow) {
      const by0 = padT + plotH;
      ctx.strokeStyle = '#c0392b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(padL - 5, by0 - 12);
      ctx.lineTo(padL + 5, by0 - 8);
      ctx.lineTo(padL - 5, by0 - 4);
      ctx.stroke();
    }

    ctx.restore();
  }

  private renderLineChart(cfg: LineChartConfig, w: number, h: number): void {
    const ctx = this.ctx;
    const compact = h < 230 || w < 360;
    const padL = compact ? 52 : 62;
    const padR = compact ? 20 : 26;
    const padT = compact ? 28 : 34;
    const padB = compact ? 38 : 44;

    const plotW = Math.max(40, w - padL - padR);
    const plotH = Math.max(40, h - padT - padB);

    const total = cfg.data.length;
    // Cherry-picked indices
    const cherryIndices = cfg.data
      .map((d, idx) => (d.inCherryPickedWindow ? idx : -1))
      .filter((idx) => idx >= 0);
    const winStart = cherryIndices.length > 0 ? cherryIndices[0] : 0;
    const winEnd = cherryIndices.length > 0 ? cherryIndices[cherryIndices.length - 1] : total - 1;

    // Interpolate visible index range smoothly
    const curStart = lerp(winStart, 0, this.tool1Progress);
    const curEnd = lerp(winEnd, total - 1, this.tool1Progress);
    const idxSpan = Math.max(1, curEnd - curStart);

    const valRange = Math.max(1, cfg.maxVal - cfg.minVal);
    const toX = (idx: number) => padL + ((idx - curStart) / idxSpan) * plotW;
    const toY = (val: number) => padT + plotH - ((val - cfg.minVal) / valRange) * plotH;

    // Gridlines
    ctx.save();
    const tickCount = 4;
    for (let i = 0; i <= tickCount; i++) {
      const frac = i / tickCount;
      const val = cfg.minVal + valRange * frac;
      const y = padT + plotH - frac * plotH;

      ctx.strokeStyle = i === 0 ? '#2b2d2f' : '#e5dfd2';
      ctx.lineWidth = i === 0 ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();

      ctx.fillStyle = '#4a5568';
      ctx.font = `400 ${compact ? 10 : 11}px "Space Mono", monospace`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${Math.round(val)}${cfg.unitSuffix ?? ''}`, padL - 8, y);
    }

    // Timeframe badge
    const isCropped = this.tool1Progress < 0.5;
    const badgeText = isCropped ? 'CROPPED: MAY–AUG ONLY' : 'FULL 12-MONTH RECORD';
    const badgeColor = isCropped ? '#c0392b' : '#1d6b6d';
    const badgeBg = isCropped ? 'rgba(209, 73, 59, 0.11)' : 'rgba(29, 107, 109, 0.11)';
    ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
    const bw = ctx.measureText(badgeText).width + 16;
    const bx = padL + plotW - bw;
    const by = padT - 22;
    ctx.fillStyle = badgeBg;
    ctx.fillRect(bx, by, bw, 20);
    ctx.strokeStyle = badgeColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, bw, 20);
    ctx.fillStyle = badgeColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, bx + bw * 0.5, by + 10);

    // Clip to plot region for smooth zoom-out
    ctx.save();
    ctx.beginPath();
    ctx.rect(padL - 8, padT - 12, plotW + 16, plotH + 24);
    ctx.clip();

    // Highlight cherry-picked band when zoomed out
    if (this.tool1Progress > 0.15) {
      const sx = toX(winStart);
      const ex = toX(winEnd);
      ctx.fillStyle = `rgba(209, 73, 59, ${0.09 * this.tool1Progress})`;
      ctx.fillRect(sx, padT, ex - sx, plotH);
      ctx.fillStyle = `rgba(192, 57, 43, ${0.8 * this.tool1Progress})`;
      ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('CROPPED SLICE', (sx + ex) * 0.5, padT + 12);
    }

    // Threshold line (e.g. 60 ft Drought Trigger)
    if (cfg.thresholdValue !== undefined) {
      const ty = toY(cfg.thresholdValue);
      ctx.strokeStyle = '#c47b1d';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(padL, ty);
      ctx.lineTo(padL + plotW, ty);
      ctx.stroke();
      ctx.setLineDash([]);
      if (cfg.thresholdLabel) {
        ctx.fillStyle = '#9c5d0c';
        ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(cfg.thresholdLabel.toUpperCase(), padL + 6, ty - 4);
      }
    }

    // Area fill under line
    const easeIntro = 1 - Math.pow(1 - this.introProgress, 3);
    ctx.beginPath();
    cfg.data.forEach((d, idx) => {
      const x = toX(idx);
      const y = lerp(padT + plotH, toY(d.value), easeIntro);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(toX(total - 1), padT + plotH);
    ctx.lineTo(toX(0), padT + plotH);
    ctx.closePath();
    ctx.fillStyle = 'rgba(29, 107, 109, 0.12)';
    ctx.fill();

    // Primary line stroke
    ctx.beginPath();
    cfg.data.forEach((d, idx) => {
      const x = toX(idx);
      const y = lerp(padT + plotH, toY(d.value), easeIntro);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#1d6b6d';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Data points
    cfg.data.forEach((d, idx) => {
      const x = toX(idx);
      if (x < padL - 4 || x > padL + plotW + 4) return;
      const y = lerp(padT + plotH, toY(d.value), easeIntro);
      const isHovered = this.hoveredId === `pt-${idx}`;

      ctx.beginPath();
      ctx.arc(x, y, isHovered ? 7 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = d.inCherryPickedWindow ? '#d1493b' : '#1d6b6d';
      ctx.fill();
      ctx.strokeStyle = '#fcfaf5';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (this.tool2Active || isHovered) {
        ctx.fillStyle = '#181a1f';
        ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`${d.value}`, x, y - 9);
      }

      this.hitRegions.push({
        id: `pt-${idx}`,
        label: `${d.label} 2025`,
        valueText: d.displayValue,
        mathNote: d.mathNote,
        anchorX: x,
        anchorY: y,
        kind: 'circle',
        circle: { x, y, r: 16 },
      });
    });

    ctx.restore(); // end clip

    // X-axis labels
    cfg.data.forEach((d, idx) => {
      const x = toX(idx);
      if (x < padL - 2 || x > padL + plotW + 2) return;
      // Skip alternating labels on narrow full-year view if needed
      if (this.tool1Progress > 0.5 && compact && idx % 2 === 1) return;
      ctx.fillStyle = d.inCherryPickedWindow ? '#9e2a20' : '#2d3748';
      ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(d.label, x, padT + plotH + 10);
    });

    ctx.restore();
  }

  private renderMapChart(cfg: MapChartConfig, w: number, h: number): void {
    const ctx = this.ctx;
    const compact = h < 230 || w < 380;
    const legendH = compact ? 42 : 48;
    const padX = 16;
    const padT = 26;
    const mapW = Math.max(60, w - padX * 2);
    const mapH = Math.max(60, h - padT - legendH - 8);

    ctx.save();

    // Subtle water/harbor backdrop inside map frame
    ctx.fillStyle = '#eef3f1';
    ctx.fillRect(padX, padT, mapW, mapH);
    ctx.strokeStyle = '#cfd8d4';
    ctx.lineWidth = 1;
    ctx.strokeRect(padX, padT, mapW, mapH);

    // Decorative river curve running through city map
    ctx.beginPath();
    ctx.moveTo(padX, padT + mapH * 0.66);
    ctx.bezierCurveTo(
      padX + mapW * 0.35,
      padT + mapH * 0.62,
      padX + mapW * 0.65,
      padT + mapH * 0.72,
      padX + mapW,
      padT + mapH * 0.6
    );
    ctx.strokeStyle = 'rgba(130, 175, 185, 0.35)';
    ctx.lineWidth = 7;
    ctx.stroke();

    // Status badge top-right
    const verified = this.tool1Progress > 0.5;
    const badgeText = verified ? 'TRUE DATA COLORS SHOWN' : 'PRINTED MAP COLORS';
    const badgeColor = verified ? '#1d6b6d' : '#c47b1d';
    const badgeBg = verified ? 'rgba(29, 107, 109, 0.12)' : 'rgba(196, 123, 29, 0.14)';
    ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
    const bw = ctx.measureText(badgeText).width + 14;
    const bx = padX + mapW - bw;
    const by = 4;
    ctx.fillStyle = badgeBg;
    ctx.fillRect(bx, by, bw, 18);
    ctx.strokeStyle = badgeColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, bw, 18);
    ctx.fillStyle = badgeColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, bx + bw * 0.5, by + 9);

    // Compass rose mark top-left
    ctx.fillStyle = '#5a6573';
    ctx.font = `700 10px "Space Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('N ↑  METRO SOLAR MAP', padX, 13);

    // Districts
    for (const dist of cfg.districts) {
      this.renderDistrict(cfg, dist, padX, padT, mapW, mapH, compact);
    }

    // Legend strip at bottom
    const ly = padT + mapH + 10;
    ctx.fillStyle = '#2d3748';
    ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.legendTitle.toUpperCase() + ':', padX, ly + 10);

    const startX = padX + (compact ? 84 : 98);
    const availW = Math.max(100, w - startX - padX);
    const itemW = availW / cfg.palette.length;

    for (let i = 0; i < cfg.palette.length; i++) {
      const ix = startX + i * itemW;
      ctx.fillStyle = cfg.palette[i];
      ctx.fillRect(ix, ly + 2, itemW - 4, 12);
      ctx.strokeStyle = '#9aa5a0';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(ix, ly + 2, itemW - 4, 12);

      ctx.fillStyle = '#3d4752';
      ctx.font = `400 ${compact ? 8.5 : 9.5}px "Space Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(cfg.legendBuckets[i], ix + (itemW - 4) * 0.5, ly + 17);
    }

    ctx.restore();
  }

  private renderDistrict(
    cfg: MapChartConfig,
    dist: MapDistrict,
    ox: number,
    oy: number,
    mapW: number,
    mapH: number,
    compact: boolean
  ): void {
    const ctx = this.ctx;
    const pts: Array<[number, number]> = dist.points.map(([nx, ny]) => [
      ox + nx * mapW,
      oy + ny * mapH,
    ]);
    const cx = ox + dist.center[0] * mapW;
    const cy = oy + dist.center[1] * mapH;
    const isHovered = this.hoveredId === `dist-${dist.id}`;
    const isSwapped = dist.shownLevel !== dist.trueLevel;

    const shownHex = cfg.palette[dist.shownLevel] ?? cfg.palette[0];
    const trueHex = cfg.palette[dist.trueLevel] ?? cfg.palette[0];
    const fillCol = lerpHex(shownHex, trueHex, this.tool1Progress);

    ctx.beginPath();
    pts.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();

    ctx.fillStyle = fillCol;
    ctx.fill();

    // Border highlight if hovered or if swapped and verified
    if (isHovered) {
      ctx.strokeStyle = '#181a1f';
      ctx.lineWidth = 2.6;
    } else if (isSwapped && this.tool1Progress > 0.5) {
      ctx.strokeStyle = '#d1493b';
      ctx.lineWidth = 2.2;
    } else {
      ctx.strokeStyle = '#fcfaf5';
      ctx.lineWidth = 1.8;
    }
    ctx.stroke();

    // Label contrast plate
    const activeLevel = this.tool1Progress > 0.5 ? dist.trueLevel : dist.shownLevel;
    const darkFill = activeLevel >= 3;
    ctx.fillStyle = darkFill ? '#fcfaf5' : '#181a1f';
    ctx.font = `700 ${compact ? 10 : 11.5}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(dist.name, cx, this.tool2Active ? cy - 7 : cy);

    if (this.tool2Active || isHovered) {
      const pillText = isSwapped && this.tool1Progress > 0.5 ? `${dist.displayValue} !` : dist.displayValue;
      ctx.font = `700 ${compact ? 9.5 : 10.5}px "Space Mono", monospace`;
      const pw = ctx.measureText(pillText).width + 10;
      ctx.fillStyle = isSwapped && this.tool1Progress > 0.5 ? '#d1493b' : '#181a1f';
      ctx.fillRect(cx - pw * 0.5, cy + 2, pw, 16);
      ctx.fillStyle = '#fcfaf5';
      ctx.fillText(pillText, cx, cy + 10);
    }

    this.hitRegions.push({
      id: `dist-${dist.id}`,
      label: `${dist.name} District`,
      valueText: dist.displayValue,
      mathNote: dist.mathNote,
      anchorX: cx,
      anchorY: cy - 10,
      kind: 'poly',
      poly: pts,
    });
  }

  private renderTooltip(target: HitRegion, w: number, h: number): void {
    const ctx = this.ctx;
    ctx.save();
    const title = `${target.label}: ${target.valueText}`;
    const note = target.mathNote;

    ctx.font = '700 11px "Space Mono", monospace';
    const w1 = ctx.measureText(title).width;
    ctx.font = '400 10.5px "Space Mono", monospace';
    const w2 = ctx.measureText(note).width;

    const padX = 10;
    const boxW = Math.min(w - 16, Math.max(w1, w2) + padX * 2);
    const boxH = 44;

    let tx = target.anchorX - boxW * 0.5;
    let ty = target.anchorY - boxH - 12;
    tx = clamp(tx, 8, w - boxW - 8);
    if (ty < 8) {
      ty = clamp(target.anchorY + 18, 8, h - boxH - 8);
    }

    // Drop shadow
    ctx.fillStyle = 'rgba(20, 24, 31, 0.22)';
    ctx.fillRect(tx + 2, ty + 3, boxW, boxH);

    // Ink card
    ctx.fillStyle = '#1b2028';
    ctx.fillRect(tx, ty, boxW, boxH);
    ctx.strokeStyle = '#e5b869';
    ctx.lineWidth = 1.25;
    ctx.strokeRect(tx, ty, boxW, boxH);

    ctx.fillStyle = '#f8f4ec';
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title, tx + padX, ty + 7, boxW - padX * 2);

    ctx.fillStyle = '#f2c97d';
    ctx.font = '400 10px "Space Mono", monospace';
    ctx.fillText(note, tx + padX, ty + 24, boxW - padX * 2);
    ctx.restore();
  }

  private renderStamp(w: number, h: number): void {
    const ctx = this.ctx;
    const p = this.stamp.progress;
    // Elastic slam scale from 1.65 down to 1.0
    const scale = 1 + (1 - p) * (1 - p) * 0.65;
    const alpha = Math.min(1, p * 2.2) * 0.9;
    const col = this.stamp.tone === 'teal' ? '#166365' : '#c43427';

    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(-0.14);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;

    const sw = Math.min(w * 0.72, 236);
    const sh = 64;

    ctx.fillStyle = 'rgba(252, 250, 245, 0.92)';
    ctx.fillRect(-sw * 0.5, -sh * 0.5, sw, sh);

    ctx.strokeStyle = col;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(-sw * 0.5, -sh * 0.5, sw, sh);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-sw * 0.5 + 5, -sh * 0.5 + 5, sw - 10, sh - 10);

    ctx.fillStyle = col;
    ctx.font = '700 18px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.stamp.text, 0, -8, sw - 20);

    ctx.font = '700 10.5px "Space Mono", monospace';
    ctx.fillText(this.stamp.subtext, 0, 14, sw - 20);
    ctx.restore();
  }
}
