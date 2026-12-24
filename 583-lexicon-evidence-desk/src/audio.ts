import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'pin_snap'
  | 'thread_connect'
  | 'evidence_link'
  | 'lamp_click'
  | 'lens_focus'
  | 'clue_hover'
  | 'wrong_buzz'
  | 'briefing_complete';

export class StudioAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.24,
      sfxVolume: 0.58,
      muteStorageKey: 'lexicon_desk_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.audio.load({
        bgm: 'assets/audio/studio_bgm.mp3',
        pin_snap: 'assets/audio/pin_snap.wav',
        thread_connect: 'assets/audio/thread_connect.wav',
        evidence_link: 'assets/audio/evidence_link.wav',
        lamp_click: 'assets/audio/lamp_click.wav',
        lens_focus: 'assets/audio/lens_focus.wav',
        clue_hover: 'assets/audio/clue_hover.wav',
        wrong_buzz: 'assets/audio/wrong_buzz.wav',
        briefing_complete: 'assets/audio/briefing_complete.wav',
      });
    } catch {
      // Non-fatal in headless/offline environments
    }
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.24, fadeMs: 600 });
    }
  }

  public play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.audio.unlock();
    this.audio.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public dispose(): void {
    this.audio.dispose();
  }
}
