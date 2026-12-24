import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export interface LoadedImages {
  deskBg: HTMLImageElement | null;
  paperSheet: HTMLImageElement | null;
  crumpledPaper: HTMLImageElement | null;
  stampApproved: HTMLImageElement | null;
  coffeeCup: HTMLImageElement | null;
  fountainPen: HTMLImageElement | null;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function loadAllImages(): Promise<LoadedImages> {
  const [deskBg, paperSheet, crumpledPaper, stampApproved, coffeeCup, fountainPen] =
    await Promise.all([
      loadImage('assets/backgrounds/desk_bg.png'),
      loadImage('assets/backgrounds/paper_sheet.png'),
      loadImage('assets/sprites/crumpled_paper.png'),
      loadImage('assets/sprites/stamp_approved.png'),
      loadImage('assets/sprites/coffee_cup.png'),
      loadImage('assets/sprites/fountain_pen.png'),
    ]);

  return {
    deskBg,
    paperSheet,
    crumpledPaper,
    stampApproved,
    coffeeCup,
    fountainPen,
  };
}

export class SoundBank {
  public readonly audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'cite_sort_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_desk.mp3',
      pickup: 'assets/audio/pickup.wav',
      snap: 'assets/audio/snap.wav',
      tick_ok: 'assets/audio/tick_ok.wav',
      publish: 'assets/audio/publish.wav',
      crumple: 'assets/audio/crumple.wav',
      shift_complete: 'assets/audio/shift_complete.wav',
      clock_tick: 'assets/audio/clock_tick.wav',
      ui_click: 'assets/audio/ui_click.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  public play(
    key: 'pickup' | 'snap' | 'tick_ok' | 'publish' | 'crumple' | 'shift_complete' | 'clock_tick' | 'ui_click',
    rate = 1.0
  ): void {
    this.audio.playSfx(key, { rate, jitter: key === 'snap' || key === 'pickup' ? 0.04 : 0 });
  }

  public toggleMute(): boolean {
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
