import { BLUEPRINTS, CONNECTORS, formatClauseForSlot, getPieceById } from './blueprints';
import type {
  BlueprintLevel,
  BridgeClass,
  ConnectorId,
  GamePhase,
  JointVisualState,
} from './types';

export interface StudioUICallbacks {
  onStartNew: () => void;
  onContinue: () => void;
  onClassifyAnswer: (choice: BridgeClass) => void;
  onPieceClicked: (pieceId: string) => void;
  onPieceDroppedOnCanvas: (pieceId: string, clientX: number, clientY: number) => void;
  onSelectConnector: (jointIndex: number, connector: ConnectorId) => void;
  onToggleScanner: () => void;
  onResetSpan: () => void;
  onRunStressTest: () => void;
  onNextBlueprint: () => void;
  onSelectBlueprint: (index: number) => void;
  onToggleMute: () => void;
}

export class StudioUI {
  private cb: StudioUICallbacks;

  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnContinue = document.getElementById('btn-continue') as HTMLButtonElement;

  private hudTop = document.getElementById('hud-top')!;
  private hudBpCode = document.getElementById('hud-bp-code')!;
  private hudBpName = document.getElementById('hud-bp-name')!;
  private hudBpClass = document.getElementById('hud-bp-class')!;
  private hudLoad = document.getElementById('hud-load')!;
  private hudBadges = document.getElementById('hud-badges')!;
  private hudTitanium = document.getElementById('hud-titanium')!;
  private btnScanTop = document.getElementById('btn-scan-top') as HTMLButtonElement;
  private btnBlueprints = document.getElementById('btn-blueprints') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private statusBanner = document.getElementById('status-banner')!;
  private statusText = document.getElementById('status-text')!;
  private statusCta = document.getElementById('status-cta') as HTMLButtonElement;

  private hudBottom = document.getElementById('hud-bottom')!;
  private phaseClassify = document.getElementById('phase-classify')!;
  private classifySentence = document.getElementById('classify-sentence')!;
  private phaseAssemble = document.getElementById('phase-assemble')!;
  private assembleGoal = document.getElementById('assemble-goal')!;
  private assembledSentence = document.getElementById('assembled-sentence')!;
  private pieceTray = document.getElementById('piece-tray')!;
  private btnResetSpan = document.getElementById('btn-reset-span') as HTMLButtonElement;
  private btnStressTest = document.getElementById('btn-stress-test') as HTMLButtonElement;

  private jointPopover = document.getElementById('joint-popover')!;
  private popoverLabel = document.getElementById('popover-label')!;
  private popoverOptions = document.getElementById('popover-options')!;
  private popoverClose = document.getElementById('popover-close') as HTMLButtonElement;

  private modalOverlay = document.getElementById('modal-overlay')!;
  private modalKicker = document.getElementById('modal-kicker')!;
  private modalTitle = document.getElementById('modal-title')!;
  private modalDesc = document.getElementById('modal-desc')!;
  private modalBpGrid = document.getElementById('modal-bp-grid')!;
  private btnModalClose = document.getElementById('btn-modal-close') as HTMLButtonElement;

  private activePopoverJoint = -1;
  private statusCtaMode: 'next' | 'retry' | 'none' = 'none';

  constructor(callbacks: StudioUICallbacks) {
    this.cb = callbacks;
    this.bindEvents();
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => this.cb.onStartNew());
    this.btnContinue.addEventListener('click', () => this.cb.onContinue());

    const classifyBtns = this.phaseClassify.querySelectorAll<HTMLButtonElement>('.classify-btn');
    classifyBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cls = btn.dataset.class as BridgeClass | undefined;
        if (cls) this.cb.onClassifyAnswer(cls);
      });
    });

    this.btnScanTop.addEventListener('click', () => this.cb.onToggleScanner());
    this.btnResetSpan.addEventListener('click', () => this.cb.onResetSpan());
    this.btnStressTest.addEventListener('click', () => this.cb.onRunStressTest());
    this.btnMute.addEventListener('click', () => this.cb.onToggleMute());

    this.statusCta.addEventListener('click', () => {
      if (this.statusCtaMode === 'next') this.cb.onNextBlueprint();
      else if (this.statusCtaMode === 'retry') this.cb.onResetSpan();
    });

    this.popoverClose.addEventListener('click', () => this.closeJointPopover());

    this.btnBlueprints.addEventListener('click', () => {
      this.modalOverlay.classList.add('open');
    });
    this.btnModalClose.addEventListener('click', () => {
      this.modalOverlay.classList.remove('open');
    });
    this.modalOverlay.addEventListener('click', (e) => {
      if (e.target === this.modalOverlay) {
        this.modalOverlay.classList.remove('open');
      }
    });
  }

  setHasSaveData(hasSave: boolean): void {
    this.btnContinue.classList.toggle('hidden', !hasSave);
  }

  setMuted(muted: boolean): void {
    this.btnMute.textContent = muted ? 'MUTED' : 'AUDIO ON';
  }

  showBanner(
    kind: 'info' | 'error' | 'titanium' | 'success',
    text: string,
    cta?: { label: string; mode: 'next' | 'retry' }
  ): void {
    this.statusBanner.className = `status-banner ${kind} interactive`;
    this.statusText.textContent = text;
    if (cta) {
      this.statusCtaMode = cta.mode;
      this.statusCta.textContent = cta.label;
      this.statusCta.className = `cad-btn ${cta.mode === 'next' ? 'success' : 'danger'}`;
    } else {
      this.statusCtaMode = 'none';
      this.statusCta.className = 'cad-btn hidden';
    }
  }

  hideBanner(): void {
    this.statusBanner.classList.add('hidden');
    this.statusCtaMode = 'none';
  }

  openJointPopover(
    bp: BlueprintLevel,
    jointIndex: number,
    currentConnector: ConnectorId,
    screenX: number,
    screenY: number,
    isFractured: boolean
  ): void {
    const spec = bp.joints[jointIndex];
    if (!spec) return;
    this.activePopoverJoint = jointIndex;
    this.popoverLabel.textContent = isFractured
      ? `REPAIR FRACTURE J${jointIndex + 1} → FUSE TITANIUM`
      : `JOINT J${jointIndex + 1} • SELECT PUNCTUATION`;

    this.popoverOptions.innerHTML = '';
    for (const optId of spec.options) {
      const meta = CONNECTORS[optId];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `joint-opt${optId === currentConnector ? ' current' : ''}`;
      btn.innerHTML = `<span class="opt-sym">${meta.symbol}</span><span class="opt-sub">${meta.shortDesc}</span>`;
      btn.addEventListener('click', () => {
        this.cb.onSelectConnector(jointIndex, optId);
        this.closeJointPopover();
      });
      this.popoverOptions.appendChild(btn);
    }

    this.jointPopover.classList.add('open');
    const popW = Math.min(330, window.innerWidth * 0.92);
    const popH = this.jointPopover.offsetHeight || 190;
    const left = Math.max(12, Math.min(window.innerWidth - popW - 12, screenX - popW * 0.5));
    const top = Math.max(66, Math.min(window.innerHeight - popH - 12, screenY - popH - 36));
    this.jointPopover.style.left = `${Math.round(left)}px`;
    this.jointPopover.style.top = `${Math.round(top)}px`;
  }

  closeJointPopover(): void {
    this.activePopoverJoint = -1;
    this.jointPopover.classList.remove('open');
  }

  getActivePopoverJoint(): number {
    return this.activePopoverJoint;
  }

  openVictoryModal(totalLoad: number, badgesCount: number, titaniumRepairs: number): void {
    this.modalKicker.textContent = 'ALL 4 BRIDGE CLASSES CERTIFIED';
    this.modalTitle.textContent = 'MASTER PROSE ARCHITECT!';
    this.modalDesc.textContent = `Total Load Capacity: ${totalLoad}t • Mastery Badges: ${badgesCount}/${BLUEPRINTS.length} • Titanium Repairs: ${titaniumRepairs}. Select any blueprint below to re-engineer or optimize.`;
    this.modalOverlay.classList.add('open');
  }

  render(state: {
    phase: GamePhase;
    blueprint: BlueprintLevel;
    placedIds: (string | null)[];
    jointConnectors: ConnectorId[];
    jointStates: JointVisualState[];
    selectedPieceId: string | null;
    scannerActive: boolean;
    totalLoad: number;
    completedIds: string[];
    titaniumRepairs: number;
  }): void {
    const isTitle = state.phase === 'title';
    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.hudTop.classList.toggle('hidden', isTitle);
    this.hudBottom.classList.toggle('hidden', isTitle);

    if (isTitle) {
      this.closeJointPopover();
      this.hideBanner();
      return;
    }

    // Top CAD Title-Block
    this.hudBpCode.textContent = state.blueprint.code;
    this.hudBpName.textContent = state.blueprint.title;
    this.hudBpClass.textContent = state.blueprint.classLabel;
    this.hudLoad.textContent = `${state.totalLoad}t`;
    this.hudBadges.textContent = `${state.completedIds.length}/${BLUEPRINTS.length}`;
    this.hudTitanium.textContent = String(state.titaniumRepairs);

    this.btnScanTop.classList.toggle('active-scan', state.scannerActive);
    this.btnScanTop.textContent = state.scannerActive ? 'SCAN: ON' : 'SCANNER';

    // Phase 1 vs Phase 2 console
    const isClassify = state.phase === 'classify';
    this.phaseClassify.classList.toggle('hidden', !isClassify);
    this.phaseAssemble.classList.toggle('hidden', isClassify);

    if (isClassify) {
      this.classifySentence.textContent = `"${state.blueprint.classifySentence}"`;
    } else {
      this.assembleGoal.textContent = state.blueprint.goalPrompt;
      this.renderAssembledSentence(state.blueprint, state.placedIds, state.jointConnectors, state.jointStates);
      this.renderPieceTray(state.blueprint, state.placedIds, state.selectedPieceId, state.phase);

      const canTest = state.phase === 'assemble';
      this.btnStressTest.disabled = !canTest;
      this.btnResetSpan.disabled = state.phase === 'testing';
    }

    this.renderBlueprintModal(state.blueprint.index, state.completedIds);
  }

  private renderAssembledSentence(
    bp: BlueprintLevel,
    placedIds: (string | null)[],
    jointConnectors: ConnectorId[],
    jointStates: JointVisualState[]
  ): void {
    const parts: string[] = [];
    for (let i = 0; i < bp.slotTypes.length; i++) {
      const piece = getPieceById(bp, placedIds[i]);
      if (piece) {
        const cls = piece.type === 'independent' ? 'ind-txt' : 'dep-txt';
        parts.push(`<span class="${cls}">${formatClauseForSlot(piece, i)}</span>`);
      } else {
        const label = bp.slotTypes[i] === 'independent' ? '[BLUE INDEPENDENT]' : '[AMBER DEPENDENT]';
        parts.push(`<span style="color:#64748b">${label}</span>`);
      }

      if (i < bp.joints.length) {
        const conn = jointConnectors[i] ?? 'gap';
        const meta = CONNECTORS[conn];
        const js = jointStates[i] ?? 'idle';
        const puncCls =
          js === 'titanium'
            ? 'punc-txt titanium'
            : js === 'fractured' || conn === 'gap'
              ? 'punc-txt bad'
              : 'punc-txt';
        const display = conn === 'none' ? '∅' : meta.symbol;
        parts.push(`<span class="${puncCls}">${display}</span>`);
      }
    }
    this.assembledSentence.innerHTML = parts.join(' ') + '.';
  }

  private renderPieceTray(
    bp: BlueprintLevel,
    placedIds: (string | null)[],
    selectedPieceId: string | null,
    phase: GamePhase
  ): void {
    this.pieceTray.innerHTML = '';
    const isInteractive = phase === 'assemble';

    for (const piece of bp.pieces) {
      const isPlaced = placedIds.includes(piece.id);
      const isSelected = selectedPieceId === piece.id;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `clause-chip ${piece.type}${isPlaced ? ' placed' : ''}${isSelected ? ' selected' : ''}`;
      chip.disabled = !isInteractive || isPlaced;
      chip.draggable = isInteractive && !isPlaced;

      const badgeText = piece.type === 'independent' ? 'IND' : 'DEP';
      chip.innerHTML = `<span class="chip-badge">${badgeText}</span><span>${piece.text}</span>`;

      chip.addEventListener('click', () => {
        if (!isPlaced && isInteractive) {
          this.cb.onPieceClicked(piece.id);
        }
      });

      chip.addEventListener('dragend', (ev) => {
        if (!isPlaced && isInteractive && (ev.clientX !== 0 || ev.clientY !== 0)) {
          this.cb.onPieceDroppedOnCanvas(piece.id, ev.clientX, ev.clientY);
        }
      });

      this.pieceTray.appendChild(chip);
    }
  }

  private renderBlueprintModal(currentIndex: number, completedIds: string[]): void {
    if (!this.modalOverlay.classList.contains('open')) return;
    if (this.modalTitle.textContent === 'BLUEPRINT CATALOG') {
      this.modalKicker.textContent = 'STUDIO ARCHIVE • GRADE 6–8';
      this.modalDesc.textContent =
        'Jump to any bridge blueprint across all four sentence classes (Simple, Compound, Complex, Compound-Complex).';
    }

    this.modalBpGrid.innerHTML = '';
    for (const bp of BLUEPRINTS) {
      const done = completedIds.includes(bp.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `bp-item${done ? ' completed' : ''}${bp.index === currentIndex ? ' current' : ''}`;
      btn.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-family:'Space Mono',monospace;font-size:11px;color:#38bdf8;">${bp.code} • ${bp.classLabel}</span>
          <span style="font-size:11px;color:${done ? '#34d399' : '#94a3b8'};">${done ? '★ ' + bp.badgeName : '+' + bp.loadBonus + 't'}</span>
        </div>
        <div style="font-weight:700;font-size:15px;">${bp.title}</div>
      `;
      btn.addEventListener('click', () => {
        this.modalTitle.textContent = 'BLUEPRINT CATALOG';
        this.modalOverlay.classList.remove('open');
        this.cb.onSelectBlueprint(bp.index);
      });
      this.modalBpGrid.appendChild(btn);
    }
  }
}
