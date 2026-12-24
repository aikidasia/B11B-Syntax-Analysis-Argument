import { MANUSCRIPTS } from './data/manuscripts';
import { BRASS_UPGRADES } from './data/upgrades';
import { WorkshopAudio } from './audio';
import { WorkshopCanvasRenderer } from './canvasRenderer';
import { bindAutoSave, loadRecords, saveRecords } from './storage';
import type {
  GameHandle,
  GameScreen,
  InkBlot,
  Manuscript,
  PunctuationType,
  SaveData,
  ShortRuleInfo,
  UpgradeId,
  UpgradeLevels,
} from './types';

const GLYPH_MAP: Record<PunctuationType, string> = {
  semicolon: ';',
  colon: ':',
  emdash: '—',
};

const TOOL_ORDER: PunctuationType[] = ['semicolon', 'colon', 'emdash'];

export class ClauseCircuitGame {
  private renderer: WorkshopCanvasRenderer;
  private audio: WorkshopAudio;

  // Core state
  private screen: GameScreen = 'title';
  private score = 0;
  private streak = 0;
  private bestStreak = 0;
  private manuscriptIndex = 0;
  private selectedTool: PunctuationType = 'semicolon';
  private activeSocketId: string | null = null;
  private filledSockets: Record<string, PunctuationType> = {};
  private upgrades: UpgradeLevels = { insulated: 0, repellent: 0, magnifier: 0 };
  private insulatorCharges = 0;

  private attempts = 0;
  private correctCount = 0;
  private roundPointsEarned = 0;

  // Timers
  private paused = false;
  private shortLockSec = 0;
  private shortBannerSec = 0;
  private clearDelaySec = 0;
  private inkSpawnTimer = 0;
  private nextInkId = 1;
  private inkBlots: InkBlot[] = [];

  // Gamepad edge detection
  private prevGamepadButtons: boolean[] = [];

  // Persistent records
  private records: SaveData = {
    schemaVersion: 1,
    highScore: 0,
    bestStreak: 0,
    manuscriptsMastered: 0,
  };
  private unsubAutoSave: (() => void) | null = null;

  // DOM references
  private hudBar = document.getElementById('hud-bar')!;
  private hudManuscriptVal = document.getElementById('hud-manuscript-val')!;
  private hudPointsVal = document.getElementById('hud-points-val')!;
  private hudStreakVal = document.getElementById('hud-streak-val')!;
  private hudShieldPill = document.getElementById('hud-shield-pill')!;
  private hudShieldVal = document.getElementById('hud-shield-val')!;

  private screenTitle = document.getElementById('screen-title')!;
  private screenPlay = document.getElementById('screen-play')!;
  private screenShop = document.getElementById('screen-shop')!;
  private screenVictory = document.getElementById('screen-victory')!;

  private titleRecords = document.getElementById('title-records')!;
  private recBestScore = document.getElementById('rec-best-score')!;
  private recBestStreak = document.getElementById('rec-best-streak')!;

  private manuscriptCard = document.getElementById('manuscript-card')!;
  private msFolio = document.getElementById('ms-folio')!;
  private msTitle = document.getElementById('ms-title')!;
  private msSocketsLabel = document.getElementById('ms-sockets-label')!;
  private msProgressFill = document.getElementById('ms-progress-fill')!;
  private manuscriptProse = document.getElementById('manuscript-prose')!;
  private inkLayer = document.getElementById('ink-layer')!;
  private magnifierHint = document.getElementById('magnifier-hint')!;

  private shortDiagram = document.getElementById('short-diagram')!;
  private shortBadge = document.getElementById('short-badge')!;
  private shortHeadline = document.getElementById('short-headline')!;
  private shortBad = document.getElementById('short-bad')!;
  private shortGood = document.getElementById('short-good')!;

  private shopClearedTitle = document.getElementById('shop-cleared-title')!;
  private shopSummary = document.getElementById('shop-summary')!;
  private shopCards = document.getElementById('shop-cards')!;

  private vScore = document.getElementById('v-score')!;
  private vAccuracy = document.getElementById('v-accuracy')!;
  private vStreak = document.getElementById('v-streak')!;

  private modalGuide = document.getElementById('modal-guide')!;
  private muteIcon = document.getElementById('mute-icon')!;
  private controlHint = document.getElementById('control-hint')!;

  private toolButtons: Record<PunctuationType, HTMLButtonElement>;

  private lastFrameMs = 0;
  private rafId = 0;

  constructor(renderer: WorkshopCanvasRenderer, audio: WorkshopAudio) {
    this.renderer = renderer;
    this.audio = audio;

    this.toolButtons = {
      semicolon: document.getElementById('tool-semicolon') as HTMLButtonElement,
      colon: document.getElementById('tool-colon') as HTMLButtonElement,
      emdash: document.getElementById('tool-emdash') as HTMLButtonElement,
    };

    this.bindEvents();
    this.updateDeviceHint();
    this.registerWindowHandle();
  }

  async init(): Promise<void> {
    this.records = await loadRecords();
    this.updateTitleRecords();
    this.muteIcon.textContent = this.audio.isMuted() ? '✕' : '♪';

    this.unsubAutoSave = bindAutoSave(() => ({
      schemaVersion: 1,
      highScore: Math.max(this.records.highScore, this.score),
      bestStreak: Math.max(this.records.bestStreak, this.bestStreak),
      manuscriptsMastered: this.records.manuscriptsMastered,
    }));

    this.setScreen('title');
    this.lastFrameMs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private updateDeviceHint(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarse) {
      this.controlHint.textContent =
        'Tap a brass connector below to wire the glowing socket. Tap spilled ink to wipe it clear.';
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      this.renderer.resize();
      this.syncCanvasAnchors();
    });

    const startBtn = document.getElementById('btn-start')!;
    startBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSelect();
      this.startNewRun();
    });

    document.getElementById('btn-next-manuscript')!.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSelect();
      this.advanceToNextManuscript();
    });

    document.getElementById('btn-replay')!.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSelect();
      this.startNewRun();
    });

    document.getElementById('btn-mute')!.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.muteIcon.textContent = muted ? '✕' : '♪';
    });

    document.getElementById('btn-guide')!.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSelect();
      this.modalGuide.classList.remove('hidden');
    });

    document.getElementById('btn-close-guide')!.addEventListener('click', () => {
      this.audio.playSelect();
      this.modalGuide.classList.add('hidden');
    });

    this.modalGuide.addEventListener('click', (e) => {
      if (e.target === this.modalGuide) {
        this.modalGuide.classList.add('hidden');
      }
    });

    // Brass connector buttons (click to immediately wire active socket, or drag onto any socket)
    for (const tool of TOOL_ORDER) {
      const btn = this.toolButtons[tool];
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        if (this.screen !== 'playing' || this.shortLockSec > 0 || this.clearDelaySec > 0) return;
        this.selectTool(tool);
        if (this.activeSocketId) {
          this.attemptSlot(this.activeSocketId, tool);
        }
      });

      btn.addEventListener('dragstart', (e) => {
        this.audio.unlockAndStartBgm();
        this.selectTool(tool);
        e.dataTransfer?.setData('text/plain', tool);
      });
    }

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      if (!this.modalGuide.classList.contains('hidden')) {
        if (e.key === 'Escape') {
          this.modalGuide.classList.add('hidden');
        }
        return;
      }

      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.audio.playSelect();
        this.startNewRun();
        return;
      }

      if (this.screen === 'shop' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.audio.playSelect();
        this.advanceToNextManuscript();
        return;
      }

      if (this.screen !== 'playing' || this.shortLockSec > 0 || this.clearDelaySec > 0) return;

      if (e.key === '1') {
        this.audio.unlockAndStartBgm();
        this.selectTool('semicolon');
        if (this.activeSocketId) this.attemptSlot(this.activeSocketId, 'semicolon');
      } else if (e.key === '2') {
        this.audio.unlockAndStartBgm();
        this.selectTool('colon');
        if (this.activeSocketId) this.attemptSlot(this.activeSocketId, 'colon');
      } else if (e.key === '3') {
        this.audio.unlockAndStartBgm();
        this.selectTool('emdash');
        if (this.activeSocketId) this.attemptSlot(this.activeSocketId, 'emdash');
      } else if (e.key === 'Tab' || e.key === 'ArrowRight') {
        e.preventDefault();
        this.cycleActiveSocket(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.cycleActiveSocket(-1);
      }
    });
  }

  private pollGamepad(): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    const pressed = (idx: number): boolean => {
      const cur = Boolean(pad.buttons[idx]?.pressed);
      const prev = Boolean(this.prevGamepadButtons[idx]);
      return cur && !prev;
    };

    if (this.screen === 'title' && (pressed(0) || pressed(9))) {
      this.audio.unlockAndStartBgm();
      this.startNewRun();
    } else if (this.screen === 'shop' && pressed(0)) {
      this.advanceToNextManuscript();
    } else if (this.screen === 'playing' && this.shortLockSec <= 0 && this.clearDelaySec <= 0) {
      if (pressed(2) && this.activeSocketId) {
        this.selectTool('semicolon');
        this.attemptSlot(this.activeSocketId, 'semicolon');
      } else if (pressed(3) && this.activeSocketId) {
        this.selectTool('colon');
        this.attemptSlot(this.activeSocketId, 'colon');
      } else if (pressed(1) && this.activeSocketId) {
        this.selectTool('emdash');
        this.attemptSlot(this.activeSocketId, 'emdash');
      } else if (pressed(4)) {
        this.cycleActiveSocket(-1);
      } else if (pressed(5)) {
        this.cycleActiveSocket(1);
      }
    }

    this.prevGamepadButtons = pad.buttons.map((b) => Boolean(b.pressed));
  }

  private setScreen(next: GameScreen): void {
    this.screen = next;
    this.screenTitle.classList.toggle('hidden', next !== 'title');
    this.screenPlay.classList.toggle('hidden', next !== 'playing');
    this.screenShop.classList.toggle('hidden', next !== 'shop');
    this.screenVictory.classList.toggle('hidden', next !== 'victory');
    this.hudBar.classList.toggle('hidden', next === 'title' || next === 'victory');

    if (next === 'title') {
      this.renderer.setWorkshopGlow(0.18);
      this.renderer.setCircuitAnchors(null, []);
    } else if (next === 'shop' || next === 'victory') {
      this.renderer.setWorkshopGlow(0.85);
      this.renderer.setCircuitAnchors(null, []);
    } else {
      this.renderer.setWorkshopGlow(0.12);
    }

    this.syncWindowState();
  }

  private updateTitleRecords(): void {
    if (this.records.highScore > 0) {
      this.titleRecords.classList.remove('hidden');
      this.recBestScore.textContent = String(this.records.highScore);
      this.recBestStreak.textContent = `${this.records.bestStreak}×`;
    } else {
      this.titleRecords.classList.add('hidden');
    }
  }

  private startNewRun(): void {
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.manuscriptIndex = 0;
    this.attempts = 0;
    this.correctCount = 0;
    this.upgrades = { insulated: 0, repellent: 0, magnifier: 0 };
    this.loadManuscript(0);
    this.setScreen('playing');
  }

  private getCurrentManuscript(): Manuscript {
    return MANUSCRIPTS[Math.min(this.manuscriptIndex, MANUSCRIPTS.length - 1)];
  }

  private loadManuscript(index: number): void {
    this.manuscriptIndex = index;
    const ms = this.getCurrentManuscript();
    this.filledSockets = {};
    this.roundPointsEarned = 0;
    this.shortLockSec = 0;
    this.shortBannerSec = 0;
    this.clearDelaySec = 0;
    this.inkBlots = [];
    this.inkLayer.innerHTML = '';
    this.shortDiagram.classList.add('hidden');
    this.manuscriptCard.classList.remove('illuminated', 'short-flash');

    // Refresh Insulated Coupler charges per manuscript
    this.insulatorCharges = this.upgrades.insulated;

    // Schedule first ink spill if enabled on this manuscript
    const repellentSlow = 1 + this.upgrades.repellent * 0.35;
    this.inkSpawnTimer = ms.inkEnabled ? Math.max(4.5, ms.inkIntervalSec * 0.65 * repellentSlow) : 0;

    // Set active socket to the first socket in manuscript order
    const firstSocket = ms.segments.find((s) => s.type === 'socket');
    this.activeSocketId = firstSocket && firstSocket.type === 'socket' ? firstSocket.socketId : null;

    this.selectTool(this.selectedTool, true);
    this.renderManuscriptDOM();
    this.updateHud();
    this.syncCanvasAnchors();
  }

  private selectTool(tool: PunctuationType, silent = false): void {
    this.selectedTool = tool;
    for (const t of TOOL_ORDER) {
      this.toolButtons[t].classList.toggle('selected', t === tool);
    }
    if (!silent) {
      this.audio.playSelect();
    }
    this.syncCanvasAnchors();
    this.syncWindowState();
  }

  private cycleActiveSocket(dir: 1 | -1): void {
    const ms = this.getCurrentManuscript();
    const openIds = ms.segments
      .filter((s): s is { type: 'socket'; socketId: string } => s.type === 'socket')
      .map((s) => s.socketId)
      .filter((id) => !this.filledSockets[id]);
    if (openIds.length === 0) return;

    const curIdx = this.activeSocketId ? openIds.indexOf(this.activeSocketId) : 0;
    const nextIdx = (curIdx + dir + openIds.length) % openIds.length;
    this.activeSocketId = openIds[nextIdx];
    this.audio.playSelect();
    this.renderManuscriptDOM();
    this.syncCanvasAnchors();
  }

  private renderManuscriptDOM(): void {
    const ms = this.getCurrentManuscript();
    this.msFolio.textContent = ms.folio;
    this.msTitle.textContent = ms.title;

    const total = Object.keys(ms.sockets).length;
    const filled = Object.keys(this.filledSockets).length;
    this.msSocketsLabel.textContent = `${filled} / ${total} WIRED`;
    this.msProgressFill.style.width = `${total > 0 ? Math.round((filled / total) * 100) : 0}%`;

    this.manuscriptProse.innerHTML = '';
    const magLvl = this.upgrades.magnifier;

    for (const seg of ms.segments) {
      if (seg.type === 'text') {
        const isFull = seg.clauseKind === 'independent';
        const magClass =
          magLvl >= 1 && seg.clauseKind
            ? isFull
              ? ' mag-independent'
              : ' mag-fragment'
            : '';

        const tokens = seg.text.split(/(\s+)/);
        for (const tok of tokens) {
          if (!tok) continue;
          if (/^\s+$/.test(tok)) {
            this.manuscriptProse.appendChild(document.createTextNode(tok));
          } else {
            const wordSpan = document.createElement('span');
            wordSpan.className = `clause-span${magClass}`;
            wordSpan.textContent = tok;
            this.manuscriptProse.appendChild(wordSpan);
          }
        }

        if (magLvl >= 2 && seg.clauseKind) {
          const tag = document.createElement('span');
          tag.className = isFull ? 'clause-tag' : 'clause-tag tag-frag';
          tag.textContent = isFull ? 'FULL CLAUSE' : seg.clauseKind.toUpperCase();
          this.manuscriptProse.appendChild(tag);
        }
      } else {
        const sid = seg.socketId;
        const placed = this.filledSockets[sid];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'punc-socket';
        btn.dataset.socketId = sid;

        if (placed) {
          btn.classList.add('filled');
          btn.textContent = GLYPH_MAP[placed];
          btn.disabled = true;
          btn.setAttribute('aria-label', `Wired ${placed}`);
        } else {
          if (sid === this.activeSocketId) {
            btn.classList.add('active');
          }
          btn.textContent = '[ ? ]';
          btn.setAttribute('aria-label', `Empty punctuation socket ${sid}`);

          btn.addEventListener('click', () => {
            this.audio.unlockAndStartBgm();
            if (this.shortLockSec > 0 || this.clearDelaySec > 0) return;
            if (this.activeSocketId !== sid) {
              this.activeSocketId = sid;
              this.audio.playSelect();
              this.renderManuscriptDOM();
              this.syncCanvasAnchors();
            } else {
              this.attemptSlot(sid, this.selectedTool);
            }
          });

          btn.addEventListener('dragover', (e) => {
            e.preventDefault();
            btn.classList.add('drag-over');
          });
          btn.addEventListener('dragleave', () => {
            btn.classList.remove('drag-over');
          });
          btn.addEventListener('drop', (e) => {
            e.preventDefault();
            btn.classList.remove('drag-over');
            const dragged = e.dataTransfer?.getData('text/plain') as PunctuationType | undefined;
            const tool = dragged && TOOL_ORDER.includes(dragged) ? dragged : this.selectedTool;
            this.activeSocketId = sid;
            this.attemptSlot(sid, tool);
          });
        }

        this.manuscriptProse.appendChild(btn);
      }
    }

    // Level 3 Magnifier live hint
    if (magLvl >= 3 && this.activeSocketId && ms.sockets[this.activeSocketId]) {
      this.magnifierHint.textContent = `MAGNIFIER: ${ms.sockets[this.activeSocketId].magnifierHint}`;
      this.magnifierHint.classList.remove('hidden');
    } else {
      this.magnifierHint.classList.add('hidden');
    }
  }

  private getSocketCenter(socketId: string): { x: number; y: number } {
    const el = this.manuscriptProse.querySelector<HTMLElement>(`[data-socket-id="${socketId}"]`);
    if (el) {
      const rect = el.getBoundingClientRect();
      return { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
    }
    return { x: window.innerWidth * 0.5, y: window.innerHeight * 0.45 };
  }

  private attemptSlot(socketId: string, tool: PunctuationType): void {
    const ms = this.getCurrentManuscript();
    const spec = ms.sockets[socketId];
    if (!spec || this.filledSockets[socketId]) return;

    this.attempts += 1;
    const center = this.getSocketCenter(socketId);

    if (tool === spec.expected) {
      // Correct brass connector!
      this.correctCount += 1;
      this.filledSockets[socketId] = tool;
      this.streak += 1;
      if (this.streak > this.bestStreak) this.bestStreak = this.streak;

      const gain = 60 + Math.min(this.streak - 1, 6) * 15;
      this.score += gain;
      this.roundPointsEarned += gain;

      this.audio.playLockIn(this.streak);
      this.renderer.spawnGoldBurst(center.x, center.y);
      navigator.vibrate?.(15);

      this.shortDiagram.classList.add('hidden');
      this.shortBannerSec = 0;

      // Advance to next open socket
      const nextOpen = ms.segments.find(
        (s) => s.type === 'socket' && !this.filledSockets[s.socketId],
      );
      this.activeSocketId = nextOpen && nextOpen.type === 'socket' ? nextOpen.socketId : null;

      this.renderManuscriptDOM();
      this.updateHud();
      this.syncCanvasAnchors();

      // Check manuscript completion
      if (!this.activeSocketId) {
        this.onManuscriptCleared();
      }
    } else {
      // Circuit Short!
      const absorbed = this.insulatorCharges > 0;
      if (absorbed) {
        this.insulatorCharges -= 1;
      } else {
        this.streak = 0;
        this.shortLockSec = 1.0;
        this.setToolButtonsDisabled(true);
      }

      this.audio.playCircuitShort(absorbed);
      this.renderer.spawnShortSparks(center.x, center.y, absorbed);
      navigator.vibrate?.(absorbed ? 12 : 35);

      const sockEl = this.manuscriptProse.querySelector<HTMLElement>(`[data-socket-id="${socketId}"]`);
      if (sockEl) {
        sockEl.classList.remove('shorted');
        void sockEl.offsetWidth;
        sockEl.classList.add('shorted');
      }

      if (!absorbed) {
        this.manuscriptCard.classList.add('short-flash');
      }

      const rule: ShortRuleInfo = spec.shortDiagrams[tool] ?? {
        headline: 'Circuit mismatch! Check whether both sides are full clauses.',
        badSchematic: `[Clause] ✕ [ ${GLYPH_MAP[tool]} ]`,
        goodSchematic: `[Clause] ── [ ${GLYPH_MAP[spec.expected]} ]`,
      };

      this.shortDiagram.classList.remove('hidden');
      this.shortDiagram.classList.toggle('insulated', absorbed);
      this.shortBadge.textContent = absorbed ? 'INSULATED' : 'CIRCUIT SHORT';
      this.shortHeadline.textContent = rule.headline;
      this.shortBad.textContent = rule.badSchematic;
      this.shortGood.textContent = rule.goodSchematic;
      this.shortBannerSec = 5.5;

      this.updateHud();
    }

    this.syncWindowState();
  }

  private setToolButtonsDisabled(disabled: boolean): void {
    for (const t of TOOL_ORDER) {
      this.toolButtons[t].disabled = disabled;
    }
  }

  private onManuscriptCleared(): void {
    const ms = this.getCurrentManuscript();
    this.score += ms.baseReward;
    this.roundPointsEarned += ms.baseReward;
    this.inkBlots = [];
    this.inkLayer.innerHTML = '';

    this.manuscriptCard.classList.add('illuminated');
    this.renderer.setWorkshopGlow(0.95);
    this.renderer.spawnWorkshopCelebration();
    this.audio.playManuscriptClear();

    this.records.highScore = Math.max(this.records.highScore, this.score);
    this.records.bestStreak = Math.max(this.records.bestStreak, this.bestStreak);
    this.records.manuscriptsMastered = Math.max(
      this.records.manuscriptsMastered,
      this.manuscriptIndex + 1,
    );
    void saveRecords(this.records);

    this.updateHud();
    this.clearDelaySec = 1.25;
  }

  private openShopOrVictory(): void {
    if (this.manuscriptIndex >= MANUSCRIPTS.length - 1) {
      const acc = this.attempts > 0 ? Math.round((this.correctCount / this.attempts) * 100) : 100;
      this.vScore.textContent = String(this.score);
      this.vAccuracy.textContent = `${acc}%`;
      this.vStreak.textContent = `${this.bestStreak}×`;
      this.updateTitleRecords();
      this.setScreen('victory');
      return;
    }

    const ms = this.getCurrentManuscript();
    this.shopClearedTitle.textContent = `${ms.folio} Illuminated — Brass Toolset`;
    this.shopSummary.textContent = `Earned +${this.roundPointsEarned} Precision Points • Available: ${this.score} pts`;
    this.renderShopCards();
    this.setScreen('shop');
  }

  private renderShopCards(): void {
    this.shopCards.innerHTML = '';
    for (const upg of BRASS_UPGRADES) {
      const lvl = this.upgrades[upg.id];
      const maxed = lvl >= upg.maxLevel;
      const cost = maxed ? 0 : upg.costs[lvl];
      const canAfford = !maxed && this.score >= cost;

      const card = document.createElement('div');
      card.className = 'upgrade-card';

      const head = document.createElement('div');
      head.className = 'upgrade-head';

      const title = document.createElement('h3');
      title.className = 'upgrade-name';
      title.textContent = upg.name;

      const badge = document.createElement('span');
      badge.className = 'upgrade-lvl';
      badge.textContent = maxed ? 'MAX' : `LV ${lvl}/${upg.maxLevel}`;

      head.append(title, badge);

      const desc = document.createElement('p');
      desc.className = 'upgrade-desc';
      desc.textContent = maxed
        ? upg.descriptions[upg.maxLevel - 1]
        : upg.descriptions[lvl];

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'upgrade-buy-btn';
      btn.disabled = !canAfford;
      btn.textContent = maxed ? 'Forged (Max)' : `Forge — ${cost} pts`;
      btn.addEventListener('click', () => this.buyUpgrade(upg.id));

      card.append(head, desc, btn);
      this.shopCards.appendChild(card);
    }
  }

  private buyUpgrade(id: UpgradeId): void {
    const def = BRASS_UPGRADES.find((u) => u.id === id);
    if (!def) return;
    const lvl = this.upgrades[id];
    if (lvl >= def.maxLevel) return;
    const cost = def.costs[lvl];
    if (this.score < cost) return;

    this.score -= cost;
    this.upgrades[id] = lvl + 1;
    this.audio.playUpgrade();

    this.shopSummary.textContent = `Brass Toolset upgraded • Available: ${this.score} pts`;
    this.updateHud();
    this.renderShopCards();
    this.syncWindowState();
  }

  private advanceToNextManuscript(): void {
    this.loadManuscript(this.manuscriptIndex + 1);
    this.setScreen('playing');
  }

  spawnInkBlot(): void {
    if (this.screen !== 'playing' || this.clearDelaySec > 0) return;
    if (this.inkBlots.length >= 2) return;

    const repLvl = this.upgrades.repellent;
    const scale = repLvl === 0 ? 1 : repLvl === 1 ? 0.75 : repLvl === 2 ? 0.55 : 0.42;
    const widthPx = Math.round((130 + Math.random() * 60) * scale);
    const heightPx = Math.round((62 + Math.random() * 28) * scale);

    const blot: InkBlot = {
      id: this.nextInkId++,
      xPct: 12 + Math.random() * 62,
      yPct: 10 + Math.random() * 58,
      widthPx,
      heightPx,
      tapsLeft: repLvl >= 2 ? 1 : 2,
    };
    this.inkBlots.push(blot);
    this.audio.playInkSplat();
    this.renderInkBlotEl(blot);
    this.syncWindowState();
  }

  private renderInkBlotEl(blot: InkBlot): void {
    const el = document.createElement('div');
    el.className = 'ink-blot';
    el.dataset.inkId = String(blot.id);
    el.style.left = `${blot.xPct}%`;
    el.style.top = `${blot.yPct}%`;
    el.style.width = `${blot.widthPx}px`;
    el.style.height = `${blot.heightPx}px`;
    el.title = 'Click or tap to wipe spilled ink';

    const wipeHandler = (e: Event) => {
      e.stopPropagation();
      this.audio.unlockAndStartBgm();
      this.wipeInkBlot(blot.id, el);
    };

    el.addEventListener('pointerdown', wipeHandler);
    this.inkLayer.appendChild(el);
  }

  private wipeInkBlot(id: number, el: HTMLElement): void {
    const idx = this.inkBlots.findIndex((b) => b.id === id);
    if (idx === -1) return;
    const blot = this.inkBlots[idx];
    blot.tapsLeft -= 1;

    const rect = el.getBoundingClientRect();
    this.renderer.spawnInkSplash(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5);
    this.audio.playInkWipe();

    if (blot.tapsLeft <= 0) {
      this.inkBlots.splice(idx, 1);
      el.style.opacity = '0';
      el.style.transform = 'scale(0.35)';
      setTimeout(() => el.remove(), 180);
    } else {
      el.style.opacity = '0.68';
      el.style.transform = 'scale(0.78)';
    }

    this.syncWindowState();
  }

  private updateHud(): void {
    this.hudManuscriptVal.textContent = `${this.manuscriptIndex + 1} / ${MANUSCRIPTS.length}`;
    this.hudPointsVal.textContent = String(this.score);
    this.hudStreakVal.textContent = `${this.streak}×`;

    if (this.upgrades.insulated > 0) {
      this.hudShieldPill.classList.remove('hidden');
      this.hudShieldVal.textContent = String(this.insulatorCharges);
    } else {
      this.hudShieldPill.classList.add('hidden');
    }
  }

  private syncCanvasAnchors(): void {
    if (this.screen !== 'playing') {
      this.renderer.setCircuitAnchors(null, []);
      return;
    }

    const toolBtn = this.toolButtons[this.selectedTool];
    const tRect = toolBtn.getBoundingClientRect();
    const toolAnchor =
      tRect.width > 0
        ? { x: tRect.left + tRect.width * 0.5, y: tRect.top }
        : null;

    const socketEls = this.manuscriptProse.querySelectorAll<HTMLElement>('.punc-socket');
    const anchors = Array.from(socketEls).map((el) => {
      const r = el.getBoundingClientRect();
      return {
        x: r.left + r.width * 0.5,
        y: r.top + r.height * 0.5,
        filled: el.classList.contains('filled'),
        active: el.classList.contains('active'),
      };
    });

    this.renderer.setCircuitAnchors(toolAnchor, anchors);
  }

  step(dt: number): void {
    if (this.paused) return;

    this.pollGamepad();
    this.renderer.update(dt);

    if (this.screen === 'playing') {
      if (this.shortLockSec > 0) {
        this.shortLockSec = Math.max(0, this.shortLockSec - dt);
        if (this.shortLockSec === 0) {
          this.setToolButtonsDisabled(false);
          this.manuscriptCard.classList.remove('short-flash');
        }
      }

      if (this.shortBannerSec > 0) {
        this.shortBannerSec = Math.max(0, this.shortBannerSec - dt);
        if (this.shortBannerSec === 0) {
          this.shortDiagram.classList.add('hidden');
        }
      }

      if (this.clearDelaySec > 0) {
        this.clearDelaySec = Math.max(0, this.clearDelaySec - dt);
        if (this.clearDelaySec === 0) {
          this.openShopOrVictory();
        }
      } else {
        const ms = this.getCurrentManuscript();
        if (ms.inkEnabled && this.inkSpawnTimer > 0) {
          this.inkSpawnTimer -= dt;
          if (this.inkSpawnTimer <= 0) {
            this.spawnInkBlot();
            const repellentSlow = 1 + this.upgrades.repellent * 0.4;
            this.inkSpawnTimer = ms.inkIntervalSec * repellentSlow;
          }
        }
      }
    }

    this.syncWindowState();
  }

  private loop = (nowMs: number): void => {
    const dt = Math.min(0.05, Math.max(0, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;
    this.step(dt);
    this.renderer.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private registerWindowHandle(): void {
    const handle: GameHandle = {
      state: {
        screen: this.screen,
        score: this.score,
        streak: this.streak,
        bestStreak: this.bestStreak,
        manuscriptIndex: this.manuscriptIndex,
        manuscriptCount: MANUSCRIPTS.length,
        activeSocketId: this.activeSocketId,
        selectedTool: this.selectedTool,
        filledSockets: Object.keys(this.filledSockets).length,
        totalSockets: Object.keys(this.getCurrentManuscript().sockets).length,
        inkCount: this.inkBlots.length,
        shortLockSec: this.shortLockSec,
        insulatorCharges: this.insulatorCharges,
        upgrades: { ...this.upgrades },
        attempts: this.attempts,
        correctCount: this.correctCount,
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.step(dt);
        }
        this.renderer.render();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
        this.lastFrameMs = performance.now();
      },
      spawnInkNow: () => {
        this.spawnInkBlot();
      },
    };
    window.game = handle;
  }

  private syncWindowState(): void {
    if (!window.game) return;
    const ms = this.getCurrentManuscript();
    const s = window.game.state;
    s.screen = this.screen;
    s.score = this.score;
    s.streak = this.streak;
    s.bestStreak = this.bestStreak;
    s.manuscriptIndex = this.manuscriptIndex;
    s.manuscriptCount = MANUSCRIPTS.length;
    s.activeSocketId = this.activeSocketId;
    s.selectedTool = this.selectedTool;
    s.filledSockets = Object.keys(this.filledSockets).length;
    s.totalSockets = Object.keys(ms.sockets).length;
    s.inkCount = this.inkBlots.length;
    s.shortLockSec = this.shortLockSec;
    s.insulatorCharges = this.insulatorCharges;
    s.upgrades = { ...this.upgrades };
    s.attempts = this.attempts;
    s.correctCount = this.correctCount;
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.unsubAutoSave?.();
  }
}
