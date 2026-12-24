import Phaser from 'phaser';
import {
  BLUEPRINTS,
  CONNECTORS,
  evaluateSpan,
  formatClauseForSlot,
  getPieceById,
} from './blueprints';
import type {
  BlueprintLevel,
  ConnectorId,
  GamePhase,
  JointVisualState,
  SpanEvaluation,
} from './types';

interface SlotRect {
  index: number;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

interface JointPos {
  index: number;
  x: number;
  y: number;
  radius: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
}

interface FallingGirder {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  isInd: boolean;
}

export interface BridgeSceneCallbacks {
  onSlotClick: (slotIndex: number) => void;
  onJointClick: (jointIndex: number, screenX: number, screenY: number) => void;
  onFractureHit: (jointIndex: number, message: string) => void;
  onCollapseHit: (reason: string) => void;
  onStressTestPassed: () => void;
  onPlaySfx: (
    key: 'snap' | 'laser_scan' | 'rumble' | 'fracture' | 'titanium_fuse' | 'pass_fanfare' | 'collapse'
  ) => void;
}

export class BridgeScene extends Phaser.Scene {
  private callbacks!: BridgeSceneCallbacks;

  private blueprint: BlueprintLevel = BLUEPRINTS[0];
  private phase: GamePhase = 'title';
  private placedIds: (string | null)[] = [];
  private jointConnectors: ConnectorId[] = [];
  private jointStates: JointVisualState[] = [];
  private selectedPieceId: string | null = null;
  private scannerActive = false;

  // Layout geometry
  private deckY = 300;
  private spanLeftX = 160;
  private spanRightX = 960;
  private slotRects: SlotRect[] = [];
  private jointPositions: JointPos[] = [];

  // Graphics layers
  private bgGfx!: Phaser.GameObjects.Graphics;
  private bridgeGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private textLayer!: Phaser.GameObjects.Container;
  private truck!: Phaser.GameObjects.Image;

  // Dynamic text labels rebuilt cleanly on state/layout change
  private dynamicTexts: Phaser.GameObjects.Text[] = [];

  // Animation / simulation state
  private elapsed = 0;
  private scanProgress = 0;
  private truckX = 80;
  private truckY = 300;
  private truckActive = false;
  private truckSpeed = 240;
  private truckTargetStopX = 0;
  private truckOutcome: 'none' | 'pass' | 'fracture' | 'collapse' = 'none';
  private truckFlawJoint = -1;
  private truckFlawMsg = '';
  private truckCollapseReason = '';
  private truckRumbleCooldown = 0;
  private passGlow = 0;
  private shakeTime = 0;
  private shakeIntensity = 0;

  private particles: SparkParticle[] = [];
  private fallingGirders: FallingGirder[] = [];
  private isPaused = false;

  constructor() {
    super({ key: 'BridgeScene' });
  }

  setCallbacks(cb: BridgeSceneCallbacks): void {
    this.callbacks = cb;
  }

  preload(): void {
    if (!this.textures.exists('test_truck')) {
      this.load.image('test_truck', 'assets/sprites/test_truck.png');
    }
  }

  create(): void {
    this.elapsed = 0;
    this.particles = [];
    this.fallingGirders = [];
    this.dynamicTexts = [];

    this.bgGfx = this.add.graphics().setDepth(0);
    this.bridgeGfx = this.add.graphics().setDepth(10);
    this.textLayer = this.add.container(0, 0).setDepth(20);
    this.fxGfx = this.add.graphics().setDepth(35);

    this.truck = this.add
      .image(80, 300, 'test_truck')
      .setOrigin(0.5, 0.96)
      .setDepth(25)
      .setVisible(false);

    this.computeLayout();
    this.setupPointerInput();

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
    });

    this.rebuildStaticAndLabels();
  }

  private handleResize = (): void => {
    if (!this.sys || !this.sys.isActive()) return;
    this.computeLayout();
    this.rebuildStaticAndLabels();
  };

  private setupPointerInput(): void {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.phase === 'title' || this.phase === 'classify' || this.phase === 'testing') {
        return;
      }
      const px = pointer.x;
      const py = pointer.y;

      // 1. Check joint nodes first (higher priority than slots)
      for (const jp of this.jointPositions) {
        const dist = Math.hypot(px - jp.x, py - jp.y);
        if (dist <= jp.radius + 14) {
          this.callbacks?.onJointClick(jp.index, jp.x, jp.y);
          return;
        }
      }

      // 2. Check slots (only in assemble phase)
      if (this.phase === 'assemble') {
        for (const sr of this.slotRects) {
          if (px >= sr.x && px <= sr.x + sr.w && py >= sr.y - 12 && py <= sr.y + sr.h + 12) {
            this.callbacks?.onSlotClick(sr.index);
            return;
          }
        }
      }
    });
  }

  /** Called by HTML drag-and-drop when dropping a piece onto the canvas. */
  getSlotIndexAtPoint(clientX: number, clientY: number): number {
    const rect = this.game.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    for (const sr of this.slotRects) {
      if (x >= sr.x - 16 && x <= sr.x + sr.w + 16 && y >= sr.y - 40 && y <= sr.y + sr.h + 40) {
        return sr.index;
      }
    }
    return -1;
  }

  getJointScreenPosition(jointIndex: number): { x: number; y: number } | null {
    const jp = this.jointPositions[jointIndex];
    if (!jp) return null;
    return { x: jp.x, y: jp.y };
  }

  syncState(params: {
    blueprint: BlueprintLevel;
    phase: GamePhase;
    placedIds: (string | null)[];
    jointConnectors: ConnectorId[];
    jointStates: JointVisualState[];
    selectedPieceId: string | null;
    scannerActive: boolean;
  }): void {
    this.blueprint = params.blueprint;
    this.phase = params.phase;
    this.placedIds = [...params.placedIds];
    this.jointConnectors = [...params.jointConnectors];
    this.jointStates = [...params.jointStates];
    this.selectedPieceId = params.selectedPieceId;
    this.scannerActive = params.scannerActive;

    if (this.phase !== 'collapsed') {
      this.fallingGirders = [];
    }
    if (this.phase !== 'testing' && this.phase !== 'fracture_repair' && this.phase !== 'passed') {
      this.truckActive = false;
      this.truckOutcome = 'none';
      if (this.truck) this.truck.setVisible(false);
    }
    if (this.phase === 'passed') {
      this.passGlow = 1;
    } else if (this.phase === 'assemble' || this.phase === 'classify') {
      this.passGlow = 0;
    }

    if (this.sys?.isActive()) {
      this.computeLayout();
      this.rebuildStaticAndLabels();
    }
  }

  triggerSnapSparks(slotIndex: number, isIndependent: boolean): void {
    const sr = this.slotRects[slotIndex];
    if (!sr) return;
    const color = isIndependent ? 0x60a5fa : 0xfbbf24;
    this.spawnSparks(sr.cx, sr.cy, 16, color, 160);
  }

  triggerTitaniumFusion(jointIndex: number): void {
    const jp = this.jointPositions[jointIndex];
    if (!jp) return;
    this.spawnSparks(jp.x, jp.y, 34, 0xf8fafc, 260);
    this.spawnSparks(jp.x, jp.y, 18, 0x38bdf8, 180);
    this.shakeTime = 0.22;
    this.shakeIntensity = 4;
  }

  startStressTestRun(evalResult: SpanEvaluation): void {
    this.computeLayout();
    this.fallingGirders = [];
    this.truckActive = true;
    this.truckX = Math.max(58, this.spanLeftX - 58);
    this.truckY = this.deckY;
    this.truckSpeed = Math.max(210, (this.spanRightX - this.spanLeftX) * 0.42);
    this.truckRumbleCooldown = 0;
    this.passGlow = 0;

    if (evalResult.collapseReason) {
      this.truckOutcome = 'collapse';
      this.truckCollapseReason = evalResult.collapseReason;
      // Collapse at the first empty/unjoined slot or midpoint
      const gapJoint = evalResult.jointEvals.find((e) => e.isUnjoined);
      if (gapJoint && this.jointPositions[gapJoint.jointIndex]) {
        this.truckTargetStopX = this.jointPositions[gapJoint.jointIndex].x - 16;
      } else {
        this.truckTargetStopX = (this.spanLeftX + this.spanRightX) * 0.5;
      }
    } else if (evalResult.firstFlawedJoint !== -1) {
      this.truckOutcome = 'fracture';
      this.truckFlawJoint = evalResult.firstFlawedJoint;
      this.truckFlawMsg =
        evalResult.jointEvals[evalResult.firstFlawedJoint]?.message ??
        'STRESS FRACTURE — Repair punctuation joint!';
      const jp = this.jointPositions[this.truckFlawJoint];
      this.truckTargetStopX = jp ? jp.x - 36 : (this.spanLeftX + this.spanRightX) * 0.5;
    } else {
      this.truckOutcome = 'pass';
      this.truckTargetStopX = Math.min(this.scale.width - 52, this.spanRightX + 64);
    }

    if (this.truck) {
      const scale = Math.min(0.76, Math.max(0.46, this.scale.width / 1600));
      this.truck.setScale(scale);
      this.truck.setPosition(this.truckX, this.truckY).setAngle(0).setVisible(true);
    }
    this.callbacks?.onPlaySfx('rumble');
  }

  resumeStressTestAfterRepair(evalResult: SpanEvaluation): void {
    this.truckActive = true;
    if (evalResult.firstFlawedJoint !== -1) {
      this.truckOutcome = 'fracture';
      this.truckFlawJoint = evalResult.firstFlawedJoint;
      this.truckFlawMsg =
        evalResult.jointEvals[evalResult.firstFlawedJoint]?.message ??
        'STRESS FRACTURE — Repair punctuation joint!';
      const jp = this.jointPositions[this.truckFlawJoint];
      this.truckTargetStopX = jp ? jp.x - 36 : (this.spanLeftX + this.spanRightX) * 0.5;
    } else {
      this.truckOutcome = 'pass';
      this.truckTargetStopX = Math.min(this.scale.width - 52, this.spanRightX + 64);
    }
    this.callbacks?.onPlaySfx('rumble');
  }

  getTruckPosition(): { x: number; y: number } {
    return { x: Math.round(this.truckX), y: Math.round(this.truckY) };
  }

  setPaused(paused: boolean): void {
    this.isPaused = paused;
  }

  /** Deterministic simulation step for window.game.sim(seconds). */
  stepSimulation(dtSeconds: number): void {
    if (this.isPaused) return;
    const dt = Math.min(dtSeconds, 0.05);
    this.elapsed += dt;

    // Scanner sweep
    if (this.scannerActive || this.phase === 'title') {
      this.scanProgress = (this.scanProgress + dt * 0.42) % 1;
    }

    // Screen shake decay
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }

    // Truck stress test motion
    if (this.truckActive && this.phase === 'testing') {
      this.truckX += this.truckSpeed * dt;
      this.truckRumbleCooldown -= dt;
      if (this.truckRumbleCooldown <= 0) {
        this.truckRumbleCooldown = 0.58;
        this.callbacks?.onPlaySfx('rumble');
      }

      // Subtle deck deflection under truck
      const spanW = Math.max(1, this.spanRightX - this.spanLeftX);
      const norm = Phaser.Math.Clamp((this.truckX - this.spanLeftX) / spanW, 0, 1);
      const sag = Math.sin(norm * Math.PI) * 5.5;
      this.truckY = this.deckY + sag + Math.sin(this.elapsed * 32) * 1.1;

      if (this.truckX >= this.truckTargetStopX) {
        this.truckX = this.truckTargetStopX;
        this.truckActive = false;

        if (this.truckOutcome === 'collapse') {
          this.triggerCollapsePhysics();
          this.callbacks?.onPlaySfx('collapse');
          this.callbacks?.onCollapseHit(this.truckCollapseReason);
        } else if (this.truckOutcome === 'fracture') {
          const jp = this.jointPositions[this.truckFlawJoint];
          if (jp) {
            this.spawnSparks(jp.x, jp.y, 26, 0xef4444, 210);
          }
          this.shakeTime = 0.35;
          this.shakeIntensity = 6;
          this.callbacks?.onPlaySfx('fracture');
          this.callbacks?.onFractureHit(this.truckFlawJoint, this.truckFlawMsg);
        } else if (this.truckOutcome === 'pass') {
          this.passGlow = 1;
          for (const sr of this.slotRects) {
            this.spawnSparks(sr.cx, sr.cy, 14, 0x34d399, 170);
          }
          this.callbacks?.onPlaySfx('pass_fanfare');
          this.callbacks?.onStressTestPassed();
        }
      }
    }

    // Update falling girders during collapse
    for (const fg of this.fallingGirders) {
      fg.vy += 680 * dt;
      fg.x += fg.vx * dt;
      fg.y += fg.vy * dt;
      fg.rot += fg.vrot * dt;
    }

    // Update sparks
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 320 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    this.renderFrame();
  }

  update(_time: number, delta: number): void {
    this.stepSimulation(delta / 1000);
  }

  private triggerCollapsePhysics(): void {
    this.shakeTime = 0.45;
    this.shakeIntensity = 9;
    this.fallingGirders = [];
    for (let i = 0; i < this.slotRects.length; i++) {
      const sr = this.slotRects[i];
      const piece = getPieceById(this.blueprint, this.placedIds[i]);
      if (!piece) continue;
      this.fallingGirders.push({
        x: sr.cx,
        y: sr.cy,
        w: sr.w,
        h: sr.h,
        vx: (i % 2 === 0 ? -1 : 1) * (40 + i * 22),
        vy: -55,
        rot: 0,
        vrot: (i % 2 === 0 ? -1 : 1) * 1.45,
        isInd: piece.type === 'independent',
      });
      this.spawnSparks(sr.cx, sr.cy, 18, 0xef4444, 220);
    }
    if (this.truck) {
      this.truck.setAngle(14);
    }
  }

  private spawnSparks(x: number, y: number, count: number, color: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 45,
        life: 0.35 + Math.random() * 0.45,
        maxLife: 0.8,
        size: 2 + Math.random() * 2.5,
        color,
      });
    }
  }

  private computeLayout(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const isCompact = h < 500 || w < 860;

    // Position the bridge deck cleanly between the top HUD and bottom drafting console
    this.deckY = isCompact ? Math.round(h * 0.41) : Math.round(h * 0.44);
    const abutmentW = Math.max(76, Math.min(148, Math.round(w * 0.11)));
    this.spanLeftX = abutmentW;
    this.spanRightX = w - abutmentW;

    const slotsCount = this.phase === 'title' ? 3 : this.blueprint.slotTypes.length;
    const jointGap = slotsCount > 1 ? (isCompact ? 48 : 66) : 0;
    const totalSpanW = Math.max(220, this.spanRightX - this.spanLeftX - 24);
    const rawSlotW = (totalSpanW - jointGap * (slotsCount - 1)) / slotsCount;
    const slotW = Math.min(isCompact ? 300 : 420, Math.max(115, rawSlotW));
    const slotH = isCompact ? 54 : 74;

    const usedW = slotW * slotsCount + jointGap * (slotsCount - 1);
    const startX = (w - usedW) * 0.5;

    this.slotRects = [];
    this.jointPositions = [];

    for (let i = 0; i < slotsCount; i++) {
      const sx = startX + i * (slotW + jointGap);
      const sy = this.deckY;
      this.slotRects.push({
        index: i,
        x: sx,
        y: sy,
        w: slotW,
        h: slotH,
        cx: sx + slotW * 0.5,
        cy: sy + slotH * 0.5,
      });

      if (i < slotsCount - 1) {
        this.jointPositions.push({
          index: i,
          x: sx + slotW + jointGap * 0.5,
          y: sy + slotH * 0.5,
          radius: isCompact ? 20 : 25,
        });
      }
    }
  }

  private rebuildStaticAndLabels(): void {
    for (const t of this.dynamicTexts) {
      t.destroy();
    }
    this.dynamicTexts = [];

    const w = this.scale.width;
    const h = this.scale.height;
    const isCompact = h < 500 || w < 860;

    // 1. Static CAD Grid & Abutments
    const g = this.bgGfx;
    g.clear();

    // Deep blueprint navy backdrop
    g.fillStyle(0x071322, 1);
    g.fillRect(0, 0, w, h);

    // Minor CAD grid (24px)
    const minor = 24;
    const major = 120;
    g.lineStyle(1, 0x123254, 0.36);
    for (let x = 0; x <= w; x += minor) {
      g.lineBetween(x, 0, x, h);
    }
    for (let y = 0; y <= h; y += minor) {
      g.lineBetween(0, y, w, y);
    }

    // Major CAD grid (120px)
    g.lineStyle(1, 0x1e4d7b, 0.52);
    for (let x = 0; x <= w; x += major) {
      g.lineBetween(x, 0, x, h);
    }
    for (let y = 0; y <= h; y += major) {
      g.lineBetween(0, y, w, y);
    }

    // Canyon water elevation band
    const waterY = Math.min(h - 90, this.deckY + (isCompact ? 96 : 138));
    g.fillStyle(0x0a2540, 0.72);
    g.fillRect(this.spanLeftX - 10, waterY, this.spanRightX - this.spanLeftX + 20, h - waterY);
    g.lineStyle(1.5, 0x38bdf8, 0.38);
    g.lineBetween(this.spanLeftX, waterY, this.spanRightX, waterY);

    // Left & Right Concrete/Steel Abutments
    const drawAbutment = (x0: number, x1: number, isLeft: boolean) => {
      const aw = x1 - x0;
      g.fillStyle(0x0d2137, 0.96);
      g.fillRect(x0, this.deckY, aw, h - this.deckY);
      g.lineStyle(2, 0x38bdf8, 0.72);
      g.strokeRect(x0, this.deckY, aw, h - this.deckY);

      // Diagonal architectural hatching inside abutment
      g.lineStyle(1, 0x1e4d7b, 0.45);
      for (let d = -h; d < aw + h; d += 18) {
        const lx0 = Phaser.Math.Clamp(x0 + d, x0, x1);
        const ly0 = this.deckY + Math.max(0, -d);
        const lx1 = Phaser.Math.Clamp(x0 + d + 60, x0, x1);
        const ly1 = Math.min(h, ly0 + 60);
        if (lx1 > lx0 && ly1 > ly0) {
          g.lineBetween(lx0, ly0, lx1, ly1);
        }
      }

      // Cable-stay pylon tower
      const pylonX = isLeft ? x1 - 24 : x0 + 24;
      const pylonTop = Math.max(54, this.deckY - (isCompact ? 76 : 112));
      g.fillStyle(0x132f4c, 1);
      g.fillRect(pylonX - 8, pylonTop, 16, this.deckY - pylonTop);
      g.lineStyle(1.5, 0x7dd3fc, 0.8);
      g.strokeRect(pylonX - 8, pylonTop, 16, this.deckY - pylonTop);

      // Subtle stay cables fanning toward span
      g.lineStyle(1, 0x38bdf8, 0.25);
      for (let c = 1; c <= 3; c++) {
        const anchorX = isLeft ? x1 + c * 65 : x0 - c * 65;
        g.lineBetween(pylonX, pylonTop + 12 + c * 10, anchorX, this.deckY);
      }
    };

    drawAbutment(0, this.spanLeftX, true);
    drawAbutment(this.spanRightX, w, false);

    // Dimension callout line above span
    const dimY = this.deckY - (isCompact ? 34 : 52);
    g.lineStyle(1, 0x38bdf8, 0.42);
    g.lineBetween(this.spanLeftX, dimY, this.spanRightX, dimY);
    g.lineBetween(this.spanLeftX, dimY - 6, this.spanLeftX, dimY + 6);
    g.lineBetween(this.spanRightX, dimY - 6, this.spanRightX, dimY + 6);

    const spanMeters = this.slotRects.length * 40;
    this.addCadText(
      (this.spanLeftX + this.spanRightX) * 0.5,
      dimY - 11,
      `SPAN CLEARANCE: ${spanMeters}.0m  •  ELEV +14.5m`,
      { fontFamily: 'Space Mono', fontSize: isCompact ? '10px' : '11px', color: '#7dd3fc' },
      0.5,
      0.5
    );

    // 2. Clause Labels on Slots
    if (this.phase === 'title') {
      const demoLabels = [
        { type: 'dependent', txt: 'Although the winds rose' },
        { type: 'independent', txt: 'the steel truss held firm' },
        { type: 'independent', txt: 'the span passed load test' },
      ];
      const demoJoints = [',', ', and'];
      for (let i = 0; i < this.slotRects.length; i++) {
        const sr = this.slotRects[i];
        const d = demoLabels[i];
        this.addCadText(
          sr.cx,
          sr.cy,
          d.txt,
          {
            fontFamily: 'Chakra Petch',
            fontSize: isCompact ? '12px' : '14px',
            fontStyle: 'bold',
            color: d.type === 'independent' ? '#e0f2fe' : '#fef3c7',
            align: 'center',
            wordWrap: { width: sr.w - 18 },
          },
          0.5,
          0.5
        );
      }
      for (let j = 0; j < this.jointPositions.length; j++) {
        const jp = this.jointPositions[j];
        this.addCadText(
          jp.x,
          jp.y,
          demoJoints[j],
          {
            fontFamily: 'Space Mono',
            fontSize: isCompact ? '12px' : '14px',
            fontStyle: 'bold',
            color: '#ffffff',
          },
          0.5,
          0.5
        );
      }
      return;
    }

    if (this.phase === 'collapsed') {
      return;
    }

    const evalRes = evaluateSpan(this.blueprint, this.placedIds, this.jointConnectors);

    for (let i = 0; i < this.slotRects.length; i++) {
      const sr = this.slotRects[i];
      const expectedType = this.blueprint.slotTypes[i];
      const piece = getPieceById(this.blueprint, this.placedIds[i]);

      if (!piece) {
        this.addCadText(
          sr.cx,
          sr.cy - 9,
          `SLOT ${i + 1}`,
          {
            fontFamily: 'Space Mono',
            fontSize: isCompact ? '11px' : '12px',
            color: expectedType === 'independent' ? '#60a5fa' : '#fbbf24',
          },
          0.5,
          0.5
        );
        this.addCadText(
          sr.cx,
          sr.cy + 10,
          expectedType === 'independent' ? 'BLUE INDEPENDENT GIRDER' : 'AMBER DEPENDENT BRACKET',
          {
            fontFamily: 'Chakra Petch',
            fontSize: isCompact ? '10px' : '12px',
            fontStyle: 'bold',
            color: expectedType === 'independent' ? '#93c5fd' : '#fde68a',
            align: 'center',
            wordWrap: { width: sr.w - 14 },
          },
          0.5,
          0.5
        );
      } else {
        const textStr = formatClauseForSlot(piece, i);
        this.addCadText(
          sr.cx,
          sr.cy - 2,
          textStr,
          {
            fontFamily: 'Chakra Petch',
            fontSize: isCompact ? '12px' : '14px',
            fontStyle: 'bold',
            color: piece.type === 'independent' ? '#eff6ff' : '#fffbeb',
            align: 'center',
            wordWrap: { width: sr.w - 20 },
          },
          0.5,
          0.5
        );

        const tag = piece.type === 'independent' ? 'INDEPENDENT' : 'DEPENDENT';
        this.addCadText(
          sr.x + 10,
          sr.y + sr.h - 9,
          tag,
          {
            fontFamily: 'Space Mono',
            fontSize: '9px',
            color: piece.type === 'independent' ? '#93c5fd' : '#fcd34d',
          },
          0,
          0.5
        );
      }
    }

    // 3. Joint Symbols & Diagnostic Scanner Callouts
    for (let j = 0; j < this.jointPositions.length; j++) {
      const jp = this.jointPositions[j];
      const conn = this.jointConnectors[j] ?? 'gap';
      const meta = CONNECTORS[conn];
      const state = this.jointStates[j] ?? 'idle';
      const jEval = evalRes.jointEvals[j];

      this.addCadText(
        jp.x,
        jp.y,
        meta.symbol,
        {
          fontFamily: 'Space Mono',
          fontSize: meta.symbol.length > 3 ? (isCompact ? '10px' : '11px') : isCompact ? '13px' : '15px',
          fontStyle: 'bold',
          color: state === 'titanium' ? '#0f172a' : '#ffffff',
        },
        0.5,
        0.5
      );

      this.addCadText(
        jp.x,
        jp.y + jp.radius + 11,
        state === 'titanium' ? 'TITANIUM' : state === 'fractured' ? 'REPAIR!' : `J${j + 1}`,
        {
          fontFamily: 'Space Mono',
          fontSize: '10px',
          fontStyle: 'bold',
          color:
            state === 'titanium'
              ? '#f8fafc'
              : state === 'fractured'
                ? '#f87171'
                : '#7dd3fc',
        },
        0.5,
        0.5
      );

      // Scanner diagnostic callout above joint
      if (this.scannerActive && jEval) {
        const shortTag = jEval.valid
          ? '✓ JOINT OK'
          : jEval.flawCode === 'comma_splice'
            ? '✕ COMMA SPLICE'
            : jEval.flawCode === 'unjoined_choppy'
              ? '✕ UNJOINED GAP'
              : jEval.flawCode === 'missing_intro_comma'
                ? '✕ MISSING COMMA'
                : jEval.flawCode === 'bad_trailing_comma'
                  ? '✕ EXTRA COMMA'
                  : jEval.flawCode === 'bad_semicolon'
                    ? '✕ BAD SEMICOLON'
                    : '✕ FIX JOINT';

        this.addCadText(
          jp.x,
          this.deckY - (isCompact ? 16 : 22),
          shortTag,
          {
            fontFamily: 'Space Mono',
            fontSize: isCompact ? '10px' : '11px',
            fontStyle: 'bold',
            color: jEval.valid ? '#34d399' : '#fca5a5',
            backgroundColor: jEval.valid ? 'rgba(6,78,59,0.9)' : 'rgba(127,29,29,0.92)',
            padding: { x: 6, y: 2 },
          },
          0.5,
          0.5
        );
      }
    }
  }

  private addCadText(
    x: number,
    y: number,
    text: string,
    style: Phaser.Types.GameObjects.Text.TextStyle,
    ox = 0.5,
    oy = 0.5
  ): Phaser.GameObjects.Text {
    const t = this.add.text(x, y, text, style).setOrigin(ox, oy);
    this.textLayer.add(t);
    this.dynamicTexts.push(t);
    return t;
  }

  private renderFrame(): void {
    const g = this.bridgeGfx;
    const fx = this.fxGfx;
    g.clear();
    fx.clear();

    // Camera shake offset
    let sxOff = 0;
    let syOff = 0;
    if (this.shakeTime > 0) {
      sxOff = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      syOff = (Math.random() - 0.5) * 2 * this.shakeIntensity;
    }

    // Road deck rail connectors to abutments
    const railColor = this.passGlow > 0 ? 0x34d399 : 0x38bdf8;
    g.lineStyle(3, railColor, 0.85);
    g.lineBetween(0, this.deckY + syOff, this.spanLeftX + sxOff, this.deckY + syOff);
    g.lineBetween(this.spanRightX + sxOff, this.deckY + syOff, this.scale.width, this.deckY + syOff);

    // Draw bridge slots & girders
    if (this.phase === 'collapsed') {
      for (const fg of this.fallingGirders) {
        this.drawRotatedGirder(g, fg);
      }
    } else {
      for (let i = 0; i < this.slotRects.length; i++) {
        const sr = this.slotRects[i];
        const rx = sr.x + sxOff;
        const ry = sr.y + syOff;

        if (this.phase === 'title') {
          const isInd = i !== 0;
          this.drawGirderBody(g, rx, ry, sr.w, sr.h, isInd, false, false);
          continue;
        }

        const expectedType = this.blueprint.slotTypes[i];
        const piece = getPieceById(this.blueprint, this.placedIds[i]);

        if (!piece) {
          // Empty slot blueprint frame
          const isIndSlot = expectedType === 'independent';
          const outlineColor = isIndSlot ? 0x38bdf8 : 0xfbbf24;
          const highlight = this.selectedPieceId !== null;
          g.fillStyle(isIndSlot ? 0x0b2545 : 0x2c1b07, highlight ? 0.52 : 0.28);
          g.fillRoundedRect(rx, ry, sr.w, sr.h, 6);
          g.lineStyle(highlight ? 2.5 : 1.5, outlineColor, highlight ? 0.95 : 0.65);
          g.strokeRoundedRect(rx, ry, sr.w, sr.h, 6);
        } else {
          const isInd = piece.type === 'independent';
          const isPassed = this.passGlow > 0;
          this.drawGirderBody(g, rx, ry, sr.w, sr.h, isInd, isPassed, false);
        }
      }

      // Draw Joint Nodes
      for (let j = 0; j < this.jointPositions.length; j++) {
        const jp = this.jointPositions[j];
        const jx = jp.x + sxOff;
        const jy = jp.y + syOff;
        const r = jp.radius;
        const state: JointVisualState =
          this.phase === 'title' ? 'ok' : (this.jointStates[j] ?? 'idle');

        // Connector tie bars linking left & right girders
        g.lineStyle(4, state === 'fractured' ? 0xef4444 : state === 'titanium' ? 0xf8fafc : railColor, 0.78);
        g.lineBetween(jx - r - 10, jy, jx + r + 10, jy);

        if (state === 'fractured') {
          const pulse = 0.55 + 0.45 * Math.sin(this.elapsed * 10);
          g.fillStyle(0x7f1d1d, 0.95);
          g.fillCircle(jx, jy, r);
          g.lineStyle(3, 0xef4444, 1);
          g.strokeCircle(jx, jy, r);
          g.lineStyle(2, 0xf87171, pulse);
          g.strokeCircle(jx, jy, r + 6 + pulse * 4);

          // Jagged red stress fracture crack lines
          fx.lineStyle(2.5, 0xff4444, 1);
          fx.beginPath();
          fx.moveTo(jx - r - 6, jy - 18);
          fx.lineTo(jx - 5, jy - 4);
          fx.lineTo(jx + 7, jy + 3);
          fx.lineTo(jx + r + 8, jy + 20);
          fx.strokePath();
        } else if (state === 'titanium') {
          const shimmer = 0.65 + 0.35 * Math.sin(this.elapsed * 5);
          g.fillStyle(0xe2e8f0, 0.98);
          this.drawHexagon(g, jx, jy, r + 2, true);
          g.lineStyle(3, 0xffffff, 1);
          this.drawHexagon(g, jx, jy, r + 2, false);
          g.lineStyle(2, 0x38bdf8, shimmer * 0.75);
          this.drawHexagon(g, jx, jy, r + 7, false);
        } else if (this.passGlow > 0) {
          g.fillStyle(0x065f46, 0.96);
          g.fillCircle(jx, jy, r);
          g.lineStyle(2.5, 0x34d399, 1);
          g.strokeCircle(jx, jy, r);
        } else {
          const conn = this.phase === 'title' ? 'comma_and' : (this.jointConnectors[j] ?? 'gap');
          const isGap = conn === 'gap';
          g.fillStyle(isGap ? 0x3b1219 : 0x0f2c4d, 0.96);
          g.fillCircle(jx, jy, r);
          g.lineStyle(2, isGap ? 0xf87171 : 0x38bdf8, 0.95);
          g.strokeCircle(jx, jy, r);
        }
      }
    }

    // Update truck sprite position
    if (this.truck && this.truck.visible) {
      this.truck.setPosition(this.truckX + sxOff, this.truckY + syOff);
    }

    // Grammar Laser Scanner Sweep Beam
    if (this.scannerActive || this.phase === 'title') {
      const scanX =
        this.spanLeftX +
        (this.spanRightX - this.spanLeftX) * (0.5 - 0.5 * Math.cos(this.scanProgress * Math.PI * 2));
      const topY = this.deckY - 64;
      const botY = this.deckY + 96;

      fx.fillStyle(0x10b981, 0.12);
      fx.fillRect(scanX - 14, topY, 28, botY - topY);
      fx.lineStyle(2, 0x34d399, 0.92);
      fx.lineBetween(scanX, topY, scanX, botY);
      fx.fillStyle(0x6ee7b7, 1);
      fx.fillCircle(scanX, topY, 4);
      fx.fillCircle(scanX, botY, 4);
    }

    // Render sparks
    for (const p of this.particles) {
      const alpha = Phaser.Math.Clamp(p.life / p.maxLife, 0, 1);
      fx.fillStyle(p.color, alpha);
      fx.fillCircle(p.x, p.y, p.size * alpha + 0.5);
    }
  }

  private drawGirderBody(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    w: number,
    h: number,
    isIndependent: boolean,
    isPassed: boolean,
    _isCollapsed: boolean
  ): void {
    const fill = isPassed ? 0x064e3b : isIndependent ? 0x10316b : 0x6b3208;
    const stroke = isPassed ? 0x34d399 : isIndependent ? 0x38bdf8 : 0xfbbf24;
    const trussColor = isPassed ? 0x10b981 : isIndependent ? 0x2563eb : 0xd97706;

    // Main girder plate
    g.fillStyle(fill, 0.94);
    g.fillRoundedRect(x, y, w, h, 5);

    // Internal architectural truss cross-bracing
    g.lineStyle(1.5, trussColor, 0.42);
    const bays = Math.max(3, Math.floor(w / 54));
    const bayW = w / bays;
    for (let b = 0; b < bays; b++) {
      const bx0 = x + b * bayW;
      const bx1 = bx0 + bayW;
      g.lineBetween(bx0, y + h, bx0 + bayW * 0.5, y);
      g.lineBetween(bx0 + bayW * 0.5, y, bx1, y + h);
    }

    if (isIndependent) {
      // Solid Blue Steel Girder flange top & bottom
      g.fillStyle(stroke, 0.35);
      g.fillRect(x + 2, y, w - 4, 5);
      g.fillRect(x + 2, y + h - 5, w - 4, 5);
    } else {
      // Cantilevered Amber Dependent Bracket gusset struts underneath
      g.lineStyle(2, stroke, 0.72);
      g.lineBetween(x + 14, y + h, x + 36, y + h + 18);
      g.lineBetween(x + w - 14, y + h, x + w - 36, y + h + 18);
      g.lineBetween(x + 36, y + h + 18, x + w - 36, y + h + 18);
    }

    // Crisp outer frame
    g.lineStyle(2.5, stroke, 0.98);
    g.strokeRoundedRect(x, y, w, h, 5);

    // Corner CAD rivets
    g.fillStyle(stroke, 0.9);
    g.fillCircle(x + 7, y + 7, 2);
    g.fillCircle(x + w - 7, y + 7, 2);
    g.fillCircle(x + 7, y + h - 7, 2);
    g.fillCircle(x + w - 7, y + h - 7, 2);
  }

  private drawRotatedGirder(g: Phaser.GameObjects.Graphics, fg: FallingGirder): void {
    const cos = Math.cos(fg.rot);
    const sin = Math.sin(fg.rot);
    const hw = fg.w * 0.5;
    const hh = fg.h * 0.5;
    const pts = [
      { x: -hw, y: -hh },
      { x: hw, y: -hh },
      { x: hw, y: hh },
      { x: -hw, y: hh },
    ].map((p) => ({
      x: fg.x + p.x * cos - p.y * sin,
      y: fg.y + p.x * sin + p.y * cos,
    }));

    g.fillStyle(fg.isInd ? 0x10316b : 0x6b3208, 0.88);
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
    g.closePath();
    g.fillPath();

    g.lineStyle(2, 0xef4444, 0.95);
    g.strokePath();
  }

  private drawHexagon(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    r: number,
    fill: boolean
  ): void {
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    if (fill) g.fillPath();
    else g.strokePath();
  }
}
