import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { BRIEFINGS } from './data/cases';
import { StudioAudio } from './audio';
import { DeskRenderer } from './canvas/deskRenderer';
import {
  DISCIPLINES,
  DISCIPLINE_ORDER,
  type DefinitionOption,
  type DisciplineId,
  type GameStateSnapshot,
  type LexiconCase,
  type SavedProgress,
  type SolvedRecord,
} from './types';

const DEFAULT_SAVE: SavedProgress = {
  schemaVersion: 1,
  highScore: 0,
  bestStreak: 0,
  totalEvidenceLinks: 0,
  completedBriefings: [],
};

function shuffleOptions(options: DefinitionOption[], seed: number): DefinitionOption[] {
  const arr = [...options];
  let s = seed >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

class LexiconEvidenceDesk {
  private renderer: DeskRenderer;
  private audio: StudioAudio;

  // DOM refs
  private uiLayer = document.getElementById('ui-layer') as HTMLElement;
  private titleOverlay = document.getElementById('title-overlay') as HTMLElement;
  private summaryOverlay = document.getElementById('summary-overlay') as HTMLElement;
  private briefingSelector = document.getElementById('briefing-selector') as HTMLElement;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnLamp = document.getElementById('btn-lamp') as HTMLButtonElement;
  private btnLens = document.getElementById('btn-lens') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private muteLabel = document.getElementById('mute-label') as HTMLElement;

  private hudScore = document.getElementById('hud-score') as HTMLElement;
  private hudStreak = document.getElementById('hud-streak') as HTMLElement;
  private hudProgress = document.getElementById('hud-progress') as HTMLElement;
  private hudLinks = document.getElementById('hud-links') as HTMLElement;

  private dossierCard = document.getElementById('dossier-card') as HTMLElement;
  private caseCodeEl = document.getElementById('case-code') as HTMLElement;
  private subdomainBadge = document.getElementById('subdomain-badge') as HTMLElement;
  private sourceCitation = document.getElementById('source-citation') as HTMLElement;
  private targetWordEl = document.getElementById('target-word') as HTMLElement;
  private excerptBox = document.getElementById('excerpt-box') as HTMLElement;
  private clueReadout = document.getElementById('clue-readout') as HTMLElement;
  private wordMatrixStrip = document.getElementById('word-matrix-strip') as HTMLElement;
  private pinDropZone = document.getElementById('pin-drop-zone') as HTMLElement;
  private pinAnchor = document.getElementById('pin-anchor') as HTMLElement;
  private pinStatusText = document.getElementById('pin-status-text') as HTMLElement;
  private btnNextCase = document.getElementById('btn-next-case') as HTMLButtonElement;
  private footnoteStrip = document.getElementById('footnote-strip') as HTMLElement;
  private footnoteText = document.getElementById('footnote-text') as HTMLElement;
  private cardsGrid = document.getElementById('cards-grid') as HTMLElement;
  private speedBarFill = document.getElementById('speed-bar-fill') as HTMLElement;
  private evidenceBanner = document.getElementById('evidence-banner') as HTMLElement;

  private summaryTitle = document.getElementById('summary-title') as HTMLElement;
  private summarySubtitle = document.getElementById('summary-subtitle') as HTMLElement;
  private sumScore = document.getElementById('sum-score') as HTMLElement;
  private sumAccuracy = document.getElementById('sum-accuracy') as HTMLElement;
  private sumStreak = document.getElementById('sum-streak') as HTMLElement;
  private sumLinks = document.getElementById('sum-links') as HTMLElement;
  private btnNextBriefing = document.getElementById('btn-next-briefing') as HTMLButtonElement;
  private btnReplay = document.getElementById('btn-replay') as HTMLButtonElement;

  // Game state
  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private selectedBriefingIdx = 0;
  private caseIndex = 0;
  private currentOptions: DefinitionOption[] = [];
  private eliminatedIds = new Set<string>();
  private solvedRecords: SolvedRecord[] = [];
  private wordDisciplineMap = new Map<string, DisciplineId[]>();
  private disciplineCounts: Record<DisciplineId, number> = {
    law: 0,
    science: 0,
    arts: 0,
    economics: 0,
  };

  private score = 0;
  private streak = 0;
  private bestStreak = 0;
  private evidenceLinks = 0;
  private firstTryCorrect = 0;
  private hadMistakeOnCase = false;
  private caseSolved = false;
  private caseElapsed = 0;
  private lampOn = true;
  private lensOn = false;
  private footnoteRevealed = false;
  private paused = false;
  private bannerTimer = 0;
  private draggingOptionIdx: number | null = null;
  private pointerPos = { x: 640, y: 360 };
  private saveData: SavedProgress = structuredClone(DEFAULT_SAVE);
  private rafId = 0;
  private lastTs = 0;

  constructor() {
    const bgCanvas = document.getElementById('desk-bg-canvas') as HTMLCanvasElement;
    const fxCanvas = document.getElementById('desk-fx-canvas') as HTMLCanvasElement;
    this.renderer = new DeskRenderer(bgCanvas, fxCanvas);
    this.audio = new StudioAudio();

    this.buildBriefingSelector();
    this.bindEvents();
    this.registerWindowHandle();
    this.hydrateSave();
    this.audio.preload();

    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  private async hydrateSave(): Promise<void> {
    try {
      const raw = await loadState<Partial<SavedProgress>>('lexicon_progress', DEFAULT_SAVE);
      if (raw && typeof raw === 'object') {
        this.saveData = {
          schemaVersion: 1,
          highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
          bestStreak: Number.isFinite(raw.bestStreak) ? Number(raw.bestStreak) : 0,
          totalEvidenceLinks: Number.isFinite(raw.totalEvidenceLinks) ? Number(raw.totalEvidenceLinks) : 0,
          completedBriefings: Array.isArray(raw.completedBriefings) ? raw.completedBriefings : [],
        };
      }
      registerAutoSave(() => ({ lexicon_progress: this.saveData }), { intervalMs: 15000 });
    } catch {
      // Fallback to default save
    }
  }

  private persistProgress(): void {
    this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
    this.saveData.bestStreak = Math.max(this.saveData.bestStreak, this.bestStreak);
    saveState('lexicon_progress', this.saveData).catch(() => {});
  }

  private buildBriefingSelector(): void {
    this.briefingSelector.innerHTML = '';
    BRIEFINGS.forEach((b, idx) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `briefing-chip${idx === this.selectedBriefingIdx ? ' selected' : ''}`;
      chip.innerHTML = `
        <div class="briefing-chip-title">${b.title.split(':')[0]}</div>
        <div class="briefing-chip-words">${b.targetWords.join(', ')}</div>
      `;
      chip.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.audio.play('clue_hover');
        this.selectedBriefingIdx = idx;
        this.updateBriefingSelectorUI();
      });
      this.briefingSelector.appendChild(chip);
    });
  }

  private updateBriefingSelectorUI(): void {
    const chips = this.briefingSelector.querySelectorAll('.briefing-chip');
    chips.forEach((el, idx) => {
      el.classList.toggle('selected', idx === this.selectedBriefingIdx);
    });
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      this.renderer.resize();
      if (this.screen === 'playing') {
        this.rebuildThreadsFromSolved();
      }
    });

    this.btnStart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('pin_snap');
      this.startBriefing(this.selectedBriefingIdx);
    });

    this.btnLamp.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.toggleLamp();
    });

    this.btnLens.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.toggleLens();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.muteLabel.textContent = muted ? 'Muted' : 'Audio On';
      this.btnMute.classList.toggle('active', !muted);
    });

    this.btnNextCase.addEventListener('click', () => {
      this.audio.play('clue_hover');
      this.nextCase();
    });

    this.btnNextBriefing.addEventListener('click', () => {
      this.audio.play('pin_snap');
      const nextIdx = (this.selectedBriefingIdx + 1) % BRIEFINGS.length;
      this.selectedBriefingIdx = nextIdx;
      this.updateBriefingSelectorUI();
      this.startBriefing(nextIdx);
    });

    this.btnReplay.addEventListener('click', () => {
      this.audio.play('pin_snap');
      this.startBriefing(this.selectedBriefingIdx);
    });

    // Clicking or hovering footnote with lens reveals it
    const inspectFootnote = () => {
      if (this.screen !== 'playing') return;
      this.audio.unlockAndStartBgm();
      if (!this.lensOn) {
        this.lensOn = true;
        this.renderer.lensOn = true;
        this.btnLens.classList.add('active');
      }
      const rect = this.footnoteStrip.getBoundingClientRect();
      this.renderer.lensTarget = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
      if (!this.footnoteRevealed) {
        this.footnoteRevealed = true;
        this.footnoteStrip.classList.add('revealed');
        this.audio.play('lens_focus');
      }
    };

    this.footnoteStrip.addEventListener('click', inspectFootnote);
    this.footnoteStrip.addEventListener('pointerenter', () => {
      if (this.lensOn && !this.footnoteRevealed) {
        this.footnoteRevealed = true;
        this.footnoteStrip.classList.add('revealed');
        this.audio.play('lens_focus');
      }
    });

    // Drag-and-drop onto dossier pin zone
    this.pinDropZone.addEventListener('dragover', (e) => {
      if (this.caseSolved) return;
      e.preventDefault();
      this.pinDropZone.classList.add('drag-over');
    });
    this.pinDropZone.addEventListener('dragleave', () => {
      this.pinDropZone.classList.remove('drag-over');
    });
    this.pinDropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      this.pinDropZone.classList.remove('drag-over');
      if (this.caseSolved) return;
      if (this.draggingOptionIdx !== null) {
        this.pinOption(this.draggingOptionIdx);
        this.draggingOptionIdx = null;
      }
    });

    // Pointer tracking for Desk Lamp gentle aim & Magnifying Glass lens
    window.addEventListener('pointermove', (e) => {
      this.pointerPos.x = e.clientX;
      this.pointerPos.y = e.clientY;
      if (this.screen === 'playing') {
        if (this.lampOn) {
          // Subtle warm follow biased toward the dossier
          const dRect = this.dossierCard.getBoundingClientRect();
          const dcx = dRect.left + dRect.width * 0.5;
          const dcy = dRect.top + dRect.height * 0.5;
          this.renderer.lampTarget = {
            x: dcx * 0.65 + e.clientX * 0.35,
            y: dcy * 0.65 + e.clientY * 0.35,
          };
        }
        if (this.lensOn) {
          this.renderer.lensTarget = { x: e.clientX, y: e.clientY };
        }
      }
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.startBriefing(this.selectedBriefingIdx);
        return;
      }
      if (this.screen !== 'playing') return;

      const k = e.key.toLowerCase();
      if (k === 'l') {
        this.toggleLamp();
      } else if (k === 'm') {
        this.toggleLens();
      } else if (k === 'u') {
        const muted = this.audio.toggleMute();
        this.muteLabel.textContent = muted ? 'Muted' : 'Audio On';
      } else if ((k === 'enter' || k === ' ') && this.caseSolved) {
        e.preventDefault();
        this.nextCase();
      } else if (['1', '2', '3', '4'].includes(k) && !this.caseSolved) {
        this.pinOption(Number(k) - 1);
      }
    });
  }

  public startBriefing(index = this.selectedBriefingIdx): void {
    this.selectedBriefingIdx = Math.max(0, Math.min(BRIEFINGS.length - 1, index));
    this.screen = 'playing';
    this.caseIndex = 0;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.evidenceLinks = 0;
    this.firstTryCorrect = 0;
    this.solvedRecords = [];
    this.wordDisciplineMap.clear();
    this.disciplineCounts = { law: 0, science: 0, arts: 0, economics: 0 };
    this.renderer.clearThreads();
    this.renderer.isTitleScreen = false;

    this.titleOverlay.classList.add('hidden');
    this.summaryOverlay.classList.add('hidden');
    this.uiLayer.classList.remove('hidden-play');

    this.loadCase(0);
    this.updateHud();
    this.updateDisciplineTabs();
  }

  private getCurrentBriefing() {
    return BRIEFINGS[this.selectedBriefingIdx];
  }

  private getCurrentCase(): LexiconCase {
    const b = this.getCurrentBriefing();
    return b.cases[Math.min(this.caseIndex, b.cases.length - 1)];
  }

  private getMultiplier(): number {
    if (this.streak >= 8) return 5;
    if (this.streak >= 6) return 4;
    if (this.streak >= 4) return 3;
    if (this.streak >= 2) return 2;
    return 1;
  }

  private loadCase(index: number): void {
    this.caseIndex = index;
    const item = this.getCurrentCase();
    const meta = DISCIPLINES[item.discipline];

    this.eliminatedIds.clear();
    this.hadMistakeOnCase = false;
    this.caseSolved = false;
    this.caseElapsed = 0;
    this.footnoteRevealed = false;
    this.footnoteStrip.classList.remove('revealed');
    this.btnNextCase.style.display = 'none';

    this.caseCodeEl.textContent = item.caseCode;
    this.subdomainBadge.textContent = `${meta.label} · ${item.subDiscipline}`;
    this.subdomainBadge.style.color = meta.color;
    this.subdomainBadge.style.backgroundColor = 'rgba(15, 23, 42, 0.88)';
    this.sourceCitation.textContent = item.sourceTitle;
    this.targetWordEl.textContent = item.displayWord;
    this.dossierCard.style.setProperty('--active-disc-color', meta.color);

    // Render excerpt with {{target}} and [[clue]] tokens
    this.excerptBox.innerHTML = this.formatExcerptHtml(item);
    this.excerptBox.querySelectorAll<HTMLElement>('.clue-token').forEach((el) => {
      const phrase = el.dataset.phrase || '';
      const showNote = () => {
        el.classList.add('inspected');
        const note = item.clueNotes[phrase] || item.lampHint;
        this.clueReadout.textContent = `Syntax Clue "${phrase}": ${note}`;
        this.audio.play('clue_hover', { volume: 0.35 });
      };
      el.addEventListener('pointerenter', showNote);
      el.addEventListener('click', showNote);
    });

    this.clueReadout.textContent = this.lampOn
      ? `Desk Lamp Spotlight: ${item.lampHint}`
      : 'Turn on the Desk Lamp (L) or tap underlined phrases to inspect clue syntax.';

    this.footnoteText.textContent = item.footnote;
    this.pinDropZone.className = 'pin-drop-zone';
    this.pinStatusText.textContent = 'Click or drag the exact technical definition card here to pin it.';

    // Shuffle options deterministically per case so traps aren't always in slot 1
    this.currentOptions = shuffleOptions(item.options, (this.selectedBriefingIdx + 1) * 97 + index * 31 + 17);
    this.renderCards();

    // Highlight active discipline tab subtly
    this.updateDisciplineTabs(item.discipline);

    // Focus lamp on dossier center
    requestAnimationFrame(() => {
      const rect = this.dossierCard.getBoundingClientRect();
      this.renderer.lampTarget = {
        x: rect.left + rect.width * 0.5,
        y: rect.top + rect.height * 0.45,
      };
    });
  }

  private formatExcerptHtml(item: LexiconCase): string {
    const escaped = item.excerpt
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return escaped
      .replace(/\{\{([^}]+)\}\}/g, '<span class="target-token">$1</span>')
      .replace(/\[\[([^\]]+)\]\]/g, '<span class="clue-token" data-phrase="$1">$1</span>');
  }

  private renderCards(): void {
    this.cardsGrid.innerHTML = '';
    this.currentOptions.forEach((opt, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'def-card';
      card.draggable = true;
      card.dataset.optionIndex = String(idx);

      const isEliminated = this.eliminatedIds.has(opt.id);
      if (isEliminated) {
        card.classList.add('wrong-eliminated');
        card.disabled = true;
      }

      const trapLabel =
        isEliminated
          ? opt.trapType === 'everyday'
            ? '<span class="trap-stamp">EVERYDAY TRAP</span>'
            : '<span class="trap-stamp">WRONG DOMAIN</span>'
          : `<span class="def-key-badge">[${idx + 1}]</span>`;

      card.innerHTML = `
        <div class="def-card-top">
          <span class="def-card-title">${opt.label}</span>
          ${trapLabel}
        </div>
        <div class="def-card-body">${opt.definition}</div>
      `;

      card.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.pinOption(idx);
      });

      card.addEventListener('dragstart', () => {
        this.draggingOptionIdx = idx;
      });

      card.addEventListener('dragend', () => {
        this.draggingOptionIdx = null;
        this.pinDropZone.classList.remove('drag-over');
      });

      this.cardsGrid.appendChild(card);
    });
  }

  public pinOption(optionIndex: number): void {
    if (this.screen !== 'playing' || this.caseSolved) return;
    const opt = this.currentOptions[optionIndex];
    if (!opt || this.eliminatedIds.has(opt.id)) return;

    const item = this.getCurrentCase();
    const meta = DISCIPLINES[item.discipline];

    if (opt.isCorrect) {
      this.caseSolved = true;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      if (!this.hadMistakeOnCase) {
        this.firstTryCorrect += 1;
      }

      const mult = this.getMultiplier();
      const speedRatio = Math.max(0, 1 - this.caseElapsed / 22);
      const speedBonus = Math.round(speedRatio * 50);
      let pointsEarned = (150 + speedBonus) * mult;

      // Track discipline counts & Evidence Links across disciplines
      this.disciplineCounts[item.discipline] += 1;
      const prevDisciplines = this.wordDisciplineMap.get(item.word) || [];
      let triggeredEvidenceLink = false;
      let linkedFromDiscipline: DisciplineId | null = null;

      if (prevDisciplines.length > 0 && !prevDisciplines.includes(item.discipline)) {
        triggeredEvidenceLink = true;
        linkedFromDiscipline = prevDisciplines[0];
        this.evidenceLinks += 1;
        this.saveData.totalEvidenceLinks += 1;
        pointsEarned += 250 * mult;
      }
      prevDisciplines.push(item.discipline);
      this.wordDisciplineMap.set(item.word, prevDisciplines);

      this.score += pointsEarned;
      this.solvedRecords.push({
        caseId: item.id,
        word: item.word,
        discipline: item.discipline,
        subDiscipline: item.subDiscipline,
        firstTry: !this.hadMistakeOnCase,
        pointsEarned,
      });

      // Visual & audio celebration
      this.audio.play('pin_snap');
      this.audio.play('thread_connect', { rate: 0.95 + Math.min(this.streak * 0.05, 0.35) });

      // Snap glowing Neon Thread from dossier pin anchor to Discipline Tab
      const fromPt = this.getElementCenter(this.pinAnchor);
      const toPt = this.getDisciplineTabCenter(item.discipline);
      this.renderer.addThread({
        id: `case-${item.id}`,
        fromX: fromPt.x,
        fromY: fromPt.y,
        toX: toPt.x,
        toY: toPt.y,
        color: meta.color,
        glow: meta.glow,
        isEvidenceLink: false,
      });

      if (triggeredEvidenceLink && linkedFromDiscipline) {
        const tabA = this.getDisciplineTabCenter(linkedFromDiscipline);
        const tabB = toPt;
        this.renderer.addThread({
          id: `link-${item.word}`,
          fromX: tabA.x,
          fromY: tabA.y,
          toX: tabB.x,
          toY: tabB.y,
          color: '#fde047',
          glow: 'rgba(253, 224, 71, 0.85)',
          isEvidenceLink: true,
          label: item.word,
        });
        this.audio.play('evidence_link');
        const cleanInsight = item.linkInsight.replace(/^EVIDENCE LINK:\s*/i, '');
        this.showEvidenceBanner(`EVIDENCE LINK +${250 * mult}! ${cleanInsight}`);
      }

      // Highlight pinned card
      const cardEls = this.cardsGrid.querySelectorAll<HTMLButtonElement>('.def-card');
      cardEls.forEach((c, idx) => {
        c.disabled = true;
        if (idx === optionIndex) c.classList.add('correct-pinned');
      });

      this.pinDropZone.className = 'pin-drop-zone solved-ok';
      this.pinStatusText.textContent = `+${pointsEarned} pts (${mult}x) — ${opt.feedback}`;
      this.btnNextCase.style.display = 'inline-block';
      this.btnNextCase.textContent =
        this.caseIndex + 1 >= this.getCurrentBriefing().cases.length ? 'Finish Briefing →' : 'Next Case →';

      this.updateHud();
      this.updateDisciplineTabs(item.discipline);
      this.persistProgress();
    } else {
      // Mistake: reset streak, eliminate card, explain trap clearly
      this.hadMistakeOnCase = true;
      this.streak = 0;
      this.eliminatedIds.add(opt.id);
      this.audio.play('wrong_buzz');

      this.pinDropZone.className = 'pin-drop-zone feedback-err';
      this.pinStatusText.textContent = opt.feedback;
      this.renderCards();
      this.updateHud();
    }
  }

  public nextCase(): void {
    if (this.screen !== 'playing') return;
    const briefing = this.getCurrentBriefing();
    if (this.caseIndex + 1 >= briefing.cases.length) {
      this.finishBriefing();
    } else {
      this.loadCase(this.caseIndex + 1);
      this.updateHud();
    }
  }

  private finishBriefing(): void {
    this.screen = 'gameover';
    const briefing = this.getCurrentBriefing();
    if (!this.saveData.completedBriefings.includes(briefing.id)) {
      this.saveData.completedBriefings.push(briefing.id);
    }
    this.persistProgress();
    this.audio.play('briefing_complete');

    const total = briefing.cases.length;
    const accuracy = Math.round((this.firstTryCorrect / Math.max(1, total)) * 100);
    this.summaryTitle.textContent = `${briefing.title.split(':')[0]} Archived`;
    this.summarySubtitle.textContent =
      accuracy >= 88
        ? 'Outstanding cross-disciplinary precision! Your neon lexicon map is crystal clear.'
        : 'Solid archival work! Replay to sharpen your first-try streak or advance to the next briefing.';

    this.sumScore.textContent = String(this.score);
    this.sumAccuracy.textContent = `${accuracy}%`;
    this.sumStreak.textContent = `${this.bestStreak}`;
    this.sumLinks.textContent = `${this.evidenceLinks}`;

    this.summaryOverlay.classList.remove('hidden');
  }

  public toggleLamp(): void {
    this.lampOn = !this.lampOn;
    this.renderer.lampOn = this.lampOn;
    this.btnLamp.classList.toggle('active', this.lampOn);
    this.dossierCard.classList.toggle('lamp-lit', this.lampOn);
    this.audio.play('lamp_click');

    if (this.screen === 'playing') {
      const item = this.getCurrentCase();
      this.clueReadout.textContent = this.lampOn
        ? `Desk Lamp Spotlight: ${item.lampHint}`
        : 'Desk Lamp dimmed. Toggle Lamp (L) or tap underlined phrases for syntax clues.';
    }
  }

  public toggleLens(): void {
    this.lensOn = !this.lensOn;
    this.renderer.lensOn = this.lensOn;
    this.btnLens.classList.toggle('active', this.lensOn);
    this.audio.play('lens_focus');

    if (this.lensOn && this.screen === 'playing') {
      const rect = this.footnoteStrip.getBoundingClientRect();
      this.renderer.lensTarget = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
      if (!this.footnoteRevealed) {
        this.footnoteRevealed = true;
        this.footnoteStrip.classList.add('revealed');
      }
    }
  }

  private showEvidenceBanner(msg: string): void {
    this.evidenceBanner.textContent = msg;
    this.evidenceBanner.classList.add('visible');
    this.bannerTimer = 4.2;
  }

  private updateHud(): void {
    const total = this.getCurrentBriefing().cases.length;
    const mult = this.getMultiplier();
    this.hudScore.textContent = String(this.score);
    this.hudStreak.textContent = this.streak > 0 ? `${this.streak} (${mult}x)` : 'x1';
    this.hudStreak.classList.toggle('streak-hot', mult >= 2);
    this.hudProgress.textContent = `${Math.min(this.caseIndex + 1, total)} / ${total}`;
    this.hudLinks.textContent = String(this.evidenceLinks);
  }

  private updateDisciplineTabs(activeDisc?: DisciplineId): void {
    for (const d of DISCIPLINE_ORDER) {
      const countEl = document.getElementById(`count-${d}`);
      if (countEl) countEl.textContent = String(this.disciplineCounts[d]);
      const tabEl = document.querySelector<HTMLElement>(`.disc-tab[data-disc="${d}"]`);
      if (tabEl) {
        tabEl.classList.toggle('active-domain', d === activeDisc);
      }
    }
    this.updateWordMatrix();
  }

  private updateWordMatrix(): void {
    if (!this.wordMatrixStrip) return;
    const briefing = this.getCurrentBriefing();
    const activeWord = this.getCurrentCase().word;
    this.wordMatrixStrip.innerHTML = '';

    for (const w of briefing.targetWords) {
      const solvedDiscs = this.wordDisciplineMap.get(w) || [];
      const chip = document.createElement('div');
      const isLinked = solvedDiscs.length >= 2;
      chip.className = `matrix-chip${w === activeWord ? ' active-word' : ''}${isLinked ? ' linked' : ''}`;

      const dot0Color = solvedDiscs[0] ? DISCIPLINES[solvedDiscs[0]].color : '';
      const dot1Color = solvedDiscs[1] ? DISCIPLINES[solvedDiscs[1]].color : '';

      chip.innerHTML = `
        <span>${w}</span>
        <span class="matrix-dots">
          <span class="matrix-dot" style="${dot0Color ? `background:${dot0Color};border-color:${dot0Color};box-shadow:0 0 6px ${dot0Color}` : ''}"></span>
          <span class="matrix-dot" style="${dot1Color ? `background:${dot1Color};border-color:${dot1Color};box-shadow:0 0 6px ${dot1Color}` : ''}"></span>
        </span>
      `;
      this.wordMatrixStrip.appendChild(chip);
    }
  }

  private getElementCenter(el: HTMLElement): { x: number; y: number } {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
  }

  private getDisciplineTabCenter(disc: DisciplineId): { x: number; y: number } {
    const tab = document.querySelector<HTMLElement>(`.disc-tab[data-disc="${disc}"]`);
    if (!tab) return { x: window.innerWidth * 0.5, y: 72 };
    const r = tab.getBoundingClientRect();
    return { x: r.left + r.width * 0.5, y: r.bottom - 4 };
  }

  private rebuildThreadsFromSolved(): void {
    this.renderer.clearThreads();
    const fromPt = this.getElementCenter(this.pinAnchor);
    const seenWord = new Map<string, DisciplineId>();

    for (const rec of this.solvedRecords) {
      const meta = DISCIPLINES[rec.discipline];
      const toPt = this.getDisciplineTabCenter(rec.discipline);
      this.renderer.addThread({
        id: `rebuild-${rec.caseId}`,
        fromX: fromPt.x,
        fromY: fromPt.y,
        toX: toPt.x,
        toY: toPt.y,
        color: meta.color,
        glow: meta.glow,
        isEvidenceLink: false,
      });

      const prevDisc = seenWord.get(rec.word);
      if (prevDisc && prevDisc !== rec.discipline) {
        const tabA = this.getDisciplineTabCenter(prevDisc);
        this.renderer.addThread({
          id: `rebuild-link-${rec.word}`,
          fromX: tabA.x,
          fromY: tabA.y,
          toX: toPt.x,
          toY: toPt.y,
          color: '#fde047',
          glow: 'rgba(253, 224, 71, 0.85)',
          isEvidenceLink: true,
        });
      } else {
        seenWord.set(rec.word, rec.discipline);
      }
    }
  }

  private stepSimulation(dt: number): void {
    if (this.paused) return;

    this.renderer.step(dt);

    if (this.screen === 'playing' && !this.caseSolved) {
      this.caseElapsed += dt;
      const pct = Math.max(0, Math.min(100, (1 - this.caseElapsed / 22) * 100));
      this.speedBarFill.style.width = `${pct.toFixed(1)}%`;
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.evidenceBanner.classList.remove('visible');
      }
    }
  }

  private loop = (ts: number): void => {
    const dt = Math.min((ts - this.lastTs) / 1000, 0.05);
    this.lastTs = ts;
    this.stepSimulation(dt);
    this.renderer.renderFx();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private getStateSnapshot(): GameStateSnapshot {
    const briefing = this.getCurrentBriefing();
    const item = this.getCurrentCase();
    return {
      screen: this.screen,
      briefingIndex: this.selectedBriefingIdx,
      briefingTitle: briefing.title,
      caseIndex: this.caseIndex,
      totalCases: briefing.cases.length,
      currentWord: item.word,
      currentDiscipline: item.discipline,
      score: this.score,
      highScore: Math.max(this.saveData.highScore, this.score),
      streak: this.streak,
      bestStreak: this.bestStreak,
      multiplier: this.getMultiplier(),
      lives: 3,
      evidenceLinks: this.evidenceLinks,
      firstTryCorrect: this.firstTryCorrect,
      lampOn: this.lampOn,
      lensOn: this.lensOn,
      footnoteRevealed: this.footnoteRevealed,
      muted: this.audio.isMuted(),
      caseSolved: this.caseSolved,
      player: { x: Math.round(this.pointerPos.x), y: Math.round(this.pointerPos.y) },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state(): GameStateSnapshot {
        return self.getStateSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
        self.renderer.renderFx();
      },
      pause(): void {
        self.paused = true;
      },
      resume(): void {
        self.paused = false;
      },
      startBriefing(index?: number): void {
        self.startBriefing(index);
      },
      toggleLamp(): void {
        self.toggleLamp();
      },
      toggleLens(): void {
        self.toggleLens();
      },
      pinOption(optionIndex: number): void {
        self.pinOption(optionIndex);
      },
      nextCase(): void {
        self.nextCase();
      },
    };
  }
}

document.fonts.ready.finally(() => {
  new LexiconEvidenceDesk();
});
