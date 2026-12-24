import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { SaveData } from './types';

const SAVE_KEY = 'clause_circuit_forge_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestStreak: 0,
  manuscriptsMastered: 0,
};

export async function loadRecords(): Promise<SaveData> {
  try {
    const raw = await loadState<Partial<SaveData> | null>(SAVE_KEY, null);
    if (!raw || typeof raw !== 'object') {
      return { ...DEFAULT_SAVE };
    }
    return {
      schemaVersion: 1,
      highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
      bestStreak: Number.isFinite(raw.bestStreak) ? Math.max(0, Number(raw.bestStreak)) : 0,
      manuscriptsMastered: Number.isFinite(raw.manuscriptsMastered)
        ? Math.max(0, Number(raw.manuscriptsMastered))
        : 0,
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export async function saveRecords(data: SaveData): Promise<void> {
  try {
    await saveState(SAVE_KEY, {
      schemaVersion: 1,
      highScore: Math.max(0, Math.round(data.highScore)),
      bestStreak: Math.max(0, Math.round(data.bestStreak)),
      manuscriptsMastered: Math.max(0, Math.round(data.manuscriptsMastered)),
    });
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function bindAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(
    () => ({
      [SAVE_KEY]: getSnapshot(),
    }),
    { intervalMs: 12000 },
  );
}
