import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxName =
  | 'click'
  | 'stamp'
  | 'correct'
  | 'error'
  | 'page_flip'
  | 'tick'
  | 'publish';

const SFX_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/newsroom_bgm.mp3',
  click: 'assets/audio/sfx_click.wav',
  stamp: 'assets/audio/sfx_stamp.wav',
  correct: 'assets/audio/sfx_correct.wav',
  error: 'assets/audio/sfx_error.wav',
  page_flip: 'assets/audio/sfx_page_flip.wav',
  tick: 'assets/audio/sfx_tick.wav',
  publish: 'assets/audio/sfx_publish.wav',
};

export class SoundManager {
  private audio: AudioManager;
  private loadingPromise: Promise<void> | null = null;
  private ready = false;
  private startedBgm = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'newsroom_special_issue_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async unlockAndStart(): Promise<void> {
    try {
      await this.audio.unlock();
      if (!this.loadingPromise) {
        this.loadingPromise = this.audio.load(SFX_TRACKS).then(() => {
          this.ready = true;
        });
      }
      await this.loadingPromise;
      if (!this.startedBgm) {
        this.startedBgm = true;
        this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      }
    } catch {
      // Ignore audio unlock errors in headless environments
    }
  }

  play(name: SfxName, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.ready) {
      void this.unlockAndStart();
      return;
    }
    try {
      this.audio.playSfx(name, {
        volume: opts?.volume ?? 0.75,
        rate: opts?.rate ?? 1,
        jitter: opts?.jitter ?? 0.04,
      });
    } catch {
      // Safe no-op if audio not yet unlocked
    }
  }

  toggleMute(): boolean {
    const next = this.audio.toggleMute();
    return next;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  dispose(): void {
    this.audio.dispose();
  }
}
