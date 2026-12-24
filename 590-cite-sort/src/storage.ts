import { loadState, saveState } from '@pillowfort/web-kit/platform';
import type { GameMode, SaveData } from './types';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  reputation: 0,
  totalPublished: 0,
  bestShift: 0,
  preferredMode: 'MIXED',
};

const SAVE_KEY = 'cite_sort_save_v1';

function isValidMode(val: unknown): val is GameMode {
  return val === 'MLA' || val === 'APA' || val === 'MIXED';
}

export async function loadPlayerSave(): Promise<SaveData> {
  try {
    const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
    if (!raw || typeof raw !== 'object') {
      return { ...DEFAULT_SAVE };
    }
    return {
      schemaVersion: 1,
      highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
      reputation: Number.isFinite(raw.reputation) ? Math.max(0, Number(raw.reputation)) : 0,
      totalPublished: Number.isFinite(raw.totalPublished) ? Math.max(0, Number(raw.totalPublished)) : 0,
      bestShift: Number.isFinite(raw.bestShift) ? Math.max(0, Number(raw.bestShift)) : 0,
      preferredMode: isValidMode(raw.preferredMode) ? raw.preferredMode : 'MIXED',
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export async function persistPlayerSave(data: SaveData): Promise<void> {
  try {
    await saveState(SAVE_KEY, data);
  } catch {
    // Fallback silently if storage bridge is unavailable
  }
}
