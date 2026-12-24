import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class NoirAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'unreliable_narrator_mute',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    await this.manager.load({
      bgm: 'assets/audio/noir_bgm.mp3',
      pin: 'assets/audio/sfx_pin.wav',
      rustle: 'assets/audio/sfx_rustle.wav',
      alarm: 'assets/audio/sfx_alarm.wav',
      stamp: 'assets/audio/sfx_stamp.wav',
      wrong: 'assets/audio/sfx_wrong.wav',
      complete: 'assets/audio/sfx_complete.wav',
    });
    this.loaded = true;
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted && this.loaded) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 650 });
    }
  }

  playPin(): void {
    this.manager.unlock();
    this.manager.playSfx('pin', { volume: 0.65, jitter: 0.08 });
  }

  playRustle(): void {
    this.manager.unlock();
    this.manager.playSfx('rustle', { volume: 0.55, jitter: 0.1 });
  }

  playAlarm(): void {
    this.manager.unlock();
    this.manager.playSfx('alarm', { volume: 0.78 });
  }

  playStamp(): void {
    this.manager.unlock();
    this.manager.playSfx('stamp', { volume: 0.85 });
  }

  playWrong(): void {
    this.manager.unlock();
    this.manager.playSfx('wrong', { volume: 0.6 });
  }

  playComplete(): void {
    this.manager.unlock();
    this.manager.playSfx('complete', { volume: 0.8 });
  }

  toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  dispose(): void {
    this.manager.dispose();
  }
}
