import Phaser from 'phaser';
import { ObservatoryAudio } from './audio';
import { ObservatoryScene } from './scenes/ObservatoryScene';
import { HudController } from './ui/HudController';

async function bootstrap(): Promise<void> {
  // Wait for local offline OFL fonts before rendering
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed gracefully if font API is unavailable
    }
  }

  const audio = new ObservatoryAudio();
  void audio.preload();

  const scene = new ObservatoryScene();
  const hud = new HudController(scene, audio);

  const startBtn = document.getElementById('start-btn') as HTMLButtonElement | null;
  if (startBtn) startBtn.disabled = true;

  scene.setOnReady(() => {
    if (startBtn) startBtn.disabled = false;
  });

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0e1420',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [scene],
  };

  const game = new Phaser.Game(config);

  // Handle WebGL context loss gracefully
  game.events.once(Phaser.Core.Events.READY, () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  // Expose typed window.game debug & playtest handle
  window.game = {
    get state() {
      return hud.getStateSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepSim(dt);
      }
    },
    pause() {
      game.scene.pause('ObservatoryScene');
    },
    resume() {
      game.scene.resume('ObservatoryScene');
    },
    startGame() {
      hud.startGame();
    },
    selectFilter(filterId: string) {
      return hud.applyFilter(filterId);
    },
    nextPuzzle() {
      hud.nextPuzzle();
    },
    restartGame() {
      hud.restartGame();
    },
  };
}

void bootstrap();
