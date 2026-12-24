import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { newsroomAudio } from '../audio';
import {
  SHIFTS,
  STORIES,
  composeHeadline,
  getRevisionFeedback,
  getShortVoiceLabel,
  getVerbForMode,
  getVoiceLabel,
} from '../data/stories';
import type { GameStateSnapshot, SaveData, ScreenState, StoryBrief, VoiceMode } from '../types';

const DEFAULT_SAVE: SaveData = {
  highScore: 0,
  bestStreak: 0,
  editionsCompleted: 0,
};

const BREAKING_DURATION = 25;
const MAX_LIVES = 3;

const COLOR_CYAN = 0x38e8ff;
const COLOR_CYAN_HEX = '#38e8ff';
const COLOR_AMBER = 0xffb84d;
const COLOR_AMBER_HEX = '#ffb84d';
const COLOR_EMERALD = 0x22e58b;
const COLOR_EMERALD_HEX = '#22e58b';
const COLOR_CRIMSON = 0xff4d6d;
const COLOR_CRIMSON_HEX = '#ff4d6d';
const COLOR_SLATE_DARK = 0x0d1726;
const COLOR_SLATE_CARD = 0x132238;
const COLOR_SLATE_BORDER = 0x2a4365;

interface LayoutMetrics {
  w: number;
  h: number;
  cx: number;
  compact: boolean;
  hudH: number;
  panelW: number;
  briefY: number;
  briefH: number;
  lampY: number;
  trackY: number;
  slotW: number;
  slotH: number;
  verbW: number;
  leftX: number;
  rightX: number;
  omitY: number;
  omitH: number;
  bottomY: number;
  bottomH: number;
  proofX: number;
  proofW: number;
  stampBtnX: number;
  stampBtnW: number;
}

export class DeskScene extends Phaser.Scene {
  // Game state
  private screen: ScreenState = 'title';
  private score = 0;
  private highScore = 0;
  private lives = MAX_LIVES;
  private streak = 0;
  private bestStreak = 0;
  private editionsCompleted = 0;
  private storyIndex = 0;
  private storiesPublished = 0;
  private attempts = 0;
  private currentVoice: VoiceMode = 'active';
  private breakingTimeLeft = BREAKING_DURATION;
  private isPaused = false;
  private isLockedForTransition = false;
  private autoAdvanceTimer?: Phaser.Time.TimerEvent;
  private elapsedSec = 0;

  // Layout
  private m!: LayoutMetrics;

  // Background & desk props
  private bgImage!: Phaser.GameObjects.Image;
  private deskTintOverlay!: Phaser.GameObjects.Rectangle;
  private coffeeMug!: Phaser.GameObjects.Image;
  private breakingBorderGfx!: Phaser.GameObjects.Graphics;

  // Top HUD
  private hudContainer!: Phaser.GameObjects.Container;
  private hudBg!: Phaser.GameObjects.Rectangle;
  private hudEditionText!: Phaser.GameObjects.Text;
  private hudScoreText!: Phaser.GameObjects.Text;
  private hudStreakText!: Phaser.GameObjects.Text;
  private hudStrikesLabel!: Phaser.GameObjects.Text;
  private hudStrikeIcons: Phaser.GameObjects.Polygon[] = [];
  private muteBtnContainer!: Phaser.GameObjects.Container;
  private muteBtnBg!: Phaser.GameObjects.Graphics;
  private muteBtnText!: Phaser.GameObjects.Text;

  // Gameplay container
  private playContainer!: Phaser.GameObjects.Container;

  // Brief banner
  private briefBg!: Phaser.GameObjects.Graphics;
  private deskTagBg!: Phaser.GameObjects.Graphics;
  private deskTagText!: Phaser.GameObjects.Text;
  private goalTagBg!: Phaser.GameObjects.Graphics;
  private goalTagText!: Phaser.GameObjects.Text;
  private briefBodyText!: Phaser.GameObjects.Text;
  private breakingBeacon!: Phaser.GameObjects.Image;
  private breakingLabel!: Phaser.GameObjects.Text;
  private breakingTimerText!: Phaser.GameObjects.Text;
  private breakingBarBg!: Phaser.GameObjects.Rectangle;
  private breakingBarFill!: Phaser.GameObjects.Rectangle;

  // Spotlight & Fulcrum
  private spotlightGfx!: Phaser.GameObjects.Graphics;
  private spotlightLamp!: Phaser.GameObjects.Image;
  private fulcrumGfx!: Phaser.GameObjects.Graphics;
  private fulcrumAngle = -2.2;
  private targetFulcrumAngle = -2.2;
  private spotlightTargetX = 0;
  private spotlightCurrentX = 0;

  // Drop zones
  private leftSlotGfx!: Phaser.GameObjects.Graphics;
  private leftSlotLabel!: Phaser.GameObjects.Text;
  private leftSlotZone!: Phaser.GameObjects.Zone;

  private verbBoxGfx!: Phaser.GameObjects.Graphics;
  private verbTagText!: Phaser.GameObjects.Text;
  private verbMainText!: Phaser.GameObjects.Text;

  private rightSlotGfx!: Phaser.GameObjects.Graphics;
  private rightSlotLabel!: Phaser.GameObjects.Text;
  private rightSlotEmptyText!: Phaser.GameObjects.Text;
  private rightSlotZone!: Phaser.GameObjects.Zone;

  private omitTrayGfx!: Phaser.GameObjects.Graphics;
  private omitTrayLabel!: Phaser.GameObjects.Text;
  private omitTraySubLabel!: Phaser.GameObjects.Text;
  private omitTrayZone!: Phaser.GameObjects.Zone;

  private hintText!: Phaser.GameObjects.Text;

  // Draggable tokens
  private doerToken!: Phaser.GameObjects.Container;
  private doerTokenBg!: Phaser.GameObjects.Graphics;
  private doerTokenRole!: Phaser.GameObjects.Text;
  private doerTokenText!: Phaser.GameObjects.Text;

  private receiverToken!: Phaser.GameObjects.Container;
  private receiverTokenBg!: Phaser.GameObjects.Graphics;
  private receiverTokenRole!: Phaser.GameObjects.Text;
  private receiverTokenText!: Phaser.GameObjects.Text;

  private draggingToken: 'doer' | 'receiver' | null = null;
  private hoveredDrop: VoiceMode | null = null;

  // Bottom Headline Proof & Stamp button
  private proofBg!: Phaser.GameObjects.Graphics;
  private proofVoiceBadge!: Phaser.GameObjects.Text;
  private proofHeadlineText!: Phaser.GameObjects.Text;

  private stampBtnContainer!: Phaser.GameObjects.Container;
  private stampBtnBg!: Phaser.GameObjects.Graphics;
  private stampBtnIcon!: Phaser.GameObjects.Image;
  private stampBtnText!: Phaser.GameObjects.Text;

  // Instant ink stamp & feedback
  private inkStampContainer!: Phaser.GameObjects.Container;
  private inkStampGfx!: Phaser.GameObjects.Graphics;
  private inkStampText!: Phaser.GameObjects.Text;
  private inkStampSubText!: Phaser.GameObjects.Text;
  private animatedStamper!: Phaser.GameObjects.Image;

  private feedbackContainer!: Phaser.GameObjects.Container;
  private feedbackBg!: Phaser.GameObjects.Graphics;
  private feedbackTitle!: Phaser.GameObjects.Text;
  private feedbackBody!: Phaser.GameObjects.Text;
  private feedbackActionText!: Phaser.GameObjects.Text;

  // Overlays (Title, Shift Complete, Game Over / Victory)
  private overlayContainer!: Phaser.GameObjects.Container;

  // Resize handler reference
  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'DeskScene' });
  }

  public create(): void {
    // Reset per-run flags cleanly on scene start/restart
    this.screen = 'title';
    this.score = 0;
    this.lives = MAX_LIVES;
    this.streak = 0;
    this.storyIndex = 0;
    this.storiesPublished = 0;
    this.attempts = 0;
    this.currentVoice = 'active';
    this.breakingTimeLeft = BREAKING_DURATION;
    this.isPaused = false;
    this.isLockedForTransition = false;
    this.draggingToken = null;
    this.hoveredDrop = null;
    this.elapsedSec = 0;
    this.hudStrikeIcons = [];

    this.m = this.computeLayout(this.scale.width, this.scale.height);
    this.spotlightCurrentX = this.m.leftX;
    this.spotlightTargetX = this.m.leftX;

    this.createBackground();
    this.createHud();
    this.createPlayDesk();
    this.createOverlayContainer();
    this.bindInputs();
    this.loadSavedProgress();
    this.registerWindowHandle();

    // Show live animated title overlay over the desk
    this.showTitleOverlay();
    this.updateLayout();

    // Listen to Phaser resize cleanly
    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.m = this.computeLayout(gameSize.width, gameSize.height);
      this.updateLayout();
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once('shutdown', () => {
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
      }
      if (this.autoAdvanceTimer) {
        this.autoAdvanceTimer.remove(false);
        this.autoAdvanceTimer = undefined;
      }
    });
  }

  private async loadSavedProgress(): Promise<void> {
    try {
      const saved = await loadState<SaveData>('headline_voice_save', DEFAULT_SAVE);
      if (saved && typeof saved === 'object') {
        this.highScore = Number.isFinite(saved.highScore) ? saved.highScore : 0;
        this.bestStreak = Number.isFinite(saved.bestStreak) ? saved.bestStreak : 0;
        this.editionsCompleted = Number.isFinite(saved.editionsCompleted) ? saved.editionsCompleted : 0;
        if (this.screen === 'title') {
          this.showTitleOverlay();
        }
      }
    } catch {
      // Fallback to defaults silently
    }
  }

  private persistProgress(): void {
    const nextHigh = Math.max(this.highScore, this.score);
    const nextBestStreak = Math.max(this.bestStreak, this.streak);
    this.highScore = nextHigh;
    this.bestStreak = nextBestStreak;
    void saveState<SaveData>('headline_voice_save', {
      highScore: this.highScore,
      bestStreak: this.bestStreak,
      editionsCompleted: this.editionsCompleted,
    });
  }

  private computeLayout(w: number, h: number): LayoutMetrics {
    const compact = h < 480 || w < 760;
    const cx = w / 2;
    const hudH = compact ? 38 : 50;
    const panelW = Math.min(w - (compact ? 24 : 72), 980);

    const briefH = compact ? 64 : 92;
    const briefY = hudH + (compact ? 6 : 12) + briefH / 2;

    const bottomH = compact ? 58 : 84;
    const bottomY = h - bottomH / 2 - (compact ? 8 : 14);

    const middleTop = briefY + briefH / 2 + (compact ? 6 : 12);
    const middleBottom = bottomY - bottomH / 2 - (compact ? 6 : 12);
    const middleH = Math.max(120, middleBottom - middleTop);

    const lampY = middleTop + Math.min(compact ? 14 : 24, middleH * 0.12);
    const slotH = compact ? Math.min(50, middleH * 0.34) : Math.min(74, middleH * 0.27);
    const omitH = compact ? Math.min(40, middleH * 0.28) : Math.min(58, middleH * 0.22);

    const trackY = middleTop + middleH * (compact ? 0.42 : 0.40);
    const omitY = Math.min(
      middleBottom - omitH / 2 - 2,
      trackY + slotH / 2 + omitH / 2 + (compact ? 18 : 38),
    );

    const slotW = Math.round(panelW * 0.34);
    const verbW = Math.round(panelW * 0.25);
    const leftX = cx - panelW * 0.33;
    const rightX = cx + panelW * 0.33;

    const stampBtnW = Math.max(compact ? 148 : 206, Math.round(panelW * 0.24));
    const gap = compact ? 10 : 16;
    const proofW = panelW - stampBtnW - gap;
    const proofX = cx - panelW / 2 + proofW / 2;
    const stampBtnX = cx + panelW / 2 - stampBtnW / 2;

    return {
      w,
      h,
      cx,
      compact,
      hudH,
      panelW,
      briefY,
      briefH,
      lampY,
      trackY,
      slotW,
      slotH,
      verbW,
      leftX,
      rightX,
      omitY,
      omitH,
      bottomY,
      bottomH,
      proofX,
      proofW,
      stampBtnX,
      stampBtnW,
    };
  }

  private createBackground(): void {
    this.bgImage = this.add.image(this.m.cx, this.m.h / 2, 'newsroom_desk').setDepth(0);
    this.deskTintOverlay = this.add
      .rectangle(this.m.cx, this.m.h / 2, this.m.w, this.m.h, 0x07101d, 0.32)
      .setDepth(1);

    // Subtle desk prop tucked in the bottom-left corner on roomy viewports
    this.coffeeMug = this.add
      .image(44, this.m.h - 44, 'coffee_mug')
      .setDepth(2)
      .setAlpha(0.72);

    // Breaking news flashing perimeter border
    this.breakingBorderGfx = this.add.graphics().setDepth(90);
  }

  private createHud(): void {
    this.hudContainer = this.add.container(0, 0).setDepth(50);

    this.hudBg = this.add
      .rectangle(0, 0, this.m.w, this.m.hudH, 0x08111f, 0.9)
      .setOrigin(0, 0);
    this.hudContainer.add(this.hudBg);

    this.hudEditionText = this.add
      .text(24, 14, 'EDITION 1 • STORY 1/6', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#93c5fd',
      })
      .setOrigin(0, 0.5);

    this.hudScoreText = this.add
      .text(0, 14, 'SCORE 0', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#f8fafc',
      })
      .setOrigin(0.5, 0.5);

    this.hudStreakText = this.add
      .text(0, 14, 'STREAK 0', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: COLOR_CYAN_HEX,
      })
      .setOrigin(0.5, 0.5);

    this.hudStrikesLabel = this.add
      .text(0, 14, 'PRESS PASSES', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#94a3b8',
      })
      .setOrigin(1, 0.5);

    this.hudContainer.add([
      this.hudEditionText,
      this.hudScoreText,
      this.hudStreakText,
      this.hudStrikesLabel,
    ]);

    for (let i = 0; i < MAX_LIVES; i++) {
      const diamond = this.add.polygon(0, 0, [0, -7, 7, 0, 0, 7, -7, 0], COLOR_EMERALD);
      this.hudStrikeIcons.push(diamond);
      this.hudContainer.add(diamond);
    }

    // Mute toggle button
    this.muteBtnContainer = this.add.container(0, 0);
    this.muteBtnBg = this.add.graphics();
    this.muteBtnText = this.add
      .text(0, 0, 'SFX ON', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#e2e8f0',
      })
      .setOrigin(0.5);
    this.muteBtnContainer.add([this.muteBtnBg, this.muteBtnText]);
    this.muteBtnContainer.setSize(86, 36);
    this.muteBtnContainer.setInteractive({ useHandCursor: true });
    this.muteBtnContainer.on('pointerdown', () => {
      const muted = newsroomAudio.toggleMute();
      this.updateMuteVisual(muted);
      if (!muted) {
        newsroomAudio.play('click', { volume: 0.5 });
      }
    });
    this.hudContainer.add(this.muteBtnContainer);
    this.updateMuteVisual(newsroomAudio.isMuted());
  }

  private updateMuteVisual(muted: boolean): void {
    this.muteBtnBg.clear();
    this.muteBtnBg.fillStyle(muted ? 0x2b1824 : 0x152842, 0.95);
    this.muteBtnBg.lineStyle(1.5, muted ? COLOR_CRIMSON : COLOR_CYAN, 0.8);
    this.muteBtnBg.fillRoundedRect(-42, -16, 84, 32, 6);
    this.muteBtnBg.strokeRoundedRect(-42, -16, 84, 32, 6);
    this.muteBtnText.setText(muted ? 'MUTED' : 'SFX ON');
    this.muteBtnText.setColor(muted ? COLOR_CRIMSON_HEX : COLOR_CYAN_HEX);
  }

  private createPlayDesk(): void {
    this.playContainer = this.add.container(0, 0).setDepth(10);

    // 1. Spotlight beam graphics (behind tokens & slots)
    this.spotlightGfx = this.add.graphics();
    this.playContainer.add(this.spotlightGfx);

    // 2. Fulcrum balance scale beam
    this.fulcrumGfx = this.add.graphics();
    this.playContainer.add(this.fulcrumGfx);

    // 3. Editor's Brief Banner
    this.briefBg = this.add.graphics();
    this.deskTagBg = this.add.graphics();
    this.deskTagText = this.add
      .text(0, 0, 'CITY DESK', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#0b1320',
      })
      .setOrigin(0, 0.5);

    this.goalTagBg = this.add.graphics();
    this.goalTagText = this.add
      .text(0, 0, 'EDITOR BRIEF: ACCOUNTABILITY', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: COLOR_AMBER_HEX,
      })
      .setOrigin(0, 0.5);

    this.briefBodyText = this.add
      .text(0, 0, '', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f8fafc',
        wordWrap: { width: 800 },
      })
      .setOrigin(0, 0.5);

    this.breakingBeacon = this.add.image(0, 0, 'teletype_icon').setVisible(false);
    this.breakingLabel = this.add
      .text(0, 0, 'BREAKING • 2X', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: COLOR_CRIMSON_HEX,
      })
      .setOrigin(1, 0.5)
      .setVisible(false);
    this.breakingTimerText = this.add
      .text(0, 0, '25.0s', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fde047',
      })
      .setOrigin(1, 0.5)
      .setVisible(false);
    this.breakingBarBg = this.add.rectangle(0, 0, 100, 5, 0x2b121c, 0.9).setOrigin(0, 0.5).setVisible(false);
    this.breakingBarFill = this.add.rectangle(0, 0, 100, 5, COLOR_CRIMSON, 1).setOrigin(0, 0.5).setVisible(false);

    this.playContainer.add([
      this.briefBg,
      this.deskTagBg,
      this.deskTagText,
      this.goalTagBg,
      this.goalTagText,
      this.briefBodyText,
      this.breakingBeacon,
      this.breakingLabel,
      this.breakingTimerText,
      this.breakingBarBg,
      this.breakingBarFill,
    ]);

    // 4. Overhead Spotlight Lamp fixture
    this.spotlightLamp = this.add.image(this.m.leftX, this.m.lampY, 'spotlight_lamp');
    this.playContainer.add(this.spotlightLamp);

    // 5. Three Sentence Track Slots + Omit Tray
    this.leftSlotGfx = this.add.graphics();
    this.leftSlotLabel = this.add
      .text(0, 0, 'SUBJECT • IN SPOTLIGHT', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: COLOR_CYAN_HEX,
      })
      .setOrigin(0.5, 1);

    this.verbBoxGfx = this.add.graphics();
    this.verbTagText = this.add
      .text(0, 0, 'VERB ENGINE', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#94a3b8',
      })
      .setOrigin(0.5, 0);
    this.verbMainText = this.add
      .text(0, 0, 'signed', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0.5);

    this.rightSlotGfx = this.add.graphics();
    this.rightSlotLabel = this.add
      .text(0, 0, 'OBJECT / BY-PHRASE', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#94a3b8',
      })
      .setOrigin(0.5, 1);
    this.rightSlotEmptyText = this.add
      .text(0, 0, '— ACTOR OMITTED —', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#64748b',
      })
      .setOrigin(0.5, 0.5)
      .setVisible(false);

    this.omitTrayGfx = this.add.graphics();
    this.omitTrayLabel = this.add
      .text(0, 0, 'OMIT ACTOR TRAY', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: COLOR_AMBER_HEX,
      })
      .setOrigin(0.5, 0.5);
    this.omitTraySubLabel = this.add
      .text(0, 0, 'Drop Doer here when unknown or deemphasized', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '12px',
        color: '#94a3b8',
      })
      .setOrigin(0.5, 0.5);

    const isTouch =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;
    this.hintText = this.add
      .text(
        0,
        0,
        isTouch
          ? 'Drag DOER token or tap any slot to flip voice'
          : 'Drag DOER token (or click any slot / keys 1-3) to swing spotlight',
        {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: '13px',
          color: '#94a3b8',
        },
      )
      .setOrigin(0.5, 0.5);

    this.playContainer.add([
      this.leftSlotGfx,
      this.leftSlotLabel,
      this.verbBoxGfx,
      this.verbTagText,
      this.verbMainText,
      this.rightSlotGfx,
      this.rightSlotLabel,
      this.rightSlotEmptyText,
      this.omitTrayGfx,
      this.omitTrayLabel,
      this.omitTraySubLabel,
      this.hintText,
    ]);

    // Clickable tap zones for quick placement (also serve as drop references)
    this.leftSlotZone = this.add.zone(0, 0, 100, 60).setInteractive({ useHandCursor: true });
    this.rightSlotZone = this.add.zone(0, 0, 100, 60).setInteractive({ useHandCursor: true });
    this.omitTrayZone = this.add.zone(0, 0, 100, 50).setInteractive({ useHandCursor: true });

    this.leftSlotZone.on('pointerdown', () => {
      if (this.screen === 'playing' && !this.isLockedForTransition && !this.draggingToken) {
        this.applyVoiceMode('active', true);
      }
    });
    this.rightSlotZone.on('pointerdown', () => {
      if (this.screen === 'playing' && !this.isLockedForTransition && !this.draggingToken) {
        this.applyVoiceMode('passive_by', true);
      }
    });
    this.omitTrayZone.on('pointerdown', () => {
      if (this.screen === 'playing' && !this.isLockedForTransition && !this.draggingToken) {
        this.applyVoiceMode('passive_omit', true);
      }
    });
    this.playContainer.add([this.leftSlotZone, this.rightSlotZone, this.omitTrayZone]);

    // 6. Draggable Tokens (DOER and RECEIVER)
    this.doerToken = this.createToken('doer', 'DOER • ACTOR', COLOR_CYAN, COLOR_CYAN_HEX);
    this.receiverToken = this.createToken('receiver', 'RECEIVER • RESULT', COLOR_AMBER, COLOR_AMBER_HEX);
    this.playContainer.add([this.receiverToken, this.doerToken]);

    // 7. Bottom Headline Proof Strip + STAMP & PRINT button
    this.proofBg = this.add.graphics();
    this.proofVoiceBadge = this.add
      .text(0, 0, 'ACTIVE VOICE • ACTOR IN SPOTLIGHT', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: COLOR_CYAN_HEX,
      })
      .setOrigin(0, 0.5);
    this.proofHeadlineText = this.add
      .text(0, 0, '', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0, 0.5);
    this.playContainer.add([this.proofBg, this.proofVoiceBadge, this.proofHeadlineText]);

    this.stampBtnContainer = this.add.container(0, 0);
    this.stampBtnBg = this.add.graphics();
    this.stampBtnIcon = this.add.image(-58, 0, 'stamp_handle');
    this.stampBtnText = this.add
      .text(14, 0, 'STAMP &\nPRINT', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#062016',
        align: 'center',
      })
      .setOrigin(0.5);
    this.stampBtnContainer.add([this.stampBtnBg, this.stampBtnIcon, this.stampBtnText]);
    this.stampBtnContainer.setSize(200, 72);
    this.stampBtnContainer.setInteractive({ useHandCursor: true });
    this.stampBtnContainer.on('pointerdown', () => {
      if (this.screen === 'playing' && !this.isLockedForTransition) {
        this.submitRevision();
      }
    });
    this.playContainer.add(this.stampBtnContainer);

    // 8. Instant Ink Stamp Graphic & Animated Stamper Tool
    this.inkStampContainer = this.add.container(0, 0).setDepth(35).setVisible(false);
    this.inkStampGfx = this.add.graphics();
    this.inkStampText = this.add
      .text(0, -6, 'APPROVED', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '24px',
        fontStyle: 'bold',
        color: COLOR_EMERALD_HEX,
      })
      .setOrigin(0.5);
    this.inkStampSubText = this.add
      .text(0, 16, 'PRINT IT!', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: COLOR_EMERALD_HEX,
      })
      .setOrigin(0.5);
    this.inkStampContainer.add([this.inkStampGfx, this.inkStampText, this.inkStampSubText]);
    this.playContainer.add(this.inkStampContainer);

    this.animatedStamper = this.add
      .image(0, 0, 'stamp_handle')
      .setDepth(38)
      .setVisible(false);
    this.playContainer.add(this.animatedStamper);

    // 9. Copy Chief Feedback Banner
    this.feedbackContainer = this.add.container(0, 0).setDepth(36).setVisible(false);
    this.feedbackBg = this.add.graphics();
    this.feedbackTitle = this.add
      .text(0, 0, '', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: COLOR_EMERALD_HEX,
      })
      .setOrigin(0, 0.5);
    this.feedbackBody = this.add
      .text(0, 0, '', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#f8fafc',
        wordWrap: { width: 640 },
      })
      .setOrigin(0, 0.5);
    this.feedbackActionText = this.add
      .text(0, 0, 'NEXT STORY ->', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: COLOR_EMERALD_HEX,
      })
      .setOrigin(1, 0.5);
    this.feedbackContainer.add([
      this.feedbackBg,
      this.feedbackTitle,
      this.feedbackBody,
      this.feedbackActionText,
    ]);
    this.feedbackContainer.setSize(800, 66);
    this.feedbackContainer.setInteractive({ useHandCursor: true });
    this.feedbackContainer.on('pointerdown', () => {
      if (this.isLockedForTransition && this.screen === 'playing') {
        this.advanceToNextStory();
      } else {
        this.feedbackContainer.setVisible(false);
        this.hintText.setVisible(true);
      }
    });
    this.playContainer.add(this.feedbackContainer);
  }

  private createToken(
    kind: 'doer' | 'receiver',
    roleLabel: string,
    accentColor: number,
    accentHex: string,
  ): Phaser.GameObjects.Container {
    const container = this.add.container(0, 0);
    const bg = this.add.graphics();
    const role = this.add
      .text(0, -14, roleLabel, {
        fontFamily: '"Space Mono", monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: accentHex,
      })
      .setOrigin(0.5, 0.5);
    const label = this.add
      .text(0, 8, '', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0.5);

    container.add([bg, role, label]);
    container.setData('kind', kind);
    container.setData('accent', accentColor);
    container.setSize(220, 62);
    container.setInteractive({ draggable: true, useHandCursor: true });

    if (kind === 'doer') {
      this.doerTokenBg = bg;
      this.doerTokenRole = role;
      this.doerTokenText = label;
    } else {
      this.receiverTokenBg = bg;
      this.receiverTokenRole = role;
      this.receiverTokenText = label;
    }

    return container;
  }

  private createOverlayContainer(): void {
    this.overlayContainer = this.add.container(0, 0).setDepth(80);
  }

  private bindInputs(): void {
    this.input.on('dragstart', (_pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.Container) => {
      if (this.screen !== 'playing' || this.isLockedForTransition) return;
      const kind = obj.getData('kind') as 'doer' | 'receiver' | undefined;
      if (!kind) return;
      this.draggingToken = kind;
      this.feedbackContainer.setVisible(false);
      this.inkStampContainer.setVisible(false);
      this.playContainer.bringToTop(obj);
      this.tweens.killTweensOf(obj);
      obj.setScale(1.06);
      newsroomAudio.play('pickup', { volume: 0.65 });
    });

    this.input.on(
      'drag',
      (_pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.Container, dragX: number, dragY: number) => {
        if (!this.draggingToken) return;
        obj.x = dragX;
        obj.y = dragY;
        const drop = this.detectDropVoice(this.draggingToken, dragX, dragY);
        if (drop !== this.hoveredDrop) {
          this.hoveredDrop = drop;
          this.drawSlotsAndTrays();
        }
        // Spotlight tracks the dragged token subtly
        this.spotlightTargetX = Phaser.Math.Clamp(dragX, this.m.leftX - 40, this.m.rightX + 40);
      },
    );

    this.input.on('dragend', (_pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.Container) => {
      if (!this.draggingToken) return;
      const kind = this.draggingToken;
      const drop = this.detectDropVoice(kind, obj.x, obj.y);
      this.draggingToken = null;
      this.hoveredDrop = null;
      obj.setScale(1);

      if (drop) {
        this.applyVoiceMode(drop, true);
      } else {
        this.snapTokensToVoice(this.currentVoice, true);
        this.spotlightTargetX = this.m.leftX;
        this.drawSlotsAndTrays();
      }
    });

    // Keyboard shortcuts
    this.input.keyboard?.on('keydown-ONE', () => {
      if (this.screen === 'playing' && !this.isLockedForTransition) this.applyVoiceMode('active', true);
    });
    this.input.keyboard?.on('keydown-TWO', () => {
      if (this.screen === 'playing' && !this.isLockedForTransition) this.applyVoiceMode('passive_by', true);
    });
    this.input.keyboard?.on('keydown-THREE', () => {
      if (this.screen === 'playing' && !this.isLockedForTransition) this.applyVoiceMode('passive_omit', true);
    });
    this.input.keyboard?.on('keydown-ENTER', () => this.handlePrimaryKey());
    this.input.keyboard?.on('keydown-SPACE', () => this.handlePrimaryKey());
    this.input.keyboard?.on('keydown-M', () => {
      const muted = newsroomAudio.toggleMute();
      this.updateMuteVisual(muted);
    });
  }

  private handlePrimaryKey(): void {
    if (this.screen === 'title') {
      this.startNewGame();
    } else if (this.screen === 'playing') {
      if (this.isLockedForTransition) {
        this.advanceToNextStory();
      } else {
        this.submitRevision();
      }
    } else if (this.screen === 'shift_complete') {
      this.continueNextShift();
    } else if (this.screen === 'gameover' || this.screen === 'victory') {
      this.startNewGame();
    }
  }

  private detectDropVoice(kind: 'doer' | 'receiver', x: number, y: number): VoiceMode | null {
    const { leftX, rightX, trackY, omitY, slotW, slotH, omitH, cx } = this.m;

    if (kind === 'doer') {
      // Check Omit tray first (below right slot)
      const inOmit =
        Math.abs(x - rightX) <= slotW * 0.65 && Math.abs(y - omitY) <= omitH * 0.95;
      if (inOmit || y > trackY + slotH * 0.6) {
        return 'passive_omit';
      }
      // Left side -> Active, Right side -> Passive + By
      return x < cx ? 'active' : 'passive_by';
    } else {
      // Dragging Receiver to Left Slot flips to Passive (keeps omit if already omit, else passive_by)
      // Dragging Receiver to Right Slot flips to Active
      if (x < cx) {
        return this.currentVoice === 'passive_omit' ? 'passive_omit' : 'passive_by';
      }
      return 'active';
    }
  }

  private startNewGame(): void {
    newsroomAudio.unlockAndStartBgm();
    newsroomAudio.play('click', { volume: 0.6 });

    this.overlayContainer.removeAll(true);
    this.overlayContainer.setVisible(false);

    this.screen = 'playing';
    this.score = 0;
    this.lives = MAX_LIVES;
    this.streak = 0;
    this.storyIndex = 0;
    this.storiesPublished = 0;
    this.attempts = 0;
    this.isLockedForTransition = false;

    this.playContainer.setVisible(true);
    this.hudContainer.setVisible(true);

    this.loadStory(0);
    this.updateHud();
    this.updateLayout();
  }

  private loadStory(index: number): void {
    if (this.autoAdvanceTimer) {
      this.autoAdvanceTimer.remove(false);
      this.autoAdvanceTimer = undefined;
    }

    this.storyIndex = index;
    const story = this.getCurrentStory();
    this.currentVoice = story.startVoice;
    this.isLockedForTransition = false;
    this.breakingTimeLeft = BREAKING_DURATION;

    this.inkStampContainer.setVisible(false);
    this.animatedStamper.setVisible(false);
    this.feedbackContainer.setVisible(false);

    // Populate brief text
    this.deskTagText.setText(story.desk);
    this.goalTagText.setText(`BRIEF: ${story.briefTitle}`);
    this.briefBodyText.setText(story.briefText);

    // Populate token labels
    this.doerTokenText.setText(story.doer);
    this.receiverTokenText.setText(story.receiver);

    // Breaking news styling
    const showBreaking = story.isBreaking;
    this.breakingBeacon.setVisible(showBreaking);
    this.breakingLabel.setVisible(showBreaking);
    this.breakingTimerText.setVisible(showBreaking);
    this.breakingBarBg.setVisible(showBreaking);
    this.breakingBarFill.setVisible(showBreaking);

    if (showBreaking) {
      newsroomAudio.play('teletype', { volume: 0.72 });
    }

    this.applyVoiceMode(story.startVoice, false);
    this.updateHud();
    this.drawBriefBanner();
  }

  private getCurrentStory(): StoryBrief {
    return STORIES[Math.min(this.storyIndex, STORIES.length - 1)];
  }

  private applyVoiceMode(mode: VoiceMode, animate: boolean): void {
    const changed = mode !== this.currentVoice;
    this.currentVoice = mode;
    const story = this.getCurrentStory();

    // Hide any prior error feedback once player adjusts tokens
    if (changed && !this.isLockedForTransition) {
      this.feedbackContainer.setVisible(false);
      this.inkStampContainer.setVisible(false);
    }

    // Update fulcrum tilt & spotlight target
    this.targetFulcrumAngle = mode === 'active' ? -2.4 : 2.4;
    this.spotlightTargetX = this.m.leftX;

    // Update live verb engine text
    const verb = getVerbForMode(story, mode);
    this.verbMainText.setText(verb);
    this.verbMainText.setColor(mode === 'active' ? COLOR_CYAN_HEX : COLOR_AMBER_HEX);

    if (animate) {
      newsroomAudio.play('snap', { volume: 0.65 });
      if (changed) {
        newsroomAudio.play('spotlight', { volume: 0.45 });
        this.tweens.add({
          targets: this.verbMainText,
          scaleX: 1.18,
          scaleY: 1.18,
          duration: 110,
          yoyo: true,
          ease: 'Quad.easeOut',
        });
      }
    }

    // Update live headline proof
    const headline = composeHeadline(story, mode);
    this.proofHeadlineText.setText(headline);
    this.proofVoiceBadge.setText(getVoiceLabel(mode));
    this.proofVoiceBadge.setColor(mode === 'active' ? COLOR_CYAN_HEX : COLOR_AMBER_HEX);

    // Toggle right-slot omitted cue
    this.rightSlotEmptyText.setVisible(mode === 'passive_omit');

    // Update left slot spotlight label
    this.leftSlotLabel.setText(
      mode === 'active' ? 'SUBJECT • SPOTLIGHT ON DOER' : 'SUBJECT • SPOTLIGHT ON RESULT',
    );
    this.leftSlotLabel.setColor(mode === 'active' ? COLOR_CYAN_HEX : COLOR_AMBER_HEX);

    this.snapTokensToVoice(mode, animate);
    this.drawSlotsAndTrays();
    this.drawTokens();
    this.drawProofAndStampBtn();
  }

  private snapTokensToVoice(mode: VoiceMode, animate: boolean): void {
    const { leftX, rightX, trackY, omitY } = this.m;

    let doerX = leftX;
    let doerY = trackY;
    let recX = rightX;
    let recY = trackY;

    if (mode === 'passive_by') {
      recX = leftX;
      recY = trackY;
      doerX = rightX;
      doerY = trackY;
    } else if (mode === 'passive_omit') {
      recX = leftX;
      recY = trackY;
      doerX = rightX;
      doerY = omitY;
    }

    const doerAlpha = mode === 'passive_omit' ? 0.72 : 1;

    if (animate) {
      this.tweens.killTweensOf([this.doerToken, this.receiverToken]);
      this.tweens.add({
        targets: this.doerToken,
        x: doerX,
        y: doerY,
        alpha: doerAlpha,
        duration: 190,
        ease: 'Back.easeOut',
      });
      this.tweens.add({
        targets: this.receiverToken,
        x: recX,
        y: recY,
        alpha: 1,
        duration: 190,
        ease: 'Back.easeOut',
      });
    } else {
      this.doerToken.setPosition(doerX, doerY).setAlpha(doerAlpha);
      this.receiverToken.setPosition(recX, recY).setAlpha(1);
    }
  }

  private submitRevision(): void {
    if (this.screen !== 'playing' || this.isLockedForTransition) return;

    newsroomAudio.unlockAndStartBgm();
    const story = this.getCurrentStory();
    this.attempts += 1;

    const isCorrect = this.currentVoice === story.targetVoice;

    // Slam stamper animation
    newsroomAudio.play('stamp', { volume: 0.85 });
    this.playStamperSlam(isCorrect);

    if (isCorrect) {
      this.isLockedForTransition = true;
      this.storiesPublished += 1;
      this.streak += 1;
      const basePts = 100;
      const streakBonus = Math.min(this.streak - 1, 5) * 20;
      const mult = story.isBreaking ? 2 : 1;
      const earned = (basePts + streakBonus) * mult;
      this.score += earned;
      this.persistProgress();
      this.updateHud();

      newsroomAudio.play('approved', { volume: 0.72 });
      this.showInkStamp(true, `+${earned} PTS`);
      this.spawnInkParticles(this.m.proofX + this.m.proofW * 0.25, this.m.bottomY, COLOR_EMERALD);
      this.showFeedbackBanner(
        true,
        `APPROVED • +${earned} PTS${story.isBreaking ? ' (2X BREAKING!)' : ''}`,
        story.successNote,
      );

      this.autoAdvanceTimer = this.time.delayedCall(1850, () => {
        if (this.screen === 'playing' && this.isLockedForTransition) {
          this.advanceToNextStory();
        }
      });
    } else {
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      this.updateHud();

      newsroomAudio.play('error', { volume: 0.72 });
      this.cameras.main.shake(150, 0.005);
      this.showInkStamp(false, 'CHECK BRIEF');
      this.spawnInkParticles(this.m.proofX + this.m.proofW * 0.25, this.m.bottomY, COLOR_CRIMSON);

      if (this.lives <= 0) {
        this.isLockedForTransition = true;
        this.persistProgress();
        this.showFeedbackBanner(
          false,
          'OUT OF PRESS PASSES',
          getRevisionFeedback(story, this.currentVoice),
        );
        this.autoAdvanceTimer = this.time.delayedCall(1600, () => {
          this.showEndOverlay('gameover');
        });
      } else {
        this.showFeedbackBanner(
          false,
          `REVISE COPY • ${this.lives} PASS${this.lives === 1 ? '' : 'ES'} LEFT`,
          getRevisionFeedback(story, this.currentVoice),
        );
      }
    }
  }

  private playStamperSlam(isCorrect: boolean): void {
    const targetX = this.m.proofX + this.m.proofW * 0.28;
    const targetY = this.m.bottomY - 4;
    this.animatedStamper
      .setPosition(targetX + 30, targetY - 70)
      .setScale(this.m.compact ? 0.32 : 0.42)
      .setAlpha(1)
      .setVisible(true);

    this.tweens.killTweensOf(this.animatedStamper);
    this.tweens.add({
      targets: this.animatedStamper,
      x: targetX,
      y: targetY,
      scaleX: this.m.compact ? 0.24 : 0.34,
      scaleY: this.m.compact ? 0.24 : 0.34,
      duration: 110,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        if (isCorrect) {
          this.cameras.main.shake(90, 0.003);
        }
        this.tweens.add({
          targets: this.animatedStamper,
          y: targetY - 54,
          alpha: 0,
          duration: 240,
          delay: 90,
          ease: 'Quad.easeOut',
          onComplete: () => {
            this.animatedStamper.setVisible(false);
          },
        });
      },
    });
  }

  private showInkStamp(approved: boolean, subLabel: string): void {
    const stampX = this.m.proofX + this.m.proofW * 0.28;
    const stampY = this.m.bottomY;
    const color = approved ? COLOR_EMERALD : COLOR_CRIMSON;
    const hex = approved ? COLOR_EMERALD_HEX : COLOR_CRIMSON_HEX;

    this.inkStampGfx.clear();
    this.inkStampGfx.fillStyle(0x06101c, 0.88);
    this.inkStampGfx.lineStyle(3.5, color, 1);
    this.inkStampGfx.fillRoundedRect(-96, -30, 192, 60, 8);
    this.inkStampGfx.strokeRoundedRect(-96, -30, 192, 60, 8);
    this.inkStampGfx.lineStyle(1.2, color, 0.6);
    this.inkStampGfx.strokeRoundedRect(-90, -24, 180, 48, 5);

    this.inkStampText.setText(approved ? 'APPROVED' : 'REVISE COPY').setColor(hex);
    this.inkStampSubText.setText(subLabel).setColor(hex);

    this.inkStampContainer
      .setPosition(stampX, stampY)
      .setAngle(approved ? -7 : 5)
      .setScale(1.45)
      .setAlpha(0.1)
      .setVisible(true);

    this.tweens.killTweensOf(this.inkStampContainer);
    this.tweens.add({
      targets: this.inkStampContainer,
      scaleX: this.m.compact ? 0.78 : 0.96,
      scaleY: this.m.compact ? 0.78 : 0.96,
      alpha: 1,
      duration: 130,
      ease: 'Back.easeOut',
    });
  }

  private spawnInkParticles(x: number, y: number, color: number): void {
    for (let i = 0; i < 14; i++) {
      const angle = (Math.PI * 2 * i) / 14 + Phaser.Math.FloatBetween(-0.2, 0.2);
      const dist = Phaser.Math.FloatBetween(34, 88);
      const r = Phaser.Math.FloatBetween(2.5, 5.5);
      const dot = this.add.circle(x, y, r, color, 0.95).setDepth(42);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.2,
        duration: Phaser.Math.Between(280, 460),
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy(),
      });
    }
  }

  private showFeedbackBanner(isSuccess: boolean, title: string, body: string): void {
    const { cx, omitY, panelW, compact } = this.m;
    const bw = panelW;
    const bh = compact ? 54 : 68;
    const accent = isSuccess ? COLOR_EMERALD : COLOR_CRIMSON;
    const hex = isSuccess ? COLOR_EMERALD_HEX : COLOR_CRIMSON_HEX;

    this.feedbackBg.clear();
    this.feedbackBg.fillStyle(isSuccess ? 0x072019 : 0x260c16, 1);
    this.feedbackBg.lineStyle(2.5, accent, 1);
    this.feedbackBg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 10);
    this.feedbackBg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 10);

    this.feedbackTitle
      .setText(title)
      .setColor(hex)
      .setFontSize(compact ? 11 : 13)
      .setPosition(-bw / 2 + 18, -bh / 2 + (compact ? 15 : 19));

    this.feedbackBody
      .setText(body)
      .setFontSize(compact ? 12 : 15)
      .setWordWrapWidth(bw - 140)
      .setPosition(-bw / 2 + 18, bh / 2 - (compact ? 16 : 21));

    this.feedbackActionText
      .setText(isSuccess ? 'NEXT ->' : 'GOT IT')
      .setColor(hex)
      .setFontSize(compact ? 11 : 12)
      .setPosition(bw / 2 - 18, 0);

    this.syncContainerSize(this.feedbackContainer, bw, bh);
    this.feedbackContainer.setPosition(cx, omitY);
    this.feedbackContainer.setVisible(true);
    this.hintText.setVisible(false);
  }

  private syncContainerSize(container: Phaser.GameObjects.Container, w: number, h: number): void {
    container.setSize(w, h);
    if (container.input && container.input.hitArea instanceof Phaser.Geom.Rectangle) {
      container.input.hitArea.setTo(0, 0, w, h);
    }
  }

  private advanceToNextStory(): void {
    if (this.autoAdvanceTimer) {
      this.autoAdvanceTimer.remove(false);
      this.autoAdvanceTimer = undefined;
    }

    const currentStory = this.getCurrentStory();
    const nextIndex = this.storyIndex + 1;

    if (nextIndex >= STORIES.length) {
      this.editionsCompleted += 1;
      this.persistProgress();
      this.showEndOverlay('victory');
      return;
    }

    const nextStory = STORIES[nextIndex];
    if (nextStory.shift !== currentStory.shift) {
      this.storyIndex = nextIndex;
      this.editionsCompleted = Math.max(this.editionsCompleted, currentStory.shift);
      this.persistProgress();
      this.showShiftCompleteOverlay(currentStory.shift);
      return;
    }

    this.loadStory(nextIndex);
  }

  private continueNextShift(): void {
    newsroomAudio.play('click', { volume: 0.6 });
    this.overlayContainer.removeAll(true);
    this.overlayContainer.setVisible(false);
    this.screen = 'playing';
    this.lives = Math.min(MAX_LIVES, this.lives + 1); // Restore 1 press pass between shifts
    this.loadStory(this.storyIndex);
  }

  // ==================== OVERLAYS ====================

  private showTitleOverlay(): void {
    this.screen = 'title';
    this.playContainer.setVisible(false);
    this.hudContainer.setVisible(false);
    this.breakingBorderGfx.clear();

    this.overlayContainer.removeAll(true);
    this.overlayContainer.setVisible(true);

    const { cx, h, w, compact } = this.m;
    const cardW = Math.min(w - 32, compact ? 560 : 680);
    const cardH = Math.min(h - 32, compact ? 310 : 440);

    // Ambient decorative spotlight cones on live title desk
    const ambientGfx = this.add.graphics();
    ambientGfx.fillStyle(COLOR_CYAN, 0.08);
    ambientGfx.fillTriangle(cx - cardW * 0.45, 0, cx - cardW * 0.72, h, cx - cardW * 0.05, h);
    ambientGfx.fillStyle(COLOR_AMBER, 0.07);
    ambientGfx.fillTriangle(cx + cardW * 0.45, 0, cx + cardW * 0.05, h, cx + cardW * 0.72, h);
    this.overlayContainer.add(ambientGfx);

    const panel = this.add.graphics();
    panel.fillStyle(0x0b1526, 0.94);
    panel.lineStyle(2, COLOR_CYAN, 0.75);
    panel.fillRoundedRect(cx - cardW / 2, h / 2 - cardH / 2, cardW, cardH, 16);
    panel.strokeRoundedRect(cx - cardW / 2, h / 2 - cardH / 2, cardW, cardH, 16);
    this.overlayContainer.add(panel);

    // Top masthead kicker
    const kicker = this.add
      .text(cx, h / 2 - cardH / 2 + (compact ? 26 : 38), 'NEWSROOM REWRITE DESK • GRADES 7–8', {
        fontFamily: '"Space Mono", monospace',
        fontSize: compact ? '11px' : '13px',
        fontStyle: 'bold',
        color: COLOR_AMBER_HEX,
      })
      .setOrigin(0.5);

    const title = this.add
      .text(cx, h / 2 - cardH / 2 + (compact ? 64 : 92), 'HEADLINE VOICE\nSPOTLIGHT', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: compact ? '30px' : '46px',
        fontStyle: 'bold',
        color: '#ffffff',
        align: 'center',
        lineSpacing: -4,
      })
      .setOrigin(0.5);

    // Spotlight lamp & breaking beacon accents flanking title
    const lampLeft = this.add
      .image(cx - cardW * 0.40, h / 2 - cardH / 2 + (compact ? 62 : 90), 'spotlight_lamp')
      .setScale(compact ? 0.22 : 0.30);
    const beaconRight = this.add
      .image(cx + cardW * 0.40, h / 2 - cardH / 2 + (compact ? 62 : 90), 'teletype_icon')
      .setScale(compact ? 0.20 : 0.28);

    const subtitle = this.add
      .text(
        cx,
        h / 2 + (compact ? 6 : 10),
        'Swing the spotlight between Active Voice (Actor First) and Passive Voice (Result First) to match each Editor\'s Brief.',
        {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: compact ? '14px' : '17px',
          color: '#cbd5e1',
          align: 'center',
          wordWrap: { width: cardW - 60 },
        },
      )
      .setOrigin(0.5);

    const howTo = this.add
      .text(
        cx,
        h / 2 + (compact ? 50 : 66),
        'Drag the DOER token before the verb, after the verb, or into OMIT — then STAMP & PRINT!',
        {
          fontFamily: '"Space Mono", monospace',
          fontSize: compact ? '11px' : '12px',
          color: COLOR_CYAN_HEX,
          align: 'center',
          wordWrap: { width: cardW - 56 },
        },
      )
      .setOrigin(0.5);

    // Primary Start CTA button
    const btnY = h / 2 + cardH / 2 - (compact ? 44 : 62);
    const btnW = compact ? 220 : 260;
    const btnH = compact ? 46 : 54;
    const startBtn = this.add.container(cx, btnY);
    const btnBg = this.add.graphics();
    btnBg.fillStyle(COLOR_EMERALD, 1);
    btnBg.fillRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 10);
    btnBg.lineStyle(2, 0xffffff, 0.4);
    btnBg.strokeRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 10);

    const btnTxt = this.add
      .text(0, 0, 'START SHIFT', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: compact ? '18px' : '22px',
        fontStyle: 'bold',
        color: '#062016',
      })
      .setOrigin(0.5);
    startBtn.add([btnBg, btnTxt]);
    startBtn.setSize(btnW, btnH);
    startBtn.setInteractive({ useHandCursor: true });
    startBtn.on('pointerdown', () => this.startNewGame());

    this.overlayContainer.add([kicker, title, lampLeft, beaconRight, subtitle, howTo, startBtn]);

    if (this.highScore > 0) {
      const hs = this.add
        .text(
          cx,
          h / 2 + cardH / 2 - (compact ? 12 : 18),
          `BEST SCORE: ${this.highScore}  •  BEST STREAK: ${this.bestStreak}`,
          {
            fontFamily: '"Space Mono", monospace',
            fontSize: '11px',
            color: '#94a3b8',
          },
        )
        .setOrigin(0.5);
      this.overlayContainer.add(hs);
    }
  }

  private showShiftCompleteOverlay(completedShift: 1 | 2 | 3): void {
    this.screen = 'shift_complete';
    this.breakingBorderGfx.clear();
    this.overlayContainer.removeAll(true);
    this.overlayContainer.setVisible(true);

    const { cx, h, w, compact } = this.m;
    const cardW = Math.min(w - 32, 540);
    const cardH = Math.min(h - 32, compact ? 270 : 340);

    const scrim = this.add.rectangle(cx, h / 2, w, h, 0x050b14, 0.72);
    const panel = this.add.graphics();
    panel.fillStyle(0x0c1829, 0.97);
    panel.lineStyle(2.5, COLOR_EMERALD, 0.9);
    panel.fillRoundedRect(cx - cardW / 2, h / 2 - cardH / 2, cardW, cardH, 14);
    panel.strokeRoundedRect(cx - cardW / 2, h / 2 - cardH / 2, cardW, cardH, 14);

    const shiftMeta = SHIFTS[completedShift - 1];
    const nextMeta = SHIFTS[Math.min(completedShift, SHIFTS.length - 1)];

    const badge = this.add
      .text(cx, h / 2 - cardH / 2 + 34, 'EDITION SENT TO PRESS!', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: COLOR_EMERALD_HEX,
      })
      .setOrigin(0.5);

    const heading = this.add
      .text(cx, h / 2 - cardH / 2 + 72, shiftMeta.name, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: compact ? '22px' : '28px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    const accuracy = this.attempts > 0 ? Math.round((this.storiesPublished / this.attempts) * 100) : 100;
    const stats = this.add
      .text(
        cx,
        h / 2 - 4,
        `SCORE: ${this.score}   •   ACCURACY: ${accuracy}%\nNEXT UP: ${nextMeta.name}\n+1 PRESS PASS RESTORED`,
        {
          fontFamily: '"Space Mono", monospace',
          fontSize: compact ? '12px' : '14px',
          color: '#cbd5e1',
          align: 'center',
          lineSpacing: 8,
        },
      )
      .setOrigin(0.5);

    const btnY = h / 2 + cardH / 2 - 46;
    const btn = this.add.container(cx, btnY);
    const btnBg = this.add.graphics();
    btnBg.fillStyle(COLOR_CYAN, 1);
    btnBg.fillRoundedRect(-125, -24, 250, 48, 10);
    const btnTxt = this.add
      .text(0, 0, 'NEXT EDITION ->', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#061524',
      })
      .setOrigin(0.5);
    btn.add([btnBg, btnTxt]);
    btn.setSize(250, 48);
    btn.setInteractive({ useHandCursor: true });
    btn.on('pointerdown', () => this.continueNextShift());

    this.overlayContainer.add([scrim, panel, badge, heading, stats, btn]);
  }

  private showEndOverlay(mode: 'gameover' | 'victory'): void {
    this.screen = mode;
    this.breakingBorderGfx.clear();
    this.overlayContainer.removeAll(true);
    this.overlayContainer.setVisible(true);

    const { cx, h, w, compact } = this.m;
    const cardW = Math.min(w - 32, 560);
    const cardH = Math.min(h - 32, compact ? 280 : 360);
    const isWin = mode === 'victory';
    const accent = isWin ? COLOR_EMERALD : COLOR_CRIMSON;
    const accentHex = isWin ? COLOR_EMERALD_HEX : COLOR_CRIMSON_HEX;

    const scrim = this.add.rectangle(cx, h / 2, w, h, 0x050b14, 0.78);
    const panel = this.add.graphics();
    panel.fillStyle(0x0c1829, 0.97);
    panel.lineStyle(2.5, accent, 0.9);
    panel.fillRoundedRect(cx - cardW / 2, h / 2 - cardH / 2, cardW, cardH, 14);
    panel.strokeRoundedRect(cx - cardW / 2, h / 2 - cardH / 2, cardW, cardH, 14);

    const kicker = this.add
      .text(
        cx,
        h / 2 - cardH / 2 + 34,
        isWin ? 'ALL 3 EDITIONS PUBLISHED!' : 'PRESS HALTED • SHIFT OVER',
        {
          fontFamily: '"Space Mono", monospace',
          fontSize: '13px',
          fontStyle: 'bold',
          color: accentHex,
        },
      )
      .setOrigin(0.5);

    const heading = this.add
      .text(
        cx,
        h / 2 - cardH / 2 + 76,
        isWin ? 'FRONT PAGE MASTER!' : 'DEADLINE MISSED',
        {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: compact ? '26px' : '34px',
          fontStyle: 'bold',
          color: '#ffffff',
        },
      )
      .setOrigin(0.5);

    const accuracy = this.attempts > 0 ? Math.round((this.storiesPublished / this.attempts) * 100) : 0;
    const summary = this.add
      .text(
        cx,
        h / 2 - 4,
        `FINAL SCORE: ${this.score}   (BEST: ${this.highScore})\nSTORIES PRINTED: ${this.storiesPublished}/${STORIES.length}   •   ACCURACY: ${accuracy}%\nBEST STREAK: ${this.bestStreak}`,
        {
          fontFamily: '"Space Mono", monospace',
          fontSize: compact ? '12px' : '14px',
          color: '#cbd5e1',
          align: 'center',
          lineSpacing: 8,
        },
      )
      .setOrigin(0.5);

    const btnY = h / 2 + cardH / 2 - 48;
    const btn = this.add.container(cx, btnY);
    const btnBg = this.add.graphics();
    btnBg.fillStyle(COLOR_EMERALD, 1);
    btnBg.fillRoundedRect(-125, -24, 250, 48, 10);
    const btnTxt = this.add
      .text(0, 0, 'PLAY AGAIN', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#062016',
      })
      .setOrigin(0.5);
    btn.add([btnBg, btnTxt]);
    btn.setSize(250, 48);
    btn.setInteractive({ useHandCursor: true });
    btn.on('pointerdown', () => this.startNewGame());

    this.overlayContainer.add([scrim, panel, kicker, heading, summary, btn]);
  }

  // ==================== DRAWING & RESPONSIVE LAYOUT ====================

  private updateLayout(): void {
    const {
      w,
      h,
      cx,
      compact,
      hudH,
      panelW,
      briefY,
      briefH,
      lampY,
      trackY,
      slotW,
      slotH,
      verbW,
      leftX,
      rightX,
      omitY,
      omitH,
      bottomY,
      bottomH,
      proofX,
      proofW,
      stampBtnX,
      stampBtnW,
    } = this.m;

    // Background cover fit
    const scaleX = w / this.bgImage.width;
    const scaleY = h / this.bgImage.height;
    const bgScale = Math.max(scaleX, scaleY);
    this.bgImage.setPosition(cx, h / 2).setScale(bgScale);
    this.deskTintOverlay.setPosition(cx, h / 2).setSize(w, h);

    // Desk coffee mug visible when margins allow
    const showMug = w >= 1060 && h >= 580;
    this.coffeeMug.setVisible(showMug);
    if (showMug) {
      this.coffeeMug.setPosition(48, h - 54).setScale(0.32);
    }

    // HUD positioning
    this.hudBg.setSize(w, hudH);
    const hudMidY = hudH / 2;
    this.hudEditionText
      .setPosition(compact ? 58 : 22, hudMidY)
      .setFontSize(compact ? 12 : 15);
    this.hudScoreText
      .setPosition(cx - (compact ? 64 : 110), hudMidY)
      .setFontSize(compact ? 13 : 16);
    this.hudStreakText
      .setPosition(cx + (compact ? 42 : 45), hudMidY)
      .setFontSize(compact ? 12 : 15);

    const muteX = w - 54;
    this.muteBtnContainer.setPosition(muteX, hudMidY);

    const strikesRightX = muteX - 58;
    for (let i = 0; i < this.hudStrikeIcons.length; i++) {
      this.hudStrikeIcons[i].setPosition(strikesRightX - (MAX_LIVES - 1 - i) * 20, hudMidY);
    }
    this.hudStrikesLabel
      .setPosition(strikesRightX - MAX_LIVES * 20 - 4, hudMidY)
      .setVisible(!compact);

    // Brief banner positioning
    const briefLeft = cx - panelW / 2;
    const briefTop = briefY - briefH / 2;
    this.deskTagText
      .setPosition(briefLeft + 22, briefTop + (compact ? 17 : 22))
      .setFontSize(compact ? 10 : 12);
    this.goalTagText
      .setPosition(briefLeft + (compact ? 130 : 154), briefTop + (compact ? 17 : 22))
      .setFontSize(compact ? 11 : 13);
    this.briefBodyText
      .setPosition(briefLeft + 18, briefY + (compact ? 10 : 14))
      .setFontSize(compact ? 13 : 18)
      .setWordWrapWidth(panelW - 36);

    const briefRight = cx + panelW / 2;
    this.breakingTimerText
      .setPosition(briefRight - 16, briefTop + (compact ? 17 : 22))
      .setFontSize(compact ? 12 : 14);
    this.breakingLabel
      .setPosition(briefRight - (compact ? 72 : 84), briefTop + (compact ? 17 : 22))
      .setFontSize(compact ? 10 : 12);
    this.breakingBeacon
      .setPosition(briefRight - (compact ? 174 : 204), briefTop + (compact ? 17 : 22))
      .setScale(compact ? 0.1 : 0.14);

    this.breakingBarBg.setPosition(briefLeft + 8, briefY + briefH / 2 - 4).setSize(panelW - 16, 4);
    this.breakingBarFill.setPosition(briefLeft + 8, briefY + briefH / 2 - 4);

    // Spotlight lamp
    this.spotlightLamp.setPosition(leftX, lampY).setScale(compact ? 0.2 : 0.3);

    // Slot labels & zones
    this.leftSlotLabel
      .setPosition(leftX, trackY - slotH / 2 - (compact ? 4 : 7))
      .setFontSize(compact ? 10 : 11);
    this.leftSlotZone.setPosition(leftX, trackY).setSize(slotW, slotH);

    this.verbTagText
      .setPosition(cx, trackY - slotH / 2 + (compact ? 5 : 8))
      .setFontSize(compact ? 9 : 10);
    this.verbMainText
      .setPosition(cx, trackY + (compact ? 5 : 7))
      .setFontSize(compact ? 16 : 21);

    this.rightSlotLabel
      .setPosition(rightX, trackY - slotH / 2 - (compact ? 4 : 7))
      .setFontSize(compact ? 10 : 11);
    this.rightSlotEmptyText
      .setPosition(rightX, trackY)
      .setFontSize(compact ? 10 : 12);
    this.rightSlotZone.setPosition(rightX, trackY).setSize(slotW, slotH);

    // Omit tray & hint text
    this.omitTrayLabel
      .setPosition(rightX, omitY - (compact ? 7 : 10))
      .setFontSize(compact ? 10 : 11);
    this.omitTraySubLabel
      .setPosition(rightX, omitY + (compact ? 8 : 11))
      .setFontSize(compact ? 10 : 12)
      .setVisible(this.currentVoice !== 'passive_omit');
    this.omitTrayZone.setPosition(rightX, omitY).setSize(slotW, omitH);

    this.hintText
      .setPosition(leftX, omitY)
      .setFontSize(compact ? 11 : 13)
      .setWordWrapWidth(slotW + 40);

    // Token hit sizes & text scaling
    const tokW = slotW - 12;
    const tokH = slotH - 10;
    this.syncContainerSize(this.doerToken, tokW, tokH);
    this.syncContainerSize(this.receiverToken, tokW, tokH);
    this.doerTokenRole.setPosition(0, -tokH * 0.24).setFontSize(compact ? 9 : 10);
    this.doerTokenText.setPosition(0, tokH * 0.14).setFontSize(compact ? 14 : 18);
    this.receiverTokenRole.setPosition(0, -tokH * 0.24).setFontSize(compact ? 9 : 10);
    this.receiverTokenText.setPosition(0, tokH * 0.14).setFontSize(compact ? 14 : 18);

    // Bottom proof & stamp button
    this.proofVoiceBadge
      .setPosition(proofX - proofW / 2 + 16, bottomY - bottomH * 0.24)
      .setFontSize(compact ? 9 : 11);
    this.proofHeadlineText
      .setPosition(proofX - proofW / 2 + 16, bottomY + bottomH * 0.14)
      .setFontSize(compact ? 14 : 20)
      .setWordWrapWidth(proofW - 32);

    this.stampBtnContainer.setPosition(stampBtnX, bottomY);
    this.syncContainerSize(this.stampBtnContainer, stampBtnW, bottomH);
    this.stampBtnIcon
      .setPosition(-stampBtnW * 0.31, 0)
      .setScale(compact ? 0.18 : 0.25);
    this.stampBtnText
      .setPosition(stampBtnW * 0.12, 0)
      .setFontSize(compact ? 13 : 17);

    // Redraw all procedural vector frames
    this.drawBriefBanner();
    this.drawSlotsAndTrays();
    this.drawTokens();
    this.drawProofAndStampBtn();

    if (!this.draggingToken) {
      this.snapTokensToVoice(this.currentVoice, false);
    }

    if (this.screen === 'title') {
      this.showTitleOverlay();
    } else if (this.screen === 'shift_complete') {
      const completed = Math.max(1, this.getCurrentStory().shift - 1) as 1 | 2 | 3;
      this.showShiftCompleteOverlay(completed);
    } else if (this.screen === 'gameover' || this.screen === 'victory') {
      this.showEndOverlay(this.screen);
    }
  }

  private updateHud(): void {
    const story = this.getCurrentStory();
    const storyInShift = (this.storyIndex % 6) + 1;
    this.hudEditionText.setText(`EDITION ${story.shift} • STORY ${storyInShift}/6`);
    this.hudScoreText.setText(`SCORE ${this.score}`);
    this.hudStreakText.setText(`STREAK x${this.streak}`);
    this.hudStreakText.setColor(this.streak >= 3 ? COLOR_AMBER_HEX : COLOR_CYAN_HEX);

    for (let i = 0; i < this.hudStrikeIcons.length; i++) {
      const active = i < this.lives;
      this.hudStrikeIcons[i].setFillStyle(active ? COLOR_EMERALD : 0x334155, active ? 1 : 0.55);
    }
  }

  private drawBriefBanner(): void {
    const { cx, panelW, briefY, briefH, compact } = this.m;
    const story = this.getCurrentStory();
    const left = cx - panelW / 2;
    const top = briefY - briefH / 2;
    const accent = story.isBreaking ? COLOR_CRIMSON : COLOR_CYAN;

    this.briefBg.clear();
    this.briefBg.fillStyle(COLOR_SLATE_CARD, 0.94);
    this.briefBg.lineStyle(2, accent, story.isBreaking ? 0.95 : 0.65);
    this.briefBg.fillRoundedRect(left, top, panelW, briefH, 10);
    this.briefBg.strokeRoundedRect(left, top, panelW, briefH, 10);
    // Left accent stripe
    this.briefBg.fillStyle(accent, 1);
    this.briefBg.fillRoundedRect(left, top, 6, briefH, { tl: 10, bl: 10, tr: 0, br: 0 });

    // Desk tag pill
    const tagW = compact ? 98 : 120;
    const tagH = compact ? 18 : 22;
    this.deskTagBg.clear();
    this.deskTagBg.fillStyle(story.isBreaking ? COLOR_CRIMSON : COLOR_CYAN, 0.95);
    this.deskTagBg.fillRoundedRect(left + 16, top + (compact ? 8 : 11), tagW, tagH, 4);
  }

  private drawSlotsAndTrays(): void {
    const { cx, leftX, rightX, trackY, omitY, slotW, slotH, verbW, omitH } = this.m;
    const isActive = this.currentVoice === 'active';
    const leftAccent = isActive ? COLOR_CYAN : COLOR_AMBER;

    // Left slot (Spotlight Subject)
    const leftHover = this.hoveredDrop === 'active';
    this.leftSlotGfx.clear();
    this.leftSlotGfx.fillStyle(0x0b1628, 0.9);
    this.leftSlotGfx.lineStyle(leftHover ? 3 : 2, leftAccent, leftHover ? 1 : 0.85);
    this.leftSlotGfx.fillRoundedRect(leftX - slotW / 2, trackY - slotH / 2, slotW, slotH, 10);
    this.leftSlotGfx.strokeRoundedRect(leftX - slotW / 2, trackY - slotH / 2, slotW, slotH, 10);

    // Center Verb Engine
    this.verbBoxGfx.clear();
    this.verbBoxGfx.fillStyle(0x102036, 0.96);
    this.verbBoxGfx.lineStyle(2, isActive ? COLOR_CYAN : COLOR_AMBER, 0.75);
    this.verbBoxGfx.fillRoundedRect(cx - verbW / 2, trackY - slotH / 2, verbW, slotH, 10);
    this.verbBoxGfx.strokeRoundedRect(cx - verbW / 2, trackY - slotH / 2, verbW, slotH, 10);

    // Right slot (Object / By-Phrase)
    const rightHover = this.hoveredDrop === 'passive_by';
    this.rightSlotGfx.clear();
    this.rightSlotGfx.fillStyle(0x0b1628, 0.84);
    this.rightSlotGfx.lineStyle(rightHover ? 3 : 1.5, rightHover ? COLOR_AMBER : COLOR_SLATE_BORDER, 0.9);
    this.rightSlotGfx.fillRoundedRect(rightX - slotW / 2, trackY - slotH / 2, slotW, slotH, 10);
    this.rightSlotGfx.strokeRoundedRect(rightX - slotW / 2, trackY - slotH / 2, slotW, slotH, 10);

    // Omit Actor Tray
    const omitHover = this.hoveredDrop === 'passive_omit';
    const omitActive = this.currentVoice === 'passive_omit';
    this.omitTrayGfx.clear();
    this.omitTrayGfx.fillStyle(omitActive ? 0x261d10 : 0x0c1522, 0.88);
    this.omitTrayGfx.lineStyle(
      omitHover || omitActive ? 2.5 : 1.5,
      omitHover || omitActive ? COLOR_AMBER : 0x475569,
      omitHover || omitActive ? 0.95 : 0.7,
    );
    this.omitTrayGfx.fillRoundedRect(rightX - slotW / 2, omitY - omitH / 2, slotW, omitH, 10);
    this.omitTrayGfx.strokeRoundedRect(rightX - slotW / 2, omitY - omitH / 2, slotW, omitH, 10);

    this.omitTraySubLabel.setVisible(!omitActive);
    this.omitTrayLabel.setVisible(!omitActive);
  }

  private drawTokens(): void {
    const tokW = this.m.slotW - 12;
    const tokH = this.m.slotH - 10;

    // Doer token
    this.doerTokenBg.clear();
    this.doerTokenBg.fillStyle(0x0f2740, 0.98);
    this.doerTokenBg.lineStyle(2.5, COLOR_CYAN, 1);
    this.doerTokenBg.fillRoundedRect(-tokW / 2, -tokH / 2, tokW, tokH, 8);
    this.doerTokenBg.strokeRoundedRect(-tokW / 2, -tokH / 2, tokW, tokH, 8);
    // Subtle grip dots on left edge
    this.doerTokenBg.fillStyle(COLOR_CYAN, 0.6);
    for (let dy = -10; dy <= 10; dy += 10) {
      this.doerTokenBg.fillCircle(-tokW / 2 + 11, dy, 2);
    }

    // Receiver token
    this.receiverTokenBg.clear();
    this.receiverTokenBg.fillStyle(0x281e12, 0.98);
    this.receiverTokenBg.lineStyle(2.5, COLOR_AMBER, 1);
    this.receiverTokenBg.fillRoundedRect(-tokW / 2, -tokH / 2, tokW, tokH, 8);
    this.receiverTokenBg.strokeRoundedRect(-tokW / 2, -tokH / 2, tokW, tokH, 8);
    this.receiverTokenBg.fillStyle(COLOR_AMBER, 0.6);
    for (let dy = -10; dy <= 10; dy += 10) {
      this.receiverTokenBg.fillCircle(-tokW / 2 + 11, dy, 2);
    }
  }

  private drawProofAndStampBtn(): void {
    const { proofX, proofW, bottomY, bottomH, stampBtnW } = this.m;
    const isActive = this.currentVoice === 'active';
    const accent = isActive ? COLOR_CYAN : COLOR_AMBER;

    this.proofBg.clear();
    this.proofBg.fillStyle(COLOR_SLATE_DARK, 0.95);
    this.proofBg.lineStyle(2, accent, 0.85);
    this.proofBg.fillRoundedRect(proofX - proofW / 2, bottomY - bottomH / 2, proofW, bottomH, 10);
    this.proofBg.strokeRoundedRect(proofX - proofW / 2, bottomY - bottomH / 2, proofW, bottomH, 10);

    this.stampBtnBg.clear();
    this.stampBtnBg.fillStyle(COLOR_EMERALD, 1);
    this.stampBtnBg.lineStyle(2, 0xffffff, 0.45);
    this.stampBtnBg.fillRoundedRect(-stampBtnW / 2, -bottomH / 2, stampBtnW, bottomH, 10);
    this.stampBtnBg.strokeRoundedRect(-stampBtnW / 2, -bottomH / 2, stampBtnW, bottomH, 10);
  }

  private drawDynamicSpotlightAndFulcrum(): void {
    if (this.screen !== 'playing') return;

    const { cx, lampY, leftX, rightX, trackY, slotW, slotH, compact } = this.m;
    const isActive = this.currentVoice === 'active';
    const beamColor = isActive ? COLOR_CYAN : COLOR_AMBER;

    // Smoothly track spotlight beam X
    this.spotlightCurrentX = Phaser.Math.Linear(this.spotlightCurrentX, this.spotlightTargetX, 0.16);
    const dx = this.spotlightCurrentX - leftX;
    const lampRot = Phaser.Math.Clamp(-dx * 0.0014, -0.42, 0.42);
    this.spotlightLamp.setRotation(lampRot);

    const pulse = 0.92 + Math.sin(this.elapsedSec * 3.4) * 0.08;
    const originX = leftX;
    const originY = lampY + (compact ? 14 : 22);
    const beamBottomY = trackY + slotH * 0.62;
    const spread = slotW * 0.68;

    this.spotlightGfx.clear();
    // Outer soft volumetric cone
    this.spotlightGfx.fillStyle(beamColor, 0.12 * pulse);
    this.spotlightGfx.fillTriangle(
      originX,
      originY,
      this.spotlightCurrentX - spread * 1.15,
      beamBottomY,
      this.spotlightCurrentX + spread * 1.15,
      beamBottomY,
    );
    // Inner bright core cone
    this.spotlightGfx.fillStyle(beamColor, 0.16 * pulse);
    this.spotlightGfx.fillTriangle(
      originX,
      originY,
      this.spotlightCurrentX - spread * 0.72,
      beamBottomY,
      this.spotlightCurrentX + spread * 0.72,
      beamBottomY,
    );
    // Floor light pool ellipse
    this.spotlightGfx.fillStyle(beamColor, 0.15 * pulse);
    this.spotlightGfx.fillEllipse(this.spotlightCurrentX, trackY + 6, slotW * 1.24, slotH * 1.38);

    // Balance Scale Fulcrum Beam underneath the slots
    this.fulcrumAngle = Phaser.Math.Linear(this.fulcrumAngle, this.targetFulcrumAngle, 0.14);
    const rad = Phaser.Math.DegToRad(this.fulcrumAngle);
    const beamY = trackY + slotH / 2 + (compact ? 10 : 16);
    const halfLen = (rightX - leftX) * 0.52;
    const x1 = cx - Math.cos(rad) * halfLen;
    const y1 = beamY - Math.sin(rad) * halfLen;
    const x2 = cx + Math.cos(rad) * halfLen;
    const y2 = beamY + Math.sin(rad) * halfLen;

    this.fulcrumGfx.clear();
    // Fulcrum pivot triangle
    this.fulcrumGfx.fillStyle(beamColor, 0.85);
    this.fulcrumGfx.fillTriangle(cx, beamY + 2, cx - 14, beamY + 22, cx + 14, beamY + 22);
    // Metallic balance beam
    this.fulcrumGfx.lineStyle(5, 0x334155, 0.95);
    this.fulcrumGfx.lineBetween(x1, y1, x2, y2);
    this.fulcrumGfx.lineStyle(2, beamColor, 0.9);
    this.fulcrumGfx.lineBetween(x1, y1, x2, y2);
    // End nodes
    this.fulcrumGfx.fillStyle(beamColor, 1);
    this.fulcrumGfx.fillCircle(x1, y1, 5);
    this.fulcrumGfx.fillCircle(x2, y2, 5);
  }

  private drawBreakingBorder(): void {
    this.breakingBorderGfx.clear();
    if (this.screen !== 'playing') return;
    const story = this.getCurrentStory();
    if (!story.isBreaking) return;

    const flash = 0.45 + 0.55 * Math.abs(Math.sin(this.elapsedSec * 5.2));
    const color = Math.sin(this.elapsedSec * 5.2) > 0 ? COLOR_CRIMSON : COLOR_AMBER;
    this.breakingBorderGfx.lineStyle(6, color, flash * 0.85);
    this.breakingBorderGfx.strokeRect(3, 3, this.m.w - 6, this.m.h - 6);

    // Pulse breaking beacon
    this.breakingBeacon.setRotation(Math.sin(this.elapsedSec * 6) * 0.16);
    const ratio = Phaser.Math.Clamp(this.breakingTimeLeft / BREAKING_DURATION, 0, 1);
    this.breakingBarFill.setSize((this.m.panelW - 16) * ratio, 4);
    this.breakingTimerText.setText(`${Math.max(0, this.breakingTimeLeft).toFixed(1)}s`);
  }

  // ==================== UPDATE & SIMULATION ====================

  public update(_time: number, delta: number): void {
    if (this.isPaused) return;
    const dt = Math.min(delta / 1000, 0.1);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.elapsedSec += dt;

    if (this.screen === 'playing' && !this.isLockedForTransition) {
      const story = this.getCurrentStory();
      if (story.isBreaking) {
        this.breakingTimeLeft -= dt;
        if (this.breakingTimeLeft <= 0) {
          this.handleBreakingTimeout();
        }
      }
    }

    this.drawDynamicSpotlightAndFulcrum();
    this.drawBreakingBorder();
  }

  private handleBreakingTimeout(): void {
    this.streak = 0;
    this.lives = Math.max(0, this.lives - 1);
    this.updateHud();
    newsroomAudio.play('error', { volume: 0.72 });
    this.cameras.main.shake(160, 0.006);

    if (this.lives <= 0) {
      this.isLockedForTransition = true;
      this.persistProgress();
      this.showEndOverlay('gameover');
    } else {
      this.breakingTimeLeft = BREAKING_DURATION;
      this.showFeedbackBanner(
        false,
        'BREAKING DEADLINE MISSED! -1 PASS',
        'Timer reset! Swing the spotlight to match the brief and hit STAMP & PRINT.',
      );
    }
  }

  // ==================== WINDOW.GAME DEBUG / PLAYTEST HANDLE ====================

  private registerWindowHandle(): void {
    const getSnapshot = (): GameStateSnapshot => {
      const story = this.getCurrentStory();
      return {
        screen: this.screen,
        score: this.score,
        highScore: this.highScore,
        lives: this.lives,
        maxLives: MAX_LIVES,
        streak: this.streak,
        bestStreak: this.bestStreak,
        shift: story.shift,
        storyIndex: this.storyIndex,
        totalStories: STORIES.length,
        storiesPublished: this.storiesPublished,
        attempts: this.attempts,
        currentVoice: this.currentVoice,
        targetVoice: story.targetVoice,
        isBreaking: story.isBreaking,
        breakingTimeLeft: Number(this.breakingTimeLeft.toFixed(2)),
        muted: newsroomAudio.isMuted(),
        player: {
          x: Math.round(this.doerToken?.x ?? 0),
          y: Math.round(this.doerToken?.y ?? 0),
          voice: this.currentVoice,
        },
      };
    };

    window.game = {
      get state() {
        return getSnapshot();
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(dt);
        }
      },
      pause: () => {
        this.isPaused = true;
      },
      resume: () => {
        this.isPaused = false;
      },
      startGame: () => {
        this.startNewGame();
      },
      setVoice: (mode: VoiceMode) => {
        if (this.screen === 'playing' && !this.isLockedForTransition) {
          this.applyVoiceMode(mode, false);
        }
      },
      submitStamp: () => {
        if (this.screen === 'playing' && !this.isLockedForTransition) {
          this.submitRevision();
        }
      },
    };
  }
}
