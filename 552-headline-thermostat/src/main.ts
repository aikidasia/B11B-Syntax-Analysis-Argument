import Phaser from 'phaser';
import { StudioScene } from './scenes/StudioScene';
import { DeskUI } from './ui/DeskUI';
import { initAudio } from './audio';

async function bootstrap(): Promise<void> {
  // Ensure offline editorial fonts are ready before canvas text draws
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed gracefully with fallback fonts if needed
    }
  }

  void initAudio();

  const deskUI = new DeskUI();

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0f1722',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [StudioScene],
  };

  const phaserGame = new Phaser.Game(config);

  // Handle WebGL context loss gracefully
  phaserGame.events.once('ready', () => {
    const canvas = phaserGame.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  // Poll hardware gamepad smoothly on rAF
  const pollLoop = () => {
    deskUI.pollGamepad();
    requestAnimationFrame(pollLoop);
  };
  requestAnimationFrame(pollLoop);

  // Expose deterministic debug/playtest handle on window.game
  window.game = {
    get state() {
      return deskUI.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dtMs = (seconds * 1000) / steps;
      const scene = phaserGame.scene.getScene('StudioScene') as StudioScene | undefined;
      for (let i = 0; i < steps; i++) {
        scene?.update?.(performance.now(), dtMs);
      }
    },
    pause() {
      deskUI.setPaused(true);
      phaserGame.scene.pause('StudioScene');
    },
    resume() {
      deskUI.setPaused(false);
      phaserGame.scene.resume('StudioScene');
    },
    startShift() {
      deskUI.startShift();
    },
    selectIndex(index: number) {
      deskUI.selectIndex(index);
    },
    publish() {
      deskUI.publish();
    },
    nextRound() {
      deskUI.nextRound();
    },
  };
}

void bootstrap();
