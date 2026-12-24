import { loadState, saveState } from '@pillowfort/web-kit/platform';
import type { PersistentData } from './types';

const STORAGE_KEY = 'verbal_disguise_academy_v1';

const DEFAULT_DATA: PersistentData = {
  schemaVersion: 1,
  bestScore: 0,
  highestShift: 1,
  totalUnmasked: 0,
  bestStreak: 0,
};

export async function loadAcademyProgress(): Promise<PersistentData> {
  const raw = await loadState<Partial<PersistentData>>(STORAGE_KEY, DEFAULT_DATA);
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_DATA };
  }
  return {
    schemaVersion: 1,
    bestScore: Number.isFinite(raw.bestScore) ? Math.max(0, raw.bestScore!) : 0,
    highestShift: Number.isFinite(raw.highestShift) ? Math.max(1, raw.highestShift!) : 1,
    totalUnmasked: Number.isFinite(raw.totalUnmasked) ? Math.max(0, raw.totalUnmasked!) : 0,
    bestStreak: Number.isFinite(raw.bestStreak) ? Math.max(0, raw.bestStreak!) : 0,
  };
}

export async function saveAcademyProgress(data: PersistentData): Promise<void> {
  await saveState(STORAGE_KEY, data);
}
