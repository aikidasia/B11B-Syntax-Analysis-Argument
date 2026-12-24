import { audio } from './audio';
import { DIG_SITES } from './data/rootsData';
import { gameBus } from './events';
import type { DigSiteScene } from './scenes/DigSiteScene';
import type { DigSiteConfig, GameStateSnapshot, ToolMode } from './types';

export class MuseumUIController {
  private scene: DigSiteScene;
  private toastTimer: number | null = null;

  // DOM refs
  private hudTop = document.getElementById('hud-top')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private hudRootPill = document.getElementById('hud-root-pill')!;
  private hudSiteLabel = document.getElementById('hud-site-label')!;
  private hudConstellations = document.getElementById('hud-constellations')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudLives = document.getElementById('hud-lives')!;

  private btnGuide = document.getElementById('btn-guide') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private toolSlot = document.getElementById('tool-slot') as HTMLButtonElement;
  private toolChisel = document.getElementById('tool-chisel') as HTMLButtonElement;
  private toolCompass = document.getElementById('tool-compass') as HTMLButtonElement;
  private btnClear = document.getElementById('btn-clear') as HTMLButtonElement;
  private btnForge = document.getElementById('btn-forge') as HTMLButtonElement;

  private toastBanner = document.getElementById('toast-banner')!;

  private screenTitle = document.getElementById('screen-title')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnContinue = document.getElementById('btn-continue') as HTMLButtonElement;
  private titleHint = document.getElementById('title-controls-hint')!;

  private modalHeadline = document.getElementById('modal-headline')!;
  private headlinePub = document.getElementById('headline-pub')!;
  private headlineRootBadge = document.getElementById('headline-root-badge')!;
  private headlineText = document.getElementById('headline-text')!;
  private headlineChoices = document.getElementById('headline-choices')!;
  private headlineFeedback = document.getElementById('headline-feedback')!;
  private btnHeadlineNext = document.getElementById('btn-headline-next') as HTMLButtonElement;

  private modalGuide = document.getElementById('modal-guide')!;
  private guideGrid = document.getElementById('guide-grid')!;
  private btnGuideClose = document.getElementById('btn-guide-close') as HTMLButtonElement;

  private screenEnd = document.getElementById('screen-end')!;
  private endKicker = document.getElementById('end-kicker')!;
  private endTitle = document.getElementById('end-title')!;
  private endSubtitle = document.getElementById('end-subtitle')!;
  private endScore = document.getElementById('end-score')!;
  private endConstellations = document.getElementById('end-constellations')!;
  private endHeadlines = document.getElementById('end-headlines')!;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  constructor(scene: DigSiteScene) {
    this.scene = scene;
    this.bindEvents();
    this.updateDeviceHint();
    this.syncMuteLabel();
  }

  public setHasSavedProgress(hasSave: boolean): void {
    this.btnContinue.classList.toggle('hidden', !hasSave);
  }

  private updateDeviceHint(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    this.titleHint.textContent = isCoarse
      ? 'Tap Etch Chisel on encrusted tablets • Tap or drag shards to the Anvil • Tap Forge Word'
      : 'Use Etch Chisel (2) on encrusted tablets • Click or drag shards to the Anvil • Forge Word (Enter)';
  }

  private bindEvents(): void {
    // Gate start buttons until scene is ready
    this.btnStart.disabled = true;
    this.btnContinue.disabled = true;

    gameBus.on('scene:ready', () => {
      this.btnStart.disabled = false;
      this.btnContinue.disabled = false;
    });

    this.btnStart.addEventListener('click', () => {
      this.screenTitle.classList.add('hidden');
      this.screenEnd.classList.add('hidden');
      this.scene.startNewExpedition();
    });

    this.btnContinue.addEventListener('click', () => {
      this.screenTitle.classList.add('hidden');
      this.screenEnd.classList.add('hidden');
      this.scene.continueExpedition();
    });

    this.btnRestart.addEventListener('click', () => {
      this.screenEnd.classList.add('hidden');
      this.scene.startNewExpedition();
    });

    this.toolSlot.addEventListener('click', () => this.scene.selectTool('slot'));
    this.toolChisel.addEventListener('click', () => this.scene.selectTool('chisel'));
    this.toolCompass.addEventListener('click', () => this.scene.triggerCompassTool());
    this.btnClear.addEventListener('click', () => this.scene.clearAnvil());
    this.btnForge.addEventListener('click', () => this.scene.forgeCurrentAnvil());

    this.btnMute.addEventListener('click', () => {
      audio.toggleMute();
      this.syncMuteLabel();
    });

    this.btnGuide.addEventListener('click', () => {
      audio.playSfx('click');
      this.openFieldGuide();
    });

    this.btnGuideClose.addEventListener('click', () => {
      audio.playSfx('click');
      this.modalGuide.classList.add('hidden');
    });

    this.btnHeadlineNext.addEventListener('click', () => {
      this.modalHeadline.classList.add('hidden');
      this.scene.finishHeadlineModal();
    });

    gameBus.on('state:changed', (snap) => this.renderState(snap));
    gameBus.on('toast:show', (payload) => this.showToast(payload.message, payload.tone ?? 'info', payload.durationMs ?? 2800));
    gameBus.on('tool:pulse', (mode) => this.pulseTool(mode));
    gameBus.on('headline:open', (site) => this.openHeadlineModal(site));
    gameBus.on('end:show', (payload) => this.showEndScreen(payload));
  }

  private renderState(snap: GameStateSnapshot): void {
    const inGame = snap.screen === 'playing' || snap.screen === 'headline';
    this.hudTop.classList.toggle('hidden', !inGame);
    this.hudBottom.classList.toggle('hidden', snap.screen !== 'playing');

    this.hudRootPill.textContent = snap.activeRoot.toUpperCase();
    this.hudSiteLabel.textContent = `Site ${snap.siteIndex + 1}/${DIG_SITES.length}`;
    this.hudConstellations.textContent = `${snap.constellationsCompleted}/${DIG_SITES.length}`;
    this.hudScore.textContent = String(snap.score);

    // Integrity hearts
    let heartsHtml = '';
    for (let i = 0; i < 3; i++) {
      heartsHtml += `<span class="heart-pip ${i < snap.lives ? '' : 'lost'}">♦</span>`;
    }
    this.hudLives.innerHTML = heartsHtml;

    // Tool active highlights
    this.toolSlot.classList.toggle('active', snap.toolMode === 'slot');
    this.toolChisel.classList.toggle('active', snap.toolMode === 'chisel');
    this.toolCompass.classList.toggle('active', snap.toolMode === 'compass');

    // Forge button enabled when root + at least one affix are slotted
    const canForge = Boolean(snap.slotted.root && (snap.slotted.prefix || snap.slotted.suffix));
    this.btnForge.disabled = !canForge;
  }

  private pulseTool(mode: ToolMode): void {
    const btn = mode === 'chisel' ? this.toolChisel : mode === 'compass' ? this.toolCompass : this.toolSlot;
    btn.classList.remove('pulse-attention');
    void btn.offsetWidth;
    btn.classList.add('pulse-attention');
  }

  private showToast(message: string, tone: 'info' | 'success' | 'danger', durationMs: number): void {
    this.toastBanner.textContent = message;
    this.toastBanner.className = `visible ${tone === 'info' ? '' : tone}`;
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastBanner.classList.remove('visible');
    }, durationMs);
  }

  private openHeadlineModal(site: DigSiteConfig): void {
    const hl = site.headline;
    this.headlinePub.textContent = hl.publication;
    this.headlineRootBadge.textContent = `ROOT: ${site.root.toUpperCase()} (${site.meaning})`;

    // Highlight target word cleanly in the headline
    const escaped = hl.targetWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'i');
    this.headlineText.innerHTML = hl.headline.replace(regex, '<span class="dispatch-highlight">$1</span>');

    this.headlineFeedback.classList.add('hidden');
    this.btnHeadlineNext.classList.add('hidden');
    this.headlineChoices.innerHTML = '';

    let answered = false;
    hl.choices.forEach((choiceText, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.textContent = choiceText;
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const isCorrect = idx === hl.correctIndex;
        const allBtns = Array.from(this.headlineChoices.querySelectorAll('button'));
        allBtns.forEach((b, bIdx) => {
          b.disabled = true;
          if (bIdx === hl.correctIndex) b.classList.add('correct');
          else if (bIdx === idx && !isCorrect) b.classList.add('wrong');
        });

        this.scene.resolveHeadlineResult(isCorrect);
        this.headlineFeedback.innerHTML = `<strong>${isCorrect ? 'Decoded! (+250 pts)' : 'Close — check the root clue:'}</strong> ${hl.explanation}`;
        this.headlineFeedback.classList.remove('hidden');
        this.btnHeadlineNext.classList.remove('hidden');
      });
      this.headlineChoices.appendChild(btn);
    });

    this.modalHeadline.classList.remove('hidden');
  }

  private openFieldGuide(): void {
    const snap = this.scene.getStateSnapshot();
    const completed = this.scene.getCompletedSiteIds();
    this.guideGrid.innerHTML = '';

    DIG_SITES.forEach((site, idx) => {
      const found = this.scene.getFoundWords(site.id);
      const isDone = completed.has(site.id);
      const card = document.createElement('div');
      card.className = `guide-card ${isDone ? 'completed' : ''} ${idx === snap.siteIndex ? 'active-site' : ''}`;
      card.innerHTML = `
        <div class="guide-card-head">
          <span class="guide-root">${site.root}</span>
          <span class="guide-origin">${site.origin} • ${found.length}/${site.targetWords.length} ★</span>
        </div>
        <div class="guide-meaning">Meaning: <strong>"${site.meaning}"</strong></div>
        <div class="guide-words">${found.length > 0 ? found.join(', ') : 'Not yet excavated'}</div>
      `;
      card.addEventListener('click', () => {
        this.modalGuide.classList.add('hidden');
        this.scene.openSite(idx);
      });
      this.guideGrid.appendChild(card);
    });

    this.modalGuide.classList.remove('hidden');
  }

  private showEndScreen(payload: { victory: boolean; score: number; constellations: number; headlines: number }): void {
    this.modalHeadline.classList.add('hidden');
    this.modalGuide.classList.add('hidden');
    this.endKicker.textContent = payload.victory ? 'Expedition Complete' : 'Constellation Collapsed';
    this.endTitle.textContent = payload.victory ? 'Master Etymologist!' : 'Expedition Interrupted';
    this.endSubtitle.textContent = payload.victory
      ? 'You reconstructed all 8 Greek & Latin root constellations and decoded every museum dispatch!'
      : 'Repeated unstable root mixups drained your expedition integrity. Ready to excavate again?';
    this.endScore.textContent = String(payload.score);
    this.endConstellations.textContent = `${payload.constellations}/${DIG_SITES.length}`;
    this.endHeadlines.textContent = `${payload.headlines}/${DIG_SITES.length}`;
    this.screenEnd.classList.remove('hidden');
  }

  private syncMuteLabel(): void {
    this.btnMute.textContent = audio.isMuted() ? 'Sound Off' : 'Sound On';
  }
}
