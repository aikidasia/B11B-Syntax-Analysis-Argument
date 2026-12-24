import Phaser from 'phaser';
import type { ParticleOption } from '../types';

export interface SwitchboardCallbacks {
  onWireSelect: (option: ParticleOption) => void;
  onCablePickup: () => void;
}

interface TerminalNode {
  option: ParticleOption;
  x: number;
  y: number;
  w: number;
  h: number;
  jackX: number;
  jackY: number;
  hitZone: Phaser.GameObjects.Zone;
  labelText: Phaser.GameObjects.Text;
  keyBadge: Phaser.GameObjects.Text;
  hovered: boolean;
  state: 'idle' | 'correct' | 'wrong';
}

export class SwitchboardPanel extends Phaser.GameObjects.Container {
  private callbacks: SwitchboardCallbacks;
  private boardGfx: Phaser.GameObjects.Graphics;
  private wireGfx: Phaser.GameObjects.Graphics;
  private sparkGfx: Phaser.GameObjects.Graphics;
  private verbTitleText: Phaser.GameObjects.Text;
  private verbCoreText: Phaser.GameObjects.Text;
  private dragHintText: Phaser.GameObjects.Text;
  private verbHitZone: Phaser.GameObjects.Zone;

  private panelW = 540;
  private panelH = 260;
  private verbJackX = -170;
  private verbJackY = 0;
  private verbBoxW = 148;
  private verbBoxH = 88;

  private terminals: TerminalNode[] = [];
  private isDragging = false;
  private dragX = 0;
  private dragY = 0;
  private connectedTerminal: TerminalNode | null = null;
  private pulseTime = 0;
  private locked = false;

  private pointerMoveHandler: (p: Phaser.Input.Pointer) => void;
  private pointerUpHandler: (p: Phaser.Input.Pointer) => void;

  constructor(scene: Phaser.Scene, x: number, y: number, callbacks: SwitchboardCallbacks) {
    super(scene, x, y);
    this.callbacks = callbacks;

    this.boardGfx = scene.add.graphics();
    this.wireGfx = scene.add.graphics();
    this.sparkGfx = scene.add.graphics();

    this.verbTitleText = scene.add
      .text(0, 0, 'BASE VERB CORE', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '12px',
        color: '#f59e0b'
      })
      .setOrigin(0.5);

    this.verbCoreText = scene.add
      .text(0, 0, 'GIVE', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '30px',
        color: '#fef3c7'
      })
      .setOrigin(0.5);

    this.dragHintText = scene.add
      .text(0, 0, 'Drag cable or tap terminal', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '12px',
        color: '#94a3b8'
      })
      .setOrigin(0.5);

    this.verbHitZone = scene.add.zone(0, 0, 150, 90).setInteractive({ useHandCursor: true });
    this.verbHitZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.locked) return;
      this.isDragging = true;
      const local = this.worldToLocal(pointer.x, pointer.y);
      this.dragX = local.x;
      this.dragY = local.y;
      this.callbacks.onCablePickup();
    });

    this.add([
      this.boardGfx,
      this.verbTitleText,
      this.verbCoreText,
      this.dragHintText,
      this.verbHitZone,
      this.wireGfx,
      this.sparkGfx
    ]);

    this.pointerMoveHandler = (pointer: Phaser.Input.Pointer) => {
      if (!this.isDragging) return;
      const local = this.worldToLocal(pointer.x, pointer.y);
      this.dragX = local.x;
      this.dragY = local.y;
      this.updateHoverFromPoint(local.x, local.y);
    };

    this.pointerUpHandler = (pointer: Phaser.Input.Pointer) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      const local = this.worldToLocal(pointer.x, pointer.y);
      const hit = this.findTerminalAt(local.x, local.y);
      if (hit && !this.locked) {
        this.connectToTerminal(hit);
      }
      this.clearHovers();
    };

    scene.input.on('pointermove', this.pointerMoveHandler);
    scene.input.on('pointerup', this.pointerUpHandler);
  }

  public destroy(fromScene?: boolean): void {
    this.scene?.input?.off('pointermove', this.pointerMoveHandler);
    this.scene?.input?.off('pointerup', this.pointerUpHandler);
    this.clearTerminals();
    super.destroy(fromScene);
  }

  private worldToLocal(wx: number, wy: number): { x: number; y: number } {
    return { x: wx - this.x, y: wy - this.y };
  }

  public setLocked(locked: boolean): void {
    this.locked = locked;
    if (locked) {
      this.isDragging = false;
    }
  }

  public setPanelSize(w: number, h: number): void {
    this.panelW = Math.max(300, Math.round(w));
    this.panelH = Math.max(175, Math.round(h));
    this.layoutNodes();
    this.redrawBoard();
  }

  public loadDispatch(baseVerb: string, options: ParticleOption[]): void {
    this.clearTerminals();
    this.connectedTerminal = null;
    this.isDragging = false;
    this.locked = false;
    this.verbCoreText.setText(baseVerb);

    const isCoarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    this.dragHintText.setText(isCoarse ? 'Tap a particle or drag wire' : 'Drag wire or click [1–4]');

    options.forEach((opt, idx) => {
      const hitZone = this.scene.add.zone(0, 0, 140, 48).setInteractive({ useHandCursor: true });
      const labelText = this.scene.add
        .text(0, 0, opt.particle, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '21px',
          color: '#f8fafc'
        })
        .setOrigin(0.5);
      const keyBadge = this.scene.add
        .text(0, 0, `${idx + 1}`, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '12px',
          color: '#94a3b8'
        })
        .setOrigin(0.5);

      const node: TerminalNode = {
        option: opt,
        x: 0,
        y: 0,
        w: 140,
        h: 46,
        jackX: 0,
        jackY: 0,
        hitZone,
        labelText,
        keyBadge,
        hovered: false,
        state: 'idle'
      };

      hitZone.on('pointerover', () => {
        if (!this.locked) {
          node.hovered = true;
          this.redrawBoard();
        }
      });
      hitZone.on('pointerout', () => {
        node.hovered = false;
        this.redrawBoard();
      });
      hitZone.on('pointerdown', () => {
        if (this.locked) return;
        this.connectToTerminal(node);
      });

      this.terminals.push(node);
      this.add([hitZone, labelText, keyBadge]);
    });

    // Ensure wires & sparks stay on top of board labels
    this.bringToTop(this.wireGfx);
    this.bringToTop(this.sparkGfx);

    this.layoutNodes();
    this.redrawBoard();
  }

  public triggerByIndex(index: number): void {
    if (this.locked) return;
    const node = this.terminals[index];
    if (node) {
      this.connectToTerminal(node);
    }
  }

  public triggerByParticle(particle: string): void {
    if (this.locked) return;
    const node = this.terminals.find((t) => t.option.particle.toUpperCase() === particle.toUpperCase());
    if (node) {
      this.connectToTerminal(node);
    }
  }

  private connectToTerminal(node: TerminalNode): void {
    this.connectedTerminal = node;
    this.terminals.forEach((t) => {
      if (t !== node && t.state !== 'wrong') t.state = 'idle';
    });
    node.state = node.option.isCorrect ? 'correct' : 'wrong';
    this.redrawBoard();
    this.callbacks.onWireSelect(node.option);
  }

  private clearTerminals(): void {
    this.terminals.forEach((t) => {
      t.hitZone.destroy();
      t.labelText.destroy();
      t.keyBadge.destroy();
    });
    this.terminals = [];
  }

  private clearHovers(): void {
    this.terminals.forEach((t) => {
      t.hovered = false;
    });
    this.redrawBoard();
  }

  private updateHoverFromPoint(lx: number, ly: number): void {
    let changed = false;
    this.terminals.forEach((t) => {
      const hit =
        Math.abs(lx - t.x) <= t.w / 2 + 16 && Math.abs(ly - t.y) <= t.h / 2 + 6;
      if (t.hovered !== hit) {
        t.hovered = hit;
        changed = true;
      }
    });
    if (changed) this.redrawBoard();
  }

  private findTerminalAt(lx: number, ly: number): TerminalNode | null {
    for (const t of this.terminals) {
      if (Math.abs(lx - t.x) <= t.w / 2 + 22 && Math.abs(ly - t.y) <= t.h / 2 + 10) {
        return t;
      }
    }
    return null;
  }

  private layoutNodes(): void {
    const w = this.panelW;
    const h = this.panelH;
    const hw = w / 2;

    this.verbBoxW = Math.max(108, Math.min(156, Math.round(w * 0.29)));
    this.verbBoxH = Math.max(76, Math.min(106, Math.round(h * 0.42)));
    const verbCenterX = -hw + 20 + this.verbBoxW / 2;
    this.verbJackX = verbCenterX + this.verbBoxW / 2 + 6;
    this.verbJackY = 0;

    this.verbTitleText.setPosition(verbCenterX, -this.verbBoxH / 2 - 14);
    this.verbCoreText
      .setPosition(verbCenterX, 0)
      .setFontSize(`${Math.max(22, Math.min(32, Math.round(this.verbBoxW * 0.22)))}px`);
    this.dragHintText.setPosition(verbCenterX, this.verbBoxH / 2 + 18);
    this.verbHitZone.setPosition(verbCenterX + 8, 0).setSize(this.verbBoxW + 24, this.verbBoxH + 20);

    const count = this.terminals.length;
    if (count === 0) return;

    const termW = Math.max(116, Math.min(176, Math.round(w * 0.34)));
    const availH = h - 26;
    const gap = Math.max(6, Math.min(12, Math.round(h * 0.035)));
    const termH = Math.max(40, Math.min(54, Math.floor((availH - gap * (count - 1)) / count)));
    const totalStackH = termH * count + gap * (count - 1);
    const startY = -totalStackH / 2 + termH / 2;
    const termX = hw - 18 - termW / 2;

    this.terminals.forEach((node, idx) => {
      node.w = termW;
      node.h = termH;
      node.x = termX;
      node.y = startY + idx * (termH + gap);
      node.jackX = termX - termW / 2 - 6;
      node.jackY = node.y;

      node.hitZone.setPosition(node.x - 6, node.y).setSize(termW + 20, Math.max(44, termH));
      node.labelText
        .setPosition(node.x + 6, node.y)
        .setFontSize(`${Math.max(17, Math.min(22, Math.round(termH * 0.45)))}px`);
      node.keyBadge.setPosition(node.x + termW / 2 - 14, node.y);
    });
  }

  private redrawBoard(): void {
    const w = this.panelW;
    const h = this.panelH;
    const hw = w / 2;
    const hh = h / 2;

    this.boardGfx.clear();

    // Brushed slate switchboard chassis
    this.boardGfx.fillStyle(0x111a26, 0.94);
    this.boardGfx.fillRoundedRect(-hw, -hh, w, h, 14);
    this.boardGfx.lineStyle(2.5, 0xc88a55, 0.9);
    this.boardGfx.strokeRoundedRect(-hw, -hh, w, h, 14);

    // Subtle brass corner rivets
    const rivets = [
      [-hw + 10, -hh + 10],
      [hw - 10, -hh + 10],
      [-hw + 10, hh - 10],
      [hw - 10, hh - 10]
    ];
    this.boardGfx.fillStyle(0xd99b66, 0.8);
    rivets.forEach(([rx, ry]) => this.boardGfx.fillCircle(rx, ry, 3.5));

    // Faint circuit trace guide lines between verb jack and terminal jacks
    this.boardGfx.lineStyle(2, 0x334155, 0.55);
    this.terminals.forEach((t) => {
      const midX = (this.verbJackX + t.jackX) * 0.5;
      this.boardGfx.lineBetween(this.verbJackX, this.verbJackY, midX, this.verbJackY);
      this.boardGfx.lineBetween(midX, this.verbJackY, midX, t.jackY);
      this.boardGfx.lineBetween(midX, t.jackY, t.jackX, t.jackY);
    });

    // Base Verb Core box
    const vx = this.verbJackX - this.verbBoxW / 2 - 6;
    this.boardGfx.fillStyle(0x1e293b, 1);
    this.boardGfx.fillRoundedRect(vx - this.verbBoxW / 2, -this.verbBoxH / 2, this.verbBoxW, this.verbBoxH, 10);
    this.boardGfx.lineStyle(2.5, 0xf59e0b, 0.95);
    this.boardGfx.strokeRoundedRect(vx - this.verbBoxW / 2, -this.verbBoxH / 2, this.verbBoxW, this.verbBoxH, 10);

    // Copper Verb Jack socket
    this.boardGfx.fillStyle(0xd97706, 1);
    this.boardGfx.fillCircle(this.verbJackX, this.verbJackY, 11);
    this.boardGfx.fillStyle(0x0f172a, 1);
    this.boardGfx.fillCircle(this.verbJackX, this.verbJackY, 6);
    this.boardGfx.lineStyle(2, 0xfef3c7, 0.8);
    this.boardGfx.strokeCircle(this.verbJackX, this.verbJackY, 11);

    // Particle Terminal boxes
    this.terminals.forEach((t) => {
      let fill = 0x1e293b;
      let stroke = 0x38bdf8;
      let ledColor = 0x475569;

      if (t.state === 'correct') {
        fill = 0x065f46;
        stroke = 0x34d399;
        ledColor = 0x34d399;
      } else if (t.state === 'wrong') {
        fill = 0x7c2d12;
        stroke = 0xf97316;
        ledColor = 0xf97316;
      } else if (t.hovered) {
        fill = 0x164e63;
        stroke = 0x67e8f9;
        ledColor = 0x38bdf8;
      }

      this.boardGfx.fillStyle(fill, 0.98);
      this.boardGfx.fillRoundedRect(t.x - t.w / 2, t.y - t.h / 2, t.w, t.h, 9);
      this.boardGfx.lineStyle(t.hovered || t.state !== 'idle' ? 2.5 : 1.5, stroke, 0.95);
      this.boardGfx.strokeRoundedRect(t.x - t.w / 2, t.y - t.h / 2, t.w, t.h, 9);

      // Left copper jack socket
      this.boardGfx.fillStyle(0xc88a55, 1);
      this.boardGfx.fillCircle(t.jackX, t.jackY, 9);
      this.boardGfx.fillStyle(0x0f172a, 1);
      this.boardGfx.fillCircle(t.jackX, t.jackY, 4.5);

      // Status LED dot
      this.boardGfx.fillStyle(ledColor, 1);
      this.boardGfx.fillCircle(t.x - t.w / 2 + 14, t.y, 4.5);
    });
  }

  public tick(dt: number): void {
    this.pulseTime += dt;
    this.wireGfx.clear();
    this.sparkGfx.clear();

    let endX = this.verbJackX + 22;
    let endY = this.verbJackY + 18;
    let wireColor = 0x38bdf8;
    let glowColor = 0x67e8f9;
    let hasActiveWire = false;

    if (this.isDragging) {
      endX = this.dragX;
      endY = this.dragY;
      wireColor = 0x38bdf8;
      glowColor = 0xbae6fd;
      hasActiveWire = true;
    } else if (this.connectedTerminal) {
      endX = this.connectedTerminal.jackX;
      endY = this.connectedTerminal.jackY;
      if (this.connectedTerminal.state === 'correct') {
        wireColor = 0x10b981;
        glowColor = 0x6ee7b7;
      } else {
        wireColor = 0xf97316;
        glowColor = 0xfed7aa;
      }
      hasActiveWire = true;
    }

    if (!hasActiveWire) {
      // Gentle pulsing invitation ring on verb jack
      const r = 12 + Math.sin(this.pulseTime * 5) * 3;
      this.sparkGfx.lineStyle(2, 0xfbbf24, 0.55 + Math.sin(this.pulseTime * 5) * 0.35);
      this.sparkGfx.strokeCircle(this.verbJackX, this.verbJackY, r);
      return;
    }

    // Draw smooth sagging patch cable using quadratic bezier sampled points
    const sag = Math.min(48, Math.abs(endX - this.verbJackX) * 0.22 + 14);
    const ctrlX = (this.verbJackX + endX) * 0.5;
    const ctrlY = (this.verbJackY + endY) * 0.5 + sag;

    const pts: Array<{ x: number; y: number }> = [];
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const omt = 1 - t;
      const px = omt * omt * this.verbJackX + 2 * omt * t * ctrlX + t * t * endX;
      const py = omt * omt * this.verbJackY + 2 * omt * t * ctrlY + t * t * endY;
      pts.push({ x: px, y: py });
    }

    // Outer glow
    this.wireGfx.lineStyle(10, wireColor, 0.28);
    this.wireGfx.beginPath();
    this.wireGfx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) this.wireGfx.lineTo(pts[i].x, pts[i].y);
    this.wireGfx.strokePath();

    // Core cable
    this.wireGfx.lineStyle(4.5, wireColor, 0.98);
    this.wireGfx.beginPath();
    this.wireGfx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) this.wireGfx.lineTo(pts[i].x, pts[i].y);
    this.wireGfx.strokePath();

    // Traveling electric signal pulse along the wire
    const pulsePos = (this.pulseTime * 1.9) % 1;
    const idx = Math.min(pts.length - 1, Math.floor(pulsePos * pts.length));
    this.sparkGfx.fillStyle(glowColor, 0.95);
    this.sparkGfx.fillCircle(pts[idx].x, pts[idx].y, 5.5);

    // Plug caps at both ends
    this.sparkGfx.fillStyle(0xfef3c7, 1);
    this.sparkGfx.fillCircle(this.verbJackX, this.verbJackY, 5);
    this.sparkGfx.fillStyle(glowColor, 1);
    this.sparkGfx.fillCircle(endX, endY, 6);

    // If wrong mishap, draw crackling orange sparks at terminal
    if (this.connectedTerminal && this.connectedTerminal.state === 'wrong') {
      for (let i = 0; i < 4; i++) {
        const ang = this.pulseTime * 12 + (i * Math.PI) / 2;
        const dist = 10 + ((this.pulseTime * 40 + i * 7) % 12);
        this.sparkGfx.lineStyle(2, 0xfef08a, 0.9);
        this.sparkGfx.lineBetween(
          endX + Math.cos(ang) * 6,
          endY + Math.sin(ang) * 6,
          endX + Math.cos(ang) * dist,
          endY + Math.sin(ang) * dist
        );
      }
    }
  }
}
