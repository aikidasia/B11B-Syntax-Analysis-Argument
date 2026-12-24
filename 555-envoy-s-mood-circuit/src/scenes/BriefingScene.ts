import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { DispatchDeck } from '../data/dispatches';
import { MOODS, MOOD_BY_ID } from '../data/moods';
import { EmbassyAudio } from '../systems/audio';
import {
  alignValvesToMood,
  getActiveNodePath,
  resolveConnectedMood,
} from '../systems/circuit';
import { EmbassyHud } from '../systems/hud';
import type {
  ActiveDispatch,
  FeedbackMessage,
  GameScreen,
  GameStateSnapshot,
  ValveStates,
  VerbMood,
} from '../types';

interface Point {
  x: number;
  y: number;
}

interface ChannelWidget {
  mood: VerbMood;
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  jewel: Phaser.GameObjects.Arc;
  labelText: Phaser.GameObjects.Text;
  hintText: Phaser.GameObjects.Text;
  keyBadge: Phaser.GameObjects.Text;
  hitZone: Phaser.GameObjects.Zone;
  width: number;
  height: number;
}

interface ValveWidget {
  id: 'j0' | 'j1' | 'j2' | 'j3';
  index: 0 | 1 | 2 | 3;
  sprite: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Arc;
  hitZone: Phaser.GameObjects.Zone;
  upAngle: number;
  downAngle: number;
}

interface SignalPacket {
  points: Point[];
  progress: number;
  speed: number;
  color: number;
  onArrive: () => void;
}

const SAVE_BEST_KEY = 'envoys_mood_circuit_best_score';

export class BriefingScene extends Phaser.Scene {
  private audio!: EmbassyAudio;
  private hud!: EmbassyHud;
  private deck = new DispatchDeck();

  // Simulation state
  private screen: GameScreen = 'title';
  private score = 0;
  private bestScore = 0;
  private suspicion = 0;
  private shift = 1;
  private cleared = 0;
  private attempts = 0;
  private streak = 0;
  private bestStreak = 0;
  private stamps = 0;
  private recessCharge = 100;
  private recessTimeLeft = 0;
  private paused = false;
  private valves: ValveStates = { j0: 0, j1: 0, j2: 0, j3: 0 };
  private activeDispatch: ActiveDispatch | null = null;
  private feedback: FeedbackMessage | null = null;
  private pulseClock = 0;
  private faultClock = 0;
  private routingLock = false;

  // Phaser display objects
  private bgImage!: Phaser.GameObjects.Image;
  private boardGraphics!: Phaser.GameObjects.Graphics;
  private pipeGraphics!: Phaser.GameObjects.Graphics;
  private energyGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private stampOverlaySprite!: Phaser.GameObjects.Image;
  private recessAuraSprite!: Phaser.GameObjects.Arc;
  private boardTitleText!: Phaser.GameObjects.Text;
  private intakeLabelText!: Phaser.GameObjects.Text;

  private valveWidgets: ValveWidget[] = [];
  private channelWidgets: ChannelWidget[] = [];
  private nodes: Record<string, Point> = {};
  private packets: SignalPacket[] = [];
  private sparks: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    color: number;
    size: number;
  }> = [];

  // Input / gamepad cooldowns
  private lastGamepadDir = 0;
  private lastGamepadA = false;
  private lastGamepadX = false;
  private lastGamepadY = false;

  constructor() {
    super('BriefingScene');
  }

  preload(): void {
    this.load.image('desk_bg', 'assets/backgrounds/desk_bg.png');
    this.load.image('brass_valve', 'assets/sprites/brass_valve.png');
    this.load.image('embassy_stamp', 'assets/sprites/embassy_stamp.png');
    this.load.image('recess_bell', 'assets/sprites/recess_bell.png');
  }

  create(): void {
    this.screen = 'title';
    this.paused = false;
    this.routingLock = false;
    this.packets = [];
    this.sparks = [];
    this.valveWidgets = [];
    this.channelWidgets = [];

    this.audio = new EmbassyAudio();
    this.hud = new EmbassyHud({
      onStart: () => this.startGame(),
      onRestart: () => this.restartGame(),
      onOpenRepair: () => this.openRepair(),
      onApplyRepair: (idx) => this.applyRepair(idx),
      onTransmit: () => this.transmitCurrent(),
      onTriggerRecess: () => this.triggerRecess(),
      onToggleMute: () => this.toggleMute(),
      onSelectMoodQuick: (mood) => this.routeToMood(mood),
    });

    // Load persistent best score
    loadState<number>(SAVE_BEST_KEY, 0)
      .then((val) => {
        if (Number.isFinite(val) && val > this.bestScore) {
          this.bestScore = val;
          this.syncHud();
        }
      })
      .catch(() => {});

    // Background desk image
    this.bgImage = this.add.image(0, 0, 'desk_bg').setOrigin(0.5, 0.5).setDepth(0);

    // Layered graphics for brass switchboard chassis, pipes, energy pulses, and sparks
    this.boardGraphics = this.add.graphics().setDepth(2);
    this.pipeGraphics = this.add.graphics().setDepth(4);
    this.energyGraphics = this.add.graphics().setDepth(6);
    this.fxGraphics = this.add.graphics().setDepth(20);

    this.boardTitleText = this.add
      .text(0, 0, 'MOOD CIRCUIT SWITCHBOARD', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#E5C687',
        letterSpacing: 2,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(5);

    this.intakeLabelText = this.add
      .text(0, 0, 'INTAKE', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: '#D8B978',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(7);

    // Recess golden ripple ring
    this.recessAuraSprite = this.add
      .circle(0, 0, 24, 0xf2c14e, 0)
      .setStrokeStyle(4, 0xffdf7e, 0)
      .setDepth(18);

    // Embassy wax stamp slam visual
    this.stampOverlaySprite = this.add
      .image(0, 0, 'embassy_stamp')
      .setOrigin(0.5, 0.5)
      .setDepth(25)
      .setAlpha(0)
      .setScale(0.45);

    this.createValves();
    this.createChannels();
    this.bindKeyboard();

    // Responsive layout
    this.layoutBoard(this.scale.width, this.scale.height);
    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutBoard(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);

    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
      this.audio.dispose();
    });

    this.hud.setReady();
    this.syncHud();
    this.registerWindowHandle();
  }

  private createValves(): void {
    const ids: Array<'j0' | 'j1' | 'j2' | 'j3'> = ['j0', 'j1', 'j2', 'j3'];
    ids.forEach((id, idx) => {
      const ring = this.add
        .circle(0, 0, 32, 0x000000, 0)
        .setStrokeStyle(3, 0xe5c687, 0.45)
        .setDepth(8);

      const sprite = this.add
        .image(0, 0, 'brass_valve')
        .setOrigin(0.5, 0.5)
        .setDepth(10);

      const hitZone = this.add
        .zone(0, 0, 68, 68)
        .setOrigin(0.5, 0.5)
        .setDepth(12)
        .setInteractive({ useHandCursor: true });

      hitZone.on('pointerdown', () => {
        if (this.screen !== 'playing' || this.paused) return;
        this.audio.unlockAndStartBgm();
        this.toggleValve(idx as 0 | 1 | 2 | 3);
      });

      hitZone.on('pointerover', () => {
        if (this.screen !== 'playing') return;
        ring.setStrokeStyle(3.5, 0xffdf80, 0.95);
        sprite.setScale(sprite.scaleX * 1.06);
      });

      hitZone.on('pointerout', () => {
        ring.setStrokeStyle(3, 0xe5c687, 0.45);
        this.layoutBoard(this.scale.width, this.scale.height);
      });

      this.valveWidgets.push({
        id,
        index: idx as 0 | 1 | 2 | 3,
        sprite,
        ring,
        hitZone,
        upAngle: -32,
        downAngle: 32,
      });
    });
  }

  private createChannels(): void {
    for (const meta of MOODS) {
      const container = this.add.container(0, 0).setDepth(11);
      const bg = this.add.graphics();
      const jewel = this.add
        .circle(0, 0, 9, meta.glowInt, 1)
        .setStrokeStyle(2, 0xf6e6c2, 0.9);

      const labelText = this.add
        .text(0, 0, meta.label, {
          fontFamily: 'Spectral, Georgia, serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#FDF7E7',
        })
        .setOrigin(0, 0.5);

      const hintText = this.add
        .text(0, 0, meta.shortHint, {
          fontFamily: 'Spectral, Georgia, serif',
          fontSize: '12px',
          color: '#E6D9BE',
        })
        .setOrigin(0, 0.5);

      const keyBadge = this.add
        .text(0, 0, meta.keyHint, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '12px',
          color: '#F5DFB0',
        })
        .setOrigin(0.5, 0.5);

      const hitZone = this.add
        .zone(0, 0, 180, 56)
        .setOrigin(0.5, 0.5)
        .setInteractive({ useHandCursor: true });

      container.add([bg, jewel, labelText, hintText, keyBadge, hitZone]);

      hitZone.on('pointerdown', () => {
        if (this.screen !== 'playing' || this.paused) return;
        this.audio.unlockAndStartBgm();
        this.routeToMood(meta.id);
      });

      hitZone.on('pointerover', () => {
        if (this.screen !== 'playing') return;
        container.setScale(1.03);
      });

      hitZone.on('pointerout', () => {
        container.setScale(1.0);
      });

      this.channelWidgets.push({
        mood: meta.id,
        container,
        bg,
        jewel,
        labelText,
        hintText,
        keyBadge,
        hitZone,
        width: 180,
        height: 56,
      });
    }
  }

  private bindKeyboard(): void {
    const kb = this.input.keyboard;
    if (!kb) return;

    kb.on('keydown', (ev: KeyboardEvent) => {
      if (this.screen === 'title') {
        if (ev.code === 'Enter' || ev.code === 'Space') {
          ev.preventDefault();
          this.startGame();
        }
        return;
      }

      if (this.screen === 'gameover') {
        if (ev.code === 'Enter' || ev.code === 'Space') {
          ev.preventDefault();
          this.restartGame();
        }
        return;
      }

      if (this.screen !== 'playing' || this.paused) return;

      if (ev.key >= '1' && ev.key <= '5') {
        const idx = Number(ev.key) - 1;
        this.audio.unlockAndStartBgm();
        this.routeToMood(MOODS[idx].id);
      } else if (ev.code === 'Enter') {
        this.audio.unlockAndStartBgm();
        this.transmitCurrent();
      } else if (ev.code === 'KeyR') {
        this.audio.unlockAndStartBgm();
        this.triggerRecess();
      } else if (ev.code === 'KeyE' || ev.code === 'Space') {
        if (this.activeDispatch?.card.repair && !this.activeDispatch.repaired) {
          ev.preventDefault();
          this.openRepair();
        }
      } else if (ev.code === 'KeyM') {
        this.toggleMute();
      }
    });
  }

  private layoutBoard(width: number, height: number): void {
    // Aspect-fill mahogany desk background
    const bgTex = this.textures.get('desk_bg').getSourceImage() as HTMLImageElement;
    const bgW = bgTex?.width || 2048;
    const bgH = bgTex?.height || 1024;
    const scale = Math.max(width / bgW, height / bgH);
    this.bgImage.setPosition(width / 2, height / 2).setScale(scale);

    // Reserve top HUD bar and left parchment card zone so nothing overlaps
    const compact = width < 920 || height < 500;
    const topSafe = compact ? 64 : 84;
    const bottomSafe = compact ? 14 : 24;
    const rightSafe = compact ? 14 : 28;
    const leftReserve = Math.min(
      Math.max(width * (compact ? 0.37 : 0.39), compact ? 290 : 350),
      470,
    );

    const boardX = leftReserve + (compact ? 10 : 20);
    const boardY = topSafe + (compact ? 6 : 12);
    const boardW = Math.max(260, width - boardX - rightSafe);
    const boardH = Math.max(260, height - boardY - bottomSafe);

    // Draw recessed brass switchboard plate
    this.boardGraphics.clear();
    this.boardGraphics.fillStyle(0x0c1614, 0.72);
    this.boardGraphics.fillRoundedRect(boardX, boardY, boardW, boardH, 14);
    this.boardGraphics.lineStyle(2.5, 0xc79c4c, 0.78);
    this.boardGraphics.strokeRoundedRect(boardX, boardY, boardW, boardH, 14);
    this.boardGraphics.lineStyle(1, 0xf2d99b, 0.28);
    this.boardGraphics.strokeRoundedRect(
      boardX + 5,
      boardY + 5,
      boardW - 10,
      boardH - 10,
      10,
    );

    // Corner brass rivets
    const rivets = [
      [boardX + 14, boardY + 14],
      [boardX + boardW - 14, boardY + 14],
      [boardX + 14, boardY + boardH - 14],
      [boardX + boardW - 14, boardY + boardH - 14],
    ];
    for (const [rx, ry] of rivets) {
      this.boardGraphics.fillStyle(0xd4a957, 0.85);
      this.boardGraphics.fillCircle(rx, ry, 4);
      this.boardGraphics.fillStyle(0x4a3515, 0.8);
      this.boardGraphics.fillCircle(rx + 1, ry + 1, 1.5);
    }

    this.boardTitleText
      .setPosition(boardX + boardW * 0.5, boardY + (compact ? 16 : 20))
      .setFontSize(compact ? '10px' : '12px');

    // Compute node coordinates inside the switchboard
    const innerTop = boardY + (compact ? 30 : 38);
    const innerBottom = boardY + boardH - (compact ? 14 : 20);
    const innerH = innerBottom - innerTop;

    const channelW = Math.min(compact ? 176 : 210, boardW * 0.41);
    const channelH = Math.min(compact ? 48 : 66, (innerH - 28) / 5);
    const chCenterX = boardX + boardW - channelW / 2 - (compact ? 10 : 18);
    const chPortX = chCenterX - channelW / 2;

    const rowY = (i: number) =>
      innerTop + channelH / 2 + i * ((innerH - channelH) / 4);

    for (let i = 0; i < 5; i++) {
      this.nodes[`ch_${i}`] = { x: chPortX, y: rowY(i) };
    }

    const intakeX = boardX + (compact ? 22 : 34);
    const j0X = boardX + (chPortX - boardX) * 0.26;
    const j1X = boardX + (chPortX - boardX) * 0.56;
    const j2X = boardX + (chPortX - boardX) * 0.8;
    const j3X = boardX + (chPortX - boardX) * 0.64;

    this.nodes['intake'] = { x: intakeX, y: rowY(2) };
    this.nodes['j0'] = { x: j0X, y: rowY(2) };
    this.nodes['j1'] = { x: j1X, y: (rowY(0) + rowY(1.5)) / 2 };
    this.nodes['j2'] = { x: j2X, y: (rowY(1) + rowY(2)) / 2 };
    this.nodes['j3'] = { x: j3X, y: (rowY(3) + rowY(4)) / 2 };

    this.intakeLabelText
      .setPosition(intakeX + 6, rowY(2) + (compact ? 22 : 28))
      .setFontSize(compact ? '9px' : '11px');

    // Position brass valves and compute pointer angles toward their upper/lower targets
    const valveDisplayPx = Math.min(compact ? 46 : 62, channelH * 0.95);
    const valveScale = valveDisplayPx / 256;

    const valveTargets: Record<'j0' | 'j1' | 'j2' | 'j3', [string, string]> = {
      j0: ['j1', 'j3'],
      j1: ['ch_0', 'j2'],
      j2: ['ch_1', 'ch_2'],
      j3: ['ch_3', 'ch_4'],
    };

    for (const vw of this.valveWidgets) {
      const p = this.nodes[vw.id];
      const [upId, downId] = valveTargets[vw.id];
      const pUp = this.nodes[upId];
      const pDown = this.nodes[downId];

      vw.upAngle = Phaser.Math.RadToDeg(
        Phaser.Math.Angle.Between(p.x, p.y, pUp.x, pUp.y),
      );
      vw.downAngle = Phaser.Math.RadToDeg(
        Phaser.Math.Angle.Between(p.x, p.y, pDown.x, pDown.y),
      );

      vw.sprite.setPosition(p.x, p.y).setScale(valveScale);
      vw.ring.setPosition(p.x, p.y).setRadius(valveDisplayPx * 0.52);
      vw.hitZone
        .setPosition(p.x, p.y)
        .setSize(Math.max(52, valveDisplayPx * 1.15), Math.max(52, valveDisplayPx * 1.15));

      const targetAngle =
        this.valves[vw.id] === 0 ? vw.upAngle : vw.downAngle;
      vw.sprite.setAngle(targetAngle);
    }

    // Position 5 Mood Channel badges
    this.channelWidgets.forEach((cw, i) => {
      const cy = rowY(i);
      cw.width = channelW;
      cw.height = channelH;
      cw.container.setPosition(chCenterX, cy);
      cw.jewel.setPosition(-channelW / 2 + 16, 0).setRadius(compact ? 6.5 : 8.5);
      cw.labelText
        .setPosition(-channelW / 2 + 28, compact ? -7 : -9)
        .setFontSize(compact ? '11px' : '15px');
      cw.hintText
        .setPosition(-channelW / 2 + 28, compact ? 9 : 11)
        .setFontSize(compact ? '9.5px' : '12px');
      cw.keyBadge
        .setPosition(channelW / 2 - 16, 0)
        .setFontSize(compact ? '11px' : '12px');
      cw.hitZone.setSize(channelW, Math.max(46, channelH));
    });

    this.stampOverlaySprite.setPosition(
      leftReserve * 0.52,
      boardY + boardH * 0.48,
    );
    this.recessAuraSprite.setPosition(width * 0.5, height * 0.5);

    this.redrawChannels();
    this.redrawPipes();
  }

  private redrawChannels(): void {
    const selected = resolveConnectedMood(this.valves);
    for (const cw of this.channelWidgets) {
      const meta = MOOD_BY_ID[cw.mood];
      const active = cw.mood === selected;
      const w = cw.width;
      const h = cw.height;

      cw.bg.clear();
      cw.bg.fillStyle(active ? meta.colorInt : 0x16211f, active ? 0.94 : 0.86);
      cw.bg.fillRoundedRect(-w / 2, -h / 2, w, h, 8);
      cw.bg.lineStyle(
        active ? 2.5 : 1.5,
        active ? meta.glowInt : 0x9b7e49,
        active ? 1 : 0.65,
      );
      cw.bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 8);

      // Key badge pill
      cw.bg.fillStyle(0x0b1210, 0.65);
      cw.bg.fillRoundedRect(w / 2 - 26, -11, 20, 22, 4);
      cw.bg.lineStyle(1, meta.glowInt, active ? 0.9 : 0.45);
      cw.bg.strokeRoundedRect(w / 2 - 26, -11, 20, 22, 4);

      cw.jewel.setFillStyle(meta.glowInt, active ? 1 : 0.55);
      cw.jewel.setScale(active ? 1.15 : 0.95);
    }
  }

  private getEdgePolyline(fromId: string, toId: string): Point[] {
    const a = this.nodes[fromId];
    const b = this.nodes[toId];
    if (!a || !b) return [];
    const midX = a.x + (b.x - a.x) * 0.48;
    return [a, { x: midX, y: a.y }, { x: midX, y: b.y }, b];
  }

  private redrawPipes(): void {
    this.pipeGraphics.clear();
    const edges: Array<[string, string]> = [
      ['intake', 'j0'],
      ['j0', 'j1'],
      ['j0', 'j3'],
      ['j1', 'ch_0'],
      ['j1', 'j2'],
      ['j2', 'ch_1'],
      ['j2', 'ch_2'],
      ['j3', 'ch_3'],
      ['j3', 'ch_4'],
    ];

    const activePath = getActiveNodePath(this.valves);
    const activeEdgeSet = new Set<string>();
    for (let i = 0; i < activePath.length - 1; i++) {
      activeEdgeSet.add(`${activePath[i]}->${activePath[i + 1]}`);
    }

    const selectedMood = resolveConnectedMood(this.valves);
    const moodColor = MOOD_BY_ID[selectedMood].glowInt;
    const hasFault = Boolean(
      this.screen === 'playing' &&
        this.activeDispatch?.card.repair &&
        !this.activeDispatch.repaired,
    );

    // Draw inactive pipes first, then active path on top
    for (const [u, v] of edges) {
      const pts = this.getEdgePolyline(u, v);
      if (pts.length < 2) continue;
      const isActive = activeEdgeSet.has(`${u}->${v}`);

      // Outer brushed brass pipe casing
      this.strokePolyline(
        this.pipeGraphics,
        pts,
        isActive ? 11 : 9,
        isActive ? 0x9c7634 : 0x524023,
        0.95,
      );
      // Inner glass tube core
      this.strokePolyline(
        this.pipeGraphics,
        pts,
        isActive ? 5.5 : 4,
        isActive ? (hasFault && u === 'intake' ? 0xff7b47 : moodColor) : 0x1b2624,
        isActive ? 0.92 : 0.85,
      );
    }

    // Intake brass socket cap
    const intake = this.nodes['intake'];
    if (intake) {
      this.pipeGraphics.fillStyle(0xc99c4a, 1);
      this.pipeGraphics.fillCircle(intake.x, intake.y, 13);
      this.pipeGraphics.fillStyle(hasFault ? 0xff5a36 : moodColor, 1);
      this.pipeGraphics.fillCircle(intake.x, intake.y, 7);
    }
  }

  private strokePolyline(
    g: Phaser.GameObjects.Graphics,
    pts: Point[],
    width: number,
    color: number,
    alpha: number,
  ): void {
    g.lineStyle(width, color, alpha);
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      g.lineTo(pts[i].x, pts[i].y);
    }
    g.strokePath();
  }

  private getFullActivePolyline(): Point[] {
    const nodeIds = getActiveNodePath(this.valves);
    const all: Point[] = [];
    for (let i = 0; i < nodeIds.length - 1; i++) {
      const seg = this.getEdgePolyline(nodeIds[i], nodeIds[i + 1]);
      for (let j = i === 0 ? 0 : 1; j < seg.length; j++) {
        all.push(seg[j]);
      }
    }
    return all;
  }

  private samplePolyline(pts: Point[], t: number): Point {
    if (pts.length === 0) return { x: 0, y: 0 };
    if (pts.length === 1) return pts[0];
    let total = 0;
    const lens: number[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const d = Phaser.Math.Distance.Between(
        pts[i].x,
        pts[i].y,
        pts[i + 1].x,
        pts[i + 1].y,
      );
      lens.push(d);
      total += d;
    }
    let dist = Phaser.Math.Clamp(t, 0, 1) * total;
    for (let i = 0; i < lens.length; i++) {
      if (dist <= lens[i] || i === lens.length - 1) {
        const ratio = lens[i] > 0 ? dist / lens[i] : 0;
        return {
          x: Phaser.Math.Linear(pts[i].x, pts[i + 1].x, ratio),
          y: Phaser.Math.Linear(pts[i].y, pts[i + 1].y, ratio),
        };
      }
      dist -= lens[i];
    }
    return pts[pts.length - 1];
  }

  // ====================
  // GAMEPLAY ACTIONS
  // ====================

  startGame(): void {
    this.audio.unlockAndStartBgm();
    this.deck.reset();
    this.screen = 'playing';
    this.score = 0;
    this.suspicion = 0;
    this.shift = 1;
    this.cleared = 0;
    this.attempts = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.stamps = 0;
    this.recessCharge = 100;
    this.recessTimeLeft = 0;
    this.routingLock = false;
    this.packets = [];
    this.feedback = {
      kind: 'info',
      title: 'BRIEFING OPENED',
      detail: 'Route each dispatch to its matching verb mood channel.',
      timestamp: Date.now(),
    };

    this.valves = { j0: 0, j1: 0, j2: 0, j3: 0 };
    this.animateValvesToCurrent();
    this.dealNextDispatch();
    this.redrawChannels();
    this.redrawPipes();
    this.syncHud();
  }

  restartGame(): void {
    this.startGame();
  }

  private dealNextDispatch(): void {
    const card = this.deck.next(this.shift);
    this.activeDispatch = {
      card,
      repaired: !card.repair,
      repairOpen: false,
      resolvedFaultText: null,
    };
    this.audio.playSfx('paper_slide', 0.72);
    this.hud.pulseCardDeal();
    this.redrawPipes();
    this.syncHud();
  }

  toggleValve(valveIndex: 0 | 1 | 2 | 3): void {
    if (this.screen !== 'playing' || this.paused) return;
    const keys: Array<'j0' | 'j1' | 'j2' | 'j3'> = ['j0', 'j1', 'j2', 'j3'];
    const key = keys[valveIndex];
    this.valves[key] = this.valves[key] === 0 ? 1 : 0;
    this.audio.playSfx('brass_click', 0.8);
    this.animateValvesToCurrent();
    this.redrawChannels();
    this.redrawPipes();
    this.syncHud();
  }

  routeToMood(mood: VerbMood): void {
    if (this.screen !== 'playing' || this.paused || this.routingLock) return;
    this.valves = alignValvesToMood(this.valves, mood);
    this.audio.playSfx('brass_click', 0.72);
    this.animateValvesToCurrent();
    this.redrawChannels();
    this.redrawPipes();
    this.transmitCurrent();
  }

  openRepair(): void {
    if (this.screen !== 'playing' || !this.activeDispatch) return;
    if (!this.activeDispatch.card.repair || this.activeDispatch.repaired) return;
    this.activeDispatch.repairOpen = !this.activeDispatch.repairOpen;
    this.audio.playSfx('brass_click', 0.55);
    this.syncHud();
  }

  applyRepair(optionIndex: number): void {
    if (this.screen !== 'playing' || !this.activeDispatch) return;
    const rep = this.activeDispatch.card.repair;
    if (!rep || this.activeDispatch.repaired) return;

    if (optionIndex === rep.correctIndex) {
      this.activeDispatch.repaired = true;
      this.activeDispatch.repairOpen = false;
      this.activeDispatch.resolvedFaultText = rep.options[optionIndex];
      this.score += 50;
      this.audio.playSfx('repair_snap', 0.82);
      this.feedback = {
        kind: 'success',
        title: 'MOOD SHIFT REPAIRED (+50)',
        detail: rep.repairHint,
        timestamp: Date.now(),
      };
      const intake = this.nodes['intake'];
      if (intake) this.spawnSparks(intake.x, intake.y, 0x4ce0a8, 12);
    } else {
      this.suspicion = Math.min(100, this.suspicion + 8);
      this.audio.playSfx('misroute_buzz', 0.7);
      this.cameras.main.shake(140, 0.004);
      this.feedback = {
        kind: 'error',
        title: 'REPAIR MISMATCH (+8% SUSPICION)',
        detail: rep.repairHint,
        timestamp: Date.now(),
      };
      this.checkGameOver();
    }
    this.redrawPipes();
    this.syncHud();
  }

  transmitCurrent(): void {
    if (
      this.screen !== 'playing' ||
      this.paused ||
      this.routingLock ||
      !this.activeDispatch
    ) {
      return;
    }

    const active = this.activeDispatch;
    const chosenMood = resolveConnectedMood(this.valves);

    // Check if card still has an unrepaired broken mood shift
    if (active.card.repair && !active.repaired) {
      this.attempts += 1;
      this.streak = 0;
      this.suspicion = Math.min(100, this.suspicion + 15);
      active.repairOpen = true;
      this.audio.playSfx('misroute_buzz', 0.82);
      this.cameras.main.shake(180, 0.006);
      this.hud.pulseCardStamp('rejected');
      const intake = this.nodes['intake'];
      if (intake) this.spawnSparks(intake.x, intake.y, 0xff5a36, 16);
      this.feedback = {
        kind: 'error',
        title: 'BROKEN MOOD SHIFT UNREPAIRED (+15%)',
        detail: 'Repair the red highlighted clause before routing this dispatch.',
        timestamp: Date.now(),
      };
      this.checkGameOver();
      this.syncHud();
      return;
    }

    // Launch glowing signal packet along the brass pipe circuit
    const pts = this.getFullActivePolyline();
    const color = MOOD_BY_ID[chosenMood].glowInt;
    this.routingLock = true;

    this.packets.push({
      points: pts,
      progress: 0,
      speed: 3.4, // completes in ~0.29s
      color,
      onArrive: () => {
        this.routingLock = false;
        this.resolveTransmission(active, chosenMood);
      },
    });
  }

  private resolveTransmission(
    active: ActiveDispatch,
    chosenMood: VerbMood,
  ): void {
    if (this.screen !== 'playing') return;
    this.attempts += 1;
    const target = active.card.mood;
    const endNode = this.nodes[`ch_${MOOD_BY_ID[chosenMood].index}`];

    if (chosenMood === target) {
      this.cleared += 1;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);

      const repairBonus = active.card.repair ? 40 : 0;
      const streakBonus = Math.min(this.streak - 1, 6) * 20;
      const stampBonus = this.stamps * 15;
      const gained = 100 + repairBonus + streakBonus + stampBonus;
      this.score += gained;

      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        saveState(SAVE_BEST_KEY, this.bestScore).catch(() => {});
      }

      // Earn an Official Embassy Stamp every 3 consecutive clearances (up to 5)
      let earnedStamp = false;
      if (this.streak > 0 && this.streak % 3 === 0 && this.stamps < 5) {
        this.stamps += 1;
        earnedStamp = true;
      }

      // Recharge Emergency Recess (+25% per clean clearance)
      this.recessCharge = Math.min(100, this.recessCharge + 25);

      // Slight tension relief on streaks
      if (this.streak >= 3) {
        this.suspicion = Math.max(0, this.suspicion - 4);
      }

      // Advance shift every 5 cleared dispatches
      const nextShift = 1 + Math.floor(this.cleared / 5);
      const shiftUp = nextShift > this.shift;
      this.shift = nextShift;

      this.audio.playSfx('stamp_thud', 0.85);
      this.audio.playSfx('route_chime', 0.72);
      this.playStampSlam();
      this.hud.pulseCardStamp('cleared');

      if (endNode) {
        this.spawnSparks(endNode.x, endNode.y, MOOD_BY_ID[target].glowInt, 20);
      }

      let title = `CLEARED +${gained}`;
      if (earnedStamp) title += ' • EMBASSY STAMP EARNED!';
      else if (shiftUp) title += ` • SHIFT ${this.shift} BEGINS`;

      this.feedback = {
        kind: 'success',
        title,
        detail: active.card.explanation,
        timestamp: Date.now(),
      };

      this.dealNextDispatch();
    } else {
      this.streak = 0;
      this.suspicion = Math.min(100, this.suspicion + 18);
      this.audio.playSfx('misroute_buzz', 0.85);
      this.cameras.main.shake(200, 0.007);
      this.hud.pulseCardStamp('rejected');

      if (endNode) {
        this.spawnSparks(endNode.x, endNode.y, 0xff4b4b, 18);
      }

      this.feedback = {
        kind: 'error',
        title: `MISROUTED TO ${MOOD_BY_ID[chosenMood].label} (+18%)`,
        detail: `Expected ${MOOD_BY_ID[target].label}: ${active.card.explanation}`,
        timestamp: Date.now(),
      };

      if (!this.checkGameOver()) {
        this.syncHud();
      }
    }
  }

  triggerRecess(): void {
    if (this.screen !== 'playing' || this.paused) return;
    if (this.recessCharge < 100 || this.recessTimeLeft > 0) return;

    this.recessCharge = 0;
    this.recessTimeLeft = 6.0;
    this.suspicion = Math.max(0, this.suspicion - 28);
    this.audio.playSfx('recess_bell', 0.85);

    this.recessAuraSprite.setScale(0.5).setAlpha(0.9);
    this.recessAuraSprite.setStrokeStyle(5, 0xffdf7e, 0.9);
    this.tweens.add({
      targets: this.recessAuraSprite,
      scale: 16,
      alpha: 0,
      duration: 900,
      ease: 'Cubic.easeOut',
    });

    this.feedback = {
      kind: 'recess',
      title: 'EMERGENCY RECESS CALLED (-28% SUSPICION)',
      detail: 'Diplomatic timeout active — suspicion paused for 6 seconds.',
      timestamp: Date.now(),
    };
    this.syncHud();
  }

  toggleMute(): void {
    this.audio.toggleMute();
    this.syncHud();
  }

  private playStampSlam(): void {
    this.tweens.killTweensOf(this.stampOverlaySprite);
    this.stampOverlaySprite
      .setAlpha(0.95)
      .setScale(1.15)
      .setAngle(Phaser.Math.Between(-12, 12));
    this.tweens.add({
      targets: this.stampOverlaySprite,
      scale: 0.44,
      duration: 140,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: this.stampOverlaySprite,
          alpha: 0,
          delay: 260,
          duration: 300,
        });
      },
    });
  }

  private animateValvesToCurrent(): void {
    for (const vw of this.valveWidgets) {
      const targetAngle =
        this.valves[vw.id] === 0 ? vw.upAngle : vw.downAngle;
      this.tweens.killTweensOf(vw.sprite);
      this.tweens.add({
        targets: vw.sprite,
        angle: targetAngle,
        duration: 130,
        ease: 'Back.easeOut',
      });
    }
  }

  private spawnSparks(
    x: number,
    y: number,
    color: number,
    count: number,
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 140;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        color,
        size: 2.5 + Math.random() * 2.5,
      });
    }
  }

  private checkGameOver(): boolean {
    if (this.suspicion >= 100 && this.screen === 'playing') {
      this.suspicion = 100;
      this.screen = 'gameover';
      this.routingLock = false;
      this.packets = [];
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        saveState(SAVE_BEST_KEY, this.bestScore).catch(() => {});
      }
      this.syncHud();
      return true;
    }
    return false;
  }

  // ====================
  // SIMULATION LOOP
  // ====================

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.1);
    this.pollGamepad();
    this.stepSimulation(dt);
  }

  stepSimulation(dt: number): void {
    this.pulseClock += dt;
    this.faultClock += dt;

    if (this.screen === 'playing' && !this.paused) {
      if (this.recessTimeLeft > 0) {
        this.recessTimeLeft = Math.max(0, this.recessTimeLeft - dt);
      } else {
        // Passive suspicion rise: gentle on Shift 1, escalates with Shift, slowed by Embassy Stamps
        const baseRate = 1.65 + (this.shift - 1) * 0.55;
        const stampMitigation = 1 - this.stamps * 0.12; // up to 60% slower at 5 stamps
        this.suspicion = Math.min(
          100,
          this.suspicion + baseRate * stampMitigation * dt,
        );
        this.checkGameOver();
      }

      // Gentle passive recess charge trickle
      if (this.recessTimeLeft <= 0 && this.recessCharge < 100) {
        this.recessCharge = Math.min(100, this.recessCharge + dt * 2.5);
      }
    }

    // Advance signal packets
    for (let i = this.packets.length - 1; i >= 0; i--) {
      const p = this.packets[i];
      p.progress += dt * p.speed;
      if (p.progress >= 1) {
        const cb = p.onArrive;
        this.packets.splice(i, 1);
        cb();
      }
    }

    // Advance sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.94;
      s.vy *= 0.94;
      s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }

    this.renderLiveEnergy();
    this.syncHud();
  }

  private renderLiveEnergy(): void {
    this.energyGraphics.clear();
    this.fxGraphics.clear();

    const pts = this.getFullActivePolyline();
    if (pts.length >= 2) {
      const selectedMood = resolveConnectedMood(this.valves);
      const glow = MOOD_BY_ID[selectedMood].glowInt;
      const hasFault = Boolean(
        this.screen === 'playing' &&
          this.activeDispatch?.card.repair &&
          !this.activeDispatch.repaired,
      );

      // 3 continuous luminous pulses flowing along the active brass circuit
      for (let i = 0; i < 3; i++) {
        const t = (this.pulseClock * 0.42 + i / 3) % 1;
        const pos = this.samplePolyline(pts, t);
        const col = hasFault && t < 0.25 ? 0xff6b3d : glow;
        this.energyGraphics.fillStyle(col, 0.35);
        this.energyGraphics.fillCircle(pos.x, pos.y, 8);
        this.energyGraphics.fillStyle(0xffffff, 0.92);
        this.energyGraphics.fillCircle(pos.x, pos.y, 3.2);
      }

      // Pulsing amber fault ring on intake port when repair is required
      if (hasFault) {
        const intake = this.nodes['intake'];
        if (intake) {
          const r = 14 + Math.sin(this.faultClock * 9) * 4;
          this.energyGraphics.lineStyle(2.5, 0xff6b3d, 0.85);
          this.energyGraphics.strokeCircle(intake.x, intake.y, r);
        }
      }
    }

    // Active traveling dispatch signal packets
    for (const pkt of this.packets) {
      const pos = this.samplePolyline(pkt.points, pkt.progress);
      this.fxGraphics.fillStyle(pkt.color, 0.4);
      this.fxGraphics.fillCircle(pos.x, pos.y, 16);
      this.fxGraphics.fillStyle(pkt.color, 0.95);
      this.fxGraphics.fillCircle(pos.x, pos.y, 9);
      this.fxGraphics.fillStyle(0xffffff, 1);
      this.fxGraphics.fillCircle(pos.x, pos.y, 4.5);
    }

    // Sparks
    for (const s of this.sparks) {
      const a = Phaser.Math.Clamp(s.life / s.maxLife, 0, 1);
      this.fxGraphics.fillStyle(s.color, a);
      this.fxGraphics.fillCircle(s.x, s.y, s.size * a);
    }
  }

  private pollGamepad(): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    const aDown = Boolean(pad.buttons[0]?.pressed);
    const xDown = Boolean(pad.buttons[2]?.pressed);
    const yDown = Boolean(pad.buttons[3]?.pressed);

    if (this.screen === 'title' && aDown && !this.lastGamepadA) {
      this.startGame();
    } else if (this.screen === 'gameover' && aDown && !this.lastGamepadA) {
      this.restartGame();
    } else if (this.screen === 'playing' && !this.paused) {
      const axisY = pad.axes[1] ?? 0;
      const up = Boolean(pad.buttons[12]?.pressed) || axisY < -0.5;
      const down = Boolean(pad.buttons[13]?.pressed) || axisY > 0.5;
      const dir = up ? -1 : down ? 1 : 0;

      if (dir !== 0 && dir !== this.lastGamepadDir) {
        const curIdx = MOOD_BY_ID[resolveConnectedMood(this.valves)].index;
        const nextIdx = (curIdx + dir + MOODS.length) % MOODS.length;
        this.valves = alignValvesToMood(this.valves, MOODS[nextIdx].id);
        this.audio.playSfx('brass_click', 0.72);
        this.animateValvesToCurrent();
        this.redrawChannels();
        this.redrawPipes();
        this.syncHud();
      }
      this.lastGamepadDir = dir;

      if (aDown && !this.lastGamepadA) {
        this.transmitCurrent();
      }
      if (xDown && !this.lastGamepadX) {
        this.openRepair();
      }
      if (yDown && !this.lastGamepadY) {
        this.triggerRecess();
      }
    }

    this.lastGamepadA = aDown;
    this.lastGamepadX = xDown;
    this.lastGamepadY = yDown;
  }

  // ====================
  // STATE SNAPSHOT & HANDLE
  // ====================

  getStateSnapshot(): GameStateSnapshot {
    const selectedMood = resolveConnectedMood(this.valves);
    const chPos = this.nodes[`ch_${MOOD_BY_ID[selectedMood].index}`] ?? {
      x: 0,
      y: 0,
    };
    return {
      screen: this.screen,
      score: this.score,
      bestScore: this.bestScore,
      lives: Math.max(0, Math.ceil((100 - this.suspicion) / 20)),
      suspicion: Number(this.suspicion.toFixed(2)),
      shift: this.shift,
      cleared: this.cleared,
      attempts: this.attempts,
      streak: this.streak,
      bestStreak: this.bestStreak,
      stamps: this.stamps,
      recessCharge: Number(this.recessCharge.toFixed(1)),
      recessTimeLeft: Number(this.recessTimeLeft.toFixed(2)),
      selectedMood,
      valves: { ...this.valves },
      activeDispatch: this.activeDispatch
        ? {
            ...this.activeDispatch,
          }
        : null,
      muted: this.audio.isMuted(),
      paused: this.paused,
      player: {
        x: Math.round(chPos.x),
        y: Math.round(chPos.y),
        selectedMood,
        stamps: this.stamps,
      },
    };
  }

  private syncHud(): void {
    const snap = this.getStateSnapshot();
    this.hud.render(snap, this.feedback);
    if (window.game) {
      window.game.state = snap;
    }
  }

  private registerWindowHandle(): void {
    window.game = {
      state: this.getStateSnapshot(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(dt);
        }
      },
      startGame: () => this.startGame(),
      restartGame: () => this.restartGame(),
      routeToMood: (mood) => this.routeToMood(mood),
      toggleValve: (idx) => this.toggleValve(idx),
      transmitCurrent: () => this.transmitCurrent(),
      openRepair: () => this.openRepair(),
      applyRepair: (idx) => this.applyRepair(idx),
      triggerRecess: () => this.triggerRecess(),
      toggleMute: () => this.toggleMute(),
      pause: () => {
        this.paused = true;
        this.syncHud();
      },
      resume: () => {
        this.paused = false;
        this.syncHud();
      },
    };
  }
}
