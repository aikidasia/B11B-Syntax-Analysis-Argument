import Phaser from 'phaser';
import { TransitScene } from './scenes/TransitScene';
import { TransitAudio } from './systems/audio';
import { loadRecords, persistRunRecords } from './systems/storage';
import { HudController } from './ui/hudController';
import { SaveData } from './types';

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (k: string) => Record<string, unknown> } })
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
  texturer.run = function (ctx, go, el) {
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

async function bootstrap(): Promise<void> {
  // Ensure offline ChakraPetch font is ready before drawing canvas text
  try {
    await document.fonts.ready;
  } catch {
    // Fallback gracefully if fonts API is unavailable
  }

  const audio = new TransitAudio();
  void audio.preload();

  let records: SaveData = await loadRecords();

  const scene = new TransitScene();
  scene.bindServices(audio, records);

  const hud = new HudController({
    onStart: () => scene.startNewRun(),
    onPlayAgain: () => scene.startNewRun(),
    onToggleMute: () => {
      audio.toggleMute();
      // Force immediate HUD label sync
      scene.updateRecords(records);
    },
    onTogglePause: () => scene.togglePause(),
    onResume: () => scene.resumeGame(),
    onRestartFromPause: () => scene.startNewRun(),
  });

  scene.bus.on('ready', () => {
    hud.setReady();
  });

  scene.bus.on('hud', (snapshot) => {
    hud.render(snapshot);
  });

  scene.bus.on('runEnded', async ({ score, won, timeLeft }) => {
    records = await persistRunRecords(records, score, won, timeLeft);
    scene.updateRecords(records);
  });

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#0b111b',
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
      postBoot: (game) => {
        enableTileSpriteHardwareRepeat(game);
        const canvas = game.canvas;
        if (canvas) {
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
          });
        }
      },
    },
    scene: [scene],
  };

  new Phaser.Game(config);

  // Expose deterministic handle for automated playtesting and debugging
  window.game = {
    get state() {
      return scene.getPublicState();
    },
    sim(seconds: number) {
      scene.sim(seconds);
    },
    pause() {
      scene.pauseGame();
    },
    resume() {
      scene.resumeGame();
    },
    startRun() {
      scene.startNewRun();
    },
    solveNextSegment() {
      return scene.solveNextSegment();
    },
  };
}

void bootstrap();
