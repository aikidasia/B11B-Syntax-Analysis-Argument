import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/workshop_bgm.mp3',
  lift_up: 'assets/audio/lift_up.wav',
  lift_down: 'assets/audio/lift_down.wav',
  comma_snap: 'assets/audio/comma_snap.wav',
  toggle_click: 'assets/audio/toggle_click.wav',
  stamp_success: 'assets/audio/stamp_success.wav',
  stamp_error: 'assets/audio/stamp_error.wav',
  wind_gust: 'assets/audio/wind_gust.wav',
  rush_fanfare: 'assets/audio/rush_fanfare.wav',
  upgrade_buy: 'assets/audio/upgrade_buy.wav',
};

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.68,
      muteStorageKey: 'clause_crane_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.audio.load(TRACKS);
    } catch {
      // Ignore load errors in headless environments
    }
  }

  public unlockAndStartBgm(): void {
    void this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public playSfx(key: keyof typeof TRACKS, volume = 0.72, jitter = 0.04): void {
    this.audio.playSfx(key, { volume, jitter });
  }

  public toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
