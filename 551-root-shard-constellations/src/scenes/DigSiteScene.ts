import Phaser from 'phaser';
import { audio } from '../audio';
import { DIG_SITES, synthesizeBogusWord } from '../data/rootsData';
import { gameBus } from '../events';
import type {
  DigSiteConfig,
  GameScreen,
  GameStateSnapshot,
  MorphemeKind,
  MorphemeShardConfig,
  SaveData,
  ToolMode,
} from '../types';

interface ShardEntity {
  config: MorphemeShardConfig;
  container: Phaser.GameObjects.Container;
  tabletImg: Phaser.GameObjects.Image;
  crustImg: Phaser.GameObjects.Image;
  haloGraphics: Phaser.GameObjects.Graphics;
  kindBadgeBg: Phaser.GameObjects.Graphics;
  kindBadgeText: Phaser.GameObjects.Text;
  labelText: Phaser.GameObjects.Text;
  meaningText: Phaser.GameObjects.Text;
  encrusted: boolean;
  meaningRevealed: boolean;
  compassHighlighted: boolean;
  slottedIn: MorphemeKind | null;
  homeX: number;
  homeY: number;
  isDragging: boolean;
  dragStartX: number;
  dragStartY: number;
}

interface StarNodeVisual {
  wordIndex: number;
  container: Phaser.GameObjects.Container;
  ring: Phaser.GameObjects.Graphics;
  glow: Phaser.GameObjects.Image;
  labelBg: Phaser.GameObjects.Graphics;
  labelText: Phaser.GameObjects.Text;
  x: number;
  y: number;
}

interface DustMote {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  phase: number;
  baseAlpha: number;
}

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  siteIndex: 0,
  score: 0,
  lives: 3,
  completedSites: [],
  decodedHeadlines: [],
  foundWordsBySite: {},
};

export class DigSiteScene extends Phaser.Scene {
  // Persistent progression state
  private screen: GameScreen = 'title';
  private siteIndex = 0;
  private score = 0;
  private highScore = 0;
  private lives = 3;
  private stability = 3;
  private toolMode: ToolMode = 'slot';

  private completedSites = new Set<string>();
  private decodedHeadlines = new Set<string>();
  private foundWordsBySite: Record<string, string[]> = {};
  private bonusFoundInSite = new Set<string>();

  // Display objects
  private bgImage!: Phaser.GameObjects.Image;
  private dustMotes: DustMote[] = [];
  private constellationLines!: Phaser.GameObjects.Graphics;
  private rootStarContainer!: Phaser.GameObjects.Container;
  private rootStarRing!: Phaser.GameObjects.Graphics;
  private rootStarGlow!: Phaser.GameObjects.Image;
  private rootStarTitle!: Phaser.GameObjects.Text;
  private rootStarMeaning!: Phaser.GameObjects.Text;
  private starNodes: StarNodeVisual[] = [];

  private anvilContainer!: Phaser.GameObjects.Container;
  private anvilImg!: Phaser.GameObjects.Image;
  private slotBoxesGraphics!: Phaser.GameObjects.Graphics;
  private slotLabels: Record<MorphemeKind, Phaser.GameObjects.Text> = {} as Record<MorphemeKind, Phaser.GameObjects.Text>;
  private previewPlateBg!: Phaser.GameObjects.Graphics;
  private previewText!: Phaser.GameObjects.Text;
  private stabilityGraphics!: Phaser.GameObjects.Graphics;
  private stabilityLabel!: Phaser.GameObjects.Text;

  private shards: ShardEntity[] = [];
  private slotted: Record<MorphemeKind, ShardEntity | null> = {
    prefix: null,
    root: null,
    suffix: null,
  };

  // Layout metrics
  private viewW = 1280;
  private viewH = 720;
  private anvilX = 640;
  private anvilY = 390;
  private slotPositions: Record<MorphemeKind, { x: number; y: number }> = {
    prefix: { x: 520, y: 375 },
    root: { x: 640, y: 375 },
    suffix: { x: 760, y: 375 },
  };
  private tileW = 126;
  private tileH = 74;
  private rootStarX = 640;
  private rootStarY = 230;
  private elapsedSec = 0;
  private paused = false;
  private isForgingAnim = false;
  private isCreated = false;
  private lastGamepadButtons: boolean[] = [];

  constructor() {
    super('DigSiteScene');
  }

  preload(): void {
    this.load.image('dig_workbench', 'assets/backgrounds/dig_workbench.png');
    this.load.image('translation_anvil', 'assets/sprites/translation_anvil.png');
    this.load.image('stone_tablet', 'assets/sprites/stone_tablet.png');
    this.load.image('stone_crust', 'assets/sprites/stone_crust.png');
    this.load.image('tool_chisel', 'assets/sprites/tool_chisel.png');
    this.load.image('tool_compass', 'assets/sprites/tool_compass.png');
  }

  create(): void {
    this.elapsedSec = 0;
    this.paused = false;
    this.isForgingAnim = false;
    this.dustMotes = [];
    this.starNodes = [];
    this.shards = [];
    this.slotted = { prefix: null, root: null, suffix: null };

    this.ensureParticleTextures();

    this.viewW = this.scale.width || 1280;
    this.viewH = this.scale.height || 720;

    // 1. Background
    this.bgImage = this.add.image(this.viewW / 2, this.viewH / 2, 'dig_workbench').setDepth(0);

    // 2. Ambient dust motes
    for (let i = 0; i < 24; i++) {
      const sprite = this.add
        .image(
          Phaser.Math.Between(20, this.viewW - 20),
          Phaser.Math.Between(20, this.viewH - 20),
          'soft_glow',
        )
        .setDepth(2)
        .setTint(i % 3 === 0 ? 0xffebb0 : 0xe4b85e)
        .setScale(Phaser.Math.FloatBetween(0.14, 0.34));
      const baseAlpha = Phaser.Math.FloatBetween(0.18, 0.52);
      sprite.setAlpha(baseAlpha);
      this.dustMotes.push({
        sprite,
        vx: Phaser.Math.FloatBetween(-7, 7),
        vy: Phaser.Math.FloatBetween(-10, -3),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
        baseAlpha,
      });
    }

    // 3. Constellation layer
    this.constellationLines = this.add.graphics().setDepth(4);
    this.buildRootStar();

    // 4. Translation Anvil layer
    this.buildAnvil();

    // 5. Load initial dig site
    this.loadDigSite(this.siteIndex, false);

    // 6. Responsive resize listener
    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.isCreated = false;
      this.scale.off('resize', this.handleResize, this);
    });

    // 7. Keyboard shortcuts
    this.input.keyboard?.on('keydown-ONE', () => this.selectTool('slot'));
    this.input.keyboard?.on('keydown-TWO', () => this.selectTool('chisel'));
    this.input.keyboard?.on('keydown-THREE', () => this.triggerCompassTool());
    this.input.keyboard?.on('keydown-ENTER', () => {
      if (this.screen === 'playing') this.forgeCurrentAnvil();
    });
    this.input.keyboard?.on('keydown-BACKSPACE', () => {
      if (this.screen === 'playing') this.clearAnvil();
    });

    this.isCreated = true;
    this.layout(this.viewW, this.viewH);
    this.emitState();
    gameBus.emit('scene:ready');
  }

  private ensureParticleTextures(): void {
    if (!this.textures.exists('soft_glow')) {
      const canvas = this.textures.createCanvas('soft_glow', 32, 32);
      if (canvas) {
        const ctx = canvas.getContext();
        const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 16);
        grad.addColorStop(0, 'rgba(255, 248, 215, 1)');
        grad.addColorStop(0.45, 'rgba(242, 203, 108, 0.55)');
        grad.addColorStop(1, 'rgba(242, 203, 108, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 32, 32);
        canvas.refresh();
      }
    }
    if (!this.textures.exists('stone_chip')) {
      const canvas = this.textures.createCanvas('stone_chip', 12, 12);
      if (canvas) {
        const ctx = canvas.getContext();
        ctx.fillStyle = '#d7ad76';
        ctx.beginPath();
        ctx.moveTo(2, 1);
        ctx.lineTo(10, 3);
        ctx.lineTo(11, 9);
        ctx.lineTo(4, 11);
        ctx.lineTo(1, 6);
        ctx.closePath();
        ctx.fill();
        canvas.refresh();
      }
    }
  }

  private buildRootStar(): void {
    this.rootStarContainer = this.add.container(0, 0).setDepth(6);
    this.rootStarGlow = this.add
      .image(0, 0, 'soft_glow')
      .setScale(2.7)
      .setAlpha(0.7)
      .setTint(0xf6cf74);
    this.rootStarRing = this.add.graphics();
    this.rootStarTitle = this.add
      .text(0, -8, 'CHRON', {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#fff5d6',
      })
      .setOrigin(0.5);
    this.rootStarMeaning = this.add
      .text(0, 12, '"time"', {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '13px',
        color: '#f2cb6c',
      })
      .setOrigin(0.5);

    this.rootStarContainer.add([
      this.rootStarGlow,
      this.rootStarRing,
      this.rootStarTitle,
      this.rootStarMeaning,
    ]);
  }

  private buildAnvil(): void {
    this.anvilContainer = this.add.container(0, 0).setDepth(8);
    this.anvilImg = this.add.image(0, 10, 'translation_anvil');
    this.slotBoxesGraphics = this.add.graphics();

    const kinds: MorphemeKind[] = ['prefix', 'root', 'suffix'];
    const labels: Record<MorphemeKind, string> = {
      prefix: 'PREFIX',
      root: 'ROOT',
      suffix: 'SUFFIX',
    };

    this.anvilContainer.add([this.anvilImg, this.slotBoxesGraphics]);

    for (const kind of kinds) {
      const txt = this.add
        .text(0, 0, labels[kind], {
          fontFamily: 'Spectral, Georgia, serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#d8bc88',
        })
        .setOrigin(0.5);
      this.slotLabels[kind] = txt;
      this.anvilContainer.add(txt);
    }

    this.previewPlateBg = this.add.graphics();
    this.previewText = this.add
      .text(0, 0, 'Slot shards onto the Translation Anvil', {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fff2cc',
      })
      .setOrigin(0.5);

    this.stabilityGraphics = this.add.graphics();
    this.stabilityLabel = this.add
      .text(0, 0, 'Stability', {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#cbb48b',
      })
      .setOrigin(0.5);

    this.anvilContainer.add([
      this.previewPlateBg,
      this.previewText,
      this.stabilityGraphics,
      this.stabilityLabel,
    ]);
  }

  // ---------- PUBLIC API FOR UI / MAIN ----------

  public hydrateSave(save: SaveData, highScore: number): void {
    this.highScore = Number.isFinite(highScore) ? highScore : 0;
    this.siteIndex = Phaser.Math.Clamp(
      Number.isFinite(save.siteIndex) ? save.siteIndex : 0,
      0,
      DIG_SITES.length - 1,
    );
    this.score = Number.isFinite(save.score) ? save.score : 0;
    this.lives = Number.isFinite(save.lives) && save.lives > 0 ? save.lives : 3;
    this.completedSites = new Set(Array.isArray(save.completedSites) ? save.completedSites : []);
    this.decodedHeadlines = new Set(Array.isArray(save.decodedHeadlines) ? save.decodedHeadlines : []);
    this.foundWordsBySite = {};
    if (save.foundWordsBySite && typeof save.foundWordsBySite === 'object') {
      for (const [k, v] of Object.entries(save.foundWordsBySite)) {
        if (Array.isArray(v)) this.foundWordsBySite[k] = [...v];
      }
    }
    if (this.isCreated) {
      this.loadDigSite(this.siteIndex, false);
      this.emitState();
    }
  }

  public exportSave(): SaveData {
    return {
      schemaVersion: 1,
      siteIndex: this.siteIndex,
      score: this.score,
      lives: this.lives,
      completedSites: Array.from(this.completedSites),
      decodedHeadlines: Array.from(this.decodedHeadlines),
      foundWordsBySite: structuredClone(this.foundWordsBySite),
    };
  }

  public startNewExpedition(): void {
    audio.unlockAndStartBgm();
    audio.playSfx('click');
    this.siteIndex = 0;
    this.score = 0;
    this.lives = 3;
    this.stability = 3;
    this.completedSites.clear();
    this.decodedHeadlines.clear();
    this.foundWordsBySite = {};
    this.toolMode = 'slot';
    this.screen = 'playing';
    this.loadDigSite(0, true);
    this.emitState();
    gameBus.emit('toast:show', {
      message: 'Chip encrusted tablets with Etch Chisel, then slot shards on the Anvil!',
      tone: 'info',
      durationMs: 3600,
    });
  }

  public continueExpedition(): void {
    audio.unlockAndStartBgm();
    audio.playSfx('click');
    this.screen = 'playing';
    this.stability = 3;
    this.toolMode = 'slot';
    this.loadDigSite(this.siteIndex, false);
    this.emitState();
  }

  public openSite(index: number): void {
    if (index < 0 || index >= DIG_SITES.length) return;
    audio.playSfx('click');
    this.siteIndex = index;
    this.stability = 3;
    this.toolMode = 'slot';
    this.screen = 'playing';
    this.loadDigSite(index, false);
    this.emitState();
  }

  public selectTool(mode: ToolMode): void {
    if (this.screen !== 'playing') return;
    if (mode === 'compass') {
      this.triggerCompassTool();
      return;
    }
    audio.playSfx('click');
    this.toolMode = mode;
    this.emitState();
    if (mode === 'chisel') {
      gameBus.emit('toast:show', {
        message: 'Etch Chisel active — tap encrusted sandstone tablets to uncover them.',
        tone: 'info',
        durationMs: 2400,
      });
    }
  }

  public triggerCompassTool(): void {
    if (this.screen !== 'playing') return;
    this.toolMode = 'compass';
    audio.playSfx('compass');

    const site = this.getCurrentSite();
    const found = this.getFoundWords(site.id);
    const nextTarget = site.targetWords.find((t) => !found.includes(t.word));

    const targetTexts = new Set<string>();
    if (nextTarget) {
      if (nextTarget.prefix) targetTexts.add(nextTarget.prefix);
      targetTexts.add(nextTarget.root);
      if (nextTarget.suffix) targetTexts.add(nextTarget.suffix);
    }

    for (const shard of this.shards) {
      if (!shard.encrusted) {
        shard.meaningRevealed = true;
      }
      shard.compassHighlighted = targetTexts.has(shard.config.text);
      this.refreshShardVisual(shard);
    }

    // Golden radar ring expanding from anvil
    const ring = this.add.circle(this.anvilX, this.anvilY, 18, 0xf2cb6c, 0).setDepth(20);
    ring.setStrokeStyle(3, 0xffdf82, 0.9);
    this.tweens.add({
      targets: ring,
      scale: 9.5,
      alpha: 0,
      duration: 650,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });

    if (nextTarget) {
      const hintParts = [
        nextTarget.prefix ? 'Prefix' : null,
        'Root',
        nextTarget.suffix ? 'Suffix' : null,
      ]
        .filter(Boolean)
        .join(' + ');
      gameBus.emit('toast:show', {
        message: `Root Compass: Highlighted shards form a word (${hintParts}) — "${nextTarget.definition}"`,
        tone: 'info',
        durationMs: 4200,
      });
    } else {
      gameBus.emit('toast:show', {
        message: 'Root Compass: All meanings revealed!',
        tone: 'info',
        durationMs: 2200,
      });
    }

    // Automatically return to slot mode after revealing so player can slot right away
    this.time.delayedCall(200, () => {
      if (this.toolMode === 'compass') {
        this.toolMode = 'slot';
        this.emitState();
      }
    });
    this.emitState();
  }

  public clearAnvil(): void {
    if (this.screen !== 'playing' || this.isForgingAnim) return;
    let moved = false;
    (['prefix', 'root', 'suffix'] as MorphemeKind[]).forEach((kind) => {
      const shard = this.slotted[kind];
      if (shard) {
        this.returnShardToTray(shard, true);
        moved = true;
      }
    });
    if (moved) {
      audio.playSfx('unslot');
      this.updatePreviewText();
      this.emitState();
    }
  }

  public forgeCurrentAnvil(): void {
    if (this.screen !== 'playing' || this.isForgingAnim) return;
    const p = this.slotted.prefix?.config.text ?? null;
    const r = this.slotted.root?.config.text ?? null;
    const s = this.slotted.suffix?.config.text ?? null;

    if (!r || (!p && !s)) {
      gameBus.emit('toast:show', {
        message: 'Slot the Root plus at least one Prefix or Suffix to forge!',
        tone: 'info',
        durationMs: 2200,
      });
      return;
    }

    const site = this.getCurrentSite();
    const matchedTarget = site.targetWords.find(
      (t) => t.prefix === p && t.root === r && t.suffix === s,
    );

    if (matchedTarget) {
      const found = this.getFoundWords(site.id);
      if (found.includes(matchedTarget.word)) {
        audio.playSfx('click');
        gameBus.emit('toast:show', {
          message: `"${matchedTarget.word}" is already lit in this constellation! Try another combination.`,
          tone: 'info',
          durationMs: 2400,
        });
        return;
      }

      // Valid target word forged!
      found.push(matchedTarget.word);
      this.foundWordsBySite[site.id] = found;
      this.score += 150;
      this.highScore = Math.max(this.highScore, this.score);
      this.stability = Math.min(3, this.stability + 1);

      const starIdx = site.targetWords.indexOf(matchedTarget);
      this.playValidForgeCelebration(matchedTarget.word, matchedTarget.breakdown, starIdx);
      this.clearAnvilSilent();

      if (found.length >= site.targetWords.length) {
        this.completedSites.add(site.id);
        this.isForgingAnim = true;
        this.time.delayedCall(950, () => {
          audio.playSfx('constellation', 0);
          this.spawnGoldenBurst(this.rootStarX, this.rootStarY, 34);
          gameBus.emit('toast:show', {
            message: `${site.root.toUpperCase()} Constellation Complete! Decoding Expedition Headline…`,
            tone: 'success',
            durationMs: 2200,
          });
        });
        this.time.delayedCall(1850, () => {
          this.isForgingAnim = false;
          if (!this.decodedHeadlines.has(site.id)) {
            this.screen = 'headline';
            this.emitState();
            gameBus.emit('headline:open', site);
          } else {
            this.advanceToNextSiteOrVictory();
          }
        });
      }
      this.emitState();
      return;
    }

    // Check bonus valid words
    const matchedBonus = site.bonusWords.find(
      (b) => b.prefix === p && b.root === r && b.suffix === s,
    );
    if (matchedBonus) {
      audio.playSfx('bloom');
      this.spawnGoldenBurst(this.anvilX, this.anvilY - 12, 16);
      if (!this.bonusFoundInSite.has(matchedBonus.word)) {
        this.bonusFoundInSite.add(matchedBonus.word);
        this.score += 75;
        this.highScore = Math.max(this.highScore, this.score);
        gameBus.emit('toast:show', {
          message: `Bonus Discovery: "${matchedBonus.word}" (+75 pts) — ${matchedBonus.definition}`,
          tone: 'success',
          durationMs: 3600,
        });
      } else {
        gameBus.emit('toast:show', {
          message: `"${matchedBonus.word}" is a valid bonus word! Keep hunting the 3 constellation stars.`,
          tone: 'info',
          durationMs: 2600,
        });
      }
      this.clearAnvilSilent();
      this.emitState();
      return;
    }

    // Unstable Root Mixup -> Bogus word!
    this.handleUnstableMixup(p, r, s);
  }

  public resolveHeadlineResult(correct: boolean): void {
    const site = this.getCurrentSite();
    if (correct) {
      audio.playSfx('headline_ok', 0);
      if (!this.decodedHeadlines.has(site.id)) {
        this.decodedHeadlines.add(site.id);
        this.score += 250;
        this.highScore = Math.max(this.highScore, this.score);
      }
    } else {
      audio.playSfx('mixup', 0);
    }
    this.emitState();
  }

  public finishHeadlineModal(): void {
    audio.playSfx('click');
    this.advanceToNextSiteOrVictory();
  }

  private advanceToNextSiteOrVictory(): void {
    const nextIncomplete = DIG_SITES.findIndex(
      (s) => !this.completedSites.has(s.id) || !this.decodedHeadlines.has(s.id),
    );
    if (nextIncomplete === -1) {
      this.screen = 'victory';
      this.emitState();
      gameBus.emit('end:show', {
        victory: true,
        score: this.score,
        constellations: this.completedSites.size,
        headlines: this.decodedHeadlines.size,
      });
      return;
    }
    this.siteIndex = nextIncomplete;
    this.stability = 3;
    this.screen = 'playing';
    this.loadDigSite(this.siteIndex, false);
    this.emitState();
    const site = this.getCurrentSite();
    gameBus.emit('toast:show', {
      message: `Arrived at ${site.siteName} — Root "${site.root.toUpperCase()}" (${site.meaning})`,
      tone: 'info',
      durationMs: 3000,
    });
  }

  // ---------- DIG SITE BUILDING ----------

  private loadDigSite(index: number, resetProgressForSite: boolean): void {
    this.siteIndex = index;
    const site = this.getCurrentSite();
    this.bonusFoundInSite.clear();
    if (resetProgressForSite) {
      this.foundWordsBySite[site.id] = [];
    }

    // Destroy old star nodes
    for (const node of this.starNodes) {
      node.container.destroy();
    }
    this.starNodes = [];

    // Destroy old shards
    for (const s of this.shards) {
      s.container.destroy();
    }
    this.shards = [];
    this.slotted = { prefix: null, root: null, suffix: null };

    // Update central root star
    this.rootStarTitle.setText(site.root.toUpperCase());
    this.rootStarMeaning.setText(`"${site.meaning}"`);
    this.rootStarGlow.setTint(site.accentColor);

    // Build 3 constellation word nodes
    site.targetWords.forEach((tw, idx) => {
      const container = this.add.container(0, 0).setDepth(6);
      const glow = this.add.image(0, 0, 'soft_glow').setScale(1.8).setTint(0xf6d57a);
      const ring = this.add.graphics();
      const labelBg = this.add.graphics();
      const labelText = this.add
        .text(0, 22, '???', {
          fontFamily: 'Spectral, Georgia, serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#d8c59e',
        })
        .setOrigin(0.5);

      container.add([glow, ring, labelBg, labelText]);
      this.starNodes.push({
        wordIndex: idx,
        container,
        ring,
        glow,
        labelBg,
        labelText,
        x: 0,
        y: 0,
      });
    });

    // Build stone shards
    const siteCompleted = this.completedSites.has(site.id);
    site.shards.forEach((cfg) => {
      const entity = this.createShardEntity(cfg, siteCompleted ? false : Boolean(cfg.encrusted));
      this.shards.push(entity);
    });

    this.layout(this.viewW, this.viewH);
    this.redrawConstellation();
    this.redrawStabilityCrystals();
    this.updatePreviewText();
  }

  private createShardEntity(config: MorphemeShardConfig, encrusted: boolean): ShardEntity {
    const container = this.add.container(0, 0).setDepth(12);
    const haloGraphics = this.add.graphics();
    const tabletImg = this.add.image(0, 0, 'stone_tablet');
    const kindBadgeBg = this.add.graphics();
    const kindChar = config.kind === 'prefix' ? 'P' : config.kind === 'root' ? 'R' : 'S';
    const kindBadgeText = this.add
      .text(0, 0, kindChar, {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fff6de',
      })
      .setOrigin(0.5);

    const labelText = this.add
      .text(0, -4, config.text, {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#23160a',
      })
      .setOrigin(0.5);

    const meaningText = this.add
      .text(0, 16, config.meaning, {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '10px',
        color: '#5a3d1e',
      })
      .setOrigin(0.5)
      .setVisible(false);

    const crustImg = this.add.image(0, 0, 'stone_crust').setVisible(encrusted);

    container.add([
      haloGraphics,
      tabletImg,
      kindBadgeBg,
      kindBadgeText,
      labelText,
      meaningText,
      crustImg,
    ]);

    const entity: ShardEntity = {
      config,
      container,
      tabletImg,
      crustImg,
      haloGraphics,
      kindBadgeBg,
      kindBadgeText,
      labelText,
      meaningText,
      encrusted,
      meaningRevealed: config.kind === 'root',
      compassHighlighted: false,
      slottedIn: null,
      homeX: 0,
      homeY: 0,
      isDragging: false,
      dragStartX: 0,
      dragStartY: 0,
    };

    container.setSize(this.tileW, this.tileH);
    container.setInteractive({ useHandCursor: true, draggable: true });

    container.on('pointerover', () => {
      if (this.screen !== 'playing' || entity.isDragging) return;
      this.tweens.add({
        targets: container,
        scale: 1.05,
        duration: 90,
        ease: 'Quad.easeOut',
      });
    });

    container.on('pointerout', () => {
      if (entity.isDragging) return;
      this.tweens.add({
        targets: container,
        scale: 1,
        duration: 90,
        ease: 'Quad.easeOut',
      });
    });

    container.on('dragstart', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.isForgingAnim) return;
      entity.dragStartX = pointer.x;
      entity.dragStartY = pointer.y;
      entity.isDragging = false;
    });

    container.on('drag', (pointer: Phaser.Input.Pointer, dragX: number, dragY: number) => {
      if (this.screen !== 'playing' || this.isForgingAnim || entity.encrusted || this.toolMode === 'chisel') return;
      const dist = Phaser.Math.Distance.Between(entity.dragStartX, entity.dragStartY, pointer.x, pointer.y);
      if (dist > 10) {
        entity.isDragging = true;
        container.setDepth(24);
        container.setPosition(dragX, dragY);
      }
    });

    container.on('dragend', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.isForgingAnim) return;
      if (entity.isDragging) {
        entity.isDragging = false;
        container.setDepth(12);
        const distToAnvil = Phaser.Math.Distance.Between(pointer.x, pointer.y, this.anvilX, this.anvilY);
        if (distToAnvil < Math.max(this.tileW * 1.9, 175)) {
          this.slotShard(entity);
        } else if (entity.slottedIn) {
          this.returnShardToTray(entity, true);
          audio.playSfx('unslot');
          this.updatePreviewText();
          this.emitState();
        } else {
          this.returnShardToTray(entity, true);
        }
        return;
      }
      // Treat as tap/click
      this.handleShardClick(entity);
    });

    this.refreshShardVisual(entity);
    return entity;
  }

  private handleShardClick(entity: ShardEntity): void {
    audio.unlockAndStartBgm();

    if (entity.encrusted) {
      if (this.toolMode === 'chisel') {
        this.chipEncrustedShard(entity);
      } else {
        // Gentle feedback + pulse the Etch Chisel button so the tool feels purposeful
        audio.playSfx('click');
        this.tweens.add({
          targets: entity.container,
          x: entity.container.x + 5,
          duration: 45,
          yoyo: true,
          repeat: 2,
          onComplete: () => {
            entity.container.x = entity.homeX;
          },
        });
        gameBus.emit('tool:pulse', 'chisel');
        gameBus.emit('toast:show', {
          message: 'Tablet is encrusted in sandstone! Select Etch Chisel (2) to chip it clean.',
          tone: 'info',
          durationMs: 2600,
        });
      }
      return;
    }

    if (this.toolMode === 'chisel') {
      // Already clean — smoothly switch back to slot and slot it!
      this.toolMode = 'slot';
    }

    if (entity.slottedIn) {
      this.returnShardToTray(entity, true);
      audio.playSfx('unslot');
      this.updatePreviewText();
      this.emitState();
    } else {
      this.slotShard(entity);
    }
  }

  private chipEncrustedShard(entity: ShardEntity): void {
    entity.encrusted = false;
    audio.playSfx('chisel');
    this.score += 25;
    this.highScore = Math.max(this.highScore, this.score);

    // Burst sandstone chips
    const emitter = this.add
      .particles(entity.container.x, entity.container.y, 'stone_chip', {
        speed: { min: 70, max: 190 },
        angle: { min: 0, max: 360 },
        scale: { start: 1.0, end: 0.2 },
        alpha: { start: 1, end: 0 },
        lifespan: 420,
        gravityY: 260,
        quantity: 14,
        emitting: false,
      })
      .setDepth(26);
    emitter.explode(14);
    this.time.delayedCall(500, () => emitter.destroy());

    // Brief flash on tablet
    entity.tabletImg.setTint(0xfff1c4).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(90, () => {
      if (entity.tabletImg.active) {
        entity.tabletImg.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }
    });

    this.refreshShardVisual(entity);
    gameBus.emit('toast:show', {
      message: `Uncovered "${entity.config.text}" (+25 pts)!`,
      tone: 'success',
      durationMs: 1700,
    });

    // If no more encrusted shards remain, return smoothly to Slot mode
    const anyLeft = this.shards.some((s) => s.encrusted);
    if (!anyLeft) {
      this.toolMode = 'slot';
    }
    this.emitState();
  }

  private slotShard(entity: ShardEntity): void {
    const kind = entity.config.kind;
    const existing = this.slotted[kind];
    if (existing && existing !== entity) {
      this.returnShardToTray(existing, true);
    }

    this.slotted[kind] = entity;
    entity.slottedIn = kind;
    audio.playSfx('slot');

    const target = this.slotPositions[kind];
    entity.container.setDepth(15);
    this.tweens.add({
      targets: entity.container,
      x: target.x,
      y: target.y,
      scale: 0.94,
      duration: 180,
      ease: 'Back.easeOut',
    });

    this.updatePreviewText();
    this.emitState();
  }

  private returnShardToTray(entity: ShardEntity, animate: boolean): void {
    if (entity.slottedIn) {
      if (this.slotted[entity.slottedIn] === entity) {
        this.slotted[entity.slottedIn] = null;
      }
      entity.slottedIn = null;
    }
    entity.container.setDepth(12);
    if (animate) {
      this.tweens.add({
        targets: entity.container,
        x: entity.homeX,
        y: entity.homeY,
        scale: 1,
        duration: 180,
        ease: 'Quad.easeOut',
      });
    } else {
      entity.container.setPosition(entity.homeX, entity.homeY).setScale(1);
    }
  }

  private clearAnvilSilent(): void {
    (['prefix', 'root', 'suffix'] as MorphemeKind[]).forEach((kind) => {
      const shard = this.slotted[kind];
      if (shard) {
        this.returnShardToTray(shard, true);
      }
    });
    this.updatePreviewText();
  }

  // ---------- FORGE CELEBRATION & UNSTABLE MIXUPS ----------

  private playValidForgeCelebration(word: string, breakdown: string, starIndex: number): void {
    audio.playSfx('bloom');
    this.spawnGoldenBurst(this.anvilX, this.anvilY - 14, 24);

    const node = this.starNodes[starIndex];
    if (node) {
      // Golden shooting spark from anvil to the constellation star
      const orb = this.add
        .image(this.anvilX, this.anvilY - 12, 'soft_glow')
        .setDepth(25)
        .setScale(1.1)
        .setTint(0xffe58c);
      this.tweens.add({
        targets: orb,
        x: node.x,
        y: node.y,
        duration: 420,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          orb.destroy();
          this.redrawConstellation();
          this.spawnGoldenBurst(node.x, node.y, 26);
        },
      });
    } else {
      this.redrawConstellation();
    }

    // Clear compass highlight after finding a word so player can re-scan for next word
    for (const s of this.shards) {
      s.compassHighlighted = false;
      this.refreshShardVisual(s);
    }

    this.redrawStabilityCrystals();
    gameBus.emit('toast:show', {
      message: `Forged "${word.toUpperCase()}" (+150) • ${breakdown}`,
      tone: 'success',
      durationMs: 3600,
    });
  }

  private handleUnstableMixup(p: string | null, r: string | null, s: string | null): void {
    audio.playSfx('mixup');
    const bogus = synthesizeBogusWord(p, r, s);
    this.stability = Math.max(0, this.stability - 1);

    // Shake anvil
    this.tweens.add({
      targets: this.anvilContainer,
      x: this.anvilX + 9,
      duration: 45,
      yoyo: true,
      repeat: 4,
      onComplete: () => {
        this.anvilContainer.x = this.anvilX;
      },
    });

    // Red-amber sparks
    const emitter = this.add
      .particles(this.anvilX, this.anvilY - 12, 'soft_glow', {
        speed: { min: 60, max: 170 },
        angle: { min: 190, max: 350 },
        scale: { start: 0.7, end: 0 },
        tint: [0xff6b52, 0xffaa44, 0xd43b2c],
        lifespan: 480,
        quantity: 18,
        emitting: false,
      })
      .setDepth(26);
    emitter.explode(18);
    this.time.delayedCall(550, () => emitter.destroy());

    // Floating cracked bogus word
    const bogusTxt = this.add
      .text(this.anvilX, this.anvilY - 46, `⚡ ${bogus}? ⚡`, {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ff9682',
        stroke: '#2c0c08',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(28);
    this.tweens.add({
      targets: bogusTxt,
      y: this.anvilY - 88,
      alpha: 0,
      duration: 1050,
      ease: 'Cubic.easeOut',
      onComplete: () => bogusTxt.destroy(),
    });

    if (this.stability <= 0) {
      // Collapse newest link & lose 1 Expedition Integrity
      const site = this.getCurrentSite();
      const found = this.getFoundWords(site.id);
      let collapsedMsg = '';
      if (found.length > 0 && !this.completedSites.has(site.id)) {
        const lostWord = found.pop();
        this.foundWordsBySite[site.id] = found;
        collapsedMsg = ` Constellation link "${lostWord}" collapsed!`;
        this.redrawConstellation();
      }
      this.lives = Math.max(0, this.lives - 1);
      this.stability = 3;
      this.clearAnvilSilent();
      this.redrawStabilityCrystals();

      if (this.lives <= 0) {
        this.screen = 'gameover';
        this.emitState();
        gameBus.emit('end:show', {
          victory: false,
          score: this.score,
          constellations: this.completedSites.size,
          headlines: this.decodedHeadlines.size,
        });
        return;
      }

      gameBus.emit('toast:show', {
        message: `Unstable Mixup "${bogus}"!${collapsedMsg} Integrity lost — use Root Compass (3) for clues!`,
        tone: 'danger',
        durationMs: 3800,
      });
    } else {
      this.redrawStabilityCrystals();
      gameBus.emit('toast:show', {
        message: `Unstable Mixup: "${bogus}" is not a real word! Stability ${this.stability}/3.`,
        tone: 'danger',
        durationMs: 2800,
      });
    }

    this.emitState();
  }

  private spawnGoldenBurst(x: number, y: number, count: number): void {
    const emitter = this.add
      .particles(x, y, 'soft_glow', {
        speed: { min: 40, max: 180 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.9, end: 0 },
        tint: [0xfff5c2, 0xf6cf6b, 0xdca13b],
        lifespan: { min: 450, max: 850 },
        quantity: count,
        emitting: false,
      })
      .setDepth(26);
    emitter.explode(count);
    this.time.delayedCall(950, () => emitter.destroy());
  }

  // ---------- DRAWING & LAYOUT ----------

  private handleResize(gameSize: Phaser.Structs.Size): void {
    if (!this.scene || !this.scene.isActive()) return;
    this.layout(gameSize.width, gameSize.height);
  }

  private layout(width: number, height: number): void {
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(240, height);
    const compact = this.viewH < 480 || this.viewW < 860;

    // 1. Background cover
    const bgScale = Math.max(this.viewW / 2048, this.viewH / 1024);
    this.bgImage.setPosition(this.viewW / 2, this.viewH / 2).setScale(bgScale);

    const topSafe = compact ? 38 : 58;
    const bottomSafe = compact ? 58 : 66;

    // 2. Constellation dome region
    const domeTop = topSafe + (compact ? 6 : 18);
    const domeBottom = this.viewH * (compact ? 0.34 : 0.41);
    const domeH = Math.max(70, domeBottom - domeTop);

    this.rootStarX = this.viewW * 0.5;
    this.rootStarY = domeBottom - (compact ? 14 : domeH * 0.16);
    this.rootStarContainer.setPosition(this.rootStarX, this.rootStarY);
    this.rootStarTitle.setFontSize(compact ? '13px' : '19px');
    this.rootStarMeaning.setFontSize(compact ? '10px' : '13px');
    this.rootStarTitle.setY(compact ? -5 : -8);
    this.rootStarMeaning.setY(compact ? 8 : 11);

    const site = this.getCurrentSite();
    this.starNodes.forEach((node, idx) => {
      const tw = site.targetWords[idx];
      if (!tw) return;
      node.x = this.viewW * tw.starX;
      // Keep top star comfortably below toast banner zone
      const ny = compact ? (idx === 1 ? 0.24 : 0.48) : (idx === 1 ? 0.32 : 0.54);
      node.y = domeTop + domeH * ny;
      node.container.setPosition(node.x, node.y);
      node.labelText.setFontSize(compact ? '10px' : '13px');
      node.labelText.setY(compact ? 14 : 21);
    });

    // 3. Translation Anvil
    this.anvilX = this.viewW * 0.5;
    this.anvilY = this.viewH * (compact ? 0.495 : 0.545);
    this.anvilContainer.setPosition(this.anvilX, this.anvilY);

    const anvilTargetW = Phaser.Math.Clamp(this.viewW * (compact ? 0.48 : 0.44), 280, 520);
    const anvilScaleX = anvilTargetW / 332;
    const anvilScaleY = anvilScaleX * (compact ? 0.40 : 0.66);
    this.anvilImg.setScale(anvilScaleX, anvilScaleY).setPosition(0, compact ? 10 : 26);

    // Tile sizing
    const trayAvailW = Math.min(this.viewW * 0.86, 860);
    const trayTop = this.viewH * (compact ? 0.61 : 0.675);
    const trayBottom = this.viewH - bottomSafe - (compact ? 4 : 8);
    const trayAvailH = Math.max(76, trayBottom - trayTop);

    const cols = 4;
    const rows = Math.ceil(this.shards.length / cols);
    const gapX = compact ? 8 : 14;
    const gapY = compact ? 5 : 10;

    this.tileW = Phaser.Math.Clamp(Math.floor((trayAvailW - gapX * (cols - 1)) / cols), 84, 152);
    this.tileH = Phaser.Math.Clamp(
      Math.floor((trayAvailH - gapY * (rows - 1)) / rows),
      compact ? 32 : 44,
      compact ? 48 : 76,
    );

    // Anvil slot centers aligned onto the upper stone tabletop recesses
    const slotSpacing = Math.max(this.tileW * 0.96, anvilTargetW * 0.30);
    const slotOffsetY = compact ? -14 : -30;
    const slotXOffsets: Record<MorphemeKind, number> = {
      prefix: -slotSpacing,
      root: 0,
      suffix: slotSpacing,
    };

    this.slotBoxesGraphics.clear();
    const boxW = this.tileW * 0.92;
    const boxH = this.tileH * 0.88;
    (['prefix', 'root', 'suffix'] as MorphemeKind[]).forEach((kind) => {
      const ox = slotXOffsets[kind];
      this.slotPositions[kind] = { x: this.anvilX + ox, y: this.anvilY + slotOffsetY };

      this.slotBoxesGraphics.fillStyle(0x18110c, 0.72);
      this.slotBoxesGraphics.fillRoundedRect(ox - boxW / 2, slotOffsetY - boxH / 2, boxW, boxH, 8);
      this.slotBoxesGraphics.lineStyle(2, kind === 'root' ? 0xf6cf6b : 0xc99a45, 0.92);
      this.slotBoxesGraphics.strokeRoundedRect(ox - boxW / 2, slotOffsetY - boxH / 2, boxW, boxH, 8);

      this.slotLabels[kind]
        .setPosition(ox, slotOffsetY)
        .setFontSize(compact ? '10px' : '12px')
        .setColor(kind === 'root' ? '#f6d57a' : '#d7be90');
    });

    // Preview plate cleanly on front of anvil pedestal
    const previewY = slotOffsetY + boxH / 2 + (compact ? 14 : 22);
    this.previewText.setPosition(0, previewY).setFontSize(compact ? '11px' : '14px');
    this.updatePreviewText();

    // Stability crystals with dark mahogany plate to the right of anvil
    const stabX = slotSpacing + boxW / 2 + (compact ? 38 : 54);
    const stabY = slotOffsetY;
    this.stabilityLabel
      .setPosition(stabX, stabY - 12)
      .setFontSize(compact ? '9px' : '11px')
      .setColor('#f0d8a8');
    this.stabilityGraphics.setPosition(stabX, stabY + 8);
    this.redrawStabilityCrystals();

    // 4. Layout shards in the sand tray
    const gridW = cols * this.tileW + (cols - 1) * gapX;
    const gridH = rows * this.tileH + (rows - 1) * gapY;
    const startX = (this.viewW - gridW) / 2 + this.tileW / 2;
    const startY = trayTop + (trayAvailH - gridH) / 2 + this.tileH / 2;

    this.shards.forEach((shard, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      shard.homeX = startX + c * (this.tileW + gapX);
      shard.homeY = startY + r * (this.tileH + gapY);

      const scaleX = this.tileW / 339;
      const scaleY = this.tileH / 225;
      shard.tabletImg.setScale(scaleX, scaleY);
      shard.crustImg.setScale(this.tileW / 339, this.tileH / 235);
      shard.container.setSize(this.tileW, this.tileH);

      shard.labelText.setFontSize(compact ? '14px' : '17px');
      shard.meaningText.setFontSize(compact ? '9px' : '10px');
      shard.labelText.setY(shard.meaningRevealed ? (compact ? -6 : -8) : 0);
      shard.meaningText.setY(compact ? 11 : 14);

      const badgeX = -this.tileW / 2 + (compact ? 12 : 14);
      const badgeY = -this.tileH / 2 + (compact ? 11 : 13);
      shard.kindBadgeText.setPosition(badgeX, badgeY).setFontSize(compact ? '8px' : '10px');

      if (shard.slottedIn) {
        const sp = this.slotPositions[shard.slottedIn];
        shard.container.setPosition(sp.x, sp.y).setScale(0.94);
      } else {
        shard.container.setPosition(shard.homeX, shard.homeY).setScale(1);
      }

      this.refreshShardVisual(shard);
    });

    this.redrawConstellation();
  }

  private refreshShardVisual(shard: ShardEntity): void {
    const compact = this.viewH < 480 || this.viewW < 860;
    shard.crustImg.setVisible(shard.encrusted);
    shard.labelText.setVisible(!shard.encrusted);
    shard.meaningText.setVisible(!shard.encrusted && shard.meaningRevealed);
    shard.labelText.setY(!shard.encrusted && shard.meaningRevealed ? (compact ? -6 : -8) : 0);

    // Kind badge
    shard.kindBadgeBg.clear();
    const badgeColor =
      shard.config.kind === 'root'
        ? 0xb88024
        : shard.config.kind === 'prefix'
          ? 0x7d4c2d
          : 0x2a5f6b;
    const bx = -this.tileW / 2 + (compact ? 12 : 14);
    const by = -this.tileH / 2 + (compact ? 11 : 13);
    shard.kindBadgeBg.fillStyle(badgeColor, shard.encrusted ? 0.55 : 0.95);
    shard.kindBadgeBg.fillCircle(bx, by, compact ? 7 : 9);
    shard.kindBadgeBg.lineStyle(1, 0xf4d88c, 0.8);
    shard.kindBadgeBg.strokeCircle(bx, by, compact ? 7 : 9);
    shard.kindBadgeText.setVisible(true);

    // Compass halo
    shard.haloGraphics.clear();
    if (shard.compassHighlighted) {
      shard.haloGraphics.lineStyle(3, 0xffe484, 0.95);
      shard.haloGraphics.strokeRoundedRect(
        -this.tileW / 2 - 4,
        -this.tileH / 2 - 4,
        this.tileW + 8,
        this.tileH + 8,
        10,
      );
    }
  }

  private redrawConstellation(): void {
    const site = this.getCurrentSite();
    const found = this.getFoundWords(site.id);
    const compact = this.viewH < 480 || this.viewW < 860;

    // Root star plaque
    this.rootStarRing.clear();
    const rw = compact ? 104 : 130;
    const rh = compact ? 38 : 46;
    this.rootStarRing.fillStyle(0x131f39, 0.92);
    this.rootStarRing.fillRoundedRect(-rw / 2, -rh / 2, rw, rh, 12);
    this.rootStarRing.lineStyle(2, 0xf4c96b, 0.95);
    this.rootStarRing.strokeRoundedRect(-rw / 2, -rh / 2, rw, rh, 12);

    this.constellationLines.clear();

    this.starNodes.forEach((node, idx) => {
      const tw = site.targetWords[idx];
      if (!tw) return;
      const isLit = found.includes(tw.word);

      // Draw link from central root star to word star
      if (isLit) {
        this.constellationLines.lineStyle(5, 0xf2cb6c, 0.28);
        this.constellationLines.lineBetween(this.rootStarX, this.rootStarY, node.x, node.y);
        this.constellationLines.lineStyle(2.2, 0xffe89c, 0.96);
        this.constellationLines.lineBetween(this.rootStarX, this.rootStarY, node.x, node.y);
      } else {
        this.constellationLines.lineStyle(1.5, 0x7f95c4, 0.35);
        this.drawDashedLine(this.constellationLines, this.rootStarX, this.rootStarY, node.x, node.y, 7, 6);
      }

      // Star node circle
      node.ring.clear();
      node.glow.setVisible(isLit);
      if (isLit) {
        node.ring.fillStyle(0xfff1b5, 1);
        node.ring.fillCircle(0, 0, compact ? 7 : 9);
        node.ring.lineStyle(2, 0xf2cb6c, 0.95);
        node.ring.strokeCircle(0, 0, compact ? 11 : 14);
      } else {
        node.ring.fillStyle(0x1c2d4f, 0.85);
        node.ring.fillCircle(0, 0, compact ? 6 : 8);
        node.ring.lineStyle(1.5, 0x8ea3ce, 0.6);
        node.ring.strokeCircle(0, 0, compact ? 9 : 11);
      }

      // Label plaque
      const displayStr = isLit ? tw.word.toUpperCase() : '• UNFORGED •';
      node.labelText.setText(displayStr);
      node.labelText.setColor(isLit ? '#fff2c2' : '#9fb0d4');

      const padX = compact ? 8 : 10;
      const pw = Math.max(node.labelText.width + padX * 2, compact ? 76 : 96);
      const ph = compact ? 18 : 22;
      const py = node.labelText.y;
      node.labelBg.clear();
      node.labelBg.fillStyle(isLit ? 0x1a2844 : 0x10192b, isLit ? 0.92 : 0.72);
      node.labelBg.fillRoundedRect(-pw / 2, py - ph / 2, pw, ph, 6);
      node.labelBg.lineStyle(1.2, isLit ? 0xf2cb6c : 0x5c729c, isLit ? 0.9 : 0.45);
      node.labelBg.strokeRoundedRect(-pw / 2, py - ph / 2, pw, ph, 6);
    });
  }

  private drawDashedLine(
    g: Phaser.GameObjects.Graphics,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    dashLen: number,
    gapLen: number,
  ): void {
    const dist = Phaser.Math.Distance.Between(x1, y1, x2, y2);
    const steps = Math.floor(dist / (dashLen + gapLen));
    const dx = (x2 - x1) / dist;
    const dy = (y2 - y1) / dist;
    for (let i = 0; i < steps; i++) {
      const s = i * (dashLen + gapLen);
      const e = Math.min(dist, s + dashLen);
      g.lineBetween(x1 + dx * s, y1 + dy * s, x1 + dx * e, y1 + dy * e);
    }
  }

  private redrawStabilityCrystals(): void {
    this.stabilityGraphics.clear();
    // Dark backing plate for crisp contrast over sand
    this.stabilityGraphics.fillStyle(0x19120c, 0.86);
    this.stabilityGraphics.fillRoundedRect(-32, -28, 64, 42, 8);
    this.stabilityGraphics.lineStyle(1.2, 0xc99a45, 0.75);
    this.stabilityGraphics.strokeRoundedRect(-32, -28, 64, 42, 8);

    for (let i = 0; i < 3; i++) {
      const cx = (i - 1) * 16;
      const active = i < this.stability;
      this.stabilityGraphics.fillStyle(active ? 0xf3c65f : 0x3b2c20, active ? 0.98 : 0.65);
      this.stabilityGraphics.beginPath();
      this.stabilityGraphics.moveTo(cx, -7);
      this.stabilityGraphics.lineTo(cx + 5, 0);
      this.stabilityGraphics.lineTo(cx, 7);
      this.stabilityGraphics.lineTo(cx - 5, 0);
      this.stabilityGraphics.closePath();
      this.stabilityGraphics.fillPath();
      this.stabilityGraphics.lineStyle(1.2, active ? 0xfff0be : 0x735940, 0.9);
      this.stabilityGraphics.strokePath();
    }
  }

  private updatePreviewText(): void {
    const parts = [
      this.slotted.prefix?.config.text ?? null,
      this.slotted.root?.config.text ?? null,
      this.slotted.suffix?.config.text ?? null,
    ].filter(Boolean) as string[];

    if (parts.length === 0) {
      this.previewText.setText('Slot Prefix + Root + Suffix shards onto the Anvil');
      this.previewText.setColor('#cbb68c');
    } else {
      this.previewText.setText(parts.join('  +  '));
      this.previewText.setColor('#ffe89c');
    }

    const pw = Math.max(this.previewText.width + 24, 180);
    const ph = 24;
    const py = this.previewText.y;
    this.previewPlateBg.clear();
    this.previewPlateBg.fillStyle(0x19120c, 0.86);
    this.previewPlateBg.fillRoundedRect(-pw / 2, py - ph / 2, pw, ph, 7);
    this.previewPlateBg.lineStyle(1, 0xc99a45, 0.65);
    this.previewPlateBg.strokeRoundedRect(-pw / 2, py - ph / 2, pw, ph, 7);
  }

  // ---------- UPDATE & SIM ----------

  update(_time: number, delta: number): void {
    if (this.paused) return;
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
    this.pollGamepad();
  }

  public sim(seconds: number): void {
    const step = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 0) {
      const dt = Math.min(step, remaining);
      this.stepSimulation(dt);
      remaining -= dt;
    }
  }

  private stepSimulation(dt: number): void {
    this.elapsedSec += dt;

    // Gentle dust mote drift
    for (const mote of this.dustMotes) {
      mote.sprite.x += mote.vx * dt;
      mote.sprite.y += mote.vy * dt;
      mote.sprite.alpha = mote.baseAlpha + Math.sin(this.elapsedSec * 1.8 + mote.phase) * 0.14;
      if (mote.sprite.y < -12) {
        mote.sprite.y = this.viewH + 10;
        mote.sprite.x = Phaser.Math.Between(16, Math.max(32, this.viewW - 16));
      }
      if (mote.sprite.x < -12) mote.sprite.x = this.viewW + 10;
      if (mote.sprite.x > this.viewW + 12) mote.sprite.x = -10;
    }

    // Subtle constellation pulse
    if (this.rootStarGlow) {
      this.rootStarGlow.setScale(2.55 + Math.sin(this.elapsedSec * 2.2) * 0.22);
    }
    for (let i = 0; i < this.starNodes.length; i++) {
      const node = this.starNodes[i];
      if (node.glow.visible) {
        node.glow.setScale(1.65 + Math.sin(this.elapsedSec * 2.8 + i) * 0.18);
      }
    }
  }

  private pollGamepad(): void {
    if (this.screen !== 'playing' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const pad = pads?.[0];
    if (!pad) return;
    const pressed = (idx: number) => {
      const now = Boolean(pad.buttons[idx]?.pressed);
      const prev = Boolean(this.lastGamepadButtons[idx]);
      this.lastGamepadButtons[idx] = now;
      return now && !prev;
    };
    if (pressed(0)) this.forgeCurrentAnvil(); // A
    if (pressed(1)) this.clearAnvil(); // B
    if (pressed(2)) this.selectTool('chisel'); // X
    if (pressed(3)) this.triggerCompassTool(); // Y
  }

  public setPaused(val: boolean): void {
    this.paused = val;
  }

  public getCurrentSite(): DigSiteConfig {
    return DIG_SITES[this.siteIndex] ?? DIG_SITES[0];
  }

  public getFoundWords(siteId: string): string[] {
    if (!this.foundWordsBySite[siteId]) {
      this.foundWordsBySite[siteId] = [];
    }
    return this.foundWordsBySite[siteId];
  }

  public getCompletedSiteIds(): Set<string> {
    return this.completedSites;
  }

  public getStateSnapshot(): GameStateSnapshot {
    const site = this.getCurrentSite();
    const found = this.getFoundWords(site.id);
    return {
      screen: this.screen,
      score: this.score,
      highScore: this.highScore,
      lives: this.lives,
      stability: this.stability,
      siteIndex: this.siteIndex,
      siteId: site.id,
      activeRoot: site.root,
      toolMode: this.toolMode,
      constellationsCompleted: this.completedSites.size,
      headlinesDecoded: this.decodedHeadlines.size,
      forgedWordsInSite: found.length,
      totalWordsInSite: site.targetWords.length,
      slotted: {
        prefix: this.slotted.prefix?.config.text ?? null,
        root: this.slotted.root?.config.text ?? null,
        suffix: this.slotted.suffix?.config.text ?? null,
      },
      player: {
        x: Math.round(this.anvilX),
        y: Math.round(this.anvilY),
      },
    };
  }

  private emitState(): void {
    gameBus.emit('state:changed', this.getStateSnapshot());
  }
}
