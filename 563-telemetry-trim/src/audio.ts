import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

/**
 * Procedural aerospace Web Audio synthesizer built on @pillowfort/web-kit/audio
 * so gesture unlock, mute persistence, and BGM/SFX gain buses work seamlessly.
 */
export class TelemetryAudio {
  private readonly manager: AudioManager;
  private bgmRunning = false;
  private bgmTimer: number | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private stepIndex = 0;

  // Calm aerospace Lydian/Pentatonic frequencies (D minor / F major9 orbital feel)
  private readonly pulseNotes = [
    293.66, // D4
    349.23, // F4
    440.0,  // A4
    523.25, // C5
    440.0,  // A4
    392.0,  // G4
    329.63, // E4
    392.0,  // G4
  ];

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'telemetry_trim_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  unlock(): void {
    this.manager.unlock();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  toggleMute(): boolean {
    this.manager.unlock();
    const next = this.manager.toggleMute();
    if (!next && !this.bgmRunning) {
      this.startAmbientBgm();
    }
    return next;
  }

  startAmbientBgm(): void {
    this.manager.unlock();
    const ctx = this.manager.context;
    const bgmGain = this.manager.bgmGain;
    if (!ctx || !bgmGain || this.bgmRunning) return;

    this.bgmRunning = true;

    // Warm subtle sub-bass orbital pad
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(220, ctx.currentTime);

    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    droneGain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 1.8);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(73.42, ctx.currentTime); // D2

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(110.0, ctx.currentTime); // A2

    osc1.connect(droneFilter);
    osc2.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(bgmGain);

    osc1.start();
    osc2.start();

    this.droneOsc1 = osc1;
    this.droneOsc2 = osc2;
    this.droneGain = droneGain;

    // Gentle focused aerospace pulse (every 680ms)
    this.bgmTimer = window.setInterval(() => {
      this.triggerAmbientPulse();
    }, 680);
  }

  private triggerAmbientPulse(): void {
    if (!this.bgmRunning || this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const bgmGain = this.manager.bgmGain;
    if (!ctx || !bgmGain || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const freq = this.pulseNotes[this.stepIndex % this.pulseNotes.length];
    this.stepIndex++;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(980, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.07, now + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);

    osc.connect(filter);
    filter.connect(env);
    env.connect(bgmGain);

    osc.start(now);
    osc.stop(now + 0.56);

    // Subtle soft telemetry tick on every 4th beat
    if (this.stepIndex % 4 === 0) {
      const ping = ctx.createOscillator();
      const pingEnv = ctx.createGain();
      ping.type = 'triangle';
      ping.frequency.setValueAtTime(freq * 2, now + 0.16);
      pingEnv.gain.setValueAtTime(0.0001, now + 0.16);
      pingEnv.gain.linearRampToValueAtTime(0.028, now + 0.175);
      pingEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      ping.connect(pingEnv);
      pingEnv.connect(bgmGain);
      ping.start(now + 0.16);
      ping.stop(now + 0.4);
    }
  }

  stopAmbientBgm(): void {
    this.bgmRunning = false;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    try {
      this.droneOsc1?.stop();
      this.droneOsc2?.stop();
    } catch {
      // Ignore already stopped oscillators
    }
    this.droneOsc1 = null;
    this.droneOsc2 = null;
    this.droneGain = null;
  }

  /** Crisp tactile trim/slash click + upward data-compression chirp. */
  playTrimSfx(combo = 1): void {
    this.manager.unlock();
    const ctx = this.manager.context;
    const sfxGain = this.manager.sfxGain;
    if (!ctx || !sfxGain || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const pitchBoost = Math.min(combo - 1, 6) * 45;

    // Sharp mechanical click
    const click = ctx.createOscillator();
    const clickEnv = ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(920 + pitchBoost, now);
    click.frequency.exponentialRampToValueAtTime(280, now + 0.045);
    clickEnv.gain.setValueAtTime(0.28, now);
    clickEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    click.connect(clickEnv);
    clickEnv.connect(sfxGain);
    click.start(now);
    click.stop(now + 0.06);

    // Clean cyan confirmation harmonic
    const chime = ctx.createOscillator();
    const chimeEnv = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(587.33 + pitchBoost, now + 0.025);
    chime.frequency.exponentialRampToValueAtTime(880 + pitchBoost, now + 0.12);
    chimeEnv.gain.setValueAtTime(0.001, now + 0.025);
    chimeEnv.gain.linearRampToValueAtTime(0.18, now + 0.045);
    chimeEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    chime.connect(chimeEnv);
    chimeEnv.connect(sfxGain);
    chime.start(now + 0.025);
    chime.stop(now + 0.21);
  }

  /** Dual-tone aerospace warning beep when clicking an essential fact. */
  playErrorSfx(): void {
    this.manager.unlock();
    const ctx = this.manager.context;
    const sfxGain = this.manager.sfxGain;
    if (!ctx || !sfxGain || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const tones = [
      { start: 0, freq: 310, dur: 0.09 },
      { start: 0.105, freq: 235, dur: 0.14 },
    ];

    for (const t of tones) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(t.freq, now + t.start);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, now + t.start);

      env.gain.setValueAtTime(0.001, now + t.start);
      env.gain.linearRampToValueAtTime(0.22, now + t.start + 0.012);
      env.gain.exponentialRampToValueAtTime(0.001, now + t.start + t.dur);

      osc.connect(filter);
      filter.connect(env);
      env.connect(sfxGain);

      osc.start(now + t.start);
      osc.stop(now + t.start + t.dur + 0.02);
    }
  }

  /** Crisp emerald checkmark stamp confirmation chime. */
  playStampSfx(): void {
    this.manager.unlock();
    const ctx = this.manager.context;
    const sfxGain = this.manager.sfxGain;
    if (!ctx || !sfxGain || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      env.gain.setValueAtTime(0.001, start);
      env.gain.linearRampToValueAtTime(0.2, start + 0.018);
      env.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
      osc.connect(env);
      env.connect(sfxGain);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }

  /** Celebratory chord for finishing all 7 spacecraft dispatches. */
  playMissionCompleteSfx(): void {
    this.manager.unlock();
    const ctx = this.manager.context;
    const sfxGain = this.manager.sfxGain;
    if (!ctx || !sfxGain || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const chord = [440, 554.37, 659.25, 880, 1108.73];
    chord.forEach((freq, i) => {
      const start = now + i * 0.08;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      env.gain.setValueAtTime(0.001, start);
      env.gain.linearRampToValueAtTime(0.18, start + 0.025);
      env.gain.exponentialRampToValueAtTime(0.001, start + 0.65);
      osc.connect(env);
      env.connect(sfxGain);
      osc.start(start);
      osc.stop(start + 0.7);
    });
  }

  playUiClickSfx(): void {
    this.manager.unlock();
    const ctx = this.manager.context;
    const sfxGain = this.manager.sfxGain;
    if (!ctx || !sfxGain || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(960, now + 0.04);
    env.gain.setValueAtTime(0.12, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(env);
    env.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playHintSfx(): void {
    this.manager.unlock();
    const ctx = this.manager.context;
    const sfxGain = this.manager.sfxGain;
    if (!ctx || !sfxGain || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.setValueAtTime(987.77, now + 0.07);
    env.gain.setValueAtTime(0.12, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(env);
    env.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  dispose(): void {
    this.stopAmbientBgm();
    this.manager.dispose();
  }
}
