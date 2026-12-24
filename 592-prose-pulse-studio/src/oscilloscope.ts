import type { MatchAnalysis, PunctuationMark, SceneGenre, ScreenMode, WaveformData } from './types';
import { TOOL_BY_MARK } from './scenes';
import { WAVEFORM_SAMPLES } from './waveform';

interface LockSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

export interface ScopeMarkerHit {
  slotIndex: number;
  x: number;
  y: number;
  r: number;
}

export interface ScopeRenderInput {
  screen: ScreenMode;
  genre: SceneGenre;
  targetWave: WaveformData;
  playerWave: WaveformData;
  match: MatchAnalysis;
  marks: PunctuationMark[];
  selectedSlot: number;
  playhead: number; // -1 when idle, [0, 1] during audition
}

export class OscilloscopeRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImage: HTMLImageElement | null = null;
  private bgReady = false;

  private width = 1280;
  private height = 720;
  private dpr = 1;

  private displayedSamples = new Float32Array(WAVEFORM_SAMPLES);
  private displayedInitialized = false;

  private elapsed = 0;
  private lockFlash = 0; // 1 -> 0 shockwave glow on lock-in
  private mismatchPulse = 0; // 1 -> 0 brief coral flash on diverged edit
  private sparks: LockSpark[] = [];
  private markerHits: ScopeMarkerHit[] = [];

  private scopeTop = 80;
  private scopeBottom = 460;
  private scopeLeft = 36;
  private scopeRight = 1244;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;

    const img = new Image();
    img.src = 'assets/bg_soundstage.png';
    img.onload = () => {
      this.bgImage = img;
      this.bgReady = true;
    };
  }

  public resize(hudTopHeight: number, consoleBottomHeight: number): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(300, window.innerHeight);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const padX = Math.max(18, Math.min(48, this.width * 0.032));
    this.scopeLeft = padX;
    this.scopeRight = this.width - padX;
    this.scopeTop = Math.max(54, hudTopHeight + 10);
    this.scopeBottom = Math.max(this.scopeTop + 84, this.height - consoleBottomHeight - 10);
  }

  public snapDisplayedTo(samples: Float32Array): void {
    this.displayedSamples.set(samples);
    this.displayedInitialized = true;
  }

  public triggerLockCelebration(playerWave: WaveformData): void {
    this.lockFlash = 1.0;
    const sx = this.scopeLeft + 16;
    const sw = Math.max(60, this.scopeRight - this.scopeLeft - 32);
    const cy = (this.scopeTop + this.scopeBottom) * 0.5;
    const amp = (this.scopeBottom - this.scopeTop) * 0.34;

    const count = 42;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const idx = Math.min(playerWave.samples.length - 1, Math.floor(t * (playerWave.samples.length - 1)));
      const x = sx + t * sw;
      const y = cy - playerWave.samples[idx] * amp;
      const angle = (Math.random() - 0.5) * Math.PI * 2;
      const speed = 28 + Math.random() * 88;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
        size: 1.8 + Math.random() * 2.6,
      });
    }
  }

  public triggerMismatchPulse(): void {
    this.mismatchPulse = 1.0;
  }

  public hitTestMarker(clientX: number, clientY: number): number {
    for (const m of this.markerHits) {
      const dx = clientX - m.x;
      const dy = clientY - m.y;
      if (dx * dx + dy * dy <= (m.r + 8) * (m.r + 8)) {
        return m.slotIndex;
      }
    }
    return -1;
  }

  public update(dt: number, input: ScopeRenderInput): void {
    this.elapsed += dt;
    this.lockFlash = Math.max(0, this.lockFlash - dt * 1.45);
    this.mismatchPulse = Math.max(0, this.mismatchPulse - dt * 3.0);

    if (!this.displayedInitialized) {
      this.displayedSamples.set(input.playerWave.samples);
      this.displayedInitialized = true;
    } else {
      const rate = Math.min(1, dt * 16);
      const target = input.playerWave.samples;
      for (let i = 0; i < this.displayedSamples.length; i++) {
        this.displayedSamples[i] += (target[i] - this.displayedSamples[i]) * rate;
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      if (p.life >= p.maxLife) {
        this.sparks.splice(i, 1);
      }
    }
  }

  public render(input: ScopeRenderInput): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Dark soundstage studio backdrop
    this.drawBackdrop(ctx);

    if (input.screen === 'title') {
      this.drawTitleDemoOscilloscope(ctx);
      return;
    }

    // 2. Oscilloscope glass bezel & graticule
    const x0 = this.scopeLeft;
    const y0 = this.scopeTop;
    const w = Math.max(120, this.scopeRight - this.scopeLeft);
    const h = Math.max(100, this.scopeBottom - this.scopeTop);

    this.drawScopeFrame(ctx, x0, y0, w, h, input.match.isLocked);

    const padInnerX = 18;
    const sx = x0 + padInnerX;
    const sw = Math.max(60, w - padInnerX * 2);
    const cy = y0 + h * 0.5;
    const amp = h * 0.36;

    // 3. Divergence glow fill between player wave & target wave (when not locked)
    if (!input.match.isLocked) {
      this.drawDivergenceRibbon(ctx, sx, sw, cy, amp, input.targetWave.samples, this.displayedSamples);
    }

    // 4. Vertical beat markers aligned with punctuation slots
    this.drawSlotMarkers(ctx, sx, sw, y0, h, input);

    // 5. Director's Target Pacing Curve (glowing cyan-violet solid reference)
    this.drawTargetCurve(ctx, sx, sw, cy, amp, input.targetWave.samples, input.genre, input.match.isLocked);

    // 6. Player's Live Prose Curve (dashed amber/coral when diverged, solid neon green when locked)
    this.drawPlayerCurve(ctx, sx, sw, cy, amp, this.displayedSamples, input.match.isLocked);

    // 7. Audition Playhead sweep beam
    if (input.playhead >= 0 && input.playhead <= 1) {
      this.drawPlayhead(ctx, sx, sw, y0, h, cy, amp, input.playhead, this.displayedSamples, input.match.isLocked);
    }

    // 8. Lock-in shockwave scanline & sparks
    if (this.lockFlash > 0.01) {
      this.drawLockFlash(ctx, x0, y0, w, h);
    }
    this.drawSparks(ctx);
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#0B0F16';
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.bgReady && this.bgImage) {
      const iw = this.bgImage.naturalWidth || 2048;
      const ih = this.bgImage.naturalHeight || 1024;
      const scale = Math.max(this.width / iw, this.height / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (this.width - dw) * 0.5;
      const dy = (this.height - dh) * 0.5;

      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.drawImage(this.bgImage, dx, dy, dw, dh);
      ctx.restore();
    }

    // Subtle dark radial vignette to keep center oscilloscope super crisp
    const grad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.45,
      this.width * 0.1,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.72
    );
    grad.addColorStop(0, 'rgba(13, 19, 28, 0.35)');
    grad.addColorStop(1, 'rgba(7, 10, 15, 0.85)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  private drawTitleDemoOscilloscope(ctx: CanvasRenderingContext2D): void {
    const cy = this.height * 0.5;
    const amp = Math.min(130, this.height * 0.18);
    const t0 = this.elapsed;

    // Subtle full-screen grid
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 228, 255, 0.07)';
    ctx.lineWidth = 1;
    const step = 64;
    for (let x = step; x < this.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    for (let y = step; y < this.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }
    ctx.restore();

    // Flowing cyan target wave
    ctx.save();
    ctx.beginPath();
    for (let x = 0; x <= this.width; x += 6) {
      const u = x / this.width;
      const y = cy + Math.sin(u * Math.PI * 4.5 - t0 * 1.1) * amp * 0.65 + Math.sin(u * Math.PI * 2 + t0 * 0.5) * amp * 0.25;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(56, 228, 255, 0.5)';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#38E4FF';
    ctx.shadowBlur = 16;
    ctx.stroke();

    // Pulsing dashed amber wave gently converging toward neon green
    const lockCycle = (Math.sin(t0 * 0.55) + 1) * 0.5;
    const isDemoLock = lockCycle > 0.86;
    ctx.beginPath();
    for (let x = 0; x <= this.width; x += 6) {
      const u = x / this.width;
      const base = Math.sin(u * Math.PI * 4.5 - t0 * 1.1) * amp * 0.65 + Math.sin(u * Math.PI * 2 + t0 * 0.5) * amp * 0.25;
      const spike = Math.sin(u * Math.PI * 16 - t0 * 2.2) * amp * 0.28 * (1 - lockCycle);
      const y = cy + base + spike;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    if (isDemoLock) {
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(34, 255, 136, 0.85)';
      ctx.shadowColor = '#22FF88';
      ctx.shadowBlur = 18;
    } else {
      ctx.setLineDash([12, 8]);
      ctx.lineDashOffset = -t0 * 28;
      ctx.strokeStyle = 'rgba(255, 148, 77, 0.72)';
      ctx.shadowColor = '#FF7A59';
      ctx.shadowBlur = 12;
    }
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.restore();
  }

  private drawScopeFrame(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    isLocked: boolean
  ): void {
    ctx.save();

    // Dark glass screen fill
    ctx.fillStyle = 'rgba(10, 15, 24, 0.76)';
    this.roundRect(ctx, x, y, w, h, 14);
    ctx.fill();

    // Border glow
    if (isLocked) {
      ctx.strokeStyle = 'rgba(34, 255, 136, 0.65)';
      ctx.shadowColor = 'rgba(34, 255, 136, 0.4)';
      ctx.shadowBlur = 18;
    } else if (this.mismatchPulse > 0.05) {
      ctx.strokeStyle = `rgba(255, 107, 87, ${0.28 + this.mismatchPulse * 0.45})`;
      ctx.shadowColor = 'rgba(255, 107, 87, 0.35)';
      ctx.shadowBlur = 12;
    } else {
      ctx.strokeStyle = 'rgba(100, 145, 195, 0.28)';
      ctx.shadowBlur = 0;
    }
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, x, y, w, h, 14);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Clip interior for gridlines
    ctx.save();
    this.roundRect(ctx, x + 1, y + 1, w - 2, h - 2, 13);
    ctx.clip();

    // Subtle vertical graticule lines
    const cols = 12;
    ctx.strokeStyle = 'rgba(120, 160, 210, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 1; i < cols; i++) {
      const gx = x + (w * i) / cols;
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + h);
      ctx.stroke();
    }

    // Horizontal graticule lines
    const rows = 4;
    for (let j = 1; j < rows; j++) {
      const gy = y + (h * j) / rows;
      ctx.beginPath();
      ctx.strokeStyle = j === 2 ? 'rgba(120, 180, 230, 0.2)' : 'rgba(120, 160, 210, 0.08)';
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
    }

    // Subtle right-edge telemetry labels
    ctx.font = '10px SpaceMono, monospace';
    ctx.fillStyle = 'rgba(147, 164, 188, 0.45)';
    ctx.textAlign = 'right';
    ctx.fillText('PEAK +1.0', x + w - 12, y + 18);
    ctx.fillText('ZERO  0.0', x + w - 12, y + h * 0.5 - 5);
    ctx.fillText('TROUGH -1', x + w - 12, y + h - 8);

    ctx.restore();
    ctx.restore();
  }

  private drawDivergenceRibbon(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sw: number,
    cy: number,
    amp: number,
    target: Float32Array,
    player: Float32Array
  ): void {
    const n = Math.min(target.length, player.length);
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = sx + (i / (n - 1)) * sw;
      const y = cy - target[i] * amp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let i = n - 1; i >= 0; i--) {
      const x = sx + (i / (n - 1)) * sw;
      const y = cy - player[i] * amp;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = `rgba(255, 118, 82, ${0.09 + this.mismatchPulse * 0.08})`;
    ctx.fill();
    ctx.restore();
  }

  private drawSlotMarkers(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sw: number,
    y0: number,
    h: number,
    input: ScopeRenderInput
  ): void {
    this.markerHits = [];
    const positions = input.playerWave.slotPositions;

    ctx.save();
    for (let i = 0; i < positions.length; i++) {
      const mx = sx + positions[i] * sw;
      const isSelected = i === input.selectedSlot;
      const isSlotMatch = input.match.slotMatches[i];
      const mark = input.marks[i];
      const sym = TOOL_BY_MARK[mark]?.symbol ?? '?';

      // Vertical hairline
      ctx.beginPath();
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = input.match.isLocked
        ? 'rgba(34, 255, 136, 0.35)'
        : isSelected
          ? 'rgba(56, 228, 255, 0.55)'
          : isSlotMatch
            ? 'rgba(34, 255, 136, 0.22)'
            : 'rgba(255, 148, 77, 0.25)';
      ctx.lineWidth = isSelected ? 1.6 : 1;
      ctx.moveTo(mx, y0 + 28);
      ctx.lineTo(mx, y0 + h - 30);
      ctx.stroke();
      ctx.setLineDash([]);

      // Clickable marker badge near bottom of scope
      const by = y0 + h - 18;
      const r = 13;
      this.markerHits.push({ slotIndex: i, x: mx, y: by, r });

      ctx.beginPath();
      ctx.arc(mx, by, r, 0, Math.PI * 2);
      ctx.fillStyle = input.match.isLocked
        ? 'rgba(16, 48, 34, 0.92)'
        : isSelected
          ? 'rgba(18, 48, 66, 0.95)'
          : 'rgba(18, 24, 34, 0.9)';
      ctx.fill();

      ctx.lineWidth = isSelected ? 2 : 1.25;
      ctx.strokeStyle = input.match.isLocked || isSlotMatch
        ? '#22FF88'
        : isSelected
          ? '#38E4FF'
          : '#FF944D';
      ctx.stroke();

      ctx.font = '700 13px ChakraPetch, sans-serif';
      ctx.fillStyle = input.match.isLocked || isSlotMatch ? '#22FF88' : isSelected ? '#38E4FF' : '#FFB37B';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sym, mx, by + 0.5);
    }
    ctx.restore();
  }

  private drawTargetCurve(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sw: number,
    cy: number,
    amp: number,
    samples: Float32Array,
    genre: SceneGenre,
    isLocked: boolean
  ): void {
    const n = samples.length;
    ctx.save();
    const grad = ctx.createLinearGradient(sx, cy, sx + sw, cy);
    if (genre === 'memoir') {
      grad.addColorStop(0, isLocked ? 'rgba(34, 255, 136, 0.35)' : 'rgba(56, 228, 255, 0.9)');
      grad.addColorStop(1, isLocked ? 'rgba(56, 228, 255, 0.35)' : 'rgba(125, 170, 255, 0.9)');
    } else {
      grad.addColorStop(0, isLocked ? 'rgba(34, 255, 136, 0.35)' : 'rgba(56, 228, 255, 0.9)');
      grad.addColorStop(1, isLocked ? 'rgba(167, 139, 250, 0.35)' : 'rgba(167, 139, 250, 0.95)');
    }

    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = sx + (i / (n - 1)) * sw;
      const y = cy - samples[i] * amp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    ctx.strokeStyle = grad;
    ctx.lineWidth = isLocked ? 2 : 3.2;
    ctx.shadowColor = genre === 'memoir' ? '#38E4FF' : '#A78BFA';
    ctx.shadowBlur = isLocked ? 6 : 14;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  private drawPlayerCurve(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sw: number,
    cy: number,
    amp: number,
    samples: Float32Array,
    isLocked: boolean
  ): void {
    const n = samples.length;
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = sx + (i / (n - 1)) * sw;
      const y = cy - samples[i] * amp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (isLocked) {
      // Flawless match: solid neon green lock with luminous double glow!
      ctx.setLineDash([]);
      ctx.strokeStyle = '#22FF88';
      ctx.lineWidth = 4.2;
      ctx.shadowColor = '#22FF88';
      ctx.shadowBlur = 22;
      ctx.stroke();

      // Crisp inner white-green hot core
      ctx.strokeStyle = '#C8FFE0';
      ctx.lineWidth = 1.6;
      ctx.shadowBlur = 0;
      ctx.stroke();
    } else {
      // Diverged: dashed amber/coral waveform
      ctx.setLineDash([12, 8]);
      ctx.lineDashOffset = -this.elapsed * 32;
      ctx.strokeStyle = this.mismatchPulse > 0.15 ? '#FF6B57' : '#FF944D';
      ctx.lineWidth = 3.2;
      ctx.shadowColor = '#FF7A59';
      ctx.shadowBlur = 12;
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawPlayhead(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sw: number,
    y0: number,
    h: number,
    cy: number,
    amp: number,
    playhead: number,
    samples: Float32Array,
    isLocked: boolean
  ): void {
    const px = sx + playhead * sw;
    const idx = Math.min(samples.length - 1, Math.max(0, Math.round(playhead * (samples.length - 1))));
    const py = cy - samples[idx] * amp;

    ctx.save();
    // Trailing wake
    const wakeW = 48;
    const grad = ctx.createLinearGradient(px - wakeW, 0, px, 0);
    grad.addColorStop(0, 'rgba(56, 228, 255, 0)');
    grad.addColorStop(1, isLocked ? 'rgba(34, 255, 136, 0.22)' : 'rgba(56, 228, 255, 0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(Math.max(sx, px - wakeW), y0 + 2, Math.min(wakeW, px - sx), h - 4);

    // Beam line
    ctx.beginPath();
    ctx.moveTo(px, y0 + 4);
    ctx.lineTo(px, y0 + h - 4);
    ctx.strokeStyle = isLocked ? '#22FF88' : '#38E4FF';
    ctx.lineWidth = 2;
    ctx.shadowColor = isLocked ? '#22FF88' : '#38E4FF';
    ctx.shadowBlur = 12;
    ctx.stroke();

    // Glowing riding orb on waveform
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();
  }

  private drawLockFlash(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    ctx.save();
    ctx.globalAlpha = this.lockFlash * 0.28;
    ctx.fillStyle = '#22FF88';
    this.roundRect(ctx, x, y, w, h, 14);
    ctx.fill();

    // Sweeping horizontal lock-in bar
    const sweepX = x + (1 - this.lockFlash) * w;
    const grad = ctx.createLinearGradient(sweepX - 70, 0, sweepX + 10, 0);
    grad.addColorStop(0, 'rgba(34, 255, 136, 0)');
    grad.addColorStop(1, 'rgba(34, 255, 136, 0.85)');
    ctx.globalAlpha = this.lockFlash;
    ctx.fillStyle = grad;
    ctx.fillRect(Math.max(x, sweepX - 70), y, 80, h);
    ctx.restore();
  }

  private drawSparks(ctx: CanvasRenderingContext2D): void {
    if (this.sparks.length === 0) return;
    ctx.save();
    for (const p of this.sparks) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#22FF88';
      ctx.shadowColor = '#22FF88';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
