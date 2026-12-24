import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class ObservatoryAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'lens_of_inquiry_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.audio.load({
        bgm: 'assets/audio/observatory_bgm.mp3',
        lensClick: 'assets/audio/lens_click.wav',
        dialTick: 'assets/audio/dial_tick.wav',
        glitchFuzz: 'assets/audio/glitch_fuzz.wav',
        lockIn: 'assets/audio/lock_in.wav',
        uiClick: 'assets/audio/ui_click.wav',
      });
    } catch {
      // Audio failure must never block gameplay
    }
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  playLensClick(): void {
    this.audio.unlock();
    this.audio.playSfx('lensClick', { volume: 0.78, jitter: 0.04 });
  }

  playDialTick(): void {
    this.audio.unlock();
    this.audio.playSfx('dialTick', { volume: 0.52, jitter: 0.05 });
  }

  playGlitchFuzz(): void {
    this.audio.unlock();
    this.audio.playSfx('glitchFuzz', { volume: 0.72, jitter: 0.03 });
  }

  playLockIn(): void {
    this.audio.unlock();
    this.audio.playSfx('lockIn', { volume: 0.84 });
  }

  playUiClick(): void {
    this.audio.unlock();
    this.audio.playSfx('uiClick', { volume: 0.55, jitter: 0.03 });
  }

  toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}
