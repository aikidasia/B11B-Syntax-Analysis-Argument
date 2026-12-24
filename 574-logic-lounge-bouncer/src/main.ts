import Phaser from 'phaser';
import { LoungeScene } from './scenes/LoungeScene';
import { HudController } from './ui/HudController';
import { SoundController } from './audio';
import { VerdictId } from './types';

async function boot(): Promise<void> {
  // Wait for local OFL fonts to finish loading so Canvas text renders cleanly
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const soundCtrl = new SoundController();
  soundCtrl.preload();

  const loungeScene = new LoungeScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#0b081b',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      roundPixels: false,
    },
    scene: [loungeScene],
  });

  // Pass soundCtrl once scene starts
  game.scene.start('LoungeScene', { soundCtrl });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Initialize diegetic HTML/CSS HUD controller
  new HudController(loungeScene, soundCtrl);

  // Expose deterministic window.game handle for playtesting & debugging
  window.game = {
    get state() {
      return loungeScene.getExposedState();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        loungeScene.stepSim(dt);
      }
    },
    pause() {
      loungeScene.setPaused(true);
    },
    resume() {
      loungeScene.setPaused(false);
    },
    startGame() {
      loungeScene.startNewShift();
    },
    submitVerdict(verdict: VerdictId) {
      loungeScene.submitVerdict(verdict);
    },
  };

  // Optional hardware gamepad support (A = Admit, B/X/Y/LB/RB/LT = 6 Fallacies)
  const prevButtons: boolean[] = [];
  const pollGamepad = (): void => {
    const pads = navigator.getGamepads?.();
    const pad = pads?.[0];
    if (pad) {
      const map: Record<number, VerdictId | 'start'> = {
        0: 'valid', // A -> Admit / Start
        1: 'strawman', // B
        2: 'ad_hominem', // X
        3: 'slippery_slope', // Y
        4: 'bandwagon', // LB
        5: 'false_dilemma', // RB
        6: 'circular_reasoning', // LT
      };
      for (const [idxStr, action] of Object.entries(map)) {
        const idx = Number(idxStr);
        const pressed = Boolean(pad.buttons[idx]?.pressed);
        if (pressed && !prevButtons[idx]) {
          const st = loungeScene.getExposedState();
          if (st.screen === 'title' || st.screen === 'gameover') {
            if (idx === 0) loungeScene.startNewShift();
          } else if (action !== 'start') {
            loungeScene.submitVerdict(action);
          }
        }
        prevButtons[idx] = pressed;
      }
    }
    requestAnimationFrame(pollGamepad);
  };
  requestAnimationFrame(pollGamepad);
}

boot();
