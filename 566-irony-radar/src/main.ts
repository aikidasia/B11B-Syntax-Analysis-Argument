import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { SoundController } from './audio';
import { StageScene } from './game/StageScene';
import { HudController } from './ui/HudController';
import type { IronyType } from './types';

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as {
    renderNodes?: { getNode?: (name: string) => Record<string, unknown> | undefined };
  })?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite') as
    | { _renderOptions?: { wrapFrame?: boolean } }
    | undefined;
  const texturer = nodes?.getNode?.('TexturerTileSprite') as
    | {
        _hwRepeatPatched?: boolean;
        run?: (ctx: unknown, go: unknown, el: unknown) => void;
        frame?: {
          source?: { glTexture?: { wrapS?: number; wrapT?: number } };
          u0?: number;
          v0?: number;
          u1?: number;
          v1?: number;
        };
        uvMatrix?: { quad: number[] };
      }
    | undefined;
  if (!submitter || !texturer || texturer._hwRepeatPatched || !texturer.run) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (ctx: unknown, go: unknown, el: unknown) {
    origRun.call(this, ctx, go, el);
    const f = this.frame;
    const glTex = f?.source?.glTexture;
    const isCropped = Boolean((go as { isCropped?: boolean })?.isCropped);
    const hwRepeat =
      !isCropped &&
      glTex?.wrapS === Phaser.Textures.WrapMode.REPEAT &&
      glTex?.wrapT === Phaser.Textures.WrapMode.REPEAT &&
      f?.u0 === 0 &&
      f?.v0 === 1 &&
      f?.u1 === 1 &&
      f?.v1 === 0;
    if (submitter._renderOptions) {
      submitter._renderOptions.wrapFrame = !hwRepeat;
    }
    if (hwRepeat && this.uvMatrix?.quad) {
      const q = this.uvMatrix.quad;
      q[1] = 1 - q[1];
      q[3] = 1 - q[3];
      q[5] = 1 - q[5];
      q[7] = 1 - q[7];
    }
  };
}

async function waitForFonts(): Promise<void> {
  if (!document.fonts?.ready) return;
  await Promise.race([
    document.fonts.ready,
    new Promise((resolve) => setTimeout(resolve, 600)),
  ]);
}

async function bootstrap(): Promise<void> {
  await waitForFonts();

  const savedBest = await loadState<number>('irony_radar_best_score', 0);
  const initialBest = Number.isFinite(savedBest) && savedBest > 0 ? savedBest : 0;

  const soundCtrl = new SoundController();
  const stageScene = new StageScene();
  stageScene.configure(soundCtrl, initialBest, (newBest) => {
    void saveState('irony_radar_best_score', newBest);
  });

  const hud = new HudController(stageScene);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#070f1e',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    callbacks: {
      postBoot: enableTileSpriteHardwareRepeat,
    },
    scene: [stageScene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose typed window.game handle for deterministic playtest & inspection
  window.game = {
    get state() {
      return stageScene.getSnapshot();
    },
    sim(seconds: number) {
      const step = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 0.0001) {
        const dt = Math.min(step, remaining);
        stageScene.stepSimulation(dt);
        remaining -= dt;
      }
      hud.render(stageScene.getSnapshot());
    },
    pause() {
      stageScene.setPaused(true);
    },
    resume() {
      stageScene.setPaused(false);
    },
    start() {
      stageScene.startNewShow();
    },
    classify(type: IronyType) {
      stageScene.classify(type);
    },
    toggleRadar() {
      stageScene.toggleRadar();
    },
    triggerSpotlight() {
      stageScene.triggerSpotlight();
    },
  };
}

void bootstrap();
