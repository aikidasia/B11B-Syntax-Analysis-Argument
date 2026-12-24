import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { LoomAudio } from './audio';
import { enableTileSpriteHardwareRepeat, LoomScene } from './loomScene';
import { ANTHOLOGY_POEMS, countPoemTargets } from './poems';
import { RhymeLetter, SaveState } from './types';
import { UIController } from './uiController';

const SAVE_KEY = 'tapestry_of_verse_save_v1';

const DEFAULT_SAVE: SaveState = {
  schemaVersion: 1,
  highScore: 0,
  completedPoemIds: [],
  score: 0,
  currentPoemIndex: 0,
};

async function boot(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Proceed cleanly if fonts.ready is unavailable
  }

  const audio = new LoomAudio();
  void audio.preload();

  let ui!: UIController;
  let highScore = 0;

  const loomScene = new LoomScene(() => {
    ui?.setSceneReady();
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#2b180c',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    callbacks: {
      postBoot: (g) => {
        enableTileSpriteHardwareRepeat(g);
        const canvas = g.canvas;
        if (canvas) {
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
          });
        }
      },
    },
    scene: [loomScene],
  });

  const buildSaveSnapshot = (): SaveState => {
    highScore = Math.max(highScore, ui.score);
    return {
      schemaVersion: 1,
      highScore,
      completedPoemIds: ui.getCompletedPoemIds(),
      score: ui.score,
      currentPoemIndex: ui.currentPoemIndex,
    };
  };

  const syncWindowHandle = (): void => {
    const poem = ui.getCurrentPoem();
    const prog = ui.getCurrentProgress();
    const targets = countPoemTargets(poem);

    if (window.game) {
      window.game.state = {
        screen: ui.screen === 'poem_complete' ? 'playing' : ui.screen,
        score: ui.score,
        lives: 3,
        poemIndex: ui.currentPoemIndex,
        poemId: poem.id,
        completedPoems: ui.getCompletedCount(),
        totalPoems: ANTHOLOGY_POEMS.length,
        knotsRemaining: Math.max(0, targets.knots - prog.clearedKnots.size),
        rhymesTagged: Object.keys(prog.taggedRhymes).length,
        beatsMarked: prog.markedBeats.size,
        voltaFound: prog.voltaFound,
        player: {
          activeLetter: ui.activeLetter,
          stitchesWoven: ui.stitchesWoven,
          mistakes: ui.mistakes,
        },
      };
    }
  };

  ui = new UIController(audio, loomScene, {
    onStateChange: () => syncWindowHandle(),
    onPoemCompleted: () => {
      void saveState(SAVE_KEY, buildSaveSnapshot());
    },
    onAnthologyCompleted: () => {
      void saveState(SAVE_KEY, buildSaveSnapshot());
    },
  });

  // Expose deterministic window.game handle for playtesting
  window.game = {
    state: {
      screen: 'title',
      score: 0,
      lives: 3,
      poemIndex: 0,
      poemId: ANTHOLOGY_POEMS[0].id,
      completedPoems: 0,
      totalPoems: ANTHOLOGY_POEMS.length,
      knotsRemaining: 1,
      rhymesTagged: 0,
      beatsMarked: 0,
      voltaFound: false,
      player: {
        activeLetter: 'A',
        stitchesWoven: 0,
        mistakes: 0,
      },
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        loomScene.stepSim(dt);
      }
      syncWindowHandle();
    },
    pause() {
      game.scene.pause('LoomScene');
    },
    resume() {
      game.scene.resume('LoomScene');
    },
    completeCurrentPoem() {
      ui.completeCurrentPoemInstant();
    },
  };

  // Load saved progress defensively
  try {
    const raw = await loadState<Partial<SaveState>>(SAVE_KEY, DEFAULT_SAVE);
    if (raw && typeof raw === 'object') {
      highScore = Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0;
      const completed = Array.isArray(raw.completedPoemIds)
        ? raw.completedPoemIds.filter((id): id is string => typeof id === 'string')
        : [];
      const savedScore = Number.isFinite(raw.score) ? Number(raw.score) : 0;
      const savedIdx = Number.isFinite(raw.currentPoemIndex) ? Number(raw.currentPoemIndex) : 0;
      ui.hydrateFromSave(completed, savedScore, savedIdx);
    }
  } catch {
    // Use default state cleanly
  }

  registerAutoSave(() => buildSaveSnapshot(), { intervalMs: 12000, key: SAVE_KEY });

  // Keyboard shortcuts (Enter/Space to start or continue, A/B/C/D or 1-4 to pick rhyme bobbin)
  window.addEventListener('keydown', (e) => {
    const key = e.key.toUpperCase();
    if (ui.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      audio.unlockAndStartBgm();
      audio.playClick();
      ui.startPlaying();
      return;
    }
    if (ui.screen === 'playing') {
      const map: Record<string, RhymeLetter> = {
        A: 'A',
        B: 'B',
        C: 'C',
        D: 'D',
        '1': 'A',
        '2': 'B',
        '3': 'C',
        '4': 'D',
      };
      if (map[key]) {
        ui.selectBobbin(map[key]);
      }
    }
  });

  // Basic hardware gamepad polling for Start/A button & bobbin cycling
  let lastGamepadPress = 0;
  const pollGamepad = () => {
    const pads = navigator.getGamepads?.();
    const pad = pads?.[0];
    if (pad) {
      const now = performance.now();
      if (now - lastGamepadPress > 260) {
        if (pad.buttons[0]?.pressed || pad.buttons[9]?.pressed) {
          if (ui.screen === 'title') {
            lastGamepadPress = now;
            audio.unlockAndStartBgm();
            ui.startPlaying();
          }
        } else if (ui.screen === 'playing' && (pad.buttons[4]?.pressed || pad.buttons[5]?.pressed)) {
          lastGamepadPress = now;
          const letters = ui.getCurrentPoem().availableLetters;
          const idx = letters.indexOf(ui.activeLetter);
          const next = pad.buttons[5]?.pressed
            ? (idx + 1) % letters.length
            : (idx - 1 + letters.length) % letters.length;
          ui.selectBobbin(letters[next]);
        }
      }
    }
    requestAnimationFrame(pollGamepad);
  };
  requestAnimationFrame(pollGamepad);

  // If LoomScene already created before UI finished binding
  if (game.isBooted && loomScene.scene?.isActive?.()) {
    ui.setSceneReady();
  }
  syncWindowHandle();
}

void boot();
