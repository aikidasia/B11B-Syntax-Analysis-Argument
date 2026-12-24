import Phaser from 'phaser';
import { VaultScene } from './scenes/VaultScene';
import { vaultStorage } from './systems/storageManager';
import { VaultOverlays } from './ui/overlays';
import type { GameHandle, RuleId } from './types';

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (k: string) => any } })?.renderNodes;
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

async function bootstrap(): Promise<void> {
  // Wait for offline OFL fonts before rendering canvas text
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => undefined);
  }

  await vaultStorage.hydrate();
  vaultStorage.startAutoSave();

  let currentVault = 1;
  const vaultScene = new VaultScene();

  const overlays = new VaultOverlays({
    onStart: () => {
      currentVault = 1;
      vaultScene.startVault(1, false);
    },
    onNextVault: () => {
      currentVault += 1;
      vaultScene.startVault(currentVault, true);
    },
    onRetry: () => {
      vaultScene.startVault(currentVault, false);
    },
    onLedgerToggle: (open) => {
      vaultScene.setPaused(open);
    },
  });

  vaultScene.setCallbacks({
    onSceneReady: () => {
      overlays.setReady();
    },
    onVaultCleared: (vaultNum, vaultName, score, accuracyPct) => {
      overlays.showVaultCleared(vaultNum, vaultName, score, accuracyPct);
    },
    onGameOver: (reason, score, highScore, welds) => {
      overlays.showGameOver(reason, score, highScore, welds);
    },
    onOpenLedger: () => {
      overlays.openLedger(null);
    },
  });

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#08121c',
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
    scene: [vaultScene],
  };

  const game = new Phaser.Game(config);

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    vaultScene.setPaused(true);
  });
  game.canvas?.addEventListener('webglcontextrestored', () => {
    vaultScene.setPaused(overlays.isLedgerOpen());
  });

  // Expose typed window.game handle for deterministic simulation & playtesting
  const handle: GameHandle = {
    get state() {
      return vaultScene.getStateSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const stepDt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        vaultScene.stepSimulation(stepDt);
      }
    },
    pause() {
      vaultScene.setPaused(true);
    },
    resume() {
      vaultScene.setPaused(false);
    },
    startVault(vaultNumber = 1) {
      overlays.hideAll();
      currentVault = vaultNumber;
      vaultScene.startVault(vaultNumber, false);
    },
    routeGate(rule: RuleId) {
      return vaultScene.routeGate(rule);
    },
    triggerChrono() {
      return vaultScene.triggerChrono();
    },
    triggerOverdrive() {
      vaultScene.triggerOverdrive();
    },
  };

  window.game = handle;
}

void bootstrap();
