import {
  CaseNode,
  CausalRole,
  CaseResult,
  HistoricalCase,
  NodeCategory,
  PlayerLink,
  ReplayState,
} from './types';

export interface NodeRect {
  node: CaseNode;
  cx: number;
  cy: number;
  w: number;
  h: number;
  r: number;
}

export interface LinkGeometry {
  link: PlayerLink;
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  x2: number;
  y2: number;
  midX: number;
  midY: number;
  badgeW: number;
  badgeH: number;
}

export interface BoardRenderContext {
  currentCase: HistoricalCase;
  links: PlayerLink[];
  hoveredNodeId: string | null;
  selectedNodeId: string | null;
  highlightedNodeId: string | null;
  hoveredLinkId: string | null;
  activePopoverLinkId: string | null;
  dragFromId: string | null;
  dragPointer: { x: number; y: number } | null;
  dragSnapTargetId: string | null;
  locked: boolean;
  result: CaseResult | null;
  replay: ReplayState;
  time: number;
}

export const ROLE_COLORS: Record<CausalRole, { main: string; light: string; label: string; short: string }> = {
  catalyst: { main: '#b6862c', light: '#fbf3df', label: 'CATALYST', short: 'CATALYST' },
  accelerant: { main: '#246b73', light: '#e2f1f2', label: 'ACCELERANT', short: 'ACCELERANT' },
  consequence: { main: '#b84a39', light: '#fae9e6', label: 'CONSEQUENCE', short: 'CONSEQUENCE' },
};

export const CATEGORY_COLORS: Record<NodeCategory, { accent: string; pill: string; label: string }> = {
  person: { accent: '#b84a39', pill: '#fae9e6', label: 'PERSON' },
  idea: { accent: '#465b7d', pill: '#e8eef6', label: 'IDEA' },
  event: { accent: '#246b73', pill: '#e2f1f2', label: 'EVENT' },
};

export interface BoardAssets {
  parchment: HTMLImageElement | null;
  emblems: Record<NodeCategory, HTMLImageElement | null>;
}

export class BoardRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private assets: BoardAssets;
  private parchmentPattern: CanvasPattern | null = null;
  private width = 800;
  private height = 600;
  private dpr = 1;

  public nodeRects: NodeRect[] = [];
  public linkGeoms: LinkGeometry[] = [];

  constructor(canvas: HTMLCanvasElement, assets: BoardAssets) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;
    this.assets = assets;
  }

  public refreshAssets(assets: BoardAssets): void {
    this.assets = assets;
    this.parchmentPattern = null;
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(200, Math.floor(width));
    this.height = Math.max(180, Math.floor(height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.parchmentPattern = null;
  }

  public getSize(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }

  public computeNodeRects(nodes: CaseNode[]): NodeRect[] {
    const compact = this.width < 600 || this.height < 380;
    const padX = compact ? 58 : 78;
    const padTop = compact ? 58 : 78;
    const padBot = compact ? 48 : 66;
    const usableW = Math.max(120, this.width - padX * 2);
    const usableH = Math.max(100, this.height - padTop - padBot);

    const cardW = compact ? 120 : Math.min(156, Math.max(130, this.width * 0.175));
    const cardH = compact ? 64 : 78;

    return nodes.map((node) => {
      const cx = padX + node.nx * usableW;
      const cy = padTop + node.ny * usableH;
      return {
        node,
        cx,
        cy,
        w: cardW,
        h: cardH,
        r: Math.max(cardW, cardH) * 0.52,
      };
    });
  }

  public hitTestNode(x: number, y: number): CaseNode | null {
    for (let i = this.nodeRects.length - 1; i >= 0; i--) {
      const nr = this.nodeRects[i];
      if (
        x >= nr.cx - nr.w * 0.5 - 6 &&
        x <= nr.cx + nr.w * 0.5 + 6 &&
        y >= nr.cy - nr.h * 0.5 - 6 &&
        y <= nr.cy + nr.h * 0.5 + 6
      ) {
        return nr.node;
      }
    }
    return null;
  }

  public hitTestLink(x: number, y: number): PlayerLink | null {
    for (let i = this.linkGeoms.length - 1; i >= 0; i--) {
      const lg = this.linkGeoms[i];
      if (
        x >= lg.midX - lg.badgeW * 0.5 - 6 &&
        x <= lg.midX + lg.badgeW * 0.5 + 6 &&
        y >= lg.midY - lg.badgeH * 0.5 - 6 &&
        y <= lg.midY + lg.badgeH * 0.5 + 6
      ) {
        return lg.link;
      }
      // Also test distance to curve
      const d = this.distToQuadBezier(x, y, lg.x1, lg.y1, lg.cx, lg.cy, lg.x2, lg.y2);
      if (d < 13) return lg.link;
    }
    return null;
  }

  private distToQuadBezier(
    px: number,
    py: number,
    x1: number,
    y1: number,
    cx: number,
    cy: number,
    x2: number,
    y2: number
  ): number {
    let minD = Infinity;
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const inv = 1 - t;
      const bx = inv * inv * x1 + 2 * inv * t * cx + t * t * x2;
      const by = inv * inv * y1 + 2 * inv * t * cy + t * t * y2;
      const d = Math.hypot(px - bx, py - by);
      if (d < minD) minD = d;
    }
    return minD;
  }

  public render(rc: BoardRenderContext): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    this.drawParchmentBackground(rc.currentCase.eraLabel);

    this.nodeRects = this.computeNodeRects(rc.currentCase.nodes);
    const rectMap = new Map<string, NodeRect>();
    for (const nr of this.nodeRects) {
      rectMap.set(nr.node.id, nr);
    }

    // Build link geometries (offset opposing directions so bidirectional arrows never collide)
    this.linkGeoms = [];
    for (const link of rc.links) {
      const fromR = rectMap.get(link.from);
      const toR = rectMap.get(link.to);
      if (!fromR || !toR) continue;
      const hasReverse = rc.links.some((l) => l.from === link.to && l.to === link.from);
      const geom = this.computeLinkGeometry(link, fromR, toR, hasReverse ? 42 : 24);
      this.linkGeoms.push(geom);
    }

    // Determine active replay highlight
    const activeReplayStep =
      rc.replay.active && rc.replay.currentIndex < rc.replay.steps.length
        ? rc.replay.steps[rc.replay.currentIndex]
        : null;

    // 1. If locked & scored (and not actively replaying), draw subtle ghost curves for missed canonical links
    if (rc.locked && rc.result && !rc.replay.active) {
      for (const missed of rc.result.missedLinks) {
        const fromR = rectMap.get(missed.from);
        const toR = rectMap.get(missed.to);
        if (!fromR || !toR) continue;
        const g = this.computeLinkGeometry(
          { id: missed.id, from: missed.from, to: missed.to, role: missed.role },
          fromR,
          toR,
          28
        );
        this.drawMissedGhostLink(g, missed.role);
      }
    }

    // 2. Draw player links
    for (const geom of this.linkGeoms) {
      const evalEntry = rc.result?.evaluations.find((e) => e.link.id === geom.link.id);
      const isHovered = rc.hoveredLinkId === geom.link.id || rc.activePopoverLinkId === geom.link.id;
      const isReplayMatch =
        activeReplayStep !== null &&
        activeReplayStep.fromId === geom.link.from &&
        activeReplayStep.toId === geom.link.to;
      const isReplayPast =
        rc.replay.active &&
        rc.replay.steps
          .slice(0, rc.replay.currentIndex)
          .some((s) => s.fromId === geom.link.from && s.toId === geom.link.to);

      let alpha = 1;
      if (rc.replay.active) {
        alpha = isReplayMatch ? 1 : isReplayPast ? 0.65 : 0.16;
      }

      this.drawLink(geom, {
        alpha,
        isHovered,
        evalStatus: evalEntry?.status ?? null,
        replayProgress: isReplayMatch
          ? Math.min(1, rc.replay.stepElapsed / Math.max(0.4, rc.replay.stepDuration * 0.72))
          : null,
        time: rc.time,
      });
    }

    // 3. Draw active drag rubber-band arrow
    if (rc.dragFromId && rc.dragPointer && !rc.locked) {
      const fromR = rectMap.get(rc.dragFromId);
      if (fromR) {
        const targetR = rc.dragSnapTargetId ? rectMap.get(rc.dragSnapTargetId) : null;
        const tx = targetR ? targetR.cx : rc.dragPointer.x;
        const ty = targetR ? targetR.cy : rc.dragPointer.y;
        this.drawDragPreview(fromR, tx, ty, Boolean(targetR), rc.time);
      }
    }

    // 4. Draw layered influence nodes
    for (const nr of this.nodeRects) {
      const isHovered = rc.hoveredNodeId === nr.node.id;
      const isSelected = rc.selectedNodeId === nr.node.id || rc.dragFromId === nr.node.id;
      const isHighlighted = rc.highlightedNodeId === nr.node.id;
      const isSnapTarget = rc.dragSnapTargetId === nr.node.id;

      let replayState: 'none' | 'source' | 'target' | 'dim' | 'visited' = 'none';
      if (rc.replay.active && activeReplayStep) {
        if (activeReplayStep.fromId === nr.node.id) {
          replayState = 'source';
        } else if (activeReplayStep.toId === nr.node.id) {
          replayState = 'target';
        } else if (
          rc.replay.steps
            .slice(0, rc.replay.currentIndex)
            .some((s) => s.fromId === nr.node.id || s.toId === nr.node.id)
        ) {
          replayState = 'visited';
        } else {
          replayState = 'dim';
        }
      }

      this.drawNode(nr, {
        isHovered,
        isSelected,
        isHighlighted,
        isSnapTarget,
        replayState,
        time: rc.time,
      });
    }

    ctx.restore();
  }

  private drawParchmentBackground(eraLabel: string): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#f4ede0';
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.assets.parchment && this.assets.parchment.complete && this.assets.parchment.naturalWidth > 0) {
      if (!this.parchmentPattern) {
        this.parchmentPattern = ctx.createPattern(this.assets.parchment, 'repeat');
      }
      if (this.parchmentPattern) {
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = this.parchmentPattern;
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.restore();
      }
    }

    // Subtle archival drafting grid
    const gridSize = 40;
    ctx.save();
    ctx.strokeStyle = 'rgba(130, 114, 88, 0.13)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = gridSize; x < this.width; x += gridSize) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, this.height);
    }
    for (let y = gridSize; y < this.height; y += gridSize) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(this.width, y + 0.5);
    }
    ctx.stroke();

    // Subtle chronological flow chevrons in background (Left -> Right)
    ctx.strokeStyle = 'rgba(130, 114, 88, 0.16)';
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(this.width * 0.33, 46);
    ctx.lineTo(this.width * 0.33, this.height - 24);
    ctx.moveTo(this.width * 0.65, 46);
    ctx.lineTo(this.width * 0.65, this.height - 24);
    ctx.stroke();
    ctx.setLineDash([]);

    // Era watermark & column labels
    ctx.fillStyle = 'rgba(76, 88, 100, 0.42)';
    ctx.font = '700 10.5px SpaceMono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ORIGINS & ACTORS', this.width * 0.17, this.height - 14);
    ctx.fillText('MECHANISMS & NETWORKS', this.width * 0.48, this.height - 14);
    ctx.fillText('OUTCOMES & RIPPLES', this.width * 0.80, this.height - 14);

    // Subtle top-right archival catalog stamp
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(76, 88, 100, 0.48)';
    ctx.font = '700 11px SpaceMono, monospace';
    ctx.fillText(`ERA // ${eraLabel}`, this.width - 16, 26);

    // Archival corner registration marks
    const m = 10;
    const len = 14;
    ctx.strokeStyle = 'rgba(28, 36, 43, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    // Top-right
    ctx.moveTo(this.width - m - len, m);
    ctx.lineTo(this.width - m, m);
    ctx.lineTo(this.width - m, m + len);
    // Bottom-left
    ctx.moveTo(m, this.height - m - len);
    ctx.lineTo(m, this.height - m);
    ctx.lineTo(m + len, this.height - m);
    // Bottom-right
    ctx.moveTo(this.width - m - len, this.height - m);
    ctx.lineTo(this.width - m, this.height - m);
    ctx.lineTo(this.width - m, this.height - m - len);
    ctx.stroke();

    // Soft warm edge vignette
    const grad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.5,
      Math.min(this.width, this.height) * 0.35,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.72
    );
    grad.addColorStop(0, 'rgba(244, 237, 224, 0)');
    grad.addColorStop(1, 'rgba(155, 134, 100, 0.16)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.restore();
  }

  private boxEdgePoint(rect: NodeRect, dirX: number, dirY: number, extraPad: number): { x: number; y: number } {
    const hw = rect.w * 0.5 + extraPad;
    const hh = rect.h * 0.5 + extraPad;
    const tx = Math.abs(dirX) > 1e-4 ? hw / Math.abs(dirX) : Infinity;
    const ty = Math.abs(dirY) > 1e-4 ? hh / Math.abs(dirY) : Infinity;
    const t = Math.min(tx, ty);
    return {
      x: rect.cx + dirX * t,
      y: rect.cy + dirY * t,
    };
  }

  private computeLinkGeometry(
    link: PlayerLink,
    fromR: NodeRect,
    toR: NodeRect,
    curveOffset: number
  ): LinkGeometry {
    const dx = toR.cx - fromR.cx;
    const dy = toR.cy - fromR.cy;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / dist;
    const uy = dy / dist;

    // Perpendicular normal for gentle archival arc
    const nx = -uy;
    const ny = ux;

    const p1 = this.boxEdgePoint(fromR, ux, uy, 4);
    const p2 = this.boxEdgePoint(toR, -ux, -uy, 6);

    const x1 = p1.x;
    const y1 = p1.y;
    const x2 = p2.x;
    const y2 = p2.y;

    const cx = (x1 + x2) * 0.5 + nx * curveOffset;
    const cy = (y1 + y2) * 0.5 + ny * curveOffset;

    // Quadratic bezier midpoint at t=0.5
    const midX = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
    const midY = 0.25 * y1 + 0.5 * cy + 0.25 * y2;

    return {
      link,
      x1,
      y1,
      cx,
      cy,
      x2,
      y2,
      midX,
      midY,
      badgeW: 88,
      badgeH: 21,
    };
  }

  private drawMissedGhostLink(geom: LinkGeometry, role: CausalRole): void {
    const ctx = this.ctx;
    const color = ROLE_COLORS[role].main;
    ctx.save();
    ctx.globalAlpha = 0.34;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(geom.x1, geom.y1);
    ctx.quadraticCurveTo(geom.cx, geom.cy, geom.x2, geom.y2);
    ctx.stroke();
    ctx.setLineDash([]);

    const angle = Math.atan2(geom.y2 - geom.cy, geom.x2 - geom.cx);
    this.drawArrowHead(geom.x2, geom.y2, angle, 9, color);
    ctx.restore();
  }

  private drawLink(
    geom: LinkGeometry,
    opts: {
      alpha: number;
      isHovered: boolean;
      evalStatus: 'exact' | 'partial' | 'wrong' | null;
      replayProgress: number | null;
      time: number;
    }
  ): void {
    const ctx = this.ctx;
    const roleCfg = ROLE_COLORS[geom.link.role];
    const strokeColor =
      opts.evalStatus === 'wrong'
        ? '#9b3a2e'
        : opts.evalStatus === 'exact'
          ? '#246b46'
          : roleCfg.main;

    ctx.save();
    ctx.globalAlpha = opts.alpha;

    // Soft halo when hovered or replaying
    if (opts.isHovered || opts.replayProgress !== null) {
      ctx.strokeStyle = roleCfg.main;
      ctx.globalAlpha = opts.alpha * 0.28;
      ctx.lineWidth = opts.replayProgress !== null ? 11 : 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(geom.x1, geom.y1);
      ctx.quadraticCurveTo(geom.cx, geom.cy, geom.x2, geom.y2);
      ctx.stroke();
      ctx.globalAlpha = opts.alpha;
    }

    // Main curved ink line
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = opts.isHovered || opts.replayProgress !== null ? 3.5 : 2.6;
    ctx.lineCap = 'round';
    if (geom.link.role === 'consequence') {
      ctx.setLineDash([8, 4]);
    } else {
      ctx.setLineDash([]);
    }
    ctx.beginPath();
    ctx.moveTo(geom.x1, geom.y1);
    ctx.quadraticCurveTo(geom.cx, geom.cy, geom.x2, geom.y2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrowhead
    const angle = Math.atan2(geom.y2 - geom.cy, geom.x2 - geom.cx);
    this.drawArrowHead(geom.x2, geom.y2, angle, opts.isHovered ? 12 : 10, strokeColor);

    // Animated traveling spark during Timeline Replay
    if (opts.replayProgress !== null) {
      const t = opts.replayProgress;
      const inv = 1 - t;
      const sx = inv * inv * geom.x1 + 2 * inv * t * geom.cx + t * t * geom.x2;
      const sy = inv * inv * geom.y1 + 2 * inv * t * geom.cy + t * t * geom.y2;

      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = roleCfg.main;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(sx, sy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = roleCfg.main;
      ctx.stroke();
      ctx.restore();
    }

    // Midpoint Role Badge
    const bw = geom.badgeW;
    const bh = geom.badgeH;
    const bx = geom.midX - bw * 0.5;
    const by = geom.midY - bh * 0.5;

    ctx.fillStyle = opts.isHovered ? strokeColor : '#faf5ea';
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.8;
    this.roundRect(ctx, bx, by, bw, bh, 11);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = opts.isHovered ? '#ffffff' : strokeColor;
    ctx.font = '700 9.5px SpaceMono, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const prefix =
      opts.evalStatus === 'exact'
        ? '✓ '
        : opts.evalStatus === 'partial'
          ? '~ '
          : opts.evalStatus === 'wrong'
            ? '× '
            : '';
    ctx.fillText(prefix + roleCfg.short, geom.midX, geom.midY + 0.5);

    ctx.restore();
  }

  private drawDragPreview(
    fromR: NodeRect,
    tx: number,
    ty: number,
    snapped: boolean,
    time: number
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = snapped ? '#246b73' : '#b6862c';
    ctx.lineWidth = snapped ? 3.2 : 2.5;
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -time * 40;

    const mx = (fromR.cx + tx) * 0.5;
    const my = (fromR.cy + ty) * 0.5 - 20;

    ctx.beginPath();
    ctx.moveTo(fromR.cx, fromR.cy);
    ctx.quadraticCurveTo(mx, my, tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);

    const angle = Math.atan2(ty - my, tx - mx);
    this.drawArrowHead(tx, ty, angle, 11, snapped ? '#246b73' : '#b6862c');
    ctx.restore();
  }

  private drawNode(
    nr: NodeRect,
    opts: {
      isHovered: boolean;
      isSelected: boolean;
      isHighlighted: boolean;
      isSnapTarget: boolean;
      replayState: 'none' | 'source' | 'target' | 'dim' | 'visited';
      time: number;
    }
  ): void {
    const ctx = this.ctx;
    const cat = CATEGORY_COLORS[nr.node.category];
    const x = nr.cx - nr.w * 0.5;
    const y = nr.cy - nr.h * 0.5;

    ctx.save();
    if (opts.replayState === 'dim') {
      ctx.globalAlpha = 0.3;
    }

    // Expanding pulse ring when highlighted, snap target, or replay active
    if (opts.isSnapTarget || opts.isHighlighted || opts.replayState === 'source' || opts.replayState === 'target') {
      const pulse = 0.5 + 0.5 * Math.sin(opts.time * 6);
      const ringColor =
        opts.replayState === 'source'
          ? '#b6862c'
          : opts.replayState === 'target'
            ? '#246b73'
            : opts.isSnapTarget
              ? '#246b73'
              : '#b6862c';
      ctx.save();
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.4 + 0.45 * pulse;
      this.roundRect(ctx, x - 5 - pulse * 3, y - 5 - pulse * 3, nr.w + 10 + pulse * 6, nr.h + 10 + pulse * 6, 13);
      ctx.stroke();
      ctx.restore();
    }

    // Card shadow
    ctx.save();
    ctx.shadowColor = 'rgba(28, 36, 43, 0.16)';
    ctx.shadowBlur = opts.isHovered || opts.isSelected ? 16 : 9;
    ctx.shadowOffsetY = opts.isHovered ? 5 : 3;

    // Archival card body
    ctx.fillStyle = opts.isSelected ? '#fffdf8' : '#faf5ea';
    ctx.strokeStyle = opts.isSelected || opts.isHovered ? cat.accent : '#8c7a5f';
    ctx.lineWidth = opts.isSelected || opts.isHovered ? 2.4 : 1.6;
    this.roundRect(ctx, x, y, nr.w, nr.h, 9);
    ctx.fill();
    ctx.restore();
    ctx.stroke();

    // Left category accent bar
    ctx.save();
    ctx.fillStyle = cat.accent;
    this.roundRect(ctx, x + 1, y + 1, 6, nr.h - 2, 4);
    ctx.fill();
    ctx.restore();

    // Raster emblem medallion on left inside card
    const emblemSize = Math.min(44, nr.h - 20);
    const emblemX = x + 14;
    const emblemY = nr.cy - emblemSize * 0.5;
    const img = this.assets.emblems[nr.node.category];
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, emblemX, emblemY, emblemSize, emblemSize);
    } else {
      ctx.fillStyle = cat.pill;
      ctx.beginPath();
      ctx.arc(emblemX + emblemSize * 0.5, nr.cy, emblemSize * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Text column inside node
    const textX = emblemX + emblemSize + 8;
    const maxTextW = nr.w - (textX - x) - 10;

    // Category micro-pill
    ctx.fillStyle = cat.accent;
    ctx.font = '700 9px SpaceMono, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(cat.label, textX, y + 11);

    // Node label (wrapped to max 2 lines)
    ctx.fillStyle = '#1c242b';
    const fontSize = nr.w < 135 ? 11 : 12.5;
    ctx.font = `700 ${fontSize}px Spectral, Georgia, serif`;
    this.drawWrappedText(ctx, nr.node.label, textX, y + 25, maxTextW, fontSize * 1.18, 2);

    // Small brass connection port dot on right edge when hovered/selected
    if (opts.isHovered || opts.isSelected) {
      ctx.fillStyle = '#b6862c';
      ctx.strokeStyle = '#1c242b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x + nr.w, nr.cy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawWrappedText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxW: number,
    lineH: number,
    maxLines: number
  ): void {
    const words = text.split(' ');
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxW && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);

    const visible = lines.slice(0, maxLines);
    visible.forEach((line, idx) => {
      ctx.fillText(line, x, y + idx * lineH);
    });
  }

  private drawArrowHead(x: number, y: number, angle: number, size: number, color: string): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size, -size * 0.56);
    ctx.lineTo(-size * 0.72, 0);
    ctx.lineTo(-size, size * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
}
