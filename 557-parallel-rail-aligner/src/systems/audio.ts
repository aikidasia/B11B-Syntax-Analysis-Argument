import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class TransitAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.3,
      sfxVolume: 0.72,
      muteStorageKey: 'parallel_rail_aligner_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/bgm_transit.mp3',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.3, fadeMs: 600 });
    }
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  private getBus(): { ctx: AudioContext; out: GainNode } | null {
    if (this.manager.isMuted()) return null;
    const ctx = this.manager.context;
    const out = this.manager.sfxGain;
    if (!ctx || !out || ctx.state === 'suspended') return null;
    return { ctx, out };
  }

  playUiClick(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.055);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playSwap(optionIndex: number): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const baseFreqs = [440, 523.25, 622.25];
    const freq = baseFreqs[optionIndex % baseFreqs.length];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.06);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playAlign(streak: number): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const semitoneBoost = Math.min(streak, 6);
    const mult = Math.pow(2, semitoneBoost / 12);
    const notes = [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((n, idx) => {
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(n * mult, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  playWhoosh(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;

    const bufferSize = Math.floor(ctx.sampleRate * 0.35);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(1600, now + 0.18);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.34);
    filter.Q.value = 1.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(now);
    noise.stop(now + 0.36);
  }

  playDerail(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;

    // Metallic brake screech
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const screechGain = ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(920, now);
    osc1.frequency.exponentialRampToValueAtTime(210, now + 0.48);
    osc2.frequency.setValueAtTime(965, now);
    osc2.frequency.exponentialRampToValueAtTime(188, now + 0.48);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.48);
    filter.Q.value = 3.0;

    screechGain.gain.setValueAtTime(0.22, now);
    screechGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(screechGain);
    screechGain.connect(out);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.54);
    osc2.stop(now + 0.54);

    // Double warning alarm beep
    [0, 0.18].forEach((offset) => {
      const t = now + offset;
      const alarm = ctx.createOscillator();
      const aGain = ctx.createGain();
      alarm.type = 'square';
      alarm.frequency.setValueAtTime(310, t);
      aGain.gain.setValueAtTime(0.11, t);
      aGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      alarm.connect(aGain);
      aGain.connect(out);
      alarm.start(t);
      alarm.stop(t + 0.13);
    });
  }

  playTunnelEnter(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.55);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.68);
  }

  playVictory(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    fanfare.forEach((freq, i) => {
      const t = now + i * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.2, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.52);
    });
  }

  playGameOver(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((freq, i) => {
      const t = now + i * 0.13;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  dispose(): void {
    this.manager.dispose();
  }
}
