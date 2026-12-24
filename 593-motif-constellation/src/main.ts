import Phaser from 'phaser';
import { StarChartAudio } from './audioManager';
import { ChartScene } from './scenes/ChartScene';
import { CHAPTERS, MOTIFS, MOTIF_ORDER } from './storyData';
import type { ConstellationLink, GameSnapshotState, MotifId, StarNodeData } from './types';
import { UIController } from './uiController';

class MotifConstellationApp {
  private phaserGame!: Phaser.Game;
  private chartScene: ChartScene;
  private audio: StarChartAudio;
  private ui: UIController;

  private mappedMotifs: Set<MotifId> = new Set();
  private state: GameSnapshotState = {
    screen: 'title',
    score: 0,
    lives: 3,
    mappedCount: 0,
    totalMotifs: MOTIF_ORDER.length,
    linksFormed: 0,
    mismatches: 0,
    activeChapter: 0,
    selectedNodeId: null,
    pendingThemeMotif: null,
    muted: false,
    player: { x: 640, y: 360 },
  };

  constructor() {
    this.audio = new StarChartAudio();
    this.chartScene = new ChartScene();

    this.ui = new UIController({
      onStart: () => this.startGame(),
      onHint: () => this.triggerHint(),
      onToggleMute: () => this.toggleMute(),
      onSelectThemeChoice: (motifId, choiceId) => this.selectThemeChoice(motifId, choiceId),
      onQuoteContinue: () => this.handleQuoteContinue(),
      onPlayAgain: () => this.resetGame(),
    });

    this.chartScene.setCallbacks({
      onSceneReady: () => {
        this.ui.setReadyToStart();
        this.syncPlayerCenter();
      },
      onChapterFocus: (chapterIndex) => {
        this.state.activeChapter = chapterIndex;
        this.ui.setActiveChapter(chapterIndex);
      },
      onNodeSelected: (node) => {
        this.state.selectedNodeId = node ? node.id : null;
        if (node) {
          this.audio.unlockAndStartBgm();
          this.audio.playSelect();
        }
      },
      onLinkSuccess: (link, motifLinks, motifComplete) => this.handleLinkSuccess(link, motifLinks, motifComplete),
      onLinkMismatch: (from, to) => this.handleLinkMismatch(from, to),
      onHintTriggered: (from, to) => this.handleHintTriggered(from, to),
    });

    this.state.muted = this.audio.isMuted();
    this.ui.setMuted(this.state.muted);

    this.bindKeyboardShortcuts();
    this.registerWindowHandle();
  }

  public async boot(): Promise<void> {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: 'phaser-container',
      backgroundColor: '#090d1e',
      scale: {
        mode: Phaser.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [this.chartScene],
    };

    this.phaserGame = new Phaser.Game(config);

    // Handle WebGL context loss gracefully
    const canvas = this.phaserGame.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }

    this.updateHud();
  }

  public startGame(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playSelect();
    this.state.screen = 'playing';
    this.ui.showGameplay();
    this.chartScene.setInteractiveEnabled(true);
    this.updateHud();
    this.syncPlayerCenter();
    this.ui.showFeedback(
      'LITERATURE CARTOGRAPHER',
      'Connect matching motif stars across Chapters I–IV to trace how their symbolism evolves.',
      'info',
      5000
    );
  }

  public triggerHint(): void {
    if (this.state.screen !== 'playing' || this.state.pendingThemeMotif) return;
    this.audio.unlockAndStartBgm();
    const ok = this.chartScene.triggerPulseHint();
    if (ok) {
      this.audio.playHintPulse();
    }
  }

  public toggleMute(): void {
    const muted = this.audio.toggleMute();
    this.state.muted = muted;
    this.ui.setMuted(muted);
  }

  public selectThemeChoice(motifId: MotifId, choiceId: string): boolean {
    const motif = MOTIFS[motifId];
    const choice = motif.choices.find((c) => c.id === choiceId);
    if (!choice) return false;

    if (!choice.correct) {
      this.audio.playMismatch();
      return false;
    }

    this.mappedMotifs.add(motifId);
    this.state.mappedCount = this.mappedMotifs.size;
    this.state.score += 300;
    this.state.pendingThemeMotif = null;
    this.chartScene.markMotifMapped(motifId);
    this.updateHud();

    const allMapped = this.mappedMotifs.size >= MOTIF_ORDER.length;
    if (allMapped) {
      this.audio.playVictoryFanfare();
    } else {
      this.audio.playConstellationComplete();
    }
    this.ui.showQuoteModal(motifId, allMapped);
    return true;
  }

  private handleQuoteContinue(): void {
    this.ui.hideQuoteModal();
    if (this.mappedMotifs.size >= MOTIF_ORDER.length) {
      this.state.screen = 'gameover';
      this.chartScene.setInteractiveEnabled(false);
      this.ui.showVictoryModal();
    } else {
      this.chartScene.setInteractiveEnabled(true);
    }
  }

  public resetGame(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playSelect();
    this.mappedMotifs.clear();
    this.state.screen = 'playing';
    this.state.score = 0;
    this.state.mappedCount = 0;
    this.state.linksFormed = 0;
    this.state.mismatches = 0;
    this.state.activeChapter = 0;
    this.state.selectedNodeId = null;
    this.state.pendingThemeMotif = null;

    this.chartScene.resetChart();
    this.chartScene.setInteractiveEnabled(true);
    this.ui.resetNotes();
    this.ui.showGameplay();
    this.updateHud();
    this.syncPlayerCenter();
  }

  private handleLinkSuccess(link: ConstellationLink, motifLinks: number, motifComplete: boolean): void {
    this.state.linksFormed = this.chartScene.getLinksCount();
    this.state.score += 100;
    this.audio.playLinkSuccess(motifLinks - 1);

    // Reveal emotional context notes for both linked chapters
    this.ui.unlockChapterNote(link.fromChapter, link.motifId);
    this.ui.unlockChapterNote(link.toChapter, link.motifId);
    this.updateHud();

    const motif = MOTIFS[link.motifId];
    const chA = CHAPTERS[link.fromChapter];
    const chB = CHAPTERS[link.toChapter];

    this.ui.showFeedback(
      `${motif.name.toUpperCase()} · CH. ${chA.numeral} → CH. ${chB.numeral}`,
      chB.emotionalContext[link.motifId],
      'success',
      5200
    );

    if (motifComplete) {
      this.state.pendingThemeMotif = link.motifId;
      this.chartScene.setInteractiveEnabled(false);
      this.audio.playConstellationComplete();
      this.ui.showThemeModal(link.motifId);
    }
  }

  private handleLinkMismatch(from: StarNodeData, to: StarNodeData): void {
    this.state.mismatches += 1;
    this.audio.playMismatch();
    this.ui.showFeedback(
      'MOTIF MISMATCH',
      `${MOTIFS[from.motifId].name} and ${MOTIFS[to.motifId].name} are different motifs — link the same recurring object across chapters.`,
      'warning',
      3800
    );
  }

  private handleHintTriggered(from: StarNodeData, to: StarNodeData): void {
    const motif = MOTIFS[from.motifId];
    const chA = CHAPTERS[from.chapterIndex];
    const chB = CHAPTERS[to.chapterIndex];
    this.ui.setActiveChapter(from.chapterIndex);
    this.ui.showFeedback(
      'CONSTELLATION PULSE',
      `Trace the ${motif.name} from Chapter ${chA.numeral} to Chapter ${chB.numeral}.`,
      'info',
      3600
    );
  }

  private updateHud(): void {
    const linksPerMotif: Record<MotifId, number> = {
      compass: this.chartScene.getLinksForMotif('compass'),
      fog: this.chartScene.getLinksForMotif('fog'),
      cage: this.chartScene.getLinksForMotif('cage'),
    };
    this.ui.updateProgress(this.mappedMotifs, linksPerMotif);
  }

  private syncPlayerCenter(): void {
    const c = this.chartScene.getChartCenter();
    this.state.player.x = Math.round(c.x);
    this.state.player.y = Math.round(c.y);
  }

  private bindKeyboardShortcuts(): void {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        this.toggleMute();
      } else if (e.key === 'h' || e.key === 'H') {
        this.triggerHint();
      } else if (this.state.screen === 'playing' && !this.state.pendingThemeMotif) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          this.chartScene.cycleKeyboardFocus(1);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          this.chartScene.cycleKeyboardFocus(-1);
        } else if (e.key === 'Enter' || e.key === ' ') {
          const activeTag = (document.activeElement?.tagName ?? '').toLowerCase();
          if (activeTag !== 'button') {
            e.preventDefault();
            this.chartScene.activateKeyboardFocus();
          }
        }
      }
    });
  }

  private registerWindowHandle(): void {
    window.game = {
      state: this.state,
      sim: (seconds: number) => {
        this.chartScene.advanceSimulation(seconds);
      },
      pause: () => {
        this.phaserGame?.scene.pause('ChartScene');
      },
      resume: () => {
        this.phaserGame?.scene.resume('ChartScene');
      },
      startGame: () => this.startGame(),
      triggerHint: () => this.triggerHint(),
      linkNodes: (fromId: string, toId: string) => this.chartScene.attemptLink(fromId, toId),
      selectTheme: (motifId: MotifId, choiceId: string) => this.selectThemeChoice(motifId, choiceId),
      resetGame: () => this.resetGame(),
    };
  }
}

const app = new MotifConstellationApp();
void app.boot();
