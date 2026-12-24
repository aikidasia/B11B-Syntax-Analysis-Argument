import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { GameAudio } from './audio';
import { ACT_COLORS, RadarCanvas, renderMiniRadar } from './radarCanvas';
import { STORY_CASES } from './stories';
import type {
  ActNumber,
  DragPreview,
  GameScreen,
  GameStateSnapshot,
  PinnedRecord,
  PlayPhase,
  QuoteExcerpt,
  SavedProgress,
  StoryCase,
  ThemeCandidate
} from './types';

const STORAGE_KEY = 'theme_shift_radar_progress_v1';

class ThemeShiftGame {
  private radar: RadarCanvas;
  private audio: GameAudio;

  // Core state
  private screen: GameScreen = 'title';
  private phase: PlayPhase = 'pinning';
  private caseIndex = 0;
  private chapterIndex = 0; // 0..5
  private pinnedRecords: PinnedRecord[] = [];
  private currentChapterWrongIds = new Set<string>();
  private currentThemeWrongIds = new Set<string>();
  private chapterSolvedWaiting = false;
  private inspectedChapter: number | null = null;

  private score = 0;
  private attempts = 0;
  private correctPins = 0;
  private themeMastered = false;
  private masteredStatement = '';
  private paused = false;

  private savedProgress: SavedProgress = { completedCases: {} };

  // Feedback banner state
  private feedbackKind: 'neutral' | 'correct' | 'wrong' = 'neutral';
  private feedbackTag = '';
  private feedbackText = '';

  // Drag state
  private drag: DragPreview = {
    active: false,
    excerptId: null,
    pointerX: 0,
    pointerY: 0,
    overTarget: false
  };
  private dragGhostEl: HTMLElement | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;
  private activePointerId: number | null = null;

  // DOM elements
  private titleOverlay: HTMLElement;
  private titleCaseList: HTMLElement;
  private startBtn: HTMLButtonElement;
  private hudBar: HTMLElement;
  private hudCaseTitle: HTMLElement;
  private hudScore: HTMLElement;
  private hudAccuracy: HTMLElement;
  private hudMuteBtn: HTMLButtonElement;
  private actSteps: NodeListOf<HTMLElement>;

  private workspaceEl: HTMLElement;
  private radarStageEl: HTMLElement;
  private radarTelemetryEl: HTMLElement;
  private nodeInspectorEl: HTMLElement;

  private deckHeaderAct: HTMLElement;
  private deckHeaderChapter: HTMLElement;
  private deckContext: HTMLElement;
  private deckHint: HTMLElement;
  private cardsContainer: HTMLElement;
  private feedbackBox: HTMLElement;
  private feedbackTagEl: HTMLElement;
  private feedbackBodyEl: HTMLElement;
  private nextActionBtn: HTMLButtonElement;

  private reportOverlay: HTMLElement;
  private reportRankEl: HTMLElement;
  private reportScoreEl: HTMLElement;
  private reportAccuracyEl: HTMLElement;
  private reportCaseEl: HTMLElement;
  private reportThemeEl: HTMLElement;
  private reportQuotesEl: HTMLElement;
  private reportMiniCanvas: HTMLCanvasElement;
  private reportNextBtn: HTMLButtonElement;
  private reportReplayBtn: HTMLButtonElement;

  private lastTimestamp = 0;
  private rafId = 0;
  private isCoarsePointer = false;

  constructor() {
    const canvas = document.getElementById('radar-canvas') as HTMLCanvasElement;
    this.radar = new RadarCanvas(canvas);
    this.audio = new GameAudio();

    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    this.titleOverlay = document.getElementById('title-overlay')!;
    this.titleCaseList = document.getElementById('title-case-list')!;
    this.startBtn = document.getElementById('btn-start') as HTMLButtonElement;
    this.hudBar = document.getElementById('hud-bar')!;
    this.hudCaseTitle = document.getElementById('hud-case-title')!;
    this.hudScore = document.getElementById('hud-score')!;
    this.hudAccuracy = document.getElementById('hud-accuracy')!;
    this.hudMuteBtn = document.getElementById('btn-mute') as HTMLButtonElement;
    this.actSteps = document.querySelectorAll<HTMLElement>('.act-step');

    this.workspaceEl = document.getElementById('workspace')!;
    this.radarStageEl = document.getElementById('radar-stage')!;
    this.radarTelemetryEl = document.getElementById('radar-telemetry')!;
    this.nodeInspectorEl = document.getElementById('node-inspector')!;

    this.deckHeaderAct = document.getElementById('deck-act-badge')!;
    this.deckHeaderChapter = document.getElementById('deck-chapter-title')!;
    this.deckContext = document.getElementById('deck-context')!;
    this.deckHint = document.getElementById('deck-hint')!;
    this.cardsContainer = document.getElementById('cards-container')!;
    this.feedbackBox = document.getElementById('feedback-box')!;
    this.feedbackTagEl = document.getElementById('feedback-tag')!;
    this.feedbackBodyEl = document.getElementById('feedback-body')!;
    this.nextActionBtn = document.getElementById('btn-next-step') as HTMLButtonElement;

    this.reportOverlay = document.getElementById('report-overlay')!;
    this.reportRankEl = document.getElementById('report-rank')!;
    this.reportScoreEl = document.getElementById('report-score')!;
    this.reportAccuracyEl = document.getElementById('report-accuracy')!;
    this.reportCaseEl = document.getElementById('report-case-name')!;
    this.reportThemeEl = document.getElementById('report-theme-statement')!;
    this.reportQuotesEl = document.getElementById('report-quotes')!;
    this.reportMiniCanvas = document.getElementById('report-mini-canvas') as HTMLCanvasElement;
    this.reportNextBtn = document.getElementById('btn-report-next') as HTMLButtonElement;
    this.reportReplayBtn = document.getElementById('btn-report-replay') as HTMLButtonElement;

    this.bindEvents();
    this.renderTitleCases();
    this.updateMuteButton();
    this.syncUI();
    this.registerWindowHandle();

    void this.audio.preload();
    void loadState<SavedProgress>(STORAGE_KEY, { completedCases: {} }).then((data) => {
      if (data && data.completedCases) {
        this.savedProgress = data;
        this.renderTitleCases();
      }
    });

    this.startLoop();
  }

  private get currentCase(): StoryCase {
    return STORY_CASES[this.caseIndex];
  }

  private getAccuracy(): number {
    if (this.attempts === 0) return 100;
    return Math.round((this.correctPins / this.attempts) * 100);
  }

  private getEditorRank(): string {
    const acc = this.getAccuracy();
    if (acc >= 92) return 'Master Story-Editor';
    if (acc >= 75) return 'Senior Narrative Analyst';
    return 'Editorial Plotter';
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      this.radar.resize();
      if (this.phase === 'report') {
        renderMiniRadar(this.reportMiniCanvas, this.currentCase);
      }
    });

    this.startBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.startCase(this.currentCase.id);
    });

    this.hudMuteBtn.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteButton();
    });

    this.nextActionBtn.addEventListener('click', () => {
      this.audio.playClick();
      this.advanceFromChapter();
    });

    this.reportNextBtn.addEventListener('click', () => {
      this.audio.playClick();
      const nextIdx = (this.caseIndex + 1) % STORY_CASES.length;
      this.startCase(STORY_CASES[nextIdx].id);
    });

    this.reportReplayBtn.addEventListener('click', () => {
      this.audio.playClick();
      this.startCase(this.currentCase.id);
    });

    // Click/tap pinned nodes on the radar canvas to inspect their quote
    const radarCanvasEl = document.getElementById('radar-canvas') as HTMLCanvasElement;
    radarCanvasEl.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing') return;
      const hit = this.radar.hitTestNode(e.clientX, e.clientY, 26);
      if (hit && hit.chapterNumber <= this.pinnedRecords.length) {
        this.audio.playClick();
        this.inspectedChapter =
          this.inspectedChapter === hit.chapterNumber ? null : hit.chapterNumber;
        this.renderNodeInspector();
      } else if (this.inspectedChapter !== null) {
        this.inspectedChapter = null;
        this.renderNodeInspector();
      }
    });

    // Global pointer move/up for smooth quote card dragging onto the radar
    window.addEventListener('pointermove', (e) => this.onGlobalPointerMove(e));
    window.addEventListener('pointerup', (e) => this.onGlobalPointerUp(e));
    window.addEventListener('pointercancel', (e) => this.onGlobalPointerUp(e));

    // Keyboard shortcuts (1/2/3/4 to pick cards, Enter/Space to advance/start, M to mute)
    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        this.audio.toggleMute();
        this.updateMuteButton();
        return;
      }

      if (this.screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.audio.playClick();
          this.startCase(this.currentCase.id);
        }
        return;
      }

      if (this.screen === 'playing') {
        if (this.phase === 'pinning') {
          if (this.chapterSolvedWaiting && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            this.audio.playClick();
            this.advanceFromChapter();
            return;
          }
          const idx = ['1', '2', '3'].indexOf(e.key);
          if (idx >= 0 && !this.chapterSolvedWaiting) {
            const ch = this.currentCase.chapters[this.chapterIndex];
            if (ch && ch.excerpts[idx]) {
              this.attemptPinExcerpt(ch.excerpts[idx]);
            }
          }
        } else if (this.phase === 'synthesis') {
          const idx = ['1', '2', '3', '4'].indexOf(e.key);
          if (idx >= 0) {
            const cand = this.currentCase.themeCandidates[idx];
            if (cand) this.attemptSelectTheme(cand);
          }
        }
      }
    });
  }

  private renderTitleCases(): void {
    this.titleCaseList.innerHTML = '';
    STORY_CASES.forEach((sc, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `case-pill${idx === this.caseIndex ? ' active' : ''}`;
      const record = this.savedProgress.completedCases[sc.id];
      const badge = record ? `<span class="case-done">★ ${record.bestAccuracy}%</span>` : '<span class="case-meta">6 Chapters · 3 Acts</span>';
      btn.innerHTML = `
        <span class="case-pill-title">${sc.title}</span>
        <span class="case-pill-sub">${sc.protagonist} · ${sc.role}</span>
        ${badge}
      `;
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.caseIndex = idx;
        this.renderTitleCases();
      });
      this.titleCaseList.appendChild(btn);
    });
  }

  public startCase(caseId?: string): void {
    if (caseId) {
      const found = STORY_CASES.findIndex((c) => c.id === caseId);
      if (found >= 0) this.caseIndex = found;
    }

    this.screen = 'playing';
    this.phase = 'pinning';
    this.chapterIndex = 0;
    this.pinnedRecords = [];
    this.currentChapterWrongIds.clear();
    this.currentThemeWrongIds.clear();
    this.chapterSolvedWaiting = false;
    this.inspectedChapter = null;

    this.score = 0;
    this.attempts = 0;
    this.correctPins = 0;
    this.themeMastered = false;
    this.masteredStatement = '';
    this.feedbackKind = 'neutral';
    this.feedbackTag = 'Editorial Brief';
    this.feedbackText = `Initial belief: ${this.currentCase.initialBelief} Pin the turning-point excerpt that reveals or shifts this belief.`;

    this.syncUI();
  }

  private attemptPinExcerpt(excerpt: QuoteExcerpt): void {
    if (this.phase !== 'pinning' || this.chapterSolvedWaiting) return;
    if (this.currentChapterWrongIds.has(excerpt.id)) return;

    const ch = this.currentCase.chapters[this.chapterIndex];
    this.attempts++;

    if (excerpt.isTurningPoint) {
      const firstTry = this.currentChapterWrongIds.size === 0;
      this.correctPins++;
      this.score += firstTry ? 150 : 90;
      this.pinnedRecords.push({
        chapterNumber: ch.chapterNumber,
        act: ch.act,
        quote: excerpt,
        firstTry
      });
      this.chapterSolvedWaiting = true;
      this.inspectedChapter = null;

      this.feedbackKind = 'correct';
      this.feedbackTag = excerpt.tag;
      this.feedbackText = excerpt.feedback;

      // Audio + visual burst
      const isActEnd = ch.chapterNumber % 2 === 0;
      if (isActEnd) {
        this.audio.playActComplete();
        this.radar.emitBurst(ch.chapterNumber, ch.act, 30);
      } else {
        this.audio.playPin();
        this.radar.emitBurst(ch.chapterNumber, ch.act, 20);
      }
      navigator.vibrate?.(15);
    } else {
      this.currentChapterWrongIds.add(excerpt.id);
      this.feedbackKind = 'wrong';
      this.feedbackTag = `${excerpt.tag} — Not a Turning Point`;
      this.feedbackText = excerpt.feedback;
      this.audio.playWrong();
      navigator.vibrate?.([12, 30, 12]);
    }

    this.syncUI();
  }

  private advanceFromChapter(): void {
    if (!this.chapterSolvedWaiting) return;
    this.chapterSolvedWaiting = false;
    this.currentChapterWrongIds.clear();

    if (this.chapterIndex < this.currentCase.chapters.length - 1) {
      this.chapterIndex++;
      const ch = this.currentCase.chapters[this.chapterIndex];
      this.feedbackKind = 'neutral';
      this.feedbackTag = `Act ${ch.act === 1 ? 'I' : ch.act === 2 ? 'II' : 'III'} · ${ch.actTitle}`;
      this.feedbackText = this.isCoarsePointer
        ? 'Tap or drag the turning-point quote onto the pulsing radar node.'
        : 'Click or drag the turning-point quote onto the pulsing radar node (or press 1–3).';
    } else {
      // Unlock Theme Synthesis phase!
      this.phase = 'synthesis';
      this.inspectedChapter = null;
      this.feedbackKind = 'neutral';
      this.feedbackTag = 'Full-Arc Synthesis Unlocked';
      this.feedbackText =
        'All 6 turning points are plotted! Select the nuanced theme statement that accounts for the entire three-act arc—not just Chapter 1.';
    }

    this.syncUI();
  }

  private attemptSelectTheme(candidate: ThemeCandidate): void {
    if (this.phase !== 'synthesis') return;
    if (this.currentThemeWrongIds.has(candidate.id)) return;

    this.attempts++;

    if (candidate.isCorrect) {
      const firstTry = this.currentThemeWrongIds.size === 0;
      this.correctPins++;
      this.score += firstTry ? 250 : 150;
      this.themeMastered = true;
      this.masteredStatement = candidate.statement;
      this.phase = 'report';
      this.screen = 'gameover';

      this.audio.playVictory();
      this.radar.emitBurst(6, 3, 36);
      navigator.vibrate?.([20, 40, 25]);

      this.persistCaseCompletion();
      this.syncUI();
      requestAnimationFrame(() => {
        renderMiniRadar(this.reportMiniCanvas, this.currentCase);
      });
    } else {
      this.currentThemeWrongIds.add(candidate.id);
      this.feedbackKind = 'wrong';
      this.feedbackTag = `${candidate.scopeLabel} — Incomplete Theme`;
      this.feedbackText = candidate.feedback;
      this.audio.playWrong();
      this.syncUI();
    }
  }

  private persistCaseCompletion(): void {
    const acc = this.getAccuracy();
    const rank = this.getEditorRank();
    const prev = this.savedProgress.completedCases[this.currentCase.id];
    if (!prev || this.score > prev.bestScore) {
      this.savedProgress.completedCases[this.currentCase.id] = {
        bestScore: this.score,
        bestAccuracy: acc,
        rank
      };
      void saveState(STORAGE_KEY, this.savedProgress);
      this.renderTitleCases();
    }
  }

  private beginCardDrag(e: PointerEvent, excerpt: QuoteExcerpt): void {
    if (this.phase !== 'pinning' || this.chapterSolvedWaiting) return;
    if (this.currentChapterWrongIds.has(excerpt.id)) return;

    this.audio.unlockAndStartBgm();
    this.activePointerId = e.pointerId;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragMoved = false;
    this.drag.excerptId = excerpt.id;
    this.drag.pointerX = e.clientX;
    this.drag.pointerY = e.clientY;
    this.drag.active = false;
    this.drag.overTarget = false;
  }

  private onGlobalPointerMove(e: PointerEvent): void {
    if (this.activePointerId !== e.pointerId || !this.drag.excerptId) return;

    const dist = Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY);
    if (!this.dragMoved && dist > 10) {
      this.dragMoved = true;
      this.drag.active = true;
      this.createDragGhost(this.drag.excerptId, e.clientX, e.clientY);
    }

    if (this.drag.active) {
      this.drag.pointerX = e.clientX;
      this.drag.pointerY = e.clientY;
      this.drag.overTarget = this.radar.isOverRadarArea(e.clientX, e.clientY);
      if (this.dragGhostEl) {
        this.dragGhostEl.style.transform = `translate3d(${e.clientX - 110}px, ${e.clientY - 26}px, 0)`;
        this.dragGhostEl.classList.toggle('over-target', this.drag.overTarget);
      }
    }
  }

  private onGlobalPointerUp(e: PointerEvent): void {
    if (this.activePointerId !== e.pointerId) return;

    const excerptId = this.drag.excerptId;
    const wasDragging = this.drag.active;
    const droppedOnRadar = this.drag.overTarget;

    this.activePointerId = null;
    this.drag.active = false;
    this.drag.excerptId = null;
    this.drag.overTarget = false;
    this.removeDragGhost();

    if (!excerptId || this.phase !== 'pinning') return;

    const ch = this.currentCase.chapters[this.chapterIndex];
    const excerpt = ch?.excerpts.find((q) => q.id === excerptId);
    if (!excerpt) return;

    // Either a clean tap/click OR a drag dropped onto the radar area pins the excerpt
    if (!wasDragging || droppedOnRadar) {
      this.attemptPinExcerpt(excerpt);
    }
  }

  private createDragGhost(excerptId: string, x: number, y: number): void {
    this.removeDragGhost();
    const ch = this.currentCase.chapters[this.chapterIndex];
    const excerpt = ch?.excerpts.find((q) => q.id === excerptId);
    if (!excerpt) return;

    const ghost = document.createElement('div');
    ghost.className = 'drag-ghost';
    ghost.textContent = excerpt.text.length > 74 ? `${excerpt.text.slice(0, 74)}…` : excerpt.text;
    ghost.style.transform = `translate3d(${x - 110}px, ${y - 26}px, 0)`;
    document.body.appendChild(ghost);
    this.dragGhostEl = ghost;
  }

  private removeDragGhost(): void {
    if (this.dragGhostEl) {
      this.dragGhostEl.remove();
      this.dragGhostEl = null;
    }
  }

  private updateMuteButton(): void {
    const muted = this.audio.isMuted();
    this.hudMuteBtn.textContent = muted ? '🔇 Muted' : '🔊 Audio';
    this.hudMuteBtn.setAttribute('aria-pressed', String(muted));
  }

  private syncUI(): void {
    // Visibility of major screens
    this.titleOverlay.classList.toggle('hidden', this.screen !== 'title');
    this.hudBar.classList.toggle('hidden', this.screen === 'title');
    this.workspaceEl.classList.toggle('hidden', this.screen === 'title');
    this.reportOverlay.classList.toggle('hidden', this.phase !== 'report');

    // HUD readouts
    this.hudCaseTitle.textContent = `${this.currentCase.title} · ${this.currentCase.protagonist}`;
    this.hudScore.textContent = String(this.score);
    this.hudAccuracy.textContent = `${this.getAccuracy()}%`;

    const activeCh = this.currentCase.chapters[this.chapterIndex];
    const currentStage =
      this.phase === 'pinning' ? activeCh.act : this.phase === 'synthesis' ? 4 : 5;

    this.actSteps.forEach((stepEl) => {
      const stageNum = Number(stepEl.dataset.stage || '1');
      stepEl.classList.toggle('active', stageNum === currentStage);
      stepEl.classList.toggle('done', stageNum < currentStage);
    });

    if (this.screen === 'title') return;

    // Radar telemetry bar
    if (this.phase === 'pinning') {
      const col = ACT_COLORS[activeCh.act];
      this.radarTelemetryEl.innerHTML = `
        <span class="tele-dot" style="background:${col.main}"></span>
        <span>TARGET: <strong>CH.${activeCh.chapterNumber} · ${activeCh.title}</strong></span>
        <span class="tele-sep">|</span>
        <span>PINNED: <strong>${this.pinnedRecords.length}/6</strong></span>
      `;
    } else {
      this.radarTelemetryEl.innerHTML = `
        <span class="tele-dot" style="background:#38bdf8"></span>
        <span>ARC COMPLETE: <strong>6/6 TURNING POINTS PLOTTED</strong></span>
      `;
    }

    this.renderNodeInspector();

    // Right Editorial Deck
    if (this.phase === 'pinning') {
      this.renderPinningDeck();
    } else if (this.phase === 'synthesis') {
      this.renderSynthesisDeck();
    } else if (this.phase === 'report') {
      this.renderReportCard();
    }
  }

  private renderNodeInspector(): void {
    if (this.inspectedChapter === null) {
      this.nodeInspectorEl.classList.add('hidden');
      return;
    }
    const rec = this.pinnedRecords.find((r) => r.chapterNumber === this.inspectedChapter);
    if (!rec) {
      this.nodeInspectorEl.classList.add('hidden');
      return;
    }
    const ch = this.currentCase.chapters[rec.chapterNumber - 1];
    this.nodeInspectorEl.classList.remove('hidden');
    this.nodeInspectorEl.innerHTML = `
      <div class="insp-head">CH.${ch.chapterNumber} · ${ch.title} (${ch.shiftLabel})</div>
      <div class="insp-quote">${rec.quote.text}</div>
    `;
  }

  private renderPinningDeck(): void {
    const ch = this.currentCase.chapters[this.chapterIndex];
    const col = ACT_COLORS[ch.act];

    this.deckHeaderAct.textContent = `ACT ${ch.act === 1 ? 'I' : ch.act === 2 ? 'II' : 'III'} · ${ch.actTitle.toUpperCase()}`;
    this.deckHeaderAct.style.color = col.main;
    this.deckHeaderAct.style.borderColor = col.main;

    this.deckHeaderChapter.textContent = `Chapter ${ch.chapterNumber}: ${ch.title}`;
    this.deckContext.textContent = ch.context;
    this.deckHint.textContent = this.isCoarsePointer
      ? 'Tap or drag the turning-point quote to pin it on the radar.'
      : 'Click or drag the turning-point quote onto the radar node (keys 1–3).';

    this.cardsContainer.innerHTML = '';
    ch.excerpts.forEach((ex, i) => {
      const card = document.createElement('button');
      card.type = 'button';
      const isWrong = this.currentChapterWrongIds.has(ex.id);
      const isSolvedCorrect = this.chapterSolvedWaiting && ex.isTurningPoint;

      card.className = 'excerpt-card';
      if (isWrong) card.classList.add('is-wrong');
      if (isSolvedCorrect) card.classList.add('is-correct');
      if (this.chapterSolvedWaiting && !ex.isTurningPoint) card.classList.add('is-dimmed');

      card.disabled = isWrong || this.chapterSolvedWaiting;
      card.innerHTML = `
        <span class="card-num">${i + 1}</span>
        <span class="card-text">${ex.text}</span>
        ${isSolvedCorrect ? '<span class="card-status ok">PINNED</span>' : ''}
        ${isWrong ? '<span class="card-status bad">PLOT DETAIL</span>' : ''}
      `;

      card.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        this.beginCardDrag(e, ex);
      });

      this.cardsContainer.appendChild(card);
    });

    this.renderFeedbackBox(
      this.chapterSolvedWaiting,
      this.chapterIndex < this.currentCase.chapters.length - 1
        ? `Next: Chapter ${this.chapterIndex + 2} →`
        : 'Synthesize Theme →'
    );
  }

  private renderSynthesisDeck(): void {
    this.deckHeaderAct.textContent = 'THEME SYNTHESIS · FULL 3-ACT ARC';
    this.deckHeaderAct.style.color = '#38bdf8';
    this.deckHeaderAct.style.borderColor = '#38bdf8';

    this.deckHeaderChapter.textContent = 'Select the Nuanced Theme Statement';
    this.deckContext.textContent = `Account for ${this.currentCase.protagonist}’s complete journey from Act I (${this.currentCase.initialBelief}) through Act II’s fracture to Act III’s transformation.`;
    this.deckHint.textContent = this.isCoarsePointer
      ? 'Tap the statement that captures all three acts.'
      : 'Click the statement that captures the full three-act arc (keys 1–4).';

    this.cardsContainer.innerHTML = '';
    this.currentCase.themeCandidates.forEach((cand, i) => {
      const card = document.createElement('button');
      card.type = 'button';
      const isWrong = this.currentThemeWrongIds.has(cand.id);
      card.className = `excerpt-card theme-card${isWrong ? ' is-wrong' : ''}`;
      card.disabled = isWrong;
      card.innerHTML = `
        <span class="card-num">${i + 1}</span>
        <span class="card-text">${cand.statement}</span>
        ${isWrong ? `<span class="card-status bad">${cand.scopeLabel.toUpperCase()}</span>` : ''}
      `;
      card.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.attemptSelectTheme(cand);
      });
      this.cardsContainer.appendChild(card);
    });

    this.renderFeedbackBox(false, '');
  }

  private renderFeedbackBox(showNextBtn: boolean, nextLabel: string): void {
    this.feedbackBox.className = `feedback-box kind-${this.feedbackKind}`;
    this.feedbackTagEl.textContent = this.feedbackTag;
    this.feedbackBodyEl.textContent = this.feedbackText;

    this.nextActionBtn.classList.toggle('hidden', !showNextBtn);
    if (showNextBtn) {
      this.nextActionBtn.textContent = nextLabel;
    }
  }

  private renderReportCard(): void {
    this.reportRankEl.textContent = this.getEditorRank();
    this.reportScoreEl.textContent = String(this.score);
    this.reportAccuracyEl.textContent = `${this.getAccuracy()}%`;
    this.reportCaseEl.textContent = `${this.currentCase.title} — ${this.currentCase.protagonist} (${this.currentCase.role})`;
    this.reportThemeEl.textContent = `“${this.masteredStatement}”`;

    // Group the 3 Acts (pick key turning-point evidence per Act)
    const acts: Array<{ act: ActNumber; label: string }> = [
      { act: 1, label: 'Act I · Belief Tested' },
      { act: 2, label: 'Act II · Belief Fractured' },
      { act: 3, label: 'Act III · Belief Transformed' }
    ];

    this.reportQuotesEl.innerHTML = '';
    for (const a of acts) {
      const actRecs = this.pinnedRecords.filter((r) => r.act === a.act);
      const col = ACT_COLORS[a.act].main;
      // Show the culminating turning point of each act (Ch. 2, Ch. 4, Ch. 6) or first available
      const highlight = actRecs[actRecs.length - 1];
      if (!highlight) continue;

      const row = document.createElement('div');
      row.className = 'report-act-row';
      row.style.borderLeftColor = col;
      row.innerHTML = `
        <div class="report-act-title" style="color:${col}">${a.label} · Ch.${highlight.chapterNumber}</div>
        <div class="report-act-quote">${highlight.quote.text}</div>
      `;
      this.reportQuotesEl.appendChild(row);
    }

    const nextIdx = (this.caseIndex + 1) % STORY_CASES.length;
    this.reportNextBtn.textContent = `Next Case: ${STORY_CASES[nextIdx].title} →`;
  }

  private getSnapshot(): GameStateSnapshot {
    const ch = this.currentCase.chapters[this.chapterIndex];
    return {
      screen: this.screen,
      phase: this.phase,
      caseId: this.currentCase.id,
      caseTitle: this.currentCase.title,
      chapterIndex: this.chapterIndex,
      pinnedCount: this.pinnedRecords.length,
      score: this.score,
      lives: 3,
      attempts: this.attempts,
      correctPins: this.correctPins,
      accuracy: this.getAccuracy(),
      themeMastered: this.themeMastered,
      muted: this.audio.isMuted(),
      player: {
        rank: this.getEditorRank(),
        activeChapter: ch.chapterNumber,
        activeAct: ch.act
      }
    };
  }

  private renderFrame(dt: number): void {
    if (!this.paused) {
      this.radar.step(dt);
    }
    const targetRect =
      this.screen === 'title' ? null : this.radarStageEl.getBoundingClientRect();

    this.radar.render({
      screen: this.screen,
      phase: this.phase,
      storyCase: this.currentCase,
      pinnedCount: this.pinnedRecords.length,
      activeChapterIndex: this.chapterIndex,
      inspectedChapter: this.inspectedChapter,
      drag: this.drag,
      targetRect
    });
  }

  private startLoop(): void {
    const tick = (now: number) => {
      const dt = this.lastTimestamp ? (now - this.lastTimestamp) / 1000 : 0.016;
      this.lastTimestamp = now;
      this.renderFrame(dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return self.getSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds / 0.016));
        for (let i = 0; i < steps; i++) {
          self.renderFrame(0.016);
        }
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      startCase(caseId?: string) {
        self.startCase(caseId);
      },
      pinActiveCorrect(): boolean {
        if (self.screen !== 'playing' || self.phase !== 'pinning') return false;
        if (self.chapterSolvedWaiting) {
          self.advanceFromChapter();
          return true;
        }
        const ch = self.currentCase.chapters[self.chapterIndex];
        const tp = ch?.excerpts.find((q) => q.isTurningPoint);
        if (!tp) return false;
        self.attemptPinExcerpt(tp);
        return true;
      },
      selectCorrectTheme(): boolean {
        if (self.screen !== 'playing' || self.phase !== 'synthesis') return false;
        const good = self.currentCase.themeCandidates.find((t) => t.isCorrect);
        if (!good) return false;
        self.attemptSelectTheme(good);
        return true;
      }
    };
  }
}

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if needed
    }
  }
  new ThemeShiftGame();
}

void boot();
