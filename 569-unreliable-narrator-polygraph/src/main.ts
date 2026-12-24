import Phaser from 'phaser';
import { NoirAudio } from './audio';
import { DeskScene } from './scenes/DeskScene';
import { DeskController } from './ui/DeskController';

async function bootstrap(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const audio = new NoirAudio();
  void audio.preload();

  const deskScene = new DeskScene();
  const controller = new DeskController(audio, deskScene);

  deskScene.setCallbacks({
    onSceneReady: () => {
      // Ready to interact
    },
    getLinks: () => controller.getLinkedPinCoords(),
    getDragString: () => controller.getDragStringState(),
    getReliabilityTarget: () => controller.getReliability(),
    onGamepadAction: (action) => controller.handleGamepadAction(action),
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0e0b0a',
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
  game.events.once(Phaser.Core.Events.READY, () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        deskScene.setPaused(true);
      });
      canvas.addEventListener('webglcontextrestored', () => {
        deskScene.setPaused(false);
      });
    }
  });

  // Register deterministic window.game handle for playtesting and inspection
  window.game = {
    get state() {
      return controller.getStateSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        deskScene.stepSimulation(dt);
      }
    },
    pause() {
      deskScene.setPaused(true);
    },
    resume() {
      deskScene.setPaused(false);
    },
    startCase(index: number) {
      controller.startCaseByIndex(index);
    },
  };
}

void bootstrap();
