import Phaser from 'phaser';
import type { AnimMotionStyle, PropKey, ReporterPose } from '../types';

interface PropTextureInfo {
  key: 'props_a' | 'props_b';
  frame: number;
  baseScale: number;
}

const PROP_MAP: Record<PropKey, PropTextureInfo> = {
  mic: { key: 'props_a', frame: 0, baseScale: 0.42 },
  folder: { key: 'props_a', frame: 1, baseScale: 0.42 },
  calendar: { key: 'props_a', frame: 2, baseScale: 0.42 },
  extinguisher: { key: 'props_a', frame: 3, baseScale: 0.42 },
  magnifier: { key: 'props_b', frame: 0, baseScale: 0.22 },
  rulebook: { key: 'props_b', frame: 1, baseScale: 0.22 },
  megaphone: { key: 'props_b', frame: 2, baseScale: 0.22 },
  phone: { key: 'props_b', frame: 3, baseScale: 0.22 }
};

export class StudioMonitor extends Phaser.GameObjects.Container {
  private bgGfx: Phaser.GameObjects.Graphics;
  private stageGfx: Phaser.GameObjects.Graphics;
  private fxGfx: Phaser.GameObjects.Graphics;
  private scanlineGfx: Phaser.GameObjects.Graphics;
  private reporter: Phaser.GameObjects.Sprite;
  private propMain: Phaser.GameObjects.Sprite;
  private propExtra: Phaser.GameObjects.Sprite;
  private deskTagBg: Phaser.GameObjects.Graphics;
  private deskTagText: Phaser.GameObjects.Text;
  private statusBadgeBg: Phaser.GameObjects.Graphics;
  private statusBadgeText: Phaser.GameObjects.Text;
  private speechBubbleBg: Phaser.GameObjects.Graphics;
  private speechText: Phaser.GameObjects.Text;
  private cueBarBg: Phaser.GameObjects.Graphics;
  private cueText: Phaser.GameObjects.Text;

  private monitorW = 420;
  private monitorH = 260;
  private activeStyle: AnimMotionStyle = 'refuse_quit';
  private isMishapMode = false;
  private isSuccessMode = false;
  private animTime = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);

    this.bgGfx = scene.add.graphics();
    this.stageGfx = scene.add.graphics();
    this.fxGfx = scene.add.graphics();
    this.scanlineGfx = scene.add.graphics();

    this.reporter = scene.add.sprite(0, 12, 'reporter', 0);
    this.propMain = scene.add.sprite(65, 18, 'props_a', 0);
    this.propExtra = scene.add.sprite(-70, 20, 'props_a', 1).setVisible(false);

    this.deskTagBg = scene.add.graphics();
    this.deskTagText = scene.add
      .text(0, 0, 'TOKYO DESK', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '14px',
        color: '#fef3c7'
      })
      .setOrigin(0, 0.5);

    this.statusBadgeBg = scene.add.graphics();
    this.statusBadgeText = scene.add
      .text(0, 0, 'LIVE BRIEF', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '13px',
        color: '#ffffff'
      })
      .setOrigin(1, 0.5);

    this.speechBubbleBg = scene.add.graphics();
    this.speechText = scene.add
      .text(0, 0, '', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '14px',
        color: '#0f172a',
        align: 'center'
      })
      .setOrigin(0.5);

    this.cueBarBg = scene.add.graphics();
    this.cueText = scene.add
      .text(0, 0, '', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '14px',
        color: '#e2e8f0',
        align: 'center'
      })
      .setOrigin(0.5);

    this.add([
      this.bgGfx,
      this.stageGfx,
      this.reporter,
      this.propMain,
      this.propExtra,
      this.fxGfx,
      this.speechBubbleBg,
      this.speechText,
      this.scanlineGfx,
      this.deskTagBg,
      this.deskTagText,
      this.statusBadgeBg,
      this.statusBadgeText,
      this.cueBarBg,
      this.cueText
    ]);
  }

  public setMonitorSize(w: number, h: number): void {
    this.monitorW = Math.max(260, Math.round(w));
    this.monitorH = Math.max(170, Math.round(h));
    this.redrawFrame();
  }

  private redrawFrame(): void {
    const w = this.monitorW;
    const h = this.monitorH;
    const hw = w / 2;
    const hh = h / 2;

    this.bgGfx.clear();
    // Outer brushed copper & dark slate monitor bezel
    this.bgGfx.fillStyle(0x0b121c, 0.96);
    this.bgGfx.fillRoundedRect(-hw - 8, -hh - 8, w + 16, h + 16, 16);
    this.bgGfx.lineStyle(3, this.isMishapMode ? 0xf97316 : this.isSuccessMode ? 0x10b981 : 0xc88a55, 1);
    this.bgGfx.strokeRoundedRect(-hw - 8, -hh - 8, w + 16, h + 16, 16);

    // Inner screen backdrop
    this.stageGfx.clear();
    const bgTop = this.isMishapMode ? 0x3b1818 : this.isSuccessMode ? 0x103329 : 0x172b42;
    const bgBot = this.isMishapMode ? 0x241016 : this.isSuccessMode ? 0x0b221e : 0x0f1d2e;
    this.stageGfx.fillGradientStyle(bgTop, bgTop, bgBot, bgBot, 1);
    this.stageGfx.fillRoundedRect(-hw, -hh, w, h, 10);

    // Subtle newsroom backdrop grid lines
    this.stageGfx.lineStyle(1, this.isMishapMode ? 0xfb923c : 0x38bdf8, 0.14);
    for (let gx = -hw + 24; gx < hw; gx += 32) {
      this.stageGfx.lineBetween(gx, -hh + 30, gx, hh - 32);
    }
    for (let gy = -hh + 36; gy < hh - 30; gy += 28) {
      this.stageGfx.lineBetween(-hw + 8, gy, hw - 8, gy);
    }

    // Studio floor / newsdesk ledge inside monitor
    const cueH = Math.max(36, Math.round(h * 0.145));
    const ledgeY = hh - cueH - 22;
    this.stageGfx.fillStyle(0x3f291c, 0.94);
    this.stageGfx.fillRect(-hw + 2, ledgeY, w - 4, 22);
    this.stageGfx.lineStyle(2, 0xc88a55, 0.75);
    this.stageGfx.lineBetween(-hw + 2, ledgeY, hw - 2, ledgeY);

    // Subtle scanlines
    this.scanlineGfx.clear();
    this.scanlineGfx.fillStyle(0x000000, 0.07);
    for (let sy = -hh + 4; sy < hh - cueH - 6; sy += 6) {
      this.scanlineGfx.fillRect(-hw + 2, sy, w - 4, 2);
    }

    // Top-left desk tag
    this.deskTagBg.clear();
    this.deskTagBg.fillStyle(0x0f172a, 0.88);
    this.deskTagBg.fillRoundedRect(-hw + 8, -hh + 8, 134, 24, 6);
    this.deskTagBg.lineStyle(1.5, 0x38bdf8, 0.8);
    this.deskTagBg.strokeRoundedRect(-hw + 8, -hh + 8, 134, 24, 6);
    this.deskTagText.setPosition(-hw + 16, -hh + 20);

    // Top-right LIVE / MISHAP / ON AIR badge
    const badgeColor = this.isMishapMode ? 0xea580c : this.isSuccessMode ? 0x059669 : 0xdc2626;
    this.statusBadgeBg.clear();
    this.statusBadgeBg.fillStyle(badgeColor, 0.95);
    this.statusBadgeBg.fillRoundedRect(hw - 116, -hh + 8, 108, 24, 6);
    this.statusBadgeText.setPosition(hw - 16, -hh + 20);

    // Bottom cue bar inside monitor
    this.cueBarBg.clear();
    this.cueBarBg.fillStyle(this.isMishapMode ? 0x7c2d12 : this.isSuccessMode ? 0x064e3b : 0x0f172a, 0.95);
    this.cueBarBg.fillRoundedRect(-hw + 4, hh - cueH - 4, w - 8, cueH, 6);
    this.cueBarBg.lineStyle(1, this.isMishapMode ? 0xfb923c : this.isSuccessMode ? 0x34d399 : 0x38bdf8, 0.45);
    this.cueBarBg.strokeRoundedRect(-hw + 4, hh - cueH - 4, w - 8, cueH, 6);
    this.cueText
      .setPosition(0, hh - cueH / 2 - 4)
      .setStyle({
        fontSize: `${Math.max(12, Math.min(15, Math.round(w * 0.033)))}px`,
        wordWrap: { width: w - 24 }
      });

    // Scale reporter & props generously relative to monitor height
    const unitScale = Math.min(1.42, Math.max(0.65, (h - cueH - 50) / 215));
    this.reporter.setScale(0.76 * unitScale);
    this.applyPropScale(this.propMain, unitScale);
    this.applyPropScale(this.propExtra, unitScale);
  }

  private applyPropScale(sprite: Phaser.GameObjects.Sprite, unitScale: number): void {
    const texKey = sprite.texture.key;
    const base = texKey === 'props_b' ? 0.28 : 0.54;
    sprite.setScale(base * unitScale);
  }

  public showBrief(
    region: string,
    cue: string,
    style: AnimMotionStyle,
    prop: PropKey,
    pose: ReporterPose
  ): void {
    this.isMishapMode = false;
    this.isSuccessMode = false;
    this.activeStyle = style;
    this.animTime = 0;

    this.deskTagText.setText(region);
    this.statusBadgeText.setText('● BRIEF');
    this.cueText.setText(cue).setColor('#e0f2fe');

    this.reporter.setFrame(pose).setRotation(0).setFlipX(false).setAlpha(1);
    const pInfo = PROP_MAP[prop];
    this.propMain.setTexture(pInfo.key, pInfo.frame).setVisible(true).setRotation(0).setAlpha(1);
    this.propExtra.setVisible(false).setRotation(0).setAlpha(1);

    this.setSpeechBubble(this.getBriefBubbleText(style), false);
    this.redrawFrame();
  }

  public showMishap(
    mishapAnim: AnimMotionStyle,
    prop: PropKey,
    caption: string,
    particleLabel: string
  ): void {
    this.isMishapMode = true;
    this.isSuccessMode = false;
    this.activeStyle = mishapAnim;
    this.animTime = 0;

    this.statusBadgeText.setText('! MISHAP');
    this.cueText.setText(caption).setColor('#fed7aa');

    this.reporter.setFrame(1).setRotation(0).setFlipX(false).setAlpha(1);
    const pInfo = PROP_MAP[prop];
    this.propMain.setTexture(pInfo.key, pInfo.frame).setVisible(true).setRotation(0).setAlpha(1);
    this.propExtra.setVisible(false).setRotation(0).setAlpha(1);

    if (mishapAnim === 'mishap_handout_secrets' || mishapAnim === 'mishap_stack_boxes') {
      this.propExtra.setTexture(pInfo.key, pInfo.frame).setVisible(true);
    } else if (mishapAnim === 'mishap_spray_calendar') {
      this.propExtra.setTexture('props_a', 2).setVisible(true);
    }

    this.setSpeechBubble(particleLabel, true);
    this.redrawFrame();
  }

  public showSuccess(caption: string, verbPhrase: string, prop: PropKey): void {
    this.isMishapMode = false;
    this.isSuccessMode = true;
    this.animTime = 0;

    this.statusBadgeText.setText('✓ ON AIR');
    this.cueText.setText(caption).setColor('#a7f3d0');
    this.reporter.setFrame(3).setRotation(0).setFlipX(false).setAlpha(1);
    const pInfo = PROP_MAP[prop];
    this.propMain.setTexture(pInfo.key, pInfo.frame).setVisible(true).setRotation(0).setAlpha(1);
    this.propExtra.setVisible(false);
    this.setSpeechBubble(`${verbPhrase}!`, false);
    this.redrawFrame();
  }

  private getBriefBubbleText(style: AnimMotionStyle): string {
    switch (style) {
      case 'refuse_quit':
        return 'NEVER QUIT!';
      case 'surrender_stamp':
        return 'OKAY, APPROVED!';
      case 'leak_secret':
        return 'OOPS! SECRET!';
      case 'postpone_calendar':
        return 'MOVE TO MONDAY';
      case 'extinguish_fire':
        return 'PUT OUT FIRE!';
      case 'inspect_clue':
        return 'INVESTIGATING...';
      case 'lookup_book':
        return 'CHECKING ATLAS...';
      case 'execute_plan':
        return 'LAUNCHING TEST!';
      case 'keep_broadcasting':
        return 'STAYING LIVE!';
      case 'follow_rules':
        return 'RULES CHECKED!';
      case 'cancel_event':
        return 'MATCH CANCELED!';
      case 'reject_offer':
        return 'NO THANKS!';
      default:
        return 'LIVE BRIEF';
    }
  }

  private setSpeechBubble(label: string, isAlert: boolean): void {
    this.speechText.setText(label);
    const padX = 12;
    const bw = Math.max(92, this.speechText.width + padX * 2);
    const bh = 26;
    const bx = this.monitorW * 0.14;
    const by = -this.monitorH * 0.28;

    this.speechText.setPosition(bx, by).setColor(isAlert ? '#7c2d12' : '#0f172a');
    this.speechBubbleBg.clear();
    this.speechBubbleBg.fillStyle(isAlert ? 0xfef08a : 0xf8fafc, 0.96);
    this.speechBubbleBg.fillRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 8);
    this.speechBubbleBg.lineStyle(2, isAlert ? 0xea580c : 0x0284c7, 0.9);
    this.speechBubbleBg.strokeRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 8);
  }

  public tick(dt: number): void {
    this.animTime += dt;
    const t = this.animTime;
    const hw = this.monitorW / 2;
    const hh = this.monitorH / 2;
    const cueH = Math.max(36, Math.round(this.monitorH * 0.145));
    const baseY = hh - cueH - 22 - this.reporter.displayHeight * 0.42;
    const repX = -hw * 0.26;
    const propX = hw * 0.28;

    this.fxGfx.clear();

    if (this.isSuccessMode) {
      this.reporter.setPosition(repX, baseY - Math.abs(Math.sin(t * 7)) * 12);
      this.reporter.setRotation(Math.sin(t * 7) * 0.06);
      this.propMain.setPosition(propX, baseY - 6 + Math.sin(t * 5) * 6);
      this.propMain.setRotation(Math.sin(t * 5) * 0.1);
      // Celebratory cyan/gold broadcast stars
      for (let i = 0; i < 6; i++) {
        const ang = t * 2.5 + (i * Math.PI * 2) / 6;
        const r = 34 + Math.sin(t * 4 + i) * 8;
        this.fxGfx.fillStyle(i % 2 === 0 ? 0x34d399 : 0xfbbf24, 0.85);
        this.fxGfx.fillCircle(repX + Math.cos(ang) * r, baseY - 12 + Math.sin(ang) * (r * 0.6), 4);
      }
      return;
    }

    // Default gentle idle base
    this.reporter.setPosition(repX, baseY + Math.sin(t * 3.5) * 3);
    this.reporter.setRotation(Math.sin(t * 2.5) * 0.03);
    this.propMain.setPosition(propX, baseY + Math.cos(t * 3.5) * 4);
    this.propMain.setRotation(0);

    switch (this.activeStyle) {
      // --- BRIEF ANIMATIONS ---
      case 'refuse_quit': {
        this.reporter.setPosition(repX + Math.sin(t * 8) * 4, baseY - Math.abs(Math.sin(t * 8)) * 7);
        this.propMain.setPosition(propX, baseY - Math.abs(Math.sin(t * 6)) * 6);
        this.drawSweatDrops(repX + 26, baseY - 30, t);
        break;
      }
      case 'postpone_calendar': {
        const slide = (t * 0.9) % 1;
        this.propMain.setPosition(propX - 18 + slide * 36, baseY);
        this.fxGfx.lineStyle(3, 0x38bdf8, 0.9);
        this.fxGfx.lineBetween(propX - 30, baseY + 28, propX + 26, baseY + 28);
        this.fxGfx.fillStyle(0x38bdf8, 0.9);
        this.fxGfx.fillTriangle(propX + 34, baseY + 28, propX + 22, baseY + 21, propX + 22, baseY + 35);
        break;
      }
      case 'extinguish_fire': {
        this.propMain.setPosition(propX - 18, baseY);
        this.propMain.setRotation(-0.25 + Math.sin(t * 10) * 0.12);
        this.drawFlames(propX + 34, baseY + 18, t, 1.0);
        this.drawFoamStream(propX - 6, baseY - 8, propX + 30, baseY + 12, t);
        break;
      }
      case 'inspect_clue': {
        this.reporter.setPosition(repX + 10, baseY + 4);
        this.propMain.setPosition(propX - 10 + Math.cos(t * 3) * 16, baseY + Math.sin(t * 3) * 10);
        this.propMain.setRotation(Math.sin(t * 3) * 0.18);
        // Glowing clue footprints
        this.fxGfx.fillStyle(0x38bdf8, 0.65);
        this.fxGfx.fillEllipse(propX - 18, baseY + 24, 14, 7);
        this.fxGfx.fillEllipse(propX + 6, baseY + 18, 14, 7);
        break;
      }
      case 'lookup_book': {
        this.propMain.setPosition(propX, baseY + 4);
        this.propMain.setRotation(Math.sin(t * 6) * 0.08);
        this.fxGfx.lineStyle(2, 0xfbbf24, 0.8);
        const pageY = baseY - 10 + Math.sin(t * 8) * 6;
        this.fxGfx.lineBetween(propX - 16, pageY, propX + 16, pageY);
        break;
      }
      case 'execute_plan': {
        const lift = ((t * 0.7) % 1) * 32;
        this.propMain.setPosition(propX, baseY + 8);
        // Rising mini weather balloon
        this.fxGfx.fillStyle(0x38bdf8, 0.9);
        this.fxGfx.fillCircle(propX + 26, baseY + 14 - lift, 11);
        this.fxGfx.lineStyle(2, 0xfef3c7, 0.85);
        this.fxGfx.lineBetween(propX + 26, baseY + 25 - lift, propX + 26, baseY + 35 - lift);
        break;
      }
      case 'keep_broadcasting': {
        this.drawSoundWaves(propX, baseY - 12, t, 0x38bdf8);
        break;
      }
      case 'follow_rules': {
        this.propMain.setPosition(propX, baseY + 2);
        // Glowing green checkmarks popping
        this.fxGfx.lineStyle(4, 0x34d399, 0.95);
        this.fxGfx.lineBetween(propX - 14, baseY - 26, propX - 4, baseY - 16);
        this.fxGfx.lineBetween(propX - 4, baseY - 16, propX + 14, baseY - 34);
        break;
      }
      case 'cancel_event': {
        this.propMain.setPosition(propX, baseY + Math.sin(t * 16) * 3);
        this.propMain.setRotation(Math.sin(t * 16) * 0.1);
        // Big red X stamp pulsing
        const a = 0.55 + Math.sin(t * 6) * 0.4;
        this.fxGfx.lineStyle(4, 0xef4444, a);
        this.fxGfx.lineBetween(propX - 18, baseY - 26, propX + 18, baseY + 6);
        this.fxGfx.lineBetween(propX + 18, baseY - 26, propX - 18, baseY + 6);
        break;
      }
      case 'reject_offer': {
        const push = Math.sin(t * 5) * 14;
        this.propMain.setPosition(propX + Math.max(0, push), baseY);
        this.propMain.setRotation(push * 0.02);
        break;
      }
      case 'leak_secret': {
        this.propMain.setPosition(propX - 12, baseY - 6 + Math.sin(t * 9) * 5);
        this.propMain.setRotation(Math.sin(t * 9) * 0.16);
        this.fxGfx.fillStyle(0xef4444, 0.85);
        this.fxGfx.fillCircle(propX + 18, baseY - 22, 6 + Math.sin(t * 12) * 2);
        break;
      }
      case 'surrender_stamp': {
        this.propMain.setPosition(propX, baseY + Math.abs(Math.sin(t * 5)) * 8);
        break;
      }

      // --- FUNNY MISHAP ANIMATIONS ---
      case 'mishap_handout_secrets': {
        const toss = (t * 1.4) % 1;
        this.reporter.setPosition(repX, baseY - Math.abs(Math.sin(t * 10)) * 8);
        this.propMain.setPosition(repX + 20 + toss * 130, baseY - Math.sin(toss * Math.PI) * 54);
        this.propMain.setRotation(toss * 4.5);
        const toss2 = ((t * 1.4 + 0.5) % 1);
        this.propExtra.setPosition(repX + 20 + toss2 * 130, baseY - Math.sin(toss2 * Math.PI) * 46);
        this.propExtra.setRotation(-toss2 * 4.0);
        break;
      }
      case 'mishap_spray_calendar': {
        this.reporter.setPosition(repX, baseY + Math.sin(t * 14) * 4);
        this.propMain.setPosition(repX + 54, baseY);
        this.propMain.setRotation(-0.35 + Math.sin(t * 18) * 0.08);
        this.propExtra.setPosition(propX + 18, baseY + Math.sin(t * 20) * 3);
        this.drawFoamStream(repX + 74, baseY - 12, propX + 16, baseY - 4, t);
        break;
      }
      case 'mishap_wear_calendar': {
        this.reporter.setPosition(repX + 18, baseY + 6);
        this.propMain.setPosition(repX + 18, baseY - 44 + Math.sin(t * 9) * 3);
        this.propMain.setRotation(Math.sin(t * 7) * 0.18);
        break;
      }
      case 'mishap_hang_high': {
        this.propMain.setPosition(propX, -hh + 58 + Math.sin(t * 5) * 4);
        this.propMain.setRotation(Math.sin(t * 5) * 0.2);
        break;
      }
      case 'mishap_delay_fire': {
        this.propMain.setPosition(propX - 18, baseY);
        this.drawFlames(propX + 34, baseY + 14, t, 1.35);
        break;
      }
      case 'mishap_stare_ceiling': {
        this.reporter.setPosition(repX + Math.sin(t * 6) * 14, baseY + 8);
        this.reporter.setRotation(-0.35);
        this.propMain.setPosition(propX, baseY + 22);
        // Dizzy stars overhead
        this.drawStars(repX + 10, baseY - 40, t);
        break;
      }
      case 'mishap_duck_danger': {
        this.reporter.setPosition(repX, baseY + 26 + Math.sin(t * 14) * 3);
        this.propMain.setPosition(propX, baseY - 20 + Math.sin(t * 12) * 12);
        break;
      }
      case 'mishap_tuck_baby': {
        this.propMain.setPosition(propX, baseY + 10);
        this.propMain.setRotation(Math.sin(t * 4) * 0.14);
        this.drawZzz(propX + 16, baseY - 16, t);
        break;
      }
      case 'mishap_nap_desk': {
        this.reporter.setPosition(repX, baseY + 16);
        this.reporter.setRotation(0.32);
        this.drawZzz(repX + 26, baseY - 24, t);
        break;
      }
      case 'mishap_blast_speaker':
      case 'mishap_shout_megaphone': {
        this.reporter.setPosition(repX - Math.abs(Math.sin(t * 16)) * 8, baseY);
        this.propMain.setPosition(propX - 16, baseY - 4);
        this.propMain.setRotation(Math.sin(t * 22) * 0.15);
        this.drawSoundWaves(propX + 14, baseY - 6, t * 2, 0xf97316);
        break;
      }
      case 'mishap_walk_off':
      case 'mishap_carry_mic_out': {
        const walk = (t * 0.8) % 1;
        this.reporter.setPosition(repX - walk * 90, baseY + Math.abs(Math.sin(t * 12)) * 5);
        this.reporter.setAlpha(1 - walk * 0.75);
        this.propMain.setPosition(propX, baseY + 10);
        break;
      }
      case 'mishap_wave_flag': {
        this.reporter.setPosition(repX, baseY);
        // Draw waving white flag
        const wave = Math.sin(t * 10) * 10;
        this.fxGfx.lineStyle(3, 0xf8fafc, 0.95);
        this.fxGfx.lineBetween(propX - 10, baseY + 24, propX - 10, baseY - 34);
        this.fxGfx.fillStyle(0xf8fafc, 0.95);
        this.fxGfx.fillRect(propX - 10, baseY - 34 + wave * 0.25, 36, 22);
        break;
      }
      case 'mishap_power_out':
      case 'mishap_talk_dark': {
        this.fxGfx.fillStyle(0x020617, 0.55 + Math.sin(t * 12) * 0.15);
        this.fxGfx.fillRect(-hw + 2, -hh + 34, this.monitorW - 4, this.monitorH - 68);
        this.drawStars(propX, baseY - 12, t);
        break;
      }
      case 'mishap_stink_mug': {
        // Wavy green stink fumes
        this.fxGfx.lineStyle(4, 0x84cc16, 0.85);
        for (let i = -1; i <= 1; i++) {
          const sx = propX + i * 16;
          const sy = baseY - ((t * 36 + (i + 1) * 14) % 44);
          this.fxGfx.strokeCircle(sx + Math.sin(t * 6 + i) * 5, sy, 8);
        }
        break;
      }
      case 'mishap_party_wild': {
        this.reporter.setPosition(repX + Math.sin(t * 12) * 18, baseY - Math.abs(Math.sin(t * 12)) * 16);
        this.reporter.setRotation(Math.sin(t * 12) * 0.28);
        this.drawStars(0, baseY - 26, t * 2);
        break;
      }
      case 'mishap_stand_book': {
        this.propMain.setPosition(repX + 10, baseY + 26);
        this.reporter.setPosition(repX + 10, baseY - 16);
        this.reporter.setRotation(Math.sin(t * 10) * 0.26);
        break;
      }
      default: {
        // Expressive comic wobble & spin mishap fallback
        this.reporter.setPosition(repX + Math.sin(t * 14) * 6, baseY);
        this.reporter.setRotation(Math.sin(t * 10) * 0.14);
        this.propMain.setPosition(propX + Math.cos(t * 10) * 12, baseY - Math.abs(Math.sin(t * 10)) * 18);
        this.propMain.setRotation(Math.sin(t * 12) * 0.45);
        this.drawStars(propX, baseY - 30, t);
        break;
      }
    }
  }

  private drawSweatDrops(x: number, y: number, t: number): void {
    const drop = (t * 24) % 18;
    this.fxGfx.fillStyle(0x38bdf8, 0.9);
    this.fxGfx.fillCircle(x, y + drop, 4);
    this.fxGfx.fillCircle(x + 12, y + ((drop + 9) % 18), 3);
  }

  private drawFlames(x: number, y: number, t: number, scale: number): void {
    const flick = Math.sin(t * 22) * 4 * scale;
    this.fxGfx.fillStyle(0xef4444, 0.92);
    this.fxGfx.fillTriangle(x - 16 * scale, y, x + 16 * scale, y, x + flick * 0.5, y - 34 * scale - flick);
    this.fxGfx.fillStyle(0xfbbf24, 0.95);
    this.fxGfx.fillTriangle(x - 9 * scale, y, x + 9 * scale, y, x - flick * 0.4, y - 22 * scale + flick * 0.5);
  }

  private drawFoamStream(x1: number, y1: number, x2: number, y2: number, t: number): void {
    for (let i = 0; i < 7; i++) {
      const p = ((t * 2.4 + i / 7) % 1);
      const px = Phaser.Math.Linear(x1, x2, p);
      const py = Phaser.Math.Linear(y1, y2, p) + Math.sin(p * 10 + t * 8) * 5;
      this.fxGfx.fillStyle(0xf8fafc, 0.92 - p * 0.2);
      this.fxGfx.fillCircle(px, py, 5 + p * 8);
    }
  }

  private drawSoundWaves(x: number, y: number, t: number, color: number): void {
    for (let i = 0; i < 3; i++) {
      const p = ((t * 1.4 + i / 3) % 1);
      this.fxGfx.lineStyle(3, color, 1 - p);
      this.fxGfx.strokeCircle(x, y, 10 + p * 36);
    }
  }

  private drawStars(x: number, y: number, t: number): void {
    for (let i = 0; i < 4; i++) {
      const a = t * 5 + (i * Math.PI) / 2;
      this.fxGfx.fillStyle(i % 2 === 0 ? 0xfbbf24 : 0xf97316, 0.95);
      this.fxGfx.fillCircle(x + Math.cos(a) * 20, y + Math.sin(a) * 10, 4.5);
    }
  }

  private drawZzz(x: number, y: number, t: number): void {
    for (let i = 0; i < 3; i++) {
      const p = ((t * 0.8 + i / 3) % 1);
      this.fxGfx.fillStyle(0x93c5fd, 1 - p);
      this.fxGfx.fillCircle(x + i * 8, y - p * 26, 4 + i);
    }
  }
}
