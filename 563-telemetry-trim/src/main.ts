import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { TelemetryAudio } from './audio';
import { TelemetryBackdrop } from './backdrop';
import { MISSIONS, buildDispatchText, countBytes, countWords } from './dispatches';
import type {
  DispatchMission,
  DispatchRecord,
  GameHandle,
  GameStateSnapshot,
  PhraseSegment,
  SavedStats,
  ScreenMode,
} from './types';

const DEFAULT_SAVED_STATS: SavedStats = {
  bestScore: 0,
  missionsCompleted: 0,
  totalBytesSaved: 0,
};

class TelemetryTrimApp {
  private readonly audio = new TelemetryAudio();
  private readonly backdrop: TelemetryBackdrop;

  private screen: ScreenMode = 'title';
  private paused = false;
  private rafId = 0;
  private lastTimestamp = 0;

  private dispatchIndex = 0;
  private trimmedIds = new Set<string>();
  private score = 0;
  private totalBytesSavedThisRun = 0;
  private totalErrorsThisRun = 0;
  private dispatchErrors = 0;
  private dispatchHints = 0;
  private trimCombo = 0;
  private meaningPct = 100;
  private meaningRestoreTimer = 0;
  private stamped = false;
  private autoAdvanceTimer = 0;
  private records: DispatchRecord[] = [];
  private savedStats: SavedStats = { ...DEFAULT_SAVED_STATS };

  // DOM Elements
  private readonly titleScreen = document.getElementById('title-screen') as HTMLElement;
  private readonly playScreen = document.getElementById('play-screen') as HTMLElement;
  private readonly summaryScreen = document.getElementById('summary-screen') as HTMLElement;

  private readonly btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private readonly btnReplay = document.getElementById('btn-replay') as HTMLButtonElement;
  private readonly btnNext = document.getElementById('btn-next') as HTMLButtonElement;
  private readonly btnHint = document.getElementById('btn-hint') as HTMLButtonElement;
  private readonly btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private readonly titleStatsEl = document.getElementById('title-stats') as HTMLElement;
  private readonly hudCodeEl = document.getElementById('hud-code') as HTMLElement;
  private readonly hudTitleEl = document.getElementById('hud-title') as HTMLElement;
  private readonly hudPriorityEl = document.getElementById('hud-priority') as HTMLElement;
  private readonly hudScoreEl = document.getElementById('hud-score') as HTMLElement;

  private readonly byteReadoutEl = document.getElementById('byte-readout') as HTMLElement;
  private readonly wordReadoutEl = document.getElementById('word-readout') as HTMLElement;
  private readonly overReadoutEl = document.getElementById('over-readout') as HTMLElement;
  private readonly nlSafeZoneEl = document.getElementById('nl-safe-zone') as HTMLElement;
  private readonly nlFillEl = document.getElementById('nl-fill') as HTMLElement;
  private readonly nlLimitMarkerEl = document.getElementById('nl-limit-marker') as HTMLElement;
  private readonly nlNeedleEl = document.getElementById('nl-needle') as HTMLElement;

  private readonly meaningReadoutEl = document.getElementById('meaning-readout') as HTMLElement;
  private readonly meaningFillEl = document.getElementById('meaning-fill') as HTMLElement;
  private readonly meaningStatusEl = document.getElementById('meaning-status') as HTMLElement;
  private readonly errorReadoutEl = document.getElementById('error-readout') as HTMLElement;

  private readonly channelReadoutEl = document.getElementById('channel-readout') as HTMLElement;
  private readonly briefingReadoutEl = document.getElementById('briefing-readout') as HTMLElement;
  private readonly paragraphEl = document.getElementById('dispatch-paragraph') as HTMLElement;
  private readonly stampOverlayEl = document.getElementById('stamp-overlay') as HTMLElement;
  private readonly stampSubEl = document.getElementById('stamp-sub') as HTMLElement;

  private readonly statusLogEl = document.getElementById('status-log') as HTMLElement;
  private readonly trimCounterEl = document.getElementById('trim-counter') as HTMLElement;

  private readonly summaryRankEl = document.getElementById('summary-rank') as HTMLElement;
  private readonly sumScoreEl = document.getElementById('sum-score') as HTMLElement;
  private readonly sumBytesEl = document.getElementById('sum-bytes') as HTMLElement;
  private readonly sumAccuracyEl = document.getElementById('sum-accuracy') as HTMLElement;

  private readonly isTouchDevice =
    typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

  constructor() {
    const canvas = document.getElementById('telemetry-canvas') as HTMLCanvasElement;
    this.backdrop = new TelemetryBackdrop(canvas);

    this.bindEvents();
    this.updateMuteButton();
    this.hydrateSavedStats();
    this.registerWindowHandle();
    this.startLoop();
  }

  private async hydrateSavedStats(): Promise<void> {
    try {
      const loaded = await loadState<SavedStats>('telemetry_trim_stats', DEFAULT_SAVED_STATS);
      if (loaded && typeof loaded === 'object') {
        this.savedStats = {
          bestScore: Number.isFinite(loaded.bestScore) ? loaded.bestScore : 0,
          missionsCompleted: Number.isFinite(loaded.missionsCompleted) ? loaded.missionsCompleted : 0,
          totalBytesSaved: Number.isFinite(loaded.totalBytesSaved) ? loaded.totalBytesSaved : 0,
        };
      }
      if (this.savedStats.bestScore > 0) {
        this.titleStatsEl.textContent = `BEST SCORE: ${this.savedStats.bestScore}  •  LIFETIME TRIMMED: ${this.savedStats.totalBytesSaved} B`;
      }
    } catch {
      // Safe fallback on storage error
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.backdrop.resize());

    this.btnStart.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClickSfx();
      this.audio.startAmbientBgm();
      this.startMission();
    });

    this.btnReplay.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClickSfx();
      this.startMission();
    });

    this.btnNext.addEventListener('click', () => {
      this.audio.playUiClickSfx();
      this.nextDispatch();
    });

    this.btnHint.addEventListener('click', () => {
      this.audio.unlock();
      this.triggerHint();
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteButton();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        this.audio.toggleMute();
        this.updateMuteButton();
        return;
      }
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.btnStart.click();
        return;
      }
      if (this.screen === 'playing') {
        if ((e.key === 'h' || e.key === 'H') && !this.stamped) {
          this.triggerHint();
        } else if (this.stamped && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          this.nextDispatch();
        }
      } else if (this.screen === 'gameover' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.btnReplay.click();
      }
    });
  }

  private updateMuteButton(): void {
    const muted = this.audio.isMuted();
    this.btnMute.textContent = muted ? 'AUDIO OFF' : 'AUDIO ON';
    this.btnMute.setAttribute('aria-pressed', String(muted));
  }

  private getCurrentMission(): DispatchMission {
    return MISSIONS[Math.min(this.dispatchIndex, MISSIONS.length - 1)];
  }

  public startMission(): void {
    this.screen = 'playing';
    this.dispatchIndex = 0;
    this.score = 0;
    this.totalBytesSavedThisRun = 0;
    this.totalErrorsThisRun = 0;
    this.records = [];

    this.titleScreen.classList.add('hidden');
    this.summaryScreen.classList.add('hidden');
    this.playScreen.classList.remove('hidden');

    this.loadDispatch(0);
    this.syncWindowHandle();
  }

  private loadDispatch(index: number): void {
    this.dispatchIndex = index;
    this.trimmedIds.clear();
    this.dispatchErrors = 0;
    this.dispatchHints = 0;
    this.trimCombo = 0;
    this.meaningPct = 100;
    this.meaningRestoreTimer = 0;
    this.stamped = false;
    this.autoAdvanceTimer = 0;

    const mission = this.getCurrentMission();
    this.hudCodeEl.textContent = `DISPATCH ${index + 1}/${MISSIONS.length} // ${mission.code}`;
    this.hudTitleEl.textContent = mission.title;
    this.hudPriorityEl.textContent = mission.priority;
    this.hudPriorityEl.className = `priority-pill priority-${mission.priority}`;
    this.channelReadoutEl.textContent = mission.channel;
    this.briefingReadoutEl.textContent = mission.briefing;

    this.stampOverlayEl.classList.add('hidden');
    this.btnHint.disabled = false;

    const verb = this.isTouchDevice ? 'Tap' : 'Click';
    this.setStatusLog(
      `${verb} wordy or redundant phrases to compress them. Keep essential mission facts intact.`,
      'info'
    );

    this.renderParagraph();
    this.updateGauges();
    this.syncWindowHandle();
  }

  private renderParagraph(): void {
    const mission = this.getCurrentMission();
    this.paragraphEl.innerHTML = '';

    for (const seg of mission.segments) {
      if (seg.kind === 'plain') {
        this.paragraphEl.appendChild(document.createTextNode(seg.text));
        continue;
      }

      if (seg.kind === 'wordy' && this.trimmedIds.has(seg.id)) {
        const rep = seg.replacement ?? '';
        const saved = Math.max(1, countBytes(seg.text) - countBytes(rep));
        if (rep.length > 0) {
          const span = document.createElement('span');
          span.className = 'seg-trimmed';
          span.dataset.segId = seg.id;
          span.innerHTML = `${this.escapeHtml(rep)}<span class="seg-delta">-${saved}B</span>`;
          this.paragraphEl.appendChild(span);
        }
        continue;
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'seg-btn';
      btn.dataset.segId = seg.id;
      btn.textContent = seg.text;
      btn.addEventListener('click', (ev) => {
        const rect = btn.getBoundingClientRect();
        const cx = ev.clientX || rect.left + rect.width * 0.5;
        const cy = ev.clientY || rect.top + rect.height * 0.5;
        this.activateSegment(seg.id, cx, cy);
      });
      this.paragraphEl.appendChild(btn);
    }
  }

  public activateSegment(segmentId: string, clientX?: number, clientY?: number): boolean {
    if (this.screen !== 'playing' || this.stamped) return false;
    this.audio.unlock();

    const mission = this.getCurrentMission();
    const seg = mission.segments.find((s) => s.id === segmentId);
    if (!seg || seg.kind === 'plain') return false;

    const cx = clientX ?? window.innerWidth * 0.5;
    const cy = clientY ?? window.innerHeight * 0.5;

    if (seg.kind === 'wordy') {
      if (this.trimmedIds.has(seg.id)) return false;

      const beforeBytes = countBytes(buildDispatchText(mission.segments, this.trimmedIds));
      this.trimmedIds.add(seg.id);
      const afterBytes = countBytes(buildDispatchText(mission.segments, this.trimmedIds));
      const deltaBytes = Math.max(1, beforeBytes - afterBytes);

      this.trimCombo++;
      this.totalBytesSavedThisRun += deltaBytes;
      this.score += 100 + deltaBytes * 5 + Math.min(this.trimCombo - 1, 5) * 15;

      this.audio.playTrimSfx(this.trimCombo);
      this.backdrop.emitTrimBurst(cx, cy);
      navigator.vibrate?.(12);

      const repDisplay = seg.replacement ? `"${seg.replacement}"` : '(removed)';
      this.setStatusLog(
        `TRIMMED [${seg.category ?? 'Clutter'}]: "${seg.text}" → ${repDisplay} (-${deltaBytes} B)`,
        'ok'
      );

      this.renderParagraph();
      this.updateGauges();
      this.checkDispatchComplete();
      this.syncWindowHandle();
      return true;
    }

    // Essential fact clicked — warning beep, brief red flash & meaning dip, instant restore!
    this.dispatchErrors++;
    this.totalErrorsThisRun++;
    this.trimCombo = 0;
    this.meaningPct = 84;
    this.meaningRestoreTimer = 0.55;

    this.audio.playErrorSfx();
    this.backdrop.emitErrorPulse(cx, cy);
    navigator.vibrate?.([25, 30, 25]);

    const btn = this.paragraphEl.querySelector<HTMLButtonElement>(`[data-seg-id="${seg.id}"]`);
    if (btn) {
      btn.classList.remove('error-flash');
      void btn.offsetWidth;
      btn.classList.add('error-flash');
    }

    this.setStatusLog(
      `RESTORED: ${seg.note ?? `"${seg.text}" is an essential mission fact — cannot cut.`}`,
      'err'
    );

    this.updateGauges();
    this.syncWindowHandle();
    return false;
  }

  private triggerHint(): void {
    if (this.screen !== 'playing' || this.stamped) return;
    const mission = this.getCurrentMission();
    const nextWordy = mission.segments.find(
      (s) => s.kind === 'wordy' && !this.trimmedIds.has(s.id)
    );
    if (!nextWordy) return;

    this.dispatchHints++;
    this.audio.playHintSfx();

    const btn = this.paragraphEl.querySelector<HTMLButtonElement>(
      `[data-seg-id="${nextWordy.id}"]`
    );
    if (btn) {
      btn.classList.remove('hint-pulse');
      void btn.offsetWidth;
      btn.classList.add('hint-pulse');
      btn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    this.setStatusLog(
      `SCANNER HINT: Check the highlighted ${nextWordy.category?.toLowerCase() ?? 'wordy phrase'}.`,
      'info'
    );
  }

  private checkDispatchComplete(): void {
    const mission = this.getCurrentMission();
    const currentText = buildDispatchText(mission.segments, this.trimmedIds);
    const currentBytes = countBytes(currentText);
    const totalWordy = mission.segments.filter((s) => s.kind === 'wordy').length;

    if (currentBytes <= mission.targetBytes && this.trimmedIds.size >= totalWordy) {
      this.stamped = true;
      this.meaningPct = 100;
      this.meaningRestoreTimer = 0;
      this.autoAdvanceTimer = 2.6;
      this.btnHint.disabled = true;

      const originalText = buildDispatchText(mission.segments, new Set());
      const origBytes = countBytes(originalText);
      const saved = origBytes - currentBytes;

      // Perfect dispatch bonus
      if (this.dispatchErrors === 0) {
        this.score += 150;
      }

      this.records.push({
        missionId: mission.id,
        originalBytes: origBytes,
        finalBytes: currentBytes,
        originalWords: countWords(originalText),
        finalWords: countWords(currentText),
        errors: this.dispatchErrors,
        hintsUsed: this.dispatchHints,
      });

      this.audio.playStampSfx();
      this.backdrop.emitStampWave();

      this.stampSubEl.textContent = `${saved} bytes trimmed (${origBytes}B → ${currentBytes}B) • 100% Meaning Preserved`;
      this.btnNext.textContent =
        this.dispatchIndex + 1 < MISSIONS.length ? 'Next Dispatch →' : 'View Mission Report →';
      this.stampOverlayEl.classList.remove('hidden');

      this.setStatusLog(
        `DISPATCH ${mission.code} CLEARED! Under ${mission.targetBytes}B limit with 100% meaning intact.`,
        'ok'
      );
      this.updateGauges();
    }
  }

  public nextDispatch(): void {
    if (this.screen !== 'playing') return;
    if (this.dispatchIndex + 1 < MISSIONS.length) {
      this.loadDispatch(this.dispatchIndex + 1);
    } else {
      this.finishAllMissions();
    }
  }

  private finishAllMissions(): void {
    this.screen = 'gameover';
    this.stamped = false;
    this.autoAdvanceTimer = 0;

    this.playScreen.classList.add('hidden');
    this.summaryScreen.classList.remove('hidden');

    this.audio.playMissionCompleteSfx();
    this.backdrop.emitStampWave();

    const totalWordyAcrossAll = MISSIONS.reduce(
      (acc, m) => acc + m.segments.filter((s) => s.kind === 'wordy').length,
      0
    );
    const totalClicks = totalWordyAcrossAll + this.totalErrorsThisRun;
    const accuracy = totalClicks > 0 ? Math.round((totalWordyAcrossAll / totalClicks) * 100) : 100;

    const rank = this.computeRank(accuracy);
    this.summaryRankEl.textContent = `RANK // ${rank}`;
    this.sumScoreEl.textContent = String(this.score);
    this.sumBytesEl.textContent = `${this.totalBytesSavedThisRun} B`;
    this.sumAccuracyEl.textContent = `${accuracy}%`;

    this.savedStats = {
      bestScore: Math.max(this.savedStats.bestScore, this.score),
      missionsCompleted: this.savedStats.missionsCompleted + 1,
      totalBytesSaved: this.savedStats.totalBytesSaved + this.totalBytesSavedThisRun,
    };
    void saveState('telemetry_trim_stats', this.savedStats);

    this.syncWindowHandle();
  }

  private computeRank(accuracy: number): string {
    if (accuracy >= 95) return 'CHIEF TELEMETRY EDITOR';
    if (accuracy >= 82) return 'SENIOR COMMS OFFICER';
    return 'ORBITAL DISPATCH EDITOR';
  }

  private updateGauges(): void {
    const mission = this.getCurrentMission();
    const originalText = buildDispatchText(mission.segments, new Set());
    const currentText = buildDispatchText(mission.segments, this.trimmedIds);

    const originalBytes = countBytes(originalText);
    const currentBytes = countBytes(currentText);
    const currentWords = countWords(currentText);
    const totalWordy = mission.segments.filter((s) => s.kind === 'wordy').length;
    const underLimit = currentBytes <= mission.targetBytes;

    // Score & trim counter
    this.hudScoreEl.textContent = `SCORE ${this.score}`;
    this.trimCounterEl.textContent = `TRIMS ${this.trimmedIds.size}/${totalWordy}`;

    // Number-line byte budget calculation (scale from 0 to originalBytes * 1.06)
    const maxScale = Math.max(originalBytes * 1.04, mission.targetBytes + 10);
    const limitPct = Math.min(92, Math.max(25, (mission.targetBytes / maxScale) * 100));
    const currentPct = Math.min(100, Math.max(2, (currentBytes / maxScale) * 100));

    this.byteReadoutEl.textContent = `${currentBytes} / ${mission.targetBytes} BYTES`;
    this.byteReadoutEl.className = `gauge-value ${underLimit ? 'ok' : ''}`;

    this.nlSafeZoneEl.style.width = `${limitPct}%`;
    this.nlLimitMarkerEl.style.left = `${limitPct}%`;
    this.nlFillEl.style.width = `${currentPct}%`;
    this.nlFillEl.className = `numberline-fill ${underLimit ? 'ok' : ''}`;
    this.nlNeedleEl.style.left = `${currentPct}%`;
    this.nlNeedleEl.className = `numberline-needle ${underLimit ? 'ok' : ''}`;

    this.wordReadoutEl.textContent = `WORDS: ${currentWords} / ${mission.targetWords}`;
    if (underLimit) {
      this.overReadoutEl.textContent = 'WITHIN LIMIT ✓';
      this.overReadoutEl.style.color = '#34d399';
    } else {
      this.overReadoutEl.textContent = `TRIM ${currentBytes - mission.targetBytes} MORE B`;
      this.overReadoutEl.style.color = '#fbbf24';
    }

    // Meaning Preservation meter
    const dipped = this.meaningPct < 100;
    this.meaningReadoutEl.textContent = `${this.meaningPct}%`;
    this.meaningReadoutEl.className = `gauge-value ${dipped ? 'danger' : 'ok'}`;
    this.meaningFillEl.style.width = `${this.meaningPct}%`;
    this.meaningFillEl.className = `meaning-bar-fill ${dipped ? 'dip' : ''}`;
    this.meaningStatusEl.textContent = dipped ? 'FACT RESTORED!' : 'ALL FACTS INTACT';
    this.meaningStatusEl.style.color = dipped ? '#f87171' : '#94a3b8';
    this.errorReadoutEl.textContent = `RESTORES: ${this.dispatchErrors}`;
  }

  private setStatusLog(message: string, tone: 'info' | 'ok' | 'err'): void {
    this.statusLogEl.textContent = message;
    this.statusLogEl.className = `status-log-text ${tone}`;
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  private stepSimulation(dt: number): void {
    if (this.paused) return;

    this.backdrop.step(dt);

    // Snap Meaning Preservation meter back to 100% right after instant text restore
    if (this.meaningRestoreTimer > 0) {
      this.meaningRestoreTimer -= dt;
      if (this.meaningRestoreTimer <= 0) {
        this.meaningRestoreTimer = 0;
        this.meaningPct = 100;
        if (this.screen === 'playing') {
          this.updateGauges();
        }
      }
    }

    // Auto-advance to next dispatch after green checkmark stamp
    if (this.screen === 'playing' && this.stamped && this.autoAdvanceTimer > 0) {
      this.autoAdvanceTimer -= dt;
      if (this.autoAdvanceTimer <= 0) {
        this.autoAdvanceTimer = 0;
        this.nextDispatch();
      }
    }

    this.syncWindowHandle();
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - this.lastTimestamp) / 1000, 0.1);
      this.lastTimestamp = now;
      this.stepSimulation(dt);
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private buildSnapshot(): GameStateSnapshot {
    const mission = this.getCurrentMission();
    const origText = buildDispatchText(mission.segments, new Set());
    const currText = buildDispatchText(mission.segments, this.trimmedIds);
    const totalWordy = mission.segments.filter((s) => s.kind === 'wordy').length;
    const cleanDispatches = this.records.filter((r) => r.errors === 0).length;

    return {
      screen: this.screen,
      score: this.score,
      lives: 3,
      dispatchIndex: this.dispatchIndex,
      totalDispatches: MISSIONS.length,
      missionCode: mission.code,
      currentBytes: countBytes(currText),
      originalBytes: countBytes(origText),
      targetBytes: mission.targetBytes,
      currentWords: countWords(currText),
      originalWords: countWords(origText),
      targetWords: mission.targetWords,
      meaningPct: this.meaningPct,
      trimmedCount: this.trimmedIds.size,
      totalTrims: totalWordy,
      errorsCount: this.totalErrorsThisRun,
      stamped: this.stamped,
      muted: this.audio.isMuted(),
      player: {
        rank: this.computeRank(100),
        bytesSaved: this.totalBytesSavedThisRun,
        cleanDispatches,
      },
    };
  }

  private syncWindowHandle(): void {
    if (window.game) {
      window.game.state = this.buildSnapshot();
    }
  }

  private registerWindowHandle(): void {
    const handle: GameHandle = {
      state: this.buildSnapshot(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(stepDt);
        }
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startMission: () => {
        this.startMission();
      },
      activateSegment: (segmentId: string) => this.activateSegment(segmentId),
      nextDispatch: () => {
        this.nextDispatch();
      },
    };
    window.game = handle;
  }

  public dispose(): void {
    window.cancelAnimationFrame(this.rafId);
    this.audio.dispose();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new TelemetryTrimApp();
});
