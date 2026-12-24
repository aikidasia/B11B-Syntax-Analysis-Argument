const STYLE_ID = 'civic-dispatch-styles';

export function injectStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    :root {
      --ink: #1c2533;
      --ink-soft: #3a4759;
      --parchment: #f7f1e3;
      --parchment-deep: #ece1cb;
      --slate: #223244;
      --slate-light: #314760;
      --teal: #25736e;
      --teal-bright: #2f918a;
      --brass: #c99636;
      --brass-bright: #e0b152;
      --terracotta: #be5135;
      --cream: #fffcf5;
      --shadow-ink: 3px 3px 0 rgba(20, 28, 38, 0.88);
      --shadow-soft: 0 10px 28px rgba(10, 16, 24, 0.42);
    }

    * {
      box-sizing: border-box;
    }

    .cd-shell {
      position: relative;
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      padding: max(10px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) max(10px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left));
      gap: 10px;
      pointer-events: none;
    }

    .cd-interactive {
      pointer-events: auto;
    }

    .font-mono {
      font-family: 'SpaceMono', ui-monospace, monospace;
      letter-spacing: 0.03em;
    }

    /* ---------- TOP HUD BAR ---------- */
    .cd-hud {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      background: rgba(24, 35, 48, 0.94);
      border: 2px solid var(--ink);
      border-radius: 10px;
      padding: 8px 12px;
      color: var(--parchment);
      box-shadow: var(--shadow-ink);
      flex-shrink: 0;
      flex-wrap: wrap;
    }

    .cd-hud-left {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .cd-badge-seal {
      background: var(--brass);
      color: var(--ink);
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      font-weight: 700;
      padding: 4px 8px;
      border-radius: 5px;
      border: 2px solid var(--ink);
      white-space: nowrap;
    }

    .cd-hud-title {
      font-weight: 700;
      font-size: 17px;
      color: var(--cream);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .cd-hud-sub {
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      color: #b7c8da;
      white-space: nowrap;
    }

    .cd-hud-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .cd-stat-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(255, 252, 245, 0.1);
      border: 1.5px solid rgba(201, 150, 54, 0.55);
      border-radius: 7px;
      padding: 4px 9px;
      font-family: 'SpaceMono', monospace;
      font-size: 12px;
      color: var(--cream);
      white-space: nowrap;
    }

    .cd-stat-pill .val {
      color: var(--brass-bright);
      font-weight: 700;
    }

    .cd-btn {
      font-family: 'SpaceMono', monospace;
      font-size: 12px;
      font-weight: 700;
      border: 2px solid var(--ink);
      border-radius: 8px;
      padding: 8px 13px;
      min-height: 38px;
      cursor: pointer;
      transition: transform 0.1s ease, background 0.15s ease, box-shadow 0.1s ease;
      box-shadow: 2px 2px 0 var(--ink);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      text-transform: uppercase;
    }

    .cd-btn:active {
      transform: translate(1px, 1px);
      box-shadow: 1px 1px 0 var(--ink);
    }

    .cd-btn-primary {
      background: var(--brass);
      color: var(--ink);
    }
    .cd-btn-primary:hover {
      background: var(--brass-bright);
    }

    .cd-btn-teal {
      background: var(--teal);
      color: var(--cream);
    }
    .cd-btn-teal:hover {
      background: var(--teal-bright);
    }

    .cd-btn-ghost {
      background: var(--slate-light);
      color: var(--cream);
    }
    .cd-btn-ghost:hover {
      background: #3d5674;
    }

    .cd-btn-paper {
      background: var(--parchment);
      color: var(--ink);
    }
    .cd-btn-paper:hover {
      background: var(--cream);
    }

    .cd-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
      transform: none;
    }

    /* ---------- TITLE SCREEN ---------- */
    .cd-title-stage {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 12px;
    }

    .cd-title-card {
      width: min(680px, 100%);
      background: rgba(247, 241, 227, 0.96);
      border: 3px solid var(--ink);
      border-radius: 14px;
      box-shadow: 6px 6px 0 rgba(20, 28, 38, 0.92), var(--shadow-soft);
      padding: 24px 28px;
      text-align: center;
      position: relative;
    }

    .cd-title-kicker {
      display: inline-block;
      background: var(--slate);
      color: var(--brass-bright);
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      padding: 5px 12px;
      border-radius: 999px;
      border: 2px solid var(--ink);
      margin-bottom: 10px;
      letter-spacing: 0.08em;
    }

    .cd-title-h1 {
      margin: 0;
      font-size: clamp(32px, 5vw, 52px);
      line-height: 1.05;
      color: var(--ink);
      letter-spacing: -0.01em;
    }

    .cd-title-sub {
      margin: 10px auto 18px;
      max-width: 520px;
      font-size: 16px;
      line-height: 1.45;
      color: var(--ink-soft);
    }

    .cd-title-cast {
      display: flex;
      justify-content: center;
      gap: 10px;
      margin-bottom: 18px;
      flex-wrap: wrap;
    }

    .cd-mini-portrait {
      width: 56px;
      height: 56px;
      border-radius: 10px;
      border: 2px solid var(--ink);
      background: linear-gradient(180deg, #dce6ec 0%, #c5d4df 100%);
      overflow: hidden;
      box-shadow: 2px 2px 0 var(--ink);
    }

    .cd-mini-portrait img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .cd-title-actions {
      display: flex;
      justify-content: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .cd-btn-lg {
      font-size: 14px;
      padding: 12px 24px;
      min-height: 46px;
    }

    .cd-title-footer {
      margin-top: 14px;
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      color: var(--ink-soft);
      display: flex;
      justify-content: center;
      gap: 14px;
      flex-wrap: wrap;
    }

    /* ---------- CHAPTER OVERVIEW ---------- */
    .cd-overview-wrap {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-height: 0;
      overflow-y: auto;
      padding-bottom: 6px;
    }

    .cd-city-strip {
      background: rgba(24, 35, 48, 0.92);
      border: 2px solid var(--ink);
      border-radius: 10px;
      padding: 10px 14px;
      color: var(--cream);
      box-shadow: var(--shadow-ink);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    .cd-upgrade-pills {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .cd-upgrade-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      padding: 5px 10px;
      border-radius: 999px;
      border: 1.5px solid rgba(255, 255, 255, 0.22);
      background: rgba(255, 255, 255, 0.08);
      color: #c2d1e0;
    }

    .cd-upgrade-pill.unlocked {
      background: rgba(42, 123, 118, 0.35);
      border-color: var(--brass-bright);
      color: #fff6dc;
    }

    .cd-chapter-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
      align-items: stretch;
    }

    .cd-chapter-card {
      background: rgba(247, 241, 227, 0.96);
      border: 2.5px solid var(--ink);
      border-radius: 12px;
      box-shadow: 4px 4px 0 rgba(20, 28, 38, 0.9);
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      position: relative;
    }

    .cd-chapter-card.locked {
      opacity: 0.78;
      background: rgba(230, 224, 212, 0.92);
    }

    .cd-chapter-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .cd-chapter-num {
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      background: var(--slate);
      color: var(--brass-bright);
      padding: 3px 8px;
      border-radius: 5px;
      border: 1.5px solid var(--ink);
    }

    .cd-chapter-status {
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      font-weight: 700;
      color: var(--teal);
    }

    .cd-chapter-status.locked {
      color: #6b7280;
    }

    .cd-chapter-portraits {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .cd-chapter-title {
      margin: 0;
      font-size: 20px;
      line-height: 1.15;
      color: var(--ink);
    }

    .cd-chapter-depts {
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      color: var(--teal);
      margin-top: -4px;
    }

    .cd-chapter-desc {
      margin: 0;
      font-size: 14px;
      line-height: 1.4;
      color: var(--ink-soft);
      flex: 1;
    }

    .cd-focus-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }

    .cd-focus-tag {
      font-family: 'SpaceMono', monospace;
      font-size: 10px;
      background: var(--parchment-deep);
      border: 1.5px solid var(--ink);
      border-radius: 5px;
      padding: 2px 6px;
      color: var(--ink);
    }

    .cd-focus-tag.mastered {
      background: #d2ece8;
      border-color: var(--teal);
      color: #164e4a;
    }

    /* ---------- MEMO DESK WORKSPACE ---------- */
    .cd-desk-main {
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: minmax(260px, 0.92fr) minmax(320px, 1.18fr);
      gap: 12px;
      overflow: hidden;
    }

    .cd-panel {
      background: var(--parchment);
      border: 2.5px solid var(--ink);
      border-radius: 12px;
      box-shadow: 4px 4px 0 rgba(16, 22, 32, 0.92);
      display: flex;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
      position: relative;
    }

    .cd-panel-header {
      background: var(--slate);
      color: var(--cream);
      padding: 8px 12px;
      border-bottom: 2px solid var(--ink);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-shrink: 0;
    }

    .cd-panel-label {
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--brass-bright);
    }

    .cd-urgency {
      font-family: 'SpaceMono', monospace;
      font-size: 10px;
      padding: 2px 7px;
      border-radius: 4px;
      border: 1.5px solid var(--ink);
      background: var(--terracotta);
      color: var(--cream);
    }

    .cd-urgency.PRIORITY {
      background: var(--teal);
    }

    .cd-urgency.URGENT {
      background: var(--brass);
      color: var(--ink);
    }

    .cd-panel-body {
      padding: 12px 14px;
      overflow-y: auto;
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .cd-sender-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding-bottom: 10px;
      border-bottom: 1.5px dashed rgba(28, 37, 51, 0.25);
    }

    .cd-portrait-frame {
      width: 72px;
      height: 72px;
      border-radius: 12px;
      border: 2.5px solid var(--ink);
      background: linear-gradient(180deg, #dde7ee 0%, #c1d1dd 100%);
      box-shadow: 2px 2px 0 var(--ink);
      overflow: hidden;
      flex-shrink: 0;
    }

    .cd-portrait-frame img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .cd-sender-meta {
      min-width: 0;
    }

    .cd-sender-name {
      font-weight: 700;
      font-size: 18px;
      line-height: 1.15;
      color: var(--ink);
    }

    .cd-sender-dept {
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      color: var(--teal);
      margin-top: 2px;
    }

    .cd-memo-subject {
      font-weight: 700;
      font-size: 15px;
      color: var(--ink);
      background: var(--parchment-deep);
      border-left: 4px solid var(--brass);
      padding: 6px 10px;
      border-radius: 4px;
    }

    .cd-briefing-text {
      margin: 0;
      font-size: 15px;
      line-height: 1.5;
      color: var(--ink);
    }

    /* ---------- OUTGOING MEMO DRAFT & SLOTS ---------- */
    .cd-draft-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      color: var(--ink-soft);
      border-bottom: 1.5px solid rgba(28, 37, 51, 0.2);
      padding-bottom: 7px;
      flex-wrap: wrap;
    }

    .cd-draft-paper {
      background: var(--cream);
      border: 2px solid rgba(28, 37, 51, 0.35);
      border-radius: 10px;
      padding: 14px 16px;
      font-size: 17px;
      line-height: 1.9;
      color: var(--ink);
      box-shadow: inset 0 2px 6px rgba(28, 37, 51, 0.06);
      flex: 1;
    }

    .cd-slot {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      min-width: 122px;
      min-height: 36px;
      padding: 2px 10px;
      margin: 0 3px;
      vertical-align: middle;
      border-radius: 8px;
      border: 2px dashed var(--slate-light);
      background: #efe7d6;
      font-family: 'SpaceMono', monospace;
      font-size: 13px;
      font-weight: 700;
      color: var(--slate-light);
      cursor: pointer;
      transition: background 0.15s, border-color 0.15s, transform 0.12s;
    }

    .cd-slot.active-target {
      border-color: var(--brass);
      background: #fdf2d6;
      box-shadow: 0 0 0 3px rgba(201, 150, 54, 0.28);
    }

    .cd-slot.drag-over {
      border-style: solid;
      border-color: var(--teal);
      background: #d9f1ee;
      transform: scale(1.04);
    }

    .cd-slot.filled {
      border-style: solid;
      border-color: var(--ink);
      background: var(--teal);
      color: var(--cream);
      box-shadow: 2px 2px 0 var(--ink);
    }

    .cd-slot.error-shake {
      border-color: var(--terracotta);
      background: #f9dcd4;
      color: #8f2d16;
      animation: cdShake 0.32s ease;
    }

    @keyframes cdShake {
      0%, 100% { transform: translateX(0); }
      25% { transform: translateX(-5px); }
      75% { transform: translateX(5px); }
    }

    .cd-slot-hints {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 13px;
      color: var(--ink-soft);
      background: rgba(236, 225, 203, 0.7);
      border-radius: 8px;
      padding: 8px 10px;
      border: 1px solid rgba(28, 37, 51, 0.18);
    }

    .cd-draft-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 14px;
      background: var(--parchment-deep);
      border-top: 2px solid var(--ink);
      flex-shrink: 0;
      flex-wrap: wrap;
    }

    .cd-helper-tip {
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      color: var(--ink-soft);
    }

    /* ---------- STAMP OVERLAY ---------- */
    .cd-stamp {
      position: absolute;
      top: 52px;
      right: 18px;
      font-family: 'SpaceMono', monospace;
      font-size: 15px;
      font-weight: 700;
      padding: 6px 12px;
      border: 3px solid var(--teal);
      color: var(--teal);
      border-radius: 6px;
      background: rgba(255, 252, 245, 0.92);
      transform: rotate(-8deg) scale(1);
      pointer-events: none;
      animation: cdStampSlam 0.24s cubic-bezier(0.2, 0.9, 0.3, 1.15);
      z-index: 5;
    }

    .cd-stamp.mismatch {
      border-color: var(--terracotta);
      color: var(--terracotta);
    }

    @keyframes cdStampSlam {
      0% { opacity: 0; transform: rotate(-16deg) scale(1.9); }
      100% { opacity: 1; transform: rotate(-8deg) scale(1); }
    }

    /* ---------- WORD BANK TRAY ---------- */
    .cd-wordbank {
      background: rgba(24, 35, 48, 0.95);
      border: 2.5px solid var(--ink);
      border-radius: 12px;
      box-shadow: var(--shadow-ink);
      padding: 9px 12px;
      display: flex;
      flex-direction: column;
      gap: 7px;
      flex-shrink: 0;
    }

    .cd-wordbank-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      color: #c5d4e3;
      flex-wrap: wrap;
    }

    .cd-wordbank-cards {
      display: flex;
      align-items: stretch;
      justify-content: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .cd-word-card {
      position: relative;
      background: var(--parchment);
      color: var(--ink);
      border: 2px solid var(--ink);
      border-radius: 9px;
      padding: 7px 10px;
      min-width: 128px;
      min-height: 44px;
      box-shadow: 2px 2px 0 var(--ink);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      cursor: grab;
      transition: transform 0.12s ease, background 0.12s ease, box-shadow 0.12s ease;
    }

    .cd-word-card:hover {
      background: var(--cream);
      transform: translateY(-2px);
      box-shadow: 3px 4px 0 var(--ink);
    }

    .cd-word-card.used {
      opacity: 0.48;
      background: #cfc6b4;
      cursor: default;
      transform: none;
    }

    .cd-word-main {
      display: flex;
      flex-direction: column;
      text-align: left;
      pointer-events: none;
    }

    .cd-word-text {
      font-family: 'SpaceMono', monospace;
      font-size: 13px;
      font-weight: 700;
      color: var(--ink);
    }

    .cd-word-pos {
      font-size: 11px;
      color: var(--teal);
      font-style: italic;
    }

    .cd-gloss-btn {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: 1.5px solid var(--ink);
      background: var(--parchment-deep);
      color: var(--ink);
      font-family: 'SpaceMono', monospace;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .cd-gloss-btn:hover,
    .cd-gloss-btn.active {
      background: var(--brass);
      color: var(--ink);
    }

    /* ---------- VOCABULARY GLOSS TOOLTIP ---------- */
    .cd-tooltip {
      position: fixed;
      z-index: 60;
      width: min(330px, calc(100vw - 24px));
      background: var(--cream);
      border: 2.5px solid var(--ink);
      border-radius: 11px;
      box-shadow: 5px 5px 0 rgba(20, 28, 38, 0.92);
      padding: 12px 14px;
      pointer-events: auto;
      animation: cdFadeIn 0.12s ease;
    }

    @keyframes cdFadeIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .cd-tooltip-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      border-bottom: 1.5px solid rgba(28, 37, 51, 0.18);
      padding-bottom: 6px;
      margin-bottom: 6px;
    }

    .cd-tooltip-word {
      font-family: 'SpaceMono', monospace;
      font-size: 16px;
      font-weight: 700;
      color: var(--ink);
    }

    .cd-tooltip-pos {
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      color: var(--teal);
      text-transform: uppercase;
    }

    .cd-tooltip-def {
      margin: 0 0 6px;
      font-size: 14px;
      line-height: 1.4;
      color: var(--ink);
    }

    .cd-tooltip-hint {
      margin: 0;
      font-size: 13px;
      line-height: 1.35;
      color: var(--ink-soft);
      background: var(--parchment);
      padding: 6px 8px;
      border-radius: 6px;
      border-left: 3px solid var(--brass);
    }

    /* ---------- OUTCOME MODAL (SUCCESS / MISUNDERSTANDING / CHAPTER COMPLETE) ---------- */
    .cd-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 50;
      background: rgba(14, 21, 30, 0.72);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      pointer-events: auto;
    }

    .cd-modal {
      width: min(620px, 100%);
      max-height: calc(100dvh - 32px);
      overflow-y: auto;
      background: var(--parchment);
      border: 3px solid var(--ink);
      border-radius: 14px;
      box-shadow: 6px 6px 0 rgba(14, 20, 28, 0.95);
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      animation: cdFadeIn 0.16s ease;
    }

    .cd-modal-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 12px;
      border-radius: 8px;
      border: 2px solid var(--ink);
      font-family: 'SpaceMono', monospace;
      font-size: 12px;
      font-weight: 700;
    }

    .cd-modal-banner.success {
      background: var(--teal);
      color: var(--cream);
    }

    .cd-modal-banner.mismatch {
      background: var(--terracotta);
      color: var(--cream);
    }

    .cd-modal-banner.upgrade {
      background: var(--brass);
      color: var(--ink);
    }

    .cd-modal-reply {
      display: flex;
      gap: 14px;
      align-items: flex-start;
    }

    .cd-modal-title {
      margin: 0 0 6px;
      font-size: 20px;
      color: var(--ink);
    }

    .cd-modal-body {
      margin: 0;
      font-size: 15px;
      line-height: 1.5;
      color: var(--ink);
    }

    .cd-insight-box {
      background: var(--cream);
      border: 2px solid var(--ink);
      border-left: 5px solid var(--brass);
      border-radius: 8px;
      padding: 10px 12px;
      font-size: 14px;
      line-height: 1.45;
      color: var(--ink);
    }

    .cd-insight-box strong {
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      text-transform: uppercase;
      color: var(--slate);
      display: block;
      margin-bottom: 3px;
    }

    .cd-modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      flex-wrap: wrap;
      margin-top: 4px;
    }

    /* ---------- RESPONSIVE BREAKPOINTS ---------- */
    @media (max-width: 900px) {
      .cd-chapter-grid {
        grid-template-columns: 1fr;
      }
      .cd-desk-main {
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .cd-portrait-frame {
        width: 54px;
        height: 54px;
      }
      .cd-draft-paper {
        font-size: 15px;
        line-height: 1.75;
        padding: 10px 12px;
      }
      .cd-briefing-text {
        font-size: 14px;
      }
      .cd-word-card {
        min-width: 106px;
        padding: 5px 8px;
      }
    }

    @media (max-width: 660px) {
      .cd-desk-main {
        grid-template-columns: 1fr;
        overflow-y: auto;
      }
      .cd-panel {
        overflow: visible;
      }
      .cd-panel-body {
        overflow: visible;
      }
      .cd-hud-title {
        font-size: 15px;
      }
    }

    @media (max-height: 450px) {
      /* Compact phone landscape (844x390) */
      .cd-shell {
        padding: 4px 8px;
        gap: 5px;
      }
      .cd-hud {
        padding: 3px 8px;
        gap: 6px;
        flex-wrap: nowrap;
      }
      .cd-badge-seal,
      .cd-hud-sub {
        display: none;
      }
      .cd-hud-title {
        font-size: 14px;
      }
      .cd-stat-pill {
        padding: 2px 6px;
        font-size: 10px;
      }
      .cd-btn {
        min-height: 28px;
        padding: 3px 9px;
        font-size: 10px;
      }
      .cd-panel-header {
        padding: 4px 8px;
      }
      .cd-panel-body {
        padding: 6px 8px;
        gap: 5px;
      }
      .cd-portrait-frame {
        width: 38px;
        height: 38px;
      }
      .cd-sender-name {
        font-size: 14px;
      }
      .cd-sender-dept {
        font-size: 10px;
      }
      .cd-sender-row {
        padding-bottom: 4px;
        gap: 8px;
      }
      .cd-memo-subject {
        font-size: 12px;
        padding: 4px 7px;
      }
      .cd-briefing-text {
        font-size: 12px;
        line-height: 1.35;
      }
      .cd-draft-meta,
      .cd-helper-tip,
      .cd-wordbank-head {
        display: none;
      }
      .cd-draft-paper {
        font-size: 13px;
        line-height: 1.55;
        padding: 6px 9px;
      }
      .cd-slot {
        min-width: 84px;
        min-height: 24px;
        padding: 1px 7px;
        font-size: 11px;
      }
      .cd-slot-hints {
        font-size: 11px;
        padding: 4px 7px;
        gap: 2px;
      }
      .cd-draft-footer {
        padding: 4px 8px;
        justify-content: flex-end;
      }
      .cd-wordbank {
        padding: 5px 8px;
        gap: 4px;
      }
      .cd-wordbank-cards {
        gap: 6px;
      }
      .cd-word-card {
        min-height: 34px;
        min-width: 96px;
        padding: 3px 7px;
      }
      .cd-word-text {
        font-size: 12px;
      }
      .cd-gloss-btn {
        width: 24px;
        height: 24px;
        font-size: 11px;
      }
      .cd-title-card {
        padding: 12px 16px;
      }
      .cd-mini-portrait {
        width: 38px;
        height: 38px;
      }
    }
  `;
  document.head.appendChild(style);
}
