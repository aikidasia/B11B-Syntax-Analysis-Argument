import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class SummitAudio {
  public readonly manager: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.72,
      muteStorageKey: 'summit_synthesis_muted',
      defaultSfxMinGapMs: 45
    });
  }

  public async preload(): Promise<void> {
    try {
      const res = await this.manager.load({
        bgm: 'assets/audio/summit_bgm.mp3'
      });
      this.bgmLoaded = res.loaded.includes('bgm');
    } catch {
      this.bgmLoaded = false;
    }
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (this.bgmLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && this.bgmLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 400 });
    }
    return muted;
  }

  private getCtx(): { ctx: AudioContext; out: GainNode } | null {
    if (this.manager.isMuted()) return null;
    this.manager.unlock();
    const ctx = this.manager.context;
    const out = this.manager.sfxGain;
    if (!ctx || !out) return null;
    return { ctx, out };
  }

  /** Soft parchment card pickup rustle */
  public playPickup(): void {
    const audio = this.getCtx();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Short filtered noise brush + gentle wooden tap
    const bufferSize = Math.floor(ctx.sampleRate * 0.065);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.35;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(now);

    // Subtle rising pluck
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(510, now + 0.045);
    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.08, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(oGain);
    oGain.connect(out);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  /** Heavy wooden desk stamp click for correct token placement */
  public playDeskStamp(): void {
    const audio = this.getCtx();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // 1. Heavy mahogany desk impact thump
    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(165, now);
    thump.frequency.exponentialRampToValueAtTime(52, now + 0.11);

    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(0.55, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    thump.connect(thumpGain);
    thumpGain.connect(out);
    thump.start(now);
    thump.stop(now + 0.14);

    // 2. Crisp brass-collar mechanical click transient
    const clickBufSize = Math.floor(ctx.sampleRate * 0.032);
    const clickBuf = ctx.createBuffer(1, clickBufSize, ctx.sampleRate);
    const clickData = clickBuf.getChannelData(0);
    for (let i = 0; i < clickBufSize; i++) {
      const decay = Math.exp(-i / (ctx.sampleRate * 0.007));
      clickData[i] = (Math.random() * 2 - 1) * decay;
    }
    const clickSrc = ctx.createBufferSource();
    clickSrc.buffer = clickBuf;

    const clickFilter = ctx.createBiquadFilter();
    clickFilter.type = 'bandpass';
    clickFilter.frequency.setValueAtTime(2200, now);
    clickFilter.Q.setValueAtTime(2.0, now);

    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.42, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

    clickSrc.connect(clickFilter);
    clickFilter.connect(clickGain);
    clickGain.connect(out);
    clickSrc.start(now);

    // 3. Subtle warm harmonic confirmation chime
    const chime = ctx.createOscillator();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(587.33, now + 0.025); // D5
    const chimeGain = ctx.createGain();
    chimeGain.gain.setValueAtTime(0.001, now + 0.025);
    chimeGain.gain.linearRampToValueAtTime(0.14, now + 0.04);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    chime.connect(chimeGain);
    chimeGain.connect(out);
    chime.start(now + 0.025);
    chime.stop(now + 0.25);
  }

  /** Gentle low mismatch thud when a token bounces back */
  public playMismatch(): void {
    const audio = this.getCtx();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.17);

    // Soft secondary dull knock
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(125, now + 0.08);
    osc2.frequency.exponentialRampToValueAtTime(88, now + 0.18);
    const gain2 = ctx.createGain();
    gain2.gain.setValueAtTime(0.16, now + 0.08);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc2.connect(gain2);
    gain2.connect(out);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.21);
  }

  /** Crisp UI click for buttons and options */
  public playUiClick(): void {
    const audio = this.getCtx();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.035);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  /** Heavy treaty ratification stamp + warm diplomatic chord */
  public playRatifyTreaty(): void {
    const audio = this.getCtx();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Deep authoritative wax-seal stamp thud
    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(140, now);
    thump.frequency.exponentialRampToValueAtTime(42, now + 0.18);
    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(0.65, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    thump.connect(thumpGain);
    thumpGain.connect(out);
    thump.start(now);
    thump.stop(now + 0.24);

    // Warm triumphant major-9th arpeggio chord (D4 - F#4 - A4 - E5)
    const notes = [293.66, 369.99, 440.0, 587.33, 659.25];
    notes.forEach((freq, idx) => {
      const start = now + 0.08 + idx * 0.07;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.14, start + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.72);

      osc.connect(g);
      g.connect(out);
      osc.start(start);
      osc.stop(start + 0.75);
    });
  }
}
