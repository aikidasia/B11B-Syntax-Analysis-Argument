import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { audio } from './audio';
import { VaultScene } from './scenes/VaultScene';
import { ArchivalUI } from './ui/ArchivalUI';
import type { SourceType } from './types';

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (k: string) => unknown } })
    ?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite') as
    | { _renderOptions: { wrapFrame: boolean } }
    | undefined;
  const texturer = nodes?.getNode?.('TexturerTileSprite') as
    | {
        _hwRepeatPatched?: boolean;
        run: (ctx: unknown, go: { isCropped?: boolean }, el: unknown) => void;
        frame?: {
          source?: { glTexture?: { wrapS: number; wrapT: number } };
          u0: number;
          v0: number;
          u1: number;
          v1: number;
        };
        uvMatrix: { quad: number[] };
      }
    | undefined;
  if (!submitter || !texturer || texturer._hwRepeatPatched) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (ctx: unknown, go: { isCropped?: boolean }, el: unknown) {
    origRun.call(this, ctx, go, el);
    const f = this.frame;
    const glTex = f?.source?.glTexture;
    const hwRepeat =
      !go.isCropped &&
      glTex?.wrapS === Phaser.Textures.WrapMode.REPEAT &&
      glTex?.wrapT === Phaser.Textures.WrapMode.REPEAT &&
      f?.u0 === 0 &&
      f?.v0 === 1 &&
      f?.u1 === 1 &&
      f?.v1 === 0;
    submitter._renderOptions.wrapFrame = !hwRepeat;
    if (hwRepeat) {
      const q = this.uvMatrix.quad;
      q[1] = 1 - q[1];
      q[3] = 1 - q[3];
      q[5] = 1 - q[5];
      q[7] = 1 - q[7];
    }
  };
}

async function boot(): Promise<void> {
  // Wait for local OFL fonts to be ready before canvas text renders
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => undefined);
  }

  // Initialize audio buffers in background
  void audio.init();

  // Initialize diegetic HTML overlay UI
  new ArchivalUI();

  const vaultScene = new VaultScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#23160d',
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
    callbacks: {
      postBoot: (bootedGame) => {
        enableTileSpriteHardwareRepeat(bootedGame);
        const canvas = bootedGame.canvas;
        if (canvas) {
          canvas.style.touchAction = 'none';
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
          });
        }
      },
    },
    scene: [vaultScene],
  });

  // Hydrate persistent best score safely
  const savedBest = await loadState<number>('vault_source_sorter_best', 0);
  const safeBest = Number.isFinite(savedBest) && savedBest > 0 ? savedBest : 0;
  vaultScene.setBestScore(safeBest, (newBest) => {
    void saveState('vault_source_sorter_best', newBest);
  });

  // Register typed window.game handle for deterministic playtest inspection
  window.game = {
    get state() {
      return vaultScene.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        vaultScene.stepSimulation(dt);
      }
    },
    pause() {
      if (!vaultScene.getSnapshot().paused) {
        vaultScene.handleTogglePause();
      }
    },
    resume() {
      if (vaultScene.getSnapshot().paused) {
        vaultScene.handleTogglePause();
      }
    },
    startShift() {
      vaultScene.handleStartShift();
    },
    sortSelected(bin: SourceType) {
      vaultScene.handleSortSelected(bin);
    },
    toggleMagnifyingGlass() {
      vaultScene.handleToggleLens();
    },
    toggleChronologySeal() {
      vaultScene.handleToggleSeal();
    },
  };

  // Expose game reference for clean debugging
  void game;
}

void boot();
