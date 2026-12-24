import { civicAudio } from './audio';
import { CanvasBackdrop } from './canvasBackdrop';
import { CHAPTERS } from './data/chapters';
import { CHARACTERS, VOCABULARY } from './data/vocab';
import { bindAutoSave, DEFAULT_SAVE, hydrateSaveState, persistSaveState } from './storage';
import type {
  ChapterData,
  GameScreen,
  GameStateSnapshot,
  MemoData,
  MisunderstandingEntry,
  SaveState,
} from './types';
import { injectStyles } from './ui/styles';

interface OutcomeModalState {
  kind: 'success' | 'mismatch';
  headline: string;
  replyText: string;
  insightLabel: string;
  insightText: string;
  responderId: MemoData['recipientId'];
  pointsEarned?: number;
  wrongSlotId?: string;
}

class CivicDispatchApp {
  private root: HTMLElement;
  private backdrop: CanvasBackdrop;
  private save: SaveState = structuredClone(DEFAULT_SAVE);
  private screen: GameScreen = 'title';
  private activeChapterIndex = 0;
  private activeMemoIndex = 0;

  /** Map of slotId -> wordId */
  private slotValues: Record<string, string | null> = {};
  private selectedSlotId: string | null = null;
  private attemptsOnCurrentMemo = 0;
  private stampText: { label: string; isMismatch: boolean } | null = null;
  private outcomeModal: OutcomeModalState | null = null;

  /** Active floating tooltip state */
  private tooltipWordId: string | null = null;
  private tooltipAnchorRect: DOMRect | null = null;
  private tooltipPinned = false;

  private isCoarsePointer = false;
  private dragWordId: string | null = null;

  constructor(root: HTMLElement, canvas: HTMLCanvasElement) {
    this.root = root;
    this.backdrop = new CanvasBackdrop(canvas);
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    injectStyles();
  }

  async boot(): Promise<void> {
    await Promise.all([
      document.fonts?.ready.catch(() => undefined),
      civicAudio.init().catch(() => undefined),
      hydrateSaveState().then((s) => {
        this.save = s;
      }),
    ]);

    bindAutoSave(() => this.save);
    this.bindGlobalEvents();
    this.registerWindowHandle();
    this.backdrop.setMode(this.screen, this.save.unlockedUpgradeIds);
    this.render();
  }

  private bindGlobalEvents(): void {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.tooltipWordId) {
          this.hideTooltip(true);
        }
        return;
      }
      if (this.screen === 'playing' && !this.outcomeModal) {
        const memo = this.getCurrentMemo();
        if (!memo) return;
        const num = Number(e.key);
        if (num >= 1 && num <= memo.wordBankIds.length) {
          civicAudio.unlockAndStartBgm();
          this.placeWordInActiveSlot(memo.wordBankIds[num - 1]);
          return;
        }
        if (e.key === 'Enter' && this.areAllSlotsFilled()) {
          civicAudio.unlockAndStartBgm();
          this.dispatchCurrentMemo();
        }
      }
    });

    // Close pinned tooltip when clicking outside
    window.addEventListener('pointerdown', (e) => {
      if (!this.tooltipWordId) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('.cd-tooltip') || target?.closest('.cd-gloss-btn')) return;
      this.hideTooltip(true);
    });
  }

  private getCurrentChapter(): ChapterData | null {
    return CHAPTERS[this.activeChapterIndex] ?? null;
  }

  private getCurrentMemo(): MemoData | null {
    const ch = this.getCurrentChapter();
    return ch?.memos[this.activeMemoIndex] ?? null;
  }

  private areAllSlotsFilled(): boolean {
    const memo = this.getCurrentMemo();
    if (!memo) return false;
    return memo.slots.every((s) => Boolean(this.slotValues[s.id]));
  }

  private getStateSnapshot(): GameStateSnapshot {
    const ch = this.getCurrentChapter();
    const memo = this.getCurrentMemo();
    const filled = memo
      ? memo.slots.filter((s) => Boolean(this.slotValues[s.id])).length
      : 0;
    return {
      screen: this.screen === 'overview' || this.screen === 'chapter_complete' ? 'playing' : this.screen,
      score: this.save.civicTrust,
      lives: 3,
      civicTrust: this.save.civicTrust,
      clarityStreak: this.save.clarityStreak,
      chapterIndex: this.activeChapterIndex,
      memoIndex: this.activeMemoIndex,
      slotsFilled: filled,
      slotsTotal: memo ? memo.slots.length : 0,
      unlockedUpgrades: this.save.unlockedUpgradeIds.length,
      masteredWords: this.save.masteredWordIds.length,
      player: {
        role: 'Junior City Fellow',
        activeChapterId: ch?.id ?? null,
        activeMemoId: memo?.id ?? null,
      },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return self.getStateSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.backdrop.step(dt);
        }
      },
      pause() {
        self.backdrop.setPaused(true);
      },
      resume() {
        self.backdrop.setPaused(false);
      },
      selectWordForNextSlot(wordId: string) {
        return self.placeWordInActiveSlot(wordId);
      },
      dispatchMemo() {
        self.dispatchCurrentMemo();
      },
    };
  }

  private startFromTitle(openOverview = false): void {
    civicAudio.unlockAndStartBgm();
    civicAudio.playSfx('paper_rustle');
    if (openOverview) {
      this.screen = 'overview';
      this.backdrop.setMode(this.screen, this.save.unlockedUpgradeIds);
      this.render();
      return;
    }
    // Jump directly into the current unlocked chapter's next unfinished memo
    const chIdx = Math.min(this.save.unlockedChapterIndex, CHAPTERS.length - 1);
    this.openChapter(chIdx);
  }

  private openChapter(chapterIdx: number): void {
    const ch = CHAPTERS[chapterIdx];
    if (!ch) return;
    this.activeChapterIndex = chapterIdx;
    const nextUnfinished = ch.memos.findIndex(
      (m) => !this.save.completedMemoIds.includes(m.id)
    );
    this.activeMemoIndex = nextUnfinished >= 0 ? nextUnfinished : 0;
    this.loadMemoState();
    this.screen = 'playing';
    this.backdrop.setMode(this.screen, this.save.unlockedUpgradeIds);
    civicAudio.playSfx('paper_rustle');
    this.render();
  }

  private loadMemoState(): void {
    const memo = this.getCurrentMemo();
    this.slotValues = {};
    this.selectedSlotId = null;
    this.attemptsOnCurrentMemo = 0;
    this.stampText = null;
    this.outcomeModal = null;
    this.hideTooltip(true);
    if (memo) {
      for (const slot of memo.slots) {
        this.slotValues[slot.id] = null;
      }
      this.selectedSlotId = memo.slots[0]?.id ?? null;
    }
  }

  private placeWordInActiveSlot(wordId: string, explicitSlotId?: string): boolean {
    const memo = this.getCurrentMemo();
    if (!memo || !VOCABULARY[wordId]) return false;

    // Remove word if already placed in another slot
    for (const s of memo.slots) {
      if (this.slotValues[s.id] === wordId) {
        this.slotValues[s.id] = null;
      }
    }

    let targetSlotId = explicitSlotId ?? this.selectedSlotId;
    if (!targetSlotId || (this.slotValues[targetSlotId] && !explicitSlotId)) {
      const firstEmpty = memo.slots.find((s) => !this.slotValues[s.id]);
      targetSlotId = firstEmpty?.id ?? memo.slots[0]?.id ?? null;
    }
    if (!targetSlotId) return false;

    this.slotValues[targetSlotId] = wordId;
    civicAudio.playSfx('card_snap');

    // Advance focus to next empty slot
    const nextEmpty = memo.slots.find((s) => !this.slotValues[s.id]);
    this.selectedSlotId = nextEmpty?.id ?? null;
    this.stampText = null;
    this.render();
    return true;
  }

  private clearSlot(slotId: string): void {
    if (this.slotValues[slotId]) {
      this.slotValues[slotId] = null;
      this.selectedSlotId = slotId;
      this.stampText = null;
      civicAudio.playSfx('paper_rustle', { volume: 0.45 });
      this.render();
    } else {
      this.selectedSlotId = slotId;
      this.render();
    }
  }

  private lookupMisunderstanding(
    memo: MemoData,
    slotId: string,
    wrongWordId: string
  ): MisunderstandingEntry {
    const specific = memo.misunderstandings[`${slotId}:${wrongWordId}`];
    if (specific) return specific;
    const byWord = memo.misunderstandings[wrongWordId];
    if (byWord) return byWord;

    const wrongWord = VOCABULARY[wrongWordId];
    const slot = memo.slots.find((s) => s.id === slotId);
    const recipient = CHARACTERS[memo.recipientId];
    return {
      replyHeadline: `${recipient.name} Requests a Word Revision`,
      replyBody: `${recipient.name}: "Using '${wrongWord?.word ?? wrongWordId}' here sent my staff down the wrong track—it doesn't match what this dispatch needs!"`,
      vocabInsight: `"${wrongWord?.word ?? wrongWordId}" (${wrongWord?.partOfSpeech ?? 'word'}) means: ${wrongWord?.definition ?? ''} Check the context hint: ${slot?.contextHint ?? 'match both meaning and part of speech.'}`,
    };
  }

  private dispatchCurrentMemo(): void {
    const memo = this.getCurrentMemo();
    const chapter = this.getCurrentChapter();
    if (!memo || !chapter || !this.areAllSlotsFilled()) return;

    this.hideTooltip(true);
    this.attemptsOnCurrentMemo += 1;
    civicAudio.playSfx('stamp_thud');

    // Check each slot in order
    for (const slot of memo.slots) {
      const chosen = this.slotValues[slot.id];
      if (chosen !== slot.correctWordId && chosen) {
        this.save.clarityStreak = 0;
        this.stampText = { label: 'REVISION NEEDED', isMismatch: true };
        const feedback = this.lookupMisunderstanding(memo, slot.id, chosen);
        this.outcomeModal = {
          kind: 'mismatch',
          headline: feedback.replyHeadline,
          replyText: feedback.replyBody,
          insightLabel: `Vocabulary Insight — "${VOCABULARY[chosen]?.word ?? chosen}"`,
          insightText: feedback.vocabInsight,
          responderId: memo.recipientId,
          wrongSlotId: slot.id,
        };
        setTimeout(() => civicAudio.playSfx('alert_mismatch'), 140);
        this.render();
        return;
      }
    }

    // Exact match!
    const firstTry = this.attemptsOnCurrentMemo === 1;
    const basePoints = firstTry ? 120 : 80;
    const streakBonus = firstTry ? Math.min(this.save.clarityStreak * 15, 60) : 0;
    const earned = basePoints + streakBonus;

    this.save.civicTrust += earned;
    this.save.clarityStreak = firstTry ? this.save.clarityStreak + 1 : 1;

    if (!this.save.completedMemoIds.includes(memo.id)) {
      this.save.completedMemoIds.push(memo.id);
    }
    for (const slot of memo.slots) {
      if (!this.save.masteredWordIds.includes(slot.correctWordId)) {
        this.save.masteredWordIds.push(slot.correctWordId);
      }
    }

    this.stampText = { label: 'APPROVED & DISPATCHED', isMismatch: false };
    this.outcomeModal = {
      kind: 'success',
      headline: memo.successHeadline,
      replyText: memo.successReply,
      insightLabel: 'Diplomatic Vocabulary Takeaway',
      insightText: memo.successTakeaway,
      responderId: memo.recipientId,
      pointsEarned: earned,
    };

    void persistSaveState(this.save);
    this.backdrop.spawnCelebrationBurst(0.68, 0.45, 28);
    setTimeout(() => civicAudio.playSfx('chime_success'), 130);
    this.render();
  }

  private advanceAfterSuccess(): void {
    const chapter = this.getCurrentChapter();
    if (!chapter) return;

    this.outcomeModal = null;
    if (this.activeMemoIndex + 1 < chapter.memos.length) {
      this.activeMemoIndex += 1;
      this.loadMemoState();
      civicAudio.playSfx('paper_rustle');
      this.render();
      return;
    }

    // Chapter complete! Unlock civic infrastructure upgrade & next chapter
    if (!this.save.completedChapterIds.includes(chapter.id)) {
      this.save.completedChapterIds.push(chapter.id);
    }
    if (!this.save.unlockedUpgradeIds.includes(chapter.upgrade.id)) {
      this.save.unlockedUpgradeIds.push(chapter.upgrade.id);
    }
    if (this.activeChapterIndex + 1 < CHAPTERS.length) {
      this.save.unlockedChapterIndex = Math.max(
        this.save.unlockedChapterIndex,
        this.activeChapterIndex + 1
      );
    }

    void persistSaveState(this.save);
    this.screen =
      this.save.completedChapterIds.length >= CHAPTERS.length &&
      this.activeChapterIndex === CHAPTERS.length - 1
        ? 'gameover'
        : 'chapter_complete';
    this.backdrop.setMode(this.screen, this.save.unlockedUpgradeIds);
    this.backdrop.spawnCelebrationBurst(chapter.upgrade.mapX, chapter.upgrade.mapY, 36);
    civicAudio.playSfx('upgrade_fanfare');
    this.render();
  }

  private reviseAfterMismatch(): void {
    const wrongSlot = this.outcomeModal?.wrongSlotId;
    this.outcomeModal = null;
    this.stampText = null;
    if (wrongSlot) {
      this.slotValues[wrongSlot] = null;
      this.selectedSlotId = wrongSlot;
    }
    civicAudio.playSfx('paper_rustle', { volume: 0.5 });
    this.render();
  }

  private showTooltip(wordId: string, anchorEl: HTMLElement, pin: boolean): void {
    this.tooltipWordId = wordId;
    this.tooltipAnchorRect = anchorEl.getBoundingClientRect();
    this.tooltipPinned = pin;
    this.renderTooltipOnly();
  }

  private hideTooltip(force = false): void {
    if (!force && this.tooltipPinned) return;
    this.tooltipWordId = null;
    this.tooltipAnchorRect = null;
    this.tooltipPinned = false;
    const existing = document.getElementById('cd-floating-tooltip');
    existing?.remove();
  }

  private renderTooltipOnly(): void {
    const existing = document.getElementById('cd-floating-tooltip');
    existing?.remove();
    if (!this.tooltipWordId || !this.tooltipAnchorRect) return;
    const word = VOCABULARY[this.tooltipWordId];
    if (!word) return;

    const tip = document.createElement('div');
    tip.id = 'cd-floating-tooltip';
    tip.className = 'cd-tooltip';
    tip.innerHTML = `
      <div class="cd-tooltip-head">
        <span class="cd-tooltip-word">${word.word}</span>
        <span class="cd-tooltip-pos">${word.partOfSpeech}</span>
      </div>
      <p class="cd-tooltip-def">${word.definition}</p>
      <p class="cd-tooltip-hint"><strong>Context Hint:</strong> ${word.usageHint}<br><em>"${word.example}"</em></p>
    `;
    document.body.appendChild(tip);

    // Position cleanly above the card without clipping off screen
    const rect = this.tooltipAnchorRect;
    const tipRect = tip.getBoundingClientRect();
    let left = rect.left + rect.width / 2 - tipRect.width / 2;
    left = Math.max(12, Math.min(window.innerWidth - tipRect.width - 12, left));
    let top = rect.top - tipRect.height - 10;
    if (top < 12) {
      top = Math.min(window.innerHeight - tipRect.height - 12, rect.bottom + 10);
    }
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
  }

  private render(): void {
    this.root.innerHTML = '';
    const shell = document.createElement('div');
    shell.className = 'cd-shell';

    if (this.screen === 'title') {
      shell.appendChild(this.buildTitleScreen());
    } else if (this.screen === 'overview') {
      shell.appendChild(this.buildTopHud('New Veridia Civic Overview', 'SELECT A CRISIS CHAPTER'));
      shell.appendChild(this.buildOverviewScreen());
    } else if (this.screen === 'playing') {
      const ch = this.getCurrentChapter()!;
      const memo = this.getCurrentMemo()!;
      shell.appendChild(
        this.buildTopHud(
          `Ch. ${ch.number}: ${ch.title}`,
          `MEMO ${this.activeMemoIndex + 1} OF ${ch.memos.length} · ${memo.code}`
        )
      );
      shell.appendChild(this.buildMemoDesk(memo));
      shell.appendChild(this.buildWordBank(memo));
      if (this.outcomeModal) {
        shell.appendChild(this.buildOutcomeModal(this.outcomeModal));
      }
    } else if (this.screen === 'chapter_complete') {
      const ch = this.getCurrentChapter()!;
      shell.appendChild(this.buildTopHud(`Chapter ${ch.number} Resolved`, 'CIVIC UPGRADE UNLOCKED'));
      shell.appendChild(this.buildChapterCompleteModal(ch, false));
    } else if (this.screen === 'gameover') {
      const ch = this.getCurrentChapter()!;
      shell.appendChild(this.buildTopHud('New Veridia Resilient', 'ALL CIVIC CRISES RESOLVED'));
      shell.appendChild(this.buildChapterCompleteModal(ch, true));
    }

    this.root.appendChild(shell);
    if (this.tooltipWordId && this.tooltipAnchorRect) {
      this.renderTooltipOnly();
    }
  }

  private buildTopHud(title: string, subtitle: string): HTMLElement {
    const hud = document.createElement('header');
    hud.className = 'cd-hud cd-interactive';

    const left = document.createElement('div');
    left.className = 'cd-hud-left';
    left.innerHTML = `
      <span class="cd-badge-seal">CIVIC DISPATCH</span>
      <div>
        <div class="cd-hud-title">${title}</div>
        <div class="cd-hud-sub">${subtitle}</div>
      </div>
    `;

    const right = document.createElement('div');
    right.className = 'cd-hud-right';
    right.innerHTML = `
      <span class="cd-stat-pill">TRUST <span class="val">${this.save.civicTrust}</span></span>
      <span class="cd-stat-pill">UPGRADES <span class="val">${this.save.unlockedUpgradeIds.length}/${CHAPTERS.length}</span></span>
      <span class="cd-stat-pill">WORDS <span class="val">${this.save.masteredWordIds.length}</span></span>
    `;

    if (this.screen === 'playing') {
      const mapBtn = document.createElement('button');
      mapBtn.className = 'cd-btn cd-btn-ghost';
      mapBtn.textContent = 'City Map';
      mapBtn.onclick = () => {
        civicAudio.playSfx('paper_rustle');
        this.hideTooltip(true);
        this.screen = 'overview';
        this.backdrop.setMode(this.screen, this.save.unlockedUpgradeIds);
        this.render();
      };
      right.appendChild(mapBtn);
    }

    const muteBtn = document.createElement('button');
    muteBtn.className = 'cd-btn cd-btn-ghost';
    muteBtn.textContent = civicAudio.isMuted() ? 'Audio Off' : 'Audio On';
    muteBtn.onclick = () => {
      civicAudio.unlockAndStartBgm();
      const muted = civicAudio.toggleMute();
      muteBtn.textContent = muted ? 'Audio Off' : 'Audio On';
    };
    right.appendChild(muteBtn);

    hud.appendChild(left);
    hud.appendChild(right);
    return hud;
  }

  private buildTitleScreen(): HTMLElement {
    const stage = document.createElement('main');
    stage.className = 'cd-title-stage';

    const hasProgress = this.save.completedMemoIds.length > 0;
    const card = document.createElement('section');
    card.className = 'cd-title-card cd-interactive';

    const portraitsHtml = Object.values(CHARACTERS)
      .map(
        (c) =>
          `<div class="cd-mini-portrait" title="${c.name} — ${c.department}"><img src="${c.portraitPath}" alt="${c.name}"></div>`
      )
      .join('');

    card.innerHTML = `
      <div class="cd-title-kicker">NEW VERIDIA FELLOWSHIP · TIER-2 VOCABULARY RPG</div>
      <h1 class="cd-title-h1">CIVIC DISPATCH</h1>
      <p class="cd-title-sub">
        Step into the junior city-fellow’s desk during three unfolding civic crises.
        Choose exact academic vocabulary to resolve interdepartmental misunderstandings and unlock permanent city upgrades.
      </p>
      <div class="cd-title-cast">${portraitsHtml}</div>
      <div class="cd-title-actions" id="cd-title-btns"></div>
      <div class="cd-title-footer">
        <span>3 CIVIC CHAPTERS</span>
        <span>·</span>
        <span>9 BRANCHING MEMOS</span>
        <span>·</span>
        <span>VOCABULARY GLOSS TOOLTIPS</span>
      </div>
    `;

    const btns = card.querySelector('#cd-title-btns') as HTMLElement;
    const startBtn = document.createElement('button');
    startBtn.className = 'cd-btn cd-btn-primary cd-btn-lg';
    startBtn.id = 'start-btn';
    startBtn.textContent = hasProgress ? 'Continue Dispatch' : 'Begin Dispatch';
    startBtn.onclick = () => this.startFromTitle(false);
    btns.appendChild(startBtn);

    const overviewBtn = document.createElement('button');
    overviewBtn.className = 'cd-btn cd-btn-teal cd-btn-lg';
    overviewBtn.textContent = 'City Overview';
    overviewBtn.onclick = () => this.startFromTitle(true);
    btns.appendChild(overviewBtn);

    stage.appendChild(card);
    return stage;
  }

  private buildOverviewScreen(): HTMLElement {
    const wrap = document.createElement('main');
    wrap.className = 'cd-overview-wrap cd-interactive';

    const strip = document.createElement('section');
    strip.className = 'cd-city-strip';
    const pills = CHAPTERS.map((ch) => {
      const unlocked = this.save.unlockedUpgradeIds.includes(ch.upgrade.id);
      return `<span class="cd-upgrade-pill ${unlocked ? 'unlocked' : ''}">${
        unlocked ? '★' : '○'
      } ${ch.upgrade.name}</span>`;
    }).join('');
    strip.innerHTML = `
      <div>
        <div class="font-mono" style="font-size:11px;color:#e0b152;">NEW VERIDIA INFRASTRUCTURE STATUS</div>
        <div style="font-size:15px;">Resolve all memos in a chapter to commission its civic upgrade.</div>
      </div>
      <div class="cd-upgrade-pills">${pills}</div>
    `;
    wrap.appendChild(strip);

    const grid = document.createElement('section');
    grid.className = 'cd-chapter-grid';

    CHAPTERS.forEach((ch, idx) => {
      const unlocked = idx <= this.save.unlockedChapterIndex;
      const completed = this.save.completedChapterIds.includes(ch.id);
      const doneCount = ch.memos.filter((m) =>
        this.save.completedMemoIds.includes(m.id)
      ).length;
      const lead = CHARACTERS[ch.leadCharacterId];
      const partner = CHARACTERS[ch.partnerCharacterId];

      const card = document.createElement('article');
      card.className = `cd-chapter-card ${unlocked ? '' : 'locked'}`;
      card.innerHTML = `
        <div class="cd-chapter-top">
          <span class="cd-chapter-num">CHAPTER ${ch.number}</span>
          <span class="cd-chapter-status ${unlocked ? '' : 'locked'}">
            ${completed ? '★ UPGRADE LIVE' : unlocked ? `${doneCount}/${ch.memos.length} MEMOS` : 'LOCKED'}
          </span>
        </div>
        <div class="cd-chapter-portraits">
          <div class="cd-mini-portrait"><img src="${lead.portraitPath}" alt="${lead.name}"></div>
          <div class="cd-mini-portrait"><img src="${partner.portraitPath}" alt="${partner.name}"></div>
          <div>
            <h2 class="cd-chapter-title">${ch.title}</h2>
            <div class="cd-chapter-depts">${ch.departments}</div>
          </div>
        </div>
        <p class="cd-chapter-desc">${ch.briefingSummary}</p>
        <div class="cd-focus-tags">
          ${ch.focusWords
            .map((wid) => {
              const mastered = this.save.masteredWordIds.includes(wid);
              return `<span class="cd-focus-tag ${mastered ? 'mastered' : ''}">${
                mastered ? '✓ ' : ''
              }${VOCABULARY[wid]?.word ?? wid}</span>`;
            })
            .join('')}
        </div>
      `;

      const actionBtn = document.createElement('button');
      actionBtn.className = completed
        ? 'cd-btn cd-btn-paper'
        : 'cd-btn cd-btn-primary';
      actionBtn.disabled = !unlocked;
      actionBtn.textContent = completed
        ? 'Replay Chapter'
        : unlocked
          ? doneCount > 0
            ? 'Resume Chapter'
            : 'Open Chapter'
          : 'Complete Previous Chapter';
      actionBtn.onclick = () => this.openChapter(idx);
      card.appendChild(actionBtn);

      grid.appendChild(card);
    });

    wrap.appendChild(grid);
    return wrap;
  }

  private buildMemoDesk(memo: MemoData): HTMLElement {
    const main = document.createElement('main');
    main.className = 'cd-desk-main';

    const sender = CHARACTERS[memo.senderId];
    const recipient = CHARACTERS[memo.recipientId];

    // LEFT PANEL: Incoming Briefing
    const leftPanel = document.createElement('section');
    leftPanel.className = 'cd-panel cd-interactive';
    leftPanel.innerHTML = `
      <div class="cd-panel-header">
        <span class="cd-panel-label">INCOMING BRIEFING · ${memo.timestamp}</span>
        <span class="cd-urgency ${memo.urgency}">${memo.urgency}</span>
      </div>
      <div class="cd-panel-body">
        <div class="cd-sender-row">
          <div class="cd-portrait-frame">
            <img src="${sender.portraitPath}" alt="${sender.name}">
          </div>
          <div class="cd-sender-meta">
            <div class="cd-sender-name">${sender.name}</div>
            <div class="cd-sender-dept">${sender.title} · ${sender.department}</div>
          </div>
        </div>
        <div class="cd-memo-subject">RE: ${memo.subject}</div>
        ${memo.incomingBriefing
          .map((p) => `<p class="cd-briefing-text">${p}</p>`)
          .join('')}
      </div>
    `;

    // RIGHT PANEL: Outgoing Memo Draft
    const rightPanel = document.createElement('section');
    rightPanel.className = 'cd-panel cd-interactive';
    rightPanel.innerHTML = `
      <div class="cd-panel-header">
        <span class="cd-panel-label">OUTGOING MEMO DRAFT · ${memo.code}</span>
        <span class="font-mono" style="font-size:11px;color:#d6e3f0;">TO: ${recipient.name.toUpperCase()}</span>
      </div>
    `;

    if (this.stampText) {
      const stamp = document.createElement('div');
      stamp.className = `cd-stamp ${this.stampText.isMismatch ? 'mismatch' : ''}`;
      stamp.textContent = this.stampText.label;
      rightPanel.appendChild(stamp);
    }

    const body = document.createElement('div');
    body.className = 'cd-panel-body';

    const meta = document.createElement('div');
    meta.className = 'cd-draft-meta';
    meta.innerHTML = `
      <span>FROM: Junior City Fellow</span>
      <span>DEPT: ${recipient.department}</span>
    `;
    body.appendChild(meta);

    // Build interactive draft text with inline slots
    const paper = document.createElement('div');
    paper.className = 'cd-draft-paper';

    const parts = memo.draftTemplate.split(/(\{\{slot\d+\}\})/g);
    for (const part of parts) {
      const match = part.match(/^\{\{(slot\d+)\}\}$/);
      if (!match) {
        paper.appendChild(document.createTextNode(part));
        continue;
      }
      const slotId = match[1];
      const slotIdx = memo.slots.findIndex((s) => s.id === slotId);
      const valWordId = this.slotValues[slotId];
      const slotBtn = document.createElement('button');
      slotBtn.type = 'button';
      slotBtn.className = 'cd-slot';
      slotBtn.dataset.slotId = slotId;

      if (valWordId) {
        slotBtn.classList.add('filled');
        slotBtn.textContent = `${VOCABULARY[valWordId]?.word ?? valWordId} ×`;
        slotBtn.title = 'Click to remove word';
      } else {
        slotBtn.textContent = `BLANK ${slotIdx + 1}`;
      }
      if (this.selectedSlotId === slotId) {
        slotBtn.classList.add('active-target');
      }

      slotBtn.onclick = () => this.clearSlot(slotId);

      // Drag-and-drop dropzone
      slotBtn.addEventListener('dragover', (e) => {
        e.preventDefault();
        slotBtn.classList.add('drag-over');
      });
      slotBtn.addEventListener('dragleave', () => {
        slotBtn.classList.remove('drag-over');
      });
      slotBtn.addEventListener('drop', (e) => {
        e.preventDefault();
        slotBtn.classList.remove('drag-over');
        const wid = e.dataTransfer?.getData('text/plain') || this.dragWordId;
        if (wid) {
          civicAudio.unlockAndStartBgm();
          this.placeWordInActiveSlot(wid, slotId);
        }
      });

      paper.appendChild(slotBtn);
    }
    body.appendChild(paper);

    // Subtle context hints for the slots
    const hintsBox = document.createElement('div');
    hintsBox.className = 'cd-slot-hints';
    hintsBox.innerHTML = memo.slots
      .map(
        (s, idx) =>
          `<div><strong class="font-mono" style="font-size:11px;color:#223244;">BLANK ${
            idx + 1
          }:</strong> ${s.contextHint}</div>`
      )
      .join('');
    body.appendChild(hintsBox);

    rightPanel.appendChild(body);

    const footer = document.createElement('div');
    footer.className = 'cd-draft-footer';

    const tip = document.createElement('span');
    tip.className = 'cd-helper-tip';
    tip.textContent = this.isCoarsePointer
      ? 'Tap a word card to place · Tap ? for gloss'
      : 'Click or drag words into blanks · Hover or click ? for gloss';
    footer.appendChild(tip);

    const dispatchBtn = document.createElement('button');
    dispatchBtn.className = 'cd-btn cd-btn-teal';
    dispatchBtn.id = 'dispatch-btn';
    dispatchBtn.disabled = !this.areAllSlotsFilled();
    dispatchBtn.textContent = 'Dispatch Memo';
    dispatchBtn.onclick = () => {
      civicAudio.unlockAndStartBgm();
      this.dispatchCurrentMemo();
    };
    footer.appendChild(dispatchBtn);

    rightPanel.appendChild(footer);

    main.appendChild(leftPanel);
    main.appendChild(rightPanel);
    return main;
  }

  private buildWordBank(memo: MemoData): HTMLElement {
    const tray = document.createElement('section');
    tray.className = 'cd-wordbank cd-interactive';

    const usedWords = new Set(Object.values(this.slotValues).filter(Boolean));
    const head = document.createElement('div');
    head.className = 'cd-wordbank-head';
    head.innerHTML = `
      <span>TIER-2 ACADEMIC WORD BANK</span>
      <span>${usedWords.size} / ${memo.slots.length} SLOTS FILLED</span>
    `;
    tray.appendChild(head);

    const cardsWrap = document.createElement('div');
    cardsWrap.className = 'cd-wordbank-cards';

    memo.wordBankIds.forEach((wordId) => {
      const word = VOCABULARY[wordId];
      if (!word) return;
      const isUsed = usedWords.has(wordId);

      const card = document.createElement('div');
      card.className = `cd-word-card ${isUsed ? 'used' : ''}`;
      card.draggable = !isUsed;
      card.dataset.wordId = wordId;

      card.innerHTML = `
        <div class="cd-word-main">
          <span class="cd-word-text">${word.word}</span>
          <span class="cd-word-pos">${word.partOfSpeech}</span>
        </div>
      `;

      const glossBtn = document.createElement('button');
      glossBtn.type = 'button';
      glossBtn.className = `cd-gloss-btn ${this.tooltipWordId === wordId ? 'active' : ''}`;
      glossBtn.textContent = '?';
      glossBtn.setAttribute('aria-label', `Definition for ${word.word}`);
      glossBtn.onclick = (e) => {
        e.stopPropagation();
        civicAudio.unlockAndStartBgm();
        if (this.tooltipWordId === wordId && this.tooltipPinned) {
          this.hideTooltip(true);
        } else {
          this.showTooltip(wordId, card, true);
        }
      };
      card.appendChild(glossBtn);

      // Hover tooltip on desktop
      card.addEventListener('mouseenter', () => {
        if (!this.isCoarsePointer && !this.tooltipPinned) {
          this.showTooltip(wordId, card, false);
        }
      });
      card.addEventListener('mouseleave', () => {
        if (!this.tooltipPinned) {
          this.hideTooltip(false);
        }
      });

      // Click to place into active/next empty slot
      card.addEventListener('click', () => {
        if (isUsed) return;
        civicAudio.unlockAndStartBgm();
        this.hideTooltip(true);
        this.placeWordInActiveSlot(wordId);
      });

      // Drag support
      card.addEventListener('dragstart', (e) => {
        if (isUsed) {
          e.preventDefault();
          return;
        }
        this.dragWordId = wordId;
        this.hideTooltip(true);
        e.dataTransfer?.setData('text/plain', wordId);
      });
      card.addEventListener('dragend', () => {
        this.dragWordId = null;
      });

      cardsWrap.appendChild(card);
    });

    tray.appendChild(cardsWrap);
    return tray;
  }

  private buildOutcomeModal(modal: OutcomeModalState): HTMLElement {
    const backdrop = document.createElement('div');
    backdrop.className = 'cd-modal-backdrop';

    const responder = CHARACTERS[modal.responderId];
    const box = document.createElement('div');
    box.className = 'cd-modal';

    box.innerHTML = `
      <div class="cd-modal-banner ${modal.kind}">
        <span>${modal.kind === 'success' ? '✓ DISPATCH RESOLVED CLEANLY' : '! INTERDEPARTMENTAL MISUNDERSTANDING'}</span>
        <span>${
          modal.kind === 'success' && modal.pointsEarned
            ? `+${modal.pointsEarned} CIVIC TRUST`
            : 'REVISION REQUIRED'
        }</span>
      </div>
      <div class="cd-modal-reply">
        <div class="cd-portrait-frame">
          <img src="${responder.portraitPath}" alt="${responder.name}">
        </div>
        <div>
          <h3 class="cd-modal-title">${modal.headline}</h3>
          <p class="cd-modal-body">${modal.replyText}</p>
        </div>
      </div>
      <div class="cd-insight-box">
        <strong>${modal.insightLabel}</strong>
        ${modal.insightText}
      </div>
      <div class="cd-modal-actions" id="cd-modal-actions"></div>
    `;

    const actions = box.querySelector('#cd-modal-actions') as HTMLElement;
    if (modal.kind === 'mismatch') {
      const reviseBtn = document.createElement('button');
      reviseBtn.className = 'cd-btn cd-btn-primary';
      reviseBtn.id = 'revise-btn';
      reviseBtn.textContent = 'Revise Memo';
      reviseBtn.onclick = () => this.reviseAfterMismatch();
      actions.appendChild(reviseBtn);
    } else {
      const chapter = this.getCurrentChapter()!;
      const isLastMemo = this.activeMemoIndex + 1 >= chapter.memos.length;
      const nextBtn = document.createElement('button');
      nextBtn.className = 'cd-btn cd-btn-teal';
      nextBtn.id = 'next-memo-btn';
      nextBtn.textContent = isLastMemo ? 'Commission Upgrade' : 'Next Memo';
      nextBtn.onclick = () => this.advanceAfterSuccess();
      actions.appendChild(nextBtn);
    }

    backdrop.appendChild(box);
    return backdrop;
  }

  private buildChapterCompleteModal(ch: ChapterData, isFinalVictory: boolean): HTMLElement {
    const backdrop = document.createElement('div');
    backdrop.className = 'cd-modal-backdrop';

    const lead = CHARACTERS[ch.leadCharacterId];
    const partner = CHARACTERS[ch.partnerCharacterId];
    const box = document.createElement('div');
    box.className = 'cd-modal';

    box.innerHTML = `
      <div class="cd-modal-banner upgrade">
        <span>${isFinalVictory ? '★ NEW VERIDIA CAMPAIGN COMPLETE' : `★ CHAPTER ${ch.number} COMPLETE`}</span>
        <span>${ch.upgrade.departmentTag}</span>
      </div>
      <div class="cd-modal-reply">
        <div style="display:flex;gap:8px;flex-shrink:0;">
          <div class="cd-mini-portrait"><img src="${lead.portraitPath}" alt="${lead.name}"></div>
          <div class="cd-mini-portrait"><img src="${partner.portraitPath}" alt="${partner.name}"></div>
        </div>
        <div>
          <h3 class="cd-modal-title">Unlocked: ${ch.upgrade.name}</h3>
          <p class="cd-modal-body">${ch.upgrade.description}</p>
        </div>
      </div>
      <div class="cd-insight-box">
        <strong>Fellowship Record</strong>
        Civic Trust: <b>${this.save.civicTrust}</b> · Civic Upgrades Online: <b>${this.save.unlockedUpgradeIds.length}/${CHAPTERS.length}</b> · Tier-2 Words Mastered: <b>${this.save.masteredWordIds.length}</b>
      </div>
      <div class="cd-modal-actions" id="cd-complete-actions"></div>
    `;

    const actions = box.querySelector('#cd-complete-actions') as HTMLElement;

    const overviewBtn = document.createElement('button');
    overviewBtn.className = 'cd-btn cd-btn-paper';
    overviewBtn.textContent = 'City Overview';
    overviewBtn.onclick = () => {
      civicAudio.playSfx('paper_rustle');
      this.screen = 'overview';
      this.backdrop.setMode(this.screen, this.save.unlockedUpgradeIds);
      this.render();
    };
    actions.appendChild(overviewBtn);

    if (!isFinalVictory && this.activeChapterIndex + 1 < CHAPTERS.length) {
      const nextChBtn = document.createElement('button');
      nextChBtn.className = 'cd-btn cd-btn-primary';
      nextChBtn.textContent = `Start Chapter ${this.activeChapterIndex + 2}`;
      nextChBtn.onclick = () => this.openChapter(this.activeChapterIndex + 1);
      actions.appendChild(nextChBtn);
    } else {
      const replayBtn = document.createElement('button');
      replayBtn.className = 'cd-btn cd-btn-primary';
      replayBtn.textContent = 'Replay From Ch. 1';
      replayBtn.onclick = () => this.openChapter(0);
      actions.appendChild(replayBtn);
    }

    backdrop.appendChild(box);
    return backdrop;
  }
}

const rootEl = document.getElementById('app-root');
const canvasEl = document.getElementById('bg-canvas') as HTMLCanvasElement | null;

if (rootEl && canvasEl) {
  const app = new CivicDispatchApp(rootEl, canvasEl);
  void app.boot();
}
