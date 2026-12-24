import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'paper_pickup'
  | 'paper_place'
  | 'chime_correct'
  | 'thud_wrong'
  | 'scale_balance'
  | 'gavel_slam'
  | 'stamp'
  | 'ui_click';

const AUDIO_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_courtroom.mp3',
  paper_pickup: 'assets/audio/sfx_paper_pickup.wav',
  paper_place: 'assets/audio/sfx_paper_place.wav',
  chime_correct: 'assets/audio/sfx_chime_correct.wav',
  thud_wrong: 'assets/audio/sfx_thud_wrong.wav',
  scale_balance: 'assets/audio/sfx_scale_balance.wav',
  gavel_slam: 'assets/audio/sfx_gavel_slam.wav',
  stamp: 'assets/audio/sfx_stamp.wav',
  ui_click: 'assets/audio/sfx_ui_click.wav'
};

export class CourtroomAudio {
  private manager: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.78,
      muteStorageKey: 'gavel_of_reason_muted',
      defaultSfxMinGapMs: 35
    });
  }

  public unlockAndLoad(): void {
    this.manager.unlock();
    if (!this.loadingPromise) {
      this.loadingPromise = this.manager
        .load(AUDIO_TRACKS)
        .then(() => {
          this.loaded = true;
          if (!this.bgmStarted && !this.manager.isMuted()) {
            this.startBgm();
          }
        })
        .catch(() => {
          // Audio load failure should never block gameplay
        });
    } else if (this.loaded && !this.bgmStarted && !this.manager.isMuted()) {
      this.startBgm();
    }
  }

  public startBgm(): void {
    if (!this.loaded || this.bgmStarted) return;
    this.bgmStarted = true;
    this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
  }

  public playSfx(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.loaded) return;
    this.manager.playSfx(key, {
      volume: opts?.volume ?? 0.85,
      rate: opts?.rate ?? 1,
      jitter: opts?.jitter ?? 0.04
    });
  }

  public toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    if (!muted && this.loaded && !this.bgmStarted) {
      this.startBgm();
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public dispose(): void {
    this.manager.dispose();
  }
}
