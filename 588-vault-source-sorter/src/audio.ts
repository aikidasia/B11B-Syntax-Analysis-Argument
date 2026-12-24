import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'chime'
  | 'pair_fanfare'
  | 'paper_stack'
  | 'buzz_thud'
  | 'lens_click'
  | 'ui_tap';

class ArchivalAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'vault_source_sorter_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load({
        bgm: 'assets/audio/vault_bgm.mp3',
        chime: 'assets/audio/chime.wav',
        pair_fanfare: 'assets/audio/pair_fanfare.wav',
        paper_stack: 'assets/audio/paper_stack.wav',
        buzz_thud: 'assets/audio/buzz_thud.wav',
        lens_click: 'assets/audio/lens_click.wav',
        ui_tap: 'assets/audio/ui_tap.wav',
      });
    } catch {
      // Non-fatal in headless/offline environments
    }
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  play(key: SfxKey, volume = 0.75, jitter = 0.04): void {
    this.manager.unlock();
    this.manager.playSfx(key, { volume, jitter });
  }

  toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}

export const audio = new ArchivalAudio();
