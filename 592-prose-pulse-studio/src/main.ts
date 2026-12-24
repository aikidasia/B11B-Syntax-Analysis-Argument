import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { SoundstageAudio } from './audio';
import { OscilloscopeRenderer } from './oscilloscope';
import { ALL_TOOLS, SCENES, TOOL_BY_MARK, formatSegmentText, getUnlockedTools } from './scenes';
import type { GameStateSnapshot, MatchAnalysis, PunctuationMark, ScreenMode, WaveformData } from './types';
import { analyzeMatch, synthesizeWaveform } from './waveform';

interface SavedProgress {
  bestScore: number;
}

const SAVE_KEY = 'prose_pulse_studio_v1';

class ProsePulseGame {
  private audio = new SoundstageAudio();
  private renderer: OscilloscopeRenderer;

  private screen: ScreenMode = 'title';
  private paused = false;
  private roundIndex = 0; // 0..SCENES.length-1
  private score = 0;
  private bestScore = 0;
  private editsInScene = 0;
  private lockedSceneAwarded = false;

  private marks: PunctuationMark[] = [];
  private selectedSlot = 0;

  private targetWave: WaveformData;
  private playerWave: WaveformData;
  private match: MatchAnalysis;

  // Audition playhead state
  private auditioning = false;
  private playhead = -1;
  private auditionDuration = 3.2;
  private lastAuditionSeg = -1;
  private lastAuditionSlot = -1;

  // Timing & gamepad edge tracking
  private lastTs = 0;
  private rafId = 0;
  private prevGamepadButtons: boolean[] = [];

  // DOM elements
  private canvas: HTMLCanvasElement;
  private hudTop: HTMLElement;
  private scopeOverlay: HTMLElement;
  private consoleBottom: HTMLElement;
  private genrePill: HTMLElement;
  private sceneCounter: HTMLElement;
  private sceneName: HTMLElement;
  private matchValue: HTMLElement;
  private matchBarFill: HTMLElement;
  private scoreNum: HTMLElement;
  private btnAudition: HTMLButtonElement;
  private btnMute: HTMLButtonElement;
  private swatchPlayer: HTMLElement;
  private legendPlayerText: HTMLElement;
  private directorText: HTMLElement;
  private btnNextScene: HTMLButtonElement;
  private proseStrip: HTMLElement;
  private toolRack: HTMLElement;
  private toolHint: HTMLElement;

  private modalTitle: HTMLElement;
  private btnStart: HTMLButtonElement;
  private modalClear: HTMLElement;
  private clearKicker: HTMLElement;
  private clearTitle: HTMLElement;
  private clearSummary: HTMLElement;
  private unlockBanner: HTMLElement;
  private unlockIcon: HTMLElement;
  private unlockTitle: HTMLElement;
  private unlockDesc: HTMLElement;
  private clearBonus: HTMLElement;
  private clearTotal: HTMLElement;
  private btnContinue: HTMLButtonElement;
  private modalFinale: HTMLElement;
  private finaleScore: HTMLElement;
  private finaleBest: HTMLElement;
  private btnReplay: HTMLButtonElement;

  constructor() {
    this.canvas = this.el<HTMLCanvasElement>('game-canvas');
    this.hudTop = this.el('hud-top');
    this.scopeOverlay = this.el('scope-overlay');
    this.consoleBottom = this.el('console-bottom');
    this.genrePill = this.el('genre-pill');
    this.sceneCounter = this.el('scene-counter');
    this.sceneName = this.el('scene-name');
    this.matchValue = this.el('match-value');
    this.matchBarFill = this.el('match-bar-fill');
    this.scoreNum = this.el('score-num');
    this.btnAudition = this.el<HTMLButtonElement>('btn-audition');
    this.btnMute = this.el<HTMLButtonElement>('btn-mute');
    this.swatchPlayer = this.el('swatch-player');
    this.legendPlayerText = this.el('legend-player-text');
    this.directorText = this.el('director-text');
    this.btnNextScene = this.el<HTMLButtonElement>('btn-next-scene');
    this.proseStrip = this.el('prose-strip');
    this.toolRack = this.el('tool-rack');
    this.toolHint = this.el('tool-hint');

    this.modalTitle = this.el('modal-title');
    this.btnStart = this.el<HTMLButtonElement>('btn-start');
    this.modalClear = this.el('modal-clear');
    this.clearKicker = this.el('clear-kicker');
    this.clearTitle = this.el('clear-title');
    this.clearSummary = this.el('clear-summary');
    this.unlockBanner = this.el('unlock-banner');
    this.unlockIcon = this.el('unlock-icon');
    this.unlockTitle = this.el('unlock-title');
    this.unlockDesc = this.el('unlock-desc');
    this.clearBonus = this.el('clear-bonus');
    this.clearTotal = this.el('clear-total');
    this.btnContinue = this.el<HTMLButtonElement>('btn-continue');
    this.modalFinale = this.el('modal-finale');
    this.finaleScore = this.el('finale-score');
    this.finaleBest = this.el('finale-best');
    this.btnReplay = this.el<HTMLButtonElement>('btn-replay');

    this.renderer = new OscilloscopeRenderer(this.canvas);

    const firstScene = SCENES[0];
    this.marks = [...firstScene.initialMarks];
    this.targetWave = synthesizeWaveform(firstScene.segments, firstScene.targetMarks);
    this.playerWave = synthesizeWaveform(firstScene.segments, this.marks);
    this.match = analyzeMatch(this.playerWave, this.targetWave, this.marks, firstScene.targetMarks);

    this.bindEvents();
    this.handleResize();
    this.updateMuteButton();
    this.registerWindowHandle();

    void this.audio.preload();
    void loadState<SavedProgress>(SAVE_KEY, { bestScore: 0 }).then((saved) => {
      if (saved && typeof saved.bestScore === 'number') {
        this.bestScore = Math.max(this.bestScore, saved.bestScore);
      }
    });

    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => this.handleResize());
    }

    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private el<T extends HTMLElement = HTMLElement>(id: string): T {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing DOM element #${id}`);
    return node as T;
  }

  private get currentScene() {
    return SCENES[this.roundIndex];
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.handleResize());

    this.btnStart.addEventListener('click', () => {
      this.startNewSession();
    });

    this.modalTitle.addEventListener('click', (e) => {
      if (e.target === this.modalTitle) {
        this.startNewSession();
      }
    });

    this.btnAudition.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.startAudition();
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteButton();
    });

    this.btnNextScene.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playUiClick(1040);
      this.openClearModal();
    });

    this.btnContinue.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playUiClick(1040);
      this.advanceToNextScene();
    });

    this.btnReplay.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playUiClick(1040);
      this.startNewSession();
    });

    // Clickable beat markers directly on the oscilloscope canvas
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing') return;
      this.audio.unlockAndStartBgm();
      const rect = this.canvas.getBoundingClientRect();
      const hitIdx = this.renderer.hitTestMarker(e.clientX - rect.left, e.clientY - rect.top);
      if (hitIdx >= 0) {
        this.selectedSlot = hitIdx;
        this.cycleSlot(hitIdx, e.shiftKey ? -1 : 1);
      }
    });

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.key === 'm' || e.key === 'M') {
        this.audio.toggleMute();
        this.updateMuteButton();
        return;
      }

      if (this.screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.startNewSession();
        }
        return;
      }

      if (this.screen === 'clear') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.advanceToNextScene();
        }
        return;
      }

      if (this.screen === 'gameover') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.startNewSession();
        }
        return;
      }

      // Playing screen controls
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        this.selectedSlot = (this.selectedSlot - 1 + this.marks.length) % this.marks.length;
        this.audio.playUiClick(760);
        this.renderProseStrip();
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        this.selectedSlot = (this.selectedSlot + 1) % this.marks.length;
        this.audio.playUiClick(840);
        this.renderProseStrip();
      } else if (e.key === ' ') {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.startAudition();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (this.match.isLocked) {
          this.openClearModal();
        } else {
          this.cycleSlot(this.selectedSlot, 1);
        }
      } else if (e.key >= '1' && e.key <= '6') {
        const toolIdx = Number(e.key) - 1;
        const tool = ALL_TOOLS[toolIdx];
        if (tool && tool.unlockRound <= this.currentScene.round) {
          this.audio.unlockAndStartBgm();
          this.setSlot(this.selectedSlot, tool.mark);
        }
      }
    });
  }

  private handleResize(): void {
    const topH = this.hudTop.classList.contains('hidden') ? 64 : this.hudTop.getBoundingClientRect().height + 16;
    const botH = this.consoleBottom.classList.contains('hidden')
      ? 180
      : this.consoleBottom.getBoundingClientRect().height + 16;
    this.renderer.resize(topH, botH);
  }

  private updateMuteButton(): void {
    const muted = this.audio.isMuted();
    this.btnMute.textContent = muted ? 'MUTED' : 'AUDIO';
    this.btnMute.classList.toggle('muted', muted);
  }

  private startNewSession(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playUiClick(1080);
    this.score = 0;
    this.roundIndex = 0;
    this.modalTitle.classList.add('hidden');
    this.modalClear.classList.add('hidden');
    this.modalFinale.classList.add('hidden');
    this.hudTop.classList.remove('hidden');
    this.scopeOverlay.classList.remove('hidden');
    this.consoleBottom.classList.remove('hidden');
    this.screen = 'playing';
    this.loadScene(0);
  }

  private loadScene(index: number): void {
    this.roundIndex = Math.max(0, Math.min(SCENES.length - 1, index));
    const scene = this.currentScene;
    this.marks = [...scene.initialMarks];
    this.selectedSlot = 0;
    this.editsInScene = 0;
    this.lockedSceneAwarded = false;
    this.stopAudition();

    this.targetWave = synthesizeWaveform(scene.segments, scene.targetMarks);
    this.playerWave = synthesizeWaveform(scene.segments, this.marks);
    this.match = analyzeMatch(this.playerWave, this.targetWave, this.marks, scene.targetMarks);
    this.renderer.snapDisplayedTo(this.playerWave.samples);

    // Update HUD text
    this.genrePill.textContent = scene.genre.toUpperCase();
    this.genrePill.className = `genre-pill ${scene.genre}`;
    this.sceneCounter.textContent = `SCENE ${scene.round} / ${SCENES.length}`;
    this.sceneName.textContent = scene.title;
    this.directorText.textContent = scene.directorNote;
    this.scoreNum.textContent = String(this.score);

    this.renderToolRack();
    this.renderProseStrip();
    this.updateMatchUI();
    this.handleResize();
  }

  private cycleSlot(index: number, dir: 1 | -1): void {
    if (index < 0 || index >= this.marks.length) return;
    const unlocked = getUnlockedTools(this.currentScene.round);
    const cur = this.marks[index];
    const curPos = unlocked.indexOf(cur);
    const nextPos = (curPos + dir + unlocked.length) % unlocked.length;
    this.setSlot(index, unlocked[nextPos]);
  }

  public setSlot(index: number, mark: PunctuationMark): void {
    if (this.screen !== 'playing') return;
    if (index < 0 || index >= this.marks.length) return;

    const unlocked = getUnlockedTools(this.currentScene.round);
    if (!unlocked.includes(mark)) return;

    const wasLocked = this.match.isLocked;
    this.selectedSlot = index;
    this.marks[index] = mark;
    this.editsInScene += 1;

    this.playerWave = synthesizeWaveform(this.currentScene.segments, this.marks);
    this.match = analyzeMatch(this.playerWave, this.targetWave, this.marks, this.currentScene.targetMarks);

    const slotIsMismatch = !this.match.slotMatches[index];
    this.audio.playPunctuationCue(mark, slotIsMismatch);

    if (this.match.isLocked) {
      if (!wasLocked) {
        this.onSceneLocked();
      }
    } else if (slotIsMismatch) {
      // Muffled audio feedback plays briefly during a mismatch
      this.audio.playMuffledMismatch();
      this.renderer.triggerMismatchPulse();
    }

    const toolInfo = TOOL_BY_MARK[mark];
    if (toolInfo) {
      this.toolHint.textContent = `${toolInfo.label} (${toolInfo.symbol}): ${toolInfo.rhythmEffect}`;
    }

    this.renderProseStrip();
    this.renderToolRack();
    this.updateMatchUI();
    this.handleResize();
  }

  private onSceneLocked(): void {
    this.audio.playLockIn();
    this.renderer.triggerLockCelebration(this.playerWave);
    if (navigator.vibrate) {
      navigator.vibrate(18);
    }

    if (!this.lockedSceneAwarded) {
      this.lockedSceneAwarded = true;
      const efficiencyBonus = Math.max(60, 260 - this.editsInScene * 12);
      const scenePoints = 250 + efficiencyBonus;
      this.score += scenePoints;
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        void saveState<SavedProgress>(SAVE_KEY, { bestScore: this.bestScore });
      }
      this.scoreNum.textContent = String(this.score);
    }

    // Automatically sweep audition once on lock-in so the player hears the flawless rhythm!
    this.startAudition();
  }

  private openClearModal(): void {
    if (this.screen !== 'playing') return;
    this.stopAudition();
    const scene = this.currentScene;
    this.screen = 'clear';

    this.clearKicker.textContent = `SCENE ${scene.round} LOCKED • 100% MATCH`;
    this.clearTitle.textContent = scene.title;
    this.clearSummary.textContent = scene.masterSummary;

    const efficiencyBonus = Math.max(60, 260 - this.editsInScene * 12);
    this.clearBonus.textContent = `+${250 + efficiencyBonus}`;
    this.clearTotal.textContent = String(this.score);

    if (scene.unlocksNext) {
      const unlockedTool = TOOL_BY_MARK[scene.unlocksNext];
      this.unlockBanner.classList.remove('hidden');
      this.unlockIcon.textContent = unlockedTool.symbol;
      this.unlockTitle.textContent = `Tool Unlocked: ${unlockedTool.label} (${unlockedTool.symbol})`;
      this.unlockDesc.textContent = unlockedTool.description;
      this.audio.playUnlockChime();
    } else {
      this.unlockBanner.classList.add('hidden');
    }

    this.btnContinue.textContent =
      this.roundIndex < SCENES.length - 1 ? `Next Scene (${this.roundIndex + 2}/${SCENES.length})` : 'Finish Broadcast';

    this.modalClear.classList.remove('hidden');
  }

  private advanceToNextScene(): void {
    this.modalClear.classList.add('hidden');
    if (this.roundIndex < SCENES.length - 1) {
      this.screen = 'playing';
      this.loadScene(this.roundIndex + 1);
    } else {
      this.screen = 'gameover';
      this.finaleScore.textContent = String(this.score);
      this.finaleBest.textContent = String(this.bestScore);
      this.modalFinale.classList.remove('hidden');
      this.audio.playUnlockChime();
    }
  }

  private updateMatchUI(): void {
    const locked = this.match.isLocked;
    this.matchValue.textContent = locked ? '100% LOCK' : `${this.match.matchPercent}%`;
    this.matchValue.classList.toggle('locked', locked);
    this.matchBarFill.style.width = `${this.match.matchPercent}%`;
    this.matchBarFill.classList.toggle('locked', locked);

    this.swatchPlayer.classList.toggle('locked', locked);
    this.legendPlayerText.textContent = locked ? 'Your Prose (Locked)' : 'Your Prose (Diverged)';
    this.consoleBottom.classList.toggle('locked', locked);
    this.btnNextScene.classList.toggle('hidden', !locked);
  }

  private renderProseStrip(): void {
    const scene = this.currentScene;
    this.proseStrip.innerHTML = '';

    for (let i = 0; i < scene.segments.length; i++) {
      const segSpan = document.createElement('span');
      segSpan.className = 'prose-seg';
      segSpan.dataset.seg = String(i);
      segSpan.textContent = formatSegmentText(scene, i, this.marks);
      this.proseStrip.appendChild(segSpan);

      if (i < this.marks.length) {
        const mark = this.marks[i];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'punct-slot';
        btn.dataset.slot = String(i);
        if (i === this.selectedSlot) btn.classList.add('selected');
        if (this.match.isLocked) {
          btn.classList.add('locked-all');
        } else if (this.match.slotMatches[i]) {
          btn.classList.add('matched-slot');
        }
        btn.textContent = TOOL_BY_MARK[mark]?.symbol ?? '␣';
        btn.title = `Slot ${i + 1}: ${TOOL_BY_MARK[mark]?.label ?? ''} (Click to cycle)`;

        btn.addEventListener('click', (e) => {
          this.audio.unlockAndStartBgm();
          this.selectedSlot = i;
          this.cycleSlot(i, e.shiftKey ? -1 : 1);
        });
        btn.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.selectedSlot = i;
          this.cycleSlot(i, -1);
        });

        this.proseStrip.appendChild(btn);
      }
    }

    const endSpan = document.createElement('span');
    endSpan.className = 'prose-end';
    endSpan.textContent = scene.endingPunctuation;
    this.proseStrip.appendChild(endSpan);
  }

  private renderToolRack(): void {
    const round = this.currentScene.round;
    const activeMark = this.marks[this.selectedSlot];
    this.toolRack.innerHTML = '';

    for (const tool of ALL_TOOLS) {
      const unlocked = tool.unlockRound <= round;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tool-btn';
      btn.disabled = !unlocked;
      if (unlocked && activeMark === tool.mark) {
        btn.classList.add('active');
      }
      btn.title = unlocked
        ? `${tool.label}: ${tool.description}`
        : `Unlocks in Scene ${tool.unlockRound}`;

      const sym = document.createElement('span');
      sym.className = 'tool-sym';
      sym.textContent = unlocked ? tool.symbol : '🔒';

      const lbl = document.createElement('span');
      lbl.textContent = unlocked ? tool.label : `Sc.${tool.unlockRound}`;

      const key = document.createElement('span');
      key.className = 'tool-key';
      key.textContent = tool.hotkey;

      btn.appendChild(sym);
      btn.appendChild(lbl);
      if (unlocked) btn.appendChild(key);

      if (unlocked) {
        btn.addEventListener('click', () => {
          this.audio.unlockAndStartBgm();
          this.setSlot(this.selectedSlot, tool.mark);
        });
      }

      this.toolRack.appendChild(btn);
    }
  }

  public startAudition(): void {
    if (this.screen !== 'playing') return;
    this.auditioning = true;
    this.playhead = 0;
    this.lastAuditionSeg = -1;
    this.lastAuditionSlot = -1;
    this.auditionDuration = 2.6 + this.currentScene.segments.length * 0.28;
    this.btnAudition.classList.add('audition-active');
    this.btnAudition.textContent = '■ Playing';
  }

  private stopAudition(): void {
    this.auditioning = false;
    this.playhead = -1;
    this.lastAuditionSeg = -1;
    this.lastAuditionSlot = -1;
    this.btnAudition.classList.remove('audition-active');
    this.btnAudition.textContent = '▶ Audition';
    this.highlightAuditionElements(-1, -1);
  }

  private highlightAuditionElements(segIdx: number, slotIdx: number): void {
    const segs = this.proseStrip.querySelectorAll<HTMLElement>('.prose-seg');
    segs.forEach((el) => {
      el.classList.toggle('playing', Number(el.dataset.seg) === segIdx);
    });
    const slots = this.proseStrip.querySelectorAll<HTMLElement>('.punct-slot');
    slots.forEach((el) => {
      el.classList.toggle('playing', Number(el.dataset.slot) === slotIdx);
    });
  }

  private getSentenceLengthAt(segIdx: number): number {
    let start = segIdx;
    while (start > 0 && this.marks[start - 1] !== '.') {
      start--;
    }
    let end = segIdx;
    while (end < this.marks.length && this.marks[end] !== '.') {
      end++;
    }
    return end - start + 1;
  }

  private stepAudition(dt: number): void {
    if (!this.auditioning) return;

    this.playhead += dt / this.auditionDuration;
    if (this.playhead >= 1) {
      this.stopAudition();
      return;
    }

    // Trigger segment tones as playhead enters each clause
    const bounds = this.playerWave.segmentBounds;
    let activeSeg = 0;
    for (let i = 0; i < bounds.length; i++) {
      if (this.playhead >= bounds[i].start && this.playhead <= bounds[i].end + 1e-4) {
        activeSeg = i;
        break;
      }
    }

    if (activeSeg !== this.lastAuditionSeg) {
      this.lastAuditionSeg = activeSeg;
      const sentLen = this.getSentenceLengthAt(activeSeg);
      const localMismatch =
        (activeSeg < this.match.slotMatches.length && !this.match.slotMatches[activeSeg]) ||
        (activeSeg > 0 && !this.match.slotMatches[activeSeg - 1]);
      this.audio.playClauseTone(activeSeg, sentLen, this.currentScene.genre, !this.match.isLocked && localMismatch);
      this.highlightAuditionElements(activeSeg, this.lastAuditionSlot);
    }

    // Trigger punctuation cues as playhead crosses each beat marker
    const slotPositions = this.playerWave.slotPositions;
    for (let i = 0; i < slotPositions.length; i++) {
      if (this.playhead >= slotPositions[i] && this.lastAuditionSlot < i) {
        this.lastAuditionSlot = i;
        const slotMismatch = !this.match.slotMatches[i];
        this.audio.playPunctuationCue(this.marks[i], slotMismatch);
        if (slotMismatch) {
          this.audio.playMuffledMismatch();
        }
        this.highlightAuditionElements(activeSeg, i);
      }
    }
  }

  private pollGamepad(): void {
    if (!navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const pad = pads && pads[0];
    if (!pad) return;

    const pressed = pad.buttons.map((b) => b.pressed);
    const justPressed = (idx: number) => Boolean(pressed[idx] && !this.prevGamepadButtons[idx]);

    if (this.screen === 'title' && (justPressed(0) || justPressed(9))) {
      this.startNewSession();
    } else if (this.screen === 'clear' && (justPressed(0) || justPressed(9))) {
      this.advanceToNextScene();
    } else if (this.screen === 'gameover' && (justPressed(0) || justPressed(9))) {
      this.startNewSession();
    } else if (this.screen === 'playing') {
      if (justPressed(14)) {
        this.selectedSlot = (this.selectedSlot - 1 + this.marks.length) % this.marks.length;
        this.audio.playUiClick(760);
        this.renderProseStrip();
      } else if (justPressed(15)) {
        this.selectedSlot = (this.selectedSlot + 1) % this.marks.length;
        this.audio.playUiClick(840);
        this.renderProseStrip();
      } else if (justPressed(0)) {
        if (this.match.isLocked) this.openClearModal();
        else this.cycleSlot(this.selectedSlot, 1);
      } else if (justPressed(1)) {
        this.cycleSlot(this.selectedSlot, -1);
      } else if (justPressed(2) || justPressed(3)) {
        this.startAudition();
      }
    }

    this.prevGamepadButtons = pressed;
  }

  public step(dt: number): void {
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    this.pollGamepad();
    this.stepAudition(clampedDt);

    const renderInput = {
      screen: this.screen,
      genre: this.currentScene.genre,
      targetWave: this.targetWave,
      playerWave: this.playerWave,
      match: this.match,
      marks: this.marks,
      selectedSlot: this.selectedSlot,
      playhead: this.playhead,
    };

    this.renderer.update(clampedDt, renderInput);
    this.renderer.render(renderInput);
  }

  private loop = (ts: number): void => {
    const dt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    if (!this.paused) {
      this.step(dt);
    }
    this.rafId = requestAnimationFrame(this.loop);
  };

  public getStateSnapshot(): GameStateSnapshot {
    const scene = this.currentScene;
    return {
      screen: this.screen,
      score: this.score,
      bestScore: this.bestScore,
      lives: 3,
      round: scene.round,
      totalRounds: SCENES.length,
      sceneTitle: scene.title,
      genre: scene.genre,
      matchPercent: this.match.matchPercent,
      isLocked: this.match.isLocked,
      selectedSlot: this.selectedSlot,
      marks: [...this.marks],
      unlockedTools: getUnlockedTools(scene.round),
      auditioning: this.auditioning,
      muted: this.audio.isMuted(),
      player: {
        selectedSlot: this.selectedSlot,
        edits: this.editsInScene,
        matchPercent: this.match.matchPercent,
      },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return self.getStateSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
        self.lastTs = performance.now();
      },
      setSlot(index: number, mark: PunctuationMark) {
        self.setSlot(index, mark);
      },
      solveScene() {
        const target = self.currentScene.targetMarks;
        target.forEach((m, i) => self.setSlot(i, m));
      },
      startAudition() {
        self.startAudition();
      },
    };
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new ProsePulseGame();
});
