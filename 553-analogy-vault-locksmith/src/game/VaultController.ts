import EventEmitter from 'eventemitter3';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { ANALOGY_TYPES, buildRightOptions, generateVaultPuzzle } from '../data/analogies';
import type { VaultAudio } from '../audio';
import type {
  AnalogyTypeId,
  GameScreen,
  GameSnapshot,
  PersistedRecords,
  VaultPuzzle,
  VaultStep,
} from '../types';

const DEFAULT_RECORDS: PersistedRecords = {
  schemaVersion: 1,
  highScore: 0,
  bestStreak: 0,
  totalVaultsOpened: 0,
  bestAvgSpeedSec: 0,
};

export interface VaultEventMap {
  change: (snapshot: GameSnapshot) => void;
  tumblerTurn: (delta: number) => void;
  bridgeLocked: (accentColor: number) => void;
  errorClank: (reason: 'bridge' | 'reversed' | 'mismatch') => void;
  rustCrack: () => void;
  rustScramble: () => void;
  vaultUnlock: (accentColor: number) => void;
  vaultLoaded: (puzzle: VaultPuzzle) => void;
}

export class VaultController extends EventEmitter<VaultEventMap> {
  private readonly audio: VaultAudio;
  private screen: GameScreen = 'title';
  private score = 0;
  private highScore = 0;
  private vaultsOpened = 0;
  private streak = 0;
  private bestStreak = 0;
  private elapsedSec = 0;
  private vaultStartElapsed = 0;
  private totalVaultSolveSec = 0;
  private step: VaultStep = 'bridge';
  private tutorialMode = true;
  private selectedBridge: AnalogyTypeId | null = null;
  private tumblerIndex = 0;
  private puzzle: VaultPuzzle | null = null;
  private feedbackText = 'Lock the relationship bridge on the fulcrum first.';
  private feedbackKind: 'neutral' | 'success' | 'error' | 'rusted' = 'neutral';
  private wrongBridgeId: AnalogyTypeId | null = null;
  private paused = false;

  // Deterministic timers advanced by update/sim
  private errorTimer = 0;
  private unlockTimer = 0;
  private scrambleCooldown = 0;
  private recentKeys = new Set<string>();
  private records: PersistedRecords = { ...DEFAULT_RECORDS };
  private unsubAutoSave: (() => void) | null = null;

  constructor(audio: VaultAudio) {
    super();
    this.audio = audio;
  }

  async loadRecords(): Promise<void> {
    const loaded = await loadState<Partial<PersistedRecords>>('analogy_vault_records', DEFAULT_RECORDS);
    this.records = {
      schemaVersion: 1,
      highScore: Number.isFinite(loaded?.highScore) ? Math.max(0, Number(loaded.highScore)) : 0,
      bestStreak: Number.isFinite(loaded?.bestStreak) ? Math.max(0, Number(loaded.bestStreak)) : 0,
      totalVaultsOpened: Number.isFinite(loaded?.totalVaultsOpened)
        ? Math.max(0, Number(loaded.totalVaultsOpened))
        : 0,
      bestAvgSpeedSec: Number.isFinite(loaded?.bestAvgSpeedSec)
        ? Math.max(0, Number(loaded.bestAvgSpeedSec))
        : 0,
    };
    this.highScore = this.records.highScore;
    this.bestStreak = Math.max(this.bestStreak, this.records.bestStreak);

    this.unsubAutoSave?.();
    this.unsubAutoSave = registerAutoSave(
      () => ({
        analogy_vault_records: this.buildRecordsPayload(),
      }),
      { intervalMs: 12000 }
    );
    this.emitChange();
  }

  private buildRecordsPayload(): PersistedRecords {
    const avgSpeed = this.getAvgSpeedSec();
    const bestAvg =
      avgSpeed > 0 && (this.records.bestAvgSpeedSec === 0 || avgSpeed < this.records.bestAvgSpeedSec)
        ? Number(avgSpeed.toFixed(1))
        : this.records.bestAvgSpeedSec;
    return {
      schemaVersion: 1,
      highScore: Math.max(this.records.highScore, this.score, this.highScore),
      bestStreak: Math.max(this.records.bestStreak, this.bestStreak),
      totalVaultsOpened: this.records.totalVaultsOpened,
      bestAvgSpeedSec: bestAvg,
    };
  }

  private persistRecords(): void {
    this.records = this.buildRecordsPayload();
    this.highScore = this.records.highScore;
    void saveState('analogy_vault_records', this.records);
  }

  startGame(): void {
    this.audio.unlockAndStartBgm();
    this.screen = 'playing';
    this.score = 0;
    this.vaultsOpened = 0;
    this.streak = 0;
    this.elapsedSec = 0;
    this.totalVaultSolveSec = 0;
    this.errorTimer = 0;
    this.unlockTimer = 0;
    this.recentKeys.clear();
    this.loadNextVault(1);
    this.emitChange();
  }

  endSession(): void {
    if (this.screen !== 'playing') return;
    this.screen = 'gameover';
    this.persistRecords();
    this.emitChange();
  }

  continueSession(): void {
    this.audio.unlockAndStartBgm();
    if (!this.puzzle) {
      this.startGame();
      return;
    }
    this.screen = 'playing';
    this.emitChange();
  }

  toggleTutorial(): void {
    this.tutorialMode = !this.tutorialMode;
    this.audio.playSfx('tumbler_click', 1.15);
    if (this.screen === 'playing' && this.puzzle) {
      this.puzzle = {
        ...this.puzzle,
        isTutorial: this.tutorialMode && this.puzzle.vaultNumber <= 2,
      };
      if (this.step === 'bridge') {
        this.feedbackText = this.tutorialMode
          ? `Step 1: Pick the relationship bridge for "${this.puzzle.leftPair.first} : ${this.puzzle.leftPair.second}".`
          : 'Step 1: Lock the matching relationship bridge on the fulcrum.';
      }
    }
    this.emitChange();
  }

  toggleMute(): void {
    this.audio.toggleMute();
    this.emitChange();
  }

  setPaused(flag: boolean): void {
    this.paused = flag;
  }

  private loadNextVault(vaultNumber: number): void {
    const puzzle = generateVaultPuzzle(vaultNumber, this.tutorialMode, this.recentKeys);
    this.recentKeys.add(`${puzzle.leftPair.first}:${puzzle.leftPair.second}`);
    if (this.recentKeys.size > 24) {
      const firstKey = this.recentKeys.values().next().value;
      if (firstKey) this.recentKeys.delete(firstKey);
    }

    this.puzzle = puzzle;
    this.step = 'bridge';
    this.selectedBridge = null;
    this.wrongBridgeId = null;
    this.tumblerIndex = 0;
    this.errorTimer = 0;
    this.unlockTimer = 0;
    this.vaultStartElapsed = this.elapsedSec;
    this.scrambleCooldown = puzzle.vaultNumber >= 4 ? 14 : 0;

    if (puzzle.isRusted) {
      this.feedbackKind = 'rusted';
      this.feedbackText = 'Rusted Vault! Lock the bridge, then match TWO right-tumbler pairs in a row.';
    } else if (puzzle.isTutorial) {
      this.feedbackKind = 'neutral';
      this.feedbackText = `Step 1: Identify how "${puzzle.leftPair.first}" relates to "${puzzle.leftPair.second}", then click its Bridge Card.`;
    } else {
      this.feedbackKind = 'neutral';
      this.feedbackText = 'Step 1: Lock the matching relationship bridge onto the balance fulcrum.';
    }

    this.emit('vaultLoaded', puzzle);
  }

  selectBridge(typeId: AnalogyTypeId): void {
    if (this.screen !== 'playing' || !this.puzzle || this.step !== 'bridge') return;
    this.audio.unlockAndStartBgm();

    if (typeId === this.puzzle.leftPair.type) {
      const meta = ANALOGY_TYPES[typeId];
      this.selectedBridge = typeId;
      this.wrongBridgeId = null;
      this.step = 'tumbler';
      this.score += 50;
      this.highScore = Math.max(this.highScore, this.score);
      this.feedbackKind = this.puzzle.isRusted ? 'rusted' : 'success';
      this.feedbackText = this.puzzle.isRusted
        ? `Bridge locked (${meta.label})! Match pair 1 of ${this.puzzle.rustTotal} in the exact same order.`
        : `Bridge locked (${meta.label})! Rotate the right tumbler to a matching pair in the same order.`;
      this.audio.playSfx('bridge_snap');
      this.emit('bridgeLocked', meta.accentColor);
      this.emitChange();
    } else {
      this.wrongBridgeId = typeId;
      this.score = Math.max(0, this.score - 25);
      this.streak = 0;
      this.step = 'error_delay';
      this.errorTimer = 0.72;
      this.feedbackKind = 'error';
      this.feedbackText = `Clank! "${ANALOGY_TYPES[typeId].label}" does not match "${this.puzzle.leftPair.first} : ${this.puzzle.leftPair.second}" (-25 pts).`;
      this.audio.playSfx('error_clank');
      this.emit('errorClank', 'bridge');
      this.emitChange();
    }
  }

  rotateTumbler(delta: number): void {
    if (this.screen !== 'playing' || !this.puzzle) return;
    if (this.step !== 'tumbler' && this.step !== 'bridge') return;
    const len = this.puzzle.rightOptions.length;
    if (len === 0) return;
    this.tumblerIndex = (this.tumblerIndex + delta + len * 10) % len;
    this.audio.playSfx('tumbler_click', delta > 0 ? 1.04 : 0.96);
    this.emit('tumblerTurn', delta);
    this.emitChange();
  }

  lockTumbler(): void {
    if (this.screen !== 'playing' || !this.puzzle || this.step !== 'tumbler') return;
    this.audio.unlockAndStartBgm();

    const chosen = this.puzzle.rightOptions[this.tumblerIndex];
    if (!chosen) return;

    if (chosen.isCorrect) {
      const nextStage = this.puzzle.rustStage + 1;
      if (nextStage < this.puzzle.rustTotal) {
        // Rusted vault: first pair cracked! Load a fresh second tumbler set for the same bridge
        this.puzzle = {
          ...this.puzzle,
          rustStage: nextStage,
          rightOptions: buildRightOptions(
            this.puzzle.leftPair.type,
            this.puzzle.leftPair,
            chosen.first
          ),
        };
        this.tumblerIndex = 0;
        this.score += 80;
        this.highScore = Math.max(this.highScore, this.score);
        this.feedbackKind = 'rusted';
        this.feedbackText = `Rust cracked (${nextStage}/${this.puzzle.rustTotal})! Match ONE more pair in the same order to clear the lock!`;
        this.audio.playSfx('rust_crack');
        this.emit('rustCrack');
        this.emitChange();
        return;
      }

      // Full Vault Unlock!
      this.puzzle = { ...this.puzzle, rustStage: this.puzzle.rustTotal };
      const solveDuration = Math.max(0.5, this.elapsedSec - this.vaultStartElapsed);
      this.totalVaultSolveSec += solveDuration;
      this.vaultsOpened += 1;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      this.records.totalVaultsOpened += 1;

      const speedBonus = Math.max(0, Math.round((15 - solveDuration) * 8));
      const rustBonus = this.puzzle.isRusted ? 100 : 0;
      const streakBonus = Math.min(120, this.streak * 15);
      const earned = 120 + speedBonus + rustBonus + streakBonus;
      this.score += earned;
      this.highScore = Math.max(this.highScore, this.score);

      this.step = 'unlocking';
      this.unlockTimer = 1.25;
      this.feedbackKind = 'success';
      this.feedbackText = `Vault #${this.puzzle.vaultNumber} Unlocked! +${earned} pts (${solveDuration.toFixed(1)}s)`;

      this.audio.playSfx('vault_unlock');
      this.persistRecords();
      this.emit('vaultUnlock', ANALOGY_TYPES[this.puzzle.leftPair.type].accentColor);
      this.emitChange();
    } else {
      // Wrong tumbler lock: distinguish reversed-order distractor!
      const penalty = chosen.isReversedDistractor ? 40 : 35;
      this.score = Math.max(0, this.score - penalty);
      this.streak = 0;
      this.step = 'error_delay';
      this.errorTimer = 0.8;
      this.feedbackKind = 'error';

      if (chosen.isReversedDistractor) {
        const meta = ANALOGY_TYPES[this.puzzle.leftPair.type];
        this.feedbackText = `Reversed Order! "${chosen.first} : ${chosen.second}" is backwards for ${meta.label} (-${penalty} pts).`;
        this.emit('errorClank', 'reversed');
      } else {
        this.feedbackText = `Jam! "${chosen.first} : ${chosen.second}" is ${ANALOGY_TYPES[chosen.actualType].label}, not ${ANALOGY_TYPES[this.puzzle.leftPair.type].label} (-${penalty} pts).`;
        this.emit('errorClank', 'mismatch');
      }

      this.audio.playSfx('error_clank');

      // On rusted or higher vaults, a wrong lock can trigger a rust-lock scramble
      if (this.puzzle.isRusted || this.puzzle.vaultNumber >= 5) {
        this.triggerRustScramble(false);
      }

      this.emitChange();
    }
  }

  private triggerRustScramble(announce: boolean): void {
    if (!this.puzzle) return;
    const opts = [...this.puzzle.rightOptions];
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    this.puzzle = { ...this.puzzle, rightOptions: opts };
    this.tumblerIndex = (this.tumblerIndex + 2) % opts.length;
    this.audio.playSfx('rust_scramble');
    this.emit('rustScramble');
    if (announce) {
      this.feedbackKind = 'rusted';
      this.feedbackText = 'Rust-Lock Scramble! The right tumbler slipped—re-check your alignment!';
    }
  }

  stepTime(dtSec: number): void {
    if (this.paused || this.screen !== 'playing' || !this.puzzle) return;
    const dt = Math.min(Math.max(dtSec, 0), 0.25);
    this.elapsedSec += dt;

    if (this.step === 'error_delay') {
      this.errorTimer -= dt;
      if (this.errorTimer <= 0) {
        this.errorTimer = 0;
        this.wrongBridgeId = null;
        this.step = this.selectedBridge ? 'tumbler' : 'bridge';
        this.emitChange();
      }
      return;
    }

    if (this.step === 'unlocking') {
      this.unlockTimer -= dt;
      if (this.unlockTimer <= 0) {
        this.unlockTimer = 0;
        this.loadNextVault(this.puzzle.vaultNumber + 1);
        this.emitChange();
      }
      return;
    }

    // Periodic rust-lock scramble on higher vaults during Step 2
    if (this.step === 'tumbler' && this.puzzle.vaultNumber >= 4 && this.scrambleCooldown > 0) {
      this.scrambleCooldown -= dt;
      if (this.scrambleCooldown <= 0) {
        this.scrambleCooldown = 16;
        this.triggerRustScramble(true);
        this.emitChange();
      }
    }
  }

  getAvgSpeedSec(): number {
    if (this.vaultsOpened <= 0) return 0;
    return this.totalVaultSolveSec / this.vaultsOpened;
  }

  getSnapshot(): GameSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      highScore: this.highScore,
      lives: 99, // Infinite tries
      vaultsOpened: this.vaultsOpened,
      streak: this.streak,
      bestStreak: this.bestStreak,
      elapsedSec: Number(this.elapsedSec.toFixed(2)),
      avgSpeedSec: Number(this.getAvgSpeedSec().toFixed(1)),
      step: this.step,
      tutorialMode: this.tutorialMode,
      selectedBridge: this.selectedBridge,
      tumblerIndex: this.tumblerIndex,
      puzzle: this.puzzle,
      feedbackText: this.feedbackText,
      feedbackKind: this.feedbackKind,
      wrongBridgeId: this.wrongBridgeId,
      muted: this.audio.isMuted(),
      player: {
        vaultsOpened: this.vaultsOpened,
        streak: this.streak,
        step: this.step,
      },
    };
  }

  private emitChange(): void {
    this.emit('change', this.getSnapshot());
  }
}
