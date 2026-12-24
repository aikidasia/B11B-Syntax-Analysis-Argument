import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_newsroom.mp3',
  paper: 'assets/audio/paper_rustle.wav',
  linkHum: 'assets/audio/link_hum.wav',
  linkSnap: 'assets/audio/link_snap.wav',
  error: 'assets/audio/typewriter_err.wav',
  stamp: 'assets/audio/stamp_slam.wav',
  flashlight: 'assets/audio/flashlight_click.wav',
  decode: 'assets/audio/decode_correct.wav',
  press: 'assets/audio/press_chime.wav',
};

export class VaultAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.78,
      muteStorageKey: 'allusion_vault_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load(TRACKS);
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      void this.preload().then(() => {
        if (!this.manager.isMuted()) {
          this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
        }
      });
    }
  }

  playPaper(): void {
    this.manager.playSfx('paper', { volume: 0.7, jitter: 0.08 });
  }

  playLinkHum(): void {
    this.manager.playSfx('linkHum', { volume: 0.65, jitter: 0.06 });
  }

  playLinkSnap(): void {
    this.manager.playSfx('linkSnap', { volume: 0.85, jitter: 0.04 });
  }

  playError(): void {
    this.manager.playSfx('error', { volume: 0.9, jitter: 0.03 });
  }

  playStamp(): void {
    this.manager.playSfx('stamp', { volume: 0.95, jitter: 0.02 });
  }

  playFlashlight(): void {
    this.manager.playSfx('flashlight', { volume: 0.8, jitter: 0.04 });
  }

  playDecode(): void {
    this.manager.playSfx('decode', { volume: 0.85 });
  }

  playPress(): void {
    this.manager.playSfx('press', { volume: 0.85 });
  }

  toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    if (!muted && this.bgmStarted) {
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 300 });
    }
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
