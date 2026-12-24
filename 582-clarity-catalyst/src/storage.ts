import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { SaveData } from './types';

const SAVE_KEY = 'clarity_catalyst_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  highestDraftIndex: 0,
  draftGrades: {},
};

export async function loadProgress(): Promise<SaveData> {
  try {
    const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
    if (!raw || typeof raw !== 'object') {
      return { ...DEFAULT_SAVE, draftGrades: {} };
    }
    return {
      schemaVersion: 1,
      highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
      highestDraftIndex: Number.isFinite(raw.highestDraftIndex)
        ? Math.max(0, Number(raw.highestDraftIndex))
        : 0,
      draftGrades:
        raw.draftGrades && typeof raw.draftGrades === 'object'
          ? { ...raw.draftGrades }
          : {},
    };
  } catch {
    return { ...DEFAULT_SAVE, draftGrades: {} };
  }
}

export async function saveProgress(data: SaveData): Promise<void> {
  try {
    await saveState(SAVE_KEY, data);
  } catch {
    // Graceful no-op if storage unavailable
  }
}
