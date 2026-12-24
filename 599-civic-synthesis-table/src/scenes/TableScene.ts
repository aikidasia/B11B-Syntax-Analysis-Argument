import Phaser from 'phaser';
import { GameController } from '../state/GameController';
import { SOURCE_META } from '../data/scenarios';
import type { PitchRole, SourceId } from '../types';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  radius: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: number;
}

export class TableScene extends Phaser.Scene {
  private controller!: GameController;
  private bgImage!: Phaser.GameObjects.Image;
  private emblemWatermark!: Phaser.GameObjects.Image;
  private gavelSprite!: Phaser.GameObjects.Image;
  private sealBurstSprite!: Phaser.GameObjects.Image;
  private linkGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;

  private sparks: Spark[] = [];
  private shockwaves: Shockwave[] = [];
  private elapsed = 0;
  private dominanceGlow = 0;

  private boundResize?: () => void;
  private boundHandlers: Array<{ event: string; fn: (...args: any[]) => void }> = [];

  constructor() {
    super({ key: 'TableScene' });
  }

  public init(data?: { controller?: GameController }): void {
    if (data?.controller) {
      this.controller = data.controller;
    }
    this.sparks = [];
    this.shockwaves = [];
    this.elapsed = 0;
    this.dominanceGlow = 0;
  }

  public preload(): void {
    if (!this.textures.exists('briefing_table')) {
      this.load.image('briefing_table', 'assets/backgrounds/briefing_table.png');
    }
    if (!this.textures.exists('gavel')) {
      this.load.image('gavel', 'assets/sprites/gavel.png');
    }
    if (!this.textures.exists('credibility_seal')) {
      this.load.image('credibility_seal', 'assets/sprites/credibility_seal.png');
    }
    if (!this.textures.exists('committee_emblem')) {
      this.load.image('committee_emblem', 'assets/sprites/committee_emblem.png');
    }
  }

  public create(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    this.bgImage = this.add.image(w / 2, h / 2, 'briefing_table').setDepth(0);
    this.emblemWatermark = this.add
      .image(w / 2, h / 2, 'committee_emblem')
      .setDepth(1)
      .setAlpha(0.11);

    this.linkGraphics = this.add.graphics().setDepth(3);
    this.fxGraphics = this.add.graphics().setDepth(6);

    this.gavelSprite = this.add
      .image(w / 2, h / 2, 'gavel')
      .setDepth(8)
      .setAlpha(0)
      .setScale(0.5);

    this.sealBurstSprite = this.add
      .image(w / 2, h / 2, 'credibility_seal')
      .setDepth(8)
      .setAlpha(0)
      .setScale(0.45);

    this.layoutScene(w, h);

    this.boundResize = () => {
      this.layoutScene(this.scale.width, this.scale.height);
    };
    this.scale.on('resize', this.boundResize);

    if (this.controller) {
      this.bindControllerEvent('fx:link', (payload: { sourceId: SourceId; role: PitchRole; isStrong: boolean }) => {
        const pt = this.getSlotAnchor(payload.role);
        const color = Phaser.Display.Color.HexStringToColor(SOURCE_META[payload.sourceId].color).color;
        this.spawnBurst(pt.x, pt.y, color, payload.isStrong ? 18 : 10);
        this.shockwaves.push({ x: pt.x, y: pt.y, radius: 12, maxRadius: 95, alpha: 0.85, color });
      });

      this.bindControllerEvent('fx:reconcile', () => {
        const cx = this.scale.width / 2;
        const cy = this.scale.height * 0.62;
        this.spawnBurst(cx, cy, 0x34d399, 28);
        this.shockwaves.push({ x: cx, y: cy, radius: 18, maxRadius: 180, alpha: 0.9, color: 0x34d399 });
      });

      this.bindControllerEvent('fx:gavel', () => {
        this.playGavelSlam(0xf59e0b);
      });

      this.bindControllerEvent('fx:tokenDefend', () => {
        const cx = this.scale.width / 2;
        const cy = this.scale.height / 2;
        this.sealBurstSprite.setPosition(cx, cy).setAlpha(0.95).setScale(0.32).setRotation(-0.2);
        this.tweens.add({
          targets: this.sealBurstSprite,
          scale: 0.62,
          alpha: 0,
          rotation: 0.08,
          duration: 620,
          ease: 'Cubic.easeOut',
        });
        this.spawnBurst(cx, cy, 0xfbbf24, 24);
        this.shockwaves.push({ x: cx, y: cy, radius: 20, maxRadius: 170, alpha: 0.9, color: 0xfbbf24 });
      });

      this.bindControllerEvent('fx:dominanceStart', () => {
        const cx = this.scale.width / 2;
        const cy = this.scale.height / 2;
        this.spawnBurst(cx, cy, 0xfacc15, 36);
        this.shockwaves.push({ x: cx, y: cy, radius: 25, maxRadius: Math.max(cx, cy), alpha: 0.95, color: 0xfacc15 });
      });

      this.bindControllerEvent('fx:rebuttalHit', (payload: { sourceId: SourceId }) => {
        const cx = this.scale.width / 2;
        const cy = this.scale.height / 2;
        const color = Phaser.Display.Color.HexStringToColor(SOURCE_META[payload.sourceId].color).color;
        this.spawnBurst(cx, cy, color, 20);
        this.shockwaves.push({ x: cx, y: cy, radius: 15, maxRadius: 150, alpha: 0.85, color: 0xfacc15 });
      });

      this.bindControllerEvent('fx:gameover', (payload: { passed: boolean }) => {
        this.playGavelSlam(payload.passed ? 0x34d399 : 0xf87171);
      });
    }

    this.events.once('shutdown', () => {
      if (this.boundResize) {
        this.scale.off('resize', this.boundResize);
      }
      if (this.controller) {
        for (const hnd of this.boundHandlers) {
          this.controller.off(hnd.event, hnd.fn);
        }
      }
      this.boundHandlers = [];
    });
  }

  private bindControllerEvent(event: string, fn: (...args: any[]) => void): void {
    this.controller.on(event, fn);
    this.boundHandlers.push({ event, fn });
  }

  private playGavelSlam(ringColor: number): void {
    const cx = this.scale.width / 2;
    const cy = this.scale.height * 0.44;
    this.gavelSprite.setPosition(cx + 24, cy - 28).setAlpha(0.95).setScale(0.68).setRotation(-0.45);
    this.tweens.killTweensOf(this.gavelSprite);
    this.tweens.add({
      targets: this.gavelSprite,
      x: cx,
      y: cy,
      rotation: 0.08,
      scale: 0.56,
      duration: 140,
      ease: 'Back.easeIn',
      onComplete: () => {
        this.cameras.main.shake(160, 0.005);
        this.shockwaves.push({ x: cx, y: cy, radius: 18, maxRadius: 190, alpha: 0.9, color: ringColor });
        this.spawnBurst(cx, cy, ringColor, 20);
        this.tweens.add({
          targets: this.gavelSprite,
          alpha: 0,
          scale: 0.64,
          delay: 180,
          duration: 360,
          ease: 'Quad.easeOut',
        });
      },
    });
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 75 + Math.random() * 170;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        color,
        radius: 2 + Math.random() * 2.8,
      });
    }
  }

  private layoutScene(w: number, h: number): void {
    if (!this.bgImage) return;
    this.bgImage.setPosition(w / 2, h / 2);
    const scaleX = w / this.bgImage.width;
    const scaleY = h / this.bgImage.height;
    const coverScale = Math.max(scaleX, scaleY);
    this.bgImage.setScale(coverScale);

    const emblemSize = Math.min(w, h) * 0.42;
    this.emblemWatermark.setPosition(w / 2, h / 2).setDisplaySize(emblemSize, emblemSize);
  }

  private getSourceAnchor(sourceId: SourceId): { x: number; y: number } {
    const el = document.querySelector<HTMLElement>(`[data-source-card="${sourceId}"]`);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        const isLeft = r.left + r.width / 2 < window.innerWidth / 2;
        return {
          x: isLeft ? r.right - 4 : r.left + 4,
          y: r.top + r.height * 0.5,
        };
      }
    }
    const w = this.scale.width;
    const h = this.scale.height;
    switch (sourceId) {
      case 'science':
        return { x: w * 0.24, y: h * 0.34 };
      case 'interview':
        return { x: w * 0.24, y: h * 0.72 };
      case 'cost':
        return { x: w * 0.76, y: h * 0.34 };
      case 'case_study':
        return { x: w * 0.76, y: h * 0.72 };
    }
  }

  private getSlotAnchor(target: PitchRole | 'reconcile'): { x: number; y: number } {
    const el = document.querySelector<HTMLElement>(`[data-pitch-slot="${target}"]`);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }
    }
    const w = this.scale.width;
    const h = this.scale.height;
    if (target === 'claim') return { x: w * 0.5, y: h * 0.33 };
    if (target === 'evidence') return { x: w * 0.5, y: h * 0.49 };
    if (target === 'counterclaim') return { x: w * 0.5, y: h * 0.65 };
    return { x: w * 0.5, y: h * 0.78 };
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    this.elapsed += dt;

    if (this.controller) {
      this.controller.step(dt);
    }

    // Subtle breathing watermark
    const breathe = 0.095 + Math.sin(this.elapsed * 1.1) * 0.02;
    const domActive = Boolean(this.controller?.floorDominance.active);
    this.dominanceGlow = Phaser.Math.Linear(this.dominanceGlow, domActive ? 1 : 0, dt * 5);
    this.emblemWatermark.setAlpha(breathe + this.dominanceGlow * 0.16);
    this.emblemWatermark.setRotation(Math.sin(this.elapsed * 0.3) * 0.03);

    this.drawLinks();
    this.updateAndDrawFx(dt);
  }

  private drawLinks(): void {
    const g = this.linkGraphics;
    g.clear();
    if (!this.controller) return;

    // On title screen, draw subtle ambient preview links between table corners and center
    if (this.controller.screen === 'title') {
      const cx = this.scale.width / 2;
      const cy = this.scale.height / 2;
      const previewSources: SourceId[] = ['science', 'interview', 'cost', 'case_study'];
      previewSources.forEach((src, idx) => {
        const a = this.getSourceAnchor(src);
        const color = Phaser.Display.Color.HexStringToColor(SOURCE_META[src].color).color;
        this.drawGlowCurve(g, a.x, a.y, cx, cy, color, 0.25, idx * 0.7);
      });
      return;
    }

    // Active synthesis links
    const links = this.controller.getActiveLinks();
    links.forEach((link, idx) => {
      const start = this.getSourceAnchor(link.sourceId);
      const end = this.getSlotAnchor(link.targetSlot);
      const color = Phaser.Display.Color.HexStringToColor(link.colorHex).color;
      this.drawGlowCurve(g, start.x, start.y, end.x, end.y, color, link.isStrong ? 0.85 : 0.45, idx * 0.55);
    });

    // Contradiction tension arc between the two conflicting sources
    const c = this.controller.scenario.contradiction;
    const pA = this.getSourceAnchor(c.sourceA);
    const pB = this.getSourceAnchor(c.sourceB);
    if (!this.controller.contradictionResolved) {
      const pulse = 0.35 + 0.25 * Math.sin(this.elapsed * 5.2);
      g.lineStyle(2.5, 0xf97316, pulse);
      g.beginPath();
      g.moveTo(pA.x, pA.y);
      const midX = (pA.x + pB.x) / 2;
      const midY = (pA.y + pB.y) / 2 + Math.sin(this.elapsed * 7) * 6;
      g.lineTo(midX, midY);
      g.lineTo(pB.x, pB.y);
      g.strokePath();
    }

    // Floor Dominance golden perimeter aura
    if (this.dominanceGlow > 0.02) {
      const w = this.scale.width;
      const h = this.scale.height;
      const pulse = 0.5 + 0.35 * Math.sin(this.elapsed * 8);
      g.lineStyle(6, 0xfacc15, this.dominanceGlow * pulse * 0.65);
      g.strokeRect(10, 10, w - 20, h - 20);
    }
  }

  private drawGlowCurve(
    g: Phaser.GameObjects.Graphics,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: number,
    strength: number,
    phaseOffset: number
  ): void {
    const cx1 = Phaser.Math.Linear(x1, x2, 0.45);
    const cy1 = y1;
    const cx2 = Phaser.Math.Linear(x1, x2, 0.55);
    const cy2 = y2;

    const curve = new Phaser.Curves.CubicBezier(
      new Phaser.Math.Vector2(x1, y1),
      new Phaser.Math.Vector2(cx1, cy1),
      new Phaser.Math.Vector2(cx2, cy2),
      new Phaser.Math.Vector2(x2, y2)
    );

    // Outer glow
    g.lineStyle(9, color, strength * 0.22);
    curve.draw(g, 28);

    // Core beam
    g.lineStyle(2.8, color, strength * 0.88);
    curve.draw(g, 28);

    // Traveling light orb along the synthesis link
    const t = (this.elapsed * 0.55 + phaseOffset) % 1;
    const pt = curve.getPoint(t);
    g.fillStyle(0xffffff, strength * 0.9);
    g.fillCircle(pt.x, pt.y, 4);
    g.fillStyle(color, strength * 0.55);
    g.fillCircle(pt.x, pt.y, 8.5);
  }

  private updateAndDrawFx(dt: number): void {
    const g = this.fxGraphics;
    g.clear();

    // Update shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 7);
      sw.alpha -= dt * 1.75;
      if (sw.alpha <= 0.02) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      g.lineStyle(3.5, sw.color, sw.alpha);
      g.strokeCircle(sw.x, sw.y, sw.radius);
    }

    // Update sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= 0.94;
      sp.vy *= 0.94;
      const a = 1 - sp.life / sp.maxLife;
      g.fillStyle(sp.color, a);
      g.fillCircle(sp.x, sp.y, sp.radius * a);
    }
  }
}
