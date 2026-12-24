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
  function mirrorAutoSaveToLocalStorage(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      writeLocalStorage(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      for (const [k, v] of Object.entries(data)) {
        if (v !== void 0) writeLocalStorage(k, v);
      }
    }
  }
  async function persistAutoSaveResult(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      await saveState(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      await Promise.all(
        Object.entries(data).filter(([, v]) => v !== void 0).map(([k, v]) => saveState(k, v))
      );
    }
  }
  function registerAutoSave(callback, options = {}) {
    const storage = getPillowfort()?.storage;
    if (storage?.onAutoSave && !timedOutStorages.has(storage)) {
      return storage.onAutoSave(async (reason) => {
        const data = await callback(reason);
        if (timedOutStorages.has(storage)) {
          await persistAutoSaveResult(data, options);
          return void 0;
        }
        mirrorAutoSaveToLocalStorage(data, options);
        return data;
      }, options);
    }
    let disposed = false;
    const run = async (reason) => {
      if (disposed) return;
      try {
        const data = await callback(reason);
        await persistAutoSaveResult(data, options);
      } catch (error) {
        console.error("[web-kit] auto-save:", error);
      }
    };
    const abort = new AbortController();
    const listenerOpts = { signal: abort.signal };
    const doc = globalThis.document;
    const win = globalThis.window;
    doc?.addEventListener(
      "visibilitychange",
      () => {
        if (doc?.visibilityState === "hidden") void run("visibilitychange");
      },
      listenerOpts
    );
    win?.addEventListener("pagehide", () => void run("pagehide"), listenerOpts);
    const rawInterval = options.intervalMs ?? 1e4;
    let timer = null;
    if (Number.isFinite(rawInterval) && rawInterval > 0) {
      const clampedMs = Math.max(1e3, rawInterval);
      timer = setInterval(() => void run("interval"), clampedMs);
    }
    return () => {
      disposed = true;
      abort.abort();
      if (timer !== null) clearInterval(timer);
    };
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
  var TRACKS = {
    bgm: "assets/audio/bgm_drafting.mp3",
    swoosh: "assets/audio/sfx_swoosh.wav",
    snap: "assets/audio/sfx_snap.wav",
    buzzer: "assets/audio/sfx_buzzer.wav",
    cable: "assets/audio/sfx_cable.wav",
    complete: "assets/audio/sfx_complete.wav",
    click: "assets/audio/sfx_click.wav"
  };
  var SoundController = class {
    audio;
    loadingPromise = null;
    tracksReady = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.72,
        muteStorageKey: "thesis_tower_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async unlockAndStartBgm() {
      try {
        await this.audio.unlock();
        if (!this.loadingPromise) {
          this.loadingPromise = this.audio.load(TRACKS).then(() => {
            this.tracksReady = true;
          }).catch(() => {
          });
        }
        await this.loadingPromise;
        if (this.tracksReady && !this.bgmStarted) {
          this.bgmStarted = true;
          this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
        }
      } catch {
      }
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      if (!muted && this.tracksReady && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 300 });
      }
      return muted;
    }
    playClick() {
      if (!this.tracksReady) return;
      this.audio.playSfx("click", { volume: 0.45, jitter: 0.06 });
    }
    playSwoosh() {
      if (!this.tracksReady) return;
      this.audio.playSfx("swoosh", { volume: 0.65, jitter: 0.08 });
    }
    playSnap() {
      if (!this.tracksReady) return;
      this.audio.playSfx("snap", { volume: 0.78, jitter: 0.05 });
    }
    playBuzzer() {
      if (!this.tracksReady) return;
      this.audio.playSfx("buzzer", { volume: 0.65, jitter: 0.03 });
    }
    playCable() {
      if (!this.tracksReady) return;
      this.audio.playSfx("cable", { volume: 0.72, jitter: 0.04 });
    }
    playComplete() {
      if (!this.tracksReady) return;
      this.audio.playSfx("complete", { volume: 0.82 });
    }
  };

  // src/canvas/blueprintRenderer.ts
  var PRONG_COLORS = {
    1: "#f59e0b",
    2: "#10b981",
    3: "#a855f7"
  };
  var BlueprintCanvasRenderer = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    completionGlow = 0;
    scanWaveProgress = 0;
    particles = [];
    towerRect = null;
    floorRects = {};
    state = {
      thesisLocked: false,
      linkedProngs: { 1: false, 2: false, 3: false },
      lockedFloors: { 1: false, 2: false, 3: false, 4: false, 5: false },
      isComplete: false
    };
    constructor(canvas) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not acquire 2D context for blueprint canvas");
      }
      this.ctx = context;
      this.resize();
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
      this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    syncLayout(towerEl) {
      if (!towerEl) return;
      const tr = towerEl.getBoundingClientRect();
      if (tr.width <= 0 || tr.height <= 0) return;
      this.towerRect = {
        left: tr.left,
        top: tr.top,
        right: tr.right,
        bottom: tr.bottom,
        width: tr.width,
        height: tr.height,
        cy: tr.top + tr.height * 0.5
      };
      const floors = towerEl.querySelectorAll(".floor-row[data-floor]");
      const next = {};
      floors.forEach((el) => {
        const f = Number(el.dataset.floor);
        const r = el.getBoundingClientRect();
        next[f] = {
          left: r.left,
          top: r.top,
          right: r.right,
          bottom: r.bottom,
          width: r.width,
          height: r.height,
          cy: r.top + r.height * 0.5
        };
      });
      this.floorRects = next;
    }
    setState(next) {
      const justCompleted = !this.state.isComplete && next.isComplete;
      this.state = {
        thesisLocked: next.thesisLocked,
        linkedProngs: { ...next.linkedProngs },
        lockedFloors: { ...next.lockedFloors },
        isComplete: next.isComplete
      };
      if (justCompleted) {
        this.scanWaveProgress = 1e-3;
        this.emitCompletionBurst();
      }
      if (!next.isComplete) {
        this.completionGlow = 0;
        this.scanWaveProgress = 0;
      }
    }
    emitSnapSparks(x, y, color = "#38bdf8") {
      for (let i = 0; i < 16; i++) {
        const angle = Math.PI * 2 * i / 16 + (Math.random() - 0.5) * 0.3;
        const speed = 55 + Math.random() * 120;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.42 + Math.random() * 0.25,
          size: 2.2 + Math.random() * 2.4,
          color,
          shape: i % 3 === 0 ? "plus" : "spark"
        });
      }
      this.particles.push({
        x,
        y,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 0.36,
        size: 10,
        color,
        shape: "ring"
      });
    }
    emitRejectSparks(x, y) {
      for (let i = 0; i < 14; i++) {
        const angle = Math.PI * 2 * i / 14 + (Math.random() - 0.5) * 0.4;
        const speed = 70 + Math.random() * 110;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.2,
          size: 2.5 + Math.random() * 2,
          color: i % 2 === 0 ? "#f43f5e" : "#fb923c",
          shape: "spark"
        });
      }
    }
    emitCompletionBurst() {
      const tr = this.towerRect;
      const cx = tr ? (tr.left + tr.right) * 0.5 : this.width * 0.35;
      const topY = tr ? tr.top - 12 : this.height * 0.18;
      const colors = ["#38bdf8", "#fbbf24", "#10b981", "#a855f7", "#ffffff"];
      for (let i = 0; i < 48; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 60 + Math.random() * 220;
        const y = tr ? tr.top + Math.random() * tr.height : topY + Math.random() * 260;
        this.particles.push({
          x: cx + (Math.random() - 0.5) * (tr ? tr.width * 0.8 : 240),
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          life: 0,
          maxLife: 0.8 + Math.random() * 0.7,
          size: 2.5 + Math.random() * 3.5,
          color: colors[i % colors.length],
          shape: i % 4 === 0 ? "plus" : "spark"
        });
      }
    }
    step(dt) {
      const clampedDt = Math.min(Math.max(dt, 0), 0.1);
      this.time += clampedDt;
      if (this.state.isComplete) {
        this.completionGlow = Math.min(1, this.completionGlow + clampedDt * 1.4);
        if (this.scanWaveProgress > 0 && this.scanWaveProgress < 1.25) {
          this.scanWaveProgress += clampedDt * 0.9;
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += clampedDt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const grad = ctx.createRadialGradient(w * 0.36, h * 0.45, 40, w * 0.45, h * 0.5, Math.max(w, h) * 0.9);
      if (this.completionGlow > 0.01) {
        grad.addColorStop(0, "#0d2e57");
        grad.addColorStop(0.55, "#081d3a");
        grad.addColorStop(1, "#040e1f");
      } else {
        grad.addColorStop(0, "#0b2242");
        grad.addColorStop(0.6, "#07172e");
        grad.addColorStop(1, "#040d1c");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      this.drawDraftingGrid(ctx, w, h);
      if (this.towerRect) {
        this.drawTowerElevation(ctx, this.towerRect);
        this.drawGuideCables(ctx, this.towerRect);
      }
      this.drawParticles(ctx);
    }
    drawDraftingGrid(ctx, w, h) {
      const minor = 24;
      const major = 120;
      ctx.save();
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.06 + this.completionGlow * 0.04})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= w; x += minor) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = 0; y <= h; y += minor) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();
      ctx.strokeStyle = `rgba(125, 211, 252, ${0.13 + this.completionGlow * 0.08})`;
      ctx.beginPath();
      for (let x = 0; x <= w; x += major) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = 0; y <= h; y += major) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();
      ctx.strokeStyle = "rgba(125, 211, 252, 0.22)";
      for (let x = major; x < w; x += major * 2) {
        for (let y = major; y < h; y += major * 2) {
          ctx.beginPath();
          ctx.moveTo(x - 4, y + 0.5);
          ctx.lineTo(x + 5, y + 0.5);
          ctx.moveTo(x + 0.5, y - 4);
          ctx.lineTo(x + 0.5, y + 5);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.22 + this.completionGlow * 0.25})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(6.5, 6.5, w - 13, h - 13);
      ctx.restore();
    }
    drawTowerElevation(ctx, tr) {
      ctx.save();
      const glow = this.completionGlow;
      const padX = 10;
      const leftX = tr.left - padX;
      const rightX = tr.right + padX;
      const topY = tr.top - 10;
      const bottomY = tr.bottom + 8;
      if (glow > 0.01) {
        const aura = ctx.createRadialGradient(
          (leftX + rightX) * 0.5,
          (topY + bottomY) * 0.5,
          20,
          (leftX + rightX) * 0.5,
          (topY + bottomY) * 0.5,
          Math.max(tr.width, tr.height) * 0.72
        );
        aura.addColorStop(0, `rgba(34, 211, 238, ${0.22 * glow})`);
        aura.addColorStop(0.6, `rgba(251, 191, 36, ${0.09 * glow})`);
        aura.addColorStop(1, "rgba(6, 18, 36, 0)");
        ctx.fillStyle = aura;
        ctx.fillRect(leftX - 70, topY - 60, rightX - leftX + 140, bottomY - topY + 110);
      }
      ctx.strokeStyle = glow > 0.1 ? `rgba(125, 211, 252, ${0.55 + glow * 0.4})` : "rgba(56, 189, 248, 0.42)";
      ctx.lineWidth = glow > 0.1 ? 2.2 : 1.5;
      ctx.strokeRect(leftX - 5, topY, 5, bottomY - topY);
      ctx.strokeRect(rightX, topY, 5, bottomY - topY);
      const midX = (leftX + rightX) * 0.5;
      ctx.beginPath();
      ctx.moveTo(leftX - 10, topY);
      ctx.lineTo(rightX + 10, topY);
      ctx.moveTo(leftX + tr.width * 0.18, topY);
      ctx.lineTo(leftX + tr.width * 0.24, topY - 12);
      ctx.lineTo(rightX - tr.width * 0.24, topY - 12);
      ctx.lineTo(rightX - tr.width * 0.18, topY);
      ctx.moveTo(midX, topY - 12);
      ctx.lineTo(midX, Math.max(54, topY - 34));
      ctx.stroke();
      const beaconY = Math.max(54, topY - 34);
      const pulse = 0.55 + 0.45 * Math.sin(this.time * (glow > 0.1 ? 5.5 : 2.5));
      ctx.fillStyle = glow > 0.1 ? `rgba(251, 191, 36, ${0.65 + 0.35 * pulse})` : `rgba(56, 189, 248, ${0.45 + 0.4 * pulse})`;
      ctx.beginPath();
      ctx.arc(midX, beaconY, glow > 0.1 ? 4.5 : 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(leftX - 24, bottomY);
      ctx.lineTo(rightX + 24, bottomY);
      ctx.moveTo(leftX - 14, bottomY + 5);
      ctx.lineTo(rightX + 14, bottomY + 5);
      ctx.stroke();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.24)";
      ctx.lineWidth = 1;
      for (let x = leftX - 20; x <= rightX + 16; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x, bottomY + 5);
        ctx.lineTo(x - 7, bottomY + 13);
        ctx.stroke();
      }
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      const elevations = [
        [1, "+00"],
        [2, "+12"],
        [3, "+24"],
        [4, "+36"],
        [5, "+48"]
      ];
      for (const [f, label] of elevations) {
        const fr = this.floorRects[f];
        if (!fr) continue;
        const locked = this.state.lockedFloors[f];
        ctx.fillStyle = locked ? "#67e8f9" : "rgba(147, 197, 253, 0.52)";
        const tickX = Math.max(34, leftX - 46);
        ctx.fillText(label, tickX, fr.cy);
      }
      if (this.scanWaveProgress > 0 && this.scanWaveProgress < 1.2) {
        const waveY = bottomY - (bottomY - topY) * Math.min(1, this.scanWaveProgress);
        const scanGrad = ctx.createLinearGradient(0, waveY - 26, 0, waveY + 26);
        scanGrad.addColorStop(0, "rgba(34, 211, 238, 0)");
        scanGrad.addColorStop(0.5, "rgba(103, 232, 249, 0.55)");
        scanGrad.addColorStop(1, "rgba(251, 191, 36, 0)");
        ctx.fillStyle = scanGrad;
        ctx.fillRect(leftX - 8, waveY - 26, rightX - leftX + 16, 52);
      }
      ctx.restore();
    }
    drawGuideCables(ctx, tr) {
      const f1 = this.floorRects[1];
      if (!f1) return;
      const targets = [
        { prong: 1, floor: 2, channelOffset: 18, startYOffset: -10 },
        { prong: 2, floor: 3, channelOffset: 30, startYOffset: 0 },
        { prong: 3, floor: 4, channelOffset: 42, startYOffset: 10 }
      ];
      ctx.save();
      for (const t of targets) {
        const targetFloor = this.floorRects[t.floor];
        if (!targetFloor) continue;
        const color = PRONG_COLORS[t.prong];
        const active = this.state.linkedProngs[t.prong];
        const startX = tr.left - 2;
        const startY = f1.cy + t.startYOffset;
        const railX = Math.max(12, tr.left - t.channelOffset);
        const endX = tr.left - 2;
        const endY = targetFloor.cy;
        const drawPath = () => {
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(railX + 6, startY);
          ctx.quadraticCurveTo(railX, startY, railX, startY - 6);
          ctx.lineTo(railX, endY + 6);
          ctx.quadraticCurveTo(railX, endY, railX + 6, endY);
          ctx.lineTo(endX, endY);
        };
        if (active) {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.shadowColor = color;
          ctx.shadowBlur = 12 + this.completionGlow * 8;
          ctx.lineWidth = 3.2;
          ctx.setLineDash([]);
          drawPath();
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = "#ffffff";
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 1.1;
          drawPath();
          ctx.stroke();
          ctx.restore();
          const cycle = (this.time * 0.75 + t.prong * 0.31) % 1;
          const pulseY = startY + (endY - startY) * cycle;
          ctx.save();
          ctx.fillStyle = "#ffffff";
          ctx.shadowColor = color;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(railX, pulseY, 3.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.strokeStyle = color;
          ctx.globalAlpha = this.state.thesisLocked ? 0.42 : 0.22;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 5]);
          drawPath();
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.setLineDash([]);
        }
        ctx.fillStyle = active || this.state.thesisLocked ? color : "rgba(147, 197, 253, 0.35)";
        ctx.beginPath();
        ctx.arc(startX - 2, startY, active ? 4 : 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawParticles(ctx) {
      ctx.save();
      for (const p of this.particles) {
        const progress = p.life / p.maxLife;
        const alpha = Math.max(0, 1 - progress);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = p.color;
        ctx.fillStyle = p.color;
        if (p.shape === "ring") {
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size + progress * 34, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.shape === "plus") {
          const s = p.size * (1 - progress * 0.4);
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(p.x - s, p.y);
          ctx.lineTo(p.x + s, p.y);
          ctx.moveTo(p.x, p.y - s);
          ctx.lineTo(p.x, p.y + s);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - progress * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  };

  // src/data/blueprints.ts
  function makeStandardFloors() {
    return [
      {
        floor: 5,
        elevation: "EL +48",
        title: "Floor 5 \xB7 Roof / Conclusion",
        badgeText: "SYNTHESIS",
        badgeClass: "roof",
        slots: [
          {
            id: "conclusion",
            floor: 5,
            label: "CONCLUSION SLOT",
            placeholder: "Drop the synthesis conclusion (avoid copy-paste!)"
          }
        ]
      },
      {
        floor: 4,
        elevation: "EL +36",
        title: "Floor 4 \xB7 Body Paragraph 3",
        badgeText: "PRONG 3",
        badgeClass: "p3",
        prong: 3,
        slots: [
          {
            id: "topic_3",
            floor: 4,
            label: "TOPIC SENTENCE \xB7 P3",
            placeholder: "Maps to Thesis Prong 3 (Violet)",
            prong: 3
          },
          {
            id: "evidence_3",
            floor: 4,
            label: "EVIDENCE \xB7 P3",
            placeholder: "Fact or study supporting Body 3",
            prong: 3
          }
        ]
      },
      {
        floor: 3,
        elevation: "EL +24",
        title: "Floor 3 \xB7 Body Paragraph 2",
        badgeText: "PRONG 2",
        badgeClass: "p2",
        prong: 2,
        slots: [
          {
            id: "topic_2",
            floor: 3,
            label: "TOPIC SENTENCE \xB7 P2",
            placeholder: "Maps to Thesis Prong 2 (Emerald)",
            prong: 2
          },
          {
            id: "evidence_2",
            floor: 3,
            label: "EVIDENCE \xB7 P2",
            placeholder: "Fact or study supporting Body 2",
            prong: 2
          }
        ]
      },
      {
        floor: 2,
        elevation: "EL +12",
        title: "Floor 2 \xB7 Body Paragraph 1",
        badgeText: "PRONG 1",
        badgeClass: "p1",
        prong: 1,
        slots: [
          {
            id: "topic_1",
            floor: 2,
            label: "TOPIC SENTENCE \xB7 P1",
            placeholder: "Maps to Thesis Prong 1 (Amber)",
            prong: 1
          },
          {
            id: "evidence_1",
            floor: 2,
            label: "EVIDENCE \xB7 P1",
            placeholder: "Fact or study supporting Body 1",
            prong: 1
          }
        ]
      },
      {
        floor: 1,
        elevation: "EL +00",
        title: "Floor 1 \xB7 Foundation / Intro",
        badgeText: "FOUNDATION",
        badgeClass: "base",
        slots: [
          {
            id: "hook",
            floor: 1,
            label: "HOOK SLOT",
            placeholder: "Opening sentence that grabs the reader"
          },
          {
            id: "thesis",
            floor: 1,
            label: "3-PRONG THESIS SLOT",
            placeholder: "Main claim with 3 parallel reasons"
          }
        ]
      }
    ];
  }
  var TOWER_BLUEPRINTS = [
    {
      id: "urban-gardens",
      code: "TOWER 01 // CIVIC GREEN",
      title: "Urban Rooftop Gardens",
      subtitle: "5-Paragraph Persuasive Essay \xB7 G6\u2013G8",
      floors: makeStandardFloors(),
      cards: [
        {
          id: "ug-hook",
          code: "CARD 01",
          kind: "hook",
          targetSlot: "hook",
          text: "As city skylines grow denser each year, empty concrete roofs are quietly transforming into thriving green oases."
        },
        {
          id: "ug-thesis",
          code: "CARD 02",
          kind: "thesis",
          targetSlot: "thesis",
          text: "Cities should invest in rooftop gardens because they lower summer energy bills, grow fresh local produce, and filter urban rainwater.",
          thesisProngs: [
            { prong: 1, phrase: "lower summer energy bills" },
            { prong: 2, phrase: "grow fresh local produce" },
            { prong: 3, phrase: "filter urban rainwater" }
          ]
        },
        {
          id: "ug-topic-1",
          code: "CARD 03",
          kind: "topic",
          prong: 1,
          targetSlot: "topic_1",
          text: "First, layers of soil and vegetation insulate buildings and cut summer air-conditioning costs."
        },
        {
          id: "ug-ev-1",
          code: "CARD 04",
          kind: "evidence",
          prong: 1,
          targetSlot: "evidence_1",
          text: "A 2023 municipal study found that green roofs reduced rooftop heat by 30\xB0F and trimmed cooling bills by 18%."
        },
        {
          id: "ug-topic-2",
          code: "CARD 05",
          kind: "topic",
          prong: 2,
          targetSlot: "topic_2",
          text: "In addition, rooftop garden beds supply neighborhoods with nutritious vegetables harvested just blocks away."
        },
        {
          id: "ug-ev-2",
          code: "CARD 06",
          kind: "evidence",
          prong: 2,
          targetSlot: "evidence_2",
          text: "Community rooftop farms in Chicago produce over 40,000 pounds of tomatoes, herbs, and greens for local markets each season."
        },
        {
          id: "ug-topic-3",
          code: "CARD 07",
          kind: "topic",
          prong: 3,
          targetSlot: "topic_3",
          text: "Finally, planted rooftops absorb heavy downpours before polluted runoff can overwhelm storm drains."
        },
        {
          id: "ug-ev-3",
          code: "CARD 08",
          kind: "evidence",
          prong: 3,
          targetSlot: "evidence_3",
          text: "Engineers measured that a four-inch soil layer retains nearly 65% of annual rainfall, keeping streets drier during storms."
        },
        {
          id: "ug-conc-good",
          code: "CARD 09",
          kind: "conclusion_synthesis",
          targetSlot: "conclusion",
          text: "By cooling overheated buildings, feeding communities, and managing storm runoff, rooftop gardens turn unused concrete into a resilient urban future."
        },
        {
          id: "ug-conc-bad",
          code: "CARD 10",
          kind: "conclusion_copypaste",
          targetSlot: null,
          text: "In conclusion, cities should invest in rooftop gardens because they lower summer energy bills, grow fresh local produce, and filter urban rainwater."
        }
      ]
    },
    {
      id: "renewable-microgrids",
      code: "TOWER 02 // CLEAN GRID",
      title: "Solar & Wind Microgrids",
      subtitle: "5-Paragraph Argument Essay \xB7 G6\u2013G8",
      floors: makeStandardFloors(),
      cards: [
        {
          id: "rm-hook",
          code: "CARD 01",
          kind: "hook",
          targetSlot: "hook",
          text: "When a winter storm knocks out a single central power line, an entire town can go dark within seconds."
        },
        {
          id: "rm-thesis",
          code: "CARD 02",
          kind: "thesis",
          targetSlot: "thesis",
          text: "Communities should adopt renewable microgrids because they keep power on during blackouts, shrink carbon emissions, and create local technical jobs.",
          thesisProngs: [
            { prong: 1, phrase: "keep power on during blackouts" },
            { prong: 2, phrase: "shrink carbon emissions" },
            { prong: 3, phrase: "create local technical jobs" }
          ]
        },
        {
          id: "rm-topic-1",
          code: "CARD 03",
          kind: "topic",
          prong: 1,
          targetSlot: "topic_1",
          text: "Most importantly, battery-backed microgrids isolate neighborhoods from wider outages during severe weather."
        },
        {
          id: "rm-ev-1",
          code: "CARD 04",
          kind: "evidence",
          prong: 1,
          targetSlot: "evidence_1",
          text: "During a 2024 coastal hurricane, towns with solar microgrids kept hospitals and shelters powered for 72 hours while nearby grids failed."
        },
        {
          id: "rm-topic-2",
          code: "CARD 05",
          kind: "topic",
          prong: 2,
          targetSlot: "topic_2",
          text: "Beyond reliability, pairing neighborhood wind and solar panels sharply cuts greenhouse gas pollution."
        },
        {
          id: "rm-ev-2",
          code: "CARD 06",
          kind: "evidence",
          prong: 2,
          targetSlot: "evidence_2",
          text: "Replacing diesel backup generators with community solar arrays prevented 1,400 tons of carbon dioxide emissions in one county last year."
        },
        {
          id: "rm-topic-3",
          code: "CARD 07",
          kind: "topic",
          prong: 3,
          targetSlot: "topic_3",
          text: "Equally valuable, building and maintaining neighborhood grids opens high-skill careers for local residents."
        },
        {
          id: "rm-ev-3",
          code: "CARD 08",
          kind: "evidence",
          prong: 3,
          targetSlot: "evidence_3",
          text: "Regional workforce reports show clean-energy installations added 320 electrician and technician apprenticeships across three rural districts."
        },
        {
          id: "rm-conc-good",
          code: "CARD 09",
          kind: "conclusion_synthesis",
          targetSlot: "conclusion",
          text: "Renewable microgrids do more than deliver electricity\u2014they fortify towns against storms, protect the climate, and energize local economies for decades."
        },
        {
          id: "rm-conc-bad",
          code: "CARD 10",
          kind: "conclusion_copypaste",
          targetSlot: null,
          text: "To sum up, communities should adopt renewable microgrids because they keep power on during blackouts, shrink carbon emissions, and create local technical jobs."
        }
      ]
    },
    {
      id: "space-exploration",
      code: "TOWER 03 // ORBITAL LAB",
      title: "Robotic Space Exploration",
      subtitle: "5-Paragraph Informational Essay \xB7 G6\u2013G8",
      floors: makeStandardFloors(),
      cards: [
        {
          id: "se-hook",
          code: "CARD 01",
          kind: "hook",
          targetSlot: "hook",
          text: "Long before astronauts step onto distant worlds, robotic scouts are already mapping craters and analyzing alien dust."
        },
        {
          id: "se-thesis",
          code: "CARD 02",
          kind: "thesis",
          targetSlot: "thesis",
          text: "Space agencies should prioritize robotic missions because they protect human lives, stretch mission budgets, and endure extreme environments.",
          thesisProngs: [
            { prong: 1, phrase: "protect human lives" },
            { prong: 2, phrase: "stretch mission budgets" },
            { prong: 3, phrase: "endure extreme environments" }
          ]
        },
        {
          id: "se-topic-1",
          code: "CARD 03",
          kind: "topic",
          prong: 1,
          targetSlot: "topic_1",
          text: "First, autonomous probes eliminate the life-threatening hazards of deep-space radiation and risky planetary landings."
        },
        {
          id: "se-ev-1",
          code: "CARD 04",
          kind: "evidence",
          prong: 1,
          targetSlot: "evidence_1",
          text: "Uncrewed landers have executed over twenty planetary touchdowns without risking a single astronaut\u2019s health or needing rescue plans."
        },
        {
          id: "se-topic-2",
          code: "CARD 05",
          kind: "topic",
          prong: 2,
          targetSlot: "topic_2",
          text: "Furthermore, robotic spacecraft deliver groundbreaking discoveries at a fraction of the cost of crewed flights."
        },
        {
          id: "se-ev-2",
          code: "CARD 06",
          kind: "evidence",
          prong: 2,
          targetSlot: "evidence_2",
          text: "Because rovers need no oxygen, food, or return rockets, orbital probes typically cost less than one-tenth of a comparable human mission."
        },
        {
          id: "se-topic-3",
          code: "CARD 07",
          kind: "topic",
          prong: 3,
          targetSlot: "topic_3",
          text: "Finally, rugged mechanical explorers can operate for years in freezing darkness and crushing atmospheric pressure."
        },
        {
          id: "se-ev-3",
          code: "CARD 08",
          kind: "evidence",
          prong: 3,
          targetSlot: "evidence_3",
          text: "Deep-space probes have survived temperatures below -200\xB0C and transmitted crisp data from the outer solar system for over a decade."
        },
        {
          id: "se-conc-good",
          code: "CARD 09",
          kind: "conclusion_synthesis",
          targetSlot: "conclusion",
          text: "Safe, cost-effective, and remarkably tough, robotic scouts expand humanity\u2019s reach across the cosmos and chart the path for future explorers."
        },
        {
          id: "se-conc-bad",
          code: "CARD 10",
          kind: "conclusion_copypaste",
          targetSlot: null,
          text: "In conclusion, space agencies should prioritize robotic missions because they protect human lives, stretch mission budgets, and endure extreme environments."
        }
      ]
    }
  ];
  function shuffleCards(cards, seed = 1337) {
    const arr = [...cards];
    let s = seed;
    for (let i = arr.length - 1; i > 0; i--) {
      s = s * 1664525 + 1013904223 >>> 0;
      const j = s % (i + 1);
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    const letters = "ABCDEFGHIJ";
    return arr.map((card, idx) => ({
      ...card,
      code: `CARD ${letters[idx] ?? idx + 1}`
    }));
  }
  function getRejectionReason(card, slotId) {
    if (card.kind === "conclusion_copypaste") {
      return "COPY-PASTE REJECTED: A strong conclusion synthesizes ideas in fresh words rather than repeating the thesis verbatim.";
    }
    if (slotId === "hook") {
      return "FOUNDATION MISMATCH: The Hook slot needs an engaging opening sentence that draws readers into the topic.";
    }
    if (slotId === "thesis") {
      return "FOUNDATION MISMATCH: The Thesis slot needs the central claim listing all 3 parallel prongs.";
    }
    if (slotId === "conclusion") {
      return "ROOF MISMATCH: The Conclusion slot requires a final sentence that synthesizes all 3 prongs in fresh words.";
    }
    if (slotId.startsWith("topic_")) {
      const targetProng = slotId.slice(-1);
      if (card.kind === "topic") {
        return `PRONG MISMATCH: That Topic Sentence belongs to Prong ${card.prong}, not Prong ${targetProng}. Check the thesis order!`;
      }
      if (card.kind === "evidence") {
        return `ROLE MISMATCH: That card is Evidence (fact/data). Slot a Topic Sentence for Prong ${targetProng} here.`;
      }
      return `STRUCTURAL MISMATCH: This slot needs the Topic Sentence that maps to Thesis Prong ${targetProng}.`;
    }
    if (slotId.startsWith("evidence_")) {
      const targetProng = slotId.slice(-1);
      if (card.kind === "evidence") {
        return `EVIDENCE MISMATCH: That statistic supports Prong ${card.prong}, not Floor ${Number(targetProng) + 1}'s topic.`;
      }
      if (card.kind === "topic") {
        return "ROLE MISMATCH: That card is a Topic Sentence. Slot concrete Evidence (study, number, or example) here.";
      }
      return `STRUCTURAL MISMATCH: This slot needs supporting Evidence for Body Paragraph ${targetProng}.`;
    }
    return "STRUCTURAL MISMATCH: That outline card does not lock into this floor slot.";
  }

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    completedTowers: [],
    currentTowerIndex: 0
  };
  var PRONG_HEX = {
    1: "#f59e0b",
    2: "#10b981",
    3: "#a855f7"
  };
  var ThesisTowerGame = class {
    canvas;
    renderer;
    sound;
    // DOM Elements
    uiRoot;
    hudTowerCode;
    hudTowerTitle;
    hudLevel;
    hudProgress;
    hudScore;
    btnHint;
    btnReset;
    btnMute;
    towerFrame;
    trayCount;
    trayCardsEl;
    dragGhost;
    feedbackToast;
    titleOverlay;
    btnStart;
    completeOverlay;
    completeKicker;
    completeTitle;
    completeDesc;
    completeScore;
    completeAccuracy;
    completeTowers;
    btnNextTower;
    // Game State
    phase = "title";
    levelIndex = 0;
    blueprint = TOWER_BLUEPRINTS[0];
    trayCards = [];
    placedSlots = {};
    selectedCardId = null;
    score = 0;
    attempts = 0;
    mistakes = 0;
    completedTowers = /* @__PURE__ */ new Set();
    highScore = 0;
    paused = false;
    toastTimer = null;
    hintSlotId = null;
    hintTimer = null;
    // Drag State
    draggingCardId = null;
    dragStartX = 0;
    dragStartY = 0;
    isDragging = false;
    hoveredSlotEl = null;
    // Loop
    rafId = 0;
    lastFrameTs = 0;
    constructor() {
      this.canvas = document.getElementById("blueprint-canvas");
      this.renderer = new BlueprintCanvasRenderer(this.canvas);
      this.sound = new SoundController();
      this.uiRoot = document.getElementById("ui-root");
      this.hudTowerCode = document.getElementById("hud-tower-code");
      this.hudTowerTitle = document.getElementById("hud-tower-title");
      this.hudLevel = document.getElementById("hud-level");
      this.hudProgress = document.getElementById("hud-progress");
      this.hudScore = document.getElementById("hud-score");
      this.btnHint = document.getElementById("btn-hint");
      this.btnReset = document.getElementById("btn-reset");
      this.btnMute = document.getElementById("btn-mute");
      this.towerFrame = document.getElementById("tower-frame");
      this.trayCount = document.getElementById("tray-count");
      this.trayCardsEl = document.getElementById("tray-cards");
      this.dragGhost = document.getElementById("drag-ghost");
      this.feedbackToast = document.getElementById("feedback-toast");
      this.titleOverlay = document.getElementById("title-overlay");
      this.btnStart = document.getElementById("btn-start");
      this.completeOverlay = document.getElementById("complete-overlay");
      this.completeKicker = document.getElementById("complete-kicker");
      this.completeTitle = document.getElementById("complete-title");
      this.completeDesc = document.getElementById("complete-desc");
      this.completeScore = document.getElementById("complete-score");
      this.completeAccuracy = document.getElementById("complete-accuracy");
      this.completeTowers = document.getElementById("complete-towers");
      this.btnNextTower = document.getElementById("btn-next-tower");
      this.bindEvents();
      this.loadLevel(0, false);
      this.registerWindowHandle();
      void this.hydrateSave();
      if (window.matchMedia("(pointer: coarse)").matches) {
        const instr = document.getElementById("tray-instruction");
        if (instr) instr.textContent = "Tap card \u2192 tap slot, or drag";
      }
      this.lastFrameTs = performance.now();
      this.rafId = requestAnimationFrame((ts) => this.tick(ts));
    }
    async hydrateSave() {
      try {
        const saved = await loadState("thesis_tower_save", DEFAULT_SAVE);
        if (saved && typeof saved === "object") {
          this.highScore = Number.isFinite(saved.highScore) ? saved.highScore : 0;
          if (Array.isArray(saved.completedTowers)) {
            saved.completedTowers.forEach((id) => this.completedTowers.add(id));
          }
        }
        registerAutoSave(
          () => ({
            thesis_tower_save: this.buildSaveSnapshot()
          }),
          { intervalMs: 15e3 }
        );
      } catch {
      }
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        highScore: Math.max(this.highScore, this.score),
        completedTowers: Array.from(this.completedTowers),
        currentTowerIndex: this.levelIndex
      };
    }
    persistProgress() {
      this.highScore = Math.max(this.highScore, this.score);
      void saveState("thesis_tower_save", this.buildSaveSnapshot());
    }
    bindEvents() {
      const startFromTitle = () => {
        if (this.phase !== "title") return;
        void this.sound.unlockAndStartBgm();
        this.sound.playClick();
        this.phase = "playing";
        this.titleOverlay.classList.add("hidden");
        this.uiRoot.classList.remove("ui-hidden");
        requestAnimationFrame(() => this.syncCanvasLayout());
        this.updateWindowState();
      };
      this.btnStart.addEventListener("click", startFromTitle);
      this.titleOverlay.addEventListener("click", (ev) => {
        if (ev.target === this.titleOverlay) {
          startFromTitle();
        }
      });
      this.btnNextTower.addEventListener("click", () => {
        void this.sound.unlockAndStartBgm();
        this.sound.playClick();
        this.completeOverlay.classList.add("hidden");
        if (this.levelIndex + 1 < TOWER_BLUEPRINTS.length) {
          this.loadLevel(this.levelIndex + 1, true);
        } else {
          this.score = 0;
          this.loadLevel(0, true);
        }
      });
      this.btnMute.addEventListener("click", () => {
        void this.sound.unlockAndStartBgm();
        const muted = this.sound.toggleMute();
        this.btnMute.textContent = muted ? "AUDIO: OFF" : "AUDIO: ON";
        this.btnMute.classList.toggle("active", muted);
      });
      this.btnReset.addEventListener("click", () => {
        void this.sound.unlockAndStartBgm();
        this.sound.playSwoosh();
        this.loadLevel(this.levelIndex, true);
        this.showToast("Tower blueprint reset. Draft from Foundation to Roof!", "info");
      });
      this.btnHint.addEventListener("click", () => {
        void this.sound.unlockAndStartBgm();
        this.sound.playClick();
        this.triggerHint();
      });
      window.addEventListener("pointermove", (ev) => this.onPointerMove(ev));
      window.addEventListener("pointerup", (ev) => this.onPointerUp(ev));
      window.addEventListener("pointercancel", () => this.cancelDrag());
      window.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape") {
          this.selectedCardId = null;
          this.cancelDrag();
          this.renderTray();
        } else if (ev.key === "m" || ev.key === "M") {
          this.btnMute.click();
        } else if ((ev.key === "Enter" || ev.key === " ") && this.phase === "title") {
          ev.preventDefault();
          startFromTitle();
        } else if ((ev.key === "Enter" || ev.key === " ") && (this.phase === "level_complete" || this.phase === "all_complete")) {
          ev.preventDefault();
          this.btnNextTower.click();
        }
      });
      window.addEventListener("resize", () => {
        this.renderer.resize();
        this.syncCanvasLayout();
      });
      const towerStage = document.getElementById("tower-stage");
      towerStage?.addEventListener("scroll", () => this.syncCanvasLayout(), { passive: true });
    }
    loadLevel(index, enterPlaying) {
      const safeIndex = (index % TOWER_BLUEPRINTS.length + TOWER_BLUEPRINTS.length) % TOWER_BLUEPRINTS.length;
      this.levelIndex = safeIndex;
      this.blueprint = TOWER_BLUEPRINTS[safeIndex];
      this.trayCards = shuffleCards(this.blueprint.cards, 1009 + safeIndex * 313);
      this.placedSlots = {};
      this.selectedCardId = null;
      this.attempts = 0;
      this.mistakes = 0;
      this.hintSlotId = null;
      if (enterPlaying) {
        this.phase = "playing";
        this.titleOverlay.classList.add("hidden");
        this.completeOverlay.classList.add("hidden");
        this.uiRoot.classList.remove("ui-hidden");
      }
      this.renderAll();
      this.updateWindowState();
    }
    renderAll() {
      this.renderHud();
      this.renderTower();
      this.renderTray();
      this.syncRendererState();
      requestAnimationFrame(() => this.syncCanvasLayout());
    }
    renderHud() {
      const lockedCount = Object.keys(this.placedSlots).length;
      this.hudTowerCode.textContent = this.blueprint.code;
      this.hudTowerTitle.textContent = this.blueprint.title;
      this.hudLevel.textContent = `${this.levelIndex + 1}/${TOWER_BLUEPRINTS.length}`;
      this.hudProgress.textContent = `${lockedCount}/9`;
      this.hudScore.textContent = String(this.score);
      this.trayCount.textContent = String(this.trayCards.length);
    }
    isFloorLocked(floor) {
      const spec = this.blueprint.floors.find((f) => f.floor === floor);
      if (!spec) return false;
      return spec.slots.every((s) => Boolean(this.placedSlots[s.id]));
    }
    isTowerComplete() {
      return Object.keys(this.placedSlots).length >= 9;
    }
    formatCardTextHtml(card) {
      const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      let html = esc(card.text);
      if (card.kind === "thesis" && card.thesisProngs) {
        for (const p of card.thesisProngs) {
          const escapedPhrase = esc(p.phrase);
          html = html.replace(
            escapedPhrase,
            `<span class="prong-hl p${p.prong}">${escapedPhrase}</span>`
          );
        }
      }
      return html;
    }
    renderTower() {
      const complete = this.isTowerComplete();
      this.towerFrame.innerHTML = "";
      for (const floorSpec of this.blueprint.floors) {
        const floorLocked = this.isFloorLocked(floorSpec.floor);
        const row = document.createElement("div");
        row.className = "floor-row";
        row.dataset.floor = String(floorSpec.floor);
        if (floorSpec.prong) {
          row.dataset.prong = String(floorSpec.prong);
        }
        if (floorLocked) row.classList.add("floor-locked");
        if (complete) row.classList.add("tower-complete");
        if (floorSpec.prong) {
          const node = document.createElement("div");
          const topicSlotId = `topic_${floorSpec.prong}`;
          const isLit = Boolean(this.placedSlots.thesis && this.placedSlots[topicSlotId]);
          node.className = `cable-node p${floorSpec.prong}${isLit ? " lit" : ""}`;
          row.appendChild(node);
        }
        const header = document.createElement("div");
        header.className = "floor-header";
        const labelWrap = document.createElement("div");
        labelWrap.className = "floor-label";
        labelWrap.innerHTML = `<span>${floorSpec.title}</span><span class="prong-badge ${floorSpec.badgeClass}">${floorSpec.badgeText}</span>`;
        const status = document.createElement("div");
        status.className = "floor-status";
        status.textContent = floorLocked ? "LOCKED \u2713" : `${floorSpec.elevation}`;
        header.appendChild(labelWrap);
        header.appendChild(status);
        row.appendChild(header);
        const slotsGrid = document.createElement("div");
        slotsGrid.className = `slots-grid ${floorSpec.slots.length === 1 ? "one-col" : "two-col"}`;
        for (const slotSpec of floorSpec.slots) {
          const placed = this.placedSlots[slotSpec.id];
          const slotEl = document.createElement("div");
          slotEl.className = "slot-box";
          slotEl.dataset.slot = slotSpec.id;
          if (slotSpec.prong) {
            slotEl.dataset.prong = String(slotSpec.prong);
          }
          if (placed) {
            slotEl.classList.add("locked");
            slotEl.innerHTML = `
            <div class="slot-card-tag">${slotSpec.label} \xB7 LOCKED</div>
            <div class="slot-card-text">${this.formatCardTextHtml(placed)}</div>
          `;
          } else {
            if (this.hintSlotId === slotSpec.id) {
              slotEl.classList.add("hint-pulse");
            }
            slotEl.innerHTML = `
            <div class="slot-placeholder-title">${slotSpec.label}</div>
            <div class="slot-placeholder-sub">${slotSpec.placeholder}</div>
          `;
            slotEl.addEventListener("click", () => {
              if (this.phase !== "playing") return;
              if (this.selectedCardId) {
                this.attemptPlacement(this.selectedCardId, slotSpec.id);
              } else {
                this.sound.playClick();
                this.showToast(`Select an outline card from the Drafting Tray, then tap ${slotSpec.label}.`, "info");
              }
            });
          }
          slotsGrid.appendChild(slotEl);
        }
        row.appendChild(slotsGrid);
        this.towerFrame.appendChild(row);
      }
    }
    renderTray() {
      this.trayCardsEl.innerHTML = "";
      this.trayCount.textContent = String(this.trayCards.length);
      if (this.trayCards.length === 0) {
        const empty = document.createElement("div");
        empty.className = "slot-placeholder-sub";
        empty.style.padding = "16px 8px";
        empty.style.textAlign = "center";
        empty.textContent = "All outline cards placed!";
        this.trayCardsEl.appendChild(empty);
        return;
      }
      for (const card of this.trayCards) {
        const el = document.createElement("div");
        el.className = "outline-card";
        el.dataset.cardId = card.id;
        if (this.selectedCardId === card.id) {
          el.classList.add("selected");
        }
        el.innerHTML = `
        <div class="card-meta">
          <span class="card-code">${card.code}</span>
          <span class="card-grip">DRAG / TAP</span>
        </div>
        <div class="card-body">${card.text}</div>
      `;
        el.addEventListener("pointerdown", (ev) => this.onCardPointerDown(ev, card, el));
        this.trayCardsEl.appendChild(el);
      }
    }
    onCardPointerDown(ev, card, el) {
      if (this.phase !== "playing") return;
      if (ev.button !== 0 && ev.pointerType === "mouse") return;
      void this.sound.unlockAndStartBgm();
      this.draggingCardId = card.id;
      this.dragStartX = ev.clientX;
      this.dragStartY = ev.clientY;
      this.isDragging = false;
      el.setPointerCapture?.(ev.pointerId);
    }
    onPointerMove(ev) {
      if (!this.draggingCardId) return;
      const dx = ev.clientX - this.dragStartX;
      const dy = ev.clientY - this.dragStartY;
      if (!this.isDragging && Math.hypot(dx, dy) > 8) {
        this.isDragging = true;
        const card = this.trayCards.find((c) => c.id === this.draggingCardId);
        if (card) {
          this.sound.playSwoosh();
          this.dragGhost.textContent = card.text;
          this.dragGhost.style.display = "block";
          const srcEl = this.trayCardsEl.querySelector(`[data-card-id="${card.id}"]`);
          srcEl?.classList.add("dragging-source");
        }
      }
      if (this.isDragging) {
        this.dragGhost.style.left = `${ev.clientX}px`;
        this.dragGhost.style.top = `${ev.clientY}px`;
        this.updateHoveredSlot(ev.clientX, ev.clientY);
      }
    }
    onPointerUp(ev) {
      if (!this.draggingCardId) return;
      const cardId = this.draggingCardId;
      if (this.isDragging) {
        const slotEl = this.findSlotAtPoint(ev.clientX, ev.clientY);
        this.cancelDrag();
        if (slotEl && slotEl.dataset.slot && !slotEl.classList.contains("locked")) {
          this.attemptPlacement(cardId, slotEl.dataset.slot);
        } else {
          this.sound.playSwoosh();
        }
      } else {
        this.cancelDrag();
        this.sound.playClick();
        this.selectedCardId = this.selectedCardId === cardId ? null : cardId;
        this.renderTray();
      }
    }
    cancelDrag() {
      if (this.draggingCardId) {
        const srcEl = this.trayCardsEl.querySelector(`[data-card-id="${this.draggingCardId}"]`);
        srcEl?.classList.remove("dragging-source");
      }
      this.draggingCardId = null;
      this.isDragging = false;
      this.dragGhost.style.display = "none";
      if (this.hoveredSlotEl) {
        this.hoveredSlotEl.classList.remove("drop-hover");
        this.hoveredSlotEl = null;
      }
    }
    findSlotAtPoint(x, y) {
      const els = document.elementsFromPoint(x, y);
      for (const el of els) {
        const slot = el.closest?.(".slot-box");
        if (slot) return slot;
      }
      return null;
    }
    updateHoveredSlot(x, y) {
      const slot = this.findSlotAtPoint(x, y);
      if (this.hoveredSlotEl && this.hoveredSlotEl !== slot) {
        this.hoveredSlotEl.classList.remove("drop-hover");
      }
      if (slot && !slot.classList.contains("locked")) {
        slot.classList.add("drop-hover");
        this.hoveredSlotEl = slot;
      } else {
        this.hoveredSlotEl = null;
      }
    }
    attemptPlacement(cardId, slotId) {
      if (this.phase !== "playing") return false;
      if (this.placedSlots[slotId]) return false;
      const cardIndex = this.trayCards.findIndex((c) => c.id === cardId);
      if (cardIndex < 0) return false;
      const card = this.trayCards[cardIndex];
      this.attempts += 1;
      const slotEl = this.towerFrame.querySelector(`.slot-box[data-slot="${slotId}"]`);
      const floorEl = slotEl?.closest(".floor-row");
      const rect = slotEl?.getBoundingClientRect();
      const fx = rect ? rect.left + rect.width * 0.5 : window.innerWidth * 0.35;
      const fy = rect ? rect.top + rect.height * 0.5 : window.innerHeight * 0.5;
      if (card.targetSlot === slotId) {
        this.placedSlots[slotId] = card;
        this.trayCards.splice(cardIndex, 1);
        this.selectedCardId = null;
        this.hintSlotId = null;
        this.score += 120;
        const sparkColor = card.prong ? PRONG_HEX[card.prong] : "#22d3ee";
        const cableJustLit = card.kind === "thesis" && (Boolean(this.placedSlots.topic_1) || Boolean(this.placedSlots.topic_2) || Boolean(this.placedSlots.topic_3)) || card.kind === "topic" && Boolean(this.placedSlots.thesis);
        this.sound.playSnap();
        if (cableJustLit) {
          this.sound.playCable();
        }
        navigator.vibrate?.(14);
        this.renderer.emitSnapSparks(fx, fy, sparkColor);
        if (card.kind === "thesis") {
          this.showToast("3-Prong Thesis locked! Follow the Amber, Emerald, and Violet guide cables.", "success");
        } else if (cableJustLit && card.prong) {
          this.showToast(`Prong ${card.prong} guide cable illuminated! Now link matching Evidence.`, "success");
        } else if (card.kind === "conclusion_synthesis") {
          this.showToast("Synthesis Conclusion verified! Roof structure locked.", "success");
        } else {
          this.showToast("Structural card locked in!", "success");
        }
        this.renderAll();
        if (this.isTowerComplete()) {
          this.onTowerCompleted();
        } else {
          this.updateWindowState();
        }
        return true;
      }
      this.mistakes += 1;
      this.score = Math.max(0, this.score - 25);
      this.sound.playBuzzer();
      window.setTimeout(() => this.sound.playSwoosh(), 130);
      navigator.vibrate?.([22, 35, 22]);
      this.renderer.emitRejectSparks(fx, fy);
      if (floorEl) {
        floorEl.classList.remove("shake");
        void floorEl.offsetWidth;
        floorEl.classList.add("shake");
        window.setTimeout(() => floorEl.classList.remove("shake"), 460);
      }
      const cardEl = this.trayCardsEl.querySelector(`[data-card-id="${cardId}"]`);
      if (cardEl) {
        cardEl.classList.remove("rejected-flash");
        void cardEl.offsetWidth;
        cardEl.classList.add("rejected-flash");
      }
      this.selectedCardId = null;
      this.renderHud();
      this.renderTray();
      this.showToast(getRejectionReason(card, slotId), "error");
      this.updateWindowState();
      return false;
    }
    triggerHint() {
      if (this.phase !== "playing") return;
      let card = this.selectedCardId ? this.trayCards.find((c) => c.id === this.selectedCardId && c.targetSlot !== null) : void 0;
      if (!card) {
        const priority = [
          "thesis",
          "hook",
          "topic_1",
          "evidence_1",
          "topic_2",
          "evidence_2",
          "topic_3",
          "evidence_3",
          "conclusion"
        ];
        for (const slot of priority) {
          if (!this.placedSlots[slot]) {
            card = this.trayCards.find((c) => c.targetSlot === slot);
            if (card) break;
          }
        }
      }
      if (!card || !card.targetSlot) return;
      this.selectedCardId = card.id;
      this.hintSlotId = card.targetSlot;
      this.renderTower();
      this.renderTray();
      const selectedEl = this.trayCardsEl.querySelector(`[data-card-id="${card.id}"]`);
      selectedEl?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      this.showToast(`Hint: ${card.code} fits into the highlighted gold slot!`, "info");
      if (this.hintTimer) window.clearTimeout(this.hintTimer);
      this.hintTimer = window.setTimeout(() => {
        this.hintSlotId = null;
        this.renderTower();
      }, 3500);
    }
    onTowerCompleted() {
      this.completedTowers.add(this.blueprint.id);
      const accuracy = this.attempts > 0 ? Math.round((this.attempts - this.mistakes) / this.attempts * 100) : 100;
      const bonus = Math.round(accuracy * 3);
      this.score += bonus;
      this.persistProgress();
      this.sound.playComplete();
      this.syncRendererState();
      this.renderHud();
      const isLast = this.levelIndex + 1 >= TOWER_BLUEPRINTS.length;
      this.phase = isLast ? "all_complete" : "level_complete";
      this.updateWindowState();
      window.setTimeout(() => {
        if (this.phase !== "level_complete" && this.phase !== "all_complete") return;
        this.completeKicker.textContent = isLast ? "ALL 3 ESSAY TOWERS CERTIFIED" : `${this.blueprint.code} \xB7 COMPLETE`;
        this.completeTitle.textContent = isLast ? "MASTER ARCHITECT!" : "BLUEPRINT ILLUMINATED!";
        this.completeDesc.textContent = isLast ? "You engineered all three 5-paragraph essay skyscrapers with balanced thesis prongs, linked evidence, and original synthesis conclusions." : `"${this.blueprint.title}" passed structural review! Every thesis prong, topic sentence, evidence link, and conclusion locked cleanly.`;
        this.completeScore.textContent = String(this.score);
        this.completeAccuracy.textContent = `${accuracy}%`;
        this.completeTowers.textContent = `${this.completedTowers.size}/${TOWER_BLUEPRINTS.length}`;
        this.btnNextTower.textContent = isLast ? "DRAFT AGAIN" : "NEXT BLUEPRINT";
        this.completeOverlay.classList.remove("hidden");
      }, 950);
    }
    showToast(message, variant) {
      this.feedbackToast.textContent = message;
      this.feedbackToast.className = `show ${variant}`;
      if (this.toastTimer) window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        this.feedbackToast.classList.remove("show");
      }, 3400);
    }
    syncRendererState() {
      const thesisLocked = Boolean(this.placedSlots.thesis);
      this.renderer.setState({
        thesisLocked,
        linkedProngs: {
          1: thesisLocked && Boolean(this.placedSlots.topic_1),
          2: thesisLocked && Boolean(this.placedSlots.topic_2),
          3: thesisLocked && Boolean(this.placedSlots.topic_3)
        },
        lockedFloors: {
          1: this.isFloorLocked(1),
          2: this.isFloorLocked(2),
          3: this.isFloorLocked(3),
          4: this.isFloorLocked(4),
          5: this.isFloorLocked(5)
        },
        isComplete: this.isTowerComplete()
      });
    }
    syncCanvasLayout() {
      this.renderer.syncLayout(this.towerFrame);
    }
    tick(ts) {
      const dt = Math.min((ts - this.lastFrameTs) / 1e3, 0.1);
      this.lastFrameTs = ts;
      if (!this.paused) {
        this.renderer.step(dt);
        this.renderer.render();
      }
      this.rafId = requestAnimationFrame((nextTs) => this.tick(nextTs));
    }
    getPublicScreen() {
      if (this.phase === "title") return "title";
      if (this.phase === "all_complete") return "gameover";
      return "playing";
    }
    updateWindowState() {
      if (!window.game) return;
      window.game.state = {
        screen: this.getPublicScreen(),
        phase: this.phase,
        score: this.score,
        lives: Math.max(0, 5 - this.mistakes),
        levelIndex: this.levelIndex,
        towerId: this.blueprint.id,
        lockedSlots: Object.keys(this.placedSlots).length,
        totalSlots: 9,
        mistakes: this.mistakes,
        player: { x: 0, y: Object.keys(this.placedSlots).length }
      };
    }
    registerWindowHandle() {
      const handle = {
        state: {
          screen: this.getPublicScreen(),
          phase: this.phase,
          score: this.score,
          lives: 5,
          levelIndex: this.levelIndex,
          towerId: this.blueprint.id,
          lockedSlots: 0,
          totalSlots: 9,
          mistakes: 0,
          player: { x: 0, y: 0 }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds * 60));
          const stepDt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.renderer.step(stepDt);
          }
          this.renderer.render();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
          this.lastFrameTs = performance.now();
        },
        selectLevel: (idx) => {
          this.loadLevel(idx, true);
        },
        placeCard: (cardId, slotId) => this.attemptPlacement(cardId, slotId),
        getCards: () => [...this.trayCards]
      };
      window.game = handle;
    }
  };
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    new ThesisTowerGame();
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY2FudmFzL2JsdWVwcmludFJlbmRlcmVyLnRzIiwgIi4uL3NyYy9kYXRhL2JsdWVwcmludHMudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgVFJBQ0tTID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2RyYWZ0aW5nLm1wMycsXG4gIHN3b29zaDogJ2Fzc2V0cy9hdWRpby9zZnhfc3dvb3NoLndhdicsXG4gIHNuYXA6ICdhc3NldHMvYXVkaW8vc2Z4X3NuYXAud2F2JyxcbiAgYnV6emVyOiAnYXNzZXRzL2F1ZGlvL3NmeF9idXp6ZXIud2F2JyxcbiAgY2FibGU6ICdhc3NldHMvYXVkaW8vc2Z4X2NhYmxlLndhdicsXG4gIGNvbXBsZXRlOiAnYXNzZXRzL2F1ZGlvL3NmeF9jb21wbGV0ZS53YXYnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2Jyxcbn0gYXMgY29uc3Q7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGluZ1Byb21pc2U6IFByb21pc2U8dm9pZD4gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB0cmFja3NSZWFkeSA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICd0aGVzaXNfdG93ZXJfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHVubG9ja0FuZFN0YXJ0QmdtKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgICAgaWYgKCF0aGlzLmxvYWRpbmdQcm9taXNlKSB7XG4gICAgICAgIHRoaXMubG9hZGluZ1Byb21pc2UgPSB0aGlzLmF1ZGlvXG4gICAgICAgICAgLmxvYWQoVFJBQ0tTKVxuICAgICAgICAgIC50aGVuKCgpID0+IHtcbiAgICAgICAgICAgIHRoaXMudHJhY2tzUmVhZHkgPSB0cnVlO1xuICAgICAgICAgIH0pXG4gICAgICAgICAgLmNhdGNoKCgpID0+IHtcbiAgICAgICAgICAgIC8vIEtlZXAgdHJhY2tzUmVhZHkgZmFsc2UgaWYgbG9hZGluZyBmYWlsc1xuICAgICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgYXdhaXQgdGhpcy5sb2FkaW5nUHJvbWlzZTtcbiAgICAgIGlmICh0aGlzLnRyYWNrc1JlYWR5ICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgYXVkaW8gZXJyb3JzIGluIHJlc3RyaWN0ZWQgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiB0aGlzLnRyYWNrc1JlYWR5ICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDMwMCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgcGxheUNsaWNrKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50cmFja3NSZWFkeSkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC40NSwgaml0dGVyOiAwLjA2IH0pO1xuICB9XG5cbiAgcGxheVN3b29zaCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudHJhY2tzUmVhZHkpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3N3b29zaCcsIHsgdm9sdW1lOiAwLjY1LCBqaXR0ZXI6IDAuMDggfSk7XG4gIH1cblxuICBwbGF5U25hcCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudHJhY2tzUmVhZHkpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3NuYXAnLCB7IHZvbHVtZTogMC43OCwgaml0dGVyOiAwLjA1IH0pO1xuICB9XG5cbiAgcGxheUJ1enplcigpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudHJhY2tzUmVhZHkpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2J1enplcicsIHsgdm9sdW1lOiAwLjY1LCBqaXR0ZXI6IDAuMDMgfSk7XG4gIH1cblxuICBwbGF5Q2FibGUoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRyYWNrc1JlYWR5KSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjYWJsZScsIHsgdm9sdW1lOiAwLjcyLCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICBwbGF5Q29tcGxldGUoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRyYWNrc1JlYWR5KSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjb21wbGV0ZScsIHsgdm9sdW1lOiAwLjgyIH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBQcm9uZ0lkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgUmVjdEJveCB7XG4gIGxlZnQ6IG51bWJlcjtcbiAgdG9wOiBudW1iZXI7XG4gIHJpZ2h0OiBudW1iZXI7XG4gIGJvdHRvbTogbnVtYmVyO1xuICB3aWR0aDogbnVtYmVyO1xuICBoZWlnaHQ6IG51bWJlcjtcbiAgY3k6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIHNoYXBlOiAnc3BhcmsnIHwgJ3JpbmcnIHwgJ3BsdXMnO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFRvd2VyVmlzdWFsU3RhdGUge1xuICB0aGVzaXNMb2NrZWQ6IGJvb2xlYW47XG4gIGxpbmtlZFByb25nczogUmVjb3JkPFByb25nSWQsIGJvb2xlYW4+O1xuICBsb2NrZWRGbG9vcnM6IFJlY29yZDwxIHwgMiB8IDMgfCA0IHwgNSwgYm9vbGVhbj47XG4gIGlzQ29tcGxldGU6IGJvb2xlYW47XG59XG5cbmNvbnN0IFBST05HX0NPTE9SUzogUmVjb3JkPFByb25nSWQsIHN0cmluZz4gPSB7XG4gIDE6ICcjZjU5ZTBiJyxcbiAgMjogJyMxMGI5ODEnLFxuICAzOiAnI2E4NTVmNycsXG59O1xuXG5leHBvcnQgY2xhc3MgQmx1ZXByaW50Q2FudmFzUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuICBwcml2YXRlIGNvbXBsZXRpb25HbG93ID0gMDtcbiAgcHJpdmF0ZSBzY2FuV2F2ZVByb2dyZXNzID0gMDtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcblxuICBwcml2YXRlIHRvd2VyUmVjdDogUmVjdEJveCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGZsb29yUmVjdHM6IFBhcnRpYWw8UmVjb3JkPDEgfCAyIHwgMyB8IDQgfCA1LCBSZWN0Qm94Pj4gPSB7fTtcblxuICBwcml2YXRlIHN0YXRlOiBUb3dlclZpc3VhbFN0YXRlID0ge1xuICAgIHRoZXNpc0xvY2tlZDogZmFsc2UsXG4gICAgbGlua2VkUHJvbmdzOiB7IDE6IGZhbHNlLCAyOiBmYWxzZSwgMzogZmFsc2UgfSxcbiAgICBsb2NrZWRGbG9vcnM6IHsgMTogZmFsc2UsIDI6IGZhbHNlLCAzOiBmYWxzZSwgNDogZmFsc2UsIDU6IGZhbHNlIH0sXG4gICAgaXNDb21wbGV0ZTogZmFsc2UsXG4gIH07XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGNvbnRleHQgPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWNvbnRleHQpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGFjcXVpcmUgMkQgY29udGV4dCBmb3IgYmx1ZXByaW50IGNhbnZhcycpO1xuICAgIH1cbiAgICB0aGlzLmN0eCA9IGNvbnRleHQ7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICB0aGlzLmhlaWdodCA9IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IodGhpcy53aWR0aCAqIHRoaXMuZHByKSk7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIHRoaXMuZHByKSk7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKHRoaXMuZHByLCAwLCAwLCB0aGlzLmRwciwgMCwgMCk7XG4gIH1cblxuICBzeW5jTGF5b3V0KHRvd2VyRWw6IEhUTUxFbGVtZW50IHwgbnVsbCk6IHZvaWQge1xuICAgIGlmICghdG93ZXJFbCkgcmV0dXJuO1xuICAgIGNvbnN0IHRyID0gdG93ZXJFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBpZiAodHIud2lkdGggPD0gMCB8fCB0ci5oZWlnaHQgPD0gMCkgcmV0dXJuO1xuXG4gICAgdGhpcy50b3dlclJlY3QgPSB7XG4gICAgICBsZWZ0OiB0ci5sZWZ0LFxuICAgICAgdG9wOiB0ci50b3AsXG4gICAgICByaWdodDogdHIucmlnaHQsXG4gICAgICBib3R0b206IHRyLmJvdHRvbSxcbiAgICAgIHdpZHRoOiB0ci53aWR0aCxcbiAgICAgIGhlaWdodDogdHIuaGVpZ2h0LFxuICAgICAgY3k6IHRyLnRvcCArIHRyLmhlaWdodCAqIDAuNSxcbiAgICB9O1xuXG4gICAgY29uc3QgZmxvb3JzID0gdG93ZXJFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLmZsb29yLXJvd1tkYXRhLWZsb29yXScpO1xuICAgIGNvbnN0IG5leHQ6IFBhcnRpYWw8UmVjb3JkPDEgfCAyIHwgMyB8IDQgfCA1LCBSZWN0Qm94Pj4gPSB7fTtcbiAgICBmbG9vcnMuZm9yRWFjaCgoZWwpID0+IHtcbiAgICAgIGNvbnN0IGYgPSBOdW1iZXIoZWwuZGF0YXNldC5mbG9vcikgYXMgMSB8IDIgfCAzIHwgNCB8IDU7XG4gICAgICBjb25zdCByID0gZWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBuZXh0W2ZdID0ge1xuICAgICAgICBsZWZ0OiByLmxlZnQsXG4gICAgICAgIHRvcDogci50b3AsXG4gICAgICAgIHJpZ2h0OiByLnJpZ2h0LFxuICAgICAgICBib3R0b206IHIuYm90dG9tLFxuICAgICAgICB3aWR0aDogci53aWR0aCxcbiAgICAgICAgaGVpZ2h0OiByLmhlaWdodCxcbiAgICAgICAgY3k6IHIudG9wICsgci5oZWlnaHQgKiAwLjUsXG4gICAgICB9O1xuICAgIH0pO1xuICAgIHRoaXMuZmxvb3JSZWN0cyA9IG5leHQ7XG4gIH1cblxuICBzZXRTdGF0ZShuZXh0OiBUb3dlclZpc3VhbFN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QganVzdENvbXBsZXRlZCA9ICF0aGlzLnN0YXRlLmlzQ29tcGxldGUgJiYgbmV4dC5pc0NvbXBsZXRlO1xuICAgIHRoaXMuc3RhdGUgPSB7XG4gICAgICB0aGVzaXNMb2NrZWQ6IG5leHQudGhlc2lzTG9ja2VkLFxuICAgICAgbGlua2VkUHJvbmdzOiB7IC4uLm5leHQubGlua2VkUHJvbmdzIH0sXG4gICAgICBsb2NrZWRGbG9vcnM6IHsgLi4ubmV4dC5sb2NrZWRGbG9vcnMgfSxcbiAgICAgIGlzQ29tcGxldGU6IG5leHQuaXNDb21wbGV0ZSxcbiAgICB9O1xuICAgIGlmIChqdXN0Q29tcGxldGVkKSB7XG4gICAgICB0aGlzLnNjYW5XYXZlUHJvZ3Jlc3MgPSAwLjAwMTtcbiAgICAgIHRoaXMuZW1pdENvbXBsZXRpb25CdXJzdCgpO1xuICAgIH1cbiAgICBpZiAoIW5leHQuaXNDb21wbGV0ZSkge1xuICAgICAgdGhpcy5jb21wbGV0aW9uR2xvdyA9IDA7XG4gICAgICB0aGlzLnNjYW5XYXZlUHJvZ3Jlc3MgPSAwO1xuICAgIH1cbiAgfVxuXG4gIGVtaXRTbmFwU3BhcmtzKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvciA9ICcjMzhiZGY4Jyk6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTY7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDE2ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4zO1xuICAgICAgY29uc3Qgc3BlZWQgPSA1NSArIE1hdGgucmFuZG9tKCkgKiAxMjA7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNDIgKyBNYXRoLnJhbmRvbSgpICogMC4yNSxcbiAgICAgICAgc2l6ZTogMi4yICsgTWF0aC5yYW5kb20oKSAqIDIuNCxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHNoYXBlOiBpICUgMyA9PT0gMCA/ICdwbHVzJyA6ICdzcGFyaycsXG4gICAgICB9KTtcbiAgICB9XG4gICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHZ4OiAwLFxuICAgICAgdnk6IDAsXG4gICAgICBsaWZlOiAwLFxuICAgICAgbWF4TGlmZTogMC4zNixcbiAgICAgIHNpemU6IDEwLFxuICAgICAgY29sb3IsXG4gICAgICBzaGFwZTogJ3JpbmcnLFxuICAgIH0pO1xuICB9XG5cbiAgZW1pdFJlamVjdFNwYXJrcyh4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDE0ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC40O1xuICAgICAgY29uc3Qgc3BlZWQgPSA3MCArIE1hdGgucmFuZG9tKCkgKiAxMTA7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuMzUgKyBNYXRoLnJhbmRvbSgpICogMC4yLFxuICAgICAgICBzaXplOiAyLjUgKyBNYXRoLnJhbmRvbSgpICogMixcbiAgICAgICAgY29sb3I6IGkgJSAyID09PSAwID8gJyNmNDNmNWUnIDogJyNmYjkyM2MnLFxuICAgICAgICBzaGFwZTogJ3NwYXJrJyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIGVtaXRDb21wbGV0aW9uQnVyc3QoKTogdm9pZCB7XG4gICAgY29uc3QgdHIgPSB0aGlzLnRvd2VyUmVjdDtcbiAgICBjb25zdCBjeCA9IHRyID8gKHRyLmxlZnQgKyB0ci5yaWdodCkgKiAwLjUgOiB0aGlzLndpZHRoICogMC4zNTtcbiAgICBjb25zdCB0b3BZID0gdHIgPyB0ci50b3AgLSAxMiA6IHRoaXMuaGVpZ2h0ICogMC4xODtcbiAgICBjb25zdCBjb2xvcnMgPSBbJyMzOGJkZjgnLCAnI2ZiYmYyNCcsICcjMTBiOTgxJywgJyNhODU1ZjcnLCAnI2ZmZmZmZiddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDg7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBzcGVlZCA9IDYwICsgTWF0aC5yYW5kb20oKSAqIDIyMDtcbiAgICAgIGNvbnN0IHkgPSB0ciA/IHRyLnRvcCArIE1hdGgucmFuZG9tKCkgKiB0ci5oZWlnaHQgOiB0b3BZICsgTWF0aC5yYW5kb20oKSAqIDI2MDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBjeCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqICh0ciA/IHRyLndpZHRoICogMC44IDogMjQwKSxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgLSA0MCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC44ICsgTWF0aC5yYW5kb20oKSAqIDAuNyxcbiAgICAgICAgc2l6ZTogMi41ICsgTWF0aC5yYW5kb20oKSAqIDMuNSxcbiAgICAgICAgY29sb3I6IGNvbG9yc1tpICUgY29sb3JzLmxlbmd0aF0sXG4gICAgICAgIHNoYXBlOiBpICUgNCA9PT0gMCA/ICdwbHVzJyA6ICdzcGFyaycsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBNYXRoLm1pbihNYXRoLm1heChkdCwgMCksIDAuMSk7XG4gICAgdGhpcy50aW1lICs9IGNsYW1wZWREdDtcblxuICAgIGlmICh0aGlzLnN0YXRlLmlzQ29tcGxldGUpIHtcbiAgICAgIHRoaXMuY29tcGxldGlvbkdsb3cgPSBNYXRoLm1pbigxLCB0aGlzLmNvbXBsZXRpb25HbG93ICsgY2xhbXBlZER0ICogMS40KTtcbiAgICAgIGlmICh0aGlzLnNjYW5XYXZlUHJvZ3Jlc3MgPiAwICYmIHRoaXMuc2NhbldhdmVQcm9ncmVzcyA8IDEuMjUpIHtcbiAgICAgICAgdGhpcy5zY2FuV2F2ZVByb2dyZXNzICs9IGNsYW1wZWREdCAqIDAuOTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC54ICs9IHAudnggKiBjbGFtcGVkRHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGNsYW1wZWREdDtcbiAgICAgIHAudnggKj0gMC45NDtcbiAgICAgIHAudnkgKj0gMC45NDtcbiAgICB9XG4gIH1cblxuICByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgdyA9IHRoaXMud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuaGVpZ2h0O1xuXG4gICAgLy8gMS4gRGVlcCBibHVlcHJpbnQgbmF2eS9zbGF0ZSBncmFkaWVudCBiYWNrZHJvcFxuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQodyAqIDAuMzYsIGggKiAwLjQ1LCA0MCwgdyAqIDAuNDUsIGggKiAwLjUsIE1hdGgubWF4KHcsIGgpICogMC45KTtcbiAgICBpZiAodGhpcy5jb21wbGV0aW9uR2xvdyA+IDAuMDEpIHtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMGQyZTU3Jyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjU1LCAnIzA4MWQzYScpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwNDBlMWYnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJyMwYjIyNDInKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNiwgJyMwNzE3MmUnKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMDQwZDFjJyk7XG4gICAgfVxuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIDIuIFN1YnRsZSBhcmNoaXRlY3R1cmFsIGRyYWZ0aW5nIGdyaWRcbiAgICB0aGlzLmRyYXdEcmFmdGluZ0dyaWQoY3R4LCB3LCBoKTtcblxuICAgIC8vIDMuIFNreXNjcmFwZXIgZWxldmF0aW9uIHN0cnVjdHVyYWwgZnJhbWVcbiAgICBpZiAodGhpcy50b3dlclJlY3QpIHtcbiAgICAgIHRoaXMuZHJhd1Rvd2VyRWxldmF0aW9uKGN0eCwgdGhpcy50b3dlclJlY3QpO1xuICAgICAgdGhpcy5kcmF3R3VpZGVDYWJsZXMoY3R4LCB0aGlzLnRvd2VyUmVjdCk7XG4gICAgfVxuXG4gICAgLy8gNC4gUGFydGljbGVzXG4gICAgdGhpcy5kcmF3UGFydGljbGVzKGN0eCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEcmFmdGluZ0dyaWQoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgbWlub3IgPSAyNDtcbiAgICBjb25zdCBtYWpvciA9IDEyMDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gTWlub3IgbGluZXNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSg1NiwgMTg5LCAyNDgsICR7MC4wNiArIHRoaXMuY29tcGxldGlvbkdsb3cgKiAwLjA0fSlgO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8PSB3OyB4ICs9IG1pbm9yKSB7XG4gICAgICBjdHgubW92ZVRvKHggKyAwLjUsIDApO1xuICAgICAgY3R4LmxpbmVUbyh4ICsgMC41LCBoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPD0gaDsgeSArPSBtaW5vcikge1xuICAgICAgY3R4Lm1vdmVUbygwLCB5ICsgMC41KTtcbiAgICAgIGN0eC5saW5lVG8odywgeSArIDAuNSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIE1ham9yIGxpbmVzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMTI1LCAyMTEsIDI1MiwgJHswLjEzICsgdGhpcy5jb21wbGV0aW9uR2xvdyAqIDAuMDh9KWA7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IHggPSAwOyB4IDw9IHc7IHggKz0gbWFqb3IpIHtcbiAgICAgIGN0eC5tb3ZlVG8oeCArIDAuNSwgMCk7XG4gICAgICBjdHgubGluZVRvKHggKyAwLjUsIGgpO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8PSBoOyB5ICs9IG1ham9yKSB7XG4gICAgICBjdHgubW92ZVRvKDAsIHkgKyAwLjUpO1xuICAgICAgY3R4LmxpbmVUbyh3LCB5ICsgMC41KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3VidGxlIHJlZ2lzdHJhdGlvbiBjcm9zc2hhaXJzIGF0IG1ham9yIGludGVyc2VjdGlvbnNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxMjUsIDIxMSwgMjUyLCAwLjIyKSc7XG4gICAgZm9yIChsZXQgeCA9IG1ham9yOyB4IDwgdzsgeCArPSBtYWpvciAqIDIpIHtcbiAgICAgIGZvciAobGV0IHkgPSBtYWpvcjsgeSA8IGg7IHkgKz0gbWFqb3IgKiAyKSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyh4IC0gNCwgeSArIDAuNSk7XG4gICAgICAgIGN0eC5saW5lVG8oeCArIDUsIHkgKyAwLjUpO1xuICAgICAgICBjdHgubW92ZVRvKHggKyAwLjUsIHkgLSA0KTtcbiAgICAgICAgY3R4LmxpbmVUbyh4ICsgMC41LCB5ICsgNSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBPdXRlciBibHVlcHJpbnQgYm9yZGVyIGxpbmVzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoNTYsIDE4OSwgMjQ4LCAkezAuMjIgKyB0aGlzLmNvbXBsZXRpb25HbG93ICogMC4yNX0pYDtcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguc3Ryb2tlUmVjdCg2LjUsIDYuNSwgdyAtIDEzLCBoIC0gMTMpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUb3dlckVsZXZhdGlvbihjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdHI6IFJlY3RCb3gpOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IGdsb3cgPSB0aGlzLmNvbXBsZXRpb25HbG93O1xuICAgIGNvbnN0IHBhZFggPSAxMDtcbiAgICBjb25zdCBsZWZ0WCA9IHRyLmxlZnQgLSBwYWRYO1xuICAgIGNvbnN0IHJpZ2h0WCA9IHRyLnJpZ2h0ICsgcGFkWDtcbiAgICBjb25zdCB0b3BZID0gdHIudG9wIC0gMTA7XG4gICAgY29uc3QgYm90dG9tWSA9IHRyLmJvdHRvbSArIDg7XG5cbiAgICAvLyBDb21wbGV0aW9uIGFtYmllbnQgYmx1ZXByaW50IGF1cmEgYmVoaW5kIHRvd2VyXG4gICAgaWYgKGdsb3cgPiAwLjAxKSB7XG4gICAgICBjb25zdCBhdXJhID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgICAobGVmdFggKyByaWdodFgpICogMC41LFxuICAgICAgICAodG9wWSArIGJvdHRvbVkpICogMC41LFxuICAgICAgICAyMCxcbiAgICAgICAgKGxlZnRYICsgcmlnaHRYKSAqIDAuNSxcbiAgICAgICAgKHRvcFkgKyBib3R0b21ZKSAqIDAuNSxcbiAgICAgICAgTWF0aC5tYXgodHIud2lkdGgsIHRyLmhlaWdodCkgKiAwLjcyLFxuICAgICAgKTtcbiAgICAgIGF1cmEuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDM0LCAyMTEsIDIzOCwgJHswLjIyICogZ2xvd30pYCk7XG4gICAgICBhdXJhLmFkZENvbG9yU3RvcCgwLjYsIGByZ2JhKDI1MSwgMTkxLCAzNiwgJHswLjA5ICogZ2xvd30pYCk7XG4gICAgICBhdXJhLmFkZENvbG9yU3RvcCgxLCAncmdiYSg2LCAxOCwgMzYsIDApJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYXVyYTtcbiAgICAgIGN0eC5maWxsUmVjdChsZWZ0WCAtIDcwLCB0b3BZIC0gNjAsIHJpZ2h0WCAtIGxlZnRYICsgMTQwLCBib3R0b21ZIC0gdG9wWSArIDExMCk7XG4gICAgfVxuXG4gICAgLy8gT3V0ZXIgc3RlZWwgZWxldmF0aW9uIGNvbHVtbnNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBnbG93ID4gMC4xXG4gICAgICA/IGByZ2JhKDEyNSwgMjExLCAyNTIsICR7MC41NSArIGdsb3cgKiAwLjR9KWBcbiAgICAgIDogJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjQyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGdsb3cgPiAwLjEgPyAyLjIgOiAxLjU7XG5cbiAgICAvLyBMZWZ0IGFuZCByaWdodCBzdHJ1Y3R1cmFsIGNvbHVtbiBzaGFmdHNcbiAgICBjdHguc3Ryb2tlUmVjdChsZWZ0WCAtIDUsIHRvcFksIDUsIGJvdHRvbVkgLSB0b3BZKTtcbiAgICBjdHguc3Ryb2tlUmVjdChyaWdodFgsIHRvcFksIDUsIGJvdHRvbVkgLSB0b3BZKTtcblxuICAgIC8vIFJvb2YgY29ybmljZSAmIGFyY2hpdGVjdHVyYWwgc3BpcmUgYWJvdmUgRmxvb3IgNVxuICAgIGNvbnN0IG1pZFggPSAobGVmdFggKyByaWdodFgpICogMC41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGxlZnRYIC0gMTAsIHRvcFkpO1xuICAgIGN0eC5saW5lVG8ocmlnaHRYICsgMTAsIHRvcFkpO1xuICAgIGN0eC5tb3ZlVG8obGVmdFggKyB0ci53aWR0aCAqIDAuMTgsIHRvcFkpO1xuICAgIGN0eC5saW5lVG8obGVmdFggKyB0ci53aWR0aCAqIDAuMjQsIHRvcFkgLSAxMik7XG4gICAgY3R4LmxpbmVUbyhyaWdodFggLSB0ci53aWR0aCAqIDAuMjQsIHRvcFkgLSAxMik7XG4gICAgY3R4LmxpbmVUbyhyaWdodFggLSB0ci53aWR0aCAqIDAuMTgsIHRvcFkpO1xuICAgIC8vIFNwaXJlXG4gICAgY3R4Lm1vdmVUbyhtaWRYLCB0b3BZIC0gMTIpO1xuICAgIGN0eC5saW5lVG8obWlkWCwgTWF0aC5tYXgoNTQsIHRvcFkgLSAzNCkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFNwaXJlIGJlYWNvblxuICAgIGNvbnN0IGJlYWNvblkgPSBNYXRoLm1heCg1NCwgdG9wWSAtIDM0KTtcbiAgICBjb25zdCBwdWxzZSA9IDAuNTUgKyAwLjQ1ICogTWF0aC5zaW4odGhpcy50aW1lICogKGdsb3cgPiAwLjEgPyA1LjUgOiAyLjUpKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ2xvdyA+IDAuMVxuICAgICAgPyBgcmdiYSgyNTEsIDE5MSwgMzYsICR7MC42NSArIDAuMzUgKiBwdWxzZX0pYFxuICAgICAgOiBgcmdiYSg1NiwgMTg5LCAyNDgsICR7MC40NSArIDAuNCAqIHB1bHNlfSlgO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKG1pZFgsIGJlYWNvblksIGdsb3cgPiAwLjEgPyA0LjUgOiAzLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIENvbmNyZXRlIGZvdW5kYXRpb24gZm9vdGluZyAmIGJsdWVwcmludCBkaWFnb25hbCBncm91bmQgaGF0Y2hpbmcgdW5kZXIgRmxvb3IgMVxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGxlZnRYIC0gMjQsIGJvdHRvbVkpO1xuICAgIGN0eC5saW5lVG8ocmlnaHRYICsgMjQsIGJvdHRvbVkpO1xuICAgIGN0eC5tb3ZlVG8obGVmdFggLSAxNCwgYm90dG9tWSArIDUpO1xuICAgIGN0eC5saW5lVG8ocmlnaHRYICsgMTQsIGJvdHRvbVkgKyA1KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMjQpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBmb3IgKGxldCB4ID0gbGVmdFggLSAyMDsgeCA8PSByaWdodFggKyAxNjsgeCArPSAxNCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4LCBib3R0b21ZICsgNSk7XG4gICAgICBjdHgubGluZVRvKHggLSA3LCBib3R0b21ZICsgMTMpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIEVsZXZhdGlvbiBtYXJrZXJzIGFsb25nIGxlZnQgcnVsZXJcbiAgICBjdHguZm9udCA9ICc3MDAgMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY29uc3QgZWxldmF0aW9uczogQXJyYXk8WzEgfCAyIHwgMyB8IDQgfCA1LCBzdHJpbmddPiA9IFtcbiAgICAgIFsxLCAnKzAwJ10sXG4gICAgICBbMiwgJysxMiddLFxuICAgICAgWzMsICcrMjQnXSxcbiAgICAgIFs0LCAnKzM2J10sXG4gICAgICBbNSwgJys0OCddLFxuICAgIF07XG4gICAgZm9yIChjb25zdCBbZiwgbGFiZWxdIG9mIGVsZXZhdGlvbnMpIHtcbiAgICAgIGNvbnN0IGZyID0gdGhpcy5mbG9vclJlY3RzW2ZdO1xuICAgICAgaWYgKCFmcikgY29udGludWU7XG4gICAgICBjb25zdCBsb2NrZWQgPSB0aGlzLnN0YXRlLmxvY2tlZEZsb29yc1tmXTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBsb2NrZWQgPyAnIzY3ZThmOScgOiAncmdiYSgxNDcsIDE5NywgMjUzLCAwLjUyKSc7XG4gICAgICBjb25zdCB0aWNrWCA9IE1hdGgubWF4KDM0LCBsZWZ0WCAtIDQ2KTtcbiAgICAgIGN0eC5maWxsVGV4dChsYWJlbCwgdGlja1gsIGZyLmN5KTtcbiAgICB9XG5cbiAgICAvLyBDb21wbGV0aW9uIHVwd2FyZCBzY2FubGluZSB3YXZlXG4gICAgaWYgKHRoaXMuc2NhbldhdmVQcm9ncmVzcyA+IDAgJiYgdGhpcy5zY2FuV2F2ZVByb2dyZXNzIDwgMS4yKSB7XG4gICAgICBjb25zdCB3YXZlWSA9IGJvdHRvbVkgLSAoYm90dG9tWSAtIHRvcFkpICogTWF0aC5taW4oMSwgdGhpcy5zY2FuV2F2ZVByb2dyZXNzKTtcbiAgICAgIGNvbnN0IHNjYW5HcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIHdhdmVZIC0gMjYsIDAsIHdhdmVZICsgMjYpO1xuICAgICAgc2NhbkdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDM0LCAyMTEsIDIzOCwgMCknKTtcbiAgICAgIHNjYW5HcmFkLmFkZENvbG9yU3RvcCgwLjUsICdyZ2JhKDEwMywgMjMyLCAyNDksIDAuNTUpJyk7XG4gICAgICBzY2FuR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjUxLCAxOTEsIDM2LCAwKScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHNjYW5HcmFkO1xuICAgICAgY3R4LmZpbGxSZWN0KGxlZnRYIC0gOCwgd2F2ZVkgLSAyNiwgcmlnaHRYIC0gbGVmdFggKyAxNiwgNTIpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdHdWlkZUNhYmxlcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdHI6IFJlY3RCb3gpOiB2b2lkIHtcbiAgICBjb25zdCBmMSA9IHRoaXMuZmxvb3JSZWN0c1sxXTtcbiAgICBpZiAoIWYxKSByZXR1cm47XG5cbiAgICBjb25zdCB0YXJnZXRzOiBBcnJheTx7IHByb25nOiBQcm9uZ0lkOyBmbG9vcjogMiB8IDMgfCA0OyBjaGFubmVsT2Zmc2V0OiBudW1iZXI7IHN0YXJ0WU9mZnNldDogbnVtYmVyIH0+ID0gW1xuICAgICAgeyBwcm9uZzogMSwgZmxvb3I6IDIsIGNoYW5uZWxPZmZzZXQ6IDE4LCBzdGFydFlPZmZzZXQ6IC0xMCB9LFxuICAgICAgeyBwcm9uZzogMiwgZmxvb3I6IDMsIGNoYW5uZWxPZmZzZXQ6IDMwLCBzdGFydFlPZmZzZXQ6IDAgfSxcbiAgICAgIHsgcHJvbmc6IDMsIGZsb29yOiA0LCBjaGFubmVsT2Zmc2V0OiA0Miwgc3RhcnRZT2Zmc2V0OiAxMCB9LFxuICAgIF07XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3QgdCBvZiB0YXJnZXRzKSB7XG4gICAgICBjb25zdCB0YXJnZXRGbG9vciA9IHRoaXMuZmxvb3JSZWN0c1t0LmZsb29yXTtcbiAgICAgIGlmICghdGFyZ2V0Rmxvb3IpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBjb2xvciA9IFBST05HX0NPTE9SU1t0LnByb25nXTtcbiAgICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuc3RhdGUubGlua2VkUHJvbmdzW3QucHJvbmddO1xuICAgICAgY29uc3Qgc3RhcnRYID0gdHIubGVmdCAtIDI7XG4gICAgICBjb25zdCBzdGFydFkgPSBmMS5jeSArIHQuc3RhcnRZT2Zmc2V0O1xuICAgICAgY29uc3QgcmFpbFggPSBNYXRoLm1heCgxMiwgdHIubGVmdCAtIHQuY2hhbm5lbE9mZnNldCk7XG4gICAgICBjb25zdCBlbmRYID0gdHIubGVmdCAtIDI7XG4gICAgICBjb25zdCBlbmRZID0gdGFyZ2V0Rmxvb3IuY3k7XG5cbiAgICAgIC8vIERyYXcgb3J0aG9nb25hbCBibHVlcHJpbnQgY29uZHVpdCBwYXRoIHdpdGggcm91bmRlZCBjb3JuZXJzXG4gICAgICBjb25zdCBkcmF3UGF0aCA9ICgpID0+IHtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHN0YXJ0WCwgc3RhcnRZKTtcbiAgICAgICAgY3R4LmxpbmVUbyhyYWlsWCArIDYsIHN0YXJ0WSk7XG4gICAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHJhaWxYLCBzdGFydFksIHJhaWxYLCBzdGFydFkgLSA2KTtcbiAgICAgICAgY3R4LmxpbmVUbyhyYWlsWCwgZW5kWSArIDYpO1xuICAgICAgICBjdHgucXVhZHJhdGljQ3VydmVUbyhyYWlsWCwgZW5kWSwgcmFpbFggKyA2LCBlbmRZKTtcbiAgICAgICAgY3R4LmxpbmVUbyhlbmRYLCBlbmRZKTtcbiAgICAgIH07XG5cbiAgICAgIGlmIChhY3RpdmUpIHtcbiAgICAgICAgLy8gT3V0ZXIgZ2xvd1xuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICAgICAgY3R4LnNoYWRvd0NvbG9yID0gY29sb3I7XG4gICAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTIgKyB0aGlzLmNvbXBsZXRpb25HbG93ICogODtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDMuMjtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICAgICAgZHJhd1BhdGgoKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAgIC8vIEJyaWdodCBpbm5lciBjb3JlXG4gICAgICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmZmZmYnO1xuICAgICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjU1O1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS4xO1xuICAgICAgICBkcmF3UGF0aCgpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAgICAgLy8gVHJhdmVsaW5nIGVuZXJneSBwdWxzZSBhbG9uZyB0aGUgdmVydGljYWwgcmFpbFxuICAgICAgICBjb25zdCBjeWNsZSA9ICh0aGlzLnRpbWUgKiAwLjc1ICsgdC5wcm9uZyAqIDAuMzEpICUgMTtcbiAgICAgICAgY29uc3QgcHVsc2VZID0gc3RhcnRZICsgKGVuZFkgLSBzdGFydFkpICogY3ljbGU7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICAgIGN0eC5zaGFkb3dDb2xvciA9IGNvbG9yO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDEyO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocmFpbFgsIHB1bHNlWSwgMy4zLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBVbmxpbmtlZCBkYXNoZWQgYmx1ZXByaW50IGd1aWRlIHRyYWNlXG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgICAgICBjdHguZ2xvYmFsQWxwaGEgPSB0aGlzLnN0YXRlLnRoZXNpc0xvY2tlZCA/IDAuNDIgOiAwLjIyO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzQsIDVdKTtcbiAgICAgICAgZHJhd1BhdGgoKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuICAgICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgICAgfVxuXG4gICAgICAvLyBPcmlnaW4gbm9kZSBvbiBGbG9vciAxXG4gICAgICBjdHguZmlsbFN0eWxlID0gYWN0aXZlIHx8IHRoaXMuc3RhdGUudGhlc2lzTG9ja2VkID8gY29sb3IgOiAncmdiYSgxNDcsIDE5NywgMjUzLCAwLjM1KSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHN0YXJ0WCAtIDIsIHN0YXJ0WSwgYWN0aXZlID8gNCA6IDMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQYXJ0aWNsZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgY29uc3QgcHJvZ3Jlc3MgPSBwLmxpZmUgLyBwLm1heExpZmU7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBwcm9ncmVzcyk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHAuY29sb3I7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcC5jb2xvcjtcblxuICAgICAgaWYgKHAuc2hhcGUgPT09ICdyaW5nJykge1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHAueCwgcC55LCBwLnNpemUgKyBwcm9ncmVzcyAqIDM0LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH0gZWxzZSBpZiAocC5zaGFwZSA9PT0gJ3BsdXMnKSB7XG4gICAgICAgIGNvbnN0IHMgPSBwLnNpemUgKiAoMSAtIHByb2dyZXNzICogMC40KTtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuODtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHAueCAtIHMsIHAueSk7XG4gICAgICAgIGN0eC5saW5lVG8ocC54ICsgcywgcC55KTtcbiAgICAgICAgY3R4Lm1vdmVUbyhwLngsIHAueSAtIHMpO1xuICAgICAgICBjdHgubGluZVRvKHAueCwgcC55ICsgcyk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhwLngsIHAueSwgcC5zaXplICogKDEgLSBwcm9ncmVzcyAqIDAuNSksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgRmxvb3JTcGVjLCBPdXRsaW5lQ2FyZCwgU2xvdFJvbGUsIFRvd2VyQmx1ZXByaW50IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5mdW5jdGlvbiBtYWtlU3RhbmRhcmRGbG9vcnMoKTogRmxvb3JTcGVjW10ge1xuICByZXR1cm4gW1xuICAgIHtcbiAgICAgIGZsb29yOiA1LFxuICAgICAgZWxldmF0aW9uOiAnRUwgKzQ4JyxcbiAgICAgIHRpdGxlOiAnRmxvb3IgNSBcdTAwQjcgUm9vZiAvIENvbmNsdXNpb24nLFxuICAgICAgYmFkZ2VUZXh0OiAnU1lOVEhFU0lTJyxcbiAgICAgIGJhZGdlQ2xhc3M6ICdyb29mJyxcbiAgICAgIHNsb3RzOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2NvbmNsdXNpb24nLFxuICAgICAgICAgIGZsb29yOiA1LFxuICAgICAgICAgIGxhYmVsOiAnQ09OQ0xVU0lPTiBTTE9UJyxcbiAgICAgICAgICBwbGFjZWhvbGRlcjogJ0Ryb3AgdGhlIHN5bnRoZXNpcyBjb25jbHVzaW9uIChhdm9pZCBjb3B5LXBhc3RlISknLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICAgIHtcbiAgICAgIGZsb29yOiA0LFxuICAgICAgZWxldmF0aW9uOiAnRUwgKzM2JyxcbiAgICAgIHRpdGxlOiAnRmxvb3IgNCBcdTAwQjcgQm9keSBQYXJhZ3JhcGggMycsXG4gICAgICBiYWRnZVRleHQ6ICdQUk9ORyAzJyxcbiAgICAgIGJhZGdlQ2xhc3M6ICdwMycsXG4gICAgICBwcm9uZzogMyxcbiAgICAgIHNsb3RzOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3RvcGljXzMnLFxuICAgICAgICAgIGZsb29yOiA0LFxuICAgICAgICAgIGxhYmVsOiAnVE9QSUMgU0VOVEVOQ0UgXHUwMEI3IFAzJyxcbiAgICAgICAgICBwbGFjZWhvbGRlcjogJ01hcHMgdG8gVGhlc2lzIFByb25nIDMgKFZpb2xldCknLFxuICAgICAgICAgIHByb25nOiAzLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdldmlkZW5jZV8zJyxcbiAgICAgICAgICBmbG9vcjogNCxcbiAgICAgICAgICBsYWJlbDogJ0VWSURFTkNFIFx1MDBCNyBQMycsXG4gICAgICAgICAgcGxhY2Vob2xkZXI6ICdGYWN0IG9yIHN0dWR5IHN1cHBvcnRpbmcgQm9keSAzJyxcbiAgICAgICAgICBwcm9uZzogMyxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgICB7XG4gICAgICBmbG9vcjogMyxcbiAgICAgIGVsZXZhdGlvbjogJ0VMICsyNCcsXG4gICAgICB0aXRsZTogJ0Zsb29yIDMgXHUwMEI3IEJvZHkgUGFyYWdyYXBoIDInLFxuICAgICAgYmFkZ2VUZXh0OiAnUFJPTkcgMicsXG4gICAgICBiYWRnZUNsYXNzOiAncDInLFxuICAgICAgcHJvbmc6IDIsXG4gICAgICBzbG90czogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICd0b3BpY18yJyxcbiAgICAgICAgICBmbG9vcjogMyxcbiAgICAgICAgICBsYWJlbDogJ1RPUElDIFNFTlRFTkNFIFx1MDBCNyBQMicsXG4gICAgICAgICAgcGxhY2Vob2xkZXI6ICdNYXBzIHRvIFRoZXNpcyBQcm9uZyAyIChFbWVyYWxkKScsXG4gICAgICAgICAgcHJvbmc6IDIsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2V2aWRlbmNlXzInLFxuICAgICAgICAgIGZsb29yOiAzLFxuICAgICAgICAgIGxhYmVsOiAnRVZJREVOQ0UgXHUwMEI3IFAyJyxcbiAgICAgICAgICBwbGFjZWhvbGRlcjogJ0ZhY3Qgb3Igc3R1ZHkgc3VwcG9ydGluZyBCb2R5IDInLFxuICAgICAgICAgIHByb25nOiAyLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICAgIHtcbiAgICAgIGZsb29yOiAyLFxuICAgICAgZWxldmF0aW9uOiAnRUwgKzEyJyxcbiAgICAgIHRpdGxlOiAnRmxvb3IgMiBcdTAwQjcgQm9keSBQYXJhZ3JhcGggMScsXG4gICAgICBiYWRnZVRleHQ6ICdQUk9ORyAxJyxcbiAgICAgIGJhZGdlQ2xhc3M6ICdwMScsXG4gICAgICBwcm9uZzogMSxcbiAgICAgIHNsb3RzOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3RvcGljXzEnLFxuICAgICAgICAgIGZsb29yOiAyLFxuICAgICAgICAgIGxhYmVsOiAnVE9QSUMgU0VOVEVOQ0UgXHUwMEI3IFAxJyxcbiAgICAgICAgICBwbGFjZWhvbGRlcjogJ01hcHMgdG8gVGhlc2lzIFByb25nIDEgKEFtYmVyKScsXG4gICAgICAgICAgcHJvbmc6IDEsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2V2aWRlbmNlXzEnLFxuICAgICAgICAgIGZsb29yOiAyLFxuICAgICAgICAgIGxhYmVsOiAnRVZJREVOQ0UgXHUwMEI3IFAxJyxcbiAgICAgICAgICBwbGFjZWhvbGRlcjogJ0ZhY3Qgb3Igc3R1ZHkgc3VwcG9ydGluZyBCb2R5IDEnLFxuICAgICAgICAgIHByb25nOiAxLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICAgIHtcbiAgICAgIGZsb29yOiAxLFxuICAgICAgZWxldmF0aW9uOiAnRUwgKzAwJyxcbiAgICAgIHRpdGxlOiAnRmxvb3IgMSBcdTAwQjcgRm91bmRhdGlvbiAvIEludHJvJyxcbiAgICAgIGJhZGdlVGV4dDogJ0ZPVU5EQVRJT04nLFxuICAgICAgYmFkZ2VDbGFzczogJ2Jhc2UnLFxuICAgICAgc2xvdHM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnaG9vaycsXG4gICAgICAgICAgZmxvb3I6IDEsXG4gICAgICAgICAgbGFiZWw6ICdIT09LIFNMT1QnLFxuICAgICAgICAgIHBsYWNlaG9sZGVyOiAnT3BlbmluZyBzZW50ZW5jZSB0aGF0IGdyYWJzIHRoZSByZWFkZXInLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICd0aGVzaXMnLFxuICAgICAgICAgIGZsb29yOiAxLFxuICAgICAgICAgIGxhYmVsOiAnMy1QUk9ORyBUSEVTSVMgU0xPVCcsXG4gICAgICAgICAgcGxhY2Vob2xkZXI6ICdNYWluIGNsYWltIHdpdGggMyBwYXJhbGxlbCByZWFzb25zJyxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgXTtcbn1cblxuZXhwb3J0IGNvbnN0IFRPV0VSX0JMVUVQUklOVFM6IFRvd2VyQmx1ZXByaW50W10gPSBbXG4gIHtcbiAgICBpZDogJ3VyYmFuLWdhcmRlbnMnLFxuICAgIGNvZGU6ICdUT1dFUiAwMSAvLyBDSVZJQyBHUkVFTicsXG4gICAgdGl0bGU6ICdVcmJhbiBSb29mdG9wIEdhcmRlbnMnLFxuICAgIHN1YnRpdGxlOiAnNS1QYXJhZ3JhcGggUGVyc3Vhc2l2ZSBFc3NheSBcdTAwQjcgRzZcdTIwMTNHOCcsXG4gICAgZmxvb3JzOiBtYWtlU3RhbmRhcmRGbG9vcnMoKSxcbiAgICBjYXJkczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3VnLWhvb2snLFxuICAgICAgICBjb2RlOiAnQ0FSRCAwMScsXG4gICAgICAgIGtpbmQ6ICdob29rJyxcbiAgICAgICAgdGFyZ2V0U2xvdDogJ2hvb2snLFxuICAgICAgICB0ZXh0OiAnQXMgY2l0eSBza3lsaW5lcyBncm93IGRlbnNlciBlYWNoIHllYXIsIGVtcHR5IGNvbmNyZXRlIHJvb2ZzIGFyZSBxdWlldGx5IHRyYW5zZm9ybWluZyBpbnRvIHRocml2aW5nIGdyZWVuIG9hc2VzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3VnLXRoZXNpcycsXG4gICAgICAgIGNvZGU6ICdDQVJEIDAyJyxcbiAgICAgICAga2luZDogJ3RoZXNpcycsXG4gICAgICAgIHRhcmdldFNsb3Q6ICd0aGVzaXMnLFxuICAgICAgICB0ZXh0OiAnQ2l0aWVzIHNob3VsZCBpbnZlc3QgaW4gcm9vZnRvcCBnYXJkZW5zIGJlY2F1c2UgdGhleSBsb3dlciBzdW1tZXIgZW5lcmd5IGJpbGxzLCBncm93IGZyZXNoIGxvY2FsIHByb2R1Y2UsIGFuZCBmaWx0ZXIgdXJiYW4gcmFpbndhdGVyLicsXG4gICAgICAgIHRoZXNpc1Byb25nczogW1xuICAgICAgICAgIHsgcHJvbmc6IDEsIHBocmFzZTogJ2xvd2VyIHN1bW1lciBlbmVyZ3kgYmlsbHMnIH0sXG4gICAgICAgICAgeyBwcm9uZzogMiwgcGhyYXNlOiAnZ3JvdyBmcmVzaCBsb2NhbCBwcm9kdWNlJyB9LFxuICAgICAgICAgIHsgcHJvbmc6IDMsIHBocmFzZTogJ2ZpbHRlciB1cmJhbiByYWlud2F0ZXInIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3VnLXRvcGljLTEnLFxuICAgICAgICBjb2RlOiAnQ0FSRCAwMycsXG4gICAgICAgIGtpbmQ6ICd0b3BpYycsXG4gICAgICAgIHByb25nOiAxLFxuICAgICAgICB0YXJnZXRTbG90OiAndG9waWNfMScsXG4gICAgICAgIHRleHQ6ICdGaXJzdCwgbGF5ZXJzIG9mIHNvaWwgYW5kIHZlZ2V0YXRpb24gaW5zdWxhdGUgYnVpbGRpbmdzIGFuZCBjdXQgc3VtbWVyIGFpci1jb25kaXRpb25pbmcgY29zdHMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndWctZXYtMScsXG4gICAgICAgIGNvZGU6ICdDQVJEIDA0JyxcbiAgICAgICAga2luZDogJ2V2aWRlbmNlJyxcbiAgICAgICAgcHJvbmc6IDEsXG4gICAgICAgIHRhcmdldFNsb3Q6ICdldmlkZW5jZV8xJyxcbiAgICAgICAgdGV4dDogJ0EgMjAyMyBtdW5pY2lwYWwgc3R1ZHkgZm91bmQgdGhhdCBncmVlbiByb29mcyByZWR1Y2VkIHJvb2Z0b3AgaGVhdCBieSAzMFx1MDBCMEYgYW5kIHRyaW1tZWQgY29vbGluZyBiaWxscyBieSAxOCUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndWctdG9waWMtMicsXG4gICAgICAgIGNvZGU6ICdDQVJEIDA1JyxcbiAgICAgICAga2luZDogJ3RvcGljJyxcbiAgICAgICAgcHJvbmc6IDIsXG4gICAgICAgIHRhcmdldFNsb3Q6ICd0b3BpY18yJyxcbiAgICAgICAgdGV4dDogJ0luIGFkZGl0aW9uLCByb29mdG9wIGdhcmRlbiBiZWRzIHN1cHBseSBuZWlnaGJvcmhvb2RzIHdpdGggbnV0cml0aW91cyB2ZWdldGFibGVzIGhhcnZlc3RlZCBqdXN0IGJsb2NrcyBhd2F5LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3VnLWV2LTInLFxuICAgICAgICBjb2RlOiAnQ0FSRCAwNicsXG4gICAgICAgIGtpbmQ6ICdldmlkZW5jZScsXG4gICAgICAgIHByb25nOiAyLFxuICAgICAgICB0YXJnZXRTbG90OiAnZXZpZGVuY2VfMicsXG4gICAgICAgIHRleHQ6ICdDb21tdW5pdHkgcm9vZnRvcCBmYXJtcyBpbiBDaGljYWdvIHByb2R1Y2Ugb3ZlciA0MCwwMDAgcG91bmRzIG9mIHRvbWF0b2VzLCBoZXJicywgYW5kIGdyZWVucyBmb3IgbG9jYWwgbWFya2V0cyBlYWNoIHNlYXNvbi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd1Zy10b3BpYy0zJyxcbiAgICAgICAgY29kZTogJ0NBUkQgMDcnLFxuICAgICAgICBraW5kOiAndG9waWMnLFxuICAgICAgICBwcm9uZzogMyxcbiAgICAgICAgdGFyZ2V0U2xvdDogJ3RvcGljXzMnLFxuICAgICAgICB0ZXh0OiAnRmluYWxseSwgcGxhbnRlZCByb29mdG9wcyBhYnNvcmIgaGVhdnkgZG93bnBvdXJzIGJlZm9yZSBwb2xsdXRlZCBydW5vZmYgY2FuIG92ZXJ3aGVsbSBzdG9ybSBkcmFpbnMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndWctZXYtMycsXG4gICAgICAgIGNvZGU6ICdDQVJEIDA4JyxcbiAgICAgICAga2luZDogJ2V2aWRlbmNlJyxcbiAgICAgICAgcHJvbmc6IDMsXG4gICAgICAgIHRhcmdldFNsb3Q6ICdldmlkZW5jZV8zJyxcbiAgICAgICAgdGV4dDogJ0VuZ2luZWVycyBtZWFzdXJlZCB0aGF0IGEgZm91ci1pbmNoIHNvaWwgbGF5ZXIgcmV0YWlucyBuZWFybHkgNjUlIG9mIGFubnVhbCByYWluZmFsbCwga2VlcGluZyBzdHJlZXRzIGRyaWVyIGR1cmluZyBzdG9ybXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndWctY29uYy1nb29kJyxcbiAgICAgICAgY29kZTogJ0NBUkQgMDknLFxuICAgICAgICBraW5kOiAnY29uY2x1c2lvbl9zeW50aGVzaXMnLFxuICAgICAgICB0YXJnZXRTbG90OiAnY29uY2x1c2lvbicsXG4gICAgICAgIHRleHQ6ICdCeSBjb29saW5nIG92ZXJoZWF0ZWQgYnVpbGRpbmdzLCBmZWVkaW5nIGNvbW11bml0aWVzLCBhbmQgbWFuYWdpbmcgc3Rvcm0gcnVub2ZmLCByb29mdG9wIGdhcmRlbnMgdHVybiB1bnVzZWQgY29uY3JldGUgaW50byBhIHJlc2lsaWVudCB1cmJhbiBmdXR1cmUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndWctY29uYy1iYWQnLFxuICAgICAgICBjb2RlOiAnQ0FSRCAxMCcsXG4gICAgICAgIGtpbmQ6ICdjb25jbHVzaW9uX2NvcHlwYXN0ZScsXG4gICAgICAgIHRhcmdldFNsb3Q6IG51bGwsXG4gICAgICAgIHRleHQ6ICdJbiBjb25jbHVzaW9uLCBjaXRpZXMgc2hvdWxkIGludmVzdCBpbiByb29mdG9wIGdhcmRlbnMgYmVjYXVzZSB0aGV5IGxvd2VyIHN1bW1lciBlbmVyZ3kgYmlsbHMsIGdyb3cgZnJlc2ggbG9jYWwgcHJvZHVjZSwgYW5kIGZpbHRlciB1cmJhbiByYWlud2F0ZXIuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAncmVuZXdhYmxlLW1pY3JvZ3JpZHMnLFxuICAgIGNvZGU6ICdUT1dFUiAwMiAvLyBDTEVBTiBHUklEJyxcbiAgICB0aXRsZTogJ1NvbGFyICYgV2luZCBNaWNyb2dyaWRzJyxcbiAgICBzdWJ0aXRsZTogJzUtUGFyYWdyYXBoIEFyZ3VtZW50IEVzc2F5IFx1MDBCNyBHNlx1MjAxM0c4JyxcbiAgICBmbG9vcnM6IG1ha2VTdGFuZGFyZEZsb29ycygpLFxuICAgIGNhcmRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncm0taG9vaycsXG4gICAgICAgIGNvZGU6ICdDQVJEIDAxJyxcbiAgICAgICAga2luZDogJ2hvb2snLFxuICAgICAgICB0YXJnZXRTbG90OiAnaG9vaycsXG4gICAgICAgIHRleHQ6ICdXaGVuIGEgd2ludGVyIHN0b3JtIGtub2NrcyBvdXQgYSBzaW5nbGUgY2VudHJhbCBwb3dlciBsaW5lLCBhbiBlbnRpcmUgdG93biBjYW4gZ28gZGFyayB3aXRoaW4gc2Vjb25kcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdybS10aGVzaXMnLFxuICAgICAgICBjb2RlOiAnQ0FSRCAwMicsXG4gICAgICAgIGtpbmQ6ICd0aGVzaXMnLFxuICAgICAgICB0YXJnZXRTbG90OiAndGhlc2lzJyxcbiAgICAgICAgdGV4dDogJ0NvbW11bml0aWVzIHNob3VsZCBhZG9wdCByZW5ld2FibGUgbWljcm9ncmlkcyBiZWNhdXNlIHRoZXkga2VlcCBwb3dlciBvbiBkdXJpbmcgYmxhY2tvdXRzLCBzaHJpbmsgY2FyYm9uIGVtaXNzaW9ucywgYW5kIGNyZWF0ZSBsb2NhbCB0ZWNobmljYWwgam9icy4nLFxuICAgICAgICB0aGVzaXNQcm9uZ3M6IFtcbiAgICAgICAgICB7IHByb25nOiAxLCBwaHJhc2U6ICdrZWVwIHBvd2VyIG9uIGR1cmluZyBibGFja291dHMnIH0sXG4gICAgICAgICAgeyBwcm9uZzogMiwgcGhyYXNlOiAnc2hyaW5rIGNhcmJvbiBlbWlzc2lvbnMnIH0sXG4gICAgICAgICAgeyBwcm9uZzogMywgcGhyYXNlOiAnY3JlYXRlIGxvY2FsIHRlY2huaWNhbCBqb2JzJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdybS10b3BpYy0xJyxcbiAgICAgICAgY29kZTogJ0NBUkQgMDMnLFxuICAgICAgICBraW5kOiAndG9waWMnLFxuICAgICAgICBwcm9uZzogMSxcbiAgICAgICAgdGFyZ2V0U2xvdDogJ3RvcGljXzEnLFxuICAgICAgICB0ZXh0OiAnTW9zdCBpbXBvcnRhbnRseSwgYmF0dGVyeS1iYWNrZWQgbWljcm9ncmlkcyBpc29sYXRlIG5laWdoYm9yaG9vZHMgZnJvbSB3aWRlciBvdXRhZ2VzIGR1cmluZyBzZXZlcmUgd2VhdGhlci4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdybS1ldi0xJyxcbiAgICAgICAgY29kZTogJ0NBUkQgMDQnLFxuICAgICAgICBraW5kOiAnZXZpZGVuY2UnLFxuICAgICAgICBwcm9uZzogMSxcbiAgICAgICAgdGFyZ2V0U2xvdDogJ2V2aWRlbmNlXzEnLFxuICAgICAgICB0ZXh0OiAnRHVyaW5nIGEgMjAyNCBjb2FzdGFsIGh1cnJpY2FuZSwgdG93bnMgd2l0aCBzb2xhciBtaWNyb2dyaWRzIGtlcHQgaG9zcGl0YWxzIGFuZCBzaGVsdGVycyBwb3dlcmVkIGZvciA3MiBob3VycyB3aGlsZSBuZWFyYnkgZ3JpZHMgZmFpbGVkLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3JtLXRvcGljLTInLFxuICAgICAgICBjb2RlOiAnQ0FSRCAwNScsXG4gICAgICAgIGtpbmQ6ICd0b3BpYycsXG4gICAgICAgIHByb25nOiAyLFxuICAgICAgICB0YXJnZXRTbG90OiAndG9waWNfMicsXG4gICAgICAgIHRleHQ6ICdCZXlvbmQgcmVsaWFiaWxpdHksIHBhaXJpbmcgbmVpZ2hib3Job29kIHdpbmQgYW5kIHNvbGFyIHBhbmVscyBzaGFycGx5IGN1dHMgZ3JlZW5ob3VzZSBnYXMgcG9sbHV0aW9uLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3JtLWV2LTInLFxuICAgICAgICBjb2RlOiAnQ0FSRCAwNicsXG4gICAgICAgIGtpbmQ6ICdldmlkZW5jZScsXG4gICAgICAgIHByb25nOiAyLFxuICAgICAgICB0YXJnZXRTbG90OiAnZXZpZGVuY2VfMicsXG4gICAgICAgIHRleHQ6ICdSZXBsYWNpbmcgZGllc2VsIGJhY2t1cCBnZW5lcmF0b3JzIHdpdGggY29tbXVuaXR5IHNvbGFyIGFycmF5cyBwcmV2ZW50ZWQgMSw0MDAgdG9ucyBvZiBjYXJib24gZGlveGlkZSBlbWlzc2lvbnMgaW4gb25lIGNvdW50eSBsYXN0IHllYXIuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncm0tdG9waWMtMycsXG4gICAgICAgIGNvZGU6ICdDQVJEIDA3JyxcbiAgICAgICAga2luZDogJ3RvcGljJyxcbiAgICAgICAgcHJvbmc6IDMsXG4gICAgICAgIHRhcmdldFNsb3Q6ICd0b3BpY18zJyxcbiAgICAgICAgdGV4dDogJ0VxdWFsbHkgdmFsdWFibGUsIGJ1aWxkaW5nIGFuZCBtYWludGFpbmluZyBuZWlnaGJvcmhvb2QgZ3JpZHMgb3BlbnMgaGlnaC1za2lsbCBjYXJlZXJzIGZvciBsb2NhbCByZXNpZGVudHMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncm0tZXYtMycsXG4gICAgICAgIGNvZGU6ICdDQVJEIDA4JyxcbiAgICAgICAga2luZDogJ2V2aWRlbmNlJyxcbiAgICAgICAgcHJvbmc6IDMsXG4gICAgICAgIHRhcmdldFNsb3Q6ICdldmlkZW5jZV8zJyxcbiAgICAgICAgdGV4dDogJ1JlZ2lvbmFsIHdvcmtmb3JjZSByZXBvcnRzIHNob3cgY2xlYW4tZW5lcmd5IGluc3RhbGxhdGlvbnMgYWRkZWQgMzIwIGVsZWN0cmljaWFuIGFuZCB0ZWNobmljaWFuIGFwcHJlbnRpY2VzaGlwcyBhY3Jvc3MgdGhyZWUgcnVyYWwgZGlzdHJpY3RzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3JtLWNvbmMtZ29vZCcsXG4gICAgICAgIGNvZGU6ICdDQVJEIDA5JyxcbiAgICAgICAga2luZDogJ2NvbmNsdXNpb25fc3ludGhlc2lzJyxcbiAgICAgICAgdGFyZ2V0U2xvdDogJ2NvbmNsdXNpb24nLFxuICAgICAgICB0ZXh0OiAnUmVuZXdhYmxlIG1pY3JvZ3JpZHMgZG8gbW9yZSB0aGFuIGRlbGl2ZXIgZWxlY3RyaWNpdHlcdTIwMTR0aGV5IGZvcnRpZnkgdG93bnMgYWdhaW5zdCBzdG9ybXMsIHByb3RlY3QgdGhlIGNsaW1hdGUsIGFuZCBlbmVyZ2l6ZSBsb2NhbCBlY29ub21pZXMgZm9yIGRlY2FkZXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncm0tY29uYy1iYWQnLFxuICAgICAgICBjb2RlOiAnQ0FSRCAxMCcsXG4gICAgICAgIGtpbmQ6ICdjb25jbHVzaW9uX2NvcHlwYXN0ZScsXG4gICAgICAgIHRhcmdldFNsb3Q6IG51bGwsXG4gICAgICAgIHRleHQ6ICdUbyBzdW0gdXAsIGNvbW11bml0aWVzIHNob3VsZCBhZG9wdCByZW5ld2FibGUgbWljcm9ncmlkcyBiZWNhdXNlIHRoZXkga2VlcCBwb3dlciBvbiBkdXJpbmcgYmxhY2tvdXRzLCBzaHJpbmsgY2FyYm9uIGVtaXNzaW9ucywgYW5kIGNyZWF0ZSBsb2NhbCB0ZWNobmljYWwgam9icy4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzcGFjZS1leHBsb3JhdGlvbicsXG4gICAgY29kZTogJ1RPV0VSIDAzIC8vIE9SQklUQUwgTEFCJyxcbiAgICB0aXRsZTogJ1JvYm90aWMgU3BhY2UgRXhwbG9yYXRpb24nLFxuICAgIHN1YnRpdGxlOiAnNS1QYXJhZ3JhcGggSW5mb3JtYXRpb25hbCBFc3NheSBcdTAwQjcgRzZcdTIwMTNHOCcsXG4gICAgZmxvb3JzOiBtYWtlU3RhbmRhcmRGbG9vcnMoKSxcbiAgICBjYXJkczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3NlLWhvb2snLFxuICAgICAgICBjb2RlOiAnQ0FSRCAwMScsXG4gICAgICAgIGtpbmQ6ICdob29rJyxcbiAgICAgICAgdGFyZ2V0U2xvdDogJ2hvb2snLFxuICAgICAgICB0ZXh0OiAnTG9uZyBiZWZvcmUgYXN0cm9uYXV0cyBzdGVwIG9udG8gZGlzdGFudCB3b3JsZHMsIHJvYm90aWMgc2NvdXRzIGFyZSBhbHJlYWR5IG1hcHBpbmcgY3JhdGVycyBhbmQgYW5hbHl6aW5nIGFsaWVuIGR1c3QuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2UtdGhlc2lzJyxcbiAgICAgICAgY29kZTogJ0NBUkQgMDInLFxuICAgICAgICBraW5kOiAndGhlc2lzJyxcbiAgICAgICAgdGFyZ2V0U2xvdDogJ3RoZXNpcycsXG4gICAgICAgIHRleHQ6ICdTcGFjZSBhZ2VuY2llcyBzaG91bGQgcHJpb3JpdGl6ZSByb2JvdGljIG1pc3Npb25zIGJlY2F1c2UgdGhleSBwcm90ZWN0IGh1bWFuIGxpdmVzLCBzdHJldGNoIG1pc3Npb24gYnVkZ2V0cywgYW5kIGVuZHVyZSBleHRyZW1lIGVudmlyb25tZW50cy4nLFxuICAgICAgICB0aGVzaXNQcm9uZ3M6IFtcbiAgICAgICAgICB7IHByb25nOiAxLCBwaHJhc2U6ICdwcm90ZWN0IGh1bWFuIGxpdmVzJyB9LFxuICAgICAgICAgIHsgcHJvbmc6IDIsIHBocmFzZTogJ3N0cmV0Y2ggbWlzc2lvbiBidWRnZXRzJyB9LFxuICAgICAgICAgIHsgcHJvbmc6IDMsIHBocmFzZTogJ2VuZHVyZSBleHRyZW1lIGVudmlyb25tZW50cycgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2UtdG9waWMtMScsXG4gICAgICAgIGNvZGU6ICdDQVJEIDAzJyxcbiAgICAgICAga2luZDogJ3RvcGljJyxcbiAgICAgICAgcHJvbmc6IDEsXG4gICAgICAgIHRhcmdldFNsb3Q6ICd0b3BpY18xJyxcbiAgICAgICAgdGV4dDogJ0ZpcnN0LCBhdXRvbm9tb3VzIHByb2JlcyBlbGltaW5hdGUgdGhlIGxpZmUtdGhyZWF0ZW5pbmcgaGF6YXJkcyBvZiBkZWVwLXNwYWNlIHJhZGlhdGlvbiBhbmQgcmlza3kgcGxhbmV0YXJ5IGxhbmRpbmdzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3NlLWV2LTEnLFxuICAgICAgICBjb2RlOiAnQ0FSRCAwNCcsXG4gICAgICAgIGtpbmQ6ICdldmlkZW5jZScsXG4gICAgICAgIHByb25nOiAxLFxuICAgICAgICB0YXJnZXRTbG90OiAnZXZpZGVuY2VfMScsXG4gICAgICAgIHRleHQ6ICdVbmNyZXdlZCBsYW5kZXJzIGhhdmUgZXhlY3V0ZWQgb3ZlciB0d2VudHkgcGxhbmV0YXJ5IHRvdWNoZG93bnMgd2l0aG91dCByaXNraW5nIGEgc2luZ2xlIGFzdHJvbmF1dFx1MjAxOXMgaGVhbHRoIG9yIG5lZWRpbmcgcmVzY3VlIHBsYW5zLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3NlLXRvcGljLTInLFxuICAgICAgICBjb2RlOiAnQ0FSRCAwNScsXG4gICAgICAgIGtpbmQ6ICd0b3BpYycsXG4gICAgICAgIHByb25nOiAyLFxuICAgICAgICB0YXJnZXRTbG90OiAndG9waWNfMicsXG4gICAgICAgIHRleHQ6ICdGdXJ0aGVybW9yZSwgcm9ib3RpYyBzcGFjZWNyYWZ0IGRlbGl2ZXIgZ3JvdW5kYnJlYWtpbmcgZGlzY292ZXJpZXMgYXQgYSBmcmFjdGlvbiBvZiB0aGUgY29zdCBvZiBjcmV3ZWQgZmxpZ2h0cy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzZS1ldi0yJyxcbiAgICAgICAgY29kZTogJ0NBUkQgMDYnLFxuICAgICAgICBraW5kOiAnZXZpZGVuY2UnLFxuICAgICAgICBwcm9uZzogMixcbiAgICAgICAgdGFyZ2V0U2xvdDogJ2V2aWRlbmNlXzInLFxuICAgICAgICB0ZXh0OiAnQmVjYXVzZSByb3ZlcnMgbmVlZCBubyBveHlnZW4sIGZvb2QsIG9yIHJldHVybiByb2NrZXRzLCBvcmJpdGFsIHByb2JlcyB0eXBpY2FsbHkgY29zdCBsZXNzIHRoYW4gb25lLXRlbnRoIG9mIGEgY29tcGFyYWJsZSBodW1hbiBtaXNzaW9uLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3NlLXRvcGljLTMnLFxuICAgICAgICBjb2RlOiAnQ0FSRCAwNycsXG4gICAgICAgIGtpbmQ6ICd0b3BpYycsXG4gICAgICAgIHByb25nOiAzLFxuICAgICAgICB0YXJnZXRTbG90OiAndG9waWNfMycsXG4gICAgICAgIHRleHQ6ICdGaW5hbGx5LCBydWdnZWQgbWVjaGFuaWNhbCBleHBsb3JlcnMgY2FuIG9wZXJhdGUgZm9yIHllYXJzIGluIGZyZWV6aW5nIGRhcmtuZXNzIGFuZCBjcnVzaGluZyBhdG1vc3BoZXJpYyBwcmVzc3VyZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzZS1ldi0zJyxcbiAgICAgICAgY29kZTogJ0NBUkQgMDgnLFxuICAgICAgICBraW5kOiAnZXZpZGVuY2UnLFxuICAgICAgICBwcm9uZzogMyxcbiAgICAgICAgdGFyZ2V0U2xvdDogJ2V2aWRlbmNlXzMnLFxuICAgICAgICB0ZXh0OiAnRGVlcC1zcGFjZSBwcm9iZXMgaGF2ZSBzdXJ2aXZlZCB0ZW1wZXJhdHVyZXMgYmVsb3cgLTIwMFx1MDBCMEMgYW5kIHRyYW5zbWl0dGVkIGNyaXNwIGRhdGEgZnJvbSB0aGUgb3V0ZXIgc29sYXIgc3lzdGVtIGZvciBvdmVyIGEgZGVjYWRlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3NlLWNvbmMtZ29vZCcsXG4gICAgICAgIGNvZGU6ICdDQVJEIDA5JyxcbiAgICAgICAga2luZDogJ2NvbmNsdXNpb25fc3ludGhlc2lzJyxcbiAgICAgICAgdGFyZ2V0U2xvdDogJ2NvbmNsdXNpb24nLFxuICAgICAgICB0ZXh0OiAnU2FmZSwgY29zdC1lZmZlY3RpdmUsIGFuZCByZW1hcmthYmx5IHRvdWdoLCByb2JvdGljIHNjb3V0cyBleHBhbmQgaHVtYW5pdHlcdTIwMTlzIHJlYWNoIGFjcm9zcyB0aGUgY29zbW9zIGFuZCBjaGFydCB0aGUgcGF0aCBmb3IgZnV0dXJlIGV4cGxvcmVycy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzZS1jb25jLWJhZCcsXG4gICAgICAgIGNvZGU6ICdDQVJEIDEwJyxcbiAgICAgICAga2luZDogJ2NvbmNsdXNpb25fY29weXBhc3RlJyxcbiAgICAgICAgdGFyZ2V0U2xvdDogbnVsbCxcbiAgICAgICAgdGV4dDogJ0luIGNvbmNsdXNpb24sIHNwYWNlIGFnZW5jaWVzIHNob3VsZCBwcmlvcml0aXplIHJvYm90aWMgbWlzc2lvbnMgYmVjYXVzZSB0aGV5IHByb3RlY3QgaHVtYW4gbGl2ZXMsIHN0cmV0Y2ggbWlzc2lvbiBidWRnZXRzLCBhbmQgZW5kdXJlIGV4dHJlbWUgZW52aXJvbm1lbnRzLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5dO1xuXG4vKiogRGV0ZXJtaW5pc3RpYyBGaXNoZXItWWF0ZXMgc2h1ZmZsZSBzbyBlYWNoIHRvd2VyIHN0YXJ0cyBuaWNlbHkgc2NyYW1ibGVkICovXG5leHBvcnQgZnVuY3Rpb24gc2h1ZmZsZUNhcmRzKGNhcmRzOiBPdXRsaW5lQ2FyZFtdLCBzZWVkID0gMTMzNyk6IE91dGxpbmVDYXJkW10ge1xuICBjb25zdCBhcnIgPSBbLi4uY2FyZHNdO1xuICBsZXQgcyA9IHNlZWQ7XG4gIGZvciAobGV0IGkgPSBhcnIubGVuZ3RoIC0gMTsgaSA+IDA7IGktLSkge1xuICAgIHMgPSAocyAqIDE2NjQ1MjUgKyAxMDEzOTA0MjIzKSA+Pj4gMDtcbiAgICBjb25zdCBqID0gcyAlIChpICsgMSk7XG4gICAgY29uc3QgdG1wID0gYXJyW2ldO1xuICAgIGFycltpXSA9IGFycltqXTtcbiAgICBhcnJbal0gPSB0bXA7XG4gIH1cbiAgLy8gQXNzaWduIG5ldXRyYWwgZGlzcGxheSBjb2RlcyAoQ0FSRCBBLi5KKSBhZnRlciBzaHVmZmxpbmcgc28gb3JkZXIgZG9lc24ndCBzcG9pbCBhbnN3ZXJzXG4gIGNvbnN0IGxldHRlcnMgPSAnQUJDREVGR0hJSic7XG4gIHJldHVybiBhcnIubWFwKChjYXJkLCBpZHgpID0+ICh7XG4gICAgLi4uY2FyZCxcbiAgICBjb2RlOiBgQ0FSRCAke2xldHRlcnNbaWR4XSA/PyBpZHggKyAxfWAsXG4gIH0pKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFJlamVjdGlvblJlYXNvbihjYXJkOiBPdXRsaW5lQ2FyZCwgc2xvdElkOiBTbG90Um9sZSk6IHN0cmluZyB7XG4gIGlmIChjYXJkLmtpbmQgPT09ICdjb25jbHVzaW9uX2NvcHlwYXN0ZScpIHtcbiAgICByZXR1cm4gJ0NPUFktUEFTVEUgUkVKRUNURUQ6IEEgc3Ryb25nIGNvbmNsdXNpb24gc3ludGhlc2l6ZXMgaWRlYXMgaW4gZnJlc2ggd29yZHMgcmF0aGVyIHRoYW4gcmVwZWF0aW5nIHRoZSB0aGVzaXMgdmVyYmF0aW0uJztcbiAgfVxuICBpZiAoc2xvdElkID09PSAnaG9vaycpIHtcbiAgICByZXR1cm4gJ0ZPVU5EQVRJT04gTUlTTUFUQ0g6IFRoZSBIb29rIHNsb3QgbmVlZHMgYW4gZW5nYWdpbmcgb3BlbmluZyBzZW50ZW5jZSB0aGF0IGRyYXdzIHJlYWRlcnMgaW50byB0aGUgdG9waWMuJztcbiAgfVxuICBpZiAoc2xvdElkID09PSAndGhlc2lzJykge1xuICAgIHJldHVybiAnRk9VTkRBVElPTiBNSVNNQVRDSDogVGhlIFRoZXNpcyBzbG90IG5lZWRzIHRoZSBjZW50cmFsIGNsYWltIGxpc3RpbmcgYWxsIDMgcGFyYWxsZWwgcHJvbmdzLic7XG4gIH1cbiAgaWYgKHNsb3RJZCA9PT0gJ2NvbmNsdXNpb24nKSB7XG4gICAgcmV0dXJuICdST09GIE1JU01BVENIOiBUaGUgQ29uY2x1c2lvbiBzbG90IHJlcXVpcmVzIGEgZmluYWwgc2VudGVuY2UgdGhhdCBzeW50aGVzaXplcyBhbGwgMyBwcm9uZ3MgaW4gZnJlc2ggd29yZHMuJztcbiAgfVxuICBpZiAoc2xvdElkLnN0YXJ0c1dpdGgoJ3RvcGljXycpKSB7XG4gICAgY29uc3QgdGFyZ2V0UHJvbmcgPSBzbG90SWQuc2xpY2UoLTEpO1xuICAgIGlmIChjYXJkLmtpbmQgPT09ICd0b3BpYycpIHtcbiAgICAgIHJldHVybiBgUFJPTkcgTUlTTUFUQ0g6IFRoYXQgVG9waWMgU2VudGVuY2UgYmVsb25ncyB0byBQcm9uZyAke2NhcmQucHJvbmd9LCBub3QgUHJvbmcgJHt0YXJnZXRQcm9uZ30uIENoZWNrIHRoZSB0aGVzaXMgb3JkZXIhYDtcbiAgICB9XG4gICAgaWYgKGNhcmQua2luZCA9PT0gJ2V2aWRlbmNlJykge1xuICAgICAgcmV0dXJuIGBST0xFIE1JU01BVENIOiBUaGF0IGNhcmQgaXMgRXZpZGVuY2UgKGZhY3QvZGF0YSkuIFNsb3QgYSBUb3BpYyBTZW50ZW5jZSBmb3IgUHJvbmcgJHt0YXJnZXRQcm9uZ30gaGVyZS5gO1xuICAgIH1cbiAgICByZXR1cm4gYFNUUlVDVFVSQUwgTUlTTUFUQ0g6IFRoaXMgc2xvdCBuZWVkcyB0aGUgVG9waWMgU2VudGVuY2UgdGhhdCBtYXBzIHRvIFRoZXNpcyBQcm9uZyAke3RhcmdldFByb25nfS5gO1xuICB9XG4gIGlmIChzbG90SWQuc3RhcnRzV2l0aCgnZXZpZGVuY2VfJykpIHtcbiAgICBjb25zdCB0YXJnZXRQcm9uZyA9IHNsb3RJZC5zbGljZSgtMSk7XG4gICAgaWYgKGNhcmQua2luZCA9PT0gJ2V2aWRlbmNlJykge1xuICAgICAgcmV0dXJuIGBFVklERU5DRSBNSVNNQVRDSDogVGhhdCBzdGF0aXN0aWMgc3VwcG9ydHMgUHJvbmcgJHtjYXJkLnByb25nfSwgbm90IEZsb29yICR7TnVtYmVyKHRhcmdldFByb25nKSArIDF9J3MgdG9waWMuYDtcbiAgICB9XG4gICAgaWYgKGNhcmQua2luZCA9PT0gJ3RvcGljJykge1xuICAgICAgcmV0dXJuICdST0xFIE1JU01BVENIOiBUaGF0IGNhcmQgaXMgYSBUb3BpYyBTZW50ZW5jZS4gU2xvdCBjb25jcmV0ZSBFdmlkZW5jZSAoc3R1ZHksIG51bWJlciwgb3IgZXhhbXBsZSkgaGVyZS4nO1xuICAgIH1cbiAgICByZXR1cm4gYFNUUlVDVFVSQUwgTUlTTUFUQ0g6IFRoaXMgc2xvdCBuZWVkcyBzdXBwb3J0aW5nIEV2aWRlbmNlIGZvciBCb2R5IFBhcmFncmFwaCAke3RhcmdldFByb25nfS5gO1xuICB9XG4gIHJldHVybiAnU1RSVUNUVVJBTCBNSVNNQVRDSDogVGhhdCBvdXRsaW5lIGNhcmQgZG9lcyBub3QgbG9jayBpbnRvIHRoaXMgZmxvb3Igc2xvdC4nO1xufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBTb3VuZENvbnRyb2xsZXIgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEJsdWVwcmludENhbnZhc1JlbmRlcmVyIH0gZnJvbSAnLi9jYW52YXMvYmx1ZXByaW50UmVuZGVyZXInO1xuaW1wb3J0IHsgZ2V0UmVqZWN0aW9uUmVhc29uLCBzaHVmZmxlQ2FyZHMsIFRPV0VSX0JMVUVQUklOVFMgfSBmcm9tICcuL2RhdGEvYmx1ZXByaW50cyc7XG5pbXBvcnQgdHlwZSB7XG4gIEdhbWVIYW5kbGUsXG4gIEdhbWVTY3JlZW4sXG4gIE91dGxpbmVDYXJkLFxuICBQcm9uZ0lkLFxuICBTYXZlRGF0YSxcbiAgU2xvdFJvbGUsXG4gIFRvd2VyQmx1ZXByaW50LFxufSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaFNjb3JlOiAwLFxuICBjb21wbGV0ZWRUb3dlcnM6IFtdLFxuICBjdXJyZW50VG93ZXJJbmRleDogMCxcbn07XG5cbmNvbnN0IFBST05HX0hFWDogUmVjb3JkPFByb25nSWQsIHN0cmluZz4gPSB7XG4gIDE6ICcjZjU5ZTBiJyxcbiAgMjogJyMxMGI5ODEnLFxuICAzOiAnI2E4NTVmNycsXG59O1xuXG5jbGFzcyBUaGVzaXNUb3dlckdhbWUge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgcmVuZGVyZXI6IEJsdWVwcmludENhbnZhc1JlbmRlcmVyO1xuICBwcml2YXRlIHNvdW5kOiBTb3VuZENvbnRyb2xsZXI7XG5cbiAgLy8gRE9NIEVsZW1lbnRzXG4gIHByaXZhdGUgdWlSb290OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRUb3dlckNvZGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFRvd2VyVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZExldmVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRQcm9ncmVzczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU2NvcmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bkhpbnQ6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlc2V0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0b3dlckZyYW1lOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0cmF5Q291bnQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRyYXlDYXJkc0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkcmFnR2hvc3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZlZWRiYWNrVG9hc3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhcnQ6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGNvbXBsZXRlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29tcGxldGVLaWNrZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbXBsZXRlVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbXBsZXRlRGVzYzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29tcGxldGVTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29tcGxldGVBY2N1cmFjeTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29tcGxldGVUb3dlcnM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bk5leHRUb3dlcjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgLy8gR2FtZSBTdGF0ZVxuICBwcml2YXRlIHBoYXNlOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2xldmVsX2NvbXBsZXRlJyB8ICdhbGxfY29tcGxldGUnID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBsZXZlbEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBibHVlcHJpbnQ6IFRvd2VyQmx1ZXByaW50ID0gVE9XRVJfQkxVRVBSSU5UU1swXTtcbiAgcHJpdmF0ZSB0cmF5Q2FyZHM6IE91dGxpbmVDYXJkW10gPSBbXTtcbiAgcHJpdmF0ZSBwbGFjZWRTbG90czogUGFydGlhbDxSZWNvcmQ8U2xvdFJvbGUsIE91dGxpbmVDYXJkPj4gPSB7fTtcbiAgcHJpdmF0ZSBzZWxlY3RlZENhcmRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGF0dGVtcHRzID0gMDtcbiAgcHJpdmF0ZSBtaXN0YWtlcyA9IDA7XG4gIHByaXZhdGUgY29tcGxldGVkVG93ZXJzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgaGlnaFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0b2FzdFRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBoaW50U2xvdElkOiBTbG90Um9sZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGhpbnRUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gRHJhZyBTdGF0ZVxuICBwcml2YXRlIGRyYWdnaW5nQ2FyZElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRYID0gMDtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRZID0gMDtcbiAgcHJpdmF0ZSBpc0RyYWdnaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgaG92ZXJlZFNsb3RFbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcblxuICAvLyBMb29wXG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIGxhc3RGcmFtZVRzID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdibHVlcHJpbnQtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBCbHVlcHJpbnRDYW52YXNSZW5kZXJlcih0aGlzLmNhbnZhcyk7XG4gICAgdGhpcy5zb3VuZCA9IG5ldyBTb3VuZENvbnRyb2xsZXIoKTtcblxuICAgIHRoaXMudWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKSE7XG4gICAgdGhpcy5odWRUb3dlckNvZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvd2VyLWNvZGUnKSE7XG4gICAgdGhpcy5odWRUb3dlclRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10b3dlci10aXRsZScpITtcbiAgICB0aGlzLmh1ZExldmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sZXZlbCcpITtcbiAgICB0aGlzLmh1ZFByb2dyZXNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1wcm9ncmVzcycpITtcbiAgICB0aGlzLmh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgICB0aGlzLmJ0bkhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhpbnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0blJlc2V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXNldCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMudG93ZXJGcmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3dlci1mcmFtZScpITtcbiAgICB0aGlzLnRyYXlDb3VudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0cmF5LWNvdW50JykhO1xuICAgIHRoaXMudHJheUNhcmRzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHJheS1jYXJkcycpITtcbiAgICB0aGlzLmRyYWdHaG9zdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkcmFnLWdob3N0JykhO1xuICAgIHRoaXMuZmVlZGJhY2tUb2FzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay10b2FzdCcpITtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMuYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5jb21wbGV0ZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtb3ZlcmxheScpITtcbiAgICB0aGlzLmNvbXBsZXRlS2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLWtpY2tlcicpITtcbiAgICB0aGlzLmNvbXBsZXRlVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtdGl0bGUnKSE7XG4gICAgdGhpcy5jb21wbGV0ZURlc2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtZGVzYycpITtcbiAgICB0aGlzLmNvbXBsZXRlU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtc2NvcmUnKSE7XG4gICAgdGhpcy5jb21wbGV0ZUFjY3VyYWN5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLWFjY3VyYWN5JykhO1xuICAgIHRoaXMuY29tcGxldGVUb3dlcnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtdG93ZXJzJykhO1xuICAgIHRoaXMuYnRuTmV4dFRvd2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LXRvd2VyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLmxvYWRMZXZlbCgwLCBmYWxzZSk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHZvaWQgdGhpcy5oeWRyYXRlU2F2ZSgpO1xuXG4gICAgLy8gVXBkYXRlIHRvdWNoIGNvcHkgZm9yIGNvYXJzZSBwb2ludGVyc1xuICAgIGlmICh3aW5kb3cubWF0Y2hNZWRpYSgnKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzKSB7XG4gICAgICBjb25zdCBpbnN0ciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0cmF5LWluc3RydWN0aW9uJyk7XG4gICAgICBpZiAoaW5zdHIpIGluc3RyLnRleHRDb250ZW50ID0gJ1RhcCBjYXJkIFx1MjE5MiB0YXAgc2xvdCwgb3IgZHJhZyc7XG4gICAgfVxuXG4gICAgdGhpcy5sYXN0RnJhbWVUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHRzKSA9PiB0aGlzLnRpY2sodHMpKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVNhdmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVEYXRhPigndGhlc2lzX3Rvd2VyX3NhdmUnLCBERUZBVUxUX1NBVkUpO1xuICAgICAgaWYgKHNhdmVkICYmIHR5cGVvZiBzYXZlZCA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgdGhpcy5oaWdoU2NvcmUgPSBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQuaGlnaFNjb3JlKSA/IHNhdmVkLmhpZ2hTY29yZSA6IDA7XG4gICAgICAgIGlmIChBcnJheS5pc0FycmF5KHNhdmVkLmNvbXBsZXRlZFRvd2VycykpIHtcbiAgICAgICAgICBzYXZlZC5jb21wbGV0ZWRUb3dlcnMuZm9yRWFjaCgoaWQpID0+IHRoaXMuY29tcGxldGVkVG93ZXJzLmFkZChpZCkpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICByZWdpc3RlckF1dG9TYXZlKFxuICAgICAgICAoKSA9PiAoe1xuICAgICAgICAgIHRoZXNpc190b3dlcl9zYXZlOiB0aGlzLmJ1aWxkU2F2ZVNuYXBzaG90KCksXG4gICAgICAgIH0pLFxuICAgICAgICB7IGludGVydmFsTXM6IDE1MDAwIH0sXG4gICAgICApO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIHN0b3JhZ2UgZXJyb3JzXG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNhdmVTbmFwc2hvdCgpOiBTYXZlRGF0YSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgIGNvbXBsZXRlZFRvd2VyczogQXJyYXkuZnJvbSh0aGlzLmNvbXBsZXRlZFRvd2VycyksXG4gICAgICBjdXJyZW50VG93ZXJJbmRleDogdGhpcy5sZXZlbEluZGV4LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RQcm9ncmVzcygpOiB2b2lkIHtcbiAgICB0aGlzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICB2b2lkIHNhdmVTdGF0ZSgndGhlc2lzX3Rvd2VyX3NhdmUnLCB0aGlzLmJ1aWxkU2F2ZVNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXJ0RnJvbVRpdGxlID0gKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucGhhc2UgIT09ICd0aXRsZScpIHJldHVybjtcbiAgICAgIHZvaWQgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMucGhhc2UgPSAncGxheWluZyc7XG4gICAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5yZW1vdmUoJ3VpLWhpZGRlbicpO1xuICAgICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMuc3luY0NhbnZhc0xheW91dCgpKTtcbiAgICAgIHRoaXMudXBkYXRlV2luZG93U3RhdGUoKTtcbiAgICB9O1xuXG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHN0YXJ0RnJvbVRpdGxlKTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChldikgPT4ge1xuICAgICAgaWYgKGV2LnRhcmdldCA9PT0gdGhpcy50aXRsZU92ZXJsYXkpIHtcbiAgICAgICAgc3RhcnRGcm9tVGl0bGUoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTmV4dFRvd2VyLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jb21wbGV0ZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBpZiAodGhpcy5sZXZlbEluZGV4ICsgMSA8IFRPV0VSX0JMVUVQUklOVFMubGVuZ3RoKSB7XG4gICAgICAgIHRoaXMubG9hZExldmVsKHRoaXMubGV2ZWxJbmRleCArIDEsIHRydWUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gUmVzdGFydCBjYW1wYWlnbiBmcm9tIFRvd2VyIDFcbiAgICAgICAgdGhpcy5zY29yZSA9IDA7XG4gICAgICAgIHRoaXMubG9hZExldmVsKDAsIHRydWUpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnQVVESU86IE9GRicgOiAnQVVESU86IE9OJztcbiAgICAgIHRoaXMuYnRuTXV0ZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBtdXRlZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlc2V0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlTd29vc2goKTtcbiAgICAgIHRoaXMubG9hZExldmVsKHRoaXMubGV2ZWxJbmRleCwgdHJ1ZSk7XG4gICAgICB0aGlzLnNob3dUb2FzdCgnVG93ZXIgYmx1ZXByaW50IHJlc2V0LiBEcmFmdCBmcm9tIEZvdW5kYXRpb24gdG8gUm9vZiEnLCAnaW5mbycpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5IaW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy50cmlnZ2VySGludCgpO1xuICAgIH0pO1xuXG4gICAgLy8gR2xvYmFsIFBvaW50ZXIgTW92ZSAvIFVwIGZvciBzbW9vdGggRHJhZy1hbmQtRHJvcFxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChldikgPT4gdGhpcy5vblBvaW50ZXJNb3ZlKGV2KSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIChldikgPT4gdGhpcy5vblBvaW50ZXJVcChldikpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgKCkgPT4gdGhpcy5jYW5jZWxEcmFnKCkpO1xuXG4gICAgLy8gS2V5Ym9hcmQgY29udHJvbHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChldikgPT4ge1xuICAgICAgaWYgKGV2LmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RlZENhcmRJZCA9IG51bGw7XG4gICAgICAgIHRoaXMuY2FuY2VsRHJhZygpO1xuICAgICAgICB0aGlzLnJlbmRlclRyYXkoKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYua2V5ID09PSAnbScgfHwgZXYua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy5idG5NdXRlLmNsaWNrKCk7XG4gICAgICB9IGVsc2UgaWYgKChldi5rZXkgPT09ICdFbnRlcicgfHwgZXYua2V5ID09PSAnICcpICYmIHRoaXMucGhhc2UgPT09ICd0aXRsZScpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc3RhcnRGcm9tVGl0bGUoKTtcbiAgICAgIH0gZWxzZSBpZiAoXG4gICAgICAgIChldi5rZXkgPT09ICdFbnRlcicgfHwgZXYua2V5ID09PSAnICcpICYmXG4gICAgICAgICh0aGlzLnBoYXNlID09PSAnbGV2ZWxfY29tcGxldGUnIHx8IHRoaXMucGhhc2UgPT09ICdhbGxfY29tcGxldGUnKVxuICAgICAgKSB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYnRuTmV4dFRvd2VyLmNsaWNrKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4ge1xuICAgICAgdGhpcy5yZW5kZXJlci5yZXNpemUoKTtcbiAgICAgIHRoaXMuc3luY0NhbnZhc0xheW91dCgpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgdG93ZXJTdGFnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3dlci1zdGFnZScpO1xuICAgIHRvd2VyU3RhZ2U/LmFkZEV2ZW50TGlzdGVuZXIoJ3Njcm9sbCcsICgpID0+IHRoaXMuc3luY0NhbnZhc0xheW91dCgpLCB7IHBhc3NpdmU6IHRydWUgfSk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRMZXZlbChpbmRleDogbnVtYmVyLCBlbnRlclBsYXlpbmc6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBzYWZlSW5kZXggPSAoKGluZGV4ICUgVE9XRVJfQkxVRVBSSU5UUy5sZW5ndGgpICsgVE9XRVJfQkxVRVBSSU5UUy5sZW5ndGgpICUgVE9XRVJfQkxVRVBSSU5UUy5sZW5ndGg7XG4gICAgdGhpcy5sZXZlbEluZGV4ID0gc2FmZUluZGV4O1xuICAgIHRoaXMuYmx1ZXByaW50ID0gVE9XRVJfQkxVRVBSSU5UU1tzYWZlSW5kZXhdO1xuICAgIHRoaXMudHJheUNhcmRzID0gc2h1ZmZsZUNhcmRzKHRoaXMuYmx1ZXByaW50LmNhcmRzLCAxMDA5ICsgc2FmZUluZGV4ICogMzEzKTtcbiAgICB0aGlzLnBsYWNlZFNsb3RzID0ge307XG4gICAgdGhpcy5zZWxlY3RlZENhcmRJZCA9IG51bGw7XG4gICAgdGhpcy5hdHRlbXB0cyA9IDA7XG4gICAgdGhpcy5taXN0YWtlcyA9IDA7XG4gICAgdGhpcy5oaW50U2xvdElkID0gbnVsbDtcblxuICAgIGlmIChlbnRlclBsYXlpbmcpIHtcbiAgICAgIHRoaXMucGhhc2UgPSAncGxheWluZyc7XG4gICAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY29tcGxldGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy51aVJvb3QuY2xhc3NMaXN0LnJlbW92ZSgndWktaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJBbGwoKTtcbiAgICB0aGlzLnVwZGF0ZVdpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckFsbCgpOiB2b2lkIHtcbiAgICB0aGlzLnJlbmRlckh1ZCgpO1xuICAgIHRoaXMucmVuZGVyVG93ZXIoKTtcbiAgICB0aGlzLnJlbmRlclRyYXkoKTtcbiAgICB0aGlzLnN5bmNSZW5kZXJlclN0YXRlKCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMuc3luY0NhbnZhc0xheW91dCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IGxvY2tlZENvdW50ID0gT2JqZWN0LmtleXModGhpcy5wbGFjZWRTbG90cykubGVuZ3RoO1xuICAgIHRoaXMuaHVkVG93ZXJDb2RlLnRleHRDb250ZW50ID0gdGhpcy5ibHVlcHJpbnQuY29kZTtcbiAgICB0aGlzLmh1ZFRvd2VyVGl0bGUudGV4dENvbnRlbnQgPSB0aGlzLmJsdWVwcmludC50aXRsZTtcbiAgICB0aGlzLmh1ZExldmVsLnRleHRDb250ZW50ID0gYCR7dGhpcy5sZXZlbEluZGV4ICsgMX0vJHtUT1dFUl9CTFVFUFJJTlRTLmxlbmd0aH1gO1xuICAgIHRoaXMuaHVkUHJvZ3Jlc3MudGV4dENvbnRlbnQgPSBgJHtsb2NrZWRDb3VudH0vOWA7XG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNjb3JlKTtcbiAgICB0aGlzLnRyYXlDb3VudC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnRyYXlDYXJkcy5sZW5ndGgpO1xuICB9XG5cbiAgcHJpdmF0ZSBpc0Zsb29yTG9ja2VkKGZsb29yOiAxIHwgMiB8IDMgfCA0IHwgNSk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHNwZWMgPSB0aGlzLmJsdWVwcmludC5mbG9vcnMuZmluZCgoZikgPT4gZi5mbG9vciA9PT0gZmxvb3IpO1xuICAgIGlmICghc3BlYykgcmV0dXJuIGZhbHNlO1xuICAgIHJldHVybiBzcGVjLnNsb3RzLmV2ZXJ5KChzKSA9PiBCb29sZWFuKHRoaXMucGxhY2VkU2xvdHNbcy5pZF0pKTtcbiAgfVxuXG4gIHByaXZhdGUgaXNUb3dlckNvbXBsZXRlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiBPYmplY3Qua2V5cyh0aGlzLnBsYWNlZFNsb3RzKS5sZW5ndGggPj0gOTtcbiAgfVxuXG4gIHByaXZhdGUgZm9ybWF0Q2FyZFRleHRIdG1sKGNhcmQ6IE91dGxpbmVDYXJkKTogc3RyaW5nIHtcbiAgICBjb25zdCBlc2MgPSAoczogc3RyaW5nKSA9PlxuICAgICAgcy5yZXBsYWNlKC8mL2csICcmYW1wOycpLnJlcGxhY2UoLzwvZywgJyZsdDsnKS5yZXBsYWNlKC8+L2csICcmZ3Q7Jyk7XG4gICAgbGV0IGh0bWwgPSBlc2MoY2FyZC50ZXh0KTtcbiAgICBpZiAoY2FyZC5raW5kID09PSAndGhlc2lzJyAmJiBjYXJkLnRoZXNpc1Byb25ncykge1xuICAgICAgZm9yIChjb25zdCBwIG9mIGNhcmQudGhlc2lzUHJvbmdzKSB7XG4gICAgICAgIGNvbnN0IGVzY2FwZWRQaHJhc2UgPSBlc2MocC5waHJhc2UpO1xuICAgICAgICBodG1sID0gaHRtbC5yZXBsYWNlKFxuICAgICAgICAgIGVzY2FwZWRQaHJhc2UsXG4gICAgICAgICAgYDxzcGFuIGNsYXNzPVwicHJvbmctaGwgcCR7cC5wcm9uZ31cIj4ke2VzY2FwZWRQaHJhc2V9PC9zcGFuPmAsXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBodG1sO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUb3dlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjb21wbGV0ZSA9IHRoaXMuaXNUb3dlckNvbXBsZXRlKCk7XG4gICAgdGhpcy50b3dlckZyYW1lLmlubmVySFRNTCA9ICcnO1xuXG4gICAgZm9yIChjb25zdCBmbG9vclNwZWMgb2YgdGhpcy5ibHVlcHJpbnQuZmxvb3JzKSB7XG4gICAgICBjb25zdCBmbG9vckxvY2tlZCA9IHRoaXMuaXNGbG9vckxvY2tlZChmbG9vclNwZWMuZmxvb3IpO1xuICAgICAgY29uc3Qgcm93ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICByb3cuY2xhc3NOYW1lID0gJ2Zsb29yLXJvdyc7XG4gICAgICByb3cuZGF0YXNldC5mbG9vciA9IFN0cmluZyhmbG9vclNwZWMuZmxvb3IpO1xuICAgICAgaWYgKGZsb29yU3BlYy5wcm9uZykge1xuICAgICAgICByb3cuZGF0YXNldC5wcm9uZyA9IFN0cmluZyhmbG9vclNwZWMucHJvbmcpO1xuICAgICAgfVxuICAgICAgaWYgKGZsb29yTG9ja2VkKSByb3cuY2xhc3NMaXN0LmFkZCgnZmxvb3ItbG9ja2VkJyk7XG4gICAgICBpZiAoY29tcGxldGUpIHJvdy5jbGFzc0xpc3QuYWRkKCd0b3dlci1jb21wbGV0ZScpO1xuXG4gICAgICAvLyBDYWJsZSB0ZXJtaW5hbCBub2RlIG9uIEJvZHkgZmxvb3JzXG4gICAgICBpZiAoZmxvb3JTcGVjLnByb25nKSB7XG4gICAgICAgIGNvbnN0IG5vZGUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgY29uc3QgdG9waWNTbG90SWQgPSBgdG9waWNfJHtmbG9vclNwZWMucHJvbmd9YCBhcyBTbG90Um9sZTtcbiAgICAgICAgY29uc3QgaXNMaXQgPSBCb29sZWFuKHRoaXMucGxhY2VkU2xvdHMudGhlc2lzICYmIHRoaXMucGxhY2VkU2xvdHNbdG9waWNTbG90SWRdKTtcbiAgICAgICAgbm9kZS5jbGFzc05hbWUgPSBgY2FibGUtbm9kZSBwJHtmbG9vclNwZWMucHJvbmd9JHtpc0xpdCA/ICcgbGl0JyA6ICcnfWA7XG4gICAgICAgIHJvdy5hcHBlbmRDaGlsZChub2RlKTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgaGVhZGVyID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBoZWFkZXIuY2xhc3NOYW1lID0gJ2Zsb29yLWhlYWRlcic7XG5cbiAgICAgIGNvbnN0IGxhYmVsV3JhcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgbGFiZWxXcmFwLmNsYXNzTmFtZSA9ICdmbG9vci1sYWJlbCc7XG4gICAgICBsYWJlbFdyYXAuaW5uZXJIVE1MID0gYDxzcGFuPiR7Zmxvb3JTcGVjLnRpdGxlfTwvc3Bhbj48c3BhbiBjbGFzcz1cInByb25nLWJhZGdlICR7Zmxvb3JTcGVjLmJhZGdlQ2xhc3N9XCI+JHtmbG9vclNwZWMuYmFkZ2VUZXh0fTwvc3Bhbj5gO1xuXG4gICAgICBjb25zdCBzdGF0dXMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHN0YXR1cy5jbGFzc05hbWUgPSAnZmxvb3Itc3RhdHVzJztcbiAgICAgIHN0YXR1cy50ZXh0Q29udGVudCA9IGZsb29yTG9ja2VkID8gJ0xPQ0tFRCBcdTI3MTMnIDogYCR7Zmxvb3JTcGVjLmVsZXZhdGlvbn1gO1xuXG4gICAgICBoZWFkZXIuYXBwZW5kQ2hpbGQobGFiZWxXcmFwKTtcbiAgICAgIGhlYWRlci5hcHBlbmRDaGlsZChzdGF0dXMpO1xuICAgICAgcm93LmFwcGVuZENoaWxkKGhlYWRlcik7XG5cbiAgICAgIGNvbnN0IHNsb3RzR3JpZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgc2xvdHNHcmlkLmNsYXNzTmFtZSA9IGBzbG90cy1ncmlkICR7Zmxvb3JTcGVjLnNsb3RzLmxlbmd0aCA9PT0gMSA/ICdvbmUtY29sJyA6ICd0d28tY29sJ31gO1xuXG4gICAgICBmb3IgKGNvbnN0IHNsb3RTcGVjIG9mIGZsb29yU3BlYy5zbG90cykge1xuICAgICAgICBjb25zdCBwbGFjZWQgPSB0aGlzLnBsYWNlZFNsb3RzW3Nsb3RTcGVjLmlkXTtcbiAgICAgICAgY29uc3Qgc2xvdEVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIHNsb3RFbC5jbGFzc05hbWUgPSAnc2xvdC1ib3gnO1xuICAgICAgICBzbG90RWwuZGF0YXNldC5zbG90ID0gc2xvdFNwZWMuaWQ7XG4gICAgICAgIGlmIChzbG90U3BlYy5wcm9uZykge1xuICAgICAgICAgIHNsb3RFbC5kYXRhc2V0LnByb25nID0gU3RyaW5nKHNsb3RTcGVjLnByb25nKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAocGxhY2VkKSB7XG4gICAgICAgICAgc2xvdEVsLmNsYXNzTGlzdC5hZGQoJ2xvY2tlZCcpO1xuICAgICAgICAgIHNsb3RFbC5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2xvdC1jYXJkLXRhZ1wiPiR7c2xvdFNwZWMubGFiZWx9IFx1MDBCNyBMT0NLRUQ8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzbG90LWNhcmQtdGV4dFwiPiR7dGhpcy5mb3JtYXRDYXJkVGV4dEh0bWwocGxhY2VkKX08L2Rpdj5cbiAgICAgICAgICBgO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGlmICh0aGlzLmhpbnRTbG90SWQgPT09IHNsb3RTcGVjLmlkKSB7XG4gICAgICAgICAgICBzbG90RWwuY2xhc3NMaXN0LmFkZCgnaGludC1wdWxzZScpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBzbG90RWwuaW5uZXJIVE1MID0gYFxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNsb3QtcGxhY2Vob2xkZXItdGl0bGVcIj4ke3Nsb3RTcGVjLmxhYmVsfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNsb3QtcGxhY2Vob2xkZXItc3ViXCI+JHtzbG90U3BlYy5wbGFjZWhvbGRlcn08L2Rpdj5cbiAgICAgICAgICBgO1xuICAgICAgICAgIHNsb3RFbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICAgIGlmICh0aGlzLnBoYXNlICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgICAgICAgIGlmICh0aGlzLnNlbGVjdGVkQ2FyZElkKSB7XG4gICAgICAgICAgICAgIHRoaXMuYXR0ZW1wdFBsYWNlbWVudCh0aGlzLnNlbGVjdGVkQ2FyZElkLCBzbG90U3BlYy5pZCk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICAgICAgICB0aGlzLnNob3dUb2FzdChgU2VsZWN0IGFuIG91dGxpbmUgY2FyZCBmcm9tIHRoZSBEcmFmdGluZyBUcmF5LCB0aGVuIHRhcCAke3Nsb3RTcGVjLmxhYmVsfS5gLCAnaW5mbycpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICAgIHNsb3RzR3JpZC5hcHBlbmRDaGlsZChzbG90RWwpO1xuICAgICAgfVxuXG4gICAgICByb3cuYXBwZW5kQ2hpbGQoc2xvdHNHcmlkKTtcbiAgICAgIHRoaXMudG93ZXJGcmFtZS5hcHBlbmRDaGlsZChyb3cpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVHJheSgpOiB2b2lkIHtcbiAgICB0aGlzLnRyYXlDYXJkc0VsLmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMudHJheUNvdW50LnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMudHJheUNhcmRzLmxlbmd0aCk7XG5cbiAgICBpZiAodGhpcy50cmF5Q2FyZHMubGVuZ3RoID09PSAwKSB7XG4gICAgICBjb25zdCBlbXB0eSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgZW1wdHkuY2xhc3NOYW1lID0gJ3Nsb3QtcGxhY2Vob2xkZXItc3ViJztcbiAgICAgIGVtcHR5LnN0eWxlLnBhZGRpbmcgPSAnMTZweCA4cHgnO1xuICAgICAgZW1wdHkuc3R5bGUudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBlbXB0eS50ZXh0Q29udGVudCA9ICdBbGwgb3V0bGluZSBjYXJkcyBwbGFjZWQhJztcbiAgICAgIHRoaXMudHJheUNhcmRzRWwuYXBwZW5kQ2hpbGQoZW1wdHkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgY2FyZCBvZiB0aGlzLnRyYXlDYXJkcykge1xuICAgICAgY29uc3QgZWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGVsLmNsYXNzTmFtZSA9ICdvdXRsaW5lLWNhcmQnO1xuICAgICAgZWwuZGF0YXNldC5jYXJkSWQgPSBjYXJkLmlkO1xuICAgICAgaWYgKHRoaXMuc2VsZWN0ZWRDYXJkSWQgPT09IGNhcmQuaWQpIHtcbiAgICAgICAgZWwuY2xhc3NMaXN0LmFkZCgnc2VsZWN0ZWQnKTtcbiAgICAgIH1cbiAgICAgIGVsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImNhcmQtbWV0YVwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FyZC1jb2RlXCI+JHtjYXJkLmNvZGV9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FyZC1ncmlwXCI+RFJBRyAvIFRBUDwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLWJvZHlcIj4ke2NhcmQudGV4dH08L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGV2KSA9PiB0aGlzLm9uQ2FyZFBvaW50ZXJEb3duKGV2LCBjYXJkLCBlbCkpO1xuICAgICAgdGhpcy50cmF5Q2FyZHNFbC5hcHBlbmRDaGlsZChlbCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvbkNhcmRQb2ludGVyRG93bihldjogUG9pbnRlckV2ZW50LCBjYXJkOiBPdXRsaW5lQ2FyZCwgZWw6IEhUTUxFbGVtZW50KTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmIChldi5idXR0b24gIT09IDAgJiYgZXYucG9pbnRlclR5cGUgPT09ICdtb3VzZScpIHJldHVybjtcblxuICAgIHZvaWQgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuZHJhZ2dpbmdDYXJkSWQgPSBjYXJkLmlkO1xuICAgIHRoaXMuZHJhZ1N0YXJ0WCA9IGV2LmNsaWVudFg7XG4gICAgdGhpcy5kcmFnU3RhcnRZID0gZXYuY2xpZW50WTtcbiAgICB0aGlzLmlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgICBlbC5zZXRQb2ludGVyQ2FwdHVyZT8uKGV2LnBvaW50ZXJJZCk7XG4gIH1cblxuICBwcml2YXRlIG9uUG9pbnRlck1vdmUoZXY6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5kcmFnZ2luZ0NhcmRJZCkgcmV0dXJuO1xuICAgIGNvbnN0IGR4ID0gZXYuY2xpZW50WCAtIHRoaXMuZHJhZ1N0YXJ0WDtcbiAgICBjb25zdCBkeSA9IGV2LmNsaWVudFkgLSB0aGlzLmRyYWdTdGFydFk7XG5cbiAgICBpZiAoIXRoaXMuaXNEcmFnZ2luZyAmJiBNYXRoLmh5cG90KGR4LCBkeSkgPiA4KSB7XG4gICAgICB0aGlzLmlzRHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgY29uc3QgY2FyZCA9IHRoaXMudHJheUNhcmRzLmZpbmQoKGMpID0+IGMuaWQgPT09IHRoaXMuZHJhZ2dpbmdDYXJkSWQpO1xuICAgICAgaWYgKGNhcmQpIHtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5U3dvb3NoKCk7XG4gICAgICAgIHRoaXMuZHJhZ0dob3N0LnRleHRDb250ZW50ID0gY2FyZC50ZXh0O1xuICAgICAgICB0aGlzLmRyYWdHaG9zdC5zdHlsZS5kaXNwbGF5ID0gJ2Jsb2NrJztcbiAgICAgICAgY29uc3Qgc3JjRWwgPSB0aGlzLnRyYXlDYXJkc0VsLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KGBbZGF0YS1jYXJkLWlkPVwiJHtjYXJkLmlkfVwiXWApO1xuICAgICAgICBzcmNFbD8uY2xhc3NMaXN0LmFkZCgnZHJhZ2dpbmctc291cmNlJyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuaXNEcmFnZ2luZykge1xuICAgICAgdGhpcy5kcmFnR2hvc3Quc3R5bGUubGVmdCA9IGAke2V2LmNsaWVudFh9cHhgO1xuICAgICAgdGhpcy5kcmFnR2hvc3Quc3R5bGUudG9wID0gYCR7ZXYuY2xpZW50WX1weGA7XG4gICAgICB0aGlzLnVwZGF0ZUhvdmVyZWRTbG90KGV2LmNsaWVudFgsIGV2LmNsaWVudFkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb25Qb2ludGVyVXAoZXY6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5kcmFnZ2luZ0NhcmRJZCkgcmV0dXJuO1xuICAgIGNvbnN0IGNhcmRJZCA9IHRoaXMuZHJhZ2dpbmdDYXJkSWQ7XG5cbiAgICBpZiAodGhpcy5pc0RyYWdnaW5nKSB7XG4gICAgICBjb25zdCBzbG90RWwgPSB0aGlzLmZpbmRTbG90QXRQb2ludChldi5jbGllbnRYLCBldi5jbGllbnRZKTtcbiAgICAgIHRoaXMuY2FuY2VsRHJhZygpO1xuICAgICAgaWYgKHNsb3RFbCAmJiBzbG90RWwuZGF0YXNldC5zbG90ICYmICFzbG90RWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdsb2NrZWQnKSkge1xuICAgICAgICB0aGlzLmF0dGVtcHRQbGFjZW1lbnQoY2FyZElkLCBzbG90RWwuZGF0YXNldC5zbG90IGFzIFNsb3RSb2xlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc291bmQucGxheVN3b29zaCgpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBUcmVhdCBhcyB0YXAvY2xpY2sgdG8gc2VsZWN0XG4gICAgICB0aGlzLmNhbmNlbERyYWcoKTtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNlbGVjdGVkQ2FyZElkID0gdGhpcy5zZWxlY3RlZENhcmRJZCA9PT0gY2FyZElkID8gbnVsbCA6IGNhcmRJZDtcbiAgICAgIHRoaXMucmVuZGVyVHJheSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2FuY2VsRHJhZygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5kcmFnZ2luZ0NhcmRJZCkge1xuICAgICAgY29uc3Qgc3JjRWwgPSB0aGlzLnRyYXlDYXJkc0VsLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KGBbZGF0YS1jYXJkLWlkPVwiJHt0aGlzLmRyYWdnaW5nQ2FyZElkfVwiXWApO1xuICAgICAgc3JjRWw/LmNsYXNzTGlzdC5yZW1vdmUoJ2RyYWdnaW5nLXNvdXJjZScpO1xuICAgIH1cbiAgICB0aGlzLmRyYWdnaW5nQ2FyZElkID0gbnVsbDtcbiAgICB0aGlzLmlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmRyYWdHaG9zdC5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuICAgIGlmICh0aGlzLmhvdmVyZWRTbG90RWwpIHtcbiAgICAgIHRoaXMuaG92ZXJlZFNsb3RFbC5jbGFzc0xpc3QucmVtb3ZlKCdkcm9wLWhvdmVyJyk7XG4gICAgICB0aGlzLmhvdmVyZWRTbG90RWwgPSBudWxsO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluZFNsb3RBdFBvaW50KHg6IG51bWJlciwgeTogbnVtYmVyKTogSFRNTEVsZW1lbnQgfCBudWxsIHtcbiAgICBjb25zdCBlbHMgPSBkb2N1bWVudC5lbGVtZW50c0Zyb21Qb2ludCh4LCB5KTtcbiAgICBmb3IgKGNvbnN0IGVsIG9mIGVscykge1xuICAgICAgY29uc3Qgc2xvdCA9IChlbCBhcyBIVE1MRWxlbWVudCkuY2xvc2VzdD8uKCcuc2xvdC1ib3gnKSBhcyBIVE1MRWxlbWVudCB8IG51bGw7XG4gICAgICBpZiAoc2xvdCkgcmV0dXJuIHNsb3Q7XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIb3ZlcmVkU2xvdCh4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNsb3QgPSB0aGlzLmZpbmRTbG90QXRQb2ludCh4LCB5KTtcbiAgICBpZiAodGhpcy5ob3ZlcmVkU2xvdEVsICYmIHRoaXMuaG92ZXJlZFNsb3RFbCAhPT0gc2xvdCkge1xuICAgICAgdGhpcy5ob3ZlcmVkU2xvdEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2Ryb3AtaG92ZXInKTtcbiAgICB9XG4gICAgaWYgKHNsb3QgJiYgIXNsb3QuY2xhc3NMaXN0LmNvbnRhaW5zKCdsb2NrZWQnKSkge1xuICAgICAgc2xvdC5jbGFzc0xpc3QuYWRkKCdkcm9wLWhvdmVyJyk7XG4gICAgICB0aGlzLmhvdmVyZWRTbG90RWwgPSBzbG90O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmhvdmVyZWRTbG90RWwgPSBudWxsO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBhdHRlbXB0UGxhY2VtZW50KGNhcmRJZDogc3RyaW5nLCBzbG90SWQ6IFNsb3RSb2xlKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLnBsYWNlZFNsb3RzW3Nsb3RJZF0pIHJldHVybiBmYWxzZTtcblxuICAgIGNvbnN0IGNhcmRJbmRleCA9IHRoaXMudHJheUNhcmRzLmZpbmRJbmRleCgoYykgPT4gYy5pZCA9PT0gY2FyZElkKTtcbiAgICBpZiAoY2FyZEluZGV4IDwgMCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgY29uc3QgY2FyZCA9IHRoaXMudHJheUNhcmRzW2NhcmRJbmRleF07XG4gICAgdGhpcy5hdHRlbXB0cyArPSAxO1xuXG4gICAgY29uc3Qgc2xvdEVsID0gdGhpcy50b3dlckZyYW1lLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KGAuc2xvdC1ib3hbZGF0YS1zbG90PVwiJHtzbG90SWR9XCJdYCk7XG4gICAgY29uc3QgZmxvb3JFbCA9IHNsb3RFbD8uY2xvc2VzdDxIVE1MRWxlbWVudD4oJy5mbG9vci1yb3cnKTtcbiAgICBjb25zdCByZWN0ID0gc2xvdEVsPy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBmeCA9IHJlY3QgPyByZWN0LmxlZnQgKyByZWN0LndpZHRoICogMC41IDogd2luZG93LmlubmVyV2lkdGggKiAwLjM1O1xuICAgIGNvbnN0IGZ5ID0gcmVjdCA/IHJlY3QudG9wICsgcmVjdC5oZWlnaHQgKiAwLjUgOiB3aW5kb3cuaW5uZXJIZWlnaHQgKiAwLjU7XG5cbiAgICBpZiAoY2FyZC50YXJnZXRTbG90ID09PSBzbG90SWQpIHtcbiAgICAgIC8vIENvcnJlY3QgcGxhY2VtZW50IVxuICAgICAgdGhpcy5wbGFjZWRTbG90c1tzbG90SWRdID0gY2FyZDtcbiAgICAgIHRoaXMudHJheUNhcmRzLnNwbGljZShjYXJkSW5kZXgsIDEpO1xuICAgICAgdGhpcy5zZWxlY3RlZENhcmRJZCA9IG51bGw7XG4gICAgICB0aGlzLmhpbnRTbG90SWQgPSBudWxsO1xuICAgICAgdGhpcy5zY29yZSArPSAxMjA7XG5cbiAgICAgIC8vIERldGVybWluZSBzcGFyayBjb2xvciAmIHdoZXRoZXIgYSB0aGVzaXMtdG8tdG9waWMgY2FibGUganVzdCBpbGx1bWluYXRlZFxuICAgICAgY29uc3Qgc3BhcmtDb2xvciA9IGNhcmQucHJvbmcgPyBQUk9OR19IRVhbY2FyZC5wcm9uZ10gOiAnIzIyZDNlZSc7XG4gICAgICBjb25zdCBjYWJsZUp1c3RMaXQgPVxuICAgICAgICAoY2FyZC5raW5kID09PSAndGhlc2lzJyAmJlxuICAgICAgICAgIChCb29sZWFuKHRoaXMucGxhY2VkU2xvdHMudG9waWNfMSkgfHxcbiAgICAgICAgICAgIEJvb2xlYW4odGhpcy5wbGFjZWRTbG90cy50b3BpY18yKSB8fFxuICAgICAgICAgICAgQm9vbGVhbih0aGlzLnBsYWNlZFNsb3RzLnRvcGljXzMpKSkgfHxcbiAgICAgICAgKGNhcmQua2luZCA9PT0gJ3RvcGljJyAmJiBCb29sZWFuKHRoaXMucGxhY2VkU2xvdHMudGhlc2lzKSk7XG5cbiAgICAgIHRoaXMuc291bmQucGxheVNuYXAoKTtcbiAgICAgIGlmIChjYWJsZUp1c3RMaXQpIHtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5Q2FibGUoKTtcbiAgICAgIH1cbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTQpO1xuICAgICAgdGhpcy5yZW5kZXJlci5lbWl0U25hcFNwYXJrcyhmeCwgZnksIHNwYXJrQ29sb3IpO1xuXG4gICAgICBpZiAoY2FyZC5raW5kID09PSAndGhlc2lzJykge1xuICAgICAgICB0aGlzLnNob3dUb2FzdCgnMy1Qcm9uZyBUaGVzaXMgbG9ja2VkISBGb2xsb3cgdGhlIEFtYmVyLCBFbWVyYWxkLCBhbmQgVmlvbGV0IGd1aWRlIGNhYmxlcy4nLCAnc3VjY2VzcycpO1xuICAgICAgfSBlbHNlIGlmIChjYWJsZUp1c3RMaXQgJiYgY2FyZC5wcm9uZykge1xuICAgICAgICB0aGlzLnNob3dUb2FzdChgUHJvbmcgJHtjYXJkLnByb25nfSBndWlkZSBjYWJsZSBpbGx1bWluYXRlZCEgTm93IGxpbmsgbWF0Y2hpbmcgRXZpZGVuY2UuYCwgJ3N1Y2Nlc3MnKTtcbiAgICAgIH0gZWxzZSBpZiAoY2FyZC5raW5kID09PSAnY29uY2x1c2lvbl9zeW50aGVzaXMnKSB7XG4gICAgICAgIHRoaXMuc2hvd1RvYXN0KCdTeW50aGVzaXMgQ29uY2x1c2lvbiB2ZXJpZmllZCEgUm9vZiBzdHJ1Y3R1cmUgbG9ja2VkLicsICdzdWNjZXNzJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNob3dUb2FzdCgnU3RydWN0dXJhbCBjYXJkIGxvY2tlZCBpbiEnLCAnc3VjY2VzcycpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnJlbmRlckFsbCgpO1xuXG4gICAgICBpZiAodGhpcy5pc1Rvd2VyQ29tcGxldGUoKSkge1xuICAgICAgICB0aGlzLm9uVG93ZXJDb21wbGV0ZWQoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudXBkYXRlV2luZG93U3RhdGUoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIC8vIFdyb25nIHBsYWNlbWVudCAtPiBzaGFrZSBmbG9vciwgam9sdGluZyBidXp6ZXIsIHBhcGVyIHN3b29zaCByZWplY3QgYmFjayB0byB0cmF5XG4gICAgdGhpcy5taXN0YWtlcyArPSAxO1xuICAgIHRoaXMuc2NvcmUgPSBNYXRoLm1heCgwLCB0aGlzLnNjb3JlIC0gMjUpO1xuICAgIHRoaXMuc291bmQucGxheUJ1enplcigpO1xuICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHRoaXMuc291bmQucGxheVN3b29zaCgpLCAxMzApO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oWzIyLCAzNSwgMjJdKTtcbiAgICB0aGlzLnJlbmRlcmVyLmVtaXRSZWplY3RTcGFya3MoZngsIGZ5KTtcblxuICAgIGlmIChmbG9vckVsKSB7XG4gICAgICBmbG9vckVsLmNsYXNzTGlzdC5yZW1vdmUoJ3NoYWtlJyk7XG4gICAgICB2b2lkIGZsb29yRWwub2Zmc2V0V2lkdGg7XG4gICAgICBmbG9vckVsLmNsYXNzTGlzdC5hZGQoJ3NoYWtlJyk7XG4gICAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiBmbG9vckVsLmNsYXNzTGlzdC5yZW1vdmUoJ3NoYWtlJyksIDQ2MCk7XG4gICAgfVxuXG4gICAgY29uc3QgY2FyZEVsID0gdGhpcy50cmF5Q2FyZHNFbC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PihgW2RhdGEtY2FyZC1pZD1cIiR7Y2FyZElkfVwiXWApO1xuICAgIGlmIChjYXJkRWwpIHtcbiAgICAgIGNhcmRFbC5jbGFzc0xpc3QucmVtb3ZlKCdyZWplY3RlZC1mbGFzaCcpO1xuICAgICAgdm9pZCBjYXJkRWwub2Zmc2V0V2lkdGg7XG4gICAgICBjYXJkRWwuY2xhc3NMaXN0LmFkZCgncmVqZWN0ZWQtZmxhc2gnKTtcbiAgICB9XG5cbiAgICB0aGlzLnNlbGVjdGVkQ2FyZElkID0gbnVsbDtcbiAgICB0aGlzLnJlbmRlckh1ZCgpO1xuICAgIHRoaXMucmVuZGVyVHJheSgpO1xuICAgIHRoaXMuc2hvd1RvYXN0KGdldFJlamVjdGlvblJlYXNvbihjYXJkLCBzbG90SWQpLCAnZXJyb3InKTtcbiAgICB0aGlzLnVwZGF0ZVdpbmRvd1N0YXRlKCk7XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VySGludCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAvLyBJZiBhIGNhcmQgaXMgc2VsZWN0ZWQgYW5kIGhhcyBhIHZhbGlkIHRhcmdldCBzbG90LCBoaWdobGlnaHQgdGhhdCBzbG90XG4gICAgbGV0IGNhcmQgPSB0aGlzLnNlbGVjdGVkQ2FyZElkXG4gICAgICA/IHRoaXMudHJheUNhcmRzLmZpbmQoKGMpID0+IGMuaWQgPT09IHRoaXMuc2VsZWN0ZWRDYXJkSWQgJiYgYy50YXJnZXRTbG90ICE9PSBudWxsKVxuICAgICAgOiB1bmRlZmluZWQ7XG5cbiAgICBpZiAoIWNhcmQpIHtcbiAgICAgIC8vIFBpY2sgbG9naWNhbCBuZXh0IHZhbGlkIGNhcmQ6IHRoZXNpcyAtPiBob29rIC0+IHRvcGljXzEuLjMgLT4gZXZpZGVuY2VfMS4uMyAtPiBjb25jbHVzaW9uXG4gICAgICBjb25zdCBwcmlvcml0eTogU2xvdFJvbGVbXSA9IFtcbiAgICAgICAgJ3RoZXNpcycsXG4gICAgICAgICdob29rJyxcbiAgICAgICAgJ3RvcGljXzEnLFxuICAgICAgICAnZXZpZGVuY2VfMScsXG4gICAgICAgICd0b3BpY18yJyxcbiAgICAgICAgJ2V2aWRlbmNlXzInLFxuICAgICAgICAndG9waWNfMycsXG4gICAgICAgICdldmlkZW5jZV8zJyxcbiAgICAgICAgJ2NvbmNsdXNpb24nLFxuICAgICAgXTtcbiAgICAgIGZvciAoY29uc3Qgc2xvdCBvZiBwcmlvcml0eSkge1xuICAgICAgICBpZiAoIXRoaXMucGxhY2VkU2xvdHNbc2xvdF0pIHtcbiAgICAgICAgICBjYXJkID0gdGhpcy50cmF5Q2FyZHMuZmluZCgoYykgPT4gYy50YXJnZXRTbG90ID09PSBzbG90KTtcbiAgICAgICAgICBpZiAoY2FyZCkgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoIWNhcmQgfHwgIWNhcmQudGFyZ2V0U2xvdCkgcmV0dXJuO1xuXG4gICAgdGhpcy5zZWxlY3RlZENhcmRJZCA9IGNhcmQuaWQ7XG4gICAgdGhpcy5oaW50U2xvdElkID0gY2FyZC50YXJnZXRTbG90O1xuICAgIHRoaXMucmVuZGVyVG93ZXIoKTtcbiAgICB0aGlzLnJlbmRlclRyYXkoKTtcblxuICAgIGNvbnN0IHNlbGVjdGVkRWwgPSB0aGlzLnRyYXlDYXJkc0VsLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KGBbZGF0YS1jYXJkLWlkPVwiJHtjYXJkLmlkfVwiXWApO1xuICAgIHNlbGVjdGVkRWw/LnNjcm9sbEludG9WaWV3KHsgYmVoYXZpb3I6ICdzbW9vdGgnLCBibG9jazogJ25lYXJlc3QnIH0pO1xuICAgIHRoaXMuc2hvd1RvYXN0KGBIaW50OiAke2NhcmQuY29kZX0gZml0cyBpbnRvIHRoZSBoaWdobGlnaHRlZCBnb2xkIHNsb3QhYCwgJ2luZm8nKTtcblxuICAgIGlmICh0aGlzLmhpbnRUaW1lcikgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmhpbnRUaW1lcik7XG4gICAgdGhpcy5oaW50VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmhpbnRTbG90SWQgPSBudWxsO1xuICAgICAgdGhpcy5yZW5kZXJUb3dlcigpO1xuICAgIH0sIDM1MDApO1xuICB9XG5cbiAgcHJpdmF0ZSBvblRvd2VyQ29tcGxldGVkKCk6IHZvaWQge1xuICAgIC8vIFJlbW92ZSBsZWZ0b3ZlciBkaXN0cmFjdG9yIGNhcmQgdmlzdWFsbHkgYWZ0ZXIgbG9ja2luZyBhbGwgOSBzbG90c1xuICAgIHRoaXMuY29tcGxldGVkVG93ZXJzLmFkZCh0aGlzLmJsdWVwcmludC5pZCk7XG4gICAgY29uc3QgYWNjdXJhY3kgPSB0aGlzLmF0dGVtcHRzID4gMCA/IE1hdGgucm91bmQoKCh0aGlzLmF0dGVtcHRzIC0gdGhpcy5taXN0YWtlcykgLyB0aGlzLmF0dGVtcHRzKSAqIDEwMCkgOiAxMDA7XG4gICAgY29uc3QgYm9udXMgPSBNYXRoLnJvdW5kKGFjY3VyYWN5ICogMyk7XG4gICAgdGhpcy5zY29yZSArPSBib251cztcbiAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuXG4gICAgdGhpcy5zb3VuZC5wbGF5Q29tcGxldGUoKTtcbiAgICB0aGlzLnN5bmNSZW5kZXJlclN0YXRlKCk7XG4gICAgdGhpcy5yZW5kZXJIdWQoKTtcblxuICAgIGNvbnN0IGlzTGFzdCA9IHRoaXMubGV2ZWxJbmRleCArIDEgPj0gVE9XRVJfQkxVRVBSSU5UUy5sZW5ndGg7XG4gICAgdGhpcy5waGFzZSA9IGlzTGFzdCA/ICdhbGxfY29tcGxldGUnIDogJ2xldmVsX2NvbXBsZXRlJztcbiAgICB0aGlzLnVwZGF0ZVdpbmRvd1N0YXRlKCk7XG5cbiAgICAvLyBMZXQgdGhlIGdsb3dpbmcgYmx1ZXByaW50IHRyYW5zZm9ybWF0aW9uIHBsYXkgZm9yIDk1MG1zIGJlZm9yZSBzaG93aW5nIG1vZGFsXG4gICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucGhhc2UgIT09ICdsZXZlbF9jb21wbGV0ZScgJiYgdGhpcy5waGFzZSAhPT0gJ2FsbF9jb21wbGV0ZScpIHJldHVybjtcbiAgICAgIHRoaXMuY29tcGxldGVLaWNrZXIudGV4dENvbnRlbnQgPSBpc0xhc3RcbiAgICAgICAgPyAnQUxMIDMgRVNTQVkgVE9XRVJTIENFUlRJRklFRCdcbiAgICAgICAgOiBgJHt0aGlzLmJsdWVwcmludC5jb2RlfSBcdTAwQjcgQ09NUExFVEVgO1xuICAgICAgdGhpcy5jb21wbGV0ZVRpdGxlLnRleHRDb250ZW50ID0gaXNMYXN0ID8gJ01BU1RFUiBBUkNISVRFQ1QhJyA6ICdCTFVFUFJJTlQgSUxMVU1JTkFURUQhJztcbiAgICAgIHRoaXMuY29tcGxldGVEZXNjLnRleHRDb250ZW50ID0gaXNMYXN0XG4gICAgICAgID8gJ1lvdSBlbmdpbmVlcmVkIGFsbCB0aHJlZSA1LXBhcmFncmFwaCBlc3NheSBza3lzY3JhcGVycyB3aXRoIGJhbGFuY2VkIHRoZXNpcyBwcm9uZ3MsIGxpbmtlZCBldmlkZW5jZSwgYW5kIG9yaWdpbmFsIHN5bnRoZXNpcyBjb25jbHVzaW9ucy4nXG4gICAgICAgIDogYFwiJHt0aGlzLmJsdWVwcmludC50aXRsZX1cIiBwYXNzZWQgc3RydWN0dXJhbCByZXZpZXchIEV2ZXJ5IHRoZXNpcyBwcm9uZywgdG9waWMgc2VudGVuY2UsIGV2aWRlbmNlIGxpbmssIGFuZCBjb25jbHVzaW9uIGxvY2tlZCBjbGVhbmx5LmA7XG4gICAgICB0aGlzLmNvbXBsZXRlU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG4gICAgICB0aGlzLmNvbXBsZXRlQWNjdXJhY3kudGV4dENvbnRlbnQgPSBgJHthY2N1cmFjeX0lYDtcbiAgICAgIHRoaXMuY29tcGxldGVUb3dlcnMudGV4dENvbnRlbnQgPSBgJHt0aGlzLmNvbXBsZXRlZFRvd2Vycy5zaXplfS8ke1RPV0VSX0JMVUVQUklOVFMubGVuZ3RofWA7XG4gICAgICB0aGlzLmJ0bk5leHRUb3dlci50ZXh0Q29udGVudCA9IGlzTGFzdCA/ICdEUkFGVCBBR0FJTicgOiAnTkVYVCBCTFVFUFJJTlQnO1xuICAgICAgdGhpcy5jb21wbGV0ZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSwgOTUwKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1RvYXN0KG1lc3NhZ2U6IHN0cmluZywgdmFyaWFudDogJ2Vycm9yJyB8ICdzdWNjZXNzJyB8ICdpbmZvJyk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tUb2FzdC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy5mZWVkYmFja1RvYXN0LmNsYXNzTmFtZSA9IGBzaG93ICR7dmFyaWFudH1gO1xuICAgIGlmICh0aGlzLnRvYXN0VGltZXIpIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50b2FzdFRpbWVyKTtcbiAgICB0aGlzLnRvYXN0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmZlZWRiYWNrVG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgnc2hvdycpO1xuICAgIH0sIDM0MDApO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jUmVuZGVyZXJTdGF0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCB0aGVzaXNMb2NrZWQgPSBCb29sZWFuKHRoaXMucGxhY2VkU2xvdHMudGhlc2lzKTtcbiAgICB0aGlzLnJlbmRlcmVyLnNldFN0YXRlKHtcbiAgICAgIHRoZXNpc0xvY2tlZCxcbiAgICAgIGxpbmtlZFByb25nczoge1xuICAgICAgICAxOiB0aGVzaXNMb2NrZWQgJiYgQm9vbGVhbih0aGlzLnBsYWNlZFNsb3RzLnRvcGljXzEpLFxuICAgICAgICAyOiB0aGVzaXNMb2NrZWQgJiYgQm9vbGVhbih0aGlzLnBsYWNlZFNsb3RzLnRvcGljXzIpLFxuICAgICAgICAzOiB0aGVzaXNMb2NrZWQgJiYgQm9vbGVhbih0aGlzLnBsYWNlZFNsb3RzLnRvcGljXzMpLFxuICAgICAgfSxcbiAgICAgIGxvY2tlZEZsb29yczoge1xuICAgICAgICAxOiB0aGlzLmlzRmxvb3JMb2NrZWQoMSksXG4gICAgICAgIDI6IHRoaXMuaXNGbG9vckxvY2tlZCgyKSxcbiAgICAgICAgMzogdGhpcy5pc0Zsb29yTG9ja2VkKDMpLFxuICAgICAgICA0OiB0aGlzLmlzRmxvb3JMb2NrZWQoNCksXG4gICAgICAgIDU6IHRoaXMuaXNGbG9vckxvY2tlZCg1KSxcbiAgICAgIH0sXG4gICAgICBpc0NvbXBsZXRlOiB0aGlzLmlzVG93ZXJDb21wbGV0ZSgpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jQ2FudmFzTGF5b3V0KCk6IHZvaWQge1xuICAgIHRoaXMucmVuZGVyZXIuc3luY0xheW91dCh0aGlzLnRvd2VyRnJhbWUpO1xuICB9XG5cbiAgcHJpdmF0ZSB0aWNrKHRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKCh0cyAtIHRoaXMubGFzdEZyYW1lVHMpIC8gMTAwMCwgMC4xKTtcbiAgICB0aGlzLmxhc3RGcmFtZVRzID0gdHM7XG4gICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5yZW5kZXJlci5zdGVwKGR0KTtcbiAgICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKCk7XG4gICAgfVxuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKG5leHRUcykgPT4gdGhpcy50aWNrKG5leHRUcykpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRQdWJsaWNTY3JlZW4oKTogR2FtZVNjcmVlbiB7XG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICd0aXRsZScpIHJldHVybiAndGl0bGUnO1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAnYWxsX2NvbXBsZXRlJykgcmV0dXJuICdnYW1lb3Zlcic7XG4gICAgcmV0dXJuICdwbGF5aW5nJztcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlV2luZG93U3RhdGUoKTogdm9pZCB7XG4gICAgaWYgKCF3aW5kb3cuZ2FtZSkgcmV0dXJuO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlID0ge1xuICAgICAgc2NyZWVuOiB0aGlzLmdldFB1YmxpY1NjcmVlbigpLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiBNYXRoLm1heCgwLCA1IC0gdGhpcy5taXN0YWtlcyksXG4gICAgICBsZXZlbEluZGV4OiB0aGlzLmxldmVsSW5kZXgsXG4gICAgICB0b3dlcklkOiB0aGlzLmJsdWVwcmludC5pZCxcbiAgICAgIGxvY2tlZFNsb3RzOiBPYmplY3Qua2V5cyh0aGlzLnBsYWNlZFNsb3RzKS5sZW5ndGgsXG4gICAgICB0b3RhbFNsb3RzOiA5LFxuICAgICAgbWlzdGFrZXM6IHRoaXMubWlzdGFrZXMsXG4gICAgICBwbGF5ZXI6IHsgeDogMCwgeTogT2JqZWN0LmtleXModGhpcy5wbGFjZWRTbG90cykubGVuZ3RoIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgICAgc3RhdGU6IHtcbiAgICAgICAgc2NyZWVuOiB0aGlzLmdldFB1YmxpY1NjcmVlbigpLFxuICAgICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICAgIGxpdmVzOiA1LFxuICAgICAgICBsZXZlbEluZGV4OiB0aGlzLmxldmVsSW5kZXgsXG4gICAgICAgIHRvd2VySWQ6IHRoaXMuYmx1ZXByaW50LmlkLFxuICAgICAgICBsb2NrZWRTbG90czogMCxcbiAgICAgICAgdG90YWxTbG90czogOSxcbiAgICAgICAgbWlzdGFrZXM6IDAsXG4gICAgICAgIHBsYXllcjogeyB4OiAwLCB5OiAwIH0sXG4gICAgICB9LFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBzdGVwRHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMucmVuZGVyZXIuc3RlcChzdGVwRHQpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICB0aGlzLmxhc3RGcmFtZVRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgICB9LFxuICAgICAgc2VsZWN0TGV2ZWw6IChpZHg6IG51bWJlcikgPT4ge1xuICAgICAgICB0aGlzLmxvYWRMZXZlbChpZHgsIHRydWUpO1xuICAgICAgfSxcbiAgICAgIHBsYWNlQ2FyZDogKGNhcmRJZDogc3RyaW5nLCBzbG90SWQ6IFNsb3RSb2xlKSA9PiB0aGlzLmF0dGVtcHRQbGFjZW1lbnQoY2FyZElkLCBzbG90SWQpLFxuICAgICAgZ2V0Q2FyZHM6ICgpID0+IFsuLi50aGlzLnRyYXlDYXJkc10sXG4gICAgfTtcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICB9IGNhdGNoIHtcbiAgICAvLyBGYWxsYmFjayBpZiBmb250cyBBUEkgdW5hdmFpbGFibGVcbiAgfVxuICBuZXcgVGhlc2lzVG93ZXJHYW1lKCk7XG59XG5cbnZvaWQgYm9vdCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxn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
