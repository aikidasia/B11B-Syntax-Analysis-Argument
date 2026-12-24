import Phaser from 'phaser';
import { SoundManager } from './audio/soundManager';
import { GameStore } from './state/gameStore';
import { NewsroomScene } from './scenes/NewsroomScene';
import { OverlayController } from './ui/OverlayController';
import type { DeskId } from './types';

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const sfx = new SoundManager();
  const store = new GameStore(sfx.isMuted());
  store.setOnTick(() => sfx.play('tick', { volume: 0.45 }));

  const uiRoot = document.getElementById('ui-root');
  if (!uiRoot) {
    throw new Error('Missing #ui-root element');
  }

  const overlay = new OverlayController(uiRoot, store, sfx);

  const newsroomScene = new NewsroomScene();
  newsroomScene.setDependencies(store, sfx);

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#1E1A16',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [newsroomScene],
  };

  const phaserGame = new Phaser.Game(config);

  // WebGL context loss resilience
  phaserGame.events.once('ready', () => {
    const canvas = phaserGame.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  // Keyboard shortcuts for snappy desktop play
  window.addEventListener('keydown', (e) => {
    const phase = store.state.phase;
    if (e.key === 'Escape' && phase === 'desk') {
      sfx.play('click');
      overlay.clearTransient();
      store.closeDesk();
    } else if (phase === 'published') {
      if (e.key === 'ArrowRight' && store.state.publishedPage < 3) {
        sfx.play('page_flip');
        store.setPublishedPage(store.state.publishedPage + 1);
      } else if (e.key === 'ArrowLeft' && store.state.publishedPage > 0) {
        sfx.play('page_flip');
        store.setPublishedPage(store.state.publishedPage - 1);
      }
    }
  });

  // Expose deterministic window.game debug/state handle
  window.game = {
    get state() {
      return store.state;
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        store.tick(dt);
      }
    },
    pause() {
      phaserGame.scene.pause('NewsroomScene');
    },
    resume() {
      phaserGame.scene.resume('NewsroomScene');
    },
    openDesk(deskId: DeskId) {
      overlay.clearTransient();
      store.openDesk(deskId);
    },
    startDeadlineRush() {
      overlay.clearTransient();
      store.startDeadlineRush();
    },
    resetGame() {
      overlay.clearTransient();
      store.reset();
    },
  };
}

void boot();
