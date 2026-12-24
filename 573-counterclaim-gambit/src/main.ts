import { SoundManager } from './audio/soundManager';
import { DebateEngine } from './game/engine';
import { TableCanvas } from './vfx/tableCanvas';
import { GameHandle } from './types';

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('table-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('Missing #table-canvas element');
  }

  // Wait briefly for offline OFL fonts to register before rendering canvas typography
  if (document.fonts && document.fonts.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => setTimeout(resolve, 400)),
    ]);
  }

  const sound = new SoundManager();
  void sound.init();

  const vfxCanvas = document.getElementById('vfx-canvas') as HTMLCanvasElement | null;
  const tableVfx = new TableCanvas(canvas, vfxCanvas ?? undefined);
  const engine = new DebateEngine(sound, tableVfx);

  // Unlock audio on first pointer interaction anywhere
  const onFirstGesture = () => {
    sound.unlockAndStartBgm();
    window.removeEventListener('pointerdown', onFirstGesture);
    window.removeEventListener('touchstart', onFirstGesture);
  };
  window.addEventListener('pointerdown', onFirstGesture, { passive: true });
  window.addEventListener('touchstart', onFirstGesture, { passive: true });

  // Fixed-step deterministic simulation & rAF render loop
  let lastTime = performance.now();

  const frame = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    engine.update(dt);
    tableVfx.render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  // Expose window.game handle for deterministic playtesting & inspection
  const handle: GameHandle = {
    get state() {
      return engine.getState();
    },
    sim(seconds: number) {
      const step = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 0) {
        const dt = Math.min(step, remaining);
        engine.update(dt);
        remaining -= dt;
      }
      tableVfx.render();
    },
    pause() {
      engine.pause();
    },
    resume() {
      engine.resume();
    },
    startMatch() {
      engine.startMatch();
    },
    selectOption(index: number) {
      engine.selectOption(index);
    },
    nextRound() {
      engine.nextRound();
    },
  };

  window.game = handle;
}

void bootstrap();
