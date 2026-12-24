import Phaser from 'phaser';
import { StudioAudio } from './audio';
import { StoryboardScene } from './scenes/StoryboardScene';
import { StudioUI } from './ui/StudioUI';

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font load rejections and proceed with fallback
    }
  }

  const audio = new StudioAudio();
  const storyboardScene = new StoryboardScene();
  let ui: StudioUI | null = null;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#f5e6c8',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [storyboardScene],
  });

  storyboardScene.setOnReady(() => {
    if (!ui) {
      ui = new StudioUI(storyboardScene, audio);
    } else {
      ui.syncStageRect();
    }
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  window.game = {
    get state() {
      if (!ui) {
        return {
          screen: 'title' as const,
          levelIndex: 0,
          totalLevels: 7,
          score: 0,
          lives: 6,
          timeRemaining: 180,
          buggedTakes: 0,
          scenesFixed: 0,
          currentVariant: 'lvl1_absurd_rain',
          isCurrentSentenceFixed: false,
          player: { role: 'Clarity Director', hintsUsed: 0 },
        };
      }
      return ui.getStateSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        storyboardScene.stepSimulation(dt);
      }
    },
    pause() {
      ui?.setPaused(true);
      game.scene.pause('StoryboardScene');
    },
    resume() {
      ui?.setPaused(false);
      game.scene.resume('StoryboardScene');
    },
    startGame() {
      ui?.startGame();
    },
    selectLevel(index: number) {
      if (ui) {
        if (ui.getStateSnapshot().screen !== 'playing') {
          ui.startGame();
        }
        ui.loadLevel(index);
      }
    },
    solveCurrentLevel() {
      ui?.applySolutionTiles();
    },
    submitAction() {
      ui?.submitAction();
    },
  };
}

boot();
