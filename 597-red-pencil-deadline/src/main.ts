import Phaser from 'phaser';
import { DeskScene } from './deskScene';
import { SoundController } from './audio';
import { UIController } from './uiController';

async function boot(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const sound = new SoundController();
  void sound.preload();

  const deskScene = new DeskScene();
  const ui = new UIController(sound, deskScene);

  const parent = document.getElementById('game-canvas-wrap')!;

  const phaserGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#1a120b',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [deskScene],
  });

  // Handle WebGL context loss gracefully
  phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Main simulation loop for countdown, printing transition, and supervisor callout
  let lastTs = performance.now();
  const stepLoop = (now: number) => {
    const dt = Math.min((now - lastTs) / 1000, 0.1);
    lastTs = now;
    ui.tick(dt);
    requestAnimationFrame(stepLoop);
  };
  requestAnimationFrame(stepLoop);

  // Register deterministic window.game handle for playtesting and inspection
  window.game = {
    get state() {
      return ui.getStateSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        ui.tick(dt);
      }
    },
    pause() {
      ui.pause();
    },
    resume() {
      ui.resume();
    },
    startPressRun() {
      ui.startShift(0);
    },
    submitGalley() {
      ui.submitGalley();
    },
  };
}

void boot();
