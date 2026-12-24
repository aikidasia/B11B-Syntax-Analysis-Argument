import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { CASES } from '../cases';
import type { NoirAudio } from '../audio';
import type { DeskScene, DragStringState, LinkedPinCoords } from '../scenes/DeskScene';
import type { CaseData, GameScreen, GameStateSnapshot, SaveData } from '../types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  bestScore: 0,
  casesCleared: 0,
};

export class DeskController {
  private audio: NoirAudio;
  private scene: DeskScene;

  private screen: GameScreen = 'title';
  private caseIndex = 0;
  private score = 0;
  private attempts = 0;
  private correctCount = 0;
  private matchedClaims = new Map<string, string>(); // claimId -> evidenceId
  private selectedClaimId: string | null = null;
  private selectedEvidenceId: string | null = null;
  private reliability = 100;
  private saveData: SaveData = { ...DEFAULT_SAVE };

  private dragState: {
    active: boolean;
    sourceType: 'claim' | 'evidence' | null;
    sourceId: string | null;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    errorFlash: number;
  } = {
    active: false,
    sourceType: null,
    sourceId: null,
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 0,
    errorFlash: 0,
  };

  // Cached DOM references
  private deskUi = document.getElementById('desk-ui')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private titleBest = document.getElementById('title-best')!;
  private verdictOverlay = document.getElementById('verdict-overlay')!;
  private verdictKicker = document.getElementById('verdict-kicker')!;
  private verdictTitle = document.getElementById('verdict-title')!;
  private verdictBias = document.getElementById('verdict-bias')!;
  private verdictSummary = document.getElementById('verdict-summary')!;
  private statReliability = document.getElementById('stat-reliability')!;
  private statAccuracy = document.getElementById('stat-accuracy')!;
  private statScore = document.getElementById('stat-score')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnNextCase = document.getElementById('btn-next-case') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnReset = document.getElementById('btn-reset') as HTMLButtonElement;

  private hudCaseNum = document.getElementById('hud-case-num')!;
  private hudCaseTitle = document.getElementById('hud-case-title')!;
  private hudProgress = document.getElementById('hud-progress')!;
  private hudScore = document.getElementById('hud-score')!;
  private polyBox = document.getElementById('polygraph-box')!;
  private polyLed = document.getElementById('poly-led')!;
  private polyValue = document.getElementById('poly-value')!;
  private polyStatus = document.getElementById('poly-status')!;

  private narratorName = document.getElementById('narrator-name')!;
  private docTag = document.getElementById('doc-tag')!;
  private testimonyBody = document.getElementById('testimony-body')!;
  private evidenceList = document.getElementById('evidence-list')!;
  private citationStrip = document.getElementById('citation-strip')!;
  private citationBadge = document.getElementById('citation-badge')!;
  private citationText = document.getElementById('citation-text')!;
  private controlHint = document.getElementById('control-hint')!;

  private claimElements = new Map<string, HTMLElement>();
  private evidenceElements = new Map<string, HTMLElement>();
  private verdictTimer: number | null = null;
  private joltTimer: number | null = null;
  private unsubscribeAutoSave?: () => void;

  constructor(audio: NoirAudio, scene: DeskScene) {
    this.audio = audio;
    this.scene = scene;
    this.bindStaticControls();
    this.updateDeviceCopy();
    this.loadCase(0, false);
    this.hydrateSave();
  }

  private async hydrateSave(): Promise<void> {
    try {
      const raw = await loadState<SaveData>('unreliable_narrator_save', DEFAULT_SAVE);
      this.saveData = {
        schemaVersion: 1,
        bestScore: Number.isFinite(raw?.bestScore) ? raw.bestScore : 0,
        casesCleared: Number.isFinite(raw?.casesCleared) ? raw.casesCleared : 0,
      };
      this.refreshBestRecordText();
    } catch {
      this.saveData = { ...DEFAULT_SAVE };
    }

    this.unsubscribeAutoSave = registerAutoSave(
      () => ({
        schemaVersion: 1,
        bestScore: Math.max(this.saveData.bestScore, this.score),
        casesCleared: this.saveData.casesCleared,
      }),
      { intervalMs: 12000, key: 'unreliable_narrator_save' }
    );
  }

  private refreshBestRecordText(): void {
    if (this.saveData.bestScore > 0) {
      this.titleBest.textContent = `BEST RECORD: ${this.saveData.bestScore} PTS // CASES SOLVED: ${this.saveData.casesCleared}`;
    } else {
      this.titleBest.textContent = '';
    }
  }

  private updateDeviceCopy(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)')?.matches;
    this.controlHint.textContent = isCoarse ? 'TAP OR DRAG TO LINK' : 'CLICK OR DRAG TO LINK';
  }

  private bindStaticControls(): void {
    this.btnStart.addEventListener('click', () => this.startInvestigation());
    this.btnNextCase.addEventListener('click', () => this.advanceAfterVerdict());

    this.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? 'MUTED' : 'SOUND ON';
    });

    this.btnReset.addEventListener('click', () => {
      this.audio.playRustle();
      this.loadCase(this.caseIndex, true);
    });

    // Global pointer move & up for smooth drag-to-link red string
    window.addEventListener('pointermove', (e) => {
      if (!this.dragState.active) return;
      this.dragState.x2 = e.clientX;
      this.dragState.y2 = e.clientY;
      this.highlightDropTarget(e.clientX, e.clientY);
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.dragState.active) return;
      const dist = Math.hypot(e.clientX - this.dragState.x1, e.clientY - this.dragState.y1);
      const srcType = this.dragState.sourceType;
      const srcId = this.dragState.sourceId;
      this.dragState.active = false;
      this.clearDropHighlights();

      if (dist > 28 && srcType && srcId) {
        const target = this.findDropTarget(e.clientX, e.clientY, srcType);
        if (target) {
          if (srcType === 'claim') {
            this.attemptPair(srcId, target);
          } else {
            this.attemptPair(target, srcId);
          }
        }
      }
    });

    // Keyboard controls for accessibility and desktop speed
    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? 'MUTED' : 'SOUND ON';
        return;
      }

      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startInvestigation();
        return;
      }

      if ((this.screen === 'verdict' || this.screen === 'gameover') && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.advanceAfterVerdict();
        return;
      }

      if (this.screen !== 'playing') return;
      const c = this.currentCase();

      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const idx = Number(e.key) - 1;
        const claim = c.claims[idx];
        if (claim) this.handleClaimClick(claim.id);
      } else if (['q', 'w', 'e', 'r', 'Q', 'W', 'E', 'R'].includes(e.key)) {
        const idx = 'qwer'.indexOf(e.key.toLowerCase());
        const ev = c.evidence[idx];
        if (ev) this.handleEvidenceClick(ev.id);
      } else if (e.key === 'Escape') {
        this.selectedClaimId = null;
        this.selectedEvidenceId = null;
        this.refreshSelectionStyles();
      }
    });
  }

  startInvestigation(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playRustle();
    this.score = 0;
    this.attempts = 0;
    this.correctCount = 0;
    this.screen = 'playing';
    this.titleOverlay.classList.add('hidden');
    this.verdictOverlay.classList.add('hidden');
    this.deskUi.classList.remove('hidden');
    this.loadCase(0, false);
    this.updateHud();
  }

  startCaseByIndex(index: number): void {
    const safeIdx = Math.max(0, Math.min(CASES.length - 1, index));
    this.screen = 'playing';
    this.titleOverlay.classList.add('hidden');
    this.verdictOverlay.classList.add('hidden');
    this.deskUi.classList.remove('hidden');
    this.loadCase(safeIdx, false);
  }

  private currentCase(): CaseData {
    return CASES[this.caseIndex];
  }

  private loadCase(index: number, keepScore: boolean): void {
    if (this.verdictTimer !== null) {
      window.clearTimeout(this.verdictTimer);
      this.verdictTimer = null;
    }
    this.caseIndex = index;
    if (!keepScore && index === 0) {
      this.score = 0;
    }
    this.matchedClaims.clear();
    this.selectedClaimId = null;
    this.selectedEvidenceId = null;
    this.reliability = 100;
    this.claimElements.clear();
    this.evidenceElements.clear();

    const c = this.currentCase();
    this.hudCaseNum.textContent = c.numberLabel;
    this.hudCaseTitle.textContent = c.title;
    this.narratorName.textContent = `${c.narratorName} — ${c.narratorRole}`;
    this.docTag.textContent = c.documentType;

    // Render Testimony Paragraph with clickable glowing claims
    this.testimonyBody.innerHTML = '';
    for (const seg of c.segments) {
      if (!seg.claimId) {
        this.testimonyBody.appendChild(document.createTextNode(seg.text));
      } else {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'claim-btn';
        btn.dataset.claimId = seg.claimId;
        btn.innerHTML = `<span class="claim-tag">${seg.claimCode ?? '•'}</span>${seg.text}`;

        btn.addEventListener('click', () => this.handleClaimClick(seg.claimId!));
        btn.addEventListener('pointerdown', (e) => {
          if (this.screen !== 'playing' || this.matchedClaims.has(seg.claimId!)) return;
          const rect = btn.getBoundingClientRect();
          this.dragState = {
            active: true,
            sourceType: 'claim',
            sourceId: seg.claimId!,
            x1: rect.right - 10,
            y1: rect.top + rect.height / 2,
            x2: e.clientX,
            y2: e.clientY,
            errorFlash: 0,
          };
        });

        this.testimonyBody.appendChild(btn);
        this.claimElements.set(seg.claimId, btn);
      }
    }

    // Render Margin Evidence Cards
    this.evidenceList.innerHTML = '';
    for (const ev of c.evidence) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'evidence-card';
      card.dataset.evidenceId = ev.id;
      card.style.transform = `rotate(${ev.tiltDeg}deg)`;

      const pinSrc =
        ev.pinVariant === 'red'
          ? 'assets/sprites/pin_red.png'
          : 'assets/sprites/pin_brass.png';

      card.innerHTML = `
        <img class="card-pin" src="${pinSrc}" alt="" />
        <div class="card-top">
          <span class="card-source">${ev.source}</span>
          <span class="card-type">${ev.category}</span>
        </div>
        <div class="card-text">${ev.text}</div>
        <div class="seal-badge">
          <span class="seal-label">VERIFIED</span>
          <img src="assets/sprites/seal_stamp.png" alt="" />
        </div>
      `;

      card.addEventListener('click', () => this.handleEvidenceClick(ev.id));
      card.addEventListener('pointerdown', (e) => {
        if (this.screen !== 'playing' || this.isEvidenceMatched(ev.id)) return;
        const rect = card.getBoundingClientRect();
        this.dragState = {
          active: true,
          sourceType: 'evidence',
          sourceId: ev.id,
          x1: rect.left + 22,
          y1: rect.top + 8,
          x2: e.clientX,
          y2: e.clientY,
          errorFlash: 0,
        };
      });

      this.evidenceList.appendChild(card);
      this.evidenceElements.set(ev.id, card);
    }

    this.setCitation(
      'default',
      'INVESTIGATE',
      'Select a glowing claim, then click or drag to the margin clue that contradicts it.'
    );
    this.updateHud();
  }

  private isEvidenceMatched(evId: string): boolean {
    for (const matchedEv of this.matchedClaims.values()) {
      if (matchedEv === evId) return true;
    }
    return false;
  }

  private handleClaimClick(claimId: string): void {
    if (this.screen !== 'playing' || this.matchedClaims.has(claimId)) return;
    this.audio.unlockAndStartBgm();
    this.audio.playPin();

    if (this.selectedClaimId === claimId) {
      this.selectedClaimId = null;
      this.refreshSelectionStyles();
      return;
    }

    this.selectedClaimId = claimId;
    if (this.selectedEvidenceId) {
      this.attemptPair(claimId, this.selectedEvidenceId);
    } else {
      const claim = this.currentCase().claims.find((cl) => cl.id === claimId);
      if (claim) {
        this.setCitation(
          'default',
          `CLAIM ${claim.code}`,
          'Now pick the margin clue or witness reaction that directly contradicts this statement.'
        );
      }
      this.refreshSelectionStyles();
    }
  }

  private handleEvidenceClick(evidenceId: string): void {
    if (this.screen !== 'playing' || this.isEvidenceMatched(evidenceId)) return;
    this.audio.unlockAndStartBgm();
    this.audio.playPin();

    if (this.selectedClaimId) {
      this.attemptPair(this.selectedClaimId, evidenceId);
      return;
    }

    this.selectedEvidenceId = this.selectedEvidenceId === evidenceId ? null : evidenceId;
    if (this.selectedEvidenceId) {
      this.setCitation(
        'default',
        'CLUE PINNED',
        'Now click the highlighted claim in the testimony that this clue contradicts.'
      );
    }
    this.refreshSelectionStyles();
  }

  private attemptPair(claimId: string, evidenceId: string): void {
    if (this.matchedClaims.has(claimId) || this.isEvidenceMatched(evidenceId)) return;

    const c = this.currentCase();
    const claim = c.claims.find((cl) => cl.id === claimId);
    const ev = c.evidence.find((e) => e.id === evidenceId);
    if (!claim || !ev) return;

    this.attempts += 1;

    if (claim.matchingEvidenceId === ev.id) {
      // Correct contradiction!
      this.correctCount += 1;
      this.matchedClaims.set(claim.id, ev.id);
      this.selectedClaimId = null;
      this.selectedEvidenceId = null;

      const total = c.claims.length;
      const found = this.matchedClaims.size;
      this.reliability = Math.max(0, Math.round(((total - found) / total) * 100));
      this.score += 150;

      // Apply verified classes & custom seal text
      const claimEl = this.claimElements.get(claim.id);
      const evEl = this.evidenceElements.get(ev.id);
      claimEl?.classList.remove('selected');
      claimEl?.classList.add('verified');
      if (evEl) {
        evEl.classList.remove('selected');
        evEl.classList.add('verified');
        const label = evEl.querySelector('.seal-label');
        if (label) label.textContent = claim.sealText;
      }

      // Tactile jolt: alarm + stamp + workspace vibration + paper scraps scatter
      this.audio.playAlarm();
      window.setTimeout(() => this.audio.playStamp(), 140);
      if (navigator.vibrate) navigator.vibrate([25, 30, 40]);

      const impactRect = evEl?.getBoundingClientRect();
      const ix = impactRect ? impactRect.left + impactRect.width * 0.72 : window.innerWidth * 0.7;
      const iy = impactRect ? impactRect.top + impactRect.height * 0.5 : window.innerHeight * 0.5;
      this.scene.triggerContradictionJolt(ix, iy);
      this.triggerWorkspaceJolt();

      this.setCitation('verified', claim.sealText, claim.citationText);
      this.updateHud();

      if (found >= total) {
        this.saveProgress();
        this.verdictTimer = window.setTimeout(() => this.showCaseVerdict(), 1150);
      }
    } else {
      // Wrong pairing — gentle feedback + helpful literary hint
      this.audio.playWrong();
      this.scene.triggerWrongPulse();
      this.selectedClaimId = null;
      this.selectedEvidenceId = null;
      this.refreshSelectionStyles();

      const evEl = this.evidenceElements.get(ev.id);
      if (evEl) {
        evEl.classList.remove('wrong-shake');
        void evEl.offsetWidth;
        evEl.classList.add('wrong-shake');
      }

      const hintMsg = ev.isRedHerring && ev.redHerringHint ? ev.redHerringHint : claim.wrongHint;
      this.setCitation('hint', 'CHECK CLUE', hintMsg);
    }
  }

  private triggerWorkspaceJolt(): void {
    this.deskUi.classList.remove('workspace-jolt');
    this.polyBox.classList.remove('alarm-flash');
    void this.deskUi.offsetWidth;
    this.deskUi.classList.add('workspace-jolt');
    this.polyBox.classList.add('alarm-flash');

    if (this.joltTimer !== null) window.clearTimeout(this.joltTimer);
    this.joltTimer = window.setTimeout(() => {
      this.deskUi.classList.remove('workspace-jolt');
      this.polyBox.classList.remove('alarm-flash');
    }, 520);
  }

  private showCaseVerdict(): void {
    const c = this.currentCase();
    const isFinal = this.caseIndex >= CASES.length - 1;
    this.screen = isFinal ? 'gameover' : 'verdict';
    this.audio.playComplete();

    const accuracy =
      this.attempts > 0 ? Math.round((this.correctCount / this.attempts) * 100) : 100;

    this.verdictKicker.textContent = isFinal
      ? 'ALL CASES CLOSED // FINAL DOSSIER'
      : `${c.numberLabel} VERIFIED // POLYGRAPH LOCKED`;
    this.verdictTitle.textContent = isFinal
      ? 'INVESTIGATION COMPLETE'
      : `${c.narratorName}: UNRELIABLE`;
    this.verdictBias.textContent = c.biasType;
    this.verdictSummary.textContent = c.biasSummary;
    this.statReliability.textContent = `RELIABILITY: ${this.reliability}%`;
    this.statAccuracy.textContent = `ACCURACY: ${accuracy}%`;
    this.statScore.textContent = `TOTAL SCORE: ${this.score}`;
    this.btnNextCase.textContent = isFinal ? 'PLAY AGAIN' : 'NEXT CASE';

    this.verdictOverlay.classList.remove('hidden');
  }

  private advanceAfterVerdict(): void {
    this.audio.playRustle();
    this.verdictOverlay.classList.add('hidden');

    if (this.caseIndex < CASES.length - 1) {
      this.screen = 'playing';
      this.loadCase(this.caseIndex + 1, true);
    } else {
      this.score = 0;
      this.attempts = 0;
      this.correctCount = 0;
      this.screen = 'playing';
      this.loadCase(0, false);
    }
  }

  private async saveProgress(): Promise<void> {
    const updatedBest = Math.max(this.saveData.bestScore, this.score);
    const updatedCleared = Math.max(this.saveData.casesCleared, this.caseIndex + 1);
    this.saveData = {
      schemaVersion: 1,
      bestScore: updatedBest,
      casesCleared: updatedCleared,
    };
    this.refreshBestRecordText();
    try {
      await saveState('unreliable_narrator_save', this.saveData);
    } catch {
      // Ignore storage errors in restricted previews
    }
  }

  private setCitation(mode: 'default' | 'hint' | 'verified', badge: string, text: string): void {
    this.citationStrip.classList.remove('hint', 'verified');
    if (mode !== 'default') this.citationStrip.classList.add(mode);
    this.citationBadge.textContent = badge;
    this.citationText.textContent = text;
  }

  private refreshSelectionStyles(): void {
    for (const [id, el] of this.claimElements) {
      el.classList.toggle('selected', id === this.selectedClaimId);
    }
    for (const [id, el] of this.evidenceElements) {
      el.classList.toggle('selected', id === this.selectedEvidenceId);
    }
  }

  private updateHud(): void {
    const c = this.currentCase();
    const found = this.matchedClaims.size;
    const total = c.claims.length;

    this.hudProgress.textContent = `${found} / ${total} FLAGGED`;
    this.hudScore.textContent = `SCORE ${this.score}`;
    this.polyValue.textContent = `${this.reliability}%`;

    this.polyLed.classList.remove('warn', 'danger');
    this.polyValue.classList.remove('warn', 'danger');

    if (this.reliability <= 35) {
      this.polyLed.classList.add('danger');
      this.polyValue.classList.add('danger');
      this.polyStatus.textContent = this.reliability === 0 ? 'UNRELIABLE' : 'HIGH BIAS';
    } else if (this.reliability <= 70) {
      this.polyLed.classList.add('warn');
      this.polyValue.classList.add('warn');
      this.polyStatus.textContent = 'SUSPECT';
    } else {
      this.polyStatus.textContent = 'RELIABLE?';
    }
  }

  private findDropTarget(x: number, y: number, srcType: 'claim' | 'evidence'): string | null {
    const map = srcType === 'claim' ? this.evidenceElements : this.claimElements;
    for (const [id, el] of map) {
      const r = el.getBoundingClientRect();
      if (x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8) {
        return id;
      }
    }
    return null;
  }

  private highlightDropTarget(x: number, y: number): void {
    this.clearDropHighlights();
    if (!this.dragState.sourceType) return;
    const targetId = this.findDropTarget(x, y, this.dragState.sourceType);
    if (!targetId) return;
    const map =
      this.dragState.sourceType === 'claim' ? this.evidenceElements : this.claimElements;
    map.get(targetId)?.classList.add('drop-target');
  }

  private clearDropHighlights(): void {
    for (const el of this.evidenceElements.values()) el.classList.remove('drop-target');
    for (const el of this.claimElements.values()) el.classList.remove('drop-target');
  }

  // Geometry bridge for DeskScene red strings
  getLinkedPinCoords(): LinkedPinCoords[] {
    if (this.screen === 'title') return [];
    const list: LinkedPinCoords[] = [];
    for (const [claimId, evId] of this.matchedClaims) {
      const cEl = this.claimElements.get(claimId);
      const eEl = this.evidenceElements.get(evId);
      if (!cEl || !eEl) continue;
      const cr = cEl.getBoundingClientRect();
      const er = eEl.getBoundingClientRect();
      list.push({
        x1: cr.right - 8,
        y1: cr.top + cr.height * 0.5,
        x2: er.left + 22,
        y2: er.top + 8,
        verified: true,
      });
    }
    return list;
  }

  getDragStringState(): DragStringState {
    return {
      active: this.dragState.active,
      x1: this.dragState.x1,
      y1: this.dragState.y1,
      x2: this.dragState.x2,
      y2: this.dragState.y2,
      errorFlash: this.dragState.errorFlash,
    };
  }

  getReliability(): number {
    return this.reliability;
  }

  handleGamepadAction(action: 'claimNext' | 'evNext' | 'confirm' | 'cancel'): void {
    if (this.screen === 'title' && action === 'confirm') {
      this.startInvestigation();
      return;
    }
    if ((this.screen === 'verdict' || this.screen === 'gameover') && action === 'confirm') {
      this.advanceAfterVerdict();
      return;
    }
    if (this.screen !== 'playing') return;

    const c = this.currentCase();
    const openClaims = c.claims.filter((cl) => !this.matchedClaims.has(cl.id));
    const openEv = c.evidence.filter((ev) => !this.isEvidenceMatched(ev.id));

    if (action === 'claimNext' && openClaims.length > 0) {
      const idx = openClaims.findIndex((cl) => cl.id === this.selectedClaimId);
      this.selectedClaimId = openClaims[(idx + 1) % openClaims.length].id;
      this.audio.playPin();
      this.refreshSelectionStyles();
    } else if (action === 'evNext' && openEv.length > 0) {
      const idx = openEv.findIndex((ev) => ev.id === this.selectedEvidenceId);
      this.selectedEvidenceId = openEv[(idx + 1) % openEv.length].id;
      this.audio.playPin();
      this.refreshSelectionStyles();
    } else if (action === 'confirm' && this.selectedClaimId && this.selectedEvidenceId) {
      this.attemptPair(this.selectedClaimId, this.selectedEvidenceId);
    } else if (action === 'cancel') {
      this.selectedClaimId = null;
      this.selectedEvidenceId = null;
      this.refreshSelectionStyles();
    }
  }

  getStateSnapshot(): GameStateSnapshot {
    const c = this.currentCase();
    return {
      screen: this.screen,
      score: this.score,
      lives: 3,
      caseIndex: this.caseIndex,
      totalCases: CASES.length,
      reliability: this.reliability,
      matchedCount: this.matchedClaims.size,
      totalContradictions: c.claims.length,
      attempts: this.attempts,
      correctCount: this.correctCount,
      selectedClaimId: this.selectedClaimId,
      selectedEvidenceId: this.selectedEvidenceId,
      player: { x: 0, y: 0 },
    };
  }

  dispose(): void {
    this.unsubscribeAutoSave?.();
  }
}
