import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS = {
  bgm: 'assets/audio/vault_bgm.mp3',
  tick: 'assets/audio/conveyor_tick.wav',
  gate: 'assets/audio/gate_switch.wav',
  success: 'assets/audio/weld_success.wav',
  exception: 'assets/audio/weld_exception.wav',
  error: 'assets/audio/weld_error.wav',
  overdrive: 'assets/audio/overdrive_siren.wav',
  chrono: 'assets/audio/chrono_lever.wav',
  unlock: 'assets/audio/vault_unlock.wav',
};

export class VaultAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.38,
      sfxVolume: 0.72,
      muteStorageKey: 'spelling_weld_vault_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  async initAndUnlock(): Promise<void> {
    this.audio.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.audio.load(TRACKS);
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.38, fadeMs: 450 });
    }
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    if (!muted && !this.bgmStarted && this.loaded) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.38, fadeMs: 250 });
    }
    return muted;
  }

  playTick(): void {
    this.audio.playSfx('tick', { volume: 0.24, jitter: 0.08, minGapMs: 120 });
  }

  playGateSwitch(): void {
    this.audio.playSfx('gate', { volume: 0.65, jitter: 0.05 });
  }

  playWeldSuccess(streak = 1): void {
    const rate = Math.min(1.22, 0.98 + (streak - 1) * 0.035);
    this.audio.playSfx('success', { volume: 0.75, rate });
  }

  playExceptionBadge(): void {
    this.audio.playSfx('exception', { volume: 0.88 });
  }

  playError(): void {
    this.audio.playSfx('error', { volume: 0.78 });
  }

  playOverdriveSiren(): void {
    this.audio.playSfx('overdrive', { volume: 0.68 });
  }

  playChronoLever(): void {
    this.audio.playSfx('chrono', { volume: 0.8 });
  }

  playVaultUnlock(): void {
    this.audio.playSfx('unlock', { volume: 0.9 });
  }
}

export const vaultAudio = new VaultAudio();
