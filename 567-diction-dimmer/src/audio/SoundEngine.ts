import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import { MOOD_LIGHTING, TONE_LIGHTING } from '../data/cues';
import { MoodOption, ToneOption } from '../types';

export class SoundEngine {
  private audio: AudioManager;
  private loaded = false;
  private padStarted = false;
  private padOscs: OscillatorNode[] = [];
  private padFilter: BiquadFilterNode | null = null;
  private padGain: GainNode | null = null;
  private currentMood: MoodOption = 'Eerie';
  private currentTone: ToneOption = 'Sarcastic';

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'diction_dimmer_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/booth_bgm.mp3',
      fader: 'assets/audio/sfx_fader_click.wav',
      clue: 'assets/audio/sfx_clue_found.wav',
      miss: 'assets/audio/sfx_tap_miss.wav',
      tick: 'assets/audio/sfx_tick.wav',
      spotlight: 'assets/audio/sfx_spotlight.wav',
      ovation: 'assets/audio/sfx_ovation.wav',
      directorNote: 'assets/audio/sfx_director_note.wav',
      button: 'assets/audio/sfx_button.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    this.audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
    this.startAmbientPad();
    this.updateAmbience(this.currentTone, this.currentMood);
  }

  private startAmbientPad(): void {
    if (this.padStarted || !this.audio.context || !this.audio.bgmGain) return;
    const ctx = this.audio.context;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.value = 0.055;

    filter.connect(gain);
    gain.connect(this.audio.bgmGain);

    const oscs: OscillatorNode[] = [];
    const freqs = MOOD_LIGHTING[this.currentMood].chordHz;
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.value = freqs[i];
      osc.connect(filter);
      osc.start();
      oscs.push(osc);
    }

    this.padOscs = oscs;
    this.padFilter = filter;
    this.padGain = gain;
    this.padStarted = true;
  }

  public updateAmbience(tone: ToneOption, mood: MoodOption): void {
    this.currentTone = tone;
    this.currentMood = mood;
    if (!this.padStarted || !this.audio.context || !this.padFilter || !this.padGain) return;

    const ctx = this.audio.context;
    const now = ctx.currentTime;
    const moodProfile = MOOD_LIGHTING[mood];
    const toneProfile = TONE_LIGHTING[tone];

    moodProfile.chordHz.forEach((hz, idx) => {
      const osc = this.padOscs[idx];
      if (osc) {
        osc.frequency.setTargetAtTime(hz, now, 0.14);
      }
    });

    const cutoff = 380 + toneProfile.warmth * 640;
    this.padFilter.frequency.setTargetAtTime(cutoff, now, 0.15);
    this.padGain.gain.setTargetAtTime(0.045 + moodProfile.intensity * 0.03, now, 0.15);
  }

  public playFaderClick(pitchShift = 1): void {
    this.audio.playSfx('fader', { volume: 0.65, rate: pitchShift, jitter: 0.03 });
  }

  public playClueFound(): void {
    this.audio.playSfx('clue', { volume: 0.78, jitter: 0.04 });
  }

  public playMissTap(): void {
    this.audio.playSfx('miss', { volume: 0.48 });
  }

  public playTick(urgent = false): void {
    this.audio.playSfx('tick', { volume: urgent ? 0.55 : 0.25, rate: urgent ? 1.18 : 1.0 });
  }

  public playSpotlight(): void {
    this.audio.playSfx('spotlight', { volume: 0.8 });
  }

  public playOvation(): void {
    this.audio.playSfx('ovation', { volume: 0.85 });
  }

  public playDirectorNote(): void {
    this.audio.playSfx('directorNote', { volume: 0.72 });
  }

  public playButton(): void {
    this.audio.playSfx('button', { volume: 0.58 });
  }

  public toggleMute(): boolean {
    const next = this.audio.toggleMute();
    return next;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public dispose(): void {
    for (const osc of this.padOscs) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already-stopped oscillators
      }
    }
    this.padOscs = [];
    this.padStarted = false;
    this.audio.dispose();
  }
}
