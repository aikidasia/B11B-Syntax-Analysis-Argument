import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export class SoundController {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'tlh_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/bgm_highway.mp3',
      snap: 'assets/audio/sfx_snap.wav',
      whoosh: 'assets/audio/sfx_whoosh.wav',
      uturn: 'assets/audio/sfx_uturn.wav',
      roadblockAppear: 'assets/audio/sfx_roadblock_appear.wav',
      roadblockClear: 'assets/audio/sfx_roadblock_clear.wav',
      streak: 'assets/audio/sfx_streak.wav',
      click: 'assets/audio/sfx_click.wav',
      complete: 'assets/audio/sfx_complete.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    return this.manager.toggleMute();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public playSnap(): void {
    this.manager.playSfx('snap', { volume: 0.8 });
  }

  public playWhoosh(): void {
    this.manager.playSfx('whoosh', { volume: 0.65, jitter: 0.06 });
  }

  public playUturn(): void {
    this.manager.playSfx('uturn', { volume: 0.72 });
  }

  public playRoadblockAppear(): void {
    this.manager.playSfx('roadblockAppear', { volume: 0.65 });
  }

  public playRoadblockClear(): void {
    this.manager.playSfx('roadblockClear', { volume: 0.8 });
  }

  public playStreak(): void {
    this.manager.playSfx('streak', { volume: 0.78 });
  }

  public playClick(): void {
    this.manager.playSfx('click', { volume: 0.48, jitter: 0.04 });
  }

  public playComplete(): void {
    this.manager.playSfx('complete', { volume: 0.82 });
  }
}
