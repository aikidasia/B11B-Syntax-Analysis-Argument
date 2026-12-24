import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { BookshopAudio } from './audio';
import { BookshopScene } from './scenes/BookshopScene';
import { OverlayUI } from './ui/OverlayUI';
import type { GameHandle, GenreId, HudSnapshot, PowerUpId } from './types';

async function bootstrap(): Promise<void> {
  // Wait for local Spectral fonts to load before rendering canvas typography
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness fallback
    }
  }

  const audio = new BookshopAudio();
  void audio.preload();

  const overlay = new OverlayUI();
  overlay.setMutedLabel(audio.isMuted());

  let bestScore = await loadState<number>('curators_rail_best_score', 0);
  if (!Number.isFinite(bestScore) || bestScore < 0) {
    bestScore = 0;
  }

  const scene = new BookshopScene();

  let latestSnapshot: HudSnapshot = {
    screen: 'title',
    score: 0,
    bestScore,
    streak: 0,
    multiplier: 1,
    bestStreak: 0,
    wave: 1,
    lives: 5,
    maxLives: 5,
    shelvedCount: 0,
    mistakesCount: 0,
    queueCount: 0,
    overflowRatio: 0,
    pauseLockSeconds: 0,
    selectedGenre: 'memoir',
    powerUps: { cat: 1, magnify: 1, magnet: 1, catActiveSeconds: 0 },
    activeBook: null,
  };

  scene.configure(
    audio,
    {
      onHudUpdate: (snap) => {
        latestSnapshot = snap;
        overlay.render(snap);
        syncWindowGame();
      },
      onToast: (msg, kind, durationMs) => {
        overlay.showToast(msg, kind, durationMs);
      },
      onBestScore: (nextBest) => {
        bestScore = Math.max(bestScore, nextBest);
        void saveState('curators_rail_best_score', bestScore);
      },
    },
    bestScore,
  );

  // Wire UI overlay events to scene
  overlay.on('start', () => {
    scene.startNewShift();
  });
  overlay.on('restart', () => {
    scene.startNewShift();
  });
  overlay.on('toggleMute', () => {
    const muted = audio.toggleMute();
    overlay.setMutedLabel(muted);
  });
  overlay.on('clueClick', (clueId) => {
    scene.handleClueClick(clueId);
  });
  overlay.on('powerUp', (id: PowerUpId) => {
    scene.triggerPowerUp(id);
  });
  overlay.on('routeGenre', (genre: GenreId) => {
    scene.routeActiveBookTo(genre);
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#23140c',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (ev) => {
        ev.preventDefault();
        scene.setPaused(true);
      });
      canvas.addEventListener('webglcontextrestored', () => {
        scene.setPaused(false);
      });
    }
  });

  // Periodic & tab-close auto-save of lifetime best score
  registerAutoSave(
    () => ({
      curators_rail_best_score: Math.max(bestScore, latestSnapshot.bestScore),
    }),
    { intervalMs: 12000 },
  );

  const handle: GameHandle = {
    state: {
      screen: 'title',
      score: 0,
      bestScore,
      lives: 5,
      streak: 0,
      multiplier: 1,
      wave: 1,
      shelvedCount: 0,
      queueCount: 0,
      selectedGenre: 'memoir',
      activeBookGenre: null,
      player: { x: 400, y: 360 },
      powerUps: { cat: 1, magnify: 1, magnet: 1, catActiveSeconds: 0 },
    },
    sim(seconds: number) {
      scene.sim(seconds);
      syncWindowGame();
    },
    pause() {
      scene.setPaused(true);
    },
    resume() {
      scene.setPaused(false);
    },
    routeTo(genre: GenreId) {
      scene.routeActiveBookTo(genre);
      syncWindowGame();
    },
    triggerPowerUp(id: PowerUpId) {
      scene.triggerPowerUp(id);
      syncWindowGame();
    },
    startGame() {
      scene.startNewShift();
      syncWindowGame();
    },
  };

  function syncWindowGame(): void {
    handle.state.screen = latestSnapshot.screen;
    handle.state.score = latestSnapshot.score;
    handle.state.bestScore = latestSnapshot.bestScore;
    handle.state.lives = latestSnapshot.lives;
    handle.state.streak = latestSnapshot.streak;
    handle.state.multiplier = latestSnapshot.multiplier;
    handle.state.wave = latestSnapshot.wave;
    handle.state.shelvedCount = latestSnapshot.shelvedCount;
    handle.state.queueCount = latestSnapshot.queueCount;
    handle.state.selectedGenre = latestSnapshot.selectedGenre;
    handle.state.activeBookGenre = latestSnapshot.activeBook?.entry.genre ?? null;
    handle.state.player = scene.getGatePosition();
    handle.state.powerUps = { ...latestSnapshot.powerUps };
  }

  window.game = handle;
}

void bootstrap();
