import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'snap'
  | 'ui_click'
  | 'laser_scan'
  | 'rumble'
  | 'fracture'
  | 'titanium_fuse'
  | 'pass_fanfare'
  | 'collapse';

const AUDIO_MANIFEST: Record<string, string> = {
  bgm: 'assets/audio/cad_studio_bgm.mp3',
  snap: 'assets/audio/snap.wav',
  ui_click: 'assets/audio/ui_click.wav',
  laser_scan: 'assets/audio/laser_scan.wav',
  rumble: 'assets/audio/rumble.wav',
  fracture: 'assets/audio/fracture.wav',
  titanium_fuse: 'assets/audio/titanium_fuse.wav',
  pass_fanfare: 'assets/audio/pass_fanfare.wav',
  collapse: 'assets/audio/collapse.wav',
};

export class StudioAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'clause_bridge_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    try {
      await this.manager.load(AUDIO_MANIFEST);
      this.loaded = true;
    } catch {
      // Non-fatal in headless or restricted audio environments
    }
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      if (this.loaded) {
        this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
      } else {
        void this.preload().then(() => {
          this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
        });
      }
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.loaded) return;
    this.manager.playSfx(key, opts);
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
