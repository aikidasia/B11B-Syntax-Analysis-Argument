import { CHAPTERS, MOTIFS, MOTIF_ORDER } from './storyData';
import type { MotifId } from './types';

export interface UICallbacks {
  onStart: () => void;
  onHint: () => void;
  onToggleMute: () => void;
  onSelectThemeChoice: (motifId: MotifId, choiceId: string) => boolean;
  onQuoteContinue: () => void;
  onPlayAgain: () => void;
}

export class UIController {
  private callbacks: UICallbacks;

  private hudBar: HTMLElement;
  private hudProgressText: HTMLElement;
  private hudMotifChips: HTMLElement;
  private btnHint: HTMLButtonElement;
  private btnMute: HTMLButtonElement;
  private muteIcon: HTMLElement;

  private chapterQuadrants: HTMLElement;
  private chapterDrawer: HTMLElement;
  private drawerTabs: HTMLElement;
  private drawerBody: HTMLElement;

  private feedbackBanner: HTMLElement;
  private feedbackBadge: HTMLElement;
  private feedbackText: HTMLElement;
  private feedbackTimer: number | null = null;

  private titleOverlay: HTMLElement;
  private titleInstructions: HTMLElement;
  private btnStart: HTMLButtonElement;

  private themeModal: HTMLElement;
  private themeMotifIcon: HTMLImageElement;
  private themeModalTitle: HTMLElement;
  private themeEvolutionStrip: HTMLElement;
  private themeChoices: HTMLElement;
  private themeHintMsg: HTMLElement;

  private quoteModal: HTMLElement;
  private quoteMotifIcon: HTMLImageElement;
  private quoteModalTitle: HTMLElement;
  private quoteThemeBadge: HTMLElement;
  private quoteEpigraph: HTMLElement;
  private quoteInsight: HTMLElement;
  private btnQuoteContinue: HTMLButtonElement;

  private victoryModal: HTMLElement;
  private victorySummary: HTMLElement;
  private btnPlayAgain: HTMLButtonElement;

  private activeChapter = 0;
  private unlockedNotes: Record<number, Set<MotifId>> = {
    0: new Set(),
    1: new Set(),
    2: new Set(),
    3: new Set(),
  };
  private isPlayingVisible = false;
  private resizeListener: () => void;

  constructor(callbacks: UICallbacks) {
    this.callbacks = callbacks;

    this.hudBar = document.getElementById('hud-bar')!;
    this.hudProgressText = document.getElementById('hud-progress-text')!;
    this.hudMotifChips = document.getElementById('hud-motif-chips')!;
    this.btnHint = document.getElementById('btn-hint') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.muteIcon = document.getElementById('mute-icon')!;

    this.chapterQuadrants = document.getElementById('chapter-quadrants')!;
    this.chapterDrawer = document.getElementById('chapter-drawer')!;
    this.drawerTabs = document.getElementById('drawer-tabs')!;
    this.drawerBody = document.getElementById('drawer-body')!;

    this.feedbackBanner = document.getElementById('feedback-banner')!;
    this.feedbackBadge = document.getElementById('feedback-badge')!;
    this.feedbackText = document.getElementById('feedback-text')!;

    this.titleOverlay = document.getElementById('title-overlay')!;
    this.titleInstructions = document.getElementById('title-instructions')!;
    this.btnStart = document.getElementById('btn-start') as HTMLButtonElement;

    this.themeModal = document.getElementById('theme-modal')!;
    this.themeMotifIcon = document.getElementById('theme-motif-icon') as HTMLImageElement;
    this.themeModalTitle = document.getElementById('theme-modal-title')!;
    this.themeEvolutionStrip = document.getElementById('theme-evolution-strip')!;
    this.themeChoices = document.getElementById('theme-choices')!;
    this.themeHintMsg = document.getElementById('theme-hint-msg')!;

    this.quoteModal = document.getElementById('quote-modal')!;
    this.quoteMotifIcon = document.getElementById('quote-motif-icon') as HTMLImageElement;
    this.quoteModalTitle = document.getElementById('quote-modal-title')!;
    this.quoteThemeBadge = document.getElementById('quote-theme-badge')!;
    this.quoteEpigraph = document.getElementById('quote-epigraph')!;
    this.quoteInsight = document.getElementById('quote-insight')!;
    this.btnQuoteContinue = document.getElementById('btn-quote-continue') as HTMLButtonElement;

    this.victoryModal = document.getElementById('victory-modal')!;
    this.victorySummary = document.getElementById('victory-summary')!;
    this.btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;

    // Device-aware control instructions
    const isCoarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
    if (isCoarse) {
      this.titleInstructions.textContent = 'Tap or drag between matching motif stars across chapters I–IV.';
    }

    this.bindEvents();
    this.buildChapterPanels();

    this.resizeListener = () => this.syncResponsiveChapterPanels();
    window.addEventListener('resize', this.resizeListener);
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => this.callbacks.onStart());
    this.btnHint.addEventListener('click', () => this.callbacks.onHint());
    this.btnMute.addEventListener('click', () => this.callbacks.onToggleMute());
    this.btnQuoteContinue.addEventListener('click', () => this.callbacks.onQuoteContinue());
    this.btnPlayAgain.addEventListener('click', () => this.callbacks.onPlayAgain());
  }

  public setReadyToStart(): void {
    this.btnStart.disabled = false;
  }

  public showTitle(): void {
    this.isPlayingVisible = false;
    this.titleOverlay.classList.remove('hidden');
    this.hudBar.classList.add('hidden');
    this.chapterQuadrants.classList.add('hidden');
    this.chapterDrawer.classList.add('hidden');
    this.themeModal.classList.add('hidden');
    this.quoteModal.classList.add('hidden');
    this.victoryModal.classList.add('hidden');
    this.hideFeedback();
  }

  public showGameplay(): void {
    this.isPlayingVisible = true;
    this.titleOverlay.classList.add('hidden');
    this.themeModal.classList.add('hidden');
    this.quoteModal.classList.add('hidden');
    this.victoryModal.classList.add('hidden');
    this.hudBar.classList.remove('hidden');
    this.syncResponsiveChapterPanels();
  }

  public resetNotes(): void {
    for (let i = 0; i < 4; i++) {
      this.unlockedNotes[i].clear();
    }
    this.activeChapter = 0;
    this.refreshChapterNotes();
    this.setActiveChapter(0);
    this.hideFeedback();
  }

  public unlockChapterNote(chapterIndex: number, motifId: MotifId): void {
    this.unlockedNotes[chapterIndex]?.add(motifId);
    this.refreshChapterNotes();
  }

  public setActiveChapter(chapterIndex: number): void {
    this.activeChapter = chapterIndex;
    const cards = this.chapterQuadrants.querySelectorAll<HTMLElement>('.chapter-card');
    cards.forEach((card, idx) => {
      card.classList.toggle('active', idx === chapterIndex);
    });
    this.renderDrawerContent();
  }

  public updateProgress(
    mappedMotifs: Set<MotifId>,
    linksPerMotif: Record<MotifId, number>
  ): void {
    this.hudProgressText.textContent = `${mappedMotifs.size} / ${MOTIF_ORDER.length} Constellations Mapped`;

    this.hudMotifChips.innerHTML = '';
    for (const id of MOTIF_ORDER) {
      const m = MOTIFS[id];
      const mapped = mappedMotifs.has(id);
      const count = Math.min(3, linksPerMotif[id] ?? 0);
      const chip = document.createElement('div');
      chip.className = `motif-chip${mapped ? ' mapped' : ''}`;
      chip.style.setProperty('--chip-color', m.colorHex);
      chip.innerHTML = `<img src="${m.spritePath}" alt="" /><span>${m.name.split(' ')[1]} ${mapped ? '✓' : `${count}/3`}</span>`;
      this.hudMotifChips.appendChild(chip);
    }
  }

  public setMuted(muted: boolean): void {
    this.muteIcon.textContent = muted ? '🔇' : '🔊';
    this.btnMute.setAttribute('aria-pressed', String(muted));
  }

  public showFeedback(badge: string, text: string, variant: 'info' | 'success' | 'warning' = 'info', durationMs = 4600): void {
    this.feedbackBadge.textContent = badge;
    this.feedbackText.textContent = text;
    this.feedbackBanner.classList.remove('hidden', 'warning', 'success');
    if (variant === 'warning') this.feedbackBanner.classList.add('warning');
    if (variant === 'success') this.feedbackBanner.classList.add('success');

    if (this.feedbackTimer !== null) {
      window.clearTimeout(this.feedbackTimer);
    }
    this.feedbackTimer = window.setTimeout(() => {
      this.hideFeedback();
    }, durationMs);
  }

  public hideFeedback(): void {
    this.feedbackBanner.classList.add('hidden');
    if (this.feedbackTimer !== null) {
      window.clearTimeout(this.feedbackTimer);
      this.feedbackTimer = null;
    }
  }

  public showThemeModal(motifId: MotifId): void {
    const motif = MOTIFS[motifId];
    this.themeMotifIcon.src = motif.spritePath;
    this.themeMotifIcon.alt = motif.name;
    this.themeModalTitle.textContent = `${motif.name} Constellation`;
    this.themeHintMsg.classList.add('hidden');
    this.themeHintMsg.textContent = '';

    // Show how the emotional context evolved across all 4 chapters
    this.themeEvolutionStrip.innerHTML = '';
    for (const ch of CHAPTERS) {
      const step = document.createElement('div');
      step.className = 'evo-step';
      step.innerHTML = `<strong>CH. ${ch.numeral} · ${ch.title.toUpperCase()}</strong>${ch.emotionalContext[motifId]}`;
      this.themeEvolutionStrip.appendChild(step);
    }

    // 3 Thematic Meaning Cards
    this.themeChoices.innerHTML = '';
    for (const choice of motif.choices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-choice-btn';
      btn.dataset.choiceId = choice.id;
      btn.innerHTML = `<span class="choice-title">${choice.title}</span><span class="choice-desc">${choice.description}</span>`;
      btn.addEventListener('click', () => {
        const correct = this.callbacks.onSelectThemeChoice(motifId, choice.id);
        if (!correct) {
          btn.classList.add('wrong');
          this.themeHintMsg.textContent = choice.hint;
          this.themeHintMsg.classList.remove('hidden');
        }
      });
      this.themeChoices.appendChild(btn);
    }

    this.themeModal.classList.remove('hidden');
  }

  public showQuoteModal(motifId: MotifId, allMapped: boolean): void {
    const motif = MOTIFS[motifId];
    this.themeModal.classList.add('hidden');
    this.quoteMotifIcon.src = motif.spritePath;
    this.quoteMotifIcon.alt = motif.name;
    this.quoteModalTitle.textContent = motif.name;
    this.quoteThemeBadge.textContent = motif.themeLabel;
    this.quoteEpigraph.textContent = motif.epigraph;
    this.quoteInsight.textContent = motif.insight;
    this.btnQuoteContinue.textContent = allMapped ? 'View Completed Atlas' : 'Return to Star-Chart';
    this.quoteModal.classList.remove('hidden');
  }

  public hideQuoteModal(): void {
    this.quoteModal.classList.add('hidden');
  }

  public showVictoryModal(): void {
    this.themeModal.classList.add('hidden');
    this.quoteModal.classList.add('hidden');
    this.hideFeedback();

    this.victorySummary.innerHTML = '';
    for (const id of MOTIF_ORDER) {
      const m = MOTIFS[id];
      const item = document.createElement('div');
      item.className = 'victory-item';
      item.innerHTML = `
        <img src="${m.spritePath}" alt="${m.name}" />
        <div>
          <div class="victory-item-title">${m.name}</div>
          <div class="victory-item-theme">${m.arcSummary}</div>
          <div class="victory-item-quote">${m.epigraph}</div>
        </div>
      `;
      this.victorySummary.appendChild(item);
    }

    this.victoryModal.classList.remove('hidden');
  }

  private buildChapterPanels(): void {
    // Desktop 4-quadrant cards
    this.chapterQuadrants.innerHTML = '';
    for (const ch of CHAPTERS) {
      const card = document.createElement('article');
      card.className = `chapter-card quad-${ch.index}${ch.index === 0 ? ' active' : ''}`;
      card.innerHTML = `
        <div class="chapter-card-header">
          <span class="chapter-numeral">Chapter ${ch.numeral}</span>
          <span class="chapter-title">${ch.title}</span>
        </div>
        <p class="chapter-excerpt">${ch.excerptHtml}</p>
        <div class="chapter-notes" data-chapter-notes="${ch.index}"></div>
      `;
      card.addEventListener('click', () => this.setActiveChapter(ch.index));
      this.chapterQuadrants.appendChild(card);
    }

    // Compact / mobile drawer tabs
    this.drawerTabs.innerHTML = '';
    for (const ch of CHAPTERS) {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.role = 'tab';
      tab.className = `drawer-tab${ch.index === 0 ? ' active' : ''}`;
      tab.textContent = `Ch. ${ch.numeral}`;
      tab.addEventListener('click', () => this.setActiveChapter(ch.index));
      this.drawerTabs.appendChild(tab);
    }

    this.renderDrawerContent();
  }

  private renderDrawerContent(): void {
    const ch = CHAPTERS[this.activeChapter] ?? CHAPTERS[0];
    const tabs = this.drawerTabs.querySelectorAll<HTMLButtonElement>('.drawer-tab');
    tabs.forEach((t, idx) => {
      t.classList.toggle('active', idx === ch.index);
      t.setAttribute('aria-selected', String(idx === ch.index));
    });

    const notesHtml = Array.from(this.unlockedNotes[ch.index] ?? [])
      .map((mId) => `<span class="note-pill ${mId}">${ch.emotionalContext[mId]}</span>`)
      .join('');

    this.drawerBody.innerHTML = `
      <h3 class="drawer-chapter-title">Chapter ${ch.numeral}: ${ch.title}</h3>
      <p class="drawer-excerpt">${ch.excerptHtml}</p>
      <div class="chapter-notes">${notesHtml}</div>
    `;
  }

  private refreshChapterNotes(): void {
    for (const ch of CHAPTERS) {
      const container = this.chapterQuadrants.querySelector<HTMLElement>(`[data-chapter-notes="${ch.index}"]`);
      if (!container) continue;
      container.innerHTML = '';
      for (const mId of this.unlockedNotes[ch.index] ?? []) {
        const pill = document.createElement('span');
        pill.className = `note-pill ${mId}`;
        pill.textContent = ch.emotionalContext[mId].split('—')[0].trim();
        container.appendChild(pill);
      }
    }
    this.renderDrawerContent();
  }

  private syncResponsiveChapterPanels(): void {
    if (!this.isPlayingVisible) {
      this.chapterQuadrants.classList.add('hidden');
      this.chapterDrawer.classList.add('hidden');
      return;
    }

    const isCompact = window.innerWidth < 960 || window.innerHeight < 540;
    this.chapterQuadrants.classList.toggle('hidden', isCompact);
    this.chapterDrawer.classList.toggle('hidden', !isCompact);
  }

  public dispose(): void {
    window.removeEventListener('resize', this.resizeListener);
  }
}
