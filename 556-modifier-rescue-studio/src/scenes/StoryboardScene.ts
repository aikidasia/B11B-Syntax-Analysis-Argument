import Phaser from 'phaser';
import { StageBackdropKey, StageRect } from '../types';

interface ConfettiPiece {
  gfx: Phaser.GameObjects.Rectangle;
  vx: number;
  vy: number;
  vr: number;
  life: number;
}

export class StoryboardScene extends Phaser.Scene {
  private deskBg!: Phaser.GameObjects.Image;
  private stageContainer!: Phaser.GameObjects.Container;
  private stageBackdrop!: Phaser.GameObjects.Image;
  private actorLayer!: Phaser.GameObjects.Container;
  private fxLayer!: Phaser.GameObjects.Container;
  private stampContainer!: Phaser.GameObjects.Container;
  private maskGraphics!: Phaser.GameObjects.Graphics;
  private stageMask!: Phaser.Display.Masks.GeometryMask;

  private stageRect: StageRect = { x: 140, y: 70, width: 720, height: 300 };
  private currentBackdrop: StageBackdropKey = 'stage_street';
  private currentVariant = 'lvl1_absurd_rain';
  private animTime = 0;
  private shakeTime = 0;
  private stampTimer = 0;

  // Dynamic actor references rebuilt on variant change
  private actors: Record<string, Phaser.GameObjects.GameObject> = {};
  private dynamicGfx!: Phaser.GameObjects.Graphics;
  private confetti: ConfettiPiece[] = [];
  private readyCallback?: () => void;

  constructor() {
    super('StoryboardScene');
  }

  setOnReady(cb: () => void): void {
    this.readyCallback = cb;
  }

  preload(): void {
    this.load.image('studio_desk', 'assets/backgrounds/studio_desk.png');
    this.load.image('stage_street', 'assets/backgrounds/stage_street.png');
    this.load.image('stage_kitchen', 'assets/backgrounds/stage_kitchen.png');
    this.load.image('stage_city', 'assets/backgrounds/stage_city.png');

    this.load.image('maya', 'assets/sprites/maya.png');
    this.load.image('raincloud', 'assets/sprites/raincloud.png');
    this.load.image('dog', 'assets/sprites/dog.png');
    this.load.image('pizza', 'assets/sprites/pizza.png');
    this.load.image('chef', 'assets/sprites/chef.png');
    this.load.image('toast', 'assets/sprites/toast.png');
    this.load.image('tourist', 'assets/sprites/tourist.png');
    this.load.image('pigeon', 'assets/sprites/pigeon.png');
    this.load.image('skyscraper', 'assets/sprites/skyscraper.png');
    this.load.image('cat', 'assets/sprites/cat.png');
    this.load.image('backpack', 'assets/sprites/backpack.png');
  }

  create(): void {
    this.animTime = 0;
    this.shakeTime = 0;
    this.stampTimer = 0;
    this.confetti = [];
    this.actors = {};

    const w = this.scale.width;
    const h = this.scale.height;

    // Warm studio drafting desk background filling the full viewport
    this.deskBg = this.add.image(w / 2, h / 2, 'studio_desk').setOrigin(0.5);
    this.fitCover(this.deskBg, w, h);

    // Stage container (origin = center of stageRect)
    this.stageContainer = this.add.container(w / 2, h * 0.34);
    this.stageBackdrop = this.add.image(0, 0, this.currentBackdrop).setOrigin(0.5);
    this.actorLayer = this.add.container(0, 0);
    this.dynamicGfx = this.add.graphics();
    this.fxLayer = this.add.container(0, 0);
    this.stampContainer = this.add.container(0, 0);
    this.stageContainer.add([
      this.stageBackdrop,
      this.actorLayer,
      this.dynamicGfx,
      this.fxLayer,
      this.stampContainer,
    ]);

    // Backdrop is sized directly to stageRect
    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
    });

    this.updateStageRect({
      x: Math.max(24, (w - Math.min(860, w - 48)) / 2),
      y: Math.max(58, h * 0.1),
      width: Math.min(860, w - 48),
      height: Math.max(160, h * 0.42),
    });

    this.setSceneState('stage_street', 'lvl1_absurd_rain');
    this.readyCallback?.();
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    if (!this.deskBg || !this.deskBg.scene) return;
    this.fitCover(this.deskBg, gameSize.width, gameSize.height);
    this.applyStageTransform();
  }

  updateStageRect(rect: StageRect): void {
    if (rect.width < 40 || rect.height < 40) return;
    this.stageRect = { ...rect };
    this.applyStageTransform();
  }

  private applyStageTransform(): void {
    if (!this.stageContainer || !this.stageBackdrop) return;
    const { x, y, width, height } = this.stageRect;
    this.stageContainer.setPosition(x + width / 2, y + height / 2);

    // Fit stageBackdrop cleanly inside the comic panel without setCrop
    this.stageBackdrop.setPosition(0, 0);
    this.stageBackdrop.setDisplaySize(width, height);

    const contentScale = Math.min(width / 760, height / 330);
    this.actorLayer.setScale(contentScale);
    this.dynamicGfx.setScale(contentScale);
    this.fxLayer.setScale(contentScale);
    this.stampContainer.setScale(contentScale);
  }

  private fitCover(img: Phaser.GameObjects.Image, w: number, h: number): void {
    const tex = img.texture.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
    if (!tex || !tex.width || !tex.height) return;
    const scale = Math.max(w / tex.width, h / tex.height);
    img.setPosition(w / 2, h / 2);
    img.setScale(scale);
  }

  setSceneState(backdrop: StageBackdropKey, variant: string): void {
    if (!this.stageBackdrop) return;
    this.currentBackdrop = backdrop;
    this.currentVariant = variant;
    this.stageBackdrop.setTexture(backdrop);
    this.applyStageTransform();
    this.buildActorsForVariant(variant);
  }

  triggerStamp(kind: 'fixed' | 'bugged', extraText?: string): void {
    if (!this.stampContainer) return;
    this.stampContainer.removeAll(true);
    this.stampTimer = kind === 'fixed' ? 1.8 : 1.35;

    const isFixed = kind === 'fixed';
    const bgColor = isFixed ? 0x2ec46c : 0xef476f;
    const label = isFixed ? 'SCENE FIXED!' : `BUGGED TAKE! ${extraText ?? '-10s'}`;

    const badge = this.add.container(0, -18);
    const bg = this.add.rectangle(0, 0, isFixed ? 340 : 390, 74, bgColor, 0.96);
    bg.setStrokeStyle(6, 0x1e1b2e);
    const txt = this.add.text(0, 0, label, {
      fontFamily: 'Bangers, sans-serif',
      fontSize: '42px',
      color: '#ffffff',
      stroke: '#1e1b2e',
      strokeThickness: 6,
      letterSpacing: 2,
    }).setOrigin(0.5);

    badge.add([bg, txt]);
    badge.setAngle(isFixed ? -6 : 7);
    badge.setScale(2.1);
    badge.setAlpha(0);
    this.stampContainer.add(badge);

    this.tweens.add({
      targets: badge,
      scale: 1,
      alpha: 1,
      duration: 180,
      ease: 'Back.easeOut',
    });

    if (isFixed) {
      this.spawnConfetti();
    } else {
      this.shakeTime = 0.36;
    }
  }

  private spawnConfetti(): void {
    const colors = [0xffb703, 0xef476f, 0x2ec46c, 0x3a86ff, 0xffffff];
    for (let i = 0; i < 34; i++) {
      const rect = this.add.rectangle(
        Phaser.Math.Between(-90, 90),
        Phaser.Math.Between(-40, 20),
        Phaser.Math.Between(8, 14),
        Phaser.Math.Between(6, 10),
        colors[i % colors.length]
      );
      rect.setStrokeStyle(1.5, 0x1e1b2e);
      this.fxLayer.add(rect);
      this.confetti.push({
        gfx: rect,
        vx: Phaser.Math.Between(-280, 280),
        vy: Phaser.Math.Between(-290, -90),
        vr: Phaser.Math.Between(-360, 360),
        life: Phaser.Math.FloatBetween(1.1, 1.8),
      });
    }
  }

  private addSprite(key: string, x: number, y: number, targetHeight: number): Phaser.GameObjects.Image {
    const sp = this.add.image(x, y, key).setOrigin(0.5, 1);
    const src = sp.texture.getSourceImage() as HTMLImageElement;
    const scale = src && src.height > 0 ? targetHeight / src.height : 0.5;
    sp.setScale(scale);
    this.actorLayer.add(sp);
    return sp;
  }

  private buildActorsForVariant(variant: string): void {
    this.actorLayer.removeAll(true);
    this.dynamicGfx.clear();
    this.actors = {};

    const floorY = 122;

    switch (variant) {
      case 'lvl1_absurd_rain': {
        this.actors.maya = this.addSprite('maya', -170, floorY, 210);
        const cloud = this.addSprite('raincloud', 60, floorY - 38, 130);
        cloud.setOrigin(0.5, 0.5);
        this.actors.cloud = cloud;
        break;
      }
      case 'lvl1_absurd_shoes': {
        this.actors.maya = this.addSprite('maya', -180, floorY, 205);
        const cloud = this.addSprite('raincloud', 70, -78, 120);
        cloud.setOrigin(0.5, 0.5);
        this.actors.cloud = cloud;
        break;
      }
      case 'lvl1_fixed': {
        this.actors.maya = this.addSprite('maya', -40, floorY, 215);
        const cloud = this.addSprite('raincloud', -20, -86, 118);
        cloud.setOrigin(0.5, 0.5);
        this.actors.cloud = cloud;
        break;
      }

      case 'lvl2_absurd_dog':
      case 'lvl2_absurd_leo':
      case 'lvl2_fixed': {
        this.actors.leo = this.addSprite('tourist', -185, floorY, 215);
        this.actors.dog = this.addSprite('dog', 10, floorY, 135);
        const pizza = this.addSprite('pizza', 180, floorY - 8, 95);
        pizza.setOrigin(0.5, 0.5);
        this.actors.pizza = pizza;
        break;
      }

      case 'lvl3_absurd_chef': {
        const chef = this.addSprite('chef', -80, floorY, 225);
        chef.setTint(0x4a4340);
        this.actors.chef = chef;
        const toast = this.addSprite('toast', 135, floorY - 24, 115);
        toast.setOrigin(0.5, 0.5);
        this.actors.toast = toast;
        break;
      }
      case 'lvl3_absurd_trash': {
        this.actors.chef = this.addSprite('chef', -155, floorY, 215);
        const toast = this.addSprite('toast', 15, floorY - 20, 108);
        toast.setOrigin(0.5, 0.5);
        this.actors.toast = toast;
        break;
      }
      case 'lvl3_fixed': {
        this.actors.chef = this.addSprite('chef', -115, floorY, 220);
        const toast = this.addSprite('toast', 45, floorY - 72, 95);
        toast.setOrigin(0.5, 0.5);
        toast.setTint(0x4a3b34);
        this.actors.toast = toast;
        break;
      }

      case 'lvl4_absurd_building': {
        const tower = this.addSprite('skyscraper', 40, floorY - 12, 220);
        tower.setOrigin(0.5, 0.5);
        this.actors.tower = tower;
        const pigeon = this.addSprite('pigeon', -185, floorY, 105);
        this.actors.pigeon = pigeon;
        break;
      }
      case 'lvl4_fixed': {
        const tower = this.addSprite('skyscraper', 120, floorY + 8, 255);
        this.actors.tower = tower;
        const pigeon = this.addSprite('pigeon', -120, -25, 110);
        pigeon.setOrigin(0.5, 0.5);
        this.actors.pigeon = pigeon;
        break;
      }

      case 'lvl5_absurd_maya':
      case 'lvl5_fixed': {
        this.actors.maya = this.addSprite('maya', -110, floorY, 215);
        this.actors.cat = this.addSprite('cat', 125, floorY, 118);
        break;
      }

      case 'lvl6_absurd_backpack': {
        this.actors.maya = this.addSprite('maya', -195, floorY, 205);
        const bag = this.addSprite('backpack', 50, floorY - 46, 128);
        bag.setOrigin(0.5, 0.5);
        this.actors.backpack = bag;
        break;
      }
      case 'lvl6_absurd_sidewalk': {
        this.actors.maya = this.addSprite('maya', -170, floorY, 205);
        break;
      }
      case 'lvl6_fixed': {
        this.actors.maya = this.addSprite('maya', -30, floorY, 215);
        break;
      }

      case 'lvl7_absurd_tourist':
      case 'lvl7_absurd_pizza':
      case 'lvl7_fixed': {
        this.actors.chef = this.addSprite('chef', -160, floorY, 220);
        const pizza = this.addSprite('pizza', 0, floorY - 46, 98);
        pizza.setOrigin(0.5, 0.5);
        this.actors.pizza = pizza;
        const tourist = this.addSprite('tourist', 175, floorY, 210);
        tourist.setFlipX(true);
        this.actors.tourist = tourist;
        break;
      }
    }
  }

  stepSimulation(dt: number): void {
    this.animTime += dt;

    // Screen shake on bugged take
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const mag = (this.shakeTime / 0.36) * 9;
      this.stageContainer.x = this.stageRect.x + this.stageRect.width / 2 + Math.sin(this.animTime * 60) * mag;
      this.stageContainer.y = this.stageRect.y + this.stageRect.height / 2 + Math.cos(this.animTime * 52) * mag * 0.6;
    } else if (this.stageContainer) {
      this.stageContainer.x = this.stageRect.x + this.stageRect.width / 2;
      this.stageContainer.y = this.stageRect.y + this.stageRect.height / 2;
    }

    // Fade out stamp after timer
    if (this.stampTimer > 0) {
      this.stampTimer -= dt;
      if (this.stampTimer <= 0 && this.stampContainer) {
        this.stampContainer.removeAll(true);
      }
    }

    // Update confetti
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life -= dt;
      c.vy += 480 * dt;
      c.gfx.x += c.vx * dt;
      c.gfx.y += c.vy * dt;
      c.gfx.angle += c.vr * dt;
      if (c.life <= 0) {
        c.gfx.destroy();
        this.confetti.splice(i, 1);
      }
    }

    this.animateCurrentVariant();
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.stepSimulation(dt);
  }

  private drawCartoonSneaker(g: Phaser.GameObjects.Graphics, x: number, y: number, angle: number): void {
    g.save();
    g.translateCanvas(x, y);
    g.rotateCanvas(angle);
    g.lineStyle(3, 0x1e1b2e, 1);
    g.fillStyle(0x3a86ff, 1);
    g.fillRoundedRect(-18, -10, 38, 18, 8);
    g.strokeRoundedRect(-18, -10, 38, 18, 8);
    g.fillStyle(0xffffff, 1);
    g.fillRect(-18, 4, 38, 5);
    g.strokeRect(-18, 4, 38, 5);
    g.restore();
  }

  private drawCheeseDrapes(g: Phaser.GameObjects.Graphics, cx: number, cy: number, width: number, t: number): void {
    g.lineStyle(3, 0x1e1b2e, 1);
    g.fillStyle(0xffc933, 0.96);
    const half = width / 2;
    // Rounded melted cheese blanket across the top
    g.fillRoundedRect(cx - half, cy - 8, width, 24, 12);
    g.strokeRoundedRect(cx - half, cy - 8, width, 24, 12);

    // Smooth gooey hanging cheese drips
    for (let i = 0; i < 4; i++) {
      const dx = cx - half + 16 + i * ((width - 32) / 3);
      const dripLen = 20 + Math.sin(t * 4.2 + i * 1.5) * 9 + (i % 2) * 12;
      g.fillRoundedRect(dx - 7, cy + 6, 14, dripLen, 7);
      g.strokeRoundedRect(dx - 7, cy + 6, 14, dripLen, 7);
    }

    // Highlight shine
    g.fillStyle(0xfff1a8, 0.85);
    g.fillRoundedRect(cx - half + 10, cy - 3, width * 0.45, 6, 3);

    // Falling cheese droplet
    const dropY = cy + 32 + ((t * 50) % 34);
    g.lineStyle(2.5, 0x1e1b2e, 1);
    g.fillStyle(0xffc933, 1);
    g.fillCircle(cx + 12, dropY, 6);
    g.strokeCircle(cx + 12, dropY, 6);
  }

  private drawSmokePuffs(g: Phaser.GameObjects.Graphics, cx: number, baseY: number, t: number): void {
    for (let i = 0; i < 4; i++) {
      const phase = (t * 0.9 + i * 0.25) % 1;
      const px = cx + Math.sin(t * 3 + i * 2) * 20;
      const py = baseY - phase * 95;
      const r = 10 + phase * 18;
      g.fillStyle(0x4b4e57, (1 - phase) * 0.72);
      g.fillCircle(px, py, r);
      g.lineStyle(2, 0x1e1b2e, (1 - phase) * 0.55);
      g.strokeCircle(px, py, r);
    }
  }

  private drawChefHat(g: Phaser.GameObjects.Graphics, cx: number, cy: number, scale: number): void {
    g.lineStyle(3.5, 0x1e1b2e, 1);
    g.fillStyle(0xffffff, 1);
    // Puffy top
    g.fillCircle(cx - 18 * scale, cy - 26 * scale, 18 * scale);
    g.fillCircle(cx + 18 * scale, cy - 26 * scale, 18 * scale);
    g.fillCircle(cx, cy - 34 * scale, 22 * scale);
    g.strokeCircle(cx - 18 * scale, cy - 26 * scale, 18 * scale);
    g.strokeCircle(cx + 18 * scale, cy - 26 * scale, 18 * scale);
    g.strokeCircle(cx, cy - 34 * scale, 22 * scale);
    // Band
    g.fillRect(cx - 22 * scale, cy - 16 * scale, 44 * scale, 22 * scale);
    g.strokeRect(cx - 22 * scale, cy - 16 * scale, 44 * scale, 22 * scale);
  }

  private drawTrashCan(g: Phaser.GameObjects.Graphics, cx: number, floorY: number, charred: boolean): void {
    g.lineStyle(3.5, 0x1e1b2e, 1);
    g.fillStyle(charred ? 0x3b3838 : 0x8d99ae, 1);
    g.fillRoundedRect(cx - 34, floorY - 76, 68, 76, 6);
    g.strokeRoundedRect(cx - 34, floorY - 76, 68, 76, 6);
    // Vertical ribs
    for (const dx of [-16, 0, 16]) {
      g.lineBetween(cx + dx, floorY - 64, cx + dx, floorY - 10);
    }
    // Rim
    g.fillStyle(charred ? 0x2a2727 : 0xadb5bd, 1);
    g.fillRoundedRect(cx - 40, floorY - 86, 80, 14, 5);
    g.strokeRoundedRect(cx - 40, floorY - 86, 80, 14, 5);
  }

  private animateCurrentVariant(): void {
    if (!this.dynamicGfx) return;
    const g = this.dynamicGfx;
    g.clear();
    const t = this.animTime;
    const floorY = 122;

    switch (this.currentVariant) {
      case 'lvl1_absurd_rain': {
        const cloud = this.actors.cloud as Phaser.GameObjects.Image | undefined;
        const maya = this.actors.maya as Phaser.GameObjects.Image | undefined;
        if (cloud) {
          const walkX = Math.sin(t * 1.4) * 75 + 55;
          const bob = Math.abs(Math.sin(t * 5.2)) * -12;
          cloud.setPosition(walkX, floorY - 86 + bob);

          // Goofy cartoon stick legs & sneakers walking under the raincloud!
          const stride = Math.sin(t * 5.2) * 24;
          g.lineStyle(5, 0x1e1b2e, 1);
          g.lineBetween(walkX - 18, floorY - 40 + bob, walkX - 18 + stride, floorY - 8);
          g.lineBetween(walkX + 18, floorY - 40 + bob, walkX + 18 - stride, floorY - 8);
          this.drawCartoonSneaker(g, walkX - 14 + stride, floorY - 6, Math.sin(t * 5.2) * 0.25);
          this.drawCartoonSneaker(g, walkX + 22 - stride, floorY - 6, -Math.sin(t * 5.2) * 0.25);
        }
        if (maya) {
          maya.setAngle(Math.sin(t * 2.4) * 2.5);
        }
        break;
      }

      case 'lvl1_absurd_shoes': {
        const cloud = this.actors.cloud as Phaser.GameObjects.Image | undefined;
        if (cloud) {
          cloud.setPosition(60 + Math.sin(t * 1.2) * 30, -82 + Math.sin(t * 2.5) * 6);
        }
        // Empty sneakers marching by themselves!
        const walkX = Math.sin(t * 1.6) * 85 + 65;
        const stepA = Math.sin(t * 6) * 24;
        const liftA = Math.max(0, Math.cos(t * 6)) * -18;
        const liftB = Math.max(0, -Math.cos(t * 6)) * -18;
        this.drawCartoonSneaker(g, walkX - 18 + stepA, floorY - 12 + liftA, Math.sin(t * 6) * 0.25);
        this.drawCartoonSneaker(g, walkX + 18 - stepA, floorY - 12 + liftB, -Math.sin(t * 6) * 0.25);
        break;
      }

      case 'lvl1_fixed': {
        const maya = this.actors.maya as Phaser.GameObjects.Image | undefined;
        const cloud = this.actors.cloud as Phaser.GameObjects.Image | undefined;
        const walkX = Math.sin(t * 1.2) * 90;
        if (maya) {
          maya.setPosition(walkX, floorY + Math.abs(Math.sin(t * 5.5)) * -9);
          maya.setAngle(Math.sin(t * 5.5) * 3.5);
        }
        if (cloud) {
          cloud.setPosition(walkX + 12, -88 + Math.sin(t * 2.4) * 5);
        }
        // Raindrops falling cleanly onto the sidewalk
        g.fillStyle(0x3a86ff, 0.85);
        for (let i = 0; i < 8; i++) {
          const rx = walkX - 55 + i * 16;
          const ry = -45 + ((t * 170 + i * 28) % 165);
          g.fillEllipse(rx, ry, 5, 11);
        }
        break;
      }

      case 'lvl2_absurd_dog': {
        const dog = this.actors.dog as Phaser.GameObjects.Image | undefined;
        if (dog) {
          const bounce = Math.sin(t * 4) * 3;
          dog.setY(floorY + bounce);
          this.drawCheeseDrapes(g, dog.x - 10, floorY - 94 + bounce, 108, t);
        }
        break;
      }

      case 'lvl2_absurd_leo': {
        const leo = this.actors.leo as Phaser.GameObjects.Image | undefined;
        if (leo) {
          const wobble = Math.sin(t * 5) * 3;
          leo.setAngle(wobble);
          this.drawCheeseDrapes(g, leo.x, floorY - 165, 86, t);
        }
        break;
      }

      case 'lvl2_fixed': {
        const dog = this.actors.dog as Phaser.GameObjects.Image | undefined;
        const pizza = this.actors.pizza as Phaser.GameObjects.Image | undefined;
        if (dog) {
          dog.setPosition(48 + Math.sin(t * 3.5) * 8, floorY + Math.abs(Math.sin(t * 6)) * -6);
        }
        if (pizza) {
          pizza.setY(floorY - 14 + Math.sin(t * 3) * 3);
          // Warm steam lines rising from cheesy pizza
          g.lineStyle(3, 0xffffff, 0.85);
          for (let i = -1; i <= 1; i++) {
            const sx = pizza.x + i * 18;
            const sy = pizza.y - 42 - ((t * 28 + (i + 1) * 12) % 28);
            g.lineBetween(sx, sy, sx + Math.sin(t * 5 + i) * 5, sy - 16);
          }
        }
        break;
      }

      case 'lvl3_absurd_chef': {
        const chef = this.actors.chef as Phaser.GameObjects.Image | undefined;
        const toast = this.actors.toast as Phaser.GameObjects.Image | undefined;
        if (chef) {
          chef.setAngle(Math.sin(t * 7) * 4);
          this.drawSmokePuffs(g, chef.x, floorY - 170, t);
        }
        if (toast) {
          toast.setY(floorY - 34 + Math.sin(t * 4) * 6);
        }
        break;
      }

      case 'lvl3_absurd_trash': {
        this.drawTrashCan(g, 165, floorY, true);
        this.drawSmokePuffs(g, 165, floorY - 82, t);
        const toast = this.actors.toast as Phaser.GameObjects.Image | undefined;
        if (toast) toast.setY(floorY - 36 + Math.sin(t * 4) * 5);
        break;
      }

      case 'lvl3_fixed': {
        this.drawTrashCan(g, 165, floorY, false);
        const toast = this.actors.toast as Phaser.GameObjects.Image | undefined;
        if (toast) {
          const arc = (t * 0.85) % 1;
          const tx = Phaser.Math.Linear(-20, 165, arc);
          const ty = floorY - 88 - Math.sin(arc * Math.PI) * 75 + arc * 26;
          toast.setPosition(tx, ty);
          toast.setAngle(arc * 360);
          this.drawSmokePuffs(g, tx, ty - 22, t);
        }
        break;
      }

      case 'lvl4_absurd_building': {
        const tower = this.actors.tower as Phaser.GameObjects.Image | undefined;
        const pigeon = this.actors.pigeon as Phaser.GameObjects.Image | undefined;
        if (tower) {
          const hoverY = -12 + Math.sin(t * 4.5) * 26;
          const hoverX = 45 + Math.sin(t * 1.5) * 40;
          tower.setPosition(hoverX, hoverY);
          tower.setAngle(Math.sin(t * 3.5) * 7);

          // Giant flapping cartoon speckled gray pigeon wings attached to the skyscraper!
          const flap = Math.sin(t * 11) * 34;
          for (const dir of [-1, 1]) {
            const rootX = hoverX + dir * 24;
            const rootY = hoverY - 8;
            g.lineStyle(3.5, 0x1e1b2e, 1);
            g.fillStyle(0x95a3b8, 1);
            g.beginPath();
            g.moveTo(rootX, rootY - 12);
            g.lineTo(rootX + dir * 118, rootY - 54 + flap);
            g.lineTo(rootX + dir * 104, rootY - 18 + flap * 0.75);
            g.lineTo(rootX + dir * 110, rootY + 2 + flap * 0.6);
            g.lineTo(rootX + dir * 82, rootY + 20 + flap * 0.45);
            g.lineTo(rootX, rootY + 18);
            g.closePath();
            g.fillPath();
            g.strokePath();
            // Dark gray speckles on the wings
            g.fillStyle(0x525d70, 0.9);
            g.fillCircle(rootX + dir * 48, rootY - 10 + flap * 0.35, 6);
            g.fillCircle(rootX + dir * 74, rootY - 22 + flap * 0.55, 5);
            g.fillCircle(rootX + dir * 68, rootY + 2 + flap * 0.4, 5);
          }
        }
        if (pigeon) {
          pigeon.setY(floorY + Math.abs(Math.sin(t * 5)) * -5);
        }
        break;
      }

      case 'lvl4_fixed': {
        const pigeon = this.actors.pigeon as Phaser.GameObjects.Image | undefined;
        if (pigeon) {
          const px = ((t * 140) % 580) - 290;
          const py = -45 + Math.sin(t * 7) * 18;
          pigeon.setPosition(px, py);
          pigeon.setAngle(Math.sin(t * 7) * 8);
          // Speed lines behind flying pigeon
          g.lineStyle(3, 0xffffff, 0.8);
          g.lineBetween(px - 62, py - 8, px - 102, py - 8);
          g.lineBetween(px - 56, py + 10, px - 92, py + 10);
        }
        break;
      }

      case 'lvl5_absurd_maya': {
        const maya = this.actors.maya as Phaser.GameObjects.Image | undefined;
        const cat = this.actors.cat as Phaser.GameObjects.Image | undefined;
        if (maya) {
          const bob = Math.sin(t * 4) * 3;
          maya.setY(floorY + bob);
          // Giant red cat collar with jingling gold bell on Maya's neck!
          const nx = maya.x + 2;
          const ny = floorY - 126 + bob;
          g.lineStyle(3.5, 0x1e1b2e, 1);
          g.fillStyle(0xef476f, 1);
          g.fillRoundedRect(nx - 26, ny - 6, 52, 13, 6);
          g.strokeRoundedRect(nx - 26, ny - 6, 52, 13, 6);
          // Jingling bell
          const swing = Math.sin(t * 10) * 5;
          g.fillStyle(0xffb703, 1);
          g.fillCircle(nx + swing, ny + 14, 9);
          g.strokeCircle(nx + swing, ny + 14, 9);
        }
        if (cat) {
          cat.setAngle(Math.sin(t * 3) * 3);
        }
        break;
      }

      case 'lvl5_fixed': {
        const maya = this.actors.maya as Phaser.GameObjects.Image | undefined;
        const cat = this.actors.cat as Phaser.GameObjects.Image | undefined;
        if (maya) maya.setY(floorY + Math.abs(Math.sin(t * 4)) * -4);
        if (cat) {
          const bob = Math.abs(Math.sin(t * 5)) * -5;
          cat.setY(floorY + bob);
          // Cute red collar + bell on the tabby cat!
          const cx = cat.x + 16;
          const cy = floorY - 62 + bob;
          g.lineStyle(2.5, 0x1e1b2e, 1);
          g.fillStyle(0xef476f, 1);
          g.fillRoundedRect(cx - 18, cy - 4, 36, 9, 4);
          g.strokeRoundedRect(cx - 18, cy - 4, 36, 9, 4);
          g.fillStyle(0xffb703, 1);
          g.fillCircle(cx + 8, cy + 9, 6);
          g.strokeCircle(cx + 8, cy + 9, 6);
        }
        break;
      }

      case 'lvl6_absurd_backpack': {
        const bag = this.actors.backpack as Phaser.GameObjects.Image | undefined;
        if (bag) {
          const sx = Math.sin(t * 2.2) * 110 + 60;
          const bounce = Math.abs(Math.sin(t * 10)) * -14;
          bag.setPosition(sx, floorY - 66 + bounce);
          bag.setAngle(12 + Math.sin(t * 10) * 8);
          const stride = Math.sin(t * 10) * 28;
          g.lineStyle(5, 0x1e1b2e, 1);
          g.lineBetween(sx - 14, floorY - 26 + bounce, sx - 14 + stride, floorY - 8);
          g.lineBetween(sx + 14, floorY - 26 + bounce, sx + 14 - stride, floorY - 8);
          this.drawCartoonSneaker(g, sx - 10 + stride, floorY - 6, Math.sin(t * 10) * 0.35);
          this.drawCartoonSneaker(g, sx + 18 - stride, floorY - 6, -Math.sin(t * 10) * 0.35);
        }
        break;
      }

      case 'lvl6_absurd_sidewalk': {
        const sx = Math.sin(t * 2.1) * 90 + 70;
        const bounce = Math.abs(Math.sin(t * 9)) * -12;
        g.lineStyle(3.5, 0x1e1b2e, 1);
        g.fillStyle(0xd8d2c5, 1);
        g.fillRoundedRect(sx - 68, floorY - 58 + bounce, 136, 30, 6);
        g.strokeRoundedRect(sx - 68, floorY - 58 + bounce, 136, 30, 6);
        const stride = Math.sin(t * 9) * 26;
        g.lineStyle(5, 0x1e1b2e, 1);
        g.lineBetween(sx - 20, floorY - 28 + bounce, sx - 20 + stride, floorY - 8);
        g.lineBetween(sx + 20, floorY - 28 + bounce, sx + 20 - stride, floorY - 8);
        this.drawCartoonSneaker(g, sx - 16 + stride, floorY - 6, 0.2);
        this.drawCartoonSneaker(g, sx + 24 - stride, floorY - 6, -0.2);
        break;
      }

      case 'lvl6_fixed': {
        const maya = this.actors.maya as Phaser.GameObjects.Image | undefined;
        if (maya) {
          const sx = Math.sin(t * 1.9) * 115;
          maya.setPosition(sx, floorY + Math.abs(Math.sin(t * 9)) * -11);
          maya.setAngle(7 + Math.sin(t * 9) * 5);
          // Fluttering notebook falling behind Maya
          const nx = sx - 78;
          const ny = floorY - 68 + Math.sin(t * 5) * 18;
          g.lineStyle(2.5, 0x1e1b2e, 1);
          g.fillStyle(0x3a86ff, 1);
          g.fillRect(nx - 14, ny - 18, 28, 34);
          g.strokeRect(nx - 14, ny - 18, 28, 34);
        }
        break;
      }

      case 'lvl7_absurd_tourist': {
        const tourist = this.actors.tourist as Phaser.GameObjects.Image | undefined;
        if (tourist) {
          const bob = Math.sin(t * 4) * 3;
          tourist.setY(floorY + bob);
          this.drawChefHat(g, tourist.x, floorY - 204 + bob, 1.15);
        }
        break;
      }

      case 'lvl7_absurd_pizza': {
        const pizza = this.actors.pizza as Phaser.GameObjects.Image | undefined;
        if (pizza) {
          const bob = Math.sin(t * 4.5) * 5;
          pizza.setY(floorY - 42 + bob);
          this.drawChefHat(g, pizza.x, floorY - 76 + bob, 0.95);
        }
        break;
      }

      case 'lvl7_fixed': {
        const chef = this.actors.chef as Phaser.GameObjects.Image | undefined;
        const pizza = this.actors.pizza as Phaser.GameObjects.Image | undefined;
        const tourist = this.actors.tourist as Phaser.GameObjects.Image | undefined;
        if (chef) chef.setY(floorY + Math.abs(Math.sin(t * 4.5)) * -5);
        if (pizza) {
          pizza.setPosition(Math.sin(t * 2.5) * 28, floorY - 58 + Math.sin(t * 5) * 4);
        }
        if (tourist) tourist.setY(floorY + Math.abs(Math.sin(t * 4.5 + 1)) * -5);
        break;
      }
    }
  }
}
