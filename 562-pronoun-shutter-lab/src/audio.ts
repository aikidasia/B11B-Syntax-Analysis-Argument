import { createAudio } from '@pillowfort/web-kit/audio';

const SFX_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_editorial_lab.mp3',
  shutter_slide: 'assets/audio/shutter_slide.wav',
  shutter_lock: 'assets/audio/shutter_lock.wav',
  typewriter_ding: 'assets/audio/typewriter_ding.wav',
  paper_slide: 'assets/audio/paper_slide.wav',
  stamp_thud: 'assets/audio/stamp_thud.wav',
  error_buzz: 'assets/audio/error_buzz.wav',
  badge_chime: 'assets/audio/badge_chime.wav',
  ui_click: 'assets/audio/ui_click.wav',
};

export type SfxKey = Exclude<keyof typeof SFX_TRACKS, 'bgm'>;

export class LabAudio {
  private audio = createAudio({
    bgmVolume: 0.28,
    sfxVolume: 0.78,
    muteStorageKey: 'pronoun_shutter_lab_muted',
    defaultSfxMinGapMs: 40,
  });
  private loaded = false;
  private unlocked = false;
  private bgmStarted = false;

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.audio.load(SFX_TRACKS);
    } catch {
      // Non-fatal in headless or audio-restricted environments
    }
  }

  unlockAndStartBgm(): void {
    if (!this.unlocked) {
      this.unlocked = true;
      try {
        this.audio.unlock();
      } catch {
        // Ignore
      }
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      try {
        this.audio.playBgm('bgm', { loop: true, volume: 0.26, fadeMs: 600 });
      } catch {
        // Ignore
      }
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.unlocked) return;
    try {
      this.audio.playSfx(key, {
        volume: opts?.volume ?? 0.85,
        rate: opts?.rate ?? 1,
        jitter: opts?.jitter ?? 0.03,
      });
    } catch {
      // Ignore
    }
  }

  toggleMute(): boolean {
    this.unlockAndStartBgm();
    const muted = this.audio.toggleMute();
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}
