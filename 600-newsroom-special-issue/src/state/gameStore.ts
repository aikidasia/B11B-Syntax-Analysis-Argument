import EventEmitter from 'eventemitter3';
import { DESK_CONFIGS, DESK_ORDER } from '../data/editorialContent';
import type { DeskId, DeskProgress, NewsroomState } from '../types';

export interface GameEvents {
  change: (state: NewsroomState) => void;
  deskApproved: (deskId: DeskId) => void;
  slotPlaced: (deskId: DeskId) => void;
  published: (state: NewsroomState) => void;
}

const DEADLINE_SECONDS = 45;

function createInitialDeskProgress(): Record<DeskId, DeskProgress> {
  return {
    literary: { completed: false, currentIndex: 0, solvedIds: [], firstTryCorrect: 0, attempts: 0 },
    oped: { completed: false, currentIndex: 0, solvedIds: [], firstTryCorrect: 0, attempts: 0 },
    syntax: { completed: false, currentIndex: 0, solvedIds: [], firstTryCorrect: 0, attempts: 0 },
    citations: { completed: false, currentIndex: 0, solvedIds: [], firstTryCorrect: 0, attempts: 0 },
  };
}

export class GameStore extends EventEmitter<GameEvents> {
  public state: NewsroomState;
  private questionTriedWrong: Set<string> = new Set();
  private lastTickSecond = DEADLINE_SECONDS;
  private onTickCallback?: () => void;

  constructor(initialMuted = false) {
    super();
    this.state = this.buildFreshState(initialMuted);
  }

  public setOnTick(cb: () => void): void {
    this.onTickCallback = cb;
  }

  private buildFreshState(muted: boolean): NewsroomState {
    return {
      screen: 'title',
      phase: 'title',
      score: 0,
      lives: 4,
      activeDesk: null,
      approvedDesks: [],
      deskProgress: createInitialDeskProgress(),
      deadlineRemaining: DEADLINE_SECONDS,
      deadlineTotal: DEADLINE_SECONDS,
      placedSlots: {},
      selectedProof: null,
      publishedPage: 0,
      accuracy: 100,
      deadlineBonus: 0,
      rankTitle: 'Editor-in-Chief',
      muted,
      player: {
        role: 'Editor-in-Chief',
        desksCompleted: 0,
        totalDesks: DESK_ORDER.length,
      },
    };
  }

  public reset(): void {
    const muted = this.state.muted;
    this.questionTriedWrong.clear();
    this.lastTickSecond = DEADLINE_SECONDS;
    this.state = this.buildFreshState(muted);
    this.state.screen = 'playing';
    this.state.phase = 'hub';
    this.emit('change', this.state);
  }

  public enterNewsroom(): void {
    if (this.state.phase !== 'title') return;
    this.state.screen = 'playing';
    this.state.phase = 'hub';
    this.emit('change', this.state);
  }

  public openDesk(deskId: DeskId): void {
    if (this.state.phase !== 'hub' && this.state.phase !== 'desk') return;
    this.state.activeDesk = deskId;
    this.state.phase = 'desk';
    this.state.screen = 'playing';
    this.emit('change', this.state);
  }

  public closeDesk(): void {
    if (this.state.phase !== 'desk') return;
    this.state.activeDesk = null;
    this.state.phase = 'hub';
    this.emit('change', this.state);
  }

  public submitAnswer(
    deskId: DeskId,
    optionIndex: number
  ): { correct: boolean; feedback: string; deskJustCompleted: boolean } {
    const config = DESK_CONFIGS[deskId];
    const prog = this.state.deskProgress[deskId];
    const challenge = config.challenges[prog.currentIndex];
    if (!challenge) {
      return { correct: true, feedback: '', deskJustCompleted: false };
    }

    prog.attempts += 1;
    const isCorrect = optionIndex === challenge.correctIndex;

    if (isCorrect) {
      if (!prog.solvedIds.includes(challenge.id)) {
        prog.solvedIds.push(challenge.id);
        const firstTry = !this.questionTriedWrong.has(challenge.id);
        if (firstTry) {
          prog.firstTryCorrect += 1;
          this.state.score += 100;
        } else {
          this.state.score += 60;
        }
      }
      this.recomputeAccuracy();
      const allSolved = prog.solvedIds.length >= config.challenges.length;
      if (allSolved && !prog.completed) {
        prog.completed = true;
        if (!this.state.approvedDesks.includes(deskId)) {
          this.state.approvedDesks.push(deskId);
          this.state.score += 150;
        }
        this.state.player.desksCompleted = this.state.approvedDesks.length;
        this.emit('deskApproved', deskId);
      }
      this.emit('change', this.state);
      return {
        correct: true,
        feedback: challenge.correctFeedback,
        deskJustCompleted: allSolved,
      };
    } else {
      this.questionTriedWrong.add(challenge.id);
      this.recomputeAccuracy();
      this.emit('change', this.state);
      return {
        correct: false,
        feedback: challenge.wrongFeedback,
        deskJustCompleted: false,
      };
    }
  }

  public advanceDeskQuestion(deskId: DeskId): void {
    const config = DESK_CONFIGS[deskId];
    const prog = this.state.deskProgress[deskId];
    if (prog.currentIndex < config.challenges.length - 1) {
      prog.currentIndex += 1;
      this.emit('change', this.state);
    }
  }

  public allDesksApproved(): boolean {
    return this.state.approvedDesks.length >= DESK_ORDER.length;
  }

  public startDeadlineRush(): void {
    if (!this.allDesksApproved()) return;
    this.state.activeDesk = null;
    this.state.phase = 'deadline';
    this.state.screen = 'playing';
    this.state.deadlineRemaining = DEADLINE_SECONDS;
    this.lastTickSecond = DEADLINE_SECONDS;
    this.state.placedSlots = {};
    this.state.selectedProof = null;
    this.emit('change', this.state);
  }

  public selectProof(deskId: DeskId): void {
    if (this.state.phase !== 'deadline') return;
    if (this.state.placedSlots[deskId]) return;
    this.state.selectedProof = this.state.selectedProof === deskId ? null : deskId;
    this.emit('change', this.state);
  }

  public placeProofInSlot(slotDeskId: DeskId, proofDeskId?: DeskId): boolean {
    if (this.state.phase !== 'deadline') return false;
    const chosen = proofDeskId ?? this.state.selectedProof;
    if (!chosen) return false;
    if (this.state.placedSlots[slotDeskId]) return false;

    if (chosen === slotDeskId) {
      this.state.placedSlots[slotDeskId] = chosen;
      this.state.selectedProof = null;
      this.state.score += 125;
      this.emit('slotPlaced', slotDeskId);
      this.emit('change', this.state);
      return true;
    } else {
      this.state.deadlineRemaining = Math.max(0, this.state.deadlineRemaining - 2);
      this.emit('change', this.state);
      return false;
    }
  }

  public allSlotsPlaced(): boolean {
    return DESK_ORDER.every((id) => Boolean(this.state.placedSlots[id]));
  }

  public tick(dtSeconds: number): void {
    if (this.state.phase !== 'deadline') return;
    if (this.allSlotsPlaced()) return;

    this.state.deadlineRemaining = Math.max(0, this.state.deadlineRemaining - dtSeconds);
    const wholeSec = Math.ceil(this.state.deadlineRemaining);
    if (wholeSec < this.lastTickSecond) {
      this.lastTickSecond = wholeSec;
      if (wholeSec <= 10 && wholeSec > 0) {
        this.onTickCallback?.();
      }
      this.emit('change', this.state);
    }
  }

  public publishIssue(): void {
    if (!this.allSlotsPlaced()) return;
    const bonus = Math.round(this.state.deadlineRemaining * 10);
    this.state.deadlineBonus = bonus;
    this.state.score += bonus;
    this.recomputeAccuracy();
    this.state.rankTitle = this.computeRank(this.state.accuracy, this.state.deadlineRemaining);
    this.state.phase = 'published';
    this.state.screen = 'gameover';
    this.state.publishedPage = 0;
    this.emit('published', this.state);
    this.emit('change', this.state);
  }

  public setPublishedPage(pageIndex: number): void {
    const clamped = Math.max(0, Math.min(3, pageIndex));
    if (clamped !== this.state.publishedPage) {
      this.state.publishedPage = clamped;
      this.emit('change', this.state);
    }
  }

  public setMuted(muted: boolean): void {
    this.state.muted = muted;
    this.emit('change', this.state);
  }

  private recomputeAccuracy(): void {
    let solved = 0;
    let firstTry = 0;
    for (const id of DESK_ORDER) {
      const p = this.state.deskProgress[id];
      solved += p.solvedIds.length;
      firstTry += p.firstTryCorrect;
    }
    this.state.accuracy = solved > 0 ? Math.round((firstTry / solved) * 100) : 100;
  }

  private computeRank(accuracy: number, timeLeft: number): string {
    if (accuracy >= 90 && timeLeft >= 15) return 'Pulitzer-Bound Editor-in-Chief';
    if (accuracy >= 80) return 'Star Managing Editor';
    if (accuracy >= 65) return 'Senior Copy Chief';
    return 'Rising Newsroom Editor';
  }
}
