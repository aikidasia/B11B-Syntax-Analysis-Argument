import { MOOD_BY_ID } from '../data/moods';
import type { ValveStates, VerbMood } from '../types';

/**
 * Resolves which Verb Mood channel is currently connected from the Intake port
 * through the 4 binary brass diverter valves (J0..J3):
 *
 *  Intake -> J0
 *    J0 = 0 -> J1
 *      J1 = 0 -> indicative (ch 0)
 *      J1 = 1 -> J2
 *        J2 = 0 -> imperative (ch 1)
 *        J2 = 1 -> interrogative (ch 2)
 *    J0 = 1 -> J3
 *      J3 = 0 -> conditional (ch 3)
 *      J3 = 1 -> subjunctive (ch 4)
 */
export function resolveConnectedMood(v: ValveStates): VerbMood {
  if (v.j0 === 0) {
    if (v.j1 === 0) return 'indicative';
    return v.j2 === 0 ? 'imperative' : 'interrogative';
  }
  return v.j3 === 0 ? 'conditional' : 'subjunctive';
}

/**
 * Updates only the valves along the path to the requested mood channel,
 * preserving unrelated valve positions for authentic mechanical feel.
 */
export function alignValvesToMood(
  current: ValveStates,
  mood: VerbMood,
): ValveStates {
  const path = MOOD_BY_ID[mood].valvePath;
  return {
    j0: path[0],
    j1: path[1] !== null ? path[1] : current.j1,
    j2: path[2] !== null ? path[2] : current.j2,
    j3: path[3] !== null ? path[3] : current.j3,
  };
}

/**
 * Returns the ordered sequence of node IDs along the active circuit path:
 * 'intake' -> 'j0' -> ... -> 'ch_<index>'
 */
export function getActiveNodePath(v: ValveStates): string[] {
  const path = ['intake', 'j0'];
  if (v.j0 === 0) {
    path.push('j1');
    if (v.j1 === 0) {
      path.push('ch_0');
    } else {
      path.push('j2');
      path.push(v.j2 === 0 ? 'ch_1' : 'ch_2');
    }
  } else {
    path.push('j3');
    path.push(v.j3 === 0 ? 'ch_3' : 'ch_4');
  }
  return path;
}
