import { createAudio } from '@pillowfort/web-kit/audio';
import { deskBus } from './events';

const audio = createAudio({
  bgmVolume: 0.32,
  sfxVolume: 0.85,
  muteStorageKey: 'headline_thermostat_muted',
  defaultSfxMinGapMs: 35,
});

let loaded = false;
let bgmStarted = false;

export async function initAudio(): Promise<void> {
  if (loaded) return;
  loaded = true;
  await audio.load({
    bgm: 'assets/audio/newsroom_lofi.mp3',
    click: 'assets/audio/sfx_typewriter_click.wav',
    thud: 'assets/audio/sfx_ink_thud.wav',
    match: 'assets/audio/sfx_match_chime.wav',
    mismatch: 'assets/audio/sfx_mismatch_thud.wav',
    complete: 'assets/audio/sfx_shift_complete.wav',
  });
}

export function unlockAndStartBgm(): void {
  audio.unlock();
  if (!bgmStarted) {
    bgmStarted = true;
    audio.playBgm('bgm', { loop: true, volume: 0.3, fadeMs: 600 });
  }
}

export function playTypewriterClick(levelOffset = 0): void {
  audio.unlock();
  // Subtle pitch shift across the connotation spectrum (-2..+2)
  const rate = 0.94 + (levelOffset + 2) * 0.035;
  audio.playSfx('click', { volume: 0.72, rate, jitter: 0.02, minGapMs: 28 });
}

export function playPublishFeedback(hit: boolean): void {
  audio.unlock();
  audio.playSfx('thud', { volume: 0.88, rate: 1.0, minGapMs: 60 });
  window.setTimeout(() => {
    audio.playSfx(hit ? 'match' : 'mismatch', { volume: 0.8, minGapMs: 60 });
  }, 110);
}

export function playShiftComplete(): void {
  audio.unlock();
  audio.playSfx('complete', { volume: 0.85, minGapMs: 120 });
}

export function toggleMute(): boolean {
  const muted = audio.toggleMute();
  deskBus.emit('audio:mute', muted);
  return muted;
}

export function isMuted(): boolean {
  return audio.isMuted();
}
