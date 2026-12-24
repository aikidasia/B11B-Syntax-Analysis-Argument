import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { SaveData } from '../types';

const SAVE_KEY = 'spelling_weld_vault_save_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  highestVault: 1,
  totalWeldsCertified: 0,
  collectedBadgeIds: [],
};

function sanitizeSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SAVE, collectedBadgeIds: [] };
  }
  const obj = raw as Partial<SaveData>;
  return {
    schemaVersion: 1,
    highScore: Number.isFinite(obj.highScore) && (obj.highScore ?? 0) >= 0 ? Math.floor(obj.highScore!) : 0,
    highestVault: Number.isFinite(obj.highestVault) && (obj.highestVault ?? 1) >= 1 ? Math.floor(obj.highestVault!) : 1,
    totalWeldsCertified:
      Number.isFinite(obj.totalWeldsCertified) && (obj.totalWeldsCertified ?? 0) >= 0
        ? Math.floor(obj.totalWeldsCertified!)
        : 0,
    collectedBadgeIds: Array.isArray(obj.collectedBadgeIds)
      ? Array.from(new Set(obj.collectedBadgeIds.filter((x): x is string => typeof x === 'string')))
      : [],
  };
}

export class VaultStorage {
  data: SaveData = { ...DEFAULT_SAVE, collectedBadgeIds: [] };
  private unsubAutoSave: (() => void) | null = null;

  async hydrate(): Promise<SaveData> {
    try {
      const loaded = await loadState<SaveData>(SAVE_KEY, DEFAULT_SAVE);
      this.data = sanitizeSave(loaded);
    } catch {
      this.data = { ...DEFAULT_SAVE, collectedBadgeIds: [] };
    }
    return this.data;
  }

  startAutoSave(): void {
    if (this.unsubAutoSave) return;
    this.unsubAutoSave = registerAutoSave(() => ({ [SAVE_KEY]: this.data }), {
      intervalMs: 12000,
    });
  }

  stopAutoSave(): void {
    if (this.unsubAutoSave) {
      this.unsubAutoSave();
      this.unsubAutoSave = null;
    }
  }

  async commit(): Promise<void> {
    try {
      await saveState(SAVE_KEY, this.data);
    } catch {
      // Non-fatal in sandboxed/offline environments
    }
  }

  recordWeld(score: number, badgeId?: string): boolean {
    this.data.totalWeldsCertified += 1;
    if (score > this.data.highScore) {
      this.data.highScore = score;
    }
    let isNewBadge = false;
    if (badgeId && !this.data.collectedBadgeIds.includes(badgeId)) {
      this.data.collectedBadgeIds.push(badgeId);
      isNewBadge = true;
    }
    return isNewBadge;
  }

  recordVaultClear(nextVault: number, score: number): void {
    if (nextVault > this.data.highestVault) {
      this.data.highestVault = nextVault;
    }
    if (score > this.data.highScore) {
      this.data.highScore = score;
    }
    void this.commit();
  }
}

export const vaultStorage = new VaultStorage();
