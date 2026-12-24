import { HudSnapshot } from '../types';

export interface HudCallbacks {
  onStart: () => void;
  onPlayAgain: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onResume: () => void;
  onRestartFromPause: () => void;
}

export class HudController {
  private readonly hudBar = document.getElementById('hud-bar')!;
  private readonly hudFooter = document.getElementById('hud-footer')!;
  private readonly controlHint = document.getElementById('control-hint')!;
  private readonly timerPlate = document.getElementById('timer-plate')!;
  private readonly timerValue = document.getElementById('hud-timer')!;
  private readonly stationValue = document.getElementById('hud-station')!;
  private readonly stationTrack = document.getElementById('station-track')!;
  private readonly scoreValue = document.getElementById('hud-score')!;
  private readonly streakValue = document.getElementById('hud-streak')!;
  private readonly btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private readonly btnPause = document.getElementById('btn-pause') as HTMLButtonElement;

  private readonly titleOverlay = document.getElementById('title-overlay')!;
  private readonly btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private readonly titleRecord = document.getElementById('title-record')!;

  private readonly pauseOverlay = document.getElementById('pause-overlay')!;
  private readonly btnResume = document.getElementById('btn-resume') as HTMLButtonElement;
  private readonly btnRestartPause = document.getElementById('btn-restart-pause') as HTMLButtonElement;

  private readonly summaryOverlay = document.getElementById('summary-overlay')!;
  private readonly summaryBadgeText = document.getElementById('summary-badge-text')!;
  private readonly summaryTitle = document.getElementById('summary-title')!;
  private readonly summarySubtitle = document.getElementById('summary-subtitle')!;
  private readonly statScore = document.getElementById('stat-score')!;
  private readonly statAligned = document.getElementById('stat-aligned')!;
  private readonly statStreak = document.getElementById('stat-streak')!;
  private readonly statTime = document.getElementById('stat-time')!;
  private readonly summaryRecord = document.getElementById('summary-record')!;
  private readonly btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;

  private stationNodes: HTMLDivElement[] = [];

  constructor(callbacks: HudCallbacks) {
    this.updateDeviceHint();

    this.btnStart.addEventListener('click', () => callbacks.onStart());
    this.btnPlayAgain.addEventListener('click', () => callbacks.onPlayAgain());
    this.btnMute.addEventListener('click', () => callbacks.onToggleMute());
    this.btnPause.addEventListener('click', () => callbacks.onTogglePause());
    this.btnResume.addEventListener('click', () => callbacks.onResume());
    this.btnRestartPause.addEventListener('click', () => callbacks.onRestartFromPause());

    // Keyboard shortcut on title/summary screens
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (!this.titleOverlay.classList.contains('hidden') && !this.btnStart.disabled) {
        e.preventDefault();
        callbacks.onStart();
      } else if (!this.summaryOverlay.classList.contains('hidden')) {
        e.preventDefault();
        callbacks.onPlayAgain();
      }
    });
  }

  public setReady(): void {
    this.btnStart.disabled = false;
  }

  private updateDeviceHint(): void {
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
    this.controlHint.textContent = isTouch
      ? 'Tap any phrase on the approaching track to cycle its form until all slots match.'
      : 'Click any phrase (or press 1–3 / Space) to cycle its form until all slots match.';
  }

  public render(snap: HudSnapshot): void {
    const isPlaying = snap.screen === 'playing';
    const isPaused = snap.screen === 'paused';
    const isTitle = snap.screen === 'title';
    const isOver = snap.screen === 'gameover';

    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.pauseOverlay.classList.toggle('hidden', !isPaused);
    this.summaryOverlay.classList.toggle('hidden', !isOver);
    this.hudBar.classList.toggle('hidden', isTitle);
    this.hudFooter.classList.toggle('hidden', !isPlaying);

    // Timer
    this.timerValue.textContent = `${snap.timer.toFixed(1)}s`;
    this.timerPlate.classList.toggle('timer-danger', snap.timer <= 12);
    this.timerPlate.classList.toggle('timer-warn', snap.timer > 12 && snap.timer <= 25);

    // Station progress
    this.stationValue.textContent = `${snap.currentStation} / ${snap.totalStations}`;
    if (this.stationNodes.length !== snap.totalStations) {
      this.stationTrack.innerHTML = '';
      this.stationNodes = [];
      for (let i = 0; i < snap.totalStations; i++) {
        const node = document.createElement('div');
        node.className = 'station-node';
        this.stationTrack.appendChild(node);
        this.stationNodes.push(node);
      }
    }
    this.stationNodes.forEach((node, idx) => {
      const status = snap.segmentStatuses[idx] ?? 'upcoming';
      node.className = 'station-node';
      if (status === 'aligned') {
        node.classList.add('aligned');
      } else if (status === 'delayed') {
        node.classList.add('delayed');
      } else if (idx === snap.currentStation - 1 && isPlaying) {
        node.classList.add('active');
      }
    });

    // Score, streak, mute
    this.scoreValue.textContent = String(snap.score);
    this.streakValue.textContent = `x${snap.streak}`;
    this.btnMute.textContent = snap.muted ? 'MUTED' : 'SFX ON';
    this.btnPause.textContent = isPaused ? 'RESUME' : 'PAUSE';

    // Title records
    this.titleRecord.innerHTML = `BEST SCORE: <strong>${snap.highScore}</strong> &nbsp;|&nbsp; ROUTES CLEARED: <strong>${snap.runsCleared}</strong>`;

    // Summary card
    if (isOver) {
      if (snap.won) {
        this.summaryBadgeText.textContent = 'TERMINAL ARRIVAL // ON SCHEDULE';
        this.summaryTitle.textContent = 'Route Complete';
        this.summarySubtitle.textContent =
          snap.delayedCount === 0
            ? 'Flawless syntactic engineering! Every rail segment locked into perfect parallel symmetry.'
            : `Monorail reached the terminal with ${snap.alignedCount} of ${snap.totalStations} segments aligned smoothly.`;
      } else {
        this.summaryBadgeText.textContent = 'SERVICE HALTED // SCHEDULE EXPIRED';
        this.summaryTitle.textContent = 'Time Expired';
        this.summarySubtitle.textContent =
          'Derailed delays ran down the route clock. Spot mismatched gerunds, infinitives, and clauses faster on the next run!';
      }

      this.statScore.textContent = String(snap.score);
      this.statAligned.textContent = `${snap.alignedCount} / ${snap.totalStations}`;
      this.statStreak.textContent = `x${snap.bestStreak}`;
      this.statTime.textContent = `${snap.timer.toFixed(1)}s`;
      this.summaryRecord.innerHTML = `HIGH SCORE: <strong>${Math.max(snap.highScore, snap.score)}</strong>`;
    }
  }
}
