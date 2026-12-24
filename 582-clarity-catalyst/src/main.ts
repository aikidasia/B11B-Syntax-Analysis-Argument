import Phaser from 'phaser';
import { AudioController } from './audio';
import { DRAFTS } from './data/drafts';
import { LabScene } from './game/LabScene';
import { loadProgress, saveProgress } from './storage';
import {
  BlobChoiceRecord,
  DraftLevel,
  GremlinEntity,
  PublicGameState,
  SaveData,
  ScreenState,
} from './types';
import { EditorialUI } from './ui/EditorialUI';

class ClarityCatalystApp {
  private audio = new AudioController();
  private scene!: LabScene;
  private phaserGame!: Phaser.Game;
  private ui!: EditorialUI;
  private saveData: SaveData = {
    schemaVersion: 1,
    highScore: 0,
    highestDraftIndex: 0,
    draftGrades: {},
  };

  private screen: ScreenState = 'title';
  private paused = false;
  private draftIndex = 0;
  private score = 0;
  private clarity = 20;
  private timeRemaining = 75;
  private streak = 0;
  private bestStreak = 0;
  private espressoCharges = 1;
  private espressoActiveRemaining = 0;
  private espressoChargeCounter = 0;
  private swattedGremlins = 0;
  private selectedBlobId: string | null = null;
  private choices: Record<string, BlobChoiceRecord> = {};
  private gremlins: GremlinEntity[] = [];
  private gremlinSpawnTimer = 8;
  private gremlinSeq = 0;
  private lastTickSecond = -1;

  private feedbackText = 'Tap a glowing phrase and pick the sharpest domain-specific diction.';
  private feedbackTone: 'neutral' | 'exact' | 'good' | 'weak' | 'info' = 'neutral';
  private lastGrade = 'A';
  private lastTimeBonus = 0;
  private lastMorphedBlobId: string | null = null;

  public async boot(): Promise<void> {
    const overlayEl = document.getElementById('ui-overlay');
    const gremlinLayerEl = document.getElementById('gremlin-layer');
    const phaserContainer = document.getElementById('phaser-container');
    if (!overlayEl || !gremlinLayerEl || !phaserContainer) {
      throw new Error('Missing root containers in index.html');
    }

    this.saveData = await loadProgress();
    void this.audio.preload();

    this.ui = new EditorialUI(overlayEl, gremlinLayerEl, {
      onStartGame: () => this.startNewRun(),
      onSelectBlob: (blobId) => this.selectBlob(blobId),
      onChooseOption: (blobId, optionId, cx, cy) => this.chooseOption(blobId, optionId, cx, cy),
      onActivateEspresso: () => this.activateEspresso(),
      onPublishNow: () => this.publishDraft(),
      onNextDraft: () => this.advanceDraft(),
      onRetryDraft: () => this.startDraft(this.draftIndex),
      onPlayAgain: () => this.startNewRun(),
      onToggleMute: () => this.toggleMute(),
      onSwatGremlin: (id, cx, cy) => this.swatGremlin(id, cx, cy),
    });

    this.scene = new LabScene({
      onStep: (dt) => this.step(dt),
      onReady: () => {
        this.renderUI();
      },
    });

    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: phaserContainer,
      width: window.innerWidth || 1280,
      height: window.innerHeight || 720,
      backgroundColor: '#070d16',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [this.scene],
    });

    window.addEventListener('keydown', (ev) => this.handleKeyDown(ev));

    // Handle WebGL context loss gracefully
    const canvas = this.phaserGame.canvas;
    canvas?.addEventListener('webglcontextlost', (e) => e.preventDefault());

    this.registerWindowHandle();
    this.renderUI();
  }

  private get currentDraft(): DraftLevel {
    return DRAFTS[Math.min(this.draftIndex, DRAFTS.length - 1)];
  }

  private registerWindowHandle(): void {
    const app = this;
    window.game = {
      get state(): PublicGameState {
        return app.buildPublicState();
      },
      sim(seconds: number): void {
        const total = Math.max(0, Number(seconds) || 0);
        const fixedDt = 1 / 60;
        let remaining = total;
        while (remaining > 0) {
          const dt = Math.min(fixedDt, remaining);
          app.step(dt);
          remaining -= dt;
        }
        app.ui.updateClockAndMeterFast(app.buildPublicState());
        app.ui.syncGremlins(app.gremlins);
      },
      pause(): void {
        app.paused = true;
      },
      resume(): void {
        app.paused = false;
      },
      startDraft(index = 0): void {
        app.startDraft(Math.max(0, Math.min(DRAFTS.length - 1, index)));
      },
      spawnGremlinNow(): void {
        if (app.screen === 'playing') {
          app.spawnGremlin();
          app.ui.syncGremlins(app.gremlins);
        }
      },
    };
  }

  private buildPublicState(): PublicGameState {
    const draft = this.currentDraft;
    const totalBlobs = Object.keys(draft.blobs).length;
    return {
      screen: this.screen,
      score: this.score,
      lives: this.screen === 'gameover' ? 0 : 1,
      draftIndex: this.draftIndex,
      draftTotal: DRAFTS.length,
      draftDomain: draft.domain,
      clarity: Math.round(this.clarity),
      targetClarity: draft.targetClarity,
      timeRemaining: Number(this.timeRemaining.toFixed(2)),
      streak: this.streak,
      bestStreak: this.bestStreak,
      espressoCharges: this.espressoCharges,
      espressoActiveRemaining: Number(this.espressoActiveRemaining.toFixed(2)),
      activeGremlins: this.gremlins.length,
      swattedGremlins: this.swattedGremlins,
      selectedBlobId: this.selectedBlobId,
      replacedCount: Object.keys(this.choices).length,
      totalBlobs,
      muted: this.audio.isMuted(),
      player: {
        clarity: Math.round(this.clarity),
        streak: this.streak,
        espressoCharges: this.espressoCharges,
      },
    };
  }

  private startNewRun(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playSfx('select');
    this.score = 0;
    this.bestStreak = 0;
    this.swattedGremlins = 0;
    this.startDraft(0);
  }

  private startDraft(index: number): void {
    this.audio.unlockAndStartBgm();
    this.draftIndex = index;
    const draft = this.currentDraft;
    this.screen = 'playing';
    this.paused = false;
    this.clarity = draft.startingClarity;
    this.timeRemaining = draft.timeLimitSeconds;
    this.streak = 0;
    this.espressoCharges = Math.max(1, this.espressoCharges);
    this.espressoActiveRemaining = 0;
    this.espressoChargeCounter = 0;
    this.choices = {};
    this.gremlins = [];
    this.gremlinSpawnTimer = Math.max(6, draft.gremlinIntervalSeconds * 0.75);
    this.lastTickSecond = -1;
    this.lastMorphedBlobId = null;

    const blobIds = Object.keys(draft.blobs);
    this.selectedBlobId = blobIds[0] ?? null;
    this.feedbackText = `Draft ${draft.number}: Reach ${draft.targetClarity}% Clarity before 12:00 AM.`;
    this.feedbackTone = 'neutral';

    this.scene?.setLabMood(this.clarity / 100, false);
    this.renderUI();
  }

  private selectBlob(blobId: string): void {
    if (this.screen !== 'playing') return;
    if (!this.currentDraft.blobs[blobId]) return;
    this.audio.unlockAndStartBgm();
    this.audio.playSfx('select', { jitter: 0.06 });
    this.selectedBlobId = blobId;
    this.lastMorphedBlobId = null;
    this.renderUI();
  }

  private chooseOption(
    blobId: string,
    optionId: string,
    clientX?: number,
    clientY?: number
  ): void {
    if (this.screen !== 'playing') return;
    const draft = this.currentDraft;
    const blob = draft.blobs[blobId];
    if (!blob) return;
    const opt = blob.options.find((o) => o.id === optionId);
    if (!opt) return;

    this.audio.unlockAndStartBgm();

    const prev = this.choices[blobId];
    const prevContribution = prev ? prev.clarityContribution : 0;

    // Streak & clarity logic
    let clarityGain = opt.clarityDelta;
    if (opt.quality === 'exact') {
      if (!prev || prev.quality !== 'exact') {
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        this.espressoChargeCounter += 1;
        if (this.espressoChargeCounter >= 3 && this.espressoCharges < 2) {
          this.espressoCharges += 1;
          this.espressoChargeCounter = 0;
        }
      }
      const streakBonus = Math.min(4, Math.max(0, this.streak - 1));
      clarityGain = opt.clarityDelta + (prev?.quality === 'exact' ? 0 : streakBonus);
      this.score += (120 + this.streak * 30) * (prev?.quality === 'exact' ? 0 : 1);
      this.audio.playSfx('exact', { rate: 1 + Math.min(0.18, this.streak * 0.03) });
      this.feedbackText = `+${clarityGain}% Clarity · ${opt.note}`;
      this.feedbackTone = 'exact';
    } else if (opt.quality === 'good') {
      this.streak = 0;
      this.score += prev ? 15 : 50;
      this.audio.playSfx('good');
      this.feedbackText = `+${clarityGain}% Clarity · ${opt.note}`;
      this.feedbackTone = 'good';
    } else {
      this.streak = 0;
      this.audio.playSfx('weak');
      this.scene?.pulseCamera(0.004, 110);
      this.feedbackText = `${clarityGain}% Clarity · ${opt.note}`;
      this.feedbackTone = 'weak';
    }

    // Apply net delta relative to previous selection on this blob
    const netDelta = clarityGain - prevContribution;
    this.clarity = Math.max(0, Math.min(100, this.clarity + netDelta));

    this.choices[blobId] = {
      optionId: opt.id,
      text: opt.text,
      quality: opt.quality,
      clarityContribution: clarityGain,
      morphedAt: performance.now(),
    };
    this.lastMorphedBlobId = blobId;

    // Particle burst in LabScene
    const nx = clientX ? clientX / (window.innerWidth || 1280) : 0.5;
    const ny = clientY ? clientY / (window.innerHeight || 720) : 0.45;
    const burstColor =
      opt.quality === 'exact' ? 0x34f5a8 : opt.quality === 'good' ? 0x38e8ff : 0xff5768;
    this.scene?.emitBurst(nx, ny, burstColor, opt.quality === 'exact' ? 22 : 12);
    this.scene?.setLabMood(this.clarity / 100, this.espressoActiveRemaining > 0);

    // Advance selection to next unrefined or weak blob automatically
    const blobIds = Object.keys(draft.blobs);
    const nextUnfilled = blobIds.find((id) => !this.choices[id]);
    const nextImprovable = blobIds.find(
      (id) => id !== blobId && this.choices[id]?.quality !== 'exact'
    );
    if (nextUnfilled) {
      this.selectedBlobId = nextUnfilled;
    } else if (nextImprovable && this.clarity < draft.targetClarity) {
      this.selectedBlobId = nextImprovable;
    }

    // Auto-publish when all blobs are refined and Clarity meets publication range
    const allFilled = blobIds.every((id) => Boolean(this.choices[id]));
    if (allFilled && this.clarity >= draft.targetClarity) {
      this.publishDraft();
      return;
    }

    this.renderUI();
  }

  private activateEspresso(): void {
    if (this.screen !== 'playing') return;
    if (this.espressoCharges <= 0 || this.espressoActiveRemaining > 0) return;
    this.audio.unlockAndStartBgm();
    this.audio.playSfx('espresso');

    this.espressoCharges -= 1;
    this.espressoActiveRemaining = 8.0;
    this.feedbackText = 'ESPRESSO BOOST! Deadline slowed to 0.35× and exact diction highlighted.';
    this.feedbackTone = 'info';
    this.scene?.emitBurst(0.84, 0.12, 0xffb84d, 24);
    this.scene?.setLabMood(this.clarity / 100, true);
    this.renderUI();
  }

  private publishDraft(): void {
    if (this.screen !== 'playing') return;
    const draft = this.currentDraft;
    if (this.clarity < draft.targetClarity) return;

    this.audio.playSfx('publish');
    this.lastTimeBonus = Math.round(this.timeRemaining * 8);
    this.score += this.lastTimeBonus + 200;

    if (this.clarity >= 95) this.lastGrade = 'S';
    else if (this.clarity >= 88) this.lastGrade = 'A';
    else this.lastGrade = 'B';

    this.gremlins = [];
    this.espressoActiveRemaining = 0;

    // Persist progress
    const prevBest = this.saveData.draftGrades[draft.id];
    const rank = (g: string | undefined) => (g === 'S' ? 3 : g === 'A' ? 2 : g === 'B' ? 1 : 0);
    if (rank(this.lastGrade) > rank(prevBest)) {
      this.saveData.draftGrades[draft.id] = this.lastGrade;
    }
    this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
    this.saveData.highestDraftIndex = Math.max(
      this.saveData.highestDraftIndex,
      Math.min(DRAFTS.length - 1, this.draftIndex + 1)
    );
    void saveProgress(this.saveData);

    this.scene?.emitBurst(0.5, 0.42, 0x34f5a8, 36);
    this.scene?.emitBurst(0.3, 0.5, 0x38e8ff, 22);
    this.scene?.emitBurst(0.7, 0.5, 0xffb84d, 22);

    this.screen = this.draftIndex >= DRAFTS.length - 1 ? 'victory' : 'published';
    this.renderUI();
  }

  private advanceDraft(): void {
    this.audio.playSfx('select');
    const nextIdx = Math.min(DRAFTS.length - 1, this.draftIndex + 1);
    this.startDraft(nextIdx);
  }

  private triggerMissedDeadline(): void {
    if (this.screen !== 'playing') return;
    this.screen = 'gameover';
    this.timeRemaining = 0;
    this.gremlins = [];
    this.espressoActiveRemaining = 0;
    this.audio.playSfx('deadline');
    this.scene?.pulseCamera(0.008, 220);
    this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
    void saveProgress(this.saveData);
    this.renderUI();
  }

  private spawnGremlin(): void {
    if (this.gremlins.length >= 2) return;
    const fromLeft = Math.random() < 0.5;
    const startX = fromLeft ? 0.06 : 0.94;
    const startY = 0.24 + Math.random() * 0.42;
    const targetX = 0.32 + Math.random() * 0.36;
    const targetY = 0.28 + Math.random() * 0.28;

    this.gremlinSeq += 1;
    this.gremlins.push({
      id: `gremlin-${this.gremlinSeq}`,
      x: startX,
      y: startY,
      targetX,
      targetY,
      speed: 0.085 + this.draftIndex * 0.008,
      life: 0,
      maxLife: 8.5,
      facingLeft: !fromLeft,
    });
    this.audio.playSfx('gremlinSpawn');
    this.feedbackText = 'Typo Gremlin spotted! Tap it before it drains Clarity!';
    this.feedbackTone = 'info';
    this.updateFeedbackBannerOnly();
  }

  private swatGremlin(gremlinId: string, clientX: number, clientY: number): void {
    if (this.screen !== 'playing') return;
    const idx = this.gremlins.findIndex((g) => g.id === gremlinId);
    if (idx === -1) return;
    const g = this.gremlins[idx];
    this.gremlins.splice(idx, 1);

    this.swattedGremlins += 1;
    this.score += 75;
    this.espressoChargeCounter += 1;
    if (this.espressoChargeCounter >= 3 && this.espressoCharges < 2) {
      this.espressoCharges += 1;
      this.espressoChargeCounter = 0;
    }

    this.audio.unlockAndStartBgm();
    this.audio.playSfx('gremlinSwat');
    const nx = clientX ? clientX / (window.innerWidth || 1280) : g.x;
    const ny = clientY ? clientY / (window.innerHeight || 720) : g.y;
    this.scene?.emitBurst(nx, ny, 0xff4fd8, 22);
    this.ui.spawnFloatingLabel(g.x, g.y, '+75 SWATTED!', false);
    this.feedbackText = 'Gremlin swatted! +75 pts toward your editorial score.';
    this.feedbackTone = 'exact';
    this.ui.syncGremlins(this.gremlins);
    this.renderUI();
  }

  private step(dt: number): void {
    if (this.screen !== 'playing' || this.paused) return;

    // Espresso timer
    const wasEspresso = this.espressoActiveRemaining > 0;
    if (this.espressoActiveRemaining > 0) {
      this.espressoActiveRemaining = Math.max(0, this.espressoActiveRemaining - dt);
      if (this.espressoActiveRemaining === 0 && wasEspresso) {
        this.scene?.setLabMood(this.clarity / 100, false);
        this.renderUI();
      }
    }

    // Midnight deadline countdown
    const timeScale = this.espressoActiveRemaining > 0 ? 0.35 : 1.0;
    this.timeRemaining = Math.max(0, this.timeRemaining - dt * timeScale);

    // Subtle final 10-second tick
    const wholeSec = Math.ceil(this.timeRemaining);
    if (wholeSec <= 10 && wholeSec > 0 && wholeSec !== this.lastTickSecond) {
      this.lastTickSecond = wholeSec;
      this.audio.playSfx('tick', { volume: 0.45 });
    }

    if (this.timeRemaining <= 0) {
      this.triggerMissedDeadline();
      return;
    }

    // Gremlin spawning & scurrying
    this.gremlinSpawnTimer -= dt;
    if (this.gremlinSpawnTimer <= 0) {
      this.spawnGremlin();
      this.gremlinSpawnTimer = this.currentDraft.gremlinIntervalSeconds;
    }

    let clarityDrained = false;
    for (let i = this.gremlins.length - 1; i >= 0; i--) {
      const g = this.gremlins[i];
      g.life += dt;
      const dx = g.targetX - g.x;
      const dy = g.targetY - g.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 0.015) {
        const stepDist = Math.min(dist, g.speed * dt);
        g.x += (dx / dist) * stepDist;
        g.y += (dy / dist) * stepDist;
        g.facingLeft = dx < 0;
      } else {
        // Gremlin reached draft! Drain clarity and scamper away
        this.clarity = Math.max(0, this.clarity - 6);
        this.streak = 0;
        this.audio.playSfx('gremlinHit');
        this.scene?.pulseCamera(0.006, 140);
        this.scene?.emitBurst(g.x, g.y, 0xff5768, 16);
        this.ui.spawnFloatingLabel(g.x, g.y, '-6% CLARITY!', true);
        this.feedbackText = 'A Typo Gremlin smudged the draft! (-6% Clarity)';
        this.feedbackTone = 'weak';
        this.gremlins.splice(i, 1);
        clarityDrained = true;
      }
    }

    this.ui.syncGremlins(this.gremlins);
    if (clarityDrained) {
      this.scene?.setLabMood(this.clarity / 100, this.espressoActiveRemaining > 0);
      this.renderUI();
    } else {
      this.ui.updateClockAndMeterFast(this.buildPublicState());
    }
  }

  private handleKeyDown(ev: KeyboardEvent): void {
    if (ev.key === 'm' || ev.key === 'M') {
      this.toggleMute();
      return;
    }

    if (this.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) {
      ev.preventDefault();
      this.startNewRun();
      return;
    }

    if (this.screen !== 'playing') return;

    if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ') {
      ev.preventDefault();
      this.activateEspresso();
      return;
    }

    if (ev.key === 'Tab' || ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
      ev.preventDefault();
      const ids = Object.keys(this.currentDraft.blobs);
      if (ids.length === 0) return;
      const idx = this.selectedBlobId ? ids.indexOf(this.selectedBlobId) : 0;
      const dir = ev.key === 'ArrowLeft' || (ev.key === 'Tab' && ev.shiftKey) ? -1 : 1;
      const next = (idx + dir + ids.length) % ids.length;
      this.selectBlob(ids[next]);
      return;
    }

    if (['1', '2', '3', '4'].includes(ev.key) && this.selectedBlobId) {
      const blob = this.currentDraft.blobs[this.selectedBlobId];
      const opt = blob?.options[Number(ev.key) - 1];
      if (opt) {
        this.chooseOption(this.selectedBlobId, opt.id);
      }
    }
  }

  private toggleMute(): void {
    this.audio.unlockAndStartBgm();
    this.audio.toggleMute();
    this.renderUI();
  }

  private updateFeedbackBannerOnly(): void {
    const toast = document.querySelector('.feedback-toast');
    if (toast) {
      toast.textContent = this.feedbackText;
      toast.className = `feedback-toast ${this.feedbackTone}`;
    }
  }

  private renderUI(): void {
    this.ui.render({
      state: this.buildPublicState(),
      draft: this.currentDraft,
      choices: this.choices,
      feedbackText: this.feedbackText,
      feedbackTone: this.feedbackTone,
      saveData: this.saveData,
      lastGrade: this.lastGrade,
      lastTimeBonus: this.lastTimeBonus,
      lastMorphedBlobId: this.lastMorphedBlobId,
    });
    this.ui.syncGremlins(this.gremlins);
  }
}

async function bootstrap(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }
  const app = new ClarityCatalystApp();
  await app.boot();
}

void bootstrap();
