import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'chisel'
  | 'slot'
  | 'unslot'
  | 'bloom'
  | 'constellation'
  | 'mixup'
  | 'compass'
  | 'click'
  | 'headline_ok';

class ExpeditionAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'root_shard_constellations_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/bgm_expedition.mp3',
      chisel: 'assets/audio/sfx_chisel.wav',
      slot: 'assets/audio/sfx_slot.wav',
      unslot: 'assets/audio/sfx_unslot.wav',
      bloom: 'assets/audio/sfx_bloom.wav',
      constellation: 'assets/audio/sfx_constellation.wav',
      mixup: 'assets/audio/sfx_mixup.wav',
      compass: 'assets/audio/sfx_compass.wav',
      click: 'assets/audio/sfx_click.wav',
      headline_ok: 'assets/audio/sfx_headline_ok.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 900 });
    }
  }

  playSfx(key: SfxKey, jitter = 0.04): void {
    this.manager.unlock();
    this.manager.playSfx(key, { jitter });
  }

  toggleMute(): boolean {
    this.manager.toggleMute();
    return this.manager.isMuted();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}

export const audio = new ExpeditionAudio();
