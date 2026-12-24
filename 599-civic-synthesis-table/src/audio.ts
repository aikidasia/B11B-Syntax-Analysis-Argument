import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS = {
  bgm: 'assets/audio/bgm_assembly.mp3',
  click: 'assets/audio/sfx_click.wav',
  link: 'assets/audio/sfx_link.wav',
  reconcile: 'assets/audio/sfx_reconcile.wav',
  gavel: 'assets/audio/sfx_gavel.wav',
  token: 'assets/audio/sfx_token.wav',
  dominance: 'assets/audio/sfx_dominance.wav',
  rebuttalHit: 'assets/audio/sfx_rebuttal_hit.wav',
  error: 'assets/audio/sfx_error.wav',
  victory: 'assets/audio/sfx_victory.wav',
  defeat: 'assets/audio/sfx_defeat.wav',
} as const;

export type SfxKey = Exclude<keyof typeof TRACKS, 'bgm'>;

class CivicAudio {
  private mgr: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'civic_synthesis_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.loadingPromise) {
      this.loadingPromise = this.mgr.load(TRACKS).then(() => {
        this.loaded = true;
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.mgr.playBgm('bgm', { loop: true, fadeMs: 600 });
        }
      });
    } else if (this.loaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, fadeMs: 400 });
    }
  }

  public playSfx(key: SfxKey, rate = 1.0): void {
    this.mgr.unlock();
    if (!this.loaded) {
      this.unlockAndStartBgm();
      return;
    }
    this.mgr.playSfx(key, { rate, jitter: 0.03 });
  }

  public toggleMute(): boolean {
    const next = this.mgr.toggleMute();
    return next;
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }
}

export const civicAudio = new CivicAudio();
