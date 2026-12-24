import { COLLECTOR_BADGES } from '../data/wordBank';
import { vaultStorage } from '../systems/storageManager';

export interface OverlayCallbacks {
  onStart: () => void;
  onNextVault: () => void;
  onRetry: () => void;
  onLedgerToggle: (open: boolean) => void;
}

export class VaultOverlays {
  private modalTitle = document.getElementById('modal-title')!;
  private modalCleared = document.getElementById('modal-cleared')!;
  private modalGameover = document.getElementById('modal-gameover')!;
  private modalLedger = document.getElementById('modal-ledger')!;

  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnTitleLedger = document.getElementById('btn-title-ledger') as HTMLButtonElement;
  private btnNextVault = document.getElementById('btn-next-vault') as HTMLButtonElement;
  private btnClearedLedger = document.getElementById('btn-cleared-ledger') as HTMLButtonElement;
  private btnRetry = document.getElementById('btn-retry') as HTMLButtonElement;
  private btnGameoverLedger = document.getElementById('btn-gameover-ledger') as HTMLButtonElement;
  private btnCloseLedger = document.getElementById('btn-close-ledger') as HTMLButtonElement;

  private titleBadgeCount = document.getElementById('title-badge-count')!;
  private titleControlsHint = document.getElementById('title-controls-hint')!;
  private clearedTitle = document.getElementById('cleared-title')!;
  private clearedSubtitle = document.getElementById('cleared-subtitle')!;
  private clearedScore = document.getElementById('cleared-score')!;
  private clearedAcc = document.getElementById('cleared-acc')!;
  private clearedBadges = document.getElementById('cleared-badges')!;
  private gameoverReason = document.getElementById('gameover-reason')!;
  private gameoverScore = document.getElementById('gameover-score')!;
  private gameoverHigh = document.getElementById('gameover-high')!;
  private gameoverWelds = document.getElementById('gameover-welds')!;
  private ledgerList = document.getElementById('ledger-list')!;

  private previousModal: HTMLElement | null = null;
  private callbacks: OverlayCallbacks;

  constructor(callbacks: OverlayCallbacks) {
    this.callbacks = callbacks;
    this.updateDeviceCopy();

    this.btnStart.addEventListener('click', () => {
      if (this.btnStart.disabled) return;
      this.hideAll();
      this.callbacks.onStart();
    });

    this.btnNextVault.addEventListener('click', () => {
      this.hideAll();
      this.callbacks.onNextVault();
    });

    this.btnRetry.addEventListener('click', () => {
      this.hideAll();
      this.callbacks.onRetry();
    });

    this.btnTitleLedger.addEventListener('click', () => this.openLedger(this.modalTitle));
    this.btnClearedLedger.addEventListener('click', () => this.openLedger(this.modalCleared));
    this.btnGameoverLedger.addEventListener('click', () => this.openLedger(this.modalGameover));
    this.btnCloseLedger.addEventListener('click', () => this.closeLedger());
  }

  private updateDeviceCopy(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
    if (isCoarse) {
      this.titleControlsHint.textContent =
        'Tap any brass rule chute to route welds • Tap the Chrono-Brake lever for Slow-Mo';
    } else {
      this.titleControlsHint.textContent =
        'Keys 1–4 or A/S/D/F (or click chutes) to route welds • Space for Chrono-Brake Slow-Mo';
    }
  }

  setReady(): void {
    this.btnStart.disabled = false;
    this.refreshBadgeCounts();
  }

  refreshBadgeCounts(): void {
    const owned = vaultStorage.data.collectedBadgeIds.length;
    const total = COLLECTOR_BADGES.length;
    this.titleBadgeCount.textContent = `${owned}/${total}`;
  }

  hideAll(): void {
    this.modalTitle.classList.add('hidden');
    this.modalCleared.classList.add('hidden');
    this.modalGameover.classList.add('hidden');
    this.modalLedger.classList.add('hidden');
    this.previousModal = null;
  }

  showTitle(): void {
    this.hideAll();
    this.refreshBadgeCounts();
    this.modalTitle.classList.remove('hidden');
  }

  showVaultCleared(vaultNum: number, vaultName: string, score: number, accuracyPct: number): void {
    this.hideAll();
    this.clearedTitle.textContent = `Vault ${vaultNum} Unlocked!`;
    this.clearedSubtitle.textContent = `${vaultName} certified. Heavy brass bolts retracted!`;
    this.clearedScore.textContent = score.toLocaleString();
    this.clearedAcc.textContent = `${accuracyPct}%`;
    this.clearedBadges.textContent = `${vaultStorage.data.collectedBadgeIds.length}/${COLLECTOR_BADGES.length}`;
    this.btnNextVault.textContent = `Enter Vault ${vaultNum + 1}`;
    this.modalCleared.classList.remove('hidden');
  }

  showGameOver(reason: string, score: number, highScore: number, welds: number): void {
    this.hideAll();
    this.gameoverReason.textContent = reason;
    this.gameoverScore.textContent = score.toLocaleString();
    this.gameoverHigh.textContent = highScore.toLocaleString();
    this.gameoverWelds.textContent = String(welds);
    this.modalGameover.classList.remove('hidden');
  }

  openLedger(fromModal: HTMLElement | null = null): void {
    this.previousModal = fromModal;
    if (fromModal) {
      fromModal.classList.add('hidden');
    }
    this.renderLedger();
    this.modalLedger.classList.remove('hidden');
    this.callbacks.onLedgerToggle(true);
  }

  closeLedger(): void {
    this.modalLedger.classList.add('hidden');
    if (this.previousModal) {
      this.previousModal.classList.remove('hidden');
      this.previousModal = null;
    }
    this.callbacks.onLedgerToggle(false);
  }

  isLedgerOpen(): boolean {
    return !this.modalLedger.classList.contains('hidden');
  }

  private renderLedger(): void {
    const owned = new Set(vaultStorage.data.collectedBadgeIds);
    this.ledgerList.innerHTML = '';
    for (const badge of COLLECTOR_BADGES) {
      const unlocked = owned.has(badge.badgeId);
      const card = document.createElement('div');
      card.className = `badge-item${unlocked ? '' : ' locked'}`;
      card.innerHTML = `
        <img class="badge-icon" src="assets/sprites/collector_badge.png" alt="Badge" style="${unlocked ? '' : 'filter:grayscale(1) brightness(0.55)'}">
        <div>
          <div class="badge-name">${unlocked ? badge.badgeTitle : 'Unclaimed Seal'}</div>
          <div class="badge-word">${unlocked ? badge.word.toUpperCase() : '???'}</div>
          <div class="badge-hook">${unlocked ? badge.memoryHook : 'Certify this rare gold exception ingot to reveal its memory hook.'}</div>
        </div>
      `;
      this.ledgerList.appendChild(card);
    }
  }
}
