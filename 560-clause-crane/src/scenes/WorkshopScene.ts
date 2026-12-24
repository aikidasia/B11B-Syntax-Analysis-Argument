import Phaser from 'phaser';
import type { ClausePuzzle, EnvironmentType, UpgradeId } from '../types';

export interface SceneVisualState {
  environment: EnvironmentType;
  puzzle: ClausePuzzle;
  isHoisted: boolean;
  commasOn: boolean;
  selectedPronoun: 'that' | 'which';
  windStrength: number;
  gustIntervalSec: number;
  goldenRushActive: boolean;
  upgrades: Record<UpgradeId, boolean>;
  onWindGust?: () => void;
}

interface WindStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

export class WorkshopScene extends Phaser.Scene {
  private bgWorkshop!: Phaser.GameObjects.Image;
  private bgOutdoor!: Phaser.GameObjects.Image;
  private rushTintOverlay!: Phaser.GameObjects.Rectangle;

  private gantryGfx!: Phaser.GameObjects.Graphics;
  private cableGfx!: Phaser.GameObjects.Graphics;
  private trackGfx!: Phaser.GameObjects.Graphics;
  private windGfx!: Phaser.GameObjects.Graphics;
  private gaugeGfx!: Phaser.GameObjects.Graphics;
  private flashGfx!: Phaser.GameObjects.Graphics;

  private trolleySprite!: Phaser.GameObjects.Image;
  private hookSprite!: Phaser.GameObjects.Image;
  private operatorSprite!: Phaser.GameObjects.Image;
  private stampSprite!: Phaser.GameObjects.Image;

  // Sentence block containers
  private prefixContainer!: Phaser.GameObjects.Container;
  private prefixBg!: Phaser.GameObjects.Graphics;
  private prefixText!: Phaser.GameObjects.Text;

  private suffixContainer!: Phaser.GameObjects.Container;
  private suffixBg!: Phaser.GameObjects.Graphics;
  private suffixText!: Phaser.GameObjects.Text;

  private clauseContainer!: Phaser.GameObjects.Container;
  private clauseBg!: Phaser.GameObjects.Graphics;
  private clauseText!: Phaser.GameObjects.Text;

  private leftCommaContainer!: Phaser.GameObjects.Container;
  private leftCommaBg!: Phaser.GameObjects.Graphics;
  private leftCommaText!: Phaser.GameObjects.Text;

  private rightCommaContainer!: Phaser.GameObjects.Container;
  private rightCommaBg!: Phaser.GameObjects.Graphics;
  private rightCommaText!: Phaser.GameObjects.Text;

  // Fulcrum Meaning Integrity Gauge labels
  private gaugeTitleText!: Phaser.GameObjects.Text;
  private gaugeHintText!: Phaser.GameObjects.Text;
  private windBadgeText!: Phaser.GameObjects.Text;

  // Layout metrics
  private viewW = 1280;
  private viewH = 720;
  private gantryY = 120;
  private trackY = 420;
  private hoistedOffsetY = 155;

  // Block dimensions
  private prefixW = 180;
  private clauseW = 280;
  private suffixW = 180;
  private blockH = 68;

  // Dynamic animation values
  private liftProgress = 0; // 0 = seated on track, 1 = hoisted up
  private targetLift = 0;
  private commaProgress = 0; // 0 = retracted, 1 = snapped tight
  private targetComma = 0;
  private gaugeTilt = 0; // 0 = level, -1 = broken tilt
  private targetGaugeTilt = 0;
  private flashAlpha = 0;
  private flashColor = 0xf2c96b;
  private elapsed = 0;

  // Wind physics
  private windTimer = 0;
  private windActive = false;
  private windActiveRemaining = 0;
  private windDir = 1;
  private swayAngle = 0;
  private swayVel = 0;
  private windStreaks: WindStreak[] = [];

  // Current visual state
  private visState: SceneVisualState | null = null;
  private onReadyCallback?: () => void;

  constructor() {
    super({ key: 'WorkshopScene' });
  }

  public setOnReady(cb: () => void): void {
    this.onReadyCallback = cb;
  }

  public preload(): void {
    this.load.image('bg_workshop', 'assets/backgrounds/workshop_bg.png');
    this.load.image('bg_outdoor', 'assets/backgrounds/outdoor_bg.png');
    this.load.image('crane_trolley', 'assets/sprites/crane_trolley.png');
    this.load.image('crane_hook', 'assets/sprites/crane_hook.png');
    this.load.image('crane_hook_stabilizer', 'assets/sprites/crane_hook_stabilizer.png');
    this.load.image('operator', 'assets/sprites/operator.png');
    this.load.image('blueprint_stamp', 'assets/sprites/blueprint_stamp.png');
  }

  public create(): void {
    // Reset per-run animation state
    this.liftProgress = 0;
    this.targetLift = 0;
    this.commaProgress = 0;
    this.targetComma = 0;
    this.gaugeTilt = 0;
    this.targetGaugeTilt = 0;
    this.flashAlpha = 0;
    this.swayAngle = 0;
    this.swayVel = 0;
    this.windTimer = 0;
    this.windActive = false;
    this.windActiveRemaining = 0;
    this.windStreaks = [];

    // Backgrounds
    this.bgWorkshop = this.add.image(0, 0, 'bg_workshop').setOrigin(0.5).setDepth(0);
    this.bgOutdoor = this.add.image(0, 0, 'bg_outdoor').setOrigin(0.5).setDepth(0).setVisible(false);

    this.rushTintOverlay = this.add
      .rectangle(0, 0, 1280, 720, 0xf5c84c, 0)
      .setOrigin(0.5)
      .setDepth(1);

    // Graphics layers
    this.gantryGfx = this.add.graphics().setDepth(4);
    this.trackGfx = this.add.graphics().setDepth(5);
    this.cableGfx = this.add.graphics().setDepth(8);
    this.gaugeGfx = this.add.graphics().setDepth(6);
    this.windGfx = this.add.graphics().setDepth(18);
    this.flashGfx = this.add.graphics().setDepth(22);

    // Sprites
    this.trolleySprite = this.add.image(640, 120, 'crane_trolley').setOrigin(0.5, 0.48).setDepth(9);
    this.hookSprite = this.add.image(640, 260, 'crane_hook').setOrigin(0.5, 0.15).setDepth(12);
    this.operatorSprite = this.add.image(110, 620, 'operator').setOrigin(0.5, 1).setDepth(7);
    this.stampSprite = this.add
      .image(640, 360, 'blueprint_stamp')
      .setOrigin(0.5)
      .setDepth(25)
      .setAlpha(0)
      .setScale(1.8);

    // Sentence blocks
    this.prefixBg = this.add.graphics();
    this.prefixText = this.add
      .text(0, 0, '', {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#24303e',
      })
      .setOrigin(0.5);
    this.prefixContainer = this.add.container(0, 0, [this.prefixBg, this.prefixText]).setDepth(10);

    this.suffixBg = this.add.graphics();
    this.suffixText = this.add
      .text(0, 0, '', {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#24303e',
      })
      .setOrigin(0.5);
    this.suffixContainer = this.add.container(0, 0, [this.suffixBg, this.suffixText]).setDepth(10);

    this.clauseBg = this.add.graphics();
    this.clauseText = this.add
      .text(0, 0, '', {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#10345c',
      })
      .setOrigin(0.5);
    this.clauseContainer = this.add.container(0, 0, [this.clauseBg, this.clauseText]).setDepth(13);

    // Comma brackets
    this.leftCommaBg = this.add.graphics();
    this.leftCommaText = this.add
      .text(0, -4, ',', {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '42px',
        fontStyle: 'bold',
        color: '#fff6d6',
      })
      .setOrigin(0.5);
    this.leftCommaContainer = this.add
      .container(0, 0, [this.leftCommaBg, this.leftCommaText])
      .setDepth(14);

    this.rightCommaBg = this.add.graphics();
    this.rightCommaText = this.add
      .text(0, -4, ',', {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '42px',
        fontStyle: 'bold',
        color: '#fff6d6',
      })
      .setOrigin(0.5);
    this.rightCommaContainer = this.add
      .container(0, 0, [this.rightCommaBg, this.rightCommaText])
      .setDepth(14);

    // Fulcrum Meaning Integrity Gauge text
    this.gaugeTitleText = this.add
      .text(0, 0, 'MEANING INTEGRITY · HOIST TO TEST', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '13px',
        color: '#f7eedb',
        stroke: '#163253',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(16);

    this.gaugeHintText = this.add
      .text(0, 0, '', {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#24303e',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(16);

    this.windBadgeText = this.add
      .text(0, 0, '💨 GUSTY CROSSWIND!', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '13px',
        color: '#ffffff',
        backgroundColor: '#1f5c7a',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(19)
      .setVisible(false);

    // Init wind streaks
    for (let i = 0; i < 16; i++) {
      this.windStreaks.push({
        x: Math.random() * 1280,
        y: 120 + Math.random() * 440,
        len: 70 + Math.random() * 110,
        speed: 480 + Math.random() * 340,
        alpha: 0.25 + Math.random() * 0.4,
      });
    }

    // Responsive layout
    this.layout(this.scale.width, this.scale.height);
    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
    });

    this.onReadyCallback?.();
  }

  public applyState(state: SceneVisualState, isNewPuzzle = false): void {
    this.visState = state;
    this.bgWorkshop.setVisible(state.environment === 'workshop');
    this.bgOutdoor.setVisible(state.environment === 'outdoor');

    const hookKey = state.upgrades.stabilizerHook ? 'crane_hook_stabilizer' : 'crane_hook';
    if (this.hookSprite && this.hookSprite.texture.key !== hookKey) {
      this.hookSprite.setTexture(hookKey);
    }

    this.targetLift = state.isHoisted ? 1 : 0;
    this.targetComma = state.commasOn ? 1 : 0;

    if (isNewPuzzle) {
      this.liftProgress = 0;
      this.targetLift = 0;
      this.swayAngle = 0;
      this.swayVel = 0;
      this.windActive = false;
      this.windActiveRemaining = 0;
      this.windTimer = state.gustIntervalSec > 0 ? state.gustIntervalSec * 0.55 : 0;
      this.stampSprite.setAlpha(0);
    }

    this.rebuildSentenceBlocks();
    this.updateGaugeTarget();
  }

  public dampWindSway(): void {
    this.swayVel *= 0.15;
    this.swayAngle *= 0.22;
  }

  public getWindTelemetry(): { windActive: boolean; swayMagnitude: number } {
    return {
      windActive: this.windActive,
      swayMagnitude: Math.abs(this.swayAngle),
    };
  }

  public playStampEffect(success: boolean): void {
    this.flashColor = success ? 0xf5cb5c : 0xc94238;
    this.flashAlpha = 1.0;

    if (success) {
      this.stampSprite
        .setPosition(this.viewW * 0.5, this.trackY - 12)
        .setAlpha(1)
        .setScale(1.65)
        .setAngle(-18);
      this.tweens.add({
        targets: this.stampSprite,
        scale: this.viewH < 460 ? 0.42 : 0.62,
        angle: -6,
        duration: 240,
        ease: 'Back.easeOut',
        onComplete: () => {
          this.tweens.add({
            targets: this.stampSprite,
            alpha: 0,
            duration: 500,
            delay: 520,
          });
        },
      });
      // Operator celebratory hop
      const baseOpY = this.operatorSprite.y;
      this.tweens.add({
        targets: this.operatorSprite,
        y: baseOpY - 22,
        duration: 160,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
    } else {
      this.cameras.main.shake(180, 0.005);
    }
  }

  public stepSimulation(dtSec: number): void {
    this.elapsed += dtSec;
    if (!this.visState) return;

    const winchSpeed = this.visState.upgrades.quickWinch ? 6.2 : 3.4;
    this.liftProgress += (this.targetLift - this.liftProgress) * Math.min(1, dtSec * winchSpeed);
    if (Math.abs(this.targetLift - this.liftProgress) < 0.004) {
      this.liftProgress = this.targetLift;
    }

    this.commaProgress += (this.targetComma - this.commaProgress) * Math.min(1, dtSec * 12);
    this.gaugeTilt += (this.targetGaugeTilt - this.gaugeTilt) * Math.min(1, dtSec * 6.5);

    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dtSec * 1.35);
    }

    // Golden Rush warm shimmer
    const targetRushAlpha = this.visState.goldenRushActive
      ? 0.14 + Math.sin(this.elapsed * 3.5) * 0.04
      : 0;
    this.rushTintOverlay.setAlpha(targetRushAlpha);

    // Outdoor wind gust simulation
    if (this.visState.environment === 'outdoor' && this.visState.windStrength > 0) {
      if (this.windActive) {
        this.windActiveRemaining -= dtSec;
        if (this.windActiveRemaining <= 0) {
          this.windActive = false;
          this.windTimer = this.visState.gustIntervalSec;
        }
      } else {
        this.windTimer -= dtSec;
        if (this.windTimer <= 0) {
          this.windActive = true;
          this.windActiveRemaining = 2.4;
          this.windDir = Math.random() < 0.5 ? -1 : 1;
          this.visState.onWindGust?.();
        }
      }

      // Pendulum sway when hoisted
      const dampMult = this.visState.upgrades.stabilizerHook ? 0.3 : 1.0;
      if (this.liftProgress > 0.18) {
        const windForce = this.windActive
          ? this.windDir * this.visState.windStrength * 2.4 * dampMult
          : 0;
        const spring = -9.5 * this.swayAngle;
        const damping = -2.2 * this.swayVel;
        this.swayVel += (windForce + spring + damping) * dtSec;
        this.swayAngle += this.swayVel * dtSec;
        this.swayAngle = Phaser.Math.Clamp(this.swayAngle, -0.45, 0.45);
      } else {
        this.swayAngle *= Math.max(0, 1 - dtSec * 10);
        this.swayVel *= Math.max(0, 1 - dtSec * 10);
      }

      // Update wind streaks
      for (const s of this.windStreaks) {
        s.x += this.windDir * s.speed * (this.windActive ? 1.35 : 0.35) * dtSec;
        if (s.x > this.viewW + 140) s.x = -140;
        if (s.x < -140) s.x = this.viewW + 140;
      }
    } else {
      this.windActive = false;
      this.swayAngle = Math.sin(this.elapsed * 1.4) * 0.015 * this.liftProgress;
      this.swayVel = 0;
    }

    this.windBadgeText.setVisible(this.windActive && this.visState.environment === 'outdoor');
    if (this.windBadgeText.visible) {
      this.windBadgeText.setText(
        this.windDir > 0 ? '💨 CROSSWIND GUST →' : '← CROSSWIND GUST 💨',
      );
    }

    this.updateGaugeTarget();
    this.renderDynamicFrame();
  }

  public update(_time: number, delta: number): void {
    const dtSec = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dtSec);
  }

  private updateGaugeTarget(): void {
    if (!this.visState) return;
    const isTesting = this.liftProgress > 0.45;
    if (!isTesting) {
      this.targetGaugeTilt = 0;
      this.gaugeTitleText.setText('MEANING FULCRUM · PRESS HOIST TO TEST');
      this.gaugeTitleText.setColor('#f7eedb');
      this.gaugeHintText.setText('');
      return;
    }

    if (this.visState.puzzle.isEssential) {
      this.targetGaugeTilt = -1;
      this.gaugeTitleText.setText('⚠ MEANING BREAKS — ESSENTIAL CLAUSE (NO COMMAS)');
      this.gaugeTitleText.setColor('#ffcdc7');
    } else {
      this.targetGaugeTilt = 0.02;
      this.gaugeTitleText.setText('✓ MEANING INTACT — NONESSENTIAL EXTRA INFO (COMMAS)');
      this.gaugeTitleText.setColor('#b8f5e8');
    }

    const magBonus = this.visState.upgrades.blueprintMagnifier
      ? ` [Subject: "${this.visState.puzzle.targetNoun}"]`
      : '';
    this.gaugeHintText.setText(`${this.visState.puzzle.coreHint}${magBonus}`);
  }

  private rebuildSentenceBlocks(): void {
    if (!this.visState) return;
    const p = this.visState.puzzle;
    const compact = this.viewW < 920 || this.viewH < 460;
    const fontSize = compact ? 18 : 25;
    const padX = compact ? 16 : 24;
    this.blockH = compact ? 52 : 66;

    const clauseFull = p.hasThatWhich
      ? `${this.visState.selectedPronoun} ${p.clauseBody}`
      : p.clauseBody;

    this.prefixText.setFontSize(fontSize).setText(p.prefix);
    this.clauseText.setFontSize(fontSize).setText(clauseFull);
    this.suffixText.setFontSize(fontSize).setText(p.suffix);

    // Ensure total width fits comfortably within viewport
    const maxTotal = this.viewW - (compact ? 64 : 150);
    let rawPre = Math.max(96, this.prefixText.width + padX * 2);
    let rawCla = Math.max(140, this.clauseText.width + padX * 2 + 10);
    let rawSuf = Math.max(96, this.suffixText.width + padX * 2);
    const total = rawPre + rawCla + rawSuf + 32;
    if (total > maxTotal) {
      const shrink = maxTotal / total;
      const newSize = Math.max(14, Math.floor(fontSize * shrink));
      this.prefixText.setFontSize(newSize);
      this.clauseText.setFontSize(newSize);
      this.suffixText.setFontSize(newSize);
      rawPre = Math.max(76, this.prefixText.width + padX * 1.4);
      rawCla = Math.max(110, this.clauseText.width + padX * 1.5);
      rawSuf = Math.max(76, this.suffixText.width + padX * 1.4);
    }

    this.prefixW = rawPre;
    this.clauseW = rawCla;
    this.suffixW = rawSuf;

    // Draw solid parchment-oak Prefix block
    this.drawSolidBlock(
      this.prefixBg,
      this.prefixW,
      this.blockH,
      this.visState.upgrades.blueprintMagnifier && this.visState.isHoisted,
    );
    // Draw solid parchment-oak Suffix block
    this.drawSolidBlock(this.suffixBg, this.suffixW, this.blockH, false);
    // Draw translucent frosted blueprint-glass Clause block
    this.drawClauseBlock(this.clauseBg, this.clauseW, this.blockH, this.visState.goldenRushActive);

    // Draw comma bracket clasps
    this.drawCommaBracket(this.leftCommaBg, compact);
    this.drawCommaBracket(this.rightCommaBg, compact);
    this.leftCommaText.setFontSize(compact ? 30 : 40);
    this.rightCommaText.setFontSize(compact ? 30 : 40);
  }

  private drawSolidBlock(
    gfx: Phaser.GameObjects.Graphics,
    w: number,
    h: number,
    highlightNoun: boolean,
  ): void {
    gfx.clear();
    // Drop shadow
    gfx.fillStyle(0x132234, 0.25);
    gfx.fillRoundedRect(-w / 2 + 3, -h / 2 + 5, w, h, 10);
    // Warm parchment fill
    gfx.fillStyle(highlightNoun ? 0xfff3c4 : 0xf7eedb, 0.97);
    gfx.fillRoundedRect(-w / 2, -h / 2, w, h, 10);
    // Brass/ink border
    gfx.lineStyle(3, highlightNoun ? 0xd99b26 : 0x2a4563, 1);
    gfx.strokeRoundedRect(-w / 2, -h / 2, w, h, 10);
    // Subtle corner rivets
    gfx.fillStyle(0xc99438, 0.9);
    const rx = w / 2 - 9;
    const ry = h / 2 - 9;
    gfx.fillCircle(-rx, -ry, 2.5);
    gfx.fillCircle(rx, -ry, 2.5);
    gfx.fillCircle(-rx, ry, 2.5);
    gfx.fillCircle(rx, ry, 2.5);
  }

  private drawClauseBlock(
    gfx: Phaser.GameObjects.Graphics,
    w: number,
    h: number,
    golden: boolean,
  ): void {
    gfx.clear();
    // Shadow
    gfx.fillStyle(0x11253c, 0.22);
    gfx.fillRoundedRect(-w / 2 + 4, -h / 2 + 6, w, h, 12);
    // Translucent frosted blueprint glass
    gfx.fillStyle(golden ? 0xfcf0c2 : 0xd6ecff, 0.78);
    gfx.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
    // Inner blueprint grid sheen
    gfx.lineStyle(1, golden ? 0xc99438 : 0x2c6ca8, 0.22);
    for (let gx = -w / 2 + 16; gx < w / 2; gx += 20) {
      gfx.lineBetween(gx, -h / 2 + 4, gx, h / 2 - 4);
    }
    // Gloss highlight bar at top
    gfx.fillStyle(0xffffff, 0.42);
    gfx.fillRoundedRect(-w / 2 + 6, -h / 2 + 4, w - 12, 11, 5);
    // Crisp dashed blueprint frame + outer border
    gfx.lineStyle(3, golden ? 0xc99438 : 0x225a94, 0.95);
    gfx.strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
    // Top brass lifting lug where the crane hook grabs
    gfx.fillStyle(0xc99438, 1);
    gfx.fillRoundedRect(-22, -h / 2 - 11, 44, 12, 4);
    gfx.lineStyle(2, 0x6b4710, 1);
    gfx.strokeRoundedRect(-22, -h / 2 - 11, 44, 12, 4);
  }

  private drawCommaBracket(gfx: Phaser.GameObjects.Graphics, compact: boolean): void {
    const bw = compact ? 24 : 30;
    const bh = this.blockH + 8;
    gfx.clear();
    gfx.fillStyle(0x1a4770, 0.96);
    gfx.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 7);
    gfx.lineStyle(2.5, 0xf0c96e, 1);
    gfx.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 7);
  }

  private layout(w: number, h: number): void {
    this.viewW = Math.max(320, w);
    this.viewH = Math.max(260, h);
    const compact = this.viewH < 460 || this.viewW < 900;

    // Cover-scale backgrounds
    for (const bg of [this.bgWorkshop, this.bgOutdoor]) {
      if (!bg) continue;
      const scale = Math.max(this.viewW / 2048, this.viewH / 1024);
      bg.setPosition(this.viewW * 0.5, this.viewH * 0.5).setScale(scale);
    }
    this.rushTintOverlay
      .setPosition(this.viewW * 0.5, this.viewH * 0.5)
      .setSize(this.viewW, this.viewH);

    // Vertical proportions
    this.gantryY = compact ? Math.max(66, this.viewH * 0.19) : Math.max(92, this.viewH * 0.16);
    this.trackY = compact ? this.viewH * 0.64 : this.viewH * 0.61;
    this.hoistedOffsetY = compact ? Math.min(102, this.viewH * 0.26) : Math.min(170, this.viewH * 0.24);

    // Scale crane & operator sprites cleanly
    const trolleyScale = compact ? 0.28 : 0.42;
    this.trolleySprite.setScale(trolleyScale);

    const hookScale = compact ? 0.26 : 0.38;
    this.hookSprite.setScale(hookScale);

    const opScale = compact ? 0.3 : 0.48;
    this.operatorSprite
      .setScale(opScale)
      .setPosition(compact ? 62 : 104, this.viewH + 14);

    // Draw static overhead gantry beam
    this.gantryGfx.clear();
    this.gantryGfx.fillStyle(0x1f364d, 0.95);
    this.gantryGfx.fillRect(0, this.gantryY - 14, this.viewW, 24);
    this.gantryGfx.fillStyle(0xc99438, 1);
    this.gantryGfx.fillRect(0, this.gantryY - 14, this.viewW, 4);
    this.gantryGfx.fillRect(0, this.gantryY + 7, this.viewW, 4);
    // Rivets along gantry beam
    this.gantryGfx.fillStyle(0x9ab3cc, 0.7);
    for (let x = 24; x < this.viewW; x += 48) {
      this.gantryGfx.fillCircle(x, this.gantryY - 2, 2.5);
    }

    // Draw horizontal sentence rail beam
    this.trackGfx.clear();
    const beamY = this.trackY + (compact ? 29 : 36);
    this.trackGfx.fillStyle(0x523924, 0.95);
    this.trackGfx.fillRect(0, beamY, this.viewW, compact ? 16 : 22);
    this.trackGfx.fillStyle(0xc99438, 1);
    this.trackGfx.fillRect(0, beamY, this.viewW, 4);
    this.trackGfx.fillStyle(0x2c1d11, 0.8);
    this.trackGfx.fillRect(0, beamY + (compact ? 12 : 18), this.viewW, 4);

    // Wind badge position
    this.windBadgeText.setPosition(this.viewW * 0.5, this.gantryY + (compact ? 26 : 36));

    // Gauge text font size
    this.gaugeTitleText.setFontSize(compact ? 11 : 13);
    this.gaugeHintText.setFontSize(compact ? 14 : 17);

    if (this.visState) {
      this.rebuildSentenceBlocks();
    }
    this.renderDynamicFrame();
  }

  private renderDynamicFrame(): void {
    const cx = this.viewW * 0.5;
    const compact = this.viewH < 460 || this.viewW < 900;
    const gapBase = 10 + this.commaProgress * (compact ? 24 : 30);

    // Seated positions: [Prefix] [gap] [Clause] [gap] [Suffix]
    const totalSeatedW = this.prefixW + this.clauseW + this.suffixW + gapBase * 2;
    const leftEdge = cx - totalSeatedW / 2;
    const seatedPrefixX = leftEdge + this.prefixW / 2;
    const seatedClauseX = leftEdge + this.prefixW + gapBase + this.clauseW / 2;
    const seatedSuffixX = leftEdge + this.prefixW + gapBase * 2 + this.clauseW + this.suffixW / 2;

    // Closed-gap core positions when hoisted so player reads Prefix + Suffix together!
    const closedTotalW = this.prefixW + this.suffixW + 14;
    const closedPrefixX = cx - closedTotalW / 2 + this.prefixW / 2;
    const closedSuffixX = cx + closedTotalW / 2 - this.suffixW / 2;

    const slideT = Phaser.Math.Easing.Cubic.InOut(this.liftProgress);
    const prefixX = Phaser.Math.Linear(seatedPrefixX, closedPrefixX, slideT);
    const suffixX = Phaser.Math.Linear(seatedSuffixX, closedSuffixX, slideT);

    this.prefixContainer.setPosition(prefixX, this.trackY);
    this.suffixContainer.setPosition(suffixX, this.trackY);

    // Crane trolley aligns directly over seatedClauseX
    this.trolleySprite.setPosition(seatedClauseX, this.gantryY + (compact ? 4 : 8));

    // Clause block hoisted position with pendulum sway
    const liftY = this.trackY - this.hoistedOffsetY * slideT;
    const cableLen = Math.max(30, liftY - this.blockH / 2 - this.gantryY);
    const swayOffsetX = Math.sin(this.swayAngle) * cableLen * 0.65;
    const clauseX = seatedClauseX + swayOffsetX;
    const clauseY = liftY;

    this.clauseContainer.setPosition(clauseX, clauseY).setRotation(this.swayAngle * 0.42);

    // Hook sits right above the clause lifting lug
    const hookTopOffset = this.blockH / 2 + (compact ? 34 : 52);
    const hookX = clauseX - Math.sin(this.swayAngle * 0.42) * 14;
    const hookY = clauseY - hookTopOffset;
    this.hookSprite.setPosition(hookX, hookY).setRotation(this.swayAngle * 0.55);

    // Twin steel cables from trolley pulleys to hook ring
    this.cableGfx.clear();
    const trolleyBottomY = this.trolleySprite.y + (compact ? 22 : 34);
    const hookRingY = hookY + (compact ? 4 : 8);
    this.cableGfx.lineStyle(3, 0x26384d, 0.95);
    this.cableGfx.lineBetween(seatedClauseX - 10, trolleyBottomY, hookX - 4, hookRingY);
    this.cableGfx.lineBetween(seatedClauseX + 10, trolleyBottomY, hookX + 4, hookRingY);
    this.cableGfx.lineStyle(1, 0xa8c3dc, 0.65);
    this.cableGfx.lineBetween(seatedClauseX - 9, trolleyBottomY, hookX - 3, hookRingY);
    this.cableGfx.lineBetween(seatedClauseX + 11, trolleyBottomY, hookX + 5, hookRingY);

    // Mechanical Comma Brackets flanking the clause block
    const bracketSpread = this.clauseW / 2 + (compact ? 14 : 18) + (1 - this.commaProgress) * 28;
    const cosR = Math.cos(this.clauseContainer.rotation);
    const sinR = Math.sin(this.clauseContainer.rotation);

    this.leftCommaContainer
      .setPosition(clauseX - bracketSpread * cosR, clauseY - bracketSpread * sinR)
      .setRotation(this.clauseContainer.rotation)
      .setAlpha(this.commaProgress)
      .setScale(0.7 + 0.3 * this.commaProgress);

    this.rightCommaContainer
      .setPosition(clauseX + bracketSpread * cosR, clauseY + bracketSpread * sinR)
      .setRotation(this.clauseContainer.rotation)
      .setAlpha(this.commaProgress)
      .setScale(0.7 + 0.3 * this.commaProgress);

    // Draw Meaning Integrity Fulcrum Gauge below the sentence track
    this.drawFulcrumGauge(cx, this.trackY + (compact ? 56 : 86), compact);

    // Draw Wind Streaks outdoors
    this.windGfx.clear();
    if (this.visState && this.visState.environment === 'outdoor') {
      const alphaMult = this.windActive ? 0.85 : 0.16;
      for (const s of this.windStreaks) {
        this.windGfx.lineStyle(this.windActive ? 3 : 1.5, 0xffffff, s.alpha * alphaMult);
        this.windGfx.lineBetween(s.x, s.y, s.x + s.len * this.windDir, s.y - 6);
      }
    }

    // Draw Golden Blueprint Flash outline around sentence on stamp
    this.flashGfx.clear();
    if (this.flashAlpha > 0.01) {
      const boxW = totalSeatedW + 34;
      const boxH = this.blockH + 26;
      this.flashGfx.lineStyle(5, this.flashColor, this.flashAlpha);
      this.flashGfx.strokeRoundedRect(cx - boxW / 2, this.trackY - boxH / 2, boxW, boxH, 14);
      this.flashGfx.lineStyle(2, 0xffffff, this.flashAlpha * 0.8);
      this.flashGfx.strokeRoundedRect(
        cx - boxW / 2 - 6,
        this.trackY - boxH / 2 - 6,
        boxW + 12,
        boxH + 12,
        17,
      );
    }
  }

  private drawFulcrumGauge(cx: number, cy: number, compact: boolean): void {
    const plateW = Math.min(this.viewW - 40, compact ? 520 : 650);
    const plateH = compact ? 52 : 66;
    const isTesting = this.liftProgress > 0.45;
    const isBroken = isTesting && Boolean(this.visState?.puzzle.isEssential);
    const isIntact = isTesting && !isBroken;

    this.gaugeGfx.clear();
    // Backing plate
    const bgCol = isBroken ? 0x6b201c : isIntact ? 0x15544d : 0x183454;
    const borderCol = isBroken ? 0xff8a7d : isIntact ? 0x66e3cf : 0xc99438;
    this.gaugeGfx.fillStyle(bgCol, 0.9);
    this.gaugeGfx.fillRoundedRect(cx - plateW / 2, cy - plateH / 2, plateW, plateH, 12);
    this.gaugeGfx.lineStyle(2.5, borderCol, 1);
    this.gaugeGfx.strokeRoundedRect(cx - plateW / 2, cy - plateH / 2, plateW, plateH, 12);

    // Small Balance Scale Fulcrum icon on the left side of the plate
    const fx = cx - plateW / 2 + (compact ? 26 : 34);
    const fy = cy + 6;
    const angle = this.gaugeTilt * 0.36;
    const armLen = compact ? 14 : 18;
    const lx = fx - Math.cos(angle) * armLen;
    const ly = fy - Math.sin(angle) * armLen - 8;
    const rx = fx + Math.cos(angle) * armLen;
    const ry = fy + Math.sin(angle) * armLen - 8;

    // Fulcrum triangle
    this.gaugeGfx.fillStyle(0xf0c96e, 1);
    this.gaugeGfx.fillTriangle(fx, fy - 8, fx - 7, fy + 6, fx + 7, fy + 6);
    // Beam
    this.gaugeGfx.lineStyle(3, 0xf7eedb, 1);
    this.gaugeGfx.lineBetween(lx, ly, rx, ry);
    // Pans
    this.gaugeGfx.fillStyle(borderCol, 1);
    this.gaugeGfx.fillCircle(lx, ly + 4, 4);
    this.gaugeGfx.fillCircle(rx, ry + 4, 4);

    // Position gauge texts
    const textCenterX = cx + 16;
    if (isTesting) {
      this.gaugeTitleText.setPosition(textCenterX, cy - (compact ? 11 : 14));
      this.gaugeHintText
        .setPosition(textCenterX, cy + (compact ? 11 : 14))
        .setColor('#fff8e6')
        .setVisible(true);
    } else {
      this.gaugeTitleText.setPosition(textCenterX, cy);
      this.gaugeHintText.setVisible(false);
    }
  }
}
