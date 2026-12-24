import Phaser from 'phaser';
import { COLLECTOR_BADGES, getVaultConfig, RULES, WORD_BANK } from '../data/wordBank';
import { vaultAudio } from '../systems/audioManager';
import { vaultStorage } from '../systems/storageManager';
import type { GameStateSnapshot, RuleDefinition, RuleId, VaultLevelConfig, WordEntry } from '../types';

interface ActiveToken {
  entry: WordEntry;
  progress: number; // 0 = left entry of belt, 1 = sorter hub jam point
  container: Phaser.GameObjects.Container;
  bgSprite: Phaser.GameObjects.Image;
  promptText: Phaser.GameObjects.Text;
  tagBg: Phaser.GameObjects.Graphics;
  tagText: Phaser.GameObjects.Text;
  starSprite?: Phaser.GameObjects.Image;
  highlightRing: Phaser.GameObjects.Graphics;
  routed: boolean;
}

interface GateButtonUI {
  rule: RuleDefinition;
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  hitZone: Phaser.GameObjects.Rectangle;
  keyBadge: Phaser.GameObjects.Text;
  titleText: Phaser.GameObjects.Text;
  subText: Phaser.GameObjects.Text;
  flashAlpha: number;
  flashColor: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface VaultSceneCallbacks {
  onSceneReady: () => void;
  onVaultCleared: (vaultNum: number, vaultName: string, score: number, accuracyPct: number) => void;
  onGameOver: (reason: string, score: number, highScore: number, welds: number) => void;
  onOpenLedger: () => void;
}

export class VaultScene extends Phaser.Scene {
  private callbacks?: VaultSceneCallbacks;

  // Game state
  private screen: 'title' | 'playing' | 'cleared' | 'gameover' = 'title';
  private paused = false;
  private vaultConfig: VaultLevelConfig = getVaultConfig(1);
  private score = 0;
  private lives = 3;
  private weldsDone = 0;
  private totalAttempts = 0;
  private correctAttempts = 0;
  private streak = 0;
  private timeLeft = 75;
  private spawnTimer = 0;
  private beltTickTimer = 0;

  // Overdrive Surge state
  private overdriveCooldown = 18;
  private overdriveWarningTimer = 0;
  private overdriveActiveTimer = 0;

  // Chrono-Brake Slow-Mo state
  private chronoCharge = 1.0; // 0..1
  private chronoActiveTimer = 0;
  private readonly chronoDuration = 4.6;
  private readonly chronoRechargeRate = 1 / 12.5;

  // Word queue
  private wordBag: WordEntry[] = [];
  private activeTokens: ActiveToken[] = [];
  private demoTokens: ActiveToken[] = [];

  // Display objects
  private bgFloor!: Phaser.GameObjects.Image;
  private vignetteGfx!: Phaser.GameObjects.Graphics;
  private pipesGfx!: Phaser.GameObjects.Graphics;
  private conveyorTile!: Phaser.GameObjects.TileSprite;
  private beltOverlayGfx!: Phaser.GameObjects.Graphics;
  private reticleGfx!: Phaser.GameObjects.Graphics;
  private sorterHub!: Phaser.GameObjects.Image;
  private vaultDoor!: Phaser.GameObjects.Image;
  private vaultGaugeGfx!: Phaser.GameObjects.Graphics;
  private doorTimerText!: Phaser.GameObjects.Text;
  private doorLockText!: Phaser.GameObjects.Text;

  // Chrono lever console
  private leverContainer!: Phaser.GameObjects.Container;
  private leverBgGfx!: Phaser.GameObjects.Graphics;
  private leverSprite!: Phaser.GameObjects.Sprite;
  private leverHitZone!: Phaser.GameObjects.Rectangle;
  private leverTitleText!: Phaser.GameObjects.Text;
  private leverSubText!: Phaser.GameObjects.Text;
  private leverChargeGfx!: Phaser.GameObjects.Graphics;

  // Rule gate buttons
  private gates: GateButtonUI[] = [];

  // Top HUD
  private hudBgGfx!: Phaser.GameObjects.Graphics;
  private hudVaultText!: Phaser.GameObjects.Text;
  private hudScoreText!: Phaser.GameObjects.Text;
  private hudStreakText!: Phaser.GameObjects.Text;
  private hudSealsGfx!: Phaser.GameObjects.Graphics;
  private muteBtnContainer!: Phaser.GameObjects.Container;
  private muteBtnBg!: Phaser.GameObjects.Graphics;
  private muteBtnText!: Phaser.GameObjects.Text;
  private ledgerBtnContainer!: Phaser.GameObjects.Container;
  private ledgerBtnBg!: Phaser.GameObjects.Graphics;
  private ledgerBtnText!: Phaser.GameObjects.Text;

  // Feedback Toast Banner
  private toastContainer!: Phaser.GameObjects.Container;
  private toastBg!: Phaser.GameObjects.Graphics;
  private toastTitle!: Phaser.GameObjects.Text;
  private toastBody!: Phaser.GameObjects.Text;
  private toastTimer = 0;
  private toastBadgeIcon!: Phaser.GameObjects.Image;

  // Layout geometry cache
  private layoutGeo = {
    w: 1280,
    h: 720,
    topH: 56,
    beltStartX: 0,
    hubX: 600,
    beltY: 380,
    beltH: 130,
    gateX: 880,
    gateW: 240,
    doorX: 1150,
    doorY: 380,
    doorRadius: 72,
    leverX: 180,
    leverY: 590,
  };

  // Hardware gamepad edge detection
  private prevGamepadButtons: boolean[] = [];
  private isCoarsePointer = false;

  constructor() {
    super({ key: 'VaultScene' });
  }

  setCallbacks(cb: VaultSceneCallbacks): void {
    this.callbacks = cb;
  }

  preload(): void {
    this.load.image('vault_floor', 'assets/backgrounds/vault_floor.png');
    this.load.image('conveyor_tile', 'assets/sprites/conveyor_tile.png');
    this.load.image('vault_door', 'assets/sprites/vault_door.png');
    this.load.image('sorter_hub', 'assets/sprites/sorter_hub.png');
    this.load.image('word_ingot', 'assets/sprites/word_ingot.png');
    this.load.image('word_ingot_gold', 'assets/sprites/word_ingot_gold.png');
    this.load.image('collector_badge', 'assets/sprites/collector_badge.png');
    this.load.spritesheet('chrono_lever', 'assets/sprites/chrono_lever_2x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
  }

  create(): void {
    // Reset per-run flags safely for Phaser singleton scene reuse
    this.screen = 'title';
    this.paused = false;
    this.activeTokens = [];
    this.demoTokens = [];
    this.gates = [];
    this.prevGamepadButtons = [];
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;

    this.ensureParticleTexture();

    // 1. Background floor + warm vignette
    this.bgFloor = this.add.image(0, 0, 'vault_floor').setOrigin(0.5, 0.5).setDepth(0);
    this.vignetteGfx = this.add.graphics().setDepth(1);

    // 2. Pneumatic connecting pipes (behind conveyor & hub)
    this.pipesGfx = this.add.graphics().setDepth(2);

    // 3. Conveyor belt TileSprite + rail overlays + inspection reticle
    this.conveyorTile = this.add.tileSprite(0, 0, 600, 128, 'conveyor_tile').setOrigin(0, 0.5).setDepth(3);
    this.beltOverlayGfx = this.add.graphics().setDepth(4);
    this.reticleGfx = this.add.graphics().setDepth(5);

    // 4. Sorter Gate Hub
    this.sorterHub = this.add.image(0, 0, 'sorter_hub').setOrigin(0.5, 0.5).setDepth(12);

    // 5. Vault Door + Circular Timer / Lock Gauge
    this.vaultGaugeGfx = this.add.graphics().setDepth(11);
    this.vaultDoor = this.add.image(0, 0, 'vault_door').setOrigin(0.5, 0.5).setDepth(12);
    this.doorTimerText = this.add
      .text(0, 0, '01:15', {
        fontFamily: 'ChakraVault, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#f8e2a4',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(14);
    this.doorLockText = this.add
      .text(0, 0, '0 / 8 WELDS', {
        fontFamily: 'ChakraVault, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#86efac',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(14);

    // 6. Four Brass Rule Chute Gates
    this.createRuleGates();

    // 7. Chrono-Brake Slow-Motion Lever Console
    this.createChronoLever();

    // 8. Top HUD Bar
    this.createTopHud();

    // 9. Feedback Toast Banner
    this.createToastBanner();

    // 10. Input bindings
    this.bindKeyboardInput();

    // 11. Layout & resize listener
    this.layout(this.scale.width, this.scale.height);
    this.scale.on('resize', this.handleResize, this);

    // 12. Spawn decorative live ingots for title screen backdrop
    this.spawnDemoTokens();

    // Clean up resize listener on shutdown
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
    });

    this.callbacks?.onSceneReady();
  }

  private ensureParticleTexture(): void {
    if (this.textures.exists('spark_dot')) return;
    const tex = this.textures.createCanvas('spark_dot', 16, 16);
    if (!tex) return;
    const ctx = tex.getContext();
    const grad = ctx.createRadialGradient(8, 8, 1, 8, 8, 8);
    grad.addColorStop(0, 'rgba(255, 252, 225, 1)');
    grad.addColorStop(0.5, 'rgba(251, 191, 36, 0.85)');
    grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 16);
    tex.refresh();
  }

  private createRuleGates(): void {
    for (const rule of RULES) {
      const container = this.add.container(0, 0).setDepth(15);
      const bg = this.add.graphics();
      const hitZone = this.add
        .rectangle(0, 0, 220, 64, 0x000000, 0.001)
        .setInteractive({ useHandCursor: true });

      const keyBadge = this.add
        .text(0, 0, this.isCoarsePointer ? rule.keyNum : `${rule.keyNum}/${rule.keyAlpha}`, {
          fontFamily: 'ChakraVault, sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#08121c',
          backgroundColor: rule.colorHex,
          padding: { left: 6, right: 6, top: 3, bottom: 3 },
        })
        .setOrigin(0, 0.5);

      const titleText = this.add
        .text(0, 0, rule.shortLabel, {
          fontFamily: 'ChakraVault, sans-serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#f8eed6',
        })
        .setOrigin(0, 0.5);

      const subText = this.add
        .text(0, 0, rule.subLabel, {
          fontFamily: 'ChakraVault, sans-serif',
          fontSize: '12px',
          color: rule.accentHex,
        })
        .setOrigin(0, 0.5);

      container.add([bg, hitZone, keyBadge, titleText, subText]);

      const gateObj: GateButtonUI = {
        rule,
        container,
        bg,
        hitZone,
        keyBadge,
        titleText,
        subText,
        flashAlpha: 0,
        flashColor: rule.colorInt,
        x: 0,
        y: 0,
        w: 220,
        h: 64,
      };

      hitZone.on('pointerdown', () => {
        if (this.screen !== 'playing' || this.paused) return;
        void vaultAudio.initAndUnlock();
        this.routeGate(rule.id);
      });

      hitZone.on('pointerover', () => {
        if (this.screen === 'playing') {
          gateObj.flashAlpha = Math.max(gateObj.flashAlpha, 0.25);
          gateObj.flashColor = rule.colorInt;
        }
      });

      this.gates.push(gateObj);
    }
  }

  private createChronoLever(): void {
    this.leverContainer = this.add.container(0, 0).setDepth(15);
    this.leverBgGfx = this.add.graphics();
    this.leverSprite = this.add.sprite(-62, 0, 'chrono_lever', 0).setOrigin(0.5, 0.5);
    this.leverTitleText = this.add
      .text(-16, -15, 'CHRONO-BRAKE', {
        fontFamily: 'ChakraVault, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#f8e2a4',
      })
      .setOrigin(0, 0.5);
    this.leverSubText = this.add
      .text(-16, 4, this.isCoarsePointer ? 'TAP FOR SLOW-MO' : '[SPACE] · SLOW-MO', {
        fontFamily: 'ChakraVault, sans-serif',
        fontSize: '11px',
        color: '#7dd3fc',
      })
      .setOrigin(0, 0.5);
    this.leverChargeGfx = this.add.graphics();
    this.leverHitZone = this.add
      .rectangle(0, 0, 220, 74, 0x000000, 0.001)
      .setInteractive({ useHandCursor: true });

    this.leverHitZone.on('pointerdown', () => {
      if (this.screen !== 'playing' || this.paused) return;
      void vaultAudio.initAndUnlock();
      this.triggerChrono();
    });

    this.leverContainer.add([
      this.leverBgGfx,
      this.leverSprite,
      this.leverTitleText,
      this.leverSubText,
      this.leverChargeGfx,
      this.leverHitZone,
    ]);
  }

  private createTopHud(): void {
    this.hudBgGfx = this.add.graphics().setDepth(20);
    this.hudVaultText = this.add
      .text(0, 0, 'VAULT 1 · APPRENTICE CHAMBER', {
        fontFamily: 'SpectralVault, Georgia, serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f8e2a4',
      })
      .setOrigin(0, 0.5)
      .setDepth(21);

    this.hudScoreText = this.add
      .text(0, 0, 'SCORE 0', {
        fontFamily: 'ChakraVault, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(21);

    this.hudStreakText = this.add
      .text(0, 0, 'STREAK x1', {
        fontFamily: 'ChakraVault, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#6ee7b7',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(21);

    this.hudSealsGfx = this.add.graphics().setDepth(21);

    // Ledger button
    this.ledgerBtnContainer = this.add.container(0, 0).setDepth(22);
    this.ledgerBtnBg = this.add.graphics();
    this.ledgerBtnText = this.add
      .text(0, 0, `BADGES 0/${COLLECTOR_BADGES.length}`, {
        fontFamily: 'ChakraVault, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f8e2a4',
      })
      .setOrigin(0.5, 0.5);
    const ledgerHit = this.add
      .rectangle(0, 0, 108, 36, 0x000000, 0.001)
      .setInteractive({ useHandCursor: true });
    ledgerHit.on('pointerdown', () => {
      if (this.screen === 'playing') {
        void vaultAudio.initAndUnlock();
        this.callbacks?.onOpenLedger();
      }
    });
    this.ledgerBtnContainer.add([this.ledgerBtnBg, this.ledgerBtnText, ledgerHit]);

    // Mute button
    this.muteBtnContainer = this.add.container(0, 0).setDepth(22);
    this.muteBtnBg = this.add.graphics();
    this.muteBtnText = this.add
      .text(0, 0, 'SFX ON', {
        fontFamily: 'ChakraVault, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#cbd5e1',
      })
      .setOrigin(0.5, 0.5);
    const muteHit = this.add
      .rectangle(0, 0, 74, 36, 0x000000, 0.001)
      .setInteractive({ useHandCursor: true });
    muteHit.on('pointerdown', () => {
      const muted = vaultAudio.toggleMute();
      this.updateMuteLabel(muted);
    });
    this.muteBtnContainer.add([this.muteBtnBg, this.muteBtnText, muteHit]);
    this.updateMuteLabel(vaultAudio.isMuted());
  }

  private updateMuteLabel(muted: boolean): void {
    this.muteBtnText.setText(muted ? 'MUTED' : 'SFX ON');
    this.muteBtnText.setColor(muted ? '#fda4af' : '#6ee7b7');
  }

  private createToastBanner(): void {
    this.toastContainer = this.add.container(0, 0).setDepth(18).setAlpha(0);
    this.toastBg = this.add.graphics();
    this.toastBadgeIcon = this.add.image(-190, 0, 'collector_badge').setDisplaySize(38, 38).setVisible(false);
    this.toastTitle = this.add
      .text(0, -10, '', {
        fontFamily: 'ChakraVault, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#f8e2a4',
      })
      .setOrigin(0.5, 0.5);
    this.toastBody = this.add
      .text(0, 11, '', {
        fontFamily: 'ChakraVault, sans-serif',
        fontSize: '13px',
        color: '#e2f1ec',
        align: 'center',
      })
      .setOrigin(0.5, 0.5);
    this.toastContainer.add([this.toastBg, this.toastBadgeIcon, this.toastTitle, this.toastBody]);
  }

  private bindKeyboardInput(): void {
    const kb = this.input.keyboard;
    if (!kb) return;
    kb.on('keydown', (ev: KeyboardEvent) => {
      if (this.screen !== 'playing' || this.paused) return;
      void vaultAudio.initAndUnlock();
      const key = ev.key.toLowerCase();
      if (key === '1' || key === 'a') {
        this.routeGate('double');
      } else if (key === '2' || key === 's') {
        this.routeGate('drop_e');
      } else if (key === '3' || key === 'd') {
        this.routeGate('keep_e');
      } else if (key === '4' || key === 'f') {
        this.routeGate('exception');
      } else if (ev.code === 'Space') {
        ev.preventDefault();
        this.triggerChrono();
      } else if (key === 'm') {
        const muted = vaultAudio.toggleMute();
        this.updateMuteLabel(muted);
      }
    });
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.layout(gameSize.width, gameSize.height);
  }

  private layout(w: number, h: number): void {
    const compact = h < 480 || w < 860;
    const topH = Phaser.Math.Clamp(Math.round(h * 0.1), 44, 58);
    const playTop = topH + 8;
    const playBot = h - 10;
    const playH = Math.max(200, playBot - playTop);

    const hubX = Math.round(w * (compact ? 0.44 : 0.47));
    const beltY = Math.round(playTop + playH * 0.52);
    const beltH = Phaser.Math.Clamp(Math.round(playH * 0.27), 86, 138);

    const gateW = Phaser.Math.Clamp(Math.round(w * (compact ? 0.27 : 0.24)), 178, 274);
    const gateX = Math.round(hubX + (w - hubX) * 0.36);

    const doorX = Math.round(w - Math.max(70, w * 0.1));
    const doorY = beltY;
    const doorRadius = Phaser.Math.Clamp(Math.round(Math.min(w * 0.08, playH * 0.23)), 46, 86);

    const leverX = Math.round(Math.max(122, hubX * 0.36));
    const leverY = Math.round(beltY + beltH * 0.5 + (playBot - (beltY + beltH * 0.5)) * 0.54);

    this.layoutGeo = {
      w,
      h,
      topH,
      beltStartX: 0,
      hubX,
      beltY,
      beltH,
      gateX,
      gateW,
      doorX,
      doorY,
      doorRadius,
      leverX,
      leverY,
    };

    // Background cover
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bgFloor.setPosition(w / 2, h / 2).setScale(bgScale);

    // Vignette
    this.vignetteGfx.clear();
    this.vignetteGfx.fillStyle(0x040b12, 0.42);
    this.vignetteGfx.fillRect(0, 0, w, h);

    // Conveyor belt
    this.conveyorTile.setPosition(0, beltY);
    this.conveyorTile.setSize(hubX, beltH);
    const tileScaleY = beltH / 1024;
    this.conveyorTile.setTileScale(tileScaleY, tileScaleY);

    // Sorter Hub
    const hubSize = Phaser.Math.Clamp(Math.round(beltH * 1.18), 96, 152);
    this.sorterHub.setPosition(hubX, beltY).setDisplaySize(hubSize, hubSize);

    // Vault Door
    this.vaultDoor.setPosition(doorX, doorY).setDisplaySize(doorRadius * 2, doorRadius * 2);
    const plaqueY = doorY + doorRadius + (compact ? 32 : 40);
    this.doorTimerText.setPosition(doorX, plaqueY - (compact ? 9 : 11));
    this.doorTimerText.setFontSize(compact ? '16px' : '21px');
    this.doorLockText.setPosition(doorX, plaqueY + (compact ? 10 : 12));
    this.doorLockText.setFontSize(compact ? '11px' : '12px');

    // 4 Rule Chute Gates stacked vertically
    const gateTop = playTop + (compact ? 14 : 38);
    const gateBot = playBot - (compact ? 8 : 18);
    const totalGateSpan = gateBot - gateTop;
    const gap = compact ? 8 : 12;
    const gateH = Phaser.Math.Clamp(Math.floor((totalGateSpan - gap * 3) / 4), 46, 86);
    const actualSpan = gateH * 4 + gap * 3;
    const startY = gateTop + (totalGateSpan - actualSpan) / 2 + gateH / 2;

    for (let i = 0; i < this.gates.length; i++) {
      const g = this.gates[i];
      g.x = gateX;
      g.y = Math.round(startY + i * (gateH + gap));
      g.w = gateW;
      g.h = gateH;
      g.container.setPosition(g.x, g.y);
      g.hitZone.setSize(g.w, g.h);

      const padX = compact ? 10 : 14;
      g.keyBadge.setFontSize(compact ? '11px' : '13px');
      g.keyBadge.setPosition(-g.w / 2 + padX, 0);

      const textX = -g.w / 2 + padX + (compact ? 36 : 46);
      g.titleText.setFontSize(compact ? '13px' : '15px');
      g.titleText.setPosition(textX, -Math.round(g.h * 0.16));

      g.subText.setFontSize(compact ? '10px' : '12px');
      g.subText.setPosition(textX, Math.round(g.h * 0.18));
      this.redrawGate(g);
    }

    // Draw brass pneumatic chute pipes connecting hub to each gate and gates to vault door
    this.drawChutePipes();

    // Chrono-Brake Lever Console
    const leverW = compact ? 204 : 236;
    const leverH = compact ? 58 : 72;
    this.leverContainer.setPosition(leverX, Math.min(leverY, playBot - leverH / 2 - 4));
    this.leverHitZone.setSize(leverW, leverH);
    this.leverSprite.setPosition(-leverW / 2 + (compact ? 32 : 38), 0);
    this.leverSprite.setDisplaySize(leverH * 1.48, leverH * 1.48);
    this.leverTitleText.setPosition(-leverW / 2 + (compact ? 64 : 76), -Math.round(leverH * 0.22));
    this.leverTitleText.setFontSize(compact ? '12px' : '14px');
    this.leverSubText.setPosition(-leverW / 2 + (compact ? 64 : 76), 0);
    this.leverSubText.setFontSize(compact ? '10px' : '11px');
    this.redrawChronoConsole(leverW, leverH);

    // Top HUD
    this.layoutTopHud(w, topH, compact);

    // Toast banner positioned cleanly above conveyor
    const toastY = Math.round(playTop + Math.max(30, (beltY - beltH / 2 - playTop) * 0.48));
    this.toastContainer.setPosition(Math.round(hubX * 0.56), toastY);

    // Reposition active & demo tokens to match new belt geometry
    for (const tok of [...this.activeTokens, ...this.demoTokens]) {
      this.positionToken(tok);
    }
    this.drawVaultDoorGauge();
    this.drawInspectionReticle();
  }

  private layoutTopHud(w: number, topH: number, compact: boolean): void {
    this.hudBgGfx.clear();
    this.hudBgGfx.fillStyle(0x071520, 0.92);
    this.hudBgGfx.fillRect(0, 0, w, topH);
    this.hudBgGfx.lineStyle(2, 0xd4a84f, 0.9);
    this.hudBgGfx.lineBetween(0, topH, w, topH);

    const leftSafe = this.isCoarsePointer ? 54 : 18;
    this.hudVaultText.setPosition(leftSafe, topH / 2);
    this.hudVaultText.setFontSize(compact ? '14px' : '18px');

    this.hudScoreText.setPosition(Math.round(w * 0.47), topH / 2 - 7);
    this.hudScoreText.setFontSize(compact ? '15px' : '18px');
    this.hudStreakText.setPosition(Math.round(w * 0.47), topH / 2 + 12);
    this.hudStreakText.setFontSize(compact ? '10px' : '12px');

    const muteX = w - 48;
    const ledgerX = muteX - 96;
    this.muteBtnContainer.setPosition(muteX, topH / 2);
    this.ledgerBtnContainer.setPosition(ledgerX, topH / 2);

    this.muteBtnBg.clear();
    this.muteBtnBg.fillStyle(0x102938, 1);
    this.muteBtnBg.fillRoundedRect(-36, -15, 72, 30, 6);
    this.muteBtnBg.lineStyle(1.5, 0x8ea99f, 0.8);
    this.muteBtnBg.strokeRoundedRect(-36, -15, 72, 30, 6);

    this.ledgerBtnBg.clear();
    this.ledgerBtnBg.fillStyle(0x123338, 1);
    this.ledgerBtnBg.fillRoundedRect(-54, -15, 108, 30, 6);
    this.ledgerBtnBg.lineStyle(1.5, 0xd4a84f, 0.85);
    this.ledgerBtnBg.strokeRoundedRect(-54, -15, 108, 30, 6);

    this.redrawIntegritySeals();
  }

  private redrawIntegritySeals(): void {
    const { w, topH } = this.layoutGeo;
    this.hudSealsGfx.clear();
    const startX = w - 260;
    const cy = topH / 2;
    for (let i = 0; i < 3; i++) {
      const cx = startX + i * 24;
      const intact = i < this.lives;
      this.hudSealsGfx.fillStyle(intact ? 0xd4a84f : 0x243440, 1);
      this.hudSealsGfx.fillCircle(cx, cy, 8);
      this.hudSealsGfx.fillStyle(intact ? 0x10b981 : 0x111c24, 1);
      this.hudSealsGfx.fillCircle(cx, cy, 4.5);
      this.hudSealsGfx.lineStyle(1.5, intact ? 0xfef08a : 0x475569, 0.9);
      this.hudSealsGfx.strokeCircle(cx, cy, 8);
    }
  }

  private drawChutePipes(): void {
    const { hubX, beltY, doorX, doorY } = this.layoutGeo;
    this.pipesGfx.clear();

    for (const g of this.gates) {
      const targetX = g.x - g.w / 2;
      const targetY = g.y;
      // Outer brass pipe casing
      this.pipesGfx.lineStyle(14, 0x273944, 0.92);
      this.pipesGfx.lineBetween(hubX, beltY, targetX, targetY);
      this.pipesGfx.lineStyle(9, 0x7c5d26, 0.78);
      this.pipesGfx.lineBetween(hubX, beltY, targetX, targetY);
      this.pipesGfx.lineStyle(2, g.rule.colorInt, 0.5);
      this.pipesGfx.lineBetween(hubX, beltY, targetX, targetY);

      // Output feed pipe into vault door
      const rightX = g.x + g.w / 2;
      this.pipesGfx.lineStyle(8, 0x1f313b, 0.85);
      this.pipesGfx.lineBetween(rightX, targetY, doorX, doorY);
      this.pipesGfx.lineStyle(2, 0xd4a84f, 0.35);
      this.pipesGfx.lineBetween(rightX, targetY, doorX, doorY);
    }
  }

  private redrawGate(g: GateButtonUI): void {
    g.bg.clear();
    const hw = g.w / 2;
    const hh = g.h / 2;

    // Deep enamel plate
    g.bg.fillStyle(0x0b202c, 0.95);
    g.bg.fillRoundedRect(-hw, -hh, g.w, g.h, 9);

    // Subtle colored left accent bar
    g.bg.fillStyle(g.rule.colorInt, 0.85);
    g.bg.fillRoundedRect(-hw, -hh, 6, g.h, { tl: 9, bl: 9, tr: 0, br: 0 });

    // Flash overlay
    if (g.flashAlpha > 0.01) {
      g.bg.fillStyle(g.flashColor, g.flashAlpha);
      g.bg.fillRoundedRect(-hw, -hh, g.w, g.h, 9);
    }

    // Brushed brass frame
    g.bg.lineStyle(2.2, g.flashAlpha > 0.2 ? g.flashColor : 0xd4a84f, 0.92);
    g.bg.strokeRoundedRect(-hw, -hh, g.w, g.h, 9);
  }

  private redrawChronoConsole(leverW = 220, leverH = 68): void {
    const hw = leverW / 2;
    const hh = leverH / 2;
    const ready = this.chronoCharge >= 0.999 && this.chronoActiveTimer <= 0;
    const active = this.chronoActiveTimer > 0;

    this.leverBgGfx.clear();
    this.leverBgGfx.fillStyle(active ? 0x12324a : 0x0b1f2b, 0.94);
    this.leverBgGfx.fillRoundedRect(-hw, -hh, leverW, leverH, 10);
    this.leverBgGfx.lineStyle(2, active ? 0x38bdf8 : ready ? 0x10b981 : 0x9b7938, 0.92);
    this.leverBgGfx.strokeRoundedRect(-hw, -hh, leverW, leverH, 10);

    // Lever sprite state: 0 = UP (ready), 1 = DOWN (engaged)
    this.leverSprite.setFrame(active ? 1 : 0);

    // Charge bar
    this.leverChargeGfx.clear();
    const barX = -hw + (leverW < 215 ? 64 : 76);
    const barY = Math.round(hh * 0.42);
    const barW = leverW - (barX + hw) - 14;
    const barH = 8;

    this.leverChargeGfx.fillStyle(0x061119, 1);
    this.leverChargeGfx.fillRoundedRect(barX, barY, barW, barH, 4);

    const fillRatio = active
      ? Phaser.Math.Clamp(this.chronoActiveTimer / this.chronoDuration, 0, 1)
      : Phaser.Math.Clamp(this.chronoCharge, 0, 1);
    const fillColor = active ? 0x38bdf8 : ready ? 0x10b981 : 0xd4a84f;
    if (fillRatio > 0.01) {
      this.leverChargeGfx.fillStyle(fillColor, 1);
      this.leverChargeGfx.fillRoundedRect(barX, barY, Math.max(4, barW * fillRatio), barH, 4);
    }

    if (active) {
      this.leverSubText.setText('SLOW-MO ENGAGED!');
      this.leverSubText.setColor('#7dd3fc');
    } else if (ready) {
      this.leverSubText.setText(this.isCoarsePointer ? 'READY · TAP LEVER' : 'READY · [SPACE]');
      this.leverSubText.setColor('#6ee7b7');
    } else {
      this.leverSubText.setText(`CHARGING ${Math.floor(this.chronoCharge * 100)}%`);
      this.leverSubText.setColor('#d4a84f');
    }
  }

  private drawInspectionReticle(): void {
    const { hubX, beltY, beltH } = this.layoutGeo;
    this.reticleGfx.clear();
    const zoneW = Math.min(220, hubX * 0.4);
    const zoneH = beltH + 10;
    const zoneX = hubX - zoneW - 26;
    const zoneY = beltY - zoneH / 2;

    const color =
      this.overdriveActiveTimer > 0
        ? 0xf43f5e
        : this.chronoActiveTimer > 0
        ? 0x38bdf8
        : 0xf59e0b;

    this.reticleGfx.lineStyle(2.5, color, 0.72);
    // Corner brackets around inspection weld zone
    const c = 16;
    // Top-left
    this.reticleGfx.lineBetween(zoneX, zoneY, zoneX + c, zoneY);
    this.reticleGfx.lineBetween(zoneX, zoneY, zoneX, zoneY + c);
    // Top-right
    this.reticleGfx.lineBetween(zoneX + zoneW, zoneY, zoneX + zoneW - c, zoneY);
    this.reticleGfx.lineBetween(zoneX + zoneW, zoneY, zoneX + zoneW, zoneY + c);
    // Bottom-left
    this.reticleGfx.lineBetween(zoneX, zoneY + zoneH, zoneX + c, zoneY + zoneH);
    this.reticleGfx.lineBetween(zoneX, zoneY + zoneH, zoneX, zoneY + zoneH - c);
    // Bottom-right
    this.reticleGfx.lineBetween(zoneX + zoneW, zoneY + zoneH, zoneX + zoneW - c, zoneY + zoneH);
    this.reticleGfx.lineBetween(zoneX + zoneW, zoneY + zoneH, zoneX + zoneW, zoneY + zoneH - c);
  }

  private drawVaultDoorGauge(): void {
    const { doorX, doorY, doorRadius } = this.layoutGeo;
    this.vaultGaugeGfx.clear();

    // Recessed gauge backdrop ring
    const ringR = doorRadius + 10;
    this.vaultGaugeGfx.lineStyle(8, 0x091924, 0.92);
    this.vaultGaugeGfx.strokeCircle(doorX, doorY, ringR);

    // Timer arc
    const timeRatio = Phaser.Math.Clamp(this.timeLeft / this.vaultConfig.timeLimitSec, 0, 1);
    const timerColor = timeRatio > 0.35 ? 0x10b981 : timeRatio > 0.18 ? 0xf59e0b : 0xf43f5e;
    if (timeRatio > 0.005) {
      this.vaultGaugeGfx.lineStyle(6, timerColor, 0.95);
      this.vaultGaugeGfx.beginPath();
      this.vaultGaugeGfx.arc(
        doorX,
        doorY,
        ringR,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * timeRatio,
        false,
      );
      this.vaultGaugeGfx.strokePath();
    }

    // Lock progress pips around outer edge
    const totalPips = this.vaultConfig.targetWelds;
    const pipR = ringR + 10;
    for (let i = 0; i < totalPips; i++) {
      const ang = -Math.PI / 2 + (i / totalPips) * Math.PI * 2;
      const px = doorX + Math.cos(ang) * pipR;
      const py = doorY + Math.sin(ang) * pipR;
      const unlocked = i < this.weldsDone;
      this.vaultGaugeGfx.fillStyle(unlocked ? 0xfbbf24 : 0x1e3240, 1);
      this.vaultGaugeGfx.fillCircle(px, py, unlocked ? 4.2 : 3);
      if (unlocked) {
        this.vaultGaugeGfx.lineStyle(1.2, 0xfef9c3, 0.95);
        this.vaultGaugeGfx.strokeCircle(px, py, 4.2);
      }
    }

    // Readout plaque below vault door
    const compact = this.layoutGeo.h < 480 || this.layoutGeo.w < 860;
    const plaqueW = Math.max(110, doorRadius * 1.72);
    const plaqueH = compact ? 46 : 54;
    const plaqueY = doorY + doorRadius + (compact ? 32 : 40);
    this.vaultGaugeGfx.fillStyle(0x091b27, 0.95);
    this.vaultGaugeGfx.fillRoundedRect(doorX - plaqueW / 2, plaqueY - plaqueH / 2, plaqueW, plaqueH, 8);
    this.vaultGaugeGfx.lineStyle(1.8, 0xd4a84f, 0.85);
    this.vaultGaugeGfx.strokeRoundedRect(doorX - plaqueW / 2, plaqueY - plaqueH / 2, plaqueW, plaqueH, 8);

    const secs = Math.max(0, Math.ceil(this.timeLeft));
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');
    this.doorTimerText.setText(`${mm}:${ss}`);
    this.doorTimerText.setColor(timeRatio <= 0.18 ? '#fda4af' : '#f8e2a4');
    this.doorLockText.setText(`${this.weldsDone} / ${this.vaultConfig.targetWelds} WELDS`);
  }

  private drawBeltStatusOverlay(): void {
    const { hubX, beltY, beltH } = this.layoutGeo;
    this.beltOverlayGfx.clear();

    if (this.overdriveActiveTimer > 0 || this.overdriveWarningTimer > 0) {
      const pulse = 0.4 + 0.4 * Math.sin(this.time.now * 0.02);
      const color = this.overdriveActiveTimer > 0 ? 0xf43f5e : 0xf59e0b;
      this.beltOverlayGfx.lineStyle(4, color, pulse);
      this.beltOverlayGfx.lineBetween(0, beltY - beltH / 2 + 2, hubX - 18, beltY - beltH / 2 + 2);
      this.beltOverlayGfx.lineBetween(0, beltY + beltH / 2 - 2, hubX - 18, beltY + beltH / 2 - 2);
    } else if (this.chronoActiveTimer > 0) {
      this.beltOverlayGfx.fillStyle(0x38bdf8, 0.12);
      this.beltOverlayGfx.fillRect(0, beltY - beltH / 2, hubX - 16, beltH);
      this.beltOverlayGfx.lineStyle(3, 0x38bdf8, 0.78);
      this.beltOverlayGfx.lineBetween(0, beltY - beltH / 2 + 2, hubX - 18, beltY - beltH / 2 + 2);
      this.beltOverlayGfx.lineBetween(0, beltY + beltH / 2 - 2, hubX - 18, beltY + beltH / 2 - 2);
    }
  }

  // === PUBLIC LIFECYCLE / CONTROL API ===

  public startVault(vaultNumber = 1, keepScore = false): void {
    void vaultAudio.initAndUnlock();
    this.clearTokens(this.demoTokens);
    this.clearTokens(this.activeTokens);

    this.vaultConfig = getVaultConfig(vaultNumber);
    this.screen = 'playing';
    this.paused = false;
    if (!keepScore) {
      this.score = 0;
    }
    this.lives = 3;
    this.weldsDone = 0;
    this.totalAttempts = 0;
    this.correctAttempts = 0;
    this.streak = 0;
    this.timeLeft = this.vaultConfig.timeLimitSec;
    this.spawnTimer = 0.25; // First token arrives right away!
    this.overdriveCooldown = this.vaultConfig.overdriveIntervalSec;
    this.overdriveWarningTimer = 0;
    this.overdriveActiveTimer = 0;
    this.chronoCharge = 1.0;
    this.chronoActiveTimer = 0;
    this.toastTimer = 0;
    this.toastContainer.setAlpha(0);

    this.refillWordBag();
    const firstWord = this.drawNextWord();
    this.activeTokens.push(this.createTokenDisplay(firstWord, 0.24));
    this.spawnTimer = this.vaultConfig.spawnIntervalSec * 0.72;
    this.updateHudTexts();
    this.redrawIntegritySeals();
    this.drawVaultDoorGauge();
    this.redrawChronoConsole();
    this.drawInspectionReticle();
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public triggerOverdrive(): void {
    if (this.screen !== 'playing') return;
    this.overdriveWarningTimer = 1.45;
    this.overdriveActiveTimer = 0;
    vaultAudio.playOverdriveSiren();
    this.showToast('⚡ OVERDRIVE SURGE INCOMING! ⚡', 'Conveyor speed surge in 1.5s — brace the Chrono-Brake!', 0xf59e0b, false, 2.2);
  }

  public triggerChrono(): boolean {
    if (this.screen !== 'playing' || this.paused) return false;
    if (this.chronoActiveTimer > 0 || this.chronoCharge < 0.999) return false;
    this.chronoCharge = 0;
    this.chronoActiveTimer = this.chronoDuration;
    vaultAudio.playChronoLever();
    this.showToast('CHRONO-BRAKE ENGAGED', 'Belt slowed to 35% — inspect vowel-consonant & stress cues!', 0x38bdf8, false, 2.4);
    this.redrawChronoConsole();
    this.drawInspectionReticle();
    return true;
  }

  public routeGate(ruleId: RuleId): boolean {
    if (this.screen !== 'playing' || this.paused) return false;
    const gate = this.gates.find((g) => g.rule.id === ruleId);
    if (!gate) return false;

    gate.flashAlpha = 0.55;
    gate.flashColor = gate.rule.colorInt;
    vaultAudio.playGateSwitch();

    const target = this.getLeadingToken();
    if (!target) return false;

    target.routed = true;
    const idx = this.activeTokens.indexOf(target);
    if (idx >= 0) this.activeTokens.splice(idx, 1);

    this.totalAttempts += 1;
    const isCorrect = target.entry.rule === ruleId;

    // Animate ingot shooting into the chosen gate chute
    this.tweens.add({
      targets: target.container,
      x: gate.x - gate.w * 0.15,
      y: gate.y,
      scaleX: 0.45,
      scaleY: 0.45,
      alpha: 0,
      duration: 210,
      ease: 'Cubic.easeIn',
      onComplete: () => target.container.destroy(),
    });

    // Pulse the sorter hub
    this.tweens.add({
      targets: this.sorterHub,
      angle: this.sorterHub.angle + (isCorrect ? 45 : -25),
      duration: 200,
      ease: 'Back.easeOut',
    });

    if (isCorrect) {
      this.handleCorrectWeld(target.entry, gate);
    } else {
      this.handleWrongWeld(target.entry, gate, false);
    }

    // Ensure next token spawns swiftly if belt is now empty
    if (this.activeTokens.length === 0) {
      this.spawnTimer = Math.min(this.spawnTimer, 0.55);
    }
    return isCorrect;
  }

  private handleCorrectWeld(entry: WordEntry, gate: GateButtonUI): void {
    this.correctAttempts += 1;
    this.weldsDone += 1;
    this.streak += 1;
    const multiplier = Math.min(4, 1 + Math.floor((this.streak - 1) / 3));
    const basePts = entry.isExceptionBadge ? 250 : 100;
    const surgeBonus = this.overdriveActiveTimer > 0 ? 50 : 0;
    const gained = (basePts + surgeBonus) * multiplier;
    this.score += gained;

    // Bonus Chrono-Brake recharge on streaks
    if (this.chronoActiveTimer <= 0) {
      this.chronoCharge = Math.min(1, this.chronoCharge + 0.08);
    }

    const isNewBadge = vaultStorage.recordWeld(this.score, entry.badgeId);
    if (entry.isExceptionBadge) {
      vaultAudio.playExceptionBadge();
      const title = isNewBadge
        ? `★ BADGE UNLOCKED: ${entry.badgeTitle}!`
        : `★ ${entry.welded.toUpperCase()} (+${gained})`;
      this.showToast(title, entry.memoryHook || entry.explanation, 0xfbbf24, true, 3.6);
      void vaultStorage.commit();
    } else {
      vaultAudio.playWeldSuccess(this.streak);
      this.showToast(`✓ ${entry.welded.toUpperCase()}  (+${gained})`, entry.explanation, gate.rule.colorInt, false, 2.3);
    }

    // Spark burst at gate & vault door
    this.emitSparks(gate.x - gate.w * 0.3, gate.y, entry.isExceptionBadge ? 0xfbbf24 : gate.rule.colorInt, 18);
    this.emitSparks(this.layoutGeo.doorX, this.layoutGeo.doorY, 0xfbbf24, 10);

    // Rotate vault handwheel
    this.tweens.add({
      targets: this.vaultDoor,
      angle: this.vaultDoor.angle + 60,
      duration: 320,
      ease: 'Back.easeOut',
    });

    if (navigator.vibrate) {
      navigator.vibrate(14);
    }

    this.updateHudTexts();
    this.drawVaultDoorGauge();

    // Check vault cleared
    if (this.weldsDone >= this.vaultConfig.targetWelds) {
      this.completeVault();
    }
  }

  private handleWrongWeld(entry: WordEntry, gate: GateButtonUI | null, jammed: boolean): void {
    this.streak = 0;
    this.lives = Math.max(0, this.lives - 1);
    this.timeLeft = Math.max(0, this.timeLeft - 3);
    vaultAudio.playError();

    if (gate) {
      gate.flashAlpha = 0.7;
      gate.flashColor = 0xf43f5e;
    }

    this.cameras.main.shake(150, 0.005);
    const correctRule = RULES.find((r) => r.id === entry.rule)!;
    const prefix = jammed ? 'GATE JAMMED!' : `WRONG CHUTE · USE [${correctRule.keyNum}] ${correctRule.shortLabel}`;
    this.showToast(prefix, entry.explanation, 0xf43f5e, false, 3.6);

    if (navigator.vibrate) {
      navigator.vibrate([25, 30, 25]);
    }

    this.updateHudTexts();
    this.redrawIntegritySeals();
    this.drawVaultDoorGauge();

    if (this.lives <= 0) {
      this.endGame('Vault integrity seals ruptured after 3 misrouted welds.');
    }
  }

  private completeVault(): void {
    this.screen = 'cleared';
    this.clearTokens(this.activeTokens);
    const timeBonus = Math.round(this.timeLeft * 15);
    this.score += timeBonus;
    vaultStorage.recordVaultClear(this.vaultConfig.vaultNumber + 1, this.score);
    vaultAudio.playVaultUnlock();

    this.emitSparks(this.layoutGeo.doorX, this.layoutGeo.doorY, 0xfbbf24, 34);
    this.tweens.add({
      targets: this.vaultDoor,
      angle: this.vaultDoor.angle + 240,
      duration: 750,
      ease: 'Cubic.easeOut',
    });

    const acc = this.totalAttempts > 0 ? Math.round((this.correctAttempts / this.totalAttempts) * 100) : 100;
    this.updateHudTexts();
    this.callbacks?.onVaultCleared(this.vaultConfig.vaultNumber, this.vaultConfig.name, this.score, acc);
  }

  private endGame(reason: string): void {
    this.screen = 'gameover';
    this.clearTokens(this.activeTokens);
    if (this.score > vaultStorage.data.highScore) {
      vaultStorage.data.highScore = this.score;
    }
    void vaultStorage.commit();
    this.callbacks?.onGameOver(reason, this.score, vaultStorage.data.highScore, this.weldsDone);
  }

  private showToast(title: string, body: string, accentColor: number, showBadge: boolean, duration = 2.5): void {
    this.toastTitle.setText(title);
    this.toastBody.setText(body);
    this.toastBadgeIcon.setVisible(showBadge);

    const maxW = Math.min(this.layoutGeo.hubX * 0.96, 460);
    this.toastBody.setWordWrapWidth(maxW - (showBadge ? 74 : 32));
    const boxW = Math.max(280, Math.min(maxW, Math.max(this.toastTitle.width, this.toastBody.width) + (showBadge ? 78 : 38)));
    const boxH = Math.max(54, this.toastTitle.height + this.toastBody.height + 20);

    this.toastBg.clear();
    this.toastBg.fillStyle(0x071722, 0.94);
    this.toastBg.fillRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 10);
    this.toastBg.lineStyle(2.2, accentColor, 0.95);
    this.toastBg.strokeRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 10);

    const textOffsetX = showBadge ? 20 : 0;
    this.toastBadgeIcon.setPosition(-boxW / 2 + 28, 0);
    this.toastTitle.setPosition(textOffsetX, -boxH * 0.2);
    this.toastBody.setPosition(textOffsetX, boxH * 0.18);

    this.toastTimer = duration;
    this.toastContainer.setAlpha(1);
  }

  private emitSparks(x: number, y: number, tint: number, count: number): void {
    const emitter = this.add.particles(x, y, 'spark_dot', {
      speed: { min: 65, max: 230 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.85, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: { min: 260, max: 520 },
      tint,
      blendMode: 'ADD',
      emitting: false,
    });
    emitter.setDepth(25);
    emitter.explode(count);
    this.time.delayedCall(600, () => emitter.destroy());
  }

  private updateHudTexts(): void {
    this.hudVaultText.setText(`VAULT ${this.vaultConfig.vaultNumber} · ${this.vaultConfig.name.toUpperCase()}`);
    this.hudScoreText.setText(`SCORE ${this.score.toLocaleString()}`);
    const mult = Math.min(4, 1 + Math.floor(Math.max(0, this.streak - 1) / 3));
    this.hudStreakText.setText(this.streak >= 2 ? `STREAK ${this.streak} · x${mult}` : 'STREAK x1');
    this.hudStreakText.setColor(this.streak >= 3 ? '#fbbf24' : '#6ee7b7');
    this.ledgerBtnText.setText(`BADGES ${vaultStorage.data.collectedBadgeIds.length}/${COLLECTOR_BADGES.length}`);
  }

  // === TOKEN SPAWNING & WORD BAG ===

  private refillWordBag(): void {
    const pool = WORD_BANK.filter((w) => w.tier <= this.vaultConfig.maxTier);
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    this.wordBag = shuffled;
  }

  private drawNextWord(): WordEntry {
    if (this.wordBag.length === 0) {
      this.refillWordBag();
    }
    return this.wordBag.pop()!;
  }

  private createTokenDisplay(entry: WordEntry, startProgress: number): ActiveToken {
    const isGold = Boolean(entry.isExceptionBadge);
    const container = this.add.container(0, 0).setDepth(10);

    const highlightRing = this.add.graphics();
    const bgSprite = this.add.image(0, 0, isGold ? 'word_ingot_gold' : 'word_ingot').setOrigin(0.5, 0.5);

    const promptText = this.add
      .text(0, -10, entry.prompt, {
        fontFamily: 'ChakraVault, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: isGold ? '#fef9c3' : '#f8f2e4',
      })
      .setOrigin(0.5, 0.5);

    const tagBg = this.add.graphics();
    const tagText = this.add
      .text(0, 18, entry.phoneticTag, {
        fontFamily: 'ChakraVault, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: isGold ? '#071b16' : '#f8e2a4',
      })
      .setOrigin(0.5, 0.5);

    const children: Phaser.GameObjects.GameObject[] = [highlightRing, bgSprite, promptText, tagBg, tagText];
    let starSprite: Phaser.GameObjects.Image | undefined;
    if (isGold) {
      starSprite = this.add.image(0, 0, 'collector_badge').setOrigin(0.5, 0.5);
      children.push(starSprite);
    }

    container.add(children);

    const token: ActiveToken = {
      entry,
      progress: startProgress,
      container,
      bgSprite,
      promptText,
      tagBg,
      tagText,
      starSprite,
      highlightRing,
      routed: false,
    };

    this.positionToken(token);
    return token;
  }

  private positionToken(tok: ActiveToken): void {
    const { hubX, beltY, beltH } = this.layoutGeo;
    const ingotH = Phaser.Math.Clamp(beltH * 0.86, 76, 114);
    const ingotW = ingotH * 1.92;
    const startX = -ingotW * 0.35;
    const endX = hubX - ingotW * 0.32;
    const x = Phaser.Math.Linear(startX, endX, tok.progress);

    tok.container.setPosition(x, beltY);
    tok.bgSprite.setDisplaySize(ingotW, ingotH);

    const fontScale = ingotH / 104;
    tok.promptText.setFontSize(`${Math.max(13, Math.round(19 * fontScale))}px`);
    tok.promptText.setPosition(0, -Math.round(ingotH * 0.13));

    tok.tagText.setFontSize(`${Math.max(9, Math.round(10.5 * fontScale))}px`);
    tok.tagText.setPosition(0, Math.round(ingotH * 0.19));

    const pillW = tok.tagText.width + 14;
    const pillH = tok.tagText.height + 6;
    tok.tagBg.clear();
    tok.tagBg.fillStyle(tok.entry.isExceptionBadge ? 0xfbbf24 : 0x102e3e, 0.92);
    tok.tagBg.fillRoundedRect(-pillW / 2, tok.tagText.y - pillH / 2, pillW, pillH, 5);
    tok.tagBg.lineStyle(1, tok.entry.isExceptionBadge ? 0xfef08a : 0xd4a84f, 0.75);
    tok.tagBg.strokeRoundedRect(-pillW / 2, tok.tagText.y - pillH / 2, pillW, pillH, 5);

    if (tok.starSprite) {
      const sz = Math.round(ingotH * 0.32);
      tok.starSprite.setDisplaySize(sz, sz);
      tok.starSprite.setPosition(ingotW * 0.37, -ingotH * 0.3);
    }

    // Highlight ring if this is the leading active token
    tok.highlightRing.clear();
    if (this.screen === 'playing' && this.getLeadingToken() === tok) {
      const glowColor = tok.entry.isExceptionBadge ? 0xfbbf24 : 0x34d399;
      tok.highlightRing.lineStyle(3, glowColor, 0.85);
      tok.highlightRing.strokeRoundedRect(-ingotW * 0.44, -ingotH * 0.48, ingotW * 0.88, ingotH * 0.96, 10);
    }
  }

  private getLeadingToken(): ActiveToken | null {
    let best: ActiveToken | null = null;
    for (const tok of this.activeTokens) {
      if (tok.routed) continue;
      if (!best || tok.progress > best.progress) {
        best = tok;
      }
    }
    return best;
  }

  private clearTokens(list: ActiveToken[]): void {
    for (const tok of list) {
      tok.container.destroy();
    }
    list.length = 0;
  }

  private spawnDemoTokens(): void {
    this.clearTokens(this.demoTokens);
    const samples = [WORD_BANK[0], WORD_BANK[4], WORD_BANK[10]];
    samples.forEach((entry, idx) => {
      this.demoTokens.push(this.createTokenDisplay(entry, 0.12 + idx * 0.32));
    });
  }

  // === SIMULATION LOOP ===

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.pollHardwareGamepad();
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    if (this.paused) return;

    // Fade gate flashes
    for (const g of this.gates) {
      if (g.flashAlpha > 0) {
        g.flashAlpha = Math.max(0, g.flashAlpha - dt * 2.4);
        this.redrawGate(g);
      }
    }

    // Title idle animation
    if (this.screen === 'title') {
      this.conveyorTile.tilePositionX -= dt * 42;
      this.vaultDoor.angle += dt * 8;
      for (const tok of this.demoTokens) {
        tok.progress += dt * 0.085;
        if (tok.progress > 1.05) {
          tok.progress = -0.05;
        }
        this.positionToken(tok);
      }
      return;
    }

    if (this.screen !== 'playing') return;

    // Countdown vault timer
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      this.drawVaultDoorGauge();
      this.endGame('The vault door timer expired before all welds were certified.');
      return;
    }

    // Toast fade timer
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0.35) {
        this.toastContainer.setAlpha(Math.max(0, this.toastTimer / 0.35));
      }
    }

    // Chrono-Brake Slow-Mo state
    if (this.chronoActiveTimer > 0) {
      this.chronoActiveTimer = Math.max(0, this.chronoActiveTimer - dt);
      if (this.chronoActiveTimer === 0) {
        this.drawInspectionReticle();
      }
    } else if (this.chronoCharge < 1) {
      this.chronoCharge = Math.min(1, this.chronoCharge + dt * this.chronoRechargeRate);
    }
    this.redrawChronoConsole();

    // Overdrive Surge event scheduling
    if (this.overdriveWarningTimer > 0) {
      this.overdriveWarningTimer = Math.max(0, this.overdriveWarningTimer - dt);
      if (this.overdriveWarningTimer === 0) {
        this.overdriveActiveTimer = 6.0;
        this.showToast('⚡ OVERDRIVE SURGE ACTIVE! ⚡', 'Conveyor at 1.85× speed — +50 bonus per weld!', 0xf43f5e, false, 2.5);
        this.drawInspectionReticle();
      }
    } else if (this.overdriveActiveTimer > 0) {
      this.overdriveActiveTimer = Math.max(0, this.overdriveActiveTimer - dt);
      if (this.overdriveActiveTimer === 0) {
        this.overdriveCooldown = this.vaultConfig.overdriveIntervalSec;
        this.drawInspectionReticle();
      }
    } else {
      this.overdriveCooldown -= dt;
      if (this.overdriveCooldown <= 0) {
        this.triggerOverdrive();
      }
    }

    // Effective belt speed multiplier
    let speedMult = 1.0;
    if (this.overdriveActiveTimer > 0) speedMult *= 1.85;
    if (this.chronoActiveTimer > 0) speedMult *= 0.35;

    const beltProgressRate = this.vaultConfig.baseBeltSpeed * speedMult;
    this.conveyorTile.tilePositionX -= beltProgressRate * this.layoutGeo.hubX * dt;

    // Subtle mechanical conveyor tick SFX
    this.beltTickTimer -= dt * speedMult;
    if (this.beltTickTimer <= 0) {
      this.beltTickTimer = 0.55;
      vaultAudio.playTick();
    }

    // Spawn incoming word ingots
    this.spawnTimer -= dt * (this.overdriveActiveTimer > 0 ? 1.35 : 1.0);
    const rightmostProgress = this.activeTokens.reduce((minP, t) => Math.min(minP, t.progress), 1);
    if (this.spawnTimer <= 0 && this.activeTokens.length < 3 && rightmostProgress > 0.36) {
      const entry = this.drawNextWord();
      this.activeTokens.push(this.createTokenDisplay(entry, 0));
      this.spawnTimer = this.vaultConfig.spawnIntervalSec;
    }

    // Advance tokens along conveyor
    for (let i = this.activeTokens.length - 1; i >= 0; i--) {
      const tok = this.activeTokens[i];
      tok.progress += beltProgressRate * dt;
      if (tok.progress >= 1.0) {
        this.activeTokens.splice(i, 1);
        const entry = tok.entry;
        tok.container.destroy();
        this.handleWrongWeld(entry, null, true);
        if (this.screen !== 'playing') return;
      } else {
        this.positionToken(tok);
      }
    }

    this.drawBeltStatusOverlay();
    this.drawVaultDoorGauge();
  }

  private pollHardwareGamepad(): void {
    if (this.screen !== 'playing' || this.paused) return;
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads.find((p) => p && p.connected);
    if (!pad) return;

    const pressed = (idx: number): boolean => Boolean(pad.buttons[idx]?.pressed);
    const justPressed = (idx: number): boolean => pressed(idx) && !this.prevGamepadButtons[idx];

    if (justPressed(0) || justPressed(12)) this.routeGate('double');
    else if (justPressed(1) || justPressed(15)) this.routeGate('drop_e');
    else if (justPressed(2) || justPressed(13)) this.routeGate('keep_e');
    else if (justPressed(3) || justPressed(14)) this.routeGate('exception');
    else if (justPressed(4) || justPressed(5) || justPressed(7)) this.triggerChrono();

    this.prevGamepadButtons = pad.buttons.map((b) => Boolean(b?.pressed));
  }

  public getStateSnapshot(): GameStateSnapshot {
    const lead = this.getLeadingToken();
    return {
      screen: this.screen,
      vault: this.vaultConfig.vaultNumber,
      score: this.score,
      highScore: Math.max(this.score, vaultStorage.data.highScore),
      lives: this.lives,
      weldsDone: this.weldsDone,
      weldsTarget: this.vaultConfig.targetWelds,
      timeLeft: Math.round(this.timeLeft * 10) / 10,
      streak: this.streak,
      overdriveActive: this.overdriveActiveTimer > 0,
      chronoActive: this.chronoActiveTimer > 0,
      chronoCharge: Math.round(this.chronoCharge * 100) / 100,
      collectedBadges: vaultStorage.data.collectedBadgeIds.length,
      activeToken: lead
        ? { prompt: lead.entry.prompt, rule: lead.entry.rule, welded: lead.entry.welded }
        : null,
      player: { x: this.layoutGeo.hubX, y: this.layoutGeo.beltY },
    };
  }
}
