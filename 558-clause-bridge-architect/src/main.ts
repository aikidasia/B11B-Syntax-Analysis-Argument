import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { StudioAudio } from './audio';
import { BLUEPRINTS, BRIDGE_CLASS_NAMES, evaluateSpan, getPieceById } from './blueprints';
import { BridgeScene } from './bridgeScene';
import { StudioUI } from './ui';
import type {
  BridgeClass,
  ConnectorId,
  GameHandle,
  GamePhase,
  GameSaveData,
  JointVisualState,
} from './types';

const SAVE_KEY = 'clause_bridge_save_v1';
const DEFAULT_SAVE: GameSaveData = {
  schemaVersion: 1,
  currentBlueprintIndex: 0,
  completedIds: [],
  titaniumRepairs: 0,
  totalLoadCapacity: 0,
  score: 0,
};

class ClauseBridgeStudio {
  private game!: Phaser.Game;
  private scene!: BridgeScene;
  private ui!: StudioUI;
  private audio = new StudioAudio();

  private phase: GamePhase = 'title';
  private bpIndex = 0;
  private placedIds: (string | null)[] = [];
  private jointConnectors: ConnectorId[] = [];
  private jointStates: JointVisualState[] = [];
  private selectedPieceId: string | null = null;
  private scannerActive = false;

  private completedIds: string[] = [];
  private titaniumRepairs = 0;
  private totalLoadCapacity = 0;
  private score = 0;
  private lives = 3;

  private unsubscribeAutoSave: (() => void) | null = null;

  async boot(): Promise<void> {
    // Wait for local OFL CAD fonts before creating canvas text
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }

    await this.hydrateSave();
    void this.audio.preload();

    this.ui = new StudioUI({
      onStartNew: () => {
        this.audio.unlockAndStartBgm();
        this.audio.play('ui_click');
        this.startBlueprint(0);
      },
      onContinue: () => {
        this.audio.unlockAndStartBgm();
        this.audio.play('ui_click');
        this.startBlueprint(this.bpIndex);
      },
      onClassifyAnswer: (choice) => this.answerClassify(choice),
      onPieceClicked: (pieceId) => this.handlePieceClick(pieceId),
      onPieceDroppedOnCanvas: (pieceId, cx, cy) => this.handlePieceDrop(pieceId, cx, cy),
      onSelectConnector: (jointIndex, connector) => this.setJoint(jointIndex, connector),
      onToggleScanner: () => this.toggleScanner(),
      onResetSpan: () => this.resetCurrentSpan(),
      onRunStressTest: () => this.runStressTest(),
      onNextBlueprint: () => this.advanceToNextBlueprint(),
      onSelectBlueprint: (idx) => {
        this.audio.play('ui_click');
        this.startBlueprint(idx);
      },
      onToggleMute: () => {
        const muted = this.audio.toggleMute();
        this.ui.setMuted(muted);
      },
    });

    this.ui.setMuted(this.audio.isMuted());
    this.ui.setHasSaveData(this.completedIds.length > 0 || this.bpIndex > 0);

    this.scene = new BridgeScene();
    this.scene.setCallbacks({
      onSlotClick: (slotIdx) => this.handleSlotClick(slotIdx),
      onJointClick: (jointIdx, sx, sy) => this.handleJointClick(jointIdx, sx, sy),
      onFractureHit: (jointIdx, msg) => this.handleFractureHit(jointIdx, msg),
      onCollapseHit: (reason) => this.handleCollapseHit(reason),
      onStressTestPassed: () => this.handleStressTestPassed(),
      onPlaySfx: (key) => this.audio.play(key),
    });

    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#071322',
      antialias: true,
      render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      scene: [this.scene],
    });

    this.game.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.bindKeyboardShortcuts();
    this.registerWindowHandle();

    this.unsubscribeAutoSave = registerAutoSave(() => this.buildSaveSnapshot(), {
      intervalMs: 12000,
      key: SAVE_KEY,
    });

    window.addEventListener('beforeunload', () => {
      this.unsubscribeAutoSave?.();
    });

    this.syncAll();
  }

  private async hydrateSave(): Promise<void> {
    const raw = await loadState<Partial<GameSaveData>>(SAVE_KEY, DEFAULT_SAVE);
    if (!raw || typeof raw !== 'object') return;
    this.bpIndex =
      Number.isFinite(raw.currentBlueprintIndex) &&
      (raw.currentBlueprintIndex as number) >= 0 &&
      (raw.currentBlueprintIndex as number) < BLUEPRINTS.length
        ? (raw.currentBlueprintIndex as number)
        : 0;
    this.completedIds = Array.isArray(raw.completedIds)
      ? raw.completedIds.filter((id) => BLUEPRINTS.some((b) => b.id === id))
      : [];
    this.titaniumRepairs = Number.isFinite(raw.titaniumRepairs) ? (raw.titaniumRepairs as number) : 0;
    this.totalLoadCapacity = Number.isFinite(raw.totalLoadCapacity)
      ? (raw.totalLoadCapacity as number)
      : 0;
    this.score = Number.isFinite(raw.score) ? (raw.score as number) : 0;
  }

  private buildSaveSnapshot(): GameSaveData {
    return {
      schemaVersion: 1,
      currentBlueprintIndex: this.bpIndex,
      completedIds: [...this.completedIds],
      titaniumRepairs: this.titaniumRepairs,
      totalLoadCapacity: this.totalLoadCapacity,
      score: this.score,
    };
  }

  private persistSave(): void {
    void saveState(SAVE_KEY, this.buildSaveSnapshot());
  }

  private currentBlueprint() {
    return BLUEPRINTS[this.bpIndex] ?? BLUEPRINTS[0];
  }

  startBlueprint(index = this.bpIndex): void {
    this.bpIndex = Math.max(0, Math.min(BLUEPRINTS.length - 1, index));
    const bp = this.currentBlueprint();
    this.phase = 'classify';
    this.placedIds = bp.slotTypes.map(() => null);
    this.jointConnectors = bp.joints.map((j) => j.initialConnector);
    this.jointStates = bp.joints.map(() => 'idle');
    this.selectedPieceId = null;
    this.ui.closeJointPopover();
    this.ui.showBanner(
      'info',
      `${bp.code} LOADED — Phase 1: Classify the live blueprint sentence below.`
    );
    this.syncAll();
  }

  answerClassify(choice: BridgeClass): boolean {
    if (this.phase !== 'classify') return false;
    this.audio.unlockAndStartBgm();
    const bp = this.currentBlueprint();

    if (choice === bp.bridgeClass) {
      this.score += 100;
      this.phase = 'assemble';
      this.audio.play('snap');
      this.ui.showBanner(
        'success',
        `✓ ${BRIDGE_CLASS_NAMES[choice].toUpperCase()} VERIFIED! ${bp.classifyExplanation}`
      );
      this.syncAll();
      return true;
    }

    this.audio.play('fracture', { volume: 0.45 });
    this.ui.showBanner(
      'error',
      `Not ${BRIDGE_CLASS_NAMES[choice]}. Hint: Count independent clauses (complete thoughts) and dependent clauses!`
    );
    return false;
  }

  private handlePieceClick(pieceId: string): void {
    if (this.phase !== 'assemble') return;
    this.audio.unlockAndStartBgm();

    // Auto-snap into the first empty slot matching its clause type, or first empty slot
    const bp = this.currentBlueprint();
    const piece = getPieceById(bp, pieceId);
    if (!piece) return;

    const matchingEmpty = bp.slotTypes.findIndex(
      (t, i) => this.placedIds[i] === null && t === piece.type
    );
    const anyEmpty = this.placedIds.findIndex((id) => id === null);

    if (matchingEmpty !== -1) {
      this.placePiece(pieceId, matchingEmpty);
    } else if (anyEmpty !== -1) {
      this.placePiece(pieceId, anyEmpty);
    } else {
      this.selectedPieceId = this.selectedPieceId === pieceId ? null : pieceId;
      this.audio.play('ui_click');
      this.syncAll();
    }
  }

  private handlePieceDrop(pieceId: string, clientX: number, clientY: number): void {
    if (this.phase !== 'assemble') return;
    const slotIdx = this.scene.getSlotIndexAtPoint(clientX, clientY);
    if (slotIdx !== -1) {
      this.placePiece(pieceId, slotIdx);
    }
  }

  private handleSlotClick(slotIndex: number): void {
    if (this.phase !== 'assemble') return;
    this.audio.unlockAndStartBgm();

    if (this.selectedPieceId) {
      this.placePiece(this.selectedPieceId, slotIndex);
      this.selectedPieceId = null;
      return;
    }

    // Clicking an occupied slot returns the girder to the tray
    if (this.placedIds[slotIndex] !== null) {
      this.placedIds[slotIndex] = null;
      this.audio.play('ui_click');
      this.ui.closeJointPopover();
      this.syncAll();
    }
  }

  placePiece(pieceId: string, slotIndex: number): boolean {
    const bp = this.currentBlueprint();
    if (slotIndex < 0 || slotIndex >= bp.slotTypes.length) return false;
    const piece = getPieceById(bp, pieceId);
    if (!piece) return false;

    // Remove from any previous slot
    const prevIdx = this.placedIds.indexOf(pieceId);
    if (prevIdx !== -1) this.placedIds[prevIdx] = null;

    this.placedIds[slotIndex] = pieceId;
    this.selectedPieceId = null;
    this.audio.play('snap');
    this.scene.triggerSnapSparks(slotIndex, piece.type === 'independent');
    this.syncAll();
    return true;
  }

  private handleJointClick(jointIndex: number, screenX: number, screenY: number): void {
    if (this.phase !== 'assemble' && this.phase !== 'fracture_repair') return;
    this.audio.unlockAndStartBgm();
    this.audio.play('ui_click');
    const bp = this.currentBlueprint();
    const currentConn = this.jointConnectors[jointIndex] ?? 'gap';
    const isFractured = this.jointStates[jointIndex] === 'fractured';
    this.ui.openJointPopover(bp, jointIndex, currentConn, screenX, screenY, isFractured);
  }

  setJoint(jointIndex: number, connector: ConnectorId): boolean {
    const bp = this.currentBlueprint();
    if (jointIndex < 0 || jointIndex >= bp.joints.length) return false;

    this.jointConnectors[jointIndex] = connector;

    // If repairing an active Red Stress Fracture!
    if (this.phase === 'fracture_repair' && this.jointStates[jointIndex] === 'fractured') {
      const evalRes = evaluateSpan(bp, this.placedIds, this.jointConnectors);
      const jEval = evalRes.jointEvals[jointIndex];
      if (jEval?.valid) {
        this.ui.closeJointPopover();
        this.jointStates[jointIndex] = 'titanium';
        this.titaniumRepairs += 1;
        this.score += 150;
        this.phase = 'testing';
        this.audio.play('titanium_fuse');
        this.scene.triggerTitaniumFusion(jointIndex);
        this.ui.showBanner(
          'titanium',
          `◆ TITANIUM FUSION COMPLETE! Joint J${jointIndex + 1} fused into solid titanium (+150 pts). Resuming load test...`
        );
        this.syncAll();
        this.scene.resumeStressTestAfterRepair(evalRes);
        this.persistSave();
        return true;
      } else {
        this.audio.play('fracture', { volume: 0.55 });
        this.ui.showBanner(
          'error',
          `STILL FRACTURED: ${jEval?.message ?? 'Select valid punctuation to fuse Titanium!'}`
        );
        this.syncAll();
        return false;
      }
    }

    this.ui.closeJointPopover();
    this.jointStates[jointIndex] = 'idle';
    this.audio.play('snap', { rate: 1.15 });
    this.syncAll();
    return true;
  }

  toggleScanner(): boolean {
    this.audio.unlockAndStartBgm();
    this.scannerActive = !this.scannerActive;
    if (this.scannerActive) {
      this.audio.play('laser_scan');
      const bp = this.currentBlueprint();
      if (this.phase === 'assemble' || this.phase === 'fracture_repair') {
        const evalRes = evaluateSpan(bp, this.placedIds, this.jointConnectors);
        if (evalRes.collapseReason) {
          this.ui.showBanner('error', `LASER SCAN: ${evalRes.collapseReason}`);
        } else if (evalRes.firstFlawedJoint !== -1) {
          this.ui.showBanner(
            'error',
            `LASER SCAN J${evalRes.firstFlawedJoint + 1}: ${evalRes.jointEvals[evalRes.firstFlawedJoint].message}`
          );
        } else {
          this.ui.showBanner(
            'success',
            'LASER SCAN: All clause girders & punctuation joints structurally verified! Ready for Stress Test.'
          );
        }
      }
    } else {
      this.audio.play('ui_click');
    }
    this.syncAll();
    return this.scannerActive;
  }

  resetCurrentSpan(): void {
    const bp = this.currentBlueprint();
    this.audio.play('ui_click');
    this.phase = 'assemble';
    this.placedIds = bp.slotTypes.map(() => null);
    this.jointConnectors = bp.joints.map((j) => j.initialConnector);
    this.jointStates = bp.joints.map(() => 'idle');
    this.selectedPieceId = null;
    this.ui.closeJointPopover();
    this.ui.showBanner('info', `${bp.code} RESET — Snap clause girders and configure joints.`);
    this.syncAll();
  }

  runStressTest(): void {
    if (this.phase !== 'assemble') return;
    this.audio.unlockAndStartBgm();
    this.ui.closeJointPopover();

    const bp = this.currentBlueprint();
    const evalRes = evaluateSpan(bp, this.placedIds, this.jointConnectors);

    this.phase = 'testing';
    this.ui.showBanner('info', 'STRESS TEST IN PROGRESS — Monitoring structural load deflection...');
    this.syncAll();
    this.scene.startStressTestRun(evalRes);
  }

  private handleFractureHit(jointIndex: number, message: string): void {
    this.phase = 'fracture_repair';
    this.jointStates[jointIndex] = 'fractured';
    this.ui.showBanner(
      'error',
      `RED STRESS FRACTURE AT J${jointIndex + 1}! ${message} Click the red joint to fuse Titanium!`
    );
    this.syncAll();

    // Auto-open the repair popover near the fractured joint for snappy touch/mouse repair
    const pos = this.scene.getJointScreenPosition(jointIndex);
    if (pos) {
      this.ui.openJointPopover(
        this.currentBlueprint(),
        jointIndex,
        this.jointConnectors[jointIndex] ?? 'gap',
        pos.x,
        pos.y,
        true
      );
    }
  }

  private handleCollapseHit(reason: string): void {
    this.phase = 'collapsed';
    this.lives = Math.max(1, this.lives - 1);
    this.ui.showBanner('error', `STRUCTURAL COLLAPSE! ${reason}`, {
      label: 'REBUILD SPAN',
      mode: 'retry',
    });
    this.syncAll();
  }

  private handleStressTestPassed(): void {
    const bp = this.currentBlueprint();
    this.phase = 'passed';

    const firstTime = !this.completedIds.includes(bp.id);
    if (firstTime) {
      this.completedIds.push(bp.id);
      this.totalLoadCapacity += bp.loadBonus;
      this.score += 250;
    }

    const isLast = this.bpIndex >= BLUEPRINTS.length - 1;
    this.ui.showBanner(
      'success',
      `★ STRESS TEST PASSED! +${bp.loadBonus}t Load Capacity • Badge Earned: "${bp.badgeName}"`,
      {
        label: isLast ? 'VIEW CERTIFICATION' : 'NEXT BLUEPRINT →',
        mode: 'next',
      }
    );

    this.syncAll();
    this.persistSave();
  }

  private advanceToNextBlueprint(): void {
    this.audio.play('ui_click');
    if (this.bpIndex < BLUEPRINTS.length - 1) {
      this.startBlueprint(this.bpIndex + 1);
    } else {
      this.phase = 'victory';
      this.syncAll();
      this.ui.openVictoryModal(
        this.totalLoadCapacity,
        this.completedIds.length,
        this.titaniumRepairs
      );
    }
  }

  private bindKeyboardShortcuts(): void {
    window.addEventListener('keydown', (e) => {
      if (this.phase === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.startBlueprint(0);
        }
        return;
      }

      if (this.phase === 'classify') {
        if (e.key === '1') this.answerClassify('simple');
        else if (e.key === '2') this.answerClassify('compound');
        else if (e.key === '3') this.answerClassify('complex');
        else if (e.key === '4') this.answerClassify('compound-complex');
        return;
      }

      if (e.code === 'KeyS') {
        this.toggleScanner();
      } else if (e.code === 'KeyR' && (this.phase === 'assemble' || this.phase === 'collapsed')) {
        this.resetCurrentSpan();
      } else if (e.code === 'Space' && this.phase === 'assemble') {
        e.preventDefault();
        this.runStressTest();
      } else if (e.code === 'Enter' && this.phase === 'passed') {
        e.preventDefault();
        this.advanceToNextBlueprint();
      }
    });
  }

  private syncAll(): void {
    const bp = this.currentBlueprint();
    this.scene?.syncState({
      blueprint: bp,
      phase: this.phase,
      placedIds: this.placedIds,
      jointConnectors: this.jointConnectors,
      jointStates: this.jointStates,
      selectedPieceId: this.selectedPieceId,
      scannerActive: this.scannerActive,
    });

    this.ui?.render({
      phase: this.phase,
      blueprint: bp,
      placedIds: this.placedIds,
      jointConnectors: this.jointConnectors,
      jointStates: this.jointStates,
      selectedPieceId: this.selectedPieceId,
      scannerActive: this.scannerActive,
      totalLoad: this.totalLoadCapacity,
      completedIds: this.completedIds,
      titaniumRepairs: this.titaniumRepairs,
    });

    this.updateWindowState();
  }

  private updateWindowState(): void {
    if (!window.game) return;
    const bp = this.currentBlueprint();
    window.game.state = {
      screen:
        this.phase === 'title' ? 'title' : this.phase === 'victory' ? 'gameover' : 'playing',
      phase: this.phase,
      score: this.score,
      lives: this.lives,
      blueprintIndex: this.bpIndex,
      blueprintCode: bp.code,
      loadCapacity: this.totalLoadCapacity,
      badgesEarned: this.completedIds.length,
      titaniumRepairs: this.titaniumRepairs,
      scannerActive: this.scannerActive,
      player: this.scene?.getTruckPosition() ?? { x: 0, y: 0 },
    };
  }

  private registerWindowHandle(): void {
    const handle: GameHandle = {
      state: {
        screen: 'title',
        phase: 'title',
        score: 0,
        lives: 3,
        blueprintIndex: 0,
        blueprintCode: 'BP-01',
        loadCapacity: 0,
        badgesEarned: 0,
        titaniumRepairs: 0,
        scannerActive: false,
        player: { x: 0, y: 0 },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.scene?.stepSimulation(dt);
        }
        this.updateWindowState();
      },
      pause: () => this.scene?.setPaused(true),
      resume: () => this.scene?.setPaused(false),
      startBlueprint: (idx?: number) => this.startBlueprint(idx),
      answerClassify: (choice: BridgeClass) => this.answerClassify(choice),
      placePiece: (pieceId: string, slotIndex: number) => this.placePiece(pieceId, slotIndex),
      setJoint: (jointIndex: number, connector: ConnectorId) => this.setJoint(jointIndex, connector),
      toggleScanner: () => this.toggleScanner(),
      runStressTest: () => this.runStressTest(),
    };
    window.game = handle;
    this.updateWindowState();
  }
}

const studio = new ClauseBridgeStudio();
void studio.boot();
