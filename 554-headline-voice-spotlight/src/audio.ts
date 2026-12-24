import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'pickup'
  | 'snap'
  | 'spotlight'
  | 'stamp'
  | 'approved'
  | 'error'
  | 'teletype'
  | 'click';

class NewsroomAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      muteStorageKey: 'headline_voice_spotlight_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/newsroom_bgm.mp3',
      pickup: 'assets/audio/sfx_pickup.wav',
      snap: 'assets/audio/sfx_snap.wav',
      spotlight: 'assets/audio/sfx_spotlight.wav',
      stamp: 'assets/audio/sfx_stamp.wav',
      approved: 'assets/audio/sfx_approved.wav',
      error: 'assets/audio/sfx_error.wav',
      teletype: 'assets/audio/sfx_teletype.wav',
      click: 'assets/audio/sfx_click.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 500 });
    }
  }

  public play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.manager.unlock();
    this.manager.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    return this.manager.toggleMute();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}

export const newsroomAudio = new NewsroomAudio();
