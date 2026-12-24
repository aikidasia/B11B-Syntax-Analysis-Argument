import Phaser from 'phaser';
import { DESK_CONFIGS, DESK_ORDER } from '../data/editorialContent';
import type { GameStore } from '../state/gameStore';
import type { SoundManager } from '../audio/soundManager';
import type { DeskId, NewsroomState } from '../types';

interface DeskNode {
  id: DeskId;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Arc;
  badgeBg: Phaser.GameObjects.Graphics;
  badgeTitle: Phaser.GameObjects.Text;
  badgeStatus: Phaser.GameObjects.Text;
  seal: Phaser.GameObjects.Container;
  baseScale: number;
  hovered: boolean;
}

interface DustMote {
  gfx: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  baseAlpha: number;
  phase: number;
}

export class NewsroomScene extends Phaser.Scene {
  private store!: GameStore;
  private sfx!: SoundManager;
  private bg!: Phaser.GameObjects.Image;
  private vignette!: Phaser.GameObjects.Graphics;
  private tableContainer!: Phaser.GameObjects.Container;
  private tableGlow!: Phaser.GameObjects.Arc;
  private tableSprite!: Phaser.GameObjects.Image;
  private tableStatusText!: Phaser.GameObjects.Text;
  private tableSlotCards: Record<DeskId, Phaser.GameObjects.Container> = {} as Record<
    DeskId,
    Phaser.GameObjects.Container
  >;
  private deskNodes: Record<DeskId, DeskNode> = {} as Record<DeskId, DeskNode>;
  private dustMotes: DustMote[] = [];
  private elapsed = 0;
  private storeListener?: (state: NewsroomState) => void;
  private approvedListener?: (deskId: DeskId) => void;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'NewsroomScene' });
  }

  public setDependencies(store: GameStore, sfx: SoundManager): void {
    this.store = store;
    this.sfx = sfx;
  }

  preload(): void {
    this.load.image('newsroom_floor', 'assets/backgrounds/newsroom_floor.png');
    this.load.image('desk_literary', 'assets/sprites/desk_literary.png');
    this.load.image('desk_oped', 'assets/sprites/desk_oped.png');
    this.load.image('desk_syntax', 'assets/sprites/desk_syntax.png');
    this.load.image('desk_citations', 'assets/sprites/desk_citations.png');
    this.load.image('layout_table', 'assets/sprites/layout_table.png');
  }

  create(): void {
    this.elapsed = 0;
    this.dustMotes = [];
    this.deskNodes = {} as Record<DeskId, DeskNode>;
    this.tableSlotCards = {} as Record<DeskId, Phaser.GameObjects.Container>;

    // Background floor
    this.bg = this.add.image(0, 0, 'newsroom_floor').setOrigin(0.5, 0.5).setDepth(0);

    // Subtle warm architectural vignette
    this.vignette = this.add.graphics().setDepth(1);

    // Central Live Print Preview Table
    this.createLayoutTable();

    // Four Glowing Editorial Workstations
    for (const id of DESK_ORDER) {
      this.createDeskNode(id);
    }

    // Floating sunlit newsroom dust motes
    for (let i = 0; i < 22; i++) {
      const arc = this.add
        .circle(
          Phaser.Math.Between(40, Math.max(120, this.scale.width - 40)),
          Phaser.Math.Between(60, Math.max(140, this.scale.height - 60)),
          Phaser.Math.FloatBetween(1.4, 3.2),
          0xfff6dd,
          0.35
        )
        .setDepth(25);
      this.dustMotes.push({
        gfx: arc,
        vx: Phaser.Math.FloatBetween(-8, 12),
        vy: Phaser.Math.FloatBetween(-10, -3),
        baseAlpha: Phaser.Math.FloatBetween(0.18, 0.48),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }

    // Initial responsive layout
    this.layoutWorld(this.scale.width, this.scale.height);

    // Sync with current store state
    if (this.store) {
      this.syncFromState(this.store.state);
      this.storeListener = (state) => this.syncFromState(state);
      this.approvedListener = (deskId) => this.celebrateDeskApproval(deskId);
      this.store.on('change', this.storeListener);
      this.store.on('deskApproved', this.approvedListener);
    }

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutWorld(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      if (this.store && this.storeListener) {
        this.store.off('change', this.storeListener);
      }
      if (this.store && this.approvedListener) {
        this.store.off('deskApproved', this.approvedListener);
      }
    });
  }

  private createLayoutTable(): void {
    this.tableContainer = this.add.container(0, 0).setDepth(10);

    this.tableGlow = this.add.circle(0, 68, 175, 0xf59e0b, 0.14);
    this.tableSprite = this.add
      .image(0, 0, 'layout_table')
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true });

    this.tableContainer.add([this.tableGlow, this.tableSprite]);

    // 4 miniature live proof cards on top of the light-table spread
    const slotOffsets: Record<DeskId, { x: number; y: number }> = {
      literary: { x: -56, y: 12 },
      oped: { x: -56, y: 54 },
      syntax: { x: 52, y: 12 },
      citations: { x: 52, y: 54 },
    };

    for (const id of DESK_ORDER) {
      const cfg = DESK_CONFIGS[id];
      const pos = slotOffsets[id];
      const card = this.add.container(pos.x, pos.y);

      const rect = this.add.graphics();
      rect.fillStyle(0xfffdf8, 0.96);
      rect.lineStyle(2.5, cfg.accentInt, 1);
      rect.fillRoundedRect(-44, -17, 88, 34, 4);
      rect.strokeRoundedRect(-44, -17, 88, 34, 4);
      // Tiny headline bar
      rect.fillStyle(cfg.accentInt, 0.9);
      rect.fillRect(-38, -12, 46, 5);
      // Tiny copy lines
      rect.fillStyle(0x78716c, 0.55);
      rect.fillRect(-38, -2, 74, 3);
      rect.fillRect(-38, 4, 62, 3);
      rect.fillRect(-38, 10, 50, 3);

      const label = this.add
        .text(26, -10, cfg.shortLabel, {
          fontFamily: 'monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: cfg.accentHex,
        })
        .setOrigin(0.5, 0.5);

      card.add([rect, label]);
      card.setVisible(false);
      this.tableContainer.add(card);
      this.tableSlotCards[id] = card;
    }

    // Center table badge cleanly below table legs
    const plateBg = this.add.graphics();
    plateBg.fillStyle(0x1c1917, 0.94);
    plateBg.lineStyle(2, 0xd97706, 0.95);
    plateBg.fillRoundedRect(-158, 198, 316, 38, 6);
    plateBg.strokeRoundedRect(-158, 198, 316, 38, 6);

    this.tableStatusText = this.add
      .text(0, 217, 'LIVE PRINT PREVIEW · 0/4', {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#FAF6EE',
      })
      .setOrigin(0.5, 0.5);

    this.tableContainer.add([plateBg, this.tableStatusText]);

    this.tableSprite.on('pointerover', () => {
      if (this.store?.state.phase !== 'hub') return;
      this.tweens.add({
        targets: this.tableSprite,
        scaleX: 1.04,
        scaleY: 1.04,
        duration: 140,
        ease: 'Quad.easeOut',
      });
    });

    this.tableSprite.on('pointerout', () => {
      this.tweens.add({
        targets: this.tableSprite,
        scaleX: 1,
        scaleY: 1,
        duration: 140,
        ease: 'Quad.easeOut',
      });
    });

    this.tableSprite.on('pointerdown', () => {
      if (!this.store || this.store.state.phase !== 'hub') return;
      void this.sfx?.unlockAndStart();
      if (this.store.allDesksApproved()) {
        this.sfx?.play('page_flip');
        this.store.startDeadlineRush();
      } else {
        this.sfx?.play('click');
        this.tweens.add({
          targets: this.tableContainer,
          y: this.tableContainer.y - 6,
          duration: 100,
          yoyo: true,
        });
      }
    });
  }

  private createDeskNode(id: DeskId): void {
    const cfg = DESK_CONFIGS[id];
    const container = this.add.container(0, 0).setDepth(12);

    const glow = this.add.circle(0, 74, 146, cfg.accentInt, 0.22);
    const sprite = this.add
      .image(0, 0, cfg.spriteKey)
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true });

    // Diegetic nameplate cleanly below desk legs
    const badgeBg = this.add.graphics();
    this.drawBadgeBg(badgeBg, cfg.accentInt, false);

    const badgeTitle = this.add
      .text(0, 210, cfg.name.toUpperCase(), {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#1C1917',
      })
      .setOrigin(0.5, 0.5);

    const badgeStatus = this.add
      .text(0, 231, cfg.roleSubtitle, {
        fontFamily: '-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
        fontSize: '11px',
        fontStyle: '600',
        color: '#57534E',
      })
      .setOrigin(0.5, 0.5);

    // Approved stamp seal on corner of desk
    const seal = this.add.container(84, -18).setVisible(false);
    const sealBg = this.add.graphics();
    sealBg.fillStyle(0xdcfce7, 0.96);
    sealBg.lineStyle(3, 0x15803d, 1);
    sealBg.fillRoundedRect(-54, -16, 108, 32, 5);
    sealBg.strokeRoundedRect(-54, -16, 108, 32, 5);
    const sealTxt = this.add
      .text(0, 0, 'APPROVED ✓', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#15803D',
      })
      .setOrigin(0.5, 0.5);
    seal.add([sealBg, sealTxt]);
    seal.setAngle(-8);

    container.add([glow, sprite, badgeBg, badgeTitle, badgeStatus, seal]);

    const node: DeskNode = {
      id,
      container,
      sprite,
      glow,
      badgeBg,
      badgeTitle,
      badgeStatus,
      seal,
      baseScale: 1,
      hovered: false,
    };
    this.deskNodes[id] = node;

    sprite.on('pointerover', () => {
      if (this.store?.state.phase !== 'hub') return;
      node.hovered = true;
      this.tweens.add({
        targets: sprite,
        scaleX: 1.06,
        scaleY: 1.06,
        y: -6,
        duration: 150,
        ease: 'Quad.easeOut',
      });
    });

    sprite.on('pointerout', () => {
      node.hovered = false;
      this.tweens.add({
        targets: sprite,
        scaleX: 1,
        scaleY: 1,
        y: 0,
        duration: 150,
        ease: 'Quad.easeOut',
      });
    });

    sprite.on('pointerdown', () => {
      if (!this.store || this.store.state.phase !== 'hub') return;
      void this.sfx?.unlockAndStart();
      this.sfx?.play('click');
      this.store.openDesk(id);
    });
  }

  private drawBadgeBg(g: Phaser.GameObjects.Graphics, accentInt: number, approved: boolean): void {
    g.clear();
    g.fillStyle(approved ? 0xf0fdf4 : 0xfaf6ee, 0.96);
    g.lineStyle(2, approved ? 0x15803d : 0x1c1917, 1);
    g.fillRoundedRect(-142, 194, 284, 50, 6);
    g.strokeRoundedRect(-142, 194, 284, 50, 6);
    g.fillStyle(approved ? 0x15803d : accentInt, 1);
    g.fillRect(-142, 194, 284, 5);
  }

  private layoutWorld(width: number, height: number): void {
    if (!this.bg || !this.tableContainer) return;

    // Cover-scale background
    const bgTex = this.textures.get('newsroom_floor').getSourceImage() as HTMLImageElement;
    const bgW = bgTex?.width || 2048;
    const bgH = bgTex?.height || 1024;
    const coverScale = Math.max(width / bgW, height / bgH);
    this.bg.setPosition(width / 2, height / 2).setScale(coverScale);

    // Vignette frame
    this.vignette.clear();
    this.vignette.fillStyle(0x1c1917, 0.16);
    this.vignette.fillRect(0, 0, width, height);

    // Compute comfortable scale for desks & center table based on viewport
    const safeTop = Math.max(66, height * 0.11);
    const safeBottom = Math.max(54, height * 0.09);
    const usableH = Math.max(220, height - safeTop - safeBottom);
    const centerY = safeTop + usableH * 0.45;
    const centerX = width * 0.5;

    const refScale = Math.min(width / 1280, usableH / 600);
    const deskScale = Phaser.Math.Clamp(refScale * 0.58, 0.32, 0.68);
    const tableScale = Phaser.Math.Clamp(refScale * 0.70, 0.38, 0.82);

    this.tableContainer.setPosition(centerX, centerY).setScale(tableScale);

    const dx = Math.min(width * 0.31, 410 * refScale + 65);
    const dy = Math.min(usableH * 0.27, 152 * refScale + 20);

    const positions: Record<DeskId, { x: number; y: number }> = {
      literary: { x: centerX - dx, y: centerY - dy },
      oped: { x: centerX + dx, y: centerY - dy },
      syntax: { x: centerX - dx, y: centerY + dy * 0.92 },
      citations: { x: centerX + dx, y: centerY + dy * 0.92 },
    };

    for (const id of DESK_ORDER) {
      const node = this.deskNodes[id];
      if (!node) continue;
      node.baseScale = deskScale;
      node.container.setPosition(positions[id].x, positions[id].y).setScale(deskScale);
    }
  }

  private syncFromState(state: NewsroomState): void {
    if (!this.tableStatusText) return;

    const count = state.approvedDesks.length;
    if (count >= DESK_ORDER.length) {
      this.tableStatusText.setText('★ READY · CLICK TO PUBLISH ★');
      this.tableStatusText.setColor('#FDE68A');
      this.tableGlow.setFillStyle(0xf59e0b, 0.36);
    } else {
      this.tableStatusText.setText(`LIVE PRINT PREVIEW · ${count}/4 APPROVED`);
      this.tableStatusText.setColor('#FAF6EE');
      this.tableGlow.setFillStyle(0xf59e0b, 0.14);
    }

    for (const id of DESK_ORDER) {
      const approved = state.approvedDesks.includes(id);
      const node = this.deskNodes[id];
      const cfg = DESK_CONFIGS[id];
      if (node) {
        node.seal.setVisible(approved);
        this.drawBadgeBg(node.badgeBg, cfg.accentInt, approved);
        const solved = state.deskProgress[id].solvedIds.length;
        const total = cfg.challenges.length;
        node.badgeStatus.setText(
          approved ? 'Approved for Print · Click to Review' : `${cfg.roleSubtitle} (${solved}/${total})`
        );
      }

      const card = this.tableSlotCards[id];
      if (card) {
        card.setVisible(approved);
      }
    }
  }

  private celebrateDeskApproval(deskId: DeskId): void {
    const card = this.tableSlotCards[deskId];
    if (card) {
      card.setVisible(true);
      card.setScale(0.2);
      card.setAlpha(0);
      this.tweens.add({
        targets: card,
        scaleX: 1,
        scaleY: 1,
        alpha: 1,
        duration: 420,
        ease: 'Back.easeOut',
      });
    }

    const node = this.deskNodes[deskId];
    if (node) {
      node.seal.setVisible(true);
      node.seal.setScale(2.0);
      this.tweens.add({
        targets: node.seal,
        scaleX: 1,
        scaleY: 1,
        duration: 340,
        ease: 'Back.easeOut',
      });
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    this.elapsed += dt;

    // Advance store timer during Deadline Rush
    this.store?.tick(dt);

    // Subtle pulsing workstation glow halos
    const readyToPublish = this.store?.allDesksApproved() ?? false;
    if (this.tableGlow) {
      const base = readyToPublish ? 0.34 : 0.14;
      const amp = readyToPublish ? 0.14 : 0.05;
      this.tableGlow.setAlpha(base + Math.sin(this.elapsed * (readyToPublish ? 4.2 : 1.8)) * amp);
      const s = 1 + Math.sin(this.elapsed * (readyToPublish ? 3.4 : 1.4)) * 0.04;
      this.tableGlow.setScale(s);
    }

    DESK_ORDER.forEach((id, idx) => {
      const node = this.deskNodes[id];
      if (!node) return;
      const approved = this.store?.state.approvedDesks.includes(id) ?? false;
      const pulse = Math.sin(this.elapsed * 2.1 + idx * 1.4);
      const baseAlpha = approved ? 0.12 : node.hovered ? 0.38 : 0.22;
      node.glow.setAlpha(baseAlpha + pulse * 0.06);
      node.glow.setScale(1 + pulse * 0.04);
    });

    // Ambient floating dust motes
    const w = this.scale.width;
    const h = this.scale.height;
    for (const m of this.dustMotes) {
      m.gfx.x += m.vx * dt;
      m.gfx.y += m.vy * dt;
      m.gfx.setAlpha(m.baseAlpha + Math.sin(this.elapsed * 1.8 + m.phase) * 0.14);
      if (m.gfx.y < -10) m.gfx.y = h + 10;
      if (m.gfx.x < -10) m.gfx.x = w + 10;
      if (m.gfx.x > w + 10) m.gfx.x = -10;
    }
  }
}
