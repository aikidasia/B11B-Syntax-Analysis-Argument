import Phaser from 'phaser';
import { gameAudio } from '../audio';
import {
  buildShiftDeck,
  getShiftConfig,
  MENTOR_QUIPS,
  pickRandom,
  VAULT_META,
} from '../data/sentences';
import type {
  GameStateSnapshot,
  SentenceItem,
  ShiftConfig,
  ShiftSummary,
  VerbalType,
} from '../types';

export interface WorkshopCallbacks {
  onSceneReady: () => void;
  onShiftComplete: (summary: ShiftSummary) => void;
  onOpenHelp: () => void;
}

interface VaultNode {
  type: VerbalType;
  container: Phaser.GameObjects.Container;
  plate: Phaser.GameObjects.Graphics;
  doorSprite: Phaser.GameObjects.Image;
  titleText: Phaser.GameObjects.Text;
  subText: Phaser.GameObjects.Text;
  stampContainer: Phaser.GameObjects.Container;
  stampBg: Phaser.GameObjects.Graphics;
  stampText: Phaser.GameObjects.Text;
  hitZone: Phaser.GameObjects.Zone;
  x: number;
  y: number;
  w: number;
  h: number;
  hovered: boolean;
}

interface ActiveDossier {
  item: SentenceItem;
  indexInShift: number;
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  xrayGlow: Phaser.GameObjects.Graphics;
  caseLabel: Phaser.GameObjects.Text;
  mixupBadge: Phaser.GameObjects.Text;
  sentenceContainer: Phaser.GameObjects.Container;
  clueBarBg: Phaser.GameObjects.Graphics;
  clueText: Phaser.GameObjects.Text;
  hitZone: Phaser.GameObjects.Zone;
  progress: number; // 0 (left) -> 1 (right end of belt)
  width: number;
  height: number;
  verbalOffsetX: number;
  verbalOffsetY: number;
  dragging: boolean;
  resolving: boolean;
}

export class WorkshopScene extends Phaser.Scene {
  private callbacks!: WorkshopCallbacks;

  // Screen & run state
  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private paused = false;
  private shift = 1;
  private shiftConfig: ShiftConfig = getShiftConfig(1);
  private deck: SentenceItem[] = [];
  private deckCursor = 0;
  private score = 0;
  private streak = 0;
  private bestStreak = 0;
  private correctCount = 0;
  private wrongCount = 0;
  private lives = 3;
  private timeLeft = 95;
  private xrayActive = false;
  private spawnCooldown = 0;
  private isCoarsePointer = false;

  // Layout metrics
  private viewW = 1280;
  private viewH = 720;
  private hudH = 54;
  private beltY = 330;
  private beltH = 148;
  private beltLeftX = 40;
  private beltRightX = 1240;
  private vaultY = 570;

  // World display objects
  private bgImage!: Phaser.GameObjects.Image;
  private bgDimmer!: Phaser.GameObjects.Rectangle;
  private beltFrameGfx!: Phaser.GameObjects.Graphics;
  private beltTile!: Phaser.GameObjects.TileSprite;
  private dangerGateGfx!: Phaser.GameObjects.Graphics;
  private gears: Phaser.GameObjects.Image[] = [];

  // HUD objects
  private hudBarGfx!: Phaser.GameObjects.Graphics;
  private hudShiftText!: Phaser.GameObjects.Text;
  private hudCasesText!: Phaser.GameObjects.Text;
  private hudTimerText!: Phaser.GameObjects.Text;
  private hudScoreText!: Phaser.GameObjects.Text;
  private hudStreakText!: Phaser.GameObjects.Text;
  private xrayBtnContainer!: Phaser.GameObjects.Container;
  private xrayBtnBg!: Phaser.GameObjects.Graphics;
  private xrayBtnText!: Phaser.GameObjects.Text;
  private helpBtnContainer!: Phaser.GameObjects.Container;
  private helpBtnBg!: Phaser.GameObjects.Graphics;
  private helpBtnText!: Phaser.GameObjects.Text;
  private muteBtnContainer!: Phaser.GameObjects.Container;
  private muteBtnBg!: Phaser.GameObjects.Graphics;
  private muteBtnText!: Phaser.GameObjects.Text;

  // Mentor objects
  private mentorContainer!: Phaser.GameObjects.Container;
  private mentorSprite!: Phaser.GameObjects.Sprite;
  private mentorFrameGfx!: Phaser.GameObjects.Graphics;
  private bubbleGfx!: Phaser.GameObjects.Graphics;
  private bubbleText!: Phaser.GameObjects.Text;
  private currentMentorMessage = '';

  // Vaults & active dossier & X-ray lens
  private vaults: VaultNode[] = [];
  private activeDossier: ActiveDossier | null = null;
  private xrayLensSprite!: Phaser.GameObjects.Image;
  private xrayBeamGfx!: Phaser.GameObjects.Graphics;
  private sparkEmitterTexReady = false;
  private conveyorTickAccum = 0;
  private idleDemoPhase = 0;

  // Bound resize handler for clean shutdown
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'WorkshopScene' });
  }

  setCallbacks(callbacks: WorkshopCallbacks): void {
    this.callbacks = callbacks;
  }

  init(): void {
    this.screen = 'title';
    this.paused = false;
    this.xrayActive = false;
    this.activeDossier = null;
    this.vaults = [];
    this.gears = [];
    this.spawnCooldown = 0;
    this.isCoarsePointer =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: coarse)').matches;
  }

  preload(): void {
    this.load.image('workshop_bg', 'assets/backgrounds/workshop_bg.png');
    this.load.spritesheet('mentor_sheet', 'assets/sprites/mentor_sheet_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.image('vault_gerund', 'assets/sprites/vault_gerund.png');
    this.load.image('vault_participle', 'assets/sprites/vault_participle.png');
    this.load.image('vault_infinitive', 'assets/sprites/vault_infinitive.png');
    this.load.image('xray_lens', 'assets/sprites/xray_lens.png');
    this.load.image('brass_gear', 'assets/sprites/brass_gear.png');
  }

  create(): void {
    this.viewW = this.scale.width;
    this.viewH = this.scale.height;

    this.ensureProceduralTextures();
    this.createWorld();
    this.createVaults();
    this.createMentor();
    this.createHud();
    this.createXrayLens();
    this.bindInputs();

    this.layout(this.viewW, this.viewH);

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
      this.destroyActiveDossier();
    });

    this.setMentorState(0, pickRandom(MENTOR_QUIPS.welcome));
    this.callbacks?.onSceneReady();
  }

  private ensureProceduralTextures(): void {
    // Power-of-two (128x128) seamless conveyor belt chevron texture
    if (!this.textures.exists('belt_chevron_tex')) {
      const canvasTex = this.textures.createCanvas('belt_chevron_tex', 128, 128);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        ctx.fillStyle = '#252f3f';
        ctx.fillRect(0, 0, 128, 128);

        // Subtle rubber tread ribs
        ctx.fillStyle = '#1e2736';
        for (let x = 0; x < 128; x += 32) {
          ctx.fillRect(x, 0, 14, 128);
        }

        // Brass/steel directional chevrons pointing right
        ctx.strokeStyle = 'rgba(217, 179, 108, 0.28)';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const offset of [0, 64]) {
          ctx.beginPath();
          ctx.moveTo(offset + 12, 22);
          ctx.lineTo(offset + 38, 64);
          ctx.lineTo(offset + 12, 106);
          ctx.stroke();
        }

        // Top & bottom rivets
        ctx.fillStyle = '#8b6a37';
        for (let x = 16; x < 128; x += 32) {
          ctx.beginPath();
          ctx.arc(x, 10, 3.5, 0, Math.PI * 2);
          ctx.arc(x, 118, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        canvasTex.refresh();
      }
    }

    if (!this.textures.exists('spark_dot')) {
      const sparkTex = this.textures.createCanvas('spark_dot', 16, 16);
      if (sparkTex) {
        const ctx = sparkTex.getContext();
        const grad = ctx.createRadialGradient(8, 8, 1, 8, 8, 8);
        grad.addColorStop(0, '#fffbeb');
        grad.addColorStop(0.5, '#fbbf24');
        grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 16, 16);
        sparkTex.refresh();
      }
    }
    this.sparkEmitterTexReady = true;
  }

  private createWorld(): void {
    this.bgImage = this.add.image(0, 0, 'workshop_bg').setDepth(0);
    this.bgDimmer = this.add
      .rectangle(0, 0, this.viewW, this.viewH, 0x0b1220, 0.34)
      .setOrigin(0, 0)
      .setDepth(1);

    // Conveyor frame & rolling belt
    this.beltFrameGfx = this.add.graphics().setDepth(2);
    this.beltTile = this.add
      .tileSprite(0, 0, 1000, 120, 'belt_chevron_tex')
      .setDepth(3);

    // Spinning brass gears along conveyor rollers
    for (let i = 0; i < 4; i++) {
      const gear = this.add.image(0, 0, 'brass_gear').setDepth(4);
      this.gears.push(gear);
    }

    // Danger sensor at right end of belt
    this.dangerGateGfx = this.add.graphics().setDepth(5);
  }

  private createVaults(): void {
    const order: VerbalType[] = ['gerund', 'participle', 'infinitive'];
    for (const type of order) {
      const meta = VAULT_META[type];
      const container = this.add.container(0, 0).setDepth(12);
      const plate = this.add.graphics();
      const doorSprite = this.add.image(0, 0, meta.textureKey).setOrigin(0.5);
      const titleText = this.add
        .text(0, 0, `${meta.keyHint} • ${meta.label}`, {
          fontFamily: 'LilitaOne, sans-serif',
          fontSize: '20px',
          color: '#ffffff',
          stroke: '#0f172a',
          strokeThickness: 4,
        })
        .setOrigin(0.5);
      const subText = this.add
        .text(0, 0, meta.roleTag, {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: '13px',
          color: '#f8fafc',
          stroke: '#0f172a',
          strokeThickness: 3,
        })
        .setOrigin(0.5);

      const stampContainer = this.add.container(0, 0).setAlpha(0);
      const stampBg = this.add.graphics();
      const stampText = this.add
        .text(0, 0, meta.stampWord, {
          fontFamily: 'LilitaOne, sans-serif',
          fontSize: '22px',
          color: '#fef08a',
          stroke: '#7c2d12',
          strokeThickness: 5,
        })
        .setOrigin(0.5);
      stampContainer.add([stampBg, stampText]);

      const hitZone = this.add.zone(0, 0, 200, 120).setInteractive({ useHandCursor: true });

      container.add([plate, doorSprite, titleText, subText, stampContainer, hitZone]);

      const node: VaultNode = {
        type,
        container,
        plate,
        doorSprite,
        titleText,
        subText,
        stampContainer,
        stampBg,
        stampText,
        hitZone,
        x: 0,
        y: 0,
        w: 200,
        h: 120,
        hovered: false,
      };

      hitZone.on('pointerover', () => {
        node.hovered = true;
        this.drawVaultPlate(node, true);
      });
      hitZone.on('pointerout', () => {
        node.hovered = false;
        this.drawVaultPlate(node, false);
      });
      hitZone.on('pointerdown', () => {
        gameAudio.unlockAndStartBgm();
        if (this.screen === 'playing' && !this.paused) {
          this.routeActiveCard(type);
        }
      });

      this.vaults.push(node);
    }
  }

  private createMentor(): void {
    this.mentorContainer = this.add.container(0, 0).setDepth(18);
    this.mentorFrameGfx = this.add.graphics();
    this.mentorSprite = this.add
      .sprite(0, 0, 'mentor_sheet', 0)
      .setOrigin(0.5, 1.0);
    this.bubbleGfx = this.add.graphics();
    this.bubbleText = this.add
      .text(0, 0, '', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '15px',
        color: '#1e293b',
        wordWrap: { width: 420 },
        lineSpacing: 3,
      })
      .setOrigin(0, 0.5);

    this.mentorContainer.add([
      this.mentorFrameGfx,
      this.mentorSprite,
      this.bubbleGfx,
      this.bubbleText,
    ]);
  }

  private createHud(): void {
    this.hudBarGfx = this.add.graphics().setDepth(30);

    const monoStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '15px',
      color: '#fef3c7',
    };

    this.hudShiftText = this.add.text(0, 0, 'SHIFT 1', monoStyle).setOrigin(0, 0.5).setDepth(31);
    this.hudCasesText = this.add.text(0, 0, 'CASES 0/8', monoStyle).setOrigin(0, 0.5).setDepth(31);
    this.hudTimerText = this.add
      .text(0, 0, '01:35', { ...monoStyle, color: '#38bdf8' })
      .setOrigin(0, 0.5)
      .setDepth(31);
    this.hudScoreText = this.add
      .text(0, 0, 'SCORE 0', { ...monoStyle, color: '#fde047' })
      .setOrigin(0, 0.5)
      .setDepth(31);
    this.hudStreakText = this.add
      .text(0, 0, 'x0', { ...monoStyle, color: '#fb923c' })
      .setOrigin(1, 0.5)
      .setDepth(31);

    // X-Ray Toggle Button
    this.xrayBtnContainer = this.add.container(0, 0).setDepth(32);
    this.xrayBtnBg = this.add.graphics();
    this.xrayBtnText = this.add
      .text(0, 0, 'X-RAY', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '16px',
        color: '#ecfeff',
      })
      .setOrigin(0.5);
    this.xrayBtnContainer.add([this.xrayBtnBg, this.xrayBtnText]);

    // Help Button
    this.helpBtnContainer = this.add.container(0, 0).setDepth(32);
    this.helpBtnBg = this.add.graphics();
    this.helpBtnText = this.add
      .text(0, 0, '?', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '18px',
        color: '#fef3c7',
      })
      .setOrigin(0.5);
    this.helpBtnContainer.add([this.helpBtnBg, this.helpBtnText]);

    // Mute Button
    this.muteBtnContainer = this.add.container(0, 0).setDepth(32);
    this.muteBtnBg = this.add.graphics();
    this.muteBtnText = this.add
      .text(0, 0, 'SFX ON', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#fef3c7',
      })
      .setOrigin(0.5);
    this.muteBtnContainer.add([this.muteBtnBg, this.muteBtnText]);
  }

  private createXrayLens(): void {
    this.xrayBeamGfx = this.add.graphics().setDepth(24);
    this.xrayLensSprite = this.add
      .image(0, 0, 'xray_lens')
      .setDepth(25)
      .setAlpha(0)
      .setOrigin(0.42, 0.42);
  }

  private bindInputs(): void {
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (this.screen !== 'playing' || this.paused) return;
      gameAudio.unlockAndStartBgm();

      if (event.key === '1') {
        this.routeActiveCard('gerund');
      } else if (event.key === '2') {
        this.routeActiveCard('participle');
      } else if (event.key === '3') {
        this.routeActiveCard('infinitive');
      } else if (event.code === 'Space' || event.key === 'x' || event.key === 'X') {
        event.preventDefault();
        this.toggleXray();
      }
    });

    // Global drag handlers for suspect dossier card
    this.input.on(
      'drag',
      (
        _pointer: Phaser.Input.Pointer,
        gameObject: Phaser.GameObjects.GameObject,
        dragX: number,
        dragY: number
      ) => {
        const card = this.activeDossier;
        if (!card || card.resolving || gameObject !== card.hitZone) return;
        card.dragging = true;
        card.container.setPosition(dragX, dragY);
        card.container.setScale(1.03);
        this.highlightVaultUnderPoint(dragX, dragY);
      }
    );

    this.input.on(
      'dragend',
      (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.GameObject) => {
        const card = this.activeDossier;
        if (!card || card.resolving || gameObject !== card.hitZone) return;
        const dropX = card.container.x;
        const dropY = card.container.y;
        const targetVault = this.findVaultAtPoint(dropX, dropY);
        card.dragging = false;
        this.clearVaultHoverHighlights();

        if (targetVault) {
          this.routeActiveCard(targetVault.type);
        } else {
          // Snap back onto conveyor belt
          const beltX = this.getCardBeltX(card.progress, card.width);
          this.tweens.add({
            targets: card.container,
            x: beltX,
            y: this.beltY,
            scale: 1,
            duration: 180,
            ease: 'Back.easeOut',
          });
        }
      }
    );
  }

  // ==================== PUBLIC CONTROL API ====================

  public startShift(shiftNumber = 1): void {
    gameAudio.unlockAndStartBgm();
    gameAudio.playSfx('click');

    this.shift = Math.max(1, shiftNumber);
    this.shiftConfig = getShiftConfig(this.shift);
    this.deck = buildShiftDeck(this.shiftConfig);
    this.deckCursor = 0;
    this.score = this.shift === 1 ? 0 : this.score;
    this.streak = 0;
    this.bestStreak = 0;
    this.correctCount = 0;
    this.wrongCount = 0;
    this.lives = 3;
    this.timeLeft = this.shiftConfig.timeLimitSec;
    this.xrayActive = false;
    this.screen = 'playing';
    this.paused = false;
    this.spawnCooldown = 0.25;

    this.destroyActiveDossier();
    this.updateHudTexts();
    this.drawXrayButton();
    this.setMentorState(
      0,
      this.shift === 1
        ? pickRandom(MENTOR_QUIPS.welcome)
        : `Shift ${this.shift} started! Conveyor speed increased — stay sharp!`
    );
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public toggleXray(force?: boolean): void {
    if (this.screen !== 'playing') return;
    const next = typeof force === 'boolean' ? force : !this.xrayActive;
    if (next === this.xrayActive) return;
    this.xrayActive = next;
    gameAudio.playSfx('xray');
    this.drawXrayButton();
    this.refreshActiveCardClue();
    if (this.xrayActive) {
      this.setMentorState(3, pickRandom(MENTOR_QUIPS.xray));
    }
  }

  public getStateSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      lives: this.lives,
      shift: this.shift,
      streak: this.streak,
      bestStreak: this.bestStreak,
      correct: this.correctCount,
      totalCards: this.shiftConfig.cardsPerShift,
      cardsRemaining:
        Math.max(0, this.deck.length - this.deckCursor) +
        (this.activeDossier && !this.activeDossier.resolving ? 1 : 0),
      timeLeft: Math.max(0, Math.round(this.timeLeft * 10) / 10),
      xrayActive: this.xrayActive,
      activeCardId: this.activeDossier?.item.id ?? null,
      activeCardAnswer: this.activeDossier?.item.answer ?? null,
      player: {
        score: this.score,
        streak: this.streak,
        lives: this.lives,
      },
    };
  }

  public stepSimulation(dtSeconds: number): void {
    const dt = Math.min(0.1, Math.max(0, dtSeconds));

    // Rotate gears & scroll belt continuously for live workshop motion
    const beltSpeedPx = this.screen === 'playing' && !this.paused ? 95 + this.shift * 14 : 38;
    this.beltTile.tilePositionX -= beltSpeedPx * dt;
    const gearRot = (beltSpeedPx / 48) * dt;
    for (let i = 0; i < this.gears.length; i++) {
      this.gears[i].rotation += i % 2 === 0 ? gearRot : -gearRot;
    }

    if (this.screen !== 'playing' || this.paused) {
      this.idleDemoPhase += dt;
      this.xrayLensSprite.setAlpha(0);
      this.xrayBeamGfx.clear();
      return;
    }

    // Countdown shift timer
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      this.finishShift(true);
      return;
    }

    // Spawn next suspect dossier if belt is clear
    if (!this.activeDossier) {
      this.spawnCooldown -= dt;
      if (this.spawnCooldown <= 0) {
        if (this.deckCursor < this.deck.length) {
          this.spawnNextDossier();
        } else {
          this.finishShift(false);
          return;
        }
      }
    } else if (!this.activeDossier.dragging && !this.activeDossier.resolving) {
      // Advance card along the conveyor belt
      const slowFactor = this.xrayActive ? 0.58 : 1.0;
      this.activeDossier.progress += this.shiftConfig.conveyorSpeed * slowFactor * dt;
      const targetX = this.getCardBeltX(this.activeDossier.progress, this.activeDossier.width);
      this.activeDossier.container.setPosition(targetX, this.beltY);

      // Subtle rhythmic conveyor click
      this.conveyorTickAccum += dt * (this.xrayActive ? 0.6 : 1.0);
      if (this.conveyorTickAccum >= 1.1) {
        this.conveyorTickAccum = 0;
        gameAudio.playSfx('conveyor_tick', { volume: 0.25, jitter: 0.08 });
      }

      // Check if card fell off the right end of the belt
      if (this.activeDossier.progress >= 1.0) {
        this.handleBeltMiss();
      }
    }

    this.updateXrayLensVisual(dt);
    this.updateHudTexts();
  }

  update(_time: number, delta: number): void {
    this.stepSimulation(delta / 1000);
  }

  // ==================== DOSSIER CARDS & SORTING ====================

  private spawnNextDossier(): void {
    const item = this.deck[this.deckCursor];
    const indexInShift = this.deckCursor + 1;
    this.deckCursor += 1;

    const compact = this.viewH < 480 || this.viewW < 760;
    const cardW = Math.min(540, Math.max(320, Math.round(this.viewW * (compact ? 0.58 : 0.44))));
    const cardH = compact ? 104 : 134;

    const container = this.add.container(this.beltLeftX, this.beltY).setDepth(20);
    const xrayGlow = this.add.graphics();
    const bg = this.add.graphics();

    // Draw parchment dossier card
    bg.fillStyle(0xfdf5e2, 1);
    bg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 14);
    bg.lineStyle(3, item.isMixUp ? 0xdc2626 : 0x92682e, 1);
    bg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 14);
    // Brass top tab accent
    bg.fillStyle(0xb4823c, 1);
    bg.fillRoundedRect(-cardW / 2 + 16, -cardH / 2 - 6, 98, 12, 5);

    const caseLabel = this.add
      .text(-cardW / 2 + 16, -cardH / 2 + 11, `CASE #${String(indexInShift).padStart(2, '0')}`, {
        fontFamily: 'SpaceMono, monospace',
        fontSize: compact ? '11px' : '12px',
        color: '#78350f',
      })
      .setOrigin(0, 0);

    const mixupBadge = this.add
      .text(cardW / 2 - 14, -cardH / 2 + 10, item.isMixUp ? 'MIX-UP!' : 'SUSPECT', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: compact ? '10px' : '11px',
        color: item.isMixUp ? '#ffffff' : '#475569',
        backgroundColor: item.isMixUp ? '#dc2626' : '#e2d4b7',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(1, 0);

    // Build sentence with brightly highlighted verbal pill!
    const sentenceContainer = this.add.container(0, compact ? -4 : -8);
    const fontSize = compact ? 15 : 19;
    const { verbalX, verbalY } = this.buildHighlightedSentence(
      sentenceContainer,
      item,
      cardW - 32,
      fontSize
    );

    // Clue / X-Ray Readout strip at bottom of card
    const clueH = compact ? 28 : 34;
    const clueY = cardH / 2 - clueH / 2 - 6;
    const clueBarBg = this.add.graphics();
    const clueText = this.add
      .text(0, clueY, '', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: compact ? '11.5px' : '13px',
        color: '#334155',
        align: 'center',
        wordWrap: { width: cardW - 28 },
      })
      .setOrigin(0.5);

    // Interactive drag zone
    const hitZone = this.add
      .zone(0, 0, cardW, cardH)
      .setInteractive({ useHandCursor: true, draggable: true });
    this.input.setDraggable(hitZone);

    // Hovering pointer over card subtly triggers X-Ray preview if player hovers on desktop
    hitZone.on('pointerover', () => {
      if (!this.isCoarsePointer && this.screen === 'playing' && !this.xrayActive) {
        this.toggleXray(true);
      }
    });

    container.add([
      xrayGlow,
      bg,
      caseLabel,
      mixupBadge,
      sentenceContainer,
      clueBarBg,
      clueText,
      hitZone,
    ]);

    this.activeDossier = {
      item,
      indexInShift,
      container,
      bg,
      xrayGlow,
      caseLabel,
      mixupBadge,
      sentenceContainer,
      clueBarBg,
      clueText,
      hitZone,
      progress: 0.04,
      width: cardW,
      height: cardH,
      verbalOffsetX: verbalX,
      verbalOffsetY: verbalY + (compact ? -4 : -8),
      dragging: false,
      resolving: false,
    };

    const startX = this.getCardBeltX(this.activeDossier.progress, cardW);
    container.setPosition(startX - 40, this.beltY);
    container.setScale(0.92);
    this.tweens.add({
      targets: container,
      x: startX,
      scale: 1,
      duration: 220,
      ease: 'Back.easeOut',
    });

    this.refreshActiveCardClue();
    this.updateHudTexts();

    if (item.isMixUp) {
      this.setMentorState(3, pickRandom(MENTOR_QUIPS.mixup));
    }
  }

  private buildHighlightedSentence(
    parent: Phaser.GameObjects.Container,
    item: SentenceItem,
    maxWidth: number,
    fontSize: number
  ): { verbalX: number; verbalY: number } {
    // Lay out words with clean wrapping and a bright gold pill behind the target verbal
    const tokens: { text: string; isVerbal: boolean }[] = [];
    const pushWords = (str: string, isVerbal: boolean) => {
      const trimmed = str.trim();
      if (!trimmed) return;
      for (const word of trimmed.split(/\s+/)) {
        tokens.push({ text: word, isVerbal });
      }
    };

    pushWords(item.before, false);
    // Keep multi-word infinitive (e.g., "to read") together in one highlighted pill!
    tokens.push({ text: item.verbal, isVerbal: true });
    pushWords(item.after, false);

    // Measure tokens
    const spaceW = Math.round(fontSize * 0.32);
    const lineHeight = Math.round(fontSize * 1.48);
    const measured: { text: string; isVerbal: boolean; w: number; h: number }[] = [];
    for (const tok of tokens) {
      const tmp = this.add.text(0, 0, tok.text, {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: `${fontSize}px`,
        fontStyle: tok.isVerbal ? 'bold' : 'normal',
      });
      const pad = tok.isVerbal ? 12 : 0;
      measured.push({
        text: tok.text,
        isVerbal: tok.isVerbal,
        w: tmp.width + pad,
        h: tmp.height,
      });
      tmp.destroy();
    }

    // Wrap into lines
    const lines: typeof measured[] = [];
    let currentLine: typeof measured = [];
    let currentW = 0;

    for (const m of measured) {
      const addW = currentLine.length === 0 ? m.w : spaceW + m.w;
      if (currentLine.length > 0 && currentW + addW > maxWidth) {
        lines.push(currentLine);
        currentLine = [m];
        currentW = m.w;
      } else {
        currentLine.push(m);
        currentW += addW;
      }
    }
    if (currentLine.length > 0) lines.push(currentLine);

    const totalH = lines.length * lineHeight;
    let verbalX = 0;
    let verbalY = 0;

    lines.forEach((line, rowIdx) => {
      const lineW =
        line.reduce((acc, m) => acc + m.w, 0) + Math.max(0, line.length - 1) * spaceW;
      let cursorX = -lineW / 2;
      const y = -totalH / 2 + rowIdx * lineHeight + lineHeight / 2;

      for (const m of line) {
        const cx = cursorX + m.w / 2;
        if (m.isVerbal) {
          const pill = this.add.graphics();
          pill.fillStyle(0xfde047, 1);
          pill.fillRoundedRect(cursorX, y - m.h / 2 - 2, m.w, m.h + 4, 7);
          pill.lineStyle(2, 0xb45309, 1);
          pill.strokeRoundedRect(cursorX, y - m.h / 2 - 2, m.w, m.h + 4, 7);
          parent.add(pill);
          verbalX = cx;
          verbalY = y;
        }

        const txt = this.add
          .text(cx, y, m.text, {
            fontFamily: 'VarelaRound, sans-serif',
            fontSize: `${fontSize}px`,
            fontStyle: m.isVerbal ? 'bold' : 'normal',
            color: m.isVerbal ? '#111827' : '#1e293b',
          })
          .setOrigin(0.5);
        parent.add(txt);
        cursorX += m.w + spaceW;
      }
    });

    return { verbalX, verbalY };
  }

  private refreshActiveCardClue(): void {
    const card = this.activeDossier;
    if (!card) return;

    const compact = this.viewH < 480 || this.viewW < 760;
    const clueH = compact ? 28 : 34;
    const clueY = card.height / 2 - clueH / 2 - 6;

    card.clueBarBg.clear();
    card.xrayGlow.clear();

    if (this.xrayActive) {
      // Glowing cyan blueprint X-Ray frame
      card.xrayGlow.lineStyle(6, 0x22d3ee, 0.55);
      card.xrayGlow.strokeRoundedRect(
        -card.width / 2 - 4,
        -card.height / 2 - 4,
        card.width + 8,
        card.height + 8,
        17
      );
      card.clueBarBg.fillStyle(0x0f2942, 0.96);
      card.clueBarBg.fillRoundedRect(-card.width / 2 + 10, clueY - clueH / 2, card.width - 20, clueH, 8);
      card.clueBarBg.lineStyle(2, 0x22d3ee, 1);
      card.clueBarBg.strokeRoundedRect(-card.width / 2 + 10, clueY - clueH / 2, card.width - 20, clueH, 8);
      card.clueText.setColor('#a5f3fc');
      card.clueText.setText(`X-RAY: ${card.item.xrayTest}`);
    } else if (card.item.isMixUp) {
      card.clueBarBg.fillStyle(0xfef2f2, 0.95);
      card.clueBarBg.fillRoundedRect(-card.width / 2 + 10, clueY - clueH / 2, card.width - 20, clueH, 8);
      card.clueBarBg.lineStyle(2, 0xef4444, 0.8);
      card.clueBarBg.strokeRoundedRect(-card.width / 2 + 10, clueY - clueH / 2, card.width - 20, clueH, 8);
      card.clueText.setColor('#991b1b');
      card.clueText.setText(card.item.scrambledClue ?? 'MIX-UP! Activate X-Ray to unscramble!');
    } else {
      card.clueBarBg.fillStyle(0xefe2c2, 0.9);
      card.clueBarBg.fillRoundedRect(-card.width / 2 + 10, clueY - clueH / 2, card.width - 20, clueH, 8);
      card.clueText.setColor('#475569');
      card.clueText.setText(
        this.isCoarsePointer
          ? 'Tap X-RAY to scan role, or tap/drag to a Vault!'
          : 'Press SPACE (or X-RAY) to scan • Press 1 / 2 / 3 or drag to Vault'
      );
    }
  }

  public routeActiveCard(chosenVault: VerbalType): boolean {
    const card = this.activeDossier;
    if (!card || card.resolving || this.screen !== 'playing' || this.paused) {
      return false;
    }

    card.resolving = true;
    const vaultNode = this.vaults.find((v) => v.type === chosenVault)!;
    const isCorrect = card.item.answer === chosenVault;

    if (isCorrect) {
      this.correctCount += 1;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      const basePts = card.item.isMixUp ? 150 : 100;
      const streakBonus = Math.min(100, (this.streak - 1) * 25);
      const gained = basePts + streakBonus;
      this.score += gained;

      // Fly dossier into the vault door, then clank & stamp!
      this.tweens.add({
        targets: card.container,
        x: vaultNode.x,
        y: vaultNode.y,
        scale: 0.25,
        alpha: 0,
        duration: 210,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          this.destroyActiveDossier();
          this.playVaultClankAndStamp(vaultNode, `+${gained}`);
          this.spawnCooldown = 0.32;
        },
      });

      gameAudio.playSfx('vault_clank');
      if (this.streak >= 3) {
        gameAudio.playSfx('streak', { volume: 0.65 });
        this.setMentorState(1, pickRandom(MENTOR_QUIPS.streak));
      } else {
        this.setMentorState(1, pickRandom(MENTOR_QUIPS.correct));
      }
    } else {
      this.wrongCount += 1;
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      gameAudio.playSfx('error');

      // Shake vault door & flash red
      vaultNode.doorSprite.setTint(0xef4444).setTintMode(Phaser.TintModes.FILL);
      this.time.delayedCall(180, () => {
        vaultNode.doorSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      });
      this.tweens.add({
        targets: vaultNode.container,
        x: vaultNode.x + 10,
        duration: 55,
        yoyo: true,
        repeat: 3,
        onComplete: () => {
          vaultNode.container.x = vaultNode.x;
        },
      });
      this.cameras.main.shake(140, 0.004);

      const correctMeta = VAULT_META[card.item.answer];
      this.setMentorState(
        2,
        `Oops! That's a ${correctMeta.shortLabel}! ${card.item.tipOnWrong}`
      );

      this.tweens.add({
        targets: card.container,
        y: this.beltY - 50,
        alpha: 0,
        angle: -10,
        duration: 260,
        ease: 'Quad.easeOut',
        onComplete: () => {
          this.destroyActiveDossier();
          this.spawnCooldown = 0.45;
        },
      });
    }

    // Turn off X-ray automatically for the next fresh dossier
    if (this.xrayActive) {
      this.xrayActive = false;
      this.drawXrayButton();
    }
    this.updateHudTexts();
    return true;
  }

  private handleBeltMiss(): void {
    const card = this.activeDossier;
    if (!card || card.resolving) return;
    card.resolving = true;
    this.wrongCount += 1;
    this.streak = 0;
    this.lives = Math.max(0, this.lives - 1);
    gameAudio.playSfx('error');
    this.cameras.main.shake(150, 0.005);

    const correctMeta = VAULT_META[card.item.answer];
    this.setMentorState(
      2,
      `Missed! "${card.item.verbal}" is a ${correctMeta.shortLabel}. ${card.item.tipOnWrong}`
    );

    this.tweens.add({
      targets: card.container,
      x: this.beltRightX + 120,
      alpha: 0,
      angle: 14,
      duration: 240,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.destroyActiveDossier();
        this.spawnCooldown = 0.42;
      },
    });
  }

  private playVaultClankAndStamp(vault: VaultNode, scoreLabel: string): void {
    // Heavy vault door punch & wheel spin kick
    this.tweens.killTweensOf(vault.doorSprite);
    const baseScale = vault.doorSprite.getData('baseScale') ?? 0.36;
    vault.doorSprite.setScale(baseScale * 1.18);
    vault.doorSprite.setAngle(-12);
    this.tweens.add({
      targets: vault.doorSprite,
      scale: baseScale,
      angle: 0,
      duration: 280,
      ease: 'Back.easeOut',
    });

    // Dramatic angled rubber stamp
    vault.stampContainer.setAlpha(1).setScale(1.65).setAngle(-14);
    this.tweens.killTweensOf(vault.stampContainer);
    this.tweens.add({
      targets: vault.stampContainer,
      scale: 1,
      duration: 150,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: vault.stampContainer,
          alpha: 0,
          delay: 480,
          duration: 240,
        });
      },
    });

    // Floating score popup
    const popup = this.add
      .text(vault.x, vault.y - vault.h * 0.42, scoreLabel, {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '26px',
        color: '#fde047',
        stroke: '#0f172a',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(35);
    this.tweens.add({
      targets: popup,
      y: popup.y - 46,
      alpha: 0,
      duration: 720,
      ease: 'Cubic.easeOut',
      onComplete: () => popup.destroy(),
    });

    // Metallic brass spark burst
    if (this.sparkEmitterTexReady) {
      const particles = this.add.particles(vault.x, vault.y, 'spark_dot', {
        speed: { min: 70, max: 210 },
        angle: { min: 0, max: 360 },
        scale: { start: 1.1, end: 0 },
        lifespan: 420,
        quantity: 14,
        emitting: false,
      });
      particles.setDepth(34);
      particles.explode(14);
      this.time.delayedCall(500, () => particles.destroy());
    }
  }

  private finishShift(timedOut: boolean): void {
    this.screen = 'gameover';
    this.destroyActiveDossier();
    this.xrayActive = false;
    this.drawXrayButton();

    const total = this.shiftConfig.cardsPerShift;
    const accuracy = total > 0 ? Math.round((this.correctCount / total) * 100) : 0;
    const passed = !timedOut && accuracy >= 50;

    gameAudio.playSfx(passed ? 'fanfare' : 'error');
    this.setMentorState(
      passed ? 1 : 2,
      passed
        ? 'Shift complete! Splendid unmasking, Inspector!'
        : 'Time slipped away! Let\'s run that shift again!'
    );

    this.callbacks?.onShiftComplete({
      shift: this.shift,
      score: this.score,
      correct: this.correctCount,
      total,
      accuracy,
      bestStreak: this.bestStreak,
      timedOut,
      passed,
    });
  }

  private destroyActiveDossier(): void {
    if (this.activeDossier) {
      this.activeDossier.container.destroy(true);
      this.activeDossier = null;
    }
  }

  // ==================== MENTOR & X-RAY VISUALS ====================

  private setMentorState(frame: 0 | 1 | 2 | 3, message: string): void {
    this.mentorSprite.setFrame(frame);
    this.currentMentorMessage = message;
    this.bubbleText.setText(message);

    // Bouncy squash-and-stretch reaction
    const baseScale = this.mentorSprite.getData('baseScale') ?? 0.22;
    this.tweens.killTweensOf(this.mentorSprite);
    this.mentorSprite.setScale(baseScale * 1.12, baseScale * 0.92);
    this.tweens.add({
      targets: this.mentorSprite,
      scaleX: baseScale,
      scaleY: baseScale,
      duration: 280,
      ease: 'Elastic.easeOut',
    });
  }

  private updateXrayLensVisual(dt: number): void {
    const card = this.activeDossier;
    this.xrayBeamGfx.clear();

    if (!this.xrayActive || !card || card.resolving) {
      this.xrayLensSprite.setAlpha(Math.max(0, this.xrayLensSprite.alpha - dt * 6));
      return;
    }

    // Dock the magnifying glass neatly near the top-right corner of the card so
    // the sentence text and X-Ray clue readout remain 100% unobstructed.
    const targetX = card.container.x + card.width * 0.45;
    const targetY = card.container.y - card.height * 0.46;
    const lerp = Math.min(1, dt * 14);

    if (this.xrayLensSprite.alpha < 0.05) {
      this.xrayLensSprite.setPosition(targetX + 20, targetY - 16);
    } else {
      this.xrayLensSprite.x += (targetX - this.xrayLensSprite.x) * lerp;
      this.xrayLensSprite.y += (targetY - this.xrayLensSprite.y) * lerp;
    }
    this.xrayLensSprite.setAlpha(Math.min(0.98, this.xrayLensSprite.alpha + dt * 6));
    this.xrayLensSprite.setAngle(-12 + Math.sin(this.time.now * 0.006) * 4);

    // Translucent cyan X-Ray scan beam from the lens onto the highlighted verbal
    const verbalWorldX = card.container.x + card.verbalOffsetX;
    const verbalWorldY = card.container.y + card.verbalOffsetY;
    this.xrayBeamGfx.fillStyle(0x22d3ee, 0.16);
    this.xrayBeamGfx.fillTriangle(
      this.xrayLensSprite.x - 10,
      this.xrayLensSprite.y + 8,
      verbalWorldX - 44,
      verbalWorldY + 12,
      verbalWorldX + 44,
      verbalWorldY + 12
    );
    this.xrayBeamGfx.lineStyle(2, 0x67e8f9, 0.55);
    this.xrayBeamGfx.strokeCircle(
      this.xrayLensSprite.x,
      this.xrayLensSprite.y,
      this.viewH < 480 ? 22 : 28
    );
  }

  // ==================== LAYOUT & HELPERS ====================

  private getCardBeltX(progress: number, cardW: number): number {
    const minX = this.beltLeftX + cardW * 0.5 + 12;
    const maxX = this.beltRightX - cardW * 0.35;
    return minX + (maxX - minX) * Math.max(0, Math.min(1.05, progress));
  }

  private findVaultAtPoint(x: number, y: number): VaultNode | null {
    for (const v of this.vaults) {
      if (
        x >= v.x - v.w / 2 - 14 &&
        x <= v.x + v.w / 2 + 14 &&
        y >= v.y - v.h / 2 - 22 &&
        y <= v.y + v.h / 2 + 14
      ) {
        return v;
      }
    }
    return null;
  }

  private highlightVaultUnderPoint(x: number, y: number): void {
    const hovered = this.findVaultAtPoint(x, y);
    for (const v of this.vaults) {
      this.drawVaultPlate(v, v === hovered);
    }
  }

  private clearVaultHoverHighlights(): void {
    for (const v of this.vaults) {
      this.drawVaultPlate(v, v.hovered);
    }
  }

  private drawVaultPlate(v: VaultNode, active: boolean): void {
    const meta = VAULT_META[v.type];
    v.plate.clear();
    v.plate.fillStyle(active ? meta.colorHex : 0x162238, active ? 0.94 : 0.88);
    v.plate.fillRoundedRect(-v.w / 2, -v.h / 2, v.w, v.h, 14);
    v.plate.lineStyle(active ? 4 : 3, active ? 0xfef08a : meta.colorHex, 1);
    v.plate.strokeRoundedRect(-v.w / 2, -v.h / 2, v.w, v.h, 14);
  }

  private drawXrayButton(): void {
    const compact = this.viewH < 480 || this.viewW < 760;
    const w = compact ? 76 : 94;
    const h = 36;
    this.xrayBtnBg.clear();
    this.xrayBtnBg.fillStyle(this.xrayActive ? 0x06b6d4 : 0x1e3a5f, 1);
    this.xrayBtnBg.fillRoundedRect(-w / 2, -h / 2, w, h, 9);
    this.xrayBtnBg.lineStyle(2, this.xrayActive ? 0xa5f3fc : 0x38bdf8, 1);
    this.xrayBtnBg.strokeRoundedRect(-w / 2, -h / 2, w, h, 9);
    this.xrayBtnText.setText(this.xrayActive ? 'X-RAY ON' : 'X-RAY');
    this.xrayBtnText.setFontSize(compact ? 13 : 15);
  }

  private updateHudTexts(): void {
    const secs = Math.ceil(this.timeLeft);
    const mm = Math.floor(secs / 60);
    const ss = String(secs % 60).padStart(2, '0');
    const done = this.correctCount + this.wrongCount;

    this.hudShiftText.setText(`SHIFT ${this.shift}`);
    this.hudCasesText.setText(`CASES ${done}/${this.shiftConfig.cardsPerShift}`);
    this.hudTimerText.setText(`${mm}:${ss}`);
    this.hudTimerText.setColor(secs <= 15 ? '#f87171' : secs <= 30 ? '#fbbf24' : '#38bdf8');
    this.hudScoreText.setText(`SCORE ${this.score}`);
    this.hudStreakText.setText(`x${this.streak}`);
  }

  private layout(w: number, h: number): void {
    this.viewW = Math.max(320, w);
    this.viewH = Math.max(320, h);
    const compact = this.viewH < 480 || this.viewW < 760;

    // 1. Cover-scale background
    const bgScale = Math.max(this.viewW / 2048, this.viewH / 1024);
    this.bgImage.setPosition(this.viewW / 2, this.viewH / 2).setScale(bgScale);
    this.bgDimmer.setSize(this.viewW, this.viewH);

    // 2. Top HUD bar
    this.hudH = compact ? 46 : 56;
    this.hudBarGfx.clear();
    this.hudBarGfx.fillStyle(0x0f172a, 0.92);
    this.hudBarGfx.fillRect(0, 0, this.viewW, this.hudH);
    this.hudBarGfx.fillStyle(0xb4823c, 1);
    this.hudBarGfx.fillRect(0, this.hudH - 3, this.viewW, 3);

    const hudY = this.hudH / 2 - 1;
    // Leave safe space on narrow/mobile screens for the top-left host Play menu
    const leftSafe = this.viewW < 920 ? 56 : 18;
    const hudFont = compact ? '13px' : '15px';
    this.hudShiftText.setFontSize(hudFont).setPosition(leftSafe, hudY);
    this.hudCasesText
      .setFontSize(hudFont)
      .setPosition(this.hudShiftText.x + (compact ? 74 : 92), hudY);
    this.hudTimerText
      .setFontSize(hudFont)
      .setPosition(this.hudCasesText.x + (compact ? 94 : 118), hudY);

    // Right-aligned HUD buttons
    const rightMargin = 14;
    const muteW = compact ? 58 : 70;
    const helpW = 44;
    const xrayW = compact ? 76 : 94;
    const btnH = 38;

    const muteX = this.viewW - rightMargin - muteW / 2;
    const helpX = muteX - muteW / 2 - 8 - helpW / 2;
    const xrayX = helpX - helpW / 2 - 8 - xrayW / 2;

    this.muteBtnContainer.setPosition(muteX, hudY);
    this.muteBtnBg.clear();
    this.muteBtnBg.fillStyle(0x1e293b, 1).fillRoundedRect(-muteW / 2, -btnH / 2, muteW, btnH, 8);
    this.muteBtnBg.lineStyle(2, 0x94a3b8, 0.8).strokeRoundedRect(-muteW / 2, -btnH / 2, muteW, btnH, 8);
    this.muteBtnText.setText(gameAudio.isMuted() ? 'MUTED' : 'AUDIO');
    this.muteBtnContainer.removeInteractive();
    this.muteBtnContainer.setSize(muteW, btnH).setInteractive({ useHandCursor: true });
    this.muteBtnContainer.removeAllListeners('pointerdown');
    this.muteBtnContainer.on('pointerdown', () => {
      gameAudio.unlockAndStartBgm();
      const muted = gameAudio.toggleMute();
      this.muteBtnText.setText(muted ? 'MUTED' : 'AUDIO');
    });

    this.helpBtnContainer.setPosition(helpX, hudY);
    this.helpBtnBg.clear();
    this.helpBtnBg.fillStyle(0x334155, 1).fillRoundedRect(-helpW / 2, -btnH / 2, helpW, btnH, 8);
    this.helpBtnBg.lineStyle(2, 0xf59e0b, 0.9).strokeRoundedRect(-helpW / 2, -btnH / 2, helpW, btnH, 8);
    this.helpBtnContainer.removeInteractive();
    this.helpBtnContainer.setSize(helpW, btnH).setInteractive({ useHandCursor: true });
    this.helpBtnContainer.removeAllListeners('pointerdown');
    this.helpBtnContainer.on('pointerdown', () => {
      gameAudio.unlockAndStartBgm();
      gameAudio.playSfx('click');
      this.callbacks?.onOpenHelp();
    });

    this.xrayBtnContainer.setPosition(xrayX, hudY);
    this.drawXrayButton();
    this.xrayBtnContainer.removeInteractive();
    this.xrayBtnContainer.setSize(xrayW, btnH).setInteractive({ useHandCursor: true });
    this.xrayBtnContainer.removeAllListeners('pointerdown');
    this.xrayBtnContainer.on('pointerdown', () => {
      gameAudio.unlockAndStartBgm();
      this.toggleXray();
    });

    // Score & Streak sit cleanly left of X-Ray button
    const streakRight = xrayX - xrayW / 2 - 14;
    this.hudStreakText.setOrigin(1, 0.5).setFontSize(hudFont).setPosition(streakRight, hudY);
    this.hudScoreText
      .setOrigin(1, 0.5)
      .setFontSize(hudFont)
      .setPosition(streakRight - (compact ? 42 : 56), hudY);

    // 3. Mentor band (below HUD, above conveyor)
    const mentorBandH = compact ? 64 : 88;
    const mentorCenterY = this.hudH + 8 + mentorBandH / 2;
    const mentorX = Math.max(54, this.viewW * 0.08);
    const badgeR = compact ? 28 : 38;

    this.mentorContainer.setPosition(0, 0);
    this.mentorFrameGfx.clear();
    this.mentorFrameGfx.fillStyle(0x1e293b, 0.94).fillCircle(mentorX, mentorCenterY, badgeR);
    this.mentorFrameGfx.lineStyle(3, 0xd99b38, 1).strokeCircle(mentorX, mentorCenterY, badgeR);

    const owlScale = (badgeR * 2.95) / 512;
    this.mentorSprite
      .setPosition(mentorX, mentorCenterY + badgeR - 1)
      .setScale(owlScale)
      .setData('baseScale', owlScale);

    const bubbleX = mentorX + badgeR + 14;
    const bubbleW = Math.min(640, this.viewW - bubbleX - 20);
    const bubbleH = compact ? 48 : 62;
    this.bubbleGfx.clear();
    this.bubbleGfx.fillStyle(0xfdf6e3, 0.95);
    this.bubbleGfx.fillRoundedRect(bubbleX, mentorCenterY - bubbleH / 2, bubbleW, bubbleH, 12);
    this.bubbleGfx.lineStyle(2.5, 0xb4823c, 1);
    this.bubbleGfx.strokeRoundedRect(bubbleX, mentorCenterY - bubbleH / 2, bubbleW, bubbleH, 12);
    // Speech pointer triangle
    this.bubbleGfx.fillStyle(0xfdf6e3, 1);
    this.bubbleGfx.fillTriangle(
      bubbleX - 10,
      mentorCenterY,
      bubbleX + 2,
      mentorCenterY - 8,
      bubbleX + 2,
      mentorCenterY + 8
    );

    this.bubbleText
      .setPosition(bubbleX + 14, mentorCenterY)
      .setFontSize(compact ? '12.5px' : '15px')
      .setWordWrapWidth(bubbleW - 24);
    if (this.currentMentorMessage) {
      this.bubbleText.setText(this.currentMentorMessage);
    }

    // 4. Conveyor Belt band
    const mentorBottom = this.hudH + 10 + mentorBandH;
    const vaultBandH = compact ? 108 : 156;
    const vaultBottomMargin = compact ? 10 : 18;
    this.vaultY = this.viewH - vaultBottomMargin - vaultBandH / 2;

    const beltTopSpace = mentorBottom + 8;
    const beltBottomSpace = this.vaultY - vaultBandH / 2 - 12;
    this.beltY = (beltTopSpace + beltBottomSpace) / 2;
    this.beltH = Math.min(compact ? 112 : 148, Math.max(92, beltBottomSpace - beltTopSpace - 10));
    this.beltLeftX = Math.max(20, this.viewW * 0.03);
    this.beltRightX = this.viewW - this.beltLeftX;
    const beltW = this.beltRightX - this.beltLeftX;

    this.beltFrameGfx.clear();
    // Steel rail housing
    this.beltFrameGfx.fillStyle(0x111827, 0.92);
    this.beltFrameGfx.fillRoundedRect(
      this.beltLeftX - 8,
      this.beltY - this.beltH / 2 - 10,
      beltW + 16,
      this.beltH + 20,
      14
    );
    this.beltFrameGfx.lineStyle(3, 0xb4823c, 1);
    this.beltFrameGfx.strokeRoundedRect(
      this.beltLeftX - 8,
      this.beltY - this.beltH / 2 - 10,
      beltW + 16,
      this.beltH + 20,
      14
    );

    this.beltTile.setPosition(this.viewW / 2, this.beltY).setSize(beltW, this.beltH - 6);

    // Position brass gears on corners of conveyor
    const gearScale = (compact ? 34 : 46) / 256;
    const gearPositions = [
      [this.beltLeftX + 18, this.beltY - this.beltH / 2 - 2],
      [this.beltLeftX + 18, this.beltY + this.beltH / 2 + 2],
      [this.beltRightX - 18, this.beltY - this.beltH / 2 - 2],
      [this.beltRightX - 18, this.beltY + this.beltH / 2 + 2],
    ];
    this.gears.forEach((g, idx) => {
      g.setPosition(gearPositions[idx][0], gearPositions[idx][1]).setScale(gearScale);
    });

    // Red end-of-belt laser sensor
    this.dangerGateGfx.clear();
    this.dangerGateGfx.fillStyle(0xef4444, 0.25);
    this.dangerGateGfx.fillRect(
      this.beltRightX - 18,
      this.beltY - this.beltH / 2,
      16,
      this.beltH
    );
    this.dangerGateGfx.lineStyle(3, 0xf87171, 0.9);
    this.dangerGateGfx.lineBetween(
      this.beltRightX - 6,
      this.beltY - this.beltH / 2 + 4,
      this.beltRightX - 6,
      this.beltY + this.beltH / 2 - 4
    );

    // 5. Disguise Vaults along bottom deck
    const sidePad = Math.max(16, this.viewW * 0.03);
    const gap = compact ? 10 : 18;
    const vaultW = Math.min(340, (this.viewW - sidePad * 2 - gap * 2) / 3);
    const vaultH = vaultBandH;
    const totalVaultsW = vaultW * 3 + gap * 2;
    const startVaultX = (this.viewW - totalVaultsW) / 2 + vaultW / 2;

    this.vaults.forEach((v, idx) => {
      v.x = startVaultX + idx * (vaultW + gap);
      v.y = this.vaultY;
      v.w = vaultW;
      v.h = vaultH;
      v.container.setPosition(v.x, v.y);

      const doorSize = Math.min(vaultH * (compact ? 0.56 : 0.6), vaultW * 0.34);
      const doorScale = doorSize / 256;
      const horizontalLayout = vaultW >= 220;

      if (horizontalLayout) {
        v.doorSprite
          .setPosition(-vaultW * 0.28, 0)
          .setScale(doorScale)
          .setData('baseScale', doorScale);
        v.titleText
          .setPosition(vaultW * 0.14, -14)
          .setFontSize(compact ? '16px' : '21px');
        v.subText
          .setPosition(vaultW * 0.14, 14)
          .setFontSize(compact ? '11.5px' : '13.5px')
          .setWordWrapWidth(vaultW * 0.58);
      } else {
        v.doorSprite
          .setPosition(0, -vaultH * 0.18)
          .setScale(doorScale)
          .setData('baseScale', doorScale);
        v.titleText.setPosition(0, vaultH * 0.2).setFontSize('15px');
        v.subText
          .setPosition(0, vaultH * 0.38)
          .setFontSize('11px')
          .setWordWrapWidth(vaultW - 12);
      }

      // Stamp graphics
      v.stampBg.clear();
      v.stampBg.fillStyle(0x15803d, 0.94);
      v.stampBg.fillRoundedRect(-76, -20, 152, 40, 8);
      v.stampBg.lineStyle(3, 0xfef08a, 1);
      v.stampBg.strokeRoundedRect(-76, -20, 152, 40, 8);
      v.stampText.setFontSize(compact ? '16px' : '20px');

      v.hitZone.setSize(vaultW, vaultH);
      this.drawVaultPlate(v, v.hovered);
    });

    // 6. X-Ray Lens scale
    const lensScale = (compact ? 90 : 124) / 256;
    this.xrayLensSprite.setScale(lensScale);

    // 7. Reposition active dossier if present
    if (this.activeDossier && !this.activeDossier.dragging && !this.activeDossier.resolving) {
      const cardX = this.getCardBeltX(this.activeDossier.progress, this.activeDossier.width);
      this.activeDossier.container.setPosition(cardX, this.beltY);
    }
  }
}
