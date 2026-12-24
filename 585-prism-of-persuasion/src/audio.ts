import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'click'
  | 'tagCorrect'
  | 'tagWrong'
  | 'prismSurge'
  | 'warning'
  | 'tick'
  | 'verdictWin'
  | 'verdictFail';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/civic_studio_bgm.mp3',
  click: 'assets/audio/sfx_click.wav',
  tagCorrect: 'assets/audio/sfx_tag_correct.wav',
  tagWrong: 'assets/audio/sfx_tag_wrong.wav',
  prismSurge: 'assets/audio/sfx_prism_surge.wav',
  warning: 'assets/audio/sfx_warning.wav',
  tick: 'assets/audio/sfx_tick.wav',
  verdictWin: 'assets/audio/sfx_verdict_win.wav',
  verdictFail: 'assets/audio/sfx_verdict_fail.wav',
};

export class StudioAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      muteStorageKey: 'prism_persuasion_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    try {
      await this.mgr.load(TRACKS);
      this.loaded = true;
    } catch {
      // Non-fatal in headless / offline test environments
    }
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted && this.loaded) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    } else if (!this.bgmStarted) {
      this.init().then(() => {
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
        }
      });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.mgr.unlock();
    this.mgr.playSfx(key, {
      volume: opts?.volume ?? 0.85,
      rate: opts?.rate ?? 1,
      jitter: opts?.jitter ?? 0.04,
    });
  }

  toggleMute(): boolean {
    return this.mgr.toggleMute();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  dispose(): void {
    this.mgr.dispose();
  }
}
