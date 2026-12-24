import Phaser from 'phaser';
import { GameAudio } from './audio';
import { BridgeScene } from './scenes/BridgeScene';
import { WorkbenchUI } from './ui/WorkbenchUI';
import type { GameHandle } from './types';

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (k: string) => any } })
    ?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite');
  const texturer = nodes?.getNode?.('TexturerTileSprite');
  if (!submitter || !texturer || texturer._hwRepeatPatched) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (this: any, ctx: any, go: any, el: any) {
    origRun.call(this, ctx, go, el);
    const f = this.frame;
    const glTex = f?.source?.glTexture;
    const hwRepeat =
      !go.isCropped &&
      glTex?.wrapS === Phaser.Textures.WrapMode.REPEAT &&
      glTex?.wrapT === Phaser.Textures.WrapMode.REPEAT &&
      f.u0 === 0 &&
      f.v0 === 1 &&
      f.u1 === 1 &&
      f.v1 === 0;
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
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if fonts check rejects
    }
  }

  const audio = new GameAudio();
  const scene = new BridgeScene();

  const ui = new WorkbenchUI({
    onStart: () => scene.startGame(),
    onReplay: () => scene.startGame(),
    onSelectSentence: (idx) => scene.selectSentence(idx),
    onSelectDeduction: (id) => scene.selectDeduction(id),
    onAttemptLock: () => scene.attemptLock(),
    onToggleMute: () => audio.toggleMute(),
  });
  ui.setMuteLabel(audio.isMuted());
  scene.configure(audio, ui);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#070d1e',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    callbacks: {
      postBoot: (g) => {
        enableTileSpriteHardwareRepeat(g);
        const canvas = g.canvas;
        if (canvas) {
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
          });
        }
      },
    },
    scene: [scene],
  });

  const handle: GameHandle = {
    get state() {
      return scene.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepSim(dt);
      }
    },
    pause() {
      game.scene.pause('BridgeScene');
    },
    resume() {
      game.scene.resume('BridgeScene');
    },
    startGame() {
      scene.startGame();
    },
    selectSentence(index: number) {
      scene.selectSentence(index);
    },
    selectDeduction(id: string) {
      scene.selectDeduction(id);
    },
    zapHerring(id?: string) {
      return scene.zapHerring(id);
    },
    attemptLock() {
      return scene.attemptLock();
    },
  };

  window.game = handle;
}

void boot();
