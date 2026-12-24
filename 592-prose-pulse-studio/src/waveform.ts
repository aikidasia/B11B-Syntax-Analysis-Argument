import type { MatchAnalysis, PunctuationMark, WaveformData } from './types';

export const WAVEFORM_SAMPLES = 360;

/**
 * Deterministically synthesizes a continuous 2D oscilloscope waveform from prose
 * segments and punctuation marks.
 *
 * Rhetorical pacing physics:
 * - Long flowing sentences ('none', ',') produce wide, low-frequency rolling swells.
 * - Short sentences / fragments ('.') produce tight, high-frequency staccato bursts
 *   with crisp silent troughs at the period boundary.
 * - Em-dashes ('—') produce a dramatic upward surge and sudden vertical cliff drop.
 * - Semicolons (';') produce a balanced twin-peak harmonic bridge.
 * - Ellipses ('...') produce a tapering, lingering hush before the next clause.
 */
export function synthesizeWaveform(
  segments: string[],
  marks: PunctuationMark[],
  sampleCount: number = WAVEFORM_SAMPLES
): WaveformData {
  // Compute normalized segment bounds proportional to word/character weight
  const weights = segments.map((s) => Math.max(5, s.length * 0.65 + s.split(/\s+/).length * 3.5));
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const segmentBounds: Array<{ start: number; end: number }> = [];
  const slotPositions: number[] = [];
  let cursor = 0;
  for (let i = 0; i < segments.length; i++) {
    const span = weights[i] / totalWeight;
    const start = cursor;
    const end = i === segments.length - 1 ? 1 : cursor + span;
    segmentBounds.push({ start, end });
    if (i < segments.length - 1) {
      slotPositions.push(end);
    }
    cursor = end;
  }

  // Group segments into sentences (broken by '.' or '—') to compute local pacing density
  const sentenceLengthBySeg: number[] = new Array(segments.length).fill(1);
  let runStart = 0;
  for (let i = 0; i < segments.length; i++) {
    const isHardBreak = i === segments.length - 1 || marks[i] === '.';
    if (isHardBreak) {
      const len = i - runStart + 1;
      for (let j = runStart; j <= i; j++) {
        sentenceLengthBySeg[j] = len;
      }
      runStart = i + 1;
    }
  }

  const samples = new Float32Array(sampleCount);

  for (let s = 0; s < sampleCount; s++) {
    const t = s / (sampleCount - 1);

    // Find active segment
    let segIdx = segments.length - 1;
    for (let i = 0; i < segmentBounds.length; i++) {
      if (t <= segmentBounds[i].end + 1e-6) {
        segIdx = i;
        break;
      }
    }

    const bound = segmentBounds[segIdx];
    const localU = Math.max(0, Math.min(1, (t - bound.start) / Math.max(0.001, bound.end - bound.start)));
    const sentLen = sentenceLengthBySeg[segIdx];
    const prevMark: PunctuationMark | null = segIdx > 0 ? marks[segIdx - 1] : null;
    const nextMark: PunctuationMark | null = segIdx < marks.length ? marks[segIdx] : null;

    // Base wave character from sentence length:
    // sentLen >= 3 => calm flowing wide sine swell
    // sentLen === 1 => rapid punchy staccato pulse
    let val = 0;

    if (sentLen >= 3) {
      // Long flowing memoir wave: gentle low-frequency swell
      const globalPhase = t * Math.PI * (3.2 + segments.length * 0.35);
      val = Math.sin(globalPhase) * 0.44 + Math.sin(globalPhase * 0.5 + 0.7) * 0.16;
    } else if (sentLen === 2) {
      // Medium poised cadence
      const phase = localU * Math.PI * 2.5 + segIdx * 1.1;
      val = Math.sin(phase) * 0.52 + Math.sin(phase * 2) * 0.14;
    } else {
      // Short punchy staccato beat (thriller fragment)
      const env = Math.sin(localU * Math.PI);
      const sharpEnv = Math.pow(Math.max(0, env), 0.55);
      const carrier = Math.sin(localU * Math.PI * 6.0) * 0.72 + Math.sin(localU * Math.PI * 12.0) * 0.22;
      val = carrier * sharpEnv * 0.88;
    }

    // Apply punctuation-specific shaping near the right boundary (nextMark)
    if (nextMark !== null) {
      const distToRight = 1 - localU;
      if (nextMark === '.') {
        // Hard staccato cut & drop to silence at the period
        if (distToRight < 0.24) {
          const cut = distToRight / 0.24;
          val *= cut * cut;
        }
        // Extra crisp punch just before the period
        if (distToRight >= 0.22 && distToRight < 0.48) {
          const punch = Math.sin(((distToRight - 0.22) / 0.26) * Math.PI);
          val += punch * 0.38 * (segIdx % 2 === 0 ? 1 : -1);
        }
      } else if (nextMark === ',') {
        // Gentle dip at comma, preserving smooth flow
        if (distToRight < 0.18) {
          const dip = 0.55 + 0.45 * (distToRight / 0.18);
          val *= dip;
        }
      } else if (nextMark === '—') {
        // Em-dash: dramatic rising tension spike then abrupt cliff drop
        if (distToRight < 0.32) {
          const u = 1 - distToRight / 0.32; // 0 -> 1 toward slot
          if (u < 0.65) {
            const ramp = u / 0.65;
            val = val * (1 - ramp * 0.6) + 0.86 * Math.sin(ramp * Math.PI * 0.5);
          } else {
            // Sudden cliff drop
            const drop = (u - 0.65) / 0.35;
            val = 0.86 * (1 - drop * 1.95);
          }
        }
      } else if (nextMark === ';') {
        // Semicolon: poised harmonic crest settling cleanly to mid-zero
        if (distToRight < 0.28) {
          const u = 1 - distToRight / 0.28;
          val = val * 0.35 + Math.sin(u * Math.PI) * 0.68;
        }
      } else if (nextMark === '...') {
        // Ellipsis: lingering decaying trail into suspenseful hush
        if (distToRight < 0.46) {
          const u = 1 - distToRight / 0.46; // 0 -> 1 toward slot
          const decay = Math.pow(1 - u, 1.85);
          val = (val * 0.4 + Math.sin(u * Math.PI * 5.0) * 0.36) * decay;
        }
      } else if (nextMark === 'none') {
        // Seamless continuous merge — keep smooth wave momentum
        val *= 0.92;
      }
    }

    // Apply punctuation-specific entry shaping near the left boundary (prevMark)
    if (prevMark !== null) {
      const distToLeft = localU;
      if (prevMark === '.') {
        if (distToLeft < 0.16) {
          const rise = distToLeft / 0.16;
          val *= rise * rise;
        }
      } else if (prevMark === ',') {
        if (distToLeft < 0.18) {
          const dip = 0.55 + 0.45 * (distToLeft / 0.18);
          val *= dip;
        }
      } else if (prevMark === '—') {
        // Dramatic snap-back impact right after an em-dash
        if (distToLeft < 0.28) {
          const u = distToLeft / 0.28;
          val = -0.82 * Math.exp(-u * 3.8) + val * u;
        }
      } else if (prevMark === ';') {
        // Symmetrical parallel twin-crest after semicolon
        if (distToLeft < 0.28) {
          const u = distToLeft / 0.28;
          val = val * 0.35 - Math.sin(u * Math.PI) * 0.66;
        }
      } else if (prevMark === '...') {
        // Slow atmospheric emergence after ellipsis
        if (distToLeft < 0.25) {
          val *= distToLeft / 0.25;
        }
      }
    }

    // Smooth cosine outer fade at the edges of the oscilloscope
    const leftEdge = t < 0.06 ? 0.5 - 0.5 * Math.cos((t / 0.06) * Math.PI) : 1;
    const rightEdge = t > 0.94 ? 0.5 - 0.5 * Math.cos(((1 - t) / 0.06) * Math.PI) : 1;
    const edgeFade = leftEdge * rightEdge;
    samples[s] = Math.max(-0.96, Math.min(0.96, val * edgeFade));
  }

  return { samples, slotPositions, segmentBounds };
}

/**
 * Compares the player's edited waveform against the director's target curve
 * and returns Match %, per-slot match status, and lock state.
 */
export function analyzeMatch(
  playerWave: WaveformData,
  targetWave: WaveformData,
  playerMarks: PunctuationMark[],
  targetMarks: PunctuationMark[]
): MatchAnalysis {
  const n = Math.min(playerWave.samples.length, targetWave.samples.length);
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    const diff = playerWave.samples[i] - targetWave.samples[i];
    sumSq += diff * diff;
  }
  const rmsError = Math.sqrt(sumSq / Math.max(1, n));

  const slotMatches = targetMarks.map((tm, i) => playerMarks[i] === tm);
  const exactSlotRatio = slotMatches.filter(Boolean).length / Math.max(1, targetMarks.length);
  const allSlotsMatch = slotMatches.every(Boolean);

  // Blend waveform similarity (65%) + exact slot accuracy (35%) so the meter feels
  // immediately responsive to both continuous wave shape and discrete punctuation choices
  const waveScore = Math.max(0, Math.min(1, 1 - rmsError / 0.72));
  const rawPercent = allSlotsMatch ? 100 : Math.min(97, Math.round((waveScore * 0.65 + exactSlotRatio * 0.35) * 100));

  return {
    matchPercent: rawPercent,
    isLocked: allSlotsMatch || rmsError < 0.015,
    slotMatches,
    rmsError,
  };
}
