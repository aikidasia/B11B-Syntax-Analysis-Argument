import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'paper_slide'
  | 'brass_click'
  | 'stamp_thud'
  | 'route_chime'
  | 'repair_snap'
  | 'misroute_buzz'
  | 'recess_bell';

const AUDIO_TRACKS: Record<string, string> = {
  bgm_embassy: 'assets/audio/bgm_embassy.mp3',
  paper_slide: 'assets/audio/sfx_paper_slide.wav',
  brass_click: 'assets/audio/sfx_brass_click.wav',
  stamp_thud: 'assets/audio/sfx_stamp_thud.wav',
  route_chime: 'assets/audio/sfx_route_chime.wav',
  repair_snap: 'assets/audio/sfx_repair_snap.wav',
  misroute_buzz: 'assets/audio/sfx_misroute_buzz.wav',
  recess_bell: 'assets/audio/sfx_recess_bell.wav',
};

export class EmbassyAudio {
  private manager: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'envoys_mood_circuit_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.loadingPromise) {
      this.loadingPromise = this.manager
        .load(AUDIO_TRACKS)
        .then(() => {
          this.loaded = true;
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.manager.playBgm('bgm_embassy', {
              loop: true,
              volume: 0.34,
              fadeMs: 600,
            });
          }
        })
        .catch(() => {
          // Ignore audio decode failures in headless/offline environments
        });
    } else if (this.loaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm_embassy', {
        loop: true,
        volume: 0.34,
        fadeMs: 500,
      });
    }
  }

  playSfx(key: SfxKey, volume = 0.78, jitter = 0.03): void {
    if (!this.loaded) return;
    this.manager.playSfx(key, { volume, jitter });
  }

  toggleMute(): boolean {
    this.manager.unlock();
    this.manager.toggleMute();
    return this.manager.isMuted();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  dispose(): void {
    this.manager.dispose();
  }
}
