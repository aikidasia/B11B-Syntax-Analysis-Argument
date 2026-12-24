import { MOOD_OPTIONS, TONE_OPTIONS } from '../data/cues';
import { CueData, MoodOption, ToneOption } from '../types';

export interface BoothUICallbacks {
  onStartGame: () => void;
  onPlayAgain: () => void;
  onToggleMute: () => void;
  onToneChange: (tone: ToneOption) => void;
  onMoodChange: (mood: MoodOption) => void;
  onClueTap: (clueId: string, clueType: 'tone' | 'mood', clueNote: string) => boolean;
  onNonClueTap: () => void;
  onCueStage: () => void;
  onRetryCue: () => void;
  onNextAct: () => void;
}

export class BoothUI {
  private cb: BoothUICallbacks;

  private marqueeBar = document.getElementById('marquee-bar') as HTMLElement;
  private hudAct = document.getElementById('hud-act') as HTMLElement;
  private hudRank = document.getElementById('hud-rank') as HTMLElement;
  private hudScore = document.getElementById('hud-score') as HTMLElement;
  private timerBox = document.getElementById('timer-box') as HTMLElement;
  private hudTimer = document.getElementById('hud-timer') as HTMLElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private stageStatusChip = document.getElementById('stage-status-chip') as HTMLElement;

  private boothDeck = document.getElementById('booth-deck') as HTMLElement;
  private scriptActTitle = document.getElementById('script-act-title') as HTMLElement;
  private scriptClueCount = document.getElementById('script-clue-count') as HTMLElement;
  private scriptExcerpt = document.getElementById('script-excerpt') as HTMLElement;
  private clueInstruction = document.getElementById('clue-instruction') as HTMLElement;
  private clueLastTag = document.getElementById('clue-last-tag') as HTMLElement;

  private faderTone = document.getElementById('fader-tone') as HTMLInputElement;
  private faderMood = document.getElementById('fader-mood') as HTMLInputElement;
  private detentsTone = document.getElementById('detents-tone') as HTMLElement;
  private detentsMood = document.getElementById('detents-mood') as HTMLElement;
  private vuTone = document.getElementById('vu-tone') as HTMLElement;
  private vuMood = document.getElementById('vu-mood') as HTMLElement;
  private mixReadout = document.getElementById('mix-readout') as HTMLElement;
  private btnCueStage = document.getElementById('btn-cue-stage') as HTMLButtonElement;

  private feedbackPanel = document.getElementById('feedback-panel') as HTMLElement;
  private fbVerdict = document.getElementById('fb-verdict') as HTMLElement;
  private fbPoints = document.getElementById('fb-points') as HTMLElement;
  private fbToneChip = document.getElementById('fb-tone-chip') as HTMLElement;
  private fbMoodChip = document.getElementById('fb-mood-chip') as HTMLElement;
  private fbDirectorNote = document.getElementById('fb-director-note') as HTMLElement;
  private btnRetryCue = document.getElementById('btn-retry-cue') as HTMLButtonElement;
  private btnNextAct = document.getElementById('btn-next-act') as HTMLButtonElement;

  private titleModal = document.getElementById('title-modal') as HTMLElement;
  private btnStartGame = document.getElementById('btn-start-game') as HTMLButtonElement;

  private summaryModal = document.getElementById('summary-modal') as HTMLElement;
  private summaryRankTitle = document.getElementById('summary-rank-title') as HTMLElement;
  private summarySubtitle = document.getElementById('summary-subtitle') as HTMLElement;
  private sumScore = document.getElementById('sum-score') as HTMLElement;
  private sumAccuracy = document.getElementById('sum-accuracy') as HTMLElement;
  private sumClues = document.getElementById('sum-clues') as HTMLElement;
  private btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;

  private toneButtons: HTMLButtonElement[] = [];
  private moodButtons: HTMLButtonElement[] = [];
  private vuToneSegs: HTMLElement[] = [];
  private vuMoodSegs: HTMLElement[] = [];

  constructor(cb: BoothUICallbacks) {
    this.cb = cb;
    this.buildDetentsAndMeters();
    this.bindEvents();
  }

  private buildDetentsAndMeters(): void {
    this.detentsTone.innerHTML = '';
    this.toneButtons = TONE_OPTIONS.map((tone, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'detent-btn';
      btn.textContent = tone;
      btn.dataset.index = String(idx);
      btn.addEventListener('click', () => {
        this.faderTone.value = String(idx);
        this.cb.onToneChange(tone);
      });
      this.detentsTone.appendChild(btn);
      return btn;
    });

    this.detentsMood.innerHTML = '';
    this.moodButtons = MOOD_OPTIONS.map((mood, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'detent-btn';
      btn.textContent = mood;
      btn.dataset.index = String(idx);
      btn.addEventListener('click', () => {
        this.faderMood.value = String(idx);
        this.cb.onMoodChange(mood);
      });
      this.detentsMood.appendChild(btn);
      return btn;
    });

    this.vuTone.innerHTML = '';
    this.vuMood.innerHTML = '';
    for (let i = 0; i < 8; i++) {
      const s1 = document.createElement('span');
      s1.className = 'vu-seg';
      this.vuTone.appendChild(s1);
      this.vuToneSegs.push(s1);

      const s2 = document.createElement('span');
      s2.className = 'vu-seg';
      this.vuMood.appendChild(s2);
      this.vuMoodSegs.push(s2);
    }
  }

  private bindEvents(): void {
    this.btnStartGame.addEventListener('click', () => this.cb.onStartGame());
    this.btnPlayAgain.addEventListener('click', () => this.cb.onPlayAgain());
    this.btnMute.addEventListener('click', () => this.cb.onToggleMute());
    this.btnCueStage.addEventListener('click', () => this.cb.onCueStage());
    this.btnRetryCue.addEventListener('click', () => this.cb.onRetryCue());
    this.btnNextAct.addEventListener('click', () => this.cb.onNextAct());

    this.faderTone.addEventListener('input', () => {
      const idx = Number(this.faderTone.value);
      const tone = TONE_OPTIONS[idx] ?? TONE_OPTIONS[0];
      this.cb.onToneChange(tone);
    });

    this.faderMood.addEventListener('input', () => {
      const idx = Number(this.faderMood.value);
      const mood = MOOD_OPTIONS[idx] ?? MOOD_OPTIONS[0];
      this.cb.onMoodChange(mood);
    });
  }

  public showTitle(): void {
    this.marqueeBar.classList.add('hidden');
    this.titleModal.classList.remove('hidden');
    this.boothDeck.classList.add('hidden');
    this.feedbackPanel.classList.add('hidden');
    this.summaryModal.classList.add('hidden');
    this.setStageStatus('', false);
  }

  public showPlaying(): void {
    this.marqueeBar.classList.remove('hidden');
    this.titleModal.classList.add('hidden');
    this.summaryModal.classList.add('hidden');
    this.feedbackPanel.classList.add('hidden');
    this.boothDeck.classList.remove('hidden');
    this.setStageStatus('', false);
  }

  public renderCue(cue: CueData, foundClueIds: Set<string>, totalClues: number): void {
    this.scriptActTitle.textContent = cue.title;
    this.scriptClueCount.textContent = `CLUES ${foundClueIds.size}/${totalClues}`;
    this.clueInstruction.textContent = 'Tap loaded verbs & imagery clues to tag Tone or Mood.';
    this.clueLastTag.style.display = 'none';

    this.scriptExcerpt.innerHTML = '';
    this.scriptExcerpt.onclick = (e: MouseEvent) => {
      if (e.target === this.scriptExcerpt) {
        this.cb.onNonClueTap();
      }
    };

    for (const seg of cue.segments) {
      if (seg.clueId && seg.clueType) {
        const span = document.createElement('span');
        span.className = 'clue-token';
        span.textContent = seg.text;
        span.setAttribute('role', 'button');
        span.tabIndex = 0;

        if (foundClueIds.has(seg.clueId)) {
          span.classList.add(seg.clueType === 'tone' ? 'found-tone' : 'found-mood');
        }

        const activate = (ev?: Event) => {
          ev?.stopPropagation();
          const newlyFound = this.cb.onClueTap(seg.clueId!, seg.clueType!, seg.clueNote ?? '');
          if (newlyFound) {
            span.classList.add(seg.clueType === 'tone' ? 'found-tone' : 'found-mood');
          }
          this.showClueHint(seg.clueType!, seg.clueNote ?? '');
        };

        span.addEventListener('click', (e) => activate(e));
        span.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            activate(e);
          }
        });
        this.scriptExcerpt.appendChild(span);
      } else {
        this.scriptExcerpt.appendChild(document.createTextNode(seg.text));
      }
    }
  }

  public updateClueCount(found: number, total: number): void {
    this.scriptClueCount.textContent = `CLUES ${found}/${total}`;
  }

  public showClueHint(type: 'tone' | 'mood', note: string): void {
    this.clueInstruction.textContent = note;
    this.clueLastTag.textContent = type === 'tone' ? 'TONE CLUE' : 'MOOD CLUE';
    this.clueLastTag.className = `clue-hint-tag ${type}`;
    this.clueLastTag.style.display = 'inline-block';
  }

  public syncFaders(tone: ToneOption, mood: MoodOption): void {
    const tIdx = TONE_OPTIONS.indexOf(tone);
    const mIdx = MOOD_OPTIONS.indexOf(mood);
    this.faderTone.value = String(tIdx);
    this.faderMood.value = String(mIdx);

    this.toneButtons.forEach((btn, i) => btn.classList.toggle('active', i === tIdx));
    this.moodButtons.forEach((btn, i) => btn.classList.toggle('active', i === mIdx));

    this.mixReadout.innerHTML = `Mix: <strong class="tone-txt">${tone}</strong> &middot; <strong class="mood-txt">${mood}</strong>`;
  }

  public updateMeters(elapsed: number, toneEnergy: number, moodEnergy: number): void {
    const tLit = Math.round(
      Math.max(2, Math.min(8, toneEnergy * 6 + 1.5 + Math.sin(elapsed * 7.2) * 1.1))
    );
    const mLit = Math.round(
      Math.max(2, Math.min(8, moodEnergy * 6 + 1.5 + Math.cos(elapsed * 6.3) * 1.1))
    );
    for (let i = 0; i < 8; i++) {
      this.vuToneSegs[i].classList.toggle('lit', i < tLit);
      this.vuMoodSegs[i].classList.toggle('lit', i < mLit);
    }
  }

  public updateHud(
    actLabel: string,
    rank: string,
    score: number,
    timeLeft: number,
    muted: boolean
  ): void {
    this.hudAct.textContent = actLabel;
    this.hudRank.textContent = rank;
    this.hudScore.textContent = String(score);
    const secs = Math.max(0, Math.ceil(timeLeft));
    this.hudTimer.textContent = `${secs}s`;
    this.timerBox.classList.toggle('urgent', secs <= 10 && secs > 0);
    this.btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
  }

  public flashMarquee(): void {
    this.marqueeBar.classList.remove('flash-ovation');
    void this.marqueeBar.offsetWidth;
    this.marqueeBar.classList.add('flash-ovation');
  }

  public setStageStatus(text: string, visible: boolean): void {
    this.stageStatusChip.textContent = text;
    this.stageStatusChip.classList.toggle('visible', visible);
  }

  public showFeedback(opts: {
    verdict: string;
    verdictClass: 'perfect' | 'partial' | 'miss';
    pointsText: string;
    selectedTone: ToneOption;
    targetTone: ToneOption;
    selectedMood: MoodOption;
    targetMood: MoodOption;
    note: string;
    canRetry: boolean;
    isLastAct: boolean;
  }): void {
    this.boothDeck.classList.add('hidden');
    this.feedbackPanel.classList.remove('hidden');

    this.fbVerdict.textContent = opts.verdict;
    this.fbVerdict.className = `feedback-verdict ${opts.verdictClass}`;
    this.fbPoints.textContent = opts.pointsText;

    const toneMatch = opts.selectedTone === opts.targetTone;
    const moodMatch = opts.selectedMood === opts.targetMood;

    this.fbToneChip.className = `feedback-chip ${toneMatch ? 'match' : 'mismatch'}`;
    this.fbToneChip.innerHTML = toneMatch
      ? `<strong>Tone Matched:</strong> ${opts.selectedTone}`
      : `<strong>Tone:</strong> Picked ${opts.selectedTone} &rarr; Target <strong>${opts.targetTone}</strong>`;

    this.fbMoodChip.className = `feedback-chip ${moodMatch ? 'match' : 'mismatch'}`;
    this.fbMoodChip.innerHTML = moodMatch
      ? `<strong>Mood Matched:</strong> ${opts.selectedMood}`
      : `<strong>Mood:</strong> Picked ${opts.selectedMood} &rarr; Target <strong>${opts.targetMood}</strong>`;

    this.fbDirectorNote.textContent = opts.note;
    this.btnRetryCue.style.display = opts.canRetry ? 'inline-block' : 'none';
    this.btnNextAct.textContent = opts.isLastAct ? 'Curtain Call \u2192' : 'Next Act \u2192';
  }

  public showSummary(opts: {
    rank: string;
    score: number;
    bestScore: number;
    accuracyPct: number;
    cluesFound: number;
    cluesPossible: number;
  }): void {
    this.boothDeck.classList.add('hidden');
    this.feedbackPanel.classList.add('hidden');
    this.summaryModal.classList.remove('hidden');

    this.summaryRankTitle.textContent = opts.rank;
    this.summarySubtitle.textContent =
      opts.accuracyPct >= 80
        ? `Thunderous applause! You mastered Author's Tone vs. Reader's Mood. Best: ${opts.bestScore} pts.`
        : `The house lights rise! Replay to sharpen your diction-to-lighting precision. Best: ${opts.bestScore} pts.`;
    this.sumScore.textContent = String(opts.score);
    this.sumAccuracy.textContent = `${opts.accuracyPct}%`;
    this.sumClues.textContent = `${opts.cluesFound}/${opts.cluesPossible}`;
  }
}
