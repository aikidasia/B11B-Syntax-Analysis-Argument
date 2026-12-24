import Phaser from 'phaser';
import { BriefingScene } from './scenes/BriefingScene';

async function boot(): Promise<void> {
  try {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
  } catch {
    // Proceed even if font readiness check fails
  }

  const parent = document.getElementById('game-container') ?? document.body;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#131d1a',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      powerPreference: 'high-performance',
    },
    scene: [BriefingScene],
  });

  // Guard against WebGL context loss
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (!canvas) return;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  });
}

void boot();
