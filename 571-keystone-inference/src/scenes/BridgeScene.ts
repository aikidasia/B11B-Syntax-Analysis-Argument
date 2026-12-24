import Phaser from 'phaser';
import { SPAN_PUZZLES } from '../data/spans';
import type { GameAudio } from '../audio';
import type { GameStateSnapshot, ScreenState, SpanPuzzle } from '../types';
import type { WorkbenchUI } from '../ui/WorkbenchUI';

interface AnimMeta {
  origin?: [number, number];
  cycleSeconds?: number;
  strideHeights?: number;
}

interface FloatingHerring {
  id: string;
  label: string;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  tagBg: Phaser.GameObjects.Graphics;
  tagText: Phaser.GameObjects.Text;
  baseXRatio: number; // 0..1 across chasm
  baseYOffset: number;
  phase: number;
  speed: number;
  alive: boolean;
}

interface CollapseShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  len: number;
  color: number;
  alpha: number;
}

interface StarMote {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
  color: number;
}

export class BridgeScene extends Phaser.Scene {
  private audio!: GameAudio;
  private ui!: WorkbenchUI;

  private screen: ScreenState = 'title';
  private spanIndex = 0;
  private score = 0;
  private streak = 0;
  private bestStreak = 0;
  private herringsZapped = 0;
  private collapses = 0;
  private selectedSentence: number | null = null;
  private selectedDeductionId: string | null = null;
  private bridgeLocked = false;

  // Visual layers
  private bgTile!: Phaser.GameObjects.TileSprite;
  private gridGfx!: Phaser.GameObjects.Graphics;
  private bridgeGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private islandLeft!: Phaser.GameObjects.Image;
  private islandRight!: Phaser.GameObjects.Image;
  private engineer!: Phaser.GameObjects.Sprite;

  // World-space labels on islands
  private leftBankTag!: Phaser.GameObjects.Text;
  private keystoneTag!: Phaser.GameObjects.Text;
  private rightBankTag!: Phaser.GameObjects.Text;
  private zapPromptText!: Phaser.GameObjects.Text;

  // Layout anchors (recomputed on resize)
  private stageW = 1280;
  private stageH = 720;
  private worldY = 230;
  private leftIslandX = 240;
  private rightIslandX = 1040;
  private bridgeStartX = 350;
  private bridgeEndX = 930;
  private bridgeY = 246;
  private islandScale = 0.65;
  private engineerScale = 1;
  private engineerStartX = 250;
  private engineerEndX = 1020;

  // Animation metadata
  private idleMeta: AnimMeta = { origin: [0.5, 0.94] };
  private walkMeta: AnimMeta = { origin: [0.5, 0.94], cycleSeconds: 0.72, strideHeights: 0.9 };
  private hasIdleAnim = false;
  private hasWalkAnim = false;
  private currentAnim: 'idle' | 'walk' = 'idle';

  // Dynamic entities & timers
  private herrings: FloatingHerring[] = [];
  private shards: CollapseShard[] = [];
  private motes: StarMote[] = [];
  private elapsed = 0;
  private lockFlash = 0;
  private collapseFlash = 0;
  private beamTimer = 0;
  private beamTargetX = 0;
  private beamTargetY = 0;
  private beamColor = 0x4de8ff;
  private crossingProgress = 0;
  private scrollOffset = 0;
  private transitionFlash = 0;

  private boundResizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'BridgeScene' });
  }

  public configure(audio: GameAudio, ui: WorkbenchUI): void {
    this.audio = audio;
    this.ui = ui;
  }

  public init(): void {
    this.screen = 'title';
    this.spanIndex = 0;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.herringsZapped = 0;
    this.collapses = 0;
    this.selectedSentence = null;
    this.selectedDeductionId = null;
    this.bridgeLocked = false;
    this.herrings = [];
    this.shards = [];
    this.elapsed = 0;
    this.lockFlash = 0;
    this.collapseFlash = 0;
    this.beamTimer = 0;
    this.crossingProgress = 0;
    this.transitionFlash = 0;
  }

  public preload(): void {
    this.load.image('cosmos_bg', 'assets/backgrounds/cosmos_library_bg.png');
    this.load.image('island_left', 'assets/sprites/island_left.png');
    this.load.image('island_right', 'assets/sprites/island_right.png');
    this.load.image('engineer_static', 'assets/engineer_idle.png');
    this.load.image('red_herring', 'assets/sprites/red_herring.png');

    // Load video-generated frame sequence packs
    this.load.pack('engineer_idle_pack', 'assets/engineer_idle/pack.json');
    this.load.pack('engineer_walk_pack', 'assets/engineer_walk/pack.json');
  }

  public create(): void {
    // Parse animation manifests if loaded
    const idleJson = this.cache.json.get('engineer_idle__anims') as AnimMeta | undefined;
    if (idleJson) this.idleMeta = idleJson;
    const walkJson = this.cache.json.get('engineer_walk__anims') as AnimMeta | undefined;
    if (walkJson) this.walkMeta = walkJson;

    this.hasIdleAnim = this.anims.exists('engineer_idle');
    this.hasWalkAnim = this.anims.exists('engineer_walk');

    // Background TileSprite
    this.bgTile = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, 'cosmos_bg').setOrigin(0, 0);
    this.bgTile.setDepth(0);

    // Architectural drafting grid & cosmic motes
    this.gridGfx = this.add.graphics().setDepth(2);

    // Floating islands
    this.islandLeft = this.add.image(0, 0, 'island_left').setOrigin(0.5, 0.5).setDepth(5);
    this.islandRight = this.add.image(0, 0, 'island_right').setOrigin(0.5, 0.5).setDepth(5);

    // Bridge graphics behind engineer
    this.bridgeGfx = this.add.graphics().setDepth(7);

    // Reading-Logic Engineer
    const initialTex = this.hasIdleAnim ? 'engineer_idle__f000' : 'engineer_static';
    this.engineer = this.add.sprite(0, 0, initialTex).setDepth(10);
    this.applyEngineerAnim('idle');

    // Beam & particle effects above engineer
    this.fxGfx = this.add.graphics().setDepth(15);

    // World architectural labels above islands & keystone
    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'ChakraPetch, system-ui, sans-serif',
      fontSize: '12px',
      color: '#bfefff',
      backgroundColor: 'rgba(8, 18, 40, 0.78)',
      padding: { x: 8, y: 4 },
    };
    this.leftBankTag = this.add.text(0, 0, 'WHAT THE TEXT SAYS', labelStyle).setOrigin(0.5, 1).setDepth(12);
    this.keystoneTag = this.add
      .text(0, 0, 'KEYSTONE · DEDUCTION', { ...labelStyle, color: '#f6d179' })
      .setOrigin(0.5, 1)
      .setDepth(12);
    this.rightBankTag = this.add
      .text(0, 0, 'INFERENCE CLAIM', { ...labelStyle, color: '#78f5be' })
      .setOrigin(0.5, 1)
      .setDepth(12);

    this.zapPromptText = this.add
      .text(0, 0, 'CLICK DRIFTING RED HERRINGS TO ZAP', {
        fontFamily: 'ChakraPetch, system-ui, sans-serif',
        fontSize: '12px',
        color: '#ffb0b4',
        backgroundColor: 'rgba(54, 12, 22, 0.85)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5, 0)
      .setDepth(14);

    // Seed ambient cosmic motes
    this.motes = [];
    for (let i = 0; i < 36; i++) {
      this.motes.push({
        x: Math.random() * 1400,
        y: Math.random() * 440,
        r: 1.2 + Math.random() * 2.1,
        speed: 8 + Math.random() * 18,
        phase: Math.random() * Math.PI * 2,
        color: i % 3 === 0 ? 0xf4c96b : 0x5be8ff,
      });
    }

    // Initial layout & resize listener
    this.applyLayout(this.scale.width, this.scale.height);
    this.boundResizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.boundResizeHandler);
    this.events.once('shutdown', () => {
      if (this.boundResizeHandler) {
        this.scale.off('resize', this.boundResizeHandler);
      }
      this.clearHerrings();
    });

    // Load initial span visually behind the title screen
    this.loadSpan(0, false);
    this.ui.setReady(true);
    this.ui.syncState(this.getSnapshot());
  }

  private applyEngineerAnim(mode: 'idle' | 'walk', moveSpeedPx = 220): void {
    this.currentAnim = mode;
    if (mode === 'walk' && this.hasWalkAnim) {
      const origin = this.walkMeta.origin ?? [0.5, 0.94];
      this.engineer.setOrigin(origin[0], origin[1]);
      this.engineer.play('engineer_walk', true);
      const cycle = this.walkMeta.cycleSeconds ?? 0.72;
      const stride = this.walkMeta.strideHeights ?? 0.9;
      const bodyH = 112 * this.engineerScale;
      const rate = Phaser.Math.Clamp((moveSpeedPx * cycle) / (stride * bodyH), 0.7, 1.8);
      this.engineer.anims.timeScale = rate;
    } else if (this.hasIdleAnim) {
      const origin = this.idleMeta.origin ?? [0.5, 0.94];
      this.engineer.setOrigin(origin[0], origin[1]);
      this.engineer.play('engineer_idle', true);
      this.engineer.anims.timeScale = 1;
    } else {
      this.engineer.setOrigin(0.5, 0.96);
    }
  }

  private applyLayout(width: number, height: number): void {
    this.stageW = Math.max(320, width);
    this.stageH = Math.max(240, height);

    // Keep background full-bleed
    this.bgTile.setSize(this.stageW, this.stageH);
    const bgScale = Math.max(this.stageH / 1024, this.stageW / 2048, 0.6);
    this.bgTile.setTileScale(bgScale, bgScale);

    // Active play stage occupies the upper ~46-52% of the viewport above the workbench
    const isShort = this.stageH < 460;
    const topSafe = isShort ? 38 : 68;
    const stageBottom = isShort ? this.stageH * 0.41 : this.stageH * 0.50;
    const stageCenterY = (topSafe + stageBottom) * 0.5 + (isShort ? 4 : 14);
    this.worldY = stageCenterY;

    // Island sizing responsive to both width and available stage height
    const maxIslandW = this.stageW * 0.28;
    const maxIslandH = (stageBottom - topSafe) * 0.92;
    this.islandScale = Phaser.Math.Clamp(Math.min(maxIslandW / 512, maxIslandH / 360), 0.28, 0.72);

    const marginX = Math.max(this.stageW * 0.17, 155 * this.islandScale + 20);
    this.leftIslandX = marginX;
    this.rightIslandX = this.stageW - marginX;

    // In island_left (512x512), terrace surface is around y=300 (offset +44 from center 256)
    // Bridge anchor pedestal on right of island_left is around x=415 (+159 from center)
    // In island_right (512x512), terrace surface is around y=304 (+48 from center 256)
    // Crane anchor on left of island_right is around x=75 (-181 from center)
    this.bridgeY = this.worldY + 42 * this.islandScale;
    this.bridgeStartX = this.leftIslandX + 150 * this.islandScale;
    this.bridgeEndX = this.rightIslandX - 165 * this.islandScale;

    this.islandLeft.setPosition(this.leftIslandX, this.worldY).setScale(this.islandScale);
    this.islandRight.setPosition(this.rightIslandX, this.worldY).setScale(this.islandScale);

    // Scale engineer proportionally to the island terrace
    this.engineerScale = Phaser.Math.Clamp(this.islandScale * 1.48, 0.52, 1.05);
    this.engineer.setScale(this.engineerScale);

    this.engineerStartX = this.leftIslandX + 42 * this.islandScale;
    this.engineerEndX = this.rightIslandX + 20 * this.islandScale;

    if (this.screen !== 'crossing') {
      this.engineer.setPosition(this.engineerStartX, this.bridgeY + 4);
    }

    const labelY = Math.max(topSafe + 14, this.worldY - 122 * this.islandScale);
    this.leftBankTag.setPosition(this.leftIslandX, labelY);
    this.keystoneTag.setPosition((this.bridgeStartX + this.bridgeEndX) * 0.5, labelY);
    this.rightBankTag.setPosition(this.rightIslandX, labelY);
    this.zapPromptText.setPosition(
      (this.bridgeStartX + this.bridgeEndX) * 0.5,
      this.bridgeY + Math.max(30, 50 * this.islandScale)
    );

    const fontSize = isShort ? '10px' : '12px';
    this.leftBankTag.setFontSize(fontSize);
    this.keystoneTag.setFontSize(fontSize);
    this.rightBankTag.setFontSize(fontSize);
    this.zapPromptText.setFontSize(isShort ? '10px' : '11px');

    this.positionHerrings();
  }

  public startGame(): void {
    if (!this.engineer) return;
    this.audio.unlockAndStartBgm();
    this.audio.play('click');
    this.spanIndex = 0;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.herringsZapped = 0;
    this.collapses = 0;
    this.screen = 'playing';
    this.loadSpan(0, true);
    this.ui.syncState(this.getSnapshot());
  }

  public getCurrentSpan(): SpanPuzzle {
    return SPAN_PUZZLES[Math.min(this.spanIndex, SPAN_PUZZLES.length - 1)];
  }

  private loadSpan(index: number, renderUi: boolean): void {
    this.spanIndex = index;
    this.selectedSentence = null;
    this.selectedDeductionId = null;
    this.bridgeLocked = false;
    this.crossingProgress = 0;
    this.lockFlash = 0;
    this.collapseFlash = 0;
    this.shards = [];

    this.engineer.setPosition(this.engineerStartX, this.bridgeY + 4);
    this.applyEngineerAnim('idle');

    const span = this.getCurrentSpan();
    this.spawnHerrings(span);

    if (renderUi) {
      this.ui.renderSpan(span);
      this.ui.syncState(this.getSnapshot());
    }
  }

  private clearHerrings(): void {
    for (const h of this.herrings) {
      h.container.destroy();
    }
    this.herrings = [];
  }

  private spawnHerrings(span: SpanPuzzle): void {
    this.clearHerrings();
    const count = span.redHerrings.length;

    span.redHerrings.forEach((spec, i) => {
      const ratio = count === 1 ? 0.5 : 0.26 + (i / (count - 1)) * 0.48;
      const yOffset = count === 1 ? -16 : i % 2 === 0 ? -24 : 18;

      const container = this.add.container(0, 0).setDepth(13);
      const sprite = this.add.image(0, 0, 'red_herring').setOrigin(0.5, 0.5);
      const shardScale = Phaser.Math.Clamp(this.islandScale * 0.48, 0.22, 0.34);
      sprite.setScale(shardScale);

      const tagText = this.add
        .text(0, -34, `✕ ${spec.label}`, {
          fontFamily: 'ChakraPetch, system-ui, sans-serif',
          fontSize: '11px',
          color: '#ffd9db',
          align: 'center',
        })
        .setOrigin(0.5, 0.5);

      const padX = 8;
      const padY = 4;
      const bw = tagText.width + padX * 2;
      const bh = tagText.height + padY * 2;
      const tagBg = this.add.graphics();
      tagBg.fillStyle(0x3a0b15, 0.92);
      tagBg.lineStyle(1.5, 0xff6268, 0.9);
      tagBg.fillRoundedRect(-bw / 2, -34 - bh / 2, bw, bh, 5);
      tagBg.strokeRoundedRect(-bw / 2, -34 - bh / 2, bw, bh, 5);

      container.add([sprite, tagBg, tagText]);

      const hitW = Math.max(96, bw + 12);
      const hitH = 92;
      container.setInteractive(
        new Phaser.Geom.Rectangle(-hitW / 2, -52, hitW, hitH),
        Phaser.Geom.Rectangle.Contains
      );
      if (container.input) {
        container.input.cursor = 'crosshair';
      }

      container.on('pointerdown', () => {
        if (this.screen === 'playing') {
          this.zapHerring(spec.id);
        }
      });

      this.herrings.push({
        id: spec.id,
        label: spec.label,
        container,
        sprite,
        tagBg,
        tagText,
        baseXRatio: ratio,
        baseYOffset: yOffset,
        phase: i * 2.1 + 0.5,
        speed: 1.45 + i * 0.28,
        alive: true,
      });
    });

    this.positionHerrings();
  }

  private positionHerrings(): void {
    const spanW = Math.max(80, this.bridgeEndX - this.bridgeStartX);
    const shardScale = Phaser.Math.Clamp(this.islandScale * 0.48, 0.22, 0.34);

    for (const h of this.herrings) {
      if (!h.alive) continue;
      h.sprite.setScale(shardScale);
      const hx = this.bridgeStartX + spanW * h.baseXRatio + Math.cos(this.elapsed * h.speed * 0.65 + h.phase) * 14;
      const hy = this.bridgeY + h.baseYOffset + Math.sin(this.elapsed * h.speed + h.phase) * 10;
      h.container.setPosition(hx, hy);
      h.sprite.setRotation(Math.sin(this.elapsed * 1.2 + h.phase) * 0.08);
    }
  }

  public selectSentence(index: number): void {
    if (this.screen !== 'playing') return;
    const span = this.getCurrentSpan();
    if (index < 0 || index >= span.sentences.length) return;
    this.audio.unlockAndStartBgm();
    this.audio.play('click', { volume: 0.65 });
    this.selectedSentence = index;
    this.ui.syncState(this.getSnapshot());
  }

  public selectDeduction(id: string): void {
    if (this.screen !== 'playing') return;
    const span = this.getCurrentSpan();
    if (!span.deductions.some((d) => d.id === id)) return;
    this.audio.unlockAndStartBgm();
    this.audio.play('keystone', { volume: 0.72 });
    this.selectedDeductionId = id;
    this.ui.syncState(this.getSnapshot());
  }

  public zapHerring(id?: string): boolean {
    if (this.screen !== 'playing') return false;
    const target = id
      ? this.herrings.find((h) => h.alive && h.id === id)
      : this.herrings.find((h) => h.alive);
    if (!target) return false;

    this.audio.unlockAndStartBgm();
    this.audio.play('zap', { volume: 0.78 });
    this.audio.play('shatter', { volume: 0.72 });

    target.alive = false;
    this.beamTimer = 0.28;
    this.beamTargetX = target.container.x;
    this.beamTargetY = target.container.y;
    this.beamColor = 0x4de8ff;

    // Spawn disintegration sparks
    for (let i = 0; i < 18; i++) {
      const ang = (Math.PI * 2 * i) / 18 + Math.random() * 0.25;
      const spd = 75 + Math.random() * 140;
      this.shards.push({
        x: target.container.x,
        y: target.container.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 9,
        len: 7 + Math.random() * 10,
        color: i % 2 === 0 ? 0xff6268 : 0x4de8ff,
        alpha: 1,
      });
    }

    target.container.setVisible(false);
    target.container.disableInteractive();

    this.herringsZapped += 1;
    this.score += 50;

    if (navigator.vibrate) {
      try {
        navigator.vibrate(14);
      } catch {
        // ignore
      }
    }

    const remaining = this.getRemainingHerringsCount();
    if (remaining === 0) {
      this.ui.showFeedback(
        'success',
        'PATH CLEAR',
        `Red herring disintegrated (+50)! Now lock in your evidence sentence and keystone deduction.`
      );
    } else {
      this.ui.showFeedback(
        'success',
        'ZAPPED +50',
        `False claim "${target.label}" disintegrated! ${remaining} red herring${remaining === 1 ? '' : 's'} remaining.`
      );
    }

    this.ui.syncState(this.getSnapshot());
    return true;
  }

  public attemptLock(): boolean {
    if (this.screen !== 'playing') return false;
    if (this.selectedSentence === null || this.selectedDeductionId === null) return false;

    this.audio.unlockAndStartBgm();

    // Check if red herrings still block the bridge span
    const blocking = this.herrings.find((h) => h.alive);
    if (blocking) {
      this.audio.play('blocked', { volume: 0.78 });
      this.beamTimer = 0.24;
      this.beamTargetX = blocking.container.x;
      this.beamTargetY = blocking.container.y;
      this.beamColor = 0xff6268;
      this.cameras.main.shake(140, 0.004);
      this.ui.showFeedback(
        'warn',
        'PATH BLOCKED',
        `Red Herring debris ("${blocking.label}") is blocking the blueprint beam! Click or tap it in the chasm to zap it first.`
      );
      return false;
    }

    const span = this.getCurrentSpan();
    const chosenDed = span.deductions.find((d) => d.id === this.selectedDeductionId);
    const evidenceRight = this.selectedSentence === span.correctSentenceIndex;
    const deductionRight = Boolean(chosenDed?.isSound);

    if (evidenceRight && deductionRight) {
      // SUCCESSFUL SPAN!
      this.bridgeLocked = true;
      this.lockFlash = 1.0;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      const bonus = 150 + this.streak * 25;
      this.score += bonus;

      this.audio.play('lock', { volume: 0.85 });
      if (navigator.vibrate) {
        try {
          navigator.vibrate([15, 40, 20]);
        } catch {
          // ignore
        }
      }

      this.screen = 'crossing';
      this.crossingProgress = 0;
      this.applyEngineerAnim('walk', 240);
      this.ui.highlightHintSentence(null);
      this.ui.showFeedback(
        'success',
        `SPAN LOCKED +${bonus}`,
        'Evidence and keystone deduction verified! Crossing to the next floating library island…'
      );
      this.ui.syncState(this.getSnapshot());
      return true;
    }

    // UNSUPPORTED LEAP OR WRONG EVIDENCE -> BRIDGE COLLAPSE!
    this.triggerBridgeCollapse(span, evidenceRight, chosenDed?.collapseReason ?? '');
    return false;
  }

  private triggerBridgeCollapse(span: SpanPuzzle, evidenceRight: boolean, collapseReason: string): void {
    this.collapses += 1;
    this.streak = 0;
    this.collapseFlash = 1.0;
    this.audio.play('collapse', { volume: 0.85 });
    this.cameras.main.shake(260, 0.009);

    if (navigator.vibrate) {
      try {
        navigator.vibrate([25, 35, 25]);
      } catch {
        // ignore
      }
    }

    // Spawn falling broken truss beams along the span
    const spanW = this.bridgeEndX - this.bridgeStartX;
    for (let i = 0; i < 20; i++) {
      const px = this.bridgeStartX + (spanW * i) / 19;
      this.shards.push({
        x: px,
        y: this.bridgeY + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 90,
        vy: -40 - Math.random() * 80,
        rot: (Math.random() - 0.5) * 0.8,
        vrot: (Math.random() - 0.5) * 6,
        len: 16 + Math.random() * 20,
        color: i % 3 === 0 ? 0xff6268 : 0xf4c96b,
        alpha: 1,
      });
    }

    // Highlight the right evidence clue hint and give targeted feedback
    this.ui.highlightHintSentence(span.correctSentenceIndex);

    if (!evidenceRight && collapseReason) {
      this.ui.showFeedback(
        'error',
        'BRIDGE COLLAPSED',
        `Wrong evidence sentence and unsupported leap! Check highlighted Sentence #${span.correctSentenceIndex + 1}, then pick the tighter deduction.`
      );
      this.selectedSentence = null;
      this.selectedDeductionId = null;
    } else if (!evidenceRight) {
      this.ui.showFeedback(
        'error',
        'EVIDENCE MISMATCH',
        `Bridge collapsed! ${span.wrongSentenceHint} (See highlighted Sentence #${span.correctSentenceIndex + 1}).`
      );
      this.selectedSentence = null;
    } else {
      this.ui.showFeedback('error', 'UNSUPPORTED LEAP', collapseReason);
      this.selectedDeductionId = null;
    }

    this.ui.syncState(this.getSnapshot());
  }

  public getRemainingHerringsCount(): number {
    return this.herrings.reduce((acc, h) => acc + (h.alive ? 1 : 0), 0);
  }

  public getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      spanIndex: this.spanIndex,
      totalSpans: SPAN_PUZZLES.length,
      score: this.score,
      lives: 3,
      streak: this.streak,
      bestStreak: this.bestStreak,
      herringsZapped: this.herringsZapped,
      remainingHerrings: this.getRemainingHerringsCount(),
      selectedSentence: this.selectedSentence,
      selectedDeductionId: this.selectedDeductionId,
      bridgeLocked: this.bridgeLocked,
      collapses: this.collapses,
      player: {
        x: Math.round(this.engineer?.x ?? 0),
        y: Math.round(this.engineer?.y ?? 0),
      },
    };
  }

  public stepSim(dt: number): void {
    const safeDt = Math.min(Math.max(dt, 0), 0.05);
    this.elapsed += safeDt;

    // Gentle cosmic parallax drift
    const bgScrollSpeed = this.screen === 'crossing' ? 48 : 8;
    this.scrollOffset += bgScrollSpeed * safeDt;
    this.bgTile.tilePositionX = this.scrollOffset;

    // Gentle vertical bob on floating islands
    const bobL = Math.sin(this.elapsed * 1.15) * 4;
    const bobR = Math.sin(this.elapsed * 1.15 + 1.4) * 4;
    this.islandLeft.y = this.worldY + bobL;
    this.islandRight.y = this.worldY + bobR;

    // Decay visual effect timers
    if (this.lockFlash > 0) this.lockFlash = Math.max(0, this.lockFlash - safeDt * 1.6);
    if (this.collapseFlash > 0) this.collapseFlash = Math.max(0, this.collapseFlash - safeDt * 1.8);
    if (this.beamTimer > 0) this.beamTimer = Math.max(0, this.beamTimer - safeDt);
    if (this.transitionFlash > 0) this.transitionFlash = Math.max(0, this.transitionFlash - safeDt * 2.2);

    // Update ambient cosmic motes
    for (const m of this.motes) {
      m.x -= m.speed * safeDt;
      if (m.x < -10) {
        m.x = this.stageW + 10;
        m.y = Math.random() * (this.stageH * 0.55);
      }
    }

    // Update falling shards
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.x += s.vx * safeDt;
      s.y += s.vy * safeDt;
      s.vy += 380 * safeDt;
      s.rot += s.vrot * safeDt;
      s.alpha -= safeDt * 1.35;
      if (s.alpha <= 0) {
        this.shards.splice(i, 1);
      }
    }

    // Update floating red herrings
    this.positionHerrings();
    const showZapPrompt =
      this.screen === 'playing' && this.getRemainingHerringsCount() > 0 && this.stageH >= 460;
    this.zapPromptText.setVisible(showZapPrompt);
    if (showZapPrompt) {
      this.zapPromptText.setAlpha(0.75 + Math.sin(this.elapsed * 4.5) * 0.22);
    }

    // Engineer position & crossing sequence
    if (this.screen === 'crossing') {
      this.crossingProgress += safeDt * 0.72;
      const t = Phaser.Math.Clamp(this.crossingProgress, 0, 1);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      this.engineer.x = Phaser.Math.Linear(this.engineerStartX, this.engineerEndX, eased);
      this.engineer.y = this.bridgeY + 4 + Phaser.Math.Linear(bobL, bobR, eased);

      if (this.crossingProgress >= 1.15) {
        if (this.spanIndex + 1 < SPAN_PUZZLES.length) {
          this.transitionFlash = 1.0;
          this.screen = 'playing';
          this.loadSpan(this.spanIndex + 1, true);
        } else {
          this.screen = 'gameover';
          this.applyEngineerAnim('idle');
          this.ui.syncState(this.getSnapshot());
        }
      }
    } else {
      this.engineer.x = this.engineerStartX;
      this.engineer.y = this.bridgeY + 4 + bobL;
    }

    this.drawCosmicGrid();
    this.drawBlueprintBridge(bobL, bobR);
    this.drawEffects(bobL);
  }

  public update(_time: number, delta: number): void {
    this.stepSim(delta / 1000);
  }

  private drawCosmicGrid(): void {
    const g = this.gridGfx;
    g.clear();

    // Subtle architectural drafting lines in the chasm
    const midX = (this.bridgeStartX + this.bridgeEndX) * 0.5;
    g.lineStyle(1, 0x4de8ff, 0.12);
    g.strokeCircle(midX, this.bridgeY, Math.max(70, (this.bridgeEndX - this.bridgeStartX) * 0.26));
    g.lineStyle(1, 0xf4c96b, 0.10);
    g.strokeCircle(midX, this.bridgeY, Math.max(46, (this.bridgeEndX - this.bridgeStartX) * 0.16));

    // Ambient cosmic motes
    for (const m of this.motes) {
      const a = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(this.elapsed * 2.5 + m.phase));
      g.fillStyle(m.color, a);
      g.fillCircle(m.x, m.y, m.r);
    }
  }

  private drawBlueprintBridge(bobL: number, bobR: number): void {
    const g = this.bridgeGfx;
    g.clear();

    const x0 = this.bridgeStartX;
    const x1 = this.bridgeEndX;
    const y0 = this.bridgeY + bobL;
    const y1 = this.bridgeY + bobR;
    const midX = (x0 + x1) * 0.5;
    const midY = (y0 + y1) * 0.5;
    const spanW = Math.max(60, x1 - x0);
    const trussH = Math.max(24, 40 * this.islandScale);

    const hasEvidence = this.selectedSentence !== null || this.bridgeLocked;
    const hasKeystone = this.selectedDeductionId !== null || this.bridgeLocked;
    const locked = this.bridgeLocked;

    // Base faint blueprint guide lines
    const guideColor = this.collapseFlash > 0 ? 0xff6268 : 0x4de8ff;
    const guideAlpha = locked ? 0.95 : 0.26 + Math.sin(this.elapsed * 3) * 0.06;

    // Top deck & bottom chord blueprint outline
    g.lineStyle(locked ? 3.5 : 1.5, guideColor, guideAlpha);
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.moveTo(x0, y0 + trussH);
    g.lineTo(x1, y1 + trussH);
    g.strokePath();

    // Truss diagonal bays (6 bays total: 3 left, 3 right)
    const bays = 6;
    for (let i = 0; i < bays; i++) {
      const tA = i / bays;
      const tB = (i + 1) / bays;
      const ax = Phaser.Math.Linear(x0, x1, tA);
      const bx = Phaser.Math.Linear(x0, x1, tB);
      const ay = Phaser.Math.Linear(y0, y1, tA);
      const by = Phaser.Math.Linear(y0, y1, tB);

      const isLeftHalf = i < bays / 2;
      const lit = locked || (isLeftHalf && hasEvidence);
      const col = this.collapseFlash > 0 ? 0xff6268 : locked ? 0x52f0a8 : 0x4de8ff;
      const alpha = lit ? (locked ? 0.95 : 0.72) : 0.18;

      if (locked) {
        g.fillStyle(0x4de8ff, 0.14 + this.lockFlash * 0.25);
        g.fillRect(ax, Math.min(ay, by), bx - ax, trussH);
      }

      g.lineStyle(lit ? 2.5 : 1.2, col, alpha);
      g.beginPath();
      g.moveTo(ax, ay);
      g.lineTo(ax, ay + trussH);
      g.moveTo(ax, ay);
      g.lineTo(bx, by + trussH);
      g.moveTo(bx, by);
      g.lineTo(ax, ay + trussH);
      g.strokePath();
    }

    // Glowing neon deck glow when locked
    if (locked) {
      g.lineStyle(7, 0x4de8ff, 0.25 + this.lockFlash * 0.35);
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.strokePath();

      g.lineStyle(3, 0xe8ffff, 0.95);
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.strokePath();
    }

    // Central Keystone socket (trapezoid arch keystone)
    const kwTop = Math.min(34, spanW * 0.11);
    const kwBot = kwTop * 0.64;
    const kh = trussH * 0.92;
    const kTopY = midY - 6;

    const keystoneColor =
      this.collapseFlash > 0
        ? 0xff6268
        : locked
        ? 0x52f0a8
        : hasKeystone
        ? 0xf4c96b
        : 0x4de8ff;

    g.fillStyle(keystoneColor, locked ? 0.42 : hasKeystone ? 0.28 : 0.08);
    g.lineStyle(hasKeystone || locked ? 2.8 : 1.5, keystoneColor, hasKeystone || locked ? 0.95 : 0.45);
    g.beginPath();
    g.moveTo(midX - kwTop, kTopY);
    g.lineTo(midX + kwTop, kTopY);
    g.lineTo(midX + kwBot, kTopY + kh);
    g.lineTo(midX - kwBot, kTopY + kh);
    g.closePath();
    g.fillPath();
    g.strokePath();

    // Inner glowing diamond in keystone
    if (hasKeystone || locked) {
      g.fillStyle(locked ? 0xeafff6 : 0xffe7a8, 0.85);
      g.fillCircle(midX, kTopY + kh * 0.48, 4.5 + Math.sin(this.elapsed * 5) * 1.2);
    }

    // Anchor node beacons at left and right banks
    g.fillStyle(hasEvidence ? 0x4de8ff : 0x26547c, 0.95);
    g.fillCircle(x0, y0, 5.5);
    g.fillStyle(locked ? 0x52f0a8 : 0x2a665a, 0.95);
    g.fillCircle(x1, y1, 5.5);
  }

  private drawEffects(bobL: number): void {
    const g = this.fxGfx;
    g.clear();

    // Focused Logic Beam from engineer's projector to target
    if (this.beamTimer > 0) {
      const originX = this.engineer.x + 26 * this.engineerScale;
      const originY = this.engineer.y - 54 * this.engineerScale + bobL * 0.1;
      const intensity = Phaser.Math.Clamp(this.beamTimer / 0.28, 0, 1);

      g.lineStyle(10 * intensity, this.beamColor, 0.28 * intensity);
      g.beginPath();
      g.moveTo(originX, originY);
      g.lineTo(this.beamTargetX, this.beamTargetY);
      g.strokePath();

      g.lineStyle(3.5 * intensity, 0xffffff, 0.95 * intensity);
      g.beginPath();
      g.moveTo(originX, originY);
      g.lineTo(this.beamTargetX, this.beamTargetY);
      g.strokePath();

      g.fillStyle(this.beamColor, 0.65 * intensity);
      g.fillCircle(this.beamTargetX, this.beamTargetY, 22 * (1.2 - intensity * 0.5));
    }

    // Falling collapse shards & disintegration sparks
    for (const s of this.shards) {
      g.lineStyle(3, s.color, Math.max(0, s.alpha));
      const dx = Math.cos(s.rot) * s.len * 0.5;
      const dy = Math.sin(s.rot) * s.len * 0.5;
      g.beginPath();
      g.moveTo(s.x - dx, s.y - dy);
      g.lineTo(s.x + dx, s.y + dy);
      g.strokePath();
    }

    // Subtle cyan transition shimmer between islands
    if (this.transitionFlash > 0) {
      g.fillStyle(0x4de8ff, this.transitionFlash * 0.18);
      g.fillRect(0, 0, this.stageW, this.stageH);
    }
  }
}
