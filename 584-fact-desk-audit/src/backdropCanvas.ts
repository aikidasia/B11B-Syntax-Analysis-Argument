/**
 * Subtle animated editorial desk backdrop canvas rendered behind the title screen.
 * Blends the illustrated newsroom desk artwork with crisp animated print gridlines,
 * registration marks, and a gently scrolling data ticker curve.
 */
export class BackdropCanvas {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly img: HTMLImageElement;
  private imgLoaded = false;
  private elapsed = 0;
  private width = 0;
  private height = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context for backdrop canvas');
    }
    this.ctx = ctx;

    this.img = new Image();
    this.img.onload = () => {
      this.imgLoaded = true;
      this.render();
    };
    this.img.src = 'assets/editorial_desk_bg.jpg';
    this.resize();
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
    this.elapsed += dt;
    this.render();
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    if (w <= 0 || h <= 0) return;

    // Warm newsprint base
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(0, 0, w, h);

    // Draw cover-fitted editorial desk art softly blended into paper
    if (this.imgLoaded && this.img.naturalWidth > 0) {
      const imgAspect = this.img.naturalWidth / this.img.naturalHeight;
      const viewAspect = w / h;
      let drawW = w;
      let drawH = h;
      let ox = 0;
      let oy = 0;
      if (viewAspect > imgAspect) {
        drawH = w / imgAspect;
        oy = (h - drawH) * 0.5;
      } else {
        drawW = h * imgAspect;
        ox = (w - drawW) * 0.5;
      }
      ctx.save();
      ctx.globalAlpha = 0.52;
      ctx.drawImage(this.img, ox, oy, drawW, drawH);
      ctx.restore();
    }

    // Soft editorial cream vignette so title typography has effortless contrast
    const grad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.5,
      Math.min(w, h) * 0.14,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.72
    );
    grad.addColorStop(0, 'rgba(248, 244, 236, 0.88)');
    grad.addColorStop(0.62, 'rgba(245, 240, 230, 0.72)');
    grad.addColorStop(1, 'rgba(229, 221, 206, 0.55)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle editorial drafting gridlines
    ctx.save();
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.055)';
    ctx.lineWidth = 1;
    const step = 48;
    const shiftX = (this.elapsed * 6) % step;
    for (let x = -step + shiftX; x < w + step; x += step) {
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

    // Animated editorial sparkline along bottom margin
    const baseY = h * 0.84;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 12) {
      const wave =
        Math.sin(x * 0.012 + this.elapsed * 0.9) * 16 +
        Math.cos(x * 0.029 - this.elapsed * 0.55) * 9;
      const y = baseY + wave;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(29, 107, 109, 0.18)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Secondary coral comparison trendline
    ctx.beginPath();
    ctx.setLineDash([6, 6]);
    for (let x = 0; x <= w; x += 14) {
      const wave =
        Math.cos(x * 0.011 - this.elapsed * 0.65) * 14 +
        Math.sin(x * 0.023 + this.elapsed * 0.4) * 7;
      const y = baseY - 22 + wave;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(209, 73, 59, 0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);

    // Print registration crop marks in corners
    const m = 20;
    const len = 14;
    ctx.strokeStyle = 'rgba(26, 26, 26, 0.25)';
    ctx.lineWidth = 1.25;
    const corners: Array<[number, number, number, number]> = [
      [m, m, 1, 1],
      [w - m, m, -1, 1],
      [m, h - m, 1, -1],
      [w - m, h - m, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * len);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * len, cy);
      ctx.stroke();
    }
    ctx.restore();
  }
}
