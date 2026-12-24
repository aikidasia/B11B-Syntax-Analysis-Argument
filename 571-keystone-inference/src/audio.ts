import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'click'
  | 'keystone'
  | 'zap'
  | 'shatter'
  | 'lock'
  | 'collapse'
  | 'blocked';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_cosmos.mp3',
  click: 'assets/audio/sfx_click.wav',
  keystone: 'assets/audio/sfx_keystone.wav',
  zap: 'assets/audio/sfx_zap.wav',
  shatter: 'assets/audio/sfx_shatter.wav',
  lock: 'assets/audio/sfx_lock.wav',
  collapse: 'assets/audio/sfx_collapse.wav',
  blocked: 'assets/audio/sfx_blocked.wav',
};

export class GameAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'keystone_inference_mute',
      defaultSfxMinGapMs: 40,
    });
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.loaded) {
      this.loaded = true;
      void this.mgr.load(TRACKS).then(() => {
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 650 });
        }
      });
    } else if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 650 });
    }
  }

  public play(key: SfxKey, opts?: { volume?: number; jitter?: number }): void {
    this.mgr.unlock();
    this.mgr.playSfx(key, {
      volume: opts?.volume ?? 0.75,
      jitter: opts?.jitter ?? 0.04,
    });
  }

  public toggleMute(): boolean {
    this.mgr.unlock();
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
