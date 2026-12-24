import Phaser from 'phaser';
import { registerAutoSave } from '@pillowfort/web-kit/platform';
import { gameAudio } from './audio';
import { WorkshopScene } from './scenes/WorkshopScene';
import { loadAcademyProgress, saveAcademyProgress } from './storage';
import type { PersistentData, ShiftSummary } from './types';

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (k: string) => unknown } })
    ?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite') as
    | { _renderOptions?: { wrapFrame?: boolean } }
    | undefined;
  const texturer = nodes?.getNode?.('TexturerTileSprite') as
    | {
        _hwRepeatPatched?: boolean;
        run?: (ctx: unknown, go: unknown, el: unknown) => void;
        frame?: {
          source?: { glTexture?: { wrapS?: number; wrapT?: number } };
          u0?: number;
          v0?: number;
          u1?: number;
          v1?: number;
        };
        uvMatrix?: { quad: number[] };
      }
    | undefined;
  if (!submitter || !texturer || texturer._hwRepeatPatched || !texturer.run) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (ctx: unknown, go: unknown, el: unknown) {
    origRun.call(this, ctx, go, el);
    const f = this.frame;
    const glTex = f?.source?.glTexture;
    const isCropped = (go as { isCropped?: boolean })?.isCropped;
    const hwRepeat =
      !isCropped &&
      glTex?.wrapS === Phaser.Textures.WrapMode.REPEAT &&
      glTex?.wrapT === Phaser.Textures.WrapMode.REPEAT &&
      f?.u0 === 0 &&
      f?.v0 === 1 &&
      f?.u1 === 1 &&
      f?.v1 === 0;
    if (submitter._renderOptions) {
      submitter._renderOptions.wrapFrame = !hwRepeat;
    }
    if (hwRepeat && this.uvMatrix) {
      const q = this.uvMatrix.quad;
      q[1] = 1 - q[1];
      q[3] = 1 - q[3];
      q[5] = 1 - q[5];
      q[7] = 1 - q[7];
    }
  };
}

async function boot(): Promise<void> {
  // Wait for bundled OFL fonts before rendering canvas text
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  // Kick off audio preload early (playback only starts on first user gesture)
  void gameAudio.init();

  const progress: PersistentData = await loadAcademyProgress();

  // DOM overlay handles
  const titleOverlay = document.getElementById('title-overlay')!;
  const helpOverlay = document.getElementById('help-overlay')!;
  const summaryOverlay = document.getElementById('summary-overlay')!;

  const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  const btnHow = document.getElementById('btn-how') as HTMLButtonElement;
  const btnCloseHelp = document.getElementById('btn-close-help') as HTMLButtonElement;
  const btnNextShift = document.getElementById('btn-next-shift') as HTMLButtonElement;
  const btnReplay = document.getElementById('btn-replay') as HTMLButtonElement;

  const titleBest = document.getElementById('title-best')!;
  const titleUnmasked = document.getElementById('title-unmasked')!;
  const helpControlsCopy = document.getElementById('help-controls-copy')!;

  const summaryStamp = document.getElementById('summary-stamp')!;
  const summaryTitle = document.getElementById('summary-title')!;
  const statScore = document.getElementById('stat-score')!;
  const statAccuracy = document.getElementById('stat-accuracy')!;
  const statUnmasked = document.getElementById('stat-unmasked')!;
  const statStreak = document.getElementById('stat-streak')!;
  const summaryQuip = document.getElementById('summary-quip')!;

  const updateTitleMeta = () => {
    titleBest.textContent = `BEST: ${progress.bestScore}`;
    titleUnmasked.textContent = `UNMASKED: ${progress.totalUnmasked}`;
  };
  updateTitleMeta();

  // Device-aware control instructions
  if (window.matchMedia?.('(pointer: coarse)').matches) {
    helpControlsCopy.innerHTML =
      '<b>Controls:</b> Drag a dossier card to a vault or tap any vault gate directly. Tap <b>X-RAY</b> in the top bar to shine the X-Ray Role Lens and unscramble Mix-Up clues!';
  }

  let currentShift = 1;
  let helpOpenedFromPlay = false;

  const scene = new WorkshopScene();

  const onShiftComplete = (summary: ShiftSummary) => {
    progress.bestScore = Math.max(progress.bestScore, summary.score);
    progress.bestStreak = Math.max(progress.bestStreak, summary.bestStreak);
    progress.totalUnmasked += summary.correct;
    if (summary.passed) {
      progress.highestShift = Math.max(progress.highestShift, summary.shift + 1);
    }
    void saveAcademyProgress(progress);
    updateTitleMeta();

    summaryStamp.textContent = summary.timedOut
      ? `SHIFT ${summary.shift} • TIME UP`
      : `SHIFT ${summary.shift} COMPLETE`;
    summaryTitle.textContent = summary.passed ? 'CASE CLOSED!' : 'NEEDS MORE CLUES!';
    statScore.textContent = String(summary.score);
    statAccuracy.textContent = `${summary.accuracy}%`;
    statUnmasked.textContent = `${summary.correct} / ${summary.total}`;
    statStreak.textContent = String(summary.bestStreak);

    if (summary.accuracy === 100) {
      summaryQuip.textContent =
        'Inspector Quill: "FLAWLESS! 100% accuracy! You\'re officially Chief Verbal Inspector!"';
    } else if (summary.passed) {
      summaryQuip.textContent =
        'Inspector Quill: "Splendid sleuthing! Ready for a faster conveyor on the next shift?"';
    } else {
      summaryQuip.textContent =
        'Inspector Quill: "Good effort! Use the X-Ray Role Lens on tricky -ing suspects and try again!"';
    }

    btnNextShift.style.display = summary.passed ? 'inline-block' : 'none';
    summaryOverlay.classList.remove('hidden');
  };

  scene.setCallbacks({
    onSceneReady: () => {
      btnStart.disabled = false;
    },
    onShiftComplete,
    onOpenHelp: () => {
      helpOpenedFromPlay = scene.getStateSnapshot().screen === 'playing';
      if (helpOpenedFromPlay) {
        scene.setPaused(true);
      }
      helpOverlay.classList.remove('hidden');
    },
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#141c2b',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    callbacks: {
      postBoot: enableTileSpriteHardwareRepeat,
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    scene.setPaused(true);
  });
  game.canvas?.addEventListener('webglcontextrestored', () => {
    if (scene.getStateSnapshot().screen === 'playing') {
      scene.setPaused(false);
    }
  });

  // Wire UI Buttons
  const startNewShift = (shiftNum: number) => {
    currentShift = shiftNum;
    titleOverlay.classList.add('hidden');
    helpOverlay.classList.add('hidden');
    summaryOverlay.classList.add('hidden');
    scene.startShift(shiftNum);
  };

  btnStart.addEventListener('click', () => {
    if (btnStart.disabled) return;
    startNewShift(1);
  });

  btnHow.addEventListener('click', () => {
    gameAudio.unlockAndStartBgm();
    gameAudio.playSfx('click');
    helpOpenedFromPlay = false;
    helpOverlay.classList.remove('hidden');
  });

  btnCloseHelp.addEventListener('click', () => {
    gameAudio.playSfx('click');
    helpOverlay.classList.add('hidden');
    if (helpOpenedFromPlay) {
      scene.setPaused(false);
    }
  });

  btnNextShift.addEventListener('click', () => {
    startNewShift(currentShift + 1);
  });

  btnReplay.addEventListener('click', () => {
    startNewShift(1);
  });

  // Auto-save lifetime records on tab close / periodically
  registerAutoSave(() => ({ verbal_disguise_academy_v1: progress }), {
    intervalMs: 15000,
  });

  // Expose deterministic window.game handle for automated playtests
  window.game = {
    get state() {
      return scene.getStateSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepSimulation(dt);
      }
    },
    pause() {
      scene.setPaused(true);
    },
    resume() {
      scene.setPaused(false);
    },
    routeActiveCard(vault) {
      return scene.routeActiveCard(vault);
    },
    toggleXray(force) {
      scene.toggleXray(force);
    },
    startShift(shiftNum = 1) {
      startNewShift(shiftNum);
    },
  };
}

void boot();
