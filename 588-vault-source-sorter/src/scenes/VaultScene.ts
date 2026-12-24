import Phaser from 'phaser';
import { ARTIFACTS, ERAS, RESEARCH_QUESTIONS, getArtifactById, getEraById } from '../data/archives';
import { audio } from '../audio';
import { gameBus } from '../events';
import type {
  ArtifactDef,
  EraId,
  GameStateSnapshot,
  ResearchQuestionDef,
  ScreenMode,
  SortedArtifactState,
  SourceType,
} from '../types';

interface ConveyorItem {
  artifact: ArtifactDef;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  halo: Phaser.GameObjects.Arc;
  sealGlow: Phaser.GameObjects.Arc;
  tagBg: Phaser.GameObjects.Rectangle;
  tagText: Phaser.GameObjects.Text;
  xNorm: number; // 0..1 across belt width
  yJitter: number;
  dragging: boolean;
}

const SHIFT_DURATION = 120;
const BELT_SPEED_NORM = 0.042; // full belt traversal ~24s (calm, readable pace)
const MAX_ON_BELT = 4;

export class VaultScene extends Phaser.Scene {
  private screen: ScreenMode = 'title';
  private score = 0;
  private bestScore = 0;
  private streak = 0;
  private maxStreak = 0;
  private timeLeft = SHIFT_DURATION;
  private sortedCount = 0;
  private mistakesCount = 0;
  private pairingsCompleted = 0;
  private unlockedEras: EraId[] = ['maritime'];
  private currentEraId: EraId = 'maritime';
  private magnifyingGlassActive = false;
  private chronologySealUnlocked = false;
  private chronologySealActive = false;
  private paused = false;

  private activeQuestionIndex = 0;
  private completedQuestionIds = new Set<string>();
  private selectedArtifactId: string | null = null;
  private selectedPrimaryId: string | null = null;
  private selectedSecondaryId: string | null = null;

  private primaryBin: SortedArtifactState[] = [];
  private secondaryBin: SortedArtifactState[] = [];
  private conveyorItems: ConveyorItem[] = [];
  private spawnQueue: ArtifactDef[] = [];
  private spawnCooldown = 0;
  private beltScrollX = 0;

  // Display objects recreated on create()
  private bgImage!: Phaser.GameObjects.Image;
  private beltTile!: Phaser.GameObjects.TileSprite;
  private beltFrameGfx!: Phaser.GameObjects.Graphics;
  private primaryBinContainer!: Phaser.GameObjects.Container;
  private secondaryBinContainer!: Phaser.GameObjects.Container;
  private primaryStackGroup!: Phaser.GameObjects.Container;
  private secondaryStackGroup!: Phaser.GameObjects.Container;
  private primaryBinZone!: Phaser.Geom.Rectangle;
  private secondaryBinZone!: Phaser.Geom.Rectangle;
  private primaryBinLabel!: Phaser.GameObjects.Text;
  private secondaryBinLabel!: Phaser.GameObjects.Text;
  private primaryCountText!: Phaser.GameObjects.Text;
  private secondaryCountText!: Phaser.GameObjects.Text;
  private titleBeltItems: Phaser.GameObjects.Image[] = [];

  // Layout metrics
  private beltLeft = 80;
  private beltRight = 1200;
  private beltY = 200;
  private beltHeight = 110;
  private binY = 330;
  private binW = 280;
  private binH = 82;

  private onBestScoreSave?: (score: number) => void;
  private boundResize?: (gameSize: Phaser.Structs.Size) => void;
  private busBound = false;

  constructor() {
    super({ key: 'VaultScene' });
  }

  init(): void {
    this.screen = 'title';
    this.score = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.timeLeft = SHIFT_DURATION;
    this.sortedCount = 0;
    this.mistakesCount = 0;
    this.pairingsCompleted = 0;
    this.unlockedEras = ['maritime'];
    this.currentEraId = 'maritime';
    this.magnifyingGlassActive = false;
    this.chronologySealUnlocked = false;
    this.chronologySealActive = false;
    this.paused = false;
    this.activeQuestionIndex = 0;
    this.completedQuestionIds.clear();
    this.selectedArtifactId = null;
    this.selectedPrimaryId = null;
    this.selectedSecondaryId = null;
    this.primaryBin = [];
    this.secondaryBin = [];
    this.spawnQueue = [];
    this.spawnCooldown = 0;
  }

  setBestScore(best: number, onSave: (score: number) => void): void {
    this.bestScore = Math.max(this.bestScore, best);
    this.onBestScoreSave = onSave;
    this.emitState();
  }

  preload(): void {
    this.load.image('vault_desk', 'assets/backgrounds/vault_desk.png');
    this.load.image('conveyor_belt', 'assets/backgrounds/conveyor_belt.png');
    this.load.image('wartime_diary', 'assets/sprites/wartime_diary.png');
    this.load.image('treaty_scroll', 'assets/sprites/treaty_scroll.png');
    this.load.image('textbook_chapter', 'assets/sprites/textbook_chapter.png');
    this.load.image('microfiche_card', 'assets/sprites/microfiche_card.png');
    this.load.image('letter_envelope', 'assets/sprites/letter_envelope.png');
    this.load.image('magnifying_glass', 'assets/sprites/magnifying_glass.png');
  }

  create(): void {
    // Reset per-create display object references
    this.conveyorItems = [];
    this.titleBeltItems = [];

    // 1. Background walnut desk
    this.bgImage = this.add.image(0, 0, 'vault_desk').setOrigin(0.5);

    // 2. Conveyor belt TileSprite + brass frame graphics
    this.beltTile = this.add.tileSprite(0, 0, 1000, 120, 'conveyor_belt').setOrigin(0.5);
    this.beltFrameGfx = this.add.graphics();

    // 3. In-world Sorting Bins (Primary Witness & Secondary Analysis)
    this.primaryBinContainer = this.add.container(0, 0);
    this.secondaryBinContainer = this.add.container(0, 0);
    this.primaryStackGroup = this.add.container(0, 0);
    this.secondaryStackGroup = this.add.container(0, 0);
    this.buildBinVisuals();

    // 4. Title-screen ambient conveyor showcase items
    this.buildTitleShowcase();

    // 5. Responsive layout
    this.applyLayout(this.scale.width, this.scale.height);
    this.boundResize = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.boundResize);

    // 6. Bind EventBus listeners once per scene lifecycle
    this.bindBusEvents();

    // Clean up listeners on shutdown
    this.events.once('shutdown', () => {
      if (this.boundResize) {
        this.scale.off('resize', this.boundResize);
      }
      this.unbindBusEvents();
    });

    this.emitState();
  }

  private bindBusEvents(): void {
    if (this.busBound) return;
    this.busBound = true;
    gameBus.on('ui:start', this.handleStartShift, this);
    gameBus.on('ui:restart', this.handleStartShift, this);
    gameBus.on('ui:sort', this.handleSortSelected, this);
    gameBus.on('ui:select-bin-item', this.handleSelectBinItem, this);
    gameBus.on('ui:pair-submit', this.handlePairSubmit, this);
    gameBus.on('ui:toggle-lens', this.handleToggleLens, this);
    gameBus.on('ui:toggle-seal', this.handleToggleSeal, this);
    gameBus.on('ui:cycle-select', this.handleCycleSelect, this);
    gameBus.on('ui:toggle-pause', this.handleTogglePause, this);
  }

  private unbindBusEvents(): void {
    if (!this.busBound) return;
    this.busBound = false;
    gameBus.off('ui:start', this.handleStartShift, this);
    gameBus.off('ui:restart', this.handleStartShift, this);
    gameBus.off('ui:sort', this.handleSortSelected, this);
    gameBus.off('ui:select-bin-item', this.handleSelectBinItem, this);
    gameBus.off('ui:pair-submit', this.handlePairSubmit, this);
    gameBus.off('ui:toggle-lens', this.handleToggleLens, this);
    gameBus.off('ui:toggle-seal', this.handleToggleSeal, this);
    gameBus.off('ui:cycle-select', this.handleCycleSelect, this);
    gameBus.off('ui:toggle-pause', this.handleTogglePause, this);
  }

  private buildBinVisuals(): void {
    // Primary Witness Bin (Left — warm amber/brass tray)
    const pBg = this.add.graphics();
    this.primaryBinContainer.add(pBg);
    this.primaryBinContainer.setData('bg', pBg);

    this.primaryBinLabel = this.add
      .text(0, -24, 'PRIMARY WITNESS', {
        fontFamily: '"Spectral", Georgia, serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#f9e3b4',
        stroke: '#26170c',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    this.primaryCountText = this.add
      .text(0, 26, '0 cataloged  •  Click or Drop [1]', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '11px',
        color: '#e6c88e',
      })
      .setOrigin(0.5);

    this.primaryBinContainer.add([this.primaryStackGroup, this.primaryBinLabel, this.primaryCountText]);

    // Secondary Analysis Bin (Right — deep archival teal tray)
    const sBg = this.add.graphics();
    this.secondaryBinContainer.add(sBg);
    this.secondaryBinContainer.setData('bg', sBg);

    this.secondaryBinLabel = this.add
      .text(0, -24, 'SECONDARY ANALYSIS', {
        fontFamily: '"Spectral", Georgia, serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#cde9e6',
        stroke: '#0e2223',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    this.secondaryCountText = this.add
      .text(0, 26, '0 cataloged  •  Click or Drop [2]', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '11px',
        color: '#9fd0cb',
      })
      .setOrigin(0.5);

    this.secondaryBinContainer.add([
      this.secondaryStackGroup,
      this.secondaryBinLabel,
      this.secondaryCountText,
    ]);

    // Make bins clickable to route selected artifact
    this.primaryBinContainer.setInteractive(
      new Phaser.Geom.Rectangle(-160, -45, 320, 90),
      Phaser.Geom.Rectangle.Contains
    );
    this.primaryBinContainer.on('pointerdown', () => {
      if (this.screen === 'playing' && !this.paused) {
        this.handleSortSelected('primary');
      }
    });

    this.secondaryBinContainer.setInteractive(
      new Phaser.Geom.Rectangle(-160, -45, 320, 90),
      Phaser.Geom.Rectangle.Contains
    );
    this.secondaryBinContainer.on('pointerdown', () => {
      if (this.screen === 'playing' && !this.paused) {
        this.handleSortSelected('secondary');
      }
    });
  }

  private drawBinBox(
    gfx: Phaser.GameObjects.Graphics,
    w: number,
    h: number,
    fillColor: number,
    borderColor: number,
    highlight = false
  ): void {
    gfx.clear();
    // Drop shadow
    gfx.fillStyle(0x140b05, 0.45);
    gfx.fillRoundedRect(-w / 2 + 4, -h / 2 + 5, w, h, 12);
    // Main tray body
    gfx.fillStyle(fillColor, highlight ? 0.96 : 0.88);
    gfx.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
    // Inner felt liner
    gfx.lineStyle(2, borderColor, highlight ? 1 : 0.78);
    gfx.strokeRoundedRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 10);
    // Outer brass rim
    gfx.lineStyle(highlight ? 3 : 2, highlight ? 0xf8d77f : borderColor, 1);
    gfx.strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
  }

  private buildTitleShowcase(): void {
    const keys = [
      'wartime_diary',
      'treaty_scroll',
      'textbook_chapter',
      'microfiche_card',
      'letter_envelope',
    ];
    for (let i = 0; i < keys.length; i++) {
      const img = this.add.image(0, 0, keys[i]).setOrigin(0.5);
      img.setData('xNorm', i / keys.length);
      img.setAlpha(0.92);
      this.titleBeltItems.push(img);
    }
  }

  private applyLayout(w: number, h: number): void {
    if (!this.bgImage || !this.beltTile) return;
    const compact = h < 500 || w < 900;

    // Cover background proportionally
    const scaleX = w / this.bgImage.width;
    const scaleY = h / this.bgImage.height;
    const bgScale = Math.max(scaleX, scaleY);
    this.bgImage.setPosition(w / 2, h / 2).setScale(bgScale);

    // Belt occupies the upper-middle band cleanly below top HUD
    const topSafe = compact ? Math.max(62, h * 0.17) : Math.max(92, h * 0.14);
    this.beltHeight = compact ? Math.max(66, Math.min(86, h * 0.2)) : Math.max(94, Math.min(122, h * 0.17));
    this.beltY = topSafe + this.beltHeight * 0.54;
    const sidePad = compact ? 18 : Math.max(36, w * 0.04);
    this.beltLeft = sidePad;
    this.beltRight = w - sidePad;
    const beltW = Math.max(240, this.beltRight - this.beltLeft);

    this.beltTile.setPosition(w / 2, this.beltY);
    this.beltTile.setSize(beltW, this.beltHeight);
    const tileScale = this.beltHeight / 1024;
    this.beltTile.setTileScale(tileScale, tileScale);

    // Draw brass intake/outtake chutes & frame rails
    this.beltFrameGfx.clear();
    // Shadow beneath belt
    this.beltFrameGfx.fillStyle(0x130a04, 0.5);
    this.beltFrameGfx.fillRoundedRect(
      this.beltLeft - 6,
      this.beltY - this.beltHeight / 2 + 6,
      beltW + 12,
      this.beltHeight + 4,
      10
    );
    // Brass rail border
    this.beltFrameGfx.lineStyle(3, 0xc89b4b, 0.95);
    this.beltFrameGfx.strokeRoundedRect(
      this.beltLeft - 2,
      this.beltY - this.beltHeight / 2 - 2,
      beltW + 4,
      this.beltHeight + 4,
      8
    );
    // Left intake gate & right return roller
    this.beltFrameGfx.fillStyle(0x3a2414, 1);
    this.beltFrameGfx.fillRoundedRect(this.beltLeft - 14, this.beltY - this.beltHeight / 2 - 6, 20, this.beltHeight + 12, 6);
    this.beltFrameGfx.fillRoundedRect(this.beltRight - 6, this.beltY - this.beltHeight / 2 - 6, 20, this.beltHeight + 12, 6);
    this.beltFrameGfx.lineStyle(2, 0xd8b062, 1);
    this.beltFrameGfx.strokeRoundedRect(this.beltLeft - 14, this.beltY - this.beltHeight / 2 - 6, 20, this.beltHeight + 12, 6);
    this.beltFrameGfx.strokeRoundedRect(this.beltRight - 6, this.beltY - this.beltHeight / 2 - 6, 20, this.beltHeight + 12, 6);

    // Sorting bins right below the conveyor belt, cleanly above bottom dock
    this.binH = compact ? Math.max(54, Math.min(68, h * 0.16)) : Math.max(76, Math.min(92, h * 0.125));
    this.binY = this.beltY + this.beltHeight * 0.5 + this.binH * 0.5 + (compact ? 8 : 14);
    this.binW = Math.min(340, Math.max(190, beltW * 0.42));
    const binGap = Math.min(48, Math.max(16, beltW * 0.04));

    const pX = w / 2 - this.binW / 2 - binGap / 2;
    const sX = w / 2 + this.binW / 2 + binGap / 2;

    this.primaryBinContainer.setPosition(pX, this.binY);
    this.secondaryBinContainer.setPosition(sX, this.binY);

    const pBg = this.primaryBinContainer.getData('bg') as Phaser.GameObjects.Graphics;
    const sBg = this.secondaryBinContainer.getData('bg') as Phaser.GameObjects.Graphics;
    this.drawBinBox(pBg, this.binW, this.binH, 0x4b2f17, 0xd8a24c, false);
    this.drawBinBox(sBg, this.binW, this.binH, 0x18383a, 0x5ea5a0, false);

    this.primaryBinLabel.setPosition(0, -this.binH * 0.28).setFontSize(compact ? '12px' : '15px');
    this.secondaryBinLabel.setPosition(0, -this.binH * 0.28).setFontSize(compact ? '12px' : '15px');
    this.primaryCountText.setPosition(0, this.binH * 0.3).setFontSize(compact ? '10px' : '11px');
    this.secondaryCountText.setPosition(0, this.binH * 0.3).setFontSize(compact ? '10px' : '11px');

    // Update hit areas
    this.primaryBinContainer.input?.hitArea.setTo(-this.binW / 2, -this.binH / 2, this.binW, this.binH);
    this.secondaryBinContainer.input?.hitArea.setTo(-this.binW / 2, -this.binH / 2, this.binW, this.binH);

    this.primaryBinZone = new Phaser.Geom.Rectangle(
      pX - this.binW / 2,
      this.binY - this.binH / 2,
      this.binW,
      this.binH
    );
    this.secondaryBinZone = new Phaser.Geom.Rectangle(
      sX - this.binW / 2,
      this.binY - this.binH / 2,
      this.binW,
      this.binH
    );

    // Reposition active conveyor sprites & title items
    const itemScale = (this.beltHeight * 0.78) / 256;
    for (const item of this.conveyorItems) {
      if (!item.dragging) {
        item.container.setPosition(
          this.beltLeft + 44 + item.xNorm * Math.max(120, beltW - 88),
          this.beltY + item.yJitter
        );
      }
      item.sprite.setScale(itemScale);
      item.shadow.setDisplaySize(this.beltHeight * 0.66, this.beltHeight * 0.26);
      item.shadow.setPosition(4, this.beltHeight * 0.28);
      item.halo.setRadius(this.beltHeight * 0.43);
      item.sealGlow.setRadius(this.beltHeight * 0.48);
      item.tagBg.setPosition(0, this.beltHeight * 0.42);
      item.tagText.setPosition(0, this.beltHeight * 0.42);
    }

    for (const tImg of this.titleBeltItems) {
      tImg.setScale(itemScale);
    }

    // Hide bins slightly on title screen so title card shines cleanly
    const showBins = this.screen !== 'title';
    this.primaryBinContainer.setVisible(showBins);
    this.secondaryBinContainer.setVisible(showBins);
  }

  // --- Game Lifecycle ---

  public handleStartShift(): void {
    audio.unlockAndStartBgm();
    audio.play('ui_tap', 0.6);

    // Clear existing conveyor items & bin stacks
    for (const item of this.conveyorItems) {
      item.container.destroy();
    }
    this.conveyorItems = [];
    this.primaryStackGroup.removeAll(true);
    this.secondaryStackGroup.removeAll(true);

    // Hide title showcase
    for (const img of this.titleBeltItems) {
      img.setVisible(false);
    }
    this.primaryBinContainer.setVisible(true);
    this.secondaryBinContainer.setVisible(true);

    // Reset shift state
    this.screen = 'playing';
    this.score = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.timeLeft = SHIFT_DURATION;
    this.sortedCount = 0;
    this.mistakesCount = 0;
    this.pairingsCompleted = 0;
    this.unlockedEras = ['maritime'];
    this.currentEraId = 'maritime';
    this.magnifyingGlassActive = false;
    this.chronologySealUnlocked = false;
    this.chronologySealActive = false;
    this.paused = false;

    this.activeQuestionIndex = 0;
    this.completedQuestionIds.clear();
    this.selectedArtifactId = null;
    this.selectedPrimaryId = null;
    this.selectedSecondaryId = null;
    this.primaryBin = [];
    this.secondaryBin = [];

    this.updateBinCounts();
    this.refillQueueForCurrentEra();

    // Immediately populate 2 starter artifacts on the conveyor so the player can act right away!
    this.spawnNextArtifact(0.28);
    this.spawnNextArtifact(0.06);
    this.spawnCooldown = 2.4;

    // Auto-select the leading artifact
    if (this.conveyorItems.length > 0) {
      this.selectArtifact(this.conveyorItems[0].artifact.id);
    }

    gameBus.emit('feedback', {
      kind: 'info',
      title: 'Shift Started — Maritime Wing',
      detail: 'Inspect each artifact, sort Primary vs. Secondary, then pair 2 matching sources to answer the Research Question!',
    });

    this.emitState();
  }

  private getActiveQuestion(): ResearchQuestionDef | null {
    const remaining = RESEARCH_QUESTIONS.filter(
      (q) => this.unlockedEras.includes(q.eraId) && !this.completedQuestionIds.has(q.id)
    );
    if (remaining.length === 0) {
      const anyRemaining = RESEARCH_QUESTIONS.filter((q) => !this.completedQuestionIds.has(q.id));
      return anyRemaining[0] ?? null;
    }
    return remaining[this.activeQuestionIndex % remaining.length];
  }

  private refillQueueForCurrentEra(): void {
    const activeQ = this.getActiveQuestion();
    const sortedIds = new Set([
      ...this.primaryBin.map((s) => s.artifact.id),
      ...this.secondaryBin.map((s) => s.artifact.id),
    ]);
    const onBeltIds = new Set(this.conveyorItems.map((c) => c.artifact.id));
    const queuedIds = new Set(this.spawnQueue.map((a) => a.id));

    // Ensure both sources for the active Research Question are prioritized!
    const neededForActive = activeQ
      ? ARTIFACTS.filter(
          (a) =>
            a.topicKey === activeQ.topicKey &&
            !sortedIds.has(a.id) &&
            !onBeltIds.has(a.id) &&
            !queuedIds.has(a.id)
        )
      : [];

    // Also include other unlocked-era unsorted artifacts for variety
    const eraPool = ARTIFACTS.filter(
      (a) =>
        this.unlockedEras.includes(a.eraId) &&
        !sortedIds.has(a.id) &&
        !onBeltIds.has(a.id) &&
        !queuedIds.has(a.id) &&
        (!activeQ || a.topicKey !== activeQ.topicKey)
    );

    // Deterministic gentle interleave so active question sources arrive promptly
    for (const a of neededForActive) {
      this.spawnQueue.unshift(a);
    }
    for (const a of eraPool) {
      this.spawnQueue.push(a);
    }
  }

  private spawnNextArtifact(startXNorm = 0.02): void {
    if (this.conveyorItems.length >= MAX_ON_BELT) return;
    if (this.spawnQueue.length === 0) {
      this.refillQueueForCurrentEra();
    }
    const artifact = this.spawnQueue.shift();
    if (!artifact) return;

    const beltW = Math.max(240, this.beltRight - this.beltLeft);
    const x = this.beltLeft + 44 + startXNorm * Math.max(120, beltW - 88);
    const yJitter = ((this.conveyorItems.length % 2 === 0 ? -1 : 1) * 5);
    const y = this.beltY + yJitter;
    const itemScale = (this.beltHeight * 0.78) / 256;

    const container = this.add.container(x, y);

    const sealGlow = this.add
      .circle(0, 0, this.beltHeight * 0.48, 0xf2c94c, 0.24)
      .setStrokeStyle(3, 0xf8d77f, 0.9)
      .setVisible(false);

    const halo = this.add
      .circle(0, 0, this.beltHeight * 0.43, 0xfff0c2, 0.22)
      .setStrokeStyle(3, 0xffe08a, 1)
      .setVisible(false);

    const shadow = this.add
      .ellipse(4, this.beltHeight * 0.28, this.beltHeight * 0.66, this.beltHeight * 0.26, 0x0f0803, 0.36);

    const sprite = this.add.image(0, 0, artifact.spriteKey).setScale(itemScale);

    const tagBg = this.add
      .rectangle(0, this.beltHeight * 0.42, 118, 18, 0x26180d, 0.88)
      .setStrokeStyle(1, 0xc89b4b, 0.85);

    const tagText = this.add
      .text(0, this.beltHeight * 0.42, artifact.shortLabel, {
        fontFamily: '"Space Mono", monospace',
        fontSize: '10px',
        color: '#f9e8c8',
      })
      .setOrigin(0.5);

    container.add([sealGlow, halo, shadow, sprite, tagBg, tagText]);

    const hitRadius = Math.max(44, this.beltHeight * 0.48);
    container.setSize(hitRadius * 2, hitRadius * 2);
    container.setInteractive({ useHandCursor: true, draggable: true });
    this.input.setDraggable(container);

    const item: ConveyorItem = {
      artifact,
      container,
      sprite,
      shadow,
      halo,
      sealGlow,
      tagBg,
      tagText,
      xNorm: startXNorm,
      yJitter,
      dragging: false,
    };

    container.on('pointerdown', () => {
      if (this.screen !== 'playing' || this.paused) return;
      audio.unlockAndStartBgm();
      this.selectArtifact(artifact.id);
    });

    container.on('dragstart', () => {
      if (this.screen !== 'playing' || this.paused) return;
      item.dragging = true;
      container.setDepth(50);
      this.selectArtifact(artifact.id);
    });

    container.on('drag', (_pointer: Phaser.Input.Pointer, dragX: number, dragY: number) => {
      if (!item.dragging) return;
      container.setPosition(dragX, dragY);
      this.highlightBinHover(dragX, dragY);
    });

    container.on('dragend', () => {
      if (!item.dragging) return;
      item.dragging = false;
      container.setDepth(10);
      this.highlightBinHover(-999, -999);

      const cx = container.x;
      const cy = container.y;
      if (this.primaryBinZone && Phaser.Geom.Rectangle.Contains(this.primaryBinZone, cx, cy)) {
        this.sortArtifactItem(item, 'primary');
      } else if (
        this.secondaryBinZone &&
        Phaser.Geom.Rectangle.Contains(this.secondaryBinZone, cx, cy)
      ) {
        this.sortArtifactItem(item, 'secondary');
      } else {
        // Snap smoothly back onto conveyor belt
        const curBeltW = Math.max(120, this.beltRight - this.beltLeft - 88);
        const snapX = this.beltLeft + 44 + item.xNorm * curBeltW;
        this.tweens.add({
          targets: container,
          x: snapX,
          y: this.beltY + item.yJitter,
          duration: 180,
          ease: 'Cubic.easeOut',
        });
      }
    });

    // Subtle pop-in entrance
    container.setScale(0.75);
    this.tweens.add({
      targets: container,
      scale: 1,
      duration: 200,
      ease: 'Back.easeOut',
    });

    this.conveyorItems.push(item);
    this.refreshItemVisualHighlights();

    if (!this.selectedArtifactId) {
      this.selectArtifact(artifact.id);
    }
  }

  private highlightBinHover(x: number, y: number): void {
    const overP = Boolean(this.primaryBinZone && Phaser.Geom.Rectangle.Contains(this.primaryBinZone, x, y));
    const overS = Boolean(
      this.secondaryBinZone && Phaser.Geom.Rectangle.Contains(this.secondaryBinZone, x, y)
    );
    const pBg = this.primaryBinContainer.getData('bg') as Phaser.GameObjects.Graphics;
    const sBg = this.secondaryBinContainer.getData('bg') as Phaser.GameObjects.Graphics;
    this.drawBinBox(pBg, this.binW, this.binH, 0x4b2f17, 0xd8a24c, overP);
    this.drawBinBox(sBg, this.binW, this.binH, 0x18383a, 0x5ea5a0, overS);
  }

  private selectArtifact(artifactId: string | null): void {
    this.selectedArtifactId = artifactId;
    this.refreshItemVisualHighlights();
    const art = artifactId ? getArtifactById(artifactId) ?? null : null;
    gameBus.emit('artifact:selected', art);
    this.emitState();
  }

  private refreshItemVisualHighlights(): void {
    const activeQ = this.getActiveQuestion();
    for (const item of this.conveyorItems) {
      const isSelected = item.artifact.id === this.selectedArtifactId;
      item.halo.setVisible(isSelected);
      item.container.setDepth(isSelected ? 25 : 10);

      const matchesQuestion =
        this.chronologySealUnlocked &&
        this.chronologySealActive &&
        activeQ !== null &&
        item.artifact.topicKey === activeQ.topicKey;
      item.sealGlow.setVisible(matchesQuestion);
    }
  }

  public handleCycleSelect(): void {
    if (this.screen !== 'playing' || this.paused || this.conveyorItems.length === 0) return;
    audio.play('ui_tap', 0.45);
    const idx = this.conveyorItems.findIndex((i) => i.artifact.id === this.selectedArtifactId);
    const next = this.conveyorItems[(idx + 1) % this.conveyorItems.length];
    this.selectArtifact(next.artifact.id);
  }

  public handleSortSelected(bin: SourceType): void {
    if (this.screen !== 'playing' || this.paused) return;
    audio.unlockAndStartBgm();

    let item = this.conveyorItems.find((i) => i.artifact.id === this.selectedArtifactId);
    if (!item && this.conveyorItems.length > 0) {
      // Pick the furthest-right (most urgent) artifact on the belt
      item = [...this.conveyorItems].sort((a, b) => b.xNorm - a.xNorm)[0];
      this.selectArtifact(item.artifact.id);
    }
    if (!item) return;

    this.sortArtifactItem(item, bin);
  }

  private sortArtifactItem(item: ConveyorItem, chosenBin: SourceType): void {
    const artifact = item.artifact;
    const isCorrect = artifact.type === chosenBin;
    const targetBin = chosenBin === 'primary' ? this.primaryBinContainer : this.secondaryBinContainer;

    if (isCorrect) {
      // Remove from conveyor
      this.conveyorItems = this.conveyorItems.filter((c) => c !== item);

      this.sortedCount += 1;
      this.streak += 1;
      this.maxStreak = Math.max(this.maxStreak, this.streak);
      const mult = Math.min(4, 1 + Math.floor(this.streak / 3));
      const pts = 100 * mult;
      this.score += pts;

      const sortedEntry: SortedArtifactState = {
        artifact,
        sortedAt: this.time.now,
        paired: false,
      };
      if (chosenBin === 'primary') {
        this.primaryBin.push(sortedEntry);
      } else {
        this.secondaryBin.push(sortedEntry);
      }

      // Auto-select into Research Question slot if it matches the active question and slot is empty
      const activeQ = this.getActiveQuestion();
      if (activeQ && artifact.topicKey === activeQ.topicKey) {
        if (chosenBin === 'primary' && !this.selectedPrimaryId) {
          this.selectedPrimaryId = artifact.id;
        } else if (chosenBin === 'secondary' && !this.selectedSecondaryId) {
          this.selectedSecondaryId = artifact.id;
        }
      }

      audio.play('chime', 0.72);
      audio.play('paper_stack', 0.65);

      // Animate artifact flying smoothly into the target bin and stacking!
      const flyContainer = item.container;
      flyContainer.disableInteractive();
      this.tweens.add({
        targets: flyContainer,
        x: targetBin.x,
        y: targetBin.y,
        scale: 0.32,
        alpha: 0.2,
        duration: 260,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          flyContainer.destroy();
          this.addStackedCardVisual(chosenBin, artifact.spriteKey);
          this.spawnSparkles(targetBin.x, targetBin.y, chosenBin === 'primary' ? 0xf6c967 : 0x6ec9c2);
        },
      });

      this.updateBinCounts();

      gameBus.emit('feedback', {
        kind: 'success',
        title: `Cataloged as ${chosenBin === 'primary' ? 'Primary Witness' : 'Secondary Analysis'}!`,
        detail: artifact.title,
        scoreDelta: pts,
      });

      // Select next artifact on belt if available
      if (this.conveyorItems.length > 0) {
        const nextItem = [...this.conveyorItems].sort((a, b) => b.xNorm - a.xNorm)[0];
        this.selectArtifact(nextItem.artifact.id);
      } else {
        this.selectArtifact(null);
      }
      this.spawnCooldown = Math.min(this.spawnCooldown, 0.75);
      this.saveBestScoreIfNeeded();
      this.emitState();
    } else {
      // Mistake: time penalty + streak break + educational reason + keep on belt so they learn & re-sort!
      this.mistakesCount += 1;
      this.streak = 0;
      this.timeLeft = Math.max(0, this.timeLeft - 6);

      audio.play('buzz_thud', 0.75);
      this.cameras.main.shake(180, 0.004);

      // Bounce back onto belt
      const curBeltW = Math.max(120, this.beltRight - this.beltLeft - 88);
      const snapX = this.beltLeft + 44 + item.xNorm * curBeltW;
      item.sprite.setTint(0xff6b57).setTintMode(Phaser.TintModes.FILL);
      this.time.delayedCall(220, () => {
        if (item.sprite && item.sprite.active) {
          item.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        }
      });
      this.tweens.add({
        targets: item.container,
        x: snapX,
        y: this.beltY + item.yJitter,
        duration: 220,
        ease: 'Back.easeOut',
      });

      gameBus.emit('feedback', {
        kind: 'error',
        title: 'Misfiled Source (-6s)',
        detail: artifact.sortReason,
        timeDelta: -6,
      });

      if (this.timeLeft <= 0) {
        this.endShift(false);
        return;
      }
      this.emitState();
    }
  }

  private addStackedCardVisual(bin: SourceType, spriteKey: string): void {
    const group = bin === 'primary' ? this.primaryStackGroup : this.secondaryStackGroup;
    const count = group.length;
    const col = count % 5;
    const row = Math.floor(count / 5);
    const offsetX = -this.binW * 0.28 + col * 24 + (row % 2) * 5;
    const offsetY = 4 - row * 4;
    const mini = this.add.image(offsetX, offsetY, spriteKey).setScale(0.14).setAngle((col - 2) * 4);
    mini.setAlpha(0);
    group.add(mini);
    this.tweens.add({
      targets: mini,
      alpha: 0.92,
      scale: 0.16,
      duration: 200,
      ease: 'Back.easeOut',
    });
  }

  private spawnSparkles(x: number, y: number, color: number): void {
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.3;
      const dist = 26 + Math.random() * 28;
      const dot = this.add.circle(x, y, 4, color, 0.95).setDepth(60);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.2,
        duration: 420,
        ease: 'Cubic.easeOut',
        onComplete: () => dot.destroy(),
      });
    }
  }

  private updateBinCounts(): void {
    const pOpen = this.primaryBin.filter((i) => !i.paired).length;
    const sOpen = this.secondaryBin.filter((i) => !i.paired).length;
    this.primaryCountText.setText(`${pOpen} ready  •  Click or Drop [1]`);
    this.secondaryCountText.setText(`${sOpen} ready  •  Click or Drop [2]`);
  }

  // --- Pairing Research Questions ---

  public handleSelectBinItem(bin: SourceType, artifactId: string): void {
    if (this.screen !== 'playing' || this.paused) return;
    audio.play('ui_tap', 0.5);
    if (bin === 'primary') {
      this.selectedPrimaryId = this.selectedPrimaryId === artifactId ? null : artifactId;
    } else {
      this.selectedSecondaryId = this.selectedSecondaryId === artifactId ? null : artifactId;
    }
    this.emitState();
  }

  public handlePairSubmit(): void {
    if (this.screen !== 'playing' || this.paused) return;
    const activeQ = this.getActiveQuestion();
    if (!activeQ || !this.selectedPrimaryId || !this.selectedSecondaryId) return;

    const pEntry = this.primaryBin.find((b) => b.artifact.id === this.selectedPrimaryId && !b.paired);
    const sEntry = this.secondaryBin.find(
      (b) => b.artifact.id === this.selectedSecondaryId && !b.paired
    );
    if (!pEntry || !sEntry) return;

    const matchPrimary = pEntry.artifact.topicKey === activeQ.topicKey;
    const matchSecondary = sEntry.artifact.topicKey === activeQ.topicKey;

    if (matchPrimary && matchSecondary) {
      pEntry.paired = true;
      sEntry.paired = true;
      this.selectedPrimaryId = null;
      this.selectedSecondaryId = null;
      this.completedQuestionIds.add(activeQ.id);
      this.pairingsCompleted += 1;
      this.streak += 1;
      this.maxStreak = Math.max(this.maxStreak, this.streak);

      const mult = Math.min(4, 1 + Math.floor(this.streak / 3));
      const pts = 250 * mult;
      this.score += pts;
      this.timeLeft = Math.min(SHIFT_DURATION + 30, this.timeLeft + 8);

      audio.play('pair_fanfare', 0.8);
      this.spawnSparkles(this.scale.width / 2, this.beltY - 40, 0xffe082);
      this.updateBinCounts();

      // Check unlocks!
      let unlockMessage = '';
      if (this.pairingsCompleted === 2 && !this.chronologySealUnlocked) {
        this.chronologySealUnlocked = true;
        this.chronologySealActive = true;
        unlockMessage = ' Unlocked: Chronology Seal tool & Industrial Mills Wing!';
      }
      for (const era of ERAS) {
        if (this.pairingsCompleted >= era.unlockPairings && !this.unlockedEras.includes(era.id)) {
          this.unlockedEras.push(era.id);
          this.currentEraId = era.id;
          if (!unlockMessage) {
            unlockMessage = ` Unlocked new vault wing: ${era.name}!`;
          }
        }
      }

      gameBus.emit('feedback', {
        kind: unlockMessage ? 'unlock' : 'pair',
        title: `Research Question Answered! (+8s)`,
        detail: `Paired "${pEntry.artifact.shortLabel}" + "${sEntry.artifact.shortLabel}".${unlockMessage}`,
        timeDelta: 8,
        scoreDelta: pts,
      });

      this.saveBestScoreIfNeeded();

      // Check if all 9 questions are complete!
      if (this.completedQuestionIds.size >= RESEARCH_QUESTIONS.length) {
        const timeBonus = Math.round(this.timeLeft * 10);
        this.score += timeBonus;
        this.saveBestScoreIfNeeded();
        this.endShift(true);
        return;
      }

      this.refillQueueForCurrentEra();
      this.refreshItemVisualHighlights();
      this.emitState();
    } else {
      // Wrong pairing!
      this.mistakesCount += 1;
      this.streak = 0;
      this.timeLeft = Math.max(0, this.timeLeft - 6);
      audio.play('buzz_thud', 0.78);
      this.cameras.main.shake(180, 0.004);

      const detail =
        !matchPrimary && !matchSecondary
          ? 'Neither selected source answers the active Research Question—check the dates and topics.'
          : !matchPrimary
            ? `"${pEntry.artifact.shortLabel}" covers a different event than the Research Question.`
            : `"${sEntry.artifact.shortLabel}" covers a different event than the Research Question.`;

      gameBus.emit('feedback', {
        kind: 'error',
        title: 'Sources Don’t Match Question (-6s)',
        detail,
        timeDelta: -6,
      });

      this.selectedPrimaryId = null;
      this.selectedSecondaryId = null;

      if (this.timeLeft <= 0) {
        this.endShift(false);
        return;
      }
      this.emitState();
    }
  }

  // --- Archival Tools ---

  public handleToggleLens(): void {
    if (this.screen !== 'playing' || this.paused) return;
    this.magnifyingGlassActive = !this.magnifyingGlassActive;
    audio.play('lens_click', 0.75);
    this.emitState();
  }

  public handleToggleSeal(): void {
    if (this.screen !== 'playing' || this.paused || !this.chronologySealUnlocked) return;
    this.chronologySealActive = !this.chronologySealActive;
    audio.play('lens_click', 0.7);
    this.refreshItemVisualHighlights();
    this.emitState();
  }

  public handleTogglePause(): void {
    if (this.screen !== 'playing') return;
    this.paused = !this.paused;
    audio.play('ui_tap', 0.5);
    this.emitState();
  }

  private saveBestScoreIfNeeded(): void {
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.onBestScoreSave?.(this.bestScore);
    }
  }

  private endShift(mastered: boolean): void {
    this.screen = 'gameover';
    this.paused = false;
    this.saveBestScoreIfNeeded();
    if (mastered) {
      audio.play('pair_fanfare', 0.85);
    } else {
      audio.play('chime', 0.6);
    }
    this.emitState();
  }

  // --- Update & Deterministic Simulation Step ---

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    const beltW = Math.max(120, this.beltRight - this.beltLeft - 88);

    // Title screen ambient belt animation
    if (this.screen === 'title') {
      this.beltScrollX += dt * 42;
      if (this.beltTile) {
        this.beltTile.tilePositionX = -this.beltScrollX;
      }
      for (const img of this.titleBeltItems) {
        let xn = (img.getData('xNorm') as number) + dt * 0.055;
        if (xn > 1.05) xn -= 1.1;
        img.setData('xNorm', xn);
        img.setPosition(this.beltLeft + 24 + xn * (beltW + 40), this.beltY);
      }
      return;
    }

    if (this.screen !== 'playing' || this.paused) return;

    // 1. Shift timer countdown
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      this.endShift(false);
      return;
    }

    // 2. Scroll conveyor belt visually
    this.beltScrollX += dt * 48;
    if (this.beltTile) {
      this.beltTile.tilePositionX = -this.beltScrollX;
    }

    // 3. Move artifacts smoothly along belt
    for (const item of this.conveyorItems) {
      if (item.dragging) continue;
      item.xNorm += BELT_SPEED_NORM * dt;
      if (item.xNorm >= 1.0) {
        // Loop gently back to left intake so player never permanently loses a source, with a mild -3s delay
        item.xNorm = 0.02;
        this.timeLeft = Math.max(0, this.timeLeft - 3);
        audio.play('buzz_thud', 0.45);
        gameBus.emit('feedback', {
          kind: 'info',
          title: 'Belt Return (-3s)',
          detail: `"${item.artifact.shortLabel}" looped back to the intake tray.`,
          timeDelta: -3,
        });
      }
      item.container.setPosition(this.beltLeft + 44 + item.xNorm * beltW, this.beltY + item.yJitter);
    }

    // 4. Spawn new artifacts at a calm, readable spacing
    this.spawnCooldown -= dt;
    const minSpacingClear = this.conveyorItems.every((i) => i.xNorm > 0.22);
    if (this.spawnCooldown <= 0 && this.conveyorItems.length < MAX_ON_BELT && minSpacingClear) {
      this.spawnNextArtifact(0.02);
      this.spawnCooldown = 3.2;
    }

    // Emit periodic HUD timer update (~10Hz is crisp and low overhead)
    if (Math.floor((this.timeLeft + dt) * 4) !== Math.floor(this.timeLeft * 4)) {
      this.emitState();
    }
  }

  public getSnapshot(): GameStateSnapshot {
    const activeQuestion = this.getActiveQuestion();
    const curEra = activeQuestion ? activeQuestion.eraId : this.currentEraId;
    return {
      screen: this.screen,
      score: this.score,
      bestScore: this.bestScore,
      streak: this.streak,
      maxStreak: this.maxStreak,
      timeLeft: Math.round(this.timeLeft * 10) / 10,
      shiftDuration: SHIFT_DURATION,
      sortedCount: this.sortedCount,
      mistakesCount: this.mistakesCount,
      pairingsCompleted: this.pairingsCompleted,
      totalQuestions: RESEARCH_QUESTIONS.length,
      unlockedEras: [...this.unlockedEras],
      currentEraId: curEra,
      magnifyingGlassActive: this.magnifyingGlassActive,
      chronologySealUnlocked: this.chronologySealUnlocked,
      chronologySealActive: this.chronologySealActive,
      selectedArtifactId: this.selectedArtifactId,
      selectedPrimaryId: this.selectedPrimaryId,
      selectedSecondaryId: this.selectedSecondaryId,
      activeQuestion,
      primaryBin: [...this.primaryBin],
      secondaryBin: [...this.secondaryBin],
      conveyorCount: this.conveyorItems.length,
      paused: this.paused,
      lives: Math.max(0, Math.ceil(this.timeLeft)),
      player: { x: Math.round((this.scale?.width ?? window.innerWidth) / 2), y: Math.round(this.beltY) },
    };
  }

  private emitState(): void {
    gameBus.emit('state:changed', this.getSnapshot());
  }

  public getEraName(eraId: EraId): string {
    return getEraById(eraId).name;
  }
}
