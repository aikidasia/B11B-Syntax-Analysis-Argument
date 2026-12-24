import type { LoadedImages, SoundBank } from '../assets';
import {
  APA_CITATIONS,
  MLA_CITATIONS,
  formatEntryPlainSegments,
  getNextRank,
  getRankForReputation,
} from '../data/citations';
import { persistPlayerSave } from '../storage';
import type {
  CitationEntry,
  CitationStyle,
  GameMode,
  GameScreen,
  GameStateSnapshot,
  SaveData,
  ShiftPhase,
} from '../types';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ButtonDef {
  id: string;
  rect: Rect;
  label: string;
  enabled?: boolean;
}

interface TileItem {
  id: string;
  slotIndex: number; // ground-truth slot index in current citation
  text: string;
  italic?: boolean;
  mono?: boolean;
  placedSlot: number | null; // index in current slots array, or null if in tray
  locked: boolean;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  w: number;
  h: number;
  shakeTimer: number;
}

interface SlotBox {
  index: number;
  rect: Rect;
  prefixPunct: string;
  suffixPunct: string;
  label: string;
  italic?: boolean;
  validated: boolean;
  errorTimer: number;
  tickPop: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

interface CrumpleProjectile {
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  t: number;
  duration: number;
  rot: number;
  vrot: number;
}

interface StampEffect {
  x: number;
  y: number;
  t: number;
  duration: number;
}

interface InkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
}

interface MatchRowBox {
  entry: CitationEntry;
  rect: Rect;
  matched: boolean;
  errorTimer: number;
  tickPop: number;
}

const MAX_DRAFT_PILE = 5;

function hitTest(r: Rect, x: number, y: number): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export class DeskGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private images: LoadedImages;
  private sounds: SoundBank;
  private save: SaveData;

  private width = 1280;
  private height = 720;
  private dpr = 1;
  private paperPattern: CanvasPattern | null = null;

  private screen: GameScreen = 'title';
  private mode: GameMode = 'MIXED';
  private style: CitationStyle = 'MLA';
  private phase: ShiftPhase = 'build';
  private paused = false;

  private shift = 1;
  private score = 0;
  private streak = 0;
  private reputation = 0;
  private shiftRepGained = 0;
  private shiftErrors = 0;
  private shiftPublished = 0;
  private shiftMatchesDone = 0;
  private timeMax = 110;
  private timeRemaining = 110;
  private lastTickSecond = 999;
  private draftPile = 0;
  private showHints = true;
  private milestoneUnlocked: string | null = null;
  private gameOverReason = 'Shift clock expired!';

  // Shift data
  private shiftEntries: CitationEntry[] = [];
  private citationIndex = 0;
  private tiles: TileItem[] = [];
  private slots: SlotBox[] = [];
  private citationClearDelay = 0;

  // Match phase data
  private sortedEntries: CitationEntry[] = [];
  private matchOrder: CitationEntry[] = [];
  private matchIndex = 0;
  private matchRows: MatchRowBox[] = [];
  private matchTagRect: Rect = { x: 0, y: 0, w: 160, h: 42 };
  private draggingMatchTag = false;
  private matchTagDragX = 0;
  private matchTagDragY = 0;
  private matchTagOffsetX = 0;
  private matchTagOffsetY = 0;
  private matchClearDelay = 0;

  // Pointer & drag state
  private pointerX = 0;
  private pointerY = 0;
  private isCoarsePointer = false;
  private activePointerId: number | null = null;
  private draggingTile: TileItem | null = null;
  private dragOffsetX = 0;
  private dragOffsetY = 0;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;
  private selectedTileId: string | null = null;
  private hoveredSlotIndex: number | null = null;
  private hoveredMatchIdx: number | null = null;

  // Layout rects
  private buttons: ButtonDef[] = [];
  private sheetRect: Rect = { x: 0, y: 0, w: 800, h: 520 };
  private draftPileAnchor = { x: 1180, y: 600 };

  // Visual juice
  private timeElapsed = 0;
  private shakeTimer = 0;
  private floatingTexts: FloatingText[] = [];
  private crumples: CrumpleProjectile[] = [];
  private stampEffect: StampEffect | null = null;
  private particles: InkParticle[] = [];
  private feedbackBanner: { text: string; color: string; timer: number } | null = null;

  // Gamepad polling
  private prevGamepadButtons: boolean[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    images: LoadedImages,
    sounds: SoundBank,
    save: SaveData
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;
    this.images = images;
    this.sounds = sounds;
    this.save = save;
    this.mode = save.preferredMode;
    this.reputation = save.reputation;
    this.isCoarsePointer =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;

    if (this.images.paperSheet) {
      this.paperPattern = this.ctx.createPattern(this.images.paperSheet, 'repeat');
    }

    this.resize();
    this.bindEvents();
  }

  public getState(): GameStateSnapshot {
    const rank = getRankForReputation(this.reputation).title;
    return {
      screen: this.screen,
      mode: this.mode,
      style: this.style,
      phase: this.phase,
      shift: this.shift,
      score: this.score,
      highScore: Math.max(this.save.highScore, this.score),
      reputation: this.reputation,
      rank,
      streak: this.streak,
      timeRemaining: Math.round(this.timeRemaining * 10) / 10,
      timeMax: this.timeMax,
      draftPile: this.draftPile,
      maxDraftPile: MAX_DRAFT_PILE,
      lives: Math.max(0, MAX_DRAFT_PILE - this.draftPile),
      citationIndex: this.citationIndex,
      citationsTarget: this.shiftEntries.length,
      matchIndex: this.matchIndex,
      matchesTarget: this.matchOrder.length,
      muted: this.sounds.isMuted(),
      player: { x: Math.round(this.pointerX), y: Math.round(this.pointerY) },
    };
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, Math.round(rect.width || window.innerWidth || 1280));
    this.height = Math.max(240, Math.round(rect.height || window.innerHeight || 720));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.recomputeLayout();
  }

  public startShift(overrideMode?: GameMode, shiftNumber = 1): void {
    if (overrideMode) {
      this.mode = overrideMode;
      this.save.preferredMode = overrideMode;
    }
    this.shift = shiftNumber;
    if (shiftNumber === 1) {
      this.score = 0;
      this.streak = 0;
    }
    this.shiftRepGained = 0;
    this.shiftErrors = 0;
    this.shiftPublished = 0;
    this.shiftMatchesDone = 0;
    this.draftPile = 0;
    this.milestoneUnlocked = null;
    this.selectedTileId = null;
    this.draggingTile = null;
    this.draggingMatchTag = false;
    this.citationClearDelay = 0;
    this.matchClearDelay = 0;
    this.crumples = [];
    this.stampEffect = null;
    this.feedbackBanner = null;

    // Pick citation style for this shift
    if (this.mode === 'MLA') {
      this.style = 'MLA';
    } else if (this.mode === 'APA') {
      this.style = 'APA';
    } else {
      this.style = this.shift % 2 === 1 ? 'MLA' : 'APA';
    }

    // Shift difficulty scaling
    const count = this.shift === 1 ? 3 : 4;
    this.timeMax = Math.max(80, 120 - (this.shift - 1) * 6);
    this.timeRemaining = this.timeMax;
    this.lastTickSecond = Math.ceil(this.timeRemaining);
    this.showHints = this.shift <= 2;

    const pool = this.style === 'MLA' ? MLA_CITATIONS : APA_CITATIONS;
    this.shiftEntries = shuffle(pool).slice(0, count);
    this.citationIndex = 0;
    this.phase = 'build';
    this.screen = 'playing';

    this.setupCitationBuilder(this.shiftEntries[0]);
    this.recomputeLayout();
  }

  private setupCitationBuilder(entry: CitationEntry): void {
    this.selectedTileId = null;
    this.draggingTile = null;
    this.hoveredSlotIndex = null;

    this.slots = entry.slots.map((s, idx) => ({
      index: idx,
      rect: { x: 0, y: 0, w: 120, h: 48 },
      prefixPunct: s.prefixPunct,
      suffixPunct: s.suffixPunct,
      label: s.label,
      italic: s.italic,
      validated: false,
      errorTimer: 0,
      tickPop: 0,
    }));

    const rawTiles: TileItem[] = entry.slots.map((s, idx) => ({
      id: `${entry.id}-tile-${idx}`,
      slotIndex: idx,
      text: s.text,
      italic: s.italic,
      mono: s.mono,
      placedSlot: null,
      locked: false,
      homeX: 0,
      homeY: 0,
      x: 0,
      y: 0,
      w: 140,
      h: 44,
      shakeTimer: 0,
    }));

    // Ensure scrambled order is not accidentally already sorted
    let scrambled = shuffle(rawTiles);
    if (scrambled.every((t, i) => t.slotIndex === i) && scrambled.length > 1) {
      [scrambled[0], scrambled[1]] = [scrambled[1], scrambled[0]];
    }
    this.tiles = scrambled;
    this.layoutBuildPhase();
  }

  private startMatchPhase(): void {
    this.phase = 'match';
    this.selectedTileId = null;
    this.draggingTile = null;
    this.draggingMatchTag = false;
    this.hoveredMatchIdx = null;

    this.sortedEntries = [...this.shiftEntries].sort((a, b) =>
      a.sortKey.localeCompare(b.sortKey)
    );
    this.matchOrder = shuffle([...this.sortedEntries]);
    this.matchIndex = 0;
    this.matchRows = this.sortedEntries.map((entry) => ({
      entry,
      rect: { x: 0, y: 0, w: 600, h: 48 },
      matched: false,
      errorTimer: 0,
      tickPop: 0,
    }));

    this.setBanner(
      this.style === 'MLA'
        ? 'Phase 2: Match In-Text Tags to Works Cited!'
        : 'Phase 2: Match In-Text Tags to References!',
      '#1F8A5B',
      2.6
    );
    this.layoutMatchPhase();
  }

  private setBanner(text: string, color: string, duration = 2.0): void {
    this.feedbackBanner = { text, color, timer: duration };
  }

  private isCompact(): boolean {
    return this.height < 500 || this.width < 760;
  }

  private recomputeLayout(): void {
    const compact = this.isCompact();
    const hudH = compact ? 42 : 54;
    const padX = compact ? 14 : 28;
    const padBottom = compact ? 10 : 20;

    // Reserve right margin on wide desktop for desk Draft Pile tray
    const hasSideDesk = this.width >= 1060 && !compact;
    const maxSheetW = hasSideDesk ? Math.min(880, this.width - 260) : Math.min(960, this.width - padX * 2);
    const sheetX = Math.round((this.width - maxSheetW) / 2);
    const sheetY = hudH + (compact ? 6 : 14);
    const sheetH = Math.max(260, this.height - sheetY - padBottom);

    this.sheetRect = { x: sheetX, y: sheetY, w: maxSheetW, h: sheetH };

    if (hasSideDesk) {
      this.draftPileAnchor = {
        x: Math.round((sheetX + maxSheetW + this.width) / 2),
        y: sheetY + sheetH - 76,
      };
    } else {
      this.draftPileAnchor = {
        x: this.width - 135,
        y: hudH / 2 + 4,
      };
    }

    if (this.screen === 'playing') {
      if (this.phase === 'build') {
        this.layoutBuildPhase();
      } else {
        this.layoutMatchPhase();
      }
    }
  }

  private measureTileWidth(text: string, italic?: boolean, mono?: boolean, fontSize = 16): number {
    this.ctx.save();
    this.ctx.font = mono
      ? `400 ${Math.max(12, fontSize - 2)}px "Space Mono", monospace`
      : `${italic ? 'italic ' : ''}400 ${fontSize}px "Spectral", Georgia, serif`;
    const w = this.ctx.measureText(text).width;
    this.ctx.restore();
    return Math.ceil(w) + 26;
  }

  private layoutBuildPhase(): void {
    if (this.slots.length === 0) return;
    const compact = this.isCompact();
    const s = this.sheetRect;
    const innerPad = compact ? 14 : 26;
    const headerH = compact ? 34 : 46;
    const footerH = compact ? 44 : 56;
    const availW = s.w - innerPad * 2;
    const fontSize = compact ? 14 : 17;
    const slotH = compact ? 40 : 50;
    const tileH = compact ? 38 : 46;

    // 1. Compute ideal widths for slots based on ground-truth text (capped cleanly)
    const entry = this.shiftEntries[this.citationIndex];
    const punctPad = compact ? 16 : 20;
    const slotWidths = this.slots.map((slot, i) => {
      const def = entry?.slots[i];
      const textW = def
        ? this.measureTileWidth(def.text, def.italic, def.mono, fontSize)
        : 130;
      return clamp(Math.max(textW, compact ? 96 : 124), 90, Math.min(285, availW - 40));
    });

    // Flow slots into 1 or 2 balanced rows
    const rows: number[][] = [];
    let curRow: number[] = [];
    let curW = 0;
    for (let i = 0; i < this.slots.length; i++) {
      const pLeft = this.slots[i].prefixPunct ? punctPad : 4;
      const pRight = this.slots[i].suffixPunct ? punctPad : 6;
      const itemW = slotWidths[i] + pLeft + pRight + 8;
      if (curRow.length > 0 && curW + itemW > availW) {
        rows.push(curRow);
        curRow = [i];
        curW = itemW;
      } else {
        curRow.push(i);
        curW += itemW;
      }
    }
    if (curRow.length > 0) rows.push(curRow);

    const gridTop = s.y + headerH + (compact ? 12 : 24);
    const rowGap = compact ? 12 : 18;
    const gridTotalH = rows.length * slotH + (rows.length - 1) * rowGap;

    rows.forEach((rowIndices, rIdx) => {
      const rowTotalW = rowIndices.reduce((acc, idx) => {
        const pLeft = this.slots[idx].prefixPunct ? punctPad : 4;
        const pRight = this.slots[idx].suffixPunct ? punctPad : 6;
        return acc + slotWidths[idx] + pLeft + pRight + 8;
      }, 0);
      let cursorX = s.x + innerPad + Math.max(0, (availW - rowTotalW) / 2);
      const rowY = gridTop + rIdx * (slotH + rowGap);

      for (const idx of rowIndices) {
        const slot = this.slots[idx];
        const pLeft = slot.prefixPunct ? punctPad : 4;
        const pRight = slot.suffixPunct ? punctPad : 6;
        cursorX += pLeft;
        slot.rect = {
          x: Math.round(cursorX),
          y: Math.round(rowY),
          w: Math.round(slotWidths[idx]),
          h: slotH,
        };
        cursorX += slotWidths[idx] + pRight + 8;
      }
    });

    // 2. Layout tray tiles below the citation assembly grid
    const trayTop = gridTop + gridTotalH + (compact ? 22 : 38);
    const trayAvailH = s.y + s.h - footerH - trayTop - 6;

    // Flow unplaced (and home positions for all) tiles into clean centered rows
    const tileWidths = this.tiles.map((t) =>
      clamp(this.measureTileWidth(t.text, t.italic, t.mono, fontSize), 94, Math.min(275, availW - 20))
    );
    const tRows: number[][] = [];
    let tCur: number[] = [];
    let tCurW = 0;
    const tGapX = compact ? 10 : 14;
    const tGapY = compact ? 8 : 14;

    for (let i = 0; i < this.tiles.length; i++) {
      const tw = tileWidths[i];
      if (tCur.length > 0 && tCurW + tw + tGapX > availW) {
        tRows.push(tCur);
        tCur = [i];
        tCurW = tw;
      } else {
        tCur.push(i);
        tCurW += (tCur.length > 1 ? tGapX : 0) + tw;
      }
    }
    if (tCur.length > 0) tRows.push(tCur);

    const totalTrayH = tRows.length * tileH + (tRows.length - 1) * tGapY;
    const trayStartY = trayTop + Math.min(compact ? 18 : 36, Math.max(0, (trayAvailH - totalTrayH) / 2));

    tRows.forEach((rowIndices, rIdx) => {
      const rowW =
        rowIndices.reduce((acc, idx) => acc + tileWidths[idx], 0) +
        (rowIndices.length - 1) * tGapX;
      let cx = s.x + innerPad + Math.max(0, (availW - rowW) / 2);
      const cy = trayStartY + rIdx * (tileH + tGapY);

      for (const idx of rowIndices) {
        const tile = this.tiles[idx];
        tile.w = Math.round(tileWidths[idx]);
        tile.h = tileH;
        tile.homeX = Math.round(cx);
        tile.homeY = Math.round(cy);

        if (tile !== this.draggingTile) {
          if (tile.placedSlot !== null && this.slots[tile.placedSlot]) {
            const sr = this.slots[tile.placedSlot].rect;
            tile.x = sr.x + (sr.w - tile.w) / 2;
            tile.y = sr.y + (sr.h - tile.h) / 2;
          } else {
            tile.x = tile.homeX;
            tile.y = tile.homeY;
          }
        }
        cx += tileWidths[idx] + tGapX;
      }
    });
  }

  private layoutMatchPhase(): void {
    const compact = this.isCompact();
    const s = this.sheetRect;
    const innerPad = compact ? 14 : 28;
    const availW = s.w - innerPad * 2;
    const headerH = compact ? 30 : 42;
    const excerptH = compact ? 68 : 96;

    // Draggable in-text tag pill inside excerpt card (right side)
    const currentQ = this.matchOrder[this.matchIndex];
    const tagText = currentQ ? currentQ.inTextTag : '(Author 12)';
    const tagW = clamp(this.measureTileWidth(tagText, false, true, compact ? 14 : 16) + 12, 118, 220);
    const tagH = compact ? 36 : 44;

    this.matchTagRect = {
      x: Math.round(s.x + s.w - innerPad - tagW - 10),
      y: Math.round(s.y + headerH + 6 + (excerptH - tagH) / 2),
      w: Math.round(tagW),
      h: tagH,
    };

    // Bibliography rows below excerpt box
    const bibHeaderY = s.y + headerH + excerptH + (compact ? 14 : 24);
    const rowsTop = bibHeaderY + (compact ? 22 : 34);
    const availRowsH = s.y + s.h - rowsTop - (compact ? 10 : 20);
    const n = Math.max(1, this.matchRows.length);
    const gap = compact ? 6 : 12;
    const rowH = clamp(Math.floor((availRowsH - gap * (n - 1)) / n), 44, compact ? 54 : 74);

    this.matchRows.forEach((row, i) => {
      row.rect = {
        x: Math.round(s.x + innerPad),
        y: Math.round(rowsTop + i * (rowH + gap)),
        w: Math.round(availW),
        h: rowH,
      };
    });
  }

  public update(dt: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(dt, 0.1);
    this.timeElapsed += clampedDt;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - clampedDt);
    }

    if (this.feedbackBanner) {
      this.feedbackBanner.timer -= clampedDt;
      if (this.feedbackBanner.timer <= 0) {
        this.feedbackBanner = null;
      }
    }

    // Update particles & floating texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.life += clampedDt;
      f.y += f.vy * clampedDt;
      if (f.life >= f.maxLife) this.floatingTexts.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += clampedDt;
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.vy += 260 * clampedDt;
      if (p.life >= p.maxLife) this.particles.splice(i, 1);
    }

    for (let i = this.crumples.length - 1; i >= 0; i--) {
      const c = this.crumples[i];
      c.t += clampedDt;
      c.rot += c.vrot * clampedDt;
      if (c.t >= c.duration) this.crumples.splice(i, 1);
    }

    if (this.stampEffect) {
      this.stampEffect.t += clampedDt;
      if (this.stampEffect.t >= this.stampEffect.duration) {
        this.stampEffect = null;
      }
    }

    this.pollGamepad();

    if (this.screen !== 'playing') return;

    // Update slot & tile animations
    for (const slot of this.slots) {
      if (slot.errorTimer > 0) slot.errorTimer = Math.max(0, slot.errorTimer - clampedDt);
      if (slot.validated && slot.tickPop < 1) {
        slot.tickPop = Math.min(1, slot.tickPop + clampedDt * 5.5);
      }
    }
    for (const row of this.matchRows) {
      if (row.errorTimer > 0) row.errorTimer = Math.max(0, row.errorTimer - clampedDt);
      if (row.matched && row.tickPop < 1) {
        row.tickPop = Math.min(1, row.tickPop + clampedDt * 5.5);
      }
    }

    for (const tile of this.tiles) {
      if (tile.shakeTimer > 0) tile.shakeTimer = Math.max(0, tile.shakeTimer - clampedDt);
      if (tile !== this.draggingTile) {
        let tx = tile.homeX;
        let ty = tile.homeY;
        if (tile.placedSlot !== null && this.slots[tile.placedSlot]) {
          const sr = this.slots[tile.placedSlot].rect;
          tx = sr.x + (sr.w - tile.w) / 2;
          ty = sr.y + (sr.h - tile.h) / 2;
        }
        const lerp = 1 - Math.exp(-18 * clampedDt);
        tile.x += (tx - tile.x) * lerp;
        tile.y += (ty - tile.y) * lerp;
      }
    }

    // Handle post-publish / post-match brief celebration delays
    if (this.citationClearDelay > 0) {
      this.citationClearDelay -= clampedDt;
      if (this.citationClearDelay <= 0) {
        this.advanceCitationOrPhase();
      }
      return;
    }

    if (this.matchClearDelay > 0) {
      this.matchClearDelay -= clampedDt;
      if (this.matchClearDelay <= 0) {
        this.advanceMatchOrFinishShift();
      }
      return;
    }

    // Fast-ticking shift clock
    this.timeRemaining = Math.max(0, this.timeRemaining - clampedDt);
    const sec = Math.ceil(this.timeRemaining);
    if (sec <= 15 && sec > 0 && sec < this.lastTickSecond) {
      this.sounds.play('clock_tick', sec <= 5 ? 1.18 : 1.0);
    }
    this.lastTickSecond = sec;

    if (this.timeRemaining <= 0) {
      this.triggerGameOver('Shift deadline passed!');
    }
  }

  private pollGamepad(): void {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads && pads[0];
    if (!pad) return;
    const aPressed = Boolean(pad.buttons[0]?.pressed);
    const prevA = Boolean(this.prevGamepadButtons[0]);
    if (aPressed && !prevA) {
      this.handlePrimaryActionKey();
    }
    this.prevGamepadButtons = pad.buttons.map((b) => b.pressed);
  }

  private handlePrimaryActionKey(): void {
    this.sounds.unlockAndStartBgm();
    if (this.screen === 'title') {
      this.sounds.play('ui_click');
      this.startShift(this.mode, 1);
    } else if (this.screen === 'shift_complete') {
      this.sounds.play('ui_click');
      this.startShift(this.mode, this.shift + 1);
    } else if (this.screen === 'gameover') {
      this.sounds.play('ui_click');
      this.startShift(this.mode, 1);
    } else if (this.screen === 'playing' && this.phase === 'build') {
      if (this.areAllSlotsFilled()) {
        this.validateCurrentCitation();
      }
    }
  }

  private areAllSlotsFilled(): boolean {
    if (this.slots.length === 0) return false;
    return this.slots.every((s) => this.getTileInSlot(s.index) !== undefined);
  }

  private getTileInSlot(slotIdx: number): TileItem | undefined {
    return this.tiles.find((t) => t.placedSlot === slotIdx);
  }

  private validateCurrentCitation(): void {
    if (this.citationClearDelay > 0) return;

    const filledCount = this.slots.filter((s) => this.getTileInSlot(s.index)).length;
    if (filledCount === 0) {
      this.setBanner('Place metadata tiles into the citation slots first!', '#9C6F23', 1.8);
      this.sounds.play('ui_click', 0.8);
      return;
    }

    let wrongCount = 0;
    let newlyCorrect = 0;

    for (const slot of this.slots) {
      const tile = this.getTileInSlot(slot.index);
      if (!tile) {
        slot.errorTimer = 0.65;
        wrongCount++;
      } else if (tile.slotIndex === slot.index) {
        if (!slot.validated) newlyCorrect++;
        slot.validated = true;
        tile.locked = true;
      } else {
        slot.errorTimer = 0.75;
        tile.shakeTimer = 0.5;
        this.spawnCrumple(
          slot.rect.x + slot.rect.w / 2,
          slot.rect.y + slot.rect.h / 2
        );
        tile.placedSlot = null;
        wrongCount++;
      }
    }

    if (wrongCount === 0) {
      // Spotless citation published!
      this.streak++;
      this.shiftPublished++;
      const basePts = 150;
      const streakBonus = Math.min(4, this.streak - 1) * 30;
      const pts = basePts + streakBonus;
      const repGain = 65 + Math.min(3, this.streak - 1) * 15;
      this.score += pts;
      this.addReputation(repGain);
      this.timeRemaining = Math.min(this.timeMax, this.timeRemaining + 6);

      this.sounds.play('publish');
      const cx = this.sheetRect.x + this.sheetRect.w / 2;
      const cy = this.sheetRect.y + this.sheetRect.h * 0.36;
      this.stampEffect = { x: cx, y: cy, t: 0, duration: 0.95 };
      this.spawnInkBurst(cx, cy, '#1F8A5B', 22);
      this.spawnFloat(cx, cy - 34, `+${pts} pts  +6s`, '#1F8A5B', 22);
      if (this.streak >= 2) {
        this.spawnFloat(cx, cy - 62, `SPOTLESS STREAK ×${this.streak}!`, '#C8922E', 16);
      }
      this.setBanner('Citation Published! Crisp punctuation.', '#1F8A5B', 1.2);
      this.citationClearDelay = 0.95;
      this.saveProgress();
    } else {
      // Draft pile penalty!
      if (newlyCorrect > 0) {
        this.sounds.play('tick_ok', 1.0);
      }
      this.applyDraftPenalty(
        this.sheetRect.x + this.sheetRect.w / 2,
        this.sheetRect.y + this.sheetRect.h * 0.34,
        8,
        40,
        `${wrongCount} misplaced ${wrongCount === 1 ? 'tile' : 'tiles'} crumpled to Draft Pile!`
      );
    }
  }

  private evaluateMatchSelection(rowIdx: number): void {
    if (this.matchClearDelay > 0) return;
    const row = this.matchRows[rowIdx];
    const currentQ = this.matchOrder[this.matchIndex];
    if (!row || !currentQ || row.matched) return;

    const cx = row.rect.x + row.rect.w / 2;
    const cy = row.rect.y + row.rect.h / 2;

    if (row.entry.id === currentQ.id) {
      row.matched = true;
      this.streak++;
      this.shiftMatchesDone++;
      const pts = 120 + Math.min(4, this.streak - 1) * 25;
      this.score += pts;
      this.addReputation(50);
      this.timeRemaining = Math.min(this.timeMax, this.timeRemaining + 4);
      this.sounds.play('tick_ok', 1.0 + Math.min(0.25, this.matchIndex * 0.06));
      this.spawnInkBurst(cx, cy, '#1F8A5B', 16);
      this.spawnFloat(cx, cy - 16, `+${pts} pts  ✓ MATCHED`, '#1F8A5B', 19);
      this.matchClearDelay = 0.55;
      this.saveProgress();
    } else {
      row.errorTimer = 0.7;
      this.spawnCrumple(cx, cy);
      this.applyDraftPenalty(
        cx,
        cy,
        6,
        30,
        `Mismatch! Check the author's surname in ${currentQ.inTextTag}.`
      );
    }
  }

  private applyDraftPenalty(
    x: number,
    y: number,
    timeLoss: number,
    scoreLoss: number,
    message: string
  ): void {
    this.sounds.play('crumple');
    this.streak = 0;
    this.shiftErrors++;
    this.draftPile++;
    this.shakeTimer = 0.32;
    this.score = Math.max(0, this.score - scoreLoss);
    this.timeRemaining = Math.max(0, this.timeRemaining - timeLoss);

    this.spawnFloat(x, y - 16, `-${timeLoss}s  -${scoreLoss} pts`, '#C83E37', 19);
    this.setBanner(message, '#C83E37', 2.2);

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(25);
      } catch {
        // Ignore on unsupported platforms
      }
    }

    if (this.draftPile >= MAX_DRAFT_PILE) {
      this.triggerGameOver('Draft pile overflowed (5/5 errors)!');
    } else if (this.timeRemaining <= 0) {
      this.triggerGameOver('Shift deadline passed!');
    }
  }

  private addReputation(amount: number): void {
    const oldRank = getRankForReputation(this.reputation).title;
    this.reputation += amount;
    this.shiftRepGained += amount;
    const newRank = getRankForReputation(this.reputation).title;
    if (newRank !== oldRank) {
      this.milestoneUnlocked = newRank;
    }
  }

  private advanceCitationOrPhase(): void {
    this.citationIndex++;
    if (this.citationIndex < this.shiftEntries.length) {
      this.setupCitationBuilder(this.shiftEntries[this.citationIndex]);
    } else {
      this.startMatchPhase();
    }
  }

  private advanceMatchOrFinishShift(): void {
    this.matchIndex++;
    if (this.matchIndex < this.matchOrder.length) {
      this.layoutMatchPhase();
    } else {
      // Shift Complete!
      const timeBonus = Math.round(this.timeRemaining * 4);
      const spotlessBonus = this.shiftErrors === 0 ? 200 : 0;
      this.score += timeBonus + spotlessBonus;
      this.addReputation(100 + (this.shiftErrors === 0 ? 60 : 0));
      this.save.bestShift = Math.max(this.save.bestShift, this.shift);
      this.save.totalPublished += this.shiftPublished;
      this.saveProgress();
      this.sounds.play('shift_complete');
      this.screen = 'shift_complete';
    }
  }

  private triggerGameOver(reason: string): void {
    this.gameOverReason = reason;
    this.saveProgress();
    this.screen = 'gameover';
  }

  private saveProgress(): void {
    this.save.highScore = Math.max(this.save.highScore, this.score);
    this.save.reputation = this.reputation;
    this.save.preferredMode = this.mode;
    void persistPlayerSave(this.save);
  }

  private spawnFloat(x: number, y: number, text: string, color: string, size = 18): void {
    this.floatingTexts.push({
      x,
      y,
      vy: -44,
      text,
      color,
      life: 0,
      maxLife: 1.15,
      size,
    });
  }

  private spawnCrumple(startX: number, startY: number): void {
    this.crumples.push({
      startX,
      startY,
      targetX: this.draftPileAnchor.x,
      targetY: this.draftPileAnchor.y,
      t: 0,
      duration: 0.55,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() > 0.5 ? 1 : -1) * 9,
    });
  }

  private spawnInkBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 70 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        r: 2.5 + Math.random() * 3.5,
        color,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
      });
    }
  }

  // ==================== INPUT EVENTS ====================
  private bindEvents(): void {
    const getPos = (e: PointerEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') this.isCoarsePointer = true;
      this.sounds.unlockAndStartBgm();
      const pos = getPos(e);
      this.pointerX = pos.x;
      this.pointerY = pos.y;
      this.activePointerId = e.pointerId;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic events
      }
      this.onPointerDown(pos.x, pos.y);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const pos = getPos(e);
      this.pointerX = pos.x;
      this.pointerY = pos.y;
      this.onPointerMove(pos.x, pos.y);
    });

    const handleUp = (e: PointerEvent) => {
      if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
      const pos = getPos(e);
      this.pointerX = pos.x;
      this.pointerY = pos.y;
      this.activePointerId = null;
      this.onPointerUp(pos.x, pos.y);
    };

    this.canvas.addEventListener('pointerup', handleUp);
    this.canvas.addEventListener('pointercancel', handleUp);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.handlePrimaryActionKey();
      } else if (e.key === 'm' || e.key === 'M') {
        this.sounds.toggleMute();
      } else if (e.key === 'Escape') {
        if (this.selectedTileId) {
          this.selectedTileId = null;
        } else if (this.screen === 'playing') {
          this.screen = 'title';
        }
      } else if (this.screen === 'playing' && this.phase === 'match') {
        const num = Number(e.key);
        if (num >= 1 && num <= this.matchRows.length) {
          this.evaluateMatchSelection(num - 1);
        }
      }
    });
  }

  private onPointerDown(x: number, y: number): void {
    // 1. Check UI buttons first
    for (let i = this.buttons.length - 1; i >= 0; i--) {
      const btn = this.buttons[i];
      if (btn.enabled !== false && hitTest(btn.rect, x, y)) {
        this.handleButtonClick(btn.id);
        return;
      }
    }

    if (this.screen === 'title') {
      // Tapping outside mode pills on the title card can also start
      return;
    }

    if (this.screen !== 'playing') return;

    if (this.phase === 'build' && this.citationClearDelay <= 0) {
      // Check tiles top-down (reverse render order)
      for (let i = this.tiles.length - 1; i >= 0; i--) {
        const t = this.tiles[i];
        if (t.locked) continue;
        if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) {
          this.draggingTile = t;
          this.dragOffsetX = x - t.x;
          this.dragOffsetY = y - t.y;
          this.dragStartX = x;
          this.dragStartY = y;
          this.dragMoved = false;
          this.sounds.play('pickup');
          return;
        }
      }

      // If a tile is selected via tap, check if user tapped an empty/unlocked slot
      if (this.selectedTileId) {
        const sel = this.tiles.find((t) => t.id === this.selectedTileId && !t.locked);
        if (sel) {
          for (const slot of this.slots) {
            if (!slot.validated && hitTest(slot.rect, x, y)) {
              this.placeTileInSlot(sel, slot.index);
              this.selectedTileId = null;
              return;
            }
          }
        }
        this.selectedTileId = null;
      }
    } else if (this.phase === 'match' && this.matchClearDelay <= 0) {
      // Check if grabbing the draggable in-text tag pill
      if (hitTest(this.matchTagRect, x, y)) {
        this.draggingMatchTag = true;
        this.matchTagDragX = this.matchTagRect.x;
        this.matchTagDragY = this.matchTagRect.y;
        this.matchTagOffsetX = x - this.matchTagRect.x;
        this.matchTagOffsetY = y - this.matchTagRect.y;
        this.sounds.play('pickup');
        return;
      }

      // Or direct tap on any bibliography row
      for (let i = 0; i < this.matchRows.length; i++) {
        if (!this.matchRows[i].matched && hitTest(this.matchRows[i].rect, x, y)) {
          this.evaluateMatchSelection(i);
          return;
        }
      }
    }
  }

  private onPointerMove(x: number, y: number): void {
    if (this.draggingTile) {
      if (Math.hypot(x - this.dragStartX, y - this.dragStartY) > 6) {
        this.dragMoved = true;
      }
      this.draggingTile.x = x - this.dragOffsetX;
      this.draggingTile.y = y - this.dragOffsetY;

      const cx = this.draggingTile.x + this.draggingTile.w / 2;
      const cy = this.draggingTile.y + this.draggingTile.h / 2;
      this.hoveredSlotIndex = this.findNearestSlot(cx, cy);
      this.canvas.style.cursor = 'grabbing';
      return;
    }

    if (this.draggingMatchTag) {
      this.matchTagDragX = x - this.matchTagOffsetX;
      this.matchTagDragY = y - this.matchTagOffsetY;
      const cx = this.matchTagDragX + this.matchTagRect.w / 2;
      const cy = this.matchTagDragY + this.matchTagRect.h / 2;
      this.hoveredMatchIdx = null;
      for (let i = 0; i < this.matchRows.length; i++) {
        if (!this.matchRows[i].matched && hitTest(this.matchRows[i].rect, cx, cy)) {
          this.hoveredMatchIdx = i;
          break;
        }
      }
      this.canvas.style.cursor = 'grabbing';
      return;
    }

    // Hover cursor feedback
    let pointerHover = false;
    for (const b of this.buttons) {
      if (b.enabled !== false && hitTest(b.rect, x, y)) {
        pointerHover = true;
        break;
      }
    }
    if (!pointerHover && this.screen === 'playing') {
      if (this.phase === 'build') {
        for (const t of this.tiles) {
          if (!t.locked && x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) {
            pointerHover = true;
            break;
          }
        }
      } else if (this.phase === 'match') {
        if (hitTest(this.matchTagRect, x, y)) pointerHover = true;
        for (let i = 0; i < this.matchRows.length; i++) {
          if (!this.matchRows[i].matched && hitTest(this.matchRows[i].rect, x, y)) {
            this.hoveredMatchIdx = i;
            pointerHover = true;
            break;
          }
        }
      }
    }
    this.canvas.style.cursor = pointerHover ? 'pointer' : 'default';
  }

  private onPointerUp(x: number, y: number): void {
    if (this.draggingTile) {
      const tile = this.draggingTile;
      this.draggingTile = null;
      this.hoveredSlotIndex = null;

      if (!this.dragMoved) {
        // Treat as a crisp tap!
        if (tile.placedSlot !== null) {
          // Tap a placed unlocked tile to return it to tray
          tile.placedSlot = null;
          this.selectedTileId = null;
          this.sounds.play('pickup', 0.9);
        } else if (this.selectedTileId === tile.id) {
          // Second tap auto-places into first empty slot!
          const firstEmpty = this.slots.find(
            (s) => !s.validated && !this.getTileInSlot(s.index)
          );
          if (firstEmpty) {
            this.placeTileInSlot(tile, firstEmpty.index);
          }
          this.selectedTileId = null;
        } else {
          this.selectedTileId = tile.id;
        }
        return;
      }

      // Drop into nearest overlapping slot
      const cx = tile.x + tile.w / 2;
      const cy = tile.y + tile.h / 2;
      const targetIdx = this.findNearestSlot(cx, cy);
      if (targetIdx !== null && !this.slots[targetIdx].validated) {
        this.placeTileInSlot(tile, targetIdx);
        this.selectedTileId = null;
      } else {
        // Return to tray
        tile.placedSlot = null;
        this.sounds.play('pickup', 0.85);
      }
      return;
    }

    if (this.draggingMatchTag) {
      this.draggingMatchTag = false;
      const cx = this.matchTagDragX + this.matchTagRect.w / 2;
      const cy = this.matchTagDragY + this.matchTagRect.h / 2;
      this.hoveredMatchIdx = null;
      for (let i = 0; i < this.matchRows.length; i++) {
        if (!this.matchRows[i].matched && hitTest(this.matchRows[i].rect, cx, cy)) {
          this.evaluateMatchSelection(i);
          return;
        }
      }
      this.sounds.play('pickup', 0.85);
    }
  }

  private findNearestSlot(cx: number, cy: number): number | null {
    let bestIdx: number | null = null;
    let bestDist = Infinity;
    for (const slot of this.slots) {
      if (slot.validated) continue;
      const pad = 18;
      if (
        cx >= slot.rect.x - pad &&
        cx <= slot.rect.x + slot.rect.w + pad &&
        cy >= slot.rect.y - pad &&
        cy <= slot.rect.y + slot.rect.h + pad
      ) {
        const scx = slot.rect.x + slot.rect.w / 2;
        const scy = slot.rect.y + slot.rect.h / 2;
        const d = Math.hypot(cx - scx, cy - scy);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = slot.index;
        }
      }
    }
    return bestIdx;
  }

  private placeTileInSlot(tile: TileItem, slotIndex: number): void {
    const existing = this.getTileInSlot(slotIndex);
    if (existing && existing !== tile && !existing.locked) {
      // Swap existing tile to tile's old slot (or back to tray)
      existing.placedSlot = tile.placedSlot;
    }
    tile.placedSlot = slotIndex;
    this.sounds.play('snap');
  }

  private handleButtonClick(id: string): void {
    this.sounds.play('ui_click');
    if (id === 'mode_MLA') {
      this.mode = 'MLA';
      this.saveProgress();
    } else if (id === 'mode_APA') {
      this.mode = 'APA';
      this.saveProgress();
    } else if (id === 'mode_MIXED') {
      this.mode = 'MIXED';
      this.saveProgress();
    } else if (id === 'start_shift') {
      this.startShift(this.mode, 1);
    } else if (id === 'next_shift') {
      this.startShift(this.mode, this.shift + 1);
    } else if (id === 'retry_shift') {
      this.startShift(this.mode, 1);
    } else if (id === 'back_title') {
      this.screen = 'title';
    } else if (id === 'toggle_mute') {
      this.sounds.toggleMute();
    } else if (id === 'toggle_hints') {
      this.showHints = !this.showHints;
    } else if (id === 'clear_slots') {
      for (const t of this.tiles) {
        if (!t.locked) t.placedSlot = null;
      }
      this.selectedTileId = null;
    } else if (id === 'validate') {
      this.validateCurrentCitation();
    }
  }

  // ==================== RENDERING ====================
  public render(): void {
    const ctx = this.ctx;
    this.buttons = [];

    ctx.save();
    if (this.shakeTimer > 0) {
      const mag = (this.shakeTimer / 0.32) * 7;
      ctx.translate(
        (Math.random() - 0.5) * mag * 2,
        (Math.random() - 0.5) * mag * 2
      );
    }

    this.drawDeskBackground(ctx);

    if (this.screen === 'title') {
      this.drawTitleScreen(ctx);
    } else {
      this.drawHud(ctx);
      this.drawDeskDraftPile(ctx);
      if (this.screen === 'playing') {
        if (this.phase === 'build') {
          this.drawBuildPhase(ctx);
        } else {
          this.drawMatchPhase(ctx);
        }
      } else if (this.screen === 'shift_complete') {
        this.drawShiftCompleteOverlay(ctx);
      } else if (this.screen === 'gameover') {
        this.drawGameOverOverlay(ctx);
      }
    }

    this.drawEffects(ctx);
    ctx.restore();
  }

  private drawDeskBackground(ctx: CanvasRenderingContext2D): void {
    if (this.images.deskBg) {
      // Cover-fit desk background
      const img = this.images.deskBg;
      const scale = Math.max(this.width / img.width, this.height / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (this.width - dw) / 2, (this.height - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = '#3B2C22';
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // Subtle editorial desk props on outer wood borders when space permits
    if (this.width >= 980 && this.height >= 520) {
      if (this.images.coffeeCup) {
        const size = clamp(this.width * 0.085, 76, 108);
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.32)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 6;
        ctx.drawImage(this.images.coffeeCup, 16, 72, size, size);
        ctx.restore();
      }
      if (this.images.fountainPen) {
        const size = clamp(this.width * 0.09, 82, 114);
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.28)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 5;
        ctx.drawImage(this.images.fountainPen, 14, this.height - size - 22, size, size);
        ctx.restore();
      }
    }
  }

  private drawPaperCard(
    ctx: CanvasRenderingContext2D,
    r: Rect,
    radius = 12,
    elevation = 16
  ): void {
    ctx.save();
    ctx.shadowColor = 'rgba(18, 14, 10, 0.34)';
    ctx.shadowBlur = elevation;
    ctx.shadowOffsetY = Math.round(elevation * 0.35);
    this.roundRect(ctx, r.x, r.y, r.w, r.h, radius);
    ctx.fillStyle = '#FAF6EE';
    ctx.fill();
    ctx.restore();

    // Overlay seamless archival paper texture subtly
    if (this.paperPattern) {
      ctx.save();
      this.roundRect(ctx, r.x, r.y, r.w, r.h, radius);
      ctx.clip();
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = this.paperPattern;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.restore();
    }

    // Crisp editorial paper border
    ctx.save();
    this.roundRect(ctx, r.x, r.y, r.w, r.h, radius);
    ctx.strokeStyle = '#DDD3C2';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  private drawHud(ctx: CanvasRenderingContext2D): void {
    const compact = this.isCompact();
    const h = compact ? 42 : 54;
    const padX = compact ? 12 : 24;

    // Warm dark walnut-ink HUD strip
    ctx.save();
    ctx.fillStyle = 'rgba(26, 22, 19, 0.88)';
    ctx.fillRect(0, 0, this.width, h);
    ctx.fillStyle = 'rgba(200, 146, 46, 0.35)';
    ctx.fillRect(0, h - 1.5, this.width, 1.5);

    const midY = h / 2;
    const labelSz = compact ? 12 : 14;

    // Left: Shift + Style badge (offset right of top-left safe zone on phones)
    const leftX = compact ? 52 : padX;
    ctx.fillStyle = '#1F8A5B';
    this.roundRect(ctx, leftX, midY - 13, compact ? 104 : 124, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#FAF6EE';
    ctx.font = `700 ${compact ? 11 : 13}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `SHIFT ${this.shift} • ${this.style}`,
      leftX + (compact ? 52 : 62),
      midY + 0.5
    );

    // Center-Left: Fast-ticking Clock
    const clockX = leftX + (compact ? 116 : 142);
    const mins = Math.floor(this.timeRemaining / 60);
    const secs = Math.floor(this.timeRemaining % 60);
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    const isUrgent = this.timeRemaining <= 15;
    const isWarn = this.timeRemaining <= 30 && !isUrgent;
    const clockColor = isUrgent
      ? Math.sin(this.timeElapsed * 12) > 0
        ? '#FF6B63'
        : '#FAF6EE'
      : isWarn
      ? '#F2B950'
      : '#FAF6EE';

    ctx.textAlign = 'left';
    ctx.fillStyle = clockColor;
    ctx.font = `700 ${compact ? 15 : 19}px "Space Mono", monospace`;
    ctx.fillText(timeStr, clockX, midY + 1);

    // Center: Score & Streak
    const scoreX = Math.round(this.width * (compact ? 0.46 : 0.45));
    ctx.fillStyle = '#C9BFA9';
    ctx.font = `400 ${labelSz - 1}px "Space Mono", monospace`;
    ctx.fillText('SCORE', scoreX, midY + 1);
    ctx.fillStyle = '#FAF6EE';
    ctx.font = `700 ${compact ? 14 : 17}px "Space Mono", monospace`;
    ctx.fillText(String(this.score), scoreX + (compact ? 46 : 56), midY + 1);

    if (this.streak >= 2 && this.width >= 680) {
      ctx.fillStyle = '#F2B950';
      ctx.font = `700 ${compact ? 11 : 13}px "Space Mono", monospace`;
      ctx.fillText(`×${this.streak}`, scoreX + (compact ? 98 : 118), midY + 1);
    }

    // Center-Right: Draft Pile indicator
    const draftX = Math.round(this.width * (compact ? 0.67 : 0.66));
    const draftDanger = this.draftPile >= MAX_DRAFT_PILE - 1;
    ctx.fillStyle = draftDanger ? '#FF6B63' : '#C9BFA9';
    ctx.font = `700 ${compact ? 11 : 13}px "Space Mono", monospace`;
    ctx.fillText(`DRAFTS ${this.draftPile}/${MAX_DRAFT_PILE}`, draftX, midY + 1);

    // Right: Mute & Desk Menu buttons (44px+ comfortable tap targets)
    const btnH = compact ? 30 : 34;
    const btnY = Math.round((h - btnH) / 2);
    const menuBtn: Rect = { x: this.width - padX - 66, y: btnY, w: 66, h: btnH };
    const muteBtn: Rect = { x: menuBtn.x - 54, y: btnY, w: 46, h: btnH };

    this.drawPillButton(ctx, muteBtn, this.sounds.isMuted() ? 'MUTE' : 'SFX', '#3A332D', '#FAF6EE', compact ? 11 : 12);
    this.buttons.push({ id: 'toggle_mute', rect: muteBtn, label: 'Mute' });

    this.drawPillButton(ctx, menuBtn, 'DESK', '#3A332D', '#FAF6EE', compact ? 11 : 12);
    this.buttons.push({ id: 'back_title', rect: menuBtn, label: 'Desk' });

    ctx.restore();
  }

  private drawDeskDraftPile(ctx: CanvasRenderingContext2D): void {
    const compact = this.isCompact();
    if (compact || this.width < 1060) return;

    const ax = this.draftPileAnchor.x;
    const ay = this.draftPileAnchor.y;

    ctx.save();
    // Subtle desk tray for crumpled drafts
    ctx.fillStyle = 'rgba(20, 16, 13, 0.32)';
    this.roundRect(ctx, ax - 54, ay - 62, 108, 124, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 246, 238, 0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#E6DCC8';
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DRAFT PILE', ax, ay - 44);
    ctx.fillStyle = this.draftPile >= 4 ? '#FF6B63' : '#C9BFA9';
    ctx.fillText(`${this.draftPile} / ${MAX_DRAFT_PILE}`, ax, ay + 48);

    // Render crumpled paper balls piled up
    const offsets = [
      { dx: -16, dy: 8, rot: 0.2 },
      { dx: 16, dy: 12, rot: -0.5 },
      { dx: -4, dy: -8, rot: 1.1 },
      { dx: 18, dy: -12, rot: 2.0 },
      { dx: -18, dy: -14, rot: -1.3 },
    ];
    for (let i = 0; i < Math.min(this.draftPile, offsets.length); i++) {
      const o = offsets[i];
      if (this.images.crumpledPaper) {
        ctx.save();
        ctx.translate(ax + o.dx, ay + o.dy);
        ctx.rotate(o.rot);
        ctx.drawImage(this.images.crumpledPaper, -22, -22, 44, 44);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private drawTitleScreen(ctx: CanvasRenderingContext2D): void {
    const compact = this.isCompact();
    const cardW = Math.min(640, this.width - 32);
    const cardH = Math.min(compact ? 330 : 450, this.height - 28);
    const card: Rect = {
      x: Math.round((this.width - cardW) / 2),
      y: Math.round((this.height - cardH) / 2),
      w: cardW,
      h: cardH,
    };

    // Decorative angled manuscript sheet behind the main card
    ctx.save();
    ctx.translate(card.x + card.w / 2, card.y + card.h / 2);
    ctx.rotate(-0.025 + Math.sin(this.timeElapsed * 0.7) * 0.004);
    this.drawPaperCard(
      ctx,
      { x: -card.w / 2 - 6, y: -card.h / 2 + 6, w: card.w + 12, h: card.h },
      14,
      18
    );
    ctx.restore();

    this.drawPaperCard(ctx, card, 14, 24);

    // Emerald masthead rule
    ctx.save();
    ctx.fillStyle = '#1F8A5B';
    ctx.fillRect(card.x + 28, card.y + (compact ? 16 : 26), card.w - 56, 3);

    const cx = card.x + card.w / 2;
    let y = card.y + (compact ? 42 : 66);

    // Masthead kicker
    ctx.fillStyle = '#5F6962';
    ctx.font = `700 ${compact ? 11 : 13}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DIGITAL PUBLISHING DESK • MLA 9 & APA 7', cx, y);

    // Main title
    y += compact ? 34 : 48;
    ctx.fillStyle = '#1E242B';
    ctx.font = `700 ${compact ? 36 : 52}px "Spectral", Georgia, serif`;
    ctx.fillText('Cite & Sort', cx, y);

    // Concise subtitle
    y += compact ? 28 : 40;
    ctx.fillStyle = '#4B525A';
    ctx.font = `400 ${compact ? 14 : 17}px "Spectral", Georgia, serif`;
    ctx.fillText(
      this.isCoarsePointer
        ? 'Drag or tap metadata tiles into punctuation slots & match in-text tags.'
        : 'Drag metadata tiles into exact punctuation slots & match in-text tags.',
      cx,
      y
    );

    // Mode selector pills
    y += compact ? 32 : 48;
    const modes: Array<{ id: string; mode: GameMode; label: string }> = [
      { id: 'mode_MLA', mode: 'MLA', label: 'MLA 9' },
      { id: 'mode_APA', mode: 'APA', label: 'APA 7' },
      { id: 'mode_MIXED', mode: 'MIXED', label: 'Daily Shifts' },
    ];
    const pillW = compact ? 112 : 140;
    const pillH = compact ? 38 : 44;
    const pillGap = compact ? 10 : 14;
    const totalPillW = modes.length * pillW + (modes.length - 1) * pillGap;
    let px = cx - totalPillW / 2;

    for (const m of modes) {
      const selected = this.mode === m.mode;
      const r: Rect = { x: Math.round(px), y: Math.round(y), w: pillW, h: pillH };
      this.drawPillButton(
        ctx,
        r,
        m.label,
        selected ? '#1E242B' : '#EFE8DA',
        selected ? '#FAF6EE' : '#2C333B',
        compact ? 13 : 15,
        selected ? '#1E242B' : '#CFC3AE'
      );
      this.buttons.push({ id: m.id, rect: r, label: m.label });
      px += pillW + pillGap;
    }

    // Primary Start Shift CTA
    y += pillH + (compact ? 18 : 28);
    const startW = compact ? 210 : 246;
    const startH = compact ? 44 : 52;
    const startRect: Rect = {
      x: Math.round(cx - startW / 2),
      y: Math.round(y),
      w: startW,
      h: startH,
    };
    this.drawPillButton(ctx, startRect, 'START SHIFT', '#1F8A5B', '#FAF6EE', compact ? 16 : 19);
    this.buttons.push({ id: 'start_shift', rect: startRect, label: 'Start Shift' });

    // Footer: Editor Rank & High Score
    const rank = getRankForReputation(this.reputation);
    y += startH + (compact ? 22 : 34);
    ctx.fillStyle = '#625B50';
    ctx.font = `700 ${compact ? 11 : 13}px "Space Mono", monospace`;
    ctx.fillText(
      `RANK: ${rank.title.toUpperCase()}  •  BEST SCORE: ${this.save.highScore}`,
      cx,
      y
    );

    // Approved stamp accent in top-right corner of title card
    if (this.images.stampApproved && !compact) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.translate(card.x + card.w - 58, card.y + 62);
      ctx.rotate(0.18);
      ctx.drawImage(this.images.stampApproved, -28, -28, 56, 56);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawBuildPhase(ctx: CanvasRenderingContext2D): void {
    const compact = this.isCompact();
    const s = this.sheetRect;
    const entry = this.shiftEntries[this.citationIndex];
    if (!entry) return;

    this.drawPaperCard(ctx, s, 12, 20);

    const innerPad = compact ? 14 : 26;
    const headerH = compact ? 34 : 46;
    const footerH = compact ? 44 : 56;

    // Sheet header bar
    ctx.save();
    ctx.fillStyle = '#1E242B';
    ctx.font = `700 ${compact ? 13 : 16}px "Space Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const headerY = s.y + headerH / 2 + 2;
    ctx.fillText(
      `${this.style} ${this.style === 'MLA' ? '9' : '7'} • ${entry.sourceType.toUpperCase()}  (${this.citationIndex + 1}/${this.shiftEntries.length})`,
      s.x + innerPad,
      headerY
    );

    // Hints toggle pill on right of header
    const hintW = compact ? 92 : 108;
    const hintH = compact ? 26 : 30;
    const hintRect: Rect = {
      x: Math.round(s.x + s.w - innerPad - hintW),
      y: Math.round(headerY - hintH / 2),
      w: hintW,
      h: hintH,
    };
    this.drawPillButton(
      ctx,
      hintRect,
      this.showHints ? 'HINTS: ON' : 'HINTS: OFF',
      this.showHints ? '#E4F2EB' : '#EFE8DA',
      this.showHints ? '#176B46' : '#5F584D',
      compact ? 10 : 11,
      this.showHints ? '#8BC5A9' : '#CFC3AE'
    );
    this.buttons.push({ id: 'toggle_hints', rect: hintRect, label: 'Toggle Hints' });

    // Hairline divider under header
    ctx.fillStyle = '#E2D8C7';
    ctx.fillRect(s.x + innerPad, s.y + headerH, s.w - innerPad * 2, 1.5);

    // Citation Assembly Grid Slots + Exact Punctuation
    for (const slot of this.slots) {
      const r = slot.rect;
      const isHovered = this.hoveredSlotIndex === slot.index;
      const hasError = slot.errorTimer > 0;
      const isOccupied = this.getTileInSlot(slot.index) !== undefined;

      // Prefix punctuation
      if (slot.prefixPunct) {
        ctx.fillStyle = '#1E242B';
        ctx.font = `700 ${compact ? 20 : 25}px "Spectral", Georgia, serif`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(slot.prefixPunct, r.x - 4, r.y + r.h / 2 + 1);
      }

      // Slot drop box
      ctx.save();
      this.roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      if (slot.validated) {
        ctx.fillStyle = '#E8F6EE';
        ctx.strokeStyle = '#1F8A5B';
        ctx.lineWidth = 2;
      } else if (hasError) {
        ctx.fillStyle = '#FCEAE8';
        ctx.strokeStyle = '#C83E37';
        ctx.lineWidth = 2.2;
      } else if (isHovered) {
        ctx.fillStyle = '#EDF6F1';
        ctx.strokeStyle = '#1F8A5B';
        ctx.lineWidth = 2;
      } else {
        ctx.fillStyle = '#F3ECE0';
        ctx.strokeStyle = '#C2B6A2';
        ctx.lineWidth = 1.5;
        if (!isOccupied) ctx.setLineDash([5, 4]);
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Empty slot placeholder hint or slot number
      if (!isOccupied) {
        ctx.fillStyle = '#837A6B';
        ctx.font = `${slot.italic ? 'italic ' : ''}400 ${compact ? 12 : 14}px "Spectral", Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const hintText = this.showHints
          ? slot.italic
            ? `${slot.label} (italic)`
            : slot.label
          : `Slot ${slot.index + 1}`;
        ctx.fillText(hintText, r.x + r.w / 2, r.y + r.h / 2 + 1);
      }

      // Suffix punctuation
      if (slot.suffixPunct) {
        ctx.fillStyle = '#1E242B';
        ctx.font = `700 ${compact ? 20 : 25}px "Spectral", Georgia, serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(slot.suffixPunct, r.x + r.w + 4, r.y + r.h / 2 + 2);
      }
    }

    // Subtle tray divider label
    const trayDividerY =
      this.slots.reduce((maxY, sl) => Math.max(maxY, sl.rect.y + sl.rect.h), s.y + headerH) +
      (compact ? 11 : 19);
    ctx.fillStyle = '#E5DCCB';
    ctx.fillRect(s.x + innerPad, trayDividerY, s.w - innerPad * 2, 1);
    ctx.fillStyle = '#FAF6EE';
    ctx.fillRect(s.x + s.w / 2 - 96, trayDividerY - 8, 192, 16);
    ctx.fillStyle = '#7A7163';
    ctx.font = `700 ${compact ? 10 : 11}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SCRAMBLED METADATA TRAY', s.x + s.w / 2, trayDividerY);

    // Draw non-dragged tiles first, then dragged tile on top
    for (const tile of this.tiles) {
      if (tile !== this.draggingTile) {
        this.drawMetadataTile(ctx, tile, false, compact);
      }
    }

    // Draw green validation ticks on validated slots (above placed tiles!)
    for (const slot of this.slots) {
      if (slot.validated) {
        this.drawGreenTickBadge(
          ctx,
          slot.rect.x + slot.rect.w - 4,
          slot.rect.y + 4,
          slot.tickPop
        );
      }
    }

    // Footer bar: feedback banner + Clear + Validate & Publish CTA
    const footerY = s.y + s.h - footerH;
    ctx.fillStyle = '#E2D8C7';
    ctx.fillRect(s.x + innerPad, footerY, s.w - innerPad * 2, 1.5);

    const btnH = compact ? 34 : 40;
    const btnY = Math.round(footerY + (footerH - btnH) / 2);
    const valW = compact ? 156 : 198;
    const clrW = compact ? 74 : 88;
    const valRect: Rect = {
      x: Math.round(s.x + s.w - innerPad - valW),
      y: btnY,
      w: valW,
      h: btnH,
    };
    const clrRect: Rect = {
      x: valRect.x - clrW - 10,
      y: btnY,
      w: clrW,
      h: btnH,
    };

    const allFilled = this.areAllSlotsFilled();
    this.drawPillButton(
      ctx,
      clrRect,
      'CLEAR',
      '#EFE8DA',
      '#4D463C',
      compact ? 12 : 13,
      '#CFC3AE'
    );
    this.buttons.push({ id: 'clear_slots', rect: clrRect, label: 'Clear' });

    this.drawPillButton(
      ctx,
      valRect,
      allFilled ? 'PUBLISH ✓' : 'VALIDATE',
      allFilled ? '#1F8A5B' : '#7D8A82',
      '#FAF6EE',
      compact ? 13 : 15
    );
    this.buttons.push({ id: 'validate', rect: valRect, label: 'Validate' });

    // Left of footer: helpful contextual status or feedback banner
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const msgX = s.x + innerPad;
    const msgMaxW = clrRect.x - msgX - 12;
    if (this.feedbackBanner) {
      ctx.fillStyle = this.feedbackBanner.color;
      ctx.font = `700 ${compact ? 12 : 14}px "Spectral", Georgia, serif`;
      ctx.fillText(this.feedbackBanner.text, msgX, btnY + btnH / 2, msgMaxW);
    } else {
      ctx.fillStyle = '#6A6256';
      ctx.font = `400 ${compact ? 12 : 14}px "Spectral", Georgia, serif`;
      const prompt = this.selectedTileId
        ? 'Tap any open slot to place the selected tile.'
        : allFilled
        ? 'All slots filled! Click PUBLISH to verify punctuation.'
        : 'Drag or tap tiles into the citation slots above.';
      ctx.fillText(prompt, msgX, btnY + btnH / 2, msgMaxW);
    }

    // Dragged tile always renders last (on top)
    if (this.draggingTile) {
      this.drawMetadataTile(ctx, this.draggingTile, true, compact);
    }

    ctx.restore();
  }

  private drawMetadataTile(
    ctx: CanvasRenderingContext2D,
    tile: TileItem,
    isDragging: boolean,
    compact: boolean
  ): void {
    const isSelected = this.selectedTileId === tile.id;
    const shakeX = tile.shakeTimer > 0 ? Math.sin(tile.shakeTimer * 48) * 5 : 0;
    const x = tile.x + shakeX;
    const y = tile.y - (isDragging ? 4 : 0);

    ctx.save();
    if (isDragging) {
      ctx.shadowColor = 'rgba(20, 16, 12, 0.36)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 8;
    } else if (!tile.locked) {
      ctx.shadowColor = 'rgba(20, 16, 12, 0.16)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;
    }

    this.roundRect(ctx, x, y, tile.w, tile.h, 7);
    ctx.fillStyle = tile.locked
      ? '#EBF7F0'
      : isSelected
      ? '#FFF9E8'
      : '#FFFFFF';
    ctx.fill();
    ctx.restore();

    ctx.save();
    this.roundRect(ctx, x, y, tile.w, tile.h, 7);
    ctx.strokeStyle = tile.locked
      ? '#1F8A5B'
      : isDragging
      ? '#1F8A5B'
      : isSelected
      ? '#C8922E'
      : '#CFC4B2';
    ctx.lineWidth = isDragging || isSelected || tile.locked ? 2 : 1.3;
    ctx.stroke();

    // Tile text
    const fontSize = compact ? 13.5 : 16;
    ctx.fillStyle = tile.locked ? '#135739' : '#1E242B';
    ctx.font = tile.mono
      ? `400 ${Math.max(11, fontSize - 2.5)}px "Space Mono", monospace`
      : `${tile.italic ? 'italic ' : ''}400 ${fontSize}px "Spectral", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tile.text, x + tile.w / 2, y + tile.h / 2 + 1, tile.w - 14);
    ctx.restore();
  }

  private drawMatchPhase(ctx: CanvasRenderingContext2D): void {
    const compact = this.isCompact();
    const s = this.sheetRect;
    const currentQ = this.matchOrder[this.matchIndex];

    this.drawPaperCard(ctx, s, 12, 20);

    const innerPad = compact ? 14 : 28;
    const headerH = compact ? 30 : 42;
    const excerptH = compact ? 68 : 96;

    ctx.save();
    // Phase 2 header
    ctx.fillStyle = '#1F8A5B';
    ctx.font = `700 ${compact ? 12 : 15}px "Space Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `PHASE 2 • MATCH IN-TEXT CITATION (${Math.min(this.matchIndex + 1, this.matchOrder.length)}/${this.matchOrder.length})`,
      s.x + innerPad,
      s.y + headerH / 2 + 2
    );

    // Manuscript Excerpt Box
    const exRect: Rect = {
      x: s.x + innerPad,
      y: s.y + headerH + 6,
      w: s.w - innerPad * 2,
      h: excerptH,
    };
    this.roundRect(ctx, exRect.x, exRect.y, exRect.w, exRect.h, 8);
    ctx.fillStyle = '#F3ECE0';
    ctx.fill();
    ctx.strokeStyle = '#D6C9B4';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    if (currentQ) {
      // Excerpt sentence wrapped on left of excerpt box
      const textMaxW = this.matchTagRect.x - exRect.x - 22;
      ctx.fillStyle = '#2B3138';
      ctx.font = `400 ${compact ? 13 : 16}px "Spectral", Georgia, serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      this.drawWrappedText(
        ctx,
        `“${currentQ.excerpt}”`,
        exRect.x + 14,
        exRect.y + (compact ? 10 : 16),
        textMaxW,
        compact ? 18 : 23
      );

      ctx.fillStyle = '#6D6559';
      ctx.font = `700 ${compact ? 10 : 11}px "Space Mono", monospace`;
      ctx.fillText(
        'DRAG TAG OR TAP THE MATCHING ENTRY BELOW',
        exRect.x + 14,
        exRect.y + exRect.h - (compact ? 16 : 20)
      );
    }

    // Alphabetical Works Cited / References title
    const bibHeaderY = exRect.y + exRect.h + (compact ? 14 : 24);
    ctx.fillStyle = '#1E242B';
    ctx.font = `700 ${compact ? 15 : 19}px "Spectral", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      this.style === 'MLA' ? 'Works Cited (Alphabetical)' : 'References (Alphabetical)',
      s.x + s.w / 2,
      bibHeaderY
    );

    // Bibliography rows
    for (let i = 0; i < this.matchRows.length; i++) {
      const row = this.matchRows[i];
      const r = row.rect;
      const isHovered = this.hoveredMatchIdx === i && !row.matched;
      const shakeX = row.errorTimer > 0 ? Math.sin(row.errorTimer * 44) * 5 : 0;

      ctx.save();
      this.roundRect(ctx, r.x + shakeX, r.y, r.w, r.h, 8);
      if (row.matched) {
        ctx.fillStyle = '#E8F6EE';
        ctx.strokeStyle = '#1F8A5B';
        ctx.lineWidth = 2;
      } else if (row.errorTimer > 0) {
        ctx.fillStyle = '#FCEAE8';
        ctx.strokeStyle = '#C83E37';
        ctx.lineWidth = 2;
      } else if (isHovered) {
        ctx.fillStyle = '#F0F8F3';
        ctx.strokeStyle = '#1F8A5B';
        ctx.lineWidth = 2;
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#D7CCB9';
        ctx.lineWidth = 1.3;
      }
      ctx.fill();
      ctx.stroke();

      // Render rich mixed-style bibliography entry with hanging indent feel
      const segs = formatEntryPlainSegments(row.entry);
      this.drawRichCitationLine(
        ctx,
        segs,
        r.x + shakeX + 16,
        r.y + r.h / 2,
        r.w - (row.matched ? 56 : 28),
        compact ? 13 : 16
      );

      if (row.matched) {
        this.drawGreenTickBadge(ctx, r.x + r.w - 22, r.y + r.h / 2, row.tickPop);
      }
      ctx.restore();
    }

    // Render draggable In-Text Parenthetical Tag Pill (on top of everything)
    if (currentQ && this.matchClearDelay <= 0) {
      const tx = this.draggingMatchTag ? this.matchTagDragX : this.matchTagRect.x;
      const ty = this.draggingMatchTag ? this.matchTagDragY : this.matchTagRect.y;
      const tw = this.matchTagRect.w;
      const th = this.matchTagRect.h;

      ctx.save();
      ctx.shadowColor = 'rgba(20, 16, 12, 0.28)';
      ctx.shadowBlur = this.draggingMatchTag ? 16 : 6;
      ctx.shadowOffsetY = this.draggingMatchTag ? 8 : 3;
      this.roundRect(ctx, tx, ty, tw, th, 8);
      ctx.fillStyle = '#1E242B';
      ctx.fill();
      ctx.strokeStyle = '#C8922E';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#FAF6EE';
      ctx.font = `700 ${compact ? 14 : 16}px "Space Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(currentQ.inTextTag, tx + tw / 2, ty + th / 2 + 1);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawRichCitationLine(
    ctx: CanvasRenderingContext2D,
    segs: Array<{ text: string; italic?: boolean; mono?: boolean }>,
    x: number,
    centerY: number,
    maxW: number,
    fontSize: number
  ): void {
    // Measure total width; scale font slightly if needed to keep 1 crisp readable line
    const measureTotal = (fs: number) => {
      let total = 0;
      for (const seg of segs) {
        ctx.font = seg.mono
          ? `400 ${Math.max(10, fs - 2.5)}px "Space Mono", monospace`
          : `${seg.italic ? 'italic ' : ''}400 ${fs}px "Spectral", Georgia, serif`;
        total += ctx.measureText(seg.text).width;
      }
      return total;
    };

    let fs = fontSize;
    let totalW = measureTotal(fs);
    if (totalW > maxW) {
      fs = Math.max(11, Math.floor(fs * (maxW / totalW) * 0.98));
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let cx = x;
    for (const seg of segs) {
      ctx.font = seg.mono
        ? `400 ${Math.max(10, fs - 2.5)}px "Space Mono", monospace`
        : `${seg.italic ? 'italic ' : ''}400 ${fs}px "Spectral", Georgia, serif`;
      ctx.fillStyle = seg.mono ? '#3B586B' : '#1E242B';
      ctx.fillText(seg.text, cx, centerY + 1);
      cx += ctx.measureText(seg.text).width;
    }
  }

  private drawShiftCompleteOverlay(ctx: CanvasRenderingContext2D): void {
    const compact = this.isCompact();
    const cardW = Math.min(540, this.width - 36);
    const cardH = Math.min(compact ? 300 : 390, this.height - 64);
    const card: Rect = {
      x: Math.round((this.width - cardW) / 2),
      y: Math.round((this.height - cardH) / 2) + 12,
      w: cardW,
      h: cardH,
    };

    this.drawPaperCard(ctx, card, 14, 24);
    const cx = card.x + card.w / 2;
    let y = card.y + (compact ? 30 : 44);

    ctx.save();
    ctx.fillStyle = '#1F8A5B';
    ctx.font = `700 ${compact ? 12 : 14}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`SHIFT ${this.shift} PUBLISHED • ${this.style}`, cx, y);

    y += compact ? 30 : 40;
    ctx.fillStyle = '#1E242B';
    ctx.font = `700 ${compact ? 28 : 38}px "Spectral", Georgia, serif`;
    ctx.fillText('Edition Approved!', cx, y);

    if (this.milestoneUnlocked) {
      y += compact ? 26 : 34;
      ctx.fillStyle = '#C8922E';
      ctx.font = `700 ${compact ? 12 : 14}px "Space Mono", monospace`;
      ctx.fillText(`★ PROMOTED TO ${this.milestoneUnlocked.toUpperCase()}!`, cx, y);
    }

    // Stats grid
    y += compact ? 30 : 44;
    ctx.fillStyle = '#3A4149';
    ctx.font = `400 ${compact ? 14 : 17}px "Spectral", Georgia, serif`;
    ctx.fillText(
      `Citations: ${this.shiftPublished}   •   In-Text Matches: ${this.shiftMatchesDone}   •   Drafts: ${this.shiftErrors}`,
      cx,
      y
    );

    y += compact ? 24 : 32;
    ctx.fillStyle = '#1E242B';
    ctx.font = `700 ${compact ? 15 : 18}px "Space Mono", monospace`;
    ctx.fillText(`TOTAL SCORE: ${this.score}   •   REP +${this.shiftRepGained}`, cx, y);

    // Reputation progress bar
    const rank = getRankForReputation(this.reputation);
    const nextRank = getNextRank(this.reputation);
    y += compact ? 26 : 36;
    const barW = card.w - 84;
    const barH = 12;
    this.roundRect(ctx, cx - barW / 2, y, barW, barH, 6);
    ctx.fillStyle = '#E5DCCB';
    ctx.fill();
    const frac = nextRank
      ? clamp(
          (this.reputation - rank.minReputation) /
            Math.max(1, nextRank.minReputation - rank.minReputation),
          0,
          1
        )
      : 1;
    this.roundRect(ctx, cx - barW / 2, y, Math.max(12, barW * frac), barH, 6);
    ctx.fillStyle = '#1F8A5B';
    ctx.fill();

    y += 24;
    ctx.fillStyle = '#6A6256';
    ctx.font = `700 ${compact ? 11 : 12}px "Space Mono", monospace`;
    ctx.fillText(
      nextRank
        ? `${rank.title} → ${nextRank.title} (${this.reputation}/${nextRank.minReputation} REP)`
        : `${rank.title} (MAX RANK)`,
      cx,
      y
    );

    // Next Shift CTA
    const btnW = compact ? 186 : 220;
    const btnH = compact ? 42 : 48;
    const nextRect: Rect = {
      x: Math.round(cx - btnW / 2),
      y: Math.round(card.y + card.h - btnH - (compact ? 18 : 26)),
      w: btnW,
      h: btnH,
    };
    this.drawPillButton(ctx, nextRect, `NEXT SHIFT (${this.shift + 1})`, '#1F8A5B', '#FAF6EE', compact ? 14 : 16);
    this.buttons.push({ id: 'next_shift', rect: nextRect, label: 'Next Shift' });

    ctx.restore();
  }

  private drawGameOverOverlay(ctx: CanvasRenderingContext2D): void {
    const compact = this.isCompact();
    const cardW = Math.min(500, this.width - 36);
    const cardH = Math.min(compact ? 265 : 340, this.height - 64);
    const card: Rect = {
      x: Math.round((this.width - cardW) / 2),
      y: Math.round((this.height - cardH) / 2) + 12,
      w: cardW,
      h: cardH,
    };

    this.drawPaperCard(ctx, card, 14, 24);
    const cx = card.x + card.w / 2;
    let y = card.y + (compact ? 32 : 48);

    ctx.save();
    ctx.fillStyle = '#C83E37';
    ctx.font = `700 ${compact ? 12 : 14}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PRESS DEADLINE MISSED', cx, y);

    y += compact ? 32 : 44;
    ctx.fillStyle = '#1E242B';
    ctx.font = `700 ${compact ? 28 : 38}px "Spectral", Georgia, serif`;
    ctx.fillText('Shift Over', cx, y);

    y += compact ? 26 : 36;
    ctx.fillStyle = '#574E45';
    ctx.font = `400 ${compact ? 14 : 17}px "Spectral", Georgia, serif`;
    ctx.fillText(this.gameOverReason, cx, y);

    y += compact ? 28 : 40;
    ctx.fillStyle = '#1E242B';
    ctx.font = `700 ${compact ? 15 : 18}px "Space Mono", monospace`;
    ctx.fillText(`FINAL SCORE: ${this.score}  •  BEST: ${this.save.highScore}`, cx, y);

    const btnH = compact ? 42 : 48;
    const btnY = Math.round(card.y + card.h - btnH - (compact ? 18 : 26));
    const retryRect: Rect = { x: Math.round(cx - 178), y: btnY, w: 170, h: btnH };
    const menuRect: Rect = { x: Math.round(cx + 8), y: btnY, w: 170, h: btnH };

    this.drawPillButton(ctx, retryRect, 'RETRY SHIFT', '#1F8A5B', '#FAF6EE', compact ? 14 : 15);
    this.buttons.push({ id: 'retry_shift', rect: retryRect, label: 'Retry Shift' });

    this.drawPillButton(ctx, menuRect, 'TITLE DESK', '#EFE8DA', '#2C333B', compact ? 14 : 15, '#CFC3AE');
    this.buttons.push({ id: 'back_title', rect: menuRect, label: 'Title Desk' });

    ctx.restore();
  }

  private drawEffects(ctx: CanvasRenderingContext2D): void {
    // Crumpled paper balls flying to Draft Pile
    for (const c of this.crumples) {
      const u = clamp(c.t / c.duration, 0, 1);
      const x = c.startX + (c.targetX - c.startX) * u;
      const arc = Math.sin(u * Math.PI) * 110;
      const y = c.startY + (c.targetY - c.startY) * u - arc;
      const size = 44 * (1 - u * 0.25);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(c.rot);
      if (this.images.crumpledPaper) {
        ctx.drawImage(this.images.crumpledPaper, -size / 2, -size / 2, size, size);
      } else {
        ctx.fillStyle = '#EFE8DA';
        ctx.beginPath();
        ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Approved stamp slam
    if (this.stampEffect && this.images.stampApproved) {
      const u = clamp(this.stampEffect.t / this.stampEffect.duration, 0, 1);
      const scale = u < 0.2 ? 1.7 - (u / 0.2) * 0.7 : 1.0;
      const alpha = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 0.92;
      const size = 112 * scale;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.translate(this.stampEffect.x, this.stampEffect.y);
      ctx.rotate(-0.14);
      ctx.drawImage(this.images.stampApproved, -size / 2, -size / 2, size, size);
      ctx.restore();
    }

    // Ink burst particles
    for (const p of this.particles) {
      const alpha = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating score / penalty popups
    for (const f of this.floatingTexts) {
      const alpha = 1 - f.life / f.maxLife;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.font = `700 ${f.size}px "Space Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(250, 246, 238, 0.92)';
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  private drawGreenTickBadge(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    pop: number
  ): void {
    const scale = pop < 0.7 ? (pop / 0.7) * 1.15 : 1.15 - ((pop - 0.7) / 0.3) * 0.15;
    const r = 11 * Math.max(0.1, scale);
    ctx.save();
    ctx.fillStyle = '#1F8A5B';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FAF6EE';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.42, cy + r * 0.04);
    ctx.lineTo(cx - r * 0.1, cy + r * 0.38);
    ctx.lineTo(cx + r * 0.46, cy - r * 0.32);
    ctx.stroke();
    ctx.restore();
  }

  private drawPillButton(
    ctx: CanvasRenderingContext2D,
    r: Rect,
    label: string,
    bg: string,
    fg: string,
    fontSize: number,
    border?: string
  ): void {
    ctx.save();
    this.roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fillStyle = bg;
    ctx.fill();
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.fillStyle = fg;
    ctx.font = `700 ${fontSize}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1);
    ctx.restore();
  }

  private drawWrappedText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxW: number,
    lineH: number
  ): void {
    const words = text.split(' ');
    let line = '';
    let curY = y;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, curY);
        line = w;
        curY += lineH;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, curY);
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
}
