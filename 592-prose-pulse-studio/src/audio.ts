import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import type { PunctuationMark, SceneGenre } from './types';

export class SoundstageAudio {
  private manager: AudioManager;
  private bgmStarted = false;
  private bgmLoaded = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.24,
      sfxVolume: 0.72,
      muteStorageKey: 'prose_pulse_studio_muted',
      defaultSfxMinGapMs: 25,
    });
  }

  public async preload(): Promise<void> {
    try {
      const res = await this.manager.load({
        bgm: 'assets/audio/soundstage_bgm.mp3',
      });
      this.bgmLoaded = res.loaded.includes('bgm');
      if (this.bgmLoaded && this.bgmStarted) {
        this.manager.playBgm('bgm', { loop: true, volume: 0.24, fadeMs: 600 });
      }
    } catch {
      this.bgmLoaded = false;
    }
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      if (this.bgmLoaded) {
        this.manager.playBgm('bgm', { loop: true, volume: 0.24, fadeMs: 600 });
      }
    }
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    return this.manager.toggleMute();
  }

  private getBus(): { ctx: AudioContext; out: GainNode } | null {
    if (this.manager.isMuted()) return null;
    const ctx = this.manager.context;
    const out = this.manager.sfxGain;
    if (!ctx || !out) return null;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    return { ctx, out };
  }

  /** Crisp studio console tactile click */
  public playUiClick(pitch = 920): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.45, now + 0.035);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  /**
   * Brief muffled low-pass filtered cue played when an edited waveform
   * diverges/mismatches the director's target curve.
   */
  public playMuffledMismatch(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);
    filter.Q.setValueAtTime(2.5, now);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(165, now);
    osc1.frequency.exponentialRampToValueAtTime(128, now + 0.16);
    osc2.frequency.setValueAtTime(157, now);
    osc2.frequency.exponentialRampToValueAtTime(121, now + 0.16);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.2);
    osc2.stop(now + 0.2);
  }

  /**
   * Crisp mechanical studio lock click + satisfying harmonic chime when
   * dashed lines snap into a solid neon green lock.
   */
  public playLockIn(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;

    // 1. Crisp mechanical relay click (filtered noise transient + high ping)
    const bufferSize = Math.floor(ctx.sampleRate * 0.03);
    const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.22));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1800, now);
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.38, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    noise.connect(hp);
    hp.connect(clickGain);
    clickGain.connect(out);
    noise.start(now);

    const snapOsc = ctx.createOscillator();
    const snapGain = ctx.createGain();
    snapOsc.type = 'sine';
    snapOsc.frequency.setValueAtTime(2400, now);
    snapOsc.frequency.exponentialRampToValueAtTime(980, now + 0.028);
    snapGain.gain.setValueAtTime(0.24, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    snapOsc.connect(snapGain);
    snapGain.connect(out);
    snapOsc.start(now);
    snapOsc.stop(now + 0.04);

    // 2. Warm neon studio major-9th harmonic lock chord
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66]; // C5, E5, G5, B5, D6
    notes.forEach((freq, idx) => {
      const start = now + 0.035 + idx * 0.042;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.11, start + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0008, start + 0.65);

      osc.connect(g);
      g.connect(out);
      osc.start(start);
      osc.stop(start + 0.68);
    });
  }

  /** Bright ascending chime when a new punctuation tool unlocks between rounds */
  public playUnlockChime(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;

    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      const t = now + i * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  /**
   * Synthesizes a dynamic prose clause tone as the playhead sweeps across a segment.
   * Long flowing clauses sound warm & sustained; short fragments sound punchy & staccato.
   */
  public playClauseTone(
    segIdx: number,
    sentenceLen: number,
    genre: SceneGenre,
    muffled: boolean
  ): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;

    const memoirScale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    const thrillerScale = [220.0, 233.08, 261.63, 293.66, 329.63, 349.23];
    const scale = genre === 'memoir' ? memoirScale : thrillerScale;
    const freq = scale[segIdx % scale.length];

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(muffled ? 360 : sentenceLen >= 3 ? 1350 : 2800, now);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (sentenceLen >= 3) {
      // Long flowing warm tone
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.45);
    } else if (sentenceLen === 2) {
      // Poised mid tone
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.26);
    } else {
      // Punchy staccato thriller hit
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq * 1.25, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.09);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.12);
    }
  }

  /**
   * Synthesizes a rhetorical punctuation audio signature on edit or during playhead sweep.
   */
  public playPunctuationCue(mark: PunctuationMark, muffled: boolean): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(muffled ? 340 : 4200, now);
    filter.connect(out);

    if (mark === '.') {
      // Crisp staccato woodblock / stop pulse
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.055);
      g.gain.setValueAtTime(0.2, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      osc.stop(now + 0.07);
    } else if (mark === ',') {
      // Soft reflective breath chime
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.linearRampToValueAtTime(493.88, now + 0.14);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (mark === '—') {
      // Sharp dramatic em-dash suspense swell + drop
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.07);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.22);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (mark === ';') {
      // Balanced twin-tone fifth bell
      [392.0, 587.33].forEach((f) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.085, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(g);
        g.connect(filter);
        osc.start(now);
        osc.stop(now + 0.3);
      });
    } else if (mark === '...') {
      // Haunting lingering trailing pings
      [784, 740, 659].forEach((f, idx) => {
        const t = now + idx * 0.075;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.07 * Math.pow(0.65, idx), t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(g);
        g.connect(filter);
        osc.start(t);
        osc.stop(t + 0.15);
      });
    } else {
      // 'none' — smooth legato glide
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(330, now);
      osc.frequency.linearRampToValueAtTime(370, now + 0.12);
      g.gain.setValueAtTime(0.07, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      osc.stop(now + 0.15);
    }
  }
}
