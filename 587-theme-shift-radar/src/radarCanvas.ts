import type {
  ActNumber,
  DragPreview,
  GameScreen,
  PlayPhase,
  RadarNodePoint,
  StoryCase
} from './types';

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

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

export const ACT_COLORS: Record<ActNumber, { main: string; glow: string; soft: string; name: string }> = {
  1: {
    main: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.55)',
    soft: 'rgba(245, 158, 11, 0.10)',
    name: 'ACT I · TESTED'
  },
  2: {
    main: '#fb7185',
    glow: 'rgba(251, 113, 133, 0.55)',
    soft: 'rgba(251, 113, 133, 0.10)',
    name: 'ACT II · FRACTURED'
  },
  3: {
    main: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.58)',
    soft: 'rgba(56, 189, 248, 0.11)',
    name: 'ACT III · TRANSFORMED'
  }
};

export interface RadarRenderState {
  screen: GameScreen;
  phase: PlayPhase;
  storyCase: StoryCase;
  pinnedCount: number; // 0..6
  activeChapterIndex: number; // 0..5
  inspectedChapter: number | null; // 1..6
  drag: DragPreview;
  targetRect: DOMRect | null;
}

export class RadarCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImage: HTMLImageElement;
  private bgReady = false;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;

  private cx = 400;
  private cy = 360;
  private radius = 210;

  private nodePoints: RadarNodePoint[] = [];
  private sparks: SparkParticle[] = [];
  private motes: AmbientMote[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D context for radar canvas');
    }
    this.ctx = ctx;

    this.bgImage = new Image();
    this.bgImage.onload = () => {
      this.bgReady = true;
    };
    this.bgImage.src = 'assets/backgrounds/editorial_desk.png';

    this.initMotes();
    this.resize();
  }

  private initMotes(): void {
    this.motes = [];
    for (let i = 0; i < 28; i++) {
      this.motes.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.008,
        vy: -0.004 - Math.random() * 0.008,
        r: 1.0 + Math.random() * 1.8,
        alpha: 0.15 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  public emitBurst(chapterNumber: number, act: ActNumber, count = 22): void {
    const pt = this.nodePoints.find((n) => n.chapterNumber === chapterNumber);
    if (!pt) return;
    const palette = [ACT_COLORS[act].main, '#fde68a', '#e0f2fe', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 48 + Math.random() * 135;
      this.sparks.push({
        x: pt.x,
        y: pt.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45,
        size: 2.0 + Math.random() * 2.8,
        color: palette[i % palette.length]
      });
    }
  }

  public getNodePoints(): RadarNodePoint[] {
    return this.nodePoints;
  }

  public getActiveTargetNode(activeChapterIndex: number): RadarNodePoint | null {
    return this.nodePoints[activeChapterIndex] ?? null;
  }

  public hitTestNode(x: number, y: number, hitRadius = 28): RadarNodePoint | null {
    let best: RadarNodePoint | null = null;
    let bestDist = hitRadius;
    for (const pt of this.nodePoints) {
      const d = Math.hypot(pt.x - x, pt.y - y);
      if (d <= bestDist) {
        bestDist = d;
        best = pt;
      }
    }
    return best;
  }

  public isOverRadarArea(x: number, y: number): boolean {
    return Math.hypot(x - this.cx, y - this.cy) <= this.radius + 48;
  }

  public step(dt: number): void {
    const clamped = Math.min(Math.max(dt, 0), 0.1);
    this.time += clamped;

    for (const m of this.motes) {
      m.x += m.vx * clamped;
      m.y += m.vy * clamped;
      if (m.y < -0.05) m.y = 1.05;
      if (m.x < -0.05) m.x = 1.05;
      if (m.x > 1.05) m.x = -0.05;
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += clamped;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * clamped;
      s.y += s.vy * clamped;
      s.vx *= Math.pow(0.08, clamped);
      s.vy *= Math.pow(0.08, clamped);
    }
  }

  public render(state: RadarRenderState): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Background editorial drafting surface
    this.drawBackground(ctx);

    // 2. Ambient floating editorial motes
    this.drawMotes(ctx);

    // 3. Determine radar geometry from target stage rect (or full center on title)
    if (state.screen === 'title' || !state.targetRect || state.targetRect.width < 40) {
      this.cx = this.width * 0.5;
      this.cy = this.height * 0.52;
      this.radius = Math.max(105, Math.min(this.width * 0.34, this.height * 0.36, 260));
    } else {
      const r = state.targetRect;
      this.cx = r.left + r.width * 0.5;
      this.cy = r.top + r.height * 0.48;
      const compact = Math.min(r.width, r.height) < 320;
      const padX = compact ? 52 : 76;
      const padY = compact ? 38 : 54;
      this.radius = Math.max(76, Math.min(r.width * 0.5 - padX, r.height * 0.5 - padY, 215));
    }

    // 4. Compute 6 chapter node coordinates clockwise starting from -120° (top-left of Act I)
    this.nodePoints = state.storyCase.chapters.map((ch, idx) => {
      // 3 sectors of 120 deg each; 2 chapters per sector
      // Act I: -120° to 0° -> Ch1 at -90°, Ch2 at -30°
      // Act II: 0° to 120° -> Ch3 at 30°, Ch4 at 90°
      // Act III: 120° to 240° -> Ch5 at 150°, Ch6 at 210°
      const angle = ((-90 + idx * 60) * Math.PI) / 180;
      const r = this.radius * ch.radarDepth;
      return {
        chapterNumber: ch.chapterNumber,
        act: ch.act,
        x: this.cx + Math.cos(angle) * r,
        y: this.cy + Math.sin(angle) * r,
        angle,
        radius: r
      };
    });

    // On title screen, show a softly breathing preview arc across all 6 nodes
    const effectivePinned = state.screen === 'title' ? 6 : state.pinnedCount;
    const isPreview = state.screen === 'title';

    this.drawRadarBase(ctx, isPreview);
    this.drawSweepBeam(ctx, isPreview ? 0.14 : 0.18);
    this.drawThemeAreaAndThreads(ctx, state, effectivePinned, isPreview);
    this.drawChapterNodes(ctx, state, effectivePinned, isPreview);

    if (state.drag.active && state.phase === 'pinning' && state.screen === 'playing') {
      this.drawDragTether(ctx, state);
    }

    this.drawSparks(ctx);

    ctx.restore();
  }

  private drawBackground(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#0c1322';
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.bgReady) {
      const imgW = this.bgImage.naturalWidth || 2048;
      const imgH = this.bgImage.naturalHeight || 1024;
      const scale = Math.max(this.width / imgW, this.height / imgH);
      const dw = imgW * scale;
      const dh = imgH * scale;
      const dx = (this.width - dw) * 0.5;
      const dy = (this.height - dh) * 0.5;
      ctx.globalAlpha = 0.85;
      ctx.drawImage(this.bgImage, dx, dy, dw, dh);
      ctx.globalAlpha = 1;
    }

    // Subtle radial focus vignette
    const grad = ctx.createRadialGradient(
      this.cx,
      this.cy,
      this.radius * 0.15,
      this.cx,
      this.cy,
      Math.max(this.width, this.height) * 0.78
    );
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.15)');
    grad.addColorStop(1, 'rgba(6, 10, 20, 0.68)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  private drawMotes(ctx: CanvasRenderingContext2D): void {
    for (const m of this.motes) {
      const pulse = 0.65 + 0.35 * Math.sin(this.time * 1.4 + m.phase);
      ctx.beginPath();
      ctx.arc(m.x * this.width, m.y * this.height, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(251, 191, 36, ${m.alpha * pulse})`;
      ctx.fill();
    }
  }

  private drawRadarBase(ctx: CanvasRenderingContext2D, isPreview: boolean): void {
    const cx = this.cx;
    const cy = this.cy;
    const R = this.radius;
    const alphaScale = isPreview ? 0.55 : 1.0;

    ctx.save();
    ctx.globalAlpha = alphaScale;

    // 3 Act Sector tinted wedges
    const sectors: Array<{ act: ActNumber; startDeg: number; endDeg: number }> = [
      { act: 1, startDeg: -120, endDeg: 0 },
      { act: 2, startDeg: 0, endDeg: 120 },
      { act: 3, startDeg: 120, endDeg: 240 }
    ];

    for (const sec of sectors) {
      const sRad = (sec.startDeg * Math.PI) / 180;
      const eRad = (sec.endDeg * Math.PI) / 180;
      const col = ACT_COLORS[sec.act];

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, sRad, eRad);
      ctx.closePath();
      ctx.fillStyle = col.soft;
      ctx.fill();

      // Colored outer rim arc for each Act
      ctx.beginPath();
      ctx.arc(cx, cy, R + 4, sRad + 0.04, eRad - 0.04);
      ctx.strokeStyle = col.main;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = alphaScale * 0.72;
      ctx.stroke();
      ctx.globalAlpha = alphaScale;

      // Act Sector title positioned cleanly outside rim
      const midRad = (sRad + eRad) * 0.5;
      const labelDist = R + (R < 130 ? 18 : 24);
      const lx = cx + Math.cos(midRad) * labelDist;
      const ly = cy + Math.sin(midRad) * labelDist;
      ctx.font = `700 ${R < 130 ? 9 : 10.5}px "SpaceMono", monospace`;
      ctx.fillStyle = col.main;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (sec.act === 3) {
        // Two-line label on the left spoke so it never clips horizontally
        const safeX = Math.max(46, lx - 10);
        ctx.fillText('ACT III', safeX, ly - 6);
        ctx.fillText('TRANSFORMED', safeX, ly + 6);
      } else {
        ctx.fillText(col.name, lx, ly);
      }
    }

    // 4 Concentric coordinate rings
    const ringLabels = ['SURFACE', 'TESTED', 'FRACTURED', 'TRANSFORMED'];
    for (let i = 1; i <= 4; i++) {
      const rr = (R * i) / 4;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      ctx.strokeStyle = i === 4 ? 'rgba(226, 232, 240, 0.25)' : 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = i === 4 ? 1.5 : 1;
      if (i < 4) ctx.setLineDash([4, 5]);
      else ctx.setLineDash([]);
      ctx.stroke();

      if (R >= 145 && !isPreview && i < 4) {
        ctx.setLineDash([]);
        ctx.font = '400 9px "SpaceMono", monospace';
        ctx.fillStyle = 'rgba(148, 163, 184, 0.48)';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(ringLabels[i - 1], cx + 5, cy - rr + 11);
      }
    }
    ctx.setLineDash([]);

    // 6 Chapter Spokes
    for (let i = 0; i < 6; i++) {
      const ang = ((-90 + i * 60) * Math.PI) / 180;
      const x2 = cx + Math.cos(ang) * R;
      const y2 = cy + Math.sin(ang) * R;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.20)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Small spoke tick + chapter index near outer ring
      const tx = cx + Math.cos(ang) * (R - 14);
      const ty = cy + Math.sin(ang) * (R - 14);
      ctx.font = `700 ${R < 130 ? 9 : 10}px "SpaceMono", monospace`;
      ctx.fillStyle = 'rgba(203, 213, 225, 0.42)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`CH.${i + 1}`, tx, ty);
    }

    // Center hub compass cross
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();

    ctx.restore();
  }

  private drawSweepBeam(ctx: CanvasRenderingContext2D, alpha: number): void {
    const sweepAngle = (this.time * 0.45) % (Math.PI * 2);
    ctx.save();
    ctx.translate(this.cx, this.cy);
    ctx.rotate(sweepAngle);

    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius);
    grad.addColorStop(0, `rgba(56, 189, 248, ${alpha * 0.8})`);
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, this.radius, -0.35, 0);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(this.radius, 0);
    ctx.strokeStyle = `rgba(56, 189, 248, ${alpha * 1.4})`;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.restore();
  }

  private drawThemeAreaAndThreads(
    ctx: CanvasRenderingContext2D,
    _state: RadarRenderState,
    pinnedCount: number,
    isPreview: boolean
  ): void {
    if (pinnedCount <= 0) return;

    const pts = this.nodePoints.slice(0, pinnedCount);
    ctx.save();
    if (isPreview) ctx.globalAlpha = 0.52;

    // Translucent radar polygon fill showing the evolving theme shape
    if (pts.length >= 2) {
      ctx.beginPath();
      ctx.moveTo(this.cx, this.cy);
      for (const p of pts) {
        ctx.lineTo(p.x, p.y);
      }
      if (pts.length === 6) {
        ctx.lineTo(pts[0].x, pts[0].y);
      }
      ctx.closePath();

      const fillGrad = ctx.createRadialGradient(this.cx, this.cy, 8, this.cx, this.cy, this.radius);
      fillGrad.addColorStop(0, 'rgba(245, 158, 11, 0.12)');
      fillGrad.addColorStop(0.6, 'rgba(251, 113, 133, 0.16)');
      fillGrad.addColorStop(1, 'rgba(56, 189, 248, 0.24)');
      ctx.fillStyle = fillGrad;
      ctx.fill();
    }

    // Glowing curved arc threads connecting consecutive pinned nodes
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5;
      // Curve slightly outward away from center for organic editorial thread feel
      const dx = midX - this.cx;
      const dy = midY - this.cy;
      const len = Math.hypot(dx, dy) || 1;
      const cpx = midX + (dx / len) * 14;
      const cpy = midY + (dy / len) * 14;

      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      grad.addColorStop(0, ACT_COLORS[a.act].main);
      grad.addColorStop(1, ACT_COLORS[b.act].main);

      // Outer glow pass
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(cpx, cpy, b.x, b.y);
      ctx.strokeStyle = ACT_COLORS[b.act].glow;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Crisp inner thread
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(cpx, cpy, b.x, b.y);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Animated traveling light bead along each thread
      const t = (this.time * 0.55 + i * 0.23) % 1;
      const inv = 1 - t;
      const bx = inv * inv * a.x + 2 * inv * t * cpx + t * t * b.x;
      const by = inv * inv * a.y + 2 * inv * t * cpy + t * t * b.y;
      ctx.beginPath();
      ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }

    ctx.restore();
  }

  private drawChapterNodes(
    ctx: CanvasRenderingContext2D,
    state: RadarRenderState,
    pinnedCount: number,
    isPreview: boolean
  ): void {
    const compact = this.radius < 135;

    for (let i = 0; i < this.nodePoints.length; i++) {
      const pt = this.nodePoints[i];
      const ch = state.storyCase.chapters[i];
      const col = ACT_COLORS[pt.act];
      const isPinned = i < pinnedCount;
      const isActive = !isPreview && !isPinned && state.phase === 'pinning' && i === state.activeChapterIndex;
      const isInspected = !isPreview && state.inspectedChapter === pt.chapterNumber;

      ctx.save();
      if (isPreview) ctx.globalAlpha = 0.6;

      if (isPinned) {
        // Warm glowing pinned node
        const glowR = compact ? 16 : 21;
        const grad = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, glowR);
        grad.addColorStop(0, col.glow);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, compact ? 9.5 : 11.5, 0, Math.PI * 2);
        ctx.fillStyle = col.main;
        ctx.fill();
        ctx.lineWidth = isInspected ? 2.8 : 1.6;
        ctx.strokeStyle = isInspected ? '#ffffff' : '#fef3c7';
        ctx.stroke();

        ctx.font = `700 ${compact ? 9 : 11}px "SpaceMono", monospace`;
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(pt.chapterNumber), pt.x, pt.y + 0.5);

        // Concise shift label pill next to pinned node (when not previewing and room permits)
        if (!isPreview && !compact) {
          const offsetY = pt.y < this.cy ? -20 : 21;
          ctx.font = '700 9.5px "SpaceMono", monospace';
          const textW = ctx.measureText(ch.shiftLabel).width;
          const pillW = textW + 10;
          const pillH = 16;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
          ctx.strokeStyle = col.main;
          ctx.lineWidth = 1;
          this.roundRect(ctx, pt.x - pillW * 0.5, pt.y + offsetY - pillH * 0.5, pillW, pillH, 4);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#f8fafc';
          ctx.fillText(ch.shiftLabel, pt.x, pt.y + offsetY + 0.5);
        }
      } else if (isActive) {
        // Pulsing warm target reticle for the active chapter
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.2);
        const dragBoost = state.drag.active && state.drag.overTarget ? 7 : 0;
        const ringR = (compact ? 17 : 22) + pulse * 6 + dragBoost;

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = state.drag.overTarget ? '#38bdf8' : col.main;
        ctx.lineWidth = state.drag.overTarget ? 2.5 : 1.8;
        ctx.globalAlpha = 0.35 + pulse * 0.45;
        ctx.stroke();

        // Dashed drop ring
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, compact ? 13 : 16, 0, Math.PI * 2);
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.9;
        ctx.stroke();
        ctx.setLineDash([]);

        // Dark interior plate
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, compact ? 10 : 12, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();

        ctx.font = `700 ${compact ? 10 : 11}px "SpaceMono", monospace`;
        ctx.fillStyle = '#fde68a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(pt.chapterNumber), pt.x, pt.y + 0.5);
      } else {
        // Unpinned future node
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, compact ? 6.5 : 8, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  private drawDragTether(ctx: CanvasRenderingContext2D, state: RadarRenderState): void {
    const target = this.getActiveTargetNode(state.activeChapterIndex);
    if (!target) return;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(state.drag.pointerX, state.drag.pointerY);
    ctx.lineTo(target.x, target.y);
    ctx.strokeStyle = state.drag.overTarget ? '#38bdf8' : 'rgba(251, 191, 36, 0.78)';
    ctx.lineWidth = state.drag.overTarget ? 3 : 2;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Cursor pin orb
    ctx.beginPath();
    ctx.arc(state.drag.pointerX, state.drag.pointerY, 7, 0, Math.PI * 2);
    ctx.fillStyle = state.drag.overTarget ? '#38bdf8' : '#f59e0b';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  private drawSparks(ctx: CanvasRenderingContext2D): void {
    for (const s of this.sparks) {
      const a = 1 - s.life / s.maxLife;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * (0.4 + 0.6 * a), 0, Math.PI * 2);
      ctx.fillStyle = s.color;
      ctx.fill();
      ctx.restore();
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
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}

/**
 * Draws a crisp static snapshot of the completed Theme Evolution Radar
 * onto the Report Card's mini-canvas.
 */
export function renderMiniRadar(
  canvas: HTMLCanvasElement,
  storyCase: StoryCase
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = canvas.clientWidth || 210;
  const cssH = canvas.clientHeight || 210;
  canvas.width = Math.floor(cssW * dpr);
  canvas.height = Math.floor(cssH * dpr);

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, cssW, cssH);

  const cx = cssW * 0.5;
  const cy = cssH * 0.5;
  const R = Math.min(cssW, cssH) * 0.37;

  // Background plate
  ctx.beginPath();
  ctx.arc(cx, cy, R + 8, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(12, 19, 34, 0.85)';
  ctx.fill();

  // Sector arcs
  const sectors: Array<{ act: ActNumber; s: number; e: number }> = [
    { act: 1, s: -120, e: 0 },
    { act: 2, s: 0, e: 120 },
    { act: 3, s: 120, e: 240 }
  ];
  for (const sec of sectors) {
    const sr = (sec.s * Math.PI) / 180;
    const er = (sec.e * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, R, sr, er);
    ctx.closePath();
    ctx.fillStyle = ACT_COLORS[sec.act].soft;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, R + 3, sr + 0.05, er - 0.05);
    ctx.strokeStyle = ACT_COLORS[sec.act].main;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Concentric rings
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.arc(cx, cy, (R * i) / 3, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Compute points
  const pts = storyCase.chapters.map((ch, idx) => {
    const ang = ((-90 + idx * 60) * Math.PI) / 180;
    const r = R * ch.radarDepth;
    return {
      x: cx + Math.cos(ang) * r,
      y: cy + Math.sin(ang) * r,
      act: ch.act,
      num: ch.chapterNumber
    };
  });

  // Area fill
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  for (const p of pts) ctx.lineTo(p.x, p.y);
  ctx.lineTo(pts[0].x, pts[0].y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.fill();

  // Arc threads
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = ACT_COLORS[b.act].main;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  // Nodes
  for (const p of pts) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = ACT_COLORS[p.act].main;
    ctx.fill();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  ctx.restore();
}
