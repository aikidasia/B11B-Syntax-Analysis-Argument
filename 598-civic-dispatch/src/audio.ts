import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'paper_rustle'
  | 'card_snap'
  | 'stamp_thud'
  | 'chime_success'
  | 'alert_mismatch'
  | 'upgrade_fanfare';

class CivicAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.24,
      sfxVolume: 0.65,
      muteStorageKey: 'civic_dispatch_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/civic_bgm.mp3',
      paper_rustle: 'assets/audio/paper_rustle.wav',
      card_snap: 'assets/audio/card_snap.wav',
      stamp_thud: 'assets/audio/stamp_thud.wav',
      chime_success: 'assets/audio/chime_success.wav',
      alert_mismatch: 'assets/audio/alert_mismatch.wav',
      upgrade_fanfare: 'assets/audio/upgrade_fanfare.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.24, fadeMs: 600 });
    }
  }

  playSfx(key: SfxKey, opts?: { volume?: number; jitter?: number }): void {
    this.manager.unlock();
    this.manager.playSfx(key, {
      volume: opts?.volume ?? 0.72,
      jitter: opts?.jitter ?? 0.04,
    });
  }

  toggleMute(): boolean {
    this.manager.toggleMute();
    return this.manager.isMuted();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}

export const civicAudio = new CivicAudio();
