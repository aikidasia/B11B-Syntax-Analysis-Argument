import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { CATEGORY_META, LogicCategory } from '../types';

export interface HighwayEvents {
  'scene-ready': () => void;
  'roadblock-spawned': (exampleText: string) => void;
  'roadblock-cleared': () => void;
  'traffic-surge-complete': () => void;
}

type VehicleState = 'driving' | 'waiting' | 'surging' | 'uturn' | 'returning';

interface VehicleEntity {
  sprite: Phaser.GameObjects.Image;
  brakeGlow: Phaser.GameObjects.Arc;
  lane: number;
  speed: number;
  baseSpeed: number;
  state: VehicleState;
  uturnProgress: number;
  uturnStartY: number;
}

interface ActiveRoadblock {
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Arc;
  lane: number;
  x: number;
  y: number;
  pulseTime: number;
  exampleText: string;
}

const CAR_KEYS = ['car_teal', 'car_coral', 'car_purple', 'car_green', 'car_amber'];

export class HighwayScene extends Phaser.Scene {
  public readonly bus = new EventEmitter<HighwayEvents>();

  private backdrop!: Phaser.GameObjects.TileSprite;
  private roadGraphics!: Phaser.GameObjects.Graphics;
  private bridgeContainer!: Phaser.GameObjects.Container;
  private bridgeDeckRect!: Phaser.GameObjects.Rectangle;
  private bridgeBorderRect!: Phaser.GameObjects.Rectangle;
  private bridgeStripeGraphics!: Phaser.GameObjects.Graphics;
  private bridgeLabel!: Phaser.GameObjects.Text;
  private gapPulseGraphics!: Phaser.GameObjects.Graphics;
  private rampLeftLabel!: Phaser.GameObjects.Text;
  private rampRightLabel!: Phaser.GameObjects.Text;
  private uturnLabel!: Phaser.GameObjects.Text;

  private vehicles: VehicleEntity[] = [];
  private roadblock: ActiveRoadblock | null = null;
  private spawnTimer = 0;
  private gapPulsePhase = 0;

  // Layout geometry computed on resize
  private roadY = 360;
  private roadHeight = 168;
  private laneSpacing = 52;
  private gapLeftX = 520;
  private gapRightX = 760;
  private gapCenterX = 640;
  private uturnRadius = 72;

  // Gameplay visual state
  private demoMode = true;
  private bridgeOpen = true;
  private bridgeColor = 0x0d9488;
  private surgeTimer = 0;
  private pendingSurgeCallback = false;
  private roadblockScheduleTimer = -1;
  private pendingRoadblockText = '';

  constructor() {
    super('HighwayScene');
  }

  public preload(): void {
    this.load.image('highway_backdrop', 'assets/backgrounds/highway_backdrop.png');
    this.load.image('car_teal', 'assets/sprites/car_teal.png');
    this.load.image('car_coral', 'assets/sprites/car_coral.png');
    this.load.image('car_purple', 'assets/sprites/car_purple.png');
    this.load.image('car_green', 'assets/sprites/car_green.png');
    this.load.image('car_amber', 'assets/sprites/car_amber.png');
    this.load.image('roadblock_hazard', 'assets/sprites/roadblock_hazard.png');
  }

  public create(): void {
    // Reset per-run fields safely for singleton scene restarts
    this.vehicles = [];
    this.roadblock = null;
    this.spawnTimer = 0;
    this.gapPulsePhase = 0;
    this.demoMode = true;
    this.bridgeOpen = true;
    this.surgeTimer = 0;
    this.pendingSurgeCallback = false;
    this.roadblockScheduleTimer = -1;

    if (!this.textures.exists('particle_dot')) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0xffffff, 1);
      g.fillCircle(8, 8, 8);
      g.generateTexture('particle_dot', 16, 16);
      g.destroy();
    }

    const { width, height } = this.scale;

    this.backdrop = this.add.tileSprite(0, 0, width, height, 'highway_backdrop').setOrigin(0, 0);
    this.backdrop.setAlpha(0.95);

    this.roadGraphics = this.add.graphics();
    this.gapPulseGraphics = this.add.graphics();

    // Ramp & U-turn architectural labels
    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#f8fafc',
      backgroundColor: '#1e293b',
      padding: { x: 8, y: 3 },
    };
    this.rampLeftLabel = this.add.text(0, 0, 'P1 EXIT RAMP  ▶', labelStyle).setOrigin(1, 0.5).setDepth(5);
    this.rampRightLabel = this.add.text(0, 0, '▶  P2 ENTRY RAMP', labelStyle).setOrigin(0, 0.5).setDepth(5);
    this.uturnLabel = this.add.text(0, 0, '↺ LOGICAL U-TURN LOOP', {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#991b1b',
      backgroundColor: '#fee2e2',
      padding: { x: 7, y: 2 },
    }).setOrigin(0.5, 0.5).setDepth(5);

    // Dynamic Transition Bridge Deck
    this.bridgeContainer = this.add.container(0, 0).setDepth(6);
    this.bridgeBorderRect = this.add.rectangle(0, 0, 220, 164, 0x0d9488, 1);
    this.bridgeDeckRect = this.add.rectangle(0, 0, 212, 152, 0x263447, 1);
    this.bridgeStripeGraphics = this.add.graphics();
    this.bridgeLabel = this.add.text(0, 0, '; moreover,', {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: '#0d9488',
      padding: { x: 10, y: 4 },
    }).setOrigin(0.5, 0.5);

    this.bridgeContainer.add([
      this.bridgeBorderRect,
      this.bridgeDeckRect,
      this.bridgeStripeGraphics,
      this.bridgeLabel,
    ]);

    this.layoutScene(width, height);
    this.setDemoMode(true);

    // Seed initial traffic so the live title world is immediately lively
    for (let i = 0; i < 6; i++) {
      this.spawnVehicle(i % 3, (width / 6) * i + 40);
    }

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
    });

    this.bus.emit('scene-ready');
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.layoutScene(gameSize.width, gameSize.height);
  }

  private layoutScene(width: number, height: number): void {
    this.backdrop.setSize(width, height);
    const scaleBg = Math.max(width / 2048, height / 1024, 0.75);
    this.backdrop.setTileScale(scaleBg, scaleBg);

    const compact = height < 460;
    this.roadY = compact ? Math.round(height * 0.54) : Math.round(height * 0.53);
    this.roadHeight = compact ? 114 : Math.min(168, Math.max(126, Math.round(height * 0.23)));
    this.laneSpacing = this.roadHeight / 3;

    const gapWidth = Math.min(250, Math.max(150, Math.round(width * 0.2)));
    this.gapCenterX = Math.round(width * 0.5);
    this.gapLeftX = this.gapCenterX - Math.round(gapWidth / 2);
    this.gapRightX = this.gapCenterX + Math.round(gapWidth / 2);
    this.uturnRadius = compact ? 42 : Math.min(72, Math.max(48, Math.round(height * 0.095)));

    this.drawHighwayGeometry(width);

    this.rampLeftLabel.setPosition(this.gapLeftX - 12, this.roadY - this.roadHeight / 2 - 14);
    this.rampRightLabel.setPosition(this.gapRightX + 12, this.roadY - this.roadHeight / 2 - 14);
    this.uturnLabel.setPosition(
      this.gapLeftX - 16,
      this.roadY + this.roadHeight / 2 + this.uturnRadius + (compact ? 12 : 16),
    );

    this.bridgeContainer.setPosition(this.gapCenterX, this.roadY);
    this.bridgeBorderRect.setSize(gapWidth + 8, this.roadHeight + 10);
    this.bridgeDeckRect.setSize(gapWidth - 4, this.roadHeight - 4);
    this.bridgeLabel.setFontSize(compact ? '13px' : '16px');
    this.bridgeLabel.setPosition(0, -(this.roadHeight / 2) - (compact ? 12 : 14));
    this.redrawBridgeStripes(gapWidth - 8);

    // Reposition active vehicles smoothly onto updated lane Y
    for (const v of this.vehicles) {
      if (v.state !== 'uturn' && v.state !== 'returning') {
        v.sprite.y = this.getLaneY(v.lane);
      }
      const carScale = this.getCarScale();
      v.sprite.setScale(carScale);
    }

    if (this.roadblock) {
      this.roadblock.x = this.gapLeftX - Math.min(180, Math.max(95, width * 0.14));
      this.roadblock.y = this.getLaneY(this.roadblock.lane);
      this.roadblock.container.setPosition(this.roadblock.x, this.roadblock.y);
      const rbScale = this.getRoadblockScale();
      this.roadblock.sprite.setScale(rbScale);
    }
  }

  private drawHighwayGeometry(width: number): void {
    const g = this.roadGraphics;
    g.clear();

    const topY = this.roadY - this.roadHeight / 2;
    const botY = this.roadY + this.roadHeight / 2;

    // 1. Curved Logical U-Turn Loop beneath Paragraph 1 exit ramp
    const loopCenterX = this.gapLeftX - 18;
    const loopCenterY = botY + 10;
    const outerR = this.uturnRadius + 16;
    const innerR = Math.max(18, this.uturnRadius - 18);

    // Asphalt U-turn arc
    g.lineStyle(outerR - innerR, 0x334155, 0.92);
    g.beginPath();
    g.arc(loopCenterX, loopCenterY, (outerR + innerR) / 2, 0, Math.PI, false);
    g.strokePath();

    // Red-orange warning edge on U-turn loop
    g.lineStyle(3, 0xf87171, 0.75);
    g.beginPath();
    g.arc(loopCenterX, loopCenterY, outerR, 0, Math.PI, false);
    g.strokePath();

    // Dashed centerline on U-turn loop
    g.lineStyle(2, 0xfef08a, 0.75);
    const midR = (outerR + innerR) / 2;
    for (let deg = 12; deg < 170; deg += 22) {
      const a1 = Phaser.Math.DegToRad(deg);
      const a2 = Phaser.Math.DegToRad(deg + 10);
      g.beginPath();
      g.arc(loopCenterX, loopCenterY, midR, a1, a2, false);
      g.strokePath();
    }

    // 2. Bridge Gap chasm (subtle architectural blueprint pit)
    g.fillStyle(0xcbd5e1, 0.75);
    g.fillRect(this.gapLeftX, topY - 4, this.gapRightX - this.gapLeftX, this.roadHeight + 8);
    g.lineStyle(2, 0x64748b, 0.6);
    g.strokeRect(this.gapLeftX, topY - 4, this.gapRightX - this.gapLeftX, this.roadHeight + 8);

    // 3. Left Highway (Paragraph 1 Exit Ramp) & Right Highway (Paragraph 2 Entry Ramp)
    const drawRoadSegment = (x0: number, segW: number) => {
      // Drop shadow
      g.fillStyle(0x0f172a, 0.16);
      g.fillRect(x0, topY + 6, segW, this.roadHeight + 4);

      // Shoulder borders
      g.fillStyle(0xe2e8f0, 1);
      g.fillRect(x0, topY - 5, segW, this.roadHeight + 10);

      // Asphalt surface
      g.fillStyle(0x1e293b, 1);
      g.fillRect(x0, topY, segW, this.roadHeight);

      // Edge lines
      g.fillStyle(0xf8fafc, 0.85);
      g.fillRect(x0, topY + 3, segW, 2);
      g.fillRect(x0, botY - 5, segW, 2);

      // Dashed lane dividers (between 3 lanes)
      g.fillStyle(0xfbbf24, 0.85);
      for (let laneDiv = 1; laneDiv <= 2; laneDiv++) {
        const ly = topY + laneDiv * this.laneSpacing;
        for (let dx = x0 + 12; dx < x0 + segW - 18; dx += 36) {
          g.fillRect(dx, ly - 1.5, 20, 3);
        }
      }

      // Subtle pavement chevrons pointing right
      g.fillStyle(0x475569, 0.6);
      for (let lane = 0; lane < 3; lane++) {
        const cy = this.getLaneY(lane);
        for (let cx = x0 + 60; cx < x0 + segW - 40; cx += 150) {
          g.fillTriangle(cx, cy - 6, cx + 10, cy, cx, cy + 6);
        }
      }
    };

    drawRoadSegment(0, this.gapLeftX);
    drawRoadSegment(this.gapRightX, width - this.gapRightX);

    // Ramp edge bumper pillars
    g.fillStyle(0x2563eb, 1);
    g.fillRect(this.gapLeftX - 5, topY - 6, 6, this.roadHeight + 12);
    g.fillStyle(0x0f766e, 1);
    g.fillRect(this.gapRightX - 1, topY - 6, 6, this.roadHeight + 12);
  }

  private redrawBridgeStripes(innerWidth: number): void {
    const g = this.bridgeStripeGraphics;
    g.clear();
    g.fillStyle(0xf8fafc, 0.55);
    const halfH = this.roadHeight / 2;
    for (let laneDiv = 1; laneDiv <= 2; laneDiv++) {
      const ly = -halfH + laneDiv * this.laneSpacing;
      for (let dx = -innerWidth / 2 + 10; dx < innerWidth / 2 - 14; dx += 28) {
        g.fillRect(dx, ly - 1, 14, 2);
      }
    }
  }

  private getLaneY(lane: number): number {
    const topY = this.roadY - this.roadHeight / 2;
    return topY + (lane + 0.5) * this.laneSpacing;
  }

  private getCarScale(): number {
    // Car sprite body height is ~148px inside 512x256 canvas
    const targetCarHeight = this.laneSpacing * 0.62;
    return Phaser.Math.Clamp(targetCarHeight / 148, 0.14, 0.34);
  }

  private getRoadblockScale(): number {
    // Roadblock sprite body height is ~92px inside 256x128 canvas
    const targetH = this.laneSpacing * 0.78;
    return Phaser.Math.Clamp(targetH / 92, 0.24, 0.56);
  }

  public setDemoMode(enabled: boolean): void {
    this.demoMode = enabled;
    if (enabled) {
      this.bridgeOpen = true;
      this.bridgeColor = 0x0d9488;
      this.bridgeBorderRect.setFillStyle(0x0d9488, 1);
      this.bridgeLabel.setText('; moreover,').setBackgroundColor('#0d9488');
      this.bridgeContainer.setVisible(true).setAlpha(1).setScale(1);
      this.clearRoadblock(false);
    }
  }

  public prepareRound(hasRoadblock: boolean, roadblockExample?: string): void {
    this.demoMode = false;
    this.bridgeOpen = false;
    this.pendingSurgeCallback = false;
    this.surgeTimer = 0;
    this.bridgeContainer.setVisible(false);
    this.clearRoadblock(false);

    // Ensure no vehicle is left floating inside the newly opened bridge gap
    for (const v of this.vehicles) {
      if (v.sprite.x >= this.gapLeftX - 30 && v.sprite.x <= this.gapRightX + 16) {
        v.sprite.x = this.gapRightX + 36;
        v.state = 'driving';
      }
    }

    // Schedule roadblock a moment after round starts so player sees it drop onto a lane
    if (hasRoadblock) {
      this.roadblockScheduleTimer = 1.6;
      this.pendingRoadblockText = roadblockExample || 'Dangling Modifier Roadblock!';
    } else {
      this.roadblockScheduleTimer = -1;
    }
  }

  public placeCorrectBridge(category: LogicCategory, phrase: string): void {
    const meta = CATEGORY_META[category];
    this.bridgeColor = meta.colorNum;
    this.bridgeOpen = true;

    this.bridgeBorderRect.setFillStyle(meta.colorNum, 1);
    this.bridgeLabel.setText(phrase).setBackgroundColor(meta.colorHex);
    this.bridgeContainer.setVisible(true).setAlpha(1).setScale(0.75);

    this.tweens.add({
      targets: this.bridgeContainer,
      scaleX: 1,
      scaleY: 1,
      duration: 240,
      ease: 'Back.easeOut',
    });

    // Celebratory particle burst at bridge center
    const emitter = this.add.particles(this.gapCenterX, this.roadY, 'particle_dot', {
      speed: { min: 70, max: 210 },
      scale: { start: 0.7, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: 520,
      tint: [meta.colorNum, 0xffffff, 0xfbbf24],
      quantity: 22,
      emitting: false,
    }).setDepth(12);
    emitter.explode(22);
    this.time.delayedCall(600, () => emitter.destroy());

    // Surge all waiting/driving vehicles smoothly across
    for (const v of this.vehicles) {
      if (v.state === 'waiting' || v.state === 'driving') {
        v.state = 'surging';
        v.speed = v.baseSpeed * 1.95;
      }
    }

    // Clear any leftover roadblock gracefully when round completes
    if (this.roadblock) {
      this.clearRoadblock(false);
    }

    this.surgeTimer = 1.35;
    this.pendingSurgeCallback = true;
  }

  public triggerWrongBridge(phrase: string): void {
    this.bridgeOpen = false;
    this.bridgeBorderRect.setFillStyle(0xdc2626, 1);
    this.bridgeLabel.setText(phrase).setBackgroundColor('#dc2626');
    this.bridgeContainer.setVisible(true).setAlpha(0.95).setScale(1);

    // Quick shake + fade out
    this.tweens.add({
      targets: this.bridgeContainer,
      x: this.gapCenterX + 8,
      duration: 55,
      yoyo: true,
      repeat: 3,
      onComplete: () => {
        this.bridgeContainer.setPosition(this.gapCenterX, this.roadY);
        this.tweens.add({
          targets: this.bridgeContainer,
          alpha: 0,
          duration: 320,
          delay: 350,
          onComplete: () => {
            if (!this.bridgeOpen) {
              this.bridgeContainer.setVisible(false).setAlpha(1);
            }
          },
        });
      },
    });

    // Send up to 3 leading vehicles near the gap into the Logical U-Turn Loop
    let diverted = 0;
    const sorted = [...this.vehicles].sort((a, b) => b.sprite.x - a.sprite.x);
    for (const v of sorted) {
      if ((v.state === 'waiting' || v.state === 'driving') && v.sprite.x > this.gapLeftX - 240 && v.sprite.x < this.gapLeftX + 10) {
        v.state = 'uturn';
        v.uturnProgress = 0;
        v.uturnStartY = v.sprite.y;
        diverted++;
        if (diverted >= 3) break;
      }
    }

    // If no vehicle was close enough, spawn a visible U-turn car immediately so feedback is unmistakable
    if (diverted === 0) {
      const car = this.spawnVehicle(2, this.gapLeftX - 28);
      car.state = 'uturn';
      car.uturnProgress = 0;
      car.uturnStartY = car.sprite.y;
    }
  }

  public spawnRoadblock(exampleText: string): void {
    if (this.roadblock || this.demoMode || this.bridgeOpen) return;

    const lane = Phaser.Math.Between(0, 2);
    const x = this.gapLeftX - Math.min(180, Math.max(95, this.scale.width * 0.14));
    const y = this.getLaneY(lane);

    const container = this.add.container(x, y).setDepth(9);
    const ring = this.add.circle(0, 0, Math.max(28, this.laneSpacing * 0.54), 0xdc2626, 0.22);
    ring.setStrokeStyle(3, 0xdc2626, 0.9);

    const sprite = this.add.image(0, 0, 'roadblock_hazard').setScale(this.getRoadblockScale());
    const badge = this.add.text(0, -this.laneSpacing * 0.56, 'CLEAR!', {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: '#dc2626',
      padding: { x: 6, y: 2 },
    }).setOrigin(0.5, 0.5);

    container.add([ring, sprite, badge]);

    // Generous interactive hit area for mouse and mobile touch
    const hitSize = Math.max(68, this.laneSpacing * 1.3);
    container.setSize(hitSize, hitSize);
    container.setInteractive({ useHandCursor: true });
    container.on('pointerdown', () => {
      this.clearRoadblock(true);
    });

    container.setScale(0.2);
    this.tweens.add({
      targets: container,
      scaleX: 1,
      scaleY: 1,
      duration: 240,
      ease: 'Back.easeOut',
    });

    this.roadblock = {
      container,
      sprite,
      ring,
      lane,
      x,
      y,
      pulseTime: 0,
      exampleText,
    };

    this.bus.emit('roadblock-spawned', exampleText);
  }

  public clearRoadblock(awardBonus: boolean): boolean {
    if (!this.roadblock) return false;
    const { container, x, y } = this.roadblock;
    this.roadblock = null;

    if (awardBonus) {
      const emitter = this.add.particles(x, y, 'particle_dot', {
        speed: { min: 60, max: 160 },
        scale: { start: 0.65, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: 400,
        tint: [0xf97316, 0xfef08a, 0xffffff],
        quantity: 16,
        emitting: false,
      }).setDepth(13);
      emitter.explode(16);
      this.time.delayedCall(450, () => emitter.destroy());

      const floatTxt = this.add.text(x, y - 10, '+25 CLEARED!', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ea580c',
        stroke: '#ffffff',
        strokeThickness: 4,
      }).setOrigin(0.5).setDepth(14);

      this.tweens.add({
        targets: floatTxt,
        y: y - 48,
        alpha: 0,
        duration: 700,
        onComplete: () => floatTxt.destroy(),
      });
    }

    container.destroy();
    if (awardBonus) {
      this.bus.emit('roadblock-cleared');
    }
    return true;
  }

  public hasActiveRoadblock(): boolean {
    return this.roadblock !== null;
  }

  public getVehicleCount(): number {
    return this.vehicles.length;
  }

  private spawnVehicle(lane: number, startX?: number): VehicleEntity {
    const key = CAR_KEYS[Phaser.Math.Between(0, CAR_KEYS.length - 1)];
    const x = startX ?? -60;
    const y = this.getLaneY(lane);
    const sprite = this.add.image(x, y, key).setScale(this.getCarScale()).setDepth(7);
    const brakeGlow = this.add.circle(x - 22, y, 5, 0xef4444, 0.9).setVisible(false).setDepth(8);

    const baseSpeed = Phaser.Math.Between(125, 165);
    const entity: VehicleEntity = {
      sprite,
      brakeGlow,
      lane,
      speed: baseSpeed,
      baseSpeed,
      state: 'driving',
      uturnProgress: 0,
      uturnStartY: y,
    };
    this.vehicles.push(entity);
    return entity;
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    const width = this.scale.width;

    // 1. Pulsing bridge gap outline when waiting for player choice
    this.gapPulsePhase += dt * 3.4;
    this.gapPulseGraphics.clear();
    if (!this.bridgeOpen && !this.demoMode) {
      const alpha = 0.4 + 0.45 * Math.sin(this.gapPulsePhase);
      const topY = this.roadY - this.roadHeight / 2;
      this.gapPulseGraphics.lineStyle(3, 0x0284c7, alpha);
      this.gapPulseGraphics.strokeRoundedRect(
        this.gapLeftX + 4,
        topY + 4,
        this.gapRightX - this.gapLeftX - 8,
        this.roadHeight - 8,
        8,
      );
    }

    // 2. Scheduled roadblock drop
    if (this.roadblockScheduleTimer > 0) {
      this.roadblockScheduleTimer -= dt;
      if (this.roadblockScheduleTimer <= 0) {
        this.spawnRoadblock(this.pendingRoadblockText);
      }
    }

    // 3. Roadblock pulse animation
    if (this.roadblock) {
      this.roadblock.pulseTime += dt * 5;
      const s = 1 + 0.1 * Math.sin(this.roadblock.pulseTime);
      this.roadblock.ring.setScale(s);
    }

    // 4. Surge completion timer (advances to next round after traffic flows cleanly across)
    if (this.pendingSurgeCallback) {
      this.surgeTimer -= dt;
      if (this.surgeTimer <= 0) {
        this.pendingSurgeCallback = false;
        this.bus.emit('traffic-surge-complete');
      }
    }

    // 5. Vehicle spawning
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.vehicles.length < 11) {
      const lane = Phaser.Math.Between(0, 2);
      const tooClose = this.vehicles.some((v) => v.lane === lane && v.sprite.x < 75 && v.state !== 'returning');
      if (!tooClose) {
        this.spawnVehicle(lane);
      }
      this.spawnTimer = this.bridgeOpen ? 0.58 : 0.95;
    }

    // 6. Vehicle movement & lane spacing
    const minSpacing = Math.max(66, this.scale.width * 0.068);
    const botY = this.roadY + this.roadHeight / 2;
    const loopCenterX = this.gapLeftX - 18;
    const loopCenterY = botY + 10;

    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];

      if (v.state === 'uturn') {
        v.uturnProgress += dt * 1.45;
        const t = Math.min(v.uturnProgress, 1);
        const angle = t * Math.PI; // 0 (right) -> PI/2 (bottom) -> PI (left)
        const r = this.uturnRadius;
        v.sprite.x = loopCenterX + Math.cos(angle) * r;
        v.sprite.y = loopCenterY + Math.sin(angle) * r;
        v.sprite.setRotation(angle + Math.PI / 2);
        v.brakeGlow.setVisible(false);

        if (t >= 1) {
          v.state = 'returning';
          v.sprite.setRotation(Math.PI);
          v.speed = v.baseSpeed * 1.15;
        }
        continue;
      }

      if (v.state === 'returning') {
        v.sprite.x -= v.speed * dt;
        v.brakeGlow.setVisible(false);
        if (v.sprite.x < -80) {
          v.sprite.destroy();
          v.brakeGlow.destroy();
          this.vehicles.splice(i, 1);
        }
        continue;
      }

      // Compute stopping point for this vehicle in its lane
      let stopX = width + 200;

      // Stop before open gap if bridge not placed
      if (!this.bridgeOpen && v.sprite.x < this.gapLeftX - 8) {
        stopX = Math.min(stopX, this.gapLeftX - 36);
      }

      // Stop before active roadblock in same lane
      if (this.roadblock && this.roadblock.lane === v.lane && v.sprite.x < this.roadblock.x) {
        stopX = Math.min(stopX, this.roadblock.x - 48);
      }

      // Maintain safe following distance behind any car ahead in same lane
      for (const other of this.vehicles) {
        if (other === v || other.lane !== v.lane || other.state === 'uturn' || other.state === 'returning') continue;
        if (other.sprite.x > v.sprite.x) {
          stopX = Math.min(stopX, other.sprite.x - minSpacing);
        }
      }

      const distToStop = stopX - v.sprite.x;
      if (distToStop <= 3) {
        v.speed = 0;
        if (v.state !== 'surging') v.state = 'waiting';
      } else {
        const targetSpeed = v.state === 'surging' ? v.baseSpeed * 1.95 : v.baseSpeed;
        const approachFactor = distToStop < 60 ? Math.max(0.18, distToStop / 60) : 1;
        v.speed = Phaser.Math.Linear(v.speed, targetSpeed * approachFactor, Math.min(1, dt * 8));
        v.sprite.x += v.speed * dt;
        if (v.state === 'waiting' && v.speed > 20) v.state = 'driving';
      }

      v.sprite.setRotation(0);
      v.sprite.y = this.getLaneY(v.lane);

      // Show brake light when stopped/waiting
      const braking = v.speed < 15;
      v.brakeGlow.setVisible(braking);
      if (braking) {
        v.brakeGlow.setPosition(v.sprite.x - 24, v.sprite.y);
      }

      // Despawn cleanly past right edge
      if (v.sprite.x > width + 80) {
        v.sprite.destroy();
        v.brakeGlow.destroy();
        this.vehicles.splice(i, 1);
      }
    }
  }
}
