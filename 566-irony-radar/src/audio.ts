import { createAudio } from '@pillowfort/web-kit/audio';

const TRACKS = {
  bgm: 'assets/audio/theater_groove.mp3',
  scan: 'assets/audio/sfx_scan.wav',
  correct: 'assets/audio/sfx_correct.wav',
  wrong: 'assets/audio/sfx_wrong.wav',
  spotlight: 'assets/audio/sfx_spotlight.wav',
  tick: 'assets/audio/sfx_tick.wav',
  curtain: 'assets/audio/sfx_curtain.wav',
  click: 'assets/audio/sfx_click.wav',
} as const;

export class SoundController {
  private audio = createAudio({
    bgmVolume: 0.36,
    sfxVolume: 0.68,
    muteStorageKey: 'irony_radar_muted',
    defaultSfxMinGapMs: 40,
  });
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmWanted = false;

  unlockAndPreload(): void {
    this.audio.unlock();
    if (!this.loadingPromise) {
      this.loadingPromise = this.audio
        .load(TRACKS)
        .then(() => {
          this.loaded = true;
          if (this.bgmWanted) {
            this.audio.playBgm('bgm', { loop: true, fadeMs: 350 });
          }
        })
        .catch(() => {
          // Ignore audio decode failures in restricted environments
        });
    }
  }

  startBgm(): void {
    this.bgmWanted = true;
    this.unlockAndPreload();
    if (this.loaded) {
      this.audio.playBgm('bgm', { loop: true, fadeMs: 350 });
    }
  }

  stopBgm(): void {
    this.bgmWanted = false;
    this.audio.stopBgm();
  }

  playScan(): void {
    this.unlockAndPreload();
    this.audio.playSfx('scan', { volume: 0.72, jitter: 0.04 });
  }

  playCorrect(streak: number): void {
    this.unlockAndPreload();
    const pitchBoost = Math.min(1.22, 1.0 + Math.max(0, streak - 1) * 0.035);
    this.audio.playSfx('correct', { volume: 0.85, rate: pitchBoost });
  }

  playWrong(): void {
    this.unlockAndPreload();
    this.audio.playSfx('wrong', { volume: 0.88, jitter: 0.05 });
  }

  playSpotlight(): void {
    this.unlockAndPreload();
    this.audio.playSfx('spotlight', { volume: 0.8 });
  }

  playTick(urgent: boolean): void {
    if (!this.loaded) return;
    this.audio.playSfx('tick', {
      volume: urgent ? 0.55 : 0.28,
      rate: urgent ? 1.18 : 0.95,
      minGapMs: 250,
    });
  }

  playCurtain(): void {
    this.unlockAndPreload();
    this.audio.playSfx('curtain', { volume: 0.85 });
  }

  playClick(): void {
    this.unlockAndPreload();
    this.audio.playSfx('click', { volume: 0.55, jitter: 0.03 });
  }

  toggleMute(): boolean {
    this.unlockAndPreload();
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}
