import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_lab_pulse.mp3',
  select: 'assets/audio/sfx_select.wav',
  exact: 'assets/audio/sfx_morph_exact.wav',
  good: 'assets/audio/sfx_morph_good.wav',
  weak: 'assets/audio/sfx_morph_weak.wav',
  gremlinSpawn: 'assets/audio/sfx_gremlin_spawn.wav',
  gremlinSwat: 'assets/audio/sfx_gremlin_swat.wav',
  gremlinHit: 'assets/audio/sfx_gremlin_hit.wav',
  espresso: 'assets/audio/sfx_espresso.wav',
  publish: 'assets/audio/sfx_publish.wav',
  deadline: 'assets/audio/sfx_deadline.wav',
  tick: 'assets/audio/sfx_tick.wav',
};

export class AudioController {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'clarity_catalyst_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load(TRACKS);
    } catch {
      // Non-fatal if audio decode is deferred until unlock
    }
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public playSfx(
    key: Exclude<keyof typeof TRACKS, 'bgm'>,
    opts?: { volume?: number; rate?: number; jitter?: number }
  ): void {
    this.manager.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    this.manager.toggleMute();
    return this.manager.isMuted();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}
