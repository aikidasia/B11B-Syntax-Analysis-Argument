import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'pencil_mark'
  | 'paper_rustle'
  | 'gold_shimmer'
  | 'supervisor_alert'
  | 'press_roar'
  | 'ui_click'
  | 'stet_stamp';

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.72,
      muteStorageKey: 'red_pencil_deadline_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.audio.load({
        bgm: 'assets/audio/newsroom_bgm.mp3',
        pencil_mark: 'assets/audio/pencil_mark.wav',
        paper_rustle: 'assets/audio/paper_rustle.wav',
        gold_shimmer: 'assets/audio/gold_shimmer.wav',
        supervisor_alert: 'assets/audio/supervisor_alert.wav',
        press_roar: 'assets/audio/press_roar.wav',
        ui_click: 'assets/audio/ui_click.wav',
        stet_stamp: 'assets/audio/stet_stamp.wav',
      });
    } catch {
      // Non-fatal in headless environments without audio device
    }
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.26, fadeMs: 600 });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.audio.unlock();
    this.audio.playSfx(key, {
      volume: opts?.volume ?? 0.78,
      rate: opts?.rate ?? 1,
      jitter: opts?.jitter ?? 0.04,
    });
  }

  toggleMute(): boolean {
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    return next;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  dispose(): void {
    this.audio.dispose();
  }
}
