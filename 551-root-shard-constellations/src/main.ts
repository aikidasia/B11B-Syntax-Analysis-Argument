import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { audio } from './audio';
import { gameBus } from './events';
import { DigSiteScene } from './scenes/DigSiteScene';
import type { SaveData, ToolMode } from './types';
import { MuseumUIController } from './ui';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  siteIndex: 0,
  score: 0,
  lives: 3,
  completedSites: [],
  decodedHeadlines: [],
  foundWordsBySite: {},
};

async function bootstrap(): Promise<void> {
  // Wait for local Spectral fonts to load before drawing Canvas/WebGL text
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly if font API unavailable
    }
  }

  // Preload audio buffers in background (playback starts only on first user gesture)
  void audio.preload();

  const digScene = new DigSiteScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'phaser-container',
    backgroundColor: '#17100b',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [digScene],
  });

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  const ui = new MuseumUIController(digScene);

  // Hydrate persistent save via @pillowfort/web-kit/platform
  const [saved, highScore] = await Promise.all([
    loadState<SaveData>('save_slot_1', DEFAULT_SAVE),
    loadState<number>('high_score', 0),
  ]);

  const hasProgress =
    Boolean(saved) &&
    ((saved.score ?? 0) > 0 || (saved.completedSites?.length ?? 0) > 0);
  ui.setHasSavedProgress(hasProgress);
  digScene.hydrateSave(saved ?? DEFAULT_SAVE, Number.isFinite(highScore) ? highScore : 0);

  // Event-driven checkpoint save + tab-close auto-save
  gameBus.on('state:changed', (snap) => {
    if (snap.screen === 'playing' || snap.screen === 'victory') {
      void saveState('high_score', snap.highScore);
    }
  });

  registerAutoSave(
    () => {
      const snap = digScene.getStateSnapshot();
      return {
        high_score: snap.highScore,
        save_slot_1: digScene.exportSave(),
      };
    },
    { intervalMs: 12000 },
  );

  // Expose typed window.game handle for deterministic testing & debugging
  window.game = {
    get state() {
      return digScene.getStateSnapshot();
    },
    sim(seconds: number) {
      digScene.sim(seconds);
    },
    pause() {
      digScene.setPaused(true);
    },
    resume() {
      digScene.setPaused(false);
    },
    startGame() {
      const titleEl = document.getElementById('screen-title');
      titleEl?.classList.add('hidden');
      digScene.startNewExpedition();
    },
    selectTool(mode: ToolMode) {
      digScene.selectTool(mode);
    },
    forgeCurrentAnvil() {
      digScene.forgeCurrentAnvil();
    },
    clearAnvil() {
      digScene.clearAnvil();
    },
    openSite(index: number) {
      digScene.openSite(index);
    },
  };
}

void bootstrap();
