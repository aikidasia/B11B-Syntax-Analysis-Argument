import type { MysteryCase, PlayerLink } from './types';

export interface Point {
  x: number;
  y: number;
}

export interface BoardRenderContext {
  currentCase: MysteryCase;
  links: PlayerLink[];
  /** Card id -> screen-space pin anchor coordinate */
  pinAnchors: Map<string, Point>;
  /** Active dragging/linking source card id */
  activeSourceId: string | null;
  /** Current pointer position */
  pointer: Point;
  /** Whether the magnifying glass pacing audit lens is active */
  magnifyingGlassActive: boolean;
  /** Whether pointer is over the board */
  pointerInside: boolean;
  /** Highlighted link id (hovered badge) */
  hoveredLinkId: string | null;
  /** Card id -> center X for tension waveform */
  narrativeCenters: Array<{
    id: string;
    x: number;
    y: number;
    tension: number;
    code: string;
    isClimaxPeak?: boolean;
    isFlashback?: boolean;
  }>;
  /** Middle channel Y bounds between Top Rail and Bottom Rail */
  midChannelTop: number;
  midChannelBottom: number;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export class BoardCanvas {
  private bgCanvas: HTMLCanvasElement;
  private bgCtx: CanvasRenderingContext2D;
  private yarnCanvas: HTMLCanvasElement;
  private yarnCtx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement;
  private bgLoaded = false;
  private glassImg: HTMLImageElement;
  private glassLoaded = false;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;
  private motes: DustMote[] = [];
  private sparks: Spark[] = [];

  constructor(bgCanvas: HTMLCanvasElement, yarnCanvas: HTMLCanvasElement) {
    this.bgCanvas = bgCanvas;
    this.yarnCanvas = yarnCanvas;
    const bgCtx = bgCanvas.getContext('2d');
    const yarnCtx = yarnCanvas.getContext('2d');
    if (!bgCtx || !yarnCtx) {
      throw new Error('Could not initialize 2D canvas contexts');
    }
    this.bgCtx = bgCtx;
    this.yarnCtx = yarnCtx;

    this.bgImg = new Image();
    this.bgImg.onload = () => {
      this.bgLoaded = true;
    };
    this.bgImg.src = 'assets/backgrounds/corkboard.png';

    this.glassImg = new Image();
    this.glassImg.onload = () => {
      this.glassLoaded = true;
    };
    this.glassImg.src = 'assets/sprites/magnifying_glass.png';

    this.resize();
    this.initMotes();
  }

  private initMotes(): void {
    this.motes = [];
    for (let i = 0; i < 34; i++) {
      this.motes.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * 9,
        vy: -3 - Math.random() * 7,
        r: 1.0 + Math.random() * 2.1,
        alpha: 0.14 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(240, window.innerHeight);

    for (const [canvas, ctx] of [
      [this.bgCanvas, this.bgCtx],
      [this.yarnCanvas, this.yarnCtx],
    ] as const) {
      canvas.width = Math.floor(this.width * this.dpr);
      canvas.height = Math.floor(this.height * this.dpr);
      canvas.style.width = `${this.width}px`;
      canvas.style.height = `${this.height}px`;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
  }

  spawnBurst(x: number, y: number, color = '#f4be55', count = 16): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 35 + Math.random() * 95;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        color,
        size: 1.8 + Math.random() * 2.4,
      });
    }
  }

  step(dt: number): void {
    const clamped = Math.min(dt, 0.05);
    this.time += clamped;

    for (const m of this.motes) {
      m.x += (m.vx + Math.sin(this.time * 0.7 + m.phase) * 4) * clamped;
      m.y += m.vy * clamped;
      if (m.y < -12) {
        m.y = this.height + 12;
        m.x = Math.random() * this.width;
      }
      if (m.x < -12) m.x = this.width + 12;
      if (m.x > this.width + 12) m.x = -12;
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
      s.vx *= 0.94;
      s.vy = s.vy * 0.94 + 45 * clamped;
    }
  }

  /** Compute midpoint along the quadratic curve of a link (used to position clickable badges) */
  computeLinkCurve(
    from: Point,
    to: Point,
    kind: 'foreshadowing' | 'flashback',
    indexOffset: number,
  ): { cp: Point; mid: Point } {
    const mx = (from.x + to.x) * 0.5;
    const my = (from.y + to.y) * 0.5;
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const sway = Math.sin(this.time * 1.9 + indexOffset * 1.3) * 1.8;

    let cpx = mx;
    let cpy = my;
    if (kind === 'foreshadowing') {
      // Sweep cleanly upward above the Top Rail cards so yarn & badge never obscure card text
      const lift = Math.min(54, Math.max(34, dist * 0.055)) + (indexOffset % 2) * 16;
      cpy = Math.min(from.y, to.y) - lift + sway;
    } else {
      // Natural yarn gravity sag across the open middle channel
      const sag = Math.min(48, Math.max(20, dist * 0.08));
      cpy = my + sag + sway;
    }

    const mid = {
      x: 0.25 * from.x + 0.5 * cpx + 0.25 * to.x,
      y: 0.25 * from.y + 0.5 * cpy + 0.25 * to.y,
    };
    return { cp: { x: cpx, y: cpy }, mid };
  }

  render(rc: BoardRenderContext): void {
    this.renderBackdrop(rc);
    this.renderYarnOverlay(rc);
  }

  private renderBackdrop(rc: BoardRenderContext): void {
    const ctx = this.bgCtx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Corkboard backdrop (cover-fitted)
    if (this.bgLoaded) {
      const imgAspect = this.bgImg.width / this.bgImg.height;
      const viewAspect = this.width / this.height;
      let dw = this.width;
      let dh = this.height;
      let dx = 0;
      let dy = 0;
      if (viewAspect > imgAspect) {
        dh = this.width / imgAspect;
        dy = (this.height - dh) * 0.5;
      } else {
        dw = this.height * imgAspect;
        dx = (this.width - dw) * 0.5;
      }
      ctx.drawImage(this.bgImg, dx, dy, dw, dh);
    } else {
      ctx.fillStyle = '#241811';
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // 2. Warm desk-lamp atmospheric breathing spotlight + moody dark edges
    const lampPulse = 0.96 + Math.sin(this.time * 0.9) * 0.04;
    const lampGrad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.14,
      20,
      this.width * 0.5,
      this.height * 0.48,
      Math.max(this.width, this.height) * 0.72,
    );
    lampGrad.addColorStop(0, `rgba(255, 204, 118, ${0.12 * lampPulse})`);
    lampGrad.addColorStop(0.45, 'rgba(30, 18, 11, 0.22)');
    lampGrad.addColorStop(1, 'rgba(9, 5, 3, 0.76)');
    ctx.fillStyle = lampGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // 3. Dust motes drifting in the warm desk lamp beam
    for (const m of this.motes) {
      const twinkle = 0.65 + 0.35 * Math.sin(this.time * 2.1 + m.phase);
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 219, 153, ${m.alpha * twinkle})`;
      ctx.fill();
    }

    // 4. Magnifying Glass Pacing Tension Waveform in the middle channel
    if (rc.magnifyingGlassActive && rc.narrativeCenters.length > 1) {
      this.drawTensionWaveform(rc);
    }
  }

  private renderYarnOverlay(rc: BoardRenderContext): void {
    const ctx = this.yarnCtx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Draw pinned yarn strings right over the pin heads
    rc.links.forEach((link, idx) => {
      const from = rc.pinAnchors.get(link.fromId);
      const to = rc.pinAnchors.get(link.toId);
      if (!from || !to) return;

      const { cp } = this.computeLinkCurve(from, to, link.kind, idx);
      const isHovered = rc.hoveredLinkId === link.id;
      this.drawYarn(ctx, from, cp, to, link, isHovered);
    });

    // 2. Active dragging / linking preview yarn
    if (rc.activeSourceId) {
      const from = rc.pinAnchors.get(rc.activeSourceId);
      if (from) {
        const to = rc.pointer;
        const cp = {
          x: (from.x + to.x) * 0.5,
          y: (from.y + to.y) * 0.5 + 24,
        };
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.quadraticCurveTo(cp.x, cp.y, to.x, to.y);
        ctx.strokeStyle = 'rgba(247, 198, 92, 0.92)';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -this.time * 28;
        ctx.shadowColor = 'rgba(247, 198, 92, 0.6)';
        ctx.shadowBlur = 10;
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(to.x, to.y, 7, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(247, 198, 92, 0.85)';
        ctx.fill();
        ctx.restore();
      }
    }

    // 3. Sparks
    for (const s of this.sparks) {
      const alpha = 1 - s.life / s.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * alpha, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4. Magnifying glass cursor lens aura when active
    if (rc.magnifyingGlassActive && rc.pointerInside) {
      this.drawMagnifyingLens(ctx, rc.pointer);
    }
  }

  private drawYarn(
    ctx: CanvasRenderingContext2D,
    from: Point,
    cp: Point,
    to: Point,
    link: PlayerLink,
    isHovered: boolean,
  ): void {
    ctx.save();

    // Soft drop shadow
    ctx.beginPath();
    ctx.moveTo(from.x, from.y + 4);
    ctx.quadraticCurveTo(cp.x, cp.y + 6, to.x, to.y + 4);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.lineWidth = isHovered ? 5.5 : 4.2;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Main yarn color by type & audit status
    let mainColor = link.kind === 'foreshadowing' ? '#f0b649' : '#d6453a';
    let glowColor =
      link.kind === 'foreshadowing' ? 'rgba(240, 182, 73, 0.48)' : 'rgba(214, 69, 58, 0.48)';

    if (link.status === 'verified') {
      mainColor = '#6be09a';
      glowColor = 'rgba(107, 224, 154, 0.65)';
    } else if (link.status === 'wrong_purpose') {
      mainColor = '#f59e42';
      glowColor = 'rgba(245, 158, 66, 0.65)';
    } else if (link.status === 'wrong_pair') {
      mainColor = '#f25757';
      glowColor = 'rgba(242, 87, 87, 0.65)';
    }

    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(cp.x, cp.y, to.x, to.y);
    ctx.strokeStyle = mainColor;
    ctx.lineWidth = isHovered ? 4.4 : 3.2;
    ctx.lineCap = 'round';
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = isHovered || link.status === 'verified' ? 14 : 6;
    if (link.status === 'wrong_pair' || link.status === 'wrong_purpose') {
      ctx.setLineDash([9, 5]);
    }
    ctx.stroke();

    // Subtle twisted yarn fiber highlight
    ctx.setLineDash([3, 7]);
    ctx.strokeStyle = 'rgba(255, 244, 218, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.shadowBlur = 0;
    ctx.stroke();

    // Pin wrap knots at both ends
    for (const pt of [from, to]) {
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = mainColor;
      ctx.fill();
      ctx.strokeStyle = '#1d120c';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawTensionWaveform(rc: BoardRenderContext): void {
    const ctx = this.bgCtx;
    const pts = rc.narrativeCenters;
    if (pts.length < 2) return;

    const topY = rc.midChannelTop + 8;
    const botY = rc.midChannelBottom - 8;
    const bandH = Math.max(26, botY - topY);

    ctx.save();
    const leftX = pts[0].x - 36;
    const rightX = pts[pts.length - 1].x + 36;
    ctx.fillStyle = 'rgba(18, 12, 8, 0.7)';
    ctx.strokeStyle = 'rgba(240, 182, 73, 0.34)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(leftX, topY - 4, rightX - leftX, bandH + 8, 10);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 10px "SpaceMono", monospace';
    ctx.fillStyle = 'rgba(244, 198, 106, 0.85)';
    ctx.fillText('PACING TENSION AUDIT', leftX + 12, topY + 11);

    const wavePts = pts.map((p) => ({
      ...p,
      wy: botY - (p.tension / 100) * (bandH - 14),
    }));

    const grad = ctx.createLinearGradient(0, topY, 0, botY);
    grad.addColorStop(0, 'rgba(240, 168, 56, 0.34)');
    grad.addColorStop(1, 'rgba(240, 168, 56, 0.02)');

    ctx.beginPath();
    ctx.moveTo(wavePts[0].x, botY);
    for (let i = 0; i < wavePts.length; i++) {
      const curr = wavePts[i];
      if (i === 0) {
        ctx.lineTo(curr.x, curr.wy);
      } else {
        const prev = wavePts[i - 1];
        const cx = (prev.x + curr.x) * 0.5;
        ctx.bezierCurveTo(cx, prev.wy, cx, curr.wy, curr.x, curr.wy);
      }
    }
    ctx.lineTo(wavePts[wavePts.length - 1].x, botY);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    for (let i = 0; i < wavePts.length; i++) {
      const curr = wavePts[i];
      if (i === 0) {
        ctx.moveTo(curr.x, curr.wy);
      } else {
        const prev = wavePts[i - 1];
        const cx = (prev.x + curr.x) * 0.5;
        ctx.bezierCurveTo(cx, prev.wy, cx, curr.wy, curr.x, curr.wy);
      }
    }
    ctx.strokeStyle = '#f6c358';
    ctx.lineWidth = 2.4;
    ctx.shadowColor = 'rgba(246, 195, 88, 0.7)';
    ctx.shadowBlur = 8;
    ctx.stroke();

    ctx.shadowBlur = 0;
    for (const p of wavePts) {
      ctx.beginPath();
      ctx.arc(p.x, p.wy, p.isClimaxPeak ? 5.5 : 4, 0, Math.PI * 2);
      ctx.fillStyle = p.isFlashback ? '#e85a4f' : p.isClimaxPeak ? '#ffe082' : '#f4be55';
      ctx.fill();
      ctx.strokeStyle = '#1b110b';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = '700 10px "SpaceMono", monospace';
      ctx.fillStyle = '#fae8c8';
      ctx.textAlign = 'center';
      ctx.fillText(`${p.tension}%`, p.x, p.wy - 8);
    }

    ctx.restore();
  }

  private drawMagnifyingLens(ctx: CanvasRenderingContext2D, pointer: Point): void {
    ctx.save();
    const radius = 56;
    const grad = ctx.createRadialGradient(pointer.x, pointer.y, 6, pointer.x, pointer.y, radius);
    grad.addColorStop(0, 'rgba(255, 224, 146, 0.14)');
    grad.addColorStop(0.75, 'rgba(244, 184, 72, 0.06)');
    grad.addColorStop(1, 'rgba(244, 184, 72, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(246, 197, 94, 0.52)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    if (this.glassLoaded) {
      ctx.globalAlpha = 0.25;
      ctx.drawImage(this.glassImg, pointer.x - 30, pointer.y - 30, 74, 74);
    }
    ctx.restore();
  }
}
