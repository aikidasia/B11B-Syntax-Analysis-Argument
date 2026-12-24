import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import type { RegisterTier } from './types';

export class StudioAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'tone_tuner_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/studio_bgm.mp3',
      select: 'assets/audio/sfx_select.wav',
      dial_0: 'assets/audio/sfx_dial_0.wav',
      dial_1: 'assets/audio/sfx_dial_1.wav',
      dial_2: 'assets/audio/sfx_dial_2.wav',
      lock: 'assets/audio/sfx_lock.wav',
      clash: 'assets/audio/sfx_clash.wav',
      pulse: 'assets/audio/sfx_pulse.wav',
      slang_shift: 'assets/audio/sfx_slang_shift.wav',
      publish: 'assets/audio/sfx_publish.wav',
      unlock: 'assets/audio/sfx_unlock.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 400 });
    }
  }

  public playSelect(): void {
    this.manager.playSfx('select', { volume: 0.65, jitter: 0.04 });
  }

  public playDial(tier: RegisterTier): void {
    this.manager.playSfx(`dial_${tier}`, { volume: 0.72, jitter: 0.02 });
  }

  public playLock(): void {
    this.manager.playSfx('lock', { volume: 0.7 });
  }

  public playClash(): void {
    this.manager.playSfx('clash', { volume: 0.68 });
  }

  public playPulse(): void {
    this.manager.playSfx('pulse', { volume: 0.62 });
  }

  public playSlangShift(): void {
    this.manager.playSfx('slang_shift', { volume: 0.82 });
  }

  public playPublish(): void {
    this.manager.playSfx('publish', { volume: 0.84 });
  }

  public playUnlock(): void {
    this.manager.playSfx('unlock', { volume: 0.88 });
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    return this.manager.toggleMute();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}
