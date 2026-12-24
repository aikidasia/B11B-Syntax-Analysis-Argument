import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { DeskScene } from './scenes/DeskScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-root',
  width: window.innerWidth,
  height: window.innerHeight,
  backgroundColor: '#0b1320',
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.NO_CENTER,
  },
  render: {
    antialias: true,
    mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    powerPreference: 'high-performance',
  },
  scene: [BootScene, DeskScene],
};

const game = new Phaser.Game(config);

// Handle WebGL context loss gracefully
game.canvas?.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
});

export default game;
