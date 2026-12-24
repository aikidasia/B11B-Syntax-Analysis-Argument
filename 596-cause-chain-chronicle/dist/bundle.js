(() => {
  // ../opt/pillowfort/web-kit/platform.ts
  var HOST_STORAGE_TIMEOUT_MS = 2e3;
  var timedOutStorages = /* @__PURE__ */ new WeakSet();
  function getPillowfort() {
    return globalThis.pillowfort;
  }
  function callHostStorage(storage, fn) {
    if (timedOutStorages.has(storage)) {
      return Promise.reject(new Error("Host storage timed out"));
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        timedOutStorages.add(storage);
        console.warn(
          "[web-kit] host storage timed out; falling back to localStorage for this session."
        );
        reject(new Error("Host storage timed out"));
      }, HOST_STORAGE_TIMEOUT_MS);
      Promise.resolve().then(fn).then(
        (value) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve(value);
          }
        },
        (err) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            reject(err);
          }
        }
      );
    });
  }
  function readLocalStorage(key, defaultValue) {
    try {
      const raw = globalThis.localStorage?.getItem(key);
      if (raw === null || raw === void 0) return defaultValue;
      return JSON.parse(raw);
    } catch {
      return defaultValue;
    }
  }
  function writeLocalStorage(key, value) {
    try {
      if (value === void 0) {
        globalThis.localStorage?.removeItem(key);
        return;
      }
      const serialized = JSON.stringify(value);
      if (serialized !== void 0) {
        globalThis.localStorage?.setItem(key, serialized);
      }
    } catch {
    }
  }
  async function loadState(key, defaultValue) {
    const storage = getPillowfort()?.storage;
    if (storage?.get) {
      try {
        const value = await callHostStorage(
          storage,
          () => storage.get(key, defaultValue)
        );
        return value === null || value === void 0 ? defaultValue : value;
      } catch {
      }
    }
    return readLocalStorage(key, defaultValue);
  }
  async function saveState(key, value) {
    const storage = getPillowfort()?.storage;
    if (storage?.set) {
      try {
        return await callHostStorage(storage, () => storage.set(key, value));
      } catch {
      }
    }
    writeLocalStorage(key, value);
    return value;
  }

  // ../opt/pillowfort/web-kit/audio.ts
  function clamp01(v) {
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
  }
  async function readSavedMute(key) {
    const val = await loadState(key, null);
    return typeof val === "boolean" ? val : null;
  }
  function writeSavedMute(key, muted) {
    void saveState(key, muted);
  }
  function createAudio(options = {}) {
    let bgmVolume = clamp01(options.bgmVolume ?? 0.5);
    let sfxVolume = clamp01(options.sfxVolume ?? 0.8);
    let muted = Boolean(options.muted ?? false);
    const muteStorageKey = options.muteStorageKey;
    const defaultSfxMinGapMs = Math.max(0, options.defaultSfxMinGapMs ?? 40);
    const now = options.now ?? (() => performance.now());
    let ctx = null;
    let masterGain = null;
    let bgmGain = null;
    let sfxGain = null;
    let disposed = false;
    let muteExplicitlySet = false;
    const rawBytes = /* @__PURE__ */ new Map();
    const decoded = /* @__PURE__ */ new Map();
    const pendingLoads = /* @__PURE__ */ new Map();
    const registeredKeys = /* @__PURE__ */ new Set();
    const pendingDecodes = /* @__PURE__ */ new Map();
    const lastSfxAt = /* @__PURE__ */ new Map();
    let currentBgm = null;
    let pendingBgm = null;
    let loadingBgmKey = null;
    let bgmGeneration = 0;
    if (muteStorageKey) {
      void readSavedMute(muteStorageKey).then((saved) => {
        if (!disposed && !muteExplicitlySet && saved !== null) {
          muted = saved;
          syncGains();
        }
      });
    }
    function syncGains() {
      if (masterGain) masterGain.gain.value = muted ? 0 : 1;
      if (bgmGain) bgmGain.gain.value = bgmVolume;
      if (sfxGain) sfxGain.gain.value = sfxVolume;
    }
    function ensureContext() {
      if (disposed) return null;
      if (ctx) return ctx;
      const ctor = options.createContext ?? (() => {
        const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!AudioCtx) throw new Error("AudioContext unavailable");
        return new AudioCtx();
      });
      try {
        ctx = ctor();
        masterGain = ctx.createGain();
        bgmGain = ctx.createGain();
        sfxGain = ctx.createGain();
        bgmGain.connect(masterGain);
        sfxGain.connect(masterGain);
        masterGain.connect(ctx.destination);
        syncGains();
        return ctx;
      } catch {
        ctx = null;
        return null;
      }
    }
    async function fetchBytes(url) {
      try {
        const res = await fetch(String(url));
        if (!res.ok) return null;
        return await res.arrayBuffer();
      } catch {
        return null;
      }
    }
    async function resolveBuffer(keyOrUrl) {
      if (disposed) return null;
      const cached = decoded.get(keyOrUrl);
      if (cached) return cached;
      const inflight = pendingDecodes.get(keyOrUrl);
      if (inflight) return inflight;
      const task = (async () => {
        try {
          const pendingLoad = pendingLoads.get(keyOrUrl);
          if (pendingLoad) {
            await pendingLoad;
            if (disposed) return null;
            const afterLoad = decoded.get(keyOrUrl);
            if (afterLoad) return afterLoad;
          }
          const audioCtx = ensureContext();
          if (!audioCtx) return null;
          let bytes = rawBytes.get(keyOrUrl);
          if (!bytes) {
            if (registeredKeys.has(keyOrUrl)) return null;
            const fetched = await fetchBytes(keyOrUrl);
            if (!fetched || disposed) return null;
            bytes = fetched;
          }
          const buf = await audioCtx.decodeAudioData(bytes.slice(0));
          if (disposed) return null;
          rawBytes.delete(keyOrUrl);
          decoded.set(keyOrUrl, buf);
          return buf;
        } catch {
          rawBytes.delete(keyOrUrl);
          return null;
        } finally {
          pendingDecodes.delete(keyOrUrl);
        }
      })();
      pendingDecodes.set(keyOrUrl, task);
      return task;
    }
    function stopBgm(fadeMs = 0) {
      bgmGeneration++;
      pendingBgm = null;
      loadingBgmKey = null;
      if (!currentBgm) return;
      const active = currentBgm;
      currentBgm = null;
      try {
        if (fadeMs > 0 && ctx && active.gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          active.gain.gain.cancelScheduledValues?.(t);
          active.gain.gain.setValueAtTime?.(active.gain.gain.value, t);
          active.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1e3);
          active.source.stop(t + fadeMs / 1e3);
        } else {
          active.source.stop();
        }
      } catch {
      }
    }
    function startBgmNow(key, opts, gen) {
      loadingBgmKey = key;
      void resolveBuffer(key).then((buffer) => {
        if (gen === bgmGeneration && loadingBgmKey === key) {
          loadingBgmKey = null;
        }
        if (disposed || gen !== bgmGeneration || !buffer || !ctx || !bgmGain) {
          return;
        }
        if (ctx.state === "suspended") {
          pendingBgm = { key, opts };
          return;
        }
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        const targetVol = clamp01(opts.volume ?? 1);
        source.buffer = buffer;
        source.loop = opts.loop ?? true;
        source.connect(gain);
        gain.connect(bgmGain);
        const fadeMs = Math.max(0, opts.fadeMs ?? 0);
        if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          gain.gain.setValueAtTime?.(0, t);
          gain.gain.linearRampToValueAtTime(targetVol, t + fadeMs / 1e3);
        } else {
          gain.gain.value = targetVol;
        }
        source.onended = () => {
          if (currentBgm?.source === source) {
            currentBgm = null;
          }
        };
        source.start();
        currentBgm = { key, source, gain };
      });
    }
    function playBgm(keyOrUrl, opts = {}) {
      if (disposed) return;
      if (currentBgm?.key === keyOrUrl || loadingBgmKey === keyOrUrl) return;
      stopBgm(opts.fadeMs ?? 0);
      const gen = ++bgmGeneration;
      const audioCtx = ensureContext();
      if (!audioCtx || audioCtx.state === "suspended") {
        pendingBgm = { key: keyOrUrl, opts };
        return;
      }
      startBgmNow(keyOrUrl, opts, gen);
    }
    async function unlock() {
      if (disposed) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") {
        try {
          await audioCtx.resume();
        } catch {
          return;
        }
      }
      if (audioCtx.state === "running") {
        abort.abort();
        if (pendingBgm && !disposed) {
          const { key, opts } = pendingBgm;
          pendingBgm = null;
          startBgmNow(key, opts, bgmGeneration);
        }
      }
    }
    const abort = new AbortController();
    const win = globalThis.window;
    if (win?.addEventListener) {
      const onGesture = () => {
        void unlock();
      };
      win.addEventListener("pointerdown", onGesture, { signal: abort.signal });
      win.addEventListener("keydown", onGesture, { signal: abort.signal });
    }
    return {
      get context() {
        return ctx;
      },
      get bgmGain() {
        return bgmGain;
      },
      get sfxGain() {
        return sfxGain;
      },
      unlock,
      async load(tracks) {
        if (disposed) return { loaded: [], failed: Object.keys(tracks) };
        const loaded = [];
        const failed = [];
        await Promise.all(
          Object.entries(tracks).map(([key, url]) => {
            registeredKeys.add(key);
            const task = (async () => {
              const bytes = await fetchBytes(url);
              if (!bytes || disposed) {
                failed.push(key);
                return;
              }
              if (ctx) {
                try {
                  const buf = await ctx.decodeAudioData(bytes.slice(0));
                  if (disposed) {
                    failed.push(key);
                    return;
                  }
                  decoded.set(key, buf);
                  loaded.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded.push(key);
            })();
            const tracked = task.finally(() => {
              if (pendingLoads.get(key) === tracked) {
                pendingLoads.delete(key);
              }
            });
            pendingLoads.set(key, tracked);
            return tracked;
          })
        );
        return { loaded, failed };
      },
      playBgm,
      stopBgm,
      playSfx(keyOrUrl, opts = {}) {
        if (disposed || muted) return;
        const audioCtx = ensureContext();
        if (!audioCtx || audioCtx.state === "suspended" || !sfxGain) return;
        const minGap = opts.minGapMs ?? defaultSfxMinGapMs;
        const t = now();
        const prev = lastSfxAt.get(keyOrUrl);
        if (minGap > 0 && prev !== void 0 && t - prev < minGap) return;
        lastSfxAt.set(keyOrUrl, t);
        void resolveBuffer(keyOrUrl).then((buffer) => {
          if (disposed || muted || !buffer || !ctx || !sfxGain) return;
          const source = ctx.createBufferSource();
          const gain = ctx.createGain();
          source.buffer = buffer;
          const baseRate = opts.rate ?? 1;
          const jitter = opts.jitter ?? 0;
          if (source.playbackRate) {
            source.playbackRate.value = jitter > 0 ? Math.max(0.25, baseRate + (Math.random() * 2 - 1) * jitter) : baseRate;
          }
          gain.gain.value = clamp01(opts.volume ?? 1);
          source.connect(gain);
          gain.connect(sfxGain);
          source.start();
        });
      },
      setMuted(next) {
        muteExplicitlySet = true;
        muted = Boolean(next);
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
      },
      toggleMute() {
        muteExplicitlySet = true;
        muted = !muted;
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
        return muted;
      },
      isMuted: () => muted,
      setBgmVolume(volume) {
        bgmVolume = clamp01(volume);
        syncGains();
      },
      setSfxVolume(volume) {
        sfxVolume = clamp01(volume);
        syncGains();
      },
      dispose() {
        disposed = true;
        stopBgm();
        abort.abort();
        const toClose = ctx;
        ctx = null;
        masterGain = null;
        bgmGain = null;
        sfxGain = null;
        void toClose?.close?.().catch(() => {
        });
      }
    };
  }

  // src/audio.ts
  var DocumentaryAudio = class {
    mgr;
    bgmLoaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "cause_chain_muted",
        defaultSfxMinGapMs: 40
      });
      this.preload();
    }
    async preload() {
      try {
        const res = await this.mgr.load({ bgm: "assets/audio/archival_bgm.mp3" });
        this.bgmLoaded = res.loaded.includes("bgm");
        if (this.bgmLoaded && this.bgmStarted && !this.mgr.isMuted()) {
          this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
        }
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        if (this.bgmLoaded && !this.mgr.isMuted()) {
          this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 700 });
        }
      }
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    toggleMute() {
      const muted = this.mgr.toggleMute();
      if (!muted && this.bgmLoaded && this.bgmStarted) {
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 300 });
      }
      return muted;
    }
    tone(freq, endFreq, duration, type, gainPeak, delay = 0) {
      if (this.mgr.isMuted()) return;
      const ctx = this.mgr.context;
      const dest = this.mgr.sfxGain;
      if (!ctx || !dest) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + duration);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }
    playNodeClick() {
      this.mgr.unlock();
      this.tone(420, 320, 0.075, "triangle", 0.16);
      this.tone(840, 620, 0.045, "sine", 0.06, 8e-3);
    }
    playWireStart() {
      this.mgr.unlock();
      this.tone(290, 440, 0.08, "sine", 0.11);
    }
    playWireSnap() {
      this.mgr.unlock();
      this.tone(520, 780, 0.11, "triangle", 0.18);
      this.tone(780, 1040, 0.13, "sine", 0.12, 0.045);
    }
    playTagSelect(role) {
      this.mgr.unlock();
      if (role === "catalyst") {
        this.tone(523.25, 659.25, 0.14, "triangle", 0.18);
        this.tone(783.99, 783.99, 0.16, "sine", 0.11, 0.055);
      } else if (role === "accelerant") {
        this.tone(440, 587.33, 0.12, "triangle", 0.17);
        this.tone(880, 880, 0.16, "sine", 0.11, 0.05);
      } else {
        this.tone(392, 466.16, 0.15, "triangle", 0.17);
        this.tone(587.33, 523.25, 0.18, "sine", 0.11, 0.06);
      }
    }
    playDelete() {
      this.mgr.unlock();
      this.tone(340, 190, 0.1, "triangle", 0.14);
    }
    playTick() {
      this.tone(920, 860, 0.035, "sine", 0.06);
    }
    playLockStamp() {
      this.mgr.unlock();
      this.tone(180, 95, 0.16, "triangle", 0.24);
      this.tone(360, 270, 0.14, "sine", 0.12, 0.03);
    }
    playReplayStep(stepIdx) {
      const scale = [392, 440, 523.25, 587.33, 659.25, 783.99];
      const base = scale[stepIdx % scale.length];
      this.tone(base, base, 0.28, "triangle", 0.17);
      this.tone(base * 1.5, base * 1.5, 0.34, "sine", 0.1, 0.06);
    }
    playScoreReveal(highRank) {
      const notes = highRank ? [523.25, 659.25, 783.99, 1046.5] : [392, 493.88, 587.33];
      notes.forEach((f, i) => {
        this.tone(f, f, 0.32, "triangle", 0.15, i * 0.085);
      });
    }
  };

  // src/boardRenderer.ts
  var ROLE_COLORS = {
    catalyst: { main: "#b6862c", light: "#fbf3df", label: "CATALYST", short: "CATALYST" },
    accelerant: { main: "#246b73", light: "#e2f1f2", label: "ACCELERANT", short: "ACCELERANT" },
    consequence: { main: "#b84a39", light: "#fae9e6", label: "CONSEQUENCE", short: "CONSEQUENCE" }
  };
  var CATEGORY_COLORS = {
    person: { accent: "#b84a39", pill: "#fae9e6", label: "PERSON" },
    idea: { accent: "#465b7d", pill: "#e8eef6", label: "IDEA" },
    event: { accent: "#246b73", pill: "#e2f1f2", label: "EVENT" }
  };
  var BoardRenderer = class {
    canvas;
    ctx;
    assets;
    parchmentPattern = null;
    width = 800;
    height = 600;
    dpr = 1;
    nodeRects = [];
    linkGeoms = [];
    constructor(canvas, assets) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = ctx;
      this.assets = assets;
    }
    refreshAssets(assets) {
      this.assets = assets;
      this.parchmentPattern = null;
    }
    resize(width, height) {
      this.width = Math.max(200, Math.floor(width));
      this.height = Math.max(180, Math.floor(height));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.parchmentPattern = null;
    }
    getSize() {
      return { width: this.width, height: this.height };
    }
    computeNodeRects(nodes) {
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
          r: Math.max(cardW, cardH) * 0.52
        };
      });
    }
    hitTestNode(x, y) {
      for (let i = this.nodeRects.length - 1; i >= 0; i--) {
        const nr = this.nodeRects[i];
        if (x >= nr.cx - nr.w * 0.5 - 6 && x <= nr.cx + nr.w * 0.5 + 6 && y >= nr.cy - nr.h * 0.5 - 6 && y <= nr.cy + nr.h * 0.5 + 6) {
          return nr.node;
        }
      }
      return null;
    }
    hitTestLink(x, y) {
      for (let i = this.linkGeoms.length - 1; i >= 0; i--) {
        const lg = this.linkGeoms[i];
        if (x >= lg.midX - lg.badgeW * 0.5 - 6 && x <= lg.midX + lg.badgeW * 0.5 + 6 && y >= lg.midY - lg.badgeH * 0.5 - 6 && y <= lg.midY + lg.badgeH * 0.5 + 6) {
          return lg.link;
        }
        const d = this.distToQuadBezier(x, y, lg.x1, lg.y1, lg.cx, lg.cy, lg.x2, lg.y2);
        if (d < 13) return lg.link;
      }
      return null;
    }
    distToQuadBezier(px, py, x1, y1, cx, cy, x2, y2) {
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
    render(rc) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.drawParchmentBackground(rc.currentCase.eraLabel);
      this.nodeRects = this.computeNodeRects(rc.currentCase.nodes);
      const rectMap = /* @__PURE__ */ new Map();
      for (const nr of this.nodeRects) {
        rectMap.set(nr.node.id, nr);
      }
      this.linkGeoms = [];
      for (const link of rc.links) {
        const fromR = rectMap.get(link.from);
        const toR = rectMap.get(link.to);
        if (!fromR || !toR) continue;
        const hasReverse = rc.links.some((l) => l.from === link.to && l.to === link.from);
        const geom = this.computeLinkGeometry(link, fromR, toR, hasReverse ? 42 : 24);
        this.linkGeoms.push(geom);
      }
      const activeReplayStep = rc.replay.active && rc.replay.currentIndex < rc.replay.steps.length ? rc.replay.steps[rc.replay.currentIndex] : null;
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
      for (const geom of this.linkGeoms) {
        const evalEntry = rc.result?.evaluations.find((e) => e.link.id === geom.link.id);
        const isHovered = rc.hoveredLinkId === geom.link.id || rc.activePopoverLinkId === geom.link.id;
        const isReplayMatch = activeReplayStep !== null && activeReplayStep.fromId === geom.link.from && activeReplayStep.toId === geom.link.to;
        const isReplayPast = rc.replay.active && rc.replay.steps.slice(0, rc.replay.currentIndex).some((s) => s.fromId === geom.link.from && s.toId === geom.link.to);
        let alpha = 1;
        if (rc.replay.active) {
          alpha = isReplayMatch ? 1 : isReplayPast ? 0.65 : 0.16;
        }
        this.drawLink(geom, {
          alpha,
          isHovered,
          evalStatus: evalEntry?.status ?? null,
          replayProgress: isReplayMatch ? Math.min(1, rc.replay.stepElapsed / Math.max(0.4, rc.replay.stepDuration * 0.72)) : null,
          time: rc.time
        });
      }
      if (rc.dragFromId && rc.dragPointer && !rc.locked) {
        const fromR = rectMap.get(rc.dragFromId);
        if (fromR) {
          const targetR = rc.dragSnapTargetId ? rectMap.get(rc.dragSnapTargetId) : null;
          const tx = targetR ? targetR.cx : rc.dragPointer.x;
          const ty = targetR ? targetR.cy : rc.dragPointer.y;
          this.drawDragPreview(fromR, tx, ty, Boolean(targetR), rc.time);
        }
      }
      for (const nr of this.nodeRects) {
        const isHovered = rc.hoveredNodeId === nr.node.id;
        const isSelected = rc.selectedNodeId === nr.node.id || rc.dragFromId === nr.node.id;
        const isHighlighted = rc.highlightedNodeId === nr.node.id;
        const isSnapTarget = rc.dragSnapTargetId === nr.node.id;
        let replayState = "none";
        if (rc.replay.active && activeReplayStep) {
          if (activeReplayStep.fromId === nr.node.id) {
            replayState = "source";
          } else if (activeReplayStep.toId === nr.node.id) {
            replayState = "target";
          } else if (rc.replay.steps.slice(0, rc.replay.currentIndex).some((s) => s.fromId === nr.node.id || s.toId === nr.node.id)) {
            replayState = "visited";
          } else {
            replayState = "dim";
          }
        }
        this.drawNode(nr, {
          isHovered,
          isSelected,
          isHighlighted,
          isSnapTarget,
          replayState,
          time: rc.time
        });
      }
      ctx.restore();
    }
    drawParchmentBackground(eraLabel) {
      const ctx = this.ctx;
      ctx.fillStyle = "#f4ede0";
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.assets.parchment && this.assets.parchment.complete && this.assets.parchment.naturalWidth > 0) {
        if (!this.parchmentPattern) {
          this.parchmentPattern = ctx.createPattern(this.assets.parchment, "repeat");
        }
        if (this.parchmentPattern) {
          ctx.save();
          ctx.globalAlpha = 0.72;
          ctx.fillStyle = this.parchmentPattern;
          ctx.fillRect(0, 0, this.width, this.height);
          ctx.restore();
        }
      }
      const gridSize = 40;
      ctx.save();
      ctx.strokeStyle = "rgba(130, 114, 88, 0.13)";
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
      ctx.strokeStyle = "rgba(130, 114, 88, 0.16)";
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.moveTo(this.width * 0.33, 46);
      ctx.lineTo(this.width * 0.33, this.height - 24);
      ctx.moveTo(this.width * 0.65, 46);
      ctx.lineTo(this.width * 0.65, this.height - 24);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(76, 88, 100, 0.42)";
      ctx.font = "700 10.5px SpaceMono, monospace";
      ctx.textAlign = "center";
      ctx.fillText("ORIGINS & ACTORS", this.width * 0.17, this.height - 14);
      ctx.fillText("MECHANISMS & NETWORKS", this.width * 0.48, this.height - 14);
      ctx.fillText("OUTCOMES & RIPPLES", this.width * 0.8, this.height - 14);
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(76, 88, 100, 0.48)";
      ctx.font = "700 11px SpaceMono, monospace";
      ctx.fillText(`ERA // ${eraLabel}`, this.width - 16, 26);
      const m = 10;
      const len = 14;
      ctx.strokeStyle = "rgba(28, 36, 43, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(this.width - m - len, m);
      ctx.lineTo(this.width - m, m);
      ctx.lineTo(this.width - m, m + len);
      ctx.moveTo(m, this.height - m - len);
      ctx.lineTo(m, this.height - m);
      ctx.lineTo(m + len, this.height - m);
      ctx.moveTo(this.width - m - len, this.height - m);
      ctx.lineTo(this.width - m, this.height - m);
      ctx.lineTo(this.width - m, this.height - m - len);
      ctx.stroke();
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.5,
        Math.min(this.width, this.height) * 0.35,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.72
      );
      grad.addColorStop(0, "rgba(244, 237, 224, 0)");
      grad.addColorStop(1, "rgba(155, 134, 100, 0.16)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }
    boxEdgePoint(rect, dirX, dirY, extraPad) {
      const hw = rect.w * 0.5 + extraPad;
      const hh = rect.h * 0.5 + extraPad;
      const tx = Math.abs(dirX) > 1e-4 ? hw / Math.abs(dirX) : Infinity;
      const ty = Math.abs(dirY) > 1e-4 ? hh / Math.abs(dirY) : Infinity;
      const t = Math.min(tx, ty);
      return {
        x: rect.cx + dirX * t,
        y: rect.cy + dirY * t
      };
    }
    computeLinkGeometry(link, fromR, toR, curveOffset) {
      const dx = toR.cx - fromR.cx;
      const dy = toR.cy - fromR.cy;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / dist;
      const uy = dy / dist;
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
        badgeH: 21
      };
    }
    drawMissedGhostLink(geom, role) {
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
    drawLink(geom, opts) {
      const ctx = this.ctx;
      const roleCfg = ROLE_COLORS[geom.link.role];
      const strokeColor = opts.evalStatus === "wrong" ? "#9b3a2e" : opts.evalStatus === "exact" ? "#246b46" : roleCfg.main;
      ctx.save();
      ctx.globalAlpha = opts.alpha;
      if (opts.isHovered || opts.replayProgress !== null) {
        ctx.strokeStyle = roleCfg.main;
        ctx.globalAlpha = opts.alpha * 0.28;
        ctx.lineWidth = opts.replayProgress !== null ? 11 : 8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(geom.x1, geom.y1);
        ctx.quadraticCurveTo(geom.cx, geom.cy, geom.x2, geom.y2);
        ctx.stroke();
        ctx.globalAlpha = opts.alpha;
      }
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = opts.isHovered || opts.replayProgress !== null ? 3.5 : 2.6;
      ctx.lineCap = "round";
      if (geom.link.role === "consequence") {
        ctx.setLineDash([8, 4]);
      } else {
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      ctx.moveTo(geom.x1, geom.y1);
      ctx.quadraticCurveTo(geom.cx, geom.cy, geom.x2, geom.y2);
      ctx.stroke();
      ctx.setLineDash([]);
      const angle = Math.atan2(geom.y2 - geom.cy, geom.x2 - geom.cx);
      this.drawArrowHead(geom.x2, geom.y2, angle, opts.isHovered ? 12 : 10, strokeColor);
      if (opts.replayProgress !== null) {
        const t = opts.replayProgress;
        const inv = 1 - t;
        const sx = inv * inv * geom.x1 + 2 * inv * t * geom.cx + t * t * geom.x2;
        const sy = inv * inv * geom.y1 + 2 * inv * t * geom.cy + t * t * geom.y2;
        ctx.save();
        ctx.fillStyle = "#ffffff";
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
      const bw = geom.badgeW;
      const bh = geom.badgeH;
      const bx = geom.midX - bw * 0.5;
      const by = geom.midY - bh * 0.5;
      ctx.fillStyle = opts.isHovered ? strokeColor : "#faf5ea";
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.8;
      this.roundRect(ctx, bx, by, bw, bh, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = opts.isHovered ? "#ffffff" : strokeColor;
      ctx.font = "700 9.5px SpaceMono, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const prefix = opts.evalStatus === "exact" ? "\u2713 " : opts.evalStatus === "partial" ? "~ " : opts.evalStatus === "wrong" ? "\xD7 " : "";
      ctx.fillText(prefix + roleCfg.short, geom.midX, geom.midY + 0.5);
      ctx.restore();
    }
    drawDragPreview(fromR, tx, ty, snapped, time) {
      const ctx = this.ctx;
      ctx.save();
      ctx.strokeStyle = snapped ? "#246b73" : "#b6862c";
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
      this.drawArrowHead(tx, ty, angle, 11, snapped ? "#246b73" : "#b6862c");
      ctx.restore();
    }
    drawNode(nr, opts) {
      const ctx = this.ctx;
      const cat = CATEGORY_COLORS[nr.node.category];
      const x = nr.cx - nr.w * 0.5;
      const y = nr.cy - nr.h * 0.5;
      ctx.save();
      if (opts.replayState === "dim") {
        ctx.globalAlpha = 0.3;
      }
      if (opts.isSnapTarget || opts.isHighlighted || opts.replayState === "source" || opts.replayState === "target") {
        const pulse = 0.5 + 0.5 * Math.sin(opts.time * 6);
        const ringColor = opts.replayState === "source" ? "#b6862c" : opts.replayState === "target" ? "#246b73" : opts.isSnapTarget ? "#246b73" : "#b6862c";
        ctx.save();
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.4 + 0.45 * pulse;
        this.roundRect(ctx, x - 5 - pulse * 3, y - 5 - pulse * 3, nr.w + 10 + pulse * 6, nr.h + 10 + pulse * 6, 13);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.shadowColor = "rgba(28, 36, 43, 0.16)";
      ctx.shadowBlur = opts.isHovered || opts.isSelected ? 16 : 9;
      ctx.shadowOffsetY = opts.isHovered ? 5 : 3;
      ctx.fillStyle = opts.isSelected ? "#fffdf8" : "#faf5ea";
      ctx.strokeStyle = opts.isSelected || opts.isHovered ? cat.accent : "#8c7a5f";
      ctx.lineWidth = opts.isSelected || opts.isHovered ? 2.4 : 1.6;
      this.roundRect(ctx, x, y, nr.w, nr.h, 9);
      ctx.fill();
      ctx.restore();
      ctx.stroke();
      ctx.save();
      ctx.fillStyle = cat.accent;
      this.roundRect(ctx, x + 1, y + 1, 6, nr.h - 2, 4);
      ctx.fill();
      ctx.restore();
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
      const textX = emblemX + emblemSize + 8;
      const maxTextW = nr.w - (textX - x) - 10;
      ctx.fillStyle = cat.accent;
      ctx.font = "700 9px SpaceMono, monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(cat.label, textX, y + 11);
      ctx.fillStyle = "#1c242b";
      const fontSize = nr.w < 135 ? 11 : 12.5;
      ctx.font = `700 ${fontSize}px Spectral, Georgia, serif`;
      this.drawWrappedText(ctx, nr.node.label, textX, y + 25, maxTextW, fontSize * 1.18, 2);
      if (opts.isHovered || opts.isSelected) {
        ctx.fillStyle = "#b6862c";
        ctx.strokeStyle = "#1c242b";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x + nr.w, nr.cy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
    drawWrappedText(ctx, text, x, y, maxW, lineH, maxLines) {
      const words = text.split(" ");
      const lines = [];
      let current = "";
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
    drawArrowHead(x, y, angle, size, color) {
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
    roundRect(ctx, x, y, w, h, r) {
      const rad = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    }
  };

  // src/data/cases.ts
  var HISTORICAL_CASES = [
    {
      id: "printing-press",
      code: "CASE 01 // 1450\u20131550",
      shortTitle: "Case 1: Press",
      title: "The Printing Press, Trade Routes & Literacy",
      eraLabel: "1450 \u2013 1550 CE",
      durationSeconds: 90,
      passage: [
        { text: "In the mid-fifteenth century, " },
        { text: "Master Printers", nodeId: "master_printers" },
        { text: " adapted screw-press mechanics and reusable metal type to build the " },
        { text: "Movable-Type Press", nodeId: "printing_press" },
        { text: ", a breakthrough that slashed the cost of reproducing books. Along bustling " },
        { text: "River & Sea Trade Routes", nodeId: "trade_routes" },
        { text: ", " },
        { text: "Traveling Merchants", nodeId: "merchants" },
        { text: " shipped crates of affordable pamphlets and almanacs from workshop towns to distant ports, turning local print runs into continent-wide circulation. As inexpensive texts flooded urban stalls, " },
        { text: "Vernacular Literacy", nodeId: "literacy" },
        { text: " surged among artisans and shopkeepers who had never studied classical Latin. Yet this rapid circulation of ideas also sparked " },
        { text: "Unauthorized Pamphlet Wars", nodeId: "pamphlet_wars" },
        { text: ", as rival towns printed competing broadsides faster than city councils could inspect or regulate them." }
      ],
      nodes: [
        {
          id: "master_printers",
          label: "Master Printers",
          shortLabel: "Printers",
          category: "person",
          eraTag: "ARTISANS",
          nx: 0.12,
          ny: 0.25,
          quote: "\u201CMaster Printers adapted screw-press mechanics and reusable metal type to build the Movable-Type Press.\u201D"
        },
        {
          id: "printing_press",
          label: "Movable-Type Press",
          shortLabel: "Press",
          category: "event",
          eraTag: "INNOVATION",
          nx: 0.48,
          ny: 0.23,
          quote: "\u201CA breakthrough that slashed the cost of reproducing books.\u201D"
        },
        {
          id: "merchants",
          label: "Traveling Merchants",
          shortLabel: "Merchants",
          category: "person",
          eraTag: "TRADERS",
          nx: 0.12,
          ny: 0.74,
          quote: "\u201CTraveling Merchants shipped crates of affordable pamphlets and almanacs from workshop towns to distant ports.\u201D"
        },
        {
          id: "trade_routes",
          label: "River & Sea Routes",
          shortLabel: "Trade Routes",
          category: "event",
          eraTag: "NETWORK",
          nx: 0.48,
          ny: 0.74,
          quote: "\u201CAlong bustling River & Sea Trade Routes... turning local print runs into continent-wide circulation.\u201D"
        },
        {
          id: "literacy",
          label: "Vernacular Literacy",
          shortLabel: "Literacy",
          category: "idea",
          eraTag: "SHIFT",
          nx: 0.86,
          ny: 0.34,
          quote: "\u201CVernacular Literacy surged among artisans and shopkeepers who had never studied classical Latin.\u201D"
        },
        {
          id: "pamphlet_wars",
          label: "Pamphlet Wars",
          shortLabel: "Pamphlets",
          category: "idea",
          eraTag: "RIPPLE",
          nx: 0.86,
          ny: 0.74,
          quote: "\u201CSparked Unauthorized Pamphlet Wars, as rival towns printed competing broadsides faster than city councils could regulate.\u201D"
        }
      ],
      canonicalLinks: [
        {
          id: "c1-1",
          from: "master_printers",
          to: "printing_press",
          role: "catalyst",
          step: 1,
          explanation: "Master Printers sparked the Movable-Type Press by combining screw-press mechanics with metal type.",
          quote: "\u201CMaster Printers adapted screw-press mechanics and reusable metal type to build the Movable-Type Press.\u201D"
        },
        {
          id: "c1-2",
          from: "printing_press",
          to: "literacy",
          role: "catalyst",
          step: 2,
          explanation: "Affordable printed books directly opened reading in everyday languages to artisans and shopkeepers.",
          quote: "\u201CSlashed the cost of reproducing books... Vernacular Literacy surged among artisans and shopkeepers.\u201D"
        },
        {
          id: "c1-3",
          from: "merchants",
          to: "trade_routes",
          role: "accelerant",
          step: 2,
          explanation: "Traveling Merchants amplified Trade Routes by carrying crates of cheap pamphlets to distant ports.",
          quote: "\u201CTraveling Merchants shipped crates of affordable pamphlets and almanacs... to distant ports.\u201D"
        },
        {
          id: "c1-4",
          from: "trade_routes",
          to: "literacy",
          role: "accelerant",
          step: 3,
          explanation: "Continent-wide Trade Routes accelerated Vernacular Literacy far beyond the original printing towns.",
          quote: "\u201CTurning local print runs into continent-wide circulation... inexpensive texts flooded urban stalls.\u201D"
        },
        {
          id: "c1-5",
          from: "literacy",
          to: "pamphlet_wars",
          role: "consequence",
          step: 4,
          explanation: "Surging literacy unexpectedly fueled unregulated Pamphlet Wars faster than city councils could monitor.",
          quote: "\u201CThis rapid circulation of ideas also sparked Unauthorized Pamphlet Wars.\u201D"
        }
      ],
      alternateLinks: [
        {
          id: "c1-alt-1",
          from: "printing_press",
          to: "pamphlet_wars",
          role: "consequence",
          step: 4,
          explanation: "Cheap, rapid printing directly enabled competing broadsides that outpaced city regulators.",
          quote: "\u201CRival towns printed competing broadsides faster than city councils could inspect or regulate them.\u201D",
          isBonusAlternate: true
        },
        {
          id: "c1-alt-2",
          from: "printing_press",
          to: "trade_routes",
          role: "accelerant",
          step: 2,
          explanation: "High-volume book production gave merchants lightweight, high-demand cargo for shipping routes.",
          quote: "\u201CCrates of affordable pamphlets and almanacs... turning local print runs into continent-wide circulation.\u201D",
          isBonusAlternate: true
        }
      ]
    },
    {
      id: "oceanic-exchange",
      code: "CASE 02 // 1500\u20131700",
      shortTitle: "Case 2: Crops",
      title: "The Oceanic Exchange & Agricultural Shifts",
      eraLabel: "1500 \u2013 1700 CE",
      durationSeconds: 90,
      passage: [
        { text: "When " },
        { text: "Oceanic Navigators", nodeId: "navigators" },
        { text: " charted steady wind gyres across the Atlantic, they opened the " },
        { text: "Transatlantic Exchange", nodeId: "exchange" },
        { text: ", connecting eastern and western hemispheres for the first time in millennia. " },
        { text: "Botanists & Planters", nodeId: "botanists" },
        { text: " actively cataloged and adapted hardy Andean potatoes and maize through " },
        { text: "Crop Transplanting", nodeId: "crop_transplanting" },
        { text: ", multiplying calories harvested per acre across temperate soils. As food supplies stabilized, a " },
        { text: "Population Boom", nodeId: "population_boom" },
        { text: " swept through formerly famine-prone provinces, transforming rural villages into dense market towns. However, relying heavily on single high-yield staples also created " },
        { text: "Monoculture Risk", nodeId: "monoculture" },
        { text: ", leaving entire farming regions vulnerable when unfamiliar crop blights later crossed those same shipping lanes." }
      ],
      nodes: [
        {
          id: "navigators",
          label: "Oceanic Navigators",
          shortLabel: "Navigators",
          category: "person",
          eraTag: "MARINERS",
          nx: 0.12,
          ny: 0.25,
          quote: "\u201COceanic Navigators charted steady wind gyres across the Atlantic, opening the Transatlantic Exchange.\u201D"
        },
        {
          id: "exchange",
          label: "Transatlantic Exchange",
          shortLabel: "Exchange",
          category: "event",
          eraTag: "CONTACT",
          nx: 0.48,
          ny: 0.23,
          quote: "\u201CConnecting eastern and western hemispheres for the first time in millennia.\u201D"
        },
        {
          id: "botanists",
          label: "Botanists & Planters",
          shortLabel: "Botanists",
          category: "person",
          eraTag: "SCHOLARS",
          nx: 0.12,
          ny: 0.74,
          quote: "\u201CBotanists & Planters actively cataloged and adapted hardy Andean potatoes and maize.\u201D"
        },
        {
          id: "crop_transplanting",
          label: "Crop Transplanting",
          shortLabel: "Crops",
          category: "idea",
          eraTag: "AGRONOMY",
          nx: 0.48,
          ny: 0.74,
          quote: "\u201CMultiplying calories harvested per acre across temperate soils.\u201D"
        },
        {
          id: "population_boom",
          label: "Population Boom",
          shortLabel: "Population",
          category: "event",
          eraTag: "GROWTH",
          nx: 0.86,
          ny: 0.34,
          quote: "\u201CA Population Boom swept through formerly famine-prone provinces, transforming rural villages.\u201D"
        },
        {
          id: "monoculture",
          label: "Monoculture Risk",
          shortLabel: "Monoculture",
          category: "idea",
          eraTag: "RIPPLE",
          nx: 0.86,
          ny: 0.74,
          quote: "\u201CRelying heavily on single high-yield staples left entire regions vulnerable when crop blights crossed shipping lanes.\u201D"
        }
      ],
      canonicalLinks: [
        {
          id: "c2-1",
          from: "navigators",
          to: "exchange",
          role: "catalyst",
          step: 1,
          explanation: "Oceanic Navigators sparked the Transatlantic Exchange by charting reliable Atlantic wind gyres.",
          quote: "\u201COceanic Navigators charted steady wind gyres across the Atlantic, they opened the Transatlantic Exchange.\u201D"
        },
        {
          id: "c2-2",
          from: "exchange",
          to: "crop_transplanting",
          role: "catalyst",
          step: 2,
          explanation: "Hemispheric contact introduced potatoes and maize to regions that had never grown them before.",
          quote: "\u201COpened the Transatlantic Exchange... adapted hardy Andean potatoes and maize.\u201D"
        },
        {
          id: "c2-3",
          from: "botanists",
          to: "crop_transplanting",
          role: "accelerant",
          step: 2,
          explanation: "Botanists & Planters accelerated Crop Transplanting by cataloging and adapting plants to local soils.",
          quote: "\u201CBotanists & Planters actively cataloged and adapted hardy Andean potatoes and maize.\u201D"
        },
        {
          id: "c2-4",
          from: "crop_transplanting",
          to: "population_boom",
          role: "accelerant",
          step: 3,
          explanation: "Higher calories per acre stabilized harvests and amplified population growth across temperate regions.",
          quote: "\u201CMultiplying calories harvested per acre... a Population Boom swept through formerly famine-prone provinces.\u201D"
        },
        {
          id: "c2-5",
          from: "crop_transplanting",
          to: "monoculture",
          role: "consequence",
          step: 4,
          explanation: "Depending on a single high-yield staple unexpectedly created severe vulnerability to blights.",
          quote: "\u201CRelying heavily on single high-yield staples also created Monoculture Risk.\u201D"
        }
      ],
      alternateLinks: [
        {
          id: "c2-alt-1",
          from: "exchange",
          to: "monoculture",
          role: "consequence",
          step: 4,
          explanation: "The same shipping lanes that carried crops also carried unfamiliar blights across oceans.",
          quote: "\u201CWhen unfamiliar crop blights later crossed those same shipping lanes.\u201D",
          isBonusAlternate: true
        }
      ]
    },
    {
      id: "industrial-loom",
      code: "CASE 03 // 1760\u20131840",
      shortTitle: "Case 3: Loom",
      title: "The Mechanized Loom & Urbanization",
      eraLabel: "1760 \u2013 1840 CE",
      durationSeconds: 90,
      passage: [
        { text: "Seeking faster cloth production, " },
        { text: "Textile Engineers", nodeId: "engineers" },
        { text: " paired waterwheels and steam boilers with the " },
        { text: "Power Loom Mills", nodeId: "power_loom" },
        { text: ", shifting weaving out of home cottages into centralized factory floors. " },
        { text: "Canal & Rail Builders", nodeId: "rail_builders" },
        { text: " rapidly linked coalfields to mill districts, rushing raw cotton in and finished bolts of cloth out at unprecedented speed. Drawn by the " },
        { text: "Factory Wage System", nodeId: "wage_system" },
        { text: ", thousands of rural families relocated, driving rapid " },
        { text: "Mill-Town Urbanization", nodeId: "urbanization" },
        { text: " along industrial rivers. Yet the sudden crowding of coal smoke and packed tenements triggered " },
        { text: "Urban Health Crises", nodeId: "health_crises" },
        { text: ", eventually pushing cities to invent modern sanitation and clean-water networks." }
      ],
      nodes: [
        {
          id: "engineers",
          label: "Textile Engineers",
          shortLabel: "Engineers",
          category: "person",
          eraTag: "INVENTORS",
          nx: 0.12,
          ny: 0.25,
          quote: "\u201CTextile Engineers paired waterwheels and steam boilers with the Power Loom Mills.\u201D"
        },
        {
          id: "power_loom",
          label: "Power Loom Mills",
          shortLabel: "Power Loom",
          category: "event",
          eraTag: "INDUSTRY",
          nx: 0.48,
          ny: 0.23,
          quote: "\u201CShifting weaving out of home cottages into centralized factory floors.\u201D"
        },
        {
          id: "rail_builders",
          label: "Canal & Rail Builders",
          shortLabel: "Rail Builders",
          category: "person",
          eraTag: "TRANSIT",
          nx: 0.12,
          ny: 0.74,
          quote: "\u201CCanal & Rail Builders rapidly linked coalfields to mill districts, rushing cotton in and cloth out.\u201D"
        },
        {
          id: "wage_system",
          label: "Factory Wage System",
          shortLabel: "Wages",
          category: "idea",
          eraTag: "ECONOMY",
          nx: 0.48,
          ny: 0.74,
          quote: "\u201CDrawn by the Factory Wage System, thousands of rural families relocated.\u201D"
        },
        {
          id: "urbanization",
          label: "Mill-Town Urbanization",
          shortLabel: "Urbanization",
          category: "event",
          eraTag: "CITIES",
          nx: 0.86,
          ny: 0.34,
          quote: "\u201CDriving rapid Mill-Town Urbanization along industrial rivers.\u201D"
        },
        {
          id: "health_crises",
          label: "Urban Health Crises",
          shortLabel: "Health Crises",
          category: "idea",
          eraTag: "RIPPLE",
          nx: 0.86,
          ny: 0.74,
          quote: "\u201CSudden crowding of coal smoke and packed tenements triggered Urban Health Crises.\u201D"
        }
      ],
      canonicalLinks: [
        {
          id: "c3-1",
          from: "engineers",
          to: "power_loom",
          role: "catalyst",
          step: 1,
          explanation: "Textile Engineers sparked Power Loom Mills by pairing steam boilers with mechanized looms.",
          quote: "\u201CTextile Engineers paired waterwheels and steam boilers with the Power Loom Mills.\u201D"
        },
        {
          id: "c3-2",
          from: "power_loom",
          to: "wage_system",
          role: "catalyst",
          step: 2,
          explanation: "Centralized factory floors replaced cottage weaving with the Factory Wage System.",
          quote: "\u201CShifting weaving out of home cottages into centralized factory floors... Factory Wage System.\u201D"
        },
        {
          id: "c3-3",
          from: "rail_builders",
          to: "power_loom",
          role: "accelerant",
          step: 2,
          explanation: "Canal & Rail Builders accelerated mill output by rushing coal and raw cotton to factory districts.",
          quote: "\u201CCanal & Rail Builders rapidly linked coalfields to mill districts, rushing raw cotton in.\u201D"
        },
        {
          id: "c3-4",
          from: "wage_system",
          to: "urbanization",
          role: "accelerant",
          step: 3,
          explanation: "Steady factory wages pulled thousands of rural families into rapidly growing riverfront mill towns.",
          quote: "\u201CDrawn by the Factory Wage System, thousands of rural families relocated, driving rapid Mill-Town Urbanization.\u201D"
        },
        {
          id: "c3-5",
          from: "urbanization",
          to: "health_crises",
          role: "consequence",
          step: 4,
          explanation: "Rapid, dense urbanization unexpectedly produced crowded tenements, coal smoke, and public health crises.",
          quote: "\u201CSudden crowding of coal smoke and packed tenements triggered Urban Health Crises.\u201D"
        }
      ],
      alternateLinks: [
        {
          id: "c3-alt-1",
          from: "power_loom",
          to: "health_crises",
          role: "consequence",
          step: 4,
          explanation: "Coal-powered mills concentrated smoke and factory crowding into residential districts.",
          quote: "\u201CSudden crowding of coal smoke and packed tenements triggered Urban Health Crises.\u201D",
          isBonusAlternate: true
        }
      ]
    }
  ];

  // src/gameController.ts
  var GameController = class {
    renderer;
    audio;
    canvas;
    stageEl;
    // DOM elements
    caseTabsEl;
    caseCodeEl;
    caseTitleEl;
    passageBodyEl;
    linksCounterEl;
    timerDisplayEl;
    lockBtnEl;
    muteBtnEl;
    boardBannerEl;
    tooltipEl;
    qtNameEl;
    qtCatEl;
    qtQuoteEl;
    popoverEl;
    rpPairEl;
    rpDeleteBtn;
    replayCaptionEl;
    rcStepEl;
    rcRoleEl;
    rcTextEl;
    scoreDrawerEl;
    sdRankEl;
    sdScoreEl;
    sdExactEl;
    sdPartialEl;
    sdMissedEl;
    sdListEl;
    sdReplayBtn;
    sdRetryBtn;
    sdNextBtn;
    sdCloseBtn;
    titleOverlayEl;
    startBtnEl;
    controlsHintEl;
    // Game State
    screen = "title";
    caseIndex = 0;
    links = [];
    timeRemaining = 90;
    lastWholeSecond = 90;
    locked = false;
    paused = false;
    result = null;
    bestScores = {};
    simTime = 0;
    nextLinkSeq = 1;
    // Interaction State
    hoveredNodeId = null;
    selectedNodeId = null;
    highlightedNodeId = null;
    hoveredLinkId = null;
    activePopoverLinkId = null;
    dragFromId = null;
    dragStartPos = null;
    dragPointer = null;
    dragSnapTargetId = null;
    isDraggingWire = false;
    // Replay State
    replay = {
      active: false,
      steps: [],
      currentIndex: 0,
      stepElapsed: 0,
      stepDuration: 2.6
    };
    rafId = 0;
    lastFrameTs = 0;
    constructor(canvas, assets) {
      this.canvas = canvas;
      this.stageEl = document.getElementById("board-stage");
      this.renderer = new BoardRenderer(canvas, assets);
      this.audio = new DocumentaryAudio();
      this.caseTabsEl = document.getElementById("case-tabs");
      this.caseCodeEl = document.getElementById("case-code");
      this.caseTitleEl = document.getElementById("case-title");
      this.passageBodyEl = document.getElementById("passage-body");
      this.linksCounterEl = document.getElementById("links-counter");
      this.timerDisplayEl = document.getElementById("timer-display");
      this.lockBtnEl = document.getElementById("lock-btn");
      this.muteBtnEl = document.getElementById("mute-btn");
      this.boardBannerEl = document.getElementById("board-banner");
      this.tooltipEl = document.getElementById("quote-tooltip");
      this.qtNameEl = document.getElementById("qt-name");
      this.qtCatEl = document.getElementById("qt-cat");
      this.qtQuoteEl = document.getElementById("qt-quote");
      this.popoverEl = document.getElementById("role-popover");
      this.rpPairEl = document.getElementById("rp-pair");
      this.rpDeleteBtn = document.getElementById("rp-delete-btn");
      this.replayCaptionEl = document.getElementById("replay-caption");
      this.rcStepEl = document.getElementById("rc-step");
      this.rcRoleEl = document.getElementById("rc-role");
      this.rcTextEl = document.getElementById("rc-text");
      this.scoreDrawerEl = document.getElementById("score-drawer");
      this.sdRankEl = document.getElementById("sd-rank");
      this.sdScoreEl = document.getElementById("sd-score");
      this.sdExactEl = document.getElementById("sd-exact");
      this.sdPartialEl = document.getElementById("sd-partial");
      this.sdMissedEl = document.getElementById("sd-missed");
      this.sdListEl = document.getElementById("sd-list");
      this.sdReplayBtn = document.getElementById("sd-replay-btn");
      this.sdRetryBtn = document.getElementById("sd-retry-btn");
      this.sdNextBtn = document.getElementById("sd-next-btn");
      this.sdCloseBtn = document.getElementById("sd-close-btn");
      this.titleOverlayEl = document.getElementById("title-overlay");
      this.startBtnEl = document.getElementById("start-btn");
      this.controlsHintEl = document.getElementById("controls-hint");
      this.initControlCopy();
      this.buildCaseTabs();
      this.bindEvents();
      this.loadSavedProgress();
      this.loadCase(0, false);
      this.handleResize();
      this.startLoop();
    }
    refreshAssets(assets) {
      this.renderer.refreshAssets(assets);
    }
    initControlCopy() {
      const isCoarse = window.matchMedia("(pointer: coarse)").matches;
      if (isCoarse) {
        this.controlsHintEl.textContent = "Drag or tap two nodes to wire an arrow. Tap any arrow badge to tag or remove.";
      }
    }
    async loadSavedProgress() {
      const saved = await loadState("cause_chain_progress_v1", { bestScores: {} });
      if (saved && saved.bestScores) {
        this.bestScores = saved.bestScores;
      }
    }
    saveProgress() {
      void saveState("cause_chain_progress_v1", { bestScores: this.bestScores });
    }
    get currentCase() {
      return HISTORICAL_CASES[this.caseIndex];
    }
    buildCaseTabs() {
      this.caseTabsEl.innerHTML = "";
      HISTORICAL_CASES.forEach((c, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "case-tab" + (idx === this.caseIndex ? " active" : "");
        btn.textContent = c.shortTitle;
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.audio.playNodeClick();
          if (this.screen === "title") {
            this.titleOverlayEl.classList.add("hidden");
          }
          this.loadCase(idx, true);
        });
        this.caseTabsEl.appendChild(btn);
      });
    }
    bindEvents() {
      window.addEventListener("resize", () => this.handleResize());
      this.startBtnEl.addEventListener("click", () => this.startGame());
      this.titleOverlayEl.addEventListener("click", (e) => {
        if (e.target === this.titleOverlayEl) {
          this.startGame();
        }
      });
      this.lockBtnEl.addEventListener("click", () => {
        if (this.screen === "playing" && !this.locked) {
          this.lockBoard();
        } else if (this.locked && this.result) {
          this.scoreDrawerEl.classList.toggle("open");
        }
      });
      this.muteBtnEl.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.muteBtnEl.textContent = muted ? "MUTE" : "AUDIO";
      });
      this.popoverEl.querySelectorAll(".rp-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const role = btn.dataset.role;
          if (this.activePopoverLinkId && !this.locked) {
            const link = this.links.find((l) => l.id === this.activePopoverLinkId);
            if (link) {
              link.role = role;
              this.audio.playTagSelect(role);
              this.closePopover();
              this.updateHud();
            }
          }
        });
      });
      this.rpDeleteBtn.addEventListener("click", () => {
        if (this.activePopoverLinkId && !this.locked) {
          this.links = this.links.filter((l) => l.id !== this.activePopoverLinkId);
          this.audio.playDelete();
          this.closePopover();
          this.updateHud();
        }
      });
      this.sdReplayBtn.addEventListener("click", () => this.triggerReplay());
      this.sdRetryBtn.addEventListener("click", () => {
        this.audio.playNodeClick();
        this.loadCase(this.caseIndex, true);
      });
      this.sdNextBtn.addEventListener("click", () => {
        this.audio.playNodeClick();
        const nextIdx = (this.caseIndex + 1) % HISTORICAL_CASES.length;
        this.loadCase(nextIdx, true);
      });
      this.sdCloseBtn.addEventListener("click", () => {
        this.scoreDrawerEl.classList.remove("open");
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          this.closePopover();
          this.selectedNodeId = null;
          this.hideTooltip();
        } else if (e.key === "Enter" && this.screen === "title") {
          this.startGame();
        }
      });
      this.canvas.addEventListener("pointerdown", (e) => this.onPointerDown(e));
      window.addEventListener("pointermove", (e) => this.onPointerMove(e));
      window.addEventListener("pointerup", (e) => this.onPointerUp(e));
    }
    startGame() {
      this.audio.unlockAndStartBgm();
      this.audio.playNodeClick();
      this.titleOverlayEl.classList.add("hidden");
      document.getElementById("app")?.classList.remove("on-title");
      if (this.screen === "title") {
        this.screen = "playing";
        this.updateHud();
      }
    }
    loadCase(index, startPlaying = true) {
      this.caseIndex = Math.max(0, Math.min(HISTORICAL_CASES.length - 1, index));
      this.links = [];
      this.timeRemaining = this.currentCase.durationSeconds;
      this.lastWholeSecond = Math.ceil(this.timeRemaining);
      this.locked = false;
      this.result = null;
      this.selectedNodeId = null;
      this.hoveredNodeId = null;
      this.highlightedNodeId = null;
      this.hoveredLinkId = null;
      this.dragFromId = null;
      this.dragPointer = null;
      this.dragSnapTargetId = null;
      this.isDraggingWire = false;
      this.replay.active = false;
      this.replay.steps = [];
      this.replay.currentIndex = 0;
      if (startPlaying) {
        this.screen = "playing";
        this.titleOverlayEl.classList.add("hidden");
        document.getElementById("app")?.classList.remove("on-title");
      } else {
        document.getElementById("app")?.classList.add("on-title");
      }
      this.closePopover();
      this.hideTooltip();
      this.replayCaptionEl.classList.remove("active");
      this.scoreDrawerEl.classList.remove("open");
      this.boardBannerEl.classList.remove("hidden");
      this.boardBannerEl.textContent = "Drag from one node to another to trace a causal link \u2014 map 3+ valid links to unlock Timeline Replay.";
      const tabs = this.caseTabsEl.querySelectorAll(".case-tab");
      tabs.forEach((t, i) => t.classList.toggle("active", i === this.caseIndex));
      this.caseCodeEl.textContent = this.currentCase.code;
      this.caseTitleEl.textContent = this.currentCase.title;
      this.renderPassage();
      this.updateHud();
    }
    renderPassage() {
      this.passageBodyEl.innerHTML = "";
      const p = document.createElement("p");
      for (const seg of this.currentCase.passage) {
        if (seg.nodeId) {
          const node = this.currentCase.nodes.find((n) => n.id === seg.nodeId);
          const span = document.createElement("span");
          span.className = "evidence-phrase";
          span.dataset.nodeId = seg.nodeId;
          if (node) span.dataset.cat = node.category;
          span.textContent = seg.text;
          span.addEventListener("mouseenter", () => {
            this.highlightedNodeId = seg.nodeId;
          });
          span.addEventListener("mouseleave", () => {
            if (this.highlightedNodeId === seg.nodeId) this.highlightedNodeId = null;
          });
          span.addEventListener("click", () => {
            this.audio.unlockAndStartBgm();
            this.audio.playNodeClick();
            this.highlightedNodeId = seg.nodeId;
            const nr = this.renderer.nodeRects.find((r) => r.node.id === seg.nodeId);
            if (nr) {
              this.showTooltip(nr.node, nr.cx, nr.cy - nr.h * 0.5);
            }
          });
          p.appendChild(span);
        } else {
          p.appendChild(document.createTextNode(seg.text));
        }
      }
      this.passageBodyEl.appendChild(p);
    }
    highlightPassagePhrase(nodeId) {
      this.passageBodyEl.querySelectorAll(".evidence-phrase").forEach((el) => {
        el.classList.toggle("highlighted", nodeId !== null && el.dataset.nodeId === nodeId);
      });
    }
    handleResize() {
      const rect = this.stageEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        this.renderer.resize(rect.width, rect.height);
      }
    }
    getCanvasPoint(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }
    onPointerDown(e) {
      if (this.screen === "title") return;
      this.audio.unlockAndStartBgm();
      const pt = this.getCanvasPoint(e);
      const hitNode = this.renderer.hitTestNode(pt.x, pt.y);
      const hitLink = !hitNode ? this.renderer.hitTestLink(pt.x, pt.y) : null;
      if (this.locked) {
        if (hitNode) {
          this.audio.playNodeClick();
          const nr = this.renderer.nodeRects.find((r) => r.node.id === hitNode.id);
          if (nr) this.showTooltip(hitNode, nr.cx, nr.cy - nr.h * 0.5);
        } else {
          this.hideTooltip();
        }
        return;
      }
      if (hitLink) {
        this.audio.playNodeClick();
        this.selectedNodeId = null;
        this.hideTooltip();
        this.openPopoverForLink(hitLink);
        return;
      }
      this.closePopover();
      if (hitNode) {
        this.dragFromId = hitNode.id;
        this.dragStartPos = pt;
        this.dragPointer = pt;
        this.dragSnapTargetId = null;
        this.isDraggingWire = false;
        this.audio.playNodeClick();
        const nr = this.renderer.nodeRects.find((r) => r.node.id === hitNode.id);
        if (nr) this.showTooltip(hitNode, nr.cx, nr.cy - nr.h * 0.5);
        this.highlightPassagePhrase(hitNode.id);
        return;
      }
      this.selectedNodeId = null;
      this.hideTooltip();
      this.highlightPassagePhrase(null);
    }
    onPointerMove(e) {
      const pt = this.getCanvasPoint(e);
      const rect = this.canvas.getBoundingClientRect();
      const inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
      if (this.dragFromId && this.dragStartPos && !this.locked) {
        this.dragPointer = pt;
        const dist = Math.hypot(pt.x - this.dragStartPos.x, pt.y - this.dragStartPos.y);
        if (dist > 12 && !this.isDraggingWire) {
          this.isDraggingWire = true;
          this.hideTooltip();
          this.audio.playWireStart();
        }
        if (this.isDraggingWire) {
          const target = this.renderer.hitTestNode(pt.x, pt.y);
          this.dragSnapTargetId = target && target.id !== this.dragFromId ? target.id : null;
          this.canvas.style.cursor = "grabbing";
        }
        return;
      }
      if (!inside) {
        if (this.hoveredNodeId) {
          this.hoveredNodeId = null;
          this.highlightPassagePhrase(null);
        }
        this.hoveredLinkId = null;
        return;
      }
      const hitNode = this.renderer.hitTestNode(pt.x, pt.y);
      const hitLink = !hitNode ? this.renderer.hitTestLink(pt.x, pt.y) : null;
      this.hoveredLinkId = hitLink ? hitLink.id : null;
      if (hitNode) {
        if (this.hoveredNodeId !== hitNode.id) {
          this.hoveredNodeId = hitNode.id;
          this.highlightPassagePhrase(hitNode.id);
          if (!this.activePopoverLinkId && !this.replay.active) {
            const nr = this.renderer.nodeRects.find((r) => r.node.id === hitNode.id);
            if (nr) this.showTooltip(hitNode, nr.cx, nr.cy - nr.h * 0.5);
          }
        }
        this.canvas.style.cursor = this.locked ? "pointer" : "grab";
      } else {
        if (this.hoveredNodeId) {
          this.hoveredNodeId = null;
          this.highlightPassagePhrase(null);
          if (!this.selectedNodeId) this.hideTooltip();
        }
        this.canvas.style.cursor = hitLink && !this.locked ? "pointer" : "default";
      }
    }
    onPointerUp(e) {
      if (!this.dragFromId) return;
      const fromId = this.dragFromId;
      const wasDragging = this.isDraggingWire;
      const pt = this.getCanvasPoint(e);
      const targetNode = this.renderer.hitTestNode(pt.x, pt.y);
      this.dragFromId = null;
      this.dragStartPos = null;
      this.dragPointer = null;
      this.dragSnapTargetId = null;
      this.isDraggingWire = false;
      this.canvas.style.cursor = "default";
      if (this.locked) return;
      if (wasDragging) {
        if (targetNode && targetNode.id !== fromId) {
          const created = this.createOrSelectLink(fromId, targetNode.id, "catalyst");
          if (created) {
            this.openPopoverForLink(created);
          }
        }
        this.selectedNodeId = null;
      } else {
        if (this.selectedNodeId && this.selectedNodeId !== fromId) {
          const created = this.createOrSelectLink(this.selectedNodeId, fromId, "catalyst");
          this.selectedNodeId = null;
          if (created) {
            this.openPopoverForLink(created);
          }
        } else if (this.selectedNodeId === fromId) {
          this.selectedNodeId = null;
        } else {
          this.selectedNodeId = fromId;
        }
      }
    }
    addLink(fromId, toId, role) {
      if (this.locked || fromId === toId) return false;
      const validFrom = this.currentCase.nodes.some((n) => n.id === fromId);
      const validTo = this.currentCase.nodes.some((n) => n.id === toId);
      if (!validFrom || !validTo) return false;
      const existing = this.links.find((l) => l.from === fromId && l.to === toId);
      if (existing) {
        existing.role = role;
        this.updateHud();
        return true;
      }
      this.links.push({
        id: `link-${this.nextLinkSeq++}`,
        from: fromId,
        to: toId,
        role
      });
      this.updateHud();
      return true;
    }
    createOrSelectLink(fromId, toId, defaultRole) {
      const existing = this.links.find((l) => l.from === fromId && l.to === toId);
      if (existing) {
        this.audio.playWireSnap();
        return existing;
      }
      const newLink = {
        id: `link-${this.nextLinkSeq++}`,
        from: fromId,
        to: toId,
        role: defaultRole
      };
      this.links.push(newLink);
      this.audio.playWireSnap();
      this.boardBannerEl.classList.add("hidden");
      this.updateHud();
      return newLink;
    }
    openPopoverForLink(link) {
      this.activePopoverLinkId = link.id;
      this.hideTooltip();
      const fromNode = this.currentCase.nodes.find((n) => n.id === link.from);
      const toNode = this.currentCase.nodes.find((n) => n.id === link.to);
      this.rpPairEl.textContent = `${fromNode?.shortLabel ?? ""} \u2192 ${toNode?.shortLabel ?? ""}`;
      this.popoverEl.querySelectorAll(".rp-btn").forEach((btn) => {
        btn.classList.toggle("selected", btn.dataset.role === link.role);
      });
      this.popoverEl.classList.add("open");
      const geom = this.renderer.linkGeoms.find((g) => g.link.id === link.id);
      const stageSize = this.renderer.getSize();
      const popW = this.popoverEl.offsetWidth || 210;
      const popH = this.popoverEl.offsetHeight || 195;
      let left = (geom ? geom.midX : stageSize.width * 0.5) - popW * 0.5;
      let top = (geom ? geom.midY : stageSize.height * 0.5) + 16;
      if (top + popH > stageSize.height - 10) {
        top = (geom ? geom.midY : stageSize.height * 0.5) - popH - 16;
      }
      left = Math.max(10, Math.min(stageSize.width - popW - 10, left));
      top = Math.max(10, Math.min(stageSize.height - popH - 10, top));
      this.popoverEl.style.left = `${Math.round(left)}px`;
      this.popoverEl.style.top = `${Math.round(top)}px`;
    }
    closePopover() {
      this.activePopoverLinkId = null;
      this.popoverEl.classList.remove("open");
    }
    showTooltip(node, anchorX, anchorY) {
      this.qtNameEl.textContent = node.label;
      this.qtCatEl.textContent = node.category.toUpperCase();
      this.qtQuoteEl.textContent = node.quote;
      const stageSize = this.renderer.getSize();
      const tipW = 268;
      const tipH = 104;
      let left = anchorX - tipW * 0.5;
      let top = anchorY - tipH - 12;
      if (top < 10) {
        top = anchorY + 86;
      }
      left = Math.max(10, Math.min(stageSize.width - tipW - 10, left));
      top = Math.max(10, Math.min(stageSize.height - tipH - 10, top));
      this.tooltipEl.style.left = `${Math.round(left)}px`;
      this.tooltipEl.style.top = `${Math.round(top)}px`;
      this.tooltipEl.classList.add("visible");
    }
    hideTooltip() {
      this.tooltipEl.classList.remove("visible");
    }
    lockBoard() {
      if (this.locked) return;
      this.locked = true;
      this.closePopover();
      this.hideTooltip();
      this.selectedNodeId = null;
      this.dragFromId = null;
      this.boardBannerEl.classList.add("hidden");
      this.audio.playLockStamp();
      this.result = this.evaluateBoard();
      const prevBest = this.bestScores[this.currentCase.id] ?? 0;
      if (this.result.score > prevBest) {
        this.bestScores[this.currentCase.id] = this.result.score;
        this.saveProgress();
      }
      this.populateScoreDrawer(this.result);
      this.updateHud();
      if (this.result.replayUnlocked) {
        this.triggerReplay();
      } else {
        this.screen = "gameover";
        this.audio.playScoreReveal(false);
        this.scoreDrawerEl.classList.add("open");
      }
    }
    evaluateBoard() {
      const canonical = this.currentCase.canonicalLinks;
      const alternates = this.currentCase.alternateLinks;
      const allValid = [...canonical, ...alternates];
      const evaluations = [];
      const matchedCanonicalIds = /* @__PURE__ */ new Set();
      let score = 0;
      let exactCount = 0;
      let partialCount = 0;
      let wrongCount = 0;
      for (const pl of this.links) {
        const directMatch = allValid.find((c) => c.from === pl.from && c.to === pl.to);
        if (directMatch) {
          matchedCanonicalIds.add(directMatch.id);
          if (directMatch.role === pl.role) {
            exactCount++;
            score += 200;
            evaluations.push({
              link: pl,
              status: "exact",
              points: 200,
              expectedRole: directMatch.role,
              matchedCanonical: directMatch,
              feedback: directMatch.explanation
            });
          } else {
            partialCount++;
            score += 100;
            evaluations.push({
              link: pl,
              status: "partial",
              points: 100,
              expectedRole: directMatch.role,
              matchedCanonical: directMatch,
              feedback: `Right link! Passage evidence marks this as a ${ROLE_COLORS[directMatch.role].label}: ${directMatch.explanation}`
            });
          }
          continue;
        }
        const revMatch = allValid.find((c) => c.from === pl.to && c.to === pl.from);
        if (revMatch) {
          partialCount++;
          score += 75;
          evaluations.push({
            link: pl,
            status: "partial",
            points: 75,
            expectedRole: revMatch.role,
            matchedCanonical: revMatch,
            feedback: `Direction reversed \u2014 in the passage, the influence flows the opposite way: ${revMatch.explanation}`
          });
          continue;
        }
        wrongCount++;
        evaluations.push({
          link: pl,
          status: "wrong",
          points: 0,
          feedback: "Not directly supported as a primary causal arrow in this passage."
        });
      }
      const missedLinks = canonical.filter((c) => !matchedCanonicalIds.has(c.id));
      const maxScore = canonical.length * 200;
      const validCount = exactCount + partialCount;
      const replayUnlocked = validCount >= 3;
      let rank = "Apprentice Researcher";
      if (score >= maxScore * 0.9) rank = "Master Archivist";
      else if (score >= maxScore * 0.65) rank = "Lead Documentary Historian";
      else if (validCount >= 3) rank = "Field Researcher";
      return {
        score,
        maxScore,
        rank,
        exactCount,
        partialCount,
        wrongCount,
        validCount,
        evaluations,
        missedLinks,
        replayUnlocked
      };
    }
    triggerReplay() {
      if (!this.result || !this.result.replayUnlocked) return;
      const validSteps = this.result.evaluations.filter((ev) => ev.status === "exact" || ev.status === "partial").map((ev) => {
        const canon = ev.matchedCanonical;
        return {
          stepIndex: canon.step,
          fromId: ev.link.from,
          toId: ev.link.to,
          role: ev.link.role,
          caption: canon.explanation,
          quote: canon.quote
        };
      }).sort((a, b) => a.stepIndex - b.stepIndex);
      if (validSteps.length === 0) return;
      this.scoreDrawerEl.classList.remove("open");
      this.screen = "replaying";
      this.replay = {
        active: true,
        steps: validSteps,
        currentIndex: 0,
        stepElapsed: 0,
        stepDuration: 2.5
      };
      this.showReplayStep(0);
    }
    showReplayStep(idx) {
      const step = this.replay.steps[idx];
      if (!step) return;
      this.audio.playReplayStep(idx);
      this.rcStepEl.textContent = `TIMELINE REPLAY // STEP ${idx + 1} OF ${this.replay.steps.length}`;
      this.rcRoleEl.textContent = ROLE_COLORS[step.role].label;
      this.rcTextEl.textContent = `${step.caption} ${step.quote}`;
      this.replayCaptionEl.classList.add("active");
      this.highlightPassagePhrase(step.toId);
    }
    finishReplay() {
      this.replay.active = false;
      this.screen = "gameover";
      this.replayCaptionEl.classList.remove("active");
      this.highlightPassagePhrase(null);
      this.audio.playScoreReveal((this.result?.score ?? 0) >= (this.result?.maxScore ?? 1e3) * 0.65);
      this.scoreDrawerEl.classList.add("open");
    }
    populateScoreDrawer(res) {
      this.sdRankEl.textContent = res.rank;
      this.sdScoreEl.textContent = `${res.score} / ${res.maxScore} PTS`;
      this.sdExactEl.textContent = String(res.exactCount);
      this.sdPartialEl.textContent = String(res.partialCount);
      this.sdMissedEl.textContent = String(res.missedLinks.length);
      this.sdReplayBtn.style.display = res.replayUnlocked ? "inline-flex" : "none";
      this.sdListEl.innerHTML = "";
      const nodeLabel = (id) => this.currentCase.nodes.find((n) => n.id === id)?.shortLabel ?? id;
      for (const ev of res.evaluations) {
        const div = document.createElement("div");
        div.className = `ev-item ${ev.status}`;
        const statusText = ev.status === "exact" ? `\u2713 +${ev.points}` : ev.status === "partial" ? `~ +${ev.points}` : "\xD7 0";
        div.innerHTML = `
        <div class="ev-top">
          <span>${nodeLabel(ev.link.from)} \u2192 ${nodeLabel(ev.link.to)} (${ROLE_COLORS[ev.link.role].short})</span>
          <span>${statusText}</span>
        </div>
        <div class="ev-quote">${ev.feedback}</div>
      `;
        this.sdListEl.appendChild(div);
      }
      for (const m of res.missedLinks) {
        const div = document.createElement("div");
        div.className = "ev-item missed";
        div.innerHTML = `
        <div class="ev-top">
          <span>MISSED: ${nodeLabel(m.from)} \u2192 ${nodeLabel(m.to)} (${ROLE_COLORS[m.role].short})</span>
          <span>EVIDENCE</span>
        </div>
        <div class="ev-quote">${m.explanation}</div>
      `;
        this.sdListEl.appendChild(div);
      }
      if (res.evaluations.length === 0) {
        const note = document.createElement("div");
        note.className = "ev-item wrong";
        note.textContent = "No causal arrows were wired before the board locked. Review the missed passage links below and retry!";
        this.sdListEl.prepend(note);
      }
    }
    updateHud() {
      const target = this.currentCase.canonicalLinks.length;
      this.linksCounterEl.textContent = `LINKS ${this.links.length}/${target}`;
      const secs = Math.max(0, Math.ceil(this.timeRemaining));
      const mm = Math.floor(secs / 60);
      const ss = secs % 60;
      this.timerDisplayEl.textContent = `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
      this.timerDisplayEl.classList.toggle("timer-urgent", this.screen === "playing" && secs <= 15 && secs > 0);
      if (this.locked) {
        this.lockBtnEl.textContent = "Evidence Report";
      } else {
        this.lockBtnEl.textContent = "Lock & Score";
      }
    }
    stepSimulation(dt) {
      if (this.paused) return;
      this.simTime += dt;
      if (this.screen === "playing" && !this.locked) {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        const whole = Math.ceil(this.timeRemaining);
        if (whole !== this.lastWholeSecond) {
          this.lastWholeSecond = whole;
          if (whole <= 10 && whole > 0) {
            this.audio.playTick();
          }
          this.updateHud();
        }
        if (this.timeRemaining <= 0) {
          this.lockBoard();
        }
      } else if (this.screen === "replaying" && this.replay.active) {
        this.replay.stepElapsed += dt;
        if (this.replay.stepElapsed >= this.replay.stepDuration) {
          this.replay.stepElapsed = 0;
          this.replay.currentIndex++;
          if (this.replay.currentIndex >= this.replay.steps.length) {
            this.finishReplay();
          } else {
            this.showReplayStep(this.replay.currentIndex);
          }
        }
      }
    }
    renderFrame() {
      this.renderer.render({
        currentCase: this.currentCase,
        links: this.links,
        hoveredNodeId: this.hoveredNodeId,
        selectedNodeId: this.selectedNodeId,
        highlightedNodeId: this.highlightedNodeId,
        hoveredLinkId: this.hoveredLinkId,
        activePopoverLinkId: this.activePopoverLinkId,
        dragFromId: this.isDraggingWire ? this.dragFromId : null,
        dragPointer: this.dragPointer,
        dragSnapTargetId: this.dragSnapTargetId,
        locked: this.locked,
        result: this.result,
        replay: this.replay,
        time: this.simTime
      });
    }
    startLoop() {
      const tick = (ts) => {
        if (this.lastFrameTs === 0) this.lastFrameTs = ts;
        const dt = Math.min(0.1, Math.max(0, (ts - this.lastFrameTs) / 1e3));
        this.lastFrameTs = ts;
        this.stepSimulation(dt);
        this.renderFrame();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    getHandle() {
      const controller = this;
      return {
        get state() {
          return {
            screen: controller.screen,
            caseIndex: controller.caseIndex,
            caseId: controller.currentCase.id,
            score: controller.result?.score ?? 0,
            bestScore: controller.bestScores[controller.currentCase.id] ?? 0,
            lives: 1,
            timeRemaining: Math.round(controller.timeRemaining * 10) / 10,
            linksCount: controller.links.length,
            targetLinksCount: controller.currentCase.canonicalLinks.length,
            locked: controller.locked,
            replayActive: controller.replay.active,
            replayStep: controller.replay.currentIndex,
            player: {
              selectedNodeId: controller.selectedNodeId,
              draggingFromId: controller.dragFromId,
              links: controller.links.map((l) => ({ ...l }))
            }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / 0.05));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            controller.stepSimulation(dt);
          }
          controller.renderFrame();
        },
        pause() {
          controller.paused = true;
        },
        resume() {
          controller.paused = false;
        },
        startGame() {
          controller.startGame();
        },
        loadCase(index) {
          controller.loadCase(index, true);
        },
        addLink(fromId, toId, role) {
          return controller.addLink(fromId, toId, role);
        },
        lockBoard() {
          controller.lockBoard();
        },
        triggerReplay() {
          controller.triggerReplay();
        }
      };
    }
  };

  // src/main.ts
  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }
  async function bootstrap() {
    const canvas = document.getElementById("board-canvas");
    if (!canvas) {
      throw new Error("Missing #board-canvas element");
    }
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const initialAssets = {
      parchment: null,
      emblems: {
        person: null,
        idea: null,
        event: null
      }
    };
    const controller = new GameController(canvas, initialAssets);
    window.game = controller.getHandle();
    const [parchment, person, idea, event] = await Promise.all([
      loadImage("assets/backgrounds/parchment_tile.png"),
      loadImage("assets/sprites/emblem_person.png"),
      loadImage("assets/sprites/emblem_idea.png"),
      loadImage("assets/sprites/emblem_event.png")
    ]);
    controller.refreshAssets({
      parchment,
      emblems: { person, idea, event }
    });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => void bootstrap());
  } else {
    void bootstrap();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvYm9hcmRSZW5kZXJlci50cyIsICIuLi9zcmMvZGF0YS9jYXNlcy50cyIsICIuLi9zcmMvZ2FtZUNvbnRyb2xsZXIudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgeyBDYXVzYWxSb2xlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBEb2N1bWVudGFyeUF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBiZ21Mb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2NhdXNlX2NoYWluX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDAsXG4gICAgfSk7XG4gICAgdGhpcy5wcmVsb2FkKCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IHRoaXMubWdyLmxvYWQoeyBiZ206ICdhc3NldHMvYXVkaW8vYXJjaGl2YWxfYmdtLm1wMycgfSk7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IHJlcy5sb2FkZWQuaW5jbHVkZXMoJ2JnbScpO1xuICAgICAgaWYgKHRoaXMuYmdtTG9hZGVkICYmIHRoaXMuYmdtU3RhcnRlZCAmJiAhdGhpcy5tZ3IuaXNNdXRlZCgpKSB7XG4gICAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIHRoaXMuYmdtTG9hZGVkID0gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgaWYgKHRoaXMuYmdtTG9hZGVkICYmICF0aGlzLm1nci5pc011dGVkKCkpIHtcbiAgICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNzAwIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmIHRoaXMuYmdtTG9hZGVkICYmIHRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogMzAwIH0pO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwcml2YXRlIHRvbmUoXG4gICAgZnJlcTogbnVtYmVyLFxuICAgIGVuZEZyZXE6IG51bWJlcixcbiAgICBkdXJhdGlvbjogbnVtYmVyLFxuICAgIHR5cGU6IE9zY2lsbGF0b3JUeXBlLFxuICAgIGdhaW5QZWFrOiBudW1iZXIsXG4gICAgZGVsYXkgPSAwXG4gICk6IHZvaWQge1xuICAgIGlmICh0aGlzLm1nci5pc011dGVkKCkpIHJldHVybjtcbiAgICBjb25zdCBjdHggPSB0aGlzLm1nci5jb250ZXh0O1xuICAgIGNvbnN0IGRlc3QgPSB0aGlzLm1nci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFkZXN0KSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWUgKyBkZWxheTtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gdHlwZTtcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIG5vdyk7XG4gICAgaWYgKGVuZEZyZXEgIT09IGZyZXEpIHtcbiAgICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShNYXRoLm1heCg0MCwgZW5kRnJlcSksIG5vdyArIGR1cmF0aW9uKTtcbiAgICB9XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93KTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoZ2FpblBlYWssIG5vdyArIDAuMDEyKTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIGR1cmF0aW9uKTtcblxuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChkZXN0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyBkdXJhdGlvbiArIDAuMDIpO1xuICB9XG5cbiAgcHVibGljIHBsYXlOb2RlQ2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy50b25lKDQyMCwgMzIwLCAwLjA3NSwgJ3RyaWFuZ2xlJywgMC4xNik7XG4gICAgdGhpcy50b25lKDg0MCwgNjIwLCAwLjA0NSwgJ3NpbmUnLCAwLjA2LCAwLjAwOCk7XG4gIH1cblxuICBwdWJsaWMgcGxheVdpcmVTdGFydCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICB0aGlzLnRvbmUoMjkwLCA0NDAsIDAuMDgsICdzaW5lJywgMC4xMSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVdpcmVTbmFwKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIHRoaXMudG9uZSg1MjAsIDc4MCwgMC4xMSwgJ3RyaWFuZ2xlJywgMC4xOCk7XG4gICAgdGhpcy50b25lKDc4MCwgMTA0MCwgMC4xMywgJ3NpbmUnLCAwLjEyLCAwLjA0NSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVRhZ1NlbGVjdChyb2xlOiBDYXVzYWxSb2xlKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKHJvbGUgPT09ICdjYXRhbHlzdCcpIHtcbiAgICAgIHRoaXMudG9uZSg1MjMuMjUsIDY1OS4yNSwgMC4xNCwgJ3RyaWFuZ2xlJywgMC4xOCk7XG4gICAgICB0aGlzLnRvbmUoNzgzLjk5LCA3ODMuOTksIDAuMTYsICdzaW5lJywgMC4xMSwgMC4wNTUpO1xuICAgIH0gZWxzZSBpZiAocm9sZSA9PT0gJ2FjY2VsZXJhbnQnKSB7XG4gICAgICB0aGlzLnRvbmUoNDQwLCA1ODcuMzMsIDAuMTIsICd0cmlhbmdsZScsIDAuMTcpO1xuICAgICAgdGhpcy50b25lKDg4MCwgODgwLCAwLjE2LCAnc2luZScsIDAuMTEsIDAuMDUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRvbmUoMzkyLCA0NjYuMTYsIDAuMTUsICd0cmlhbmdsZScsIDAuMTcpO1xuICAgICAgdGhpcy50b25lKDU4Ny4zMywgNTIzLjI1LCAwLjE4LCAnc2luZScsIDAuMTEsIDAuMDYpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5RGVsZXRlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIHRoaXMudG9uZSgzNDAsIDE5MCwgMC4xLCAndHJpYW5nbGUnLCAwLjE0KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VGljaygpOiB2b2lkIHtcbiAgICB0aGlzLnRvbmUoOTIwLCA4NjAsIDAuMDM1LCAnc2luZScsIDAuMDYpO1xuICB9XG5cbiAgcHVibGljIHBsYXlMb2NrU3RhbXAoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy50b25lKDE4MCwgOTUsIDAuMTYsICd0cmlhbmdsZScsIDAuMjQpO1xuICAgIHRoaXMudG9uZSgzNjAsIDI3MCwgMC4xNCwgJ3NpbmUnLCAwLjEyLCAwLjAzKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5UmVwbGF5U3RlcChzdGVwSWR4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzY2FsZSA9IFszOTIuMCwgNDQwLjAsIDUyMy4yNSwgNTg3LjMzLCA2NTkuMjUsIDc4My45OV07XG4gICAgY29uc3QgYmFzZSA9IHNjYWxlW3N0ZXBJZHggJSBzY2FsZS5sZW5ndGhdO1xuICAgIHRoaXMudG9uZShiYXNlLCBiYXNlLCAwLjI4LCAndHJpYW5nbGUnLCAwLjE3KTtcbiAgICB0aGlzLnRvbmUoYmFzZSAqIDEuNSwgYmFzZSAqIDEuNSwgMC4zNCwgJ3NpbmUnLCAwLjEsIDAuMDYpO1xuICB9XG5cbiAgcHVibGljIHBsYXlTY29yZVJldmVhbChoaWdoUmFuazogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IG5vdGVzID0gaGlnaFJhbmsgPyBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgMTA0Ni41XSA6IFszOTIuMCwgNDkzLjg4LCA1ODcuMzNdO1xuICAgIG5vdGVzLmZvckVhY2goKGYsIGkpID0+IHtcbiAgICAgIHRoaXMudG9uZShmLCBmLCAwLjMyLCAndHJpYW5nbGUnLCAwLjE1LCBpICogMC4wODUpO1xuICAgIH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgQ2FzZU5vZGUsXG4gIENhdXNhbFJvbGUsXG4gIENhc2VSZXN1bHQsXG4gIEhpc3RvcmljYWxDYXNlLFxuICBOb2RlQ2F0ZWdvcnksXG4gIFBsYXllckxpbmssXG4gIFJlcGxheVN0YXRlLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBOb2RlUmVjdCB7XG4gIG5vZGU6IENhc2VOb2RlO1xuICBjeDogbnVtYmVyO1xuICBjeTogbnVtYmVyO1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIExpbmtHZW9tZXRyeSB7XG4gIGxpbms6IFBsYXllckxpbms7XG4gIHgxOiBudW1iZXI7XG4gIHkxOiBudW1iZXI7XG4gIGN4OiBudW1iZXI7XG4gIGN5OiBudW1iZXI7XG4gIHgyOiBudW1iZXI7XG4gIHkyOiBudW1iZXI7XG4gIG1pZFg6IG51bWJlcjtcbiAgbWlkWTogbnVtYmVyO1xuICBiYWRnZVc6IG51bWJlcjtcbiAgYmFkZ2VIOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgQm9hcmRSZW5kZXJDb250ZXh0IHtcbiAgY3VycmVudENhc2U6IEhpc3RvcmljYWxDYXNlO1xuICBsaW5rczogUGxheWVyTGlua1tdO1xuICBob3ZlcmVkTm9kZUlkOiBzdHJpbmcgfCBudWxsO1xuICBzZWxlY3RlZE5vZGVJZDogc3RyaW5nIHwgbnVsbDtcbiAgaGlnaGxpZ2h0ZWROb2RlSWQ6IHN0cmluZyB8IG51bGw7XG4gIGhvdmVyZWRMaW5rSWQ6IHN0cmluZyB8IG51bGw7XG4gIGFjdGl2ZVBvcG92ZXJMaW5rSWQ6IHN0cmluZyB8IG51bGw7XG4gIGRyYWdGcm9tSWQ6IHN0cmluZyB8IG51bGw7XG4gIGRyYWdQb2ludGVyOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0gfCBudWxsO1xuICBkcmFnU25hcFRhcmdldElkOiBzdHJpbmcgfCBudWxsO1xuICBsb2NrZWQ6IGJvb2xlYW47XG4gIHJlc3VsdDogQ2FzZVJlc3VsdCB8IG51bGw7XG4gIHJlcGxheTogUmVwbGF5U3RhdGU7XG4gIHRpbWU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNvbnN0IFJPTEVfQ09MT1JTOiBSZWNvcmQ8Q2F1c2FsUm9sZSwgeyBtYWluOiBzdHJpbmc7IGxpZ2h0OiBzdHJpbmc7IGxhYmVsOiBzdHJpbmc7IHNob3J0OiBzdHJpbmcgfT4gPSB7XG4gIGNhdGFseXN0OiB7IG1haW46ICcjYjY4NjJjJywgbGlnaHQ6ICcjZmJmM2RmJywgbGFiZWw6ICdDQVRBTFlTVCcsIHNob3J0OiAnQ0FUQUxZU1QnIH0sXG4gIGFjY2VsZXJhbnQ6IHsgbWFpbjogJyMyNDZiNzMnLCBsaWdodDogJyNlMmYxZjInLCBsYWJlbDogJ0FDQ0VMRVJBTlQnLCBzaG9ydDogJ0FDQ0VMRVJBTlQnIH0sXG4gIGNvbnNlcXVlbmNlOiB7IG1haW46ICcjYjg0YTM5JywgbGlnaHQ6ICcjZmFlOWU2JywgbGFiZWw6ICdDT05TRVFVRU5DRScsIHNob3J0OiAnQ09OU0VRVUVOQ0UnIH0sXG59O1xuXG5leHBvcnQgY29uc3QgQ0FURUdPUllfQ09MT1JTOiBSZWNvcmQ8Tm9kZUNhdGVnb3J5LCB7IGFjY2VudDogc3RyaW5nOyBwaWxsOiBzdHJpbmc7IGxhYmVsOiBzdHJpbmcgfT4gPSB7XG4gIHBlcnNvbjogeyBhY2NlbnQ6ICcjYjg0YTM5JywgcGlsbDogJyNmYWU5ZTYnLCBsYWJlbDogJ1BFUlNPTicgfSxcbiAgaWRlYTogeyBhY2NlbnQ6ICcjNDY1YjdkJywgcGlsbDogJyNlOGVlZjYnLCBsYWJlbDogJ0lERUEnIH0sXG4gIGV2ZW50OiB7IGFjY2VudDogJyMyNDZiNzMnLCBwaWxsOiAnI2UyZjFmMicsIGxhYmVsOiAnRVZFTlQnIH0sXG59O1xuXG5leHBvcnQgaW50ZXJmYWNlIEJvYXJkQXNzZXRzIHtcbiAgcGFyY2htZW50OiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbDtcbiAgZW1ibGVtczogUmVjb3JkPE5vZGVDYXRlZ29yeSwgSFRNTEltYWdlRWxlbWVudCB8IG51bGw+O1xufVxuXG5leHBvcnQgY2xhc3MgQm9hcmRSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBhc3NldHM6IEJvYXJkQXNzZXRzO1xuICBwcml2YXRlIHBhcmNobWVudFBhdHRlcm46IENhbnZhc1BhdHRlcm4gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB3aWR0aCA9IDgwMDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA2MDA7XG4gIHByaXZhdGUgZHByID0gMTtcblxuICBwdWJsaWMgbm9kZVJlY3RzOiBOb2RlUmVjdFtdID0gW107XG4gIHB1YmxpYyBsaW5rR2VvbXM6IExpbmtHZW9tZXRyeVtdID0gW107XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgYXNzZXRzOiBCb2FyZEFzc2V0cykge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMuYXNzZXRzID0gYXNzZXRzO1xuICB9XG5cbiAgcHVibGljIHJlZnJlc2hBc3NldHMoYXNzZXRzOiBCb2FyZEFzc2V0cyk6IHZvaWQge1xuICAgIHRoaXMuYXNzZXRzID0gYXNzZXRzO1xuICAgIHRoaXMucGFyY2htZW50UGF0dGVybiA9IG51bGw7XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgubWF4KDIwMCwgTWF0aC5mbG9vcih3aWR0aCkpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMTgwLCBNYXRoLmZsb29yKGhlaWdodCkpO1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLnBhcmNobWVudFBhdHRlcm4gPSBudWxsO1xuICB9XG5cbiAgcHVibGljIGdldFNpemUoKTogeyB3aWR0aDogbnVtYmVyOyBoZWlnaHQ6IG51bWJlciB9IHtcbiAgICByZXR1cm4geyB3aWR0aDogdGhpcy53aWR0aCwgaGVpZ2h0OiB0aGlzLmhlaWdodCB9O1xuICB9XG5cbiAgcHVibGljIGNvbXB1dGVOb2RlUmVjdHMobm9kZXM6IENhc2VOb2RlW10pOiBOb2RlUmVjdFtdIHtcbiAgICBjb25zdCBjb21wYWN0ID0gdGhpcy53aWR0aCA8IDYwMCB8fCB0aGlzLmhlaWdodCA8IDM4MDtcbiAgICBjb25zdCBwYWRYID0gY29tcGFjdCA/IDU4IDogNzg7XG4gICAgY29uc3QgcGFkVG9wID0gY29tcGFjdCA/IDU4IDogNzg7XG4gICAgY29uc3QgcGFkQm90ID0gY29tcGFjdCA/IDQ4IDogNjY7XG4gICAgY29uc3QgdXNhYmxlVyA9IE1hdGgubWF4KDEyMCwgdGhpcy53aWR0aCAtIHBhZFggKiAyKTtcbiAgICBjb25zdCB1c2FibGVIID0gTWF0aC5tYXgoMTAwLCB0aGlzLmhlaWdodCAtIHBhZFRvcCAtIHBhZEJvdCk7XG5cbiAgICBjb25zdCBjYXJkVyA9IGNvbXBhY3QgPyAxMjAgOiBNYXRoLm1pbigxNTYsIE1hdGgubWF4KDEzMCwgdGhpcy53aWR0aCAqIDAuMTc1KSk7XG4gICAgY29uc3QgY2FyZEggPSBjb21wYWN0ID8gNjQgOiA3ODtcblxuICAgIHJldHVybiBub2Rlcy5tYXAoKG5vZGUpID0+IHtcbiAgICAgIGNvbnN0IGN4ID0gcGFkWCArIG5vZGUubnggKiB1c2FibGVXO1xuICAgICAgY29uc3QgY3kgPSBwYWRUb3AgKyBub2RlLm55ICogdXNhYmxlSDtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIG5vZGUsXG4gICAgICAgIGN4LFxuICAgICAgICBjeSxcbiAgICAgICAgdzogY2FyZFcsXG4gICAgICAgIGg6IGNhcmRILFxuICAgICAgICByOiBNYXRoLm1heChjYXJkVywgY2FyZEgpICogMC41MixcbiAgICAgIH07XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgaGl0VGVzdE5vZGUoeDogbnVtYmVyLCB5OiBudW1iZXIpOiBDYXNlTm9kZSB8IG51bGwge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLm5vZGVSZWN0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgbnIgPSB0aGlzLm5vZGVSZWN0c1tpXTtcbiAgICAgIGlmIChcbiAgICAgICAgeCA+PSBuci5jeCAtIG5yLncgKiAwLjUgLSA2ICYmXG4gICAgICAgIHggPD0gbnIuY3ggKyBuci53ICogMC41ICsgNiAmJlxuICAgICAgICB5ID49IG5yLmN5IC0gbnIuaCAqIDAuNSAtIDYgJiZcbiAgICAgICAgeSA8PSBuci5jeSArIG5yLmggKiAwLjUgKyA2XG4gICAgICApIHtcbiAgICAgICAgcmV0dXJuIG5yLm5vZGU7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHVibGljIGhpdFRlc3RMaW5rKHg6IG51bWJlciwgeTogbnVtYmVyKTogUGxheWVyTGluayB8IG51bGwge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmxpbmtHZW9tcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgbGcgPSB0aGlzLmxpbmtHZW9tc1tpXTtcbiAgICAgIGlmIChcbiAgICAgICAgeCA+PSBsZy5taWRYIC0gbGcuYmFkZ2VXICogMC41IC0gNiAmJlxuICAgICAgICB4IDw9IGxnLm1pZFggKyBsZy5iYWRnZVcgKiAwLjUgKyA2ICYmXG4gICAgICAgIHkgPj0gbGcubWlkWSAtIGxnLmJhZGdlSCAqIDAuNSAtIDYgJiZcbiAgICAgICAgeSA8PSBsZy5taWRZICsgbGcuYmFkZ2VIICogMC41ICsgNlxuICAgICAgKSB7XG4gICAgICAgIHJldHVybiBsZy5saW5rO1xuICAgICAgfVxuICAgICAgLy8gQWxzbyB0ZXN0IGRpc3RhbmNlIHRvIGN1cnZlXG4gICAgICBjb25zdCBkID0gdGhpcy5kaXN0VG9RdWFkQmV6aWVyKHgsIHksIGxnLngxLCBsZy55MSwgbGcuY3gsIGxnLmN5LCBsZy54MiwgbGcueTIpO1xuICAgICAgaWYgKGQgPCAxMykgcmV0dXJuIGxnLmxpbms7XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBkaXN0VG9RdWFkQmV6aWVyKFxuICAgIHB4OiBudW1iZXIsXG4gICAgcHk6IG51bWJlcixcbiAgICB4MTogbnVtYmVyLFxuICAgIHkxOiBudW1iZXIsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHgyOiBudW1iZXIsXG4gICAgeTI6IG51bWJlclxuICApOiBudW1iZXIge1xuICAgIGxldCBtaW5EID0gSW5maW5pdHk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gMTQ7IGkrKykge1xuICAgICAgY29uc3QgdCA9IGkgLyAxNDtcbiAgICAgIGNvbnN0IGludiA9IDEgLSB0O1xuICAgICAgY29uc3QgYnggPSBpbnYgKiBpbnYgKiB4MSArIDIgKiBpbnYgKiB0ICogY3ggKyB0ICogdCAqIHgyO1xuICAgICAgY29uc3QgYnkgPSBpbnYgKiBpbnYgKiB5MSArIDIgKiBpbnYgKiB0ICogY3kgKyB0ICogdCAqIHkyO1xuICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QocHggLSBieCwgcHkgLSBieSk7XG4gICAgICBpZiAoZCA8IG1pbkQpIG1pbkQgPSBkO1xuICAgIH1cbiAgICByZXR1cm4gbWluRDtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIocmM6IEJvYXJkUmVuZGVyQ29udGV4dCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNjYWxlKHRoaXMuZHByLCB0aGlzLmRwcik7XG5cbiAgICB0aGlzLmRyYXdQYXJjaG1lbnRCYWNrZ3JvdW5kKHJjLmN1cnJlbnRDYXNlLmVyYUxhYmVsKTtcblxuICAgIHRoaXMubm9kZVJlY3RzID0gdGhpcy5jb21wdXRlTm9kZVJlY3RzKHJjLmN1cnJlbnRDYXNlLm5vZGVzKTtcbiAgICBjb25zdCByZWN0TWFwID0gbmV3IE1hcDxzdHJpbmcsIE5vZGVSZWN0PigpO1xuICAgIGZvciAoY29uc3QgbnIgb2YgdGhpcy5ub2RlUmVjdHMpIHtcbiAgICAgIHJlY3RNYXAuc2V0KG5yLm5vZGUuaWQsIG5yKTtcbiAgICB9XG5cbiAgICAvLyBCdWlsZCBsaW5rIGdlb21ldHJpZXMgKG9mZnNldCBvcHBvc2luZyBkaXJlY3Rpb25zIHNvIGJpZGlyZWN0aW9uYWwgYXJyb3dzIG5ldmVyIGNvbGxpZGUpXG4gICAgdGhpcy5saW5rR2VvbXMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IGxpbmsgb2YgcmMubGlua3MpIHtcbiAgICAgIGNvbnN0IGZyb21SID0gcmVjdE1hcC5nZXQobGluay5mcm9tKTtcbiAgICAgIGNvbnN0IHRvUiA9IHJlY3RNYXAuZ2V0KGxpbmsudG8pO1xuICAgICAgaWYgKCFmcm9tUiB8fCAhdG9SKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGhhc1JldmVyc2UgPSByYy5saW5rcy5zb21lKChsKSA9PiBsLmZyb20gPT09IGxpbmsudG8gJiYgbC50byA9PT0gbGluay5mcm9tKTtcbiAgICAgIGNvbnN0IGdlb20gPSB0aGlzLmNvbXB1dGVMaW5rR2VvbWV0cnkobGluaywgZnJvbVIsIHRvUiwgaGFzUmV2ZXJzZSA/IDQyIDogMjQpO1xuICAgICAgdGhpcy5saW5rR2VvbXMucHVzaChnZW9tKTtcbiAgICB9XG5cbiAgICAvLyBEZXRlcm1pbmUgYWN0aXZlIHJlcGxheSBoaWdobGlnaHRcbiAgICBjb25zdCBhY3RpdmVSZXBsYXlTdGVwID1cbiAgICAgIHJjLnJlcGxheS5hY3RpdmUgJiYgcmMucmVwbGF5LmN1cnJlbnRJbmRleCA8IHJjLnJlcGxheS5zdGVwcy5sZW5ndGhcbiAgICAgICAgPyByYy5yZXBsYXkuc3RlcHNbcmMucmVwbGF5LmN1cnJlbnRJbmRleF1cbiAgICAgICAgOiBudWxsO1xuXG4gICAgLy8gMS4gSWYgbG9ja2VkICYgc2NvcmVkIChhbmQgbm90IGFjdGl2ZWx5IHJlcGxheWluZyksIGRyYXcgc3VidGxlIGdob3N0IGN1cnZlcyBmb3IgbWlzc2VkIGNhbm9uaWNhbCBsaW5rc1xuICAgIGlmIChyYy5sb2NrZWQgJiYgcmMucmVzdWx0ICYmICFyYy5yZXBsYXkuYWN0aXZlKSB7XG4gICAgICBmb3IgKGNvbnN0IG1pc3NlZCBvZiByYy5yZXN1bHQubWlzc2VkTGlua3MpIHtcbiAgICAgICAgY29uc3QgZnJvbVIgPSByZWN0TWFwLmdldChtaXNzZWQuZnJvbSk7XG4gICAgICAgIGNvbnN0IHRvUiA9IHJlY3RNYXAuZ2V0KG1pc3NlZC50byk7XG4gICAgICAgIGlmICghZnJvbVIgfHwgIXRvUikgY29udGludWU7XG4gICAgICAgIGNvbnN0IGcgPSB0aGlzLmNvbXB1dGVMaW5rR2VvbWV0cnkoXG4gICAgICAgICAgeyBpZDogbWlzc2VkLmlkLCBmcm9tOiBtaXNzZWQuZnJvbSwgdG86IG1pc3NlZC50bywgcm9sZTogbWlzc2VkLnJvbGUgfSxcbiAgICAgICAgICBmcm9tUixcbiAgICAgICAgICB0b1IsXG4gICAgICAgICAgMjhcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5kcmF3TWlzc2VkR2hvc3RMaW5rKGcsIG1pc3NlZC5yb2xlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAyLiBEcmF3IHBsYXllciBsaW5rc1xuICAgIGZvciAoY29uc3QgZ2VvbSBvZiB0aGlzLmxpbmtHZW9tcykge1xuICAgICAgY29uc3QgZXZhbEVudHJ5ID0gcmMucmVzdWx0Py5ldmFsdWF0aW9ucy5maW5kKChlKSA9PiBlLmxpbmsuaWQgPT09IGdlb20ubGluay5pZCk7XG4gICAgICBjb25zdCBpc0hvdmVyZWQgPSByYy5ob3ZlcmVkTGlua0lkID09PSBnZW9tLmxpbmsuaWQgfHwgcmMuYWN0aXZlUG9wb3ZlckxpbmtJZCA9PT0gZ2VvbS5saW5rLmlkO1xuICAgICAgY29uc3QgaXNSZXBsYXlNYXRjaCA9XG4gICAgICAgIGFjdGl2ZVJlcGxheVN0ZXAgIT09IG51bGwgJiZcbiAgICAgICAgYWN0aXZlUmVwbGF5U3RlcC5mcm9tSWQgPT09IGdlb20ubGluay5mcm9tICYmXG4gICAgICAgIGFjdGl2ZVJlcGxheVN0ZXAudG9JZCA9PT0gZ2VvbS5saW5rLnRvO1xuICAgICAgY29uc3QgaXNSZXBsYXlQYXN0ID1cbiAgICAgICAgcmMucmVwbGF5LmFjdGl2ZSAmJlxuICAgICAgICByYy5yZXBsYXkuc3RlcHNcbiAgICAgICAgICAuc2xpY2UoMCwgcmMucmVwbGF5LmN1cnJlbnRJbmRleClcbiAgICAgICAgICAuc29tZSgocykgPT4gcy5mcm9tSWQgPT09IGdlb20ubGluay5mcm9tICYmIHMudG9JZCA9PT0gZ2VvbS5saW5rLnRvKTtcblxuICAgICAgbGV0IGFscGhhID0gMTtcbiAgICAgIGlmIChyYy5yZXBsYXkuYWN0aXZlKSB7XG4gICAgICAgIGFscGhhID0gaXNSZXBsYXlNYXRjaCA/IDEgOiBpc1JlcGxheVBhc3QgPyAwLjY1IDogMC4xNjtcbiAgICAgIH1cblxuICAgICAgdGhpcy5kcmF3TGluayhnZW9tLCB7XG4gICAgICAgIGFscGhhLFxuICAgICAgICBpc0hvdmVyZWQsXG4gICAgICAgIGV2YWxTdGF0dXM6IGV2YWxFbnRyeT8uc3RhdHVzID8/IG51bGwsXG4gICAgICAgIHJlcGxheVByb2dyZXNzOiBpc1JlcGxheU1hdGNoXG4gICAgICAgICAgPyBNYXRoLm1pbigxLCByYy5yZXBsYXkuc3RlcEVsYXBzZWQgLyBNYXRoLm1heCgwLjQsIHJjLnJlcGxheS5zdGVwRHVyYXRpb24gKiAwLjcyKSlcbiAgICAgICAgICA6IG51bGwsXG4gICAgICAgIHRpbWU6IHJjLnRpbWUsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyAzLiBEcmF3IGFjdGl2ZSBkcmFnIHJ1YmJlci1iYW5kIGFycm93XG4gICAgaWYgKHJjLmRyYWdGcm9tSWQgJiYgcmMuZHJhZ1BvaW50ZXIgJiYgIXJjLmxvY2tlZCkge1xuICAgICAgY29uc3QgZnJvbVIgPSByZWN0TWFwLmdldChyYy5kcmFnRnJvbUlkKTtcbiAgICAgIGlmIChmcm9tUikge1xuICAgICAgICBjb25zdCB0YXJnZXRSID0gcmMuZHJhZ1NuYXBUYXJnZXRJZCA/IHJlY3RNYXAuZ2V0KHJjLmRyYWdTbmFwVGFyZ2V0SWQpIDogbnVsbDtcbiAgICAgICAgY29uc3QgdHggPSB0YXJnZXRSID8gdGFyZ2V0Ui5jeCA6IHJjLmRyYWdQb2ludGVyLng7XG4gICAgICAgIGNvbnN0IHR5ID0gdGFyZ2V0UiA/IHRhcmdldFIuY3kgOiByYy5kcmFnUG9pbnRlci55O1xuICAgICAgICB0aGlzLmRyYXdEcmFnUHJldmlldyhmcm9tUiwgdHgsIHR5LCBCb29sZWFuKHRhcmdldFIpLCByYy50aW1lKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA0LiBEcmF3IGxheWVyZWQgaW5mbHVlbmNlIG5vZGVzXG4gICAgZm9yIChjb25zdCBuciBvZiB0aGlzLm5vZGVSZWN0cykge1xuICAgICAgY29uc3QgaXNIb3ZlcmVkID0gcmMuaG92ZXJlZE5vZGVJZCA9PT0gbnIubm9kZS5pZDtcbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSByYy5zZWxlY3RlZE5vZGVJZCA9PT0gbnIubm9kZS5pZCB8fCByYy5kcmFnRnJvbUlkID09PSBuci5ub2RlLmlkO1xuICAgICAgY29uc3QgaXNIaWdobGlnaHRlZCA9IHJjLmhpZ2hsaWdodGVkTm9kZUlkID09PSBuci5ub2RlLmlkO1xuICAgICAgY29uc3QgaXNTbmFwVGFyZ2V0ID0gcmMuZHJhZ1NuYXBUYXJnZXRJZCA9PT0gbnIubm9kZS5pZDtcblxuICAgICAgbGV0IHJlcGxheVN0YXRlOiAnbm9uZScgfCAnc291cmNlJyB8ICd0YXJnZXQnIHwgJ2RpbScgfCAndmlzaXRlZCcgPSAnbm9uZSc7XG4gICAgICBpZiAocmMucmVwbGF5LmFjdGl2ZSAmJiBhY3RpdmVSZXBsYXlTdGVwKSB7XG4gICAgICAgIGlmIChhY3RpdmVSZXBsYXlTdGVwLmZyb21JZCA9PT0gbnIubm9kZS5pZCkge1xuICAgICAgICAgIHJlcGxheVN0YXRlID0gJ3NvdXJjZSc7XG4gICAgICAgIH0gZWxzZSBpZiAoYWN0aXZlUmVwbGF5U3RlcC50b0lkID09PSBuci5ub2RlLmlkKSB7XG4gICAgICAgICAgcmVwbGF5U3RhdGUgPSAndGFyZ2V0JztcbiAgICAgICAgfSBlbHNlIGlmIChcbiAgICAgICAgICByYy5yZXBsYXkuc3RlcHNcbiAgICAgICAgICAgIC5zbGljZSgwLCByYy5yZXBsYXkuY3VycmVudEluZGV4KVxuICAgICAgICAgICAgLnNvbWUoKHMpID0+IHMuZnJvbUlkID09PSBuci5ub2RlLmlkIHx8IHMudG9JZCA9PT0gbnIubm9kZS5pZClcbiAgICAgICAgKSB7XG4gICAgICAgICAgcmVwbGF5U3RhdGUgPSAndmlzaXRlZCc7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmVwbGF5U3RhdGUgPSAnZGltJztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICB0aGlzLmRyYXdOb2RlKG5yLCB7XG4gICAgICAgIGlzSG92ZXJlZCxcbiAgICAgICAgaXNTZWxlY3RlZCxcbiAgICAgICAgaXNIaWdobGlnaHRlZCxcbiAgICAgICAgaXNTbmFwVGFyZ2V0LFxuICAgICAgICByZXBsYXlTdGF0ZSxcbiAgICAgICAgdGltZTogcmMudGltZSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQYXJjaG1lbnRCYWNrZ3JvdW5kKGVyYUxhYmVsOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmNGVkZTAnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICBpZiAodGhpcy5hc3NldHMucGFyY2htZW50ICYmIHRoaXMuYXNzZXRzLnBhcmNobWVudC5jb21wbGV0ZSAmJiB0aGlzLmFzc2V0cy5wYXJjaG1lbnQubmF0dXJhbFdpZHRoID4gMCkge1xuICAgICAgaWYgKCF0aGlzLnBhcmNobWVudFBhdHRlcm4pIHtcbiAgICAgICAgdGhpcy5wYXJjaG1lbnRQYXR0ZXJuID0gY3R4LmNyZWF0ZVBhdHRlcm4odGhpcy5hc3NldHMucGFyY2htZW50LCAncmVwZWF0Jyk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5wYXJjaG1lbnRQYXR0ZXJuKSB7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuNzI7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSB0aGlzLnBhcmNobWVudFBhdHRlcm47XG4gICAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGFyY2hpdmFsIGRyYWZ0aW5nIGdyaWRcbiAgICBjb25zdCBncmlkU2l6ZSA9IDQwO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTMwLCAxMTQsIDg4LCAwLjEzKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IHggPSBncmlkU2l6ZTsgeCA8IHRoaXMud2lkdGg7IHggKz0gZ3JpZFNpemUpIHtcbiAgICAgIGN0eC5tb3ZlVG8oeCArIDAuNSwgMCk7XG4gICAgICBjdHgubGluZVRvKHggKyAwLjUsIHRoaXMuaGVpZ2h0KTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IGdyaWRTaXplOyB5IDwgdGhpcy5oZWlnaHQ7IHkgKz0gZ3JpZFNpemUpIHtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgeSArIDAuNSk7XG4gICAgICBjdHgubGluZVRvKHRoaXMud2lkdGgsIHkgKyAwLjUpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBTdWJ0bGUgY2hyb25vbG9naWNhbCBmbG93IGNoZXZyb25zIGluIGJhY2tncm91bmQgKExlZnQgLT4gUmlnaHQpXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTMwLCAxMTQsIDg4LCAwLjE2KSc7XG4gICAgY3R4LnNldExpbmVEYXNoKFs1LCA3XSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8odGhpcy53aWR0aCAqIDAuMzMsIDQ2KTtcbiAgICBjdHgubGluZVRvKHRoaXMud2lkdGggKiAwLjMzLCB0aGlzLmhlaWdodCAtIDI0KTtcbiAgICBjdHgubW92ZVRvKHRoaXMud2lkdGggKiAwLjY1LCA0Nik7XG4gICAgY3R4LmxpbmVUbyh0aGlzLndpZHRoICogMC42NSwgdGhpcy5oZWlnaHQgLSAyNCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyBFcmEgd2F0ZXJtYXJrICYgY29sdW1uIGxhYmVsc1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg3NiwgODgsIDEwMCwgMC40MiknO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMC41cHggU3BhY2VNb25vLCBtb25vc3BhY2UnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoJ09SSUdJTlMgJiBBQ1RPUlMnLCB0aGlzLndpZHRoICogMC4xNywgdGhpcy5oZWlnaHQgLSAxNCk7XG4gICAgY3R4LmZpbGxUZXh0KCdNRUNIQU5JU01TICYgTkVUV09SS1MnLCB0aGlzLndpZHRoICogMC40OCwgdGhpcy5oZWlnaHQgLSAxNCk7XG4gICAgY3R4LmZpbGxUZXh0KCdPVVRDT01FUyAmIFJJUFBMRVMnLCB0aGlzLndpZHRoICogMC44MCwgdGhpcy5oZWlnaHQgLSAxNCk7XG5cbiAgICAvLyBTdWJ0bGUgdG9wLXJpZ2h0IGFyY2hpdmFsIGNhdGFsb2cgc3RhbXBcbiAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNzYsIDg4LCAxMDAsIDAuNDgpJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBTcGFjZU1vbm8sIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxUZXh0KGBFUkEgLy8gJHtlcmFMYWJlbH1gLCB0aGlzLndpZHRoIC0gMTYsIDI2KTtcblxuICAgIC8vIEFyY2hpdmFsIGNvcm5lciByZWdpc3RyYXRpb24gbWFya3NcbiAgICBjb25zdCBtID0gMTA7XG4gICAgY29uc3QgbGVuID0gMTQ7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjgsIDM2LCA0MywgMC4yNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIC8vIFRvcC1yaWdodFxuICAgIGN0eC5tb3ZlVG8odGhpcy53aWR0aCAtIG0gLSBsZW4sIG0pO1xuICAgIGN0eC5saW5lVG8odGhpcy53aWR0aCAtIG0sIG0pO1xuICAgIGN0eC5saW5lVG8odGhpcy53aWR0aCAtIG0sIG0gKyBsZW4pO1xuICAgIC8vIEJvdHRvbS1sZWZ0XG4gICAgY3R4Lm1vdmVUbyhtLCB0aGlzLmhlaWdodCAtIG0gLSBsZW4pO1xuICAgIGN0eC5saW5lVG8obSwgdGhpcy5oZWlnaHQgLSBtKTtcbiAgICBjdHgubGluZVRvKG0gKyBsZW4sIHRoaXMuaGVpZ2h0IC0gbSk7XG4gICAgLy8gQm90dG9tLXJpZ2h0XG4gICAgY3R4Lm1vdmVUbyh0aGlzLndpZHRoIC0gbSAtIGxlbiwgdGhpcy5oZWlnaHQgLSBtKTtcbiAgICBjdHgubGluZVRvKHRoaXMud2lkdGggLSBtLCB0aGlzLmhlaWdodCAtIG0pO1xuICAgIGN0eC5saW5lVG8odGhpcy53aWR0aCAtIG0sIHRoaXMuaGVpZ2h0IC0gbSAtIGxlbik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU29mdCB3YXJtIGVkZ2UgdmlnbmV0dGVcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdGhpcy53aWR0aCAqIDAuNSxcbiAgICAgIHRoaXMuaGVpZ2h0ICogMC41LFxuICAgICAgTWF0aC5taW4odGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC4zNSxcbiAgICAgIHRoaXMud2lkdGggKiAwLjUsXG4gICAgICB0aGlzLmhlaWdodCAqIDAuNSxcbiAgICAgIE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuNzJcbiAgICApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI0NCwgMjM3LCAyMjQsIDApJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTU1LCAxMzQsIDEwMCwgMC4xNiknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYm94RWRnZVBvaW50KHJlY3Q6IE5vZGVSZWN0LCBkaXJYOiBudW1iZXIsIGRpclk6IG51bWJlciwgZXh0cmFQYWQ6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgaHcgPSByZWN0LncgKiAwLjUgKyBleHRyYVBhZDtcbiAgICBjb25zdCBoaCA9IHJlY3QuaCAqIDAuNSArIGV4dHJhUGFkO1xuICAgIGNvbnN0IHR4ID0gTWF0aC5hYnMoZGlyWCkgPiAxZS00ID8gaHcgLyBNYXRoLmFicyhkaXJYKSA6IEluZmluaXR5O1xuICAgIGNvbnN0IHR5ID0gTWF0aC5hYnMoZGlyWSkgPiAxZS00ID8gaGggLyBNYXRoLmFicyhkaXJZKSA6IEluZmluaXR5O1xuICAgIGNvbnN0IHQgPSBNYXRoLm1pbih0eCwgdHkpO1xuICAgIHJldHVybiB7XG4gICAgICB4OiByZWN0LmN4ICsgZGlyWCAqIHQsXG4gICAgICB5OiByZWN0LmN5ICsgZGlyWSAqIHQsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZUxpbmtHZW9tZXRyeShcbiAgICBsaW5rOiBQbGF5ZXJMaW5rLFxuICAgIGZyb21SOiBOb2RlUmVjdCxcbiAgICB0b1I6IE5vZGVSZWN0LFxuICAgIGN1cnZlT2Zmc2V0OiBudW1iZXJcbiAgKTogTGlua0dlb21ldHJ5IHtcbiAgICBjb25zdCBkeCA9IHRvUi5jeCAtIGZyb21SLmN4O1xuICAgIGNvbnN0IGR5ID0gdG9SLmN5IC0gZnJvbVIuY3k7XG4gICAgY29uc3QgZGlzdCA9IE1hdGgubWF4KDEsIE1hdGguaHlwb3QoZHgsIGR5KSk7XG4gICAgY29uc3QgdXggPSBkeCAvIGRpc3Q7XG4gICAgY29uc3QgdXkgPSBkeSAvIGRpc3Q7XG5cbiAgICAvLyBQZXJwZW5kaWN1bGFyIG5vcm1hbCBmb3IgZ2VudGxlIGFyY2hpdmFsIGFyY1xuICAgIGNvbnN0IG54ID0gLXV5O1xuICAgIGNvbnN0IG55ID0gdXg7XG5cbiAgICBjb25zdCBwMSA9IHRoaXMuYm94RWRnZVBvaW50KGZyb21SLCB1eCwgdXksIDQpO1xuICAgIGNvbnN0IHAyID0gdGhpcy5ib3hFZGdlUG9pbnQodG9SLCAtdXgsIC11eSwgNik7XG5cbiAgICBjb25zdCB4MSA9IHAxLng7XG4gICAgY29uc3QgeTEgPSBwMS55O1xuICAgIGNvbnN0IHgyID0gcDIueDtcbiAgICBjb25zdCB5MiA9IHAyLnk7XG5cbiAgICBjb25zdCBjeCA9ICh4MSArIHgyKSAqIDAuNSArIG54ICogY3VydmVPZmZzZXQ7XG4gICAgY29uc3QgY3kgPSAoeTEgKyB5MikgKiAwLjUgKyBueSAqIGN1cnZlT2Zmc2V0O1xuXG4gICAgLy8gUXVhZHJhdGljIGJlemllciBtaWRwb2ludCBhdCB0PTAuNVxuICAgIGNvbnN0IG1pZFggPSAwLjI1ICogeDEgKyAwLjUgKiBjeCArIDAuMjUgKiB4MjtcbiAgICBjb25zdCBtaWRZID0gMC4yNSAqIHkxICsgMC41ICogY3kgKyAwLjI1ICogeTI7XG5cbiAgICByZXR1cm4ge1xuICAgICAgbGluayxcbiAgICAgIHgxLFxuICAgICAgeTEsXG4gICAgICBjeCxcbiAgICAgIGN5LFxuICAgICAgeDIsXG4gICAgICB5MixcbiAgICAgIG1pZFgsXG4gICAgICBtaWRZLFxuICAgICAgYmFkZ2VXOiA4OCxcbiAgICAgIGJhZGdlSDogMjEsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd01pc3NlZEdob3N0TGluayhnZW9tOiBMaW5rR2VvbWV0cnksIHJvbGU6IENhdXNhbFJvbGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCBjb2xvciA9IFJPTEVfQ09MT1JTW3JvbGVdLm1haW47XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjM0O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgNl0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGdlb20ueDEsIGdlb20ueTEpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKGdlb20uY3gsIGdlb20uY3ksIGdlb20ueDIsIGdlb20ueTIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgY29uc3QgYW5nbGUgPSBNYXRoLmF0YW4yKGdlb20ueTIgLSBnZW9tLmN5LCBnZW9tLngyIC0gZ2VvbS5jeCk7XG4gICAgdGhpcy5kcmF3QXJyb3dIZWFkKGdlb20ueDIsIGdlb20ueTIsIGFuZ2xlLCA5LCBjb2xvcik7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0xpbmsoXG4gICAgZ2VvbTogTGlua0dlb21ldHJ5LFxuICAgIG9wdHM6IHtcbiAgICAgIGFscGhhOiBudW1iZXI7XG4gICAgICBpc0hvdmVyZWQ6IGJvb2xlYW47XG4gICAgICBldmFsU3RhdHVzOiAnZXhhY3QnIHwgJ3BhcnRpYWwnIHwgJ3dyb25nJyB8IG51bGw7XG4gICAgICByZXBsYXlQcm9ncmVzczogbnVtYmVyIHwgbnVsbDtcbiAgICAgIHRpbWU6IG51bWJlcjtcbiAgICB9XG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHJvbGVDZmcgPSBST0xFX0NPTE9SU1tnZW9tLmxpbmsucm9sZV07XG4gICAgY29uc3Qgc3Ryb2tlQ29sb3IgPVxuICAgICAgb3B0cy5ldmFsU3RhdHVzID09PSAnd3JvbmcnXG4gICAgICAgID8gJyM5YjNhMmUnXG4gICAgICAgIDogb3B0cy5ldmFsU3RhdHVzID09PSAnZXhhY3QnXG4gICAgICAgICAgPyAnIzI0NmI0NidcbiAgICAgICAgICA6IHJvbGVDZmcubWFpbjtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gb3B0cy5hbHBoYTtcblxuICAgIC8vIFNvZnQgaGFsbyB3aGVuIGhvdmVyZWQgb3IgcmVwbGF5aW5nXG4gICAgaWYgKG9wdHMuaXNIb3ZlcmVkIHx8IG9wdHMucmVwbGF5UHJvZ3Jlc3MgIT09IG51bGwpIHtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHJvbGVDZmcubWFpbjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IG9wdHMuYWxwaGEgKiAwLjI4O1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IG9wdHMucmVwbGF5UHJvZ3Jlc3MgIT09IG51bGwgPyAxMSA6IDg7XG4gICAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGdlb20ueDEsIGdlb20ueTEpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oZ2VvbS5jeCwgZ2VvbS5jeSwgZ2VvbS54MiwgZ2VvbS55Mik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBvcHRzLmFscGhhO1xuICAgIH1cblxuICAgIC8vIE1haW4gY3VydmVkIGluayBsaW5lXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3Ryb2tlQ29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IG9wdHMuaXNIb3ZlcmVkIHx8IG9wdHMucmVwbGF5UHJvZ3Jlc3MgIT09IG51bGwgPyAzLjUgOiAyLjY7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGlmIChnZW9tLmxpbmsucm9sZSA9PT0gJ2NvbnNlcXVlbmNlJykge1xuICAgICAgY3R4LnNldExpbmVEYXNoKFs4LCA0XSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgfVxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGdlb20ueDEsIGdlb20ueTEpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKGdlb20uY3gsIGdlb20uY3ksIGdlb20ueDIsIGdlb20ueTIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gQXJyb3doZWFkXG4gICAgY29uc3QgYW5nbGUgPSBNYXRoLmF0YW4yKGdlb20ueTIgLSBnZW9tLmN5LCBnZW9tLngyIC0gZ2VvbS5jeCk7XG4gICAgdGhpcy5kcmF3QXJyb3dIZWFkKGdlb20ueDIsIGdlb20ueTIsIGFuZ2xlLCBvcHRzLmlzSG92ZXJlZCA/IDEyIDogMTAsIHN0cm9rZUNvbG9yKTtcblxuICAgIC8vIEFuaW1hdGVkIHRyYXZlbGluZyBzcGFyayBkdXJpbmcgVGltZWxpbmUgUmVwbGF5XG4gICAgaWYgKG9wdHMucmVwbGF5UHJvZ3Jlc3MgIT09IG51bGwpIHtcbiAgICAgIGNvbnN0IHQgPSBvcHRzLnJlcGxheVByb2dyZXNzO1xuICAgICAgY29uc3QgaW52ID0gMSAtIHQ7XG4gICAgICBjb25zdCBzeCA9IGludiAqIGludiAqIGdlb20ueDEgKyAyICogaW52ICogdCAqIGdlb20uY3ggKyB0ICogdCAqIGdlb20ueDI7XG4gICAgICBjb25zdCBzeSA9IGludiAqIGludiAqIGdlb20ueTEgKyAyICogaW52ICogdCAqIGdlb20uY3kgKyB0ICogdCAqIGdlb20ueTI7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gcm9sZUNmZy5tYWluO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxNDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoc3gsIHN5LCA2LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gcm9sZUNmZy5tYWluO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBNaWRwb2ludCBSb2xlIEJhZGdlXG4gICAgY29uc3QgYncgPSBnZW9tLmJhZGdlVztcbiAgICBjb25zdCBiaCA9IGdlb20uYmFkZ2VIO1xuICAgIGNvbnN0IGJ4ID0gZ2VvbS5taWRYIC0gYncgKiAwLjU7XG4gICAgY29uc3QgYnkgPSBnZW9tLm1pZFkgLSBiaCAqIDAuNTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBvcHRzLmlzSG92ZXJlZCA/IHN0cm9rZUNvbG9yIDogJyNmYWY1ZWEnO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0cm9rZUNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjg7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBieCwgYnksIGJ3LCBiaCwgMTEpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IG9wdHMuaXNIb3ZlcmVkID8gJyNmZmZmZmYnIDogc3Ryb2tlQ29sb3I7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDkuNXB4IFNwYWNlTW9ubywgbW9ub3NwYWNlJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGNvbnN0IHByZWZpeCA9XG4gICAgICBvcHRzLmV2YWxTdGF0dXMgPT09ICdleGFjdCdcbiAgICAgICAgPyAnXHUyNzEzICdcbiAgICAgICAgOiBvcHRzLmV2YWxTdGF0dXMgPT09ICdwYXJ0aWFsJ1xuICAgICAgICAgID8gJ34gJ1xuICAgICAgICAgIDogb3B0cy5ldmFsU3RhdHVzID09PSAnd3JvbmcnXG4gICAgICAgICAgICA/ICdcdTAwRDcgJ1xuICAgICAgICAgICAgOiAnJztcbiAgICBjdHguZmlsbFRleHQocHJlZml4ICsgcm9sZUNmZy5zaG9ydCwgZ2VvbS5taWRYLCBnZW9tLm1pZFkgKyAwLjUpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0RyYWdQcmV2aWV3KFxuICAgIGZyb21SOiBOb2RlUmVjdCxcbiAgICB0eDogbnVtYmVyLFxuICAgIHR5OiBudW1iZXIsXG4gICAgc25hcHBlZDogYm9vbGVhbixcbiAgICB0aW1lOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzbmFwcGVkID8gJyMyNDZiNzMnIDogJyNiNjg2MmMnO1xuICAgIGN0eC5saW5lV2lkdGggPSBzbmFwcGVkID8gMy4yIDogMi41O1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNywgNV0pO1xuICAgIGN0eC5saW5lRGFzaE9mZnNldCA9IC10aW1lICogNDA7XG5cbiAgICBjb25zdCBteCA9IChmcm9tUi5jeCArIHR4KSAqIDAuNTtcbiAgICBjb25zdCBteSA9IChmcm9tUi5jeSArIHR5KSAqIDAuNSAtIDIwO1xuXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oZnJvbVIuY3gsIGZyb21SLmN5KTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyhteCwgbXksIHR4LCB0eSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICBjb25zdCBhbmdsZSA9IE1hdGguYXRhbjIodHkgLSBteSwgdHggLSBteCk7XG4gICAgdGhpcy5kcmF3QXJyb3dIZWFkKHR4LCB0eSwgYW5nbGUsIDExLCBzbmFwcGVkID8gJyMyNDZiNzMnIDogJyNiNjg2MmMnKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Tm9kZShcbiAgICBucjogTm9kZVJlY3QsXG4gICAgb3B0czoge1xuICAgICAgaXNIb3ZlcmVkOiBib29sZWFuO1xuICAgICAgaXNTZWxlY3RlZDogYm9vbGVhbjtcbiAgICAgIGlzSGlnaGxpZ2h0ZWQ6IGJvb2xlYW47XG4gICAgICBpc1NuYXBUYXJnZXQ6IGJvb2xlYW47XG4gICAgICByZXBsYXlTdGF0ZTogJ25vbmUnIHwgJ3NvdXJjZScgfCAndGFyZ2V0JyB8ICdkaW0nIHwgJ3Zpc2l0ZWQnO1xuICAgICAgdGltZTogbnVtYmVyO1xuICAgIH1cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgY2F0ID0gQ0FURUdPUllfQ09MT1JTW25yLm5vZGUuY2F0ZWdvcnldO1xuICAgIGNvbnN0IHggPSBuci5jeCAtIG5yLncgKiAwLjU7XG4gICAgY29uc3QgeSA9IG5yLmN5IC0gbnIuaCAqIDAuNTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgaWYgKG9wdHMucmVwbGF5U3RhdGUgPT09ICdkaW0nKSB7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjM7XG4gICAgfVxuXG4gICAgLy8gRXhwYW5kaW5nIHB1bHNlIHJpbmcgd2hlbiBoaWdobGlnaHRlZCwgc25hcCB0YXJnZXQsIG9yIHJlcGxheSBhY3RpdmVcbiAgICBpZiAob3B0cy5pc1NuYXBUYXJnZXQgfHwgb3B0cy5pc0hpZ2hsaWdodGVkIHx8IG9wdHMucmVwbGF5U3RhdGUgPT09ICdzb3VyY2UnIHx8IG9wdHMucmVwbGF5U3RhdGUgPT09ICd0YXJnZXQnKSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKG9wdHMudGltZSAqIDYpO1xuICAgICAgY29uc3QgcmluZ0NvbG9yID1cbiAgICAgICAgb3B0cy5yZXBsYXlTdGF0ZSA9PT0gJ3NvdXJjZSdcbiAgICAgICAgICA/ICcjYjY4NjJjJ1xuICAgICAgICAgIDogb3B0cy5yZXBsYXlTdGF0ZSA9PT0gJ3RhcmdldCdcbiAgICAgICAgICAgID8gJyMyNDZiNzMnXG4gICAgICAgICAgICA6IG9wdHMuaXNTbmFwVGFyZ2V0XG4gICAgICAgICAgICAgID8gJyMyNDZiNzMnXG4gICAgICAgICAgICAgIDogJyNiNjg2MmMnO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHJpbmdDb2xvcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC40ICsgMC40NSAqIHB1bHNlO1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4IC0gNSAtIHB1bHNlICogMywgeSAtIDUgLSBwdWxzZSAqIDMsIG5yLncgKyAxMCArIHB1bHNlICogNiwgbnIuaCArIDEwICsgcHVsc2UgKiA2LCAxMyk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIENhcmQgc2hhZG93XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSgyOCwgMzYsIDQzLCAwLjE2KSc7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSBvcHRzLmlzSG92ZXJlZCB8fCBvcHRzLmlzU2VsZWN0ZWQgPyAxNiA6IDk7XG4gICAgY3R4LnNoYWRvd09mZnNldFkgPSBvcHRzLmlzSG92ZXJlZCA/IDUgOiAzO1xuXG4gICAgLy8gQXJjaGl2YWwgY2FyZCBib2R5XG4gICAgY3R4LmZpbGxTdHlsZSA9IG9wdHMuaXNTZWxlY3RlZCA/ICcjZmZmZGY4JyA6ICcjZmFmNWVhJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBvcHRzLmlzU2VsZWN0ZWQgfHwgb3B0cy5pc0hvdmVyZWQgPyBjYXQuYWNjZW50IDogJyM4YzdhNWYnO1xuICAgIGN0eC5saW5lV2lkdGggPSBvcHRzLmlzU2VsZWN0ZWQgfHwgb3B0cy5pc0hvdmVyZWQgPyAyLjQgOiAxLjY7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4LCB5LCBuci53LCBuci5oLCA5KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTGVmdCBjYXRlZ29yeSBhY2NlbnQgYmFyXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gY2F0LmFjY2VudDtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHggKyAxLCB5ICsgMSwgNiwgbnIuaCAtIDIsIDQpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFJhc3RlciBlbWJsZW0gbWVkYWxsaW9uIG9uIGxlZnQgaW5zaWRlIGNhcmRcbiAgICBjb25zdCBlbWJsZW1TaXplID0gTWF0aC5taW4oNDQsIG5yLmggLSAyMCk7XG4gICAgY29uc3QgZW1ibGVtWCA9IHggKyAxNDtcbiAgICBjb25zdCBlbWJsZW1ZID0gbnIuY3kgLSBlbWJsZW1TaXplICogMC41O1xuICAgIGNvbnN0IGltZyA9IHRoaXMuYXNzZXRzLmVtYmxlbXNbbnIubm9kZS5jYXRlZ29yeV07XG4gICAgaWYgKGltZyAmJiBpbWcuY29tcGxldGUgJiYgaW1nLm5hdHVyYWxXaWR0aCA+IDApIHtcbiAgICAgIGN0eC5kcmF3SW1hZ2UoaW1nLCBlbWJsZW1YLCBlbWJsZW1ZLCBlbWJsZW1TaXplLCBlbWJsZW1TaXplKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGNhdC5waWxsO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhlbWJsZW1YICsgZW1ibGVtU2l6ZSAqIDAuNSwgbnIuY3ksIGVtYmxlbVNpemUgKiAwLjQ1LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIFRleHQgY29sdW1uIGluc2lkZSBub2RlXG4gICAgY29uc3QgdGV4dFggPSBlbWJsZW1YICsgZW1ibGVtU2l6ZSArIDg7XG4gICAgY29uc3QgbWF4VGV4dFcgPSBuci53IC0gKHRleHRYIC0geCkgLSAxMDtcblxuICAgIC8vIENhdGVnb3J5IG1pY3JvLXBpbGxcbiAgICBjdHguZmlsbFN0eWxlID0gY2F0LmFjY2VudDtcbiAgICBjdHguZm9udCA9ICc3MDAgOXB4IFNwYWNlTW9ubywgbW9ub3NwYWNlJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBjdHguZmlsbFRleHQoY2F0LmxhYmVsLCB0ZXh0WCwgeSArIDExKTtcblxuICAgIC8vIE5vZGUgbGFiZWwgKHdyYXBwZWQgdG8gbWF4IDIgbGluZXMpXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMWMyNDJiJztcbiAgICBjb25zdCBmb250U2l6ZSA9IG5yLncgPCAxMzUgPyAxMSA6IDEyLjU7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Zm9udFNpemV9cHggU3BlY3RyYWwsIEdlb3JnaWEsIHNlcmlmYDtcbiAgICB0aGlzLmRyYXdXcmFwcGVkVGV4dChjdHgsIG5yLm5vZGUubGFiZWwsIHRleHRYLCB5ICsgMjUsIG1heFRleHRXLCBmb250U2l6ZSAqIDEuMTgsIDIpO1xuXG4gICAgLy8gU21hbGwgYnJhc3MgY29ubmVjdGlvbiBwb3J0IGRvdCBvbiByaWdodCBlZGdlIHdoZW4gaG92ZXJlZC9zZWxlY3RlZFxuICAgIGlmIChvcHRzLmlzSG92ZXJlZCB8fCBvcHRzLmlzU2VsZWN0ZWQpIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2I2ODYyYyc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzFjMjQyYic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh4ICsgbnIudywgbnIuY3ksIDUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1dyYXBwZWRUZXh0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHRleHQ6IHN0cmluZyxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIG1heFc6IG51bWJlcixcbiAgICBsaW5lSDogbnVtYmVyLFxuICAgIG1heExpbmVzOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3Qgd29yZHMgPSB0ZXh0LnNwbGl0KCcgJyk7XG4gICAgY29uc3QgbGluZXM6IHN0cmluZ1tdID0gW107XG4gICAgbGV0IGN1cnJlbnQgPSAnJztcbiAgICBmb3IgKGNvbnN0IHdvcmQgb2Ygd29yZHMpIHtcbiAgICAgIGNvbnN0IHRlc3QgPSBjdXJyZW50ID8gYCR7Y3VycmVudH0gJHt3b3JkfWAgOiB3b3JkO1xuICAgICAgaWYgKGN0eC5tZWFzdXJlVGV4dCh0ZXN0KS53aWR0aCA+IG1heFcgJiYgY3VycmVudCkge1xuICAgICAgICBsaW5lcy5wdXNoKGN1cnJlbnQpO1xuICAgICAgICBjdXJyZW50ID0gd29yZDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN1cnJlbnQgPSB0ZXN0O1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoY3VycmVudCkgbGluZXMucHVzaChjdXJyZW50KTtcblxuICAgIGNvbnN0IHZpc2libGUgPSBsaW5lcy5zbGljZSgwLCBtYXhMaW5lcyk7XG4gICAgdmlzaWJsZS5mb3JFYWNoKChsaW5lLCBpZHgpID0+IHtcbiAgICAgIGN0eC5maWxsVGV4dChsaW5lLCB4LCB5ICsgaWR4ICogbGluZUgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QXJyb3dIZWFkKHg6IG51bWJlciwgeTogbnVtYmVyLCBhbmdsZTogbnVtYmVyLCBzaXplOiBudW1iZXIsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUoeCwgeSk7XG4gICAgY3R4LnJvdGF0ZShhbmdsZSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDAsIDApO1xuICAgIGN0eC5saW5lVG8oLXNpemUsIC1zaXplICogMC41Nik7XG4gICAgY3R4LmxpbmVUbygtc2l6ZSAqIDAuNzIsIDApO1xuICAgIGN0eC5saW5lVG8oLXNpemUsIHNpemUgKiAwLjU2KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByb3VuZFJlY3QoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHI6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCByYWQgPSBNYXRoLm1pbihyLCB3ICogMC41LCBoICogMC41KTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgcmFkLCB5KTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHksIHggKyB3LCB5ICsgaCwgcmFkKTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHkgKyBoLCB4LCB5ICsgaCwgcmFkKTtcbiAgICBjdHguYXJjVG8oeCwgeSArIGgsIHgsIHksIHJhZCk7XG4gICAgY3R4LmFyY1RvKHgsIHksIHggKyB3LCB5LCByYWQpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEhpc3RvcmljYWxDYXNlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgSElTVE9SSUNBTF9DQVNFUzogSGlzdG9yaWNhbENhc2VbXSA9IFtcbiAge1xuICAgIGlkOiAncHJpbnRpbmctcHJlc3MnLFxuICAgIGNvZGU6ICdDQVNFIDAxIC8vIDE0NTBcdTIwMTMxNTUwJyxcbiAgICBzaG9ydFRpdGxlOiAnQ2FzZSAxOiBQcmVzcycsXG4gICAgdGl0bGU6ICdUaGUgUHJpbnRpbmcgUHJlc3MsIFRyYWRlIFJvdXRlcyAmIExpdGVyYWN5JyxcbiAgICBlcmFMYWJlbDogJzE0NTAgXHUyMDEzIDE1NTAgQ0UnLFxuICAgIGR1cmF0aW9uU2Vjb25kczogOTAsXG4gICAgcGFzc2FnZTogW1xuICAgICAgeyB0ZXh0OiAnSW4gdGhlIG1pZC1maWZ0ZWVudGggY2VudHVyeSwgJyB9LFxuICAgICAgeyB0ZXh0OiAnTWFzdGVyIFByaW50ZXJzJywgbm9kZUlkOiAnbWFzdGVyX3ByaW50ZXJzJyB9LFxuICAgICAgeyB0ZXh0OiAnIGFkYXB0ZWQgc2NyZXctcHJlc3MgbWVjaGFuaWNzIGFuZCByZXVzYWJsZSBtZXRhbCB0eXBlIHRvIGJ1aWxkIHRoZSAnIH0sXG4gICAgICB7IHRleHQ6ICdNb3ZhYmxlLVR5cGUgUHJlc3MnLCBub2RlSWQ6ICdwcmludGluZ19wcmVzcycgfSxcbiAgICAgIHsgdGV4dDogJywgYSBicmVha3Rocm91Z2ggdGhhdCBzbGFzaGVkIHRoZSBjb3N0IG9mIHJlcHJvZHVjaW5nIGJvb2tzLiBBbG9uZyBidXN0bGluZyAnIH0sXG4gICAgICB7IHRleHQ6ICdSaXZlciAmIFNlYSBUcmFkZSBSb3V0ZXMnLCBub2RlSWQ6ICd0cmFkZV9yb3V0ZXMnIH0sXG4gICAgICB7IHRleHQ6ICcsICcgfSxcbiAgICAgIHsgdGV4dDogJ1RyYXZlbGluZyBNZXJjaGFudHMnLCBub2RlSWQ6ICdtZXJjaGFudHMnIH0sXG4gICAgICB7IHRleHQ6ICcgc2hpcHBlZCBjcmF0ZXMgb2YgYWZmb3JkYWJsZSBwYW1waGxldHMgYW5kIGFsbWFuYWNzIGZyb20gd29ya3Nob3AgdG93bnMgdG8gZGlzdGFudCBwb3J0cywgdHVybmluZyBsb2NhbCBwcmludCBydW5zIGludG8gY29udGluZW50LXdpZGUgY2lyY3VsYXRpb24uIEFzIGluZXhwZW5zaXZlIHRleHRzIGZsb29kZWQgdXJiYW4gc3RhbGxzLCAnIH0sXG4gICAgICB7IHRleHQ6ICdWZXJuYWN1bGFyIExpdGVyYWN5Jywgbm9kZUlkOiAnbGl0ZXJhY3knIH0sXG4gICAgICB7IHRleHQ6ICcgc3VyZ2VkIGFtb25nIGFydGlzYW5zIGFuZCBzaG9wa2VlcGVycyB3aG8gaGFkIG5ldmVyIHN0dWRpZWQgY2xhc3NpY2FsIExhdGluLiBZZXQgdGhpcyByYXBpZCBjaXJjdWxhdGlvbiBvZiBpZGVhcyBhbHNvIHNwYXJrZWQgJyB9LFxuICAgICAgeyB0ZXh0OiAnVW5hdXRob3JpemVkIFBhbXBobGV0IFdhcnMnLCBub2RlSWQ6ICdwYW1waGxldF93YXJzJyB9LFxuICAgICAgeyB0ZXh0OiAnLCBhcyByaXZhbCB0b3ducyBwcmludGVkIGNvbXBldGluZyBicm9hZHNpZGVzIGZhc3RlciB0aGFuIGNpdHkgY291bmNpbHMgY291bGQgaW5zcGVjdCBvciByZWd1bGF0ZSB0aGVtLicgfSxcbiAgICBdLFxuICAgIG5vZGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbWFzdGVyX3ByaW50ZXJzJyxcbiAgICAgICAgbGFiZWw6ICdNYXN0ZXIgUHJpbnRlcnMnLFxuICAgICAgICBzaG9ydExhYmVsOiAnUHJpbnRlcnMnLFxuICAgICAgICBjYXRlZ29yeTogJ3BlcnNvbicsXG4gICAgICAgIGVyYVRhZzogJ0FSVElTQU5TJyxcbiAgICAgICAgbng6IDAuMTIsXG4gICAgICAgIG55OiAwLjI1LFxuICAgICAgICBxdW90ZTogJ1x1MjAxQ01hc3RlciBQcmludGVycyBhZGFwdGVkIHNjcmV3LXByZXNzIG1lY2hhbmljcyBhbmQgcmV1c2FibGUgbWV0YWwgdHlwZSB0byBidWlsZCB0aGUgTW92YWJsZS1UeXBlIFByZXNzLlx1MjAxRCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3ByaW50aW5nX3ByZXNzJyxcbiAgICAgICAgbGFiZWw6ICdNb3ZhYmxlLVR5cGUgUHJlc3MnLFxuICAgICAgICBzaG9ydExhYmVsOiAnUHJlc3MnLFxuICAgICAgICBjYXRlZ29yeTogJ2V2ZW50JyxcbiAgICAgICAgZXJhVGFnOiAnSU5OT1ZBVElPTicsXG4gICAgICAgIG54OiAwLjQ4LFxuICAgICAgICBueTogMC4yMyxcbiAgICAgICAgcXVvdGU6ICdcdTIwMUNBIGJyZWFrdGhyb3VnaCB0aGF0IHNsYXNoZWQgdGhlIGNvc3Qgb2YgcmVwcm9kdWNpbmcgYm9va3MuXHUyMDFEJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbWVyY2hhbnRzJyxcbiAgICAgICAgbGFiZWw6ICdUcmF2ZWxpbmcgTWVyY2hhbnRzJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ01lcmNoYW50cycsXG4gICAgICAgIGNhdGVnb3J5OiAncGVyc29uJyxcbiAgICAgICAgZXJhVGFnOiAnVFJBREVSUycsXG4gICAgICAgIG54OiAwLjEyLFxuICAgICAgICBueTogMC43NCxcbiAgICAgICAgcXVvdGU6ICdcdTIwMUNUcmF2ZWxpbmcgTWVyY2hhbnRzIHNoaXBwZWQgY3JhdGVzIG9mIGFmZm9yZGFibGUgcGFtcGhsZXRzIGFuZCBhbG1hbmFjcyBmcm9tIHdvcmtzaG9wIHRvd25zIHRvIGRpc3RhbnQgcG9ydHMuXHUyMDFEJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndHJhZGVfcm91dGVzJyxcbiAgICAgICAgbGFiZWw6ICdSaXZlciAmIFNlYSBSb3V0ZXMnLFxuICAgICAgICBzaG9ydExhYmVsOiAnVHJhZGUgUm91dGVzJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdldmVudCcsXG4gICAgICAgIGVyYVRhZzogJ05FVFdPUksnLFxuICAgICAgICBueDogMC40OCxcbiAgICAgICAgbnk6IDAuNzQsXG4gICAgICAgIHF1b3RlOiAnXHUyMDFDQWxvbmcgYnVzdGxpbmcgUml2ZXIgJiBTZWEgVHJhZGUgUm91dGVzLi4uIHR1cm5pbmcgbG9jYWwgcHJpbnQgcnVucyBpbnRvIGNvbnRpbmVudC13aWRlIGNpcmN1bGF0aW9uLlx1MjAxRCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2xpdGVyYWN5JyxcbiAgICAgICAgbGFiZWw6ICdWZXJuYWN1bGFyIExpdGVyYWN5JyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ0xpdGVyYWN5JyxcbiAgICAgICAgY2F0ZWdvcnk6ICdpZGVhJyxcbiAgICAgICAgZXJhVGFnOiAnU0hJRlQnLFxuICAgICAgICBueDogMC44NixcbiAgICAgICAgbnk6IDAuMzQsXG4gICAgICAgIHF1b3RlOiAnXHUyMDFDVmVybmFjdWxhciBMaXRlcmFjeSBzdXJnZWQgYW1vbmcgYXJ0aXNhbnMgYW5kIHNob3BrZWVwZXJzIHdobyBoYWQgbmV2ZXIgc3R1ZGllZCBjbGFzc2ljYWwgTGF0aW4uXHUyMDFEJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncGFtcGhsZXRfd2FycycsXG4gICAgICAgIGxhYmVsOiAnUGFtcGhsZXQgV2FycycsXG4gICAgICAgIHNob3J0TGFiZWw6ICdQYW1waGxldHMnLFxuICAgICAgICBjYXRlZ29yeTogJ2lkZWEnLFxuICAgICAgICBlcmFUYWc6ICdSSVBQTEUnLFxuICAgICAgICBueDogMC44NixcbiAgICAgICAgbnk6IDAuNzQsXG4gICAgICAgIHF1b3RlOiAnXHUyMDFDU3BhcmtlZCBVbmF1dGhvcml6ZWQgUGFtcGhsZXQgV2FycywgYXMgcml2YWwgdG93bnMgcHJpbnRlZCBjb21wZXRpbmcgYnJvYWRzaWRlcyBmYXN0ZXIgdGhhbiBjaXR5IGNvdW5jaWxzIGNvdWxkIHJlZ3VsYXRlLlx1MjAxRCcsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY2Fub25pY2FsTGlua3M6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMS0xJyxcbiAgICAgICAgZnJvbTogJ21hc3Rlcl9wcmludGVycycsXG4gICAgICAgIHRvOiAncHJpbnRpbmdfcHJlc3MnLFxuICAgICAgICByb2xlOiAnY2F0YWx5c3QnLFxuICAgICAgICBzdGVwOiAxLFxuICAgICAgICBleHBsYW5hdGlvbjogJ01hc3RlciBQcmludGVycyBzcGFya2VkIHRoZSBNb3ZhYmxlLVR5cGUgUHJlc3MgYnkgY29tYmluaW5nIHNjcmV3LXByZXNzIG1lY2hhbmljcyB3aXRoIG1ldGFsIHR5cGUuJyxcbiAgICAgICAgcXVvdGU6ICdcdTIwMUNNYXN0ZXIgUHJpbnRlcnMgYWRhcHRlZCBzY3Jldy1wcmVzcyBtZWNoYW5pY3MgYW5kIHJldXNhYmxlIG1ldGFsIHR5cGUgdG8gYnVpbGQgdGhlIE1vdmFibGUtVHlwZSBQcmVzcy5cdTIwMUQnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMS0yJyxcbiAgICAgICAgZnJvbTogJ3ByaW50aW5nX3ByZXNzJyxcbiAgICAgICAgdG86ICdsaXRlcmFjeScsXG4gICAgICAgIHJvbGU6ICdjYXRhbHlzdCcsXG4gICAgICAgIHN0ZXA6IDIsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnQWZmb3JkYWJsZSBwcmludGVkIGJvb2tzIGRpcmVjdGx5IG9wZW5lZCByZWFkaW5nIGluIGV2ZXJ5ZGF5IGxhbmd1YWdlcyB0byBhcnRpc2FucyBhbmQgc2hvcGtlZXBlcnMuJyxcbiAgICAgICAgcXVvdGU6ICdcdTIwMUNTbGFzaGVkIHRoZSBjb3N0IG9mIHJlcHJvZHVjaW5nIGJvb2tzLi4uIFZlcm5hY3VsYXIgTGl0ZXJhY3kgc3VyZ2VkIGFtb25nIGFydGlzYW5zIGFuZCBzaG9wa2VlcGVycy5cdTIwMUQnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMS0zJyxcbiAgICAgICAgZnJvbTogJ21lcmNoYW50cycsXG4gICAgICAgIHRvOiAndHJhZGVfcm91dGVzJyxcbiAgICAgICAgcm9sZTogJ2FjY2VsZXJhbnQnLFxuICAgICAgICBzdGVwOiAyLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1RyYXZlbGluZyBNZXJjaGFudHMgYW1wbGlmaWVkIFRyYWRlIFJvdXRlcyBieSBjYXJyeWluZyBjcmF0ZXMgb2YgY2hlYXAgcGFtcGhsZXRzIHRvIGRpc3RhbnQgcG9ydHMuJyxcbiAgICAgICAgcXVvdGU6ICdcdTIwMUNUcmF2ZWxpbmcgTWVyY2hhbnRzIHNoaXBwZWQgY3JhdGVzIG9mIGFmZm9yZGFibGUgcGFtcGhsZXRzIGFuZCBhbG1hbmFjcy4uLiB0byBkaXN0YW50IHBvcnRzLlx1MjAxRCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxLTQnLFxuICAgICAgICBmcm9tOiAndHJhZGVfcm91dGVzJyxcbiAgICAgICAgdG86ICdsaXRlcmFjeScsXG4gICAgICAgIHJvbGU6ICdhY2NlbGVyYW50JyxcbiAgICAgICAgc3RlcDogMyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdDb250aW5lbnQtd2lkZSBUcmFkZSBSb3V0ZXMgYWNjZWxlcmF0ZWQgVmVybmFjdWxhciBMaXRlcmFjeSBmYXIgYmV5b25kIHRoZSBvcmlnaW5hbCBwcmludGluZyB0b3ducy4nLFxuICAgICAgICBxdW90ZTogJ1x1MjAxQ1R1cm5pbmcgbG9jYWwgcHJpbnQgcnVucyBpbnRvIGNvbnRpbmVudC13aWRlIGNpcmN1bGF0aW9uLi4uIGluZXhwZW5zaXZlIHRleHRzIGZsb29kZWQgdXJiYW4gc3RhbGxzLlx1MjAxRCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxLTUnLFxuICAgICAgICBmcm9tOiAnbGl0ZXJhY3knLFxuICAgICAgICB0bzogJ3BhbXBobGV0X3dhcnMnLFxuICAgICAgICByb2xlOiAnY29uc2VxdWVuY2UnLFxuICAgICAgICBzdGVwOiA0LFxuICAgICAgICBleHBsYW5hdGlvbjogJ1N1cmdpbmcgbGl0ZXJhY3kgdW5leHBlY3RlZGx5IGZ1ZWxlZCB1bnJlZ3VsYXRlZCBQYW1waGxldCBXYXJzIGZhc3RlciB0aGFuIGNpdHkgY291bmNpbHMgY291bGQgbW9uaXRvci4nLFxuICAgICAgICBxdW90ZTogJ1x1MjAxQ1RoaXMgcmFwaWQgY2lyY3VsYXRpb24gb2YgaWRlYXMgYWxzbyBzcGFya2VkIFVuYXV0aG9yaXplZCBQYW1waGxldCBXYXJzLlx1MjAxRCcsXG4gICAgICB9LFxuICAgIF0sXG4gICAgYWx0ZXJuYXRlTGlua3M6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMS1hbHQtMScsXG4gICAgICAgIGZyb206ICdwcmludGluZ19wcmVzcycsXG4gICAgICAgIHRvOiAncGFtcGhsZXRfd2FycycsXG4gICAgICAgIHJvbGU6ICdjb25zZXF1ZW5jZScsXG4gICAgICAgIHN0ZXA6IDQsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnQ2hlYXAsIHJhcGlkIHByaW50aW5nIGRpcmVjdGx5IGVuYWJsZWQgY29tcGV0aW5nIGJyb2Fkc2lkZXMgdGhhdCBvdXRwYWNlZCBjaXR5IHJlZ3VsYXRvcnMuJyxcbiAgICAgICAgcXVvdGU6ICdcdTIwMUNSaXZhbCB0b3ducyBwcmludGVkIGNvbXBldGluZyBicm9hZHNpZGVzIGZhc3RlciB0aGFuIGNpdHkgY291bmNpbHMgY291bGQgaW5zcGVjdCBvciByZWd1bGF0ZSB0aGVtLlx1MjAxRCcsXG4gICAgICAgIGlzQm9udXNBbHRlcm5hdGU6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxLWFsdC0yJyxcbiAgICAgICAgZnJvbTogJ3ByaW50aW5nX3ByZXNzJyxcbiAgICAgICAgdG86ICd0cmFkZV9yb3V0ZXMnLFxuICAgICAgICByb2xlOiAnYWNjZWxlcmFudCcsXG4gICAgICAgIHN0ZXA6IDIsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnSGlnaC12b2x1bWUgYm9vayBwcm9kdWN0aW9uIGdhdmUgbWVyY2hhbnRzIGxpZ2h0d2VpZ2h0LCBoaWdoLWRlbWFuZCBjYXJnbyBmb3Igc2hpcHBpbmcgcm91dGVzLicsXG4gICAgICAgIHF1b3RlOiAnXHUyMDFDQ3JhdGVzIG9mIGFmZm9yZGFibGUgcGFtcGhsZXRzIGFuZCBhbG1hbmFjcy4uLiB0dXJuaW5nIGxvY2FsIHByaW50IHJ1bnMgaW50byBjb250aW5lbnQtd2lkZSBjaXJjdWxhdGlvbi5cdTIwMUQnLFxuICAgICAgICBpc0JvbnVzQWx0ZXJuYXRlOiB0cnVlLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXG4gIHtcbiAgICBpZDogJ29jZWFuaWMtZXhjaGFuZ2UnLFxuICAgIGNvZGU6ICdDQVNFIDAyIC8vIDE1MDBcdTIwMTMxNzAwJyxcbiAgICBzaG9ydFRpdGxlOiAnQ2FzZSAyOiBDcm9wcycsXG4gICAgdGl0bGU6ICdUaGUgT2NlYW5pYyBFeGNoYW5nZSAmIEFncmljdWx0dXJhbCBTaGlmdHMnLFxuICAgIGVyYUxhYmVsOiAnMTUwMCBcdTIwMTMgMTcwMCBDRScsXG4gICAgZHVyYXRpb25TZWNvbmRzOiA5MCxcbiAgICBwYXNzYWdlOiBbXG4gICAgICB7IHRleHQ6ICdXaGVuICcgfSxcbiAgICAgIHsgdGV4dDogJ09jZWFuaWMgTmF2aWdhdG9ycycsIG5vZGVJZDogJ25hdmlnYXRvcnMnIH0sXG4gICAgICB7IHRleHQ6ICcgY2hhcnRlZCBzdGVhZHkgd2luZCBneXJlcyBhY3Jvc3MgdGhlIEF0bGFudGljLCB0aGV5IG9wZW5lZCB0aGUgJyB9LFxuICAgICAgeyB0ZXh0OiAnVHJhbnNhdGxhbnRpYyBFeGNoYW5nZScsIG5vZGVJZDogJ2V4Y2hhbmdlJyB9LFxuICAgICAgeyB0ZXh0OiAnLCBjb25uZWN0aW5nIGVhc3Rlcm4gYW5kIHdlc3Rlcm4gaGVtaXNwaGVyZXMgZm9yIHRoZSBmaXJzdCB0aW1lIGluIG1pbGxlbm5pYS4gJyB9LFxuICAgICAgeyB0ZXh0OiAnQm90YW5pc3RzICYgUGxhbnRlcnMnLCBub2RlSWQ6ICdib3RhbmlzdHMnIH0sXG4gICAgICB7IHRleHQ6ICcgYWN0aXZlbHkgY2F0YWxvZ2VkIGFuZCBhZGFwdGVkIGhhcmR5IEFuZGVhbiBwb3RhdG9lcyBhbmQgbWFpemUgdGhyb3VnaCAnIH0sXG4gICAgICB7IHRleHQ6ICdDcm9wIFRyYW5zcGxhbnRpbmcnLCBub2RlSWQ6ICdjcm9wX3RyYW5zcGxhbnRpbmcnIH0sXG4gICAgICB7IHRleHQ6ICcsIG11bHRpcGx5aW5nIGNhbG9yaWVzIGhhcnZlc3RlZCBwZXIgYWNyZSBhY3Jvc3MgdGVtcGVyYXRlIHNvaWxzLiBBcyBmb29kIHN1cHBsaWVzIHN0YWJpbGl6ZWQsIGEgJyB9LFxuICAgICAgeyB0ZXh0OiAnUG9wdWxhdGlvbiBCb29tJywgbm9kZUlkOiAncG9wdWxhdGlvbl9ib29tJyB9LFxuICAgICAgeyB0ZXh0OiAnIHN3ZXB0IHRocm91Z2ggZm9ybWVybHkgZmFtaW5lLXByb25lIHByb3ZpbmNlcywgdHJhbnNmb3JtaW5nIHJ1cmFsIHZpbGxhZ2VzIGludG8gZGVuc2UgbWFya2V0IHRvd25zLiBIb3dldmVyLCByZWx5aW5nIGhlYXZpbHkgb24gc2luZ2xlIGhpZ2gteWllbGQgc3RhcGxlcyBhbHNvIGNyZWF0ZWQgJyB9LFxuICAgICAgeyB0ZXh0OiAnTW9ub2N1bHR1cmUgUmlzaycsIG5vZGVJZDogJ21vbm9jdWx0dXJlJyB9LFxuICAgICAgeyB0ZXh0OiAnLCBsZWF2aW5nIGVudGlyZSBmYXJtaW5nIHJlZ2lvbnMgdnVsbmVyYWJsZSB3aGVuIHVuZmFtaWxpYXIgY3JvcCBibGlnaHRzIGxhdGVyIGNyb3NzZWQgdGhvc2Ugc2FtZSBzaGlwcGluZyBsYW5lcy4nIH0sXG4gICAgXSxcbiAgICBub2RlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ25hdmlnYXRvcnMnLFxuICAgICAgICBsYWJlbDogJ09jZWFuaWMgTmF2aWdhdG9ycycsXG4gICAgICAgIHNob3J0TGFiZWw6ICdOYXZpZ2F0b3JzJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdwZXJzb24nLFxuICAgICAgICBlcmFUYWc6ICdNQVJJTkVSUycsXG4gICAgICAgIG54OiAwLjEyLFxuICAgICAgICBueTogMC4yNSxcbiAgICAgICAgcXVvdGU6ICdcdTIwMUNPY2VhbmljIE5hdmlnYXRvcnMgY2hhcnRlZCBzdGVhZHkgd2luZCBneXJlcyBhY3Jvc3MgdGhlIEF0bGFudGljLCBvcGVuaW5nIHRoZSBUcmFuc2F0bGFudGljIEV4Y2hhbmdlLlx1MjAxRCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2V4Y2hhbmdlJyxcbiAgICAgICAgbGFiZWw6ICdUcmFuc2F0bGFudGljIEV4Y2hhbmdlJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ0V4Y2hhbmdlJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdldmVudCcsXG4gICAgICAgIGVyYVRhZzogJ0NPTlRBQ1QnLFxuICAgICAgICBueDogMC40OCxcbiAgICAgICAgbnk6IDAuMjMsXG4gICAgICAgIHF1b3RlOiAnXHUyMDFDQ29ubmVjdGluZyBlYXN0ZXJuIGFuZCB3ZXN0ZXJuIGhlbWlzcGhlcmVzIGZvciB0aGUgZmlyc3QgdGltZSBpbiBtaWxsZW5uaWEuXHUyMDFEJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYm90YW5pc3RzJyxcbiAgICAgICAgbGFiZWw6ICdCb3RhbmlzdHMgJiBQbGFudGVycycsXG4gICAgICAgIHNob3J0TGFiZWw6ICdCb3RhbmlzdHMnLFxuICAgICAgICBjYXRlZ29yeTogJ3BlcnNvbicsXG4gICAgICAgIGVyYVRhZzogJ1NDSE9MQVJTJyxcbiAgICAgICAgbng6IDAuMTIsXG4gICAgICAgIG55OiAwLjc0LFxuICAgICAgICBxdW90ZTogJ1x1MjAxQ0JvdGFuaXN0cyAmIFBsYW50ZXJzIGFjdGl2ZWx5IGNhdGFsb2dlZCBhbmQgYWRhcHRlZCBoYXJkeSBBbmRlYW4gcG90YXRvZXMgYW5kIG1haXplLlx1MjAxRCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2Nyb3BfdHJhbnNwbGFudGluZycsXG4gICAgICAgIGxhYmVsOiAnQ3JvcCBUcmFuc3BsYW50aW5nJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ0Nyb3BzJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdpZGVhJyxcbiAgICAgICAgZXJhVGFnOiAnQUdST05PTVknLFxuICAgICAgICBueDogMC40OCxcbiAgICAgICAgbnk6IDAuNzQsXG4gICAgICAgIHF1b3RlOiAnXHUyMDFDTXVsdGlwbHlpbmcgY2Fsb3JpZXMgaGFydmVzdGVkIHBlciBhY3JlIGFjcm9zcyB0ZW1wZXJhdGUgc29pbHMuXHUyMDFEJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncG9wdWxhdGlvbl9ib29tJyxcbiAgICAgICAgbGFiZWw6ICdQb3B1bGF0aW9uIEJvb20nLFxuICAgICAgICBzaG9ydExhYmVsOiAnUG9wdWxhdGlvbicsXG4gICAgICAgIGNhdGVnb3J5OiAnZXZlbnQnLFxuICAgICAgICBlcmFUYWc6ICdHUk9XVEgnLFxuICAgICAgICBueDogMC44NixcbiAgICAgICAgbnk6IDAuMzQsXG4gICAgICAgIHF1b3RlOiAnXHUyMDFDQSBQb3B1bGF0aW9uIEJvb20gc3dlcHQgdGhyb3VnaCBmb3JtZXJseSBmYW1pbmUtcHJvbmUgcHJvdmluY2VzLCB0cmFuc2Zvcm1pbmcgcnVyYWwgdmlsbGFnZXMuXHUyMDFEJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbW9ub2N1bHR1cmUnLFxuICAgICAgICBsYWJlbDogJ01vbm9jdWx0dXJlIFJpc2snLFxuICAgICAgICBzaG9ydExhYmVsOiAnTW9ub2N1bHR1cmUnLFxuICAgICAgICBjYXRlZ29yeTogJ2lkZWEnLFxuICAgICAgICBlcmFUYWc6ICdSSVBQTEUnLFxuICAgICAgICBueDogMC44NixcbiAgICAgICAgbnk6IDAuNzQsXG4gICAgICAgIHF1b3RlOiAnXHUyMDFDUmVseWluZyBoZWF2aWx5IG9uIHNpbmdsZSBoaWdoLXlpZWxkIHN0YXBsZXMgbGVmdCBlbnRpcmUgcmVnaW9ucyB2dWxuZXJhYmxlIHdoZW4gY3JvcCBibGlnaHRzIGNyb3NzZWQgc2hpcHBpbmcgbGFuZXMuXHUyMDFEJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjYW5vbmljYWxMaW5rczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MyLTEnLFxuICAgICAgICBmcm9tOiAnbmF2aWdhdG9ycycsXG4gICAgICAgIHRvOiAnZXhjaGFuZ2UnLFxuICAgICAgICByb2xlOiAnY2F0YWx5c3QnLFxuICAgICAgICBzdGVwOiAxLFxuICAgICAgICBleHBsYW5hdGlvbjogJ09jZWFuaWMgTmF2aWdhdG9ycyBzcGFya2VkIHRoZSBUcmFuc2F0bGFudGljIEV4Y2hhbmdlIGJ5IGNoYXJ0aW5nIHJlbGlhYmxlIEF0bGFudGljIHdpbmQgZ3lyZXMuJyxcbiAgICAgICAgcXVvdGU6ICdcdTIwMUNPY2VhbmljIE5hdmlnYXRvcnMgY2hhcnRlZCBzdGVhZHkgd2luZCBneXJlcyBhY3Jvc3MgdGhlIEF0bGFudGljLCB0aGV5IG9wZW5lZCB0aGUgVHJhbnNhdGxhbnRpYyBFeGNoYW5nZS5cdTIwMUQnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMi0yJyxcbiAgICAgICAgZnJvbTogJ2V4Y2hhbmdlJyxcbiAgICAgICAgdG86ICdjcm9wX3RyYW5zcGxhbnRpbmcnLFxuICAgICAgICByb2xlOiAnY2F0YWx5c3QnLFxuICAgICAgICBzdGVwOiAyLFxuICAgICAgICBleHBsYW5hdGlvbjogJ0hlbWlzcGhlcmljIGNvbnRhY3QgaW50cm9kdWNlZCBwb3RhdG9lcyBhbmQgbWFpemUgdG8gcmVnaW9ucyB0aGF0IGhhZCBuZXZlciBncm93biB0aGVtIGJlZm9yZS4nLFxuICAgICAgICBxdW90ZTogJ1x1MjAxQ09wZW5lZCB0aGUgVHJhbnNhdGxhbnRpYyBFeGNoYW5nZS4uLiBhZGFwdGVkIGhhcmR5IEFuZGVhbiBwb3RhdG9lcyBhbmQgbWFpemUuXHUyMDFEJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzItMycsXG4gICAgICAgIGZyb206ICdib3RhbmlzdHMnLFxuICAgICAgICB0bzogJ2Nyb3BfdHJhbnNwbGFudGluZycsXG4gICAgICAgIHJvbGU6ICdhY2NlbGVyYW50JyxcbiAgICAgICAgc3RlcDogMixcbiAgICAgICAgZXhwbGFuYXRpb246ICdCb3RhbmlzdHMgJiBQbGFudGVycyBhY2NlbGVyYXRlZCBDcm9wIFRyYW5zcGxhbnRpbmcgYnkgY2F0YWxvZ2luZyBhbmQgYWRhcHRpbmcgcGxhbnRzIHRvIGxvY2FsIHNvaWxzLicsXG4gICAgICAgIHF1b3RlOiAnXHUyMDFDQm90YW5pc3RzICYgUGxhbnRlcnMgYWN0aXZlbHkgY2F0YWxvZ2VkIGFuZCBhZGFwdGVkIGhhcmR5IEFuZGVhbiBwb3RhdG9lcyBhbmQgbWFpemUuXHUyMDFEJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzItNCcsXG4gICAgICAgIGZyb206ICdjcm9wX3RyYW5zcGxhbnRpbmcnLFxuICAgICAgICB0bzogJ3BvcHVsYXRpb25fYm9vbScsXG4gICAgICAgIHJvbGU6ICdhY2NlbGVyYW50JyxcbiAgICAgICAgc3RlcDogMyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdIaWdoZXIgY2Fsb3JpZXMgcGVyIGFjcmUgc3RhYmlsaXplZCBoYXJ2ZXN0cyBhbmQgYW1wbGlmaWVkIHBvcHVsYXRpb24gZ3Jvd3RoIGFjcm9zcyB0ZW1wZXJhdGUgcmVnaW9ucy4nLFxuICAgICAgICBxdW90ZTogJ1x1MjAxQ011bHRpcGx5aW5nIGNhbG9yaWVzIGhhcnZlc3RlZCBwZXIgYWNyZS4uLiBhIFBvcHVsYXRpb24gQm9vbSBzd2VwdCB0aHJvdWdoIGZvcm1lcmx5IGZhbWluZS1wcm9uZSBwcm92aW5jZXMuXHUyMDFEJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzItNScsXG4gICAgICAgIGZyb206ICdjcm9wX3RyYW5zcGxhbnRpbmcnLFxuICAgICAgICB0bzogJ21vbm9jdWx0dXJlJyxcbiAgICAgICAgcm9sZTogJ2NvbnNlcXVlbmNlJyxcbiAgICAgICAgc3RlcDogNCxcbiAgICAgICAgZXhwbGFuYXRpb246ICdEZXBlbmRpbmcgb24gYSBzaW5nbGUgaGlnaC15aWVsZCBzdGFwbGUgdW5leHBlY3RlZGx5IGNyZWF0ZWQgc2V2ZXJlIHZ1bG5lcmFiaWxpdHkgdG8gYmxpZ2h0cy4nLFxuICAgICAgICBxdW90ZTogJ1x1MjAxQ1JlbHlpbmcgaGVhdmlseSBvbiBzaW5nbGUgaGlnaC15aWVsZCBzdGFwbGVzIGFsc28gY3JlYXRlZCBNb25vY3VsdHVyZSBSaXNrLlx1MjAxRCcsXG4gICAgICB9LFxuICAgIF0sXG4gICAgYWx0ZXJuYXRlTGlua3M6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMi1hbHQtMScsXG4gICAgICAgIGZyb206ICdleGNoYW5nZScsXG4gICAgICAgIHRvOiAnbW9ub2N1bHR1cmUnLFxuICAgICAgICByb2xlOiAnY29uc2VxdWVuY2UnLFxuICAgICAgICBzdGVwOiA0LFxuICAgICAgICBleHBsYW5hdGlvbjogJ1RoZSBzYW1lIHNoaXBwaW5nIGxhbmVzIHRoYXQgY2FycmllZCBjcm9wcyBhbHNvIGNhcnJpZWQgdW5mYW1pbGlhciBibGlnaHRzIGFjcm9zcyBvY2VhbnMuJyxcbiAgICAgICAgcXVvdGU6ICdcdTIwMUNXaGVuIHVuZmFtaWxpYXIgY3JvcCBibGlnaHRzIGxhdGVyIGNyb3NzZWQgdGhvc2Ugc2FtZSBzaGlwcGluZyBsYW5lcy5cdTIwMUQnLFxuICAgICAgICBpc0JvbnVzQWx0ZXJuYXRlOiB0cnVlLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXG4gIHtcbiAgICBpZDogJ2luZHVzdHJpYWwtbG9vbScsXG4gICAgY29kZTogJ0NBU0UgMDMgLy8gMTc2MFx1MjAxMzE4NDAnLFxuICAgIHNob3J0VGl0bGU6ICdDYXNlIDM6IExvb20nLFxuICAgIHRpdGxlOiAnVGhlIE1lY2hhbml6ZWQgTG9vbSAmIFVyYmFuaXphdGlvbicsXG4gICAgZXJhTGFiZWw6ICcxNzYwIFx1MjAxMyAxODQwIENFJyxcbiAgICBkdXJhdGlvblNlY29uZHM6IDkwLFxuICAgIHBhc3NhZ2U6IFtcbiAgICAgIHsgdGV4dDogJ1NlZWtpbmcgZmFzdGVyIGNsb3RoIHByb2R1Y3Rpb24sICcgfSxcbiAgICAgIHsgdGV4dDogJ1RleHRpbGUgRW5naW5lZXJzJywgbm9kZUlkOiAnZW5naW5lZXJzJyB9LFxuICAgICAgeyB0ZXh0OiAnIHBhaXJlZCB3YXRlcndoZWVscyBhbmQgc3RlYW0gYm9pbGVycyB3aXRoIHRoZSAnIH0sXG4gICAgICB7IHRleHQ6ICdQb3dlciBMb29tIE1pbGxzJywgbm9kZUlkOiAncG93ZXJfbG9vbScgfSxcbiAgICAgIHsgdGV4dDogJywgc2hpZnRpbmcgd2VhdmluZyBvdXQgb2YgaG9tZSBjb3R0YWdlcyBpbnRvIGNlbnRyYWxpemVkIGZhY3RvcnkgZmxvb3JzLiAnIH0sXG4gICAgICB7IHRleHQ6ICdDYW5hbCAmIFJhaWwgQnVpbGRlcnMnLCBub2RlSWQ6ICdyYWlsX2J1aWxkZXJzJyB9LFxuICAgICAgeyB0ZXh0OiAnIHJhcGlkbHkgbGlua2VkIGNvYWxmaWVsZHMgdG8gbWlsbCBkaXN0cmljdHMsIHJ1c2hpbmcgcmF3IGNvdHRvbiBpbiBhbmQgZmluaXNoZWQgYm9sdHMgb2YgY2xvdGggb3V0IGF0IHVucHJlY2VkZW50ZWQgc3BlZWQuIERyYXduIGJ5IHRoZSAnIH0sXG4gICAgICB7IHRleHQ6ICdGYWN0b3J5IFdhZ2UgU3lzdGVtJywgbm9kZUlkOiAnd2FnZV9zeXN0ZW0nIH0sXG4gICAgICB7IHRleHQ6ICcsIHRob3VzYW5kcyBvZiBydXJhbCBmYW1pbGllcyByZWxvY2F0ZWQsIGRyaXZpbmcgcmFwaWQgJyB9LFxuICAgICAgeyB0ZXh0OiAnTWlsbC1Ub3duIFVyYmFuaXphdGlvbicsIG5vZGVJZDogJ3VyYmFuaXphdGlvbicgfSxcbiAgICAgIHsgdGV4dDogJyBhbG9uZyBpbmR1c3RyaWFsIHJpdmVycy4gWWV0IHRoZSBzdWRkZW4gY3Jvd2Rpbmcgb2YgY29hbCBzbW9rZSBhbmQgcGFja2VkIHRlbmVtZW50cyB0cmlnZ2VyZWQgJyB9LFxuICAgICAgeyB0ZXh0OiAnVXJiYW4gSGVhbHRoIENyaXNlcycsIG5vZGVJZDogJ2hlYWx0aF9jcmlzZXMnIH0sXG4gICAgICB7IHRleHQ6ICcsIGV2ZW50dWFsbHkgcHVzaGluZyBjaXRpZXMgdG8gaW52ZW50IG1vZGVybiBzYW5pdGF0aW9uIGFuZCBjbGVhbi13YXRlciBuZXR3b3Jrcy4nIH0sXG4gICAgXSxcbiAgICBub2RlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2VuZ2luZWVycycsXG4gICAgICAgIGxhYmVsOiAnVGV4dGlsZSBFbmdpbmVlcnMnLFxuICAgICAgICBzaG9ydExhYmVsOiAnRW5naW5lZXJzJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdwZXJzb24nLFxuICAgICAgICBlcmFUYWc6ICdJTlZFTlRPUlMnLFxuICAgICAgICBueDogMC4xMixcbiAgICAgICAgbnk6IDAuMjUsXG4gICAgICAgIHF1b3RlOiAnXHUyMDFDVGV4dGlsZSBFbmdpbmVlcnMgcGFpcmVkIHdhdGVyd2hlZWxzIGFuZCBzdGVhbSBib2lsZXJzIHdpdGggdGhlIFBvd2VyIExvb20gTWlsbHMuXHUyMDFEJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncG93ZXJfbG9vbScsXG4gICAgICAgIGxhYmVsOiAnUG93ZXIgTG9vbSBNaWxscycsXG4gICAgICAgIHNob3J0TGFiZWw6ICdQb3dlciBMb29tJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdldmVudCcsXG4gICAgICAgIGVyYVRhZzogJ0lORFVTVFJZJyxcbiAgICAgICAgbng6IDAuNDgsXG4gICAgICAgIG55OiAwLjIzLFxuICAgICAgICBxdW90ZTogJ1x1MjAxQ1NoaWZ0aW5nIHdlYXZpbmcgb3V0IG9mIGhvbWUgY290dGFnZXMgaW50byBjZW50cmFsaXplZCBmYWN0b3J5IGZsb29ycy5cdTIwMUQnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyYWlsX2J1aWxkZXJzJyxcbiAgICAgICAgbGFiZWw6ICdDYW5hbCAmIFJhaWwgQnVpbGRlcnMnLFxuICAgICAgICBzaG9ydExhYmVsOiAnUmFpbCBCdWlsZGVycycsXG4gICAgICAgIGNhdGVnb3J5OiAncGVyc29uJyxcbiAgICAgICAgZXJhVGFnOiAnVFJBTlNJVCcsXG4gICAgICAgIG54OiAwLjEyLFxuICAgICAgICBueTogMC43NCxcbiAgICAgICAgcXVvdGU6ICdcdTIwMUNDYW5hbCAmIFJhaWwgQnVpbGRlcnMgcmFwaWRseSBsaW5rZWQgY29hbGZpZWxkcyB0byBtaWxsIGRpc3RyaWN0cywgcnVzaGluZyBjb3R0b24gaW4gYW5kIGNsb3RoIG91dC5cdTIwMUQnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd3YWdlX3N5c3RlbScsXG4gICAgICAgIGxhYmVsOiAnRmFjdG9yeSBXYWdlIFN5c3RlbScsXG4gICAgICAgIHNob3J0TGFiZWw6ICdXYWdlcycsXG4gICAgICAgIGNhdGVnb3J5OiAnaWRlYScsXG4gICAgICAgIGVyYVRhZzogJ0VDT05PTVknLFxuICAgICAgICBueDogMC40OCxcbiAgICAgICAgbnk6IDAuNzQsXG4gICAgICAgIHF1b3RlOiAnXHUyMDFDRHJhd24gYnkgdGhlIEZhY3RvcnkgV2FnZSBTeXN0ZW0sIHRob3VzYW5kcyBvZiBydXJhbCBmYW1pbGllcyByZWxvY2F0ZWQuXHUyMDFEJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndXJiYW5pemF0aW9uJyxcbiAgICAgICAgbGFiZWw6ICdNaWxsLVRvd24gVXJiYW5pemF0aW9uJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ1VyYmFuaXphdGlvbicsXG4gICAgICAgIGNhdGVnb3J5OiAnZXZlbnQnLFxuICAgICAgICBlcmFUYWc6ICdDSVRJRVMnLFxuICAgICAgICBueDogMC44NixcbiAgICAgICAgbnk6IDAuMzQsXG4gICAgICAgIHF1b3RlOiAnXHUyMDFDRHJpdmluZyByYXBpZCBNaWxsLVRvd24gVXJiYW5pemF0aW9uIGFsb25nIGluZHVzdHJpYWwgcml2ZXJzLlx1MjAxRCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2hlYWx0aF9jcmlzZXMnLFxuICAgICAgICBsYWJlbDogJ1VyYmFuIEhlYWx0aCBDcmlzZXMnLFxuICAgICAgICBzaG9ydExhYmVsOiAnSGVhbHRoIENyaXNlcycsXG4gICAgICAgIGNhdGVnb3J5OiAnaWRlYScsXG4gICAgICAgIGVyYVRhZzogJ1JJUFBMRScsXG4gICAgICAgIG54OiAwLjg2LFxuICAgICAgICBueTogMC43NCxcbiAgICAgICAgcXVvdGU6ICdcdTIwMUNTdWRkZW4gY3Jvd2Rpbmcgb2YgY29hbCBzbW9rZSBhbmQgcGFja2VkIHRlbmVtZW50cyB0cmlnZ2VyZWQgVXJiYW4gSGVhbHRoIENyaXNlcy5cdTIwMUQnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNhbm9uaWNhbExpbmtzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzMtMScsXG4gICAgICAgIGZyb206ICdlbmdpbmVlcnMnLFxuICAgICAgICB0bzogJ3Bvd2VyX2xvb20nLFxuICAgICAgICByb2xlOiAnY2F0YWx5c3QnLFxuICAgICAgICBzdGVwOiAxLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1RleHRpbGUgRW5naW5lZXJzIHNwYXJrZWQgUG93ZXIgTG9vbSBNaWxscyBieSBwYWlyaW5nIHN0ZWFtIGJvaWxlcnMgd2l0aCBtZWNoYW5pemVkIGxvb21zLicsXG4gICAgICAgIHF1b3RlOiAnXHUyMDFDVGV4dGlsZSBFbmdpbmVlcnMgcGFpcmVkIHdhdGVyd2hlZWxzIGFuZCBzdGVhbSBib2lsZXJzIHdpdGggdGhlIFBvd2VyIExvb20gTWlsbHMuXHUyMDFEJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzMtMicsXG4gICAgICAgIGZyb206ICdwb3dlcl9sb29tJyxcbiAgICAgICAgdG86ICd3YWdlX3N5c3RlbScsXG4gICAgICAgIHJvbGU6ICdjYXRhbHlzdCcsXG4gICAgICAgIHN0ZXA6IDIsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnQ2VudHJhbGl6ZWQgZmFjdG9yeSBmbG9vcnMgcmVwbGFjZWQgY290dGFnZSB3ZWF2aW5nIHdpdGggdGhlIEZhY3RvcnkgV2FnZSBTeXN0ZW0uJyxcbiAgICAgICAgcXVvdGU6ICdcdTIwMUNTaGlmdGluZyB3ZWF2aW5nIG91dCBvZiBob21lIGNvdHRhZ2VzIGludG8gY2VudHJhbGl6ZWQgZmFjdG9yeSBmbG9vcnMuLi4gRmFjdG9yeSBXYWdlIFN5c3RlbS5cdTIwMUQnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMy0zJyxcbiAgICAgICAgZnJvbTogJ3JhaWxfYnVpbGRlcnMnLFxuICAgICAgICB0bzogJ3Bvd2VyX2xvb20nLFxuICAgICAgICByb2xlOiAnYWNjZWxlcmFudCcsXG4gICAgICAgIHN0ZXA6IDIsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnQ2FuYWwgJiBSYWlsIEJ1aWxkZXJzIGFjY2VsZXJhdGVkIG1pbGwgb3V0cHV0IGJ5IHJ1c2hpbmcgY29hbCBhbmQgcmF3IGNvdHRvbiB0byBmYWN0b3J5IGRpc3RyaWN0cy4nLFxuICAgICAgICBxdW90ZTogJ1x1MjAxQ0NhbmFsICYgUmFpbCBCdWlsZGVycyByYXBpZGx5IGxpbmtlZCBjb2FsZmllbGRzIHRvIG1pbGwgZGlzdHJpY3RzLCBydXNoaW5nIHJhdyBjb3R0b24gaW4uXHUyMDFEJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzMtNCcsXG4gICAgICAgIGZyb206ICd3YWdlX3N5c3RlbScsXG4gICAgICAgIHRvOiAndXJiYW5pemF0aW9uJyxcbiAgICAgICAgcm9sZTogJ2FjY2VsZXJhbnQnLFxuICAgICAgICBzdGVwOiAzLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1N0ZWFkeSBmYWN0b3J5IHdhZ2VzIHB1bGxlZCB0aG91c2FuZHMgb2YgcnVyYWwgZmFtaWxpZXMgaW50byByYXBpZGx5IGdyb3dpbmcgcml2ZXJmcm9udCBtaWxsIHRvd25zLicsXG4gICAgICAgIHF1b3RlOiAnXHUyMDFDRHJhd24gYnkgdGhlIEZhY3RvcnkgV2FnZSBTeXN0ZW0sIHRob3VzYW5kcyBvZiBydXJhbCBmYW1pbGllcyByZWxvY2F0ZWQsIGRyaXZpbmcgcmFwaWQgTWlsbC1Ub3duIFVyYmFuaXphdGlvbi5cdTIwMUQnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMy01JyxcbiAgICAgICAgZnJvbTogJ3VyYmFuaXphdGlvbicsXG4gICAgICAgIHRvOiAnaGVhbHRoX2NyaXNlcycsXG4gICAgICAgIHJvbGU6ICdjb25zZXF1ZW5jZScsXG4gICAgICAgIHN0ZXA6IDQsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnUmFwaWQsIGRlbnNlIHVyYmFuaXphdGlvbiB1bmV4cGVjdGVkbHkgcHJvZHVjZWQgY3Jvd2RlZCB0ZW5lbWVudHMsIGNvYWwgc21va2UsIGFuZCBwdWJsaWMgaGVhbHRoIGNyaXNlcy4nLFxuICAgICAgICBxdW90ZTogJ1x1MjAxQ1N1ZGRlbiBjcm93ZGluZyBvZiBjb2FsIHNtb2tlIGFuZCBwYWNrZWQgdGVuZW1lbnRzIHRyaWdnZXJlZCBVcmJhbiBIZWFsdGggQ3Jpc2VzLlx1MjAxRCcsXG4gICAgICB9LFxuICAgIF0sXG4gICAgYWx0ZXJuYXRlTGlua3M6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMy1hbHQtMScsXG4gICAgICAgIGZyb206ICdwb3dlcl9sb29tJyxcbiAgICAgICAgdG86ICdoZWFsdGhfY3Jpc2VzJyxcbiAgICAgICAgcm9sZTogJ2NvbnNlcXVlbmNlJyxcbiAgICAgICAgc3RlcDogNCxcbiAgICAgICAgZXhwbGFuYXRpb246ICdDb2FsLXBvd2VyZWQgbWlsbHMgY29uY2VudHJhdGVkIHNtb2tlIGFuZCBmYWN0b3J5IGNyb3dkaW5nIGludG8gcmVzaWRlbnRpYWwgZGlzdHJpY3RzLicsXG4gICAgICAgIHF1b3RlOiAnXHUyMDFDU3VkZGVuIGNyb3dkaW5nIG9mIGNvYWwgc21va2UgYW5kIHBhY2tlZCB0ZW5lbWVudHMgdHJpZ2dlcmVkIFVyYmFuIEhlYWx0aCBDcmlzZXMuXHUyMDFEJyxcbiAgICAgICAgaXNCb251c0FsdGVybmF0ZTogdHJ1ZSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IERvY3VtZW50YXJ5QXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEJvYXJkQXNzZXRzLCBCb2FyZFJlbmRlcmVyLCBST0xFX0NPTE9SUyB9IGZyb20gJy4vYm9hcmRSZW5kZXJlcic7XG5pbXBvcnQgeyBISVNUT1JJQ0FMX0NBU0VTIH0gZnJvbSAnLi9kYXRhL2Nhc2VzJztcbmltcG9ydCB7XG4gIENhc2VOb2RlLFxuICBDYXNlUmVzdWx0LFxuICBDYXVzYWxSb2xlLFxuICBHYW1lSGFuZGxlLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgSGlzdG9yaWNhbENhc2UsXG4gIExpbmtFdmFsdWF0aW9uLFxuICBQbGF5ZXJMaW5rLFxuICBSZXBsYXlTdGF0ZSxcbiAgUmVwbGF5U3RlcCxcbiAgU2NyZWVuTW9kZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBTYXZlZFByb2dyZXNzIHtcbiAgYmVzdFNjb3JlczogUmVjb3JkPHN0cmluZywgbnVtYmVyPjtcbn1cblxuZXhwb3J0IGNsYXNzIEdhbWVDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSByZW5kZXJlcjogQm9hcmRSZW5kZXJlcjtcbiAgcHJpdmF0ZSBhdWRpbzogRG9jdW1lbnRhcnlBdWRpbztcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHN0YWdlRWw6IEhUTUxFbGVtZW50O1xuXG4gIC8vIERPTSBlbGVtZW50c1xuICBwcml2YXRlIGNhc2VUYWJzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNhc2VDb2RlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNhc2VUaXRsZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwYXNzYWdlQm9keUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBsaW5rc0NvdW50ZXJFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGltZXJEaXNwbGF5RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGxvY2tCdG5FbDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbXV0ZUJ0bkVsOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBib2FyZEJhbm5lckVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0b29sdGlwRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHF0TmFtZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBxdENhdEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBxdFF1b3RlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBvcG92ZXJFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcnBQYWlyRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJwRGVsZXRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZXBsYXlDYXB0aW9uRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJjU3RlcEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByY1JvbGVFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmNUZXh0RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNjb3JlRHJhd2VyRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNkUmFua0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzZFNjb3JlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNkRXhhY3RFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2RQYXJ0aWFsRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNkTWlzc2VkRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNkTGlzdEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzZFJlcGxheUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc2RSZXRyeUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc2ROZXh0QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzZENsb3NlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXlFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhcnRCdG5FbDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgY29udHJvbHNIaW50RWw6IEhUTUxFbGVtZW50O1xuXG4gIC8vIEdhbWUgU3RhdGVcbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlbk1vZGUgPSAndGl0bGUnO1xuICBwcml2YXRlIGNhc2VJbmRleCA9IDA7XG4gIHByaXZhdGUgbGlua3M6IFBsYXllckxpbmtbXSA9IFtdO1xuICBwcml2YXRlIHRpbWVSZW1haW5pbmcgPSA5MDtcbiAgcHJpdmF0ZSBsYXN0V2hvbGVTZWNvbmQgPSA5MDtcbiAgcHJpdmF0ZSBsb2NrZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSByZXN1bHQ6IENhc2VSZXN1bHQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZXN0U2NvcmVzOiBSZWNvcmQ8c3RyaW5nLCBudW1iZXI+ID0ge307XG4gIHByaXZhdGUgc2ltVGltZSA9IDA7XG4gIHByaXZhdGUgbmV4dExpbmtTZXEgPSAxO1xuXG4gIC8vIEludGVyYWN0aW9uIFN0YXRlXG4gIHByaXZhdGUgaG92ZXJlZE5vZGVJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2VsZWN0ZWROb2RlSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGhpZ2hsaWdodGVkTm9kZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBob3ZlcmVkTGlua0lkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhY3RpdmVQb3BvdmVyTGlua0lkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnRnJvbUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRQb3M6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdQb2ludGVyOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnU25hcFRhcmdldElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBpc0RyYWdnaW5nV2lyZSA9IGZhbHNlO1xuXG4gIC8vIFJlcGxheSBTdGF0ZVxuICBwcml2YXRlIHJlcGxheTogUmVwbGF5U3RhdGUgPSB7XG4gICAgYWN0aXZlOiBmYWxzZSxcbiAgICBzdGVwczogW10sXG4gICAgY3VycmVudEluZGV4OiAwLFxuICAgIHN0ZXBFbGFwc2VkOiAwLFxuICAgIHN0ZXBEdXJhdGlvbjogMi42LFxuICB9O1xuXG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIGxhc3RGcmFtZVRzID0gMDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LCBhc3NldHM6IEJvYXJkQXNzZXRzKSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgdGhpcy5zdGFnZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JvYXJkLXN0YWdlJykhO1xuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgQm9hcmRSZW5kZXJlcihjYW52YXMsIGFzc2V0cyk7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBEb2N1bWVudGFyeUF1ZGlvKCk7XG5cbiAgICB0aGlzLmNhc2VUYWJzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS10YWJzJykhO1xuICAgIHRoaXMuY2FzZUNvZGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXNlLWNvZGUnKSE7XG4gICAgdGhpcy5jYXNlVGl0bGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXNlLXRpdGxlJykhO1xuICAgIHRoaXMucGFzc2FnZUJvZHlFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwYXNzYWdlLWJvZHknKSE7XG4gICAgdGhpcy5saW5rc0NvdW50ZXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsaW5rcy1jb3VudGVyJykhO1xuICAgIHRoaXMudGltZXJEaXNwbGF5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGltZXItZGlzcGxheScpITtcbiAgICB0aGlzLmxvY2tCdG5FbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsb2NrLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMubXV0ZUJ0bkVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ211dGUtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5ib2FyZEJhbm5lckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JvYXJkLWJhbm5lcicpITtcbiAgICB0aGlzLnRvb2x0aXBFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdxdW90ZS10b29sdGlwJykhO1xuICAgIHRoaXMucXROYW1lRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncXQtbmFtZScpITtcbiAgICB0aGlzLnF0Q2F0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncXQtY2F0JykhO1xuICAgIHRoaXMucXRRdW90ZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3F0LXF1b3RlJykhO1xuICAgIHRoaXMucG9wb3ZlckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JvbGUtcG9wb3ZlcicpITtcbiAgICB0aGlzLnJwUGFpckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JwLXBhaXInKSE7XG4gICAgdGhpcy5ycERlbGV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdycC1kZWxldGUtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5yZXBsYXlDYXB0aW9uRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVwbGF5LWNhcHRpb24nKSE7XG4gICAgdGhpcy5yY1N0ZXBFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyYy1zdGVwJykhO1xuICAgIHRoaXMucmNSb2xlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmMtcm9sZScpITtcbiAgICB0aGlzLnJjVGV4dEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JjLXRleHQnKSE7XG4gICAgdGhpcy5zY29yZURyYXdlckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Njb3JlLWRyYXdlcicpITtcbiAgICB0aGlzLnNkUmFua0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NkLXJhbmsnKSE7XG4gICAgdGhpcy5zZFNjb3JlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2Qtc2NvcmUnKSE7XG4gICAgdGhpcy5zZEV4YWN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2QtZXhhY3QnKSE7XG4gICAgdGhpcy5zZFBhcnRpYWxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZC1wYXJ0aWFsJykhO1xuICAgIHRoaXMuc2RNaXNzZWRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZC1taXNzZWQnKSE7XG4gICAgdGhpcy5zZExpc3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZC1saXN0JykhO1xuICAgIHRoaXMuc2RSZXBsYXlCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2QtcmVwbGF5LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuc2RSZXRyeUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZC1yZXRyeS1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnNkTmV4dEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZC1uZXh0LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuc2RDbG9zZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZC1jbG9zZS1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gICAgdGhpcy5zdGFydEJ0bkVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXJ0LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuY29udHJvbHNIaW50RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJvbHMtaGludCcpITtcblxuICAgIHRoaXMuaW5pdENvbnRyb2xDb3B5KCk7XG4gICAgdGhpcy5idWlsZENhc2VUYWJzKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5sb2FkU2F2ZWRQcm9ncmVzcygpO1xuICAgIHRoaXMubG9hZENhc2UoMCwgZmFsc2UpO1xuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG4gICAgdGhpcy5zdGFydExvb3AoKTtcbiAgfVxuXG4gIHB1YmxpYyByZWZyZXNoQXNzZXRzKGFzc2V0czogQm9hcmRBc3NldHMpOiB2b2lkIHtcbiAgICB0aGlzLnJlbmRlcmVyLnJlZnJlc2hBc3NldHMoYXNzZXRzKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdENvbnRyb2xDb3B5KCk6IHZvaWQge1xuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICBpZiAoaXNDb2Fyc2UpIHtcbiAgICAgIHRoaXMuY29udHJvbHNIaW50RWwudGV4dENvbnRlbnQgPVxuICAgICAgICAnRHJhZyBvciB0YXAgdHdvIG5vZGVzIHRvIHdpcmUgYW4gYXJyb3cuIFRhcCBhbnkgYXJyb3cgYmFkZ2UgdG8gdGFnIG9yIHJlbW92ZS4nO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgbG9hZFNhdmVkUHJvZ3Jlc3MoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZWRQcm9ncmVzcz4oJ2NhdXNlX2NoYWluX3Byb2dyZXNzX3YxJywgeyBiZXN0U2NvcmVzOiB7fSB9KTtcbiAgICBpZiAoc2F2ZWQgJiYgc2F2ZWQuYmVzdFNjb3Jlcykge1xuICAgICAgdGhpcy5iZXN0U2NvcmVzID0gc2F2ZWQuYmVzdFNjb3JlcztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNhdmVQcm9ncmVzcygpOiB2b2lkIHtcbiAgICB2b2lkIHNhdmVTdGF0ZTxTYXZlZFByb2dyZXNzPignY2F1c2VfY2hhaW5fcHJvZ3Jlc3NfdjEnLCB7IGJlc3RTY29yZXM6IHRoaXMuYmVzdFNjb3JlcyB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0IGN1cnJlbnRDYXNlKCk6IEhpc3RvcmljYWxDYXNlIHtcbiAgICByZXR1cm4gSElTVE9SSUNBTF9DQVNFU1t0aGlzLmNhc2VJbmRleF07XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkQ2FzZVRhYnMoKTogdm9pZCB7XG4gICAgdGhpcy5jYXNlVGFic0VsLmlubmVySFRNTCA9ICcnO1xuICAgIEhJU1RPUklDQUxfQ0FTRVMuZm9yRWFjaCgoYywgaWR4KSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2Nhc2UtdGFiJyArIChpZHggPT09IHRoaXMuY2FzZUluZGV4ID8gJyBhY3RpdmUnIDogJycpO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gYy5zaG9ydFRpdGxlO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheU5vZGVDbGljaygpO1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgICB0aGlzLnRpdGxlT3ZlcmxheUVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMubG9hZENhc2UoaWR4LCB0cnVlKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5jYXNlVGFic0VsLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMuaGFuZGxlUmVzaXplKCkpO1xuXG4gICAgdGhpcy5zdGFydEJ0bkVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zdGFydEdhbWUoKSk7XG4gICAgdGhpcy50aXRsZU92ZXJsYXlFbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMudGl0bGVPdmVybGF5RWwpIHtcbiAgICAgICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMubG9ja0J0bkVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMubG9ja2VkKSB7XG4gICAgICAgIHRoaXMubG9ja0JvYXJkKCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMubG9ja2VkICYmIHRoaXMucmVzdWx0KSB7XG4gICAgICAgIHRoaXMuc2NvcmVEcmF3ZXJFbC5jbGFzc0xpc3QudG9nZ2xlKCdvcGVuJyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLm11dGVCdG5FbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLm11dGVCdG5FbC50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEUnIDogJ0FVRElPJztcbiAgICB9KTtcblxuICAgIC8vIFJvbGUgcGlja2VyIGJ1dHRvbnNcbiAgICB0aGlzLnBvcG92ZXJFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnJwLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCByb2xlID0gYnRuLmRhdGFzZXQucm9sZSBhcyBDYXVzYWxSb2xlO1xuICAgICAgICBpZiAodGhpcy5hY3RpdmVQb3BvdmVyTGlua0lkICYmICF0aGlzLmxvY2tlZCkge1xuICAgICAgICAgIGNvbnN0IGxpbmsgPSB0aGlzLmxpbmtzLmZpbmQoKGwpID0+IGwuaWQgPT09IHRoaXMuYWN0aXZlUG9wb3ZlckxpbmtJZCk7XG4gICAgICAgICAgaWYgKGxpbmspIHtcbiAgICAgICAgICAgIGxpbmsucm9sZSA9IHJvbGU7XG4gICAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlUYWdTZWxlY3Qocm9sZSk7XG4gICAgICAgICAgICB0aGlzLmNsb3NlUG9wb3ZlcigpO1xuICAgICAgICAgICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5ycERlbGV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLmFjdGl2ZVBvcG92ZXJMaW5rSWQgJiYgIXRoaXMubG9ja2VkKSB7XG4gICAgICAgIHRoaXMubGlua3MgPSB0aGlzLmxpbmtzLmZpbHRlcigobCkgPT4gbC5pZCAhPT0gdGhpcy5hY3RpdmVQb3BvdmVyTGlua0lkKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5RGVsZXRlKCk7XG4gICAgICAgIHRoaXMuY2xvc2VQb3BvdmVyKCk7XG4gICAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBTY29yZSBkcmF3ZXIgYWN0aW9uc1xuICAgIHRoaXMuc2RSZXBsYXlCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnRyaWdnZXJSZXBsYXkoKSk7XG4gICAgdGhpcy5zZFJldHJ5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Tm9kZUNsaWNrKCk7XG4gICAgICB0aGlzLmxvYWRDYXNlKHRoaXMuY2FzZUluZGV4LCB0cnVlKTtcbiAgICB9KTtcbiAgICB0aGlzLnNkTmV4dEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheU5vZGVDbGljaygpO1xuICAgICAgY29uc3QgbmV4dElkeCA9ICh0aGlzLmNhc2VJbmRleCArIDEpICUgSElTVE9SSUNBTF9DQVNFUy5sZW5ndGg7XG4gICAgICB0aGlzLmxvYWRDYXNlKG5leHRJZHgsIHRydWUpO1xuICAgIH0pO1xuICAgIHRoaXMuc2RDbG9zZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2NvcmVEcmF3ZXJFbC5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJyk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIHRoaXMuY2xvc2VQb3BvdmVyKCk7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWROb2RlSWQgPSBudWxsO1xuICAgICAgICB0aGlzLmhpZGVUb29sdGlwKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnRW50ZXInICYmIHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBDYW52YXMgcG9pbnRlciBldmVudHMgKG1vdXNlICsgdG91Y2gpXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4gdGhpcy5vblBvaW50ZXJEb3duKGUpKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4gdGhpcy5vblBvaW50ZXJNb3ZlKGUpKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgKGUpID0+IHRoaXMub25Qb2ludGVyVXAoZSkpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5Tm9kZUNsaWNrKCk7XG4gICAgdGhpcy50aXRsZU92ZXJsYXlFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXBwJyk/LmNsYXNzTGlzdC5yZW1vdmUoJ29uLXRpdGxlJyk7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGxvYWRDYXNlKGluZGV4OiBudW1iZXIsIHN0YXJ0UGxheWluZyA9IHRydWUpOiB2b2lkIHtcbiAgICB0aGlzLmNhc2VJbmRleCA9IE1hdGgubWF4KDAsIE1hdGgubWluKEhJU1RPUklDQUxfQ0FTRVMubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICB0aGlzLmxpbmtzID0gW107XG4gICAgdGhpcy50aW1lUmVtYWluaW5nID0gdGhpcy5jdXJyZW50Q2FzZS5kdXJhdGlvblNlY29uZHM7XG4gICAgdGhpcy5sYXN0V2hvbGVTZWNvbmQgPSBNYXRoLmNlaWwodGhpcy50aW1lUmVtYWluaW5nKTtcbiAgICB0aGlzLmxvY2tlZCA9IGZhbHNlO1xuICAgIHRoaXMucmVzdWx0ID0gbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkTm9kZUlkID0gbnVsbDtcbiAgICB0aGlzLmhvdmVyZWROb2RlSWQgPSBudWxsO1xuICAgIHRoaXMuaGlnaGxpZ2h0ZWROb2RlSWQgPSBudWxsO1xuICAgIHRoaXMuaG92ZXJlZExpbmtJZCA9IG51bGw7XG4gICAgdGhpcy5kcmFnRnJvbUlkID0gbnVsbDtcbiAgICB0aGlzLmRyYWdQb2ludGVyID0gbnVsbDtcbiAgICB0aGlzLmRyYWdTbmFwVGFyZ2V0SWQgPSBudWxsO1xuICAgIHRoaXMuaXNEcmFnZ2luZ1dpcmUgPSBmYWxzZTtcbiAgICB0aGlzLnJlcGxheS5hY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnJlcGxheS5zdGVwcyA9IFtdO1xuICAgIHRoaXMucmVwbGF5LmN1cnJlbnRJbmRleCA9IDA7XG5cbiAgICBpZiAoc3RhcnRQbGF5aW5nKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5RWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXBwJyk/LmNsYXNzTGlzdC5yZW1vdmUoJ29uLXRpdGxlJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcHAnKT8uY2xhc3NMaXN0LmFkZCgnb24tdGl0bGUnKTtcbiAgICB9XG5cbiAgICB0aGlzLmNsb3NlUG9wb3ZlcigpO1xuICAgIHRoaXMuaGlkZVRvb2x0aXAoKTtcbiAgICB0aGlzLnJlcGxheUNhcHRpb25FbC5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKTtcbiAgICB0aGlzLnNjb3JlRHJhd2VyRWwuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgIHRoaXMuYm9hcmRCYW5uZXJFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJvYXJkQmFubmVyRWwudGV4dENvbnRlbnQgPVxuICAgICAgJ0RyYWcgZnJvbSBvbmUgbm9kZSB0byBhbm90aGVyIHRvIHRyYWNlIGEgY2F1c2FsIGxpbmsgXHUyMDE0IG1hcCAzKyB2YWxpZCBsaW5rcyB0byB1bmxvY2sgVGltZWxpbmUgUmVwbGF5Lic7XG5cbiAgICAvLyBVcGRhdGUgY2FzZSB0YWJzIGFjdGl2ZSBzdGF0ZVxuICAgIGNvbnN0IHRhYnMgPSB0aGlzLmNhc2VUYWJzRWwucXVlcnlTZWxlY3RvckFsbCgnLmNhc2UtdGFiJyk7XG4gICAgdGFicy5mb3JFYWNoKCh0LCBpKSA9PiB0LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGkgPT09IHRoaXMuY2FzZUluZGV4KSk7XG5cbiAgICAvLyBQb3B1bGF0ZSBwYXNzYWdlIHBhbmVsXG4gICAgdGhpcy5jYXNlQ29kZUVsLnRleHRDb250ZW50ID0gdGhpcy5jdXJyZW50Q2FzZS5jb2RlO1xuICAgIHRoaXMuY2FzZVRpdGxlRWwudGV4dENvbnRlbnQgPSB0aGlzLmN1cnJlbnRDYXNlLnRpdGxlO1xuICAgIHRoaXMucmVuZGVyUGFzc2FnZSgpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclBhc3NhZ2UoKTogdm9pZCB7XG4gICAgdGhpcy5wYXNzYWdlQm9keUVsLmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IHAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdwJyk7XG4gICAgZm9yIChjb25zdCBzZWcgb2YgdGhpcy5jdXJyZW50Q2FzZS5wYXNzYWdlKSB7XG4gICAgICBpZiAoc2VnLm5vZGVJZCkge1xuICAgICAgICBjb25zdCBub2RlID0gdGhpcy5jdXJyZW50Q2FzZS5ub2Rlcy5maW5kKChuKSA9PiBuLmlkID09PSBzZWcubm9kZUlkKTtcbiAgICAgICAgY29uc3Qgc3BhbiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgICAgc3Bhbi5jbGFzc05hbWUgPSAnZXZpZGVuY2UtcGhyYXNlJztcbiAgICAgICAgc3Bhbi5kYXRhc2V0Lm5vZGVJZCA9IHNlZy5ub2RlSWQ7XG4gICAgICAgIGlmIChub2RlKSBzcGFuLmRhdGFzZXQuY2F0ID0gbm9kZS5jYXRlZ29yeTtcbiAgICAgICAgc3Bhbi50ZXh0Q29udGVudCA9IHNlZy50ZXh0O1xuXG4gICAgICAgIHNwYW4uYWRkRXZlbnRMaXN0ZW5lcignbW91c2VlbnRlcicsICgpID0+IHtcbiAgICAgICAgICB0aGlzLmhpZ2hsaWdodGVkTm9kZUlkID0gc2VnLm5vZGVJZCE7XG4gICAgICAgIH0pO1xuICAgICAgICBzcGFuLmFkZEV2ZW50TGlzdGVuZXIoJ21vdXNlbGVhdmUnLCAoKSA9PiB7XG4gICAgICAgICAgaWYgKHRoaXMuaGlnaGxpZ2h0ZWROb2RlSWQgPT09IHNlZy5ub2RlSWQpIHRoaXMuaGlnaGxpZ2h0ZWROb2RlSWQgPSBudWxsO1xuICAgICAgICB9KTtcbiAgICAgICAgc3Bhbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5Tm9kZUNsaWNrKCk7XG4gICAgICAgICAgdGhpcy5oaWdobGlnaHRlZE5vZGVJZCA9IHNlZy5ub2RlSWQhO1xuICAgICAgICAgIGNvbnN0IG5yID0gdGhpcy5yZW5kZXJlci5ub2RlUmVjdHMuZmluZCgocikgPT4gci5ub2RlLmlkID09PSBzZWcubm9kZUlkKTtcbiAgICAgICAgICBpZiAobnIpIHtcbiAgICAgICAgICAgIHRoaXMuc2hvd1Rvb2x0aXAobnIubm9kZSwgbnIuY3gsIG5yLmN5IC0gbnIuaCAqIDAuNSk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgcC5hcHBlbmRDaGlsZChzcGFuKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHAuYXBwZW5kQ2hpbGQoZG9jdW1lbnQuY3JlYXRlVGV4dE5vZGUoc2VnLnRleHQpKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5wYXNzYWdlQm9keUVsLmFwcGVuZENoaWxkKHApO1xuICB9XG5cbiAgcHJpdmF0ZSBoaWdobGlnaHRQYXNzYWdlUGhyYXNlKG5vZGVJZDogc3RyaW5nIHwgbnVsbCk6IHZvaWQge1xuICAgIHRoaXMucGFzc2FnZUJvZHlFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLmV2aWRlbmNlLXBocmFzZScpLmZvckVhY2goKGVsKSA9PiB7XG4gICAgICBlbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWdobGlnaHRlZCcsIG5vZGVJZCAhPT0gbnVsbCAmJiBlbC5kYXRhc2V0Lm5vZGVJZCA9PT0gbm9kZUlkKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLnN0YWdlRWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgaWYgKHJlY3Qud2lkdGggPiAwICYmIHJlY3QuaGVpZ2h0ID4gMCkge1xuICAgICAgdGhpcy5yZW5kZXJlci5yZXNpemUocmVjdC53aWR0aCwgcmVjdC5oZWlnaHQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q2FudmFzUG9pbnQoZTogUG9pbnRlckV2ZW50KTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IGUuY2xpZW50WCAtIHJlY3QubGVmdCxcbiAgICAgIHk6IGUuY2xpZW50WSAtIHJlY3QudG9wLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIG9uUG9pbnRlckRvd24oZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgY29uc3QgcHQgPSB0aGlzLmdldENhbnZhc1BvaW50KGUpO1xuICAgIGNvbnN0IGhpdE5vZGUgPSB0aGlzLnJlbmRlcmVyLmhpdFRlc3ROb2RlKHB0LngsIHB0LnkpO1xuICAgIGNvbnN0IGhpdExpbmsgPSAhaGl0Tm9kZSA/IHRoaXMucmVuZGVyZXIuaGl0VGVzdExpbmsocHQueCwgcHQueSkgOiBudWxsO1xuXG4gICAgaWYgKHRoaXMubG9ja2VkKSB7XG4gICAgICBpZiAoaGl0Tm9kZSkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlOb2RlQ2xpY2soKTtcbiAgICAgICAgY29uc3QgbnIgPSB0aGlzLnJlbmRlcmVyLm5vZGVSZWN0cy5maW5kKChyKSA9PiByLm5vZGUuaWQgPT09IGhpdE5vZGUuaWQpO1xuICAgICAgICBpZiAobnIpIHRoaXMuc2hvd1Rvb2x0aXAoaGl0Tm9kZSwgbnIuY3gsIG5yLmN5IC0gbnIuaCAqIDAuNSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmhpZGVUb29sdGlwKCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGhpdExpbmspIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheU5vZGVDbGljaygpO1xuICAgICAgdGhpcy5zZWxlY3RlZE5vZGVJZCA9IG51bGw7XG4gICAgICB0aGlzLmhpZGVUb29sdGlwKCk7XG4gICAgICB0aGlzLm9wZW5Qb3BvdmVyRm9yTGluayhoaXRMaW5rKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmNsb3NlUG9wb3ZlcigpO1xuXG4gICAgaWYgKGhpdE5vZGUpIHtcbiAgICAgIC8vIEJlZ2luIGRyYWcgZnJvbSB0aGlzIG5vZGVcbiAgICAgIHRoaXMuZHJhZ0Zyb21JZCA9IGhpdE5vZGUuaWQ7XG4gICAgICB0aGlzLmRyYWdTdGFydFBvcyA9IHB0O1xuICAgICAgdGhpcy5kcmFnUG9pbnRlciA9IHB0O1xuICAgICAgdGhpcy5kcmFnU25hcFRhcmdldElkID0gbnVsbDtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZ1dpcmUgPSBmYWxzZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheU5vZGVDbGljaygpO1xuICAgICAgY29uc3QgbnIgPSB0aGlzLnJlbmRlcmVyLm5vZGVSZWN0cy5maW5kKChyKSA9PiByLm5vZGUuaWQgPT09IGhpdE5vZGUuaWQpO1xuICAgICAgaWYgKG5yKSB0aGlzLnNob3dUb29sdGlwKGhpdE5vZGUsIG5yLmN4LCBuci5jeSAtIG5yLmggKiAwLjUpO1xuICAgICAgdGhpcy5oaWdobGlnaHRQYXNzYWdlUGhyYXNlKGhpdE5vZGUuaWQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENsaWNrZWQgZW1wdHkgYm9hcmQgc3BhY2VcbiAgICB0aGlzLnNlbGVjdGVkTm9kZUlkID0gbnVsbDtcbiAgICB0aGlzLmhpZGVUb29sdGlwKCk7XG4gICAgdGhpcy5oaWdobGlnaHRQYXNzYWdlUGhyYXNlKG51bGwpO1xuICB9XG5cbiAgcHJpdmF0ZSBvblBvaW50ZXJNb3ZlKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGNvbnN0IHB0ID0gdGhpcy5nZXRDYW52YXNQb2ludChlKTtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgaW5zaWRlID1cbiAgICAgIGUuY2xpZW50WCA+PSByZWN0LmxlZnQgJiZcbiAgICAgIGUuY2xpZW50WCA8PSByZWN0LnJpZ2h0ICYmXG4gICAgICBlLmNsaWVudFkgPj0gcmVjdC50b3AgJiZcbiAgICAgIGUuY2xpZW50WSA8PSByZWN0LmJvdHRvbTtcblxuICAgIGlmICh0aGlzLmRyYWdGcm9tSWQgJiYgdGhpcy5kcmFnU3RhcnRQb3MgJiYgIXRoaXMubG9ja2VkKSB7XG4gICAgICB0aGlzLmRyYWdQb2ludGVyID0gcHQ7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChwdC54IC0gdGhpcy5kcmFnU3RhcnRQb3MueCwgcHQueSAtIHRoaXMuZHJhZ1N0YXJ0UG9zLnkpO1xuICAgICAgaWYgKGRpc3QgPiAxMiAmJiAhdGhpcy5pc0RyYWdnaW5nV2lyZSkge1xuICAgICAgICB0aGlzLmlzRHJhZ2dpbmdXaXJlID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5oaWRlVG9vbHRpcCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlXaXJlU3RhcnQoKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmlzRHJhZ2dpbmdXaXJlKSB7XG4gICAgICAgIGNvbnN0IHRhcmdldCA9IHRoaXMucmVuZGVyZXIuaGl0VGVzdE5vZGUocHQueCwgcHQueSk7XG4gICAgICAgIHRoaXMuZHJhZ1NuYXBUYXJnZXRJZCA9IHRhcmdldCAmJiB0YXJnZXQuaWQgIT09IHRoaXMuZHJhZ0Zyb21JZCA/IHRhcmdldC5pZCA6IG51bGw7XG4gICAgICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9ICdncmFiYmluZyc7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKCFpbnNpZGUpIHtcbiAgICAgIGlmICh0aGlzLmhvdmVyZWROb2RlSWQpIHtcbiAgICAgICAgdGhpcy5ob3ZlcmVkTm9kZUlkID0gbnVsbDtcbiAgICAgICAgdGhpcy5oaWdobGlnaHRQYXNzYWdlUGhyYXNlKG51bGwpO1xuICAgICAgfVxuICAgICAgdGhpcy5ob3ZlcmVkTGlua0lkID0gbnVsbDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBoaXROb2RlID0gdGhpcy5yZW5kZXJlci5oaXRUZXN0Tm9kZShwdC54LCBwdC55KTtcbiAgICBjb25zdCBoaXRMaW5rID0gIWhpdE5vZGUgPyB0aGlzLnJlbmRlcmVyLmhpdFRlc3RMaW5rKHB0LngsIHB0LnkpIDogbnVsbDtcblxuICAgIHRoaXMuaG92ZXJlZExpbmtJZCA9IGhpdExpbmsgPyBoaXRMaW5rLmlkIDogbnVsbDtcblxuICAgIGlmIChoaXROb2RlKSB7XG4gICAgICBpZiAodGhpcy5ob3ZlcmVkTm9kZUlkICE9PSBoaXROb2RlLmlkKSB7XG4gICAgICAgIHRoaXMuaG92ZXJlZE5vZGVJZCA9IGhpdE5vZGUuaWQ7XG4gICAgICAgIHRoaXMuaGlnaGxpZ2h0UGFzc2FnZVBocmFzZShoaXROb2RlLmlkKTtcbiAgICAgICAgaWYgKCF0aGlzLmFjdGl2ZVBvcG92ZXJMaW5rSWQgJiYgIXRoaXMucmVwbGF5LmFjdGl2ZSkge1xuICAgICAgICAgIGNvbnN0IG5yID0gdGhpcy5yZW5kZXJlci5ub2RlUmVjdHMuZmluZCgocikgPT4gci5ub2RlLmlkID09PSBoaXROb2RlLmlkKTtcbiAgICAgICAgICBpZiAobnIpIHRoaXMuc2hvd1Rvb2x0aXAoaGl0Tm9kZSwgbnIuY3gsIG5yLmN5IC0gbnIuaCAqIDAuNSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9IHRoaXMubG9ja2VkID8gJ3BvaW50ZXInIDogJ2dyYWInO1xuICAgIH0gZWxzZSB7XG4gICAgICBpZiAodGhpcy5ob3ZlcmVkTm9kZUlkKSB7XG4gICAgICAgIHRoaXMuaG92ZXJlZE5vZGVJZCA9IG51bGw7XG4gICAgICAgIHRoaXMuaGlnaGxpZ2h0UGFzc2FnZVBocmFzZShudWxsKTtcbiAgICAgICAgaWYgKCF0aGlzLnNlbGVjdGVkTm9kZUlkKSB0aGlzLmhpZGVUb29sdGlwKCk7XG4gICAgICB9XG4gICAgICB0aGlzLmNhbnZhcy5zdHlsZS5jdXJzb3IgPSBoaXRMaW5rICYmICF0aGlzLmxvY2tlZCA/ICdwb2ludGVyJyA6ICdkZWZhdWx0JztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG9uUG9pbnRlclVwKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5kcmFnRnJvbUlkKSByZXR1cm47XG5cbiAgICBjb25zdCBmcm9tSWQgPSB0aGlzLmRyYWdGcm9tSWQ7XG4gICAgY29uc3Qgd2FzRHJhZ2dpbmcgPSB0aGlzLmlzRHJhZ2dpbmdXaXJlO1xuICAgIGNvbnN0IHB0ID0gdGhpcy5nZXRDYW52YXNQb2ludChlKTtcbiAgICBjb25zdCB0YXJnZXROb2RlID0gdGhpcy5yZW5kZXJlci5oaXRUZXN0Tm9kZShwdC54LCBwdC55KTtcblxuICAgIHRoaXMuZHJhZ0Zyb21JZCA9IG51bGw7XG4gICAgdGhpcy5kcmFnU3RhcnRQb3MgPSBudWxsO1xuICAgIHRoaXMuZHJhZ1BvaW50ZXIgPSBudWxsO1xuICAgIHRoaXMuZHJhZ1NuYXBUYXJnZXRJZCA9IG51bGw7XG4gICAgdGhpcy5pc0RyYWdnaW5nV2lyZSA9IGZhbHNlO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9ICdkZWZhdWx0JztcblxuICAgIGlmICh0aGlzLmxvY2tlZCkgcmV0dXJuO1xuXG4gICAgaWYgKHdhc0RyYWdnaW5nKSB7XG4gICAgICBpZiAodGFyZ2V0Tm9kZSAmJiB0YXJnZXROb2RlLmlkICE9PSBmcm9tSWQpIHtcbiAgICAgICAgY29uc3QgY3JlYXRlZCA9IHRoaXMuY3JlYXRlT3JTZWxlY3RMaW5rKGZyb21JZCwgdGFyZ2V0Tm9kZS5pZCwgJ2NhdGFseXN0Jyk7XG4gICAgICAgIGlmIChjcmVhdGVkKSB7XG4gICAgICAgICAgdGhpcy5vcGVuUG9wb3ZlckZvckxpbmsoY3JlYXRlZCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMuc2VsZWN0ZWROb2RlSWQgPSBudWxsO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBUYXAvY2xpY2sgZmFsbGJhY2sgZm9yIGNvbm5lY3Rpbmcgbm9kZXMgY2xlYW5seSBvbiBtb2JpbGUgb3IgZGVza3RvcFxuICAgICAgaWYgKHRoaXMuc2VsZWN0ZWROb2RlSWQgJiYgdGhpcy5zZWxlY3RlZE5vZGVJZCAhPT0gZnJvbUlkKSB7XG4gICAgICAgIGNvbnN0IGNyZWF0ZWQgPSB0aGlzLmNyZWF0ZU9yU2VsZWN0TGluayh0aGlzLnNlbGVjdGVkTm9kZUlkLCBmcm9tSWQsICdjYXRhbHlzdCcpO1xuICAgICAgICB0aGlzLnNlbGVjdGVkTm9kZUlkID0gbnVsbDtcbiAgICAgICAgaWYgKGNyZWF0ZWQpIHtcbiAgICAgICAgICB0aGlzLm9wZW5Qb3BvdmVyRm9yTGluayhjcmVhdGVkKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLnNlbGVjdGVkTm9kZUlkID09PSBmcm9tSWQpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RlZE5vZGVJZCA9IG51bGw7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNlbGVjdGVkTm9kZUlkID0gZnJvbUlkO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBhZGRMaW5rKGZyb21JZDogc3RyaW5nLCB0b0lkOiBzdHJpbmcsIHJvbGU6IENhdXNhbFJvbGUpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5sb2NrZWQgfHwgZnJvbUlkID09PSB0b0lkKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgdmFsaWRGcm9tID0gdGhpcy5jdXJyZW50Q2FzZS5ub2Rlcy5zb21lKChuKSA9PiBuLmlkID09PSBmcm9tSWQpO1xuICAgIGNvbnN0IHZhbGlkVG8gPSB0aGlzLmN1cnJlbnRDYXNlLm5vZGVzLnNvbWUoKG4pID0+IG4uaWQgPT09IHRvSWQpO1xuICAgIGlmICghdmFsaWRGcm9tIHx8ICF2YWxpZFRvKSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBleGlzdGluZyA9IHRoaXMubGlua3MuZmluZCgobCkgPT4gbC5mcm9tID09PSBmcm9tSWQgJiYgbC50byA9PT0gdG9JZCk7XG4gICAgaWYgKGV4aXN0aW5nKSB7XG4gICAgICBleGlzdGluZy5yb2xlID0gcm9sZTtcbiAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG4gICAgdGhpcy5saW5rcy5wdXNoKHtcbiAgICAgIGlkOiBgbGluay0ke3RoaXMubmV4dExpbmtTZXErK31gLFxuICAgICAgZnJvbTogZnJvbUlkLFxuICAgICAgdG86IHRvSWQsXG4gICAgICByb2xlLFxuICAgIH0pO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZU9yU2VsZWN0TGluayhmcm9tSWQ6IHN0cmluZywgdG9JZDogc3RyaW5nLCBkZWZhdWx0Um9sZTogQ2F1c2FsUm9sZSk6IFBsYXllckxpbmsgfCBudWxsIHtcbiAgICBjb25zdCBleGlzdGluZyA9IHRoaXMubGlua3MuZmluZCgobCkgPT4gbC5mcm9tID09PSBmcm9tSWQgJiYgbC50byA9PT0gdG9JZCk7XG4gICAgaWYgKGV4aXN0aW5nKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlXaXJlU25hcCgpO1xuICAgICAgcmV0dXJuIGV4aXN0aW5nO1xuICAgIH1cbiAgICBjb25zdCBuZXdMaW5rOiBQbGF5ZXJMaW5rID0ge1xuICAgICAgaWQ6IGBsaW5rLSR7dGhpcy5uZXh0TGlua1NlcSsrfWAsXG4gICAgICBmcm9tOiBmcm9tSWQsXG4gICAgICB0bzogdG9JZCxcbiAgICAgIHJvbGU6IGRlZmF1bHRSb2xlLFxuICAgIH07XG4gICAgdGhpcy5saW5rcy5wdXNoKG5ld0xpbmspO1xuICAgIHRoaXMuYXVkaW8ucGxheVdpcmVTbmFwKCk7XG4gICAgdGhpcy5ib2FyZEJhbm5lckVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgcmV0dXJuIG5ld0xpbms7XG4gIH1cblxuICBwcml2YXRlIG9wZW5Qb3BvdmVyRm9yTGluayhsaW5rOiBQbGF5ZXJMaW5rKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVQb3BvdmVyTGlua0lkID0gbGluay5pZDtcbiAgICB0aGlzLmhpZGVUb29sdGlwKCk7XG5cbiAgICBjb25zdCBmcm9tTm9kZSA9IHRoaXMuY3VycmVudENhc2Uubm9kZXMuZmluZCgobikgPT4gbi5pZCA9PT0gbGluay5mcm9tKTtcbiAgICBjb25zdCB0b05vZGUgPSB0aGlzLmN1cnJlbnRDYXNlLm5vZGVzLmZpbmQoKG4pID0+IG4uaWQgPT09IGxpbmsudG8pO1xuICAgIHRoaXMucnBQYWlyRWwudGV4dENvbnRlbnQgPSBgJHtmcm9tTm9kZT8uc2hvcnRMYWJlbCA/PyAnJ30gXHUyMTkyICR7dG9Ob2RlPy5zaG9ydExhYmVsID8/ICcnfWA7XG5cbiAgICB0aGlzLnBvcG92ZXJFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnJwLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgYnRuLmRhdGFzZXQucm9sZSA9PT0gbGluay5yb2xlKTtcbiAgICB9KTtcblxuICAgIC8vIFBvc2l0aW9uIG5lYXIgbGluayBtaWRwb2ludCwgY2xhbXBlZCBpbnNpZGUgYm9hcmQtc3RhZ2VcbiAgICB0aGlzLnBvcG92ZXJFbC5jbGFzc0xpc3QuYWRkKCdvcGVuJyk7XG4gICAgY29uc3QgZ2VvbSA9IHRoaXMucmVuZGVyZXIubGlua0dlb21zLmZpbmQoKGcpID0+IGcubGluay5pZCA9PT0gbGluay5pZCk7XG4gICAgY29uc3Qgc3RhZ2VTaXplID0gdGhpcy5yZW5kZXJlci5nZXRTaXplKCk7XG4gICAgY29uc3QgcG9wVyA9IHRoaXMucG9wb3ZlckVsLm9mZnNldFdpZHRoIHx8IDIxMDtcbiAgICBjb25zdCBwb3BIID0gdGhpcy5wb3BvdmVyRWwub2Zmc2V0SGVpZ2h0IHx8IDE5NTtcblxuICAgIGxldCBsZWZ0ID0gKGdlb20gPyBnZW9tLm1pZFggOiBzdGFnZVNpemUud2lkdGggKiAwLjUpIC0gcG9wVyAqIDAuNTtcbiAgICBsZXQgdG9wID0gKGdlb20gPyBnZW9tLm1pZFkgOiBzdGFnZVNpemUuaGVpZ2h0ICogMC41KSArIDE2O1xuXG4gICAgaWYgKHRvcCArIHBvcEggPiBzdGFnZVNpemUuaGVpZ2h0IC0gMTApIHtcbiAgICAgIHRvcCA9IChnZW9tID8gZ2VvbS5taWRZIDogc3RhZ2VTaXplLmhlaWdodCAqIDAuNSkgLSBwb3BIIC0gMTY7XG4gICAgfVxuICAgIGxlZnQgPSBNYXRoLm1heCgxMCwgTWF0aC5taW4oc3RhZ2VTaXplLndpZHRoIC0gcG9wVyAtIDEwLCBsZWZ0KSk7XG4gICAgdG9wID0gTWF0aC5tYXgoMTAsIE1hdGgubWluKHN0YWdlU2l6ZS5oZWlnaHQgLSBwb3BIIC0gMTAsIHRvcCkpO1xuXG4gICAgdGhpcy5wb3BvdmVyRWwuc3R5bGUubGVmdCA9IGAke01hdGgucm91bmQobGVmdCl9cHhgO1xuICAgIHRoaXMucG9wb3ZlckVsLnN0eWxlLnRvcCA9IGAke01hdGgucm91bmQodG9wKX1weGA7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlUG9wb3ZlcigpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZVBvcG92ZXJMaW5rSWQgPSBudWxsO1xuICAgIHRoaXMucG9wb3ZlckVsLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1Rvb2x0aXAobm9kZTogQ2FzZU5vZGUsIGFuY2hvclg6IG51bWJlciwgYW5jaG9yWTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5xdE5hbWVFbC50ZXh0Q29udGVudCA9IG5vZGUubGFiZWw7XG4gICAgdGhpcy5xdENhdEVsLnRleHRDb250ZW50ID0gbm9kZS5jYXRlZ29yeS50b1VwcGVyQ2FzZSgpO1xuICAgIHRoaXMucXRRdW90ZUVsLnRleHRDb250ZW50ID0gbm9kZS5xdW90ZTtcblxuICAgIGNvbnN0IHN0YWdlU2l6ZSA9IHRoaXMucmVuZGVyZXIuZ2V0U2l6ZSgpO1xuICAgIGNvbnN0IHRpcFcgPSAyNjg7XG4gICAgY29uc3QgdGlwSCA9IDEwNDtcblxuICAgIGxldCBsZWZ0ID0gYW5jaG9yWCAtIHRpcFcgKiAwLjU7XG4gICAgbGV0IHRvcCA9IGFuY2hvclkgLSB0aXBIIC0gMTI7XG4gICAgaWYgKHRvcCA8IDEwKSB7XG4gICAgICB0b3AgPSBhbmNob3JZICsgODY7XG4gICAgfVxuICAgIGxlZnQgPSBNYXRoLm1heCgxMCwgTWF0aC5taW4oc3RhZ2VTaXplLndpZHRoIC0gdGlwVyAtIDEwLCBsZWZ0KSk7XG4gICAgdG9wID0gTWF0aC5tYXgoMTAsIE1hdGgubWluKHN0YWdlU2l6ZS5oZWlnaHQgLSB0aXBIIC0gMTAsIHRvcCkpO1xuXG4gICAgdGhpcy50b29sdGlwRWwuc3R5bGUubGVmdCA9IGAke01hdGgucm91bmQobGVmdCl9cHhgO1xuICAgIHRoaXMudG9vbHRpcEVsLnN0eWxlLnRvcCA9IGAke01hdGgucm91bmQodG9wKX1weGA7XG4gICAgdGhpcy50b29sdGlwRWwuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICB9XG5cbiAgcHJpdmF0ZSBoaWRlVG9vbHRpcCgpOiB2b2lkIHtcbiAgICB0aGlzLnRvb2x0aXBFbC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gIH1cblxuICBwdWJsaWMgbG9ja0JvYXJkKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmxvY2tlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9ja2VkID0gdHJ1ZTtcbiAgICB0aGlzLmNsb3NlUG9wb3ZlcigpO1xuICAgIHRoaXMuaGlkZVRvb2x0aXAoKTtcbiAgICB0aGlzLnNlbGVjdGVkTm9kZUlkID0gbnVsbDtcbiAgICB0aGlzLmRyYWdGcm9tSWQgPSBudWxsO1xuICAgIHRoaXMuYm9hcmRCYW5uZXJFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlMb2NrU3RhbXAoKTtcblxuICAgIHRoaXMucmVzdWx0ID0gdGhpcy5ldmFsdWF0ZUJvYXJkKCk7XG4gICAgY29uc3QgcHJldkJlc3QgPSB0aGlzLmJlc3RTY29yZXNbdGhpcy5jdXJyZW50Q2FzZS5pZF0gPz8gMDtcbiAgICBpZiAodGhpcy5yZXN1bHQuc2NvcmUgPiBwcmV2QmVzdCkge1xuICAgICAgdGhpcy5iZXN0U2NvcmVzW3RoaXMuY3VycmVudENhc2UuaWRdID0gdGhpcy5yZXN1bHQuc2NvcmU7XG4gICAgICB0aGlzLnNhdmVQcm9ncmVzcygpO1xuICAgIH1cblxuICAgIHRoaXMucG9wdWxhdGVTY29yZURyYXdlcih0aGlzLnJlc3VsdCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcblxuICAgIGlmICh0aGlzLnJlc3VsdC5yZXBsYXlVbmxvY2tlZCkge1xuICAgICAgdGhpcy50cmlnZ2VyUmVwbGF5KCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNjb3JlUmV2ZWFsKGZhbHNlKTtcbiAgICAgIHRoaXMuc2NvcmVEcmF3ZXJFbC5jbGFzc0xpc3QuYWRkKCdvcGVuJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBldmFsdWF0ZUJvYXJkKCk6IENhc2VSZXN1bHQge1xuICAgIGNvbnN0IGNhbm9uaWNhbCA9IHRoaXMuY3VycmVudENhc2UuY2Fub25pY2FsTGlua3M7XG4gICAgY29uc3QgYWx0ZXJuYXRlcyA9IHRoaXMuY3VycmVudENhc2UuYWx0ZXJuYXRlTGlua3M7XG4gICAgY29uc3QgYWxsVmFsaWQgPSBbLi4uY2Fub25pY2FsLCAuLi5hbHRlcm5hdGVzXTtcblxuICAgIGNvbnN0IGV2YWx1YXRpb25zOiBMaW5rRXZhbHVhdGlvbltdID0gW107XG4gICAgY29uc3QgbWF0Y2hlZENhbm9uaWNhbElkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICAgIGxldCBzY29yZSA9IDA7XG4gICAgbGV0IGV4YWN0Q291bnQgPSAwO1xuICAgIGxldCBwYXJ0aWFsQ291bnQgPSAwO1xuICAgIGxldCB3cm9uZ0NvdW50ID0gMDtcblxuICAgIGZvciAoY29uc3QgcGwgb2YgdGhpcy5saW5rcykge1xuICAgICAgY29uc3QgZGlyZWN0TWF0Y2ggPSBhbGxWYWxpZC5maW5kKChjKSA9PiBjLmZyb20gPT09IHBsLmZyb20gJiYgYy50byA9PT0gcGwudG8pO1xuICAgICAgaWYgKGRpcmVjdE1hdGNoKSB7XG4gICAgICAgIG1hdGNoZWRDYW5vbmljYWxJZHMuYWRkKGRpcmVjdE1hdGNoLmlkKTtcbiAgICAgICAgaWYgKGRpcmVjdE1hdGNoLnJvbGUgPT09IHBsLnJvbGUpIHtcbiAgICAgICAgICBleGFjdENvdW50Kys7XG4gICAgICAgICAgc2NvcmUgKz0gMjAwO1xuICAgICAgICAgIGV2YWx1YXRpb25zLnB1c2goe1xuICAgICAgICAgICAgbGluazogcGwsXG4gICAgICAgICAgICBzdGF0dXM6ICdleGFjdCcsXG4gICAgICAgICAgICBwb2ludHM6IDIwMCxcbiAgICAgICAgICAgIGV4cGVjdGVkUm9sZTogZGlyZWN0TWF0Y2gucm9sZSxcbiAgICAgICAgICAgIG1hdGNoZWRDYW5vbmljYWw6IGRpcmVjdE1hdGNoLFxuICAgICAgICAgICAgZmVlZGJhY2s6IGRpcmVjdE1hdGNoLmV4cGxhbmF0aW9uLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHBhcnRpYWxDb3VudCsrO1xuICAgICAgICAgIHNjb3JlICs9IDEwMDtcbiAgICAgICAgICBldmFsdWF0aW9ucy5wdXNoKHtcbiAgICAgICAgICAgIGxpbms6IHBsLFxuICAgICAgICAgICAgc3RhdHVzOiAncGFydGlhbCcsXG4gICAgICAgICAgICBwb2ludHM6IDEwMCxcbiAgICAgICAgICAgIGV4cGVjdGVkUm9sZTogZGlyZWN0TWF0Y2gucm9sZSxcbiAgICAgICAgICAgIG1hdGNoZWRDYW5vbmljYWw6IGRpcmVjdE1hdGNoLFxuICAgICAgICAgICAgZmVlZGJhY2s6IGBSaWdodCBsaW5rISBQYXNzYWdlIGV2aWRlbmNlIG1hcmtzIHRoaXMgYXMgYSAke1JPTEVfQ09MT1JTW2RpcmVjdE1hdGNoLnJvbGVdLmxhYmVsfTogJHtkaXJlY3RNYXRjaC5leHBsYW5hdGlvbn1gLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICAvLyBDaGVjayByZXZlcnNlZCBkaXJlY3Rpb25cbiAgICAgIGNvbnN0IHJldk1hdGNoID0gYWxsVmFsaWQuZmluZCgoYykgPT4gYy5mcm9tID09PSBwbC50byAmJiBjLnRvID09PSBwbC5mcm9tKTtcbiAgICAgIGlmIChyZXZNYXRjaCkge1xuICAgICAgICBwYXJ0aWFsQ291bnQrKztcbiAgICAgICAgc2NvcmUgKz0gNzU7XG4gICAgICAgIGV2YWx1YXRpb25zLnB1c2goe1xuICAgICAgICAgIGxpbms6IHBsLFxuICAgICAgICAgIHN0YXR1czogJ3BhcnRpYWwnLFxuICAgICAgICAgIHBvaW50czogNzUsXG4gICAgICAgICAgZXhwZWN0ZWRSb2xlOiByZXZNYXRjaC5yb2xlLFxuICAgICAgICAgIG1hdGNoZWRDYW5vbmljYWw6IHJldk1hdGNoLFxuICAgICAgICAgIGZlZWRiYWNrOiBgRGlyZWN0aW9uIHJldmVyc2VkIFx1MjAxNCBpbiB0aGUgcGFzc2FnZSwgdGhlIGluZmx1ZW5jZSBmbG93cyB0aGUgb3Bwb3NpdGUgd2F5OiAke3Jldk1hdGNoLmV4cGxhbmF0aW9ufWAsXG4gICAgICAgIH0pO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgd3JvbmdDb3VudCsrO1xuICAgICAgZXZhbHVhdGlvbnMucHVzaCh7XG4gICAgICAgIGxpbms6IHBsLFxuICAgICAgICBzdGF0dXM6ICd3cm9uZycsXG4gICAgICAgIHBvaW50czogMCxcbiAgICAgICAgZmVlZGJhY2s6ICdOb3QgZGlyZWN0bHkgc3VwcG9ydGVkIGFzIGEgcHJpbWFyeSBjYXVzYWwgYXJyb3cgaW4gdGhpcyBwYXNzYWdlLicsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBjb25zdCBtaXNzZWRMaW5rcyA9IGNhbm9uaWNhbC5maWx0ZXIoKGMpID0+ICFtYXRjaGVkQ2Fub25pY2FsSWRzLmhhcyhjLmlkKSk7XG4gICAgY29uc3QgbWF4U2NvcmUgPSBjYW5vbmljYWwubGVuZ3RoICogMjAwO1xuICAgIGNvbnN0IHZhbGlkQ291bnQgPSBleGFjdENvdW50ICsgcGFydGlhbENvdW50O1xuICAgIGNvbnN0IHJlcGxheVVubG9ja2VkID0gdmFsaWRDb3VudCA+PSAzO1xuXG4gICAgbGV0IHJhbmsgPSAnQXBwcmVudGljZSBSZXNlYXJjaGVyJztcbiAgICBpZiAoc2NvcmUgPj0gbWF4U2NvcmUgKiAwLjkpIHJhbmsgPSAnTWFzdGVyIEFyY2hpdmlzdCc7XG4gICAgZWxzZSBpZiAoc2NvcmUgPj0gbWF4U2NvcmUgKiAwLjY1KSByYW5rID0gJ0xlYWQgRG9jdW1lbnRhcnkgSGlzdG9yaWFuJztcbiAgICBlbHNlIGlmICh2YWxpZENvdW50ID49IDMpIHJhbmsgPSAnRmllbGQgUmVzZWFyY2hlcic7XG5cbiAgICByZXR1cm4ge1xuICAgICAgc2NvcmUsXG4gICAgICBtYXhTY29yZSxcbiAgICAgIHJhbmssXG4gICAgICBleGFjdENvdW50LFxuICAgICAgcGFydGlhbENvdW50LFxuICAgICAgd3JvbmdDb3VudCxcbiAgICAgIHZhbGlkQ291bnQsXG4gICAgICBldmFsdWF0aW9ucyxcbiAgICAgIG1pc3NlZExpbmtzLFxuICAgICAgcmVwbGF5VW5sb2NrZWQsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyUmVwbGF5KCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5yZXN1bHQgfHwgIXRoaXMucmVzdWx0LnJlcGxheVVubG9ja2VkKSByZXR1cm47XG5cbiAgICAvLyBCdWlsZCBjaHJvbm9sb2dpY2FsIHJlcGxheSBzdGVwcyBmcm9tIHRoZSBwbGF5ZXIncyB2YWxpZCBtYXBwZWQgbGlua3NcbiAgICBjb25zdCB2YWxpZFN0ZXBzOiBSZXBsYXlTdGVwW10gPSB0aGlzLnJlc3VsdC5ldmFsdWF0aW9uc1xuICAgICAgLmZpbHRlcigoZXYpID0+IGV2LnN0YXR1cyA9PT0gJ2V4YWN0JyB8fCBldi5zdGF0dXMgPT09ICdwYXJ0aWFsJylcbiAgICAgIC5tYXAoKGV2KSA9PiB7XG4gICAgICAgIGNvbnN0IGNhbm9uID0gZXYubWF0Y2hlZENhbm9uaWNhbCE7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgc3RlcEluZGV4OiBjYW5vbi5zdGVwLFxuICAgICAgICAgIGZyb21JZDogZXYubGluay5mcm9tLFxuICAgICAgICAgIHRvSWQ6IGV2LmxpbmsudG8sXG4gICAgICAgICAgcm9sZTogZXYubGluay5yb2xlLFxuICAgICAgICAgIGNhcHRpb246IGNhbm9uLmV4cGxhbmF0aW9uLFxuICAgICAgICAgIHF1b3RlOiBjYW5vbi5xdW90ZSxcbiAgICAgICAgfTtcbiAgICAgIH0pXG4gICAgICAuc29ydCgoYSwgYikgPT4gYS5zdGVwSW5kZXggLSBiLnN0ZXBJbmRleCk7XG5cbiAgICBpZiAodmFsaWRTdGVwcy5sZW5ndGggPT09IDApIHJldHVybjtcblxuICAgIHRoaXMuc2NvcmVEcmF3ZXJFbC5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJyk7XG4gICAgdGhpcy5zY3JlZW4gPSAncmVwbGF5aW5nJztcbiAgICB0aGlzLnJlcGxheSA9IHtcbiAgICAgIGFjdGl2ZTogdHJ1ZSxcbiAgICAgIHN0ZXBzOiB2YWxpZFN0ZXBzLFxuICAgICAgY3VycmVudEluZGV4OiAwLFxuICAgICAgc3RlcEVsYXBzZWQ6IDAsXG4gICAgICBzdGVwRHVyYXRpb246IDIuNSxcbiAgICB9O1xuICAgIHRoaXMuc2hvd1JlcGxheVN0ZXAoMCk7XG4gIH1cblxuICBwcml2YXRlIHNob3dSZXBsYXlTdGVwKGlkeDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3RlcCA9IHRoaXMucmVwbGF5LnN0ZXBzW2lkeF07XG4gICAgaWYgKCFzdGVwKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5wbGF5UmVwbGF5U3RlcChpZHgpO1xuICAgIHRoaXMucmNTdGVwRWwudGV4dENvbnRlbnQgPSBgVElNRUxJTkUgUkVQTEFZIC8vIFNURVAgJHtpZHggKyAxfSBPRiAke3RoaXMucmVwbGF5LnN0ZXBzLmxlbmd0aH1gO1xuICAgIHRoaXMucmNSb2xlRWwudGV4dENvbnRlbnQgPSBST0xFX0NPTE9SU1tzdGVwLnJvbGVdLmxhYmVsO1xuICAgIHRoaXMucmNUZXh0RWwudGV4dENvbnRlbnQgPSBgJHtzdGVwLmNhcHRpb259ICR7c3RlcC5xdW90ZX1gO1xuICAgIHRoaXMucmVwbGF5Q2FwdGlvbkVsLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgIHRoaXMuaGlnaGxpZ2h0UGFzc2FnZVBocmFzZShzdGVwLnRvSWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hSZXBsYXkoKTogdm9pZCB7XG4gICAgdGhpcy5yZXBsYXkuYWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMucmVwbGF5Q2FwdGlvbkVsLmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZScpO1xuICAgIHRoaXMuaGlnaGxpZ2h0UGFzc2FnZVBocmFzZShudWxsKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTY29yZVJldmVhbCgodGhpcy5yZXN1bHQ/LnNjb3JlID8/IDApID49ICh0aGlzLnJlc3VsdD8ubWF4U2NvcmUgPz8gMTAwMCkgKiAwLjY1KTtcbiAgICB0aGlzLnNjb3JlRHJhd2VyRWwuY2xhc3NMaXN0LmFkZCgnb3BlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZVNjb3JlRHJhd2VyKHJlczogQ2FzZVJlc3VsdCk6IHZvaWQge1xuICAgIHRoaXMuc2RSYW5rRWwudGV4dENvbnRlbnQgPSByZXMucmFuaztcbiAgICB0aGlzLnNkU2NvcmVFbC50ZXh0Q29udGVudCA9IGAke3Jlcy5zY29yZX0gLyAke3Jlcy5tYXhTY29yZX0gUFRTYDtcbiAgICB0aGlzLnNkRXhhY3RFbC50ZXh0Q29udGVudCA9IFN0cmluZyhyZXMuZXhhY3RDb3VudCk7XG4gICAgdGhpcy5zZFBhcnRpYWxFbC50ZXh0Q29udGVudCA9IFN0cmluZyhyZXMucGFydGlhbENvdW50KTtcbiAgICB0aGlzLnNkTWlzc2VkRWwudGV4dENvbnRlbnQgPSBTdHJpbmcocmVzLm1pc3NlZExpbmtzLmxlbmd0aCk7XG5cbiAgICB0aGlzLnNkUmVwbGF5QnRuLnN0eWxlLmRpc3BsYXkgPSByZXMucmVwbGF5VW5sb2NrZWQgPyAnaW5saW5lLWZsZXgnIDogJ25vbmUnO1xuXG4gICAgdGhpcy5zZExpc3RFbC5pbm5lckhUTUwgPSAnJztcbiAgICBjb25zdCBub2RlTGFiZWwgPSAoaWQ6IHN0cmluZykgPT5cbiAgICAgIHRoaXMuY3VycmVudENhc2Uubm9kZXMuZmluZCgobikgPT4gbi5pZCA9PT0gaWQpPy5zaG9ydExhYmVsID8/IGlkO1xuXG4gICAgZm9yIChjb25zdCBldiBvZiByZXMuZXZhbHVhdGlvbnMpIHtcbiAgICAgIGNvbnN0IGRpdiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgZGl2LmNsYXNzTmFtZSA9IGBldi1pdGVtICR7ZXYuc3RhdHVzfWA7XG4gICAgICBjb25zdCBzdGF0dXNUZXh0ID1cbiAgICAgICAgZXYuc3RhdHVzID09PSAnZXhhY3QnXG4gICAgICAgICAgPyBgXHUyNzEzICske2V2LnBvaW50c31gXG4gICAgICAgICAgOiBldi5zdGF0dXMgPT09ICdwYXJ0aWFsJ1xuICAgICAgICAgICAgPyBgfiArJHtldi5wb2ludHN9YFxuICAgICAgICAgICAgOiAnXHUwMEQ3IDAnO1xuICAgICAgZGl2LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImV2LXRvcFwiPlxuICAgICAgICAgIDxzcGFuPiR7bm9kZUxhYmVsKGV2LmxpbmsuZnJvbSl9IFx1MjE5MiAke25vZGVMYWJlbChldi5saW5rLnRvKX0gKCR7Uk9MRV9DT0xPUlNbZXYubGluay5yb2xlXS5zaG9ydH0pPC9zcGFuPlxuICAgICAgICAgIDxzcGFuPiR7c3RhdHVzVGV4dH08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZXYtcXVvdGVcIj4ke2V2LmZlZWRiYWNrfTwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRoaXMuc2RMaXN0RWwuYXBwZW5kQ2hpbGQoZGl2KTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IG0gb2YgcmVzLm1pc3NlZExpbmtzKSB7XG4gICAgICBjb25zdCBkaXYgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGRpdi5jbGFzc05hbWUgPSAnZXYtaXRlbSBtaXNzZWQnO1xuICAgICAgZGl2LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImV2LXRvcFwiPlxuICAgICAgICAgIDxzcGFuPk1JU1NFRDogJHtub2RlTGFiZWwobS5mcm9tKX0gXHUyMTkyICR7bm9kZUxhYmVsKG0udG8pfSAoJHtST0xFX0NPTE9SU1ttLnJvbGVdLnNob3J0fSk8L3NwYW4+XG4gICAgICAgICAgPHNwYW4+RVZJREVOQ0U8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZXYtcXVvdGVcIj4ke20uZXhwbGFuYXRpb259PC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5zZExpc3RFbC5hcHBlbmRDaGlsZChkaXYpO1xuICAgIH1cblxuICAgIGlmIChyZXMuZXZhbHVhdGlvbnMubGVuZ3RoID09PSAwKSB7XG4gICAgICBjb25zdCBub3RlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBub3RlLmNsYXNzTmFtZSA9ICdldi1pdGVtIHdyb25nJztcbiAgICAgIG5vdGUudGV4dENvbnRlbnQgPSAnTm8gY2F1c2FsIGFycm93cyB3ZXJlIHdpcmVkIGJlZm9yZSB0aGUgYm9hcmQgbG9ja2VkLiBSZXZpZXcgdGhlIG1pc3NlZCBwYXNzYWdlIGxpbmtzIGJlbG93IGFuZCByZXRyeSEnO1xuICAgICAgdGhpcy5zZExpc3RFbC5wcmVwZW5kKG5vdGUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuY3VycmVudENhc2UuY2Fub25pY2FsTGlua3MubGVuZ3RoO1xuICAgIHRoaXMubGlua3NDb3VudGVyRWwudGV4dENvbnRlbnQgPSBgTElOS1MgJHt0aGlzLmxpbmtzLmxlbmd0aH0vJHt0YXJnZXR9YDtcblxuICAgIGNvbnN0IHNlY3MgPSBNYXRoLm1heCgwLCBNYXRoLmNlaWwodGhpcy50aW1lUmVtYWluaW5nKSk7XG4gICAgY29uc3QgbW0gPSBNYXRoLmZsb29yKHNlY3MgLyA2MCk7XG4gICAgY29uc3Qgc3MgPSBzZWNzICUgNjA7XG4gICAgdGhpcy50aW1lckRpc3BsYXlFbC50ZXh0Q29udGVudCA9IGAke1N0cmluZyhtbSkucGFkU3RhcnQoMiwgJzAnKX06JHtTdHJpbmcoc3MpLnBhZFN0YXJ0KDIsICcwJyl9YDtcbiAgICB0aGlzLnRpbWVyRGlzcGxheUVsLmNsYXNzTGlzdC50b2dnbGUoJ3RpbWVyLXVyZ2VudCcsIHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgc2VjcyA8PSAxNSAmJiBzZWNzID4gMCk7XG5cbiAgICBpZiAodGhpcy5sb2NrZWQpIHtcbiAgICAgIHRoaXMubG9ja0J0bkVsLnRleHRDb250ZW50ID0gJ0V2aWRlbmNlIFJlcG9ydCc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubG9ja0J0bkVsLnRleHRDb250ZW50ID0gJ0xvY2sgJiBTY29yZSc7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICB0aGlzLnNpbVRpbWUgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5sb2NrZWQpIHtcbiAgICAgIHRoaXMudGltZVJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMudGltZVJlbWFpbmluZyAtIGR0KTtcbiAgICAgIGNvbnN0IHdob2xlID0gTWF0aC5jZWlsKHRoaXMudGltZVJlbWFpbmluZyk7XG4gICAgICBpZiAod2hvbGUgIT09IHRoaXMubGFzdFdob2xlU2Vjb25kKSB7XG4gICAgICAgIHRoaXMubGFzdFdob2xlU2Vjb25kID0gd2hvbGU7XG4gICAgICAgIGlmICh3aG9sZSA8PSAxMCAmJiB3aG9sZSA+IDApIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlUaWNrKCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgICB0aGlzLmxvY2tCb2FyZCgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdyZXBsYXlpbmcnICYmIHRoaXMucmVwbGF5LmFjdGl2ZSkge1xuICAgICAgdGhpcy5yZXBsYXkuc3RlcEVsYXBzZWQgKz0gZHQ7XG4gICAgICBpZiAodGhpcy5yZXBsYXkuc3RlcEVsYXBzZWQgPj0gdGhpcy5yZXBsYXkuc3RlcER1cmF0aW9uKSB7XG4gICAgICAgIHRoaXMucmVwbGF5LnN0ZXBFbGFwc2VkID0gMDtcbiAgICAgICAgdGhpcy5yZXBsYXkuY3VycmVudEluZGV4Kys7XG4gICAgICAgIGlmICh0aGlzLnJlcGxheS5jdXJyZW50SW5kZXggPj0gdGhpcy5yZXBsYXkuc3RlcHMubGVuZ3RoKSB7XG4gICAgICAgICAgdGhpcy5maW5pc2hSZXBsYXkoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNob3dSZXBsYXlTdGVwKHRoaXMucmVwbGF5LmN1cnJlbnRJbmRleCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckZyYW1lKCk6IHZvaWQge1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHtcbiAgICAgIGN1cnJlbnRDYXNlOiB0aGlzLmN1cnJlbnRDYXNlLFxuICAgICAgbGlua3M6IHRoaXMubGlua3MsXG4gICAgICBob3ZlcmVkTm9kZUlkOiB0aGlzLmhvdmVyZWROb2RlSWQsXG4gICAgICBzZWxlY3RlZE5vZGVJZDogdGhpcy5zZWxlY3RlZE5vZGVJZCxcbiAgICAgIGhpZ2hsaWdodGVkTm9kZUlkOiB0aGlzLmhpZ2hsaWdodGVkTm9kZUlkLFxuICAgICAgaG92ZXJlZExpbmtJZDogdGhpcy5ob3ZlcmVkTGlua0lkLFxuICAgICAgYWN0aXZlUG9wb3ZlckxpbmtJZDogdGhpcy5hY3RpdmVQb3BvdmVyTGlua0lkLFxuICAgICAgZHJhZ0Zyb21JZDogdGhpcy5pc0RyYWdnaW5nV2lyZSA/IHRoaXMuZHJhZ0Zyb21JZCA6IG51bGwsXG4gICAgICBkcmFnUG9pbnRlcjogdGhpcy5kcmFnUG9pbnRlcixcbiAgICAgIGRyYWdTbmFwVGFyZ2V0SWQ6IHRoaXMuZHJhZ1NuYXBUYXJnZXRJZCxcbiAgICAgIGxvY2tlZDogdGhpcy5sb2NrZWQsXG4gICAgICByZXN1bHQ6IHRoaXMucmVzdWx0LFxuICAgICAgcmVwbGF5OiB0aGlzLnJlcGxheSxcbiAgICAgIHRpbWU6IHRoaXMuc2ltVGltZSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRMb29wKCk6IHZvaWQge1xuICAgIGNvbnN0IHRpY2sgPSAodHM6IG51bWJlcikgPT4ge1xuICAgICAgaWYgKHRoaXMubGFzdEZyYW1lVHMgPT09IDApIHRoaXMubGFzdEZyYW1lVHMgPSB0cztcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4xLCBNYXRoLm1heCgwLCAodHMgLSB0aGlzLmxhc3RGcmFtZVRzKSAvIDEwMDApKTtcbiAgICAgIHRoaXMubGFzdEZyYW1lVHMgPSB0cztcblxuICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICB0aGlzLnJlbmRlckZyYW1lKCk7XG4gICAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICAgIH07XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRIYW5kbGUoKTogR2FtZUhhbmRsZSB7XG4gICAgY29uc3QgY29udHJvbGxlciA9IHRoaXM7XG4gICAgcmV0dXJuIHtcbiAgICAgIGdldCBzdGF0ZSgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgc2NyZWVuOiBjb250cm9sbGVyLnNjcmVlbixcbiAgICAgICAgICBjYXNlSW5kZXg6IGNvbnRyb2xsZXIuY2FzZUluZGV4LFxuICAgICAgICAgIGNhc2VJZDogY29udHJvbGxlci5jdXJyZW50Q2FzZS5pZCxcbiAgICAgICAgICBzY29yZTogY29udHJvbGxlci5yZXN1bHQ/LnNjb3JlID8/IDAsXG4gICAgICAgICAgYmVzdFNjb3JlOiBjb250cm9sbGVyLmJlc3RTY29yZXNbY29udHJvbGxlci5jdXJyZW50Q2FzZS5pZF0gPz8gMCxcbiAgICAgICAgICBsaXZlczogMSxcbiAgICAgICAgICB0aW1lUmVtYWluaW5nOiBNYXRoLnJvdW5kKGNvbnRyb2xsZXIudGltZVJlbWFpbmluZyAqIDEwKSAvIDEwLFxuICAgICAgICAgIGxpbmtzQ291bnQ6IGNvbnRyb2xsZXIubGlua3MubGVuZ3RoLFxuICAgICAgICAgIHRhcmdldExpbmtzQ291bnQ6IGNvbnRyb2xsZXIuY3VycmVudENhc2UuY2Fub25pY2FsTGlua3MubGVuZ3RoLFxuICAgICAgICAgIGxvY2tlZDogY29udHJvbGxlci5sb2NrZWQsXG4gICAgICAgICAgcmVwbGF5QWN0aXZlOiBjb250cm9sbGVyLnJlcGxheS5hY3RpdmUsXG4gICAgICAgICAgcmVwbGF5U3RlcDogY29udHJvbGxlci5yZXBsYXkuY3VycmVudEluZGV4LFxuICAgICAgICAgIHBsYXllcjoge1xuICAgICAgICAgICAgc2VsZWN0ZWROb2RlSWQ6IGNvbnRyb2xsZXIuc2VsZWN0ZWROb2RlSWQsXG4gICAgICAgICAgICBkcmFnZ2luZ0Zyb21JZDogY29udHJvbGxlci5kcmFnRnJvbUlkLFxuICAgICAgICAgICAgbGlua3M6IGNvbnRyb2xsZXIubGlua3MubWFwKChsKSA9PiAoeyAuLi5sIH0pKSxcbiAgICAgICAgICB9LFxuICAgICAgICB9O1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIGNvbnRyb2xsZXIuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnRyb2xsZXIucmVuZGVyRnJhbWUoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpOiB2b2lkIHtcbiAgICAgICAgY29udHJvbGxlci5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpOiB2b2lkIHtcbiAgICAgICAgY29udHJvbGxlci5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgICAgIGNvbnRyb2xsZXIuc3RhcnRHYW1lKCk7XG4gICAgICB9LFxuICAgICAgbG9hZENhc2UoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgICAgICBjb250cm9sbGVyLmxvYWRDYXNlKGluZGV4LCB0cnVlKTtcbiAgICAgIH0sXG4gICAgICBhZGRMaW5rKGZyb21JZDogc3RyaW5nLCB0b0lkOiBzdHJpbmcsIHJvbGU6IENhdXNhbFJvbGUpOiBib29sZWFuIHtcbiAgICAgICAgcmV0dXJuIGNvbnRyb2xsZXIuYWRkTGluayhmcm9tSWQsIHRvSWQsIHJvbGUpO1xuICAgICAgfSxcbiAgICAgIGxvY2tCb2FyZCgpOiB2b2lkIHtcbiAgICAgICAgY29udHJvbGxlci5sb2NrQm9hcmQoKTtcbiAgICAgIH0sXG4gICAgICB0cmlnZ2VyUmVwbGF5KCk6IHZvaWQge1xuICAgICAgICBjb250cm9sbGVyLnRyaWdnZXJSZXBsYXkoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEJvYXJkQXNzZXRzIH0gZnJvbSAnLi9ib2FyZFJlbmRlcmVyJztcbmltcG9ydCB7IEdhbWVDb250cm9sbGVyIH0gZnJvbSAnLi9nYW1lQ29udHJvbGxlcic7XG5cbmZ1bmN0aW9uIGxvYWRJbWFnZShzcmM6IHN0cmluZyk6IFByb21pc2U8SFRNTEltYWdlRWxlbWVudCB8IG51bGw+IHtcbiAgcmV0dXJuIG5ldyBQcm9taXNlKChyZXNvbHZlKSA9PiB7XG4gICAgY29uc3QgaW1nID0gbmV3IEltYWdlKCk7XG4gICAgaW1nLm9ubG9hZCA9ICgpID0+IHJlc29sdmUoaW1nKTtcbiAgICBpbWcub25lcnJvciA9ICgpID0+IHJlc29sdmUobnVsbCk7XG4gICAgaW1nLnNyYyA9IHNyYztcbiAgfSk7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JvYXJkLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgaWYgKCFjYW52YXMpIHtcbiAgICB0aHJvdyBuZXcgRXJyb3IoJ01pc3NpbmcgI2JvYXJkLWNhbnZhcyBlbGVtZW50Jyk7XG4gIH1cblxuICAvLyBXYWl0IGZvciBvZmZsaW5lIE9GTCBmb250cyBzbyBDYW52YXMgdHlwb2dyYXBoeSByZW5kZXJzIGNyaXNwbHlcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH1cblxuICBjb25zdCBpbml0aWFsQXNzZXRzOiBCb2FyZEFzc2V0cyA9IHtcbiAgICBwYXJjaG1lbnQ6IG51bGwsXG4gICAgZW1ibGVtczoge1xuICAgICAgcGVyc29uOiBudWxsLFxuICAgICAgaWRlYTogbnVsbCxcbiAgICAgIGV2ZW50OiBudWxsLFxuICAgIH0sXG4gIH07XG5cbiAgY29uc3QgY29udHJvbGxlciA9IG5ldyBHYW1lQ29udHJvbGxlcihjYW52YXMsIGluaXRpYWxBc3NldHMpO1xuICB3aW5kb3cuZ2FtZSA9IGNvbnRyb2xsZXIuZ2V0SGFuZGxlKCk7XG5cbiAgLy8gTG9hZCByYXN0ZXIgcGFyY2htZW50IHRleHR1cmUgYW5kIG5vZGUgZW1ibGVtcyBhc3luY2hyb25vdXNseVxuICBjb25zdCBbcGFyY2htZW50LCBwZXJzb24sIGlkZWEsIGV2ZW50XSA9IGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICBsb2FkSW1hZ2UoJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9wYXJjaG1lbnRfdGlsZS5wbmcnKSxcbiAgICBsb2FkSW1hZ2UoJ2Fzc2V0cy9zcHJpdGVzL2VtYmxlbV9wZXJzb24ucG5nJyksXG4gICAgbG9hZEltYWdlKCdhc3NldHMvc3ByaXRlcy9lbWJsZW1faWRlYS5wbmcnKSxcbiAgICBsb2FkSW1hZ2UoJ2Fzc2V0cy9zcHJpdGVzL2VtYmxlbV9ldmVudC5wbmcnKSxcbiAgXSk7XG5cbiAgY29udHJvbGxlci5yZWZyZXNoQXNzZXRzKHtcbiAgICBwYXJjaG1lbnQsXG4gICAgZW1ibGVtczogeyBwZXJzb24sIGlkZWEsIGV2ZW50IH0sXG4gIH0pO1xufVxuXG5pZiAoZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gJ2xvYWRpbmcnKSB7XG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB2b2lkIGJvb3RzdHJhcCgpKTtcbn0gZWxzZSB7XG4gIHZvaWQgYm9vdHN0cmFwKCk7XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1YsbUJBQU8sR0FBRztBQUFBLFVBQ1o7QUFBQSxRQUNGO0FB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
