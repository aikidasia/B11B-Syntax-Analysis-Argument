import EventEmitter from 'eventemitter3';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { SCENARIOS, SOURCE_META } from '../data/scenarios';
import { civicAudio } from '../audio';
import type {
  ActiveLinkVisual,
  ActiveObjectionState,
  EvidenceSnippet,
  FloorDominanceState,
  GameScreen,
  GameStateSnapshot,
  PitchRole,
  PitchSlotState,
  PolicyScenario,
  SourceId,
} from '../types';

export interface SavedProgress {
  bestByScenario: Record<string, { approval: number; rank: string }>;
}

const DEFAULT_SAVE: SavedProgress = { bestByScenario: {} };

export class GameController extends EventEmitter {
  public screen: GameScreen = 'title';
  public scenarioIndex = 0;
  public paused = false;

  public slots: Record<PitchRole, PitchSlotState> = {
    claim: { role: 'claim', snippetId: null, sourceId: null, isStrongFit: false },
    evidence: { role: 'evidence', snippetId: null, sourceId: null, isStrongFit: false },
    counterclaim: { role: 'counterclaim', snippetId: null, sourceId: null, isStrongFit: false },
  };

  public activeTargetSlot: PitchRole = 'claim';
  public selectedSnippetId: string | null = null;
  public approval = 24;
  public bonusApproval = 0;
  public credibilityTokens = 3;
  public readonly maxCredibilityTokens = 3;
  public timeRemaining = 120;

  public contradictionResolved = false;
  public contradictionModalOpen = false;
  public contradictionFeedback: string | null = null;

  public activeObjection: ActiveObjectionState | null = null;
  public objectionsTriggered = 0;
  public objectionsCleared = 0;
  private nextObjectionTimer = 26;

  public floorDominance: FloorDominanceState = {
    active: false,
    completed: false,
    timeRemaining: 10,
    totalDuration: 10,
    currentPromptIndex: 0,
    hits: 0,
    bonusEarned: 0,
  };

  public advisorMessage = 'Select evidence snippets from at least 3 distinct sources to build your Claim → Evidence → Counterclaim pitch.';
  public advisorTone: 'neutral' | 'positive' | 'warning' = 'neutral';
  public helpOpen = false;

  public savedProgress: SavedProgress = { ...DEFAULT_SAVE };

  constructor() {
    super();
    void loadState<SavedProgress>('civic_synthesis_progress_v1', DEFAULT_SAVE).then((loaded) => {
      if (loaded && typeof loaded === 'object' && loaded.bestByScenario) {
        this.savedProgress = loaded;
        this.emitUpdate();
      }
    });
  }

  public get scenario(): PolicyScenario {
    return SCENARIOS[this.scenarioIndex] ?? SCENARIOS[0];
  }

  public getSnippetById(id: string | null): EvidenceSnippet | null {
    if (!id) return null;
    for (const src of this.scenario.sources) {
      const found = src.snippets.find((s) => s.id === id);
      if (found) return found;
    }
    return null;
  }

  public getLinkedSources(): SourceId[] {
    const set = new Set<SourceId>();
    (['claim', 'evidence', 'counterclaim'] as PitchRole[]).forEach((role) => {
      const s = this.slots[role].sourceId;
      if (s) set.add(s);
    });
    if (this.contradictionResolved) {
      set.add(this.scenario.contradiction.sourceA);
      set.add(this.scenario.contradiction.sourceB);
    }
    return Array.from(set);
  }

  public getActiveLinks(): ActiveLinkVisual[] {
    const links: ActiveLinkVisual[] = [];
    (['claim', 'evidence', 'counterclaim'] as PitchRole[]).forEach((role) => {
      const slot = this.slots[role];
      if (slot.sourceId) {
        links.push({
          sourceId: slot.sourceId,
          targetSlot: role,
          colorHex: SOURCE_META[slot.sourceId].color,
          isStrong: slot.isStrongFit,
        });
      }
    });
    if (this.contradictionResolved) {
      links.push({
        sourceId: this.scenario.contradiction.sourceA,
        targetSlot: 'reconcile',
        colorHex: SOURCE_META[this.scenario.contradiction.sourceA].color,
        isStrong: true,
      });
      links.push({
        sourceId: this.scenario.contradiction.sourceB,
        targetSlot: 'reconcile',
        colorHex: SOURCE_META[this.scenario.contradiction.sourceB].color,
        isStrong: true,
      });
    }
    return links;
  }

  public canPresentPitch(): boolean {
    const allFilled = Boolean(
      this.slots.claim.snippetId &&
      this.slots.evidence.snippetId &&
      this.slots.counterclaim.snippetId
    );
    return allFilled && this.getLinkedSources().length >= 3;
  }

  public startScenario(index = this.scenarioIndex): void {
    civicAudio.unlockAndStartBgm();
    this.scenarioIndex = ((index % SCENARIOS.length) + SCENARIOS.length) % SCENARIOS.length;
    this.screen = 'playing';
    this.paused = false;

    this.slots = {
      claim: { role: 'claim', snippetId: null, sourceId: null, isStrongFit: false },
      evidence: { role: 'evidence', snippetId: null, sourceId: null, isStrongFit: false },
      counterclaim: { role: 'counterclaim', snippetId: null, sourceId: null, isStrongFit: false },
    };

    this.activeTargetSlot = 'claim';
    this.selectedSnippetId = null;
    this.bonusApproval = 0;
    this.credibilityTokens = this.maxCredibilityTokens;
    this.timeRemaining = this.scenario.durationSeconds;

    this.contradictionResolved = false;
    this.contradictionModalOpen = false;
    this.contradictionFeedback = null;

    this.activeObjection = null;
    this.objectionsTriggered = 0;
    this.objectionsCleared = 0;
    this.nextObjectionTimer = 28;

    this.floorDominance = {
      active: false,
      completed: false,
      timeRemaining: 10,
      totalDuration: 10,
      currentPromptIndex: 0,
      hits: 0,
      bonusEarned: 0,
    };

    this.helpOpen = false;
    this.advisorMessage = 'Tap an evidence card from any source to place it into Claim, Evidence, or Counterclaim. Link 3+ distinct sources!';
    this.advisorTone = 'neutral';

    this.recomputeApproval();
    civicAudio.playSfx('click');
    this.emit('fx:reset');
    this.emitUpdate();
  }

  public setTargetSlot(role: PitchRole): void {
    if (this.screen !== 'playing') return;
    this.activeTargetSlot = role;
    civicAudio.playSfx('click', 1.08);
    this.emitUpdate();
  }

  public clearSlot(role: PitchRole): void {
    if (this.screen !== 'playing' || this.floorDominance.active) return;
    if (!this.slots[role].snippetId) {
      this.setTargetSlot(role);
      return;
    }
    this.slots[role] = { role, snippetId: null, sourceId: null, isStrongFit: false };
    this.activeTargetSlot = role;
    this.recomputeApproval();
    civicAudio.playSfx('click', 0.85);
    this.emitUpdate();
  }

  public selectSnippet(snippetId: string): void {
    if (this.screen !== 'playing' || this.floorDominance.active || this.activeObjection) return;
    const snippet = this.getSnippetById(snippetId);
    if (!snippet) return;

    // If this snippet is already slotted somewhere, remove it from that slot first
    (['claim', 'evidence', 'counterclaim'] as PitchRole[]).forEach((r) => {
      if (this.slots[r].snippetId === snippetId) {
        this.slots[r] = { role: r, snippetId: null, sourceId: null, isStrongFit: false };
      }
    });

    // Pick target slot: prefer currently focused slot if empty, otherwise prefer bestRole if empty, otherwise activeTargetSlot
    let target: PitchRole = this.activeTargetSlot;
    if (this.slots[target].snippetId !== null) {
      if (this.slots[snippet.bestRole].snippetId === null) {
        target = snippet.bestRole;
      } else {
        const firstEmpty = (['claim', 'evidence', 'counterclaim'] as PitchRole[]).find(
          (r) => this.slots[r].snippetId === null
        );
        if (firstEmpty) target = firstEmpty;
      }
    }

    const isStrongFit = snippet.bestRole === target;
    this.slots[target] = {
      role: target,
      snippetId: snippet.id,
      sourceId: snippet.sourceId,
      isStrongFit,
    };
    this.selectedSnippetId = snippet.id;

    // Advance active target slot to next empty slot
    const nextEmpty = (['claim', 'evidence', 'counterclaim'] as PitchRole[]).find(
      (r) => this.slots[r].snippetId === null
    );
    if (nextEmpty) {
      this.activeTargetSlot = nextEmpty;
    }

    this.advisorMessage = snippet.fitFeedback[target];
    this.advisorTone = isStrongFit ? 'positive' : 'warning';

    this.recomputeApproval();
    civicAudio.playSfx('link', isStrongFit ? 1.05 : 0.88);
    this.emit('fx:link', { sourceId: snippet.sourceId, role: target, isStrong: isStrongFit });

    this.checkFloorDominanceTrigger();
    this.emitUpdate();
  }

  public openContradictionModal(): void {
    if (this.screen !== 'playing' || this.contradictionResolved || this.floorDominance.active) return;
    this.contradictionModalOpen = true;
    this.contradictionFeedback = null;
    civicAudio.playSfx('click');
    this.emitUpdate();
  }

  public closeContradictionModal(): void {
    this.contradictionModalOpen = false;
    this.emitUpdate();
  }

  public resolveContradictionChoice(optionId: string): void {
    if (this.screen !== 'playing' || this.contradictionResolved) return;
    const opt = this.scenario.contradiction.options.find((o) => o.id === optionId);
    if (!opt) return;

    if (opt.isTransparent) {
      this.contradictionResolved = true;
      this.contradictionModalOpen = false;
      this.contradictionFeedback = opt.feedback;
      this.bonusApproval += 16;
      this.advisorMessage = opt.feedback;
      this.advisorTone = 'positive';
      this.recomputeApproval();
      civicAudio.playSfx('reconcile');
      this.emit('fx:reconcile', {
        sourceA: this.scenario.contradiction.sourceA,
        sourceB: this.scenario.contradiction.sourceB,
      });
      this.checkFloorDominanceTrigger();
    } else {
      this.bonusApproval = Math.max(-15, this.bonusApproval - 5);
      this.contradictionFeedback = opt.feedback + ' (-5% Approval — try a transparent synthesis!)';
      this.advisorMessage = opt.feedback;
      this.advisorTone = 'warning';
      this.recomputeApproval();
      civicAudio.playSfx('error');
    }
    this.emitUpdate();
  }

  private checkFloorDominanceTrigger(): void {
    if (this.floorDominance.completed || this.floorDominance.active) return;
    const allSlotsFilled = Boolean(
      this.slots.claim.snippetId &&
      this.slots.evidence.snippetId &&
      this.slots.counterclaim.snippetId
    );
    const linkedCount = this.getLinkedSources().length;
    if (allSlotsFilled && linkedCount >= 4) {
      this.startFloorDominance();
    }
  }

  private startFloorDominance(): void {
    this.activeObjection = null;
    this.contradictionModalOpen = false;
    this.floorDominance = {
      active: true,
      completed: false,
      timeRemaining: 10,
      totalDuration: 10,
      currentPromptIndex: 0,
      hits: 0,
      bonusEarned: 0,
    };
    this.advisorMessage = 'FLOOR DOMINANCE! All 4 sources linked — rapid-fire rebut rival policies for 10 seconds!';
    this.advisorTone = 'positive';
    civicAudio.playSfx('dominance');
    this.emit('fx:dominanceStart');
    this.emitUpdate();
  }

  public answerRebuttal(optionIndex: number): void {
    if (!this.floorDominance.active) return;
    const prompts = this.scenario.rebuttals;
    const current = prompts[this.floorDominance.currentPromptIndex % prompts.length];
    const opt = current?.options[optionIndex];
    if (!opt) return;

    if (opt.isStrong) {
      this.floorDominance.hits += 1;
      this.floorDominance.bonusEarned += 6;
      this.bonusApproval += 6;
      this.recomputeApproval();
      civicAudio.playSfx('rebuttalHit', 1 + Math.min(0.35, this.floorDominance.hits * 0.08));
      this.emit('fx:rebuttalHit', { sourceId: opt.sourceId });
    } else {
      civicAudio.playSfx('error', 0.95);
    }

    this.floorDominance.currentPromptIndex += 1;
    if (this.floorDominance.currentPromptIndex >= prompts.length) {
      this.endFloorDominance();
    } else {
      this.emitUpdate();
    }
  }

  private endFloorDominance(): void {
    this.floorDominance.active = false;
    this.floorDominance.completed = true;
    this.advisorMessage = `Floor Dominance complete! +${this.floorDominance.bonusEarned}% Approval from ${this.floorDominance.hits} rapid rebuttals. Ready to present!`;
    this.advisorTone = 'positive';
    this.emit('fx:dominanceEnd');
    this.emitUpdate();
  }

  public triggerObjectionNow(): void {
    if (this.screen !== 'playing' || this.activeObjection || this.floorDominance.active) return;
    const pool = this.scenario.objections;
    if (this.objectionsTriggered >= pool.length) return;
    const obj = pool[this.objectionsTriggered];
    this.objectionsTriggered += 1;
    this.contradictionModalOpen = false;
    this.activeObjection = {
      objection: obj,
      timeRemaining: 16,
      totalDuration: 16,
    };
    this.advisorMessage = `OBJECTION! ${obj.speaker} challenges a gap in your citations!`;
    this.advisorTone = 'warning';
    civicAudio.playSfx('gavel');
    this.emit('fx:gavel');
    this.emitUpdate();
  }

  public resolveObjection(mode: 'cite' | 'weak' | 'defend_token'): void {
    if (!this.activeObjection) return;
    const obj = this.activeObjection.objection;

    if (mode === 'defend_token') {
      if (this.credibilityTokens <= 0) {
        civicAudio.playSfx('error');
        return;
      }
      this.credibilityTokens -= 1;
      this.objectionsCleared += 1;
      this.bonusApproval += 6;
      this.advisorMessage = `${obj.defendUnderFireLine} (+6% Poise, 1 Credibility Token used)`;
      this.advisorTone = 'positive';
      this.activeObjection = null;
      this.recomputeApproval();
      civicAudio.playSfx('token');
      this.emit('fx:tokenDefend');
      this.emitUpdate();
      return;
    }

    if (mode === 'cite') {
      const hasSource = this.getLinkedSources().includes(obj.requiredSource);
      this.objectionsCleared += 1;
      const gain = hasSource ? 10 : 6;
      this.bonusApproval += gain;
      this.advisorMessage = hasSource
        ? `Cited linked ${SOURCE_META[obj.requiredSource].name}! Committee convinced (+${gain}% Approval).`
        : `Good rebuttal citing ${SOURCE_META[obj.requiredSource].name} (+${gain}% Approval).`;
      this.advisorTone = 'positive';
      this.activeObjection = null;
      this.recomputeApproval();
      civicAudio.playSfx('link', 1.15);
      this.emit('fx:link', { sourceId: obj.requiredSource, role: 'evidence', isStrong: true });
      this.emitUpdate();
      return;
    }

    // Weak response
    this.bonusApproval -= 10;
    this.advisorMessage = `${obj.speaker} was unconvinced by that vague answer (-10% Approval).`;
    this.advisorTone = 'warning';
    this.activeObjection = null;
    this.recomputeApproval();
    civicAudio.playSfx('error');
    this.emitUpdate();
  }

  public presentPolicyPitch(): void {
    if (this.screen !== 'playing' || this.floorDominance.active) return;
    if (!this.canPresentPitch()) {
      this.advisorMessage = 'Fill Claim, Evidence, and Counterclaim using at least 3 distinct sources before presenting!';
      this.advisorTone = 'warning';
      civicAudio.playSfx('error');
      this.emitUpdate();
      return;
    }

    // Time remaining bonus (up to +6%)
    if (this.timeRemaining > 20) {
      this.bonusApproval += 4;
    }
    this.recomputeApproval();
    this.finishSession();
  }

  private finishSession(): void {
    this.screen = 'gameover';
    this.activeObjection = null;
    this.contradictionModalOpen = false;
    this.floorDominance.active = false;

    const passed = this.approval >= this.scenario.passThreshold;
    const rank = this.computeRank();
    const prev = this.savedProgress.bestByScenario[this.scenario.id];
    if (!prev || this.approval > prev.approval) {
      this.savedProgress.bestByScenario[this.scenario.id] = {
        approval: this.approval,
        rank,
      };
      void saveState('civic_synthesis_progress_v1', this.savedProgress);
    }

    civicAudio.playSfx(passed ? 'victory' : 'defeat');
    this.emit('fx:gameover', { passed });
    this.emitUpdate();
  }

  public recomputeApproval(): void {
    let base = 18;
    (['claim', 'evidence', 'counterclaim'] as PitchRole[]).forEach((role) => {
      const slot = this.slots[role];
      if (slot.snippetId) {
        base += slot.isStrongFit ? 16 : 9;
      }
    });

    const distinctCount = this.getLinkedSources().length;
    if (distinctCount >= 3) base += 8;
    if (distinctCount >= 4) base += 6;

    this.approval = Math.max(0, Math.min(100, Math.round(base + this.bonusApproval)));
  }

  public computeRank(): string {
    if (this.approval >= 95) return 'Master Synthesizer';
    if (this.approval >= 85) return 'Floor Chair';
    if (this.approval >= this.scenario.passThreshold) return 'Policy Envoy';
    return 'Junior Briefer';
  }

  public step(dtSeconds: number): void {
    if (this.screen !== 'playing' || this.paused) return;
    const dt = Math.max(0, Math.min(dtSeconds, 0.25));

    if (this.floorDominance.active) {
      this.floorDominance.timeRemaining = Math.max(0, this.floorDominance.timeRemaining - dt);
      if (this.floorDominance.timeRemaining <= 0) {
        this.endFloorDominance();
      } else {
        this.emit('tick');
      }
      return;
    }

    if (this.activeObjection) {
      this.activeObjection.timeRemaining = Math.max(0, this.activeObjection.timeRemaining - dt);
      if (this.activeObjection.timeRemaining <= 0) {
        this.bonusApproval -= 12;
        this.advisorMessage = `${this.activeObjection.objection.speaker}'s objection went unanswered (-12% Approval)!`;
        this.advisorTone = 'warning';
        this.activeObjection = null;
        this.recomputeApproval();
        civicAudio.playSfx('error');
        this.emitUpdate();
      } else {
        this.emit('tick');
      }
      return;
    }

    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    this.nextObjectionTimer -= dt;

    if (
      this.nextObjectionTimer <= 0 &&
      this.objectionsTriggered < this.scenario.objections.length &&
      this.timeRemaining > 18
    ) {
      this.nextObjectionTimer = 38;
      this.triggerObjectionNow();
      return;
    }

    if (this.timeRemaining <= 0) {
      this.finishSession();
      return;
    }

    this.emit('tick');
  }

  public sim(seconds: number): void {
    const steps = Math.max(1, Math.ceil(seconds / 0.1));
    const dt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      this.step(dt);
    }
    this.emitUpdate();
  }

  public toggleHelp(): void {
    this.helpOpen = !this.helpOpen;
    civicAudio.playSfx('click');
    this.emitUpdate();
  }

  public toggleMute(): void {
    civicAudio.toggleMute();
    this.emitUpdate();
  }

  public getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      scenarioIndex: this.scenarioIndex,
      scenarioId: this.scenario.id,
      score: this.approval,
      approval: this.approval,
      passThreshold: this.scenario.passThreshold,
      lives: this.credibilityTokens,
      credibilityTokens: this.credibilityTokens,
      maxCredibilityTokens: this.maxCredibilityTokens,
      timeRemaining: Math.round(this.timeRemaining * 10) / 10,
      sourcesLinked: this.getLinkedSources(),
      contradictionResolved: this.contradictionResolved,
      objectionsCleared: this.objectionsCleared,
      floorDominanceHits: this.floorDominance.hits,
      passed: this.approval >= this.scenario.passThreshold,
      rank: this.computeRank(),
      player: {
        activeTargetSlot: this.activeTargetSlot,
        selectedSnippetId: this.selectedSnippetId,
        muted: civicAudio.isMuted(),
      },
    };
  }

  public emitUpdate(): void {
    this.emit('update', this.getSnapshot());
  }
}
