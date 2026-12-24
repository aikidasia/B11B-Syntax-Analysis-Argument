import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { SaveState } from './types';

const SAVE_KEY = 'civic_dispatch_save_v1';
const HIGH_SCORE_KEY = 'civic_dispatch_high_score';

export const DEFAULT_SAVE: SaveState = {
  schemaVersion: 1,
  unlockedChapterIndex: 0,
  completedMemoIds: [],
  completedChapterIds: [],
  unlockedUpgradeIds: [],
  masteredWordIds: [],
  civicTrust: 0,
  clarityStreak: 0,
  highScore: 0,
};

export async function hydrateSaveState(): Promise<SaveState> {
  const raw = await loadState<Partial<SaveState> | null>(SAVE_KEY, null);
  const highScoreRaw = await loadState<number>(HIGH_SCORE_KEY, 0);
  const highScore = Number.isFinite(highScoreRaw) ? highScoreRaw : 0;

  if (!raw || typeof raw !== 'object') {
    return {
      ...structuredClone(DEFAULT_SAVE),
      highScore,
    };
  }

  return {
    ...structuredClone(DEFAULT_SAVE),
    ...raw,
    unlockedChapterIndex: Number.isFinite(raw.unlockedChapterIndex)
      ? Math.max(0, Math.min(2, Number(raw.unlockedChapterIndex)))
      : 0,
    completedMemoIds: Array.isArray(raw.completedMemoIds) ? raw.completedMemoIds : [],
    completedChapterIds: Array.isArray(raw.completedChapterIds) ? raw.completedChapterIds : [],
    unlockedUpgradeIds: Array.isArray(raw.unlockedUpgradeIds) ? raw.unlockedUpgradeIds : [],
    masteredWordIds: Array.isArray(raw.masteredWordIds) ? raw.masteredWordIds : [],
    civicTrust: Number.isFinite(raw.civicTrust) ? Number(raw.civicTrust) : 0,
    clarityStreak: Number.isFinite(raw.clarityStreak) ? Number(raw.clarityStreak) : 0,
    highScore: Math.max(
      highScore,
      Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0
    ),
  };
}

export async function persistSaveState(state: SaveState): Promise<void> {
  const best = Math.max(state.highScore, state.civicTrust);
  state.highScore = best;
  await Promise.all([
    saveState(SAVE_KEY, state),
    saveState(HIGH_SCORE_KEY, best),
  ]);
}

export function bindAutoSave(getSnapshot: () => SaveState): () => void {
  return registerAutoSave(
    () => {
      const snap = getSnapshot();
      return {
        [SAVE_KEY]: snap,
        [HIGH_SCORE_KEY]: Math.max(snap.highScore, snap.civicTrust),
      };
    },
    { intervalMs: 12000 }
  );
}
