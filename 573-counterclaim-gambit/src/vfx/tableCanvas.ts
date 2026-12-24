interface AmberShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  vAngle: number;
  alpha: number;
  life: number;
  maxLife: number;
  sides: number;
  hue: string;
}

interface DataParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  glyph: string;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

interface RebuttalBeam {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  progress: number;
  duration: number;
  onImpact?: () => void;
  impactFired: boolean;
}

interface FloatingCallout {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  isBlue: boolean;
}

const DATA_GLYPHS = ['01', '90%', '+18', 'DATA', 'QED', '§', '◆', '▲'];

export class TableCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private vfxCanvas: HTMLCanvasElement;
  private vfxCtx: CanvasRenderingContext2D;
  private bgImage: HTMLImageElement;
  private bgReady = false;

  private width = window.innerWidth;
  private height = window.innerHeight;
  private dpr = Math.min(window.devicePixelRatio || 1, 2);
  private elapsed = 0;

  private credibility = 50;
  private shakeTime = 0;
  private shakeIntensity = 0;
  private flashAlpha = 0;
  private flashColor = '#38BDF8';

  private shards: AmberShard[] = [];
  private dataParticles: DataParticle[] = [];
  private rings: ShockwaveRing[] = [];
  private beams: RebuttalBeam[] = [];
  private callouts: FloatingCallout[] = [];
  private motes: AmbientMote[] = [];

  private handleResizeBound: () => void;

  constructor(canvas: HTMLCanvasElement, vfxCanvas?: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;

    this.vfxCanvas = vfxCanvas ?? canvas;
    const vfxContext = this.vfxCanvas.getContext('2d');
    if (!vfxContext) {
      throw new Error('Could not initialize 2D VFX canvas context');
    }
    this.vfxCtx = vfxContext;

    this.bgImage = new Image();
    this.bgImage.onload = () => {
      this.bgReady = true;
    };
    this.bgImage.src = 'assets/backgrounds/treaty_table.png';

    this.handleResizeBound = () => this.resize();
    window.addEventListener('resize', this.handleResizeBound);
    this.resize();
    this.initAmbientMotes();
  }

  private initAmbientMotes(): void {
    this.motes = [];
    for (let i = 0; i < 34; i++) {
      this.motes.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * 14,
        vy: -4 - Math.random() * 10,
        radius: 1.2 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
        isBlue: i % 2 === 0,
      });
    }
  }

  resize(): void {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.max(1, Math.floor(this.width * this.dpr));
    const ph = Math.max(1, Math.floor(this.height * this.dpr));
    this.canvas.width = pw;
    this.canvas.height = ph;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (this.vfxCanvas !== this.canvas) {
      this.vfxCanvas.width = pw;
      this.vfxCanvas.height = ph;
      this.vfxCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
  }

  setCredibility(value: number): void {
    this.credibility = Math.max(0, Math.min(100, value));
  }

  launchRebuttalAndShatter(
    fromX: number,
    fromY: number,
    targetRect: DOMRect,
    calloutText: string,
    onImpact?: () => void
  ): void {
    const endX = targetRect.left + targetRect.width * 0.5;
    const endY = targetRect.top + targetRect.height * 0.5;

    this.beams.push({
      startX: fromX,
      startY: fromY,
      endX,
      endY,
      progress: 0,
      duration: 0.24,
      impactFired: false,
      onImpact: () => {
        this.spawnAmberShatter(targetRect, calloutText);
        onImpact?.();
      },
    });
  }

  spawnAmberShatter(rect: DOMRect, calloutText: string): void {
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;

    this.shakeTime = 0.34;
    this.shakeIntensity = 9;
    this.flashAlpha = 0.28;
    this.flashColor = '#38BDF8';

    // Dual expanding shockwave rings
    this.rings.push(
      {
        x: cx,
        y: cy,
        radius: 18,
        maxRadius: Math.max(rect.width * 0.72, 260),
        alpha: 0.92,
        color: '#38BDF8',
        lineWidth: 5,
      },
      {
        x: cx,
        y: cy,
        radius: 8,
        maxRadius: Math.max(rect.width * 0.56, 200),
        alpha: 0.85,
        color: '#FBBF24',
        lineWidth: 3.5,
      }
    );

    // 36 faceted amber card shards bursting from the card bounds
    const amberPalette = ['#FBBF24', '#F59E0B', '#D97706', '#FDE68A', '#B45309'];
    for (let i = 0; i < 36; i++) {
      const sx = rect.left + Math.random() * rect.width;
      const sy = rect.top + Math.random() * rect.height;
      const dx = sx - cx;
      const dy = sy - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const speed = 130 + Math.random() * 340;
      this.shards.push({
        x: sx,
        y: sy,
        vx: (dx / dist) * speed + (Math.random() - 0.5) * 140,
        vy: (dy / dist) * speed - 40 + (Math.random() - 0.5) * 140,
        size: 8 + Math.random() * 16,
        angle: Math.random() * Math.PI * 2,
        vAngle: (Math.random() - 0.5) * 11,
        alpha: 1,
        life: 0,
        maxLife: 0.85 + Math.random() * 0.65,
        sides: 3 + (i % 3),
        hue: amberPalette[i % amberPalette.length],
      });
    }

    // 72 glowing blue/cyan/gold data particles forming a luminous burst
    const dataPalette = ['#38BDF8', '#60A5FA', '#BAE6FD', '#FBBF24', '#FFFFFF'];
    for (let i = 0; i < 72; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 310;
      this.dataParticles.push({
        x: cx + (Math.random() - 0.5) * rect.width * 0.7,
        y: cy + (Math.random() - 0.5) * rect.height * 0.65,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        radius: 2.2 + Math.random() * 3.8,
        alpha: 1,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.9,
        color: dataPalette[i % dataPalette.length],
        glyph: i % 5 === 0 ? DATA_GLYPHS[i % DATA_GLYPHS.length] : '',
      });
    }

    this.callouts.push({
      x: cx,
      y: cy - 8,
      vy: -44,
      text: calloutText,
      color: '#BAE6FD',
      life: 0,
      maxLife: 1.35,
    });
  }

  triggerPenaltyPulse(x: number, y: number, label: string): void {
    this.shakeTime = 0.22;
    this.shakeIntensity = 6;
    this.flashAlpha = 0.16;
    this.flashColor = '#EF4444';

    this.rings.push({
      x,
      y,
      radius: 14,
      maxRadius: 140,
      alpha: 0.78,
      color: '#F87171',
      lineWidth: 3,
    });

    this.callouts.push({
      x,
      y: y - 10,
      vy: -38,
      text: label,
      color: '#FCA5A5',
      life: 0,
      maxLife: 1.0,
    });
  }

  triggerConcessionSpark(x: number, y: number): void {
    this.rings.push({
      x,
      y,
      radius: 12,
      maxRadius: 125,
      alpha: 0.75,
      color: '#38BDF8',
      lineWidth: 3,
    });

    for (let i = 0; i < 18; i++) {
      const a = (Math.PI * 2 * i) / 18;
      const spd = 75 + Math.random() * 90;
      this.dataParticles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: 2 + Math.random() * 2.5,
        alpha: 1,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
        color: i % 2 === 0 ? '#38BDF8' : '#BAE6FD',
        glyph: '',
      });
    }
  }

  update(dt: number): void {
    this.elapsed += dt;

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 0.85);
    }

    // Update ambient hall motes
    for (const m of this.motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < -12) {
        m.y = this.height + 12;
        m.x = Math.random() * this.width;
      }
      if (m.x < -12) m.x = this.width + 12;
      if (m.x > this.width + 12) m.x = -12;
    }

    // Update rebuttal beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.progress += dt / b.duration;
      if (b.progress >= 1 && !b.impactFired) {
        b.impactFired = true;
        b.onImpact?.();
      }
      if (b.progress >= 1.25) {
        this.beams.splice(i, 1);
      }
    }

    // Update amber shards
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= Math.pow(0.24, dt);
      s.vy = s.vy * Math.pow(0.28, dt) + 120 * dt;
      s.angle += s.vAngle * dt;
      s.alpha = Math.max(0, 1 - s.life / s.maxLife);
      if (s.life >= s.maxLife) {
        this.shards.splice(i, 1);
      }
    }

    // Update glowing data particles
    for (let i = this.dataParticles.length - 1; i >= 0; i--) {
      const p = this.dataParticles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.32, dt);
      p.vy *= Math.pow(0.32, dt);
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);
      if (p.life >= p.maxLife) {
        this.dataParticles.splice(i, 1);
      }
    }

    // Update shockwave rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 7.5);
      r.alpha -= dt * 1.65;
      if (r.alpha <= 0.01) {
        this.rings.splice(i, 1);
      }
    }

    // Update floating callouts
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life += dt;
      c.y += c.vy * dt;
      c.vy *= Math.pow(0.5, dt);
      if (c.life >= c.maxLife) {
        this.callouts.splice(i, 1);
      }
    }
  }

  render(): void {
    const ctx = this.ctx;
    ctx.save();

    // Screen shake transform
    if (this.shakeTime > 0) {
      const mag = this.shakeIntensity * (this.shakeTime / 0.34);
      const sx = (Math.random() - 0.5) * mag * 2;
      const sy = (Math.random() - 0.5) * mag * 2;
      ctx.translate(sx, sy);
    }

    // 1. Treaty Table Background (aspect-fill cover)
    if (this.bgReady) {
      const imgAspect = this.bgImage.width / this.bgImage.height;
      const viewAspect = this.width / this.height;
      let drawW = this.width;
      let drawH = this.height;
      let drawX = 0;
      let drawY = 0;
      if (viewAspect > imgAspect) {
        drawW = this.width;
        drawH = this.width / imgAspect;
        drawY = (this.height - drawH) * 0.5;
      } else {
        drawH = this.height;
        drawW = this.height * imgAspect;
        drawX = (this.width - drawW) * 0.5;
      }
      ctx.drawImage(this.bgImage, drawX, drawY, drawW, drawH);
    } else {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // 2. Subtle diplomatic side auras (amber top, cobalt bottom) reflecting credibility balance
    const credNorm = (this.credibility - 50) / 50; // -1..+1
    const topAmberAlpha = 0.16 - credNorm * 0.07;
    const botBlueAlpha = 0.18 + credNorm * 0.08;

    const topGrad = ctx.createLinearGradient(0, 0, 0, this.height * 0.45);
    topGrad.addColorStop(0, `rgba(217, 119, 6, ${Math.max(0.04, topAmberAlpha)})`);
    topGrad.addColorStop(1, 'rgba(217, 119, 6, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, this.width, this.height * 0.45);

    const botGrad = ctx.createLinearGradient(0, this.height, 0, this.height * 0.55);
    botGrad.addColorStop(0, `rgba(37, 99, 235, ${Math.max(0.05, botBlueAlpha)})`);
    botGrad.addColorStop(1, 'rgba(37, 99, 235, 0)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, this.height * 0.55, this.width, this.height * 0.45);

    // 3. Soft overhead civic hall vignette
    const vig = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.5,
      Math.min(this.width, this.height) * 0.25,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.72
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(5, 9, 18, 0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);

    // 4. Ambient floating motes
    for (const m of this.motes) {
      const pulse = 0.3 + 0.3 * Math.sin(this.elapsed * 2.1 + m.phase);
      ctx.fillStyle = m.isBlue
        ? `rgba(56, 189, 248, ${pulse * 0.55})`
        : `rgba(251, 191, 36, ${pulse * 0.45})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Foreground VFX pass (above UI cards so shards & data particles burst over the card)
    const vctx = this.vfxCtx;
    if (this.vfxCanvas !== this.canvas) {
      vctx.clearRect(0, 0, this.width, this.height);
    }
    vctx.save();

    if (this.shakeTime > 0) {
      const mag = this.shakeIntensity * (this.shakeTime / 0.34);
      vctx.translate((Math.random() - 0.5) * mag * 1.4, (Math.random() - 0.5) * mag * 1.4);
    }

    // 5. Rebuttal launch beam
    for (const b of this.beams) {
      const t = Math.min(1, b.progress);
      const curX = b.startX + (b.endX - b.startX) * t;
      const curY = b.startY + (b.endY - b.startY) * t;
      const fade = b.progress > 1 ? Math.max(0, 1 - (b.progress - 1) / 0.25) : 1;

      vctx.save();
      vctx.globalAlpha = fade;
      vctx.strokeStyle = '#38BDF8';
      vctx.lineWidth = 6;
      vctx.shadowColor = '#38BDF8';
      vctx.shadowBlur = 18;
      vctx.beginPath();
      vctx.moveTo(b.startX, b.startY);
      vctx.lineTo(curX, curY);
      vctx.stroke();

      vctx.strokeStyle = '#FFFFFF';
      vctx.lineWidth = 2.5;
      vctx.beginPath();
      vctx.moveTo(b.startX, b.startY);
      vctx.lineTo(curX, curY);
      vctx.stroke();

      vctx.fillStyle = '#E0F2FE';
      vctx.beginPath();
      vctx.arc(curX, curY, 9, 0, Math.PI * 2);
      vctx.fill();
      vctx.restore();
    }

    // 6. Shockwave rings
    for (const r of this.rings) {
      vctx.save();
      vctx.globalAlpha = Math.max(0, r.alpha);
      vctx.strokeStyle = r.color;
      vctx.lineWidth = r.lineWidth;
      vctx.shadowColor = r.color;
      vctx.shadowBlur = 16;
      vctx.beginPath();
      vctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      vctx.stroke();
      vctx.restore();
    }

    // 7. Data particle constellation links
    if (this.dataParticles.length > 1) {
      vctx.save();
      vctx.lineWidth = 1;
      for (let i = 0; i < this.dataParticles.length; i += 2) {
        const a = this.dataParticles[i];
        for (let j = i + 1; j < Math.min(this.dataParticles.length, i + 8); j++) {
          const b = this.dataParticles[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 68) {
            vctx.strokeStyle = `rgba(56, 189, 248, ${Math.min(a.alpha, b.alpha) * (1 - d / 68) * 0.55})`;
            vctx.beginPath();
            vctx.moveTo(a.x, a.y);
            vctx.lineTo(b.x, b.y);
            vctx.stroke();
          }
        }
      }
      vctx.restore();
    }

    // 8. Faceted amber card shards
    for (const s of this.shards) {
      vctx.save();
      vctx.translate(s.x, s.y);
      vctx.rotate(s.angle);
      vctx.globalAlpha = s.alpha;
      vctx.fillStyle = s.hue;
      vctx.strokeStyle = '#FFFBEB';
      vctx.lineWidth = 1.2;
      vctx.shadowColor = '#F59E0B';
      vctx.shadowBlur = 10;
      vctx.beginPath();
      for (let k = 0; k < s.sides; k++) {
        const a = (Math.PI * 2 * k) / s.sides;
        const rad = s.size * (k % 2 === 0 ? 1 : 0.62);
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (k === 0) vctx.moveTo(px, py);
        else vctx.lineTo(px, py);
      }
      vctx.closePath();
      vctx.fill();
      vctx.stroke();
      vctx.restore();
    }

    // 9. Glowing data particles & micro-glyphs
    vctx.save();
    vctx.font = '700 11px SpaceMono, monospace';
    vctx.textAlign = 'center';
    vctx.textBaseline = 'middle';
    for (const p of this.dataParticles) {
      vctx.globalAlpha = p.alpha;
      vctx.fillStyle = p.color;
      vctx.shadowColor = p.color;
      vctx.shadowBlur = 12;
      if (p.glyph) {
        vctx.fillText(p.glyph, p.x, p.y);
      } else {
        vctx.beginPath();
        vctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        vctx.fill();
      }
    }
    vctx.restore();

    // 10. Impact flash
    if (this.flashAlpha > 0) {
      vctx.save();
      vctx.globalAlpha = this.flashAlpha;
      vctx.fillStyle = this.flashColor;
      vctx.fillRect(0, 0, this.width, this.height);
      vctx.restore();
    }

    // 11. Floating score / impact callouts
    vctx.save();
    vctx.font = '700 18px SpaceMono, monospace';
    vctx.textAlign = 'center';
    vctx.textBaseline = 'middle';
    for (const c of this.callouts) {
      const alpha = Math.max(0, 1 - Math.pow(c.life / c.maxLife, 1.8));
      vctx.globalAlpha = alpha;
      vctx.fillStyle = 'rgba(7, 11, 20, 0.85)';
      vctx.fillText(c.text, c.x + 2, c.y + 2);
      vctx.fillStyle = c.color;
      vctx.fillText(c.text, c.x, c.y);
    }
    vctx.restore();

    vctx.restore();
  }

  dispose(): void {
    window.removeEventListener('resize', this.handleResizeBound);
  }
}
