import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { SaveData, UpgradeId } from './types';

const SAVE_KEY = 'clause_crane_save_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedLevel: 1,
  completedLevels: [],
  highScore: 0,
  coins: 0,
  bestStreak: 0,
  upgrades: {
    stabilizerHook: false,
    quickWinch: false,
    blueprintMagnifier: false,
  },
};

export async function hydrateSave(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData> | null>(SAVE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE);
  }
  const rawUpgrades = raw.upgrades && typeof raw.upgrades === 'object' ? raw.upgrades : ({} as Partial<Record<UpgradeId, boolean>>);
  return {
    schemaVersion: 1,
    unlockedLevel: Number.isFinite(raw.unlockedLevel) ? Math.max(1, Math.min(10, Number(raw.unlockedLevel))) : 1,
    completedLevels: Array.isArray(raw.completedLevels)
      ? raw.completedLevels.filter((n): n is number => Number.isFinite(n))
      : [],
    highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
    coins: Number.isFinite(raw.coins) ? Math.max(0, Number(raw.coins)) : 0,
    bestStreak: Number.isFinite(raw.bestStreak) ? Math.max(0, Number(raw.bestStreak)) : 0,
    upgrades: {
      stabilizerHook: Boolean(rawUpgrades.stabilizerHook),
      quickWinch: Boolean(rawUpgrades.quickWinch),
      blueprintMagnifier: Boolean(rawUpgrades.blueprintMagnifier),
    },
  };
}

export async function persistSave(data: SaveData): Promise<void> {
  await saveState(SAVE_KEY, data);
}

export function bindAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(() => ({ [SAVE_KEY]: getSnapshot() }), { intervalMs: 12000 });
}
