import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { buildRoute } from '../data/segments';
import { TransitAudio } from '../systems/audio';
import {
  ActiveSegmentState,
  GameScreen,
  HudSnapshot,
  SaveData,
  SegmentStatus,
  TrackSlotDefinition,
} from '../types';

const TOTAL_STATIONS = 10;
const INITIAL_TIMER_SEC = 75.0;
const DERAIL_TIME_PENALTY = 6.0;
const DERAIL_HALT_SEC = 1.5;
const BASE_CRUISE_SPEED = 148;
const BOOST_SPEED = 245;
const SEGMENT_WIDTH = 720;
const SEGMENT_GAP = 360;
const SEGMENT_PITCH = SEGMENT_WIDTH + SEGMENT_GAP;
const FIRST_SEGMENT_X = 680;
const TUNNEL_INDICES = new Set([3, 6, 8]);

const SHAPE_GLYPHS = ['▲', '◆', '■'];
const SHAPE_COLORS = ['#38d9f5', '#ffb340', '#c792ea'];

interface SlotUiRef {
  slotIdx: number;
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  glyph: Phaser.GameObjects.Text;
  width: number;
  height: number;
}

interface SegmentVisual {
  state: ActiveSegmentState;
  cardContainer: Phaser.GameObjects.Container;
  cardBg: Phaser.GameObjects.Graphics;
  headerBadge: Phaser.GameObjects.Text;
  statusTag: Phaser.GameObjects.Text;
  slots: SlotUiRef[];
  cardWidth: number;
  cardHeight: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

export interface TransitSceneEvents {
  hud: (snapshot: HudSnapshot) => void;
  ready: () => void;
  runEnded: (result: { score: number; won: boolean; timeLeft: number }) => void;
}

export class TransitScene extends Phaser.Scene {
  public readonly bus = new EventEmitter<TransitSceneEvents>();

  private audio!: TransitAudio;
  private records: SaveData = { schemaVersion: 1, highScore: 0, runsCleared: 0, bestTimeLeft: 0 };

  // Lifecycle & state
  private screen: GameScreen = 'title';
  private won = false;
  private timer = INITIAL_TIMER_SEC;
  private score = 0;
  private streak = 0;
  private bestStreak = 0;
  private alignedCount = 0;
  private delayedCount = 0;
  private currentStation = 1;

  // Train physics / motion
  private trainX = 180;
  private trainSpeed = BASE_CRUISE_SPEED;
  private boostTimer = 0;
  private haltTimer = 0;
  private hoverPhase = 0;
  private tunnelDarkness = 0;
  private inTunnel = false;
  private wasInTunnel = false;
  private shakeTimer = 0;
  private routeEndX = FIRST_SEGMENT_X + TOTAL_STATIONS * SEGMENT_PITCH + 260;

  // Focus & input
  private focusedSlotIndex = 0;
  private pointerScreenX = 640;
  private pointerScreenY = 360;
  private lastGamepadButtons: boolean[] = [];

  // Display objects (recreated in create())
  private skyLayer!: Phaser.GameObjects.TileSprite;
  private cityLayer!: Phaser.GameObjects.TileSprite;
  private viaductGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private trainSprite!: Phaser.GameObjects.Image;
  private stationArches: Phaser.GameObjects.Image[] = [];
  private segmentVisuals: SegmentVisual[] = [];
  private sparks: SparkParticle[] = [];

  // Tunnel lightmap canvas overlay
  private tunnelCanvasTex!: Phaser.Textures.CanvasTexture;
  private tunnelOverlayImg!: Phaser.GameObjects.Image;

  // Layout cache
  private viewW = 1280;
  private viewH = 720;
  private trackY = 475;
  private hudEmitAccum = 0;

  // Resize listener ref for clean shutdown
  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'TransitScene' });
  }

  public bindServices(audio: TransitAudio, records: SaveData): void {
    this.audio = audio;
    this.records = { ...records };
  }

  public updateRecords(records: SaveData): void {
    this.records = { ...records };
    this.emitHud();
  }

  preload(): void {
    this.load.image('sky_night', 'assets/backgrounds/sky_night.png');
    this.load.image('city_mid', 'assets/backgrounds/city_mid.png');
    this.load.image('monorail_train', 'assets/sprites/monorail_train.png');
    this.load.image('station_arch', 'assets/sprites/station_arch.png');
  }

  create(): void {
    // Reset per-scene transient collections
    this.stationArches = [];
    this.segmentVisuals = [];
    this.sparks = [];
    this.lastGamepadButtons = [];
    this.hudEmitAccum = 0;

    this.viewW = Math.max(320, this.scale.width);
    this.viewH = Math.max(240, this.scale.height);
    this.pointerScreenX = this.viewW * 0.55;
    this.pointerScreenY = this.viewH * 0.5;

    // 1. Parallax backgrounds
    this.skyLayer = this.add.tileSprite(0, 0, this.viewW, this.viewH, 'sky_night')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(0);

    this.cityLayer = this.add.tileSprite(0, 0, this.viewW, this.viewH, 'city_mid')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(1);

    // 2. Viaduct & track geometry graphics
    this.viaductGfx = this.add.graphics().setDepth(2);

    // 3. Monorail train sprite (512x128, opaque body bottom near y=124)
    this.trainSprite = this.add.image(this.trainX, this.trackY, 'monorail_train')
      .setOrigin(0.5, 0.9)
      .setDepth(5);

    // 4. FX graphics (headlight cone, sparks, speed lines)
    this.fxGfx = this.add.graphics().setDepth(6);

    // 5. Tunnel darkness lightmap overlay
    const lightKey = 'tunnel_lightmap';
    if (!this.textures.exists(lightKey)) {
      this.tunnelCanvasTex = this.textures.createCanvas(lightKey, 256, 144)!;
    } else {
      this.tunnelCanvasTex = this.textures.get(lightKey) as Phaser.Textures.CanvasTexture;
    }
    this.tunnelOverlayImg = this.add.image(0, 0, lightKey)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(6.5)
      .setAlpha(0);

    // Build initial route for live title backdrop
    this.buildRouteEntities();
    this.applyLayout(this.viewW, this.viewH);

    // Input listeners
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.pointerScreenX = pointer.x;
      this.pointerScreenY = pointer.y;
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.pointerScreenX = pointer.x;
      this.pointerScreenY = pointer.y;
    });

    this.bindKeyboard();

    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once('shutdown', () => {
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
        this.onResizeBound = undefined;
      }
      this.clearRouteEntities();
    });

    this.emitHud();
    this.bus.emit('ready');
  }

  private bindKeyboard(): void {
    const kb = this.input.keyboard;
    if (!kb) return;

    kb.on('keydown-ONE', () => this.cycleActiveSegmentSlot(0));
    kb.on('keydown-TWO', () => this.cycleActiveSegmentSlot(1));
    kb.on('keydown-THREE', () => this.cycleActiveSegmentSlot(2));
    kb.on('keydown-LEFT', () => this.shiftSlotFocus(-1));
    kb.on('keydown-RIGHT', () => this.shiftSlotFocus(1));
    kb.on('keydown-SPACE', () => {
      if (this.screen === 'playing') {
        this.cycleActiveSegmentSlot(this.focusedSlotIndex);
      }
    });
    kb.on('keydown-ENTER', () => {
      if (this.screen === 'playing') {
        this.cycleActiveSegmentSlot(this.focusedSlotIndex);
      }
    });
    kb.on('keydown-M', () => {
      this.audio?.toggleMute();
      this.emitHud();
    });
    kb.on('keydown-P', () => this.togglePause());
    kb.on('keydown-ESC', () => this.togglePause());
  }

  public startNewRun(): void {
    this.audio?.unlockAndStartBgm();
    this.audio?.playUiClick();

    this.screen = 'playing';
    this.won = false;
    this.timer = INITIAL_TIMER_SEC;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.alignedCount = 0;
    this.delayedCount = 0;
    this.currentStation = 1;

    this.trainX = 220;
    this.trainSpeed = BASE_CRUISE_SPEED;
    this.boostTimer = 0;
    this.haltTimer = 0;
    this.tunnelDarkness = 0;
    this.inTunnel = false;
    this.wasInTunnel = false;
    this.shakeTimer = 0;
    this.focusedSlotIndex = 0;
    this.sparks = [];

    this.buildRouteEntities();
    this.applyLayout(this.viewW, this.viewH);
    this.updateCameraScroll();
    this.emitHud();
  }

  public pauseGame(): void {
    if (this.screen !== 'playing') return;
    this.screen = 'paused';
    this.audio?.playUiClick();
    this.emitHud();
  }

  public resumeGame(): void {
    if (this.screen !== 'paused') return;
    this.screen = 'playing';
    this.audio?.playUiClick();
    this.emitHud();
  }

  public togglePause(): void {
    if (this.screen === 'playing') {
      this.pauseGame();
    } else if (this.screen === 'paused') {
      this.resumeGame();
    }
  }

  public getPublicState() {
    return {
      screen: this.screen,
      score: this.score,
      lives: Math.max(0, Math.ceil(this.timer / DERAIL_TIME_PENALTY)),
      timer: Math.round(this.timer * 10) / 10,
      streak: this.streak,
      alignedCount: this.alignedCount,
      totalStations: TOTAL_STATIONS,
      inTunnel: this.inTunnel,
      won: this.won,
      player: {
        x: Math.round(this.trainX),
        y: Math.round(this.trackY),
        speed: Math.round(this.trainSpeed),
        halted: this.haltTimer > 0,
      },
    };
  }

  /** Helper for deterministic playtest probes */
  public solveNextSegment(): boolean {
    const next = this.getNextActiveSegmentVisual();
    if (!next) return false;
    const slotDefs = this.getSlotDefinitions(next.state.definition);
    slotDefs.forEach((def, idx) => {
      next.state.slotIndices[idx] = def.correctIndex;
    });
    this.checkSegmentAlignment(next, true);
    return true;
  }

  public sim(seconds: number): void {
    const total = Math.max(0, seconds);
    const step = 1 / 60;
    let remaining = total;
    while (remaining > 0.0001) {
      const dt = Math.min(step, remaining);
      this.stepSimulation(dt);
      remaining -= dt;
    }
    this.renderFrame();
    this.emitHud();
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.pollGamepad();
    this.stepSimulation(dt);
    this.renderFrame();

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private pollGamepad(): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    const pressed = (idx: number) => Boolean(pad.buttons[idx]?.pressed);
    const justPressed = (idx: number) => pressed(idx) && !this.lastGamepadButtons[idx];

    if (this.screen === 'playing') {
      if (justPressed(0)) this.cycleActiveSegmentSlot(this.focusedSlotIndex);
      if (justPressed(14)) this.shiftSlotFocus(-1);
      if (justPressed(15)) this.shiftSlotFocus(1);
      if (justPressed(9)) this.togglePause();
    } else if (this.screen === 'paused' && justPressed(9)) {
      this.resumeGame();
    }

    this.lastGamepadButtons = pad.buttons.map((b) => b.pressed);
  }

  private stepSimulation(dt: number): void {
    this.hoverPhase += dt * 4.5;

    if (this.screen === 'title') {
      // Live animated cruise behind title card
      this.trainX += 120 * dt;
      if (this.trainX > this.routeEndX - 600) {
        this.trainX = 180;
      }
      this.updateSparks(dt);
      this.updateCameraScroll();
      return;
    }

    if (this.screen !== 'playing') {
      this.updateSparks(dt);
      return;
    }

    // Countdown timer
    this.timer = Math.max(0, this.timer - dt);
    if (this.timer <= 0) {
      this.finishRun(false);
      return;
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    // Train speed & movement
    if (this.haltTimer > 0) {
      this.haltTimer = Math.max(0, this.haltTimer - dt);
      this.trainSpeed = Phaser.Math.Linear(this.trainSpeed, 0, Math.min(1, dt * 12));
      if (Math.random() < 0.5) {
        this.spawnSparks(this.trainX + 55, this.trackY - 4, 2, 0xffa733);
      }
    } else {
      if (this.boostTimer > 0) {
        this.boostTimer = Math.max(0, this.boostTimer - dt);
      }
      const targetSpeed = this.boostTimer > 0 ? BOOST_SPEED : BASE_CRUISE_SPEED;
      this.trainSpeed = Phaser.Math.Linear(this.trainSpeed, targetSpeed, Math.min(1, dt * 5));
      this.trainX += this.trainSpeed * dt;

      if (this.boostTimer > 0 && Math.random() < 0.45) {
        this.spawnSparks(this.trainX - 105, this.trackY - 12, 1, 0x38d9f5);
      }
    }

    // Check segment crossings & tunnel state
    const trainNoseX = this.trainX + this.getTrainHalfWidth();
    let activeTunnel = false;
    let passedCount = 0;

    for (const vis of this.segmentVisuals) {
      const seg = vis.state;
      if (seg.passed) {
        passedCount++;
      }

      // Tunnel range: from 200px before segment to 120px after segment
      if (seg.isTunnel && trainNoseX >= seg.startX - 280 && this.trainX <= seg.endX + 120) {
        activeTunnel = true;
      }

      if (!seg.passed && trainNoseX >= seg.startX) {
        seg.passed = true;
        passedCount++;

        if (seg.status === 'aligned') {
          this.boostTimer = 1.4;
          this.audio?.playWhoosh();
          this.spawnFloatingText(seg.startX + 40, this.trackY - 56, 'SMOOTH GLIDE // BOOST!', '#34e89e');
          this.spawnSparks(trainNoseX, this.trackY - 8, 12, 0x34e89e);
        } else {
          // Derailed delay! Auto-repair after screeching halt
          seg.status = 'delayed';
          this.delayedCount++;
          this.streak = 0;
          this.haltTimer = DERAIL_HALT_SEC;
          this.shakeTimer = 0.45;
          this.timer = Math.max(0, this.timer - DERAIL_TIME_PENALTY);
          this.audio?.playDerail();
          navigator.vibrate?.([40, 30, 60]);

          // Auto-align visually so the train can proceed after the halt
          const defs = this.getSlotDefinitions(seg.definition);
          defs.forEach((d, idx) => {
            seg.slotIndices[idx] = d.correctIndex;
          });
          this.refreshSegmentVisual(vis);

          this.spawnFloatingText(
            this.trainX + 60,
            this.trackY - 76,
            `UNALIGNED! -${DERAIL_TIME_PENALTY.toFixed(0)}s DELAY`,
            '#ff6b6b',
          );
          this.spawnSparks(trainNoseX, this.trackY - 6, 26, 0xff7043);
        }

        // Reset focus to first slot of next segment
        this.focusedSlotIndex = 0;
        this.refreshFocusHighlights();
      }
    }

    this.currentStation = Math.min(TOTAL_STATIONS, passedCount + 1);
    this.inTunnel = activeTunnel;
    if (this.inTunnel && !this.wasInTunnel) {
      this.audio?.playTunnelEnter();
      this.spawnFloatingText(this.trainX + 120, this.trackY - 92, 'TUNNEL GLITCH // LOW VISIBILITY', '#38d9f5');
    }
    this.wasInTunnel = this.inTunnel;

    const targetDark = this.inTunnel ? 0.84 : 0;
    this.tunnelDarkness = Phaser.Math.Linear(this.tunnelDarkness, targetDark, Math.min(1, dt * 4.5));

    if (this.timer <= 0) {
      this.finishRun(false);
      return;
    }

    // Check route completion
    if (this.trainX >= this.routeEndX) {
      const timeBonus = Math.round(this.timer * 15);
      this.score += timeBonus;
      this.finishRun(true);
      return;
    }

    this.updateSparks(dt);
    this.updateCameraScroll();
  }

  private finishRun(won: boolean): void {
    this.screen = 'gameover';
    this.won = won;
    this.tunnelDarkness = 0;
    if (won) {
      this.audio?.playVictory();
    } else {
      this.audio?.playGameOver();
    }
    this.emitHud();
    this.bus.emit('runEnded', {
      score: this.score,
      won,
      timeLeft: this.timer,
    });
  }

  private clearRouteEntities(): void {
    for (const arch of this.stationArches) {
      arch.destroy();
    }
    this.stationArches = [];

    for (const vis of this.segmentVisuals) {
      vis.cardContainer.destroy(true);
    }
    this.segmentVisuals = [];
  }

  private buildRouteEntities(): void {
    this.clearRouteEntities();

    const routeDefs = buildRoute(TOTAL_STATIONS);
    this.routeEndX = FIRST_SEGMENT_X + TOTAL_STATIONS * SEGMENT_PITCH + 220;

    // Place sleek modernist station archways at start, mid-point, and terminal
    const archXs = [
      220,
      FIRST_SEGMENT_X + 4 * SEGMENT_PITCH - 180,
      this.routeEndX,
    ];
    for (const ax of archXs) {
      const arch = this.add.image(ax, this.trackY + 42, 'station_arch')
        .setOrigin(0.5, 0.95)
        .setDepth(3);
      this.stationArches.push(arch);
    }

    // Build each interactive parallel track segment
    routeDefs.forEach((def, idx) => {
      const startX = FIRST_SEGMENT_X + idx * SEGMENT_PITCH;
      const endX = startX + SEGMENT_WIDTH;
      const slotDefs = this.getSlotDefinitions(def);
      const slotIndices = slotDefs.map((s) => s.initialIndex);

      const state: ActiveSegmentState = {
        index: idx,
        definition: def,
        isTunnel: TUNNEL_INDICES.has(idx),
        startX,
        endX,
        slotIndices,
        status: 'upcoming',
        passed: false,
        alignedOnTime: false,
      };

      const vis = this.createSegmentVisual(state);
      this.segmentVisuals.push(vis);
    });

    this.refreshFocusHighlights();
  }

  private getSlotDefinitions(def: ActiveSegmentState['definition']): TrackSlotDefinition[] {
    return def.parts.filter((p): p is TrackSlotDefinition => p.type === 'slot');
  }

  private createSegmentVisual(state: ActiveSegmentState): SegmentVisual {
    const centerX = (state.startX + state.endX) / 2;
    const cardY = this.getCardY();
    const container = this.add.container(centerX, cardY).setDepth(7);

    const cardBg = this.add.graphics();
    container.add(cardBg);

    const categoryLabel = state.isTunnel
      ? `SEG ${state.index + 1} // ${state.definition.category} // TUNNEL GLITCH`
      : `SEG ${state.index + 1} // ${state.definition.category} // ${state.definition.ruleHint}`;

    const headerBadge = this.add.text(0, 0, categoryLabel, {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: state.isTunnel ? '#38d9f5' : '#8ba6c4',
      letterSpacing: 1,
    }).setOrigin(0, 0.5);
    container.add(headerBadge);

    const statusTag = this.add.text(0, 0, 'UNALIGNED', {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#ffb340',
    }).setOrigin(1, 0.5);
    container.add(statusTag);

    const slots: SlotUiRef[] = [];
    const compact = this.viewH < 460 || this.viewW < 760;
    const textFontSize = compact ? 15 : 18;
    const maxRowWidth = Math.min(SEGMENT_WIDTH - 48, Math.max(460, this.viewW - 96));

    // Build inline sentence items (text runs + clickable slot pills) and wrap into 1-2 rows
    interface RowItem {
      obj: Phaser.GameObjects.Text | Phaser.GameObjects.Container;
      w: number;
      h: number;
    }
    const rows: RowItem[][] = [[]];
    let currentRowWidth = 0;
    let slotCounter = 0;

    for (const part of state.definition.parts) {
      if (part.type === 'text') {
        if (!part.value) continue;
        const txt = this.add.text(0, 0, part.value, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: `${textFontSize}px`,
          fontStyle: 'normal',
          color: '#e6f1fc',
        }).setOrigin(0, 0.5);
        container.add(txt);

        const w = Math.ceil(txt.width);
        const isShortPunct = part.value.trim().length <= 2;
        if (!isShortPunct && currentRowWidth + w > maxRowWidth && rows[rows.length - 1].length > 0) {
          rows.push([]);
          currentRowWidth = 0;
        }
        rows[rows.length - 1].push({ obj: txt, w, h: 36 });
        currentRowWidth += w + (isShortPunct ? 2 : 4);
      } else {
        const sIdx = slotCounter++;
        const initialOpt = part.options[state.slotIndices[sIdx]];

        // Measure widest option so pill width never jumps when cycling
        const probe = this.add.text(0, 0, '', {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: `${textFontSize}px`,
          fontStyle: 'bold',
        });
        let maxTextW = 0;
        for (const opt of part.options) {
          probe.setText(opt.text);
          maxTextW = Math.max(maxTextW, probe.width);
        }
        probe.destroy();

        const pillW = Math.max(88, Math.ceil(maxTextW) + 42);
        const pillH = compact ? 40 : 44;

        const pillContainer = this.add.container(0, 0);
        const pillBg = this.add.graphics();
        const glyphTxt = this.add.text(10, 0, SHAPE_GLYPHS[initialOpt.shapeId], {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: `${compact ? 12 : 14}px`,
          fontStyle: 'bold',
          color: SHAPE_COLORS[initialOpt.shapeId],
        }).setOrigin(0, 0.5);

        const labelTxt = this.add.text(28, 0, initialOpt.text, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: `${textFontSize}px`,
          fontStyle: 'bold',
          color: '#ffffff',
        }).setOrigin(0, 0.5);

        pillContainer.add([pillBg, glyphTxt, labelTxt]);

        // Interactive hit zone covering the full pill (>= 44px touch target)
        const hitZone = this.add.zone(pillW / 2, 0, pillW, Math.max(44, pillH))
          .setOrigin(0.5, 0.5)
          .setInteractive({ useHandCursor: true });

        hitZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
          pointer.event?.stopPropagation?.();
          if (this.screen !== 'playing') return;
          this.onSlotClicked(vis, sIdx);
        });

        pillContainer.add(hitZone);
        container.add(pillContainer);

        const slotRef: SlotUiRef = {
          slotIdx: sIdx,
          container: pillContainer,
          bg: pillBg,
          label: labelTxt,
          glyph: glyphTxt,
          width: pillW,
          height: pillH,
        };
        slots.push(slotRef);

        if (currentRowWidth + pillW > maxRowWidth && rows[rows.length - 1].length > 0) {
          rows.push([]);
          currentRowWidth = 0;
        }
        rows[rows.length - 1].push({ obj: pillContainer, w: pillW, h: pillH });
        currentRowWidth += pillW + 6;
      }
    }

    // Compute card bounds and position rows cleanly centered
    const rowWidths = rows.map((row) =>
      row.reduce((acc, item) => acc + item.w, 0) + Math.max(0, row.length - 1) * 6,
    );
    const contentW = Math.max(380, ...rowWidths);
    const cardWidth = Math.min(SEGMENT_WIDTH - 12, contentW + 44);
    const rowSpacing = compact ? 46 : 52;
    const headerH = 26;
    const cardHeight = headerH + rows.length * rowSpacing + 24;

    const topY = -cardHeight / 2;
    headerBadge.setPosition(-cardWidth / 2 + 16, topY + 18);
    statusTag.setPosition(cardWidth / 2 - 16, topY + 18);

    rows.forEach((row, rIdx) => {
      const rw = rowWidths[rIdx];
      let cursorX = -rw / 2;
      const rowY = topY + headerH + 28 + rIdx * rowSpacing;
      for (const item of row) {
        item.obj.setPosition(cursorX, rowY);
        cursorX += item.w + 6;
      }
    });

    const vis: SegmentVisual = {
      state,
      cardContainer: container,
      cardBg,
      headerBadge,
      statusTag,
      slots,
      cardWidth,
      cardHeight,
    };

    this.refreshSegmentVisual(vis);
    return vis;
  }

  private onSlotClicked(vis: SegmentVisual, slotIdx: number): void {
    const seg = vis.state;
    if (seg.status === 'aligned' || seg.passed) return;

    this.audio?.unlockAndStartBgm();
    const nextIdx = (seg.slotIndices[slotIdx] + 1) % 3;
    seg.slotIndices[slotIdx] = nextIdx;
    this.focusedSlotIndex = slotIdx;

    this.audio?.playSwap(nextIdx);
    navigator.vibrate?.(10);

    // Tactile pop tween on clicked pill
    const slotUi = vis.slots[slotIdx];
    if (slotUi) {
      this.tweens.add({
        targets: slotUi.container,
        scaleY: { from: 0.88, to: 1 },
        duration: 110,
        ease: 'Back.easeOut',
      });
    }

    this.checkSegmentAlignment(vis, false);
  }

  private checkSegmentAlignment(vis: SegmentVisual, silent: boolean): void {
    const seg = vis.state;
    const slotDefs = this.getSlotDefinitions(seg.definition);
    const allCorrect = slotDefs.every((def, idx) => seg.slotIndices[idx] === def.correctIndex);

    if (allCorrect && seg.status !== 'aligned') {
      seg.status = 'aligned';
      seg.alignedOnTime = true;
      this.alignedCount++;
      this.streak++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);

      const tunnelBonus = seg.isTunnel ? 50 : 0;
      const points = 150 + this.streak * 35 + tunnelBonus;
      this.score += points;

      if (!silent) {
        this.audio?.playAlign(this.streak);
        navigator.vibrate?.([15, 20, 20]);
      }

      const cx = (seg.startX + seg.endX) / 2;
      this.spawnSparks(cx, this.trackY - 12, 22, 0x34e89e);
      this.spawnFloatingText(
        cx,
        this.getCardY() - vis.cardHeight / 2 - 14,
        `+${points} SYMMETRIC!${this.streak > 1 ? ` x${this.streak}` : ''}`,
        '#34e89e',
      );

      this.tweens.add({
        targets: vis.cardContainer,
        scaleX: { from: 1.04, to: 1 },
        scaleY: { from: 1.04, to: 1 },
        duration: 180,
        ease: 'Quad.easeOut',
      });

      this.focusedSlotIndex = 0;
      this.emitHud();
    }

    this.refreshSegmentVisual(vis);
    this.refreshFocusHighlights();
  }

  private refreshSegmentVisual(vis: SegmentVisual): void {
    const seg = vis.state;
    const isAligned = seg.status === 'aligned';
    const isDelayed = seg.status === 'delayed';
    const isNext = this.getNextActiveSegmentVisual() === vis;

    const borderColor = isAligned ? 0x34e89e : isDelayed ? 0xff5252 : isNext ? 0xffb340 : 0x3a526e;
    const fillColor = isAligned ? 0x0b2421 : isDelayed ? 0x2b1016 : 0x0c1626;
    const fillAlpha = seg.isTunnel && !isAligned ? 0.95 : 0.9;

    const w = vis.cardWidth;
    const h = vis.cardHeight;

    vis.cardBg.clear();
    vis.cardBg.fillStyle(fillColor, fillAlpha);
    vis.cardBg.fillRoundedRect(-w / 2, -h / 2, w, h, 10);
    vis.cardBg.lineStyle(isAligned || isNext ? 2.5 : 1.5, borderColor, 0.95);
    vis.cardBg.strokeRoundedRect(-w / 2, -h / 2, w, h, 10);

    // Top structural accent stripe
    vis.cardBg.fillStyle(borderColor, 0.9);
    vis.cardBg.fillRect(-w / 2 + 12, -h / 2, w - 24, 3);

    // Connector strut down to track beam
    vis.cardBg.lineStyle(2, borderColor, 0.65);
    vis.cardBg.lineBetween(0, h / 2, 0, this.trackY - this.getCardY() - 10);

    if (isAligned) {
      vis.statusTag.setText('● SYMMETRIC');
      vis.statusTag.setColor('#34e89e');
    } else if (isDelayed) {
      vis.statusTag.setText('▲ AUTO-REPAIRED');
      vis.statusTag.setColor('#ff7b7b');
    } else {
      vis.statusTag.setText(isNext ? '◆ TAP TO ALIGN' : 'UPCOMING');
      vis.statusTag.setColor(isNext ? '#ffb340' : '#7b95b2');
    }

    const slotDefs = this.getSlotDefinitions(seg.definition);
    vis.slots.forEach((slotUi, idx) => {
      const def = slotDefs[idx];
      const opt = def.options[seg.slotIndices[idx]];
      slotUi.label.setText(opt.text);
      slotUi.glyph.setText(SHAPE_GLYPHS[opt.shapeId]);
      slotUi.glyph.setColor(isAligned ? '#34e89e' : SHAPE_COLORS[opt.shapeId]);

      const focused = isNext && !isAligned && idx === this.focusedSlotIndex;
      const pillStroke = isAligned
        ? 0x34e89e
        : focused
          ? 0x38d9f5
          : 0x5c7c9e;
      const pillFill = isAligned
        ? 0x123a32
        : focused
          ? 0x183454
          : 0x14243b;

      slotUi.bg.clear();
      slotUi.bg.fillStyle(pillFill, 0.96);
      slotUi.bg.fillRoundedRect(0, -slotUi.height / 2, slotUi.width, slotUi.height, 8);
      slotUi.bg.lineStyle(focused || isAligned ? 2.2 : 1.5, pillStroke, 1);
      slotUi.bg.strokeRoundedRect(0, -slotUi.height / 2, slotUi.width, slotUi.height, 8);
    });
  }

  private getNextActiveSegmentVisual(): SegmentVisual | undefined {
    return this.segmentVisuals.find((v) => !v.state.passed && v.state.status === 'upcoming');
  }

  private shiftSlotFocus(dir: number): void {
    if (this.screen !== 'playing') return;
    const next = this.getNextActiveSegmentVisual();
    if (!next || next.slots.length === 0) return;
    this.focusedSlotIndex = (this.focusedSlotIndex + dir + next.slots.length) % next.slots.length;
    this.refreshSegmentVisual(next);
  }

  private cycleActiveSegmentSlot(slotIdx: number): void {
    if (this.screen !== 'playing') return;
    const next = this.getNextActiveSegmentVisual();
    if (!next || slotIdx < 0 || slotIdx >= next.slots.length) return;
    this.onSlotClicked(next, slotIdx);
  }

  private refreshFocusHighlights(): void {
    for (const vis of this.segmentVisuals) {
      this.refreshSegmentVisual(vis);
    }
  }

  private getTrainHalfWidth(): number {
    return (this.trainSprite?.displayWidth || 240) * 0.46;
  }

  private getCardY(): number {
    const compact = this.viewH < 460;
    return this.trackY - (compact ? 116 : 158);
  }

  private applyLayout(width: number, height: number): void {
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(240, height);
    this.trackY = Math.round(this.viewH * (this.viewH < 460 ? 0.77 : 0.72));

    // Scale backgrounds to fill viewport cleanly
    if (this.skyLayer) {
      this.skyLayer.setSize(this.viewW, this.viewH);
      const skyScale = Math.max(this.viewH / 1024, 0.5);
      this.skyLayer.setTileScale(skyScale, skyScale);
    }

    if (this.cityLayer) {
      const cityH = Math.round(this.viewH * 0.78);
      this.cityLayer.setPosition(0, this.viewH - cityH);
      this.cityLayer.setSize(this.viewW, cityH);
      const cityScale = Math.max(cityH / 1024, 0.42);
      this.cityLayer.setTileScale(cityScale, cityScale);
    }

    // Scale monorail train proportionally to viewport height
    if (this.trainSprite) {
      const desiredTrainH = Phaser.Math.Clamp(this.viewH * 0.11, 52, 86);
      const trainScale = desiredTrainH / 120; // body height in 512x128 is 120px
      this.trainSprite.setScale(trainScale);
    }

    // Scale station arches proportionally to track and seat flush on the guideway
    const desiredArchH = Phaser.Math.Clamp(this.viewH * 0.3, 130, 235);
    const archScale = desiredArchH / 272; // body height in 512x512 is 272px
    for (const arch of this.stationArches) {
      arch.setScale(archScale);
      arch.setY(this.trackY + 2);
    }

    // Reposition segment cards vertically
    const cardY = this.getCardY();
    for (const vis of this.segmentVisuals) {
      vis.cardContainer.setY(cardY);
      this.refreshSegmentVisual(vis);
    }

    if (this.tunnelOverlayImg) {
      this.tunnelOverlayImg.setDisplaySize(this.viewW, this.viewH);
    }

    this.updateCameraScroll();
  }

  private updateCameraScroll(): void {
    const leadOffset = Math.round(this.viewW * 0.2);
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      const mag = this.shakeTimer * 14;
      shakeX = (Math.random() * 2 - 1) * mag;
      shakeY = (Math.random() * 2 - 1) * mag;
    }
    this.cameras.main.scrollX = this.trainX - leadOffset + shakeX;
    this.cameras.main.scrollY = shakeY;

    // Update parallax tile positions
    const worldScroll = this.cameras.main.scrollX;
    this.skyLayer.tilePositionX = worldScroll * 0.06;
    this.cityLayer.tilePositionX = worldScroll * 0.24;
  }

  private renderFrame(): void {
    const camX = this.cameras.main.scrollX;
    const minX = camX - 180;
    const maxX = camX + this.viewW + 180;

    // 1. Update train sprite position
    const hoverOffset = this.haltTimer > 0 ? 0 : Math.sin(this.hoverPhase) * 1.6;
    this.trainSprite.setPosition(this.trainX, this.trackY - 6 + hoverOffset);

    // Gently keep the next active segment card within the right viewport edge for readability
    const nextVis = this.getNextActiveSegmentVisual();
    for (const vis of this.segmentVisuals) {
      const naturalX = (vis.state.startX + vis.state.endX) / 2;
      if (vis === nextVis && this.screen === 'playing') {
        const maxVisibleX = camX + this.viewW - vis.cardWidth / 2 - 20;
        const clampedX = Math.min(naturalX, maxVisibleX);
        const minClampX = camX + vis.cardWidth / 2 + 20;
        vis.cardContainer.setX(Math.max(minClampX, Math.min(naturalX, clampedX)));
      } else {
        vis.cardContainer.setX(naturalX);
      }
    }

    // 2. Draw elevated viaduct, pillars, geometric proof trusses, and glowing rails
    const g = this.viaductGfx;
    g.clear();

    // Structural viaduct pillars every 320px
    const firstPillar = Math.floor(minX / 320) * 320;
    for (let px = firstPillar; px <= maxX; px += 320) {
      g.fillStyle(0x131d2d, 0.95);
      g.fillRect(px - 14, this.trackY + 18, 28, this.viewH - this.trackY);
      g.fillStyle(0x1f3047, 0.9);
      g.fillRect(px - 4, this.trackY + 18, 8, this.viewH - this.trackY);
      // Pillar cap
      g.fillStyle(0x283e5c, 1);
      g.fillRect(px - 24, this.trackY + 14, 48, 8);
    }

    // Main brushed-steel guideway beam
    g.fillStyle(0x1b283b, 1);
    g.fillRect(minX, this.trackY - 4, maxX - minX, 22);
    g.fillStyle(0x2f435e, 1);
    g.fillRect(minX, this.trackY - 4, maxX - minX, 5);
    g.fillStyle(0x0d1522, 1);
    g.fillRect(minX, this.trackY + 14, maxX - minX, 4);

    // Subtle cyan maglev center guide strip
    g.fillStyle(0x38d9f5, 0.32);
    g.fillRect(minX, this.trackY + 4, maxX - minX, 2);

    // Draw each visible track segment's Geometry Proof Truss & Tunnel Architecture
    for (const vis of this.segmentVisuals) {
      const seg = vis.state;
      if (seg.endX + 260 < minX || seg.startX - 260 > maxX) continue;

      const isAligned = seg.status === 'aligned';
      const isDelayed = seg.status === 'delayed';
      const glowColor = isAligned ? 0x34e89e : isDelayed ? 0xff5252 : 0xffb340;

      // Tunnel structural ceiling ribs & side portals
      if (seg.isTunnel) {
        const tStart = seg.startX - 220;
        const tEnd = seg.endX + 120;
        g.fillStyle(0x09101c, 0.9);
        g.fillRect(tStart, 0, tEnd - tStart, 54);
        g.lineStyle(2, 0x263c59, 0.8);
        for (let rx = tStart; rx <= tEnd; rx += 90) {
          g.lineBetween(rx, 0, rx, 54);
          g.fillStyle(0x38d9f5, 0.25);
          g.fillRect(rx + 28, 46, 34, 4);
        }
        // Portal frame edges
        g.fillStyle(0x1c2c44, 1);
        g.fillRect(tStart - 10, 0, 14, this.trackY + 20);
        g.fillRect(tEnd, 0, 14, this.trackY + 20);
      }

      // Geometric Proof Truss underneath segment beam
      const trussH = 26;
      const step = 48;
      g.lineStyle(2, glowColor, isAligned ? 0.85 : 0.45);
      for (let tx = seg.startX; tx < seg.endX - step; tx += step) {
        if (isAligned) {
          // Clean symmetric triangle truss
          g.lineBetween(tx, this.trackY + 18, tx + step / 2, this.trackY + 18 + trussH);
          g.lineBetween(tx + step / 2, this.trackY + 18 + trussH, tx + step, this.trackY + 18);
        } else {
          // Slightly jagged / asymmetric truss until aligned
          const jitter = ((tx / step) % 2 === 0 ? -5 : 5);
          g.lineBetween(tx, this.trackY + 18, tx + step / 2 + jitter, this.trackY + 18 + trussH - 4);
          g.lineBetween(tx + step / 2 + jitter, this.trackY + 18 + trussH - 4, tx + step, this.trackY + 18);
        }
      }
      g.lineStyle(2, glowColor, isAligned ? 0.9 : 0.5);
      g.lineBetween(seg.startX, this.trackY + 18 + trussH, seg.endX, this.trackY + 18 + trussH);

      // Glowing top rail indicator strip
      g.fillStyle(glowColor, isAligned ? 0.95 : 0.72);
      g.fillRect(seg.startX, this.trackY - 6, seg.endX - seg.startX, isAligned ? 5 : 4);

      // Entry gate vertical laser marker
      g.fillStyle(glowColor, 0.9);
      g.fillRect(seg.startX - 3, this.trackY - 28, 6, 36);
    }

    // Finish terminal marker
    if (this.routeEndX >= minX && this.routeEndX <= maxX) {
      g.fillStyle(0x34e89e, 0.95);
      g.fillRect(this.routeEndX - 4, this.trackY - 64, 8, 82);
    }

    // 3. Draw FX: Train headlight cone, underglow, distance beam, sparks
    const fx = this.fxGfx;
    fx.clear();

    const noseX = this.trainX + this.getTrainHalfWidth();
    const noseY = this.trackY - this.trainSprite.displayHeight * 0.38;

    // Maglev underglow beneath train
    const underColor = this.haltTimer > 0 ? 0xff5252 : this.boostTimer > 0 ? 0x34e89e : 0x38d9f5;
    fx.fillStyle(underColor, 0.38);
    fx.fillEllipse(this.trainX, this.trackY - 2, this.trainSprite.displayWidth * 0.92, 12);

    // Forward cyan headlight cone
    fx.fillStyle(0x38d9f5, this.inTunnel ? 0.24 : 0.11);
    fx.beginPath();
    fx.moveTo(noseX - 6, noseY - 4);
    fx.lineTo(noseX + 290, noseY - 58);
    fx.lineTo(noseX + 290, this.trackY + 16);
    fx.lineTo(noseX - 6, noseY + 8);
    fx.closePath();
    fx.fillPath();

    // Sparks
    for (const p of this.sparks) {
      const alpha = Phaser.Math.Clamp(p.life / p.maxLife, 0, 1);
      fx.fillStyle(p.color, alpha);
      fx.fillCircle(p.x, p.y, p.size * alpha);
    }

    // 4. Update Tunnel Glitch lightmap overlay
    this.renderTunnelLightmap(noseX - camX, noseY);
  }

  private renderTunnelLightmap(noseScreenX: number, noseScreenY: number): void {
    if (this.tunnelDarkness <= 0.01) {
      this.tunnelOverlayImg.setAlpha(0);
      return;
    }

    this.tunnelOverlayImg.setAlpha(1);
    const ctx = this.tunnelCanvasTex.getContext();
    const cw = this.tunnelCanvasTex.width;
    const ch = this.tunnelCanvasTex.height;
    const sx = cw / this.viewW;
    const sy = ch / this.viewH;

    ctx.clearRect(0, 0, cw, ch);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(4, 8, 16, ${this.tunnelDarkness.toFixed(3)})`;
    ctx.fillRect(0, 0, cw, ch);

    ctx.globalCompositeOperation = 'destination-out';

    // 1. Train headlight cutout
    const hx = (noseScreenX + 110) * sx;
    const hy = noseScreenY * sy;
    const hRad = Math.max(46, 220 * sx);
    const hGrad = ctx.createRadialGradient(hx, hy, 4, hx, hy, hRad);
    hGrad.addColorStop(0, 'rgba(0,0,0,0.95)');
    hGrad.addColorStop(0.55, 'rgba(0,0,0,0.55)');
    hGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.arc(hx, hy, hRad, 0, Math.PI * 2);
    ctx.fill();

    // 2. Engineer inspection spotlight around cursor / last touch
    const px = this.pointerScreenX * sx;
    const py = this.pointerScreenY * sy;
    const pRad = Math.max(36, 155 * sx);
    const pGrad = ctx.createRadialGradient(px, py, 2, px, py, pRad);
    pGrad.addColorStop(0, 'rgba(0,0,0,0.9)');
    pGrad.addColorStop(0.65, 'rgba(0,0,0,0.4)');
    pGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(px, py, pRad, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = 'source-over';
    this.tunnelCanvasTex.refresh();
  }

  private spawnSparks(x: number, y: number, count: number, color: number): void {
    for (let i = 0; i < count; i++) {
      if (this.sparks.length > 90) break;
      const angle = Phaser.Math.FloatBetween(-Math.PI * 0.9, -Math.PI * 0.1);
      const speed = Phaser.Math.FloatBetween(60, 220);
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: Phaser.Math.FloatBetween(0.28, 0.65),
        maxLife: 0.65,
        color,
        size: Phaser.Math.FloatBetween(2.2, 4.5),
      });
    }
  }

  private updateSparks(dt: number): void {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 380 * dt;
    }
  }

  private spawnFloatingText(x: number, y: number, message: string, color: string): void {
    const txt = this.add.text(x, y, message, {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color,
      stroke: '#060c14',
      strokeThickness: 4,
    }).setOrigin(0.5, 0.5).setDepth(9);

    this.tweens.add({
      targets: txt,
      y: y - 42,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private emitHud(): void {
    const statuses: SegmentStatus[] = this.segmentVisuals.map((v) => v.state.status);
    this.bus.emit('hud', {
      screen: this.screen,
      won: this.won,
      timer: this.timer,
      maxTimer: INITIAL_TIMER_SEC,
      score: this.score,
      streak: this.streak,
      bestStreak: this.bestStreak,
      currentStation: this.currentStation,
      totalStations: TOTAL_STATIONS,
      alignedCount: this.alignedCount,
      delayedCount: this.delayedCount,
      segmentStatuses: statuses,
      inTunnel: this.inTunnel,
      muted: this.audio ? this.audio.isMuted() : false,
      highScore: this.records.highScore,
      runsCleared: this.records.runsCleared,
    });
  }
}
