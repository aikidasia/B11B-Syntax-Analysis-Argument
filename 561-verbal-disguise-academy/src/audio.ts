import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'vault_clank'
  | 'streak'
  | 'xray'
  | 'error'
  | 'conveyor_tick'
  | 'click'
  | 'fanfare';

class GameAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'vda_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      bgm: 'assets/audio/bgm_detective.mp3',
      vault_clank: 'assets/audio/sfx_vault_clank.wav',
      streak: 'assets/audio/sfx_streak.wav',
      xray: 'assets/audio/sfx_xray.wav',
      error: 'assets/audio/sfx_error.wav',
      conveyor_tick: 'assets/audio/sfx_conveyor_tick.wav',
      click: 'assets/audio/sfx_click.wav',
      fanfare: 'assets/audio/sfx_fanfare.wav',
    });
  }

  unlockAndStartBgm(): void {
    void this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  playSfx(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.mgr.playSfx(key, opts);
  }

  toggleMute(): boolean {
    return this.mgr.toggleMute();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}

export const gameAudio = new GameAudio();
