import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { CASES } from './cases';
import { SoundController } from './audio';
import { DeskCanvas } from './deskCanvas';
import type {
  CaseData,
  CaseResult,
  EvidenceClue,
  GameStateSnapshot,
  SaveData,
  ScreenState,
  TabId,
  VerdictChoice
} from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  bestScore: 0,
  bestTrust: 0,
  shiftsCompleted: 0,
  casesSolvedTotal: 0
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

class SourceSleuthGame {
  private root: HTMLElement;
  private deskCanvas: DeskCanvas;
  private sound: SoundController;

  private uiScreen: ScreenState = 'title';
  private score = 0;
  private trust = 70; // 0..100 Readership Trust Meter
  private caseIndex = 0;
  private activeTab: TabId = 'article';
  private inspectedClues = new Set<string>();
  private tabsVisited = new Set<TabId>();
  private caseElapsed = 0;
  private botSurgeActive = false;
  private botQuarantined = false;
  private lastResult: CaseResult | null = null;
  private shiftResults: CaseResult[] = [];
  private saveData: SaveData = { ...DEFAULT_SAVE };

  private paused = false;
  private rafId: number | null = null;
  private lastFrameTime = 0;
  private unsubscribeAutoSave: (() => void) | null = null;
  private isCoarsePointer = false;

  constructor() {
    const canvasEl = document.getElementById('desk-canvas') as HTMLCanvasElement | null;
    const rootEl = document.getElementById('app-root');
    if (!canvasEl || !rootEl) {
      throw new Error('Missing required DOM elements #desk-canvas or #app-root');
    }
    this.root = rootEl;
    this.deskCanvas = new DeskCanvas(canvasEl);
    this.sound = new SoundController();
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    this.bindGlobalEvents();
    this.registerGameHandle();
    this.hydrateSave();
    this.sound.preload();

    // Ensure custom fonts settle cleanly, then render title immediately
    this.renderUI();
    this.startLoop();
  }

  private async hydrateSave(): Promise<void> {
    const raw = await loadState<Partial<SaveData>>('source_sleuth_career', DEFAULT_SAVE);
    if (raw && typeof raw === 'object') {
      this.saveData = {
        schemaVersion: 1,
        bestScore: Number.isFinite(raw.bestScore) ? (raw.bestScore as number) : 0,
        bestTrust: Number.isFinite(raw.bestTrust) ? (raw.bestTrust as number) : 0,
        shiftsCompleted: Number.isFinite(raw.shiftsCompleted) ? (raw.shiftsCompleted as number) : 0,
        casesSolvedTotal: Number.isFinite(raw.casesSolvedTotal) ? (raw.casesSolvedTotal as number) : 0
      };
      if (this.uiScreen === 'title') {
        this.renderUI();
      }
    }

    this.unsubscribeAutoSave = registerAutoSave(
      () => ({
        source_sleuth_career: this.saveData
      }),
      { intervalMs: 12000 }
    );
  }

  private persistCareer(): void {
    this.saveData.bestScore = Math.max(this.saveData.bestScore, this.score);
    this.saveData.bestTrust = Math.max(this.saveData.bestTrust, this.trust);
    void saveState('source_sleuth_career', this.saveData);
  }

  private getCurrentCase(): CaseData {
    return CASES[Math.min(this.caseIndex, CASES.length - 1)];
  }

  private getCredibilityEstimate(): number {
    const c = this.getCurrentCase();
    let est = 50;
    for (const clue of c.clues) {
      if (this.inspectedClues.has(clue.id)) {
        est += clue.weight;
      }
    }
    return Math.max(0, Math.min(100, Math.round(est)));
  }

  private getRankLabel(): string {
    if (this.trust >= 90) return 'Chief Fact-Checker';
    if (this.trust >= 75) return 'Senior Desk Editor';
    if (this.trust >= 50) return 'Staff Investigator';
    if (this.trust >= 25) return 'Junior Verification Aide';
    return 'Under Editorial Review';
  }

  private buildStateSnapshot(): GameStateSnapshot {
    const c = this.getCurrentCase();
    const publicScreen: 'title' | 'playing' | 'gameover' =
      this.uiScreen === 'title'
        ? 'title'
        : this.uiScreen === 'gameover' || this.uiScreen === 'victory'
          ? 'gameover'
          : 'playing';

    return {
      screen: publicScreen,
      uiScreen: this.uiScreen,
      score: this.score,
      lives: Math.max(0, Math.ceil(this.trust / 25)),
      trust: this.trust,
      caseIndex: this.caseIndex,
      totalCases: CASES.length,
      activeTab: this.activeTab,
      cluesFound: this.inspectedClues.size,
      totalClues: c.clues.length,
      credibilityEstimate: this.getCredibilityEstimate(),
      botSurgeActive: this.botSurgeActive,
      botQuarantined: this.botQuarantined,
      player: {
        x: this.caseIndex,
        y: this.trust,
        rank: this.getRankLabel()
      }
    };
  }

  private registerGameHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return self.buildStateSnapshot();
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(dt);
        }
        this.deskCanvas.render();
      },
      pause: () => {
        this.paused = true;
        this.sound.stopStaticHum();
      },
      resume: () => {
        this.paused = false;
      },
      startShift: () => this.startShift(),
      selectTab: (tab: TabId) => this.selectTab(tab),
      inspectClue: (clueId: string) => this.inspectClue(clueId),
      quarantineBots: () => this.quarantineBots(),
      submitVerdict: (choice: VerdictChoice) => this.submitVerdict(choice),
      nextCase: () => this.nextCase()
    };
  }

  private bindGlobalEvents(): void {
    window.addEventListener('resize', () => {
      this.deskCanvas.resize();
    });

    window.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'm' || e.key === 'M') {
        this.sound.toggleMute();
        this.renderUI();
        return;
      }

      if (this.uiScreen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.startShift();
        }
        return;
      }

      if (this.uiScreen === 'debrief') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.nextCase();
        }
        return;
      }

      if (this.uiScreen === 'victory' || this.uiScreen === 'gameover') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.startShift();
        }
        return;
      }

      if (this.uiScreen === 'playing') {
        const tabOrder: TabId[] = ['article', 'about', 'wireA', 'wireB'];
        if (e.key === '1') this.selectTab('article');
        else if (e.key === '2') this.selectTab('about');
        else if (e.key === '3') this.selectTab('wireA');
        else if (e.key === '4') this.selectTab('wireB');
        else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          const idx = (tabOrder.indexOf(this.activeTab) + 1) % tabOrder.length;
          this.selectTab(tabOrder[idx]);
        } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          const idx = (tabOrder.indexOf(this.activeTab) + tabOrder.length - 1) % tabOrder.length;
          this.selectTab(tabOrder[idx]);
        } else if (e.key === 'v' || e.key === 'V') this.submitVerdict('verify');
        else if (e.key === 'r' || e.key === 'R') this.submitVerdict('reject');
        else if ((e.key === 'q' || e.key === 'Q') && this.botSurgeActive && !this.botQuarantined) {
          this.quarantineBots();
        }
      }
    });

    window.addEventListener('beforeunload', () => {
      this.unsubscribeAutoSave?.();
      this.sound.dispose();
    });
  }

  private startLoop(): void {
    this.lastFrameTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.deskCanvas.render();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private stepSimulation(dt: number): void {
    this.deskCanvas.step(dt);

    if (this.uiScreen === 'playing') {
      this.caseElapsed += dt;
      const c = this.getCurrentCase();
      if (
        c.botSurge &&
        !this.botSurgeActive &&
        !this.botQuarantined &&
        (this.caseElapsed >= c.botSurge.triggerDelaySec || this.tabsVisited.size >= 2)
      ) {
        this.triggerBotSurge();
      }
    }
  }

  private triggerBotSurge(): void {
    this.botSurgeActive = true;
    this.deskCanvas.setBotGlitch(true);
    this.sound.playSfx('bot_alert', 0.78);
    this.renderUI();
  }

  public startShift(): void {
    this.sound.unlockAndStartBgm();
    this.sound.playSfx('tab', 0.7);
    this.score = 0;
    this.trust = 70;
    this.caseIndex = 0;
    this.shiftResults = [];
    this.lastResult = null;
    this.loadCase(0);
  }

  private loadCase(index: number): void {
    this.caseIndex = index;
    this.uiScreen = 'playing';
    this.activeTab = 'article';
    this.inspectedClues.clear();
    this.tabsVisited.clear();
    this.tabsVisited.add('article');
    this.caseElapsed = 0;
    this.botSurgeActive = false;
    this.botQuarantined = false;
    this.sound.stopStaticHum();
    this.deskCanvas.setBotGlitch(false);
    this.deskCanvas.setStaticHover(false);
    this.renderUI();
  }

  public selectTab(tab: TabId): void {
    if (this.uiScreen !== 'playing') return;
    if (this.activeTab === tab) return;
    this.activeTab = tab;
    this.tabsVisited.add(tab);
    this.sound.stopStaticHum();
    this.deskCanvas.setStaticHover(false);
    this.sound.playSfx('tab', 0.65);
    this.renderUI();
  }

  public inspectClue(clueId: string): void {
    if (this.uiScreen !== 'playing') return;
    const c = this.getCurrentCase();
    const clue = c.clues.find((item) => item.id === clueId);
    if (!clue) return;

    if (!this.inspectedClues.has(clueId)) {
      this.inspectedClues.add(clueId);
      this.score += 50;
      if (clue.signal === 'credible') {
        this.sound.playSfx('chime', 0.75);
      } else {
        this.sound.playSfx('flag', 0.75);
      }
      navigator.vibrate?.(12);
      this.renderUI();
    }
  }

  public quarantineBots(): void {
    if (this.uiScreen !== 'playing' || !this.botSurgeActive || this.botQuarantined) return;
    this.botQuarantined = true;
    this.botSurgeActive = false;
    this.deskCanvas.setBotGlitch(false);
    this.deskCanvas.spawnStampBurst('quarantine');
    this.sound.playSfx('quarantine', 0.8);
    this.score += 150;
    this.trust = Math.min(100, this.trust + 5);
    navigator.vibrate?.(20);
    this.renderUI();
  }

  public submitVerdict(choice: VerdictChoice): void {
    if (this.uiScreen !== 'playing') return;
    this.sound.stopStaticHum();
    this.deskCanvas.setStaticHover(false);
    this.deskCanvas.setBotGlitch(false);

    const c = this.getCurrentCase();
    const correct = choice === c.correctVerdict;
    const retractionPenalty = !correct && choice === 'verify';
    const cluesFound = this.inspectedClues.size;
    const totalClues = c.clues.length;
    const clueRatio = totalClues > 0 ? cluesFound / totalClues : 1;

    let trustDelta = 0;
    let scoreEarned = 0;

    if (correct) {
      trustDelta = 10 + Math.round(clueRatio * 6);
      scoreEarned = 250 + Math.round(clueRatio * 150) + (this.botQuarantined ? 75 : 0);
      this.trust = Math.min(100, this.trust + trustDelta);
      this.score += scoreEarned;
      this.saveData.casesSolvedTotal += 1;
      this.deskCanvas.spawnStampBurst(choice === 'verify' ? 'verify' : 'reject');
      this.sound.playSfx(choice === 'verify' ? 'stamp_verify' : 'stamp_reject', 0.85);
    } else {
      // Publishing disinformation incurs a severe Retraction Penalty (-25%); killing a true story costs -18%
      trustDelta = retractionPenalty ? -25 : -18;
      this.trust = Math.max(0, this.trust + trustDelta);
      this.deskCanvas.spawnStampBurst('retraction');
      this.sound.playSfx('retraction', 0.85);
    }

    this.lastResult = {
      caseId: c.id,
      caseNumber: c.caseNumber,
      verdict: choice,
      correct,
      retractionPenalty,
      trustDelta,
      scoreEarned,
      cluesFound,
      totalClues,
      botQuarantined: this.botQuarantined
    };
    this.shiftResults.push(this.lastResult);
    this.persistCareer();

    this.uiScreen = 'debrief';
    this.renderUI();
  }

  public nextCase(): void {
    if (this.uiScreen !== 'debrief') return;
    this.sound.playSfx('tab', 0.7);

    if (this.trust <= 0) {
      this.uiScreen = 'gameover';
      this.persistCareer();
      this.renderUI();
      return;
    }

    if (this.caseIndex + 1 >= CASES.length) {
      this.saveData.shiftsCompleted += 1;
      this.uiScreen = 'victory';
      this.persistCareer();
      this.renderUI();
      return;
    }

    this.loadCase(this.caseIndex + 1);
  }

  private countTabClues(c: CaseData, tab: TabId): { found: number; total: number } {
    const list = c.clues.filter((cl) => cl.tab === tab);
    const found = list.filter((cl) => this.inspectedClues.has(cl.id)).length;
    return { found, total: list.length };
  }

  private renderClueButton(clue: EvidenceClue | undefined, displayHtml: string, isBlock = false): string {
    if (!clue) return displayHtml;
    const inspected = this.inspectedClues.has(clue.id);
    const stateCls = inspected
      ? clue.signal === 'credible'
        ? 'inspected-credible'
        : 'inspected-red'
      : '';
    const tagText = inspected
      ? clue.signal === 'credible'
        ? 'VERIFIED'
        : 'RED FLAG'
      : 'INSPECT';

    return `
      <button type="button" class="clue-target ${isBlock ? 'block' : ''} ${stateCls}" data-clue-id="${clue.id}">
        <span>${displayHtml}</span>
        <span class="clue-tag">${tagText}</span>
      </button>
    `;
  }

  private renderTabContent(c: CaseData): string {
    const byId = (id?: string) => c.clues.find((cl) => cl.id === id);

    if (this.activeTab === 'article') {
      const authorClue = byId(c.authorClueId);
      const dateClue = byId(c.dateClueId);
      const studyClue = byId(c.studyClueId);

      const authorHtml = authorClue
        ? this.renderClueButton(
            authorClue,
            `<strong>By ${escapeHtml(c.authorName)}</strong> — ${escapeHtml(c.authorRole)}`
          )
        : `<div style="font-size:13.5px;color:#334155;"><strong>By ${escapeHtml(c.authorName)}</strong> — ${escapeHtml(c.authorRole)}</div>`;

      const dateHtml = dateClue
        ? this.renderClueButton(dateClue, `<strong>Published:</strong> ${escapeHtml(c.publishDate)}`)
        : `<div style="font-size:13px;color:#475569;padding:8px 0;"><strong>Published:</strong> ${escapeHtml(c.publishDate)}</div>`;

      const studyHtml = this.renderClueButton(
        studyClue,
        `<div><strong>Primary Study Cited:</strong> ${escapeHtml(c.citedStudyTitle)}<br/><span style="font-size:12.5px;color:#475569;">${escapeHtml(c.citedStudyMeta)}</span></div>`,
        true
      );

      return `
        <div class="article-masthead">
          <div class="outlet-name">${escapeHtml(c.outletName)}</div>
          <div class="outlet-tagline">${escapeHtml(c.outletTagline)}</div>
        </div>
        <div class="article-hero">
          <img class="article-thumb" src="${c.thumbnail}" alt="${escapeHtml(c.title)}" />
          <div>
            <h2 class="article-headline">${escapeHtml(c.headline)}</h2>
            <p class="article-subhead">${escapeHtml(c.subhead)}</p>
          </div>
        </div>
        <div class="article-meta-row">
          ${authorHtml}
          ${dateHtml}
        </div>
        <div class="article-body">
          <p><strong>${escapeHtml(c.articleLead)}</strong></p>
          ${c.articleBody.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
        </div>
        ${studyHtml}
      `;
    }

    if (this.activeTab === 'about') {
      const fundingClue = byId(c.aboutClueId);
      const suspiciousDomainBadge = c.domainSuspicious
        ? `<span class="domain-signal-chip warn suspicious-hover" data-suspicious="1" style="cursor:help;">[!] Unverified Commercial/Astroturf Domain</span>`
        : `<span class="domain-signal-chip clean">[OK] Audited Newsroom Domain</span>`;

      return `
        <div class="article-masthead">
          <div class="outlet-name">About ${escapeHtml(c.aboutOrgName)}</div>
          ${suspiciousDomainBadge}
        </div>
        <div class="about-card">
          <h3>Domain & Registration Record</h3>
          <p><strong>Domain:</strong> <span class="${c.domainSuspicious ? 'suspicious-hover' : ''}" data-suspicious="${c.domainSuspicious ? '1' : '0'}" style="font-family:'SpaceMono',monospace;text-decoration:underline dotted;">${escapeHtml(c.domain)}</span></p>
          <p style="margin-top:4px;">${escapeHtml(c.aboutRegistered)}</p>
        </div>
        <div class="about-card">
          <h3>${escapeHtml(c.aboutFundingTitle)}</h3>
          ${this.renderClueButton(fundingClue, escapeHtml(c.aboutFundingText), true)}
        </div>
        <div class="about-card">
          <h3>Editorial & Peer-Review Policy</h3>
          <p>${escapeHtml(c.aboutPolicyText)}</p>
        </div>
      `;
    }

    // Wire A or Wire B
    const isWireA = this.activeTab === 'wireA';
    const wireName = isWireA ? c.wireAName : c.wireBName;
    const baseItems = isWireA ? c.wireAItems : c.wireBItems;
    const botItems = this.botSurgeActive && c.botSurge ? c.botSurge.fakePosts : [];

    const renderWireCard = (item: typeof baseItems[number]) => {
      if (item.isBot) {
        return `
          <div class="wire-card bot-post">
            <div class="wire-meta">
              <span style="color:#fca5a5;font-weight:700;">[BOT] ${escapeHtml(item.botHandle ?? 'BOT_FEED')} • ${escapeHtml(item.accountAge ?? 'New Account')}</span>
              <span style="color:#fde047;">${escapeHtml(item.timestamp)}</span>
            </div>
            <h4>${escapeHtml(item.headline)}</h4>
            <p>${escapeHtml(item.body)}</p>
          </div>
        `;
      }
      const clue = byId(item.clueId);
      return `
        <div class="wire-card">
          <div class="wire-meta">
            <span>${escapeHtml(item.source)}</span>
            <span>${escapeHtml(item.timestamp)}</span>
          </div>
          <h4>${escapeHtml(item.headline)}</h4>
          ${clue ? this.renderClueButton(clue, escapeHtml(item.body), true) : `<p>${escapeHtml(item.body)}</p>`}
        </div>
      `;
    };

    return `
      <div class="wire-header">
        <div class="wire-title">${escapeHtml(wireName)}</div>
        <div class="wire-live">● LIVE LATERAL FEED</div>
      </div>
      ${botItems.map(renderWireCard).join('')}
      ${baseItems.map(renderWireCard).join('')}
    `;
  }

  private renderUI(): void {
    if (this.uiScreen === 'title') {
      const hintLine = this.isCoarsePointer
        ? 'Tap evidence blocks across all 4 tabs, then stamp your verdict.'
        : 'Click evidence blocks across all 4 tabs (Keys 1–4), hover domains to test signal, then stamp Verdict.';

      this.root.innerHTML = `
        <div class="title-overlay">
          <div class="title-header">
            <img class="title-seal" src="assets/sprites/badge_verified.png" alt="Source Sleuth Seal" />
            <div>
              <div class="title-kicker">Digital Fact-Checking Workstation • Lateral-Reading Lab</div>
              <h1 class="title-h1">Source Sleuth</h1>
              <p class="title-sub">Verify viral science news before it hits the front page. Cross-check funding, author expertise, primary studies, and independent wires.</p>
            </div>
          </div>

          <div class="how-grid">
            <div class="how-card">
              <div class="how-step">1. Inspect Article</div>
              <div class="how-text">Check the domain URL, author credentials, publish date, and cited primary study.</div>
            </div>
            <div class="how-card">
              <div class="how-step">2. Read Laterally</div>
              <div class="how-text">Switch to <strong>About / Funding</strong> and both <strong>News Wires</strong> to spot hidden sponsors or corroboration.</div>
            </div>
            <div class="how-card">
              <div class="how-step">3. Stamp Verdict</div>
              <div class="how-text">Build Readership Trust with accurate calls—publishing disinformation triggers a heavy Retraction Penalty.</div>
            </div>
          </div>

          <div style="font-size:13px;color:#94a3b8;font-family:'SpaceMono',monospace;">${hintLine}</div>

          <div class="title-footer">
            <div class="career-pill">
              Best Score: <strong>${this.saveData.bestScore}</strong> • Shifts Cleared: <strong>${this.saveData.shiftsCompleted}</strong>
            </div>
            <button type="button" id="btn-start-shift" class="btn-primary">Start Shift</button>
          </div>
        </div>
      `;

      document.getElementById('btn-start-shift')?.addEventListener('click', () => this.startShift());
      return;
    }

    const c = this.getCurrentCase();
    const cred = this.getCredibilityEstimate();
    const credColor = cred >= 65 ? '#10b981' : cred <= 35 ? '#ef4444' : '#f59e0b';
    const trustColor = this.trust >= 70 ? '#10b981' : this.trust >= 40 ? '#f59e0b' : '#ef4444';

    const tabs: Array<{ id: TabId; label: string }> = [
      { id: 'article', label: '1. Article' },
      { id: 'about', label: '2. About / Funding' },
      { id: 'wireA', label: '3. Meridian Wire' },
      { id: 'wireB', label: '4. Civic Fact-Desk' }
    ];

    const tabButtonsHtml = tabs
      .map((t) => {
        const counts = this.countTabClues(c, t.id);
        const done = counts.total > 0 && counts.found >= counts.total;
        const botAlertTab = this.botSurgeActive && (t.id === 'wireA' || t.id === 'wireB');
        const badgeCls = botAlertTab ? 'alert' : done ? 'complete' : '';
        const badgeText = botAlertTab ? 'BOTS!' : `${counts.found}/${counts.total}`;
        return `
          <button type="button" class="tab-btn ${this.activeTab === t.id ? 'active' : ''}" data-tab="${t.id}">
            <span>${t.label}</span>
            <span class="tab-badge ${badgeCls}">${badgeText}</span>
          </button>
        `;
      })
      .join('');

    const loggedCluesHtml =
      this.inspectedClues.size === 0
        ? `<div class="clue-empty">Click highlighted evidence blocks in the <strong>Article</strong>, <strong>About</strong>, and <strong>News Wire</strong> tabs to log clues and score credibility.</div>`
        : c.clues
            .filter((cl) => this.inspectedClues.has(cl.id))
            .map(
              (cl) => `
              <div class="logged-clue ${cl.signal === 'red_flag' ? 'red' : ''}">
                <div class="logged-clue-head">${cl.signal === 'red_flag' ? '⚠ ' : '✓ '}${escapeHtml(cl.label)}</div>
                <div class="logged-clue-desc">${escapeHtml(cl.explanation)}</div>
              </div>
            `
            )
            .join('');

    const botBannerHtml =
      this.botSurgeActive && c.botSurge
        ? `
        <div class="bot-banner">
          <div class="bot-banner-left">
            <img class="bot-icon" src="assets/sprites/bot_alert.png" alt="Bot Alert" />
            <div>
              <div class="bot-title">${escapeHtml(c.botSurge.headline)}</div>
              <div class="bot-desc">${escapeHtml(c.botSurge.tellHint)}</div>
            </div>
          </div>
          <button type="button" id="btn-quarantine" class="btn-quarantine">Quarantine Bots (+5% Trust)</button>
        </div>
      `
        : '';

    const isWire = this.activeTab === 'wireA' || this.activeTab === 'wireB';
    const shownDomain = isWire
      ? this.activeTab === 'wireA'
        ? 'meridiansciencewire.org'
        : 'civicfactdesk.org'
      : c.domain;
    const shownPath = isWire
      ? '/live-dispatch'
      : this.activeTab === 'about'
        ? '/about-funding'
        : c.urlPath;
    const urlIsSuspicious = !isWire && c.domainSuspicious;

    let modalHtml = '';
    if (this.uiScreen === 'debrief' && this.lastResult) {
      const r = this.lastResult;
      const isGood = r.correct;
      const stampSrc =
        r.verdict === 'verify' && isGood
          ? 'assets/sprites/badge_verified.png'
          : 'assets/sprites/badge_rejected.png';
      const titleText = isGood
        ? r.verdict === 'verify'
          ? 'Verified & Published!'
          : 'Disinformation Blocked!'
        : r.retractionPenalty
          ? 'RETRACTION PENALTY!'
          : 'Credible Story Killed!';
      const kickerColor = isGood ? '#6ee7b7' : '#fca5a5';
      const nextLabel =
        this.trust <= 0
          ? 'View Final Notice'
          : this.caseIndex + 1 >= CASES.length
            ? 'Finish Shift Report'
            : `Next Case (${this.caseIndex + 2}/${CASES.length})`;

      modalHtml = `
        <div class="modal-backdrop">
          <div class="modal-card ${isGood ? 'good' : 'bad'}">
            <div class="modal-top">
              <img class="modal-stamp" src="${stampSrc}" alt="Verdict Stamp" />
              <div>
                <div class="modal-kicker" style="color:${kickerColor};">Case ${r.caseNumber} Editorial Review</div>
                <h2 class="modal-title">${titleText}</h2>
              </div>
            </div>
            <div class="stat-strip">
              <div class="stat-cell">
                <div class="stat-cell-label">Trust Change</div>
                <div class="stat-cell-val" style="color:${r.trustDelta >= 0 ? '#34d399' : '#f87171'};">${r.trustDelta >= 0 ? '+' : ''}${r.trustDelta}%</div>
              </div>
              <div class="stat-cell">
                <div class="stat-cell-label">Clues Logged</div>
                <div class="stat-cell-val">${r.cluesFound}/${r.totalClues}</div>
              </div>
              <div class="stat-cell">
                <div class="stat-cell-label">Case Score</div>
                <div class="stat-cell-val">+${r.scoreEarned}</div>
              </div>
            </div>
            <div style="font-size:14.5px;color:#f8fafc;font-weight:600;">${escapeHtml(c.debriefSummary)}</div>
            <ul class="debrief-list">
              ${c.debriefBullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
            </ul>
            <div class="modal-actions">
              <button type="button" id="btn-next-case" class="btn-primary">${nextLabel}</button>
            </div>
          </div>
        </div>
      `;
    } else if (this.uiScreen === 'victory' || this.uiScreen === 'gameover') {
      const won = this.uiScreen === 'victory';
      const solvedCount = this.shiftResults.filter((x) => x.correct).length;
      const retractions = this.shiftResults.filter((x) => x.retractionPenalty).length;
      modalHtml = `
        <div class="modal-backdrop">
          <div class="modal-card ${won ? 'good' : 'bad'}">
            <div class="modal-top">
              <img class="modal-stamp" src="${won ? 'assets/sprites/badge_verified.png' : 'assets/sprites/badge_rejected.png'}" alt="Shift Seal" />
              <div>
                <div class="modal-kicker" style="color:${won ? '#6ee7b7' : '#fca5a5'};">${won ? 'Shift Complete' : 'Readership Trust Depleted'}</div>
                <h2 class="modal-title">${won ? 'Newsroom Desk Cleared!' : 'Editorial Desk Suspended'}</h2>
              </div>
            </div>
            <div class="stat-strip">
              <div class="stat-cell">
                <div class="stat-cell-label">Final Trust</div>
                <div class="stat-cell-val" style="color:${trustColor};">${this.trust}%</div>
              </div>
              <div class="stat-cell">
                <div class="stat-cell-label">Accurate Calls</div>
                <div class="stat-cell-val">${solvedCount}/${this.shiftResults.length}</div>
              </div>
              <div class="stat-cell">
                <div class="stat-cell-label">Total Score</div>
                <div class="stat-cell-val">${this.score}</div>
              </div>
            </div>
            <p style="margin:0;font-size:14.5px;color:#cbd5e1;line-height:1.5;">
              Rank Earned: <strong style="color:#fff;">${this.getRankLabel()}</strong>${retractions > 0 ? ` • Retractions Issued: ${retractions}` : ' • Zero Retractions!'}.
            </p>
            <div class="modal-actions">
              <button type="button" id="btn-restart-shift" class="btn-primary">Play New Shift</button>
            </div>
          </div>
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="workstation">
        <header class="hud-bar">
          <div class="hud-brand">
            <img class="hud-brand-icon" src="assets/sprites/badge_verified.png" alt="" />
            <div class="hud-title">Source Sleuth</div>
            <div class="hud-case-pill">Case ${c.caseNumber}/${CASES.length} • ${c.difficulty}</div>
          </div>

          <div class="hud-meters">
            <div class="trust-box">
              <span class="meter-label">Readership Trust</span>
              <div class="trust-track">
                <div class="trust-fill" style="width:${this.trust}%;background:${trustColor};"></div>
              </div>
              <span class="hud-stat-val">${this.trust}%</span>
            </div>
            <div class="trust-box">
              <span class="meter-label">Score</span>
              <span class="hud-stat-val">${this.score}</span>
            </div>
            <button type="button" id="btn-mute" class="btn-mute" aria-label="Toggle Sound">${this.sound.isMuted() ? 'AUDIO OFF' : 'AUDIO ON'}</button>
          </div>
        </header>

        ${botBannerHtml}

        <main class="desk-grid">
          <section class="browser-window">
            <div class="tab-strip" role="tablist">
              ${tabButtonsHtml}
            </div>
            <div class="address-bar">
              <div class="url-pill ${urlIsSuspicious ? 'suspicious suspicious-hover' : ''}" data-suspicious="${urlIsSuspicious ? '1' : '0'}" title="${escapeHtml(isWire ? 'Verified independent news wire.' : c.domainTooltip)}">
                <span style="color:${urlIsSuspicious ? '#fbbf24' : '#34d399'};font-weight:700;">${urlIsSuspicious ? '[!]' : '[HTTPS]'}</span>
                <span class="domain-host">${escapeHtml(shownDomain)}</span>
                <span class="domain-path">${escapeHtml(shownPath)}</span>
              </div>
              <span class="domain-signal-chip ${urlIsSuspicious ? 'warn' : 'clean'}">
                ${urlIsSuspicious ? 'STATIC SIGNAL' : 'VERIFIED WIRE'}
              </span>
            </div>
            <div class="browser-viewport ${isWire ? 'wire-mode' : ''}">
              ${this.renderTabContent(c)}
            </div>
          </section>

          <aside class="ledger-panel">
            <div class="ledger-head">
              <div class="ledger-title">Evidence Ledger</div>
              <div class="clue-counter">${this.inspectedClues.size}/${c.clues.length} Clues</div>
            </div>

            <div class="cred-box">
              <div class="cred-row">
                <span class="meter-label">Credibility Gauge</span>
                <span class="cred-val" style="color:${credColor};">${cred}%</span>
              </div>
              <div class="cred-bar">
                <div class="cred-fill" style="width:${cred}%;background:${credColor};"></div>
              </div>
            </div>

            <div class="clue-list">
              ${loggedCluesHtml}
            </div>

            <div class="verdict-actions">
              <button type="button" id="btn-verify" class="btn-verdict btn-verify">
                <img src="assets/sprites/badge_verified.png" alt="" />
                <span>Verify &amp; Publish</span>
              </button>
              <button type="button" id="btn-reject" class="btn-verdict btn-reject">
                <img src="assets/sprites/badge_rejected.png" alt="" />
                <span>Reject Disinfo</span>
              </button>
            </div>
          </aside>
        </main>
      </div>
      ${modalHtml}
    `;

    this.attachWorkstationListeners();
  }

  private attachWorkstationListeners(): void {
    document.getElementById('btn-mute')?.addEventListener('click', () => {
      this.sound.toggleMute();
      this.renderUI();
    });

    document.getElementById('btn-quarantine')?.addEventListener('click', () => {
      this.quarantineBots();
    });

    document.getElementById('btn-verify')?.addEventListener('click', () => {
      this.submitVerdict('verify');
    });

    document.getElementById('btn-reject')?.addEventListener('click', () => {
      this.submitVerdict('reject');
    });

    document.getElementById('btn-next-case')?.addEventListener('click', () => {
      this.nextCase();
    });

    document.getElementById('btn-restart-shift')?.addEventListener('click', () => {
      this.startShift();
    });

    this.root.querySelectorAll<HTMLElement>('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab as TabId | undefined;
        if (tab) this.selectTab(tab);
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-clue-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const clueId = btn.dataset.clueId;
        if (clueId) this.inspectClue(clueId);
      });
    });

    // Suspicious domain hover/tap low-frequency static crackle hum
    this.root.querySelectorAll<HTMLElement>('[data-suspicious="1"]').forEach((el) => {
      el.addEventListener('pointerenter', () => {
        el.classList.add('static-active');
        this.deskCanvas.setStaticHover(true);
        this.sound.startStaticHum();
      });
      el.addEventListener('pointerleave', () => {
        el.classList.remove('static-active');
        this.deskCanvas.setStaticHover(false);
        this.sound.stopStaticHum();
      });
      el.addEventListener('click', () => {
        el.classList.add('static-active');
        this.deskCanvas.setStaticHover(true);
        this.sound.pulseStaticHum(520);
        window.setTimeout(() => {
          el.classList.remove('static-active');
          this.deskCanvas.setStaticHover(false);
        }, 520);
      });
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new SourceSleuthGame();
});
