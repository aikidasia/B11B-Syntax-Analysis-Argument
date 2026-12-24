import type { GameRuntimeState, SaveData, UpgradeId } from '../types';
import { LEVELS, UPGRADES } from '../data/puzzles';

export interface HudCallbacks {
  onStartGame: () => void;
  onToggleHoist: () => void;
  onToggleCommas: () => void;
  onTogglePronoun: () => void;
  onSteady: () => void;
  onStamp: () => void;
  onNextAfterFeedback: () => void;
  onSelectLevel: (level: number) => void;
  onBuyUpgrade: (id: UpgradeId) => void;
  onToggleMute: () => boolean;
  onStartGoldenRush: () => void;
}

export class HudOverlay {
  private root: HTMLElement;
  private cb: HudCallbacks;

  private hudTop!: HTMLElement;
  private levelPill!: HTMLElement;
  private scoreVal!: HTMLElement;
  private streakVal!: HTMLElement;
  private coinsVal!: HTMLElement;
  private rushPill!: HTMLElement;
  private rushTimerVal!: HTMLElement;
  private rushBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;

  private feedbackBanner!: HTMLElement;
  private feedbackBadge!: HTMLElement;
  private feedbackText!: HTMLElement;
  private feedbackNextBtn!: HTMLButtonElement;

  private deskWrap!: HTMLElement;
  private hoistBtn!: HTMLButtonElement;
  private commasBtn!: HTMLButtonElement;
  private commasChip!: HTMLElement;
  private pronounBtn!: HTMLButtonElement;
  private pronounChip!: HTMLElement;
  private steadyBtn!: HTMLButtonElement;
  private stampBtn!: HTMLButtonElement;

  private titleOverlay!: HTMLElement;
  private modalBackdrop!: HTMLElement;
  private modalTitle!: HTMLElement;
  private modalBody!: HTMLElement;

  private activeModal: 'none' | 'levels' | 'upgrades' | 'summary' = 'none';

  constructor(root: HTMLElement, callbacks: HudCallbacks) {
    this.root = root;
    this.cb = callbacks;
    this.buildDom();
  }

  private buildDom(): void {
    this.root.innerHTML = `
      <div class="hud-top hidden" id="hud-top">
        <div class="hud-group">
          <div class="hud-pill" id="hud-level-pill">
            <span class="label">Workshop</span>
            <span class="val" id="hud-level-val">L1 · 1/3</span>
          </div>
          <div class="hud-pill">
            <span class="label">Score</span>
            <span class="val" id="hud-score-val">0</span>
          </div>
          <div class="hud-pill">
            <span class="label">Streak</span>
            <span class="val" id="hud-streak-val">0</span>
          </div>
          <div class="hud-pill">
            <span class="label">Coins</span>
            <span class="val" id="hud-coins-val">0</span>
          </div>
          <div class="hud-pill rush-active" id="hud-rush-pill" style="display:none;">
            <span class="label">GOLDEN RUSH</span>
            <span class="val" id="hud-rush-timer">35s</span>
          </div>
        </div>
        <div class="hud-group">
          <button class="hud-btn rush-ready" id="btn-rush" style="display:none;" type="button">★ GOLDEN RUSH</button>
          <button class="hud-btn" id="btn-upgrades" type="button">⚙ HOOKS</button>
          <button class="hud-btn" id="btn-levels" type="button">☰ LEVELS</button>
          <button class="hud-btn" id="btn-mute" type="button" aria-label="Toggle Sound">🔊</button>
        </div>
      </div>

      <div class="feedback-banner" id="feedback-banner" role="status" aria-live="polite">
        <span class="feedback-badge" id="feedback-badge">STAMPED</span>
        <span class="feedback-text" id="feedback-text"></span>
        <button class="feedback-next-btn" id="feedback-next-btn" type="button">NEXT →</button>
      </div>

      <div class="control-desk-wrap hidden" id="control-desk-wrap">
        <div class="control-desk">
          <button class="desk-btn hoist-btn" id="btn-hoist" type="button">
            <span id="hoist-label">▲ HOIST TEST</span>
            <span class="key-hint">SPACE</span>
          </button>
          <button class="desk-btn" id="btn-commas" type="button">
            <span>COMMAS</span>
            <span class="state-chip" id="commas-chip">OFF</span>
            <span class="key-hint">C</span>
          </button>
          <button class="desk-btn hidden-btn" id="btn-pronoun" type="button">
            <span>WORD</span>
            <span class="state-chip" id="pronoun-chip">that</span>
            <span class="key-hint">T</span>
          </button>
          <button class="desk-btn steady-btn hidden-btn" id="btn-steady" type="button">
            <span>⚓ STEADY</span>
            <span class="key-hint">S</span>
          </button>
          <button class="desk-btn stamp-btn" id="btn-stamp" type="button">
            <span>✓ STAMP</span>
            <span class="key-hint">ENTER</span>
          </button>
        </div>
      </div>

      <div class="title-overlay" id="title-overlay">
        <div class="title-card">
          <div class="title-kicker">Syntax Engineering Workshop · Grades 6–8</div>
          <h1 class="title-heading">Clause Crane</h1>
          <p class="title-subtitle">
            Hoist relative clauses straight out of each sentence to test whether the core meaning breaks or stays intact.
          </p>
          <div class="title-steps">
            <div class="title-step">
              <strong>1. HOIST TEST</strong>
              Lift the clause block to inspect the core sentence.
            </div>
            <div class="title-step">
              <strong>2. COMMAS &amp; WORD</strong>
              Essential = no commas &amp; <em>that</em>. Extra = commas &amp; <em>which</em>.
            </div>
            <div class="title-step">
              <strong>3. STAMP PLAN</strong>
              Brave outdoor gusts, upgrade hooks &amp; trigger Golden Rushes!
            </div>
          </div>
          <button class="primary-cta" id="btn-play" type="button">Start Shift</button>
        </div>
      </div>

      <div class="modal-backdrop hidden" id="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">
            <h2 class="modal-title" id="modal-title">Workshop</h2>
            <button class="modal-close" id="modal-close" type="button">✕</button>
          </div>
          <div id="modal-body"></div>
        </div>
      </div>
    `;

    this.hudTop = this.root.querySelector('#hud-top')!;
    this.levelPill = this.root.querySelector('#hud-level-pill')!;
    this.scoreVal = this.root.querySelector('#hud-score-val')!;
    this.streakVal = this.root.querySelector('#hud-streak-val')!;
    this.coinsVal = this.root.querySelector('#hud-coins-val')!;
    this.rushPill = this.root.querySelector('#hud-rush-pill')!;
    this.rushTimerVal = this.root.querySelector('#hud-rush-timer')!;
    this.rushBtn = this.root.querySelector('#btn-rush')!;
    this.muteBtn = this.root.querySelector('#btn-mute')!;

    this.feedbackBanner = this.root.querySelector('#feedback-banner')!;
    this.feedbackBadge = this.root.querySelector('#feedback-badge')!;
    this.feedbackText = this.root.querySelector('#feedback-text')!;
    this.feedbackNextBtn = this.root.querySelector('#feedback-next-btn')!;

    this.deskWrap = this.root.querySelector('#control-desk-wrap')!;
    this.hoistBtn = this.root.querySelector('#btn-hoist')!;
    this.commasBtn = this.root.querySelector('#btn-commas')!;
    this.commasChip = this.root.querySelector('#commas-chip')!;
    this.pronounBtn = this.root.querySelector('#btn-pronoun')!;
    this.pronounChip = this.root.querySelector('#pronoun-chip')!;
    this.steadyBtn = this.root.querySelector('#btn-steady')!;
    this.stampBtn = this.root.querySelector('#btn-stamp')!;

    this.titleOverlay = this.root.querySelector('#title-overlay')!;
    this.modalBackdrop = this.root.querySelector('#modal-backdrop')!;
    this.modalTitle = this.root.querySelector('#modal-title')!;
    this.modalBody = this.root.querySelector('#modal-body')!;

    // Event bindings
    this.root.querySelector('#btn-play')!.addEventListener('click', () => {
      this.cb.onStartGame();
    });
    this.hoistBtn.addEventListener('click', () => this.cb.onToggleHoist());
    this.commasBtn.addEventListener('click', () => this.cb.onToggleCommas());
    this.pronounBtn.addEventListener('click', () => this.cb.onTogglePronoun());
    this.steadyBtn.addEventListener('click', () => this.cb.onSteady());
    this.stampBtn.addEventListener('click', () => this.cb.onStamp());
    this.feedbackNextBtn.addEventListener('click', () => this.cb.onNextAfterFeedback());
    this.rushBtn.addEventListener('click', () => this.cb.onStartGoldenRush());

    this.muteBtn.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.setMutedVisual(muted);
    });

    this.root.querySelector('#btn-levels')!.addEventListener('click', () => {
      this.openLevelsModal();
    });
    this.root.querySelector('#btn-upgrades')!.addEventListener('click', () => {
      this.openUpgradesModal();
    });
    this.root.querySelector('#modal-close')!.addEventListener('click', () => {
      this.closeModal();
    });
    this.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.modalBackdrop) this.closeModal();
    });
  }

  private lastSave: SaveData | null = null;
  private lastState: GameRuntimeState | null = null;

  public setMutedVisual(muted: boolean): void {
    this.muteBtn.textContent = muted ? 'MUTE' : 'SFX ON';
  }

  public sync(state: GameRuntimeState, save: SaveData): void {
    this.lastSave = save;
    this.lastState = state;

    const playing = state.screen === 'playing';
    this.titleOverlay.classList.toggle('hidden', state.screen !== 'title');
    this.hudTop.classList.toggle('hidden', !playing);
    this.deskWrap.classList.toggle('hidden', !playing);

    const envLabel = state.goldenRushActive
      ? 'Golden Rush'
      : state.environment === 'workshop'
        ? 'Workshop'
        : 'Outdoor Yard';
    const lvlLabelEl = this.levelPill.querySelector('.label')!;
    const lvlValEl = this.levelPill.querySelector('#hud-level-val')!;
    lvlLabelEl.textContent = envLabel;
    lvlValEl.textContent = state.goldenRushActive
      ? `Clause #${state.puzzleIndex + 1}`
      : `L${state.level} · ${state.puzzleIndex + 1}/${state.totalPuzzlesInLevel}`;

    this.scoreVal.textContent = String(state.score);
    this.streakVal.textContent = state.streak > 0 ? `${state.streak}x` : '0';
    this.coinsVal.textContent = String(state.coins);

    if (state.goldenRushActive) {
      this.rushPill.style.display = 'inline-flex';
      this.rushTimerVal.textContent = `${Math.ceil(state.goldenRushTimer)}s`;
      this.rushBtn.style.display = 'none';
    } else {
      this.rushPill.style.display = 'none';
      this.rushBtn.style.display = state.rushCharge >= 3 ? 'inline-flex' : 'none';
    }

    // Hoist button
    const hoistLabel = this.hoistBtn.querySelector('#hoist-label')!;
    hoistLabel.textContent = state.isHoisted ? '▼ LOWER BLOCK' : '▲ HOIST TEST';
    this.hoistBtn.classList.toggle('hoisted', state.isHoisted);

    // Commas button
    this.commasBtn.classList.toggle('active-on', state.commasOn);
    this.commasChip.textContent = state.commasOn ? ', ON ,' : 'OFF';

    // That/Which button
    this.pronounBtn.classList.toggle('hidden-btn', !state.hasThatWhich);
    this.pronounBtn.classList.toggle('active-on', state.selectedPronoun === 'which');
    this.pronounChip.textContent = state.selectedPronoun;

    // Steady button (shown outdoors when hoisted)
    const showSteady = state.environment === 'outdoor' && state.isHoisted;
    this.steadyBtn.classList.toggle('hidden-btn', !showSteady);

    this.stampBtn.disabled = !state.canSubmit;

    if (this.activeModal === 'upgrades') {
      this.renderUpgradesBody();
    } else if (this.activeModal === 'levels') {
      this.renderLevelsBody();
    }
  }

  public showFeedback(kind: 'success' | 'error' | 'info', badge: string, text: string, showNext: boolean): void {
    this.feedbackBanner.className = `feedback-banner visible ${kind}`;
    this.feedbackBadge.textContent = badge;
    this.feedbackText.textContent = text;
    this.feedbackNextBtn.style.display = showNext ? 'inline-block' : 'none';
  }

  public hideFeedback(): void {
    this.feedbackBanner.classList.remove('visible');
  }

  public openLevelsModal(): void {
    this.activeModal = 'levels';
    this.modalTitle.textContent = 'Select Course Level';
    this.renderLevelsBody();
    this.modalBackdrop.classList.remove('hidden');
  }

  private renderLevelsBody(): void {
    if (!this.lastSave || !this.lastState) return;
    const save = this.lastSave;
    const cur = this.lastState.level;
    const cards = LEVELS.map((lvl) => {
      const unlocked = lvl.level <= save.unlockedLevel;
      const done = save.completedLevels.includes(lvl.level);
      const envTag = lvl.environment === 'workshop' ? 'Workshop' : 'Outdoor 💨';
      return `
        <button class="level-card ${lvl.level === cur ? 'current' : ''} ${done ? 'completed' : ''}"
                data-lvl="${lvl.level}" ${unlocked ? '' : 'disabled'}>
          <div class="lvl-tag">
            <span>LVL ${lvl.level} · ${envTag}</span>
            <span>${done ? '✓' : unlocked ? 'OPEN' : '🔒'}</span>
          </div>
          <div class="lvl-name">${lvl.title}</div>
        </button>
      `;
    }).join('');

    this.modalBody.innerHTML = `
      <div class="level-grid">${cards}</div>
      <div style="margin-top:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <span style="font-size:14px; color:#3d4e61;">Best Score: <strong>${save.highScore}</strong> · Best Streak: <strong>${save.bestStreak}</strong></span>
        <button class="upgrade-buy-btn" id="modal-rush-btn" type="button">★ Play Golden Clause Rush (2x Coins)</button>
      </div>
    `;

    this.modalBody.querySelectorAll<HTMLButtonElement>('.level-card[data-lvl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lvl = Number(btn.dataset.lvl);
        this.closeModal();
        this.cb.onSelectLevel(lvl);
      });
    });

    this.modalBody.querySelector('#modal-rush-btn')?.addEventListener('click', () => {
      this.closeModal();
      this.cb.onStartGoldenRush();
    });
  }

  public openUpgradesModal(): void {
    this.activeModal = 'upgrades';
    this.modalTitle.textContent = 'Mechanical Hook Upgrades';
    this.renderUpgradesBody();
    this.modalBackdrop.classList.remove('hidden');
  }

  private renderUpgradesBody(): void {
    if (!this.lastSave) return;
    const save = this.lastSave;
    const rows = UPGRADES.map((up) => {
      const owned = save.upgrades[up.id];
      const canAfford = save.coins >= up.cost;
      return `
        <div class="upgrade-row">
          <div class="upgrade-info">
            <h4>${up.name}</h4>
            <p>${up.description}</p>
          </div>
          <button class="upgrade-buy-btn ${owned ? 'owned' : ''}"
                  data-up="${up.id}" ${owned || !canAfford ? 'disabled' : ''}>
            ${owned ? 'INSTALLED ✓' : `🪙 ${up.cost}`}
          </button>
        </div>
      `;
    }).join('');

    this.modalBody.innerHTML = `
      <p style="margin:0 0 12px 0; font-size:14px; color:#3d4e61;">
        Available Blueprint Coins: <strong>🪙 ${save.coins}</strong>
      </p>
      <div class="upgrade-list">${rows}</div>
    `;

    this.modalBody.querySelectorAll<HTMLButtonElement>('.upgrade-buy-btn[data-up]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.up as UpgradeId;
        this.cb.onBuyUpgrade(id);
      });
    });
  }

  public openSummaryModal(title: string, subtitle: string, primaryLabel: string, onPrimary: () => void): void {
    this.activeModal = 'summary';
    this.modalTitle.textContent = title;
    this.modalBody.innerHTML = `
      <p style="font-size:17px; line-height:1.45; margin:0 0 18px 0; color:#24303e;">${subtitle}</p>
      <div style="display:flex; justify-content:flex-end; gap:10px; flex-wrap:wrap;">
        <button class="hud-btn" id="sum-upgrades" type="button" style="color:#fff;">⚙ Upgrades</button>
        <button class="primary-cta" id="sum-primary" type="button" style="font-size:18px; padding:10px 26px; min-height:46px;">${primaryLabel}</button>
      </div>
    `;
    this.modalBackdrop.classList.remove('hidden');
    this.modalBody.querySelector('#sum-upgrades')?.addEventListener('click', () => {
      this.openUpgradesModal();
    });
    this.modalBody.querySelector('#sum-primary')?.addEventListener('click', () => {
      this.closeModal();
      onPrimary();
    });
  }

  public closeModal(): void {
    this.activeModal = 'none';
    this.modalBackdrop.classList.add('hidden');
  }

  public isModalOpen(): boolean {
    return this.activeModal !== 'none';
  }
}
