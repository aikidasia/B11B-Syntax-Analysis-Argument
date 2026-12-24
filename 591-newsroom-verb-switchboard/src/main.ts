import Phaser from 'phaser';
import { NewsroomScene } from './scenes/NewsroomScene';
import type { GameHandle } from './types';

async function boot(): Promise<void> {
  try {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
  } catch {
    // Continue if FontFaceSet is unavailable
  }

  const parent = document.getElementById('game-root') ?? document.body;
  const scene = new NewsroomScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: window.innerWidth || 1280,
    height: window.innerHeight || 720,
    backgroundColor: '#141b24',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      roundPixels: false
    },
    scene: [scene]
  });

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        scene.setPaused(true);
      });
      canvas.addEventListener('webglcontextrestored', () => {
        scene.setPaused(false);
      });
    }
  });

  const handle: GameHandle = {
    get state() {
      return scene.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds / (1 / 60)));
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
    startBroadcast() {
      scene.startBroadcast();
    },
    wireParticle(particle: string) {
      scene.wireParticleByName(particle);
    },
    nextFromCalm() {
      scene.nextFromCalm();
    }
  };

  window.game = handle;
}

boot();
