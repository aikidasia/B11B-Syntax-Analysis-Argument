import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const SFX_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_newsroom.mp3',
  plug: 'assets/audio/sfx_plug.wav',
  select: 'assets/audio/sfx_select.wav',
  correct: 'assets/audio/sfx_correct.wav',
  mishap: 'assets/audio/sfx_mishap.wav',
  alarm: 'assets/audio/sfx_alarm.wav',
  calm: 'assets/audio/sfx_calm.wav',
  fanfare: 'assets/audio/sfx_fanfare.wav'
};

export class NewsroomAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private normalBgmVol = 0.28;
  private calmBgmVol = 0.11;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: this.normalBgmVol,
      sfxVolume: 0.72,
      muteStorageKey: 'nvs_muted',
      defaultSfxMinGapMs: 55
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    try {
      await this.mgr.load(SFX_TRACKS);
      this.loaded = true;
    } catch {
      // Ignore load errors in headless environments
    }
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted && this.loaded) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: this.normalBgmVol, fadeMs: 600 });
    } else if (!this.bgmStarted) {
      this.preload().then(() => {
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.mgr.playBgm('bgm', { loop: true, volume: this.normalBgmVol, fadeMs: 600 });
        }
      });
    }
  }

  public setCalmDuck(isCalm: boolean): void {
    this.mgr.setBgmVolume(isCalm ? this.calmBgmVol : this.normalBgmVol);
  }

  public playPlug(): void {
    this.mgr.unlock();
    this.mgr.playSfx('plug', { volume: 0.85, jitter: 0.04 });
  }

  public playSelect(): void {
    this.mgr.unlock();
    this.mgr.playSfx('select', { volume: 0.55, jitter: 0.05 });
  }

  public playCorrect(): void {
    this.mgr.unlock();
    this.mgr.playSfx('correct', { volume: 0.85 });
  }

  public playMishap(): void {
    this.mgr.unlock();
    this.mgr.playSfx('mishap', { volume: 0.9 });
  }

  public playAlarm(): void {
    this.mgr.unlock();
    this.mgr.playSfx('alarm', { volume: 0.65, minGapMs: 320 });
  }

  public playCalm(): void {
    this.mgr.unlock();
    this.mgr.playSfx('calm', { volume: 0.75 });
  }

  public playFanfare(): void {
    this.mgr.unlock();
    this.mgr.playSfx('fanfare', { volume: 0.85 });
  }

  public toggleMute(): boolean {
    return this.mgr.toggleMute();
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  public dispose(): void {
    this.mgr.dispose();
  }
}
