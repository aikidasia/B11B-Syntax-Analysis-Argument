import { ANALOGY_TYPES } from '../data/analogies';
import type { VaultController } from '../game/VaultController';
import type { GameSnapshot } from '../types';

export class VaultUI {
  private readonly root: HTMLElement;
  private readonly controller: VaultController;

  // Persistent DOM elements updated cleanly without rebuilding listeners unnecessarily
  private hudBar!: HTMLElement;
  private vaultVal!: HTMLElement;
  private scoreVal!: HTMLElement;
  private streakVal!: HTMLElement;
  private speedVal!: HTMLElement;
  private tutorialBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private finishBtn!: HTMLButtonElement;

  private statusStrip!: HTMLElement;
  private vaultStage!: HTMLElement;
  private leftCard!: HTMLElement;
  private leftPairText!: HTMLElement;
  private leftSubnote!: HTMLElement;

  private fulcrumSocket!: HTMLElement;
  private fulcrumKicker!: HTMLElement;
  private fulcrumTitle!: HTMLElement;
  private fulcrumDesc!: HTMLElement;

  private rightCard!: HTMLElement;
  private rightHeaderBadge!: HTMLElement;
  private tumblerDrum!: HTMLElement;
  private prevSlot!: HTMLElement;
  private currSlot!: HTMLElement;
  private nextSlot!: HTMLElement;
  private upBtn!: HTMLButtonElement;
  private downBtn!: HTMLButtonElement;
  private lockBtn!: HTMLButtonElement;
  private tumblerIdxLabel!: HTMLElement;

  private bridgeTrayWrap!: HTMLElement;
  private bridgeTrayHint!: HTMLElement;
  private bridgeGrid!: HTMLElement;

  private titleModal!: HTMLElement;
  private titleBestBadge!: HTMLElement;
  private titleTutorialToggle!: HTMLButtonElement;
  private startBtn!: HTMLButtonElement;

  private endModal!: HTMLElement;
  private endStatsGrid!: HTMLElement;
  private keepPlayingBtn!: HTMLButtonElement;
  private restartBtn!: HTMLButtonElement;

  private dragStartY: number | null = null;
  private lastVaultNumber = -1;
  private lastBridgeKey = '';

  constructor(root: HTMLElement, controller: VaultController) {
    this.root = root;
    this.controller = controller;
    this.buildDom();
    this.bindInputs();
    this.controller.on('change', (snap) => this.render(snap));
    this.render(this.controller.getSnapshot());
  }

  private buildDom(): void {
    this.root.innerHTML = '';

    // 1. Top HUD Bar
    this.hudBar = document.createElement('header');
    this.hudBar.className = 'hud-bar';

    const stats = document.createElement('div');
    stats.className = 'hud-stats';
    stats.innerHTML = `
      <div class="gauge-pill"><span class="gauge-label">Vault</span><span class="gauge-val" id="hud-vault">#1</span></div>
      <div class="gauge-pill"><span class="gauge-label">Score</span><span class="gauge-val emerald" id="hud-score">0</span></div>
      <div class="gauge-pill"><span class="gauge-label">Streak</span><span class="gauge-val cyan" id="hud-streak">0</span></div>
      <div class="gauge-pill"><span class="gauge-label">Speed</span><span class="gauge-val" id="hud-speed">--</span></div>
    `;
    this.vaultVal = stats.querySelector('#hud-vault')!;
    this.scoreVal = stats.querySelector('#hud-score')!;
    this.streakVal = stats.querySelector('#hud-streak')!;
    this.speedVal = stats.querySelector('#hud-speed')!;

    const controls = document.createElement('div');
    controls.className = 'hud-controls';

    this.tutorialBtn = document.createElement('button');
    this.tutorialBtn.type = 'button';
    this.tutorialBtn.className = 'brass-btn active';
    this.tutorialBtn.textContent = 'Hints: ON';

    this.muteBtn = document.createElement('button');
    this.muteBtn.type = 'button';
    this.muteBtn.className = 'brass-btn';
    this.muteBtn.textContent = 'Sound: ON';

    this.finishBtn = document.createElement('button');
    this.finishBtn.type = 'button';
    this.finishBtn.className = 'brass-btn';
    this.finishBtn.textContent = 'Summary';

    controls.append(this.tutorialBtn, this.muteBtn, this.finishBtn);
    this.hudBar.append(stats, controls);

    // 2. Status / Tutorial Strip
    this.statusStrip = document.createElement('div');
    this.statusStrip.className = 'status-strip';

    // 3. Twin-Cylinder Vault Stage
    this.vaultStage = document.createElement('main');
    this.vaultStage.className = 'vault-stage';

    // Left Anchor Cylinder
    this.leftCard = document.createElement('section');
    this.leftCard.className = 'cylinder-card';
    this.leftCard.innerHTML = `
      <div class="cylinder-header"><span>Left Cylinder</span><span>Anchor Pair</span></div>
      <div class="anchor-window">
        <div class="pair-text" id="left-pair">scalpel <span class="pair-colon">:</span> surgeon</div>
        <div class="pair-subnote" id="left-subnote">First term → Second term</div>
      </div>
    `;
    this.leftPairText = this.leftCard.querySelector('#left-pair')!;
    this.leftSubnote = this.leftCard.querySelector('#left-subnote')!;

    // Center Balance Fulcrum Socket
    const fulcrumCol = document.createElement('div');
    fulcrumCol.className = 'fulcrum-column';
    this.fulcrumSocket = document.createElement('div');
    this.fulcrumSocket.className = 'fulcrum-socket';
    this.fulcrumSocket.innerHTML = `
      <div class="fulcrum-socket-kicker" id="fulcrum-kicker">Balance Fulcrum</div>
      <div class="fulcrum-socket-title" id="fulcrum-title">Select Bridge ↓</div>
      <div class="fulcrum-socket-desc" id="fulcrum-desc">Lock relationship first</div>
    `;
    this.fulcrumKicker = this.fulcrumSocket.querySelector('#fulcrum-kicker')!;
    this.fulcrumTitle = this.fulcrumSocket.querySelector('#fulcrum-title')!;
    this.fulcrumDesc = this.fulcrumSocket.querySelector('#fulcrum-desc')!;
    fulcrumCol.append(this.fulcrumSocket);

    // Right Rotatable Tumbler Cylinder
    this.rightCard = document.createElement('section');
    this.rightCard.className = 'cylinder-card';
    this.rightCard.innerHTML = `
      <div class="cylinder-header"><span>Right Tumbler</span><span id="right-badge">Same Order</span></div>
    `;
    this.rightHeaderBadge = this.rightCard.querySelector('#right-badge')!;

    const tumblerBody = document.createElement('div');
    tumblerBody.className = 'tumbler-body';

    this.tumblerDrum = document.createElement('div');
    this.tumblerDrum.className = 'tumbler-drum';
    this.prevSlot = document.createElement('div');
    this.prevSlot.className = 'tumbler-slot ghost';
    this.currSlot = document.createElement('div');
    this.currSlot.className = 'tumbler-slot current';
    this.nextSlot = document.createElement('div');
    this.nextSlot.className = 'tumbler-slot ghost';
    this.tumblerDrum.append(this.prevSlot, this.currSlot, this.nextSlot);

    const arrows = document.createElement('div');
    arrows.className = 'tumbler-arrows';
    this.upBtn = document.createElement('button');
    this.upBtn.type = 'button';
    this.upBtn.className = 'arrow-btn';
    this.upBtn.setAttribute('aria-label', 'Rotate tumbler up');
    this.upBtn.textContent = '▲';

    this.downBtn = document.createElement('button');
    this.downBtn.type = 'button';
    this.downBtn.className = 'arrow-btn';
    this.downBtn.setAttribute('aria-label', 'Rotate tumbler down');
    this.downBtn.textContent = '▼';
    arrows.append(this.upBtn, this.downBtn);

    tumblerBody.append(this.tumblerDrum, arrows);

    const lockRow = document.createElement('div');
    lockRow.className = 'lock-action-row';
    this.tumblerIdxLabel = document.createElement('span');
    this.tumblerIdxLabel.className = 'tumbler-index';
    this.tumblerIdxLabel.textContent = 'Dial 1 / 5';

    this.lockBtn = document.createElement('button');
    this.lockBtn.type = 'button';
    this.lockBtn.className = 'brass-btn primary lock-btn';
    this.lockBtn.textContent = 'Lock Tumbler';
    lockRow.append(this.tumblerIdxLabel, this.lockBtn);

    this.rightCard.append(tumblerBody, lockRow);
    this.vaultStage.append(this.leftCard, fulcrumCol, this.rightCard);

    // 4. Bottom Relationship Bridge Tray
    this.bridgeTrayWrap = document.createElement('section');
    this.bridgeTrayWrap.className = 'bridge-tray-wrap';
    this.bridgeTrayWrap.innerHTML = `
      <div class="bridge-tray-header">
        <span>Relationship Bridge Cards</span>
        <span id="bridge-tray-hint" class="desktop-only">Keys 1–8 · Arrows Rotate · Enter Lock</span>
      </div>
      <div class="bridge-grid" id="bridge-grid"></div>
    `;
    this.bridgeTrayHint = this.bridgeTrayWrap.querySelector('#bridge-tray-hint')!;
    this.bridgeGrid = this.bridgeTrayWrap.querySelector('#bridge-grid')!;

    this.root.append(this.hudBar, this.statusStrip, this.vaultStage, this.bridgeTrayWrap);

    // 5. Title Overlay (over live animated Phaser brass vault)
    this.titleModal = document.createElement('div');
    this.titleModal.className = 'modal-overlay';
    this.titleModal.id = 'title-overlay';
    this.titleModal.innerHTML = `
      <div class="vault-plaque">
        <div class="plaque-kicker">Brass Clockwork Word-Logic Vault</div>
        <h1 class="plaque-title">Analogy Vault Locksmith</h1>
        <p class="plaque-desc">Crack twin-cylinder brass vaults across 8 analogy types. Lock the hidden bridge on the balance fulcrum, then align the right tumbler in the exact same order.</p>
        <div class="plaque-steps">
          <div class="plaque-step">
            <strong>1. Lock the Bridge</strong>
            Study the Left Cylinder pair and snap its relationship card onto the fulcrum.
          </div>
          <div class="plaque-step">
            <strong>2. Match Exact Order</strong>
            Rotate the Right Tumbler to a matching pair—watch out for reversed traps and rusted locks!
          </div>
        </div>
        <div id="title-best-badge" class="hint-chip" style="display:none;"></div>
        <div class="plaque-actions">
          <button type="button" class="brass-btn active" id="title-tutorial-btn">Tutorial Hints: ON</button>
          <button type="button" class="brass-btn primary" id="start-game-btn">Enter Vault</button>
        </div>
      </div>
    `;
    this.titleBestBadge = this.titleModal.querySelector('#title-best-badge')!;
    this.titleTutorialToggle = this.titleModal.querySelector('#title-tutorial-btn')!;
    this.startBtn = this.titleModal.querySelector('#start-game-btn')!;
    document.body.append(this.titleModal);

    // 6. Summary / End Shift Modal
    this.endModal = document.createElement('div');
    this.endModal.className = 'modal-overlay hidden';
    this.endModal.id = 'end-overlay';
    this.endModal.innerHTML = `
      <div class="vault-plaque">
        <div class="plaque-kicker">Locksmith Shift Ledger</div>
        <h2 class="plaque-title">Vault Shift Complete</h2>
        <div class="plaque-stats-grid" id="end-stats-grid"></div>
        <div class="plaque-actions">
          <button type="button" class="brass-btn" id="keep-playing-btn">Keep Unlocking</button>
          <button type="button" class="brass-btn primary" id="restart-game-btn">New Shift</button>
        </div>
      </div>
    `;
    this.endStatsGrid = this.endModal.querySelector('#end-stats-grid')!;
    this.keepPlayingBtn = this.endModal.querySelector('#keep-playing-btn')!;
    this.restartBtn = this.endModal.querySelector('#restart-game-btn')!;
    document.body.append(this.endModal);
  }

  private bindInputs(): void {
    this.startBtn.addEventListener('click', () => this.controller.startGame());
    this.titleTutorialToggle.addEventListener('click', () => this.controller.toggleTutorial());
    this.tutorialBtn.addEventListener('click', () => this.controller.toggleTutorial());
    this.muteBtn.addEventListener('click', () => this.controller.toggleMute());
    this.finishBtn.addEventListener('click', () => this.controller.endSession());
    this.keepPlayingBtn.addEventListener('click', () => this.controller.continueSession());
    this.restartBtn.addEventListener('click', () => this.controller.startGame());

    this.upBtn.addEventListener('click', () => this.controller.rotateTumbler(-1));
    this.downBtn.addEventListener('click', () => this.controller.rotateTumbler(1));
    this.prevSlot.addEventListener('click', () => this.controller.rotateTumbler(-1));
    this.nextSlot.addEventListener('click', () => this.controller.rotateTumbler(1));
    this.currSlot.addEventListener('click', () => this.controller.lockTumbler());
    this.lockBtn.addEventListener('click', () => this.controller.lockTumbler());

    // Wheel scroll on right tumbler
    this.tumblerDrum.addEventListener(
      'wheel',
      (ev) => {
        ev.preventDefault();
        if (Math.abs(ev.deltaY) < 4) return;
        this.controller.rotateTumbler(ev.deltaY > 0 ? 1 : -1);
      },
      { passive: false }
    );

    // Touch / pointer swipe on right tumbler
    this.tumblerDrum.addEventListener('pointerdown', (ev) => {
      this.dragStartY = ev.clientY;
    });
    this.tumblerDrum.addEventListener('pointermove', (ev) => {
      if (this.dragStartY === null) return;
      const dy = ev.clientY - this.dragStartY;
      if (Math.abs(dy) >= 26) {
        this.controller.rotateTumbler(dy > 0 ? -1 : 1);
        this.dragStartY = ev.clientY;
      }
    });
    const clearDrag = () => {
      this.dragStartY = null;
    };
    this.tumblerDrum.addEventListener('pointerup', clearDrag);
    this.tumblerDrum.addEventListener('pointercancel', clearDrag);

    // Keyboard shortcuts
    window.addEventListener('keydown', (ev) => {
      const snap = this.controller.getSnapshot();
      if (snap.screen === 'title') {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          this.controller.startGame();
        }
        return;
      }
      if (snap.screen === 'gameover') {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          this.controller.startGame();
        }
        return;
      }

      if (ev.key === 'ArrowUp' || ev.key === 'w' || ev.key === 'W') {
        ev.preventDefault();
        this.controller.rotateTumbler(-1);
      } else if (ev.key === 'ArrowDown' || ev.key === 's' || ev.key === 'S') {
        ev.preventDefault();
        this.controller.rotateTumbler(1);
      } else if (ev.key === 'Enter' || ev.key === ' ') {
        if (snap.step === 'tumbler') {
          ev.preventDefault();
          this.controller.lockTumbler();
        }
      } else if (ev.key >= '1' && ev.key <= '8' && snap.step === 'bridge' && snap.puzzle) {
        const idx = Number(ev.key) - 1;
        const typeId = snap.puzzle.bridgeOptions[idx];
        if (typeId) {
          ev.preventDefault();
          this.controller.selectBridge(typeId);
        }
      } else if (ev.key === 'm' || ev.key === 'M') {
        this.controller.toggleMute();
      } else if (ev.key === 't' || ev.key === 'T') {
        this.controller.toggleTutorial();
      }
    });
  }

  private render(snap: GameSnapshot): void {
    // Modal visibility
    this.titleModal.classList.toggle('hidden', snap.screen !== 'title');
    this.endModal.classList.toggle('hidden', snap.screen !== 'gameover');

    const gameplayVisible = snap.screen === 'playing';
    this.root.style.visibility = gameplayVisible ? 'visible' : 'hidden';

    // Title modal records & tutorial toggle
    if (snap.highScore > 0) {
      this.titleBestBadge.style.display = 'inline-flex';
      this.titleBestBadge.textContent = `Best Score: ${snap.highScore} · Best Streak: ${snap.bestStreak}`;
    } else {
      this.titleBestBadge.style.display = 'none';
    }
    this.titleTutorialToggle.textContent = snap.tutorialMode ? 'Tutorial Hints: ON' : 'Tutorial Hints: OFF';
    this.titleTutorialToggle.classList.toggle('active', snap.tutorialMode);

    // End modal stats
    if (snap.screen === 'gameover') {
      this.endStatsGrid.innerHTML = `
        <div class="plaque-stat"><div class="plaque-stat-label">Vaults Opened</div><div class="plaque-stat-val">${snap.vaultsOpened}</div></div>
        <div class="plaque-stat"><div class="plaque-stat-label">Score (Best ${snap.highScore})</div><div class="plaque-stat-val">${snap.score}</div></div>
        <div class="plaque-stat"><div class="plaque-stat-label">Best Streak</div><div class="plaque-stat-val">${snap.bestStreak}</div></div>
        <div class="plaque-stat"><div class="plaque-stat-label">Avg Speed</div><div class="plaque-stat-val">${snap.avgSpeedSec > 0 ? `${snap.avgSpeedSec}s` : '--'}</div></div>
      `;
    }

    // HUD buttons
    this.tutorialBtn.textContent = snap.tutorialMode ? 'Hints: ON' : 'Hints: OFF';
    this.tutorialBtn.classList.toggle('active', snap.tutorialMode);
    this.muteBtn.textContent = snap.muted ? 'Sound: OFF' : 'Sound: ON';

    if (!snap.puzzle) return;
    const p = snap.puzzle;

    // Top HUD gauges
    this.vaultVal.textContent = `#${p.vaultNumber}`;
    this.scoreVal.textContent = String(snap.score);
    this.streakVal.textContent = String(snap.streak);
    this.speedVal.textContent = snap.avgSpeedSec > 0 ? `${snap.avgSpeedSec}s/v` : '--';

    // Status Strip
    this.statusStrip.className = 'status-strip';
    if (snap.feedbackKind === 'error') this.statusStrip.classList.add('error');
    else if (snap.feedbackKind === 'success') this.statusStrip.classList.add('success');
    else if (snap.feedbackKind === 'rusted') this.statusStrip.classList.add('rusted');

    const chips: string[] = [];
    if (snap.tutorialMode) {
      const hintWord = snap.step === 'bridge' ? p.tutorialHint : 'Same Order';
      chips.push(`<span class="hint-chip">Hint: ${hintWord}</span>`);
    }
    if (p.isRusted) {
      chips.push(`<span class="rust-chip">Rusted ${p.rustStage}/${p.rustTotal}</span>`);
    }
    this.statusStrip.innerHTML = `${chips.join('')}<span>${snap.feedbackText}</span>`;

    // Left Cylinder
    this.leftPairText.innerHTML = `${p.leftPair.first} <span class="pair-colon">:</span> ${p.leftPair.second}`;
    this.leftSubnote.textContent =
      snap.step === 'bridge' ? 'Find the relationship bridge below' : 'Match this exact order →';
    this.leftCard.className = 'cylinder-card';
    if (snap.step === 'bridge') this.leftCard.classList.add('step-active');
    if (snap.step === 'unlocking') this.leftCard.classList.add('locked-win');

    // Center Fulcrum Socket
    if (snap.selectedBridge) {
      const meta = ANALOGY_TYPES[snap.selectedBridge];
      this.fulcrumSocket.classList.add('locked');
      this.fulcrumKicker.textContent = 'Bridge Locked';
      this.fulcrumTitle.textContent = meta.label;
      this.fulcrumDesc.textContent = meta.description;
    } else {
      this.fulcrumSocket.classList.remove('locked');
      this.fulcrumKicker.textContent = 'Step 1 · Fulcrum';
      this.fulcrumTitle.textContent = 'Select Bridge ↓';
      this.fulcrumDesc.textContent = 'Tap a card below to level scale';
    }

    // Right Tumbler Cylinder
    this.rightCard.className = 'cylinder-card';
    if (p.isRusted) this.rightCard.classList.add('rusted');
    if (snap.step === 'tumbler') this.rightCard.classList.add('step-active');
    if (snap.step === 'unlocking') this.rightCard.classList.add('locked-win');
    if (snap.step === 'error_delay' && snap.selectedBridge) this.rightCard.classList.add('shake');

    this.rightHeaderBadge.textContent = p.isRusted
      ? `Rusted (${p.rustStage}/${p.rustTotal})`
      : 'Match Order';

    const opts = p.rightOptions;
    const len = opts.length;
    const prevOpt = opts[(snap.tumblerIndex - 1 + len) % len];
    const currOpt = opts[snap.tumblerIndex];
    const nextOpt = opts[(snap.tumblerIndex + 1) % len];

    this.prevSlot.textContent = `${prevOpt.first} : ${prevOpt.second}`;
    this.currSlot.innerHTML = `<div class="pair-text">${currOpt.first} <span class="pair-colon">:</span> ${currOpt.second}</div>`;
    this.nextSlot.textContent = `${nextOpt.first} : ${nextOpt.second}`;

    const tumblerEnabled = snap.step === 'tumbler';
    this.tumblerDrum.classList.toggle('disabled', snap.step === 'bridge');
    this.upBtn.disabled = snap.step === 'unlocking' || snap.step === 'error_delay';
    this.downBtn.disabled = snap.step === 'unlocking' || snap.step === 'error_delay';
    this.lockBtn.disabled = !tumblerEnabled;
    this.lockBtn.textContent =
      p.isRusted && p.rustStage === 0 ? 'Crack Rust (1/2)' : 'Lock Tumbler';
    this.tumblerIdxLabel.textContent = `Dial ${snap.tumblerIndex + 1} / ${len}`;

    // Bridge Card Tray (rebuild only when vault/options change, then update states)
    const bridgeKey = `${p.vaultNumber}:${p.bridgeOptions.join(',')}`;
    if (bridgeKey !== this.lastBridgeKey || p.vaultNumber !== this.lastVaultNumber) {
      this.lastBridgeKey = bridgeKey;
      this.lastVaultNumber = p.vaultNumber;
      this.bridgeGrid.innerHTML = '';
      p.bridgeOptions.forEach((typeId, i) => {
        const meta = ANALOGY_TYPES[typeId];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bridge-card';
        btn.dataset.typeId = typeId;
        btn.style.setProperty('--card-accent', meta.accentHex);
        btn.innerHTML = `
          <div class="bridge-card-top">
            <span class="bridge-card-name">${meta.label}</span>
            <span class="bridge-card-key">${i + 1}</span>
          </div>
          <div class="bridge-card-desc">${meta.description}</div>
        `;
        btn.addEventListener('click', () => this.controller.selectBridge(typeId));
        this.bridgeGrid.append(btn);
      });
    }

    this.bridgeTrayHint.textContent =
      snap.step === 'bridge'
        ? 'Keys 1–8 Select Bridge'
        : 'Arrows / Scroll Rotate · Enter Lock';

    const cardEls = this.bridgeGrid.querySelectorAll<HTMLButtonElement>('.bridge-card');
    cardEls.forEach((btn) => {
      const tid = btn.dataset.typeId;
      btn.disabled = snap.step !== 'bridge';
      btn.classList.toggle('selected', snap.selectedBridge === tid);
      btn.classList.toggle('wrong-flash', snap.wrongBridgeId === tid);
    });
  }
}
