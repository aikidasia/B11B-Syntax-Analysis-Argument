import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/rehearsal_bgm.mp3',
  applause: 'assets/audio/applause.mp3',
  pencil: 'assets/audio/pencil_scratch.wav',
  page: 'assets/audio/page_turn.wav',
  unlock: 'assets/audio/subtext_unlock.wav',
  confused: 'assets/audio/actor_confused.wav',
  beat: 'assets/audio/runthrough_beat.wav',
  swell: 'assets/audio/curtain_swell.wav',
};

export class TheaterAudio {
  private manager: AudioManager;
  private loadingStarted = false;
  private ready = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'between_the_lines_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  async unlockAndStart(): Promise<void> {
    try {
      await this.manager.unlock();
      if (!this.loadingStarted) {
        this.loadingStarted = true;
        await this.manager.load(TRACKS);
        this.ready = true;
      }
      if (this.ready && !this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      }
    } catch {
      // Audio is optional under strict headless autoplay policies
    }
  }

  playPencil(): void {
    if (!this.ready) return;
    this.manager.playSfx('pencil', { volume: 0.65, jitter: 0.08 });
  }

  playPageTurn(): void {
    if (!this.ready) return;
    this.manager.playSfx('page', { volume: 0.7, jitter: 0.05 });
  }

  playUnlock(): void {
    if (!this.ready) return;
    this.manager.playSfx('unlock', { volume: 0.78 });
  }

  playConfused(): void {
    if (!this.ready) return;
    this.manager.playSfx('confused', { volume: 0.72 });
  }

  playRunThroughBeat(pitchBoost = 0): void {
    if (!this.ready) return;
    this.manager.playSfx('beat', { volume: 0.75, rate: 1 + pitchBoost * 0.1 });
  }

  playApplause(): void {
    if (!this.ready) return;
    this.manager.playSfx('swell', { volume: 0.6 });
    this.manager.playSfx('applause', { volume: 0.8 });
  }

  toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  dispose(): void {
    this.manager.dispose();
  }
}
