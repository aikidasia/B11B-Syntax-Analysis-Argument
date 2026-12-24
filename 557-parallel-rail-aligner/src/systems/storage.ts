import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { SaveData } from '../types';

const SAVE_KEY = 'parallel_rail_records_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  runsCleared: 0,
  bestTimeLeft: 0,
};

export async function loadRecords(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SAVE };
  }
  return {
    schemaVersion: 1,
    highScore: Number.isFinite(raw.highScore) ? Math.max(0, Math.floor(raw.highScore as number)) : 0,
    runsCleared: Number.isFinite(raw.runsCleared) ? Math.max(0, Math.floor(raw.runsCleared as number)) : 0,
    bestTimeLeft: Number.isFinite(raw.bestTimeLeft) ? Math.max(0, raw.bestTimeLeft as number) : 0,
  };
}

export async function persistRunRecords(
  current: SaveData,
  score: number,
  won: boolean,
  timeLeft: number,
): Promise<SaveData> {
  const next: SaveData = {
    schemaVersion: 1,
    highScore: Math.max(current.highScore, Math.floor(score)),
    runsCleared: current.runsCleared + (won ? 1 : 0),
    bestTimeLeft: won ? Math.max(current.bestTimeLeft, Math.round(timeLeft * 10) / 10) : current.bestTimeLeft,
  };
  await saveState(SAVE_KEY, next);
  return next;
}
