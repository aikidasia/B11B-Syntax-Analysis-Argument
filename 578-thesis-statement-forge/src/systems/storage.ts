import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { SavedProgress } from '../types';

const STORAGE_KEY = 'thesis_forge_progress_v1';

const DEFAULT_PROGRESS: SavedProgress = {
  highScore: 0,
  bestStreak: 0,
  completedBlueprints: 0,
};

export async function loadProgress(): Promise<SavedProgress> {
  const raw = await loadState<Partial<SavedProgress>>(STORAGE_KEY, DEFAULT_PROGRESS);
  return {
    highScore: Number.isFinite(raw?.highScore) ? Number(raw.highScore) : 0,
    bestStreak: Number.isFinite(raw?.bestStreak) ? Number(raw.bestStreak) : 0,
    completedBlueprints: Number.isFinite(raw?.completedBlueprints) ? Number(raw.completedBlueprints) : 0,
  };
}

export async function saveProgress(progress: SavedProgress): Promise<void> {
  await saveState(STORAGE_KEY, {
    highScore: Math.max(0, Math.round(progress.highScore)),
    bestStreak: Math.max(0, Math.round(progress.bestStreak)),
    completedBlueprints: Math.max(0, Math.round(progress.completedBlueprints)),
  });
}

export function setupAutoSave(getSnapshot: () => SavedProgress): () => void {
  return registerAutoSave(() => getSnapshot(), {
    intervalMs: 12000,
    key: STORAGE_KEY,
  });
}
