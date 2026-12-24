import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class LoomAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'tapestry_of_verse_mute',
      defaultSfxMinGapMs: 35,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    await this.audio.load({
      bgm: 'assets/audio/bgm_loom.mp3',
      pluck_stress: 'assets/audio/sfx_pluck_stress.wav',
      pluck_soft: 'assets/audio/sfx_pluck_soft.wav',
      rhyme_weave: 'assets/audio/sfx_rhyme_weave.wav',
      knot_untie: 'assets/audio/sfx_knot_untie.wav',
      volta_seal: 'assets/audio/sfx_volta_seal.wav',
      stitch_burst: 'assets/audio/sfx_stitch_burst.wav',
      anthology_win: 'assets/audio/sfx_anthology_win.wav',
      ui_click: 'assets/audio/sfx_ui_click.wav',
    });
    this.loaded = true;
  }

  unlockAndStartBgm(): void {
    void this.audio.unlock().then(() => {
      if (!this.bgmStarted && this.loaded) {
        this.bgmStarted = true;
        this.audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 900 });
      }
    });
  }

  toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  playStressPluck(pitchOffset = 0): void {
    const rate = 0.94 + Math.min(0.24, pitchOffset * 0.035);
    this.audio.playSfx('pluck_stress', { volume: 0.78, rate, jitter: 0.02 });
  }

  playSoftTap(): void {
    this.audio.playSfx('pluck_soft', { volume: 0.55, rate: 1.0, jitter: 0.04 });
  }

  playRhymeWeave(letterIndex = 0): void {
    const rate = 0.96 + letterIndex * 0.05;
    this.audio.playSfx('rhyme_weave', { volume: 0.75, rate });
  }

  playKnotUntie(): void {
    this.audio.playSfx('knot_untie', { volume: 0.82, jitter: 0.03 });
  }

  playVoltaSeal(): void {
    this.audio.playSfx('volta_seal', { volume: 0.85 });
  }

  playStitchBurst(): void {
    this.audio.playSfx('stitch_burst', { volume: 0.88 });
  }

  playAnthologyWin(): void {
    this.audio.playSfx('anthology_win', { volume: 0.9 });
  }

  playClick(): void {
    this.audio.playSfx('ui_click', { volume: 0.5, jitter: 0.04 });
  }
}
