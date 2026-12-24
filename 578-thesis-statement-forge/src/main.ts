import { ForgeAudio } from './systems/audio';
import { ForgeVfxCanvas } from './systems/vfx';
import { ThesisForgeGame } from './game';

async function bootstrap(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Proceed even if font readiness check rejects
  }

  const canvas = document.getElementById('forge-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('Missing #forge-canvas element');
  }

  const vfx = new ForgeVfxCanvas(canvas);
  const audio = new ForgeAudio();
  const game = new ThesisForgeGame(vfx, audio);
  await game.init();
}

void bootstrap();
