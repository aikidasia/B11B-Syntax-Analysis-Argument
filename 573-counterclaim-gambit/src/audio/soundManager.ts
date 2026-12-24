import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/debate_hall_bgm.mp3',
  hover: 'assets/audio/sfx_hover.wav',
  concession: 'assets/audio/sfx_concession.wav',
  wrong: 'assets/audio/sfx_wrong.wav',
  shatter: 'assets/audio/sfx_shatter.wav',
  tick: 'assets/audio/sfx_tick.wav',
  warn: 'assets/audio/sfx_warn.wav',
  lose: 'assets/audio/sfx_lose.wav',
  victory: 'assets/audio/sfx_victory.wav',
};

export class SoundManager {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private unlocked = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'counterclaim_gambit_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    try {
      await this.audio.load(TRACKS);
      this.loaded = true;
    } catch {
      // Non-fatal in headless/offline environments
    }
  }

  unlockAndStartBgm(): void {
    if (!this.unlocked) {
      this.unlocked = true;
      void this.audio.unlock();
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  toggleMute(): boolean {
    const next = this.audio.toggleMute();
    if (!next && this.unlocked && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 300 });
    }
    return next;
  }

  playHover(): void {
    if (!this.unlocked) return;
    this.audio.playSfx('hover', { volume: 0.32, jitter: 0.06, minGapMs: 65 });
  }

  playConcession(): void {
    if (!this.unlocked) return;
    this.audio.playSfx('concession', { volume: 0.7 });
  }

  playWrong(): void {
    if (!this.unlocked) return;
    this.audio.playSfx('wrong', { volume: 0.68 });
  }

  playShatter(): void {
    if (!this.unlocked) return;
    this.audio.playSfx('shatter', { volume: 0.85 });
  }

  playTick(): void {
    if (!this.unlocked) return;
    this.audio.playSfx('tick', { volume: 0.25, minGapMs: 400 });
  }

  playWarn(): void {
    if (!this.unlocked) return;
    this.audio.playSfx('warn', { volume: 0.48, minGapMs: 400 });
  }

  playLose(): void {
    if (!this.unlocked) return;
    this.audio.playSfx('lose', { volume: 0.72 });
  }

  playVictory(): void {
    if (!this.unlocked) return;
    this.audio.playSfx('victory', { volume: 0.78 });
  }

  dispose(): void {
    this.audio.dispose();
  }
}
