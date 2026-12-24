import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { SaveData } from './types';

const SAVE_KEY = 'pronoun_shutter_lab_save_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedTiers: [0],
  earnedBadges: [],
  highScore: 0,
  totalCleared: 0,
  totalShutterChecks: 0,
};

function sanitizeSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_SAVE,
      unlockedTiers: [...DEFAULT_SAVE.unlockedTiers],
      earnedBadges: [],
    };
  }
  const obj = raw as Record<string, unknown>;
  const unlockedRaw = Array.isArray(obj.unlockedTiers) ? obj.unlockedTiers : [0];
  const unlockedSet = new Set<number>([0]);
  for (const t of unlockedRaw) {
    if (typeof t === 'number' && Number.isInteger(t) && t >= 0 && t <= 2) {
      unlockedSet.add(t);
    }
  }
  const badgesRaw = Array.isArray(obj.earnedBadges) ? obj.earnedBadges : [];
  const badges = badgesRaw.filter((b): b is string => typeof b === 'string');

  return {
    schemaVersion: 1,
    unlockedTiers: Array.from(unlockedSet).sort((a, b) => a - b),
    earnedBadges: Array.from(new Set(badges)),
    highScore: Number.isFinite(obj.highScore) ? Math.max(0, Number(obj.highScore)) : 0,
    totalCleared: Number.isFinite(obj.totalCleared) ? Math.max(0, Number(obj.totalCleared)) : 0,
    totalShutterChecks: Number.isFinite(obj.totalShutterChecks)
      ? Math.max(0, Number(obj.totalShutterChecks))
      : 0,
  };
}

export async function loadLabSave(): Promise<SaveData> {
  try {
    const raw = await loadState<SaveData>(SAVE_KEY, DEFAULT_SAVE);
    return sanitizeSave(raw);
  } catch {
    return sanitizeSave(null);
  }
}

export async function persistLabSave(data: SaveData): Promise<void> {
  try {
    await saveState(SAVE_KEY, sanitizeSave(data));
  } catch {
    // Ignore storage failures
  }
}

export function bindLabAutoSave(getSnapshot: () => SaveData): () => void {
  try {
    return registerAutoSave(() => ({ [SAVE_KEY]: sanitizeSave(getSnapshot()) }), {
      intervalMs: 12000,
    });
  } catch {
    return () => {};
  }
}
