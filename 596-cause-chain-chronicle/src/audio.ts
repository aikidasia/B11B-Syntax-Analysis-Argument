import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';
import { CausalRole } from './types';

export class DocumentaryAudio {
  private mgr: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'cause_chain_muted',
      defaultSfxMinGapMs: 40,
    });
    this.preload();
  }

  private async preload(): Promise<void> {
    try {
      const res = await this.mgr.load({ bgm: 'assets/audio/archival_bgm.mp3' });
      this.bgmLoaded = res.loaded.includes('bgm');
      if (this.bgmLoaded && this.bgmStarted && !this.mgr.isMuted()) {
        this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      }
    } catch {
      this.bgmLoaded = false;
    }
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      if (this.bgmLoaded && !this.mgr.isMuted()) {
        this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 700 });
      }
    }
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  public toggleMute(): boolean {
    const muted = this.mgr.toggleMute();
    if (!muted && this.bgmLoaded && this.bgmStarted) {
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 300 });
    }
    return muted;
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0
  ): void {
    if (this.mgr.isMuted()) return;
    const ctx = this.mgr.context;
    const dest = this.mgr.sfxGain;
    if (!ctx || !dest) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playNodeClick(): void {
    this.mgr.unlock();
    this.tone(420, 320, 0.075, 'triangle', 0.16);
    this.tone(840, 620, 0.045, 'sine', 0.06, 0.008);
  }

  public playWireStart(): void {
    this.mgr.unlock();
    this.tone(290, 440, 0.08, 'sine', 0.11);
  }

  public playWireSnap(): void {
    this.mgr.unlock();
    this.tone(520, 780, 0.11, 'triangle', 0.18);
    this.tone(780, 1040, 0.13, 'sine', 0.12, 0.045);
  }

  public playTagSelect(role: CausalRole): void {
    this.mgr.unlock();
    if (role === 'catalyst') {
      this.tone(523.25, 659.25, 0.14, 'triangle', 0.18);
      this.tone(783.99, 783.99, 0.16, 'sine', 0.11, 0.055);
    } else if (role === 'accelerant') {
      this.tone(440, 587.33, 0.12, 'triangle', 0.17);
      this.tone(880, 880, 0.16, 'sine', 0.11, 0.05);
    } else {
      this.tone(392, 466.16, 0.15, 'triangle', 0.17);
      this.tone(587.33, 523.25, 0.18, 'sine', 0.11, 0.06);
    }
  }

  public playDelete(): void {
    this.mgr.unlock();
    this.tone(340, 190, 0.1, 'triangle', 0.14);
  }

  public playTick(): void {
    this.tone(920, 860, 0.035, 'sine', 0.06);
  }

  public playLockStamp(): void {
    this.mgr.unlock();
    this.tone(180, 95, 0.16, 'triangle', 0.24);
    this.tone(360, 270, 0.14, 'sine', 0.12, 0.03);
  }

  public playReplayStep(stepIdx: number): void {
    const scale = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
    const base = scale[stepIdx % scale.length];
    this.tone(base, base, 0.28, 'triangle', 0.17);
    this.tone(base * 1.5, base * 1.5, 0.34, 'sine', 0.1, 0.06);
  }

  public playScoreReveal(highRank: boolean): void {
    const notes = highRank ? [523.25, 659.25, 783.99, 1046.5] : [392.0, 493.88, 587.33];
    notes.forEach((f, i) => {
      this.tone(f, f, 0.32, 'triangle', 0.15, i * 0.085);
    });
  }
}
