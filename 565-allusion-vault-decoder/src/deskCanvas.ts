export interface Point {
  x: number;
  y: number;
}

export interface RenderedLink {
  from: Point;
  to: Point;
  color: string;
  decoded: boolean;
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

export class DeskCanvas {
  private readonly bgCanvas: HTMLCanvasElement;
  private readonly fxCanvas: HTMLCanvasElement;
  private readonly bgCtx: CanvasRenderingContext2D;
  private readonly fxCtx: CanvasRenderingContext2D;
  private deskImg: HTMLImageElement | null = null;
  private deskReady = false;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private elapsed = 0;

  private readonly dust: DustMote[] = [];
  private readonly sparks: Spark[] = [];

  private links: RenderedLink[] = [];
  private dragLine: { from: Point; to: Point; color: string; hoveredTarget: Point | null } | null =
    null;
  private flashlightBeam: { target: Point; ttl: number; maxTtl: number } | null = null;

  constructor(bgCanvas: HTMLCanvasElement, fxCanvas: HTMLCanvasElement) {
    this.bgCanvas = bgCanvas;
    this.fxCanvas = fxCanvas;
    const bgCtx = bgCanvas.getContext('2d');
    const fxCtx = fxCanvas.getContext('2d');
    if (!bgCtx || !fxCtx) {
      throw new Error('2D canvas context unavailable');
    }
    this.bgCtx = bgCtx;
    this.fxCtx = fxCtx;

    this.initDust();
    this.loadDeskImage();
    this.resize();
  }

  private initDust(): void {
    this.dust.length = 0;
    for (let i = 0; i < 32; i++) {
      this.dust.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.008,
        vy: -0.003 - Math.random() * 0.007,
        r: 1.1 + Math.random() * 2.1,
        alpha: 0.14 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private loadDeskImage(): void {
    const img = new Image();
    img.onload = () => {
      this.deskImg = img;
      this.deskReady = true;
    };
    img.src = 'assets/backgrounds/desk_bg.png';
  }

  resize(): void {
    const rect = this.bgCanvas.parentElement?.getBoundingClientRect();
    this.width = Math.max(320, Math.floor(rect?.width || window.innerWidth));
    this.height = Math.max(240, Math.floor(rect?.height || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    for (const c of [this.bgCanvas, this.fxCanvas]) {
      c.width = Math.floor(this.width * this.dpr);
      c.height = Math.floor(this.height * this.dpr);
      c.style.width = `${this.width}px`;
      c.style.height = `${this.height}px`;
    }
  }

  setLinks(links: RenderedLink[]): void {
    this.links = links;
  }

  setDragLine(
    line: { from: Point; to: Point; color: string; hoveredTarget: Point | null } | null
  ): void {
    this.dragLine = line;
  }

  triggerFlashlightBeam(target: Point): void {
    this.flashlightBeam = { target, ttl: 2.6, maxTtl: 2.6 };
    this.spawnBurst(target, '#ffd86b', 18);
  }

  spawnBurst(origin: Point, color: string, count = 20): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 55 + Math.random() * 175;
      this.sparks.push({
        x: origin.x,
        y: origin.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.42 + Math.random() * 0.36,
        maxLife: 0.78,
        color,
        size: 2.2 + Math.random() * 3.4,
      });
    }
  }

  update(dt: number): void {
    const clampedDt = Math.min(Math.max(dt, 0), 0.1);
    this.elapsed += clampedDt;

    for (const m of this.dust) {
      m.x += m.vx * clampedDt;
      m.y += m.vy * clampedDt;
      if (m.y < -0.05) {
        m.y = 1.05;
        m.x = Math.random();
      }
      if (m.x < -0.05) m.x = 1.05;
      if (m.x > 1.05) m.x = -0.05;
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= clampedDt;
      if (s.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * clampedDt;
      s.y += s.vy * clampedDt;
      s.vx *= 0.94;
      s.vy *= 0.94;
      s.vy += 90 * clampedDt;
    }

    if (this.flashlightBeam) {
      this.flashlightBeam.ttl -= clampedDt;
      if (this.flashlightBeam.ttl <= 0) {
        this.flashlightBeam = null;
      }
    }
  }

  render(): void {
    this.renderBackground();
    this.renderFx();
  }

  private renderBackground(): void {
    const ctx = this.bgCtx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, this.width, this.height);

    if (this.deskReady && this.deskImg) {
      // Cover fit preserving aspect ratio
      const imgW = this.deskImg.naturalWidth || 2048;
      const imgH = this.deskImg.naturalHeight || 1024;
      const scale = Math.max(this.width / imgW, this.height / imgH);
      const drawW = imgW * scale;
      const drawH = imgH * scale;
      const dx = (this.width - drawW) * 0.5;
      const dy = (this.height - drawH) * 0.5;
      ctx.drawImage(this.deskImg, dx, dy, drawW, drawH);
    } else {
      const grad = ctx.createLinearGradient(0, 0, this.width, this.height);
      grad.addColorStop(0, '#462818');
      grad.addColorStop(0.5, '#2b1910');
      grad.addColorStop(1, '#1d100a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // Subtle warm breathing desk-lamp glow from top-left
    const pulse = 0.08 + 0.025 * Math.sin(this.elapsed * 1.4);
    const lampGrad = ctx.createRadialGradient(
      this.width * 0.14,
      this.height * 0.1,
      20,
      this.width * 0.25,
      this.height * 0.28,
      Math.max(this.width, this.height) * 0.72
    );
    lampGrad.addColorStop(0, `rgba(255, 214, 130, ${pulse + 0.1})`);
    lampGrad.addColorStop(0.5, `rgba(255, 185, 95, ${pulse * 0.45})`);
    lampGrad.addColorStop(1, 'rgba(10, 7, 5, 0.34)');
    ctx.fillStyle = lampGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle floating golden library dust motes
    for (const m of this.dust) {
      const twinkle = 0.55 + 0.45 * Math.sin(this.elapsed * 2.1 + m.phase);
      ctx.beginPath();
      ctx.fillStyle = `rgba(255, 224, 155, ${(m.alpha * twinkle).toFixed(3)})`;
      ctx.arc(m.x * this.width, m.y * this.height, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private renderFx(): void {
    const ctx = this.fxCtx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, this.width, this.height);

    // Vault Flashlight spotlight cone
    if (this.flashlightBeam) {
      const { target, ttl, maxTtl } = this.flashlightBeam;
      const ratio = Math.min(1, ttl / 0.5) * Math.min(1, (maxTtl - ttl) / 0.18 + 0.15);
      const beamGrad = ctx.createRadialGradient(target.x, target.y, 12, target.x, target.y, 165);
      beamGrad.addColorStop(0, `rgba(255, 232, 135, ${(0.42 * ratio).toFixed(3)})`);
      beamGrad.addColorStop(0.55, `rgba(255, 198, 72, ${(0.18 * ratio).toFixed(3)})`);
      beamGrad.addColorStop(1, 'rgba(255, 198, 72, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.arc(target.x, target.y, 165, 0, Math.PI * 2);
      ctx.fill();

      // Rotating dashed focus ring
      ctx.save();
      ctx.translate(target.x, target.y);
      ctx.rotate(this.elapsed * 1.1);
      ctx.strokeStyle = `rgba(255, 224, 115, ${(0.8 * ratio).toFixed(3)})`;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, 62 + Math.sin(this.elapsed * 6) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Completed / active neon link lines
    for (let i = 0; i < this.links.length; i++) {
      const link = this.links[i];
      this.drawNeonCord(link.from, link.to, link.color, link.decoded ? 1.0 : 0.85, i * 0.37);
    }

    // Live dragging wire
    if (this.dragLine) {
      const { from, to, color, hoveredTarget } = this.dragLine;
      const end = hoveredTarget ?? to;
      this.drawNeonCord(from, end, color, 1.0, 0);

      if (hoveredTarget) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 16;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(
          hoveredTarget.x,
          hoveredTarget.y,
          16 + Math.sin(this.elapsed * 9) * 3,
          0,
          Math.PI * 2
        );
        ctx.stroke();
        ctx.restore();
      }
    }

    // Sparks
    for (const s of this.sparks) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * alpha + 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawNeonCord(
    from: Point,
    to: Point,
    color: string,
    intensity: number,
    phaseOffset: number
  ): void {
    const ctx = this.fxCtx;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy);
    const sag = Math.min(72, Math.max(20, dist * 0.16));
    const cx1 = from.x + dx * 0.32;
    const cy1 = from.y + dy * 0.15 - sag * 0.4;
    const cx2 = from.x + dx * 0.68;
    const cy2 = to.y - dy * 0.15 + sag * 0.45;

    ctx.save();
    ctx.lineCap = 'round';

    // Outer neon aura
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.28 * intensity;
    ctx.lineWidth = 11;
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.bezierCurveTo(cx1, cy1, cx2, cy2, to.x, to.y);
    ctx.stroke();

    // Crisp luminous core
    ctx.globalAlpha = 0.95 * intensity;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.2;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.bezierCurveTo(cx1, cy1, cx2, cy2, to.x, to.y);
    ctx.stroke();

    // Bright white inner filament
    ctx.globalAlpha = 0.72 * intensity;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.25;
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.bezierCurveTo(cx1, cy1, cx2, cy2, to.x, to.y);
    ctx.stroke();

    // Traveling energy pulse along the bezier curve
    const t = (this.elapsed * 0.65 + phaseOffset) % 1;
    const pt = this.cubicPoint(from, { x: cx1, y: cy1 }, { x: cx2, y: cy2 }, to, t);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Anchor brass/neon pins at both ends
    for (const end of [from, to]) {
      ctx.fillStyle = '#1b140f';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(end.x, end.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff5d6';
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(end.x, end.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private cubicPoint(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
    const u = 1 - t;
    const tt = t * t;
    const uu = u * u;
    const uuu = uu * u;
    const ttt = tt * t;
    return {
      x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
      y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
    };
  }
}
