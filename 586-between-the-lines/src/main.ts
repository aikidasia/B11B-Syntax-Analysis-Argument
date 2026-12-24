import { GameController } from './gameController';

async function bootstrap(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if font loading fails
    }
  }

  const canvas = document.getElementById('stage-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('Missing #stage-canvas element');
  }

  const controller = new GameController(canvas);
  const handle = controller.getHandle();

  // Expose live state getter on window.game so pf-playtest / pf-inspect always read fresh state
  Object.defineProperty(handle, 'state', {
    get: () => controller.buildSnapshot(),
    enumerable: true,
  });

  window.game = handle;

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    void bootstrap();
  });
} else {
  void bootstrap();
}
