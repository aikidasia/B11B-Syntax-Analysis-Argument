import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import { LensMode } from './types';

export class GameAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'lexicon_lens_sprint_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_sprint.mp3',
      lens_skim: 'assets/audio/sfx_lens_skim.wav',
      lens_scan: 'assets/audio/sfx_lens_scan.wav',
      lens_close: 'assets/audio/sfx_lens_close.wav',
      correct: 'assets/audio/sfx_correct.wav',
      streak: 'assets/audio/sfx_streak.wav',
      wrong: 'assets/audio/sfx_wrong.wav',
      tick: 'assets/audio/sfx_tick.wav',
      complete: 'assets/audio/sfx_complete.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 450 });
    }
  }

  public playLensShift(lens: LensMode): void {
    this.audio.unlock();
    const key =
      lens === 'skim' ? 'lens_skim' : lens === 'scan' ? 'lens_scan' : 'lens_close';
    this.audio.playSfx(key, { volume: 0.78, jitter: 0.03 });
  }

  public playCorrect(streakLevelUp: boolean): void {
    this.audio.unlock();
    if (streakLevelUp) {
      this.audio.playSfx('streak', { volume: 0.85 });
    } else {
      this.audio.playSfx('correct', { volume: 0.8 });
    }
  }

  public playWrong(): void {
    this.audio.unlock();
    this.audio.playSfx('wrong', { volume: 0.82 });
  }

  public playTick(): void {
    this.audio.unlock();
    this.audio.playSfx('tick', { volume: 0.55, minGapMs: 400 });
  }

  public playComplete(): void {
    this.audio.unlock();
    this.audio.playSfx('complete', { volume: 0.85 });
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    return this.audio.toggleMute();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
