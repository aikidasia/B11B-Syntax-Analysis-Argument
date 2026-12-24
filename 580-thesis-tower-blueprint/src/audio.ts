import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS = {
  bgm: 'assets/audio/bgm_drafting.mp3',
  swoosh: 'assets/audio/sfx_swoosh.wav',
  snap: 'assets/audio/sfx_snap.wav',
  buzzer: 'assets/audio/sfx_buzzer.wav',
  cable: 'assets/audio/sfx_cable.wav',
  complete: 'assets/audio/sfx_complete.wav',
  click: 'assets/audio/sfx_click.wav',
} as const;

export class SoundController {
  private audio: AudioManager;
  private loadingPromise: Promise<void> | null = null;
  private tracksReady = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.72,
      muteStorageKey: 'thesis_tower_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async unlockAndStartBgm(): Promise<void> {
    try {
      await this.audio.unlock();
      if (!this.loadingPromise) {
        this.loadingPromise = this.audio
          .load(TRACKS)
          .then(() => {
            this.tracksReady = true;
          })
          .catch(() => {
            // Keep tracksReady false if loading fails
          });
      }
      await this.loadingPromise;
      if (this.tracksReady && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
      }
    } catch {
      // Ignore audio errors in restricted environments
    }
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    if (!muted && this.tracksReady && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 300 });
    }
    return muted;
  }

  playClick(): void {
    if (!this.tracksReady) return;
    this.audio.playSfx('click', { volume: 0.45, jitter: 0.06 });
  }

  playSwoosh(): void {
    if (!this.tracksReady) return;
    this.audio.playSfx('swoosh', { volume: 0.65, jitter: 0.08 });
  }

  playSnap(): void {
    if (!this.tracksReady) return;
    this.audio.playSfx('snap', { volume: 0.78, jitter: 0.05 });
  }

  playBuzzer(): void {
    if (!this.tracksReady) return;
    this.audio.playSfx('buzzer', { volume: 0.65, jitter: 0.03 });
  }

  playCable(): void {
    if (!this.tracksReady) return;
    this.audio.playSfx('cable', { volume: 0.72, jitter: 0.04 });
  }

  playComplete(): void {
    if (!this.tracksReady) return;
    this.audio.playSfx('complete', { volume: 0.82 });
  }
}
