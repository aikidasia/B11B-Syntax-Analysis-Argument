import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'tick'
  | 'page_turn'
  | 'highlight'
  | 'shelf_thud'
  | 'cat_meow'
  | 'streak'
  | 'error'
  | 'magnet'
  | 'gate_switch';

const SFX_URLS: Record<SfxKey, string> = {
  tick: 'assets/audio/sfx_tick.wav',
  page_turn: 'assets/audio/sfx_page_turn.wav',
  highlight: 'assets/audio/sfx_highlight.wav',
  shelf_thud: 'assets/audio/sfx_shelf_thud.wav',
  cat_meow: 'assets/audio/sfx_cat_meow.wav',
  streak: 'assets/audio/sfx_streak.wav',
  error: 'assets/audio/sfx_error.wav',
  magnet: 'assets/audio/sfx_magnet.wav',
  gate_switch: 'assets/audio/sfx_gate_switch.wav',
};

const BGM_URL = 'assets/audio/bookshop_bgm.mp3';

export class BookshopAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'curators_rail_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: BGM_URL,
      ...SFX_URLS,
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.loaded) return;
    this.audio.playSfx(key, {
      volume: opts?.volume ?? 0.85,
      rate: opts?.rate ?? 1,
      jitter: opts?.jitter ?? 0.04,
    });
  }

  public toggleMute(): boolean {
    const next = this.audio.toggleMute();
    if (!next && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return next;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public dispose(): void {
    this.audio.dispose();
  }
}
