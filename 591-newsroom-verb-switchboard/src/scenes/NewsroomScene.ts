import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { NewsroomAudio } from '../audio';
import { StudioMonitor } from '../components/StudioMonitor';
import { SwitchboardPanel } from '../components/SwitchboardPanel';
import { ANCHOR_TIPS, DISPATCHES } from '../data/dispatches';
import type {
  DispatchScenario,
  GameStateSnapshot,
  ParticleOption,
  SaveProgress,
  ScreenMode
} from '../types';

const DEFAULT_SAVE: SaveProgress = {
  schemaVersion: 1,
  bestScore: 0,
  bestAccuracy: 0,
  broadcastsCompleted: 0
};

const SHIFT_DURATION_SEC = 48;
const OVERTIME_DURATION_SEC = 28;
const LOW_TIME_THRESHOLD = 10;

export class NewsroomScene extends Phaser.Scene {
  private audio!: NewsroomAudio;
  private saveData: SaveProgress = { ...DEFAULT_SAVE };

  // Core game state
  private screenMode: ScreenMode = 'title';
  private score = 0;
  private lives = 3;
  private streak = 0;
  private bestStreak = 0;
  private dispatchIndex = 0;
  private correctCount = 0;
  private attemptsCount = 0;
  private timeRemaining = SHIFT_DURATION_SEC;
  private maxTime = SHIFT_DURATION_SEC;
  private alarmAccum = 0;
  private successAdvanceTimer = 0;
  private inMishap = false;
  private lastWiredParticle: string | null = null;
  private currentCalmTipIdx = 0;
  private globalTime = 0;
  private paused = false;

  // Background & ambient
  private bgImage!: Phaser.GameObjects.Image;
  private bgDimmer!: Phaser.GameObjects.Rectangle;
  private alarmBorderGfx!: Phaser.GameObjects.Graphics;

  // Gameplay HUD & workspace
  private playLayer!: Phaser.GameObjects.Container;
  private hudBarGfx!: Phaser.GameObjects.Graphics;
  private onAirDot!: Phaser.GameObjects.Arc;
  private onAirLabel!: Phaser.GameObjects.Text;
  private progressText!: Phaser.GameObjects.Text;
  private clockBg!: Phaser.GameObjects.Graphics;
  private clockText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private streakText!: Phaser.GameObjects.Text;
  private muteBtnBg!: Phaser.GameObjects.Graphics;
  private muteBtnText!: Phaser.GameObjects.Text;
  private muteHitZone!: Phaser.GameObjects.Zone;

  private sentenceCardGfx!: Phaser.GameObjects.Graphics;
  private sentenceText!: Phaser.GameObjects.Text;
  private feedbackBannerGfx!: Phaser.GameObjects.Graphics;
  private feedbackText!: Phaser.GameObjects.Text;

  private studioMonitor!: StudioMonitor;
  private switchboard!: SwitchboardPanel;

  // Title overlay
  private titleLayer!: Phaser.GameObjects.Container;
  private titleCardGfx!: Phaser.GameObjects.Graphics;
  private titleAnchor!: Phaser.GameObjects.Image;
  private titleHeading!: Phaser.GameObjects.Text;
  private titleBadge!: Phaser.GameObjects.Text;
  private titleSub!: Phaser.GameObjects.Text;
  private titleBestText!: Phaser.GameObjects.Text;
  private startBtnGfx!: Phaser.GameObjects.Graphics;
  private startBtnText!: Phaser.GameObjects.Text;
  private startBtnZone!: Phaser.GameObjects.Zone;

  // Calm Anchor Pause overlay
  private calmLayer!: Phaser.GameObjects.Container;
  private calmCardGfx!: Phaser.GameObjects.Graphics;
  private calmAnchor!: Phaser.GameObjects.Image;
  private calmSteamGfx!: Phaser.GameObjects.Graphics;
  private calmHeading!: Phaser.GameObjects.Text;
  private calmSub!: Phaser.GameObjects.Text;
  private calmTipText!: Phaser.GameObjects.Text;
  private calmExampleText!: Phaser.GameObjects.Text;
  private calmStatsText!: Phaser.GameObjects.Text;
  private nextBtnGfx!: Phaser.GameObjects.Graphics;
  private nextBtnText!: Phaser.GameObjects.Text;
  private nextBtnZone!: Phaser.GameObjects.Zone;

  // Game Over / Summary overlay
  private overLayer!: Phaser.GameObjects.Container;
  private overCardGfx!: Phaser.GameObjects.Graphics;
  private overHeading!: Phaser.GameObjects.Text;
  private overGradeText!: Phaser.GameObjects.Text;
  private overStatsText!: Phaser.GameObjects.Text;
  private overBestText!: Phaser.GameObjects.Text;
  private replayBtnGfx!: Phaser.GameObjects.Graphics;
  private replayBtnText!: Phaser.GameObjects.Text;
  private replayBtnZone!: Phaser.GameObjects.Zone;

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private keyHandler?: (event: KeyboardEvent) => void;

  constructor() {
    super('NewsroomScene');
  }

  public init(): void {
    this.screenMode = 'title';
    this.score = 0;
    this.lives = 3;
    this.streak = 0;
    this.bestStreak = 0;
    this.dispatchIndex = 0;
    this.correctCount = 0;
    this.attemptsCount = 0;
    this.timeRemaining = SHIFT_DURATION_SEC;
    this.maxTime = SHIFT_DURATION_SEC;
    this.alarmAccum = 0;
    this.successAdvanceTimer = 0;
    this.inMishap = false;
    this.lastWiredParticle = null;
    this.currentCalmTipIdx = 0;
    this.globalTime = 0;
    this.paused = false;
  }

  public preload(): void {
    this.load.image('newsroom_desk', 'assets/backgrounds/newsroom_desk.png');
    this.load.image('anchor_calm', 'assets/sprites/anchor_calm.png');
    this.load.spritesheet('reporter', 'assets/sprites/reporter_sheet_4x1.png', {
      frameWidth: 256,
      frameHeight: 256
    });
    this.load.spritesheet('props_a', 'assets/sprites/props_a_4x1.png', {
      frameWidth: 256,
      frameHeight: 256
    });
    this.load.spritesheet('props_b', 'assets/sprites/props_b_4x1.png', {
      frameWidth: 512,
      frameHeight: 512
    });
  }

  public create(): void {
    this.audio = new NewsroomAudio();
    this.audio.preload();

    loadState<SaveProgress>('nvs_progress_v1', DEFAULT_SAVE).then((loaded) => {
      if (loaded && typeof loaded === 'object') {
        this.saveData = {
          ...DEFAULT_SAVE,
          ...loaded,
          bestScore: Number.isFinite(loaded.bestScore) ? loaded.bestScore : 0,
          bestAccuracy: Number.isFinite(loaded.bestAccuracy) ? loaded.bestAccuracy : 0,
          broadcastsCompleted: Number.isFinite(loaded.broadcastsCompleted) ? loaded.broadcastsCompleted : 0
        };
        this.updateBestScoreLabels();
      }
    });

    // Background image
    this.bgImage = this.add.image(0, 0, 'newsroom_desk').setOrigin(0.5);
    this.bgDimmer = this.add.rectangle(0, 0, 1280, 720, 0x090f18, 0.32).setOrigin(0.5);
    this.alarmBorderGfx = this.add.graphics().setDepth(90);

    this.buildPlayLayer();
    this.buildTitleLayer();
    this.buildCalmLayer();
    this.buildOverLayer();

    this.setScreenMode('title');
    this.layout(this.scale.width, this.scale.height);

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.keyHandler = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const key = event.key;
      if (key === 'm' || key === 'M') {
        this.handleToggleMute();
        return;
      }
      if (this.screenMode === 'title' && (key === 'Enter' || key === ' ')) {
        this.startBroadcast();
      } else if (this.screenMode === 'calm' && (key === 'Enter' || key === ' ')) {
        this.nextFromCalm();
      } else if (this.screenMode === 'gameover' && (key === 'Enter' || key === ' ')) {
        this.startBroadcast();
      } else if (this.screenMode === 'playing') {
        if (key >= '1' && key <= '4') {
          this.switchboard.triggerByIndex(Number(key) - 1);
        }
      }
    };
    this.input.keyboard?.on('keydown', this.keyHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) this.scale.off('resize', this.resizeHandler);
      if (this.keyHandler) this.input.keyboard?.off('keydown', this.keyHandler);
      this.audio?.dispose();
    });
  }

  private buildPlayLayer(): void {
    this.playLayer = this.add.container(0, 0).setDepth(10);

    this.hudBarGfx = this.add.graphics();
    this.onAirDot = this.add.circle(0, 0, 6, 0xef4444);
    this.onAirLabel = this.add
      .text(0, 0, 'ON AIR', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '15px',
        color: '#fecaca'
      })
      .setOrigin(0, 0.5);

    this.progressText = this.add
      .text(0, 0, 'DISPATCH 1/12', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '15px',
        color: '#e2e8f0'
      })
      .setOrigin(0, 0.5);

    this.clockBg = this.add.graphics();
    this.clockText = this.add
      .text(0, 0, '00:48', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '20px',
        color: '#38bdf8'
      })
      .setOrigin(0.5);

    this.livesText = this.add
      .text(0, 0, 'SIGNAL ●●●', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '14px',
        color: '#34d399'
      })
      .setOrigin(0.5);

    this.scoreText = this.add
      .text(0, 0, 'SCORE 0', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '16px',
        color: '#fde68a'
      })
      .setOrigin(1, 0.5);

    this.streakText = this.add
      .text(0, 0, 'STREAK 0', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '14px',
        color: '#7dd3fc'
      })
      .setOrigin(1, 0.5);

    this.muteBtnBg = this.add.graphics();
    this.muteBtnText = this.add
      .text(0, 0, 'SFX ON', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '13px',
        color: '#e2e8f0'
      })
      .setOrigin(0.5);
    this.muteHitZone = this.add.zone(0, 0, 72, 44).setInteractive({ useHandCursor: true });
    this.muteHitZone.on('pointerdown', () => this.handleToggleMute());

    this.sentenceCardGfx = this.add.graphics();
    this.sentenceText = this.add
      .text(0, 0, '', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '20px',
        color: '#f8fafc',
        align: 'center'
      })
      .setOrigin(0.5);

    this.feedbackBannerGfx = this.add.graphics();
    this.feedbackText = this.add
      .text(0, 0, '', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '15px',
        color: '#fef3c7',
        align: 'center'
      })
      .setOrigin(0.5);

    this.studioMonitor = new StudioMonitor(this, 0, 0);
    this.switchboard = new SwitchboardPanel(this, 0, 0, {
      onCablePickup: () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSelect();
      },
      onWireSelect: (option) => this.handleWireSelection(option)
    });

    this.playLayer.add([
      this.hudBarGfx,
      this.onAirDot,
      this.onAirLabel,
      this.progressText,
      this.clockBg,
      this.clockText,
      this.livesText,
      this.scoreText,
      this.streakText,
      this.muteBtnBg,
      this.muteBtnText,
      this.muteHitZone,
      this.sentenceCardGfx,
      this.sentenceText,
      this.studioMonitor,
      this.switchboard,
      this.feedbackBannerGfx,
      this.feedbackText
    ]);
  }

  private buildTitleLayer(): void {
    this.titleLayer = this.add.container(0, 0).setDepth(40);
    this.titleCardGfx = this.add.graphics();
    this.titleAnchor = this.add.image(0, 0, 'anchor_calm').setOrigin(0.5);

    this.titleBadge = this.add
      .text(0, 0, '● INTERNATIONAL DESK — GRADES 5–8 ENGLISH LAB', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '14px',
        color: '#38bdf8'
      })
      .setOrigin(0.5);

    this.titleHeading = this.add
      .text(0, 0, 'NEWSROOM VERB SWITCHBOARD', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '40px',
        color: '#fef3c7',
        align: 'center'
      })
      .setOrigin(0.5)
      .setShadow(0, 3, '#000000', 6);

    this.titleSub = this.add
      .text(
        0,
        0,
        'Wire the exact particle onto each base verb so live dispatches say what reporters mean — wrong wires spark hilarious studio mishaps!',
        {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: '17px',
          color: '#e2e8f0',
          align: 'center'
        }
      )
      .setOrigin(0.5);

    this.titleBestText = this.add
      .text(0, 0, 'BEST BROADCAST SCORE: 0', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '15px',
        color: '#fbbf24'
      })
      .setOrigin(0.5);

    this.startBtnGfx = this.add.graphics();
    this.startBtnText = this.add
      .text(0, 0, 'START BROADCAST', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '22px',
        color: '#0f172a'
      })
      .setOrigin(0.5);

    this.startBtnZone = this.add.zone(0, 0, 260, 56).setInteractive({ useHandCursor: true });
    this.startBtnZone.on('pointerdown', () => this.startBroadcast());

    this.titleLayer.add([
      this.titleCardGfx,
      this.titleAnchor,
      this.titleBadge,
      this.titleHeading,
      this.titleSub,
      this.titleBestText,
      this.startBtnGfx,
      this.startBtnText,
      this.startBtnZone
    ]);
  }

  private buildCalmLayer(): void {
    this.calmLayer = this.add.container(0, 0).setDepth(50);
    this.calmCardGfx = this.add.graphics();
    this.calmAnchor = this.add.image(0, 0, 'anchor_calm').setOrigin(0.5);
    this.calmSteamGfx = this.add.graphics();

    this.calmHeading = this.add
      .text(0, 0, 'CALM ANCHOR PAUSE', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '28px',
        color: '#fde68a',
        align: 'center'
      })
      .setOrigin(0.5);

    this.calmSub = this.add
      .text(0, 0, 'Take a breath. Broadcast clock paused.', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '15px',
        color: '#93c5fd',
        align: 'center'
      })
      .setOrigin(0.5);

    this.calmTipText = this.add
      .text(0, 0, '', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '16px',
        color: '#f8fafc',
        align: 'center'
      })
      .setOrigin(0.5);

    this.calmExampleText = this.add
      .text(0, 0, '', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '14px',
        color: '#34d399',
        align: 'center'
      })
      .setOrigin(0.5);

    this.calmStatsText = this.add
      .text(0, 0, '', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '15px',
        color: '#fbbf24',
        align: 'center'
      })
      .setOrigin(0.5);

    this.nextBtnGfx = this.add.graphics();
    this.nextBtnText = this.add
      .text(0, 0, 'NEXT DISPATCH', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '20px',
        color: '#0f172a'
      })
      .setOrigin(0.5);

    this.nextBtnZone = this.add.zone(0, 0, 240, 52).setInteractive({ useHandCursor: true });
    this.nextBtnZone.on('pointerdown', () => this.nextFromCalm());

    this.calmLayer.add([
      this.calmCardGfx,
      this.calmAnchor,
      this.calmSteamGfx,
      this.calmHeading,
      this.calmSub,
      this.calmTipText,
      this.calmExampleText,
      this.calmStatsText,
      this.nextBtnGfx,
      this.nextBtnText,
      this.nextBtnZone
    ]);
  }

  private buildOverLayer(): void {
    this.overLayer = this.add.container(0, 0).setDepth(60);
    this.overCardGfx = this.add.graphics();

    this.overHeading = this.add
      .text(0, 0, 'BROADCAST COMPLETE!', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '34px',
        color: '#fde68a',
        align: 'center'
      })
      .setOrigin(0.5);

    this.overGradeText = this.add
      .text(0, 0, 'COACH GRADE: A', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '24px',
        color: '#34d399',
        align: 'center'
      })
      .setOrigin(0.5);

    this.overStatsText = this.add
      .text(0, 0, '', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '18px',
        color: '#f8fafc',
        align: 'center',
        lineSpacing: 8
      })
      .setOrigin(0.5);

    this.overBestText = this.add
      .text(0, 0, '', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '15px',
        color: '#38bdf8',
        align: 'center'
      })
      .setOrigin(0.5);

    this.replayBtnGfx = this.add.graphics();
    this.replayBtnText = this.add
      .text(0, 0, 'NEW BROADCAST', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '21px',
        color: '#0f172a'
      })
      .setOrigin(0.5);

    this.replayBtnZone = this.add.zone(0, 0, 248, 54).setInteractive({ useHandCursor: true });
    this.replayBtnZone.on('pointerdown', () => this.startBroadcast());

    this.overLayer.add([
      this.overCardGfx,
      this.overHeading,
      this.overGradeText,
      this.overStatsText,
      this.overBestText,
      this.replayBtnGfx,
      this.replayBtnText,
      this.replayBtnZone
    ]);
  }

  private setScreenMode(mode: ScreenMode): void {
    this.screenMode = mode;
    this.titleLayer.setVisible(mode === 'title');
    this.playLayer.setVisible(mode === 'playing');
    this.calmLayer.setVisible(mode === 'calm');
    this.overLayer.setVisible(mode === 'gameover');
    this.audio?.setCalmDuck(mode === 'calm' || mode === 'title');
    if (mode !== 'playing') {
      this.alarmBorderGfx.clear();
    }
  }

  public startBroadcast(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playPlug();
    this.score = 0;
    this.lives = 3;
    this.streak = 0;
    this.bestStreak = 0;
    this.dispatchIndex = 0;
    this.correctCount = 0;
    this.attemptsCount = 0;
    this.timeRemaining = SHIFT_DURATION_SEC;
    this.maxTime = SHIFT_DURATION_SEC;
    this.alarmAccum = 0;
    this.successAdvanceTimer = 0;
    this.inMishap = false;
    this.lastWiredParticle = null;

    this.setScreenMode('playing');
    this.loadCurrentDispatch();
    this.layout(this.scale.width, this.scale.height);
  }

  private getCurrentDispatch(): DispatchScenario | null {
    return DISPATCHES[this.dispatchIndex] ?? null;
  }

  private loadCurrentDispatch(): void {
    const d = this.getCurrentDispatch();
    if (!d) {
      this.finishBroadcast(true);
      return;
    }

    this.inMishap = false;
    this.lastWiredParticle = null;
    this.successAdvanceTimer = 0;

    this.studioMonitor.showBrief(d.region, d.briefCue, d.briefAnim, d.briefProp, d.briefPose);
    this.switchboard.loadDispatch(d.baseVerb, d.options);
    this.updateSentenceDisplay(d, null, 'idle');
    this.setFeedbackBanner(
      `${d.headlineTag}: Patch ${d.baseVerb} to the particle that matches the monitor!`,
      'neutral'
    );
    this.updateHudTexts();
  }

  private updateSentenceDisplay(
    d: DispatchScenario,
    particle: string | null,
    status: 'idle' | 'correct' | 'wrong'
  ): void {
    const slot = particle ? `[ ${d.baseVerb} ${particle} ]` : `[ ${d.baseVerb} _____ ]`;
    this.sentenceText.setText(`${d.sentenceBefore}${slot}${d.sentenceAfter}`);
    if (status === 'correct') {
      this.sentenceText.setColor('#6ee7b7');
    } else if (status === 'wrong') {
      this.sentenceText.setColor('#fdba74');
    } else {
      this.sentenceText.setColor('#f8fafc');
    }
  }

  private setFeedbackBanner(msg: string, tone: 'neutral' | 'correct' | 'mishap'): void {
    this.feedbackText.setText(msg);
    if (tone === 'correct') {
      this.feedbackText.setColor('#a7f3d0');
    } else if (tone === 'mishap') {
      this.feedbackText.setColor('#fed7aa');
    } else {
      this.feedbackText.setColor('#cbd5e1');
    }
    this.redrawFeedbackBanner(tone);
  }

  private feedbackTone: 'neutral' | 'correct' | 'mishap' = 'neutral';
  private feedbackRect = { x: 0, y: 0, w: 600, h: 46 };

  private redrawFeedbackBanner(tone: 'neutral' | 'correct' | 'mishap'): void {
    this.feedbackTone = tone;
    const { x, y, w, h } = this.feedbackRect;
    this.feedbackBannerGfx.clear();
    const fill = tone === 'mishap' ? 0x7c2d12 : tone === 'correct' ? 0x064e3b : 0x0f172a;
    const stroke = tone === 'mishap' ? 0xf97316 : tone === 'correct' ? 0x34d399 : 0x475569;
    this.feedbackBannerGfx.fillStyle(fill, 0.94);
    this.feedbackBannerGfx.fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
    this.feedbackBannerGfx.lineStyle(2, stroke, 0.9);
    this.feedbackBannerGfx.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 10);
  }

  public wireParticleByName(particle: string): void {
    if (this.screenMode !== 'playing' || this.successAdvanceTimer > 0) return;
    this.switchboard.triggerByParticle(particle);
  }

  private handleWireSelection(option: ParticleOption): void {
    const d = this.getCurrentDispatch();
    if (!d || this.screenMode !== 'playing' || this.successAdvanceTimer > 0) return;

    this.audio.unlockAndStartBgm();
    this.audio.playPlug();
    this.attemptsCount += 1;
    this.lastWiredParticle = option.particle;

    if (option.isCorrect) {
      this.inMishap = false;
      this.correctCount += 1;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      const timeBonus = Math.round(this.timeRemaining * 4);
      const streakBonus = this.streak * 25;
      this.score += 100 + timeBonus + streakBonus;

      this.switchboard.setLocked(true);
      this.audio.playCorrect();
      this.studioMonitor.showSuccess(d.successCaption, `${d.baseVerb} ${option.particle}`, d.briefProp);
      this.updateSentenceDisplay(d, option.particle, 'correct');
      this.setFeedbackBanner(
        `✓ ${d.baseVerb} ${option.particle}: ${option.explanation} (+${100 + timeBonus + streakBonus} pts)`,
        'correct'
      );
      this.updateHudTexts();
      this.successAdvanceTimer = 1.55;
      if (typeof navigator !== 'undefined') navigator.vibrate?.(18);
    } else {
      this.inMishap = true;
      this.streak = 0;
      this.audio.playMishap();
      this.studioMonitor.showMishap(
        option.mishapAnim,
        option.mishapProp,
        option.mishapCaption,
        `${d.baseVerb} ${option.particle}?!`
      );
      this.updateSentenceDisplay(d, option.particle, 'wrong');
      this.setFeedbackBanner(`MISHAP! ${option.explanation} Try another wire!`, 'mishap');
      this.updateHudTexts();
      this.cameras.main.shake(150, 0.004);
      if (typeof navigator !== 'undefined') navigator.vibrate?.([20, 30, 20]);
    }
  }

  private advanceAfterSuccess(): void {
    this.dispatchIndex += 1;
    if (this.dispatchIndex >= DISPATCHES.length) {
      this.finishBroadcast(true);
      return;
    }

    // Trigger Calm Anchor Pause between shifts (after dispatch 4 and 8)
    if (this.dispatchIndex === 4 || this.dispatchIndex === 8) {
      this.currentCalmTipIdx = this.dispatchIndex === 4 ? 0 : 1;
      this.enterCalmPause();
      return;
    }

    this.loadCurrentDispatch();
  }

  private enterCalmPause(): void {
    this.audio.playCalm();
    // Refill 1 signal bar on calm pause as a friendly grace reward
    this.lives = Math.min(3, this.lives + 1);
    const tip = ANCHOR_TIPS[this.currentCalmTipIdx] ?? ANCHOR_TIPS[0];
    this.calmHeading.setText(tip.title);
    this.calmSub.setText(tip.subtitle);
    this.calmTipText.setText(tip.tip);
    this.calmExampleText.setText(tip.example);
    const acc = this.attemptsCount > 0 ? Math.round((this.correctCount / this.attemptsCount) * 100) : 100;
    this.calmStatsText.setText(`SCORE: ${this.score}   |   ACCURACY: ${acc}%   |   STREAK: ${this.streak}`);
    this.setScreenMode('calm');
    this.layout(this.scale.width, this.scale.height);
  }

  public nextFromCalm(): void {
    if (this.screenMode !== 'calm') return;
    this.audio.playSelect();
    this.timeRemaining = SHIFT_DURATION_SEC;
    this.maxTime = SHIFT_DURATION_SEC;
    this.alarmAccum = 0;
    this.setScreenMode('playing');
    this.loadCurrentDispatch();
    this.layout(this.scale.width, this.scale.height);
  }

  private finishBroadcast(completedAll: boolean): void {
    this.audio.playFanfare();
    const acc = this.attemptsCount > 0 ? Math.round((this.correctCount / this.attemptsCount) * 100) : 0;
    const grade =
      completedAll && acc >= 90
        ? 'S — CHIEF LANGUAGE COACH'
        : completedAll && acc >= 75
          ? 'A — SENIOR DESK EDITOR'
          : completedAll && acc >= 60
            ? 'B — LIVE PRODUCER'
            : 'C — JUNIOR DISPATCHER';

    this.overHeading.setText(completedAll ? 'BROADCAST COMPLETE!' : 'SIGNAL LOST — SIGN OFF');
    this.overGradeText.setText(`COACH GRADE: ${grade}`);
    this.overStatsText.setText(
      `Dispatches Aired: ${this.correctCount} / ${DISPATCHES.length}\n` +
        `Final Score: ${this.score}   •   Accuracy: ${acc}%\n` +
        `Best Streak: ${this.bestStreak}`
    );

    if (this.score > this.saveData.bestScore) {
      this.saveData.bestScore = this.score;
    }
    if (acc > this.saveData.bestAccuracy) {
      this.saveData.bestAccuracy = acc;
    }
    if (completedAll) {
      this.saveData.broadcastsCompleted += 1;
    }
    saveState('nvs_progress_v1', this.saveData);
    this.updateBestScoreLabels();

    this.setScreenMode('gameover');
    this.layout(this.scale.width, this.scale.height);
  }

  private updateBestScoreLabels(): void {
    this.titleBestText.setText(
      `BEST SCORE: ${this.saveData.bestScore}   •   BEST ACCURACY: ${this.saveData.bestAccuracy}%`
    );
    this.overBestText.setText(
      `ALL-TIME BEST SCORE: ${this.saveData.bestScore}   •   BROADCASTS AIRED: ${this.saveData.broadcastsCompleted}`
    );
  }

  private handleToggleMute(): void {
    const muted = this.audio.toggleMute();
    this.muteBtnText.setText(muted ? 'SFX OFF' : 'SFX ON');
    this.muteBtnText.setColor(muted ? '#f87171' : '#e2e8f0');
  }

  private updateHudTexts(): void {
    const idx = Math.min(this.dispatchIndex + 1, DISPATCHES.length);
    this.progressText.setText(`DISPATCH ${idx}/${DISPATCHES.length}`);

    const secs = Math.max(0, Math.ceil(this.timeRemaining));
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');
    this.clockText.setText(`${mm}:${ss}`);

    const isLow = this.timeRemaining <= LOW_TIME_THRESHOLD;
    this.clockText.setColor(isLow ? '#f87171' : this.timeRemaining <= 20 ? '#fbbf24' : '#38bdf8');

    const dots = '●'.repeat(Math.max(0, this.lives)) + '○'.repeat(Math.max(0, 3 - this.lives));
    this.livesText.setText(`SIGNAL ${dots}`);
    this.livesText.setColor(this.lives <= 1 ? '#f87171' : '#34d399');

    this.scoreText.setText(`SCORE ${this.score}`);
    this.streakText.setText(`STREAK ${this.streak}`);
  }

  public update(_time: number, delta: number): void {
    if (this.paused) return;
    const dt = Math.min(0.05, delta / 1000);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.globalTime += dt;

    if (this.screenMode === 'playing') {
      this.studioMonitor.tick(dt);
      this.switchboard.tick(dt);

      // Pulse ON AIR red dot
      this.onAirDot.setAlpha(0.55 + Math.sin(this.globalTime * 5.5) * 0.45);

      if (this.successAdvanceTimer > 0) {
        this.successAdvanceTimer -= dt;
        if (this.successAdvanceTimer <= 0) {
          this.advanceAfterSuccess();
        }
      } else {
        this.timeRemaining -= dt;
        if (this.timeRemaining <= LOW_TIME_THRESHOLD && this.timeRemaining > 0) {
          const interval = this.timeRemaining <= 4 ? 0.45 : 0.85;
          this.alarmAccum += dt;
          if (this.alarmAccum >= interval) {
            this.alarmAccum = 0;
            this.audio.playAlarm();
          }
          this.drawLowTimeBorder();
        } else {
          this.alarmBorderGfx.clear();
        }

        if (this.timeRemaining <= 0) {
          this.lives -= 1;
          this.streak = 0;
          this.audio.playMishap();
          this.cameras.main.shake(220, 0.008);
          if (this.lives <= 0) {
            this.finishBroadcast(false);
            return;
          }
          this.timeRemaining = OVERTIME_DURATION_SEC;
          this.maxTime = OVERTIME_DURATION_SEC;
          this.setFeedbackBanner(
            'DEADLINE BUZZER! -1 Signal Bar — Overtime clock started (+28s). Wire it fast!',
            'mishap'
          );
        }
        this.updateHudTexts();
      }
    } else if (this.screenMode === 'calm') {
      // Gentle rising coffee steam animation on anchor desk
      this.calmSteamGfx.clear();
      const ax = this.calmAnchor.x - this.calmAnchor.displayWidth * 0.25;
      const ay = this.calmAnchor.y + this.calmAnchor.displayHeight * 0.02;
      for (let i = 0; i < 3; i++) {
        const p = (this.globalTime * 0.65 + i / 3) % 1;
        this.calmSteamGfx.lineStyle(2.5, 0xfef3c7, (1 - p) * 0.65);
        this.calmSteamGfx.strokeCircle(ax + Math.sin(this.globalTime * 3 + i) * 5, ay - p * 26, 3 + p * 5);
      }
    }
  }

  private drawLowTimeBorder(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const pulse = 0.25 + Math.abs(Math.sin(this.globalTime * 9)) * 0.55;
    this.alarmBorderGfx.clear();
    this.alarmBorderGfx.lineStyle(12, 0xef4444, pulse);
    this.alarmBorderGfx.strokeRect(6, 6, w - 12, h - 12);
    // Corner red studio warning lamps
    this.alarmBorderGfx.fillStyle(0xef4444, pulse);
    this.alarmBorderGfx.fillCircle(20, 20, 7);
    this.alarmBorderGfx.fillCircle(w - 20, 20, 7);
    this.alarmBorderGfx.fillCircle(20, h - 20, 7);
    this.alarmBorderGfx.fillCircle(w - 20, h - 20, 7);
  }

  public layout(w: number, h: number): void {
    const width = Math.max(320, w);
    const height = Math.max(320, h);
    const isPortrait = height > width * 1.05;
    const isCompact = height < 460 || width < 760;

    // Cover background nicely
    this.bgImage.setPosition(width / 2, height / 2);
    const bgScale = Math.max(width / this.bgImage.width, height / this.bgImage.height);
    this.bgImage.setScale(bgScale);
    this.bgDimmer.setPosition(width / 2, height / 2).setSize(width, height);

    // --- PLAY LAYER LAYOUT ---
    const topBarH = isCompact ? 48 : 56;
    const margin = isCompact ? 10 : 18;

    this.hudBarGfx.clear();
    this.hudBarGfx.fillStyle(0x0b121c, 0.94);
    this.hudBarGfx.fillRect(0, 0, width, topBarH);
    this.hudBarGfx.lineStyle(2, 0xc88a55, 0.85);
    this.hudBarGfx.lineBetween(0, topBarH, width, topBarH);

    // Keep top-left clear of host Play menu on phones (extra left inset)
    const leftSafe = width < 900 ? 54 : 18;
    const cy = topBarH / 2;

    this.onAirDot.setPosition(leftSafe + 6, cy);
    this.onAirLabel
      .setPosition(leftSafe + 18, cy)
      .setFontSize(isCompact ? '13px' : '15px');
    this.progressText
      .setPosition(leftSafe + (isCompact ? 76 : 92), cy)
      .setFontSize(isCompact ? '13px' : '15px');

    // Center clock & signal
    const clockX = width * 0.5;
    this.clockBg.clear();
    this.clockBg.fillStyle(0x1e293b, 1);
    this.clockBg.fillRoundedRect(clockX - 46, cy - 17, 92, 34, 8);
    this.clockBg.lineStyle(1.5, 0x38bdf8, 0.7);
    this.clockBg.strokeRoundedRect(clockX - 46, cy - 17, 92, 34, 8);
    this.clockText.setPosition(clockX, cy).setFontSize(isCompact ? '17px' : '20px');

    this.livesText
      .setPosition(clockX + (isCompact ? 96 : 120), cy)
      .setFontSize(isCompact ? '12px' : '14px')
      .setVisible(width >= 600);

    // Right score, streak, mute
    const muteW = 66;
    const muteX = width - margin - muteW / 2;
    this.muteBtnBg.clear();
    this.muteBtnBg.fillStyle(0x1e293b, 1);
    this.muteBtnBg.fillRoundedRect(muteX - muteW / 2, cy - 16, muteW, 32, 7);
    this.muteBtnBg.lineStyle(1.5, 0x64748b, 0.9);
    this.muteBtnBg.strokeRoundedRect(muteX - muteW / 2, cy - 16, muteW, 32, 7);
    this.muteBtnText.setPosition(muteX, cy);
    this.muteHitZone.setPosition(muteX, cy).setSize(Math.max(44, muteW), 44);

    this.scoreText
      .setPosition(muteX - muteW / 2 - 12, isCompact ? cy - 8 : cy - 9)
      .setFontSize(isCompact ? '13px' : '15px');
    this.streakText
      .setPosition(muteX - muteW / 2 - 12, isCompact ? cy + 9 : cy + 10)
      .setFontSize(isCompact ? '11px' : '13px');

    // Sentence banner directly below top bar
    const sentW = Math.min(width - margin * 2, 1080);
    const sentH = isCompact ? 50 : 62;
    const sentY = topBarH + margin * 0.7 + sentH / 2;
    this.sentenceCardGfx.clear();
    this.sentenceCardGfx.fillStyle(0x0f172a, 0.94);
    this.sentenceCardGfx.fillRoundedRect(width / 2 - sentW / 2, sentY - sentH / 2, sentW, sentH, 12);
    this.sentenceCardGfx.lineStyle(2, 0x38bdf8, 0.75);
    this.sentenceCardGfx.strokeRoundedRect(width / 2 - sentW / 2, sentY - sentH / 2, sentW, sentH, 12);
    this.sentenceText
      .setPosition(width / 2, sentY)
      .setStyle({
        fontSize: `${isCompact ? 15 : 20}px`,
        wordWrap: { width: sentW - 28 }
      });

    // Bottom feedback banner
    const fbW = Math.min(width - margin * 2, 1080);
    const fbH = isCompact ? 42 : 48;
    const fbY = height - margin * 0.7 - fbH / 2;
    this.feedbackRect = { x: width / 2, y: fbY, w: fbW, h: fbH };
    this.redrawFeedbackBanner(this.feedbackTone);
    this.feedbackText
      .setPosition(width / 2, fbY)
      .setStyle({
        fontSize: `${isCompact ? 13 : 15}px`,
        wordWrap: { width: fbW - 24 }
      });

    // Workspace area between sentence banner and feedback banner
    const workTop = sentY + sentH / 2 + (isCompact ? 10 : 14);
    const workBot = fbY - fbH / 2 - (isCompact ? 10 : 14);
    const workH = Math.max(170, workBot - workTop);
    const workCy = (workTop + workBot) / 2;
    const workW = Math.min(width - margin * 2, 1100);

    if (isPortrait) {
      const monH = Math.round(workH * 0.44);
      const swH = Math.round(workH * 0.52);
      this.studioMonitor.setPosition(width / 2, workTop + monH / 2);
      this.studioMonitor.setMonitorSize(workW, monH);
      this.switchboard.setPosition(width / 2, workBot - swH / 2);
      this.switchboard.setPanelSize(workW, swH);
    } else {
      const gap = isCompact ? 14 : 22;
      const monW = Math.round((workW - gap) * 0.46);
      const swW = Math.round((workW - gap) * 0.54);
      const leftX = width / 2 - workW / 2;
      this.studioMonitor.setPosition(leftX + monW / 2, workCy);
      this.studioMonitor.setMonitorSize(monW, workH);
      this.switchboard.setPosition(leftX + monW + gap + swW / 2, workCy);
      this.switchboard.setPanelSize(swW, workH);
    }

    // --- TITLE LAYER LAYOUT ---
    const tCardW = Math.min(width - 28, 720);
    const tCardH = Math.min(height - 24, isCompact ? 340 : 470);
    const cx = width / 2;
    const cyMid = height / 2;

    this.titleCardGfx.clear();
    this.titleCardGfx.fillStyle(0x0b121c, 0.93);
    this.titleCardGfx.fillRoundedRect(cx - tCardW / 2, cyMid - tCardH / 2, tCardW, tCardH, 20);
    this.titleCardGfx.lineStyle(3, 0xc88a55, 0.95);
    this.titleCardGfx.strokeRoundedRect(cx - tCardW / 2, cyMid - tCardH / 2, tCardW, tCardH, 20);

    const anchorScale = isCompact ? 0.25 : 0.36;
    this.titleAnchor.setScale(anchorScale).setPosition(cx, cyMid - tCardH * 0.24);
    this.titleBadge
      .setPosition(cx, cyMid - tCardH * 0.44)
      .setFontSize(isCompact ? '11px' : '14px');
    this.titleHeading
      .setPosition(cx, cyMid + tCardH * 0.05)
      .setFontSize(isCompact ? '26px' : '38px')
      .setWordWrapWidth(tCardW - 36);
    this.titleSub
      .setPosition(cx, cyMid + tCardH * 0.19)
      .setFontSize(isCompact ? '13px' : '16px')
      .setWordWrapWidth(tCardW - 56);
    this.titleBestText
      .setPosition(cx, cyMid + tCardH * 0.3)
      .setFontSize(isCompact ? '12px' : '14px');

    const btnW = 248;
    const btnH = isCompact ? 46 : 54;
    const startBtnY = cyMid + tCardH * 0.41;
    this.drawPrimaryButton(this.startBtnGfx, cx, startBtnY, btnW, btnH, 0xfbbf24, 0xfef3c7);
    this.startBtnText.setPosition(cx, startBtnY).setFontSize(isCompact ? '18px' : '21px');
    this.startBtnZone.setPosition(cx, startBtnY).setSize(btnW, Math.max(44, btnH));

    // --- CALM ANCHOR PAUSE LAYER LAYOUT ---
    const cCardW = Math.min(width - 28, 720);
    const cCardH = Math.min(height - 24, isCompact ? 348 : 490);
    this.calmCardGfx.clear();
    this.calmCardGfx.fillStyle(0x0f1a29, 0.95);
    this.calmCardGfx.fillRoundedRect(cx - cCardW / 2, cyMid - cCardH / 2, cCardW, cCardH, 20);
    this.calmCardGfx.lineStyle(3, 0xfbbf24, 0.95);
    this.calmCardGfx.strokeRoundedRect(cx - cCardW / 2, cyMid - cCardH / 2, cCardW, cCardH, 20);

    this.calmHeading
      .setPosition(cx, cyMid - cCardH * 0.41)
      .setFontSize(isCompact ? '20px' : '26px')
      .setWordWrapWidth(cCardW - 36);
    this.calmSub.setPosition(cx, cyMid - cCardH * 0.33).setFontSize(isCompact ? '13px' : '15px');
    this.calmAnchor.setScale(isCompact ? 0.25 : 0.38).setPosition(cx, cyMid - cCardH * 0.13);
    this.calmTipText
      .setPosition(cx, cyMid + cCardH * 0.11)
      .setFontSize(isCompact ? '13px' : '16px')
      .setWordWrapWidth(cCardW - 60);
    this.calmExampleText
      .setPosition(cx, cyMid + cCardH * 0.22)
      .setFontSize(isCompact ? '12px' : '14px')
      .setWordWrapWidth(cCardW - 60);
    this.calmStatsText.setPosition(cx, cyMid + cCardH * 0.3).setFontSize(isCompact ? '12px' : '14px');

    const nextBtnY = cyMid + cCardH * 0.41;
    this.drawPrimaryButton(this.nextBtnGfx, cx, nextBtnY, 236, btnH, 0x34d399, 0xd1fae5);
    this.nextBtnText.setPosition(cx, nextBtnY).setFontSize(isCompact ? '17px' : '20px');
    this.nextBtnZone.setPosition(cx, nextBtnY).setSize(236, Math.max(44, btnH));

    // --- GAME OVER / SUMMARY LAYER LAYOUT ---
    const oCardW = Math.min(width - 28, 620);
    const oCardH = Math.min(height - 24, isCompact ? 320 : 400);
    this.overCardGfx.clear();
    this.overCardGfx.fillStyle(0x0b121c, 0.95);
    this.overCardGfx.fillRoundedRect(cx - oCardW / 2, cyMid - oCardH / 2, oCardW, oCardH, 20);
    this.overCardGfx.lineStyle(3, 0x38bdf8, 0.95);
    this.overCardGfx.strokeRoundedRect(cx - oCardW / 2, cyMid - oCardH / 2, oCardW, oCardH, 20);

    this.overHeading.setPosition(cx, cyMid - oCardH * 0.34).setFontSize(isCompact ? '26px' : '34px');
    this.overGradeText.setPosition(cx, cyMid - oCardH * 0.18).setFontSize(isCompact ? '18px' : '22px');
    this.overStatsText.setPosition(cx, cyMid + oCardH * 0.04).setFontSize(isCompact ? '15px' : '18px');
    this.overBestText.setPosition(cx, cyMid + oCardH * 0.24).setFontSize(isCompact ? '12px' : '14px');

    const repBtnY = cyMid + oCardH * 0.38;
    this.drawPrimaryButton(this.replayBtnGfx, cx, repBtnY, 240, btnH, 0xfbbf24, 0xfef3c7);
    this.replayBtnText.setPosition(cx, repBtnY).setFontSize(isCompact ? '18px' : '20px');
    this.replayBtnZone.setPosition(cx, repBtnY).setSize(240, Math.max(44, btnH));
  }

  private drawPrimaryButton(
    gfx: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    w: number,
    h: number,
    fill: number,
    highlight: number
  ): void {
    gfx.clear();
    gfx.fillStyle(fill, 1);
    gfx.fillRoundedRect(x - w / 2, y - h / 2, w, h, 12);
    gfx.lineStyle(2.5, highlight, 0.95);
    gfx.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 12);
  }

  public getSnapshot(): GameStateSnapshot {
    const d = this.getCurrentDispatch();
    return {
      screen: this.screenMode,
      score: this.score,
      lives: this.lives,
      streak: this.streak,
      bestStreak: this.bestStreak,
      dispatchIndex: this.dispatchIndex,
      totalDispatches: DISPATCHES.length,
      correctCount: this.correctCount,
      attemptsCount: this.attemptsCount,
      timeRemaining: Math.round(this.timeRemaining * 100) / 100,
      maxTime: this.maxTime,
      lowTimeAlert: this.screenMode === 'playing' && this.timeRemaining <= LOW_TIME_THRESHOLD,
      muted: this.audio?.isMuted() ?? false,
      activeDispatchId: d?.id ?? null,
      player: {
        selectedVerb: d?.baseVerb ?? '',
        lastWiredParticle: this.lastWiredParticle,
        inMishap: this.inMishap
      }
    };
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }
}
