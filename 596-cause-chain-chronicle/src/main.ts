import { BoardAssets } from './boardRenderer';
import { GameController } from './gameController';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('board-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('Missing #board-canvas element');
  }

  // Wait for offline OFL fonts so Canvas typography renders crisply
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const initialAssets: BoardAssets = {
    parchment: null,
    emblems: {
      person: null,
      idea: null,
      event: null,
    },
  };

  const controller = new GameController(canvas, initialAssets);
  window.game = controller.getHandle();

  // Load raster parchment texture and node emblems asynchronously
  const [parchment, person, idea, event] = await Promise.all([
    loadImage('assets/backgrounds/parchment_tile.png'),
    loadImage('assets/sprites/emblem_person.png'),
    loadImage('assets/sprites/emblem_idea.png'),
    loadImage('assets/sprites/emblem_event.png'),
  ]);

  controller.refreshAssets({
    parchment,
    emblems: { person, idea, event },
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => void bootstrap());
} else {
  void bootstrap();
}
