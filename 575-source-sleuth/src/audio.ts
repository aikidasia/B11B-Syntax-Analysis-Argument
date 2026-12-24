import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  // Real-time low-frequency static crackle hum for hovering suspicious domains
  private humOsc: OscillatorNode | null = null;
  private humSubOsc: OscillatorNode | null = null;
  private crackleNode: AudioBufferSourceNode | null = null;
  private humMasterGain: GainNode | null = null;
  private humActive = false;
  private pulseTimer: number | null = null;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.24,
      sfxVolume: 0.65,
      muteStorageKey: 'source_sleuth_muted',
      defaultSfxMinGapMs: 45
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_newsroom.mp3',
      tab: 'assets/audio/sfx_tab.wav',
      chime: 'assets/audio/sfx_chime.wav',
      flag: 'assets/audio/sfx_flag.wav',
      stamp_verify: 'assets/audio/sfx_stamp_verify.wav',
      stamp_reject: 'assets/audio/sfx_stamp_reject.wav',
      retraction: 'assets/audio/sfx_retraction.wav',
      bot_alert: 'assets/audio/sfx_bot_alert.wav',
      quarantine: 'assets/audio/sfx_quarantine.wav'
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.24, fadeMs: 600 });
    }
  }

  public playSfx(
    key:
      | 'tab'
      | 'chime'
      | 'flag'
      | 'stamp_verify'
      | 'stamp_reject'
      | 'retraction'
      | 'bot_alert'
      | 'quarantine',
    volume = 0.72
  ): void {
    this.audio.unlock();
    this.audio.playSfx(key, { volume, jitter: 0.03 });
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public toggleMute(): boolean {
    const next = this.audio.toggleMute();
    if (next) {
      this.stopStaticHum();
    }
    return next;
  }

  /**
   * Starts a subtle low-frequency 62Hz electrical hum + soft radio static crackle
   * routed through audio.sfxGain while hovering over suspicious/flagged domains.
   */
  public startStaticHum(): void {
    if (this.audio.isMuted() || this.humActive) return;
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    if (!ctx || !sfxGain || ctx.state !== 'running') return;

    this.humActive = true;
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.16, now + 0.08);
    master.connect(sfxGain);
    this.humMasterGain = master;

    // Low 62 Hz mains hum + subtle 124 Hz harmonic
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(62, now);

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(190, now);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.35, now);
    osc.connect(lowpass);
    lowpass.connect(oscGain);
    oscGain.connect(master);
    osc.start(now);
    this.humOsc = osc;

    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(124, now);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.14, now);
    subOsc.connect(subGain);
    subGain.connect(master);
    subOsc.start(now);
    this.humSubOsc = subOsc;

    // Sparse low-frequency static crackle buffer
    const len = Math.floor(ctx.sampleRate * 1.2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const r = Math.random();
      if (r > 0.986) {
        data[i] = (Math.random() * 2 - 1) * 0.75;
      } else {
        data[i] = (Math.random() * 2 - 1) * 0.05;
      }
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(680, now);
    bp.Q.setValueAtTime(1.4, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.42, now);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(master);
    noise.start(now);
    this.crackleNode = noise;
  }

  public stopStaticHum(): void {
    if (this.pulseTimer !== null) {
      window.clearTimeout(this.pulseTimer);
      this.pulseTimer = null;
    }
    if (!this.humActive) return;
    this.humActive = false;
    const ctx = this.audio.context;
    const master = this.humMasterGain;
    const osc = this.humOsc;
    const sub = this.humSubOsc;
    const crackle = this.crackleNode;

    this.humMasterGain = null;
    this.humOsc = null;
    this.humSubOsc = null;
    this.crackleNode = null;

    if (ctx && master) {
      const now = ctx.currentTime;
      try {
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
        master.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      } catch {
        // Ignore ramp errors on suspended contexts
      }
      window.setTimeout(() => {
        try {
          osc?.stop();
          sub?.stop();
          crackle?.stop();
          master.disconnect();
        } catch {
          // Already stopped
        }
      }, 110);
    }
  }

  /** Mobile-friendly brief static crackle burst on tap */
  public pulseStaticHum(durationMs = 520): void {
    this.audio.unlock();
    this.startStaticHum();
    if (this.pulseTimer !== null) {
      window.clearTimeout(this.pulseTimer);
    }
    this.pulseTimer = window.setTimeout(() => {
      this.pulseTimer = null;
      this.stopStaticHum();
    }, durationMs);
  }

  public dispose(): void {
    this.stopStaticHum();
    this.audio.dispose();
  }
}
