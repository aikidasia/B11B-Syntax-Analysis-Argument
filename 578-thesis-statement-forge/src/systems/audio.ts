import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxName = 'snap' | 'click' | 'unlock' | 'bounce' | 'chisel' | 'stamp' | 'fanfare';

export class ForgeAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'thesis_forge_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load({
        bgm: 'assets/audio/workshop_bgm.mp3',
        snap: 'assets/audio/snap.wav',
        click: 'assets/audio/click.wav',
        unlock: 'assets/audio/unlock.wav',
        bounce: 'assets/audio/bounce.wav',
        chisel: 'assets/audio/chisel.wav',
        stamp: 'assets/audio/stamp.wav',
        fanfare: 'assets/audio/fanfare.wav',
      });
    } catch {
      // Audio decode failures should never block gameplay
    }
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  play(name: SfxName, opts?: { rate?: number; jitter?: number; volume?: number }): void {
    this.manager.unlock();
    this.manager.playSfx(name, {
      volume: opts?.volume ?? 0.85,
      rate: opts?.rate ?? 1,
      jitter: opts?.jitter ?? 0.04,
    });
  }

  toggleMute(): boolean {
    const next = this.manager.toggleMute();
    return next;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
