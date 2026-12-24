import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS = {
  bgm: 'assets/audio/studio_bgm.mp3',
  snap: 'assets/audio/sfx_snap.wav',
  pickup: 'assets/audio/sfx_pickup.wav',
  bugged: 'assets/audio/sfx_bugged.wav',
  fixed: 'assets/audio/sfx_fixed.wav',
  hint: 'assets/audio/sfx_hint.wav',
} as const;

export type SfxKey = Exclude<keyof typeof TRACKS, 'bgm'>;

export class StudioAudio {
  private mgr: AudioManager;
  private loadPromise: Promise<void> | null = null;
  private ready = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.85,
      muteStorageKey: 'modifier_rescue_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async initAndUnlock(): Promise<void> {
    this.mgr.unlock();
    if (!this.loadPromise) {
      this.loadPromise = this.mgr.load(TRACKS).then(() => {
        this.ready = true;
      });
    }
    await this.loadPromise;
    if (!this.bgmStarted && !this.mgr.isMuted()) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 400 });
    }
  }

  playSfx(key: SfxKey): void {
    this.mgr.unlock();
    if (!this.ready) {
      // Trigger load in background; avoid firing an unmapped key before load completes
      void this.initAndUnlock();
      return;
    }
    const jitter = key === 'snap' || key === 'pickup' ? 0.08 : 0.02;
    this.mgr.playSfx(key, { jitter });
  }

  toggleMute(): boolean {
    const muted = this.mgr.toggleMute();
    if (!muted && !this.bgmStarted && this.ready) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 250 });
    }
    return muted;
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
