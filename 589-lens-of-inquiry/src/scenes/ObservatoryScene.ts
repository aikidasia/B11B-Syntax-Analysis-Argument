import Phaser from 'phaser';
import type { OpticalState } from '../types';

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

interface LockPulse {
  radius: number;
  alpha: number;
  color: number;
}

export class ObservatoryScene extends Phaser.Scene {
  private bg!: Phaser.GameObjects.Image;
  private vignette!: Phaser.GameObjects.Graphics;
  private telescopeRing!: Phaser.GameObjects.Image;
  private opticsGfx!: Phaser.GameObjects.Graphics;
  private glitchGfx!: Phaser.GameObjects.Graphics;
  private dustGfx!: Phaser.GameObjects.Graphics;

  private dustMotes: DustMote[] = [];
  private lockPulses: LockPulse[] = [];

  private simTime = 0;
  private opticalState: OpticalState = 'too_broad';
  private focusProgress = 0.18;
  private targetFocusProgress = 0.18;
  private glitchTimer = 0;
  private lockFlashTimer = 0;
  private ringAngle = 0;

  private lensCenterX = 360;
  private lensCenterY = 340;
  private lensRadius = 155;
  private isPlaying = false;

  private onReadyCallback?: () => void;

  constructor() {
    super({ key: 'ObservatoryScene' });
  }

  setOnReady(cb: () => void): void {
    this.onReadyCallback = cb;
  }

  preload(): void {
    if (!this.textures.exists('observatory_bg')) {
      this.load.image('observatory_bg', 'assets/backgrounds/observatory_bg.png');
    }
    if (!this.textures.exists('telescope_ring')) {
      this.load.image('telescope_ring', 'assets/sprites/telescope_ring.png');
    }
  }

  create(): void {
    this.simTime = 0;
    this.glitchTimer = 0;
    this.lockFlashTimer = 0;
    this.lockPulses = [];

    this.bg = this.add.image(0, 0, 'observatory_bg').setOrigin(0.5, 0.5).setDepth(0);
    this.vignette = this.add.graphics().setDepth(1);

    this.dustGfx = this.add.graphics().setDepth(2);
    this.initDustMotes();

    this.telescopeRing = this.add.image(0, 0, 'telescope_ring').setOrigin(0.5, 0.5).setDepth(4);
    this.opticsGfx = this.add.graphics().setDepth(5);
    this.glitchGfx = this.add.graphics().setDepth(6);

    this.layoutScene(this.scale.width, this.scale.height);

    const handleResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', handleResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', handleResize);
    });

    this.onReadyCallback?.();
  }

  private initDustMotes(): void {
    this.dustMotes = [];
    const w = Math.max(320, this.scale.width);
    const h = Math.max(240, this.scale.height);
    for (let i = 0; i < 36; i++) {
      this.dustMotes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 10,
        vy: -4 - Math.random() * 10,
        r: 1.1 + Math.random() * 2.1,
        alpha: 0.16 + Math.random() * 0.34,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  setPlayingLayout(playing: boolean): void {
    this.isPlaying = playing;
    this.layoutScene(this.scale.width, this.scale.height);
  }

  setOpticalTelemetry(state: OpticalState, focusPercent: number): void {
    this.opticalState = state;
    this.targetFocusProgress = Phaser.Math.Clamp(focusPercent / 100, 0.1, 1);
  }

  triggerGlitchFuzz(): void {
    this.glitchTimer = 0.44;
  }

  triggerLockInBurst(): void {
    this.lockFlashTimer = 0.85;
    this.lockPulses.push(
      { radius: this.lensRadius * 0.45, alpha: 0.95, color: 0x5ee0a0 },
      { radius: this.lensRadius * 0.3, alpha: 0.85, color: 0xf2cf82 },
    );
  }

  layoutScene(width: number, height: number): void {
    if (!this.bg || !this.telescopeRing) return;
    const w = Math.max(1, width);
    const h = Math.max(1, height);

    // Cover background cleanly
    const bgScale = Math.max(w / this.bg.width, h / this.bg.height) * 1.03;
    this.bg.setPosition(w * 0.5, h * 0.5).setScale(bgScale);

    // Soft atmospheric vignette
    this.vignette.clear();
    this.vignette.fillStyle(0x0a0f1a, 0.42);
    this.vignette.fillRect(0, 0, w, h);

    // Align brass telescope ring behind the HTML lens drop zone during gameplay
    const zone = document.getElementById('lens-target-zone');
    if (this.isPlaying && zone) {
      const rect = zone.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        this.lensCenterX = rect.left + rect.width * 0.5;
        this.lensCenterY = rect.top + rect.height * 0.5;
        const maxDia = Math.min(rect.width * 0.94, rect.height * 0.96, 420);
        this.lensRadius = Math.max(82, maxDia * 0.46);
      } else {
        this.lensCenterX = w * 0.28;
        this.lensCenterY = h * 0.48;
        this.lensRadius = Math.min(w * 0.22, h * 0.34, 185);
      }
    } else {
      // Title screen: centered dramatic framing
      this.lensCenterX = w * 0.5;
      this.lensCenterY = h * 0.5;
      this.lensRadius = Math.min(w * 0.32, h * 0.4, 215);
    }

    const ringTargetDiameter = this.lensRadius * 2.25;
    const ringScale = ringTargetDiameter / 512;
    this.telescopeRing.setPosition(this.lensCenterX, this.lensCenterY).setScale(ringScale);
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSim(dt);
  }

  stepSim(dt: number): void {
    this.simTime += dt;
    this.focusProgress += (this.targetFocusProgress - this.focusProgress) * Math.min(1, dt * 6.5);

    if (this.glitchTimer > 0) {
      this.glitchTimer = Math.max(0, this.glitchTimer - dt);
    }
    if (this.lockFlashTimer > 0) {
      this.lockFlashTimer = Math.max(0, this.lockFlashTimer - dt);
    }

    // Gentle brass vernier rotation
    const rotSpeed = this.opticalState === 'locked' ? 0.04 : this.glitchTimer > 0 ? -0.9 : 0.12;
    this.ringAngle += rotSpeed * dt;

    // Micro-shake on glitch fuzz
    const shakeX = this.glitchTimer > 0 ? (Math.sin(this.simTime * 95) * 6 * (this.glitchTimer / 0.44)) : 0;
    const shakeY = this.glitchTimer > 0 ? (Math.cos(this.simTime * 115) * 4 * (this.glitchTimer / 0.44)) : 0;

    if (this.telescopeRing) {
      this.telescopeRing.setPosition(this.lensCenterX + shakeX, this.lensCenterY + shakeY);
      this.telescopeRing.setRotation(Math.sin(this.ringAngle) * 0.08);
    }

    this.drawDust(dt);
    this.drawOptics(this.lensCenterX + shakeX, this.lensCenterY + shakeY, dt);
    this.drawGlitch(this.lensCenterX + shakeX, this.lensCenterY + shakeY);
  }

  private drawDust(dt: number): void {
    if (!this.dustGfx) return;
    const w = this.scale.width;
    const h = this.scale.height;
    this.dustGfx.clear();

    for (const m of this.dustMotes) {
      m.x += (m.vx + Math.sin(this.simTime * 0.7 + m.phase) * 5) * dt;
      m.y += m.vy * dt;
      if (m.y < -10) {
        m.y = h + 10;
        m.x = Math.random() * w;
      }
      if (m.x < -10) m.x = w + 10;
      if (m.x > w + 10) m.x = -10;

      const twinkle = 0.65 + 0.35 * Math.sin(this.simTime * 1.6 + m.phase);
      this.dustGfx.fillStyle(0xf5dfad, m.alpha * twinkle);
      this.dustGfx.fillCircle(m.x, m.y, m.r);
    }
  }

  private getAccentColor(): number {
    if (this.glitchTimer > 0) return 0xff6b6b;
    switch (this.opticalState) {
      case 'too_broad':
        return 0xf07d56;
      case 'too_narrow':
        return 0x62b8f5;
      case 'calibrating':
        return 0xf2cf82;
      case 'locked':
        return 0x5ee0a0;
    }
  }

  private drawOptics(cx: number, cy: number, dt: number): void {
    if (!this.opticsGfx) return;
    this.opticsGfx.clear();

    const r = this.lensRadius * 0.78;
    const accent = this.getAccentColor();

    // Subtle dark optical glass backing inside the brass bezel
    this.opticsGfx.fillStyle(0x09101a, 0.72);
    this.opticsGfx.fillCircle(cx, cy, r * 1.02);

    // Subtle polar reticle grid
    this.opticsGfx.lineStyle(1, 0xd4a857, 0.16);
    this.opticsGfx.strokeCircle(cx, cy, r * 0.35);
    this.opticsGfx.strokeCircle(cx, cy, r * 0.68);
    this.opticsGfx.lineBetween(cx - r * 0.94, cy, cx + r * 0.94, cy);
    this.opticsGfx.lineBetween(cx, cy - r * 0.94, cx, cy + r * 0.94);

    // Glowing concentric focus rings (tighten/expand based on focusProgress)
    const spread =
      this.opticalState === 'too_broad'
        ? 1.18
        : this.opticalState === 'too_narrow'
        ? 0.42
        : Phaser.Math.Linear(1.08, 0.88, this.focusProgress);

    for (let i = 0; i < 3; i++) {
      const pulse = Math.sin(this.simTime * (2.2 - i * 0.4) + i * 1.4) * (this.opticalState === 'locked' ? 2 : 5);
      const ringR = r * (0.56 + i * 0.18) * Math.min(1.05, spread) + pulse;
      const alpha = this.opticalState === 'locked' ? 0.75 - i * 0.15 : 0.52 - i * 0.11;
      this.opticsGfx.lineStyle(i === 0 ? 2.5 : 1.6, accent, alpha);
      this.opticsGfx.strokeCircle(cx, cy, Math.max(18, ringR));

      // Rotating vernier arc ticks
      const arcStart = this.simTime * (i % 2 === 0 ? 0.45 : -0.35) + i * 2.1;
      this.opticsGfx.lineStyle(3, 0xf2cf82, 0.48);
      this.opticsGfx.beginPath();
      this.opticsGfx.arc(cx, cy, Math.max(22, ringR + 4), arcStart, arcStart + 0.55);
      this.opticsGfx.strokePath();
    }

    // Optics Wave Oscilloscope waveform across the upper-center aperture band
    const waveY = cy - r * 0.42;
    const waveWidth = r * 1.46;
    const startX = cx - waveWidth * 0.5;
    const samples = 54;

    // Faint oscilloscope baseline
    this.opticsGfx.lineStyle(1, accent, 0.24);
    this.opticsGfx.lineBetween(startX, waveY, startX + waveWidth, waveY);

    const drawWave = (color: number, alpha: number, phaseOffset: number, thickness: number) => {
      this.opticsGfx.lineStyle(thickness, color, alpha);
      this.opticsGfx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const u = i / samples; // 0..1
        const x = startX + u * waveWidth;
        const env = Math.sin(u * Math.PI); // Taper cleanly at aperture edges
        let yOffset = 0;

        if (this.glitchTimer > 0) {
          // Jagged static wave during glitch
          yOffset =
            (Math.sin(u * 38 + this.simTime * 42) * 18 +
              Math.cos(u * 67 - this.simTime * 55) * 12) *
            env;
        } else if (this.opticalState === 'too_broad') {
          // Overexposed noisy multi-frequency wave
          yOffset =
            (Math.sin(u * 22 + this.simTime * 5.4 + phaseOffset) * 18 +
              Math.sin(u * 41 - this.simTime * 8.1) * 10 +
              Math.cos(u * 13 + this.simTime * 3.1) * 6) *
            env;
        } else if (this.opticalState === 'too_narrow') {
          // Pinched low-amplitude flatline pulse
          const pinch = Math.exp(-Math.pow((u - 0.5) * 9, 2));
          yOffset = Math.sin(u * 30 + this.simTime * 3.0 + phaseOffset) * 15 * pinch;
        } else if (this.opticalState === 'calibrating') {
          // Converging harmonic
          const noiseMix = 1 - this.focusProgress;
          const clean = Math.sin(u * Math.PI * 4 + this.simTime * 3.2 + phaseOffset) * 18;
          const chaos = Math.sin(u * 29 - this.simTime * 6.5) * 11 * noiseMix;
          yOffset = (clean + chaos) * env;
        } else {
          // Locked-in luminous golden-emerald standing harmonic
          yOffset =
            Math.sin(u * Math.PI * 4 + this.simTime * 2.8 + phaseOffset) * 19 * env;
        }

        const y = waveY + yOffset;
        if (i === 0) this.opticsGfx.moveTo(x, y);
        else this.opticsGfx.lineTo(x, y);
      }
      this.opticsGfx.strokePath();
    };

    // Glow pass + crisp core pass
    drawWave(accent, 0.28, 0.25, 6);
    drawWave(accent, 0.9, 0, 2.2);
    if (this.opticalState === 'locked') {
      drawWave(0xf2cf82, 0.55, Math.PI, 1.5);
    }

    // Expanding Lock-In Resonance Pulses
    for (let i = this.lockPulses.length - 1; i >= 0; i--) {
      const p = this.lockPulses[i];
      p.radius += dt * 210;
      p.alpha -= dt * 1.15;
      if (p.alpha <= 0) {
        this.lockPulses.splice(i, 1);
        continue;
      }
      this.opticsGfx.lineStyle(3, p.color, p.alpha);
      this.opticsGfx.strokeCircle(cx, cy, p.radius);
    }

    if (this.lockFlashTimer > 0) {
      const flashAlpha = (this.lockFlashTimer / 0.85) * 0.24;
      this.opticsGfx.fillStyle(0x5ee0a0, flashAlpha);
      this.opticsGfx.fillCircle(cx, cy, r * 1.05);
    }
  }

  private drawGlitch(cx: number, cy: number): void {
    if (!this.glitchGfx) return;
    this.glitchGfx.clear();
    if (this.glitchTimer <= 0) return;

    const intensity = this.glitchTimer / 0.44;
    const r = this.lensRadius * 0.84;

    // RGB chromatic aberration rings
    this.glitchGfx.lineStyle(2.5, 0xff4d6d, 0.72 * intensity);
    this.glitchGfx.strokeCircle(cx - 5 * intensity, cy + 2, r * 0.76);
    this.glitchGfx.lineStyle(2.5, 0x4cc9f0, 0.72 * intensity);
    this.glitchGfx.strokeCircle(cx + 5 * intensity, cy - 2, r * 0.76);

    // Horizontal glitch static bars inside the lens
    for (let i = 0; i < 14; i++) {
      const seed = Math.sin(this.simTime * 130 + i * 17.3);
      const yOff = seed * r * 0.72;
      const halfSpan = Math.sqrt(Math.max(0, r * r - yOff * yOff)) * 0.85;
      const barW = halfSpan * (0.45 + 0.55 * Math.abs(Math.cos(this.simTime * 90 + i)));
      const barH = 2 + (i % 3) * 2;
      const barX = cx - barW * 0.5 + Math.sin(this.simTime * 110 + i * 9) * 14;
      const col = i % 3 === 0 ? 0xff6b6b : i % 3 === 1 ? 0xf2cf82 : 0xd8f3ff;
      this.glitchGfx.fillStyle(col, 0.35 * intensity);
      this.glitchGfx.fillRect(barX, cy + yOff, barW, barH);
    }
  }
}
