import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_newsroom.mp3',
  paper: 'assets/audio/sfx_paper.wav',
  stamp: 'assets/audio/sfx_stamp.wav',
  tick: 'assets/audio/sfx_tick.wav',
  toggle: 'assets/audio/sfx_toggle.wav',
  correct: 'assets/audio/sfx_correct.wav',
  error: 'assets/audio/sfx_error.wav',
  deadline: 'assets/audio/sfx_deadline.wav',
  press: 'assets/audio/sfx_press.wav',
};

export class DeskAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'fact_desk_audit_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.loadingPromise) {
      this.loadingPromise = this.manager
        .load(TRACKS)
        .then(() => {
          this.loaded = true;
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
          }
        })
        .catch(() => {
          // Audio load failure should never block gameplay
        });
    } else if (this.loaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 500 });
    }
  }

  public play(
    key: 'paper' | 'stamp' | 'tick' | 'toggle' | 'correct' | 'error' | 'deadline' | 'press',
    opts?: { volume?: number; rate?: number; jitter?: number; minGapMs?: number }
  ): void {
    if (!this.loaded) return;
    this.manager.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    this.manager.toggleMute();
    return this.manager.isMuted();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}
