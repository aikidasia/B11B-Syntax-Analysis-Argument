import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { EditorialAudio } from './audio';
import { AUDIT_CASES } from './cases';
import { BalanceScaleRenderer } from './scaleCanvas';
import type {
  CaseData,
  CaseResult,
  FlaggedPassage,
  GamePhase,
  GameStateSnapshot,
  GradeStamp,
  PassageResolution,
  SavedProgress,
} from './types';

const DEFAULT_SAVE: SavedProgress = {
  schemaVersion: 1,
  bestScore: 0,
  casesPassed: 0,
  completedCases: {},
};

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

class OriginalityAuditGame {
  private readonly audio = new EditorialAudio();
  private readonly titleScale: BalanceScaleRenderer;
  private readonly hudScale: BalanceScaleRenderer;

  // DOM references
  private readonly titleScreen = document.getElementById('title-screen') as HTMLElement;
  private readonly gameScreen = document.getElementById('game-screen') as HTMLElement;
  private readonly startAuditBtn = document.getElementById('start-audit-btn') as HTMLButtonElement;
  private readonly titleMuteBtn = document.getElementById('title-mute-btn') as HTMLButtonElement;
  private readonly titleRecord = document.getElementById('title-record') as HTMLElement;

  private readonly caseKicker = document.getElementById('case-kicker') as HTMLElement;
  private readonly caseTitle = document.getElementById('case-title') as HTMLElement;
  private readonly hudScore = document.getElementById('hud-score') as HTMLElement;
  private readonly hudStreak = document.getElementById('hud-streak') as HTMLElement;
  private readonly legendBtn = document.getElementById('legend-btn') as HTMLButtonElement;
  private readonly muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;

  private readonly sourcePub = document.getElementById('source-pub') as HTMLElement;
  private readonly sourceMetaBar = document.getElementById('source-meta-bar') as HTMLElement;
  private readonly sourceBody = document.getElementById('source-body') as HTMLElement;
  private readonly conceptBar = document.getElementById('concept-bar') as HTMLElement;

  private readonly draftStudent = document.getElementById('draft-student') as HTMLElement;
  private readonly draftBody = document.getElementById('draft-body') as HTMLElement;
  private readonly flagProgress = document.getElementById('flag-progress') as HTMLElement;
  private readonly finalAuditBtn = document.getElementById('final-audit-btn') as HTMLButtonElement;

  private readonly wbDiagnostic = document.getElementById('wb-diagnostic') as HTMLElement;
  private readonly wbStepHint = document.getElementById('wb-step-hint') as HTMLElement;
  private readonly optionsGrid = document.getElementById('options-grid') as HTMLElement;
  private readonly citationGroup = document.getElementById('citation-group') as HTMLElement;
  private readonly stampBtn = document.getElementById('stamp-btn') as HTMLButtonElement;
  private readonly wbFeedback = document.getElementById('wb-feedback') as HTMLElement;

  private readonly caseReportModal = document.getElementById('case-report-modal') as HTMLElement;
  private readonly reportKicker = document.getElementById('report-kicker') as HTMLElement;
  private readonly reportTitle = document.getElementById('report-title') as HTMLElement;
  private readonly reportStamp = document.getElementById('report-stamp') as HTMLElement;
  private readonly reportIntegrity = document.getElementById('report-integrity') as HTMLElement;
  private readonly reportCitations = document.getElementById('report-citations') as HTMLElement;
  private readonly reportPoints = document.getElementById('report-points') as HTMLElement;
  private readonly reportFeedbackList = document.getElementById('report-feedback-list') as HTMLElement;
  private readonly reauditCaseBtn = document.getElementById('reaudit-case-btn') as HTMLButtonElement;
  private readonly nextCaseBtn = document.getElementById('next-case-btn') as HTMLButtonElement;

  private readonly finalReportModal = document.getElementById('final-report-modal') as HTMLElement;
  private readonly finalRankTitle = document.getElementById('final-rank-title') as HTMLElement;
  private readonly finalStamp = document.getElementById('final-stamp') as HTMLElement;
  private readonly finalScore = document.getElementById('final-score') as HTMLElement;
  private readonly finalPassed = document.getElementById('final-passed') as HTMLElement;
  private readonly finalBest = document.getElementById('final-best') as HTMLElement;
  private readonly finalLedger = document.getElementById('final-ledger') as HTMLElement;
  private readonly playAgainBtn = document.getElementById('play-again-btn') as HTMLButtonElement;

  private readonly legendModal = document.getElementById('legend-modal') as HTMLElement;
  private readonly closeLegendBtn = document.getElementById('close-legend-btn') as HTMLButtonElement;
  private readonly legendOkBtn = document.getElementById('legend-ok-btn') as HTMLButtonElement;

  // Game state
  private phase: GamePhase = 'title';
  private paused = false;
  private caseIndex = 0;
  private score = 0;
  private streak = 0;
  private lives = 3;
  private selectedPassageId: string | null = null;
  private draftOptionId: string | null = null;
  private draftCitationId: string | null = null;
  private resolutions = new Map<string, PassageResolution>();
  private caseResults = new Map<string, CaseResult>();
  private lastStamp: GradeStamp | null = null;
  private saved: SavedProgress = structuredClone(DEFAULT_SAVE);

  private rafId: number | null = null;
  private lastFrameTs = 0;
  private lastGamepadPress = 0;

  constructor() {
    const titleCanvas = document.getElementById('title-canvas') as HTMLCanvasElement;
    const scaleCanvas = document.getElementById('scale-canvas') as HTMLCanvasElement;
    this.titleScale = new BalanceScaleRenderer(titleCanvas, 'hero');
    this.hudScale = new BalanceScaleRenderer(scaleCanvas, 'compact');

    this.bindEvents();
    this.registerWindowHandle();
    this.updateMuteButtons();
    void this.hydrateSave();

    document.fonts?.ready.then(() => {
      this.titleScale.resize();
      this.hudScale.resize();
    });

    this.startLoop();
  }

  private async hydrateSave(): Promise<void> {
    try {
      const loaded = await loadState<SavedProgress>('originality_audit_save', DEFAULT_SAVE);
      if (loaded && typeof loaded === 'object') {
        this.saved = {
          ...structuredClone(DEFAULT_SAVE),
          ...loaded,
          bestScore: Number.isFinite(loaded.bestScore) ? loaded.bestScore : 0,
          casesPassed: Number.isFinite(loaded.casesPassed) ? loaded.casesPassed : 0,
          completedCases:
            loaded.completedCases && typeof loaded.completedCases === 'object'
              ? { ...loaded.completedCases }
              : {},
        };
      }
    } catch {
      this.saved = structuredClone(DEFAULT_SAVE);
    }
    this.updateTitleRecord();

    registerAutoSave(
      () => ({
        originality_audit_save: {
          ...this.saved,
          bestScore: Math.max(this.saved.bestScore, this.score),
        },
      }),
      { intervalMs: 12000 }
    );
  }

  private updateTitleRecord(): void {
    const passedCount = Object.values(this.saved.completedCases).filter((s) => s === 'PASS').length;
    if (this.saved.bestScore > 0) {
      this.titleRecord.textContent = `Best Score: ${this.saved.bestScore} · Cases Passed: ${passedCount} / ${AUDIT_CASES.length}`;
    } else {
      this.titleRecord.textContent = `${AUDIT_CASES.length} Progressive Cases · Grades 6–8 Academic Integrity`;
    }
  }

  private bindEvents(): void {
    const unlockAudioOnce = () => {
      this.audio.unlockAndStartBgm();
      this.updateMuteButtons();
    };
    window.addEventListener('pointerdown', unlockAudioOnce, { once: true });
    window.addEventListener('keydown', unlockAudioOnce, { once: true });

    window.addEventListener('resize', () => {
      this.titleScale.resize();
      this.hudScale.resize();
    });

    this.startAuditBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.startNewRun();
    });

    this.titleMuteBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.toggleMute();
      this.updateMuteButtons();
    });

    this.muteBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.toggleMute();
      this.updateMuteButtons();
    });

    this.legendBtn.addEventListener('click', () => {
      this.audio.playHighlightClick();
      this.legendModal.classList.remove('hidden');
    });

    const closeLegend = () => {
      this.audio.playHighlightClick();
      this.legendModal.classList.add('hidden');
    };
    this.closeLegendBtn.addEventListener('click', closeLegend);
    this.legendOkBtn.addEventListener('click', closeLegend);

    this.stampBtn.addEventListener('click', () => this.stampSelectedPassage());
    this.finalAuditBtn.addEventListener('click', () => this.runFinalCaseAudit());

    this.reauditCaseBtn.addEventListener('click', () => {
      this.audio.playPaperRustle();
      this.caseReportModal.classList.add('hidden');
      this.loadCase(this.caseIndex);
    });

    this.nextCaseBtn.addEventListener('click', () => {
      this.audio.playPaperRustle();
      this.caseReportModal.classList.add('hidden');
      if (this.caseIndex + 1 < AUDIT_CASES.length) {
        this.loadCase(this.caseIndex + 1);
      } else {
        this.showFinalReport();
      }
    });

    this.playAgainBtn.addEventListener('click', () => {
      this.audio.playPaperRustle();
      this.finalReportModal.classList.add('hidden');
      this.startNewRun();
    });

    window.addEventListener('keydown', (e) => this.handleKeyDown(e));
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape' && !this.legendModal.classList.contains('hidden')) {
      this.legendModal.classList.add('hidden');
      return;
    }

    if (e.key === 'm' || e.key === 'M') {
      this.audio.toggleMute();
      this.updateMuteButtons();
      return;
    }

    if (this.phase === 'title') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.startNewRun();
      }
      return;
    }

    if (this.phase === 'case_report') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.nextCaseBtn.click();
      }
      return;
    }

    if (this.phase === 'final_report') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.playAgainBtn.click();
      }
      return;
    }

    if (this.phase !== 'playing' || !this.legendModal.classList.contains('hidden')) return;

    const passage = this.getSelectedPassage();
    if (passage && !this.resolutions.has(passage.id)) {
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (passage.options[idx]) {
          this.selectOption(passage.options[idx].id);
        }
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        const curIdx = passage.options.findIndex((o) => o.id === this.draftOptionId);
        const nextIdx = (curIdx + 1) % passage.options.length;
        this.selectOption(passage.options[nextIdx].id);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        const curIdx = passage.options.findIndex((o) => o.id === this.draftOptionId);
        const nextIdx = (curIdx <= 0 ? passage.options.length - 1 : curIdx - 1);
        this.selectOption(passage.options[nextIdx].id);
      } else if (['q', 'Q', 'w', 'W', 'e', 'E'].includes(e.key)) {
        const idx = e.key.toLowerCase() === 'q' ? 0 : e.key.toLowerCase() === 'w' ? 1 : 2;
        if (passage.citations[idx]) {
          this.selectCitation(passage.citations[idx].id);
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        if (!this.draftOptionId && passage.options[0]) {
          this.selectOption(passage.options[0].id);
        } else {
          const curCit = passage.citations.findIndex((c) => c.id === this.draftCitationId);
          const nextCit = (curCit + 1) % passage.citations.length;
          this.selectCitation(passage.citations[nextCit].id);
        }
      } else if (e.key === 'Enter') {
        if (!this.stampBtn.disabled) {
          this.stampSelectedPassage();
        }
      }
    } else if ((e.key === 'Enter' || e.key === ' ') && !this.finalAuditBtn.disabled) {
      e.preventDefault();
      this.runFinalCaseAudit();
    }
  }

  private pollGamepad(now: number): void {
    if (!navigator.getGamepads || now - this.lastGamepadPress < 220) return;
    const pads = navigator.getGamepads();
    const pad = pads[0];
    if (!pad) return;

    const aPressed = pad.buttons[0]?.pressed;
    const leftPressed = pad.buttons[14]?.pressed || (pad.axes[0] ?? 0) < -0.5;
    const rightPressed = pad.buttons[15]?.pressed || (pad.axes[0] ?? 0) > 0.5;

    if (!aPressed && !leftPressed && !rightPressed) return;
    this.lastGamepadPress = now;

    if (this.phase === 'title' && aPressed) {
      this.audio.unlockAndStartBgm();
      this.startNewRun();
      return;
    }

    if (this.phase === 'playing') {
      const passage = this.getSelectedPassage();
      if (passage && !this.resolutions.has(passage.id)) {
        if (leftPressed || rightPressed) {
          const curIdx = passage.options.findIndex((o) => o.id === this.draftOptionId);
          const dir = rightPressed ? 1 : -1;
          const nextIdx = (curIdx + dir + passage.options.length) % passage.options.length;
          this.selectOption(passage.options[nextIdx].id);
        } else if (aPressed && !this.stampBtn.disabled) {
          this.stampSelectedPassage();
        }
      } else if (aPressed && !this.finalAuditBtn.disabled) {
        this.runFinalCaseAudit();
      }
    } else if (this.phase === 'case_report' && aPressed) {
      this.nextCaseBtn.click();
    } else if (this.phase === 'final_report' && aPressed) {
      this.playAgainBtn.click();
    }
  }

  private updateMuteButtons(): void {
    const muted = this.audio.isMuted();
    this.titleMuteBtn.textContent = muted ? 'Audio: OFF' : 'Audio: ON';
    this.muteBtn.textContent = muted ? 'OFF' : 'SFX';
  }

  public startNewRun(): void {
    this.score = 0;
    this.streak = 0;
    this.lives = 3;
    this.caseResults.clear();
    this.lastStamp = null;

    this.titleScreen.classList.add('hidden');
    this.caseReportModal.classList.add('hidden');
    this.finalReportModal.classList.add('hidden');
    this.gameScreen.classList.remove('hidden');

    this.audio.playPaperRustle();
    this.loadCase(0);
  }

  private loadCase(index: number): void {
    this.caseIndex = Math.max(0, Math.min(AUDIT_CASES.length - 1, index));
    this.phase = 'playing';
    this.resolutions.clear();
    this.draftOptionId = null;
    this.draftCitationId = null;

    const current = this.getCurrentCase();
    this.selectedPassageId = current.passages[0]?.id ?? null;

    this.hudScale.resize();
    this.updateScaleFromCaseState(true);
    this.hudScale.triggerScan('#C42432');
    this.audio.playScannerSweep();

    this.renderCaseHeader();
    this.renderSourcePanel();
    this.renderDraftPanel();
    this.renderWorkbench();
    this.updateHudStats();
  }

  private getCurrentCase(): CaseData {
    return AUDIT_CASES[this.caseIndex];
  }

  private getSelectedPassage(): FlaggedPassage | null {
    if (!this.selectedPassageId) return null;
    return this.getCurrentCase().passages.find((p) => p.id === this.selectedPassageId) ?? null;
  }

  private computeCaseIntegrity(): number {
    const current = this.getCurrentCase();
    if (!current.passages.length) return 100;

    let total = 0;
    for (const p of current.passages) {
      const res = this.resolutions.get(p.id);
      if (res) {
        total += res.passageScore;
      } else {
        // Unresolved passages drag integrity down based on flag severity
        total += p.flagKind === 'lift' ? 12 : 36;
      }
    }
    return Math.round(total / current.passages.length);
  }

  private updateScaleFromCaseState(immediate = false): void {
    const current = this.getCurrentCase();
    const integrity = this.computeCaseIntegrity();
    let riskCount = 0;
    let verifiedCount = 0;

    for (const p of current.passages) {
      const res = this.resolutions.get(p.id);
      if (!res) {
        riskCount++;
      } else if (res.status === 'verified' || res.status === 'quoted') {
        verifiedCount++;
      } else {
        riskCount++;
      }
    }

    this.hudScale.setMetrics(integrity, riskCount, verifiedCount, immediate);
  }

  private renderCaseHeader(): void {
    const c = this.getCurrentCase();
    this.caseKicker.textContent = `CASE ${c.caseNumber} / ${AUDIT_CASES.length} · ${c.discipline} · ${c.difficulty}`;
    this.caseTitle.textContent = c.topic;
  }

  private updateHudStats(): void {
    this.hudScore.textContent = String(this.score);
    this.hudStreak.textContent = String(this.streak);
  }

  private renderSourcePanel(): void {
    const c = this.getCurrentCase();
    const activePassage = this.getSelectedPassage();
    const activeRes = activePassage ? this.resolutions.get(activePassage.id) : undefined;

    this.sourcePub.textContent = c.source.publication;
    this.sourceMetaBar.innerHTML = `
      <span class="meta-item"><strong>AUTHOR</strong>${c.source.author}</span>
      <span class="meta-item"><strong>YEAR</strong>${c.source.year}</span>
      <span class="meta-item"><strong>PAGE</strong>p. ${c.source.page}</span>
      <span class="meta-item"><strong>TITLE</strong>“${c.source.title}”</span>
    `;

    this.sourceBody.innerHTML = '';
    let activeConcept = 'Select a highlighted passage in the Student Draft to inspect its source match.';

    for (const s of c.sourceSentences) {
      const span = document.createElement('span');
      span.className = 'source-sentence';
      span.textContent = `${s.text} `;

      if (activePassage && activePassage.sourceSentenceId === s.id) {
        if (activeRes) {
          span.classList.add(
            activeRes.status === 'verified' || activeRes.status === 'quoted'
              ? 'synced-pass'
              : activeRes.status === 'warning'
              ? 'synced-patch'
              : 'synced-lift'
          );
        } else {
          span.classList.add(activePassage.flagKind === 'lift' ? 'synced-lift' : 'synced-patch');
        }
        if (s.keyConcept) {
          activeConcept = `KEY CONCEPT: ${s.keyConcept}`;
        }
      }
      this.sourceBody.appendChild(span);
    }

    this.conceptBar.textContent = activeConcept;
  }

  private renderDraftPanel(): void {
    const c = this.getCurrentCase();
    this.draftStudent.textContent = `${c.studentName}`;
    this.draftBody.innerHTML = '';

    for (const seg of c.draftSegments) {
      if (seg.type === 'clean') {
        const textNode = document.createTextNode(seg.text ?? '');
        this.draftBody.appendChild(textNode);
        continue;
      }

      const passage = c.passages.find((p) => p.id === seg.passageId);
      if (!passage) continue;

      const res = this.resolutions.get(passage.id);
      const span = document.createElement('span');
      span.className = 'flag-span';
      span.setAttribute('role', 'button');
      span.setAttribute('tabindex', '0');

      const tag = document.createElement('span');
      tag.className = 'inline-tag';

      let bodyText = passage.originalDraftText;
      let citeText = '';
      let citeBad = false;

      if (!res) {
        span.classList.add(passage.flagKind === 'lift' ? 'flag-lift' : 'flag-patch');
        tag.classList.add(passage.flagKind === 'lift' ? 'lift' : 'patch');
        tag.textContent = passage.flagKind === 'lift' ? 'LIFT' : 'PATCHWRITE';
      } else {
        const chosenOpt = passage.options.find((o) => o.id === res.optionId);
        const chosenCit = passage.citations.find((cit) => cit.id === res.citationId);
        bodyText = chosenOpt?.text ?? passage.originalDraftText;
        citeText = chosenCit?.text ?? '';
        citeBad = !res.citationCorrect;

        if (res.status === 'verified') {
          span.classList.add('flag-verified');
          tag.classList.add('pass');
          tag.textContent = 'VERIFIED';
        } else if (res.status === 'quoted') {
          span.classList.add('flag-quoted');
          tag.classList.add('pass');
          tag.textContent = 'CITED QUOTE';
        } else if (res.status === 'warning') {
          span.classList.add('flag-warning');
          tag.classList.add('patch');
          tag.textContent = res.citationCorrect ? 'PATCHWRITE' : 'CITE ERR';
        } else {
          span.classList.add('flag-plagiarized');
          tag.classList.add('lift');
          tag.textContent = 'FLAGGED';
        }
      }

      if (this.selectedPassageId === passage.id) {
        span.classList.add('active');
      }

      span.appendChild(tag);
      span.appendChild(document.createTextNode(bodyText));

      if (citeText) {
        const citeEl = document.createElement('span');
        citeEl.className = `inline-cite${citeBad ? ' bad' : ''}`;
        citeEl.textContent = citeText;
        span.appendChild(citeEl);
      }

      span.addEventListener('click', () => this.selectPassage(passage.id));
      span.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.selectPassage(passage.id);
        }
      });

      this.draftBody.appendChild(span);
    }

    const resolvedCount = this.resolutions.size;
    const totalCount = c.passages.length;
    this.flagProgress.textContent = `${resolvedCount} / ${totalCount} Flagged Passages Stamped`;
    this.finalAuditBtn.disabled = resolvedCount < totalCount;
  }

  private selectPassage(passageId: string): void {
    this.selectedPassageId = passageId;
    const existing = this.resolutions.get(passageId);
    this.draftOptionId = existing?.optionId ?? null;
    this.draftCitationId = existing?.citationId ?? null;

    this.audio.playHighlightClick();
    this.renderSourcePanel();
    this.renderDraftPanel();
    this.renderWorkbench();
  }

  private renderWorkbench(): void {
    const passage = this.getSelectedPassage();
    if (!passage) return;

    const res = this.resolutions.get(passage.id);
    const isLocked = Boolean(res);

    // Diagnostic pill
    this.wbDiagnostic.className = 'diagnostic-pill';
    if (!res) {
      this.wbDiagnostic.classList.add(passage.flagKind === 'lift' ? 'lift' : 'patch');
      this.wbDiagnostic.textContent = passage.diagnostic;
    } else if (res.status === 'verified' || res.status === 'quoted') {
      this.wbDiagnostic.classList.add('pass');
      this.wbDiagnostic.textContent = `STAMPED · ${res.status === 'quoted' ? 'Valid Direct Quote' : 'Genuine Structural Paraphrase'} (${res.passageScore}% Integrity)`;
    } else if (res.status === 'warning') {
      this.wbDiagnostic.classList.add('patch');
      this.wbDiagnostic.textContent = `STAMPED · Needs Revision (${res.passageScore}% Integrity)`;
    } else {
      this.wbDiagnostic.classList.add('lift');
      this.wbDiagnostic.textContent = `STAMPED · Plagiarism Risk Remains (${res.passageScore}% Integrity)`;
    }

    this.wbStepHint.textContent = isLocked
      ? 'Passage Stamped · Click another flag or Run Final Audit'
      : 'Step 1: Choose Rewrite (1–4) · Step 2: Stamp Citation (Q/W/E)';

    // Options grid
    this.optionsGrid.innerHTML = '';
    passage.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-card';
      btn.disabled = isLocked;
      if (this.draftOptionId === opt.id) {
        btn.classList.add('selected');
      }

      const keyBadge = document.createElement('span');
      keyBadge.className = 'option-key';
      keyBadge.textContent = OPTION_KEYS[idx] ?? String(idx + 1);

      const copy = document.createElement('span');
      copy.textContent = opt.text;

      btn.appendChild(keyBadge);
      btn.appendChild(copy);
      btn.addEventListener('click', () => this.selectOption(opt.id));
      this.optionsGrid.appendChild(btn);
    });

    // Citation pills
    this.citationGroup.innerHTML = '';
    const citLabel = document.createElement('span');
    citLabel.className = 'workbench-step-label';
    citLabel.textContent = 'Citation Stamp:';
    this.citationGroup.appendChild(citLabel);

    passage.citations.forEach((cit) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'citation-pill';
      btn.disabled = isLocked;
      btn.textContent = cit.text;
      if (this.draftCitationId === cit.id) {
        btn.classList.add('selected');
      }
      btn.addEventListener('click', () => this.selectCitation(cit.id));
      this.citationGroup.appendChild(btn);
    });

    this.stampBtn.disabled = isLocked || !this.draftOptionId || !this.draftCitationId;
    this.stampBtn.textContent = isLocked ? 'Stamped ✓' : 'Stamp & Verify';

    // Immediate scanner feedback if locked
    if (res) {
      const opt = passage.options.find((o) => o.id === res.optionId);
      const cit = passage.citations.find((c) => c.id === res.citationId);
      this.wbFeedback.classList.remove('hidden', 'pass', 'warn', 'fail');
      this.wbFeedback.classList.add(
        res.status === 'verified' || res.status === 'quoted'
          ? 'pass'
          : res.status === 'warning'
          ? 'warn'
          : 'fail'
      );
      const citeNote = res.citationCorrect
        ? 'Exact citation verified.'
        : `Citation issue: ${cit?.errorReason ?? 'Check author, year, and page.'}`;
      this.wbFeedback.textContent = `${opt?.label ?? 'Audit'}: ${opt?.feedback ?? ''} ${citeNote}`;
    } else {
      this.wbFeedback.classList.add('hidden');
    }
  }

  private selectOption(optionId: string): void {
    const passage = this.getSelectedPassage();
    if (!passage || this.resolutions.has(passage.id)) return;
    this.draftOptionId = optionId;
    this.audio.playHighlightClick();
    this.renderWorkbench();
  }

  private selectCitation(citationId: string): void {
    const passage = this.getSelectedPassage();
    if (!passage || this.resolutions.has(passage.id)) return;
    this.draftCitationId = citationId;
    this.audio.playHighlightClick();
    this.renderWorkbench();
  }

  private stampSelectedPassage(): void {
    const passage = this.getSelectedPassage();
    if (!passage || this.resolutions.has(passage.id)) return;
    if (!this.draftOptionId || !this.draftCitationId) return;

    const chosenOpt = passage.options.find((o) => o.id === this.draftOptionId);
    const chosenCit = passage.citations.find((c) => c.id === this.draftCitationId);
    if (!chosenOpt || !chosenCit) return;

    const isGoodWrite = chosenOpt.verdict === 'paraphrase' || chosenOpt.verdict === 'quote';
    const citationPenalty = chosenCit.isCorrect ? 0 : 25;
    const passageScore = Math.max(0, chosenOpt.integrityDelta - citationPenalty);

    let status: PassageResolution['status'];
    if (isGoodWrite && chosenCit.isCorrect) {
      status = chosenOpt.verdict === 'quote' ? 'quoted' : 'verified';
    } else if (chosenOpt.verdict === 'lift' || chosenOpt.verdict === 'distorted') {
      status = 'plagiarized';
    } else {
      status = 'warning';
    }

    const resolution: PassageResolution = {
      passageId: passage.id,
      optionId: chosenOpt.id,
      citationId: chosenCit.id,
      verdict: chosenOpt.verdict,
      citationCorrect: chosenCit.isCorrect,
      passageScore,
      status,
    };

    this.resolutions.set(passage.id, resolution);

    // Update score, streak, audio, and scale physics
    this.audio.playStampThud(false);
    if (status === 'verified' || status === 'quoted') {
      this.streak += 1;
      this.score += 100 + this.streak * 20;
      this.audio.playSuccessChime();
      this.hudScale.triggerScan('#0D8566');
      this.hudScale.triggerBurst('#0D8566', 14);
      navigator.vibrate?.(15);
    } else if (status === 'warning') {
      this.streak = 0;
      this.score += 40;
      this.audio.playWarningTone();
      this.hudScale.triggerScan('#C96A09');
      this.hudScale.triggerBurst('#C96A09', 10);
    } else {
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      this.audio.playErrorBuzz();
      this.hudScale.triggerScan('#C42432');
      this.hudScale.triggerBurst('#C42432', 10);
    }

    this.updateScaleFromCaseState(false);
    this.updateHudStats();

    // Auto-advance selection to next unresolved flag if one remains
    const current = this.getCurrentCase();
    const nextUnresolved = current.passages.find((p) => !this.resolutions.has(p.id));
    if (nextUnresolved) {
      this.selectedPassageId = nextUnresolved.id;
      this.draftOptionId = null;
      this.draftCitationId = null;
    }

    this.renderSourcePanel();
    this.renderDraftPanel();
    this.renderWorkbench();
  }

  private runFinalCaseAudit(): void {
    const c = this.getCurrentCase();
    if (this.resolutions.size < c.passages.length) return;

    const integrityPercent = this.computeCaseIntegrity();
    const resolutionList = c.passages
      .map((p) => this.resolutions.get(p.id))
      .filter((r): r is PassageResolution => Boolean(r));

    const hasLiftOrDistort = resolutionList.some((r) => r.status === 'plagiarized');
    let stamp: GradeStamp;
    if (integrityPercent >= 85 && !hasLiftOrDistort) {
      stamp = 'PASS';
    } else if (integrityPercent >= 50) {
      stamp = 'REVISE';
    } else {
      stamp = 'PLAGIARIZED';
    }

    const correctCitations = resolutionList.filter((r) => r.citationCorrect).length;
    const bonusPoints = stamp === 'PASS' ? 150 : stamp === 'REVISE' ? 50 : 0;
    this.score += bonusPoints;
    this.lastStamp = stamp;

    const result: CaseResult = {
      caseId: c.id,
      caseNumber: c.caseNumber,
      topic: c.topic,
      stamp,
      integrityPercent,
      pointsEarned: bonusPoints + resolutionList.reduce((acc, r) => acc + r.passageScore, 0),
      citationAccuracy: Math.round((correctCitations / c.passages.length) * 100),
      resolutions: resolutionList,
    };

    this.caseResults.set(c.id, result);
    this.persistCaseOutcome(c.id, stamp);

    this.phase = 'case_report';
    this.updateHudStats();
    this.audio.playCaseVerdict(stamp);
    this.hudScale.triggerScan(stamp === 'PASS' ? '#0D8566' : stamp === 'REVISE' ? '#C96A09' : '#C42432');

    // Populate Case Report Modal
    this.reportKicker.textContent = `CASE ${c.caseNumber} AUDIT COMPLETE · ${c.discipline}`;
    this.reportTitle.textContent = c.topic;

    this.reportStamp.className = `stamp-seal ${stamp}`;
    this.reportStamp.textContent = stamp;

    this.reportIntegrity.textContent = `${integrityPercent}%`;
    this.reportCitations.textContent = `${correctCitations} / ${c.passages.length}`;
    this.reportPoints.textContent = `+${result.pointsEarned}`;

    this.reportFeedbackList.innerHTML = '';
    c.passages.forEach((p, idx) => {
      const res = this.resolutions.get(p.id);
      if (!res) return;
      const opt = p.options.find((o) => o.id === res.optionId);
      const cit = p.citations.find((x) => x.id === res.citationId);

      const item = document.createElement('div');
      const tone =
        res.status === 'verified' || res.status === 'quoted'
          ? 'pass'
          : res.status === 'warning'
          ? 'warn'
          : 'fail';
      item.className = `feedback-item ${tone}`;

      const head = document.createElement('div');
      head.className = 'feedback-item-head';
      head.innerHTML = `<span>PASSAGE ${idx + 1} · ${opt?.label ?? 'Audited'}</span><span>${res.passageScore}%</span>`;

      const body = document.createElement('p');
      const citMsg = res.citationCorrect
        ? `Citation ${cit?.text ?? ''} matches the source.`
        : `Citation ${cit?.text ?? ''} error: ${cit?.errorReason ?? 'Incorrect format.'}`;
      body.textContent = `${opt?.feedback ?? ''} ${citMsg}`;

      item.appendChild(head);
      item.appendChild(body);
      this.reportFeedbackList.appendChild(item);
    });

    this.nextCaseBtn.textContent =
      this.caseIndex + 1 < AUDIT_CASES.length ? 'Next Case →' : 'View Mentor Report →';

    this.caseReportModal.classList.remove('hidden');
  }

  private persistCaseOutcome(caseId: string, stamp: GradeStamp): void {
    const prev = this.saved.completedCases[caseId];
    if (prev !== 'PASS' || stamp === 'PASS') {
      this.saved.completedCases[caseId] = stamp;
    }
    this.saved.bestScore = Math.max(this.saved.bestScore, this.score);
    this.saved.casesPassed = Object.values(this.saved.completedCases).filter((s) => s === 'PASS').length;
    this.updateTitleRecord();
    void saveState('originality_audit_save', this.saved);
  }

  private showFinalReport(): void {
    this.phase = 'final_report';
    const results = AUDIT_CASES.map((c) => this.caseResults.get(c.id)).filter(
      (r): r is CaseResult => Boolean(r)
    );
    const passedCount = results.filter((r) => r.stamp === 'PASS').length;

    let rank = 'Junior Editorial Reviewer';
    let stampText: GradeStamp = 'REVISE';
    if (passedCount === AUDIT_CASES.length) {
      rank = 'Master Integrity Auditor';
      stampText = 'PASS';
    } else if (passedCount >= 3) {
      rank = 'Senior Academic Mentor';
      stampText = 'PASS';
    } else if (passedCount === 0) {
      rank = 'Trainee Auditor';
      stampText = 'PLAGIARIZED';
    }

    this.finalRankTitle.textContent = rank;
    this.finalStamp.className = `stamp-seal ${stampText}`;
    this.finalStamp.textContent = passedCount >= 3 ? 'CERTIFIED' : stampText;

    this.finalScore.textContent = String(this.score);
    this.finalPassed.textContent = `${passedCount} / ${AUDIT_CASES.length}`;
    this.finalBest.textContent = String(Math.max(this.saved.bestScore, this.score));

    this.finalLedger.innerHTML = '';
    for (const r of results) {
      const item = document.createElement('div');
      const tone = r.stamp === 'PASS' ? 'pass' : r.stamp === 'REVISE' ? 'warn' : 'fail';
      item.className = `feedback-item ${tone}`;
      item.innerHTML = `
        <div class="feedback-item-head">
          <span>CASE ${r.caseNumber} · ${r.topic}</span>
          <span>${r.stamp} (${r.integrityPercent}%)</span>
        </div>
        <p>Citation accuracy: ${r.citationAccuracy}% · Earned +${r.pointsEarned} pts.</p>
      `;
      this.finalLedger.appendChild(item);
    }

    this.audio.playCaseVerdict(stampText);
    this.finalReportModal.classList.remove('hidden');
  }

  private getSnapshot(): GameStateSnapshot {
    const current = this.getCurrentCase();
    const screen: 'title' | 'playing' | 'gameover' =
      this.phase === 'title' ? 'title' : this.phase === 'final_report' ? 'gameover' : 'playing';

    return {
      screen,
      phase: this.phase,
      score: this.score,
      lives: this.lives,
      streak: this.streak,
      caseIndex: this.caseIndex,
      totalCases: AUDIT_CASES.length,
      integrityPercent: this.computeCaseIntegrity(),
      resolvedCount: this.resolutions.size,
      totalFlagsInCase: current.passages.length,
      selectedPassageId: this.selectedPassageId,
      draftOptionId: this.draftOptionId,
      draftCitationId: this.draftCitationId,
      lastStamp: this.lastStamp,
      player: {
        rank: this.saved.casesPassed >= 4 ? 'Master Auditor' : 'Writing Mentor',
        casesPassed: this.saved.casesPassed,
        bestScore: Math.max(this.saved.bestScore, this.score),
      },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state(): GameStateSnapshot {
        return self.getSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
        self.renderCanvases();
      },
      pause(): void {
        self.paused = true;
      },
      resume(): void {
        self.paused = false;
      },
      startAudit(): void {
        self.startNewRun();
      },
    };
  }

  private stepSimulation(dt: number): void {
    if (this.phase === 'title') {
      this.titleScale.update(dt);
    } else {
      this.hudScale.update(dt);
    }
  }

  private renderCanvases(): void {
    if (this.phase === 'title') {
      this.titleScale.render();
    } else {
      this.hudScale.render();
    }
  }

  private startLoop(): void {
    const loop = (ts: number) => {
      if (!this.lastFrameTs) this.lastFrameTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastFrameTs) / 1000));
      this.lastFrameTs = ts;

      if (!this.paused) {
        this.pollGamepad(ts);
        this.stepSimulation(dt);
        this.renderCanvases();
      }
      this.rafId = window.requestAnimationFrame(loop);
    };
    this.rafId = window.requestAnimationFrame(loop);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new OriginalityAuditGame();
});
