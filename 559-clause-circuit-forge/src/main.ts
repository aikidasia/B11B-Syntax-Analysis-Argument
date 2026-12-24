import { WorkshopAudio } from './audio';
import { WorkshopCanvasRenderer } from './canvasRenderer';
import { ClauseCircuitGame } from './game';

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('workshop-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('Missing #workshop-canvas element');
  }

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const fxCanvas = document.getElementById('fx-canvas') as HTMLCanvasElement | null;
  const renderer = new WorkshopCanvasRenderer(canvas, fxCanvas);
  const audio = new WorkshopAudio();
  const game = new ClauseCircuitGame(renderer, audio);

  await Promise.all([audio.init(), game.init()]);
}

void bootstrap();
