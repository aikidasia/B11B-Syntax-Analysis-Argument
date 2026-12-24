import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'tumbler_click'
  | 'bridge_snap'
  | 'vault_unlock'
  | 'error_clank'
  | 'rust_crack'
  | 'rust_scramble';

export class VaultAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.72,
      muteStorageKey: 'analogy_vault_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/vault_bgm.mp3',
      tumbler_click: 'assets/audio/tumbler_click.wav',
      bridge_snap: 'assets/audio/bridge_snap.wav',
      vault_unlock: 'assets/audio/vault_unlock.wav',
      error_clank: 'assets/audio/error_clank.wav',
      rust_crack: 'assets/audio/rust_crack.wav',
      rust_scramble: 'assets/audio/rust_scramble.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  playSfx(key: SfxKey, rate = 1.0): void {
    this.manager.unlock();
    this.manager.playSfx(key, {
      rate,
      jitter: key === 'tumbler_click' ? 0.05 : 0.02,
      minGapMs: key === 'tumbler_click' ? 35 : 80,
    });
  }

  toggleMute(): boolean {
    const next = !this.manager.isMuted();
    this.manager.setMuted(next);
    return next;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
