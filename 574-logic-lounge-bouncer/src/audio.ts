import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'logic_lounge_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/lounge_bgm.mp3',
      stamp: 'assets/audio/sfx_stamp.wav',
      admit: 'assets/audio/sfx_admit.wav',
      eject: 'assets/audio/sfx_eject.wav',
      error: 'assets/audio/sfx_error.wav',
      combo: 'assets/audio/sfx_combo.wav',
      click: 'assets/audio/sfx_click.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  playStamp(): void {
    this.audio.playSfx('stamp', { volume: 0.85, jitter: 0.06 });
  }

  playAdmit(): void {
    this.audio.playSfx('admit', { volume: 0.72, jitter: 0.04 });
  }

  playEject(): void {
    this.audio.playSfx('eject', { volume: 0.7, jitter: 0.05 });
  }

  playError(): void {
    this.audio.playSfx('error', { volume: 0.75, jitter: 0.03 });
  }

  playCombo(): void {
    this.audio.playSfx('combo', { volume: 0.75, jitter: 0.03 });
  }

  playClick(): void {
    this.audio.playSfx('click', { volume: 0.55, jitter: 0.05 });
  }

  toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  dispose(): void {
    this.audio.dispose();
  }
}
