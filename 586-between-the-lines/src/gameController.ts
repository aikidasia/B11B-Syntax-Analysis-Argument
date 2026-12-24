import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { TheaterAudio } from './audio';
import { ACTORS, SCENES } from './data/scenes';
import { StageRenderer } from './stageRenderer';
import type {
  BeatFeedback,
  DialogueBeat,
  ExpressionIndex,
  GameHandle,
  GameSnapshot,
  SaveData,
  SceneData,
  ScreenMode,
} from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  bestScore: 0,
  scenesMastered: 0,
  bestConfidenceAvg: 0,
};

function formatSpokenLine(raw: string): string {
  // Escape HTML first, then convert *word* to <em>word</em>
  const escaped = raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return escaped.replace(/\*([^*]+)\*/g, '<em class="script-emphasis">$1</em>');
}

export class GameController {
  private renderer: StageRenderer;
  private audio: TheaterAudio;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private paused = false;

  // Game state
  private mode: ScreenMode = 'title';
  private sceneIndex = 0;
  private beatIndex = 0;
  private score = 0;
  private confidence = 100;
  private streak = 0;
  private runThroughsLeft = 2;
  private sceneMistakes = 0;
  private sceneConfidenceHistory: number[] = [];
  private saveData: SaveData = { ...DEFAULT_SAVE };

  // Beat selection state
  private selectedMotiveId: string | null = null;
  private selectedDirectionId: string | null = null;
  private lockedMotiveId: string | null = null;
  private lockedDirectionId: string | null = null;
  private beatResolved = false;
  private showHint = false;
  private feedback: BeatFeedback = { kind: 'idle', message: '' };

  // Run-through rhythm mini-beat state
  private rtProgress = 0; // 0..1 across prompter bar
  private rtTargets = [0.22, 0.52, 0.82];
  private rtHitFlags = [false, false, false];
  private rtMissedFlags = [false, false, false];
  private rtFinished = false;
  private rtRecovered = 0;
  private rtFeedbackText = 'Tap “Hit Cue” (or Space) as the baton crosses each mark!';

  // DOM references
  private elTitleOverlay!: HTMLElement;
  private elHudBar!: HTMLElement;
  private elHudAct!: HTMLElement;
  private elHudBeat!: HTMLElement;
  private elHudScore!: HTMLElement;
  private elHudBest!: HTMLElement;
  private elHudConfFill!: HTMLElement;
  private elHudConfText!: HTMLElement;
  private elHudConfStatus!: HTMLElement;
  private elMuteBtn!: HTMLButtonElement;
  private elRunThroughBtn!: HTMLButtonElement;
  private elThoughtBubble!: HTMLElement;
  private elThoughtText!: HTMLElement;
  private elThoughtCue!: HTMLElement;
  private elThoughtStatus!: HTMLElement;
  private elScriptDesk!: HTMLElement;
  private elSceneSetting!: HTMLElement;
  private elPriorContext!: HTMLElement;
  private elSpeakerTag!: HTMLElement;
  private elSpokenLine!: HTMLElement;
  private elHintBanner!: HTMLElement;
  private elMotiveList!: HTMLElement;
  private elDirectionList!: HTMLElement;
  private elActionBar!: HTMLElement;
  private elDeliverBtn!: HTMLButtonElement;
  private elNextBeatBtn!: HTMLButtonElement;
  private elHintBtn!: HTMLButtonElement;
  private elFeedbackBox!: HTMLElement;
  private elModalOverlay!: HTMLElement;
  private elModalCard!: HTMLElement;
  private elRunThroughModal!: HTMLElement;
  private elRtPlayhead!: HTMLElement;
  private elRtMarkers!: HTMLElement;
  private elRtTapBtn!: HTMLButtonElement;
  private elRtStatus!: HTMLElement;
  private elTitleBest!: HTMLElement;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new StageRenderer(canvas);
    this.audio = new TheaterAudio();
    this.bindDom();
    this.bindEvents();
    this.hydrateSave();
    this.syncStageVisuals();
    this.renderUi();
    this.startLoop();
  }

  private bindDom(): void {
    const q = <T extends HTMLElement>(id: string): T => {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing DOM element #${id}`);
      return el as T;
    };

    this.elTitleOverlay = q('title-overlay');
    this.elTitleBest = q('title-best-score');
    this.elHudBar = q('hud-bar');
    this.elHudAct = q('hud-act');
    this.elHudBeat = q('hud-beat');
    this.elHudScore = q('hud-score');
    this.elHudBest = q('hud-best');
    this.elHudConfFill = q('hud-conf-fill');
    this.elHudConfText = q('hud-conf-text');
    this.elHudConfStatus = q('hud-conf-status');
    this.elMuteBtn = q<HTMLButtonElement>('btn-mute');
    this.elRunThroughBtn = q<HTMLButtonElement>('btn-runthrough');

    this.elThoughtBubble = q('thought-bubble');
    this.elThoughtText = q('thought-motive-preview');
    this.elThoughtCue = q('thought-cue-preview');
    this.elThoughtStatus = q('thought-status-badge');

    this.elScriptDesk = q('script-desk');
    this.elSceneSetting = q('scene-setting');
    this.elPriorContext = q('prior-context');
    this.elSpeakerTag = q('speaker-tag');
    this.elSpokenLine = q('spoken-line');
    this.elHintBanner = q('clue-hint-banner');
    this.elMotiveList = q('motive-options');
    this.elDirectionList = q('direction-options');
    this.elActionBar = q('action-bar');
    this.elDeliverBtn = q<HTMLButtonElement>('btn-deliver');
    this.elNextBeatBtn = q<HTMLButtonElement>('btn-next-beat');
    this.elHintBtn = q<HTMLButtonElement>('btn-hint');
    this.elFeedbackBox = q('feedback-box');

    this.elModalOverlay = q('modal-overlay');
    this.elModalCard = q('modal-card');

    this.elRunThroughModal = q('runthrough-modal');
    this.elRtPlayhead = q('rt-playhead');
    this.elRtMarkers = q('rt-markers');
    this.elRtTapBtn = q<HTMLButtonElement>('btn-rt-tap');
    this.elRtStatus = q('rt-status');
  }

  private async hydrateSave(): Promise<void> {
    try {
      const loaded = await loadState<SaveData>('between_the_lines_save', DEFAULT_SAVE);
      if (loaded && typeof loaded === 'object') {
        this.saveData = {
          schemaVersion: 1,
          bestScore: Number.isFinite(loaded.bestScore) ? loaded.bestScore : 0,
          scenesMastered: Number.isFinite(loaded.scenesMastered) ? loaded.scenesMastered : 0,
          bestConfidenceAvg: Number.isFinite(loaded.bestConfidenceAvg) ? loaded.bestConfidenceAvg : 0,
        };
      }
    } catch {
      this.saveData = { ...DEFAULT_SAVE };
    }
    this.updateBestDisplays();
  }

  private persistSave(): void {
    this.saveData.bestScore = Math.max(this.saveData.bestScore, this.score);
    this.updateBestDisplays();
    void saveState('between_the_lines_save', this.saveData);
  }

  private updateBestDisplays(): void {
    this.elHudBest.textContent = String(this.saveData.bestScore);
    if (this.saveData.bestScore > 0) {
      this.elTitleBest.textContent = `Director’s Record: ${this.saveData.bestScore} pts`;
      this.elTitleBest.classList.remove('hidden');
    } else {
      this.elTitleBest.classList.add('hidden');
    }
  }

  private bindEvents(): void {
    const startBtn = document.getElementById('btn-start');
    startBtn?.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      this.startNewRehearsal();
    });

    this.elMuteBtn.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      const muted = this.audio.toggleMute();
      this.elMuteBtn.textContent = muted ? 'Muted' : 'Audio On';
      this.elMuteBtn.setAttribute('aria-pressed', String(muted));
    });

    this.elDeliverBtn.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      this.evaluateBeat();
    });

    this.elNextBeatBtn.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      this.advanceBeat();
    });

    this.elHintBtn.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      this.showHint = !this.showHint;
      this.audio.playPencil();
      this.renderUi();
    });

    this.elRunThroughBtn.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      this.startRunThrough();
    });

    this.elRtTapBtn.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      this.handleRunThroughTap();
    });

    // Drop zone support on the thought bubble for drag-and-match play
    this.elThoughtBubble.addEventListener('dragover', (e) => {
      e.preventDefault();
      this.elThoughtBubble.classList.add('drag-over');
    });
    this.elThoughtBubble.addEventListener('dragleave', () => {
      this.elThoughtBubble.classList.remove('drag-over');
    });
    this.elThoughtBubble.addEventListener('drop', (e) => {
      e.preventDefault();
      this.elThoughtBubble.classList.remove('drag-over');
      const kind = e.dataTransfer?.getData('text/kind');
      const id = e.dataTransfer?.getData('text/id');
      if (kind === 'motive' && id) {
        this.selectMotive(id);
      } else if (kind === 'direction' && id) {
        this.selectDirection(id);
      }
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('resize', this.handleResize);
  }

  private handleResize = (): void => {
    this.renderer.resize();
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'm' || e.key === 'M') {
      const muted = this.audio.toggleMute();
      this.elMuteBtn.textContent = muted ? 'Muted' : 'Audio On';
      return;
    }

    if (this.mode === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      void this.audio.unlockAndStart();
      this.startNewRehearsal();
      return;
    }

    if (this.mode === 'runthrough') {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        this.handleRunThroughTap();
      }
      return;
    }

    if (this.mode !== 'playing') return;

    const beat = this.currentBeat();
    if (!this.beatResolved) {
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const idx = Number(e.key) - 1;
        if (beat.motives[idx]) this.selectMotive(beat.motives[idx].id);
      } else if (e.key === 'q' || e.key === 'Q') {
        if (beat.stageDirections[0]) this.selectDirection(beat.stageDirections[0].id);
      } else if (e.key === 'w' || e.key === 'W') {
        if (beat.stageDirections[1]) this.selectDirection(beat.stageDirections[1].id);
      } else if (e.key === 'e' || e.key === 'E') {
        if (beat.stageDirections[2]) this.selectDirection(beat.stageDirections[2].id);
      } else if (e.key === 'r' || e.key === 'R') {
        if (this.canRunThrough()) this.startRunThrough();
      } else if (e.key === 'Enter') {
        if (this.selectedMotiveId && this.selectedDirectionId) {
          e.preventDefault();
          this.evaluateBeat();
        }
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.advanceBeat();
    }
  };

  private currentScene(): SceneData {
    return SCENES[this.sceneIndex] ?? SCENES[0];
  }

  private currentBeat(): DialogueBeat {
    const scene = this.currentScene();
    return scene.beats[this.beatIndex] ?? scene.beats[0];
  }

  private canRunThrough(): boolean {
    return this.mode === 'playing' && !this.beatResolved && this.confidence < 100 && this.runThroughsLeft > 0;
  }

  public startNewRehearsal(): void {
    this.sceneIndex = 0;
    this.beatIndex = 0;
    this.score = 0;
    this.confidence = 100;
    this.streak = 0;
    this.sceneConfidenceHistory = [];
    this.startScene(0);
    this.audio.playPageTurn();
  }

  private startScene(index: number): void {
    this.sceneIndex = index;
    this.beatIndex = 0;
    this.confidence = 100;
    this.runThroughsLeft = 2;
    this.sceneMistakes = 0;
    this.mode = 'playing';
    this.resetBeatSelections();
    this.syncStageVisuals(0, 0);
    this.renderUi();
  }

  private resetBeatSelections(): void {
    this.selectedMotiveId = null;
    this.selectedDirectionId = null;
    this.lockedMotiveId = null;
    this.lockedDirectionId = null;
    this.beatResolved = false;
    this.showHint = false;
    this.feedback = { kind: 'idle', message: '' };
  }

  private selectMotive(id: string): void {
    if (this.mode !== 'playing' || this.beatResolved || this.lockedMotiveId) return;
    void this.audio.unlockAndStart();
    this.selectedMotiveId = id;
    this.audio.playPencil();
    this.renderUi();
  }

  private selectDirection(id: string): void {
    if (this.mode !== 'playing' || this.beatResolved || this.lockedDirectionId) return;
    void this.audio.unlockAndStart();
    this.selectedDirectionId = id;
    this.audio.playPencil();
    this.renderUi();
  }

  private evaluateBeat(): void {
    if (this.mode !== 'playing' || this.beatResolved) return;
    const beat = this.currentBeat();
    const motiveId = this.lockedMotiveId ?? this.selectedMotiveId;
    const dirId = this.lockedDirectionId ?? this.selectedDirectionId;
    if (!motiveId || !dirId) return;

    const chosenMotive = beat.motives.find((m) => m.id === motiveId);
    const chosenDir = beat.stageDirections.find((d) => d.id === dirId);
    const motiveRight = Boolean(chosenMotive?.isCorrect);
    const dirRight = Boolean(chosenDir?.isCorrect);

    if (motiveRight && dirRight) {
      // Full subtext mastery!
      this.beatResolved = true;
      this.lockedMotiveId = motiveId;
      this.lockedDirectionId = dirId;
      this.streak += 1;
      const basePoints = 150;
      const streakBonus = Math.min(this.streak - 1, 5) * 30;
      const hintPenalty = this.showHint ? 25 : 0;
      this.score += Math.max(75, basePoints + streakBonus - hintPenalty);
      this.confidence = Math.min(100, this.confidence + 5);

      this.feedback = {
        kind: 'correct',
        message: `${ACTORS[beat.speaker].name}: ${beat.actorDelivery}`,
        insight: beat.directorInsight,
      };

      this.audio.playUnlock();
      const scene = this.currentScene();
      const isLeft = beat.speaker === scene.leftActor;
      this.renderer.visual.thoughtGlow = 1;
      this.renderer.burstGoldSparkles(isLeft, 28);
      this.syncStageVisuals(isLeft ? 1 : 0, isLeft ? 0 : 1);
      this.persistSave();
      this.renderUi();
      return;
    }

    // Partial or full mistake
    this.streak = 0;
    this.sceneMistakes += 1;
    const scene = this.currentScene();
    const isLeft = beat.speaker === scene.leftActor;

    if (motiveRight || dirRight) {
      // Lock the correct half so the director can refine the other half!
      if (motiveRight) {
        this.lockedMotiveId = motiveId;
        this.selectedDirectionId = null;
      }
      if (dirRight) {
        this.lockedDirectionId = dirId;
        this.selectedMotiveId = null;
      }
      this.confidence = Math.max(0, this.confidence - 15);
      this.feedback = {
        kind: 'partial',
        message: motiveRight
          ? `True subtext locked! Now match the physical stage direction to fit that motive.`
          : `Stage direction locked! Now uncover the unspoken motive behind that delivery.`,
        insight: `${ACTORS[beat.speaker].name}: ${beat.confusedReaction}`,
      };
    } else {
      this.selectedMotiveId = null;
      this.selectedDirectionId = null;
      this.confidence = Math.max(0, this.confidence - 25);
      this.showHint = true;
      this.feedback = {
        kind: 'wrong',
        message: `${ACTORS[beat.speaker].name}: ${beat.confusedReaction}`,
        insight: `Rehearsal Note: ${beat.clueHint}`,
      };
    }

    this.audio.playConfused();
    this.renderer.triggerConfusionShake();
    this.syncStageVisuals(isLeft ? 2 : 0, isLeft ? 0 : 2);

    if (this.confidence <= 0) {
      this.mode = 'gameover';
      this.persistSave();
    }

    this.renderUi();
  }

  private advanceBeat(): void {
    const scene = this.currentScene();
    this.audio.playPageTurn();

    if (this.beatIndex + 1 < scene.beats.length) {
      this.beatIndex += 1;
      this.resetBeatSelections();
      this.renderer.visual.thoughtGlow = 0;
      this.syncStageVisuals(0, 0);
      this.renderUi();
    } else {
      // Scene Mastered!
      this.sceneConfidenceHistory.push(this.confidence);
      const avgConf = Math.round(
        this.sceneConfidenceHistory.reduce((a, b) => a + b, 0) / this.sceneConfidenceHistory.length
      );
      this.saveData.scenesMastered = Math.max(this.saveData.scenesMastered, this.sceneIndex + 1);
      this.saveData.bestConfidenceAvg = Math.max(this.saveData.bestConfidenceAvg, avgConf);
      this.score += this.confidence * 2;
      this.persistSave();

      this.mode = this.sceneIndex + 1 < SCENES.length ? 'scene_mastery' : 'victory';
      this.renderer.visual.applauseMode = true;
      this.renderer.visual.thoughtGlow = 1;
      this.syncStageVisuals(3, 3);
      this.renderer.burstApplauseConfetti();
      this.audio.playApplause();
      this.renderUi();
    }
  }

  // --- Line Run-Through Confidence Recovery Mechanic ---
  private startRunThrough(): void {
    if (!this.canRunThrough()) return;
    this.runThroughsLeft -= 1;
    this.mode = 'runthrough';
    this.rtProgress = 0;
    this.rtHitFlags = [false, false, false];
    this.rtMissedFlags = [false, false, false];
    this.rtFinished = false;
    this.rtRecovered = 0;
    this.rtFeedbackText = 'Tap “Hit Cue” (or Space) as the baton crosses each mark!';
    this.audio.playPageTurn();
    this.renderUi();
  }

  private handleRunThroughTap(): void {
    if (this.mode !== 'runthrough' || this.rtFinished) return;

    let bestIdx = -1;
    let bestDist = 999;
    for (let i = 0; i < this.rtTargets.length; i++) {
      if (this.rtHitFlags[i] || this.rtMissedFlags[i]) continue;
      const dist = Math.abs(this.rtProgress - this.rtTargets[i]);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }

    if (bestIdx >= 0 && bestDist <= 0.11) {
      this.rtHitFlags[bestIdx] = true;
      this.rtRecovered += 10;
      this.confidence = Math.min(100, this.confidence + 10);
      this.audio.playRunThroughBeat(bestIdx);
      const word = this.currentBeat().runThroughWords[bestIdx];
      this.rtFeedbackText = `Crisp cue on “${word}”! (+10% Confidence)`;
      this.updateRunThroughDom();
    } else {
      this.audio.playPencil();
      this.rtFeedbackText = 'Slightly off-beat—wait for the golden baton to reach the mark!';
      this.updateRunThroughDom();
    }
  }

  private stepRunThrough(dt: number): void {
    if (this.mode !== 'runthrough' || this.rtFinished) return;
    this.rtProgress += dt * 0.28; // ~3.5s sweep across 3 cadence beats

    for (let i = 0; i < this.rtTargets.length; i++) {
      if (!this.rtHitFlags[i] && !this.rtMissedFlags[i] && this.rtProgress > this.rtTargets[i] + 0.11) {
        this.rtMissedFlags[i] = true;
      }
    }

    if (this.rtProgress >= 1) {
      this.rtProgress = 1;
      this.rtFinished = true;
      const hits = this.rtHitFlags.filter(Boolean).length;
      if (hits > 0) {
        this.audio.playUnlock();
      }
      this.mode = 'playing';
      this.feedback = {
        kind: hits > 0 ? 'correct' : 'partial',
        message:
          hits > 0
            ? `Line Run-Through complete! Cast rhythm restored (+${this.rtRecovered}% Confidence).`
            : 'Run-Through finished—take a breath and check the script cues.',
      };
      this.syncStageVisuals(0, 0);
      this.renderUi();
      return;
    }

    this.updateRunThroughDom();
  }

  private updateRunThroughDom(): void {
    this.elRtPlayhead.style.left = `${(this.rtProgress * 100).toFixed(1)}%`;
    this.elRtStatus.textContent = this.rtFeedbackText;
    const markers = this.elRtMarkers.querySelectorAll<HTMLElement>('.rt-marker');
    markers.forEach((m, idx) => {
      m.classList.toggle('hit', this.rtHitFlags[idx]);
      m.classList.toggle('missed', this.rtMissedFlags[idx]);
    });
    this.updateConfidenceHud();
  }

  private syncStageVisuals(leftExpr?: ExpressionIndex, rightExpr?: ExpressionIndex): void {
    const scene = this.currentScene();
    const beat = this.currentBeat();
    this.renderer.visual.leftActor = scene.leftActor;
    this.renderer.visual.rightActor = scene.rightActor;
    this.renderer.visual.activeSpeaker = beat.speaker;
    this.renderer.visual.spotlightTint = scene.spotlightTint;
    this.renderer.visual.showCast = this.mode !== 'title';
    this.renderer.visual.applauseMode = this.mode === 'scene_mastery' || this.mode === 'victory';

    if (leftExpr !== undefined) this.renderer.visual.leftExpr = leftExpr;
    if (rightExpr !== undefined) this.renderer.visual.rightExpr = rightExpr;
  }

  private updateConfidenceHud(): void {
    this.elHudConfFill.style.width = `${this.confidence}%`;
    this.elHudConfText.textContent = `${this.confidence}%`;
    let status = 'Ensemble Ready';
    let tone = 'high';
    if (this.confidence <= 35) {
      status = 'Off-Book Crisis';
      tone = 'low';
    } else if (this.confidence <= 65) {
      status = 'Shaky Cue';
      tone = 'mid';
    } else if (this.confidence < 90) {
      status = 'Finding Rhythm';
      tone = 'good';
    }
    this.elHudConfStatus.textContent = status;
    this.elHudConfFill.dataset.tone = tone;
  }

  private renderUi(): void {
    const scene = this.currentScene();
    const beat = this.currentBeat();

    // Title overlay visibility
    this.elTitleOverlay.classList.toggle('hidden', this.mode !== 'title');
    this.elHudBar.classList.toggle('hidden', this.mode === 'title');
    this.elThoughtBubble.classList.toggle(
      'hidden',
      this.mode !== 'playing' && this.mode !== 'runthrough'
    );
    this.elScriptDesk.classList.toggle('hidden', this.mode !== 'playing');
    this.elRunThroughModal.classList.toggle('hidden', this.mode !== 'runthrough');

    const showModal =
      this.mode === 'scene_mastery' || this.mode === 'victory' || this.mode === 'gameover';
    this.elModalOverlay.classList.toggle('hidden', !showModal);

    // HUD updates
    this.elHudAct.textContent = `${scene.actLabel}: ${scene.title}`;
    this.elHudBeat.textContent = `Beat ${beat.beatNumber}/${scene.beats.length}`;
    this.elHudScore.textContent = String(this.score);
    this.elHudBest.textContent = String(Math.max(this.saveData.bestScore, this.score));
    this.updateConfidenceHud();

    this.elRunThroughBtn.disabled = !this.canRunThrough();
    this.elRunThroughBtn.textContent = `Run-Through (${this.runThroughsLeft})`;

    if (this.mode === 'runthrough') {
      this.elRtMarkers.innerHTML = beat.runThroughWords
        .map(
          (word, i) => `
          <div class="rt-marker" style="left:${this.rtTargets[i] * 100}%">
            <span class="rt-dot"></span>
            <span class="rt-word">${word}</span>
          </div>`
        )
        .join('');
      this.updateRunThroughDom();
    }

    if (this.mode === 'playing') {
      // Thought bubble positioning & preview
      const isLeft = beat.speaker === scene.leftActor;
      this.elThoughtBubble.classList.toggle('align-left', isLeft);
      this.elThoughtBubble.classList.toggle('align-right', !isLeft);
      this.elThoughtBubble.classList.toggle('illuminated', this.beatResolved);

      const activeMotiveId = this.lockedMotiveId ?? this.selectedMotiveId;
      const activeDirId = this.lockedDirectionId ?? this.selectedDirectionId;
      const activeMotive = beat.motives.find((m) => m.id === activeMotiveId);
      const activeDir = beat.stageDirections.find((d) => d.id === activeDirId);

      this.elThoughtStatus.textContent = this.beatResolved
        ? 'SUBTEXT ILLUMINATED'
        : `${ACTORS[beat.speaker].name.toUpperCase()}’S UNSPOKEN THOUGHT`;

      this.elThoughtText.textContent = activeMotive
        ? `“${activeMotive.text}”`
        : 'Select or drag the character’s hidden motive below…';
      this.elThoughtText.classList.toggle('placeholder', !activeMotive);

      this.elThoughtCue.textContent = activeDir
        ? activeDir.text
        : '[ stage direction cue ]';
      this.elThoughtCue.classList.toggle('placeholder', !activeDir);

      // Script page header & dialogue
      this.elSceneSetting.textContent = `${scene.actLabel} · ${scene.setting}`;
      this.elPriorContext.textContent = beat.priorContext;
      this.elSpeakerTag.textContent = ACTORS[beat.speaker].name.toUpperCase();
      this.elSpokenLine.innerHTML = formatSpokenLine(beat.spokenLine);

      // Clue hint
      this.elHintBanner.textContent = `Director’s Clue: ${beat.clueHint}`;
      this.elHintBanner.classList.toggle('hidden', !this.showHint);
      this.elHintBtn.classList.toggle('hidden', this.beatResolved);

      // Motive cards
      this.elMotiveList.innerHTML = '';
      beat.motives.forEach((m, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-card motive-card';
        btn.draggable = !this.beatResolved && !this.lockedMotiveId;
        const isLocked = this.lockedMotiveId === m.id;
        const isSelected = activeMotiveId === m.id;
        if (isLocked) btn.classList.add('locked');
        else if (isSelected) btn.classList.add('selected');
        if (this.beatResolved && !m.isCorrect) btn.classList.add('dimmed');

        btn.innerHTML = `<span class="key-badge">${idx + 1}</span><span class="choice-copy">${m.text}</span>`;
        btn.disabled = this.beatResolved || Boolean(this.lockedMotiveId);
        btn.addEventListener('click', () => this.selectMotive(m.id));
        btn.addEventListener('dragstart', (e) => {
          e.dataTransfer?.setData('text/kind', 'motive');
          e.dataTransfer?.setData('text/id', m.id);
        });
        this.elMotiveList.appendChild(btn);
      });

      // Stage direction cards
      const dirKeys = ['Q', 'W', 'E'];
      this.elDirectionList.innerHTML = '';
      beat.stageDirections.forEach((d, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-card direction-card';
        btn.draggable = !this.beatResolved && !this.lockedDirectionId;
        const isLocked = this.lockedDirectionId === d.id;
        const isSelected = activeDirId === d.id;
        if (isLocked) btn.classList.add('locked');
        else if (isSelected) btn.classList.add('selected');
        if (this.beatResolved && !d.isCorrect) btn.classList.add('dimmed');

        btn.innerHTML = `<span class="key-badge">${dirKeys[idx]}</span><span class="choice-copy italic-cue">${d.text}</span>`;
        btn.disabled = this.beatResolved || Boolean(this.lockedDirectionId);
        btn.addEventListener('click', () => this.selectDirection(d.id));
        btn.addEventListener('dragstart', (e) => {
          e.dataTransfer?.setData('text/kind', 'direction');
          e.dataTransfer?.setData('text/id', d.id);
        });
        this.elDirectionList.appendChild(btn);
      });

      // Action buttons
      this.elDeliverBtn.classList.toggle('hidden', this.beatResolved);
      this.elDeliverBtn.disabled = !(activeMotiveId && activeDirId);
      this.elNextBeatBtn.classList.toggle('hidden', !this.beatResolved);
      this.elNextBeatBtn.textContent =
        this.beatIndex + 1 < scene.beats.length ? 'Next Beat →' : 'Take Curtain Bow →';

      // Feedback banner
      if (this.feedback.kind === 'idle') {
        this.elFeedbackBox.classList.add('hidden');
      } else {
        this.elFeedbackBox.classList.remove('hidden');
        this.elFeedbackBox.dataset.kind = this.feedback.kind;
        this.elFeedbackBox.innerHTML = `
          <div class="fb-main">${this.feedback.message}</div>
          ${this.feedback.insight ? `<div class="fb-sub">${this.feedback.insight}</div>` : ''}
        `;
      }
      this.elActionBar.classList.remove('hidden');
    }

    if (showModal) {
      this.renderModal();
    }
  }

  private renderModal(): void {
    const scene = this.currentScene();
    if (this.mode === 'scene_mastery') {
      const grade =
        this.confidence >= 90
          ? 'Standing Ovation'
          : this.confidence >= 70
            ? 'Opening Night Ready'
            : 'Solid Blocking';
      this.elModalCard.innerHTML = `
        <div class="modal-eyebrow">STAGE CREW APPLAUSE · ${scene.actLabel} MASTERED</div>
        <h2 class="modal-title">${scene.title}</h2>
        <p class="modal-subtitle">“Bravo! Every unspoken beat landed right in the spotlight.”</p>
        <div class="modal-stats">
          <div class="stat-pill"><span>Rating</span><strong>${grade}</strong></div>
          <div class="stat-pill"><span>Confidence</span><strong>${this.confidence}%</strong></div>
          <div class="stat-pill"><span>Score</span><strong>${this.score}</strong></div>
        </div>
        <p class="modal-note">Director’s Summary: ${
          this.sceneMistakes === 0
            ? 'Flawless table read—your cast trusted every cue without hesitation.'
            : `Recovered smoothly from ${this.sceneMistakes} rehearsal slip${this.sceneMistakes > 1 ? 's' : ''} to lock in the emotional truth.`
        }</p>
        <button id="btn-modal-primary" class="primary-btn" type="button">Proceed to ${SCENES[this.sceneIndex + 1].actLabel} →</button>
      `;
      document.getElementById('btn-modal-primary')?.addEventListener('click', () => {
        void this.audio.unlockAndStart();
        this.renderer.visual.applauseMode = false;
        this.renderer.visual.thoughtGlow = 0;
        this.startScene(this.sceneIndex + 1);
        this.audio.playPageTurn();
      });
    } else if (this.mode === 'victory') {
      const avgConf = Math.round(
        this.sceneConfidenceHistory.reduce((a, b) => a + b, 0) /
          Math.max(1, this.sceneConfidenceHistory.length)
      );
      this.elModalCard.innerHTML = `
        <div class="modal-eyebrow">GRAND CURTAIN CALL · ALL ACTS MASTERED</div>
        <h2 class="modal-title">Opening Night Triumph</h2>
        <p class="modal-subtitle">The backstage crew erupts in applause—every hidden motive, pause, and glance sang on stage.</p>
        <div class="modal-stats">
          <div class="stat-pill"><span>Final Score</span><strong>${this.score}</strong></div>
          <div class="stat-pill"><span>Avg Confidence</span><strong>${avgConf}%</strong></div>
          <div class="stat-pill"><span>Best Record</span><strong>${this.saveData.bestScore}</strong></div>
        </div>
        <button id="btn-modal-primary" class="primary-btn" type="button">Direct Another Rehearsal</button>
      `;
      document.getElementById('btn-modal-primary')?.addEventListener('click', () => {
        void this.audio.unlockAndStart();
        this.renderer.visual.applauseMode = false;
        this.renderer.visual.thoughtGlow = 0;
        this.startNewRehearsal();
      });
    } else if (this.mode === 'gameover') {
      this.elModalCard.innerHTML = `
        <div class="modal-eyebrow">REHEARSAL HALTED · CONFIDENCE DEPLETED</div>
        <h2 class="modal-title">Take Five, Cast!</h2>
        <p class="modal-subtitle">The actors lost the thread of ${scene.title}. Reset the blocking and listen closely to the pauses and emphasis.</p>
        <div class="modal-stats">
          <div class="stat-pill"><span>Act</span><strong>${scene.actLabel}</strong></div>
          <div class="stat-pill"><span>Score</span><strong>${this.score}</strong></div>
        </div>
        <div class="modal-actions-row">
          <button id="btn-modal-retry" class="primary-btn" type="button">Re-Rehearse ${scene.actLabel}</button>
          <button id="btn-modal-restart" class="secondary-btn" type="button">Start from Act I</button>
        </div>
      `;
      document.getElementById('btn-modal-retry')?.addEventListener('click', () => {
        void this.audio.unlockAndStart();
        this.startScene(this.sceneIndex);
        this.audio.playPageTurn();
      });
      document.getElementById('btn-modal-restart')?.addEventListener('click', () => {
        void this.audio.unlockAndStart();
        this.startNewRehearsal();
      });
    }
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - this.lastTimestamp) / 1000, 0.1);
      this.lastTimestamp = now;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.renderer.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stepSimulation(dt: number): void {
    this.renderer.step(dt);
    if (this.mode === 'runthrough') {
      this.stepRunThrough(dt);
    }
  }

  public getHandle(): GameHandle {
    return {
      state: this.buildSnapshot(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds / 0.016));
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(0.016);
        }
        this.renderer.render();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
        this.lastTimestamp = performance.now();
      },
    };
  }

  public buildSnapshot(): GameSnapshot {
    const screen: 'title' | 'playing' | 'gameover' =
      this.mode === 'title'
        ? 'title'
        : this.mode === 'gameover' || this.mode === 'victory'
          ? 'gameover'
          : 'playing';

    return {
      screen,
      mode: this.mode,
      score: this.score,
      bestScore: this.saveData.bestScore,
      lives: Math.ceil(this.confidence / 25),
      confidence: this.confidence,
      streak: this.streak,
      sceneIndex: this.sceneIndex,
      beatIndex: this.beatIndex,
      runThroughsLeft: this.runThroughsLeft,
      muted: this.audio.isMuted(),
      player: {
        activeSpeaker: this.currentBeat().speaker,
        selectedMotiveId: this.lockedMotiveId ?? this.selectedMotiveId,
        selectedDirectionId: this.lockedDirectionId ?? this.selectedDirectionId,
      },
    };
  }

  public dispose(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('resize', this.handleResize);
    this.audio.dispose();
  }
}
