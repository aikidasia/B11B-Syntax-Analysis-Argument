import Phaser from 'phaser';
import { deskBus } from '../events';
import type { ConnotationLevel, PublishResult, ScreenMode } from '../types';

interface FloatingBubble {
  container: Phaser.GameObjects.Container;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  phase: number;
}

interface DustMote {
  gfx: Phaser.GameObjects.Arc;
  baseX: number;
  baseY: number;
  speed: number;
  amp: number;
  phase: number;
}

const LEVEL_COLORS: Record<ConnotationLevel, number> = {
  [-2]: 0x0ea5e9,
  [-1]: 0x38bdf8,
  [0]: 0xd4a44a,
  [1]: 0xf59e0b,
  [2]: 0xf97316,
};

export class StudioScene extends Phaser.Scene {
  private bgImage!: Phaser.GameObjects.Image;
  private ambientWash!: Phaser.GameObjects.Rectangle;
  private vignetteTop!: Phaser.GameObjects.Rectangle;

  private avatarGroup!: Phaser.GameObjects.Container;
  private avatarOuterGlow!: Phaser.GameObjects.Arc;
  private avatarInnerGlow!: Phaser.GameObjects.Arc;
  private avatarBackDisc!: Phaser.GameObjects.Arc;
  private avatarSprite!: Phaser.GameObjects.Sprite;
  private avatarRim!: Phaser.GameObjects.Arc;
  private avatarMaskShape!: Phaser.GameObjects.Graphics;

  private stampSprite!: Phaser.GameObjects.Image;
  private stampLabel!: Phaser.GameObjects.Text;

  private dustMotes: DustMote[] = [];
  private bubbles: FloatingBubble[] = [];
  private currentLevel: ConnotationLevel = 0;
  private currentScreen: ScreenMode = 'title';
  private pulseTime = 0;

  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;
  private onScreenChangeBound?: (screen: ScreenMode) => void;
  private onSliderChangeBound?: (level: ConnotationLevel) => void;
  private onRoundStartBound?: (_idx: number, initialLevel: ConnotationLevel) => void;
  private onPublishBound?: (result: PublishResult) => void;

  constructor() {
    super({ key: 'StudioScene' });
  }

  preload(): void {
    this.load.image('editorial_desk', 'assets/backgrounds/editorial_desk.png');
    this.load.spritesheet('editor_avatar', 'assets/sprites/editor_avatar_sheet_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.image('rubber_stamp', 'assets/sprites/rubber_stamp.png');
  }

  create(): void {
    this.dustMotes = [];
    this.bubbles = [];
    this.currentLevel = 0;
    this.currentScreen = 'title';
    this.pulseTime = 0;

    const w = this.scale.width;
    const h = this.scale.height;

    // 1. Background desk image
    this.bgImage = this.add.image(w / 2, h / 2, 'editorial_desk').setDepth(0);

    // 2. Dynamic warm-to-cool ambient wash
    this.ambientWash = this.add
      .rectangle(w / 2, h / 2, w, h, LEVEL_COLORS[0], 0.1)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(1);

    // Subtle dark scrim for crisp UI legibility
    this.vignetteTop = this.add
      .rectangle(w / 2, h / 2, w, h, 0x0b121c, 0.24)
      .setDepth(2);

    // 3. Ambient floating lamp dust motes
    for (let i = 0; i < 20; i++) {
      const bx = Phaser.Math.Between(30, Math.max(100, w - 30));
      const by = Phaser.Math.Between(30, Math.max(100, h - 30));
      const radius = Phaser.Math.FloatBetween(1.4, 3.2);
      const alpha = Phaser.Math.FloatBetween(0.14, 0.42);
      const mote = this.add.circle(bx, by, radius, 0xfde68a, alpha).setDepth(3);
      this.dustMotes.push({
        gfx: mote,
        baseX: bx / Math.max(1, w),
        baseY: by / Math.max(1, h),
        speed: Phaser.Math.FloatBetween(0.45, 1.1),
        amp: Phaser.Math.FloatBetween(8, 22),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }

    // 4. Editorial Copy Chief Glowing Avatar Badge
    this.avatarGroup = this.add.container(120, h * 0.5).setDepth(10);
    this.avatarOuterGlow = this.add.circle(0, 0, 96, LEVEL_COLORS[0], 0.2);
    this.avatarInnerGlow = this.add.circle(0, 0, 78, LEVEL_COLORS[0], 0.34);
    this.avatarBackDisc = this.add.circle(0, 0, 68, 0x162133, 1);

    // Bust sits in lower half of 512x512 cell, so shift y upward to center head & shoulders inside circular frame
    this.avatarSprite = this.add.sprite(0, -50, 'editor_avatar', 0).setOrigin(0.5, 0.5);
    this.avatarSprite.setScale(0.45);

    this.avatarRim = this.add.circle(0, 0, 68, 0x000000, 0).setStrokeStyle(4, 0xd4a44a, 1);

    this.avatarGroup.add([
      this.avatarOuterGlow,
      this.avatarInnerGlow,
      this.avatarBackDisc,
      this.avatarSprite,
      this.avatarRim,
    ]);

    // Circular mask so the bust portrait fits cleanly inside the editorial medallion
    this.avatarMaskShape = this.make.graphics({ x: 0, y: 0 }, false);
    const mask = this.avatarMaskShape.createGeometryMask();
    this.avatarSprite.setMask(mask);

    this.avatarGroup.setVisible(false);

    // 5. Rubber Stamp prop + imprint label (animated on publish)
    this.stampSprite = this.add
      .image(w * 0.85, h * 0.25, 'rubber_stamp')
      .setDepth(25)
      .setScale(0.55)
      .setAlpha(0);

    this.stampLabel = this.add
      .text(w * 0.5, h * 0.45, 'PUBLISHED', {
        fontFamily: 'EditorialSerif, Georgia, serif',
        fontSize: '36px',
        color: '#10b981',
        stroke: '#0f172a',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(24)
      .setAlpha(0)
      .setAngle(-8);

    // Subscribe to events
    this.onResizeBound = () => this.layoutScene();
    this.scale.on('resize', this.onResizeBound);

    this.onScreenChangeBound = (screen) => {
      this.currentScreen = screen;
      this.layoutScene();
      requestAnimationFrame(() => this.layoutScene());
    };
    this.onSliderChangeBound = (level) => {
      this.setToneLevel(level, true);
    };
    this.onRoundStartBound = (_idx, initialLevel) => {
      this.setToneLevel(initialLevel, false);
      this.avatarSprite.setFrame(0);
    };
    this.onPublishBound = (result) => {
      this.playPublishJuice(result);
    };

    deskBus.on('screen:change', this.onScreenChangeBound);
    deskBus.on('slider:change', this.onSliderChangeBound);
    deskBus.on('round:start', this.onRoundStartBound);
    deskBus.on('headline:publish', this.onPublishBound);

    this.events.once('shutdown', () => {
      if (this.onResizeBound) this.scale.off('resize', this.onResizeBound);
      if (this.onScreenChangeBound) deskBus.off('screen:change', this.onScreenChangeBound);
      if (this.onSliderChangeBound) deskBus.off('slider:change', this.onSliderChangeBound);
      if (this.onRoundStartBound) deskBus.off('round:start', this.onRoundStartBound);
      if (this.onPublishBound) deskBus.off('headline:publish', this.onPublishBound);
      this.avatarMaskShape?.destroy();
    });

    this.layoutScene();
  }

  private layoutScene(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    // Cover-scale background
    if (this.bgImage && this.bgImage.width > 0) {
      const scale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
      this.bgImage.setPosition(w / 2, h / 2).setScale(scale);
    }

    this.ambientWash?.setPosition(w / 2, h / 2).setSize(w, h);
    this.vignetteTop?.setPosition(w / 2, h / 2).setSize(w, h);

    // Position Copy Chief Avatar centered inside #avatar-slot when playing
    const slotEl = document.getElementById('avatar-slot');
    const showAvatar = this.currentScreen === 'playing' && slotEl && slotEl.offsetParent !== null;

    if (showAvatar && slotEl) {
      const rect = slotEl.getBoundingClientRect();
      const compact = h <= 480;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const badgeScale = compact ? 0.62 : Math.min(1.0, Math.max(0.75, rect.width / 170));

      this.avatarGroup.setVisible(true);
      this.avatarGroup.setPosition(cx, cy).setScale(badgeScale);

      // Keep circular geometry mask aligned with avatar container
      this.avatarMaskShape.clear();
      this.avatarMaskShape.fillStyle(0xffffff, 1);
      this.avatarMaskShape.fillCircle(cx, cy, 66 * badgeScale);
    } else {
      this.avatarGroup?.setVisible(false);
    }
  }

  private setToneLevel(level: ConnotationLevel, animate: boolean): void {
    this.currentLevel = level;
    const color = LEVEL_COLORS[level];

    this.ambientWash.setFillStyle(color, level === 0 ? 0.06 : 0.14);
    this.avatarOuterGlow.setFillStyle(color, 0.22);
    this.avatarInnerGlow.setFillStyle(color, 0.36);
    this.avatarRim.setStrokeStyle(4, color, 1);

    // Subtle expression preview while calibrating
    if (level <= -1) {
      this.avatarSprite.setFrame(2); // analytical / raised eyebrow
    } else if (level >= 2) {
      this.avatarSprite.setFrame(1); // warm beaming smile
    } else {
      this.avatarSprite.setFrame(0); // calm focused
    }

    if (animate && this.avatarGroup.visible) {
      this.tweens.killTweensOf(this.avatarSprite);
      this.avatarSprite.setScale(0.45);
      this.tweens.add({
        targets: this.avatarSprite,
        scale: 0.42,
        duration: 150,
        ease: 'Back.easeOut',
      });

      const previewEmoji = level <= -1 ? '❄️' : level >= 1 ? '☀️' : '⚖️';
      this.spawnReactionBubble(
        this.avatarGroup.x + Phaser.Math.Between(-35, 35),
        this.avatarGroup.y - 52,
        previewEmoji,
        color
      );
    }
  }

  private playPublishJuice(result: PublishResult): void {
    const w = this.scale.width;
    const h = this.scale.height;

    const feedbackColor = result.hit ? 0x10b981 : 0xef4444;
    this.avatarOuterGlow.setFillStyle(feedbackColor, 0.32);
    this.avatarInnerGlow.setFillStyle(feedbackColor, 0.48);
    this.avatarRim.setStrokeStyle(5, feedbackColor, 1);
    this.avatarSprite.setFrame(result.hit ? 1 : 3);

    // Avatar pop / recoil
    if (this.avatarGroup.visible) {
      this.tweens.add({
        targets: this.avatarGroup,
        y: this.avatarGroup.y + (result.hit ? -10 : 8),
        duration: 120,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
    }

    // Rubber stamp slam
    const stampX = w * 0.84;
    const stampY = h * 0.28;
    this.tweens.killTweensOf(this.stampSprite);
    this.stampSprite
      .setPosition(stampX, stampY - 70)
      .setScale(0.75)
      .setAlpha(1)
      .setAngle(14);

    this.tweens.add({
      targets: this.stampSprite,
      y: stampY,
      scale: 0.52,
      angle: -6,
      duration: 140,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        // Ink imprint pop
        this.tweens.killTweensOf(this.stampLabel);
        this.stampLabel
          .setText(result.hit ? (result.exactPeak ? 'PERFECT!' : 'PUBLISHED') : 'BACKLASH!')
          .setColor(result.hit ? '#34d399' : '#f87171')
          .setPosition(stampX - 24, stampY + 46)
          .setScale(1.25)
          .setAlpha(0.95);

        this.tweens.add({
          targets: this.stampLabel,
          scale: 1,
          alpha: 0,
          y: stampY + 26,
          duration: 1050,
          delay: 260,
          ease: 'Cubic.easeOut',
        });

        this.tweens.add({
          targets: this.stampSprite,
          y: stampY - 35,
          alpha: 0,
          duration: 360,
          delay: 220,
          ease: 'Quad.easeOut',
        });
      },
    });

    // Subtle camera shake on mismatch
    if (!result.hit) {
      this.cameras.main.shake(220, 0.0045);
    }

    // Spawn burst of floating emoji reaction bubbles
    const emojis = result.hit
      ? ['👏', '📰', '⭐', '🔥', '💡']
      : ['😠', '📉', '🤨', '💢', '😬'];

    const originX = this.avatarGroup.visible ? this.avatarGroup.x : w * 0.22;
    const originY = this.avatarGroup.visible ? this.avatarGroup.y - 40 : h * 0.35;

    for (let i = 0; i < 6; i++) {
      const emoji = emojis[i % emojis.length];
      this.time.delayedCall(i * 65, () => {
        this.spawnReactionBubble(
          originX + Phaser.Math.Between(-55, 75),
          originY + Phaser.Math.Between(-25, 25),
          emoji,
          feedbackColor
        );
      });
    }
  }

  private spawnReactionBubble(x: number, y: number, emoji: string, borderColor: number): void {
    const container = this.add.container(x, y).setDepth(22);
    const bg = this.add.circle(0, 0, 20, 0x0f172a, 0.88).setStrokeStyle(2, borderColor, 0.9);
    const label = this.add
      .text(0, 1, emoji, {
        fontSize: '20px',
      })
      .setOrigin(0.5);

    container.add([bg, label]);
    container.setScale(0.2);

    this.tweens.add({
      targets: container,
      scale: 1,
      duration: 180,
      ease: 'Back.easeOut',
    });

    this.bubbles.push({
      container,
      vx: Phaser.Math.FloatBetween(-18, 18),
      vy: Phaser.Math.FloatBetween(-65, -42),
      age: 0,
      maxAge: Phaser.Math.FloatBetween(1.1, 1.55),
      phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
    });
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.pulseTime += dt;

    // Gentle aura pulse on Copy Chief avatar
    if (this.avatarGroup?.visible) {
      const pulse = 1 + Math.sin(this.pulseTime * 2.8) * 0.06;
      this.avatarOuterGlow.setScale(pulse);
      this.avatarInnerGlow.setScale(1 + Math.sin(this.pulseTime * 2.8 + 0.8) * 0.04);
    }

    // Drift dust motes
    const w = this.scale.width;
    const h = this.scale.height;
    for (const m of this.dustMotes) {
      m.gfx.x = m.baseX * w + Math.sin(this.pulseTime * m.speed + m.phase) * m.amp;
      m.gfx.y = m.baseY * h + Math.cos(this.pulseTime * m.speed * 0.8 + m.phase) * (m.amp * 0.6);
    }

    // Update floating emoji bubbles
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.age += dt;
      b.container.x += (b.vx + Math.sin(this.pulseTime * 4 + b.phase) * 14) * dt;
      b.container.y += b.vy * dt;

      const t = b.age / b.maxAge;
      if (t > 0.6) {
        b.container.setAlpha(Math.max(0, 1 - (t - 0.6) / 0.4));
      }

      if (b.age >= b.maxAge) {
        b.container.destroy();
        this.bubbles.splice(i, 1);
      }
    }
  }
}
