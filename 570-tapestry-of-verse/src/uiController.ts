import { LoomAudio } from './audio';
import { ANTHOLOGY_POEMS, countPoemTargets } from './poems';
import {
  GameScreen,
  LineVisualRect,
  LoomBridge,
  PoemProgress,
  PoemSpec,
  RhymeLetter,
} from './types';

export interface UIHooks {
  onStateChange: () => void;
  onPoemCompleted: (poem: PoemSpec) => void;
  onAnthologyCompleted: () => void;
}

export class UIController {
  private audio: LoomAudio;
  private loom: LoomBridge;
  private hooks: UIHooks;

  public screen: GameScreen = 'title';
  public currentPoemIndex = 0;
  public score = 0;
  public activeLetter: RhymeLetter = 'A';
  public stitchesWoven = 0;
  public mistakes = 0;
  public progressMap = new Map<string, PoemProgress>();

  private isTouch = false;
  private beatPlaybackTimers: number[] = [];

  // DOM references
  private titleOverlay: HTMLElement;
  private btnStart: HTMLButtonElement;
  private hudScreen: HTMLElement;
  private hudFormBadge: HTMLElement;
  private hudPoemTitle: HTMLElement;
  private pillKnots: HTMLElement;
  private pillRhymes: HTMLElement;
  private pillBeats: HTMLElement;
  private pillVolta: HTMLElement;
  private hudScore: HTMLElement;
  private btnHint: HTMLButtonElement;
  private btnMute: HTMLButtonElement;
  private linesContainer: HTMLElement;
  private promptText: HTMLElement;
  private bobbinTray: HTMLElement;
  private anthologyDots: HTMLElement;

  private poemCompleteOverlay: HTMLElement;
  private completeEyebrow: HTMLElement;
  private completeTitle: HTMLElement;
  private completeInsight: HTMLElement;
  private btnNextPoem: HTMLButtonElement;

  private anthologyOverlay: HTMLElement;
  private anthologySummaryList: HTMLElement;
  private anthologyFinalScore: HTMLElement;
  private btnReplay: HTMLButtonElement;

  constructor(audio: LoomAudio, loom: LoomBridge, hooks: UIHooks) {
    this.audio = audio;
    this.loom = loom;
    this.hooks = hooks;

    this.isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    this.titleOverlay = document.getElementById('title-overlay')!;
    this.btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    this.hudScreen = document.getElementById('hud-screen')!;
    this.hudFormBadge = document.getElementById('hud-form-badge')!;
    this.hudPoemTitle = document.getElementById('hud-poem-title')!;
    this.pillKnots = document.getElementById('pill-knots')!;
    this.pillRhymes = document.getElementById('pill-rhymes')!;
    this.pillBeats = document.getElementById('pill-beats')!;
    this.pillVolta = document.getElementById('pill-volta')!;
    this.hudScore = document.getElementById('hud-score')!;
    this.btnHint = document.getElementById('btn-hint') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.linesContainer = document.getElementById('poem-lines-container')!;
    this.promptText = document.getElementById('prompt-text')!;
    this.bobbinTray = document.getElementById('bobbin-tray')!;
    this.anthologyDots = document.getElementById('anthology-dots')!;

    this.poemCompleteOverlay = document.getElementById('poem-complete-overlay')!;
    this.completeEyebrow = document.getElementById('complete-eyebrow')!;
    this.completeTitle = document.getElementById('complete-title')!;
    this.completeInsight = document.getElementById('complete-insight')!;
    this.btnNextPoem = document.getElementById('btn-next-poem') as HTMLButtonElement;

    this.anthologyOverlay = document.getElementById('anthology-overlay')!;
    this.anthologySummaryList = document.getElementById('anthology-summary-list')!;
    this.anthologyFinalScore = document.getElementById('anthology-final-score')!;
    this.btnReplay = document.getElementById('btn-replay') as HTMLButtonElement;

    this.initFreshProgress();
    this.bindControls();
    this.updateMuteLabel();
  }

  private initFreshProgress(): void {
    this.progressMap.clear();
    for (const poem of ANTHOLOGY_POEMS) {
      this.progressMap.set(poem.id, {
        poemId: poem.id,
        clearedKnots: new Set<string>(),
        taggedRhymes: {},
        markedBeats: new Set<string>(),
        voltaFound: false,
        completed: false,
      });
    }
  }

  hydrateFromSave(completedIds: string[], score: number, currentIndex: number): void {
    this.score = Number.isFinite(score) ? Math.max(0, score) : 0;
    this.currentPoemIndex = Math.max(0, Math.min(ANTHOLOGY_POEMS.length - 1, currentIndex));

    for (const poem of ANTHOLOGY_POEMS) {
      if (completedIds.includes(poem.id)) {
        const prog = this.progressMap.get(poem.id)!;
        this.markProgressComplete(poem, prog);
      }
    }
    this.loom.setIlluminatedCount(this.getCompletedCount());
    this.hooks.onStateChange();
  }

  private markProgressComplete(poem: PoemSpec, prog: PoemProgress): void {
    poem.lines.forEach((line, lIdx) => {
      prog.taggedRhymes[lIdx] = line.rhyme;
      line.syllables.forEach((syl, sIdx) => {
        if (syl.hasKnot) prog.clearedKnots.add(`${lIdx}:${sIdx}`);
        if (syl.stressed) prog.markedBeats.add(`${lIdx}:${sIdx}`);
      });
    });
    prog.voltaFound = true;
    prog.completed = true;
  }

  setSceneReady(): void {
    this.btnStart.disabled = false;
  }

  private bindControls(): void {
    this.btnStart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.startPlaying();
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.toggleMute();
      this.updateMuteLabel();
    });

    this.btnHint.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.showHint();
    });

    this.btnNextPoem.addEventListener('click', () => {
      this.audio.playClick();
      this.poemCompleteOverlay.classList.add('hidden');
      const completedCount = this.getCompletedCount();
      if (completedCount >= ANTHOLOGY_POEMS.length) {
        this.openAnthologyOverlay();
      } else {
        const nextIdx = this.findNextIncompleteIndex();
        this.loadPoem(nextIdx);
        this.screen = 'playing';
        this.hooks.onStateChange();
      }
    });

    this.btnReplay.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.resetAnthology();
    });

    window.addEventListener('resize', () => {
      this.syncLineRects();
    });
  }

  private updateMuteLabel(): void {
    this.btnMute.textContent = this.audio.isMuted() ? 'Sound: Off' : 'Sound: On';
  }

  public startPlaying(): void {
    this.titleOverlay.classList.add('hidden');
    this.poemCompleteOverlay.classList.add('hidden');
    this.anthologyOverlay.classList.add('hidden');
    this.hudScreen.classList.add('active');
    this.screen = 'playing';

    // If all poems were already completed in save, start fresh on poem 0
    if (this.getCompletedCount() >= ANTHOLOGY_POEMS.length) {
      this.initFreshProgress();
      this.score = 0;
      this.currentPoemIndex = 0;
      this.loom.setIlluminatedCount(0);
    }

    this.loadPoem(this.currentPoemIndex);
    this.hooks.onStateChange();
  }

  public resetAnthology(): void {
    this.clearBeatTimers();
    this.initFreshProgress();
    this.score = 0;
    this.stitchesWoven = 0;
    this.mistakes = 0;
    this.currentPoemIndex = 0;
    this.loom.setIlluminatedCount(0);
    this.anthologyOverlay.classList.add('hidden');
    this.poemCompleteOverlay.classList.add('hidden');
    this.hudScreen.classList.add('active');
    this.screen = 'playing';
    this.loadPoem(0);
    this.hooks.onStateChange();
  }

  public getCurrentPoem(): PoemSpec {
    return ANTHOLOGY_POEMS[this.currentPoemIndex];
  }

  public getCurrentProgress(): PoemProgress {
    return this.progressMap.get(this.getCurrentPoem().id)!;
  }

  public getCompletedCount(): number {
    let c = 0;
    for (const p of this.progressMap.values()) {
      if (p.completed) c++;
    }
    return c;
  }

  public getCompletedPoemIds(): string[] {
    const ids: string[] = [];
    for (const p of this.progressMap.values()) {
      if (p.completed) ids.push(p.poemId);
    }
    return ids;
  }

  private findNextIncompleteIndex(): number {
    for (let i = 0; i < ANTHOLOGY_POEMS.length; i++) {
      const idx = (this.currentPoemIndex + 1 + i) % ANTHOLOGY_POEMS.length;
      const prog = this.progressMap.get(ANTHOLOGY_POEMS[idx].id);
      if (prog && !prog.completed) return idx;
    }
    return 0;
  }

  public loadPoem(index: number): void {
    this.clearBeatTimers();
    this.currentPoemIndex = Math.max(0, Math.min(ANTHOLOGY_POEMS.length - 1, index));
    const poem = this.getCurrentPoem();
    this.activeLetter = poem.availableLetters[0];
    this.renderBoard();
    this.renderBobbinTray();
    this.renderAnthologyDots();
    this.updateHUD();
    requestAnimationFrame(() => this.syncLineRects());
  }

  private renderBoard(): void {
    const poem = this.getCurrentPoem();
    const prog = this.getCurrentProgress();

    this.hudFormBadge.textContent = `${poem.form} · ${poem.meterLabel}`;
    this.hudPoemTitle.textContent = poem.title;
    this.linesContainer.innerHTML = '';

    const colHeader = document.createElement('div');
    colHeader.className = 'loom-col-headers';
    colHeader.innerHTML = `<span>Turn</span><span>Stanza Syllables (Tap Stressed Beats)</span><span>Hear</span><span>Rhyme</span>`;
    this.linesContainer.appendChild(colHeader);

    poem.lines.forEach((line, lIdx) => {
      const row = document.createElement('div');
      row.className = 'poem-line-row';
      row.dataset.lineIndex = String(lIdx);

      const tagged = prog.taggedRhymes[lIdx];
      if (tagged) {
        row.classList.add(`rhyme-${tagged}`);
      }
      if (line.isVolta && prog.voltaFound) {
        row.classList.add('volta-marked');
      }

      // 1. Left Margin: Pattern Break / Volta Seal button
      const voltaBtn = document.createElement('button');
      voltaBtn.type = 'button';
      voltaBtn.className = 'volta-btn';
      voltaBtn.title = 'Mark Pattern Break / Turn';
      voltaBtn.setAttribute('aria-label', `Mark line ${lIdx + 1} as pattern break`);
      if (line.isVolta && prog.voltaFound) {
        voltaBtn.classList.add('found');
        voltaBtn.innerHTML = `<img src="assets/sprites/volta_seal.png" alt="Volta Seal" />`;
      } else {
        voltaBtn.textContent = 'Turn';
      }
      voltaBtn.addEventListener('click', (e) => {
        this.audio.unlockAndStartBgm();
        this.handleVoltaClick(lIdx, voltaBtn, e);
      });
      row.appendChild(voltaBtn);

      // 2. Center: Syllable Beat Grid
      const sylRow = document.createElement('div');
      sylRow.className = 'syllables-row';

      line.syllables.forEach((syl, sIdx) => {
        const key = `${lIdx}:${sIdx}`;
        const isKnotted = Boolean(syl.hasKnot && !prog.clearedKnots.has(key));
        const isMarked = prog.markedBeats.has(key);

        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'syllable-tile';
        tile.dataset.key = key;
        if (syl.joinPrev) tile.classList.add('word-join');
        if (syl.isEndWord) tile.classList.add('end-word');
        if (isMarked) tile.classList.add('stressed-found');
        if (isKnotted) tile.classList.add('knotted');

        tile.textContent = syl.text;

        if (isKnotted) {
          const knotWrap = document.createElement('span');
          knotWrap.className = 'knot-overlay';
          knotWrap.innerHTML = `<img src="assets/sprites/tangle_knot.png" alt="Tangle Knot" />`;
          tile.appendChild(knotWrap);
          tile.title = 'Tangled thread! Click to untie.';
        }

        tile.addEventListener('click', () => {
          this.audio.unlockAndStartBgm();
          this.handleSyllableClick(lIdx, sIdx, tile);
        });

        sylRow.appendChild(tile);
      });
      row.appendChild(sylRow);

      // 3. Listen Beat button
      const beatBtn = document.createElement('button');
      beatBtn.type = 'button';
      beatBtn.className = 'beat-play-btn';
      beatBtn.title = 'Hear the rhythm of this line';
      beatBtn.setAttribute('aria-label', `Play rhythm for line ${lIdx + 1}`);
      beatBtn.textContent = '♪';
      beatBtn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.playLineMeterPreview(lIdx, sylRow);
      });
      row.appendChild(beatBtn);

      // 4. Right Margin: End-Rhyme Slot (click or drop)
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = 'rhyme-slot';
      slot.dataset.lineIndex = String(lIdx);
      slot.title = 'Tag end-rhyme letter';
      if (tagged) {
        slot.classList.add('tagged', `tagged-${tagged}`);
        slot.textContent = tagged;
      } else {
        slot.textContent = '?';
      }

      slot.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.handleRhymeTag(lIdx, this.activeLetter, slot, row);
      });

      slot.addEventListener('dragover', (e) => {
        e.preventDefault();
        slot.classList.add('drag-over');
      });
      slot.addEventListener('dragleave', () => {
        slot.classList.remove('drag-over');
      });
      slot.addEventListener('drop', (e) => {
        e.preventDefault();
        slot.classList.remove('drag-over');
        const letter = e.dataTransfer?.getData('text/plain') as RhymeLetter | undefined;
        if (letter && ['A', 'B', 'C', 'D'].includes(letter)) {
          this.selectBobbin(letter);
          this.handleRhymeTag(lIdx, letter, slot, row);
        }
      });

      row.appendChild(slot);
      this.linesContainer.appendChild(row);
    });
  }

  private renderBobbinTray(): void {
    const poem = this.getCurrentPoem();
    this.bobbinTray.innerHTML = `<span class="tray-label">Rhyme Thread:</span>`;
    for (const letter of poem.availableLetters) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bobbin-btn';
      btn.dataset.letter = letter;
      btn.textContent = letter;
      btn.draggable = true;
      if (letter === this.activeLetter) {
        btn.classList.add('selected');
      }
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.selectBobbin(letter);
      });
      btn.addEventListener('dragstart', (e) => {
        e.dataTransfer?.setData('text/plain', letter);
        this.selectBobbin(letter);
      });
      this.bobbinTray.appendChild(btn);
    }
  }

  public selectBobbin(letter: RhymeLetter): void {
    const poem = this.getCurrentPoem();
    if (!poem.availableLetters.includes(letter)) return;
    this.activeLetter = letter;
    this.bobbinTray.querySelectorAll('.bobbin-btn').forEach((el) => {
      el.classList.toggle('selected', (el as HTMLElement).dataset.letter === letter);
    });
    this.hooks.onStateChange();
  }

  private renderAnthologyDots(): void {
    this.anthologyDots.innerHTML = '';
    ANTHOLOGY_POEMS.forEach((p, idx) => {
      const prog = this.progressMap.get(p.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'anthology-dot';
      if (idx === this.currentPoemIndex) btn.classList.add('active');
      if (prog?.completed) btn.classList.add('completed');
      btn.textContent = `${idx + 1}. ${p.form}`;
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.loadPoem(idx);
        this.hooks.onStateChange();
      });
      this.anthologyDots.appendChild(btn);
    });
  }

  private handleSyllableClick(lineIdx: number, sylIdx: number, tile: HTMLButtonElement): void {
    if (this.screen !== 'playing') return;
    const poem = this.getCurrentPoem();
    const prog = this.getCurrentProgress();
    const syl = poem.lines[lineIdx].syllables[sylIdx];
    const key = `${lineIdx}:${sylIdx}`;
    const rect = tile.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;

    // 1. Untie tangle knot if present
    if (syl.hasKnot && !prog.clearedKnots.has(key)) {
      prog.clearedKnots.add(key);
      this.score += 35;
      this.stitchesWoven++;
      tile.classList.remove('knotted');
      tile.querySelector('.knot-overlay')?.remove();
      this.audio.playKnotUntie();
      this.loom.triggerKnotUntie(cx, cy);
      navigator.vibrate?.(15);
      this.updateHUD('Tangle knot cleared! Now weave its rhythm beat.');
      this.checkPoemCompletion();
      return;
    }

    // 2. Check stressed syllable
    if (prog.markedBeats.has(key)) {
      // Already woven: replay gentle pluck + beat pulse!
      this.audio.playStressPluck(sylIdx % 5);
      this.loom.triggerBeatPulse(lineIdx, cx, cy, prog.taggedRhymes[lineIdx] ?? null);
      return;
    }

    if (syl.stressed) {
      prog.markedBeats.add(key);
      this.score += 20;
      this.stitchesWoven++;
      tile.classList.add('stressed-found');
      this.audio.playStressPluck(sylIdx % 5);
      this.loom.triggerBeatPulse(lineIdx, cx, cy, prog.taggedRhymes[lineIdx] ?? null);
      navigator.vibrate?.(12);
      this.updateHUD();
      this.checkPoemCompletion();
    } else {
      this.mistakes++;
      this.audio.playSoftTap();
      tile.classList.remove('shake-soft');
      void tile.offsetWidth;
      tile.classList.add('shake-soft');
      this.updateHUD(`"${syl.text}" is a soft (unstressed) beat—try a stronger syllable or press ♪ to listen!`);
    }
  }

  private handleRhymeTag(
    lineIdx: number,
    letter: RhymeLetter,
    slot: HTMLButtonElement,
    row: HTMLElement,
  ): void {
    if (this.screen !== 'playing') return;
    const poem = this.getCurrentPoem();
    const prog = this.getCurrentProgress();
    const expected = poem.lines[lineIdx].rhyme;

    if (prog.taggedRhymes[lineIdx] === expected) {
      // Already tagged correctly — play shimmer
      this.audio.playRhymeWeave(poem.availableLetters.indexOf(expected));
      this.loom.triggerRhymeWeave(lineIdx, expected);
      return;
    }

    if (letter === expected) {
      prog.taggedRhymes[lineIdx] = letter;
      this.score += 40;
      this.stitchesWoven++;
      slot.className = `rhyme-slot tagged tagged-${letter}`;
      slot.textContent = letter;
      row.classList.remove('rhyme-A', 'rhyme-B', 'rhyme-C', 'rhyme-D');
      row.classList.add(`rhyme-${letter}`);

      this.audio.playRhymeWeave(poem.availableLetters.indexOf(letter));
      this.syncLineRects();
      this.loom.triggerRhymeWeave(lineIdx, letter);
      navigator.vibrate?.(16);

      // Auto-advance active bobbin to the next untagged line's needed letter? No, keep player agency, just update HUD.
      this.updateHUD(`Line ${lineIdx + 1} woven with ${letter} rhyme thread!`);
      this.checkPoemCompletion();
    } else {
      this.mistakes++;
      this.audio.playSoftTap();
      slot.classList.remove('shake-soft');
      void slot.offsetWidth;
      slot.classList.add('shake-soft');
      this.updateHUD(
        `Check the end sound of Line ${lineIdx + 1}—choose a different Rhyme Thread bobbin below.`,
      );
    }
  }

  private handleVoltaClick(lineIdx: number, btn: HTMLButtonElement, _ev: MouseEvent): void {
    if (this.screen !== 'playing') return;
    const poem = this.getCurrentPoem();
    const prog = this.getCurrentProgress();
    if (prog.voltaFound) return;

    const line = poem.lines[lineIdx];
    const rect = btn.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;

    if (line.isVolta) {
      prog.voltaFound = true;
      this.score += 60;
      this.stitchesWoven++;
      btn.classList.add('found');
      btn.innerHTML = `<img src="assets/sprites/volta_seal.png" alt="Volta Seal" />`;
      btn.closest('.poem-line-row')?.classList.add('volta-marked');
      this.audio.playVoltaSeal();
      this.syncLineRects();
      this.loom.triggerVoltaSeal(cx, cy);
      navigator.vibrate?.(20);
      this.updateHUD('Volta / Pattern Break sealed! You found the poem’s turning point.');
      this.checkPoemCompletion();
    } else {
      this.mistakes++;
      this.audio.playSoftTap();
      btn.classList.remove('shake-soft');
      void btn.offsetWidth;
      btn.classList.add('shake-soft');
      this.updateHUD(poem.voltaHint);
    }
  }

  private playLineMeterPreview(lineIdx: number, sylRow: HTMLElement): void {
    this.clearBeatTimers();
    const poem = this.getCurrentPoem();
    const line = poem.lines[lineIdx];
    const tiles = Array.from(sylRow.querySelectorAll('.syllable-tile')) as HTMLElement[];

    line.syllables.forEach((syl, idx) => {
      const timer = window.setTimeout(() => {
        const tile = tiles[idx];
        if (!tile) return;
        tile.classList.add('playing-beat');
        if (syl.stressed) {
          this.audio.playStressPluck(idx % 5);
        } else {
          this.audio.playSoftTap();
        }
        window.setTimeout(() => tile.classList.remove('playing-beat'), 180);
      }, idx * 230);
      this.beatPlaybackTimers.push(timer);
    });
  }

  private clearBeatTimers(): void {
    for (const id of this.beatPlaybackTimers) {
      window.clearTimeout(id);
    }
    this.beatPlaybackTimers = [];
  }

  private showHint(): void {
    if (this.screen !== 'playing') return;
    const poem = this.getCurrentPoem();
    const prog = this.getCurrentProgress();
    const rows = Array.from(this.linesContainer.querySelectorAll('.poem-line-row')) as HTMLElement[];

    const flashRow = (idx: number, msg: string) => {
      const r = rows[idx];
      if (r) {
        r.classList.remove('hint-glow');
        void r.offsetWidth;
        r.classList.add('hint-glow');
      }
      this.updateHUD(msg);
    };

    // Priority 1: Knots
    for (let l = 0; l < poem.lines.length; l++) {
      for (let s = 0; s < poem.lines[l].syllables.length; s++) {
        if (poem.lines[l].syllables[s].hasKnot && !prog.clearedKnots.has(`${l}:${s}`)) {
          flashRow(l, `Hint: Clear the dark tangle knot on Line ${l + 1} first.`);
          return;
        }
      }
    }

    // Priority 2: Rhymes
    for (let l = 0; l < poem.lines.length; l++) {
      if (!prog.taggedRhymes[l]) {
        const needed = poem.lines[l].rhyme;
        this.selectBobbin(needed);
        flashRow(l, `Hint: Line ${l + 1} uses Rhyme Thread ${needed}. Tag its right-hand badge!`);
        return;
      }
    }

    // Priority 3: Beats
    for (let l = 0; l < poem.lines.length; l++) {
      for (let s = 0; s < poem.lines[l].syllables.length; s++) {
        const syl = poem.lines[l].syllables[s];
        if (syl.stressed && !prog.markedBeats.has(`${l}:${s}`)) {
          flashRow(l, `Hint: On Line ${l + 1}, "${syl.text}" carries a strong stressed beat.`);
          return;
        }
      }
    }

    // Priority 4: Volta
    if (!prog.voltaFound) {
      const vIdx = poem.lines.findIndex((ln) => ln.isVolta);
      flashRow(vIdx, `Hint: Line ${vIdx + 1} is the Pattern Break! ${poem.voltaHint}`);
    }
  }

  private checkPoemCompletion(): void {
    const poem = this.getCurrentPoem();
    const prog = this.getCurrentProgress();
    if (prog.completed) return;

    const targets = countPoemTargets(poem);
    const rhymesDone = Object.keys(prog.taggedRhymes).length;
    if (
      prog.clearedKnots.size >= targets.knots &&
      rhymesDone >= targets.rhymes &&
      prog.markedBeats.size >= targets.beats &&
      prog.voltaFound
    ) {
      prog.completed = true;
      this.score += 100;
      const completedCount = this.getCompletedCount();

      this.audio.playStitchBurst();
      this.loom.triggerStitchBurst(completedCount);
      this.renderAnthologyDots();
      this.updateHUD('Stitch Burst! Illuminated border thread unlocked!');
      this.hooks.onPoemCompleted(poem);
      this.hooks.onStateChange();

      this.screen = 'poem_complete';
      this.completeEyebrow.textContent = `Border Thread ${completedCount} of ${ANTHOLOGY_POEMS.length} Illuminated`;
      this.completeTitle.textContent = `${poem.form} Woven — "${poem.title}"`;
      this.completeInsight.textContent = poem.meaningInsight;
      this.btnNextPoem.textContent =
        completedCount >= ANTHOLOGY_POEMS.length ? 'Bind Golden Anthology →' : 'Next Poem →';

      window.setTimeout(() => {
        if (this.screen === 'poem_complete') {
          this.poemCompleteOverlay.classList.remove('hidden');
        }
      }, 650);
    } else {
      this.hooks.onStateChange();
    }
  }

  public completeCurrentPoemInstant(): void {
    const poem = this.getCurrentPoem();
    const prog = this.getCurrentProgress();
    this.markProgressComplete(poem, prog);
    prog.completed = false; // allow checkPoemCompletion to fire burst
    this.renderBoard();
    this.syncLineRects();
    this.checkPoemCompletion();
  }

  private openAnthologyOverlay(): void {
    this.screen = 'gameover';
    this.audio.playAnthologyWin();
    this.anthologySummaryList.innerHTML = ANTHOLOGY_POEMS.map(
      (p) => `<li><strong>${p.form}:</strong> ${p.title} (${p.rhymeSchemeLabel})</li>`,
    ).join('');
    this.anthologyFinalScore.textContent = `Total Tapestry Score: ${this.score} · Stitches Woven: ${this.stitchesWoven}`;
    this.anthologyOverlay.classList.remove('hidden');
    this.hooks.onAnthologyCompleted();
    this.hooks.onStateChange();
  }

  private updateHUD(customPrompt?: string): void {
    const poem = this.getCurrentPoem();
    const prog = this.getCurrentProgress();
    const targets = countPoemTargets(poem);

    const knotsDone = prog.clearedKnots.size;
    const rhymesDone = Object.keys(prog.taggedRhymes).length;
    const beatsDone = prog.markedBeats.size;
    const voltaDone = prog.voltaFound ? 1 : 0;

    this.pillKnots.textContent = `Knots ${knotsDone}/${targets.knots}`;
    this.pillKnots.classList.toggle('done', knotsDone >= targets.knots);

    this.pillRhymes.textContent = `Rhymes ${rhymesDone}/${targets.rhymes}`;
    this.pillRhymes.classList.toggle('done', rhymesDone >= targets.rhymes);

    this.pillBeats.textContent = `Beats ${beatsDone}/${targets.beats}`;
    this.pillBeats.classList.toggle('done', beatsDone >= targets.beats);

    this.pillVolta.textContent = `Turn ${voltaDone}/1`;
    this.pillVolta.classList.toggle('done', voltaDone >= 1);

    this.hudScore.textContent = `Score: ${this.score}`;

    if (customPrompt) {
      this.promptText.textContent = customPrompt;
      return;
    }

    const verb = this.isTouch ? 'Tap' : 'Click';
    if (knotsDone < targets.knots) {
      this.promptText.textContent = `${verb} the dark tangle knot to clear the blocked syllable.`;
    } else if (rhymesDone < targets.rhymes) {
      this.promptText.textContent = `Select a Rhyme Thread (${poem.availableLetters.join('/')}) and ${verb.toLowerCase()} each line's right badge.`;
    } else if (beatsDone < targets.beats) {
      this.promptText.textContent = `${verb} each strong (stressed) syllable to pulse the meter—use ♪ to listen!`;
    } else if (!prog.voltaFound) {
      this.promptText.textContent = `${verb} the left "Turn" seal on the line where the poem shifts meaning.`;
    } else {
      this.promptText.textContent = `Poem complete! Border illuminated.`;
    }
  }

  public syncLineRects(): void {
    const poem = this.getCurrentPoem();
    const prog = this.getCurrentProgress();
    const rows = Array.from(this.linesContainer.querySelectorAll('.poem-line-row')) as HTMLElement[];
    const rects: LineVisualRect[] = rows.map((row, idx) => {
      const r = row.getBoundingClientRect();
      return {
        lineIndex: idx,
        x: r.left,
        y: r.top,
        width: r.width,
        height: r.height,
        rhyme: prog.taggedRhymes[idx] ?? null,
        voltaFound: Boolean(poem.lines[idx]?.isVolta && prog.voltaFound),
      };
    });
    this.loom.setLineRects(rects);
  }
}
