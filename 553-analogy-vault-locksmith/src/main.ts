import Phaser from 'phaser';
import { VaultAudio } from './audio';
import { VaultController } from './game/VaultController';
import { VaultScene } from './scene/VaultScene';
import { VaultUI } from './ui/VaultUI';
import type { AnalogyTypeId } from './types';

async function boot(): Promise<void> {
  // Await offline @font-face fonts so typography renders crisply immediately
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const audio = new VaultAudio();
  void audio.init();

  const controller = new VaultController(audio);
  void controller.loadRecords();

  const vaultScene = new VaultScene();
  vaultScene.setController(controller);

  const container = document.getElementById('game-container')!;
  const uiRoot = document.getElementById('ui-root')!;

  const phaserGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#120f0c',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [vaultScene],
  });

  // Handle WebGL context loss gracefully
  phaserGame.canvas?.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
  });

  // Mount diegetic brass-vault UI
  new VaultUI(uiRoot, controller);

  // Optional hardware gamepad polling (D-pad up/down rotates tumbler, A locks, B toggles hints)
  let prevButtons: boolean[] = [];
  const pollGamepad = () => {
    const pads = navigator.getGamepads?.();
    const gp = pads ? pads[0] : null;
    if (gp) {
      const pressed = gp.buttons.map((b) => b.pressed);
      const justPressed = (idx: number) => pressed[idx] && !prevButtons[idx];
      const snap = controller.getSnapshot();
      if (snap.screen === 'title' && (justPressed(0) || justPressed(9))) {
        controller.startGame();
      } else if (snap.screen === 'playing') {
        if (justPressed(12)) controller.rotateTumbler(-1);
        if (justPressed(13)) controller.rotateTumbler(1);
        if (justPressed(0)) {
          if (snap.step === 'tumbler') controller.lockTumbler();
        }
        if (justPressed(3)) controller.toggleTutorial();
      } else if (snap.screen === 'gameover' && justPressed(0)) {
        controller.startGame();
      }
      prevButtons = pressed;
    }
    requestAnimationFrame(pollGamepad);
  };
  requestAnimationFrame(pollGamepad);

  // Expose typed window.game handle for deterministic testing and inspection
  window.game = {
    get state() {
      return controller.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        controller.stepTime(dt);
      }
    },
    pause() {
      controller.setPaused(true);
      phaserGame.scene.pause('VaultScene');
    },
    resume() {
      controller.setPaused(false);
      phaserGame.scene.resume('VaultScene');
    },
    startGame() {
      controller.startGame();
    },
    selectBridge(typeId: AnalogyTypeId) {
      controller.selectBridge(typeId);
    },
    rotateTumbler(delta: number) {
      controller.rotateTumbler(delta);
    },
    lockTumbler() {
      controller.lockTumbler();
    },
    toggleTutorial() {
      controller.toggleTutorial();
    },
    toggleMute() {
      controller.toggleMute();
    },
    endSession() {
      controller.endSession();
    },
  };
}

void boot();
