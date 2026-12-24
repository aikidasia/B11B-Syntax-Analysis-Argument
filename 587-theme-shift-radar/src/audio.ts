import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS = {
  bgm: 'assets/audio/bgm_editorial.mp3',
  click: 'assets/audio/sfx_click.wav',
  pin: 'assets/audio/sfx_pin.wav',
  wrong: 'assets/audio/sfx_wrong.wav',
  actComplete: 'assets/audio/sfx_act_complete.wav',
  victory: 'assets/audio/sfx_victory.wav'
};

export class GameAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'theme_shift_radar_muted',
      defaultSfxMinGapMs: 40
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    try {
      await this.mgr.load(TRACKS);
      this.loaded = true;
    } catch {
      // Audio decode can retry on unlock
    }
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.loaded) {
      void this.preload().then(() => {
        if (!this.bgmStarted && !this.mgr.isMuted()) {
          this.bgmStarted = true;
          this.mgr.playBgm('bgm', { loop: true, fadeMs: 600 });
        }
      });
      return;
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, fadeMs: 600 });
    }
  }

  public playClick(): void {
    this.mgr.unlock();
    this.mgr.playSfx('click', { volume: 0.55, jitter: 0.04 });
  }

  public playPin(): void {
    this.mgr.unlock();
    this.mgr.playSfx('pin', { volume: 0.72, jitter: 0.02 });
  }

  public playWrong(): void {
    this.mgr.unlock();
    this.mgr.playSfx('wrong', { volume: 0.65 });
  }

  public playActComplete(): void {
    this.mgr.unlock();
    this.mgr.playSfx('actComplete', { volume: 0.75 });
  }

  public playVictory(): void {
    this.mgr.unlock();
    this.mgr.playSfx('victory', { volume: 0.8 });
  }

  public toggleMute(): boolean {
    const muted = this.mgr.toggleMute();
    if (!muted && !this.bgmStarted && this.loaded) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, fadeMs: 300 });
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
