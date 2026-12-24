import Phaser from 'phaser';
import { BOOK_LIBRARY, GENRES, GENRE_MAP, pickBookForWave } from '../data/books';
import type { BookshopAudio } from '../audio';
import type {
  ActiveBookInspection,
  BookEntry,
  GameScreen,
  GenreConfig,
  GenreId,
  HudSnapshot,
  PowerUpId,
  PowerUpState,
} from '../types';

interface RailBook {
  instanceId: number;
  entry: BookEntry;
  sprite: Phaser.GameObjects.Container;
  bookImg: Phaser.GameObjects.Image;
  glowRing: Phaser.GameObjects.Rectangle;
  x: number;
  y: number;
  slotIndex: number;
  foundClueIds: string[];
  hitRedHerringIds: string[];
  magnified: boolean;
  isDragging: boolean;
  isRouting: boolean;
}

interface ShelfDisplay {
  config: GenreConfig;
  container: Phaser.GameObjects.Container;
  shelfImg: Phaser.GameObjects.Image;
  highlightFrame: Phaser.GameObjects.Rectangle;
  plaqueBg: Phaser.GameObjects.Rectangle;
  plaqueText: Phaser.GameObjects.Text;
  countText: Phaser.GameObjects.Text;
  miniBooksGroup: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  width: number;
  height: number;
  shelvedCount: number;
}

export interface BookshopSceneCallbacks {
  onHudUpdate: (snap: HudSnapshot) => void;
  onToast: (msg: string, kind?: 'info' | 'success' | 'error', durationMs?: number) => void;
  onBestScore: (score: number) => void;
}

export class BookshopScene extends Phaser.Scene {
  private audio!: BookshopAudio;
  private callbacks!: BookshopSceneCallbacks;

  // World display objects
  private floorBg!: Phaser.GameObjects.Image;
  private railGroup!: Phaser.GameObjects.Container;
  private conveyorTiles: Phaser.GameObjects.Image[] = [];
  private beltTickGraphics!: Phaser.GameObjects.Graphics;
  private gateRing!: Phaser.GameObjects.Graphics;
  private gatePointer!: Phaser.GameObjects.Container;
  private chuteWarningGraphics!: Phaser.GameObjects.Graphics;
  private overflowBarBg!: Phaser.GameObjects.Rectangle;
  private overflowBarFill!: Phaser.GameObjects.Rectangle;
  private overflowLabel!: Phaser.GameObjects.Text;
  private catSprite!: Phaser.GameObjects.Image;
  private magnetFxSprite!: Phaser.GameObjects.Image;
  private fxGraphics!: Phaser.GameObjects.Graphics;

  private shelves: Map<GenreId, ShelfDisplay> = new Map();
  private railBooks: RailBook[] = [];
  private titleDemoBooks: Phaser.GameObjects.Image[] = [];

  // Layout geometry (recomputed on resize)
  private floorWidth = 800;
  private floorHeight = 720;
  private railY = 360;
  private railLeftX = 70;
  private railRightX = 690;
  private gateX = 630;
  private bookSpacing = 98;
  private bookScale = 0.27;
  private beltOffset = 0;

  // Gameplay state
  private screen: GameScreen = 'title';
  private score = 0;
  private bestScore = 0;
  private streak = 0;
  private bestStreak = 0;
  private wave = 1;
  private lives = 5;
  private readonly maxLives = 5;
  private shelvedCount = 0;
  private mistakesCount = 0;
  private selectedGenre: GenreId = 'memoir';
  private nextBookInstanceId = 1;
  private recentBookIds: string[] = [];

  private spawnTimer = 0;
  private overflowSeconds = 0;
  private readonly maxOverflowSeconds = 11.0;
  private pauseLockSeconds = 0;
  private isPaused = false;

  private powerUps: PowerUpState = {
    cat: 1,
    magnify: 1,
    magnet: 1,
    catActiveSeconds: 0,
  };
  private catRouteCooldown = 0;
  private catBobPhase = 0;

  // Gamepad edge-trigger state
  private lastGamepadButtons: boolean[] = [];
  private gamepadDirCooldown = 0;

  constructor() {
    super({ key: 'BookshopScene' });
  }

  public configure(audio: BookshopAudio, callbacks: BookshopSceneCallbacks, initialBestScore: number): void {
    this.audio = audio;
    this.callbacks = callbacks;
    this.bestScore = initialBestScore;
  }

  public setBestScore(best: number): void {
    this.bestScore = Math.max(this.bestScore, best);
  }

  public preload(): void {
    this.load.image('bookshop_floor', 'assets/backgrounds/bookshop_floor.png');
    this.load.image('conveyor_segment', 'assets/sprites/conveyor_segment.png');
    this.load.image('bookshelf_unit', 'assets/sprites/bookshelf_unit.png');
    this.load.image('book_burgundy', 'assets/sprites/book_burgundy.png');
    this.load.image('book_emerald', 'assets/sprites/book_emerald.png');
    this.load.image('book_navy', 'assets/sprites/book_navy.png');
    this.load.image('cat_companion', 'assets/sprites/cat_companion.png');
    this.load.image('icon_magnifying_glass', 'assets/sprites/icon_magnifying_glass.png');
    this.load.image('icon_magnet', 'assets/sprites/icon_magnet.png');
  }

  public create(): void {
    // Reset per-run collections on scene create/restart
    this.shelves.clear();
    this.railBooks = [];
    this.titleDemoBooks = [];
    this.conveyorTiles = [];

    this.createSparkTexture();

    // Background floor
    this.floorBg = this.add.image(0, 0, 'bookshop_floor').setOrigin(0.5, 0.5).setDepth(0);

    // Conveyor rail container
    this.railGroup = this.add.container(0, 0).setDepth(5);
    for (let i = 0; i < 4; i++) {
      const seg = this.add.image(0, 0, 'conveyor_segment').setOrigin(0.5, 0.5);
      this.conveyorTiles.push(seg);
      this.railGroup.add(seg);
    }
    this.beltTickGraphics = this.add.graphics().setDepth(6);
    this.gateRing = this.add.graphics().setDepth(7);

    // Brass directional gate pointer
    this.gatePointer = this.add.container(0, 0).setDepth(14);
    const pointerGfx = this.add.graphics();
    pointerGfx.fillStyle(0xd4a653, 1);
    pointerGfx.lineStyle(2.5, 0x3a2010, 1);
    pointerGfx.fillCircle(0, 0, 14);
    pointerGfx.strokeCircle(0, 0, 14);
    pointerGfx.fillStyle(0xf5d484, 1);
    pointerGfx.fillTriangle(12, -8, 12, 8, 34, 0);
    pointerGfx.strokeTriangle(12, -8, 12, 8, 34, 0);
    this.gatePointer.add(pointerGfx);

    // Overflow indicator near left chute
    this.chuteWarningGraphics = this.add.graphics().setDepth(15);
    this.overflowBarBg = this.add
      .rectangle(0, 0, 120, 10, 0x26140b, 0.92)
      .setStrokeStyle(1.5, 0xd4a653)
      .setDepth(16)
      .setVisible(false);
    this.overflowBarFill = this.add
      .rectangle(0, 0, 116, 6, 0xd94b3d, 1)
      .setOrigin(0, 0.5)
      .setDepth(17)
      .setVisible(false);
    this.overflowLabel = this.add
      .text(0, 0, 'SHELF OVERFLOW!', {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffe29a',
        stroke: '#3a140c',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 1)
      .setDepth(17)
      .setVisible(false);

    // Build 6 genre shelves
    for (const cfg of GENRES) {
      this.createShelf(cfg);
    }

    // Cat companion sprite (hidden until activated)
    this.catSprite = this.add
      .image(-200, -200, 'cat_companion')
      .setDepth(28)
      .setVisible(false);

    // Magnet visual prop (hidden until activated)
    this.magnetFxSprite = this.add
      .image(-200, -200, 'icon_magnet')
      .setDepth(29)
      .setVisible(false);

    this.fxGraphics = this.add.graphics().setDepth(26);

    // Title screen ambient books gliding on the rail
    const covers: Array<'book_burgundy' | 'book_emerald' | 'book_navy'> = [
      'book_burgundy',
      'book_emerald',
      'book_navy',
    ];
    for (let i = 0; i < 4; i++) {
      const b = this.add
        .image(0, 0, covers[i % covers.length])
        .setDepth(12)
        .setAlpha(0.95);
      this.titleDemoBooks.push(b);
    }

    // Bind keyboard inputs
    this.bindKeyboard();

    // Responsive layout
    this.layoutScene(this.scale.width, this.scale.height);
    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
    });

    this.emitHud();
  }

  private createSparkTexture(): void {
    if (this.textures.exists('gold_spark')) return;
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffe694, 1);
    g.fillCircle(8, 8, 6);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(8, 8, 3);
    g.generateTexture('gold_spark', 16, 16);
    g.destroy();
  }

  private createShelf(cfg: GenreConfig): void {
    const container = this.add.container(0, 0).setDepth(8);

    const shelfImg = this.add.image(0, 0, 'bookshelf_unit').setOrigin(0.5, 0.5);
    const highlightFrame = this.add
      .rectangle(0, 0, 180, 120, cfg.accentHex, 0.14)
      .setStrokeStyle(3, 0xf2cf7e, 0.9)
      .setVisible(false);

    const miniBooksGroup = this.add.graphics();

    // Engraved brass genre plaque
    const plaqueBg = this.add
      .rectangle(0, 0, 152, 30, 0x2a180d, 0.96)
      .setStrokeStyle(2, cfg.accentHex, 1);

    const plaqueText = this.add
      .text(0, 0, `${cfg.keyNumber} · ${cfg.shortName}`, {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#f8ecd0',
      })
      .setOrigin(0.5, 0.5);

    const countText = this.add
      .text(0, 0, '0', {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f2cf7e',
        backgroundColor: '#26140a',
        padding: { x: 5, y: 1 },
      })
      .setOrigin(1, 0.5);

    container.add([shelfImg, miniBooksGroup, highlightFrame, plaqueBg, plaqueText, countText]);

    // Interactive click/tap target
    shelfImg.setInteractive({ useHandCursor: true });
    shelfImg.on('pointerover', () => {
      if (this.screen !== 'playing') return;
      highlightFrame.setVisible(true);
      this.selectGate(cfg.id, false);
    });
    shelfImg.on('pointerout', () => {
      if (this.selectedGenre !== cfg.id) {
        highlightFrame.setVisible(false);
      }
    });
    shelfImg.on('pointerdown', () => {
      if (this.screen !== 'playing') return;
      this.audio.unlockAndStartBgm();
      this.routeActiveBookTo(cfg.id);
    });

    this.shelves.set(cfg.id, {
      config: cfg,
      container,
      shelfImg,
      highlightFrame,
      plaqueBg,
      plaqueText,
      countText,
      miniBooksGroup,
      x: 0,
      y: 0,
      width: 180,
      height: 120,
      shelvedCount: 0,
    });
  }

  private bindKeyboard(): void {
    const kb = this.input.keyboard;
    if (!kb) return;

    const genreKeys: Array<[string, GenreId]> = [
      ['ONE', 'memoir'],
      ['TWO', 'allegory'],
      ['THREE', 'satire'],
      ['FOUR', 'editorial'],
      ['FIVE', 'technical_manual'],
      ['SIX', 'biography'],
    ];

    for (const [keyName, genreId] of genreKeys) {
      kb.on(`keydown-${keyName}`, () => {
        if (this.screen !== 'playing') return;
        this.audio.unlockAndStartBgm();
        this.routeActiveBookTo(genreId);
      });
    }

    kb.on('keydown-SPACE', () => {
      if (this.screen === 'title') {
        this.startNewShift();
      } else if (this.screen === 'playing') {
        this.routeActiveBookTo(this.selectedGenre);
      }
    });

    kb.on('keydown-ENTER', () => {
      if (this.screen === 'title') {
        this.startNewShift();
      } else if (this.screen === 'playing') {
        this.routeActiveBookTo(this.selectedGenre);
      }
    });

    kb.on('keydown-Q', () => {
      if (this.screen === 'playing') this.triggerPowerUp('cat');
    });
    kb.on('keydown-W', () => {
      if (this.screen === 'playing') this.triggerPowerUp('magnify');
    });
    kb.on('keydown-E', () => {
      if (this.screen === 'playing') this.triggerPowerUp('magnet');
    });
  }

  private layoutScene(w: number, h: number): void {
    // Floor fills entire viewport with cover aspect ratio
    const floorScale = Math.max(w / 2048, h / 1024);
    this.floorBg.setPosition(w * 0.5, h * 0.5).setScale(floorScale);

    // Reserve right side for the parchment excerpt desk (matches CSS desk-column width)
    const deskWidth = w <= 900 || h <= 460 ? Math.min(320, w * 0.39) : Math.min(390, w * 0.36);
    const playRight = Math.max(320, w - deskWidth - 22);
    const playLeft = 18;
    const playTop = h <= 460 ? 58 : 74;
    const playBottom = h - 16;

    this.floorWidth = playRight - playLeft;
    this.floorHeight = playBottom - playTop;
    this.railY = playTop + this.floorHeight * 0.5;
    this.railLeftX = playLeft + 24;
    this.railRightX = playRight - 28;
    this.gateX = this.railRightX - Math.min(68, this.floorWidth * 0.1);

    const railLen = this.railRightX - this.railLeftX;
    const railHeight = Phaser.Math.Clamp(this.floorHeight * 0.19, 64, 108);
    const segScaleY = railHeight / 171;
    // Fit exactly 3 seamless segments across railLen so nothing peeks under the parchment card
    const segCount = 3;
    const segDisplayW = railLen / segCount;
    const segScaleX = (segDisplayW + 8) / 500;

    this.conveyorTiles.forEach((seg, idx) => {
      if (idx < segCount) {
        const cx = this.railLeftX + segDisplayW * 0.5 + idx * segDisplayW;
        seg.setPosition(cx, this.railY).setScale(segScaleX, segScaleY).setVisible(true);
      } else {
        seg.setVisible(false);
      }
    });

    // Gate pointer sits at the right end of the rail
    this.gatePointer.setPosition(this.gateX, this.railY);
    this.gatePointer.setScale(Phaser.Math.Clamp(railHeight / 95, 0.72, 1.05));
    this.drawGateRing(railHeight);

    // Overflow gauge at left chute
    this.overflowBarBg.setPosition(this.railLeftX + 70, this.railY - railHeight * 0.65);
    this.overflowBarFill.setPosition(this.railLeftX + 12, this.railY - railHeight * 0.65);
    this.overflowLabel.setPosition(this.railLeftX + 70, this.railY - railHeight * 0.65 - 8);

    // Book sizing
    this.bookScale = Phaser.Math.Clamp((railHeight * 0.78) / 290, 0.19, 0.31);
    this.bookSpacing = Phaser.Math.Clamp(railLen / 5.4, 70, 114);

    // Position the 6 genre shelves (3 top, 3 bottom)
    const colGap = 12;
    const shelfW = Math.min(220, (this.floorWidth - colGap * 4) / 3);
    const availHalfH = (this.floorHeight - railHeight) * 0.5 - 16;
    const shelfH = Phaser.Math.Clamp(availHalfH * 0.88, 86, 154);

    const topRowY = playTop + availHalfH * 0.52;
    const botRowY = playBottom - availHalfH * 0.52;

    for (const shelf of this.shelves.values()) {
      const colCenter =
        playLeft +
        (this.floorWidth - (shelfW * 3 + colGap * 2)) * 0.5 +
        shelf.config.col * (shelfW + colGap) +
        shelfW * 0.5;
      const rowY = shelf.config.row === 'top' ? topRowY : botRowY;
      shelf.x = colCenter;
      shelf.y = rowY;
      shelf.width = shelfW;
      shelf.height = shelfH;

      shelf.container.setPosition(colCenter, rowY);

      const scaleX = shelfW / 340;
      const scaleY = shelfH / 215;
      const s = Math.min(scaleX, scaleY);
      shelf.shelfImg.setScale(s);
      shelf.highlightFrame.setSize(340 * s + 8, 215 * s + 8);

      const plaqueW = Math.min(shelfW - 8, 172);
      const plaqueH = h <= 460 ? 24 : 30;
      const plaqueOffsetY = shelf.config.row === 'top' ? (215 * s) * 0.44 : -(215 * s) * 0.44;
      shelf.plaqueBg.setPosition(0, plaqueOffsetY).setSize(plaqueW, plaqueH);
      shelf.plaqueText
        .setPosition(-8, plaqueOffsetY)
        .setFontSize(h <= 460 || w <= 900 ? '12px' : '15px');
      shelf.countText.setPosition(plaqueW * 0.5 - 6, plaqueOffsetY);

      this.redrawMiniBooks(shelf);
    }

    // Re-position active books cleanly
    this.railBooks.forEach((b) => {
      if (!b.isDragging && !b.isRouting) {
        b.y = this.railY;
        b.sprite.setY(this.railY);
        b.bookImg.setScale(this.bookScale);
      }
    });

    // Update pointer angle
    this.pointGateAt(this.selectedGenre, true);
  }

  private drawGateRing(railHeight: number): void {
    this.gateRing.clear();
    const r = railHeight * 0.46;
    this.gateRing.lineStyle(3, 0xd4a653, 0.85);
    this.gateRing.fillStyle(0x2d1a0e, 0.42);
    this.gateRing.fillCircle(this.gateX, this.railY, r);
    this.gateRing.strokeCircle(this.gateX, this.railY, r);
  }

  private redrawMiniBooks(shelf: ShelfDisplay): void {
    const g = shelf.miniBooksGroup;
    g.clear();
    const count = Math.min(shelf.shelvedCount, 12);
    if (count <= 0) return;
    const s = shelf.shelfImg.scaleX;
    const innerW = 290 * s;
    const innerH = 165 * s;
    const startX = -innerW * 0.42;
    const yBase = shelf.config.row === 'top' ? -innerH * 0.14 : innerH * 0.14;
    const spineW = Math.max(7, (innerW * 0.78) / 12);
    const spineH = Math.max(18, innerH * 0.44);

    for (let i = 0; i < count; i++) {
      const bx = startX + i * (spineW + 2);
      const color = i % 2 === 0 ? shelf.config.accentHex : 0xc99a49;
      g.fillStyle(color, 0.92);
      g.fillRoundedRect(bx, yBase - spineH * 0.5, spineW, spineH, 2);
      g.lineStyle(1, 0x26130a, 0.7);
      g.strokeRoundedRect(bx, yBase - spineH * 0.5, spineW, spineH, 2);
    }
  }

  // ==================== PUBLIC CONTROLS ====================

  public startNewShift(): void {
    this.audio.unlockAndStartBgm();
    this.audio.play('page_turn', { volume: 0.9 });

    // Clear existing rail books
    for (const b of this.railBooks) {
      b.sprite.destroy();
    }
    this.railBooks = [];

    // Hide title demo books
    for (const db of this.titleDemoBooks) {
      db.setVisible(false);
    }

    // Reset shelves
    for (const shelf of this.shelves.values()) {
      shelf.shelvedCount = 0;
      shelf.countText.setText('0');
      this.redrawMiniBooks(shelf);
    }

    this.screen = 'playing';
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.wave = 1;
    this.lives = this.maxLives;
    this.shelvedCount = 0;
    this.mistakesCount = 0;
    this.recentBookIds = [];
    this.spawnTimer = 0.25;
    this.overflowSeconds = 0;
    this.pauseLockSeconds = 0;
    this.isPaused = false;
    this.powerUps = {
      cat: 1,
      magnify: 1,
      magnet: 1,
      catActiveSeconds: 0,
    };
    this.catRouteCooldown = 0;
    this.catSprite.setVisible(false);
    this.magnetFxSprite.setVisible(false);
    this.overflowBarBg.setVisible(false);
    this.overflowBarFill.setVisible(false);
    this.overflowLabel.setVisible(false);

    this.selectGate('memoir', true);

    // Spawn first two books promptly so the player has immediate action
    this.spawnBook();
    this.spawnTimer = 2.4;

    this.emitHud();
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
  }

  public handleClueClick(clueId: string): void {
    if (this.screen !== 'playing') return;
    const active = this.getActiveBook();
    if (!active) return;
    const clue = active.entry.clues.find((c) => c.id === clueId);
    if (!clue) return;

    this.audio.unlockAndStartBgm();

    if (clue.isRedHerring) {
      if (!active.hitRedHerringIds.includes(clueId)) {
        active.hitRedHerringIds.push(clueId);
        this.audio.play('tick', { rate: 0.72, volume: 0.8 });
        this.callbacks.onToast(`Red Herring! "${clue.label}" is a decoy clue.`, 'info', 1800);
        this.emitHud();
      }
      return;
    }

    if (!active.foundClueIds.includes(clueId)) {
      active.foundClueIds.push(clueId);
      const bonus = 25 * this.getMultiplier();
      this.score += bonus;
      this.updateBestScore();
      this.audio.play('highlight', { rate: 1 + active.foundClueIds.length * 0.08 });
      this.spawnFloatingText(active.x, active.y - 42, `+${bonus} Clue!`, '#ffe27a');
      this.spawnGoldSparks(active.x, active.y, 10);
      this.emitHud();
    }
  }

  public triggerPowerUp(id: PowerUpId): void {
    if (this.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();

    if (id === 'cat') {
      if (this.powerUps.cat <= 0 || this.powerUps.catActiveSeconds > 0) return;
      this.powerUps.cat -= 1;
      this.powerUps.catActiveSeconds = 8.5;
      this.catRouteCooldown = 0.5;
      this.catSprite
        .setVisible(true)
        .setPosition(this.railLeftX + 40, this.railY - 36)
        .setScale(Phaser.Math.Clamp(this.bookScale * 1.15, 0.24, 0.38));
      this.audio.play('cat_meow', { volume: 0.95 });
      this.callbacks.onToast('Sorting Cat on duty! Auto-routing volumes...', 'success', 2000);
      this.emitHud();
      return;
    }

    if (id === 'magnify') {
      const active = this.getActiveBook();
      if (this.powerUps.magnify <= 0 || !active || active.magnified) return;
      this.powerUps.magnify -= 1;
      active.magnified = true;
      for (const c of active.entry.clues) {
        if (!c.isRedHerring && !active.foundClueIds.includes(c.id)) {
          active.foundClueIds.push(c.id);
        }
      }
      this.audio.play('highlight', { rate: 1.15, volume: 0.95 });
      this.spawnGoldSparks(active.x, active.y, 18);
      this.spawnFloatingText(active.x, active.y - 48, 'Clues Revealed!', '#ffe694');
      this.callbacks.onToast('Magnifying Glass revealed all signature genre clues!', 'success', 1900);
      this.emitHud();
      return;
    }

    if (id === 'magnet') {
      const waiting = this.railBooks.filter((b) => !b.isRouting);
      if (this.powerUps.magnet <= 0 || waiting.length === 0) return;
      this.powerUps.magnet -= 1;
      this.audio.play('magnet', { volume: 0.95 });
      this.magnetFxSprite
        .setVisible(true)
        .setPosition(this.gateX, this.railY - 40)
        .setScale(0.32)
        .setAlpha(1);
      this.tweens.add({
        targets: this.magnetFxSprite,
        alpha: 0,
        scale: 0.48,
        duration: 750,
        onComplete: () => this.magnetFxSprite.setVisible(false),
      });

      this.callbacks.onToast(`Shelf Magnet sorted ${waiting.length} volume${waiting.length > 1 ? 's' : ''}!`, 'success', 2000);
      waiting.forEach((b, idx) => {
        this.routeSpecificBook(b, b.entry.genre, true, idx * 70);
      });
      this.overflowSeconds = 0;
      this.emitHud();
    }
  }

  public selectGate(genreId: GenreId, silent = false): void {
    const changed = this.selectedGenre !== genreId;
    this.selectedGenre = genreId;
    for (const [id, shelf] of this.shelves.entries()) {
      shelf.highlightFrame.setVisible(id === genreId);
    }
    this.pointGateAt(genreId, false);
    if (changed && !silent) {
      this.audio.play('gate_switch', { volume: 0.65 });
    }
  }

  private pointGateAt(genreId: GenreId, instant: boolean): void {
    const shelf = this.shelves.get(genreId);
    if (!shelf || !this.gatePointer) return;
    const angle = Phaser.Math.Angle.Between(this.gateX, this.railY, shelf.x, shelf.y);
    if (instant) {
      this.gatePointer.setRotation(angle);
    } else {
      this.tweens.killTweensOf(this.gatePointer);
      this.tweens.add({
        targets: this.gatePointer,
        rotation: angle,
        duration: 130,
        ease: 'Back.easeOut',
      });
    }
  }

  public routeActiveBookTo(genreId: GenreId): void {
    if (this.screen !== 'playing') return;
    this.selectGate(genreId, false);

    if (this.pauseLockSeconds > 0) {
      this.audio.play('tick', { rate: 0.65 });
      return;
    }

    const active = this.getActiveBook();
    if (!active) return;
    this.routeSpecificBook(active, genreId, false, 0);
  }

  private routeSpecificBook(book: RailBook, targetGenre: GenreId, autoAssisted: boolean, delayMs: number): void {
    if (book.isRouting) return;
    book.isRouting = true;
    book.isDragging = false;
    book.glowRing.setVisible(false);

    const shelf = this.shelves.get(targetGenre);
    if (!shelf) return;

    const isCorrect = autoAssisted || book.entry.genre === targetGenre;

    // Remove from waiting railBooks immediately so next book slides up
    this.railBooks = this.railBooks.filter((b) => b.instanceId !== book.instanceId);
    this.reassignBookSlots();

    if (isCorrect) {
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      this.shelvedCount += 1;

      const mult = this.getMultiplier();
      const clueBonus = book.foundClueIds.length * 15;
      const pts = (100 + clueBonus) * mult;
      this.score += pts;
      this.updateBestScore();

      // Wave progression
      const nextWave = 1 + Math.floor(this.shelvedCount / 6);
      if (nextWave > this.wave) {
        this.wave = nextWave;
        const waveMsg =
          this.wave === 2
            ? 'Wave 2: Nuanced Literary Excerpts!'
            : this.wave === 3
              ? 'Wave 3: Watch for Red-Herring Blended Clues!'
              : `Wave ${this.wave}: Master Curator Rush!`;
        this.callbacks.onToast(waveMsg, 'success', 2400);
        this.audio.play('streak', { volume: 0.9 });
      }

      // Award power-up every 4 books shelved
      if (this.shelvedCount % 4 === 0 && !autoAssisted) {
        const choices: PowerUpId[] = ['cat', 'magnify', 'magnet'];
        const reward = choices[Math.floor(Math.random() * choices.length)];
        this.powerUps[reward] = Math.min(3, this.powerUps[reward] + 1);
        const label =
          reward === 'cat' ? 'Sorting Cat' : reward === 'magnify' ? 'Magnifying Glass' : 'Shelf Magnet';
        this.callbacks.onToast(`Milestone! +1 ${label} earned`, 'success', 1900);
      }

      if (this.streak > 0 && this.streak % 3 === 0 && !autoAssisted) {
        this.audio.play('streak', { volume: 0.8 });
      }

      // Fly book to matching shelf
      this.tweens.add({
        targets: book.sprite,
        x: shelf.x,
        y: shelf.y,
        scaleX: 0.55,
        scaleY: 0.55,
        angle: Phaser.Math.Between(-14, 14),
        duration: 340,
        delay: delayMs,
        ease: 'Cubic.easeInOut',
        onComplete: () => {
          book.sprite.destroy();
          shelf.shelvedCount += 1;
          shelf.countText.setText(`${shelf.shelvedCount}`);
          this.redrawMiniBooks(shelf);
          this.audio.play('shelf_thud', { volume: 0.85 });
          this.spawnGoldSparks(shelf.x, shelf.y, 12);
          this.spawnFloatingText(shelf.x, shelf.y - 24, `+${pts}`, '#ffe694');
          // Subtle shelf bounce
          this.tweens.add({
            targets: shelf.container,
            scaleX: 1.05,
            scaleY: 1.05,
            duration: 90,
            yoyo: true,
          });
        },
      });
    } else {
      // Mis-shelved: Streak Reset + brief sorting pause + lose 1 Curator Seal
      this.mistakesCount += 1;
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      this.pauseLockSeconds = 1.3;
      this.audio.play('error', { volume: 0.95 });

      const correctName = GENRE_MAP[book.entry.genre].name;
      const chosenName = GENRE_MAP[targetGenre].name;
      this.callbacks.onToast(
        `Streak Reset! "${book.entry.title}" belongs in ${correctName}, not ${chosenName}.`,
        'error',
        2600,
      );

      // Visual bounce off wrong shelf and fade
      this.tweens.add({
        targets: book.sprite,
        x: shelf.x,
        y: shelf.y,
        duration: 210,
        ease: 'Quad.easeOut',
        onComplete: () => {
          this.spawnFloatingText(shelf.x, shelf.y - 24, `→ ${correctName}`, '#ff9b8e');
          this.tweens.add({
            targets: book.sprite,
            alpha: 0,
            y: shelf.y + 24,
            angle: 28,
            duration: 280,
            onComplete: () => book.sprite.destroy(),
          });
        },
      });

      this.cameras.main.shake(180, 0.004);

      if (this.lives <= 0) {
        this.triggerGameOver();
        return;
      }
    }

    // If rail became empty, queue next book promptly
    if (this.railBooks.length === 0 && this.spawnTimer > 0.65) {
      this.spawnTimer = 0.65;
    }

    this.emitHud();
  }

  private triggerGameOver(): void {
    this.screen = 'gameover';
    this.updateBestScore();
    this.catSprite.setVisible(false);
    this.overflowBarBg.setVisible(false);
    this.overflowBarFill.setVisible(false);
    this.overflowLabel.setVisible(false);
    this.emitHud();
  }

  private spawnBook(): void {
    const entry = pickBookForWave(this.wave, this.recentBookIds);
    this.recentBookIds.push(entry.id);
    if (this.recentBookIds.length > 10) {
      this.recentBookIds.shift();
    }

    const startX = this.railLeftX + 18;
    const startY = this.railY;
    const container = this.add.container(startX, startY).setDepth(13);

    const glowRing = this.add
      .rectangle(0, 0, 224 * this.bookScale, 304 * this.bookScale, 0xffd86b, 0.24)
      .setStrokeStyle(2.5, 0xffe694, 0.95)
      .setVisible(false);

    const bookImg = this.add.image(0, 0, entry.coverKey).setScale(this.bookScale);
    container.add([glowRing, bookImg]);

    // Enable drag & flick onto shelves
    const hitW = 240 * this.bookScale;
    const hitH = 310 * this.bookScale;
    container.setSize(hitW, hitH);
    container.setInteractive({ draggable: true, useHandCursor: true });

    const rb: RailBook = {
      instanceId: this.nextBookInstanceId++,
      entry,
      sprite: container,
      bookImg,
      glowRing,
      x: startX,
      y: startY,
      slotIndex: this.railBooks.length,
      foundClueIds: [],
      hitRedHerringIds: [],
      magnified: false,
      isDragging: false,
      isRouting: false,
    };

    container.on('dragstart', () => {
      if (this.screen !== 'playing' || rb.isRouting || this.pauseLockSeconds > 0) return;
      this.audio.unlockAndStartBgm();
      rb.isDragging = true;
      container.setDepth(25);
      bookImg.setScale(this.bookScale * 1.12);
      this.audio.play('page_turn', { volume: 0.65 });
    });

    container.on('drag', (_pointer: Phaser.Input.Pointer, dragX: number, dragY: number) => {
      if (!rb.isDragging) return;
      container.setPosition(dragX, dragY);
      rb.x = dragX;
      rb.y = dragY;
      const hovered = this.findShelfAtPoint(dragX, dragY);
      if (hovered) {
        this.selectGate(hovered, true);
      }
    });

    container.on('dragend', () => {
      if (!rb.isDragging) return;
      rb.isDragging = false;
      container.setDepth(13);
      bookImg.setScale(this.bookScale);
      const target = this.findShelfAtPoint(container.x, container.y);
      if (target) {
        this.routeSpecificBook(rb, target, false, 0);
      } else {
        // Snap smoothly back onto rail
        this.tweens.add({
          targets: container,
          x: this.getSlotTargetX(rb.slotIndex),
          y: this.railY,
          duration: 180,
          ease: 'Back.easeOut',
        });
      }
    });

    this.railBooks.push(rb);
    this.reassignBookSlots();
    this.audio.play('tick', { volume: 0.45 });
    this.emitHud();
  }

  private findShelfAtPoint(px: number, py: number): GenreId | null {
    for (const [id, shelf] of this.shelves.entries()) {
      const halfW = shelf.width * 0.56;
      const halfH = shelf.height * 0.58;
      if (px >= shelf.x - halfW && px <= shelf.x + halfW && py >= shelf.y - halfH && py <= shelf.y + halfH) {
        return id;
      }
    }
    return null;
  }

  private reassignBookSlots(): void {
    this.railBooks.forEach((b, idx) => {
      b.slotIndex = idx;
      b.glowRing.setVisible(idx === 0 && !b.isRouting);
    });
  }

  private getSlotTargetX(slotIndex: number): number {
    return Math.max(this.railLeftX + 26, this.gateX - 10 - slotIndex * this.bookSpacing);
  }

  private getActiveBook(): RailBook | null {
    return this.railBooks.find((b) => !b.isRouting) ?? null;
  }

  private getMultiplier(): number {
    return Math.min(5, 1 + Math.floor(this.streak / 3));
  }

  private updateBestScore(): void {
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.callbacks.onBestScore(this.bestScore);
    }
  }

  // ==================== SIMULATION & UPDATE ====================

  public update(_time: number, delta: number): void {
    if (this.isPaused) return;
    const dt = Math.min(delta / 1000, 0.05);
    this.pollGamepad(dt);
    this.stepSimulation(dt);
  }

  public sim(seconds: number): void {
    const step = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 0.0001) {
      const dt = Math.min(step, remaining);
      this.stepSimulation(dt);
      remaining -= dt;
    }
  }

  private stepSimulation(dt: number): void {
    // Animate conveyor belt ticks continuously (even on title screen for living world)
    const beltSpeed = this.screen === 'playing' && this.pauseLockSeconds > 0 ? 12 : 48;
    this.beltOffset = (this.beltOffset + beltSpeed * dt) % 28;
    this.drawBeltTicks();

    // Title screen live gliding books
    if (this.screen === 'title') {
      const span = Math.max(240, this.railRightX - this.railLeftX);
      this.titleDemoBooks.forEach((img, i) => {
        img.setVisible(true).setScale(this.bookScale);
        const phase = ((this.time.now * 0.045 + i * (span / this.titleDemoBooks.length)) % span);
        img.setPosition(this.railLeftX + phase, this.railY);
      });
      return;
    }

    if (this.screen !== 'playing') return;

    // Pause lock countdown after Streak Reset
    if (this.pauseLockSeconds > 0) {
      this.pauseLockSeconds = Math.max(0, this.pauseLockSeconds - dt);
      if (this.pauseLockSeconds === 0) {
        this.emitHud();
      }
    }

    // Spawn cadence
    const spawnInterval = Math.max(3.6, 6.4 - (this.wave - 1) * 0.65);
    this.spawnTimer -= dt;
    const maxQueue = 5;
    if (this.spawnTimer <= 0) {
      if (this.railBooks.length < maxQueue) {
        this.spawnBook();
        this.spawnTimer = spawnInterval;
      } else {
        // Blocked by shelf overflow!
        this.spawnTimer = 0.8;
      }
    }

    // Move books smoothly along rail toward their queue slots
    const railSpeed = 190;
    for (const b of this.railBooks) {
      if (b.isDragging || b.isRouting) continue;
      const targetX = this.getSlotTargetX(b.slotIndex);
      if (b.x < targetX) {
        b.x = Math.min(targetX, b.x + railSpeed * dt);
      } else if (b.x > targetX) {
        b.x = Math.max(targetX, b.x - railSpeed * dt);
      }
      b.y = this.railY;
      b.sprite.setPosition(b.x, b.y);
    }

    // Shelf Overflow check (5 books piled up blocks incoming chute)
    const isOverflowing = this.railBooks.length >= maxQueue;
    if (isOverflowing) {
      this.overflowSeconds += dt;
      this.overflowBarBg.setVisible(true);
      this.overflowBarFill.setVisible(true);
      this.overflowLabel.setVisible(true);
      const ratio = Phaser.Math.Clamp(this.overflowSeconds / this.maxOverflowSeconds, 0, 1);
      this.overflowBarFill.setSize(116 * ratio, 6);

      if (this.overflowSeconds >= this.maxOverflowSeconds) {
        this.overflowSeconds = 0;
        this.lives = Math.max(0, this.lives - 1);
        this.streak = 0;
        this.audio.play('error', { volume: 0.95 });
        this.cameras.main.shake(220, 0.005);
        this.callbacks.onToast('Shelf Overflow! Lost 1 Curator Seal — clearing the front book!', 'error', 2400);
        // Relieve jam by auto-clearing the oldest book without points
        const front = this.getActiveBook();
        if (front) {
          this.railBooks = this.railBooks.filter((b) => b.instanceId !== front.instanceId);
          front.sprite.destroy();
          this.reassignBookSlots();
        }
        if (this.lives <= 0) {
          this.triggerGameOver();
          return;
        }
        this.emitHud();
      }
    } else if (this.overflowSeconds > 0) {
      this.overflowSeconds = Math.max(0, this.overflowSeconds - dt * 2.2);
      if (this.overflowSeconds <= 0.01) {
        this.overflowBarBg.setVisible(false);
        this.overflowBarFill.setVisible(false);
        this.overflowLabel.setVisible(false);
      } else {
        const ratio = Phaser.Math.Clamp(this.overflowSeconds / this.maxOverflowSeconds, 0, 1);
        this.overflowBarFill.setSize(116 * ratio, 6);
      }
    }

    // Sorting Cat Companion behavior
    if (this.powerUps.catActiveSeconds > 0) {
      this.powerUps.catActiveSeconds = Math.max(0, this.powerUps.catActiveSeconds - dt);
      this.catBobPhase += dt * 7;
      const targetCatX = this.gateX - 54 + Math.sin(this.catBobPhase * 0.5) * 28;
      const targetCatY = this.railY - 40 + Math.abs(Math.sin(this.catBobPhase)) * -8;
      this.catSprite.x = Phaser.Math.Linear(this.catSprite.x, targetCatX, Math.min(1, dt * 6));
      this.catSprite.y = Phaser.Math.Linear(this.catSprite.y, targetCatY, Math.min(1, dt * 6));

      this.catRouteCooldown -= dt;
      if (this.catRouteCooldown <= 0) {
        const active = this.getActiveBook();
        if (active && active.x >= this.gateX - 130) {
          this.selectGate(active.entry.genre, true);
          this.routeSpecificBook(active, active.entry.genre, true, 0);
          this.catRouteCooldown = 1.15;
        }
      }

      if (this.powerUps.catActiveSeconds <= 0) {
        this.catSprite.setVisible(false);
        this.callbacks.onToast('Sorting Cat took a well-earned nap!', 'info', 1600);
        this.emitHud();
      }
    }
  }

  private drawBeltTicks(): void {
    const g = this.beltTickGraphics;
    g.clear();
    g.lineStyle(2, 0x3b634a, 0.55);
    const left = this.railLeftX + 12;
    const right = this.railRightX - 12;
    for (let x = left + this.beltOffset; x < right; x += 28) {
      g.lineBetween(x, this.railY - 14, x, this.railY + 14);
    }
  }

  private spawnGoldSparks(x: number, y: number, count: number): void {
    const emitter = this.add.particles(x, y, 'gold_spark', {
      speed: { min: 40, max: 135 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.7, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: 480,
      quantity: count,
      emitting: false,
    });
    emitter.setDepth(30);
    emitter.explode(count);
    this.time.delayedCall(550, () => emitter.destroy());
  }

  private spawnFloatingText(x: number, y: number, label: string, color: string): void {
    const txt = this.add
      .text(x, y, label, {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color,
        stroke: '#241208',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(32);

    this.tweens.add({
      targets: txt,
      y: y - 34,
      alpha: 0,
      duration: 850,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private pollGamepad(dt: number): void {
    if (!navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const pad = pads?.[0];
    if (!pad) return;

    this.gamepadDirCooldown = Math.max(0, this.gamepadDirCooldown - dt);

    const buttons = pad.buttons.map((b) => b.pressed);
    const justPressed = (idx: number) => Boolean(buttons[idx] && !this.lastGamepadButtons[idx]);

    if (this.screen === 'title' && (justPressed(0) || justPressed(9))) {
      this.startNewShift();
    } else if (this.screen === 'playing') {
      const idx = GENRES.findIndex((g) => g.id === this.selectedGenre);
      const axX = pad.axes[0] ?? 0;
      const axY = pad.axes[1] ?? 0;
      if (this.gamepadDirCooldown <= 0) {
        let nextIdx = idx;
        if (axX > 0.55 || justPressed(15)) nextIdx = (idx + 1) % GENRES.length;
        else if (axX < -0.55 || justPressed(14)) nextIdx = (idx - 1 + GENRES.length) % GENRES.length;
        else if (axY > 0.55 || justPressed(13)) nextIdx = (idx + 3) % GENRES.length;
        else if (axY < -0.55 || justPressed(12)) nextIdx = (idx + 3) % GENRES.length;

        if (nextIdx !== idx) {
          this.selectGate(GENRES[nextIdx].id, false);
          this.gamepadDirCooldown = 0.22;
        }
      }

      if (justPressed(0)) this.routeActiveBookTo(this.selectedGenre);
      if (justPressed(2)) this.triggerPowerUp('cat');
      if (justPressed(3)) this.triggerPowerUp('magnify');
      if (justPressed(1)) this.triggerPowerUp('magnet');
    }

    this.lastGamepadButtons = buttons;
  }

  // ==================== STATE SNAPSHOT ====================

  public getHudSnapshot(): HudSnapshot {
    const active = this.getActiveBook();
    const activeInspection: ActiveBookInspection | null = active
      ? {
          instanceId: active.instanceId,
          entry: active.entry,
          foundClueIds: [...active.foundClueIds],
          hitRedHerringIds: [...active.hitRedHerringIds],
          magnified: active.magnified,
        }
      : null;

    return {
      screen: this.screen,
      score: this.score,
      bestScore: this.bestScore,
      streak: this.streak,
      multiplier: this.getMultiplier(),
      bestStreak: this.bestStreak,
      wave: this.wave,
      lives: this.lives,
      maxLives: this.maxLives,
      shelvedCount: this.shelvedCount,
      mistakesCount: this.mistakesCount,
      queueCount: this.railBooks.length,
      overflowRatio: Phaser.Math.Clamp(this.overflowSeconds / this.maxOverflowSeconds, 0, 1),
      pauseLockSeconds: this.pauseLockSeconds,
      selectedGenre: this.selectedGenre,
      powerUps: { ...this.powerUps },
      activeBook: activeInspection,
    };
  }

  public getGatePosition(): { x: number; y: number } {
    return { x: Math.round(this.gateX), y: Math.round(this.railY) };
  }

  private emitHud(): void {
    this.callbacks?.onHudUpdate(this.getHudSnapshot());
  }
}

export { BOOK_LIBRARY };
