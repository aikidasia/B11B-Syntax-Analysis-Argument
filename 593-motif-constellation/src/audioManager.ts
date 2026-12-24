import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class StarChartAudio {
  private audio: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;
  private loadPromise: Promise<void> | null = null;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.75,
      muteStorageKey: 'motif-constellation-muted',
      defaultSfxMinGapMs: 40,
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.loadPromise) {
      this.loadPromise = this.audio
        .load({ bgm: 'assets/audio/bgm_starchart.mp3' })
        .then((res) => {
          this.bgmLoaded = res.loaded.includes('bgm');
          if (this.bgmLoaded && !this.bgmStarted) {
            this.bgmStarted = true;
            this.audio.playBgm('bgm', { loop: true, volume: 0.9, fadeMs: 900 });
          }
        })
        .catch(() => {
          // Graceful fallback if audio decode fails in headless browser
        });
    } else if (this.bgmLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.9, fadeMs: 900 });
    }
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    return this.audio.toggleMute();
  }

  public playSelect(): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    overtone.type = 'triangle';
    osc.frequency.setValueAtTime(587.33, now); // D5
    osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.09); // G5
    overtone.frequency.setValueAtTime(1174.66, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.05, now);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(out);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.3);
    overtone.stop(now + 0.3);
  }

  public playLinkSuccess(stepIndex: number): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    // Ascending celestial pentatonic intervals
    const baseNotes = [523.25, 659.25, 783.99, 1046.5];
    const root = baseNotes[Math.min(stepIndex, baseNotes.length - 1)];
    const notes = [root, root * 1.25, root * 1.5];

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.16 - idx * 0.02, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);

      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  public playMismatch(): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    // Soft muted warm amber pulse (non-harsh)
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(196, now);
    osc1.frequency.exponentialRampToValueAtTime(155, now + 0.22);
    osc2.frequency.setValueAtTime(185, now);
    osc2.frequency.exponentialRampToValueAtTime(146, now + 0.22);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(480, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.3);
    osc2.stop(now + 0.3);
  }

  public playHintPulse(): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    const freqs = [440, 659.25, 880];
    freqs.forEach((f, i) => {
      const t = now + i * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);

      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  public playConstellationComplete(): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    // Luminous Lydian harp swell
    const chord = [392.0, 493.88, 587.33, 739.99, 987.77, 1174.66];
    chord.forEach((freq, i) => {
      const t = now + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);

      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }

  public playVictoryFanfare(): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    const arpeggio = [261.63, 329.63, 392.0, 493.88, 587.33, 783.99, 1046.5];
    arpeggio.forEach((freq, i) => {
      const t = now + i * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.15, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);

      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 1.4);
    });
  }

  public dispose(): void {
    this.audio.dispose();
  }
}
