import Phaser from 'phaser';
import { GameController } from './state/GameController';
import { TableScene } from './scenes/TableScene';
import { HudOverlay } from './ui/HudOverlay';

function bootstrap(): void {
  const canvasHost = document.getElementById('game-canvas-host');
  const uiRoot = document.getElementById('ui-root');
  if (!canvasHost || !uiRoot) return;

  const controller = new GameController();
  new HudOverlay(uiRoot, controller);

  const phaserGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent: canvasHost,
    backgroundColor: '#0d1520',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [TableScene],
  });

  phaserGame.scene.start('TableScene', { controller });

  // Handle WebGL context loss gracefully
  phaserGame.canvas?.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
  });

  // Keyboard accessibility shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && controller.screen === 'title') {
      controller.startScenario(controller.scenarioIndex);
    } else if (e.key === 'Escape') {
      if (controller.contradictionModalOpen) controller.closeContradictionModal();
      else if (controller.helpOpen) controller.toggleHelp();
    } else if (e.key.toLowerCase() === 'm' && controller.screen === 'playing') {
      controller.toggleMute();
    }
  });

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      return controller.getSnapshot();
    },
    sim(seconds: number) {
      controller.sim(seconds);
    },
    pause() {
      controller.paused = true;
    },
    resume() {
      controller.paused = false;
    },
    startScenario(index?: number) {
      controller.startScenario(index);
    },
    triggerObjectionNow() {
      controller.triggerObjectionNow();
    },
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
