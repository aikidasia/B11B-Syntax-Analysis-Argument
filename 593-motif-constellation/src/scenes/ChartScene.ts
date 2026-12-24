import Phaser from 'phaser';
import { CHAPTERS, MOTIFS, MOTIF_ORDER, STAR_NODES, getStarNodeById } from '../storyData';
import type { ConstellationLink, MotifId, StarNodeData } from '../types';

export interface ChartSceneCallbacks {
  onSceneReady: () => void;
  onChapterFocus: (chapterIndex: number) => void;
  onLinkSuccess: (link: ConstellationLink, totalLinksForMotif: number, motifComplete: boolean) => void;
  onLinkMismatch: (from: StarNodeData, to: StarNodeData) => void;
  onNodeSelected: (node: StarNodeData | null) => void;
  onHintTriggered: (from: StarNodeData, to: StarNodeData) => void;
}

interface BgStar {
  nx: number; // normalized 0..1
  ny: number;
  radius: number;
  baseAlpha: number;
  speed: number;
  phase: number;
  color: number;
}

interface StarParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

interface NodeVisual {
  data: StarNodeData;
  container: Phaser.GameObjects.Container;
  halo: Phaser.GameObjects.Arc;
  ring: Phaser.GameObjects.Arc;
  sprite: Phaser.GameObjects.Image;
  badgeText: Phaser.GameObjects.Text;
  x: number;
  y: number;
  baseScale: number;
  wobbleUntil: number;
  amberUntil: number;
}

interface MismatchFlash {
  fromId: string;
  toId: string;
  expiresAt: number;
}

export class ChartScene extends Phaser.Scene {
  private callbacks!: ChartSceneCallbacks;

  private bgImage!: Phaser.GameObjects.Image;
  private starfieldGfx!: Phaser.GameObjects.Graphics;
  private radarGfx!: Phaser.GameObjects.Graphics;
  private linesGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private quadrantLabels: Phaser.GameObjects.Text[] = [];

  private bgStars: BgStar[] = [];
  private particles: StarParticle[] = [];
  private nodeVisuals: Map<string, NodeVisual> = new Map();

  private links: ConstellationLink[] = [];
  private completedMotifs: Set<MotifId> = new Set();
  private mappedMotifs: Set<MotifId> = new Set();

  private selectedNodeId: string | null = null;
  private draggingFromId: string | null = null;
  private pointerWorld = { x: 0, y: 0 };
  private isPointerDown = false;

  private chartCenter = { x: 640, y: 360 };
  private chartRadius = 220;
  private interactiveEnabled = false;
  private simTime = 0;

  private hintPair: { fromId: string; toId: string; startedAt: number; expiresAt: number } | null = null;
  private mismatchFlash: MismatchFlash | null = null;
  private focusedNodeIndex = 0;
  private lastGamepadPoll = 0;
  private prevGamepadButtons = { a: false, x: false, left: false, right: false };

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'ChartScene' });
  }

  public setCallbacks(cb: ChartSceneCallbacks): void {
    this.callbacks = cb;
  }

  public preload(): void {
    this.load.image('starchart_bg', 'assets/backgrounds/starchart_bg.png');
    for (const motifId of MOTIF_ORDER) {
      const m = MOTIFS[motifId];
      this.load.image(m.spriteKey, m.spritePath);
    }
  }

  public create(): void {
    // Reset per-run state safely
    this.links = [];
    this.completedMotifs.clear();
    this.mappedMotifs.clear();
    this.selectedNodeId = null;
    this.draggingFromId = null;
    this.isPointerDown = false;
    this.hintPair = null;
    this.mismatchFlash = null;
    this.particles = [];
    this.nodeVisuals.clear();
    this.quadrantLabels = [];
    this.simTime = 0;
    this.focusedNodeIndex = 0;

    // Background image
    this.bgImage = this.add.image(0, 0, 'starchart_bg').setOrigin(0.5, 0.5).setDepth(0);

    // Procedural graphics layers
    this.starfieldGfx = this.add.graphics().setDepth(1);
    this.radarGfx = this.add.graphics().setDepth(2);
    this.linesGfx = this.add.graphics().setDepth(4);
    this.fxGfx = this.add.graphics().setDepth(8);

    // Deterministic twinkling starfield
    this.bgStars = [];
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const palette = [0xffffff, 0xdbeafe, 0xe7c97a, 0xc4b5fd, 0x99f6e4];
    for (let i = 0; i < 110; i++) {
      this.bgStars.push({
        nx: rand(),
        ny: rand(),
        radius: 0.7 + rand() * 1.6,
        baseAlpha: 0.18 + rand() * 0.58,
        speed: 0.7 + rand() * 2.2,
        phase: rand() * Math.PI * 2,
        color: palette[Math.floor(rand() * palette.length)],
      });
    }

    // Quadrant Roman numeral markers on the star-chart
    for (let i = 0; i < 4; i++) {
      const lbl = this.add
        .text(0, 0, CHAPTERS[i].numeral, {
          fontFamily: 'Spectral, Georgia, serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#e7c97a',
        })
        .setOrigin(0.5)
        .setAlpha(0.72)
        .setDepth(3);
      this.quadrantLabels.push(lbl);
    }

    // Create 12 luminous motif star nodes
    for (const nodeData of STAR_NODES) {
      const motif = MOTIFS[nodeData.motifId];
      const container = this.add.container(0, 0).setDepth(6);

      const halo = this.add.circle(0, 0, 28, motif.colorInt, 0.16);
      const ring = this.add.circle(0, 0, 24, 0x090d1e, 0.78);
      ring.setStrokeStyle(1.8, motif.colorInt, 0.65);

      const sprite = this.add.image(0, 0, motif.spriteKey).setOrigin(0.5);
      const badgeText = this.add
        .text(16, 16, CHAPTERS[nodeData.chapterIndex].numeral, {
          fontFamily: 'Spectral, Georgia, serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#f8faff',
          backgroundColor: '#0c132d',
          padding: { left: 4, right: 4, top: 1, bottom: 1 },
        })
        .setOrigin(0.5);

      container.add([halo, ring, sprite, badgeText]);

      // Generous interactive circle (>= 48px diameter for thumb-friendly touch)
      container.setInteractive(new Phaser.Geom.Circle(0, 0, 32), Phaser.Geom.Circle.Contains);
      if (container.input) {
        container.input.cursor = 'pointer';
      }

      container.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (!this.interactiveEnabled) return;
        this.pointerWorld.x = pointer.x;
        this.pointerWorld.y = pointer.y;
        this.isPointerDown = true;
        this.handleNodePointerDown(nodeData);
      });

      container.on('pointerover', () => {
        if (!this.interactiveEnabled) return;
        this.callbacks?.onChapterFocus(nodeData.chapterIndex);
        this.tweens.add({
          targets: sprite,
          scale: (this.nodeVisuals.get(nodeData.id)?.baseScale ?? 0.16) * 1.16,
          duration: 130,
          ease: 'Sine.easeOut',
        });
      });

      container.on('pointerout', () => {
        const nv = this.nodeVisuals.get(nodeData.id);
        if (!nv) return;
        this.tweens.add({
          targets: sprite,
          scale: nv.baseScale,
          duration: 150,
          ease: 'Sine.easeOut',
        });
      });

      this.nodeVisuals.set(nodeData.id, {
        data: nodeData,
        container,
        halo,
        ring,
        sprite,
        badgeText,
        x: 0,
        y: 0,
        baseScale: 0.16,
        wobbleUntil: 0,
        amberUntil: 0,
      });
    }

    // Global pointer move / up for drag-to-connect and background cancel
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.pointerWorld.x = pointer.x;
      this.pointerWorld.y = pointer.y;
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!this.interactiveEnabled) return;
      this.pointerWorld.x = pointer.x;
      this.pointerWorld.y = pointer.y;
      const wasDragging = this.draggingFromId;
      this.isPointerDown = false;
      this.draggingFromId = null;

      if (wasDragging) {
        const dropTarget = this.findNodeAtPoint(pointer.x, pointer.y, 40);
        if (dropTarget && dropTarget.id !== wasDragging) {
          this.attemptLink(wasDragging, dropTarget.id);
          this.setSelectedNode(null);
        }
      }
    });

    // Clicking empty sky cancels current selection
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
      if (!this.interactiveEnabled) return;
      this.pointerWorld.x = pointer.x;
      this.pointerWorld.y = pointer.y;
      if (currentlyOver.length === 0 && this.selectedNodeId) {
        this.setSelectedNode(null);
      }
    });

    // Initial responsive layout
    this.layout(this.scale.width, this.scale.height);

    // Subscribe to scale resize and clean up on shutdown
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
    });

    this.callbacks?.onSceneReady();
  }

  public setInteractiveEnabled(enabled: boolean): void {
    this.interactiveEnabled = enabled;
    if (!enabled) {
      this.setSelectedNode(null);
      this.draggingFromId = null;
      this.isPointerDown = false;
    }
  }

  public markMotifMapped(motifId: MotifId): void {
    this.mappedMotifs.add(motifId);
    // Celebrate with starburst particles from all 4 nodes of this motif
    for (const nv of this.nodeVisuals.values()) {
      if (nv.data.motifId === motifId) {
        this.spawnBurst(nv.x, nv.y, MOTIFS[motifId].colorInt, 14);
      }
    }
  }

  public resetChart(): void {
    this.links = [];
    this.completedMotifs.clear();
    this.mappedMotifs.clear();
    this.selectedNodeId = null;
    this.draggingFromId = null;
    this.isPointerDown = false;
    this.hintPair = null;
    this.mismatchFlash = null;
    this.particles = [];
    for (const nv of this.nodeVisuals.values()) {
      nv.wobbleUntil = 0;
      nv.amberUntil = 0;
    }
    this.callbacks?.onNodeSelected(null);
  }

  public getSelectedNodeId(): string | null {
    return this.selectedNodeId;
  }

  public getLinksCount(): number {
    return this.links.length;
  }

  public getLinksForMotif(motifId: MotifId): number {
    return this.links.filter((l) => l.motifId === motifId).length;
  }

  public getChartCenter(): { x: number; y: number } {
    return { ...this.chartCenter };
  }

  public triggerPulseHint(): boolean {
    if (!this.interactiveEnabled) return false;
    const pair = this.findNextHintPair();
    if (!pair) return false;

    this.hintPair = {
      fromId: pair.from.id,
      toId: pair.to.id,
      startedAt: this.simTime,
      expiresAt: this.simTime + 3.4,
    };
    this.callbacks?.onHintTriggered(pair.from, pair.to);
    return true;
  }

  public attemptLink(fromId: string, toId: string): boolean {
    if (fromId === toId) return false;
    const fromNode = getStarNodeById(fromId);
    const toNode = getStarNodeById(toId);
    if (!fromNode || !toNode) return false;

    // Mismatch: different motifs
    if (fromNode.motifId !== toNode.motifId) {
      this.triggerMismatchFeedback(fromNode, toNode);
      return false;
    }

    // Already directly linked?
    const exists = this.links.some(
      (l) =>
        (l.fromNodeId === fromId && l.toNodeId === toId) ||
        (l.fromNodeId === toId && l.toNodeId === fromId)
    );
    if (exists) {
      return false;
    }

    // Add link
    const link: ConstellationLink = {
      motifId: fromNode.motifId,
      fromNodeId: fromId,
      toNodeId: toId,
      fromChapter: fromNode.chapterIndex,
      toChapter: toNode.chapterIndex,
    };
    this.links.push(link);

    // Clear active hint if it matched
    if (
      this.hintPair &&
      ((this.hintPair.fromId === fromId && this.hintPair.toId === toId) ||
        (this.hintPair.fromId === toId && this.hintPair.toId === fromId))
    ) {
      this.hintPair = null;
    }

    const fromVis = this.nodeVisuals.get(fromId);
    const toVis = this.nodeVisuals.get(toId);
    const color = MOTIFS[fromNode.motifId].colorInt;
    if (fromVis) this.spawnBurst(fromVis.x, fromVis.y, color, 10);
    if (toVis) this.spawnBurst(toVis.x, toVis.y, color, 12);

    const motifComplete = this.isMotifFullyConnected(fromNode.motifId);
    const firstCompletion = motifComplete && !this.completedMotifs.has(fromNode.motifId);
    if (firstCompletion) {
      this.completedMotifs.add(fromNode.motifId);
    }

    const motifLinkCount = this.getLinksForMotif(fromNode.motifId);
    this.callbacks?.onLinkSuccess(link, motifLinkCount, firstCompletion);
    return true;
  }

  public advanceSimulation(seconds: number): void {
    const steps = Math.max(1, Math.ceil(seconds / 0.016));
    const dt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      this.stepFrame(dt);
    }
  }

  public cycleKeyboardFocus(delta: number): void {
    if (!this.interactiveEnabled) return;
    this.focusedNodeIndex = (this.focusedNodeIndex + delta + STAR_NODES.length) % STAR_NODES.length;
    const node = STAR_NODES[this.focusedNodeIndex];
    this.callbacks?.onChapterFocus(node.chapterIndex);
  }

  public activateKeyboardFocus(): void {
    if (!this.interactiveEnabled) return;
    const node = STAR_NODES[this.focusedNodeIndex];
    if (!node) return;
    this.handleNodePointerDown(node);
  }

  private handleNodePointerDown(node: StarNodeData): void {
    this.callbacks?.onChapterFocus(node.chapterIndex);

    if (!this.selectedNodeId) {
      this.setSelectedNode(node.id);
      this.draggingFromId = node.id;
      return;
    }

    if (this.selectedNodeId === node.id) {
      this.setSelectedNode(null);
      this.draggingFromId = null;
      return;
    }

    // Attempt to connect selectedNodeId -> node.id
    const linked = this.attemptLink(this.selectedNodeId, node.id);
    if (linked) {
      // Keep chaining smoothly if motif is still incomplete; otherwise clear selection
      if (this.completedMotifs.has(node.motifId)) {
        this.setSelectedNode(null);
      } else {
        this.setSelectedNode(node.id);
        this.draggingFromId = node.id;
      }
    } else {
      this.setSelectedNode(null);
      this.draggingFromId = null;
    }
  }

  private setSelectedNode(nodeId: string | null): void {
    this.selectedNodeId = nodeId;
    const node = nodeId ? getStarNodeById(nodeId) ?? null : null;
    this.callbacks?.onNodeSelected(node);
  }

  private triggerMismatchFeedback(from: StarNodeData, to: StarNodeData): void {
    // Gentle camera micro-vibration
    this.cameras.main.shake(175, 0.0032);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(18);
    }

    const fromVis = this.nodeVisuals.get(from.id);
    const toVis = this.nodeVisuals.get(to.id);
    const until = this.simTime + 0.65;
    if (fromVis) {
      fromVis.wobbleUntil = until;
      fromVis.amberUntil = until + 0.35;
    }
    if (toVis) {
      toVis.wobbleUntil = until;
      toVis.amberUntil = until + 0.35;
    }
    this.mismatchFlash = {
      fromId: from.id,
      toId: to.id,
      expiresAt: this.simTime + 0.9,
    };

    this.callbacks?.onLinkMismatch(from, to);
  }

  private isMotifFullyConnected(motifId: MotifId): boolean {
    const motifNodes = STAR_NODES.filter((n) => n.motifId === motifId).map((n) => n.id);
    const motifLinks = this.links.filter((l) => l.motifId === motifId);
    if (motifLinks.length < 3) return false;

    const adj = new Map<string, string[]>();
    for (const id of motifNodes) adj.set(id, []);
    for (const l of motifLinks) {
      adj.get(l.fromNodeId)?.push(l.toNodeId);
      adj.get(l.toNodeId)?.push(l.fromNodeId);
    }

    const visited = new Set<string>();
    const queue = [motifNodes[0]];
    visited.add(motifNodes[0]);
    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const next of adj.get(cur) ?? []) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
    return visited.size === motifNodes.length;
  }

  private findNextHintPair(): { from: StarNodeData; to: StarNodeData } | null {
    // Prefer currently selected motif if incomplete
    const selectedMotif = this.selectedNodeId ? getStarNodeById(this.selectedNodeId)?.motifId : undefined;
    const order: MotifId[] = selectedMotif
      ? [selectedMotif, ...MOTIF_ORDER.filter((m) => m !== selectedMotif)]
      : MOTIF_ORDER;

    for (const motifId of order) {
      if (this.completedMotifs.has(motifId)) continue;
      // Check consecutive pairs I->II, II->III, III->IV
      for (let ch = 0; ch < 3; ch++) {
        const idA = `${motifId}-${ch}`;
        const idB = `${motifId}-${ch + 1}`;
        const alreadyLinked = this.links.some(
          (l) =>
            (l.fromNodeId === idA && l.toNodeId === idB) ||
            (l.fromNodeId === idB && l.toNodeId === idA)
        );
        if (!alreadyLinked) {
          const from = getStarNodeById(idA);
          const to = getStarNodeById(idB);
          if (from && to) return { from, to };
        }
      }
    }
    return null;
  }

  private findNodeAtPoint(x: number, y: number, radiusPx: number): StarNodeData | null {
    let best: StarNodeData | null = null;
    let bestDist = radiusPx * radiusPx;
    for (const nv of this.nodeVisuals.values()) {
      const dx = nv.x - x;
      const dy = nv.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= bestDist) {
        bestDist = d2;
        best = nv.data;
      }
    }
    return best;
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 28 + Math.random() * 68;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        color,
        size: 1.6 + Math.random() * 2.4,
      });
    }
  }

  private layout(width: number, height: number): void {
    if (!this.bgImage || width <= 0 || height <= 0) return;

    // Cover background image
    const bgTex = this.bgImage.texture.getSourceImage();
    const bgW = bgTex ? bgTex.width : 2048;
    const bgH = bgTex ? bgTex.height : 1024;
    const coverScale = Math.max(width / bgW, height / bgH);
    this.bgImage.setPosition(width / 2, height / 2).setScale(coverScale);

    const isCompact = width < 960 || height < 540;

    if (isCompact) {
      // Star-chart centered in left ~60% of viewport, leaving room for docked reader on right
      const availW = width * 0.6;
      const availH = height - 80;
      this.chartCenter.x = Math.max(availW * 0.5, 130);
      this.chartCenter.y = height * 0.54;
      this.chartRadius = Math.max(92, Math.min(availW * 0.43, availH * 0.45));
    } else {
      // Desktop: central star-chart framed by 4 outer quadrant chapter cards
      const cardMargin = Math.min(310, width * 0.245);
      const centerAvailW = Math.max(260, width - cardMargin * 2 - 36);
      const centerAvailH = Math.max(240, height - 150);
      this.chartCenter.x = width / 2;
      this.chartCenter.y = height / 2 - 6;
      this.chartRadius = Math.max(120, Math.min(centerAvailW * 0.46, centerAvailH * 0.44, 245));
    }

    // Position quadrant Roman numeral labels
    const labelAngles = [225, 315, 45, 135].map((d) => (d * Math.PI) / 180);
    const labelR = this.chartRadius * 1.09;
    for (let i = 0; i < 4; i++) {
      const lbl = this.quadrantLabels[i];
      if (!lbl) continue;
      lbl.setPosition(
        this.chartCenter.x + Math.cos(labelAngles[i]) * labelR,
        this.chartCenter.y + Math.sin(labelAngles[i]) * labelR
      );
      lbl.setFontSize(isCompact ? '14px' : '18px');
    }

    // Position 12 motif star nodes
    const nodeDisplayPx = Phaser.Math.Clamp(this.chartRadius * 0.21, 34, 48);
    const spriteScale = nodeDisplayPx / 256;
    const ringRadius = nodeDisplayPx * 0.56;
    const haloRadius = nodeDisplayPx * 0.72;
    const hitRadius = Math.max(26, nodeDisplayPx * 0.68);

    for (const nv of this.nodeVisuals.values()) {
      const r = this.chartRadius * nv.data.orbitRadiusFactor;
      const x = this.chartCenter.x + Math.cos(nv.data.orbitAngleRad) * r;
      const y = this.chartCenter.y + Math.sin(nv.data.orbitAngleRad) * r;
      nv.x = x;
      nv.y = y;
      nv.baseScale = spriteScale;

      nv.container.setPosition(x, y);
      nv.sprite.setScale(spriteScale);
      nv.ring.setRadius(ringRadius);
      nv.halo.setRadius(haloRadius);
      nv.badgeText.setPosition(ringRadius * 0.78, ringRadius * 0.78);
      nv.container.setInteractive(new Phaser.Geom.Circle(0, 0, hitRadius), Phaser.Geom.Circle.Contains);
    }

    this.drawRadarRings();
  }

  private drawRadarRings(): void {
    const g = this.radarGfx;
    g.clear();

    const { x: cx, y: cy } = this.chartCenter;
    const r = this.chartRadius;

    // Subtle dark celestial plate behind the coordinate radar
    g.fillStyle(0x090e22, 0.42);
    g.fillCircle(cx, cy, r * 1.03);

    // Concentric coordinate radar rings
    const ringFactors = [0.28, 0.54, 0.80, 1.0];
    ringFactors.forEach((f, idx) => {
      g.lineStyle(idx === 3 ? 1.5 : 1, 0xe7c97a, idx === 3 ? 0.34 : 0.16);
      g.strokeCircle(cx, cy, r * f);
    });

    // Quadrant crosshairs (horizontal & vertical axes)
    g.lineStyle(1, 0xe7c97a, 0.22);
    g.beginPath();
    g.moveTo(cx - r * 1.04, cy);
    g.lineTo(cx + r * 1.04, cy);
    g.moveTo(cx, cy - r * 1.04);
    g.lineTo(cx, cy + r * 1.04);
    g.strokePath();

    // Diagonal faint azimuth lines
    g.lineStyle(1, 0x8ea4d8, 0.1);
    const diag = r * 0.98 * Math.SQRT1_2;
    g.beginPath();
    g.moveTo(cx - diag, cy - diag);
    g.lineTo(cx + diag, cy + diag);
    g.moveTo(cx - diag, cy + diag);
    g.lineTo(cx + diag, cy - diag);
    g.strokePath();

    // Degree tick marks around outer perimeter
    g.lineStyle(1, 0xe7c97a, 0.35);
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const inner = deg % 45 === 0 ? r * 0.95 : r * 0.975;
      g.beginPath();
      g.moveTo(cx + Math.cos(rad) * inner, cy + Math.sin(rad) * inner);
      g.lineTo(cx + Math.cos(rad) * r, cy + Math.sin(rad) * r);
      g.strokePath();
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepFrame(dt);
    this.pollHardwareGamepad();
  }

  private stepFrame(dt: number): void {
    this.simTime += dt;
    const w = this.scale.width;
    const h = this.scale.height;

    // 1. Twinkling starfield
    this.starfieldGfx.clear();
    for (const s of this.bgStars) {
      const twinkle = 0.55 + 0.45 * Math.sin(this.simTime * s.speed + s.phase);
      this.starfieldGfx.fillStyle(s.color, s.baseAlpha * twinkle);
      this.starfieldGfx.fillCircle(s.nx * w, s.ny * h, s.radius);
    }

    // 2. Constellation lines, active tether, hint wave, and mismatch flash
    this.linesGfx.clear();

    // Subtle radar sweep arm
    const sweepAngle = (this.simTime * 0.16) % (Math.PI * 2);
    this.linesGfx.lineStyle(1.2, 0x93c5fd, 0.09);
    this.linesGfx.beginPath();
    this.linesGfx.moveTo(this.chartCenter.x, this.chartCenter.y);
    this.linesGfx.lineTo(
      this.chartCenter.x + Math.cos(sweepAngle) * this.chartRadius,
      this.chartCenter.y + Math.sin(sweepAngle) * this.chartRadius
    );
    this.linesGfx.strokePath();

    // Draw completed & active constellation edges with luminous outer glow + traveling starlight pulse
    for (let i = 0; i < this.links.length; i++) {
      const link = this.links[i];
      const a = this.nodeVisuals.get(link.fromNodeId);
      const b = this.nodeVisuals.get(link.toNodeId);
      if (!a || !b) continue;

      const motif = MOTIFS[link.motifId];
      const isMapped = this.mappedMotifs.has(link.motifId);
      const pulse = 0.72 + 0.28 * Math.sin(this.simTime * 2.8 + i * 0.9);

      // Outer luminous aura
      this.linesGfx.lineStyle(isMapped ? 8 : 6, motif.colorInt, (isMapped ? 0.26 : 0.18) * pulse);
      this.linesGfx.beginPath();
      this.linesGfx.moveTo(a.x, a.y);
      this.linesGfx.lineTo(b.x, b.y);
      this.linesGfx.strokePath();

      // Core star-line
      this.linesGfx.lineStyle(isMapped ? 2.6 : 2.0, 0xffffff, 0.85 * pulse);
      this.linesGfx.beginPath();
      this.linesGfx.moveTo(a.x, a.y);
      this.linesGfx.lineTo(b.x, b.y);
      this.linesGfx.strokePath();

      // Traveling starlight orb along the link
      const t = (this.simTime * 0.42 + i * 0.31) % 1;
      const px = Phaser.Math.Linear(a.x, b.x, t);
      const py = Phaser.Math.Linear(a.y, b.y, t);
      this.linesGfx.fillStyle(motif.colorInt, 0.92);
      this.linesGfx.fillCircle(px, py, isMapped ? 3.5 : 2.6);
    }

    // Active selection tether
    if (this.selectedNodeId && this.interactiveEnabled) {
      const sel = this.nodeVisuals.get(this.selectedNodeId);
      if (sel) {
        const motif = MOTIFS[sel.data.motifId];
        const targetX = this.pointerWorld.x || sel.x;
        const targetY = this.pointerWorld.y || sel.y;
        this.linesGfx.lineStyle(2.2, motif.colorInt, 0.55);
        this.drawDashedLine(this.linesGfx, sel.x, sel.y, targetX, targetY, 8, 6);
      }
    }

    // Mismatch amber warning flash line
    if (this.mismatchFlash) {
      if (this.simTime >= this.mismatchFlash.expiresAt) {
        this.mismatchFlash = null;
      } else {
        const a = this.nodeVisuals.get(this.mismatchFlash.fromId);
        const b = this.nodeVisuals.get(this.mismatchFlash.toId);
        if (a && b) {
          const alpha = Math.max(0, (this.mismatchFlash.expiresAt - this.simTime) / 0.9);
          this.linesGfx.lineStyle(3.2, 0xf59e0b, alpha * 0.9);
          this.drawDashedLine(this.linesGfx, a.x, a.y, b.x, b.y, 7, 6);
        }
      }
    }

    // Pulse Hint expanding wave & star beacons
    this.fxGfx.clear();
    if (this.hintPair) {
      if (this.simTime >= this.hintPair.expiresAt) {
        this.hintPair = null;
      } else {
        const elapsed = this.simTime - this.hintPair.startedAt;
        // Radar pulse wave from center
        if (elapsed < 1.2) {
          const waveP = elapsed / 1.2;
          this.fxGfx.lineStyle(2.5, 0xe7c97a, (1 - waveP) * 0.65);
          this.fxGfx.strokeCircle(this.chartCenter.x, this.chartCenter.y, this.chartRadius * waveP * 1.05);
        }
        const a = this.nodeVisuals.get(this.hintPair.fromId);
        const b = this.nodeVisuals.get(this.hintPair.toId);
        if (a && b) {
          const beacon = 0.5 + 0.5 * Math.sin(this.simTime * 8);
          this.fxGfx.lineStyle(2.2, 0xe7c97a, 0.55 + 0.4 * beacon);
          this.fxGfx.strokeCircle(a.x, a.y, 30 + beacon * 8);
          this.fxGfx.strokeCircle(b.x, b.y, 30 + beacon * 8);
          this.fxGfx.lineStyle(1.8, 0xe7c97a, 0.45 * beacon);
          this.drawDashedLine(this.fxGfx, a.x, a.y, b.x, b.y, 6, 6);
        }
      }
    }

    // 3. Node breathing, selection glow, wobble & amber highlight
    for (const nv of this.nodeVisuals.values()) {
      const motif = MOTIFS[nv.data.motifId];
      const isSelected = this.selectedNodeId === nv.data.id;
      const isMapped = this.mappedMotifs.has(nv.data.motifId);
      const isAmber = this.simTime < nv.amberUntil;

      // Wobble offset on mismatch
      let ox = 0;
      if (this.simTime < nv.wobbleUntil) {
        const remain = (nv.wobbleUntil - this.simTime) / 0.65;
        ox = Math.sin(this.simTime * 48) * 5.5 * remain;
      }
      nv.container.setPosition(nv.x + ox, nv.y);

      const breathe = 0.85 + 0.15 * Math.sin(this.simTime * 2.3 + nv.data.chapterIndex * 1.4);
      if (isAmber) {
        nv.halo.setFillStyle(0xf59e0b, 0.42);
        nv.ring.setStrokeStyle(2.8, 0xf59e0b, 1);
      } else if (isSelected) {
        nv.halo.setFillStyle(motif.colorInt, 0.42 * breathe);
        nv.ring.setStrokeStyle(3, 0xffffff, 0.98);
      } else if (isMapped) {
        nv.halo.setFillStyle(motif.colorInt, 0.3 * breathe);
        nv.ring.setStrokeStyle(2.4, motif.colorInt, 0.95);
      } else {
        nv.halo.setFillStyle(motif.colorInt, 0.14 * breathe);
        nv.ring.setStrokeStyle(1.7, motif.colorInt, 0.65);
      }
    }

    // 4. Starlight burst particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.95;
      p.vy *= 0.95;
      const alpha = 1 - p.life / p.maxLife;
      this.fxGfx.fillStyle(p.color, alpha);
      this.fxGfx.fillCircle(p.x, p.y, p.size * alpha);
    }
  }

  private drawDashedLine(
    g: Phaser.GameObjects.Graphics,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    dashLen: number,
    gapLen: number
  ): void {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return;
    const ux = dx / dist;
    const uy = dy / dist;
    let pos = 0;
    g.beginPath();
    while (pos < dist) {
      const end = Math.min(pos + dashLen, dist);
      g.moveTo(x1 + ux * pos, y1 + uy * pos);
      g.lineTo(x1 + ux * end, y1 + uy * end);
      pos += dashLen + gapLen;
    }
    g.strokePath();
  }

  private pollHardwareGamepad(): void {
    if (!this.interactiveEnabled || typeof navigator === 'undefined' || !navigator.getGamepads) return;
    if (this.simTime - this.lastGamepadPoll < 0.14) return;
    const pads = navigator.getGamepads();
    const pad = pads ? pads[0] : null;
    if (!pad) return;

    const aPressed = Boolean(pad.buttons[0]?.pressed);
    const xPressed = Boolean(pad.buttons[2]?.pressed || pad.buttons[3]?.pressed);
    const leftPressed = Boolean(pad.buttons[14]?.pressed || (pad.axes[0] ?? 0) < -0.5);
    const rightPressed = Boolean(pad.buttons[15]?.pressed || (pad.axes[0] ?? 0) > 0.5);

    if (leftPressed && !this.prevGamepadButtons.left) {
      this.cycleKeyboardFocus(-1);
      this.lastGamepadPoll = this.simTime;
    } else if (rightPressed && !this.prevGamepadButtons.right) {
      this.cycleKeyboardFocus(1);
      this.lastGamepadPoll = this.simTime;
    }
    if (aPressed && !this.prevGamepadButtons.a) {
      this.activateKeyboardFocus();
      this.lastGamepadPoll = this.simTime;
    }
    if (xPressed && !this.prevGamepadButtons.x) {
      this.triggerPulseHint();
      this.lastGamepadPoll = this.simTime;
    }

    this.prevGamepadButtons = { a: aPressed, x: xPressed, left: leftPressed, right: rightPressed };
  }
}
