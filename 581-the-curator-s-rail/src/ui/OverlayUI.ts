import EventEmitter from 'eventemitter3';
import type { ActiveBookInspection, GenreId, HudSnapshot, PowerUpId } from '../types';

export interface OverlayEvents {
  start: () => void;
  restart: () => void;
  toggleMute: () => void;
  clueClick: (clueId: string) => void;
  powerUp: (id: PowerUpId) => void;
  routeGenre: (genre: GenreId) => void;
}

export class OverlayUI extends EventEmitter<OverlayEvents> {
  private hudTop: HTMLElement;
  private deskColumn: HTMLElement;
  private scoreEl: HTMLElement;
  private waveEl: HTMLElement;
  private streakEl: HTMLElement;
  private sealsEl: HTMLElement;
  private muteBtn: HTMLButtonElement;
  private restartBtn: HTMLButtonElement;
  private toastEl: HTMLElement;

  private bookTitleEl: HTMLElement;
  private bookAuthorEl: HTMLElement;
  private cluePillEl: HTMLElement;
  private excerptBodyEl: HTMLElement;
  private clueNotesEl: HTMLElement;
  private cardHintEl: HTMLElement;

  private pwrCatBtn: HTMLButtonElement;
  private pwrMagnifyBtn: HTMLButtonElement;
  private pwrMagnetBtn: HTMLButtonElement;
  private pwrCatCount: HTMLElement;
  private pwrMagnifyCount: HTMLElement;
  private pwrMagnetCount: HTMLElement;

  private titleModal: HTMLElement;
  private gameoverModal: HTMLElement;
  private startBtn: HTMLButtonElement;
  private playAgainBtn: HTMLButtonElement;
  private titleControlsCaption: HTMLElement;

  private sumRankEl: HTMLElement;
  private sumScoreEl: HTMLElement;
  private sumBestEl: HTMLElement;
  private sumShelvedEl: HTMLElement;
  private sumStreakEl: HTMLElement;

  private toastTimer: number | null = null;
  private lastRenderedBookKey = '';
  private isCoarsePointer = false;

  constructor() {
    super();
    this.hudTop = document.getElementById('hud-top')!;
    this.deskColumn = document.getElementById('desk-column')!;
    this.scoreEl = document.getElementById('hud-score')!;
    this.waveEl = document.getElementById('hud-wave')!;
    this.streakEl = document.getElementById('hud-streak')!;
    this.sealsEl = document.getElementById('hud-seals')!;
    this.muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;
    this.restartBtn = document.getElementById('btn-restart') as HTMLButtonElement;
    this.toastEl = document.getElementById('toast-banner')!;

    this.bookTitleEl = document.getElementById('book-title')!;
    this.bookAuthorEl = document.getElementById('book-author')!;
    this.cluePillEl = document.getElementById('clue-pill')!;
    this.excerptBodyEl = document.getElementById('excerpt-body')!;
    this.clueNotesEl = document.getElementById('clue-notes')!;
    this.cardHintEl = document.getElementById('card-hint-text')!;

    this.pwrCatBtn = document.getElementById('pwr-cat') as HTMLButtonElement;
    this.pwrMagnifyBtn = document.getElementById('pwr-magnify') as HTMLButtonElement;
    this.pwrMagnetBtn = document.getElementById('pwr-magnet') as HTMLButtonElement;
    this.pwrCatCount = document.getElementById('pwr-cat-count')!;
    this.pwrMagnifyCount = document.getElementById('pwr-magnify-count')!;
    this.pwrMagnetCount = document.getElementById('pwr-magnet-count')!;

    this.titleModal = document.getElementById('title-modal')!;
    this.gameoverModal = document.getElementById('gameover-modal')!;
    this.startBtn = document.getElementById('btn-start') as HTMLButtonElement;
    this.playAgainBtn = document.getElementById('btn-play-again') as HTMLButtonElement;
    this.titleControlsCaption = document.getElementById('title-controls-caption')!;

    this.sumRankEl = document.getElementById('summary-rank')!;
    this.sumScoreEl = document.getElementById('sum-score')!;
    this.sumBestEl = document.getElementById('sum-best')!;
    this.sumShelvedEl = document.getElementById('sum-shelved')!;
    this.sumStreakEl = document.getElementById('sum-streak')!;

    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.applyDeviceCopy();
    this.bindEvents();
  }

  private applyDeviceCopy(): void {
    if (this.isCoarsePointer) {
      this.titleControlsCaption.textContent =
        'Tap genre shelves or drag books to route · Tap clue phrases to highlight';
      this.cardHintEl.textContent = 'Tap clues to highlight · Tap a shelf to route';
    } else {
      this.titleControlsCaption.textContent =
        'Click shelves or press 1–6 to route · Drag books directly · Q/W/E for Power-Ups';
      this.cardHintEl.textContent = 'Click clue phrases (+bonus) · Press 1–6 or click a shelf';
    }
  }

  private bindEvents(): void {
    this.startBtn.addEventListener('click', () => this.emit('start'));
    this.playAgainBtn.addEventListener('click', () => this.emit('restart'));
    this.restartBtn.addEventListener('click', () => this.emit('restart'));
    this.muteBtn.addEventListener('click', () => this.emit('toggleMute'));

    this.pwrCatBtn.addEventListener('click', () => this.emit('powerUp', 'cat'));
    this.pwrMagnifyBtn.addEventListener('click', () => this.emit('powerUp', 'magnify'));
    this.pwrMagnetBtn.addEventListener('click', () => this.emit('powerUp', 'magnet'));

    // Also allow tapping anywhere on the title backdrop to start
    this.titleModal.addEventListener('click', (e) => {
      if (e.target === this.titleModal) {
        this.emit('start');
      }
    });
  }

  public setMutedLabel(muted: boolean): void {
    this.muteBtn.textContent = muted ? 'Sound: Off' : 'Sound: On';
  }

  public showToast(message: string, kind: 'info' | 'success' | 'error' = 'info', durationMs = 2100): void {
    this.toastEl.textContent = message;
    this.toastEl.className = `toast-banner visible ${kind === 'info' ? '' : kind}`;
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('visible');
      this.toastTimer = null;
    }, durationMs);
  }

  public render(snap: HudSnapshot): void {
    const isPlaying = snap.screen === 'playing';
    const isTitle = snap.screen === 'title';
    const isGameOver = snap.screen === 'gameover';

    this.hudTop.classList.toggle('visible', isPlaying);
    this.deskColumn.classList.toggle('visible', isPlaying);
    this.titleModal.classList.toggle('hidden', !isTitle);
    this.gameoverModal.classList.toggle('hidden', !isGameOver);

    this.scoreEl.textContent = snap.score.toLocaleString();
    this.waveEl.textContent = `${snap.wave}`;
    this.streakEl.textContent = `x${snap.multiplier} Streak (${snap.streak})`;
    this.streakEl.classList.toggle('hot', snap.multiplier >= 3);

    // Curator Seals (lives)
    if (this.sealsEl.childElementCount !== snap.maxLives) {
      this.sealsEl.innerHTML = '';
      for (let i = 0; i < snap.maxLives; i++) {
        const pip = document.createElement('span');
        pip.className = 'seal-pip';
        this.sealsEl.appendChild(pip);
      }
    }
    for (let i = 0; i < snap.maxLives; i++) {
      const pip = this.sealsEl.children[i];
      if (pip) {
        pip.classList.toggle('lost', i >= snap.lives);
      }
    }

    // Power-ups
    this.pwrCatCount.textContent =
      snap.powerUps.catActiveSeconds > 0
        ? `${Math.ceil(snap.powerUps.catActiveSeconds)}s`
        : `${snap.powerUps.cat}`;
    this.pwrCatBtn.classList.toggle('active', snap.powerUps.catActiveSeconds > 0);
    this.pwrCatBtn.disabled = snap.powerUps.cat <= 0 && snap.powerUps.catActiveSeconds <= 0;

    this.pwrMagnifyCount.textContent = `${snap.powerUps.magnify}`;
    this.pwrMagnifyBtn.disabled =
      snap.powerUps.magnify <= 0 || !snap.activeBook || snap.activeBook.magnified;

    this.pwrMagnetCount.textContent = `${snap.powerUps.magnet}`;
    this.pwrMagnetBtn.disabled = snap.powerUps.magnet <= 0 || snap.queueCount <= 0;

    // Render active book excerpt only when its inspection state changes
    this.renderBookInspection(snap.activeBook, snap.pauseLockSeconds > 0);

    // Game Over summary
    if (isGameOver) {
      this.sumScoreEl.textContent = snap.score.toLocaleString();
      this.sumBestEl.textContent = snap.bestScore.toLocaleString();
      this.sumShelvedEl.textContent = `${snap.shelvedCount}`;
      this.sumStreakEl.textContent = `x${Math.min(5, 1 + Math.floor(snap.bestStreak / 3))} (${snap.bestStreak})`;
      if (snap.shelvedCount >= 20) {
        this.sumRankEl.textContent = 'Master Literary Curator! Every wing of the bookshop shines.';
      } else if (snap.shelvedCount >= 10) {
        this.sumRankEl.textContent = 'Seasoned Bookseller! Sharp eye for subtle genre clues.';
      } else {
        this.sumRankEl.textContent = 'Apprentice Curator! Spot the signature clues and build your streak.';
      }
    }
  }

  private renderBookInspection(book: ActiveBookInspection | null, isPaused: boolean): void {
    const key = book
      ? `${book.instanceId}:${book.foundClueIds.join(',')}:${book.hitRedHerringIds.join(',')}:${book.magnified ? 1 : 0}:${isPaused ? 1 : 0}`
      : 'empty';

    if (key === this.lastRenderedBookKey) return;
    this.lastRenderedBookKey = key;

    if (!book) {
      this.bookTitleEl.textContent = 'Awaiting Volume...';
      this.bookAuthorEl.textContent = 'Next book arriving on the brass rail';
      this.cluePillEl.textContent = 'Clues 0/0';
      this.cluePillEl.className = 'clue-pill';
      this.excerptBodyEl.innerHTML =
        '<div class="excerpt-empty">Next volume gliding onto the sorting gate...</div>';
      this.clueNotesEl.innerHTML = '';
      return;
    }

    const { entry, foundClueIds, hitRedHerringIds, magnified } = book;
    const trueClues = entry.clues.filter((c) => !c.isRedHerring);
    const hasRedHerring = entry.clues.some((c) => c.isRedHerring);

    this.bookTitleEl.textContent = entry.title;
    this.bookAuthorEl.textContent = `by ${entry.author}`;

    if (hasRedHerring && !magnified) {
      this.cluePillEl.textContent = `Tricky · ${foundClueIds.length}/${trueClues.length}`;
      this.cluePillEl.className = 'clue-pill tricky';
    } else {
      this.cluePillEl.textContent = `Clues ${foundClueIds.length}/${trueClues.length}`;
      this.cluePillEl.className = 'clue-pill';
    }

    // Build clickable excerpt segments
    const text = entry.excerpt;
    type SpanMatch = { start: number; end: number; clueId: string; isRedHerring: boolean };
    const matches: SpanMatch[] = [];
    for (const clue of entry.clues) {
      const idx = text.indexOf(clue.phrase);
      if (idx !== -1) {
        matches.push({
          start: idx,
          end: idx + clue.phrase.length,
          clueId: clue.id,
          isRedHerring: Boolean(clue.isRedHerring),
        });
      }
    }
    matches.sort((a, b) => a.start - b.start);

    this.excerptBodyEl.innerHTML = '';
    let cursor = 0;
    for (const m of matches) {
      if (m.start < cursor) continue; // skip overlap
      if (m.start > cursor) {
        this.excerptBodyEl.appendChild(document.createTextNode(text.slice(cursor, m.start)));
      }
      const span = document.createElement('span');
      span.className = 'clue-phrase';
      span.textContent = text.slice(m.start, m.end);

      const isFound = foundClueIds.includes(m.clueId);
      const isHitHerring = hitRedHerringIds.includes(m.clueId);

      if (isFound) {
        span.classList.add('found');
      } else if (isHitHerring) {
        span.classList.add('red-herring-hit');
      } else if (magnified && m.isRedHerring) {
        span.classList.add('red-herring-dimmed');
      }

      span.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.emit('clueClick', m.clueId);
      });
      this.excerptBodyEl.appendChild(span);
      cursor = m.end;
    }
    if (cursor < text.length) {
      this.excerptBodyEl.appendChild(document.createTextNode(text.slice(cursor)));
    }

    // Render discovered clue tags
    this.clueNotesEl.innerHTML = '';
    for (const clue of entry.clues) {
      if (foundClueIds.includes(clue.id)) {
        const tag = document.createElement('span');
        tag.className = 'clue-tag';
        tag.textContent = `✦ ${clue.label}`;
        this.clueNotesEl.appendChild(tag);
      } else if (hitRedHerringIds.includes(clue.id)) {
        const tag = document.createElement('span');
        tag.className = 'clue-tag herring';
        tag.textContent = `✕ ${clue.label}`;
        this.clueNotesEl.appendChild(tag);
      }
    }
    if (this.clueNotesEl.childElementCount === 0 && isPaused) {
      const tag = document.createElement('span');
      tag.className = 'clue-tag herring';
      tag.textContent = 'Gate resetting...';
      this.clueNotesEl.appendChild(tag);
    }
  }
}
