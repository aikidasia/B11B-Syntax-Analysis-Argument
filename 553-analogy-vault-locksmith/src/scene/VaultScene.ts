import Phaser from 'phaser';
import type { VaultController } from '../game/VaultController';
import type { VaultPuzzle } from '../types';

export class VaultScene extends Phaser.Scene {
  private controller!: VaultController;
  private bg!: Phaser.GameObjects.Image;
  private leftGearLarge!: Phaser.GameObjects.Image;
  private leftGearSmall!: Phaser.GameObjects.Image;
  private rightGearLarge!: Phaser.GameObjects.Image;
  private rightGearSmall!: Phaser.GameObjects.Image;
  private fulcrumBase!: Phaser.GameObjects.Image;
  private leftBolt!: Phaser.GameObjects.Image;
  private rightBolt!: Phaser.GameObjects.Image;
  private rustBadge!: Phaser.GameObjects.Image;
  private beamContainer!: Phaser.GameObjects.Container;
  private beamGlow!: Phaser.GameObjects.Graphics;
  private pivotHalo!: Phaser.GameObjects.Arc;
  private sparkEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private rustEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;

  private gearBoost = 0;
  private targetBeamAngle = -8;
  private currentBeamAngle = -8;
  private boltRetract = 0;
  private targetBoltRetract = 0;
  private isRustedVisual = false;
  private activeAccent = 0xffbe4f;
  private boundResize?: (gameSize: Phaser.Structs.Size) => void;
  private unsubEvents: Array<() => void> = [];

  constructor() {
    super({ key: 'VaultScene' });
  }

  setController(controller: VaultController): void {
    this.controller = controller;
  }

  preload(): void {
    if (!this.textures.exists('vault_bg')) {
      this.load.image('vault_bg', 'assets/backgrounds/vault_bg.png');
    }
    if (!this.textures.exists('gear_brass')) {
      this.load.image('gear_brass', 'assets/sprites/gear_brass.png');
    }
    if (!this.textures.exists('bolt_brass')) {
      this.load.image('bolt_brass', 'assets/sprites/bolt_brass.png');
    }
    if (!this.textures.exists('fulcrum_base')) {
      this.load.image('fulcrum_base', 'assets/sprites/fulcrum_base.png');
    }
    if (!this.textures.exists('rust_badge')) {
      this.load.image('rust_badge', 'assets/sprites/rust_badge.png');
    }
  }

  create(): void {
    this.gearBoost = 0;
    this.targetBeamAngle = -7;
    this.currentBeamAngle = -7;
    this.boltRetract = 0;
    this.targetBoltRetract = 0;
    this.isRustedVisual = false;
    this.activeAccent = 0xffbe4f;

    // Create crisp spark texture once
    if (!this.textures.exists('spark_dot')) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0xffffff, 1);
      g.fillCircle(8, 8, 7);
      g.generateTexture('spark_dot', 16, 16);
      g.destroy();
    }

    // 1. Full-bleed background
    this.bg = this.add.image(0, 0, 'vault_bg').setOrigin(0.5, 0.5).setDepth(0);

    // 2. Ambient interlocking brass clockwork gears behind the cylinders
    this.leftGearLarge = this.add.image(0, 0, 'gear_brass').setDepth(2).setAlpha(0.52);
    this.leftGearSmall = this.add.image(0, 0, 'gear_brass').setDepth(2).setAlpha(0.42);
    this.rightGearLarge = this.add.image(0, 0, 'gear_brass').setDepth(2).setAlpha(0.52);
    this.rightGearSmall = this.add.image(0, 0, 'gear_brass').setDepth(2).setAlpha(0.42);

    // 3. Heavy sliding brass locking bolts (left & right)
    this.leftBolt = this.add.image(0, 0, 'bolt_brass').setOrigin(0.5, 0.5).setDepth(4);
    this.rightBolt = this.add.image(0, 0, 'bolt_brass').setOrigin(0.5, 0.5).setFlipX(true).setDepth(4);

    // 4. Balance Scale Beam (tilts left when waiting for bridge, levels when locked)
    this.beamContainer = this.add.container(0, 0).setDepth(5);
    const beamGraphic = this.add.graphics();
    // Draw machined brass balance bar centered at (0,0)
    beamGraphic.fillStyle(0x2c1e10, 0.95);
    beamGraphic.fillRoundedRect(-270, -14, 540, 28, 10);
    beamGraphic.fillStyle(0xc6923a, 1);
    beamGraphic.fillRoundedRect(-264, -10, 528, 20, 8);
    beamGraphic.fillStyle(0xf3d285, 0.85);
    beamGraphic.fillRoundedRect(-256, -7, 512, 6, 3);
    // Rivets along the beam
    beamGraphic.fillStyle(0x4d3214, 1);
    for (let x = -230; x <= 230; x += 46) {
      beamGraphic.fillCircle(x, 0, 3.2);
    }
    this.beamGlow = this.add.graphics();
    this.beamContainer.add([beamGraphic, this.beamGlow]);
    this.redrawBeamGlow(0xffbe4f, 0.35);

    // 5. Central Balance Scale Fulcrum Pedestal
    this.fulcrumBase = this.add.image(0, 0, 'fulcrum_base').setOrigin(0.5, 0.25).setDepth(6);
    this.pivotHalo = this.add.circle(0, 0, 26, 0x57e2ff, 0.22).setDepth(7);

    // 6. Rusted Padlock Emblem (shown on rusted vaults)
    this.rustBadge = this.add
      .image(0, 0, 'rust_badge')
      .setOrigin(0.5, 0.5)
      .setDepth(8)
      .setVisible(false);

    // 7. Particle emitters for brass sparks and rust flakes
    this.sparkEmitter = this.add
      .particles(0, 0, 'spark_dot', {
        speed: { min: 60, max: 240 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.75, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: { min: 320, max: 680 },
        gravityY: 160,
        blendMode: 'ADD',
        emitting: false,
      })
      .setDepth(12);

    this.rustEmitter = this.add
      .particles(0, 0, 'spark_dot', {
        speed: { min: 50, max: 180 },
        angle: { min: 190, max: 350 },
        scale: { start: 0.9, end: 0.1 },
        alpha: { start: 0.95, end: 0 },
        tint: [0xd86532, 0x9b3e18, 0xf29f58],
        lifespan: { min: 400, max: 760 },
        gravityY: 320,
        emitting: false,
      })
      .setDepth(12);

    // Initial layout & resize listener
    this.layout(this.scale.width, this.scale.height);
    this.boundResize = (size: Phaser.Structs.Size) => {
      this.layout(size.width, size.height);
    };
    this.scale.on('resize', this.boundResize);

    this.bindControllerEvents();

    this.events.once('shutdown', () => {
      if (this.boundResize) {
        this.scale.off('resize', this.boundResize);
      }
      for (const unsub of this.unsubEvents) {
        unsub();
      }
      this.unsubEvents = [];
    });
  }

  private bindControllerEvents(): void {
    if (!this.controller) return;

    const onTumblerTurn = (delta: number) => {
      this.gearBoost = delta > 0 ? 3.2 : -3.2;
    };

    const onBridgeLocked = (accentColor: number) => {
      this.activeAccent = accentColor;
      this.targetBeamAngle = 0;
      this.gearBoost = 4.5;
      this.redrawBeamGlow(accentColor, 0.85);
      this.pivotHalo.setFillStyle(accentColor, 0.42);
      this.sparkEmitter.setParticleTint(accentColor);
      this.sparkEmitter.explode(22, this.fulcrumBase.x, this.fulcrumBase.y);
    };

    const onErrorClank = () => {
      this.cameras.main.shake(220, 0.006);
      this.targetBeamAngle = this.controller.getSnapshot().selectedBridge ? 5 : -10;
      this.gearBoost = -5.5;
      this.redrawBeamGlow(0xff5c5c, 0.8);
      this.sparkEmitter.setParticleTint(0xff6b4a);
      this.sparkEmitter.explode(16, this.scale.width * 0.68, this.scale.height * 0.48);
      this.time.delayedCall(520, () => {
        if (!this.scene?.isActive()) return;
        const snap = this.controller.getSnapshot();
        this.targetBeamAngle = snap.selectedBridge ? 0 : -7;
        this.redrawBeamGlow(this.activeAccent, snap.selectedBridge ? 0.8 : 0.35);
      });
    };

    const onRustCrack = () => {
      this.cameras.main.shake(180, 0.0045);
      this.gearBoost = 5.0;
      this.rustEmitter.explode(26, this.rustBadge.x, this.rustBadge.y);
      this.tweens.add({
        targets: this.rustBadge,
        angle: { from: -12, to: 12 },
        scaleX: this.rustBadge.scaleX * 0.88,
        scaleY: this.rustBadge.scaleY * 0.88,
        duration: 180,
        yoyo: true,
      });
    };

    const onRustScramble = () => {
      this.gearBoost = -8.5;
      this.rustEmitter.explode(14, this.scale.width * 0.72, this.scale.height * 0.48);
    };

    const onVaultUnlock = (accentColor: number) => {
      this.activeAccent = 0x52f09c;
      this.targetBeamAngle = 0;
      this.targetBoltRetract = 1;
      this.gearBoost = 9.0;
      this.redrawBeamGlow(0x52f09c, 0.95);
      this.pivotHalo.setFillStyle(0x52f09c, 0.55);

      if (this.isRustedVisual) {
        this.rustEmitter.explode(34, this.rustBadge.x, this.rustBadge.y);
        this.rustBadge.setVisible(false);
      }

      this.sparkEmitter.setParticleTint([0xffe082, accentColor, 0x52f09c]);
      this.sparkEmitter.explode(34, this.fulcrumBase.x, this.fulcrumBase.y);
      this.sparkEmitter.explode(20, this.leftBolt.x, this.leftBolt.y);
      this.sparkEmitter.explode(20, this.rightBolt.x, this.rightBolt.y);
    };

    const onVaultLoaded = (puzzle: VaultPuzzle) => {
      this.isRustedVisual = puzzle.isRusted;
      this.targetBoltRetract = 0;
      this.targetBeamAngle = -7;
      this.activeAccent = puzzle.isRusted ? 0xd86532 : 0xffbe4f;
      this.redrawBeamGlow(this.activeAccent, 0.35);
      this.pivotHalo.setFillStyle(0x57e2ff, 0.24);
      this.rustBadge.setVisible(puzzle.isRusted);
      this.layout(this.scale.width, this.scale.height);
    };

    this.controller.on('tumblerTurn', onTumblerTurn);
    this.controller.on('bridgeLocked', onBridgeLocked);
    this.controller.on('errorClank', onErrorClank);
    this.controller.on('rustCrack', onRustCrack);
    this.controller.on('rustScramble', onRustScramble);
    this.controller.on('vaultUnlock', onVaultUnlock);
    this.controller.on('vaultLoaded', onVaultLoaded);

    this.unsubEvents.push(
      () => this.controller.off('tumblerTurn', onTumblerTurn),
      () => this.controller.off('bridgeLocked', onBridgeLocked),
      () => this.controller.off('errorClank', onErrorClank),
      () => this.controller.off('rustCrack', onRustCrack),
      () => this.controller.off('rustScramble', onRustScramble),
      () => this.controller.off('vaultUnlock', onVaultUnlock),
      () => this.controller.off('vaultLoaded', onVaultLoaded)
    );
  }

  private redrawBeamGlow(color: number, alpha: number): void {
    this.beamGlow.clear();
    this.beamGlow.fillStyle(color, alpha);
    this.beamGlow.fillRoundedRect(-248, -3, 496, 6, 3);
  }

  private layout(w: number, h: number): void {
    if (!this.bg) return;
    const cx = w * 0.5;
    const cy = h * 0.48;

    // Cover-scale background
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bg.setPosition(cx, h * 0.5).setScale(bgScale);

    // Responsive scale factor for mechanical assembly
    const unit = Math.min(w / 1280, h / 720);
    const gearScale = Math.max(0.42, unit * 0.92);

    this.leftGearLarge.setPosition(cx - w * 0.28, cy + h * 0.02).setScale(gearScale);
    this.leftGearSmall.setPosition(cx - w * 0.16, cy - h * 0.14).setScale(gearScale * 0.58);
    this.rightGearLarge.setPosition(cx + w * 0.28, cy + h * 0.02).setScale(gearScale);
    this.rightGearSmall.setPosition(cx + w * 0.16, cy - h * 0.14).setScale(gearScale * 0.58);

    // Fulcrum & balance beam centered in vault stage
    const fulcrumScale = Math.max(0.32, unit * 0.62);
    const pivotY = cy + h * 0.03;
    this.fulcrumBase.setPosition(cx, pivotY).setScale(fulcrumScale);
    this.pivotHalo.setPosition(cx, pivotY).setScale(Math.max(0.55, unit));

    const beamScale = Math.max(0.52, Math.min(1.15, (w * 0.56) / 540));
    this.beamContainer.setPosition(cx, pivotY).setScale(beamScale);

    // Heavy horizontal locking bolts at left/right flanks of the central vault
    const boltScale = Math.max(0.28, unit * 0.52);
    const boltY = cy - h * 0.22;
    const retractPx = this.boltRetract * Math.max(46, w * 0.085);
    this.leftBolt.setPosition(cx - w * 0.24 - retractPx, boltY).setScale(boltScale);
    this.rightBolt.setPosition(cx + w * 0.24 + retractPx, boltY).setScale(boltScale);

    // Rust padlock badge near upper-right tumbler flank
    const rustScale = Math.max(0.22, unit * 0.34);
    this.rustBadge.setPosition(cx + w * 0.36, cy - h * 0.22).setScale(rustScale);
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);

    // Advance controller timers during live play
    this.controller?.stepTime(dt);

    // Smooth gear rotation with mechanical boost decay
    this.gearBoost *= Math.pow(0.06, dt);
    const baseSpeed = 0.22 + this.gearBoost;
    this.leftGearLarge.rotation += baseSpeed * dt;
    this.leftGearSmall.rotation -= baseSpeed * 1.65 * dt;
    this.rightGearLarge.rotation -= baseSpeed * dt;
    this.rightGearSmall.rotation += baseSpeed * 1.65 * dt;

    // Smooth balance beam tilt/leveling
    this.currentBeamAngle += (this.targetBeamAngle - this.currentBeamAngle) * Math.min(1, dt * 8);
    this.beamContainer.setAngle(this.currentBeamAngle);

    // Subtle pivot halo pulse
    const pulse = 0.22 + 0.12 * Math.sin(_time * 0.004);
    this.pivotHalo.setAlpha(pulse + (this.targetBoltRetract > 0 ? 0.28 : 0));

    // Smooth heavy bolt retraction when vault unlocks
    const prevRetract = this.boltRetract;
    this.boltRetract += (this.targetBoltRetract - this.boltRetract) * Math.min(1, dt * 6.5);
    if (Math.abs(this.boltRetract - prevRetract) > 0.001) {
      const w = this.scale.width;
      const cx = w * 0.5;
      const retractPx = this.boltRetract * Math.max(46, w * 0.085);
      this.leftBolt.x = cx - w * 0.24 - retractPx;
      this.rightBolt.x = cx + w * 0.24 + retractPx;
    }
  }
}
