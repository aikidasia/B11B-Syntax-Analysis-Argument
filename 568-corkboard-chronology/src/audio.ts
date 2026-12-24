import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/noir_bgm.mp3',
  pin_place: 'assets/audio/pin_place.wav',
  pin_remove: 'assets/audio/pin_remove.wav',
  yarn_snap: 'assets/audio/yarn_snap.wav',
  card_flip: 'assets/audio/card_flip.wav',
  lens_chime: 'assets/audio/lens_chime.wav',
  note_unlock: 'assets/audio/note_unlock.wav',
  audit_pass: 'assets/audio/audit_pass.wav',
  audit_warn: 'assets/audio/audit_warn.wav',
};

export class NoirAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'corkboard_chronology_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async initOnGesture(): Promise<void> {
    this.mgr.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.mgr.load(TRACKS);
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
    }
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  toggleMute(): boolean {
    this.mgr.unlock();
    const next = this.mgr.toggleMute();
    if (!next && !this.bgmStarted && this.loaded) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 500 });
    }
    return next;
  }

  playPinPlace(): void {
    this.mgr.playSfx('pin_place', { volume: 0.72, jitter: 0.06 });
  }

  playPinRemove(): void {
    this.mgr.playSfx('pin_remove', { volume: 0.58, jitter: 0.05 });
  }

  playYarnSnap(): void {
    this.mgr.playSfx('yarn_snap', { volume: 0.65, jitter: 0.05 });
  }

  playCardFlip(): void {
    this.mgr.playSfx('card_flip', { volume: 0.5, jitter: 0.08 });
  }

  playLensChime(): void {
    this.mgr.playSfx('lens_chime', { volume: 0.6, jitter: 0.04 });
  }

  playNoteUnlock(): void {
    this.mgr.playSfx('note_unlock', { volume: 0.75 });
  }

  playAuditPass(): void {
    this.mgr.playSfx('audit_pass', { volume: 0.8 });
  }

  playAuditWarn(): void {
    this.mgr.playSfx('audit_warn', { volume: 0.65 });
  }
}
