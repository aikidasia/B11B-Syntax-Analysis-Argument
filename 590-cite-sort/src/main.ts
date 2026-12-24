import { loadAllImages, SoundBank } from './assets';
import { DeskGame } from './game/DeskGame';
import { loadPlayerSave } from './storage';
import type { GameMode } from './types';

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('Missing #game-canvas element');
  }

  const sounds = new SoundBank();
  const [images, save] = await Promise.all([
    loadAllImages(),
    loadPlayerSave(),
    sounds.preload(),
    document.fonts ? document.fonts.ready : Promise.resolve(),
  ]);

  const game = new DeskGame(canvas, images, sounds, save);

  // Register deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      return game.getState();
    },
    sim(seconds: number) {
      const step = 1 / 60;
      const steps = Math.max(1, Math.round(seconds / step));
      for (let i = 0; i < steps; i++) {
        game.update(step);
      }
      game.render();
    },
    pause() {
      game.setPaused(true);
    },
    resume() {
      game.setPaused(false);
    },
    startShift(mode?: GameMode) {
      game.startShift(mode, 1);
      game.render();
    },
  };

  window.addEventListener('resize', () => {
    game.resize();
    game.render();
  });

  // Main 60fps requestAnimationFrame loop
  let lastTs = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(0.1, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;
    game.update(dt);
    game.render();
    requestAnimationFrame(loop);
  };
  game.render();
  requestAnimationFrame(loop);
}

void bootstrap();
