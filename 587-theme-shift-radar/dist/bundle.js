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
  var TRACKS = {
    bgm: "assets/audio/bgm_editorial.mp3",
    click: "assets/audio/sfx_click.wav",
    pin: "assets/audio/sfx_pin.wav",
    wrong: "assets/audio/sfx_wrong.wav",
    actComplete: "assets/audio/sfx_act_complete.wav",
    victory: "assets/audio/sfx_victory.wav"
  };
  var GameAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "theme_shift_radar_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      try {
        await this.mgr.load(TRACKS);
        this.loaded = true;
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.loaded) {
        void this.preload().then(() => {
          if (!this.bgmStarted && !this.mgr.isMuted()) {
            this.bgmStarted = true;
            this.mgr.playBgm("bgm", { loop: true, fadeMs: 600 });
          }
        });
        return;
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, fadeMs: 600 });
      }
    }
    playClick() {
      this.mgr.unlock();
      this.mgr.playSfx("click", { volume: 0.55, jitter: 0.04 });
    }
    playPin() {
      this.mgr.unlock();
      this.mgr.playSfx("pin", { volume: 0.72, jitter: 0.02 });
    }
    playWrong() {
      this.mgr.unlock();
      this.mgr.playSfx("wrong", { volume: 0.65 });
    }
    playActComplete() {
      this.mgr.unlock();
      this.mgr.playSfx("actComplete", { volume: 0.75 });
    }
    playVictory() {
      this.mgr.unlock();
      this.mgr.playSfx("victory", { volume: 0.8 });
    }
    toggleMute() {
      const muted = this.mgr.toggleMute();
      if (!muted && !this.bgmStarted && this.loaded) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, fadeMs: 300 });
      }
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/radarCanvas.ts
  var ACT_COLORS = {
    1: {
      main: "#f59e0b",
      glow: "rgba(245, 158, 11, 0.55)",
      soft: "rgba(245, 158, 11, 0.10)",
      name: "ACT I \xB7 TESTED"
    },
    2: {
      main: "#fb7185",
      glow: "rgba(251, 113, 133, 0.55)",
      soft: "rgba(251, 113, 133, 0.10)",
      name: "ACT II \xB7 FRACTURED"
    },
    3: {
      main: "#38bdf8",
      glow: "rgba(56, 189, 248, 0.58)",
      soft: "rgba(56, 189, 248, 0.11)",
      name: "ACT III \xB7 TRANSFORMED"
    }
  };
  var RadarCanvas = class {
    canvas;
    ctx;
    bgImage;
    bgReady = false;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    cx = 400;
    cy = 360;
    radius = 210;
    nodePoints = [];
    sparks = [];
    motes = [];
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not acquire 2D context for radar canvas");
      }
      this.ctx = ctx;
      this.bgImage = new Image();
      this.bgImage.onload = () => {
        this.bgReady = true;
      };
      this.bgImage.src = "assets/backgrounds/editorial_desk.png";
      this.initMotes();
      this.resize();
    }
    initMotes() {
      this.motes = [];
      for (let i = 0; i < 28; i++) {
        this.motes.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 8e-3,
          vy: -4e-3 - Math.random() * 8e-3,
          r: 1 + Math.random() * 1.8,
          alpha: 0.15 + Math.random() * 0.35,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
      this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
    }
    emitBurst(chapterNumber, act, count = 22) {
      const pt = this.nodePoints.find((n) => n.chapterNumber === chapterNumber);
      if (!pt) return;
      const palette = [ACT_COLORS[act].main, "#fde68a", "#e0f2fe", "#ffffff"];
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.35;
        const spd = 48 + Math.random() * 135;
        this.sparks.push({
          x: pt.x,
          y: pt.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.45,
          size: 2 + Math.random() * 2.8,
          color: palette[i % palette.length]
        });
      }
    }
    getNodePoints() {
      return this.nodePoints;
    }
    getActiveTargetNode(activeChapterIndex) {
      return this.nodePoints[activeChapterIndex] ?? null;
    }
    hitTestNode(x, y, hitRadius = 28) {
      let best = null;
      let bestDist = hitRadius;
      for (const pt of this.nodePoints) {
        const d = Math.hypot(pt.x - x, pt.y - y);
        if (d <= bestDist) {
          bestDist = d;
          best = pt;
        }
      }
      return best;
    }
    isOverRadarArea(x, y) {
      return Math.hypot(x - this.cx, y - this.cy) <= this.radius + 48;
    }
    step(dt) {
      const clamped = Math.min(Math.max(dt, 0), 0.1);
      this.time += clamped;
      for (const m of this.motes) {
        m.x += m.vx * clamped;
        m.y += m.vy * clamped;
        if (m.y < -0.05) m.y = 1.05;
        if (m.x < -0.05) m.x = 1.05;
        if (m.x > 1.05) m.x = -0.05;
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life += clamped;
        if (s.life >= s.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * clamped;
        s.y += s.vy * clamped;
        s.vx *= Math.pow(0.08, clamped);
        s.vy *= Math.pow(0.08, clamped);
      }
    }
    render(state) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.drawBackground(ctx);
      this.drawMotes(ctx);
      if (state.screen === "title" || !state.targetRect || state.targetRect.width < 40) {
        this.cx = this.width * 0.5;
        this.cy = this.height * 0.52;
        this.radius = Math.max(105, Math.min(this.width * 0.34, this.height * 0.36, 260));
      } else {
        const r = state.targetRect;
        this.cx = r.left + r.width * 0.5;
        this.cy = r.top + r.height * 0.48;
        const compact = Math.min(r.width, r.height) < 320;
        const padX = compact ? 52 : 76;
        const padY = compact ? 38 : 54;
        this.radius = Math.max(76, Math.min(r.width * 0.5 - padX, r.height * 0.5 - padY, 215));
      }
      this.nodePoints = state.storyCase.chapters.map((ch, idx) => {
        const angle = (-90 + idx * 60) * Math.PI / 180;
        const r = this.radius * ch.radarDepth;
        return {
          chapterNumber: ch.chapterNumber,
          act: ch.act,
          x: this.cx + Math.cos(angle) * r,
          y: this.cy + Math.sin(angle) * r,
          angle,
          radius: r
        };
      });
      const effectivePinned = state.screen === "title" ? 6 : state.pinnedCount;
      const isPreview = state.screen === "title";
      this.drawRadarBase(ctx, isPreview);
      this.drawSweepBeam(ctx, isPreview ? 0.14 : 0.18);
      this.drawThemeAreaAndThreads(ctx, state, effectivePinned, isPreview);
      this.drawChapterNodes(ctx, state, effectivePinned, isPreview);
      if (state.drag.active && state.phase === "pinning" && state.screen === "playing") {
        this.drawDragTether(ctx, state);
      }
      this.drawSparks(ctx);
      ctx.restore();
    }
    drawBackground(ctx) {
      ctx.fillStyle = "#0c1322";
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.bgReady) {
        const imgW = this.bgImage.naturalWidth || 2048;
        const imgH = this.bgImage.naturalHeight || 1024;
        const scale = Math.max(this.width / imgW, this.height / imgH);
        const dw = imgW * scale;
        const dh = imgH * scale;
        const dx = (this.width - dw) * 0.5;
        const dy = (this.height - dh) * 0.5;
        ctx.globalAlpha = 0.85;
        ctx.drawImage(this.bgImage, dx, dy, dw, dh);
        ctx.globalAlpha = 1;
      }
      const grad = ctx.createRadialGradient(
        this.cx,
        this.cy,
        this.radius * 0.15,
        this.cx,
        this.cy,
        Math.max(this.width, this.height) * 0.78
      );
      grad.addColorStop(0, "rgba(15, 23, 42, 0.15)");
      grad.addColorStop(1, "rgba(6, 10, 20, 0.68)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }
    drawMotes(ctx) {
      for (const m of this.motes) {
        const pulse = 0.65 + 0.35 * Math.sin(this.time * 1.4 + m.phase);
        ctx.beginPath();
        ctx.arc(m.x * this.width, m.y * this.height, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(251, 191, 36, ${m.alpha * pulse})`;
        ctx.fill();
      }
    }
    drawRadarBase(ctx, isPreview) {
      const cx = this.cx;
      const cy = this.cy;
      const R = this.radius;
      const alphaScale = isPreview ? 0.55 : 1;
      ctx.save();
      ctx.globalAlpha = alphaScale;
      const sectors = [
        { act: 1, startDeg: -120, endDeg: 0 },
        { act: 2, startDeg: 0, endDeg: 120 },
        { act: 3, startDeg: 120, endDeg: 240 }
      ];
      for (const sec of sectors) {
        const sRad = sec.startDeg * Math.PI / 180;
        const eRad = sec.endDeg * Math.PI / 180;
        const col = ACT_COLORS[sec.act];
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, R, sRad, eRad);
        ctx.closePath();
        ctx.fillStyle = col.soft;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy, R + 4, sRad + 0.04, eRad - 0.04);
        ctx.strokeStyle = col.main;
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = alphaScale * 0.72;
        ctx.stroke();
        ctx.globalAlpha = alphaScale;
        const midRad = (sRad + eRad) * 0.5;
        const labelDist = R + (R < 130 ? 18 : 24);
        const lx = cx + Math.cos(midRad) * labelDist;
        const ly = cy + Math.sin(midRad) * labelDist;
        ctx.font = `700 ${R < 130 ? 9 : 10.5}px "SpaceMono", monospace`;
        ctx.fillStyle = col.main;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (sec.act === 3) {
          const safeX = Math.max(46, lx - 10);
          ctx.fillText("ACT III", safeX, ly - 6);
          ctx.fillText("TRANSFORMED", safeX, ly + 6);
        } else {
          ctx.fillText(col.name, lx, ly);
        }
      }
      const ringLabels = ["SURFACE", "TESTED", "FRACTURED", "TRANSFORMED"];
      for (let i = 1; i <= 4; i++) {
        const rr = R * i / 4;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.strokeStyle = i === 4 ? "rgba(226, 232, 240, 0.25)" : "rgba(148, 163, 184, 0.16)";
        ctx.lineWidth = i === 4 ? 1.5 : 1;
        if (i < 4) ctx.setLineDash([4, 5]);
        else ctx.setLineDash([]);
        ctx.stroke();
        if (R >= 145 && !isPreview && i < 4) {
          ctx.setLineDash([]);
          ctx.font = '400 9px "SpaceMono", monospace';
          ctx.fillStyle = "rgba(148, 163, 184, 0.48)";
          ctx.textAlign = "left";
          ctx.textBaseline = "bottom";
          ctx.fillText(ringLabels[i - 1], cx + 5, cy - rr + 11);
        }
      }
      ctx.setLineDash([]);
      for (let i = 0; i < 6; i++) {
        const ang = (-90 + i * 60) * Math.PI / 180;
        const x2 = cx + Math.cos(ang) * R;
        const y2 = cy + Math.sin(ang) * R;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.20)";
        ctx.lineWidth = 1;
        ctx.stroke();
        const tx = cx + Math.cos(ang) * (R - 14);
        const ty = cy + Math.sin(ang) * (R - 14);
        ctx.font = `700 ${R < 130 ? 9 : 10}px "SpaceMono", monospace`;
        ctx.fillStyle = "rgba(203, 213, 225, 0.42)";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`CH.${i + 1}`, tx, ty);
      }
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#f59e0b";
      ctx.fill();
      ctx.restore();
    }
    drawSweepBeam(ctx, alpha) {
      const sweepAngle = this.time * 0.45 % (Math.PI * 2);
      ctx.save();
      ctx.translate(this.cx, this.cy);
      ctx.rotate(sweepAngle);
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius);
      grad.addColorStop(0, `rgba(56, 189, 248, ${alpha * 0.8})`);
      grad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, this.radius, -0.35, 0);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(this.radius, 0);
      ctx.strokeStyle = `rgba(56, 189, 248, ${alpha * 1.4})`;
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.restore();
    }
    drawThemeAreaAndThreads(ctx, _state, pinnedCount, isPreview) {
      if (pinnedCount <= 0) return;
      const pts = this.nodePoints.slice(0, pinnedCount);
      ctx.save();
      if (isPreview) ctx.globalAlpha = 0.52;
      if (pts.length >= 2) {
        ctx.beginPath();
        ctx.moveTo(this.cx, this.cy);
        for (const p of pts) {
          ctx.lineTo(p.x, p.y);
        }
        if (pts.length === 6) {
          ctx.lineTo(pts[0].x, pts[0].y);
        }
        ctx.closePath();
        const fillGrad = ctx.createRadialGradient(this.cx, this.cy, 8, this.cx, this.cy, this.radius);
        fillGrad.addColorStop(0, "rgba(245, 158, 11, 0.12)");
        fillGrad.addColorStop(0.6, "rgba(251, 113, 133, 0.16)");
        fillGrad.addColorStop(1, "rgba(56, 189, 248, 0.24)");
        ctx.fillStyle = fillGrad;
        ctx.fill();
      }
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const midX = (a.x + b.x) * 0.5;
        const midY = (a.y + b.y) * 0.5;
        const dx = midX - this.cx;
        const dy = midY - this.cy;
        const len = Math.hypot(dx, dy) || 1;
        const cpx = midX + dx / len * 14;
        const cpy = midY + dy / len * 14;
        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        grad.addColorStop(0, ACT_COLORS[a.act].main);
        grad.addColorStop(1, ACT_COLORS[b.act].main);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(cpx, cpy, b.x, b.y);
        ctx.strokeStyle = ACT_COLORS[b.act].glow;
        ctx.lineWidth = 7;
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(cpx, cpy, b.x, b.y);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.6;
        ctx.stroke();
        const t = (this.time * 0.55 + i * 0.23) % 1;
        const inv = 1 - t;
        const bx = inv * inv * a.x + 2 * inv * t * cpx + t * t * b.x;
        const by = inv * inv * a.y + 2 * inv * t * cpy + t * t * b.y;
        ctx.beginPath();
        ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
      }
      ctx.restore();
    }
    drawChapterNodes(ctx, state, pinnedCount, isPreview) {
      const compact = this.radius < 135;
      for (let i = 0; i < this.nodePoints.length; i++) {
        const pt = this.nodePoints[i];
        const ch = state.storyCase.chapters[i];
        const col = ACT_COLORS[pt.act];
        const isPinned = i < pinnedCount;
        const isActive = !isPreview && !isPinned && state.phase === "pinning" && i === state.activeChapterIndex;
        const isInspected = !isPreview && state.inspectedChapter === pt.chapterNumber;
        ctx.save();
        if (isPreview) ctx.globalAlpha = 0.6;
        if (isPinned) {
          const glowR = compact ? 16 : 21;
          const grad = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, glowR);
          grad.addColorStop(0, col.glow);
          grad.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, glowR, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, compact ? 9.5 : 11.5, 0, Math.PI * 2);
          ctx.fillStyle = col.main;
          ctx.fill();
          ctx.lineWidth = isInspected ? 2.8 : 1.6;
          ctx.strokeStyle = isInspected ? "#ffffff" : "#fef3c7";
          ctx.stroke();
          ctx.font = `700 ${compact ? 9 : 11}px "SpaceMono", monospace`;
          ctx.fillStyle = "#0f172a";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(pt.chapterNumber), pt.x, pt.y + 0.5);
          if (!isPreview && !compact) {
            const offsetY = pt.y < this.cy ? -20 : 21;
            ctx.font = '700 9.5px "SpaceMono", monospace';
            const textW = ctx.measureText(ch.shiftLabel).width;
            const pillW = textW + 10;
            const pillH = 16;
            ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
            ctx.strokeStyle = col.main;
            ctx.lineWidth = 1;
            this.roundRect(ctx, pt.x - pillW * 0.5, pt.y + offsetY - pillH * 0.5, pillW, pillH, 4);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#f8fafc";
            ctx.fillText(ch.shiftLabel, pt.x, pt.y + offsetY + 0.5);
          }
        } else if (isActive) {
          const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.2);
          const dragBoost = state.drag.active && state.drag.overTarget ? 7 : 0;
          const ringR = (compact ? 17 : 22) + pulse * 6 + dragBoost;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, ringR, 0, Math.PI * 2);
          ctx.strokeStyle = state.drag.overTarget ? "#38bdf8" : col.main;
          ctx.lineWidth = state.drag.overTarget ? 2.5 : 1.8;
          ctx.globalAlpha = 0.35 + pulse * 0.45;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, compact ? 13 : 16, 0, Math.PI * 2);
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = "#fef3c7";
          ctx.lineWidth = 1.6;
          ctx.globalAlpha = 0.9;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, compact ? 10 : 12, 0, Math.PI * 2);
          ctx.fillStyle = "#0f172a";
          ctx.fill();
          ctx.font = `700 ${compact ? 10 : 11}px "SpaceMono", monospace`;
          ctx.fillStyle = "#fde68a";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(pt.chapterNumber), pt.x, pt.y + 0.5);
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, compact ? 6.5 : 8, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
          ctx.fill();
          ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    drawDragTether(ctx, state) {
      const target = this.getActiveTargetNode(state.activeChapterIndex);
      if (!target) return;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(state.drag.pointerX, state.drag.pointerY);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = state.drag.overTarget ? "#38bdf8" : "rgba(251, 191, 36, 0.78)";
      ctx.lineWidth = state.drag.overTarget ? 3 : 2;
      ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(state.drag.pointerX, state.drag.pointerY, 7, 0, Math.PI * 2);
      ctx.fillStyle = state.drag.overTarget ? "#38bdf8" : "#f59e0b";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    drawSparks(ctx) {
      for (const s of this.sparks) {
        const a = 1 - s.life / s.maxLife;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * (0.4 + 0.6 * a), 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.fill();
        ctx.restore();
      }
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  };
  function renderMiniRadar(canvas, storyCase) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = canvas.clientWidth || 210;
    const cssH = canvas.clientHeight || 210;
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);
    const cx = cssW * 0.5;
    const cy = cssH * 0.5;
    const R = Math.min(cssW, cssH) * 0.37;
    ctx.beginPath();
    ctx.arc(cx, cy, R + 8, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(12, 19, 34, 0.85)";
    ctx.fill();
    const sectors = [
      { act: 1, s: -120, e: 0 },
      { act: 2, s: 0, e: 120 },
      { act: 3, s: 120, e: 240 }
    ];
    for (const sec of sectors) {
      const sr = sec.s * Math.PI / 180;
      const er = sec.e * Math.PI / 180;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, sr, er);
      ctx.closePath();
      ctx.fillStyle = ACT_COLORS[sec.act].soft;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, R + 3, sr + 0.05, er - 0.05);
      ctx.strokeStyle = ACT_COLORS[sec.act].main;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, R * i / 3, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    const pts = storyCase.chapters.map((ch, idx) => {
      const ang = (-90 + idx * 60) * Math.PI / 180;
      const r = R * ch.radarDepth;
      return {
        x: cx + Math.cos(ang) * r,
        y: cy + Math.sin(ang) * r,
        act: ch.act,
        num: ch.chapterNumber
      };
    });
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (const p of pts) ctx.lineTo(p.x, p.y);
    ctx.lineTo(pts[0].x, pts[0].y);
    ctx.closePath();
    ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
    ctx.fill();
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = ACT_COLORS[b.act].main;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    for (const p of pts) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = ACT_COLORS[p.act].main;
      ctx.fill();
      ctx.strokeStyle = "#fef3c7";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  // src/stories.ts
  var STORY_CASES = [
    {
      id: "solo-trophy",
      title: "The Solo Trophy",
      protagonist: "Maya Lin",
      role: "Robotics Team Captain",
      initialBelief: "\u201CWinning is everything.\u201D",
      chapters: [
        {
          chapterNumber: 1,
          act: 1,
          actTitle: "Belief Tested",
          title: "The Qualifier",
          context: "Before regionals, Maya locks herself in the lab to guarantee her robot takes first place.",
          radarDepth: 0.34,
          shiftLabel: "Solo Control",
          excerpts: [
            {
              id: "c1-q1",
              text: "\u201CSecond place is just a polite word for invisible,\u201D Maya muttered, rewriting Leo\u2019s drivetrain code herself at midnight so nothing could slow her down.",
              isTurningPoint: true,
              tag: "Turning Point \xB7 Belief Established",
              feedback: "Pinned! This quote reveals Maya\u2019s core belief: she equates winning with total solo control and distrusts her teammate."
            },
            {
              id: "c1-q2",
              text: "The gymnasium smelled of solder and ozone as fourteen regional robotics teams wheeled their aluminum frames onto the tape-marked arena floor.",
              isTurningPoint: false,
              tag: "Setting Detail",
              feedback: "That sets the scene vividly, but it doesn\u2019t reveal Maya\u2019s belief about winning. Look for a quote showing her mindset."
            },
            {
              id: "c1-q3",
              text: "Maya clipped her laminated captain\u2019s badge to her hoodie and checked the battery voltage meter twice before the opening buzzer.",
              isTurningPoint: false,
              tag: "Routine Action",
              feedback: "That\u2019s a surface plot action\u2014not a belief statement. Look for where Maya reveals what she thinks victory requires."
            }
          ]
        },
        {
          chapterNumber: 2,
          act: 1,
          actTitle: "Belief Tested",
          title: "The Sideline",
          context: "During timed drills, a nervous teammate fumbles the intake mechanism and Maya makes a sharp call.",
          radarDepth: 0.46,
          shiftLabel: "First Crack",
          excerpts: [
            {
              id: "c2-q1",
              text: "The scoreboard flickered from 42 to 48 when the autonomous arm dropped two foam cubes into the upper scoring bin.",
              isTurningPoint: false,
              tag: "Scoreboard Detail",
              feedback: "That tracks match points rather than Maya\u2019s internal arc. Look for a moment where her belief creates tension."
            },
            {
              id: "c2-q2",
              text: "\u201CIf you can\u2019t run the intake under three seconds, sit out,\u201D Maya snapped\u2014yet the silence that followed felt heavier than any trophy.",
              isTurningPoint: true,
              tag: "Turning Point \xB7 Belief Tested",
              feedback: "Pinned! Maya enforces her \u201Cwin at all costs\u201D rule, but the heavy silence signals the first crack in her certainty."
            },
            {
              id: "c2-q3",
              text: "Coach Alvarez blew his whistle and reminded every pit crew to clear spare wrenches off the tables before afternoon inspection.",
              isTurningPoint: false,
              tag: "Plot Detail",
              feedback: "That\u2019s a routine coaching reminder. Look for the quote where Maya\u2019s mindset clashes with how she treats her team."
            }
          ]
        },
        {
          chapterNumber: 3,
          act: 2,
          actTitle: "Belief Fractured",
          title: "The Overheat",
          context: "In the semifinals, Maya\u2019s solo-wired speed shortcut pushes the robot past its thermal limit.",
          radarDepth: 0.58,
          shiftLabel: "Costly Failure",
          excerpts: [
            {
              id: "c3-q1",
              text: "Sparks popped from the left wheel housing, and the referee raised a red penalty flag from the corner of the arena.",
              isTurningPoint: false,
              tag: "Plot Event",
              feedback: "That describes the mechanical mishap itself, not Maya\u2019s shifting perspective. Look for how she interprets the failure."
            },
            {
              id: "c3-q2",
              text: "The crowd in the bleachers stood up for a better view as volunteers swept loose nylon gears off the foam tiles.",
              isTurningPoint: false,
              tag: "Crowd Reaction",
              feedback: "That\u2019s an external observation of the crowd. Look for Maya confronting the cost of working alone."
            },
            {
              id: "c3-q3",
              text: "Staring at the scorched motor she had wired alone, Maya realized her shortcut hadn\u2019t protected the win\u2014it had cost them the whole match.",
              isTurningPoint: true,
              tag: "Turning Point \xB7 Belief Fractured",
              feedback: "Pinned! Disqualification shatters Maya\u2019s illusion that solo control guarantees victory."
            }
          ]
        },
        {
          chapterNumber: 4,
          act: 2,
          actTitle: "Belief Fractured",
          title: "The Empty Pit",
          context: "After the disqualification, the rest of the team packs up quietly while Maya sits alone at the workbench.",
          radarDepth: 0.7,
          shiftLabel: "Hollow Medals",
          excerpts: [
            {
              id: "c4-q1",
              text: "\u201CI won three medals last year,\u201D Maya whispered to the empty workbench, \u201Cand I don\u2019t have a single person left to celebrate with.\u201D",
              isTurningPoint: true,
              tag: "Turning Point \xB7 Reckoning",
              feedback: "Pinned! Maya\u2019s old belief fully fractures as she confronts the isolation left behind by chasing solo trophies."
            },
            {
              id: "c4-q2",
              text: "She packed the hex wrenches into the blue toolbox and zipped the team banner into its canvas carrying tube.",
              isTurningPoint: false,
              tag: "Physical Action",
              feedback: "That\u2019s just packing up gear. Look for the emotional turning point where Maya questions what her medals are worth."
            },
            {
              id: "c4-q3",
              text: "Rain tapped steadily against the high gymnasium windows while the custodial staff stacked folding chairs along the wall.",
              isTurningPoint: false,
              tag: "Mood Detail",
              feedback: "That builds a quiet mood, not a shift in theme. Look for Maya naming what she sacrificed for victory."
            }
          ]
        },
        {
          chapterNumber: 5,
          act: 3,
          actTitle: "Belief Transformed",
          title: "Shared Blueprint",
          context: "Before the consolation bracket, Maya invites Leo back to the workbench and hands over the controller.",
          radarDepth: 0.82,
          shiftLabel: "Shared Trust",
          excerpts: [
            {
              id: "c5-q1",
              text: "Leo spread the graph-paper schematics across the table and circled two aluminum brackets with a red marker.",
              isTurningPoint: false,
              tag: "Teammate Action",
              feedback: "That shows Leo helping, but we are tracking Maya\u2019s transformation. Look for Maya actively changing her approach."
            },
            {
              id: "c5-q2",
              text: "Maya slid the controller across the table to Leo. \u201CYour intake is steadier than mine\u2014teach me how you balanced the torque.\u201D",
              isTurningPoint: true,
              tag: "Turning Point \xB7 New Mindset",
              feedback: "Pinned! Asking to learn from the teammate she once benched marks the start of Maya\u2019s transformed belief."
            },
            {
              id: "c5-q3",
              text: "The practice bot completed three clean laps around the orange cones without clipping a single boundary line.",
              isTurningPoint: false,
              tag: "Practice Result",
              feedback: "That\u2019s a test-run result, not a belief shift. Look for Maya demonstrating trust and humility."
            }
          ]
        },
        {
          chapterNumber: 6,
          act: 3,
          actTitle: "Belief Transformed",
          title: "Beyond the Podium",
          context: "In the final round, Leo executes a clutch maneuver and the team finishes just shy of first place.",
          radarDepth: 0.94,
          shiftLabel: "True Victory",
          excerpts: [
            {
              id: "c6-q1",
              text: "The announcer read the final rankings over the loudspeaker while photographers lined up beside the velvet-draped stage.",
              isTurningPoint: false,
              tag: "Event Staging",
              feedback: "That\u2019s ceremony staging. Look for the closing insight that crystallizes Maya\u2019s full three-act transformation."
            },
            {
              id: "c6-q2",
              text: "Their robot finished with 94 points, beating their earlier regional qualifying record by eleven points.",
              isTurningPoint: false,
              tag: "Score Update",
              feedback: "That only reports the score. Look for the quote that shows how Maya now defines a real win."
            },
            {
              id: "c6-q3",
              text: "They took second place, yet as Maya cheered louder for Leo\u2019s clutch save than she ever had for gold, she knew this was the first real win of her season.",
              isTurningPoint: true,
              tag: "Turning Point \xB7 Theme Transformed",
              feedback: "Pinned! Maya completes her arc\u2014redefining victory from solo trophies to shared growth and integrity."
            }
          ]
        }
      ],
      themeCandidates: [
        {
          id: "t1-ch1",
          statement: "Winning at all costs is the only way a dedicated leader can earn respect.",
          isCorrect: false,
          scopeLabel: "Act I Only",
          feedback: "This only reflects Maya\u2019s Chapter 1 mindset before her belief was fractured and transformed across Acts II and III."
        },
        {
          id: "t1-cliche",
          statement: "Having friends on a robotics team is always nice.",
          isCorrect: false,
          scopeLabel: "Too Vague",
          feedback: "Too broad and surface-level. A nuanced theme captures the specific tension between solo trophies and shared growth."
        },
        {
          id: "t1-act2",
          statement: "Competition is harmful and always leads to failure and isolation.",
          isCorrect: false,
          scopeLabel: "Act II Only",
          feedback: "This captures only Act II\u2019s setback. By Act III, Maya still competes\u2014she transforms what winning means."
        },
        {
          id: "t1-nuanced",
          statement: "True victory is measured not by solo trophies, but by the integrity and shared growth forged with others.",
          isCorrect: true,
          scopeLabel: "Full 3-Act Arc",
          feedback: "Mastered! This nuanced statement accounts for Maya\u2019s fierce drive in Act I, her reckoning in Act II, and her redefined victory in Act III."
        }
      ]
    },
    {
      id: "quietest-mic",
      title: "The Quietest Mic",
      protagonist: "Devon Park",
      role: "Varsity Debate Anchor",
      initialBelief: "\u201CThe loudest voice wins the room.\u201D",
      chapters: [
        {
          chapterNumber: 1,
          act: 1,
          actTitle: "Belief Tested",
          title: "Opening Volume",
          context: "Devon dominates the first invitational round by speaking faster and louder than every opponent.",
          radarDepth: 0.34,
          shiftLabel: "Loudest Wins",
          excerpts: [
            {
              id: "d1-q1",
              text: "\u201CIf you leave them room to breathe, you lose the floor,\u201D Devon told his partner, tapping the lectern to drown out the rebuttal clock.",
              isTurningPoint: true,
              tag: "Turning Point \xB7 Belief Established",
              feedback: "Pinned! Devon\u2019s core belief is clear: he equates persuasion with volume and dominance over the room."
            },
            {
              id: "d1-q2",
              text: "Three legal pads and a digital stopwatch sat neatly beside the microphone on the mahogany debate table.",
              isTurningPoint: false,
              tag: "Setting Detail",
              feedback: "That describes props on the table. Look for a quote exposing Devon\u2019s belief about how debates are won."
            },
            {
              id: "d1-q3",
              text: "The timekeeper flipped the yellow two-minute warning card toward the front row of spectators.",
              isTurningPoint: false,
              tag: "Procedural Detail",
              feedback: "That\u2019s a routine timing cue. Look for Devon stating his philosophy of argument."
            }
          ]
        },
        {
          chapterNumber: 2,
          act: 1,
          actTitle: "Belief Tested",
          title: "The Margin Note",
          context: "Devon wins the round, but a judge\u2019s ballot comment catches him off guard.",
          radarDepth: 0.46,
          shiftLabel: "Missed Point",
          excerpts: [
            {
              id: "d2-q1",
              text: "Ballot envelopes were sorted into alphabetical trays outside the auditorium doors after lunch.",
              isTurningPoint: false,
              tag: "Plot Detail",
              feedback: "That\u2019s event logistics. Look for the moment that challenges Devon\u2019s assumption about speaking loudly."
            },
            {
              id: "d2-q2",
              text: "Devon frowned at the judge\u2019s red-ink note: \u201CCommanding delivery, yet you answered a point your opponent never made.\u201D",
              isTurningPoint: true,
              tag: "Turning Point \xB7 Belief Tested",
              feedback: "Pinned! The ballot note tests Devon\u2019s belief by showing that talking over people made him miss their actual claim."
            },
            {
              id: "d2-q3",
              text: "He straightened his navy tie in the hallway mirror before walking toward Room 204.",
              isTurningPoint: false,
              tag: "Routine Action",
              feedback: "That\u2019s an ordinary action. Look for evidence that Devon\u2019s strategy is starting to show cracks."
            }
          ]
        },
        {
          chapterNumber: 3,
          act: 2,
          actTitle: "Belief Fractured",
          title: "Crossfire Collapse",
          context: "In the quarterfinals, Devon interrupts his own partner Priya during cross-examination.",
          radarDepth: 0.58,
          shiftLabel: "Talked Over",
          excerpts: [
            {
              id: "d3-q1",
              text: "The opposing speaker adjusted her glasses and flipped to page four of her evidence binder.",
              isTurningPoint: false,
              tag: "Opponent Action",
              feedback: "That\u2019s a minor detail about the opponent. Look for how Devon\u2019s habit fractures his own round."
            },
            {
              id: "d3-q2",
              text: "When Devon cut across Priya\u2019s evidence to shout a counter-stat, the judge\u2019s pen froze\u2014and Devon realized his own volume had just buried their strongest proof.",
              isTurningPoint: true,
              tag: "Turning Point \xB7 Belief Fractured",
              feedback: "Pinned! Talking over his partner exposes how volume without listening actively undermines his own case."
            },
            {
              id: "d3-q3",
              text: "Fluorescent lights hummed overhead as the buzzer signaled the end of crossfire.",
              isTurningPoint: false,
              tag: "Setting Detail",
              feedback: "That describes the room atmosphere, not the thematic fracture. Look for Devon recognizing his mistake."
            }
          ]
        },
        {
          chapterNumber: 4,
          act: 2,
          actTitle: "Belief Fractured",
          title: "Muted Notes",
          context: "Watching the finals from the audience after being eliminated, Devon cannot speak\u2014only listen.",
          radarDepth: 0.7,
          shiftLabel: "Forced Silence",
          excerpts: [
            {
              id: "d4-q1",
              text: "Sitting in the back row with no mic to grab, Devon finally heard the tiny flaw everyone else had shouted past.",
              isTurningPoint: true,
              tag: "Turning Point \xB7 Realization",
              feedback: "Pinned! Being forced into silence fractures his old belief and reveals the power of careful listening."
            },
            {
              id: "d4-q2",
              text: "The finals auditorium was packed, with folding chairs added along both side aisles.",
              isTurningPoint: false,
              tag: "Setting Detail",
              feedback: "That describes the seating, not Devon\u2019s internal shift. Look for what changes when Devon stops talking."
            },
            {
              id: "d4-q3",
              text: "Devon clicked his ballpoint pen twice and dated the top corner of a blank sheet.",
              isTurningPoint: false,
              tag: "Routine Action",
              feedback: "That\u2019s a minor habit. Look for the insight Devon gains from listening."
            }
          ]
        },
        {
          chapterNumber: 5,
          act: 3,
          actTitle: "Belief Transformed",
          title: "The Quiet Pause",
          context: "At the next tournament, Devon lets an opponent finish their entire speech while taking exact notes.",
          radarDepth: 0.82,
          shiftLabel: "Active Listening",
          excerpts: [
            {
              id: "d5-q1",
              text: "The cafeteria served boxed sandwiches between the third and fourth preliminary rounds.",
              isTurningPoint: false,
              tag: "Plot Detail",
              feedback: "That\u2019s background schedule info. Look for Devon putting his new approach into action."
            },
            {
              id: "d5-q2",
              text: "Instead of rushing the mic, Devon waited two full seconds after his opponent finished, underlining the single assumption that held their whole claim together.",
              isTurningPoint: true,
              tag: "Turning Point \xB7 New Approach",
              feedback: "Pinned! Devon replaces interruption with deliberate patience and sharp listening."
            },
            {
              id: "d5-q3",
              text: "Priya handed him a sharpened pencil before the rebuttal timer started.",
              isTurningPoint: false,
              tag: "Minor Action",
              feedback: "That\u2019s a small gesture from Priya. Look for Devon\u2019s own changed behavior."
            }
          ]
        },
        {
          chapterNumber: 6,
          act: 3,
          actTitle: "Belief Transformed",
          title: "One Calm Question",
          context: "In the closing rebuttal, Devon speaks softly and asks one precise question that turns the entire room.",
          radarDepth: 0.94,
          shiftLabel: "Precision Wins",
          excerpts: [
            {
              id: "d6-q1",
              text: "The tournament director announced that trophies would be distributed in the main lobby at five.",
              isTurningPoint: false,
              tag: "Logistics Detail",
              feedback: "That\u2019s a schedule announcement. Look for the closing moment showing Devon\u2019s transformed theme."
            },
            {
              id: "d6-q2",
              text: "Devon didn\u2019t raise his voice once; his one quiet question\u2014built from truly listening\u2014held the entire room stiller than any shout ever had.",
              isTurningPoint: true,
              tag: "Turning Point \xB7 Theme Transformed",
              feedback: "Pinned! Devon\u2019s arc is complete: true persuasion comes from deep listening and precision, not sheer volume."
            },
            {
              id: "d6-q3",
              text: "Both teams shook hands across the table before gathering their laptops and chargers.",
              isTurningPoint: false,
              tag: "Closing Action",
              feedback: "That\u2019s standard post-debate etiquette. Look for the insight crystallizing Devon\u2019s full arc."
            }
          ]
        }
      ],
      themeCandidates: [
        {
          id: "t2-ch1",
          statement: "Speaking louder and faster than rivals is the surest way to dominate a debate.",
          isCorrect: false,
          scopeLabel: "Act I Only",
          feedback: "That only reflects Devon\u2019s Act I belief before it failed him in Act II and transformed in Act III."
        },
        {
          id: "t2-cliche",
          statement: "Being polite to people is a good habit to have.",
          isCorrect: false,
          scopeLabel: "Too Vague",
          feedback: "Too general\u2014capture how listening specifically sharpens persuasion and understanding across the arc."
        },
        {
          id: "t2-act2",
          statement: "Public speaking is pointless because interrupting others ruins every argument.",
          isCorrect: false,
          scopeLabel: "Act II Only",
          feedback: "That only reflects Devon\u2019s Act II defeat. In Act III, he still speaks persuasively\u2014through listening first."
        },
        {
          id: "t2-nuanced",
          statement: "Real persuasion comes not from overpowering a room with volume, but from listening closely enough to speak with precision.",
          isCorrect: true,
          scopeLabel: "Full 3-Act Arc",
          feedback: "Mastered! This captures Devon\u2019s initial reliance on volume, his Act II reckoning, and his Act III mastery of listening."
        }
      ]
    }
  ];

  // src/main.ts
  var STORAGE_KEY = "theme_shift_radar_progress_v1";
  var ThemeShiftGame = class {
    radar;
    audio;
    // Core state
    screen = "title";
    phase = "pinning";
    caseIndex = 0;
    chapterIndex = 0;
    // 0..5
    pinnedRecords = [];
    currentChapterWrongIds = /* @__PURE__ */ new Set();
    currentThemeWrongIds = /* @__PURE__ */ new Set();
    chapterSolvedWaiting = false;
    inspectedChapter = null;
    score = 0;
    attempts = 0;
    correctPins = 0;
    themeMastered = false;
    masteredStatement = "";
    paused = false;
    savedProgress = { completedCases: {} };
    // Feedback banner state
    feedbackKind = "neutral";
    feedbackTag = "";
    feedbackText = "";
    // Drag state
    drag = {
      active: false,
      excerptId: null,
      pointerX: 0,
      pointerY: 0,
      overTarget: false
    };
    dragGhostEl = null;
    dragStartX = 0;
    dragStartY = 0;
    dragMoved = false;
    activePointerId = null;
    // DOM elements
    titleOverlay;
    titleCaseList;
    startBtn;
    hudBar;
    hudCaseTitle;
    hudScore;
    hudAccuracy;
    hudMuteBtn;
    actSteps;
    workspaceEl;
    radarStageEl;
    radarTelemetryEl;
    nodeInspectorEl;
    deckHeaderAct;
    deckHeaderChapter;
    deckContext;
    deckHint;
    cardsContainer;
    feedbackBox;
    feedbackTagEl;
    feedbackBodyEl;
    nextActionBtn;
    reportOverlay;
    reportRankEl;
    reportScoreEl;
    reportAccuracyEl;
    reportCaseEl;
    reportThemeEl;
    reportQuotesEl;
    reportMiniCanvas;
    reportNextBtn;
    reportReplayBtn;
    lastTimestamp = 0;
    rafId = 0;
    isCoarsePointer = false;
    constructor() {
      const canvas = document.getElementById("radar-canvas");
      this.radar = new RadarCanvas(canvas);
      this.audio = new GameAudio();
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.titleOverlay = document.getElementById("title-overlay");
      this.titleCaseList = document.getElementById("title-case-list");
      this.startBtn = document.getElementById("btn-start");
      this.hudBar = document.getElementById("hud-bar");
      this.hudCaseTitle = document.getElementById("hud-case-title");
      this.hudScore = document.getElementById("hud-score");
      this.hudAccuracy = document.getElementById("hud-accuracy");
      this.hudMuteBtn = document.getElementById("btn-mute");
      this.actSteps = document.querySelectorAll(".act-step");
      this.workspaceEl = document.getElementById("workspace");
      this.radarStageEl = document.getElementById("radar-stage");
      this.radarTelemetryEl = document.getElementById("radar-telemetry");
      this.nodeInspectorEl = document.getElementById("node-inspector");
      this.deckHeaderAct = document.getElementById("deck-act-badge");
      this.deckHeaderChapter = document.getElementById("deck-chapter-title");
      this.deckContext = document.getElementById("deck-context");
      this.deckHint = document.getElementById("deck-hint");
      this.cardsContainer = document.getElementById("cards-container");
      this.feedbackBox = document.getElementById("feedback-box");
      this.feedbackTagEl = document.getElementById("feedback-tag");
      this.feedbackBodyEl = document.getElementById("feedback-body");
      this.nextActionBtn = document.getElementById("btn-next-step");
      this.reportOverlay = document.getElementById("report-overlay");
      this.reportRankEl = document.getElementById("report-rank");
      this.reportScoreEl = document.getElementById("report-score");
      this.reportAccuracyEl = document.getElementById("report-accuracy");
      this.reportCaseEl = document.getElementById("report-case-name");
      this.reportThemeEl = document.getElementById("report-theme-statement");
      this.reportQuotesEl = document.getElementById("report-quotes");
      this.reportMiniCanvas = document.getElementById("report-mini-canvas");
      this.reportNextBtn = document.getElementById("btn-report-next");
      this.reportReplayBtn = document.getElementById("btn-report-replay");
      this.bindEvents();
      this.renderTitleCases();
      this.updateMuteButton();
      this.syncUI();
      this.registerWindowHandle();
      void this.audio.preload();
      void loadState(STORAGE_KEY, { completedCases: {} }).then((data) => {
        if (data && data.completedCases) {
          this.savedProgress = data;
          this.renderTitleCases();
        }
      });
      this.startLoop();
    }
    get currentCase() {
      return STORY_CASES[this.caseIndex];
    }
    getAccuracy() {
      if (this.attempts === 0) return 100;
      return Math.round(this.correctPins / this.attempts * 100);
    }
    getEditorRank() {
      const acc = this.getAccuracy();
      if (acc >= 92) return "Master Story-Editor";
      if (acc >= 75) return "Senior Narrative Analyst";
      return "Editorial Plotter";
    }
    bindEvents() {
      window.addEventListener("resize", () => {
        this.radar.resize();
        if (this.phase === "report") {
          renderMiniRadar(this.reportMiniCanvas, this.currentCase);
        }
      });
      this.startBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.startCase(this.currentCase.id);
      });
      this.hudMuteBtn.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteButton();
      });
      this.nextActionBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.advanceFromChapter();
      });
      this.reportNextBtn.addEventListener("click", () => {
        this.audio.playClick();
        const nextIdx = (this.caseIndex + 1) % STORY_CASES.length;
        this.startCase(STORY_CASES[nextIdx].id);
      });
      this.reportReplayBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.startCase(this.currentCase.id);
      });
      const radarCanvasEl = document.getElementById("radar-canvas");
      radarCanvasEl.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing") return;
        const hit = this.radar.hitTestNode(e.clientX, e.clientY, 26);
        if (hit && hit.chapterNumber <= this.pinnedRecords.length) {
          this.audio.playClick();
          this.inspectedChapter = this.inspectedChapter === hit.chapterNumber ? null : hit.chapterNumber;
          this.renderNodeInspector();
        } else if (this.inspectedChapter !== null) {
          this.inspectedChapter = null;
          this.renderNodeInspector();
        }
      });
      window.addEventListener("pointermove", (e) => this.onGlobalPointerMove(e));
      window.addEventListener("pointerup", (e) => this.onGlobalPointerUp(e));
      window.addEventListener("pointercancel", (e) => this.onGlobalPointerUp(e));
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          this.audio.toggleMute();
          this.updateMuteButton();
          return;
        }
        if (this.screen === "title") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.audio.unlockAndStartBgm();
            this.audio.playClick();
            this.startCase(this.currentCase.id);
          }
          return;
        }
        if (this.screen === "playing") {
          if (this.phase === "pinning") {
            if (this.chapterSolvedWaiting && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              this.audio.playClick();
              this.advanceFromChapter();
              return;
            }
            const idx = ["1", "2", "3"].indexOf(e.key);
            if (idx >= 0 && !this.chapterSolvedWaiting) {
              const ch = this.currentCase.chapters[this.chapterIndex];
              if (ch && ch.excerpts[idx]) {
                this.attemptPinExcerpt(ch.excerpts[idx]);
              }
            }
          } else if (this.phase === "synthesis") {
            const idx = ["1", "2", "3", "4"].indexOf(e.key);
            if (idx >= 0) {
              const cand = this.currentCase.themeCandidates[idx];
              if (cand) this.attemptSelectTheme(cand);
            }
          }
        }
      });
    }
    renderTitleCases() {
      this.titleCaseList.innerHTML = "";
      STORY_CASES.forEach((sc, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `case-pill${idx === this.caseIndex ? " active" : ""}`;
        const record = this.savedProgress.completedCases[sc.id];
        const badge = record ? `<span class="case-done">\u2605 ${record.bestAccuracy}%</span>` : '<span class="case-meta">6 Chapters \xB7 3 Acts</span>';
        btn.innerHTML = `
        <span class="case-pill-title">${sc.title}</span>
        <span class="case-pill-sub">${sc.protagonist} \xB7 ${sc.role}</span>
        ${badge}
      `;
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.audio.playClick();
          this.caseIndex = idx;
          this.renderTitleCases();
        });
        this.titleCaseList.appendChild(btn);
      });
    }
    startCase(caseId) {
      if (caseId) {
        const found = STORY_CASES.findIndex((c) => c.id === caseId);
        if (found >= 0) this.caseIndex = found;
      }
      this.screen = "playing";
      this.phase = "pinning";
      this.chapterIndex = 0;
      this.pinnedRecords = [];
      this.currentChapterWrongIds.clear();
      this.currentThemeWrongIds.clear();
      this.chapterSolvedWaiting = false;
      this.inspectedChapter = null;
      this.score = 0;
      this.attempts = 0;
      this.correctPins = 0;
      this.themeMastered = false;
      this.masteredStatement = "";
      this.feedbackKind = "neutral";
      this.feedbackTag = "Editorial Brief";
      this.feedbackText = `Initial belief: ${this.currentCase.initialBelief} Pin the turning-point excerpt that reveals or shifts this belief.`;
      this.syncUI();
    }
    attemptPinExcerpt(excerpt) {
      if (this.phase !== "pinning" || this.chapterSolvedWaiting) return;
      if (this.currentChapterWrongIds.has(excerpt.id)) return;
      const ch = this.currentCase.chapters[this.chapterIndex];
      this.attempts++;
      if (excerpt.isTurningPoint) {
        const firstTry = this.currentChapterWrongIds.size === 0;
        this.correctPins++;
        this.score += firstTry ? 150 : 90;
        this.pinnedRecords.push({
          chapterNumber: ch.chapterNumber,
          act: ch.act,
          quote: excerpt,
          firstTry
        });
        this.chapterSolvedWaiting = true;
        this.inspectedChapter = null;
        this.feedbackKind = "correct";
        this.feedbackTag = excerpt.tag;
        this.feedbackText = excerpt.feedback;
        const isActEnd = ch.chapterNumber % 2 === 0;
        if (isActEnd) {
          this.audio.playActComplete();
          this.radar.emitBurst(ch.chapterNumber, ch.act, 30);
        } else {
          this.audio.playPin();
          this.radar.emitBurst(ch.chapterNumber, ch.act, 20);
        }
        navigator.vibrate?.(15);
      } else {
        this.currentChapterWrongIds.add(excerpt.id);
        this.feedbackKind = "wrong";
        this.feedbackTag = `${excerpt.tag} \u2014 Not a Turning Point`;
        this.feedbackText = excerpt.feedback;
        this.audio.playWrong();
        navigator.vibrate?.([12, 30, 12]);
      }
      this.syncUI();
    }
    advanceFromChapter() {
      if (!this.chapterSolvedWaiting) return;
      this.chapterSolvedWaiting = false;
      this.currentChapterWrongIds.clear();
      if (this.chapterIndex < this.currentCase.chapters.length - 1) {
        this.chapterIndex++;
        const ch = this.currentCase.chapters[this.chapterIndex];
        this.feedbackKind = "neutral";
        this.feedbackTag = `Act ${ch.act === 1 ? "I" : ch.act === 2 ? "II" : "III"} \xB7 ${ch.actTitle}`;
        this.feedbackText = this.isCoarsePointer ? "Tap or drag the turning-point quote onto the pulsing radar node." : "Click or drag the turning-point quote onto the pulsing radar node (or press 1\u20133).";
      } else {
        this.phase = "synthesis";
        this.inspectedChapter = null;
        this.feedbackKind = "neutral";
        this.feedbackTag = "Full-Arc Synthesis Unlocked";
        this.feedbackText = "All 6 turning points are plotted! Select the nuanced theme statement that accounts for the entire three-act arc\u2014not just Chapter 1.";
      }
      this.syncUI();
    }
    attemptSelectTheme(candidate) {
      if (this.phase !== "synthesis") return;
      if (this.currentThemeWrongIds.has(candidate.id)) return;
      this.attempts++;
      if (candidate.isCorrect) {
        const firstTry = this.currentThemeWrongIds.size === 0;
        this.correctPins++;
        this.score += firstTry ? 250 : 150;
        this.themeMastered = true;
        this.masteredStatement = candidate.statement;
        this.phase = "report";
        this.screen = "gameover";
        this.audio.playVictory();
        this.radar.emitBurst(6, 3, 36);
        navigator.vibrate?.([20, 40, 25]);
        this.persistCaseCompletion();
        this.syncUI();
        requestAnimationFrame(() => {
          renderMiniRadar(this.reportMiniCanvas, this.currentCase);
        });
      } else {
        this.currentThemeWrongIds.add(candidate.id);
        this.feedbackKind = "wrong";
        this.feedbackTag = `${candidate.scopeLabel} \u2014 Incomplete Theme`;
        this.feedbackText = candidate.feedback;
        this.audio.playWrong();
        this.syncUI();
      }
    }
    persistCaseCompletion() {
      const acc = this.getAccuracy();
      const rank = this.getEditorRank();
      const prev = this.savedProgress.completedCases[this.currentCase.id];
      if (!prev || this.score > prev.bestScore) {
        this.savedProgress.completedCases[this.currentCase.id] = {
          bestScore: this.score,
          bestAccuracy: acc,
          rank
        };
        void saveState(STORAGE_KEY, this.savedProgress);
        this.renderTitleCases();
      }
    }
    beginCardDrag(e, excerpt) {
      if (this.phase !== "pinning" || this.chapterSolvedWaiting) return;
      if (this.currentChapterWrongIds.has(excerpt.id)) return;
      this.audio.unlockAndStartBgm();
      this.activePointerId = e.pointerId;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.dragMoved = false;
      this.drag.excerptId = excerpt.id;
      this.drag.pointerX = e.clientX;
      this.drag.pointerY = e.clientY;
      this.drag.active = false;
      this.drag.overTarget = false;
    }
    onGlobalPointerMove(e) {
      if (this.activePointerId !== e.pointerId || !this.drag.excerptId) return;
      const dist = Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY);
      if (!this.dragMoved && dist > 10) {
        this.dragMoved = true;
        this.drag.active = true;
        this.createDragGhost(this.drag.excerptId, e.clientX, e.clientY);
      }
      if (this.drag.active) {
        this.drag.pointerX = e.clientX;
        this.drag.pointerY = e.clientY;
        this.drag.overTarget = this.radar.isOverRadarArea(e.clientX, e.clientY);
        if (this.dragGhostEl) {
          this.dragGhostEl.style.transform = `translate3d(${e.clientX - 110}px, ${e.clientY - 26}px, 0)`;
          this.dragGhostEl.classList.toggle("over-target", this.drag.overTarget);
        }
      }
    }
    onGlobalPointerUp(e) {
      if (this.activePointerId !== e.pointerId) return;
      const excerptId = this.drag.excerptId;
      const wasDragging = this.drag.active;
      const droppedOnRadar = this.drag.overTarget;
      this.activePointerId = null;
      this.drag.active = false;
      this.drag.excerptId = null;
      this.drag.overTarget = false;
      this.removeDragGhost();
      if (!excerptId || this.phase !== "pinning") return;
      const ch = this.currentCase.chapters[this.chapterIndex];
      const excerpt = ch?.excerpts.find((q) => q.id === excerptId);
      if (!excerpt) return;
      if (!wasDragging || droppedOnRadar) {
        this.attemptPinExcerpt(excerpt);
      }
    }
    createDragGhost(excerptId, x, y) {
      this.removeDragGhost();
      const ch = this.currentCase.chapters[this.chapterIndex];
      const excerpt = ch?.excerpts.find((q) => q.id === excerptId);
      if (!excerpt) return;
      const ghost = document.createElement("div");
      ghost.className = "drag-ghost";
      ghost.textContent = excerpt.text.length > 74 ? `${excerpt.text.slice(0, 74)}\u2026` : excerpt.text;
      ghost.style.transform = `translate3d(${x - 110}px, ${y - 26}px, 0)`;
      document.body.appendChild(ghost);
      this.dragGhostEl = ghost;
    }
    removeDragGhost() {
      if (this.dragGhostEl) {
        this.dragGhostEl.remove();
        this.dragGhostEl = null;
      }
    }
    updateMuteButton() {
      const muted = this.audio.isMuted();
      this.hudMuteBtn.textContent = muted ? "\u{1F507} Muted" : "\u{1F50A} Audio";
      this.hudMuteBtn.setAttribute("aria-pressed", String(muted));
    }
    syncUI() {
      this.titleOverlay.classList.toggle("hidden", this.screen !== "title");
      this.hudBar.classList.toggle("hidden", this.screen === "title");
      this.workspaceEl.classList.toggle("hidden", this.screen === "title");
      this.reportOverlay.classList.toggle("hidden", this.phase !== "report");
      this.hudCaseTitle.textContent = `${this.currentCase.title} \xB7 ${this.currentCase.protagonist}`;
      this.hudScore.textContent = String(this.score);
      this.hudAccuracy.textContent = `${this.getAccuracy()}%`;
      const activeCh = this.currentCase.chapters[this.chapterIndex];
      const currentStage = this.phase === "pinning" ? activeCh.act : this.phase === "synthesis" ? 4 : 5;
      this.actSteps.forEach((stepEl) => {
        const stageNum = Number(stepEl.dataset.stage || "1");
        stepEl.classList.toggle("active", stageNum === currentStage);
        stepEl.classList.toggle("done", stageNum < currentStage);
      });
      if (this.screen === "title") return;
      if (this.phase === "pinning") {
        const col = ACT_COLORS[activeCh.act];
        this.radarTelemetryEl.innerHTML = `
        <span class="tele-dot" style="background:${col.main}"></span>
        <span>TARGET: <strong>CH.${activeCh.chapterNumber} \xB7 ${activeCh.title}</strong></span>
        <span class="tele-sep">|</span>
        <span>PINNED: <strong>${this.pinnedRecords.length}/6</strong></span>
      `;
      } else {
        this.radarTelemetryEl.innerHTML = `
        <span class="tele-dot" style="background:#38bdf8"></span>
        <span>ARC COMPLETE: <strong>6/6 TURNING POINTS PLOTTED</strong></span>
      `;
      }
      this.renderNodeInspector();
      if (this.phase === "pinning") {
        this.renderPinningDeck();
      } else if (this.phase === "synthesis") {
        this.renderSynthesisDeck();
      } else if (this.phase === "report") {
        this.renderReportCard();
      }
    }
    renderNodeInspector() {
      if (this.inspectedChapter === null) {
        this.nodeInspectorEl.classList.add("hidden");
        return;
      }
      const rec = this.pinnedRecords.find((r) => r.chapterNumber === this.inspectedChapter);
      if (!rec) {
        this.nodeInspectorEl.classList.add("hidden");
        return;
      }
      const ch = this.currentCase.chapters[rec.chapterNumber - 1];
      this.nodeInspectorEl.classList.remove("hidden");
      this.nodeInspectorEl.innerHTML = `
      <div class="insp-head">CH.${ch.chapterNumber} \xB7 ${ch.title} (${ch.shiftLabel})</div>
      <div class="insp-quote">${rec.quote.text}</div>
    `;
    }
    renderPinningDeck() {
      const ch = this.currentCase.chapters[this.chapterIndex];
      const col = ACT_COLORS[ch.act];
      this.deckHeaderAct.textContent = `ACT ${ch.act === 1 ? "I" : ch.act === 2 ? "II" : "III"} \xB7 ${ch.actTitle.toUpperCase()}`;
      this.deckHeaderAct.style.color = col.main;
      this.deckHeaderAct.style.borderColor = col.main;
      this.deckHeaderChapter.textContent = `Chapter ${ch.chapterNumber}: ${ch.title}`;
      this.deckContext.textContent = ch.context;
      this.deckHint.textContent = this.isCoarsePointer ? "Tap or drag the turning-point quote to pin it on the radar." : "Click or drag the turning-point quote onto the radar node (keys 1\u20133).";
      this.cardsContainer.innerHTML = "";
      ch.excerpts.forEach((ex, i) => {
        const card = document.createElement("button");
        card.type = "button";
        const isWrong = this.currentChapterWrongIds.has(ex.id);
        const isSolvedCorrect = this.chapterSolvedWaiting && ex.isTurningPoint;
        card.className = "excerpt-card";
        if (isWrong) card.classList.add("is-wrong");
        if (isSolvedCorrect) card.classList.add("is-correct");
        if (this.chapterSolvedWaiting && !ex.isTurningPoint) card.classList.add("is-dimmed");
        card.disabled = isWrong || this.chapterSolvedWaiting;
        card.innerHTML = `
        <span class="card-num">${i + 1}</span>
        <span class="card-text">${ex.text}</span>
        ${isSolvedCorrect ? '<span class="card-status ok">PINNED</span>' : ""}
        ${isWrong ? '<span class="card-status bad">PLOT DETAIL</span>' : ""}
      `;
        card.addEventListener("pointerdown", (e) => {
          if (e.button !== 0 && e.pointerType === "mouse") return;
          this.beginCardDrag(e, ex);
        });
        this.cardsContainer.appendChild(card);
      });
      this.renderFeedbackBox(
        this.chapterSolvedWaiting,
        this.chapterIndex < this.currentCase.chapters.length - 1 ? `Next: Chapter ${this.chapterIndex + 2} \u2192` : "Synthesize Theme \u2192"
      );
    }
    renderSynthesisDeck() {
      this.deckHeaderAct.textContent = "THEME SYNTHESIS \xB7 FULL 3-ACT ARC";
      this.deckHeaderAct.style.color = "#38bdf8";
      this.deckHeaderAct.style.borderColor = "#38bdf8";
      this.deckHeaderChapter.textContent = "Select the Nuanced Theme Statement";
      this.deckContext.textContent = `Account for ${this.currentCase.protagonist}\u2019s complete journey from Act I (${this.currentCase.initialBelief}) through Act II\u2019s fracture to Act III\u2019s transformation.`;
      this.deckHint.textContent = this.isCoarsePointer ? "Tap the statement that captures all three acts." : "Click the statement that captures the full three-act arc (keys 1\u20134).";
      this.cardsContainer.innerHTML = "";
      this.currentCase.themeCandidates.forEach((cand, i) => {
        const card = document.createElement("button");
        card.type = "button";
        const isWrong = this.currentThemeWrongIds.has(cand.id);
        card.className = `excerpt-card theme-card${isWrong ? " is-wrong" : ""}`;
        card.disabled = isWrong;
        card.innerHTML = `
        <span class="card-num">${i + 1}</span>
        <span class="card-text">${cand.statement}</span>
        ${isWrong ? `<span class="card-status bad">${cand.scopeLabel.toUpperCase()}</span>` : ""}
      `;
        card.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.attemptSelectTheme(cand);
        });
        this.cardsContainer.appendChild(card);
      });
      this.renderFeedbackBox(false, "");
    }
    renderFeedbackBox(showNextBtn, nextLabel) {
      this.feedbackBox.className = `feedback-box kind-${this.feedbackKind}`;
      this.feedbackTagEl.textContent = this.feedbackTag;
      this.feedbackBodyEl.textContent = this.feedbackText;
      this.nextActionBtn.classList.toggle("hidden", !showNextBtn);
      if (showNextBtn) {
        this.nextActionBtn.textContent = nextLabel;
      }
    }
    renderReportCard() {
      this.reportRankEl.textContent = this.getEditorRank();
      this.reportScoreEl.textContent = String(this.score);
      this.reportAccuracyEl.textContent = `${this.getAccuracy()}%`;
      this.reportCaseEl.textContent = `${this.currentCase.title} \u2014 ${this.currentCase.protagonist} (${this.currentCase.role})`;
      this.reportThemeEl.textContent = `\u201C${this.masteredStatement}\u201D`;
      const acts = [
        { act: 1, label: "Act I \xB7 Belief Tested" },
        { act: 2, label: "Act II \xB7 Belief Fractured" },
        { act: 3, label: "Act III \xB7 Belief Transformed" }
      ];
      this.reportQuotesEl.innerHTML = "";
      for (const a of acts) {
        const actRecs = this.pinnedRecords.filter((r) => r.act === a.act);
        const col = ACT_COLORS[a.act].main;
        const highlight = actRecs[actRecs.length - 1];
        if (!highlight) continue;
        const row = document.createElement("div");
        row.className = "report-act-row";
        row.style.borderLeftColor = col;
        row.innerHTML = `
        <div class="report-act-title" style="color:${col}">${a.label} \xB7 Ch.${highlight.chapterNumber}</div>
        <div class="report-act-quote">${highlight.quote.text}</div>
      `;
        this.reportQuotesEl.appendChild(row);
      }
      const nextIdx = (this.caseIndex + 1) % STORY_CASES.length;
      this.reportNextBtn.textContent = `Next Case: ${STORY_CASES[nextIdx].title} \u2192`;
    }
    getSnapshot() {
      const ch = this.currentCase.chapters[this.chapterIndex];
      return {
        screen: this.screen,
        phase: this.phase,
        caseId: this.currentCase.id,
        caseTitle: this.currentCase.title,
        chapterIndex: this.chapterIndex,
        pinnedCount: this.pinnedRecords.length,
        score: this.score,
        lives: 3,
        attempts: this.attempts,
        correctPins: this.correctPins,
        accuracy: this.getAccuracy(),
        themeMastered: this.themeMastered,
        muted: this.audio.isMuted(),
        player: {
          rank: this.getEditorRank(),
          activeChapter: ch.chapterNumber,
          activeAct: ch.act
        }
      };
    }
    renderFrame(dt) {
      if (!this.paused) {
        this.radar.step(dt);
      }
      const targetRect = this.screen === "title" ? null : this.radarStageEl.getBoundingClientRect();
      this.radar.render({
        screen: this.screen,
        phase: this.phase,
        storyCase: this.currentCase,
        pinnedCount: this.pinnedRecords.length,
        activeChapterIndex: this.chapterIndex,
        inspectedChapter: this.inspectedChapter,
        drag: this.drag,
        targetRect
      });
    }
    startLoop() {
      const tick = (now) => {
        const dt = this.lastTimestamp ? (now - this.lastTimestamp) / 1e3 : 0.016;
        this.lastTimestamp = now;
        this.renderFrame(dt);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds / 0.016));
          for (let i = 0; i < steps; i++) {
            self.renderFrame(0.016);
          }
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        startCase(caseId) {
          self.startCase(caseId);
        },
        pinActiveCorrect() {
          if (self.screen !== "playing" || self.phase !== "pinning") return false;
          if (self.chapterSolvedWaiting) {
            self.advanceFromChapter();
            return true;
          }
          const ch = self.currentCase.chapters[self.chapterIndex];
          const tp = ch?.excerpts.find((q) => q.isTurningPoint);
          if (!tp) return false;
          self.attemptPinExcerpt(tp);
          return true;
        },
        selectCorrectTheme() {
          if (self.screen !== "playing" || self.phase !== "synthesis") return false;
          const good = self.currentCase.themeCandidates.find((t) => t.isCorrect);
          if (!good) return false;
          self.attemptSelectTheme(good);
          return true;
        }
      };
    }
  };
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    new ThemeShiftGame();
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvcmFkYXJDYW52YXMudHMiLCAiLi4vc3JjL3N0b3JpZXMudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgVFJBQ0tTID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2VkaXRvcmlhbC5tcDMnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgcGluOiAnYXNzZXRzL2F1ZGlvL3NmeF9waW4ud2F2JyxcbiAgd3Jvbmc6ICdhc3NldHMvYXVkaW8vc2Z4X3dyb25nLndhdicsXG4gIGFjdENvbXBsZXRlOiAnYXNzZXRzL2F1ZGlvL3NmeF9hY3RfY29tcGxldGUud2F2JyxcbiAgdmljdG9yeTogJ2Fzc2V0cy9hdWRpby9zZnhfdmljdG9yeS53YXYnXG59O1xuXG5leHBvcnQgY2xhc3MgR2FtZUF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3RoZW1lX3NoaWZ0X3JhZGFyX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDBcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLm1nci5sb2FkKFRSQUNLUyk7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBBdWRpbyBkZWNvZGUgY2FuIHJldHJ5IG9uIHVubG9ja1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICB2b2lkIHRoaXMucHJlbG9hZCgpLnRoZW4oKCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCAmJiAhdGhpcy5tZ3IuaXNNdXRlZCgpKSB7XG4gICAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIGZhZGVNczogNjAwIH0pO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC41NSwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlQaW4oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgncGluJywgeyB2b2x1bWU6IDAuNzIsIGppdHRlcjogMC4wMiB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5V3JvbmcoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnd3JvbmcnLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5QWN0Q29tcGxldGUoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnYWN0Q29tcGxldGUnLCB7IHZvbHVtZTogMC43NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VmljdG9yeSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCd2aWN0b3J5JywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCAmJiB0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgZmFkZU1zOiAzMDAgfSk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7XG4gIEFjdE51bWJlcixcbiAgRHJhZ1ByZXZpZXcsXG4gIEdhbWVTY3JlZW4sXG4gIFBsYXlQaGFzZSxcbiAgUmFkYXJOb2RlUG9pbnQsXG4gIFN0b3J5Q2FzZVxufSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFNwYXJrUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbn1cblxuaW50ZXJmYWNlIEFtYmllbnRNb3RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNvbnN0IEFDVF9DT0xPUlM6IFJlY29yZDxBY3ROdW1iZXIsIHsgbWFpbjogc3RyaW5nOyBnbG93OiBzdHJpbmc7IHNvZnQ6IHN0cmluZzsgbmFtZTogc3RyaW5nIH0+ID0ge1xuICAxOiB7XG4gICAgbWFpbjogJyNmNTllMGInLFxuICAgIGdsb3c6ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC41NSknLFxuICAgIHNvZnQ6ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC4xMCknLFxuICAgIG5hbWU6ICdBQ1QgSSBcdTAwQjcgVEVTVEVEJ1xuICB9LFxuICAyOiB7XG4gICAgbWFpbjogJyNmYjcxODUnLFxuICAgIGdsb3c6ICdyZ2JhKDI1MSwgMTEzLCAxMzMsIDAuNTUpJyxcbiAgICBzb2Z0OiAncmdiYSgyNTEsIDExMywgMTMzLCAwLjEwKScsXG4gICAgbmFtZTogJ0FDVCBJSSBcdTAwQjcgRlJBQ1RVUkVEJ1xuICB9LFxuICAzOiB7XG4gICAgbWFpbjogJyMzOGJkZjgnLFxuICAgIGdsb3c6ICdyZ2JhKDU2LCAxODksIDI0OCwgMC41OCknLFxuICAgIHNvZnQ6ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4xMSknLFxuICAgIG5hbWU6ICdBQ1QgSUlJIFx1MDBCNyBUUkFOU0ZPUk1FRCdcbiAgfVxufTtcblxuZXhwb3J0IGludGVyZmFjZSBSYWRhclJlbmRlclN0YXRlIHtcbiAgc2NyZWVuOiBHYW1lU2NyZWVuO1xuICBwaGFzZTogUGxheVBoYXNlO1xuICBzdG9yeUNhc2U6IFN0b3J5Q2FzZTtcbiAgcGlubmVkQ291bnQ6IG51bWJlcjsgLy8gMC4uNlxuICBhY3RpdmVDaGFwdGVySW5kZXg6IG51bWJlcjsgLy8gMC4uNVxuICBpbnNwZWN0ZWRDaGFwdGVyOiBudW1iZXIgfCBudWxsOyAvLyAxLi42XG4gIGRyYWc6IERyYWdQcmV2aWV3O1xuICB0YXJnZXRSZWN0OiBET01SZWN0IHwgbnVsbDtcbn1cblxuZXhwb3J0IGNsYXNzIFJhZGFyQ2FudmFzIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGJnSW1hZ2U6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYmdSZWFkeSA9IGZhbHNlO1xuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcblxuICBwcml2YXRlIGN4ID0gNDAwO1xuICBwcml2YXRlIGN5ID0gMzYwO1xuICBwcml2YXRlIHJhZGl1cyA9IDIxMDtcblxuICBwcml2YXRlIG5vZGVQb2ludHM6IFJhZGFyTm9kZVBvaW50W10gPSBbXTtcbiAgcHJpdmF0ZSBzcGFya3M6IFNwYXJrUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIG1vdGVzOiBBbWJpZW50TW90ZVtdID0gW107XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBhY3F1aXJlIDJEIGNvbnRleHQgZm9yIHJhZGFyIGNhbnZhcycpO1xuICAgIH1cbiAgICB0aGlzLmN0eCA9IGN0eDtcblxuICAgIHRoaXMuYmdJbWFnZSA9IG5ldyBJbWFnZSgpO1xuICAgIHRoaXMuYmdJbWFnZS5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmJnUmVhZHkgPSB0cnVlO1xuICAgIH07XG4gICAgdGhpcy5iZ0ltYWdlLnNyYyA9ICdhc3NldHMvYmFja2dyb3VuZHMvZWRpdG9yaWFsX2Rlc2sucG5nJztcblxuICAgIHRoaXMuaW5pdE1vdGVzKCk7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdE1vdGVzKCk6IHZvaWQge1xuICAgIHRoaXMubW90ZXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI4OyBpKyspIHtcbiAgICAgIHRoaXMubW90ZXMucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjAwOCxcbiAgICAgICAgdnk6IC0wLjAwNCAtIE1hdGgucmFuZG9tKCkgKiAwLjAwOCxcbiAgICAgICAgcjogMS4wICsgTWF0aC5yYW5kb20oKSAqIDEuOCxcbiAgICAgICAgYWxwaGE6IDAuMTUgKyBNYXRoLnJhbmRvbSgpICogMC4zNSxcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMlxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICB0aGlzLmhlaWdodCA9IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IodGhpcy53aWR0aCAqIHRoaXMuZHByKSk7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIHRoaXMuZHByKSk7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt0aGlzLndpZHRofXB4YDtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5oZWlnaHQgPSBgJHt0aGlzLmhlaWdodH1weGA7XG4gIH1cblxuICBwdWJsaWMgZW1pdEJ1cnN0KGNoYXB0ZXJOdW1iZXI6IG51bWJlciwgYWN0OiBBY3ROdW1iZXIsIGNvdW50ID0gMjIpOiB2b2lkIHtcbiAgICBjb25zdCBwdCA9IHRoaXMubm9kZVBvaW50cy5maW5kKChuKSA9PiBuLmNoYXB0ZXJOdW1iZXIgPT09IGNoYXB0ZXJOdW1iZXIpO1xuICAgIGlmICghcHQpIHJldHVybjtcbiAgICBjb25zdCBwYWxldHRlID0gW0FDVF9DT0xPUlNbYWN0XS5tYWluLCAnI2ZkZTY4YScsICcjZTBmMmZlJywgJyNmZmZmZmYnXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjM1O1xuICAgICAgY29uc3Qgc3BkID0gNDggKyBNYXRoLnJhbmRvbSgpICogMTM1O1xuICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgIHg6IHB0LngsXG4gICAgICAgIHk6IHB0LnksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC41NSArIE1hdGgucmFuZG9tKCkgKiAwLjQ1LFxuICAgICAgICBzaXplOiAyLjAgKyBNYXRoLnJhbmRvbSgpICogMi44LFxuICAgICAgICBjb2xvcjogcGFsZXR0ZVtpICUgcGFsZXR0ZS5sZW5ndGhdXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZ2V0Tm9kZVBvaW50cygpOiBSYWRhck5vZGVQb2ludFtdIHtcbiAgICByZXR1cm4gdGhpcy5ub2RlUG9pbnRzO1xuICB9XG5cbiAgcHVibGljIGdldEFjdGl2ZVRhcmdldE5vZGUoYWN0aXZlQ2hhcHRlckluZGV4OiBudW1iZXIpOiBSYWRhck5vZGVQb2ludCB8IG51bGwge1xuICAgIHJldHVybiB0aGlzLm5vZGVQb2ludHNbYWN0aXZlQ2hhcHRlckluZGV4XSA/PyBudWxsO1xuICB9XG5cbiAgcHVibGljIGhpdFRlc3ROb2RlKHg6IG51bWJlciwgeTogbnVtYmVyLCBoaXRSYWRpdXMgPSAyOCk6IFJhZGFyTm9kZVBvaW50IHwgbnVsbCB7XG4gICAgbGV0IGJlc3Q6IFJhZGFyTm9kZVBvaW50IHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3REaXN0ID0gaGl0UmFkaXVzO1xuICAgIGZvciAoY29uc3QgcHQgb2YgdGhpcy5ub2RlUG9pbnRzKSB7XG4gICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChwdC54IC0geCwgcHQueSAtIHkpO1xuICAgICAgaWYgKGQgPD0gYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICBiZXN0ID0gcHQ7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBiZXN0O1xuICB9XG5cbiAgcHVibGljIGlzT3ZlclJhZGFyQXJlYSh4OiBudW1iZXIsIHk6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIHJldHVybiBNYXRoLmh5cG90KHggLSB0aGlzLmN4LCB5IC0gdGhpcy5jeSkgPD0gdGhpcy5yYWRpdXMgKyA0ODtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5taW4oTWF0aC5tYXgoZHQsIDApLCAwLjEpO1xuICAgIHRoaXMudGltZSArPSBjbGFtcGVkO1xuXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMubW90ZXMpIHtcbiAgICAgIG0ueCArPSBtLnZ4ICogY2xhbXBlZDtcbiAgICAgIG0ueSArPSBtLnZ5ICogY2xhbXBlZDtcbiAgICAgIGlmIChtLnkgPCAtMC4wNSkgbS55ID0gMS4wNTtcbiAgICAgIGlmIChtLnggPCAtMC4wNSkgbS54ID0gMS4wNTtcbiAgICAgIGlmIChtLnggPiAxLjA1KSBtLnggPSAtMC4wNTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5zcGFya3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNwYXJrc1tpXTtcbiAgICAgIHMubGlmZSArPSBjbGFtcGVkO1xuICAgICAgaWYgKHMubGlmZSA+PSBzLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5zcGFya3Muc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHMueCArPSBzLnZ4ICogY2xhbXBlZDtcbiAgICAgIHMueSArPSBzLnZ5ICogY2xhbXBlZDtcbiAgICAgIHMudnggKj0gTWF0aC5wb3coMC4wOCwgY2xhbXBlZCk7XG4gICAgICBzLnZ5ICo9IE1hdGgucG93KDAuMDgsIGNsYW1wZWQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc3RhdGU6IFJhZGFyUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgLy8gMS4gQmFja2dyb3VuZCBlZGl0b3JpYWwgZHJhZnRpbmcgc3VyZmFjZVxuICAgIHRoaXMuZHJhd0JhY2tncm91bmQoY3R4KTtcblxuICAgIC8vIDIuIEFtYmllbnQgZmxvYXRpbmcgZWRpdG9yaWFsIG1vdGVzXG4gICAgdGhpcy5kcmF3TW90ZXMoY3R4KTtcblxuICAgIC8vIDMuIERldGVybWluZSByYWRhciBnZW9tZXRyeSBmcm9tIHRhcmdldCBzdGFnZSByZWN0IChvciBmdWxsIGNlbnRlciBvbiB0aXRsZSlcbiAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAndGl0bGUnIHx8ICFzdGF0ZS50YXJnZXRSZWN0IHx8IHN0YXRlLnRhcmdldFJlY3Qud2lkdGggPCA0MCkge1xuICAgICAgdGhpcy5jeCA9IHRoaXMud2lkdGggKiAwLjU7XG4gICAgICB0aGlzLmN5ID0gdGhpcy5oZWlnaHQgKiAwLjUyO1xuICAgICAgdGhpcy5yYWRpdXMgPSBNYXRoLm1heCgxMDUsIE1hdGgubWluKHRoaXMud2lkdGggKiAwLjM0LCB0aGlzLmhlaWdodCAqIDAuMzYsIDI2MCkpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCByID0gc3RhdGUudGFyZ2V0UmVjdDtcbiAgICAgIHRoaXMuY3ggPSByLmxlZnQgKyByLndpZHRoICogMC41O1xuICAgICAgdGhpcy5jeSA9IHIudG9wICsgci5oZWlnaHQgKiAwLjQ4O1xuICAgICAgY29uc3QgY29tcGFjdCA9IE1hdGgubWluKHIud2lkdGgsIHIuaGVpZ2h0KSA8IDMyMDtcbiAgICAgIGNvbnN0IHBhZFggPSBjb21wYWN0ID8gNTIgOiA3NjtcbiAgICAgIGNvbnN0IHBhZFkgPSBjb21wYWN0ID8gMzggOiA1NDtcbiAgICAgIHRoaXMucmFkaXVzID0gTWF0aC5tYXgoNzYsIE1hdGgubWluKHIud2lkdGggKiAwLjUgLSBwYWRYLCByLmhlaWdodCAqIDAuNSAtIHBhZFksIDIxNSkpO1xuICAgIH1cblxuICAgIC8vIDQuIENvbXB1dGUgNiBjaGFwdGVyIG5vZGUgY29vcmRpbmF0ZXMgY2xvY2t3aXNlIHN0YXJ0aW5nIGZyb20gLTEyMFx1MDBCMCAodG9wLWxlZnQgb2YgQWN0IEkpXG4gICAgdGhpcy5ub2RlUG9pbnRzID0gc3RhdGUuc3RvcnlDYXNlLmNoYXB0ZXJzLm1hcCgoY2gsIGlkeCkgPT4ge1xuICAgICAgLy8gMyBzZWN0b3JzIG9mIDEyMCBkZWcgZWFjaDsgMiBjaGFwdGVycyBwZXIgc2VjdG9yXG4gICAgICAvLyBBY3QgSTogLTEyMFx1MDBCMCB0byAwXHUwMEIwIC0+IENoMSBhdCAtOTBcdTAwQjAsIENoMiBhdCAtMzBcdTAwQjBcbiAgICAgIC8vIEFjdCBJSTogMFx1MDBCMCB0byAxMjBcdTAwQjAgLT4gQ2gzIGF0IDMwXHUwMEIwLCBDaDQgYXQgOTBcdTAwQjBcbiAgICAgIC8vIEFjdCBJSUk6IDEyMFx1MDBCMCB0byAyNDBcdTAwQjAgLT4gQ2g1IGF0IDE1MFx1MDBCMCwgQ2g2IGF0IDIxMFx1MDBCMFxuICAgICAgY29uc3QgYW5nbGUgPSAoKC05MCArIGlkeCAqIDYwKSAqIE1hdGguUEkpIC8gMTgwO1xuICAgICAgY29uc3QgciA9IHRoaXMucmFkaXVzICogY2gucmFkYXJEZXB0aDtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIGNoYXB0ZXJOdW1iZXI6IGNoLmNoYXB0ZXJOdW1iZXIsXG4gICAgICAgIGFjdDogY2guYWN0LFxuICAgICAgICB4OiB0aGlzLmN4ICsgTWF0aC5jb3MoYW5nbGUpICogcixcbiAgICAgICAgeTogdGhpcy5jeSArIE1hdGguc2luKGFuZ2xlKSAqIHIsXG4gICAgICAgIGFuZ2xlLFxuICAgICAgICByYWRpdXM6IHJcbiAgICAgIH07XG4gICAgfSk7XG5cbiAgICAvLyBPbiB0aXRsZSBzY3JlZW4sIHNob3cgYSBzb2Z0bHkgYnJlYXRoaW5nIHByZXZpZXcgYXJjIGFjcm9zcyBhbGwgNiBub2Rlc1xuICAgIGNvbnN0IGVmZmVjdGl2ZVBpbm5lZCA9IHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJyA/IDYgOiBzdGF0ZS5waW5uZWRDb3VudDtcbiAgICBjb25zdCBpc1ByZXZpZXcgPSBzdGF0ZS5zY3JlZW4gPT09ICd0aXRsZSc7XG5cbiAgICB0aGlzLmRyYXdSYWRhckJhc2UoY3R4LCBpc1ByZXZpZXcpO1xuICAgIHRoaXMuZHJhd1N3ZWVwQmVhbShjdHgsIGlzUHJldmlldyA/IDAuMTQgOiAwLjE4KTtcbiAgICB0aGlzLmRyYXdUaGVtZUFyZWFBbmRUaHJlYWRzKGN0eCwgc3RhdGUsIGVmZmVjdGl2ZVBpbm5lZCwgaXNQcmV2aWV3KTtcbiAgICB0aGlzLmRyYXdDaGFwdGVyTm9kZXMoY3R4LCBzdGF0ZSwgZWZmZWN0aXZlUGlubmVkLCBpc1ByZXZpZXcpO1xuXG4gICAgaWYgKHN0YXRlLmRyYWcuYWN0aXZlICYmIHN0YXRlLnBoYXNlID09PSAncGlubmluZycgJiYgc3RhdGUuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuZHJhd0RyYWdUZXRoZXIoY3R4LCBzdGF0ZSk7XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3U3BhcmtzKGN0eCk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmFja2dyb3VuZChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzBjMTMyMic7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIGlmICh0aGlzLmJnUmVhZHkpIHtcbiAgICAgIGNvbnN0IGltZ1cgPSB0aGlzLmJnSW1hZ2UubmF0dXJhbFdpZHRoIHx8IDIwNDg7XG4gICAgICBjb25zdCBpbWdIID0gdGhpcy5iZ0ltYWdlLm5hdHVyYWxIZWlnaHQgfHwgMTAyNDtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodGhpcy53aWR0aCAvIGltZ1csIHRoaXMuaGVpZ2h0IC8gaW1nSCk7XG4gICAgICBjb25zdCBkdyA9IGltZ1cgKiBzY2FsZTtcbiAgICAgIGNvbnN0IGRoID0gaW1nSCAqIHNjYWxlO1xuICAgICAgY29uc3QgZHggPSAodGhpcy53aWR0aCAtIGR3KSAqIDAuNTtcbiAgICAgIGNvbnN0IGR5ID0gKHRoaXMuaGVpZ2h0IC0gZGgpICogMC41O1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC44NTtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iZ0ltYWdlLCBkeCwgZHksIGR3LCBkaCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSByYWRpYWwgZm9jdXMgdmlnbmV0dGVcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdGhpcy5jeCxcbiAgICAgIHRoaXMuY3ksXG4gICAgICB0aGlzLnJhZGl1cyAqIDAuMTUsXG4gICAgICB0aGlzLmN4LFxuICAgICAgdGhpcy5jeSxcbiAgICAgIE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuNzhcbiAgICApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDE1LCAyMywgNDIsIDAuMTUpJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNiwgMTAsIDIwLCAwLjY4KScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdNb3RlcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1vdGVzKSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNjUgKyAwLjM1ICogTWF0aC5zaW4odGhpcy50aW1lICogMS40ICsgbS5waGFzZSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKG0ueCAqIHRoaXMud2lkdGgsIG0ueSAqIHRoaXMuaGVpZ2h0LCBtLnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyNTEsIDE5MSwgMzYsICR7bS5hbHBoYSAqIHB1bHNlfSlgO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdSYWRhckJhc2UoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIGlzUHJldmlldzogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGN4ID0gdGhpcy5jeDtcbiAgICBjb25zdCBjeSA9IHRoaXMuY3k7XG4gICAgY29uc3QgUiA9IHRoaXMucmFkaXVzO1xuICAgIGNvbnN0IGFscGhhU2NhbGUgPSBpc1ByZXZpZXcgPyAwLjU1IDogMS4wO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYVNjYWxlO1xuXG4gICAgLy8gMyBBY3QgU2VjdG9yIHRpbnRlZCB3ZWRnZXNcbiAgICBjb25zdCBzZWN0b3JzOiBBcnJheTx7IGFjdDogQWN0TnVtYmVyOyBzdGFydERlZzogbnVtYmVyOyBlbmREZWc6IG51bWJlciB9PiA9IFtcbiAgICAgIHsgYWN0OiAxLCBzdGFydERlZzogLTEyMCwgZW5kRGVnOiAwIH0sXG4gICAgICB7IGFjdDogMiwgc3RhcnREZWc6IDAsIGVuZERlZzogMTIwIH0sXG4gICAgICB7IGFjdDogMywgc3RhcnREZWc6IDEyMCwgZW5kRGVnOiAyNDAgfVxuICAgIF07XG5cbiAgICBmb3IgKGNvbnN0IHNlYyBvZiBzZWN0b3JzKSB7XG4gICAgICBjb25zdCBzUmFkID0gKHNlYy5zdGFydERlZyAqIE1hdGguUEkpIC8gMTgwO1xuICAgICAgY29uc3QgZVJhZCA9IChzZWMuZW5kRGVnICogTWF0aC5QSSkgLyAxODA7XG4gICAgICBjb25zdCBjb2wgPSBBQ1RfQ09MT1JTW3NlYy5hY3RdO1xuXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGN4LCBjeSk7XG4gICAgICBjdHguYXJjKGN4LCBjeSwgUiwgc1JhZCwgZVJhZCk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gY29sLnNvZnQ7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBDb2xvcmVkIG91dGVyIHJpbSBhcmMgZm9yIGVhY2ggQWN0XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4LCBjeSwgUiArIDQsIHNSYWQgKyAwLjA0LCBlUmFkIC0gMC4wNCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2wubWFpbjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYVNjYWxlICogMC43MjtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhU2NhbGU7XG5cbiAgICAgIC8vIEFjdCBTZWN0b3IgdGl0bGUgcG9zaXRpb25lZCBjbGVhbmx5IG91dHNpZGUgcmltXG4gICAgICBjb25zdCBtaWRSYWQgPSAoc1JhZCArIGVSYWQpICogMC41O1xuICAgICAgY29uc3QgbGFiZWxEaXN0ID0gUiArIChSIDwgMTMwID8gMTggOiAyNCk7XG4gICAgICBjb25zdCBseCA9IGN4ICsgTWF0aC5jb3MobWlkUmFkKSAqIGxhYmVsRGlzdDtcbiAgICAgIGNvbnN0IGx5ID0gY3kgKyBNYXRoLnNpbihtaWRSYWQpICogbGFiZWxEaXN0O1xuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7UiA8IDEzMCA/IDkgOiAxMC41fXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICBjdHguZmlsbFN0eWxlID0gY29sLm1haW47XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBpZiAoc2VjLmFjdCA9PT0gMykge1xuICAgICAgICAvLyBUd28tbGluZSBsYWJlbCBvbiB0aGUgbGVmdCBzcG9rZSBzbyBpdCBuZXZlciBjbGlwcyBob3Jpem9udGFsbHlcbiAgICAgICAgY29uc3Qgc2FmZVggPSBNYXRoLm1heCg0NiwgbHggLSAxMCk7XG4gICAgICAgIGN0eC5maWxsVGV4dCgnQUNUIElJSScsIHNhZmVYLCBseSAtIDYpO1xuICAgICAgICBjdHguZmlsbFRleHQoJ1RSQU5TRk9STUVEJywgc2FmZVgsIGx5ICsgNik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguZmlsbFRleHQoY29sLm5hbWUsIGx4LCBseSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNCBDb25jZW50cmljIGNvb3JkaW5hdGUgcmluZ3NcbiAgICBjb25zdCByaW5nTGFiZWxzID0gWydTVVJGQUNFJywgJ1RFU1RFRCcsICdGUkFDVFVSRUQnLCAnVFJBTlNGT1JNRUQnXTtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8PSA0OyBpKyspIHtcbiAgICAgIGNvbnN0IHJyID0gKFIgKiBpKSAvIDQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4LCBjeSwgcnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGkgPT09IDQgPyAncmdiYSgyMjYsIDIzMiwgMjQwLCAwLjI1KScgOiAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjE2KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gaSA9PT0gNCA/IDEuNSA6IDE7XG4gICAgICBpZiAoaSA8IDQpIGN0eC5zZXRMaW5lRGFzaChbNCwgNV0pO1xuICAgICAgZWxzZSBjdHguc2V0TGluZURhc2goW10pO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBpZiAoUiA+PSAxNDUgJiYgIWlzUHJldmlldyAmJiBpIDwgNCkge1xuICAgICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgICAgICBjdHguZm9udCA9ICc0MDAgOXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjQ4KSc7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnYm90dG9tJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KHJpbmdMYWJlbHNbaSAtIDFdLCBjeCArIDUsIGN5IC0gcnIgKyAxMSk7XG4gICAgICB9XG4gICAgfVxuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyA2IENoYXB0ZXIgU3Bva2VzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9ICgoLTkwICsgaSAqIDYwKSAqIE1hdGguUEkpIC8gMTgwO1xuICAgICAgY29uc3QgeDIgPSBjeCArIE1hdGguY29zKGFuZykgKiBSO1xuICAgICAgY29uc3QgeTIgPSBjeSArIE1hdGguc2luKGFuZykgKiBSO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhjeCwgY3kpO1xuICAgICAgY3R4LmxpbmVUbyh4MiwgeTIpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4yMCknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIFNtYWxsIHNwb2tlIHRpY2sgKyBjaGFwdGVyIGluZGV4IG5lYXIgb3V0ZXIgcmluZ1xuICAgICAgY29uc3QgdHggPSBjeCArIE1hdGguY29zKGFuZykgKiAoUiAtIDE0KTtcbiAgICAgIGNvbnN0IHR5ID0gY3kgKyBNYXRoLnNpbihhbmcpICogKFIgLSAxNCk7XG4gICAgICBjdHguZm9udCA9IGA3MDAgJHtSIDwgMTMwID8gOSA6IDEwfXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjAzLCAyMTMsIDIyNSwgMC40MiknO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxUZXh0KGBDSC4ke2kgKyAxfWAsIHR4LCB0eSk7XG4gICAgfVxuXG4gICAgLy8gQ2VudGVyIGh1YiBjb21wYXNzIGNyb3NzXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCA0LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZjU5ZTBiJztcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1N3ZWVwQmVhbShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgYWxwaGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHN3ZWVwQW5nbGUgPSAodGhpcy50aW1lICogMC40NSkgJSAoTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZSh0aGlzLmN4LCB0aGlzLmN5KTtcbiAgICBjdHgucm90YXRlKHN3ZWVwQW5nbGUpO1xuXG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgwLCAwLCAwLCAwLCAwLCB0aGlzLnJhZGl1cyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgYHJnYmEoNTYsIDE4OSwgMjQ4LCAke2FscGhhICogMC44fSlgKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1NiwgMTg5LCAyNDgsIDApJyk7XG5cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCAwKTtcbiAgICBjdHguYXJjKDAsIDAsIHRoaXMucmFkaXVzLCAtMC4zNSwgMCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCAwKTtcbiAgICBjdHgubGluZVRvKHRoaXMucmFkaXVzLCAwKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSg1NiwgMTg5LCAyNDgsICR7YWxwaGEgKiAxLjR9KWA7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjU7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RoZW1lQXJlYUFuZFRocmVhZHMoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgX3N0YXRlOiBSYWRhclJlbmRlclN0YXRlLFxuICAgIHBpbm5lZENvdW50OiBudW1iZXIsXG4gICAgaXNQcmV2aWV3OiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGlmIChwaW5uZWRDb3VudCA8PSAwKSByZXR1cm47XG5cbiAgICBjb25zdCBwdHMgPSB0aGlzLm5vZGVQb2ludHMuc2xpY2UoMCwgcGlubmVkQ291bnQpO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgaWYgKGlzUHJldmlldykgY3R4Lmdsb2JhbEFscGhhID0gMC41MjtcblxuICAgIC8vIFRyYW5zbHVjZW50IHJhZGFyIHBvbHlnb24gZmlsbCBzaG93aW5nIHRoZSBldm9sdmluZyB0aGVtZSBzaGFwZVxuICAgIGlmIChwdHMubGVuZ3RoID49IDIpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8odGhpcy5jeCwgdGhpcy5jeSk7XG4gICAgICBmb3IgKGNvbnN0IHAgb2YgcHRzKSB7XG4gICAgICAgIGN0eC5saW5lVG8ocC54LCBwLnkpO1xuICAgICAgfVxuICAgICAgaWYgKHB0cy5sZW5ndGggPT09IDYpIHtcbiAgICAgICAgY3R4LmxpbmVUbyhwdHNbMF0ueCwgcHRzWzBdLnkpO1xuICAgICAgfVxuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuXG4gICAgICBjb25zdCBmaWxsR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCh0aGlzLmN4LCB0aGlzLmN5LCA4LCB0aGlzLmN4LCB0aGlzLmN5LCB0aGlzLnJhZGl1cyk7XG4gICAgICBmaWxsR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjQ1LCAxNTgsIDExLCAwLjEyKScpO1xuICAgICAgZmlsbEdyYWQuYWRkQ29sb3JTdG9wKDAuNiwgJ3JnYmEoMjUxLCAxMTMsIDEzMywgMC4xNiknKTtcbiAgICAgIGZpbGxHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMjQpJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZmlsbEdyYWQ7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIEdsb3dpbmcgY3VydmVkIGFyYyB0aHJlYWRzIGNvbm5lY3RpbmcgY29uc2VjdXRpdmUgcGlubmVkIG5vZGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwdHMubGVuZ3RoIC0gMTsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gcHRzW2ldO1xuICAgICAgY29uc3QgYiA9IHB0c1tpICsgMV07XG4gICAgICBjb25zdCBtaWRYID0gKGEueCArIGIueCkgKiAwLjU7XG4gICAgICBjb25zdCBtaWRZID0gKGEueSArIGIueSkgKiAwLjU7XG4gICAgICAvLyBDdXJ2ZSBzbGlnaHRseSBvdXR3YXJkIGF3YXkgZnJvbSBjZW50ZXIgZm9yIG9yZ2FuaWMgZWRpdG9yaWFsIHRocmVhZCBmZWVsXG4gICAgICBjb25zdCBkeCA9IG1pZFggLSB0aGlzLmN4O1xuICAgICAgY29uc3QgZHkgPSBtaWRZIC0gdGhpcy5jeTtcbiAgICAgIGNvbnN0IGxlbiA9IE1hdGguaHlwb3QoZHgsIGR5KSB8fCAxO1xuICAgICAgY29uc3QgY3B4ID0gbWlkWCArIChkeCAvIGxlbikgKiAxNDtcbiAgICAgIGNvbnN0IGNweSA9IG1pZFkgKyAoZHkgLyBsZW4pICogMTQ7XG5cbiAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoYS54LCBhLnksIGIueCwgYi55KTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIEFDVF9DT0xPUlNbYS5hY3RdLm1haW4pO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgQUNUX0NPTE9SU1tiLmFjdF0ubWFpbik7XG5cbiAgICAgIC8vIE91dGVyIGdsb3cgcGFzc1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhhLngsIGEueSk7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbyhjcHgsIGNweSwgYi54LCBiLnkpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gQUNUX0NPTE9SU1tiLmFjdF0uZ2xvdztcbiAgICAgIGN0eC5saW5lV2lkdGggPSA3O1xuICAgICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBDcmlzcCBpbm5lciB0aHJlYWRcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oY3B4LCBjcHksIGIueCwgYi55KTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGdyYWQ7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi42O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBBbmltYXRlZCB0cmF2ZWxpbmcgbGlnaHQgYmVhZCBhbG9uZyBlYWNoIHRocmVhZFxuICAgICAgY29uc3QgdCA9ICh0aGlzLnRpbWUgKiAwLjU1ICsgaSAqIDAuMjMpICUgMTtcbiAgICAgIGNvbnN0IGludiA9IDEgLSB0O1xuICAgICAgY29uc3QgYnggPSBpbnYgKiBpbnYgKiBhLnggKyAyICogaW52ICogdCAqIGNweCArIHQgKiB0ICogYi54O1xuICAgICAgY29uc3QgYnkgPSBpbnYgKiBpbnYgKiBhLnkgKyAyICogaW52ICogdCAqIGNweSArIHQgKiB0ICogYi55O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhieCwgYnksIDMuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NoYXB0ZXJOb2RlcyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzdGF0ZTogUmFkYXJSZW5kZXJTdGF0ZSxcbiAgICBwaW5uZWRDb3VudDogbnVtYmVyLFxuICAgIGlzUHJldmlldzogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjb21wYWN0ID0gdGhpcy5yYWRpdXMgPCAxMzU7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMubm9kZVBvaW50cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcHQgPSB0aGlzLm5vZGVQb2ludHNbaV07XG4gICAgICBjb25zdCBjaCA9IHN0YXRlLnN0b3J5Q2FzZS5jaGFwdGVyc1tpXTtcbiAgICAgIGNvbnN0IGNvbCA9IEFDVF9DT0xPUlNbcHQuYWN0XTtcbiAgICAgIGNvbnN0IGlzUGlubmVkID0gaSA8IHBpbm5lZENvdW50O1xuICAgICAgY29uc3QgaXNBY3RpdmUgPSAhaXNQcmV2aWV3ICYmICFpc1Bpbm5lZCAmJiBzdGF0ZS5waGFzZSA9PT0gJ3Bpbm5pbmcnICYmIGkgPT09IHN0YXRlLmFjdGl2ZUNoYXB0ZXJJbmRleDtcbiAgICAgIGNvbnN0IGlzSW5zcGVjdGVkID0gIWlzUHJldmlldyAmJiBzdGF0ZS5pbnNwZWN0ZWRDaGFwdGVyID09PSBwdC5jaGFwdGVyTnVtYmVyO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgaWYgKGlzUHJldmlldykgY3R4Lmdsb2JhbEFscGhhID0gMC42O1xuXG4gICAgICBpZiAoaXNQaW5uZWQpIHtcbiAgICAgICAgLy8gV2FybSBnbG93aW5nIHBpbm5lZCBub2RlXG4gICAgICAgIGNvbnN0IGdsb3dSID0gY29tcGFjdCA/IDE2IDogMjE7XG4gICAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQocHQueCwgcHQueSwgMiwgcHQueCwgcHQueSwgZ2xvd1IpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCBjb2wuZ2xvdyk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDAsMCwwLDApJyk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocHQueCwgcHQueSwgZ2xvd1IsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocHQueCwgcHQueSwgY29tcGFjdCA/IDkuNSA6IDExLjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGNvbC5tYWluO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gaXNJbnNwZWN0ZWQgPyAyLjggOiAxLjY7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzSW5zcGVjdGVkID8gJyNmZmZmZmYnIDogJyNmZWYzYzcnO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDkgOiAxMX1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyMwZjE3MmEnO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KFN0cmluZyhwdC5jaGFwdGVyTnVtYmVyKSwgcHQueCwgcHQueSArIDAuNSk7XG5cbiAgICAgICAgLy8gQ29uY2lzZSBzaGlmdCBsYWJlbCBwaWxsIG5leHQgdG8gcGlubmVkIG5vZGUgKHdoZW4gbm90IHByZXZpZXdpbmcgYW5kIHJvb20gcGVybWl0cylcbiAgICAgICAgaWYgKCFpc1ByZXZpZXcgJiYgIWNvbXBhY3QpIHtcbiAgICAgICAgICBjb25zdCBvZmZzZXRZID0gcHQueSA8IHRoaXMuY3kgPyAtMjAgOiAyMTtcbiAgICAgICAgICBjdHguZm9udCA9ICc3MDAgOS41cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgICAgICBjb25zdCB0ZXh0VyA9IGN0eC5tZWFzdXJlVGV4dChjaC5zaGlmdExhYmVsKS53aWR0aDtcbiAgICAgICAgICBjb25zdCBwaWxsVyA9IHRleHRXICsgMTA7XG4gICAgICAgICAgY29uc3QgcGlsbEggPSAxNjtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTUsIDIzLCA0MiwgMC44NiknO1xuICAgICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbC5tYWluO1xuICAgICAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgcHQueCAtIHBpbGxXICogMC41LCBwdC55ICsgb2Zmc2V0WSAtIHBpbGxIICogMC41LCBwaWxsVywgcGlsbEgsIDQpO1xuICAgICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZjhmYWZjJztcbiAgICAgICAgICBjdHguZmlsbFRleHQoY2guc2hpZnRMYWJlbCwgcHQueCwgcHQueSArIG9mZnNldFkgKyAwLjUpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGlzQWN0aXZlKSB7XG4gICAgICAgIC8vIFB1bHNpbmcgd2FybSB0YXJnZXQgcmV0aWNsZSBmb3IgdGhlIGFjdGl2ZSBjaGFwdGVyXG4gICAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy50aW1lICogNC4yKTtcbiAgICAgICAgY29uc3QgZHJhZ0Jvb3N0ID0gc3RhdGUuZHJhZy5hY3RpdmUgJiYgc3RhdGUuZHJhZy5vdmVyVGFyZ2V0ID8gNyA6IDA7XG4gICAgICAgIGNvbnN0IHJpbmdSID0gKGNvbXBhY3QgPyAxNyA6IDIyKSArIHB1bHNlICogNiArIGRyYWdCb29zdDtcblxuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocHQueCwgcHQueSwgcmluZ1IsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gc3RhdGUuZHJhZy5vdmVyVGFyZ2V0ID8gJyMzOGJkZjgnIDogY29sLm1haW47XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSBzdGF0ZS5kcmFnLm92ZXJUYXJnZXQgPyAyLjUgOiAxLjg7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuMzUgKyBwdWxzZSAqIDAuNDU7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAvLyBEYXNoZWQgZHJvcCByaW5nXG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhwdC54LCBwdC55LCBjb21wYWN0ID8gMTMgOiAxNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzQsIDNdKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZWYzYzcnO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgICAgICAvLyBEYXJrIGludGVyaW9yIHBsYXRlXG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhwdC54LCBwdC55LCBjb21wYWN0ID8gMTAgOiAxMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyMwZjE3MmEnO1xuICAgICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxMCA6IDExfXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZkZTY4YSc7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgICBjdHguZmlsbFRleHQoU3RyaW5nKHB0LmNoYXB0ZXJOdW1iZXIpLCBwdC54LCBwdC55ICsgMC41KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFVucGlubmVkIGZ1dHVyZSBub2RlXG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhwdC54LCBwdC55LCBjb21wYWN0ID8gNi41IDogOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTUsIDIzLCA0MiwgMC44NSknO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjQ1KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjQ7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cblxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdEcmFnVGV0aGVyKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmFkYXJSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuZ2V0QWN0aXZlVGFyZ2V0Tm9kZShzdGF0ZS5hY3RpdmVDaGFwdGVySW5kZXgpO1xuICAgIGlmICghdGFyZ2V0KSByZXR1cm47XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHN0YXRlLmRyYWcucG9pbnRlclgsIHN0YXRlLmRyYWcucG9pbnRlclkpO1xuICAgIGN0eC5saW5lVG8odGFyZ2V0LngsIHRhcmdldC55KTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdGF0ZS5kcmFnLm92ZXJUYXJnZXQgPyAnIzM4YmRmOCcgOiAncmdiYSgyNTEsIDE5MSwgMzYsIDAuNzgpJztcbiAgICBjdHgubGluZVdpZHRoID0gc3RhdGUuZHJhZy5vdmVyVGFyZ2V0ID8gMyA6IDI7XG4gICAgY3R4LnNldExpbmVEYXNoKFs2LCA1XSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyBDdXJzb3IgcGluIG9yYlxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHN0YXRlLmRyYWcucG9pbnRlclgsIHN0YXRlLmRyYWcucG9pbnRlclksIDcsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gc3RhdGUuZHJhZy5vdmVyVGFyZ2V0ID8gJyMzOGJkZjgnIDogJyNmNTllMGInO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmZmZmYnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3BhcmtzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3BhcmtzKSB7XG4gICAgICBjb25zdCBhID0gMSAtIHMubGlmZSAvIHMubWF4TGlmZTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzLngsIHMueSwgcy5zaXplICogKDAuNCArIDAuNiAqIGEpLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcy5jb2xvcjtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHIsIHkpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSwgeCArIHcsIHkgKyBoLCByKTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHkgKyBoLCB4LCB5ICsgaCwgcik7XG4gICAgY3R4LmFyY1RvKHgsIHkgKyBoLCB4LCB5LCByKTtcbiAgICBjdHguYXJjVG8oeCwgeSwgeCArIHcsIHksIHIpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgfVxufVxuXG4vKipcbiAqIERyYXdzIGEgY3Jpc3Agc3RhdGljIHNuYXBzaG90IG9mIHRoZSBjb21wbGV0ZWQgVGhlbWUgRXZvbHV0aW9uIFJhZGFyXG4gKiBvbnRvIHRoZSBSZXBvcnQgQ2FyZCdzIG1pbmktY2FudmFzLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVuZGVyTWluaVJhZGFyKFxuICBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LFxuICBzdG9yeUNhc2U6IFN0b3J5Q2FzZVxuKTogdm9pZCB7XG4gIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICBpZiAoIWN0eCkgcmV0dXJuO1xuXG4gIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICBjb25zdCBjc3NXID0gY2FudmFzLmNsaWVudFdpZHRoIHx8IDIxMDtcbiAgY29uc3QgY3NzSCA9IGNhbnZhcy5jbGllbnRIZWlnaHQgfHwgMjEwO1xuICBjYW52YXMud2lkdGggPSBNYXRoLmZsb29yKGNzc1cgKiBkcHIpO1xuICBjYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcihjc3NIICogZHByKTtcblxuICBjdHguc2F2ZSgpO1xuICBjdHguc2NhbGUoZHByLCBkcHIpO1xuICBjdHguY2xlYXJSZWN0KDAsIDAsIGNzc1csIGNzc0gpO1xuXG4gIGNvbnN0IGN4ID0gY3NzVyAqIDAuNTtcbiAgY29uc3QgY3kgPSBjc3NIICogMC41O1xuICBjb25zdCBSID0gTWF0aC5taW4oY3NzVywgY3NzSCkgKiAwLjM3O1xuXG4gIC8vIEJhY2tncm91bmQgcGxhdGVcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHguYXJjKGN4LCBjeSwgUiArIDgsIDAsIE1hdGguUEkgKiAyKTtcbiAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDEyLCAxOSwgMzQsIDAuODUpJztcbiAgY3R4LmZpbGwoKTtcblxuICAvLyBTZWN0b3IgYXJjc1xuICBjb25zdCBzZWN0b3JzOiBBcnJheTx7IGFjdDogQWN0TnVtYmVyOyBzOiBudW1iZXI7IGU6IG51bWJlciB9PiA9IFtcbiAgICB7IGFjdDogMSwgczogLTEyMCwgZTogMCB9LFxuICAgIHsgYWN0OiAyLCBzOiAwLCBlOiAxMjAgfSxcbiAgICB7IGFjdDogMywgczogMTIwLCBlOiAyNDAgfVxuICBdO1xuICBmb3IgKGNvbnN0IHNlYyBvZiBzZWN0b3JzKSB7XG4gICAgY29uc3Qgc3IgPSAoc2VjLnMgKiBNYXRoLlBJKSAvIDE4MDtcbiAgICBjb25zdCBlciA9IChzZWMuZSAqIE1hdGguUEkpIC8gMTgwO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGN4LCBjeSk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIFIsIHNyLCBlcik7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBBQ1RfQ09MT1JTW3NlYy5hY3RdLnNvZnQ7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgUiArIDMsIHNyICsgMC4wNSwgZXIgLSAwLjA1KTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBBQ1RfQ09MT1JTW3NlYy5hY3RdLm1haW47XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgLy8gQ29uY2VudHJpYyByaW5nc1xuICBmb3IgKGxldCBpID0gMTsgaSA8PSAzOyBpKyspIHtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIChSICogaSkgLyAzLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4yKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgLy8gQ29tcHV0ZSBwb2ludHNcbiAgY29uc3QgcHRzID0gc3RvcnlDYXNlLmNoYXB0ZXJzLm1hcCgoY2gsIGlkeCkgPT4ge1xuICAgIGNvbnN0IGFuZyA9ICgoLTkwICsgaWR4ICogNjApICogTWF0aC5QSSkgLyAxODA7XG4gICAgY29uc3QgciA9IFIgKiBjaC5yYWRhckRlcHRoO1xuICAgIHJldHVybiB7XG4gICAgICB4OiBjeCArIE1hdGguY29zKGFuZykgKiByLFxuICAgICAgeTogY3kgKyBNYXRoLnNpbihhbmcpICogcixcbiAgICAgIGFjdDogY2guYWN0LFxuICAgICAgbnVtOiBjaC5jaGFwdGVyTnVtYmVyXG4gICAgfTtcbiAgfSk7XG5cbiAgLy8gQXJlYSBmaWxsXG4gIGN0eC5iZWdpblBhdGgoKTtcbiAgY3R4Lm1vdmVUbyhjeCwgY3kpO1xuICBmb3IgKGNvbnN0IHAgb2YgcHRzKSBjdHgubGluZVRvKHAueCwgcC55KTtcbiAgY3R4LmxpbmVUbyhwdHNbMF0ueCwgcHRzWzBdLnkpO1xuICBjdHguY2xvc2VQYXRoKCk7XG4gIGN0eC5maWxsU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMjIpJztcbiAgY3R4LmZpbGwoKTtcblxuICAvLyBBcmMgdGhyZWFkc1xuICBmb3IgKGxldCBpID0gMDsgaSA8IHB0cy5sZW5ndGggLSAxOyBpKyspIHtcbiAgICBjb25zdCBhID0gcHRzW2ldO1xuICAgIGNvbnN0IGIgPSBwdHNbaSArIDFdO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGEueCwgYS55KTtcbiAgICBjdHgubGluZVRvKGIueCwgYi55KTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBBQ1RfQ09MT1JTW2IuYWN0XS5tYWluO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjQ7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgLy8gTm9kZXNcbiAgZm9yIChjb25zdCBwIG9mIHB0cykge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHAueCwgcC55LCA2LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9IEFDVF9DT0xPUlNbcC5hY3RdLm1haW47XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZlZjNjNyc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICBjdHguc3Ryb2tlKCk7XG4gIH1cblxuICBjdHgucmVzdG9yZSgpO1xufVxuIiwgImltcG9ydCB0eXBlIHsgU3RvcnlDYXNlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBTVE9SWV9DQVNFUzogU3RvcnlDYXNlW10gPSBbXG4gIHtcbiAgICBpZDogJ3NvbG8tdHJvcGh5JyxcbiAgICB0aXRsZTogJ1RoZSBTb2xvIFRyb3BoeScsXG4gICAgcHJvdGFnb25pc3Q6ICdNYXlhIExpbicsXG4gICAgcm9sZTogJ1JvYm90aWNzIFRlYW0gQ2FwdGFpbicsXG4gICAgaW5pdGlhbEJlbGllZjogJ1x1MjAxQ1dpbm5pbmcgaXMgZXZlcnl0aGluZy5cdTIwMUQnLFxuICAgIGNoYXB0ZXJzOiBbXG4gICAgICB7XG4gICAgICAgIGNoYXB0ZXJOdW1iZXI6IDEsXG4gICAgICAgIGFjdDogMSxcbiAgICAgICAgYWN0VGl0bGU6ICdCZWxpZWYgVGVzdGVkJyxcbiAgICAgICAgdGl0bGU6ICdUaGUgUXVhbGlmaWVyJyxcbiAgICAgICAgY29udGV4dDogJ0JlZm9yZSByZWdpb25hbHMsIE1heWEgbG9ja3MgaGVyc2VsZiBpbiB0aGUgbGFiIHRvIGd1YXJhbnRlZSBoZXIgcm9ib3QgdGFrZXMgZmlyc3QgcGxhY2UuJyxcbiAgICAgICAgcmFkYXJEZXB0aDogMC4zNCxcbiAgICAgICAgc2hpZnRMYWJlbDogJ1NvbG8gQ29udHJvbCcsXG4gICAgICAgIGV4Y2VycHRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMS1xMScsXG4gICAgICAgICAgICB0ZXh0OiAnXHUyMDFDU2Vjb25kIHBsYWNlIGlzIGp1c3QgYSBwb2xpdGUgd29yZCBmb3IgaW52aXNpYmxlLFx1MjAxRCBNYXlhIG11dHRlcmVkLCByZXdyaXRpbmcgTGVvXHUyMDE5cyBkcml2ZXRyYWluIGNvZGUgaGVyc2VsZiBhdCBtaWRuaWdodCBzbyBub3RoaW5nIGNvdWxkIHNsb3cgaGVyIGRvd24uJyxcbiAgICAgICAgICAgIGlzVHVybmluZ1BvaW50OiB0cnVlLFxuICAgICAgICAgICAgdGFnOiAnVHVybmluZyBQb2ludCBcdTAwQjcgQmVsaWVmIEVzdGFibGlzaGVkJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnUGlubmVkISBUaGlzIHF1b3RlIHJldmVhbHMgTWF5YVx1MjAxOXMgY29yZSBiZWxpZWY6IHNoZSBlcXVhdGVzIHdpbm5pbmcgd2l0aCB0b3RhbCBzb2xvIGNvbnRyb2wgYW5kIGRpc3RydXN0cyBoZXIgdGVhbW1hdGUuJ1xuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMS1xMicsXG4gICAgICAgICAgICB0ZXh0OiAnVGhlIGd5bW5hc2l1bSBzbWVsbGVkIG9mIHNvbGRlciBhbmQgb3pvbmUgYXMgZm91cnRlZW4gcmVnaW9uYWwgcm9ib3RpY3MgdGVhbXMgd2hlZWxlZCB0aGVpciBhbHVtaW51bSBmcmFtZXMgb250byB0aGUgdGFwZS1tYXJrZWQgYXJlbmEgZmxvb3IuJyxcbiAgICAgICAgICAgIGlzVHVybmluZ1BvaW50OiBmYWxzZSxcbiAgICAgICAgICAgIHRhZzogJ1NldHRpbmcgRGV0YWlsJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnVGhhdCBzZXRzIHRoZSBzY2VuZSB2aXZpZGx5LCBidXQgaXQgZG9lc25cdTIwMTl0IHJldmVhbCBNYXlhXHUyMDE5cyBiZWxpZWYgYWJvdXQgd2lubmluZy4gTG9vayBmb3IgYSBxdW90ZSBzaG93aW5nIGhlciBtaW5kc2V0LidcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzEtcTMnLFxuICAgICAgICAgICAgdGV4dDogJ01heWEgY2xpcHBlZCBoZXIgbGFtaW5hdGVkIGNhcHRhaW5cdTIwMTlzIGJhZGdlIHRvIGhlciBob29kaWUgYW5kIGNoZWNrZWQgdGhlIGJhdHRlcnkgdm9sdGFnZSBtZXRlciB0d2ljZSBiZWZvcmUgdGhlIG9wZW5pbmcgYnV6emVyLicsXG4gICAgICAgICAgICBpc1R1cm5pbmdQb2ludDogZmFsc2UsXG4gICAgICAgICAgICB0YWc6ICdSb3V0aW5lIEFjdGlvbicsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1RoYXRcdTIwMTlzIGEgc3VyZmFjZSBwbG90IGFjdGlvblx1MjAxNG5vdCBhIGJlbGllZiBzdGF0ZW1lbnQuIExvb2sgZm9yIHdoZXJlIE1heWEgcmV2ZWFscyB3aGF0IHNoZSB0aGlua3MgdmljdG9yeSByZXF1aXJlcy4nXG4gICAgICAgICAgfVxuICAgICAgICBdXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjaGFwdGVyTnVtYmVyOiAyLFxuICAgICAgICBhY3Q6IDEsXG4gICAgICAgIGFjdFRpdGxlOiAnQmVsaWVmIFRlc3RlZCcsXG4gICAgICAgIHRpdGxlOiAnVGhlIFNpZGVsaW5lJyxcbiAgICAgICAgY29udGV4dDogJ0R1cmluZyB0aW1lZCBkcmlsbHMsIGEgbmVydm91cyB0ZWFtbWF0ZSBmdW1ibGVzIHRoZSBpbnRha2UgbWVjaGFuaXNtIGFuZCBNYXlhIG1ha2VzIGEgc2hhcnAgY2FsbC4nLFxuICAgICAgICByYWRhckRlcHRoOiAwLjQ2LFxuICAgICAgICBzaGlmdExhYmVsOiAnRmlyc3QgQ3JhY2snLFxuICAgICAgICBleGNlcnB0czogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzItcTEnLFxuICAgICAgICAgICAgdGV4dDogJ1RoZSBzY29yZWJvYXJkIGZsaWNrZXJlZCBmcm9tIDQyIHRvIDQ4IHdoZW4gdGhlIGF1dG9ub21vdXMgYXJtIGRyb3BwZWQgdHdvIGZvYW0gY3ViZXMgaW50byB0aGUgdXBwZXIgc2NvcmluZyBiaW4uJyxcbiAgICAgICAgICAgIGlzVHVybmluZ1BvaW50OiBmYWxzZSxcbiAgICAgICAgICAgIHRhZzogJ1Njb3JlYm9hcmQgRGV0YWlsJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnVGhhdCB0cmFja3MgbWF0Y2ggcG9pbnRzIHJhdGhlciB0aGFuIE1heWFcdTIwMTlzIGludGVybmFsIGFyYy4gTG9vayBmb3IgYSBtb21lbnQgd2hlcmUgaGVyIGJlbGllZiBjcmVhdGVzIHRlbnNpb24uJ1xuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMi1xMicsXG4gICAgICAgICAgICB0ZXh0OiAnXHUyMDFDSWYgeW91IGNhblx1MjAxOXQgcnVuIHRoZSBpbnRha2UgdW5kZXIgdGhyZWUgc2Vjb25kcywgc2l0IG91dCxcdTIwMUQgTWF5YSBzbmFwcGVkXHUyMDE0eWV0IHRoZSBzaWxlbmNlIHRoYXQgZm9sbG93ZWQgZmVsdCBoZWF2aWVyIHRoYW4gYW55IHRyb3BoeS4nLFxuICAgICAgICAgICAgaXNUdXJuaW5nUG9pbnQ6IHRydWUsXG4gICAgICAgICAgICB0YWc6ICdUdXJuaW5nIFBvaW50IFx1MDBCNyBCZWxpZWYgVGVzdGVkJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnUGlubmVkISBNYXlhIGVuZm9yY2VzIGhlciBcdTIwMUN3aW4gYXQgYWxsIGNvc3RzXHUyMDFEIHJ1bGUsIGJ1dCB0aGUgaGVhdnkgc2lsZW5jZSBzaWduYWxzIHRoZSBmaXJzdCBjcmFjayBpbiBoZXIgY2VydGFpbnR5LidcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzItcTMnLFxuICAgICAgICAgICAgdGV4dDogJ0NvYWNoIEFsdmFyZXogYmxldyBoaXMgd2hpc3RsZSBhbmQgcmVtaW5kZWQgZXZlcnkgcGl0IGNyZXcgdG8gY2xlYXIgc3BhcmUgd3JlbmNoZXMgb2ZmIHRoZSB0YWJsZXMgYmVmb3JlIGFmdGVybm9vbiBpbnNwZWN0aW9uLicsXG4gICAgICAgICAgICBpc1R1cm5pbmdQb2ludDogZmFsc2UsXG4gICAgICAgICAgICB0YWc6ICdQbG90IERldGFpbCcsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1RoYXRcdTIwMTlzIGEgcm91dGluZSBjb2FjaGluZyByZW1pbmRlci4gTG9vayBmb3IgdGhlIHF1b3RlIHdoZXJlIE1heWFcdTIwMTlzIG1pbmRzZXQgY2xhc2hlcyB3aXRoIGhvdyBzaGUgdHJlYXRzIGhlciB0ZWFtLidcbiAgICAgICAgICB9XG4gICAgICAgIF1cbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNoYXB0ZXJOdW1iZXI6IDMsXG4gICAgICAgIGFjdDogMixcbiAgICAgICAgYWN0VGl0bGU6ICdCZWxpZWYgRnJhY3R1cmVkJyxcbiAgICAgICAgdGl0bGU6ICdUaGUgT3ZlcmhlYXQnLFxuICAgICAgICBjb250ZXh0OiAnSW4gdGhlIHNlbWlmaW5hbHMsIE1heWFcdTIwMTlzIHNvbG8td2lyZWQgc3BlZWQgc2hvcnRjdXQgcHVzaGVzIHRoZSByb2JvdCBwYXN0IGl0cyB0aGVybWFsIGxpbWl0LicsXG4gICAgICAgIHJhZGFyRGVwdGg6IDAuNTgsXG4gICAgICAgIHNoaWZ0TGFiZWw6ICdDb3N0bHkgRmFpbHVyZScsXG4gICAgICAgIGV4Y2VycHRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMy1xMScsXG4gICAgICAgICAgICB0ZXh0OiAnU3BhcmtzIHBvcHBlZCBmcm9tIHRoZSBsZWZ0IHdoZWVsIGhvdXNpbmcsIGFuZCB0aGUgcmVmZXJlZSByYWlzZWQgYSByZWQgcGVuYWx0eSBmbGFnIGZyb20gdGhlIGNvcm5lciBvZiB0aGUgYXJlbmEuJyxcbiAgICAgICAgICAgIGlzVHVybmluZ1BvaW50OiBmYWxzZSxcbiAgICAgICAgICAgIHRhZzogJ1Bsb3QgRXZlbnQnLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdUaGF0IGRlc2NyaWJlcyB0aGUgbWVjaGFuaWNhbCBtaXNoYXAgaXRzZWxmLCBub3QgTWF5YVx1MjAxOXMgc2hpZnRpbmcgcGVyc3BlY3RpdmUuIExvb2sgZm9yIGhvdyBzaGUgaW50ZXJwcmV0cyB0aGUgZmFpbHVyZS4nXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MzLXEyJyxcbiAgICAgICAgICAgIHRleHQ6ICdUaGUgY3Jvd2QgaW4gdGhlIGJsZWFjaGVycyBzdG9vZCB1cCBmb3IgYSBiZXR0ZXIgdmlldyBhcyB2b2x1bnRlZXJzIHN3ZXB0IGxvb3NlIG55bG9uIGdlYXJzIG9mZiB0aGUgZm9hbSB0aWxlcy4nLFxuICAgICAgICAgICAgaXNUdXJuaW5nUG9pbnQ6IGZhbHNlLFxuICAgICAgICAgICAgdGFnOiAnQ3Jvd2QgUmVhY3Rpb24nLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdUaGF0XHUyMDE5cyBhbiBleHRlcm5hbCBvYnNlcnZhdGlvbiBvZiB0aGUgY3Jvd2QuIExvb2sgZm9yIE1heWEgY29uZnJvbnRpbmcgdGhlIGNvc3Qgb2Ygd29ya2luZyBhbG9uZS4nXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MzLXEzJyxcbiAgICAgICAgICAgIHRleHQ6ICdTdGFyaW5nIGF0IHRoZSBzY29yY2hlZCBtb3RvciBzaGUgaGFkIHdpcmVkIGFsb25lLCBNYXlhIHJlYWxpemVkIGhlciBzaG9ydGN1dCBoYWRuXHUyMDE5dCBwcm90ZWN0ZWQgdGhlIHdpblx1MjAxNGl0IGhhZCBjb3N0IHRoZW0gdGhlIHdob2xlIG1hdGNoLicsXG4gICAgICAgICAgICBpc1R1cm5pbmdQb2ludDogdHJ1ZSxcbiAgICAgICAgICAgIHRhZzogJ1R1cm5pbmcgUG9pbnQgXHUwMEI3IEJlbGllZiBGcmFjdHVyZWQnLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdQaW5uZWQhIERpc3F1YWxpZmljYXRpb24gc2hhdHRlcnMgTWF5YVx1MjAxOXMgaWxsdXNpb24gdGhhdCBzb2xvIGNvbnRyb2wgZ3VhcmFudGVlcyB2aWN0b3J5LidcbiAgICAgICAgICB9XG4gICAgICAgIF1cbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNoYXB0ZXJOdW1iZXI6IDQsXG4gICAgICAgIGFjdDogMixcbiAgICAgICAgYWN0VGl0bGU6ICdCZWxpZWYgRnJhY3R1cmVkJyxcbiAgICAgICAgdGl0bGU6ICdUaGUgRW1wdHkgUGl0JyxcbiAgICAgICAgY29udGV4dDogJ0FmdGVyIHRoZSBkaXNxdWFsaWZpY2F0aW9uLCB0aGUgcmVzdCBvZiB0aGUgdGVhbSBwYWNrcyB1cCBxdWlldGx5IHdoaWxlIE1heWEgc2l0cyBhbG9uZSBhdCB0aGUgd29ya2JlbmNoLicsXG4gICAgICAgIHJhZGFyRGVwdGg6IDAuNzAsXG4gICAgICAgIHNoaWZ0TGFiZWw6ICdIb2xsb3cgTWVkYWxzJyxcbiAgICAgICAgZXhjZXJwdHM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2M0LXExJyxcbiAgICAgICAgICAgIHRleHQ6ICdcdTIwMUNJIHdvbiB0aHJlZSBtZWRhbHMgbGFzdCB5ZWFyLFx1MjAxRCBNYXlhIHdoaXNwZXJlZCB0byB0aGUgZW1wdHkgd29ya2JlbmNoLCBcdTIwMUNhbmQgSSBkb25cdTIwMTl0IGhhdmUgYSBzaW5nbGUgcGVyc29uIGxlZnQgdG8gY2VsZWJyYXRlIHdpdGguXHUyMDFEJyxcbiAgICAgICAgICAgIGlzVHVybmluZ1BvaW50OiB0cnVlLFxuICAgICAgICAgICAgdGFnOiAnVHVybmluZyBQb2ludCBcdTAwQjcgUmVja29uaW5nJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnUGlubmVkISBNYXlhXHUyMDE5cyBvbGQgYmVsaWVmIGZ1bGx5IGZyYWN0dXJlcyBhcyBzaGUgY29uZnJvbnRzIHRoZSBpc29sYXRpb24gbGVmdCBiZWhpbmQgYnkgY2hhc2luZyBzb2xvIHRyb3BoaWVzLidcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzQtcTInLFxuICAgICAgICAgICAgdGV4dDogJ1NoZSBwYWNrZWQgdGhlIGhleCB3cmVuY2hlcyBpbnRvIHRoZSBibHVlIHRvb2xib3ggYW5kIHppcHBlZCB0aGUgdGVhbSBiYW5uZXIgaW50byBpdHMgY2FudmFzIGNhcnJ5aW5nIHR1YmUuJyxcbiAgICAgICAgICAgIGlzVHVybmluZ1BvaW50OiBmYWxzZSxcbiAgICAgICAgICAgIHRhZzogJ1BoeXNpY2FsIEFjdGlvbicsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1RoYXRcdTIwMTlzIGp1c3QgcGFja2luZyB1cCBnZWFyLiBMb29rIGZvciB0aGUgZW1vdGlvbmFsIHR1cm5pbmcgcG9pbnQgd2hlcmUgTWF5YSBxdWVzdGlvbnMgd2hhdCBoZXIgbWVkYWxzIGFyZSB3b3J0aC4nXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2M0LXEzJyxcbiAgICAgICAgICAgIHRleHQ6ICdSYWluIHRhcHBlZCBzdGVhZGlseSBhZ2FpbnN0IHRoZSBoaWdoIGd5bW5hc2l1bSB3aW5kb3dzIHdoaWxlIHRoZSBjdXN0b2RpYWwgc3RhZmYgc3RhY2tlZCBmb2xkaW5nIGNoYWlycyBhbG9uZyB0aGUgd2FsbC4nLFxuICAgICAgICAgICAgaXNUdXJuaW5nUG9pbnQ6IGZhbHNlLFxuICAgICAgICAgICAgdGFnOiAnTW9vZCBEZXRhaWwnLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdUaGF0IGJ1aWxkcyBhIHF1aWV0IG1vb2QsIG5vdCBhIHNoaWZ0IGluIHRoZW1lLiBMb29rIGZvciBNYXlhIG5hbWluZyB3aGF0IHNoZSBzYWNyaWZpY2VkIGZvciB2aWN0b3J5LidcbiAgICAgICAgICB9XG4gICAgICAgIF1cbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNoYXB0ZXJOdW1iZXI6IDUsXG4gICAgICAgIGFjdDogMyxcbiAgICAgICAgYWN0VGl0bGU6ICdCZWxpZWYgVHJhbnNmb3JtZWQnLFxuICAgICAgICB0aXRsZTogJ1NoYXJlZCBCbHVlcHJpbnQnLFxuICAgICAgICBjb250ZXh0OiAnQmVmb3JlIHRoZSBjb25zb2xhdGlvbiBicmFja2V0LCBNYXlhIGludml0ZXMgTGVvIGJhY2sgdG8gdGhlIHdvcmtiZW5jaCBhbmQgaGFuZHMgb3ZlciB0aGUgY29udHJvbGxlci4nLFxuICAgICAgICByYWRhckRlcHRoOiAwLjgyLFxuICAgICAgICBzaGlmdExhYmVsOiAnU2hhcmVkIFRydXN0JyxcbiAgICAgICAgZXhjZXJwdHM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2M1LXExJyxcbiAgICAgICAgICAgIHRleHQ6ICdMZW8gc3ByZWFkIHRoZSBncmFwaC1wYXBlciBzY2hlbWF0aWNzIGFjcm9zcyB0aGUgdGFibGUgYW5kIGNpcmNsZWQgdHdvIGFsdW1pbnVtIGJyYWNrZXRzIHdpdGggYSByZWQgbWFya2VyLicsXG4gICAgICAgICAgICBpc1R1cm5pbmdQb2ludDogZmFsc2UsXG4gICAgICAgICAgICB0YWc6ICdUZWFtbWF0ZSBBY3Rpb24nLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdUaGF0IHNob3dzIExlbyBoZWxwaW5nLCBidXQgd2UgYXJlIHRyYWNraW5nIE1heWFcdTIwMTlzIHRyYW5zZm9ybWF0aW9uLiBMb29rIGZvciBNYXlhIGFjdGl2ZWx5IGNoYW5naW5nIGhlciBhcHByb2FjaC4nXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2M1LXEyJyxcbiAgICAgICAgICAgIHRleHQ6ICdNYXlhIHNsaWQgdGhlIGNvbnRyb2xsZXIgYWNyb3NzIHRoZSB0YWJsZSB0byBMZW8uIFx1MjAxQ1lvdXIgaW50YWtlIGlzIHN0ZWFkaWVyIHRoYW4gbWluZVx1MjAxNHRlYWNoIG1lIGhvdyB5b3UgYmFsYW5jZWQgdGhlIHRvcnF1ZS5cdTIwMUQnLFxuICAgICAgICAgICAgaXNUdXJuaW5nUG9pbnQ6IHRydWUsXG4gICAgICAgICAgICB0YWc6ICdUdXJuaW5nIFBvaW50IFx1MDBCNyBOZXcgTWluZHNldCcsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1Bpbm5lZCEgQXNraW5nIHRvIGxlYXJuIGZyb20gdGhlIHRlYW1tYXRlIHNoZSBvbmNlIGJlbmNoZWQgbWFya3MgdGhlIHN0YXJ0IG9mIE1heWFcdTIwMTlzIHRyYW5zZm9ybWVkIGJlbGllZi4nXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2M1LXEzJyxcbiAgICAgICAgICAgIHRleHQ6ICdUaGUgcHJhY3RpY2UgYm90IGNvbXBsZXRlZCB0aHJlZSBjbGVhbiBsYXBzIGFyb3VuZCB0aGUgb3JhbmdlIGNvbmVzIHdpdGhvdXQgY2xpcHBpbmcgYSBzaW5nbGUgYm91bmRhcnkgbGluZS4nLFxuICAgICAgICAgICAgaXNUdXJuaW5nUG9pbnQ6IGZhbHNlLFxuICAgICAgICAgICAgdGFnOiAnUHJhY3RpY2UgUmVzdWx0JyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnVGhhdFx1MjAxOXMgYSB0ZXN0LXJ1biByZXN1bHQsIG5vdCBhIGJlbGllZiBzaGlmdC4gTG9vayBmb3IgTWF5YSBkZW1vbnN0cmF0aW5nIHRydXN0IGFuZCBodW1pbGl0eS4nXG4gICAgICAgICAgfVxuICAgICAgICBdXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjaGFwdGVyTnVtYmVyOiA2LFxuICAgICAgICBhY3Q6IDMsXG4gICAgICAgIGFjdFRpdGxlOiAnQmVsaWVmIFRyYW5zZm9ybWVkJyxcbiAgICAgICAgdGl0bGU6ICdCZXlvbmQgdGhlIFBvZGl1bScsXG4gICAgICAgIGNvbnRleHQ6ICdJbiB0aGUgZmluYWwgcm91bmQsIExlbyBleGVjdXRlcyBhIGNsdXRjaCBtYW5ldXZlciBhbmQgdGhlIHRlYW0gZmluaXNoZXMganVzdCBzaHkgb2YgZmlyc3QgcGxhY2UuJyxcbiAgICAgICAgcmFkYXJEZXB0aDogMC45NCxcbiAgICAgICAgc2hpZnRMYWJlbDogJ1RydWUgVmljdG9yeScsXG4gICAgICAgIGV4Y2VycHRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjNi1xMScsXG4gICAgICAgICAgICB0ZXh0OiAnVGhlIGFubm91bmNlciByZWFkIHRoZSBmaW5hbCByYW5raW5ncyBvdmVyIHRoZSBsb3Vkc3BlYWtlciB3aGlsZSBwaG90b2dyYXBoZXJzIGxpbmVkIHVwIGJlc2lkZSB0aGUgdmVsdmV0LWRyYXBlZCBzdGFnZS4nLFxuICAgICAgICAgICAgaXNUdXJuaW5nUG9pbnQ6IGZhbHNlLFxuICAgICAgICAgICAgdGFnOiAnRXZlbnQgU3RhZ2luZycsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1RoYXRcdTIwMTlzIGNlcmVtb255IHN0YWdpbmcuIExvb2sgZm9yIHRoZSBjbG9zaW5nIGluc2lnaHQgdGhhdCBjcnlzdGFsbGl6ZXMgTWF5YVx1MjAxOXMgZnVsbCB0aHJlZS1hY3QgdHJhbnNmb3JtYXRpb24uJ1xuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjNi1xMicsXG4gICAgICAgICAgICB0ZXh0OiAnVGhlaXIgcm9ib3QgZmluaXNoZWQgd2l0aCA5NCBwb2ludHMsIGJlYXRpbmcgdGhlaXIgZWFybGllciByZWdpb25hbCBxdWFsaWZ5aW5nIHJlY29yZCBieSBlbGV2ZW4gcG9pbnRzLicsXG4gICAgICAgICAgICBpc1R1cm5pbmdQb2ludDogZmFsc2UsXG4gICAgICAgICAgICB0YWc6ICdTY29yZSBVcGRhdGUnLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdUaGF0IG9ubHkgcmVwb3J0cyB0aGUgc2NvcmUuIExvb2sgZm9yIHRoZSBxdW90ZSB0aGF0IHNob3dzIGhvdyBNYXlhIG5vdyBkZWZpbmVzIGEgcmVhbCB3aW4uJ1xuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjNi1xMycsXG4gICAgICAgICAgICB0ZXh0OiAnVGhleSB0b29rIHNlY29uZCBwbGFjZSwgeWV0IGFzIE1heWEgY2hlZXJlZCBsb3VkZXIgZm9yIExlb1x1MjAxOXMgY2x1dGNoIHNhdmUgdGhhbiBzaGUgZXZlciBoYWQgZm9yIGdvbGQsIHNoZSBrbmV3IHRoaXMgd2FzIHRoZSBmaXJzdCByZWFsIHdpbiBvZiBoZXIgc2Vhc29uLicsXG4gICAgICAgICAgICBpc1R1cm5pbmdQb2ludDogdHJ1ZSxcbiAgICAgICAgICAgIHRhZzogJ1R1cm5pbmcgUG9pbnQgXHUwMEI3IFRoZW1lIFRyYW5zZm9ybWVkJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnUGlubmVkISBNYXlhIGNvbXBsZXRlcyBoZXIgYXJjXHUyMDE0cmVkZWZpbmluZyB2aWN0b3J5IGZyb20gc29sbyB0cm9waGllcyB0byBzaGFyZWQgZ3Jvd3RoIGFuZCBpbnRlZ3JpdHkuJ1xuICAgICAgICAgIH1cbiAgICAgICAgXVxuICAgICAgfVxuICAgIF0sXG4gICAgdGhlbWVDYW5kaWRhdGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAndDEtY2gxJyxcbiAgICAgICAgc3RhdGVtZW50OiAnV2lubmluZyBhdCBhbGwgY29zdHMgaXMgdGhlIG9ubHkgd2F5IGEgZGVkaWNhdGVkIGxlYWRlciBjYW4gZWFybiByZXNwZWN0LicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIHNjb3BlTGFiZWw6ICdBY3QgSSBPbmx5JyxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ1RoaXMgb25seSByZWZsZWN0cyBNYXlhXHUyMDE5cyBDaGFwdGVyIDEgbWluZHNldCBiZWZvcmUgaGVyIGJlbGllZiB3YXMgZnJhY3R1cmVkIGFuZCB0cmFuc2Zvcm1lZCBhY3Jvc3MgQWN0cyBJSSBhbmQgSUlJLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDEtY2xpY2hlJyxcbiAgICAgICAgc3RhdGVtZW50OiAnSGF2aW5nIGZyaWVuZHMgb24gYSByb2JvdGljcyB0ZWFtIGlzIGFsd2F5cyBuaWNlLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIHNjb3BlTGFiZWw6ICdUb28gVmFndWUnLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnVG9vIGJyb2FkIGFuZCBzdXJmYWNlLWxldmVsLiBBIG51YW5jZWQgdGhlbWUgY2FwdHVyZXMgdGhlIHNwZWNpZmljIHRlbnNpb24gYmV0d2VlbiBzb2xvIHRyb3BoaWVzIGFuZCBzaGFyZWQgZ3Jvd3RoLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDEtYWN0MicsXG4gICAgICAgIHN0YXRlbWVudDogJ0NvbXBldGl0aW9uIGlzIGhhcm1mdWwgYW5kIGFsd2F5cyBsZWFkcyB0byBmYWlsdXJlIGFuZCBpc29sYXRpb24uJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgc2NvcGVMYWJlbDogJ0FjdCBJSSBPbmx5JyxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ1RoaXMgY2FwdHVyZXMgb25seSBBY3QgSUlcdTIwMTlzIHNldGJhY2suIEJ5IEFjdCBJSUksIE1heWEgc3RpbGwgY29tcGV0ZXNcdTIwMTRzaGUgdHJhbnNmb3JtcyB3aGF0IHdpbm5pbmcgbWVhbnMuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0MS1udWFuY2VkJyxcbiAgICAgICAgc3RhdGVtZW50OlxuICAgICAgICAgICdUcnVlIHZpY3RvcnkgaXMgbWVhc3VyZWQgbm90IGJ5IHNvbG8gdHJvcGhpZXMsIGJ1dCBieSB0aGUgaW50ZWdyaXR5IGFuZCBzaGFyZWQgZ3Jvd3RoIGZvcmdlZCB3aXRoIG90aGVycy4nLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIHNjb3BlTGFiZWw6ICdGdWxsIDMtQWN0IEFyYycsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdNYXN0ZXJlZCEgVGhpcyBudWFuY2VkIHN0YXRlbWVudCBhY2NvdW50cyBmb3IgTWF5YVx1MjAxOXMgZmllcmNlIGRyaXZlIGluIEFjdCBJLCBoZXIgcmVja29uaW5nIGluIEFjdCBJSSwgYW5kIGhlciByZWRlZmluZWQgdmljdG9yeSBpbiBBY3QgSUlJLidcbiAgICAgIH1cbiAgICBdXG4gIH0sXG4gIHtcbiAgICBpZDogJ3F1aWV0ZXN0LW1pYycsXG4gICAgdGl0bGU6ICdUaGUgUXVpZXRlc3QgTWljJyxcbiAgICBwcm90YWdvbmlzdDogJ0Rldm9uIFBhcmsnLFxuICAgIHJvbGU6ICdWYXJzaXR5IERlYmF0ZSBBbmNob3InLFxuICAgIGluaXRpYWxCZWxpZWY6ICdcdTIwMUNUaGUgbG91ZGVzdCB2b2ljZSB3aW5zIHRoZSByb29tLlx1MjAxRCcsXG4gICAgY2hhcHRlcnM6IFtcbiAgICAgIHtcbiAgICAgICAgY2hhcHRlck51bWJlcjogMSxcbiAgICAgICAgYWN0OiAxLFxuICAgICAgICBhY3RUaXRsZTogJ0JlbGllZiBUZXN0ZWQnLFxuICAgICAgICB0aXRsZTogJ09wZW5pbmcgVm9sdW1lJyxcbiAgICAgICAgY29udGV4dDogJ0Rldm9uIGRvbWluYXRlcyB0aGUgZmlyc3QgaW52aXRhdGlvbmFsIHJvdW5kIGJ5IHNwZWFraW5nIGZhc3RlciBhbmQgbG91ZGVyIHRoYW4gZXZlcnkgb3Bwb25lbnQuJyxcbiAgICAgICAgcmFkYXJEZXB0aDogMC4zNCxcbiAgICAgICAgc2hpZnRMYWJlbDogJ0xvdWRlc3QgV2lucycsXG4gICAgICAgIGV4Y2VycHRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdkMS1xMScsXG4gICAgICAgICAgICB0ZXh0OiAnXHUyMDFDSWYgeW91IGxlYXZlIHRoZW0gcm9vbSB0byBicmVhdGhlLCB5b3UgbG9zZSB0aGUgZmxvb3IsXHUyMDFEIERldm9uIHRvbGQgaGlzIHBhcnRuZXIsIHRhcHBpbmcgdGhlIGxlY3Rlcm4gdG8gZHJvd24gb3V0IHRoZSByZWJ1dHRhbCBjbG9jay4nLFxuICAgICAgICAgICAgaXNUdXJuaW5nUG9pbnQ6IHRydWUsXG4gICAgICAgICAgICB0YWc6ICdUdXJuaW5nIFBvaW50IFx1MDBCNyBCZWxpZWYgRXN0YWJsaXNoZWQnLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdQaW5uZWQhIERldm9uXHUyMDE5cyBjb3JlIGJlbGllZiBpcyBjbGVhcjogaGUgZXF1YXRlcyBwZXJzdWFzaW9uIHdpdGggdm9sdW1lIGFuZCBkb21pbmFuY2Ugb3ZlciB0aGUgcm9vbS4nXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2QxLXEyJyxcbiAgICAgICAgICAgIHRleHQ6ICdUaHJlZSBsZWdhbCBwYWRzIGFuZCBhIGRpZ2l0YWwgc3RvcHdhdGNoIHNhdCBuZWF0bHkgYmVzaWRlIHRoZSBtaWNyb3Bob25lIG9uIHRoZSBtYWhvZ2FueSBkZWJhdGUgdGFibGUuJyxcbiAgICAgICAgICAgIGlzVHVybmluZ1BvaW50OiBmYWxzZSxcbiAgICAgICAgICAgIHRhZzogJ1NldHRpbmcgRGV0YWlsJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnVGhhdCBkZXNjcmliZXMgcHJvcHMgb24gdGhlIHRhYmxlLiBMb29rIGZvciBhIHF1b3RlIGV4cG9zaW5nIERldm9uXHUyMDE5cyBiZWxpZWYgYWJvdXQgaG93IGRlYmF0ZXMgYXJlIHdvbi4nXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2QxLXEzJyxcbiAgICAgICAgICAgIHRleHQ6ICdUaGUgdGltZWtlZXBlciBmbGlwcGVkIHRoZSB5ZWxsb3cgdHdvLW1pbnV0ZSB3YXJuaW5nIGNhcmQgdG93YXJkIHRoZSBmcm9udCByb3cgb2Ygc3BlY3RhdG9ycy4nLFxuICAgICAgICAgICAgaXNUdXJuaW5nUG9pbnQ6IGZhbHNlLFxuICAgICAgICAgICAgdGFnOiAnUHJvY2VkdXJhbCBEZXRhaWwnLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdUaGF0XHUyMDE5cyBhIHJvdXRpbmUgdGltaW5nIGN1ZS4gTG9vayBmb3IgRGV2b24gc3RhdGluZyBoaXMgcGhpbG9zb3BoeSBvZiBhcmd1bWVudC4nXG4gICAgICAgICAgfVxuICAgICAgICBdXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjaGFwdGVyTnVtYmVyOiAyLFxuICAgICAgICBhY3Q6IDEsXG4gICAgICAgIGFjdFRpdGxlOiAnQmVsaWVmIFRlc3RlZCcsXG4gICAgICAgIHRpdGxlOiAnVGhlIE1hcmdpbiBOb3RlJyxcbiAgICAgICAgY29udGV4dDogJ0Rldm9uIHdpbnMgdGhlIHJvdW5kLCBidXQgYSBqdWRnZVx1MjAxOXMgYmFsbG90IGNvbW1lbnQgY2F0Y2hlcyBoaW0gb2ZmIGd1YXJkLicsXG4gICAgICAgIHJhZGFyRGVwdGg6IDAuNDYsXG4gICAgICAgIHNoaWZ0TGFiZWw6ICdNaXNzZWQgUG9pbnQnLFxuICAgICAgICBleGNlcnB0czogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnZDItcTEnLFxuICAgICAgICAgICAgdGV4dDogJ0JhbGxvdCBlbnZlbG9wZXMgd2VyZSBzb3J0ZWQgaW50byBhbHBoYWJldGljYWwgdHJheXMgb3V0c2lkZSB0aGUgYXVkaXRvcml1bSBkb29ycyBhZnRlciBsdW5jaC4nLFxuICAgICAgICAgICAgaXNUdXJuaW5nUG9pbnQ6IGZhbHNlLFxuICAgICAgICAgICAgdGFnOiAnUGxvdCBEZXRhaWwnLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdUaGF0XHUyMDE5cyBldmVudCBsb2dpc3RpY3MuIExvb2sgZm9yIHRoZSBtb21lbnQgdGhhdCBjaGFsbGVuZ2VzIERldm9uXHUyMDE5cyBhc3N1bXB0aW9uIGFib3V0IHNwZWFraW5nIGxvdWRseS4nXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2QyLXEyJyxcbiAgICAgICAgICAgIHRleHQ6ICdEZXZvbiBmcm93bmVkIGF0IHRoZSBqdWRnZVx1MjAxOXMgcmVkLWluayBub3RlOiBcdTIwMUNDb21tYW5kaW5nIGRlbGl2ZXJ5LCB5ZXQgeW91IGFuc3dlcmVkIGEgcG9pbnQgeW91ciBvcHBvbmVudCBuZXZlciBtYWRlLlx1MjAxRCcsXG4gICAgICAgICAgICBpc1R1cm5pbmdQb2ludDogdHJ1ZSxcbiAgICAgICAgICAgIHRhZzogJ1R1cm5pbmcgUG9pbnQgXHUwMEI3IEJlbGllZiBUZXN0ZWQnLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdQaW5uZWQhIFRoZSBiYWxsb3Qgbm90ZSB0ZXN0cyBEZXZvblx1MjAxOXMgYmVsaWVmIGJ5IHNob3dpbmcgdGhhdCB0YWxraW5nIG92ZXIgcGVvcGxlIG1hZGUgaGltIG1pc3MgdGhlaXIgYWN0dWFsIGNsYWltLidcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnZDItcTMnLFxuICAgICAgICAgICAgdGV4dDogJ0hlIHN0cmFpZ2h0ZW5lZCBoaXMgbmF2eSB0aWUgaW4gdGhlIGhhbGx3YXkgbWlycm9yIGJlZm9yZSB3YWxraW5nIHRvd2FyZCBSb29tIDIwNC4nLFxuICAgICAgICAgICAgaXNUdXJuaW5nUG9pbnQ6IGZhbHNlLFxuICAgICAgICAgICAgdGFnOiAnUm91dGluZSBBY3Rpb24nLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdUaGF0XHUyMDE5cyBhbiBvcmRpbmFyeSBhY3Rpb24uIExvb2sgZm9yIGV2aWRlbmNlIHRoYXQgRGV2b25cdTIwMTlzIHN0cmF0ZWd5IGlzIHN0YXJ0aW5nIHRvIHNob3cgY3JhY2tzLidcbiAgICAgICAgICB9XG4gICAgICAgIF1cbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNoYXB0ZXJOdW1iZXI6IDMsXG4gICAgICAgIGFjdDogMixcbiAgICAgICAgYWN0VGl0bGU6ICdCZWxpZWYgRnJhY3R1cmVkJyxcbiAgICAgICAgdGl0bGU6ICdDcm9zc2ZpcmUgQ29sbGFwc2UnLFxuICAgICAgICBjb250ZXh0OiAnSW4gdGhlIHF1YXJ0ZXJmaW5hbHMsIERldm9uIGludGVycnVwdHMgaGlzIG93biBwYXJ0bmVyIFByaXlhIGR1cmluZyBjcm9zcy1leGFtaW5hdGlvbi4nLFxuICAgICAgICByYWRhckRlcHRoOiAwLjU4LFxuICAgICAgICBzaGlmdExhYmVsOiAnVGFsa2VkIE92ZXInLFxuICAgICAgICBleGNlcnB0czogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnZDMtcTEnLFxuICAgICAgICAgICAgdGV4dDogJ1RoZSBvcHBvc2luZyBzcGVha2VyIGFkanVzdGVkIGhlciBnbGFzc2VzIGFuZCBmbGlwcGVkIHRvIHBhZ2UgZm91ciBvZiBoZXIgZXZpZGVuY2UgYmluZGVyLicsXG4gICAgICAgICAgICBpc1R1cm5pbmdQb2ludDogZmFsc2UsXG4gICAgICAgICAgICB0YWc6ICdPcHBvbmVudCBBY3Rpb24nLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdUaGF0XHUyMDE5cyBhIG1pbm9yIGRldGFpbCBhYm91dCB0aGUgb3Bwb25lbnQuIExvb2sgZm9yIGhvdyBEZXZvblx1MjAxOXMgaGFiaXQgZnJhY3R1cmVzIGhpcyBvd24gcm91bmQuJ1xuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdkMy1xMicsXG4gICAgICAgICAgICB0ZXh0OiAnV2hlbiBEZXZvbiBjdXQgYWNyb3NzIFByaXlhXHUyMDE5cyBldmlkZW5jZSB0byBzaG91dCBhIGNvdW50ZXItc3RhdCwgdGhlIGp1ZGdlXHUyMDE5cyBwZW4gZnJvemVcdTIwMTRhbmQgRGV2b24gcmVhbGl6ZWQgaGlzIG93biB2b2x1bWUgaGFkIGp1c3QgYnVyaWVkIHRoZWlyIHN0cm9uZ2VzdCBwcm9vZi4nLFxuICAgICAgICAgICAgaXNUdXJuaW5nUG9pbnQ6IHRydWUsXG4gICAgICAgICAgICB0YWc6ICdUdXJuaW5nIFBvaW50IFx1MDBCNyBCZWxpZWYgRnJhY3R1cmVkJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnUGlubmVkISBUYWxraW5nIG92ZXIgaGlzIHBhcnRuZXIgZXhwb3NlcyBob3cgdm9sdW1lIHdpdGhvdXQgbGlzdGVuaW5nIGFjdGl2ZWx5IHVuZGVybWluZXMgaGlzIG93biBjYXNlLidcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnZDMtcTMnLFxuICAgICAgICAgICAgdGV4dDogJ0ZsdW9yZXNjZW50IGxpZ2h0cyBodW1tZWQgb3ZlcmhlYWQgYXMgdGhlIGJ1enplciBzaWduYWxlZCB0aGUgZW5kIG9mIGNyb3NzZmlyZS4nLFxuICAgICAgICAgICAgaXNUdXJuaW5nUG9pbnQ6IGZhbHNlLFxuICAgICAgICAgICAgdGFnOiAnU2V0dGluZyBEZXRhaWwnLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdUaGF0IGRlc2NyaWJlcyB0aGUgcm9vbSBhdG1vc3BoZXJlLCBub3QgdGhlIHRoZW1hdGljIGZyYWN0dXJlLiBMb29rIGZvciBEZXZvbiByZWNvZ25pemluZyBoaXMgbWlzdGFrZS4nXG4gICAgICAgICAgfVxuICAgICAgICBdXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjaGFwdGVyTnVtYmVyOiA0LFxuICAgICAgICBhY3Q6IDIsXG4gICAgICAgIGFjdFRpdGxlOiAnQmVsaWVmIEZyYWN0dXJlZCcsXG4gICAgICAgIHRpdGxlOiAnTXV0ZWQgTm90ZXMnLFxuICAgICAgICBjb250ZXh0OiAnV2F0Y2hpbmcgdGhlIGZpbmFscyBmcm9tIHRoZSBhdWRpZW5jZSBhZnRlciBiZWluZyBlbGltaW5hdGVkLCBEZXZvbiBjYW5ub3Qgc3BlYWtcdTIwMTRvbmx5IGxpc3Rlbi4nLFxuICAgICAgICByYWRhckRlcHRoOiAwLjcwLFxuICAgICAgICBzaGlmdExhYmVsOiAnRm9yY2VkIFNpbGVuY2UnLFxuICAgICAgICBleGNlcnB0czogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnZDQtcTEnLFxuICAgICAgICAgICAgdGV4dDogJ1NpdHRpbmcgaW4gdGhlIGJhY2sgcm93IHdpdGggbm8gbWljIHRvIGdyYWIsIERldm9uIGZpbmFsbHkgaGVhcmQgdGhlIHRpbnkgZmxhdyBldmVyeW9uZSBlbHNlIGhhZCBzaG91dGVkIHBhc3QuJyxcbiAgICAgICAgICAgIGlzVHVybmluZ1BvaW50OiB0cnVlLFxuICAgICAgICAgICAgdGFnOiAnVHVybmluZyBQb2ludCBcdTAwQjcgUmVhbGl6YXRpb24nLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdQaW5uZWQhIEJlaW5nIGZvcmNlZCBpbnRvIHNpbGVuY2UgZnJhY3R1cmVzIGhpcyBvbGQgYmVsaWVmIGFuZCByZXZlYWxzIHRoZSBwb3dlciBvZiBjYXJlZnVsIGxpc3RlbmluZy4nXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2Q0LXEyJyxcbiAgICAgICAgICAgIHRleHQ6ICdUaGUgZmluYWxzIGF1ZGl0b3JpdW0gd2FzIHBhY2tlZCwgd2l0aCBmb2xkaW5nIGNoYWlycyBhZGRlZCBhbG9uZyBib3RoIHNpZGUgYWlzbGVzLicsXG4gICAgICAgICAgICBpc1R1cm5pbmdQb2ludDogZmFsc2UsXG4gICAgICAgICAgICB0YWc6ICdTZXR0aW5nIERldGFpbCcsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1RoYXQgZGVzY3JpYmVzIHRoZSBzZWF0aW5nLCBub3QgRGV2b25cdTIwMTlzIGludGVybmFsIHNoaWZ0LiBMb29rIGZvciB3aGF0IGNoYW5nZXMgd2hlbiBEZXZvbiBzdG9wcyB0YWxraW5nLidcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnZDQtcTMnLFxuICAgICAgICAgICAgdGV4dDogJ0Rldm9uIGNsaWNrZWQgaGlzIGJhbGxwb2ludCBwZW4gdHdpY2UgYW5kIGRhdGVkIHRoZSB0b3AgY29ybmVyIG9mIGEgYmxhbmsgc2hlZXQuJyxcbiAgICAgICAgICAgIGlzVHVybmluZ1BvaW50OiBmYWxzZSxcbiAgICAgICAgICAgIHRhZzogJ1JvdXRpbmUgQWN0aW9uJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnVGhhdFx1MjAxOXMgYSBtaW5vciBoYWJpdC4gTG9vayBmb3IgdGhlIGluc2lnaHQgRGV2b24gZ2FpbnMgZnJvbSBsaXN0ZW5pbmcuJ1xuICAgICAgICAgIH1cbiAgICAgICAgXVxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY2hhcHRlck51bWJlcjogNSxcbiAgICAgICAgYWN0OiAzLFxuICAgICAgICBhY3RUaXRsZTogJ0JlbGllZiBUcmFuc2Zvcm1lZCcsXG4gICAgICAgIHRpdGxlOiAnVGhlIFF1aWV0IFBhdXNlJyxcbiAgICAgICAgY29udGV4dDogJ0F0IHRoZSBuZXh0IHRvdXJuYW1lbnQsIERldm9uIGxldHMgYW4gb3Bwb25lbnQgZmluaXNoIHRoZWlyIGVudGlyZSBzcGVlY2ggd2hpbGUgdGFraW5nIGV4YWN0IG5vdGVzLicsXG4gICAgICAgIHJhZGFyRGVwdGg6IDAuODIsXG4gICAgICAgIHNoaWZ0TGFiZWw6ICdBY3RpdmUgTGlzdGVuaW5nJyxcbiAgICAgICAgZXhjZXJwdHM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2Q1LXExJyxcbiAgICAgICAgICAgIHRleHQ6ICdUaGUgY2FmZXRlcmlhIHNlcnZlZCBib3hlZCBzYW5kd2ljaGVzIGJldHdlZW4gdGhlIHRoaXJkIGFuZCBmb3VydGggcHJlbGltaW5hcnkgcm91bmRzLicsXG4gICAgICAgICAgICBpc1R1cm5pbmdQb2ludDogZmFsc2UsXG4gICAgICAgICAgICB0YWc6ICdQbG90IERldGFpbCcsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1RoYXRcdTIwMTlzIGJhY2tncm91bmQgc2NoZWR1bGUgaW5mby4gTG9vayBmb3IgRGV2b24gcHV0dGluZyBoaXMgbmV3IGFwcHJvYWNoIGludG8gYWN0aW9uLidcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnZDUtcTInLFxuICAgICAgICAgICAgdGV4dDogJ0luc3RlYWQgb2YgcnVzaGluZyB0aGUgbWljLCBEZXZvbiB3YWl0ZWQgdHdvIGZ1bGwgc2Vjb25kcyBhZnRlciBoaXMgb3Bwb25lbnQgZmluaXNoZWQsIHVuZGVybGluaW5nIHRoZSBzaW5nbGUgYXNzdW1wdGlvbiB0aGF0IGhlbGQgdGhlaXIgd2hvbGUgY2xhaW0gdG9nZXRoZXIuJyxcbiAgICAgICAgICAgIGlzVHVybmluZ1BvaW50OiB0cnVlLFxuICAgICAgICAgICAgdGFnOiAnVHVybmluZyBQb2ludCBcdTAwQjcgTmV3IEFwcHJvYWNoJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnUGlubmVkISBEZXZvbiByZXBsYWNlcyBpbnRlcnJ1cHRpb24gd2l0aCBkZWxpYmVyYXRlIHBhdGllbmNlIGFuZCBzaGFycCBsaXN0ZW5pbmcuJ1xuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdkNS1xMycsXG4gICAgICAgICAgICB0ZXh0OiAnUHJpeWEgaGFuZGVkIGhpbSBhIHNoYXJwZW5lZCBwZW5jaWwgYmVmb3JlIHRoZSByZWJ1dHRhbCB0aW1lciBzdGFydGVkLicsXG4gICAgICAgICAgICBpc1R1cm5pbmdQb2ludDogZmFsc2UsXG4gICAgICAgICAgICB0YWc6ICdNaW5vciBBY3Rpb24nLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdUaGF0XHUyMDE5cyBhIHNtYWxsIGdlc3R1cmUgZnJvbSBQcml5YS4gTG9vayBmb3IgRGV2b25cdTIwMTlzIG93biBjaGFuZ2VkIGJlaGF2aW9yLidcbiAgICAgICAgICB9XG4gICAgICAgIF1cbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNoYXB0ZXJOdW1iZXI6IDYsXG4gICAgICAgIGFjdDogMyxcbiAgICAgICAgYWN0VGl0bGU6ICdCZWxpZWYgVHJhbnNmb3JtZWQnLFxuICAgICAgICB0aXRsZTogJ09uZSBDYWxtIFF1ZXN0aW9uJyxcbiAgICAgICAgY29udGV4dDogJ0luIHRoZSBjbG9zaW5nIHJlYnV0dGFsLCBEZXZvbiBzcGVha3Mgc29mdGx5IGFuZCBhc2tzIG9uZSBwcmVjaXNlIHF1ZXN0aW9uIHRoYXQgdHVybnMgdGhlIGVudGlyZSByb29tLicsXG4gICAgICAgIHJhZGFyRGVwdGg6IDAuOTQsXG4gICAgICAgIHNoaWZ0TGFiZWw6ICdQcmVjaXNpb24gV2lucycsXG4gICAgICAgIGV4Y2VycHRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdkNi1xMScsXG4gICAgICAgICAgICB0ZXh0OiAnVGhlIHRvdXJuYW1lbnQgZGlyZWN0b3IgYW5ub3VuY2VkIHRoYXQgdHJvcGhpZXMgd291bGQgYmUgZGlzdHJpYnV0ZWQgaW4gdGhlIG1haW4gbG9iYnkgYXQgZml2ZS4nLFxuICAgICAgICAgICAgaXNUdXJuaW5nUG9pbnQ6IGZhbHNlLFxuICAgICAgICAgICAgdGFnOiAnTG9naXN0aWNzIERldGFpbCcsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1RoYXRcdTIwMTlzIGEgc2NoZWR1bGUgYW5ub3VuY2VtZW50LiBMb29rIGZvciB0aGUgY2xvc2luZyBtb21lbnQgc2hvd2luZyBEZXZvblx1MjAxOXMgdHJhbnNmb3JtZWQgdGhlbWUuJ1xuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdkNi1xMicsXG4gICAgICAgICAgICB0ZXh0OiAnRGV2b24gZGlkblx1MjAxOXQgcmFpc2UgaGlzIHZvaWNlIG9uY2U7IGhpcyBvbmUgcXVpZXQgcXVlc3Rpb25cdTIwMTRidWlsdCBmcm9tIHRydWx5IGxpc3RlbmluZ1x1MjAxNGhlbGQgdGhlIGVudGlyZSByb29tIHN0aWxsZXIgdGhhbiBhbnkgc2hvdXQgZXZlciBoYWQuJyxcbiAgICAgICAgICAgIGlzVHVybmluZ1BvaW50OiB0cnVlLFxuICAgICAgICAgICAgdGFnOiAnVHVybmluZyBQb2ludCBcdTAwQjcgVGhlbWUgVHJhbnNmb3JtZWQnLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdQaW5uZWQhIERldm9uXHUyMDE5cyBhcmMgaXMgY29tcGxldGU6IHRydWUgcGVyc3Vhc2lvbiBjb21lcyBmcm9tIGRlZXAgbGlzdGVuaW5nIGFuZCBwcmVjaXNpb24sIG5vdCBzaGVlciB2b2x1bWUuJ1xuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdkNi1xMycsXG4gICAgICAgICAgICB0ZXh0OiAnQm90aCB0ZWFtcyBzaG9vayBoYW5kcyBhY3Jvc3MgdGhlIHRhYmxlIGJlZm9yZSBnYXRoZXJpbmcgdGhlaXIgbGFwdG9wcyBhbmQgY2hhcmdlcnMuJyxcbiAgICAgICAgICAgIGlzVHVybmluZ1BvaW50OiBmYWxzZSxcbiAgICAgICAgICAgIHRhZzogJ0Nsb3NpbmcgQWN0aW9uJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnVGhhdFx1MjAxOXMgc3RhbmRhcmQgcG9zdC1kZWJhdGUgZXRpcXVldHRlLiBMb29rIGZvciB0aGUgaW5zaWdodCBjcnlzdGFsbGl6aW5nIERldm9uXHUyMDE5cyBmdWxsIGFyYy4nXG4gICAgICAgICAgfVxuICAgICAgICBdXG4gICAgICB9XG4gICAgXSxcbiAgICB0aGVtZUNhbmRpZGF0ZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0Mi1jaDEnLFxuICAgICAgICBzdGF0ZW1lbnQ6ICdTcGVha2luZyBsb3VkZXIgYW5kIGZhc3RlciB0aGFuIHJpdmFscyBpcyB0aGUgc3VyZXN0IHdheSB0byBkb21pbmF0ZSBhIGRlYmF0ZS4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBzY29wZUxhYmVsOiAnQWN0IEkgT25seScsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdUaGF0IG9ubHkgcmVmbGVjdHMgRGV2b25cdTIwMTlzIEFjdCBJIGJlbGllZiBiZWZvcmUgaXQgZmFpbGVkIGhpbSBpbiBBY3QgSUkgYW5kIHRyYW5zZm9ybWVkIGluIEFjdCBJSUkuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0Mi1jbGljaGUnLFxuICAgICAgICBzdGF0ZW1lbnQ6ICdCZWluZyBwb2xpdGUgdG8gcGVvcGxlIGlzIGEgZ29vZCBoYWJpdCB0byBoYXZlLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIHNjb3BlTGFiZWw6ICdUb28gVmFndWUnLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnVG9vIGdlbmVyYWxcdTIwMTRjYXB0dXJlIGhvdyBsaXN0ZW5pbmcgc3BlY2lmaWNhbGx5IHNoYXJwZW5zIHBlcnN1YXNpb24gYW5kIHVuZGVyc3RhbmRpbmcgYWNyb3NzIHRoZSBhcmMuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0Mi1hY3QyJyxcbiAgICAgICAgc3RhdGVtZW50OiAnUHVibGljIHNwZWFraW5nIGlzIHBvaW50bGVzcyBiZWNhdXNlIGludGVycnVwdGluZyBvdGhlcnMgcnVpbnMgZXZlcnkgYXJndW1lbnQuJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgc2NvcGVMYWJlbDogJ0FjdCBJSSBPbmx5JyxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ1RoYXQgb25seSByZWZsZWN0cyBEZXZvblx1MjAxOXMgQWN0IElJIGRlZmVhdC4gSW4gQWN0IElJSSwgaGUgc3RpbGwgc3BlYWtzIHBlcnN1YXNpdmVseVx1MjAxNHRocm91Z2ggbGlzdGVuaW5nIGZpcnN0LidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDItbnVhbmNlZCcsXG4gICAgICAgIHN0YXRlbWVudDpcbiAgICAgICAgICAnUmVhbCBwZXJzdWFzaW9uIGNvbWVzIG5vdCBmcm9tIG92ZXJwb3dlcmluZyBhIHJvb20gd2l0aCB2b2x1bWUsIGJ1dCBmcm9tIGxpc3RlbmluZyBjbG9zZWx5IGVub3VnaCB0byBzcGVhayB3aXRoIHByZWNpc2lvbi4nLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIHNjb3BlTGFiZWw6ICdGdWxsIDMtQWN0IEFyYycsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdNYXN0ZXJlZCEgVGhpcyBjYXB0dXJlcyBEZXZvblx1MjAxOXMgaW5pdGlhbCByZWxpYW5jZSBvbiB2b2x1bWUsIGhpcyBBY3QgSUkgcmVja29uaW5nLCBhbmQgaGlzIEFjdCBJSUkgbWFzdGVyeSBvZiBsaXN0ZW5pbmcuJ1xuICAgICAgfVxuICAgIF1cbiAgfVxuXTtcbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgR2FtZUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBBQ1RfQ09MT1JTLCBSYWRhckNhbnZhcywgcmVuZGVyTWluaVJhZGFyIH0gZnJvbSAnLi9yYWRhckNhbnZhcyc7XG5pbXBvcnQgeyBTVE9SWV9DQVNFUyB9IGZyb20gJy4vc3Rvcmllcyc7XG5pbXBvcnQgdHlwZSB7XG4gIEFjdE51bWJlcixcbiAgRHJhZ1ByZXZpZXcsXG4gIEdhbWVTY3JlZW4sXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBQaW5uZWRSZWNvcmQsXG4gIFBsYXlQaGFzZSxcbiAgUXVvdGVFeGNlcnB0LFxuICBTYXZlZFByb2dyZXNzLFxuICBTdG9yeUNhc2UsXG4gIFRoZW1lQ2FuZGlkYXRlXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTVE9SQUdFX0tFWSA9ICd0aGVtZV9zaGlmdF9yYWRhcl9wcm9ncmVzc192MSc7XG5cbmNsYXNzIFRoZW1lU2hpZnRHYW1lIHtcbiAgcHJpdmF0ZSByYWRhcjogUmFkYXJDYW52YXM7XG4gIHByaXZhdGUgYXVkaW86IEdhbWVBdWRpbztcblxuICAvLyBDb3JlIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwaGFzZTogUGxheVBoYXNlID0gJ3Bpbm5pbmcnO1xuICBwcml2YXRlIGNhc2VJbmRleCA9IDA7XG4gIHByaXZhdGUgY2hhcHRlckluZGV4ID0gMDsgLy8gMC4uNVxuICBwcml2YXRlIHBpbm5lZFJlY29yZHM6IFBpbm5lZFJlY29yZFtdID0gW107XG4gIHByaXZhdGUgY3VycmVudENoYXB0ZXJXcm9uZ0lkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIGN1cnJlbnRUaGVtZVdyb25nSWRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgY2hhcHRlclNvbHZlZFdhaXRpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBpbnNwZWN0ZWRDaGFwdGVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBhdHRlbXB0cyA9IDA7XG4gIHByaXZhdGUgY29ycmVjdFBpbnMgPSAwO1xuICBwcml2YXRlIHRoZW1lTWFzdGVyZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBtYXN0ZXJlZFN0YXRlbWVudCA9ICcnO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgc2F2ZWRQcm9ncmVzczogU2F2ZWRQcm9ncmVzcyA9IHsgY29tcGxldGVkQ2FzZXM6IHt9IH07XG5cbiAgLy8gRmVlZGJhY2sgYmFubmVyIHN0YXRlXG4gIHByaXZhdGUgZmVlZGJhY2tLaW5kOiAnbmV1dHJhbCcgfCAnY29ycmVjdCcgfCAnd3JvbmcnID0gJ25ldXRyYWwnO1xuICBwcml2YXRlIGZlZWRiYWNrVGFnID0gJyc7XG4gIHByaXZhdGUgZmVlZGJhY2tUZXh0ID0gJyc7XG5cbiAgLy8gRHJhZyBzdGF0ZVxuICBwcml2YXRlIGRyYWc6IERyYWdQcmV2aWV3ID0ge1xuICAgIGFjdGl2ZTogZmFsc2UsXG4gICAgZXhjZXJwdElkOiBudWxsLFxuICAgIHBvaW50ZXJYOiAwLFxuICAgIHBvaW50ZXJZOiAwLFxuICAgIG92ZXJUYXJnZXQ6IGZhbHNlXG4gIH07XG4gIHByaXZhdGUgZHJhZ0dob3N0RWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJhZ1N0YXJ0WCA9IDA7XG4gIHByaXZhdGUgZHJhZ1N0YXJ0WSA9IDA7XG4gIHByaXZhdGUgZHJhZ01vdmVkID0gZmFsc2U7XG4gIHByaXZhdGUgYWN0aXZlUG9pbnRlcklkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICAvLyBET00gZWxlbWVudHNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlQ2FzZUxpc3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXJ0QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRCYXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZENhc2VUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU2NvcmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEFjY3VyYWN5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRNdXRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBhY3RTdGVwczogTm9kZUxpc3RPZjxIVE1MRWxlbWVudD47XG5cbiAgcHJpdmF0ZSB3b3Jrc3BhY2VFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmFkYXJTdGFnZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByYWRhclRlbGVtZXRyeUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBub2RlSW5zcGVjdG9yRWw6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgZGVja0hlYWRlckFjdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGVja0hlYWRlckNoYXB0ZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRlY2tDb250ZXh0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkZWNrSGludDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2FyZHNDb250YWluZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZlZWRiYWNrQm94OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmZWVkYmFja1RhZ0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmZWVkYmFja0JvZHlFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbmV4dEFjdGlvbkJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZXBvcnRPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZXBvcnRSYW5rRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlcG9ydFNjb3JlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlcG9ydEFjY3VyYWN5RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlcG9ydENhc2VFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVwb3J0VGhlbWVFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVwb3J0UXVvdGVzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlcG9ydE1pbmlDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHJlcG9ydE5leHRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlcG9ydFJlcGxheUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBsYXN0VGltZXN0YW1wID0gMDtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgaXNDb2Fyc2VQb2ludGVyID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JhZGFyLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMucmFkYXIgPSBuZXcgUmFkYXJDYW52YXMoY2FudmFzKTtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IEdhbWVBdWRpbygpO1xuXG4gICAgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMgPz8gZmFsc2U7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMudGl0bGVDYXNlTGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1jYXNlLWxpc3QnKSE7XG4gICAgdGhpcy5zdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmh1ZEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYmFyJykhO1xuICAgIHRoaXMuaHVkQ2FzZVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jYXNlLXRpdGxlJykhO1xuICAgIHRoaXMuaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICAgIHRoaXMuaHVkQWNjdXJhY3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWFjY3VyYWN5JykhO1xuICAgIHRoaXMuaHVkTXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYWN0U3RlcHMgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLmFjdC1zdGVwJyk7XG5cbiAgICB0aGlzLndvcmtzcGFjZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dvcmtzcGFjZScpITtcbiAgICB0aGlzLnJhZGFyU3RhZ2VFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyYWRhci1zdGFnZScpITtcbiAgICB0aGlzLnJhZGFyVGVsZW1ldHJ5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmFkYXItdGVsZW1ldHJ5JykhO1xuICAgIHRoaXMubm9kZUluc3BlY3RvckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ25vZGUtaW5zcGVjdG9yJykhO1xuXG4gICAgdGhpcy5kZWNrSGVhZGVyQWN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RlY2stYWN0LWJhZGdlJykhO1xuICAgIHRoaXMuZGVja0hlYWRlckNoYXB0ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVjay1jaGFwdGVyLXRpdGxlJykhO1xuICAgIHRoaXMuZGVja0NvbnRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVjay1jb250ZXh0JykhO1xuICAgIHRoaXMuZGVja0hpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVjay1oaW50JykhO1xuICAgIHRoaXMuY2FyZHNDb250YWluZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FyZHMtY29udGFpbmVyJykhO1xuICAgIHRoaXMuZmVlZGJhY2tCb3ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2stYm94JykhO1xuICAgIHRoaXMuZmVlZGJhY2tUYWdFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay10YWcnKSE7XG4gICAgdGhpcy5mZWVkYmFja0JvZHlFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay1ib2R5JykhO1xuICAgIHRoaXMubmV4dEFjdGlvbkJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dC1zdGVwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnJlcG9ydE92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVwb3J0LW92ZXJsYXknKSE7XG4gICAgdGhpcy5yZXBvcnRSYW5rRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVwb3J0LXJhbmsnKSE7XG4gICAgdGhpcy5yZXBvcnRTY29yZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcG9ydC1zY29yZScpITtcbiAgICB0aGlzLnJlcG9ydEFjY3VyYWN5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVwb3J0LWFjY3VyYWN5JykhO1xuICAgIHRoaXMucmVwb3J0Q2FzZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcG9ydC1jYXNlLW5hbWUnKSE7XG4gICAgdGhpcy5yZXBvcnRUaGVtZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcG9ydC10aGVtZS1zdGF0ZW1lbnQnKSE7XG4gICAgdGhpcy5yZXBvcnRRdW90ZXNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXBvcnQtcXVvdGVzJykhO1xuICAgIHRoaXMucmVwb3J0TWluaUNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXBvcnQtbWluaS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLnJlcG9ydE5leHRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcG9ydC1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5yZXBvcnRSZXBsYXlCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcG9ydC1yZXBsYXknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMucmVuZGVyVGl0bGVDYXNlcygpO1xuICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuXG4gICAgdm9pZCB0aGlzLmF1ZGlvLnByZWxvYWQoKTtcbiAgICB2b2lkIGxvYWRTdGF0ZTxTYXZlZFByb2dyZXNzPihTVE9SQUdFX0tFWSwgeyBjb21wbGV0ZWRDYXNlczoge30gfSkudGhlbigoZGF0YSkgPT4ge1xuICAgICAgaWYgKGRhdGEgJiYgZGF0YS5jb21wbGV0ZWRDYXNlcykge1xuICAgICAgICB0aGlzLnNhdmVkUHJvZ3Jlc3MgPSBkYXRhO1xuICAgICAgICB0aGlzLnJlbmRlclRpdGxlQ2FzZXMoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuc3RhcnRMb29wKCk7XG4gIH1cblxuICBwcml2YXRlIGdldCBjdXJyZW50Q2FzZSgpOiBTdG9yeUNhc2Uge1xuICAgIHJldHVybiBTVE9SWV9DQVNFU1t0aGlzLmNhc2VJbmRleF07XG4gIH1cblxuICBwcml2YXRlIGdldEFjY3VyYWN5KCk6IG51bWJlciB7XG4gICAgaWYgKHRoaXMuYXR0ZW1wdHMgPT09IDApIHJldHVybiAxMDA7XG4gICAgcmV0dXJuIE1hdGgucm91bmQoKHRoaXMuY29ycmVjdFBpbnMgLyB0aGlzLmF0dGVtcHRzKSAqIDEwMCk7XG4gIH1cblxuICBwcml2YXRlIGdldEVkaXRvclJhbmsoKTogc3RyaW5nIHtcbiAgICBjb25zdCBhY2MgPSB0aGlzLmdldEFjY3VyYWN5KCk7XG4gICAgaWYgKGFjYyA+PSA5MikgcmV0dXJuICdNYXN0ZXIgU3RvcnktRWRpdG9yJztcbiAgICBpZiAoYWNjID49IDc1KSByZXR1cm4gJ1NlbmlvciBOYXJyYXRpdmUgQW5hbHlzdCc7XG4gICAgcmV0dXJuICdFZGl0b3JpYWwgUGxvdHRlcic7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHtcbiAgICAgIHRoaXMucmFkYXIucmVzaXplKCk7XG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3JlcG9ydCcpIHtcbiAgICAgICAgcmVuZGVyTWluaVJhZGFyKHRoaXMucmVwb3J0TWluaUNhbnZhcywgdGhpcy5jdXJyZW50Q2FzZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLnN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc3RhcnRDYXNlKHRoaXMuY3VycmVudENhc2UuaWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5odWRNdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMubmV4dEFjdGlvbkJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmFkdmFuY2VGcm9tQ2hhcHRlcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZXBvcnROZXh0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIGNvbnN0IG5leHRJZHggPSAodGhpcy5jYXNlSW5kZXggKyAxKSAlIFNUT1JZX0NBU0VTLmxlbmd0aDtcbiAgICAgIHRoaXMuc3RhcnRDYXNlKFNUT1JZX0NBU0VTW25leHRJZHhdLmlkKTtcbiAgICB9KTtcblxuICAgIHRoaXMucmVwb3J0UmVwbGF5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc3RhcnRDYXNlKHRoaXMuY3VycmVudENhc2UuaWQpO1xuICAgIH0pO1xuXG4gICAgLy8gQ2xpY2svdGFwIHBpbm5lZCBub2RlcyBvbiB0aGUgcmFkYXIgY2FudmFzIHRvIGluc3BlY3QgdGhlaXIgcXVvdGVcbiAgICBjb25zdCByYWRhckNhbnZhc0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JhZGFyLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHJhZGFyQ2FudmFzRWwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGNvbnN0IGhpdCA9IHRoaXMucmFkYXIuaGl0VGVzdE5vZGUoZS5jbGllbnRYLCBlLmNsaWVudFksIDI2KTtcbiAgICAgIGlmIChoaXQgJiYgaGl0LmNoYXB0ZXJOdW1iZXIgPD0gdGhpcy5waW5uZWRSZWNvcmRzLmxlbmd0aCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLmluc3BlY3RlZENoYXB0ZXIgPVxuICAgICAgICAgIHRoaXMuaW5zcGVjdGVkQ2hhcHRlciA9PT0gaGl0LmNoYXB0ZXJOdW1iZXIgPyBudWxsIDogaGl0LmNoYXB0ZXJOdW1iZXI7XG4gICAgICAgIHRoaXMucmVuZGVyTm9kZUluc3BlY3RvcigpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmluc3BlY3RlZENoYXB0ZXIgIT09IG51bGwpIHtcbiAgICAgICAgdGhpcy5pbnNwZWN0ZWRDaGFwdGVyID0gbnVsbDtcbiAgICAgICAgdGhpcy5yZW5kZXJOb2RlSW5zcGVjdG9yKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBHbG9iYWwgcG9pbnRlciBtb3ZlL3VwIGZvciBzbW9vdGggcXVvdGUgY2FyZCBkcmFnZ2luZyBvbnRvIHRoZSByYWRhclxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB0aGlzLm9uR2xvYmFsUG9pbnRlck1vdmUoZSkpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCAoZSkgPT4gdGhpcy5vbkdsb2JhbFBvaW50ZXJVcChlKSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCAoZSkgPT4gdGhpcy5vbkdsb2JhbFBvaW50ZXJVcChlKSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgKDEvMi8zLzQgdG8gcGljayBjYXJkcywgRW50ZXIvU3BhY2UgdG8gYWR2YW5jZS9zdGFydCwgTSB0byBtdXRlKVxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgICB0aGlzLnN0YXJ0Q2FzZSh0aGlzLmN1cnJlbnRDYXNlLmlkKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGlmICh0aGlzLnBoYXNlID09PSAncGlubmluZycpIHtcbiAgICAgICAgICBpZiAodGhpcy5jaGFwdGVyU29sdmVkV2FpdGluZyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgICAgICB0aGlzLmFkdmFuY2VGcm9tQ2hhcHRlcigpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgIH1cbiAgICAgICAgICBjb25zdCBpZHggPSBbJzEnLCAnMicsICczJ10uaW5kZXhPZihlLmtleSk7XG4gICAgICAgICAgaWYgKGlkeCA+PSAwICYmICF0aGlzLmNoYXB0ZXJTb2x2ZWRXYWl0aW5nKSB7XG4gICAgICAgICAgICBjb25zdCBjaCA9IHRoaXMuY3VycmVudENhc2UuY2hhcHRlcnNbdGhpcy5jaGFwdGVySW5kZXhdO1xuICAgICAgICAgICAgaWYgKGNoICYmIGNoLmV4Y2VycHRzW2lkeF0pIHtcbiAgICAgICAgICAgICAgdGhpcy5hdHRlbXB0UGluRXhjZXJwdChjaC5leGNlcnB0c1tpZHhdKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ3N5bnRoZXNpcycpIHtcbiAgICAgICAgICBjb25zdCBpZHggPSBbJzEnLCAnMicsICczJywgJzQnXS5pbmRleE9mKGUua2V5KTtcbiAgICAgICAgICBpZiAoaWR4ID49IDApIHtcbiAgICAgICAgICAgIGNvbnN0IGNhbmQgPSB0aGlzLmN1cnJlbnRDYXNlLnRoZW1lQ2FuZGlkYXRlc1tpZHhdO1xuICAgICAgICAgICAgaWYgKGNhbmQpIHRoaXMuYXR0ZW1wdFNlbGVjdFRoZW1lKGNhbmQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUaXRsZUNhc2VzKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVDYXNlTGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBTVE9SWV9DQVNFUy5mb3JFYWNoKChzYywgaWR4KSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gYGNhc2UtcGlsbCR7aWR4ID09PSB0aGlzLmNhc2VJbmRleCA/ICcgYWN0aXZlJyA6ICcnfWA7XG4gICAgICBjb25zdCByZWNvcmQgPSB0aGlzLnNhdmVkUHJvZ3Jlc3MuY29tcGxldGVkQ2FzZXNbc2MuaWRdO1xuICAgICAgY29uc3QgYmFkZ2UgPSByZWNvcmQgPyBgPHNwYW4gY2xhc3M9XCJjYXNlLWRvbmVcIj5cdTI2MDUgJHtyZWNvcmQuYmVzdEFjY3VyYWN5fSU8L3NwYW4+YCA6ICc8c3BhbiBjbGFzcz1cImNhc2UtbWV0YVwiPjYgQ2hhcHRlcnMgXHUwMEI3IDMgQWN0czwvc3Bhbj4nO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHNwYW4gY2xhc3M9XCJjYXNlLXBpbGwtdGl0bGVcIj4ke3NjLnRpdGxlfTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJjYXNlLXBpbGwtc3ViXCI+JHtzYy5wcm90YWdvbmlzdH0gXHUwMEI3ICR7c2Mucm9sZX08L3NwYW4+XG4gICAgICAgICR7YmFkZ2V9XG4gICAgICBgO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuY2FzZUluZGV4ID0gaWR4O1xuICAgICAgICB0aGlzLnJlbmRlclRpdGxlQ2FzZXMoKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy50aXRsZUNhc2VMaXN0LmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRDYXNlKGNhc2VJZD86IHN0cmluZyk6IHZvaWQge1xuICAgIGlmIChjYXNlSWQpIHtcbiAgICAgIGNvbnN0IGZvdW5kID0gU1RPUllfQ0FTRVMuZmluZEluZGV4KChjKSA9PiBjLmlkID09PSBjYXNlSWQpO1xuICAgICAgaWYgKGZvdW5kID49IDApIHRoaXMuY2FzZUluZGV4ID0gZm91bmQ7XG4gICAgfVxuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5waGFzZSA9ICdwaW5uaW5nJztcbiAgICB0aGlzLmNoYXB0ZXJJbmRleCA9IDA7XG4gICAgdGhpcy5waW5uZWRSZWNvcmRzID0gW107XG4gICAgdGhpcy5jdXJyZW50Q2hhcHRlcldyb25nSWRzLmNsZWFyKCk7XG4gICAgdGhpcy5jdXJyZW50VGhlbWVXcm9uZ0lkcy5jbGVhcigpO1xuICAgIHRoaXMuY2hhcHRlclNvbHZlZFdhaXRpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmluc3BlY3RlZENoYXB0ZXIgPSBudWxsO1xuXG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5hdHRlbXB0cyA9IDA7XG4gICAgdGhpcy5jb3JyZWN0UGlucyA9IDA7XG4gICAgdGhpcy50aGVtZU1hc3RlcmVkID0gZmFsc2U7XG4gICAgdGhpcy5tYXN0ZXJlZFN0YXRlbWVudCA9ICcnO1xuICAgIHRoaXMuZmVlZGJhY2tLaW5kID0gJ25ldXRyYWwnO1xuICAgIHRoaXMuZmVlZGJhY2tUYWcgPSAnRWRpdG9yaWFsIEJyaWVmJztcbiAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IGBJbml0aWFsIGJlbGllZjogJHt0aGlzLmN1cnJlbnRDYXNlLmluaXRpYWxCZWxpZWZ9IFBpbiB0aGUgdHVybmluZy1wb2ludCBleGNlcnB0IHRoYXQgcmV2ZWFscyBvciBzaGlmdHMgdGhpcyBiZWxpZWYuYDtcblxuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwcml2YXRlIGF0dGVtcHRQaW5FeGNlcnB0KGV4Y2VycHQ6IFF1b3RlRXhjZXJwdCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAncGlubmluZycgfHwgdGhpcy5jaGFwdGVyU29sdmVkV2FpdGluZykgcmV0dXJuO1xuICAgIGlmICh0aGlzLmN1cnJlbnRDaGFwdGVyV3JvbmdJZHMuaGFzKGV4Y2VycHQuaWQpKSByZXR1cm47XG5cbiAgICBjb25zdCBjaCA9IHRoaXMuY3VycmVudENhc2UuY2hhcHRlcnNbdGhpcy5jaGFwdGVySW5kZXhdO1xuICAgIHRoaXMuYXR0ZW1wdHMrKztcblxuICAgIGlmIChleGNlcnB0LmlzVHVybmluZ1BvaW50KSB7XG4gICAgICBjb25zdCBmaXJzdFRyeSA9IHRoaXMuY3VycmVudENoYXB0ZXJXcm9uZ0lkcy5zaXplID09PSAwO1xuICAgICAgdGhpcy5jb3JyZWN0UGlucysrO1xuICAgICAgdGhpcy5zY29yZSArPSBmaXJzdFRyeSA/IDE1MCA6IDkwO1xuICAgICAgdGhpcy5waW5uZWRSZWNvcmRzLnB1c2goe1xuICAgICAgICBjaGFwdGVyTnVtYmVyOiBjaC5jaGFwdGVyTnVtYmVyLFxuICAgICAgICBhY3Q6IGNoLmFjdCxcbiAgICAgICAgcXVvdGU6IGV4Y2VycHQsXG4gICAgICAgIGZpcnN0VHJ5XG4gICAgICB9KTtcbiAgICAgIHRoaXMuY2hhcHRlclNvbHZlZFdhaXRpbmcgPSB0cnVlO1xuICAgICAgdGhpcy5pbnNwZWN0ZWRDaGFwdGVyID0gbnVsbDtcblxuICAgICAgdGhpcy5mZWVkYmFja0tpbmQgPSAnY29ycmVjdCc7XG4gICAgICB0aGlzLmZlZWRiYWNrVGFnID0gZXhjZXJwdC50YWc7XG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IGV4Y2VycHQuZmVlZGJhY2s7XG5cbiAgICAgIC8vIEF1ZGlvICsgdmlzdWFsIGJ1cnN0XG4gICAgICBjb25zdCBpc0FjdEVuZCA9IGNoLmNoYXB0ZXJOdW1iZXIgJSAyID09PSAwO1xuICAgICAgaWYgKGlzQWN0RW5kKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUFjdENvbXBsZXRlKCk7XG4gICAgICAgIHRoaXMucmFkYXIuZW1pdEJ1cnN0KGNoLmNoYXB0ZXJOdW1iZXIsIGNoLmFjdCwgMzApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5UGluKCk7XG4gICAgICAgIHRoaXMucmFkYXIuZW1pdEJ1cnN0KGNoLmNoYXB0ZXJOdW1iZXIsIGNoLmFjdCwgMjApO1xuICAgICAgfVxuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxNSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY3VycmVudENoYXB0ZXJXcm9uZ0lkcy5hZGQoZXhjZXJwdC5pZCk7XG4gICAgICB0aGlzLmZlZWRiYWNrS2luZCA9ICd3cm9uZyc7XG4gICAgICB0aGlzLmZlZWRiYWNrVGFnID0gYCR7ZXhjZXJwdC50YWd9IFx1MjAxNCBOb3QgYSBUdXJuaW5nIFBvaW50YDtcbiAgICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gZXhjZXJwdC5mZWVkYmFjaztcbiAgICAgIHRoaXMuYXVkaW8ucGxheVdyb25nKCk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKFsxMiwgMzAsIDEyXSk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZUZyb21DaGFwdGVyKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5jaGFwdGVyU29sdmVkV2FpdGluZykgcmV0dXJuO1xuICAgIHRoaXMuY2hhcHRlclNvbHZlZFdhaXRpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmN1cnJlbnRDaGFwdGVyV3JvbmdJZHMuY2xlYXIoKTtcblxuICAgIGlmICh0aGlzLmNoYXB0ZXJJbmRleCA8IHRoaXMuY3VycmVudENhc2UuY2hhcHRlcnMubGVuZ3RoIC0gMSkge1xuICAgICAgdGhpcy5jaGFwdGVySW5kZXgrKztcbiAgICAgIGNvbnN0IGNoID0gdGhpcy5jdXJyZW50Q2FzZS5jaGFwdGVyc1t0aGlzLmNoYXB0ZXJJbmRleF07XG4gICAgICB0aGlzLmZlZWRiYWNrS2luZCA9ICduZXV0cmFsJztcbiAgICAgIHRoaXMuZmVlZGJhY2tUYWcgPSBgQWN0ICR7Y2guYWN0ID09PSAxID8gJ0knIDogY2guYWN0ID09PSAyID8gJ0lJJyA6ICdJSUknfSBcdTAwQjcgJHtjaC5hY3RUaXRsZX1gO1xuICAgICAgdGhpcy5mZWVkYmFja1RleHQgPSB0aGlzLmlzQ29hcnNlUG9pbnRlclxuICAgICAgICA/ICdUYXAgb3IgZHJhZyB0aGUgdHVybmluZy1wb2ludCBxdW90ZSBvbnRvIHRoZSBwdWxzaW5nIHJhZGFyIG5vZGUuJ1xuICAgICAgICA6ICdDbGljayBvciBkcmFnIHRoZSB0dXJuaW5nLXBvaW50IHF1b3RlIG9udG8gdGhlIHB1bHNpbmcgcmFkYXIgbm9kZSAob3IgcHJlc3MgMVx1MjAxMzMpLic7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFVubG9jayBUaGVtZSBTeW50aGVzaXMgcGhhc2UhXG4gICAgICB0aGlzLnBoYXNlID0gJ3N5bnRoZXNpcyc7XG4gICAgICB0aGlzLmluc3BlY3RlZENoYXB0ZXIgPSBudWxsO1xuICAgICAgdGhpcy5mZWVkYmFja0tpbmQgPSAnbmV1dHJhbCc7XG4gICAgICB0aGlzLmZlZWRiYWNrVGFnID0gJ0Z1bGwtQXJjIFN5bnRoZXNpcyBVbmxvY2tlZCc7XG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9XG4gICAgICAgICdBbGwgNiB0dXJuaW5nIHBvaW50cyBhcmUgcGxvdHRlZCEgU2VsZWN0IHRoZSBudWFuY2VkIHRoZW1lIHN0YXRlbWVudCB0aGF0IGFjY291bnRzIGZvciB0aGUgZW50aXJlIHRocmVlLWFjdCBhcmNcdTIwMTRub3QganVzdCBDaGFwdGVyIDEuJztcbiAgICB9XG5cbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhdHRlbXB0U2VsZWN0VGhlbWUoY2FuZGlkYXRlOiBUaGVtZUNhbmRpZGF0ZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAnc3ludGhlc2lzJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLmN1cnJlbnRUaGVtZVdyb25nSWRzLmhhcyhjYW5kaWRhdGUuaWQpKSByZXR1cm47XG5cbiAgICB0aGlzLmF0dGVtcHRzKys7XG5cbiAgICBpZiAoY2FuZGlkYXRlLmlzQ29ycmVjdCkge1xuICAgICAgY29uc3QgZmlyc3RUcnkgPSB0aGlzLmN1cnJlbnRUaGVtZVdyb25nSWRzLnNpemUgPT09IDA7XG4gICAgICB0aGlzLmNvcnJlY3RQaW5zKys7XG4gICAgICB0aGlzLnNjb3JlICs9IGZpcnN0VHJ5ID8gMjUwIDogMTUwO1xuICAgICAgdGhpcy50aGVtZU1hc3RlcmVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFzdGVyZWRTdGF0ZW1lbnQgPSBjYW5kaWRhdGUuc3RhdGVtZW50O1xuICAgICAgdGhpcy5waGFzZSA9ICdyZXBvcnQnO1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuXG4gICAgICB0aGlzLmF1ZGlvLnBsYXlWaWN0b3J5KCk7XG4gICAgICB0aGlzLnJhZGFyLmVtaXRCdXJzdCg2LCAzLCAzNik7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKFsyMCwgNDAsIDI1XSk7XG5cbiAgICAgIHRoaXMucGVyc2lzdENhc2VDb21wbGV0aW9uKCk7XG4gICAgICB0aGlzLnN5bmNVSSgpO1xuICAgICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHtcbiAgICAgICAgcmVuZGVyTWluaVJhZGFyKHRoaXMucmVwb3J0TWluaUNhbnZhcywgdGhpcy5jdXJyZW50Q2FzZSk7XG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jdXJyZW50VGhlbWVXcm9uZ0lkcy5hZGQoY2FuZGlkYXRlLmlkKTtcbiAgICAgIHRoaXMuZmVlZGJhY2tLaW5kID0gJ3dyb25nJztcbiAgICAgIHRoaXMuZmVlZGJhY2tUYWcgPSBgJHtjYW5kaWRhdGUuc2NvcGVMYWJlbH0gXHUyMDE0IEluY29tcGxldGUgVGhlbWVgO1xuICAgICAgdGhpcy5mZWVkYmFja1RleHQgPSBjYW5kaWRhdGUuZmVlZGJhY2s7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlXcm9uZygpO1xuICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RDYXNlQ29tcGxldGlvbigpOiB2b2lkIHtcbiAgICBjb25zdCBhY2MgPSB0aGlzLmdldEFjY3VyYWN5KCk7XG4gICAgY29uc3QgcmFuayA9IHRoaXMuZ2V0RWRpdG9yUmFuaygpO1xuICAgIGNvbnN0IHByZXYgPSB0aGlzLnNhdmVkUHJvZ3Jlc3MuY29tcGxldGVkQ2FzZXNbdGhpcy5jdXJyZW50Q2FzZS5pZF07XG4gICAgaWYgKCFwcmV2IHx8IHRoaXMuc2NvcmUgPiBwcmV2LmJlc3RTY29yZSkge1xuICAgICAgdGhpcy5zYXZlZFByb2dyZXNzLmNvbXBsZXRlZENhc2VzW3RoaXMuY3VycmVudENhc2UuaWRdID0ge1xuICAgICAgICBiZXN0U2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICAgIGJlc3RBY2N1cmFjeTogYWNjLFxuICAgICAgICByYW5rXG4gICAgICB9O1xuICAgICAgdm9pZCBzYXZlU3RhdGUoU1RPUkFHRV9LRVksIHRoaXMuc2F2ZWRQcm9ncmVzcyk7XG4gICAgICB0aGlzLnJlbmRlclRpdGxlQ2FzZXMoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJlZ2luQ2FyZERyYWcoZTogUG9pbnRlckV2ZW50LCBleGNlcnB0OiBRdW90ZUV4Y2VycHQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3Bpbm5pbmcnIHx8IHRoaXMuY2hhcHRlclNvbHZlZFdhaXRpbmcpIHJldHVybjtcbiAgICBpZiAodGhpcy5jdXJyZW50Q2hhcHRlcldyb25nSWRzLmhhcyhleGNlcnB0LmlkKSkgcmV0dXJuO1xuXG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYWN0aXZlUG9pbnRlcklkID0gZS5wb2ludGVySWQ7XG4gICAgdGhpcy5kcmFnU3RhcnRYID0gZS5jbGllbnRYO1xuICAgIHRoaXMuZHJhZ1N0YXJ0WSA9IGUuY2xpZW50WTtcbiAgICB0aGlzLmRyYWdNb3ZlZCA9IGZhbHNlO1xuICAgIHRoaXMuZHJhZy5leGNlcnB0SWQgPSBleGNlcnB0LmlkO1xuICAgIHRoaXMuZHJhZy5wb2ludGVyWCA9IGUuY2xpZW50WDtcbiAgICB0aGlzLmRyYWcucG9pbnRlclkgPSBlLmNsaWVudFk7XG4gICAgdGhpcy5kcmFnLmFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuZHJhZy5vdmVyVGFyZ2V0ID0gZmFsc2U7XG4gIH1cblxuICBwcml2YXRlIG9uR2xvYmFsUG9pbnRlck1vdmUoZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYWN0aXZlUG9pbnRlcklkICE9PSBlLnBvaW50ZXJJZCB8fCAhdGhpcy5kcmFnLmV4Y2VycHRJZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZS5jbGllbnRYIC0gdGhpcy5kcmFnU3RhcnRYLCBlLmNsaWVudFkgLSB0aGlzLmRyYWdTdGFydFkpO1xuICAgIGlmICghdGhpcy5kcmFnTW92ZWQgJiYgZGlzdCA+IDEwKSB7XG4gICAgICB0aGlzLmRyYWdNb3ZlZCA9IHRydWU7XG4gICAgICB0aGlzLmRyYWcuYWN0aXZlID0gdHJ1ZTtcbiAgICAgIHRoaXMuY3JlYXRlRHJhZ0dob3N0KHRoaXMuZHJhZy5leGNlcnB0SWQsIGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5kcmFnLmFjdGl2ZSkge1xuICAgICAgdGhpcy5kcmFnLnBvaW50ZXJYID0gZS5jbGllbnRYO1xuICAgICAgdGhpcy5kcmFnLnBvaW50ZXJZID0gZS5jbGllbnRZO1xuICAgICAgdGhpcy5kcmFnLm92ZXJUYXJnZXQgPSB0aGlzLnJhZGFyLmlzT3ZlclJhZGFyQXJlYShlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICBpZiAodGhpcy5kcmFnR2hvc3RFbCkge1xuICAgICAgICB0aGlzLmRyYWdHaG9zdEVsLnN0eWxlLnRyYW5zZm9ybSA9IGB0cmFuc2xhdGUzZCgke2UuY2xpZW50WCAtIDExMH1weCwgJHtlLmNsaWVudFkgLSAyNn1weCwgMClgO1xuICAgICAgICB0aGlzLmRyYWdHaG9zdEVsLmNsYXNzTGlzdC50b2dnbGUoJ292ZXItdGFyZ2V0JywgdGhpcy5kcmFnLm92ZXJUYXJnZXQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb25HbG9iYWxQb2ludGVyVXAoZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYWN0aXZlUG9pbnRlcklkICE9PSBlLnBvaW50ZXJJZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgZXhjZXJwdElkID0gdGhpcy5kcmFnLmV4Y2VycHRJZDtcbiAgICBjb25zdCB3YXNEcmFnZ2luZyA9IHRoaXMuZHJhZy5hY3RpdmU7XG4gICAgY29uc3QgZHJvcHBlZE9uUmFkYXIgPSB0aGlzLmRyYWcub3ZlclRhcmdldDtcblxuICAgIHRoaXMuYWN0aXZlUG9pbnRlcklkID0gbnVsbDtcbiAgICB0aGlzLmRyYWcuYWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5kcmFnLmV4Y2VycHRJZCA9IG51bGw7XG4gICAgdGhpcy5kcmFnLm92ZXJUYXJnZXQgPSBmYWxzZTtcbiAgICB0aGlzLnJlbW92ZURyYWdHaG9zdCgpO1xuXG4gICAgaWYgKCFleGNlcnB0SWQgfHwgdGhpcy5waGFzZSAhPT0gJ3Bpbm5pbmcnKSByZXR1cm47XG5cbiAgICBjb25zdCBjaCA9IHRoaXMuY3VycmVudENhc2UuY2hhcHRlcnNbdGhpcy5jaGFwdGVySW5kZXhdO1xuICAgIGNvbnN0IGV4Y2VycHQgPSBjaD8uZXhjZXJwdHMuZmluZCgocSkgPT4gcS5pZCA9PT0gZXhjZXJwdElkKTtcbiAgICBpZiAoIWV4Y2VycHQpIHJldHVybjtcblxuICAgIC8vIEVpdGhlciBhIGNsZWFuIHRhcC9jbGljayBPUiBhIGRyYWcgZHJvcHBlZCBvbnRvIHRoZSByYWRhciBhcmVhIHBpbnMgdGhlIGV4Y2VycHRcbiAgICBpZiAoIXdhc0RyYWdnaW5nIHx8IGRyb3BwZWRPblJhZGFyKSB7XG4gICAgICB0aGlzLmF0dGVtcHRQaW5FeGNlcnB0KGV4Y2VycHQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlRHJhZ0dob3N0KGV4Y2VycHRJZDogc3RyaW5nLCB4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucmVtb3ZlRHJhZ0dob3N0KCk7XG4gICAgY29uc3QgY2ggPSB0aGlzLmN1cnJlbnRDYXNlLmNoYXB0ZXJzW3RoaXMuY2hhcHRlckluZGV4XTtcbiAgICBjb25zdCBleGNlcnB0ID0gY2g/LmV4Y2VycHRzLmZpbmQoKHEpID0+IHEuaWQgPT09IGV4Y2VycHRJZCk7XG4gICAgaWYgKCFleGNlcnB0KSByZXR1cm47XG5cbiAgICBjb25zdCBnaG9zdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGdob3N0LmNsYXNzTmFtZSA9ICdkcmFnLWdob3N0JztcbiAgICBnaG9zdC50ZXh0Q29udGVudCA9IGV4Y2VycHQudGV4dC5sZW5ndGggPiA3NCA/IGAke2V4Y2VycHQudGV4dC5zbGljZSgwLCA3NCl9XHUyMDI2YCA6IGV4Y2VycHQudGV4dDtcbiAgICBnaG9zdC5zdHlsZS50cmFuc2Zvcm0gPSBgdHJhbnNsYXRlM2QoJHt4IC0gMTEwfXB4LCAke3kgLSAyNn1weCwgMClgO1xuICAgIGRvY3VtZW50LmJvZHkuYXBwZW5kQ2hpbGQoZ2hvc3QpO1xuICAgIHRoaXMuZHJhZ0dob3N0RWwgPSBnaG9zdDtcbiAgfVxuXG4gIHByaXZhdGUgcmVtb3ZlRHJhZ0dob3N0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmRyYWdHaG9zdEVsKSB7XG4gICAgICB0aGlzLmRyYWdHaG9zdEVsLnJlbW92ZSgpO1xuICAgICAgdGhpcy5kcmFnR2hvc3RFbCA9IG51bGw7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlQnV0dG9uKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5odWRNdXRlQnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3IE11dGVkJyA6ICdcdUQ4M0RcdUREMEEgQXVkaW8nO1xuICAgIHRoaXMuaHVkTXV0ZUJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhtdXRlZCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jVUkoKTogdm9pZCB7XG4gICAgLy8gVmlzaWJpbGl0eSBvZiBtYWpvciBzY3JlZW5zXG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgdGhpcy5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIHRoaXMuaHVkQmFyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHRoaXMuc2NyZWVuID09PSAndGl0bGUnKTtcbiAgICB0aGlzLndvcmtzcGFjZUVsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHRoaXMuc2NyZWVuID09PSAndGl0bGUnKTtcbiAgICB0aGlzLnJlcG9ydE92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgdGhpcy5waGFzZSAhPT0gJ3JlcG9ydCcpO1xuXG4gICAgLy8gSFVEIHJlYWRvdXRzXG4gICAgdGhpcy5odWRDYXNlVGl0bGUudGV4dENvbnRlbnQgPSBgJHt0aGlzLmN1cnJlbnRDYXNlLnRpdGxlfSBcdTAwQjcgJHt0aGlzLmN1cnJlbnRDYXNlLnByb3RhZ29uaXN0fWA7XG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNjb3JlKTtcbiAgICB0aGlzLmh1ZEFjY3VyYWN5LnRleHRDb250ZW50ID0gYCR7dGhpcy5nZXRBY2N1cmFjeSgpfSVgO1xuXG4gICAgY29uc3QgYWN0aXZlQ2ggPSB0aGlzLmN1cnJlbnRDYXNlLmNoYXB0ZXJzW3RoaXMuY2hhcHRlckluZGV4XTtcbiAgICBjb25zdCBjdXJyZW50U3RhZ2UgPVxuICAgICAgdGhpcy5waGFzZSA9PT0gJ3Bpbm5pbmcnID8gYWN0aXZlQ2guYWN0IDogdGhpcy5waGFzZSA9PT0gJ3N5bnRoZXNpcycgPyA0IDogNTtcblxuICAgIHRoaXMuYWN0U3RlcHMuZm9yRWFjaCgoc3RlcEVsKSA9PiB7XG4gICAgICBjb25zdCBzdGFnZU51bSA9IE51bWJlcihzdGVwRWwuZGF0YXNldC5zdGFnZSB8fCAnMScpO1xuICAgICAgc3RlcEVsLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHN0YWdlTnVtID09PSBjdXJyZW50U3RhZ2UpO1xuICAgICAgc3RlcEVsLmNsYXNzTGlzdC50b2dnbGUoJ2RvbmUnLCBzdGFnZU51bSA8IGN1cnJlbnRTdGFnZSk7XG4gICAgfSk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHJldHVybjtcblxuICAgIC8vIFJhZGFyIHRlbGVtZXRyeSBiYXJcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3Bpbm5pbmcnKSB7XG4gICAgICBjb25zdCBjb2wgPSBBQ1RfQ09MT1JTW2FjdGl2ZUNoLmFjdF07XG4gICAgICB0aGlzLnJhZGFyVGVsZW1ldHJ5RWwuaW5uZXJIVE1MID0gYFxuICAgICAgICA8c3BhbiBjbGFzcz1cInRlbGUtZG90XCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiR7Y29sLm1haW59XCI+PC9zcGFuPlxuICAgICAgICA8c3Bhbj5UQVJHRVQ6IDxzdHJvbmc+Q0guJHthY3RpdmVDaC5jaGFwdGVyTnVtYmVyfSBcdTAwQjcgJHthY3RpdmVDaC50aXRsZX08L3N0cm9uZz48L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwidGVsZS1zZXBcIj58PC9zcGFuPlxuICAgICAgICA8c3Bhbj5QSU5ORUQ6IDxzdHJvbmc+JHt0aGlzLnBpbm5lZFJlY29yZHMubGVuZ3RofS82PC9zdHJvbmc+PC9zcGFuPlxuICAgICAgYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yYWRhclRlbGVtZXRyeUVsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHNwYW4gY2xhc3M9XCJ0ZWxlLWRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDojMzhiZGY4XCI+PC9zcGFuPlxuICAgICAgICA8c3Bhbj5BUkMgQ09NUExFVEU6IDxzdHJvbmc+Ni82IFRVUk5JTkcgUE9JTlRTIFBMT1RURUQ8L3N0cm9uZz48L3NwYW4+XG4gICAgICBgO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyTm9kZUluc3BlY3RvcigpO1xuXG4gICAgLy8gUmlnaHQgRWRpdG9yaWFsIERlY2tcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3Bpbm5pbmcnKSB7XG4gICAgICB0aGlzLnJlbmRlclBpbm5pbmdEZWNrKCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnc3ludGhlc2lzJykge1xuICAgICAgdGhpcy5yZW5kZXJTeW50aGVzaXNEZWNrKCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAncmVwb3J0Jykge1xuICAgICAgdGhpcy5yZW5kZXJSZXBvcnRDYXJkKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJOb2RlSW5zcGVjdG9yKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmluc3BlY3RlZENoYXB0ZXIgPT09IG51bGwpIHtcbiAgICAgIHRoaXMubm9kZUluc3BlY3RvckVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCByZWMgPSB0aGlzLnBpbm5lZFJlY29yZHMuZmluZCgocikgPT4gci5jaGFwdGVyTnVtYmVyID09PSB0aGlzLmluc3BlY3RlZENoYXB0ZXIpO1xuICAgIGlmICghcmVjKSB7XG4gICAgICB0aGlzLm5vZGVJbnNwZWN0b3JFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgY2ggPSB0aGlzLmN1cnJlbnRDYXNlLmNoYXB0ZXJzW3JlYy5jaGFwdGVyTnVtYmVyIC0gMV07XG4gICAgdGhpcy5ub2RlSW5zcGVjdG9yRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5ub2RlSW5zcGVjdG9yRWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImluc3AtaGVhZFwiPkNILiR7Y2guY2hhcHRlck51bWJlcn0gXHUwMEI3ICR7Y2gudGl0bGV9ICgke2NoLnNoaWZ0TGFiZWx9KTwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImluc3AtcXVvdGVcIj4ke3JlYy5xdW90ZS50ZXh0fTwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclBpbm5pbmdEZWNrKCk6IHZvaWQge1xuICAgIGNvbnN0IGNoID0gdGhpcy5jdXJyZW50Q2FzZS5jaGFwdGVyc1t0aGlzLmNoYXB0ZXJJbmRleF07XG4gICAgY29uc3QgY29sID0gQUNUX0NPTE9SU1tjaC5hY3RdO1xuXG4gICAgdGhpcy5kZWNrSGVhZGVyQWN0LnRleHRDb250ZW50ID0gYEFDVCAke2NoLmFjdCA9PT0gMSA/ICdJJyA6IGNoLmFjdCA9PT0gMiA/ICdJSScgOiAnSUlJJ30gXHUwMEI3ICR7Y2guYWN0VGl0bGUudG9VcHBlckNhc2UoKX1gO1xuICAgIHRoaXMuZGVja0hlYWRlckFjdC5zdHlsZS5jb2xvciA9IGNvbC5tYWluO1xuICAgIHRoaXMuZGVja0hlYWRlckFjdC5zdHlsZS5ib3JkZXJDb2xvciA9IGNvbC5tYWluO1xuXG4gICAgdGhpcy5kZWNrSGVhZGVyQ2hhcHRlci50ZXh0Q29udGVudCA9IGBDaGFwdGVyICR7Y2guY2hhcHRlck51bWJlcn06ICR7Y2gudGl0bGV9YDtcbiAgICB0aGlzLmRlY2tDb250ZXh0LnRleHRDb250ZW50ID0gY2guY29udGV4dDtcbiAgICB0aGlzLmRlY2tIaW50LnRleHRDb250ZW50ID0gdGhpcy5pc0NvYXJzZVBvaW50ZXJcbiAgICAgID8gJ1RhcCBvciBkcmFnIHRoZSB0dXJuaW5nLXBvaW50IHF1b3RlIHRvIHBpbiBpdCBvbiB0aGUgcmFkYXIuJ1xuICAgICAgOiAnQ2xpY2sgb3IgZHJhZyB0aGUgdHVybmluZy1wb2ludCBxdW90ZSBvbnRvIHRoZSByYWRhciBub2RlIChrZXlzIDFcdTIwMTMzKS4nO1xuXG4gICAgdGhpcy5jYXJkc0NvbnRhaW5lci5pbm5lckhUTUwgPSAnJztcbiAgICBjaC5leGNlcnB0cy5mb3JFYWNoKChleCwgaSkgPT4ge1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgY2FyZC50eXBlID0gJ2J1dHRvbic7XG4gICAgICBjb25zdCBpc1dyb25nID0gdGhpcy5jdXJyZW50Q2hhcHRlcldyb25nSWRzLmhhcyhleC5pZCk7XG4gICAgICBjb25zdCBpc1NvbHZlZENvcnJlY3QgPSB0aGlzLmNoYXB0ZXJTb2x2ZWRXYWl0aW5nICYmIGV4LmlzVHVybmluZ1BvaW50O1xuXG4gICAgICBjYXJkLmNsYXNzTmFtZSA9ICdleGNlcnB0LWNhcmQnO1xuICAgICAgaWYgKGlzV3JvbmcpIGNhcmQuY2xhc3NMaXN0LmFkZCgnaXMtd3JvbmcnKTtcbiAgICAgIGlmIChpc1NvbHZlZENvcnJlY3QpIGNhcmQuY2xhc3NMaXN0LmFkZCgnaXMtY29ycmVjdCcpO1xuICAgICAgaWYgKHRoaXMuY2hhcHRlclNvbHZlZFdhaXRpbmcgJiYgIWV4LmlzVHVybmluZ1BvaW50KSBjYXJkLmNsYXNzTGlzdC5hZGQoJ2lzLWRpbW1lZCcpO1xuXG4gICAgICBjYXJkLmRpc2FibGVkID0gaXNXcm9uZyB8fCB0aGlzLmNoYXB0ZXJTb2x2ZWRXYWl0aW5nO1xuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxzcGFuIGNsYXNzPVwiY2FyZC1udW1cIj4ke2kgKyAxfTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJjYXJkLXRleHRcIj4ke2V4LnRleHR9PC9zcGFuPlxuICAgICAgICAke2lzU29sdmVkQ29ycmVjdCA/ICc8c3BhbiBjbGFzcz1cImNhcmQtc3RhdHVzIG9rXCI+UElOTkVEPC9zcGFuPicgOiAnJ31cbiAgICAgICAgJHtpc1dyb25nID8gJzxzcGFuIGNsYXNzPVwiY2FyZC1zdGF0dXMgYmFkXCI+UExPVCBERVRBSUw8L3NwYW4+JyA6ICcnfVxuICAgICAgYDtcblxuICAgICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICAgIGlmIChlLmJ1dHRvbiAhPT0gMCAmJiBlLnBvaW50ZXJUeXBlID09PSAnbW91c2UnKSByZXR1cm47XG4gICAgICAgIHRoaXMuYmVnaW5DYXJkRHJhZyhlLCBleCk7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5jYXJkc0NvbnRhaW5lci5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9KTtcblxuICAgIHRoaXMucmVuZGVyRmVlZGJhY2tCb3goXG4gICAgICB0aGlzLmNoYXB0ZXJTb2x2ZWRXYWl0aW5nLFxuICAgICAgdGhpcy5jaGFwdGVySW5kZXggPCB0aGlzLmN1cnJlbnRDYXNlLmNoYXB0ZXJzLmxlbmd0aCAtIDFcbiAgICAgICAgPyBgTmV4dDogQ2hhcHRlciAke3RoaXMuY2hhcHRlckluZGV4ICsgMn0gXHUyMTkyYFxuICAgICAgICA6ICdTeW50aGVzaXplIFRoZW1lIFx1MjE5MidcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTeW50aGVzaXNEZWNrKCk6IHZvaWQge1xuICAgIHRoaXMuZGVja0hlYWRlckFjdC50ZXh0Q29udGVudCA9ICdUSEVNRSBTWU5USEVTSVMgXHUwMEI3IEZVTEwgMy1BQ1QgQVJDJztcbiAgICB0aGlzLmRlY2tIZWFkZXJBY3Quc3R5bGUuY29sb3IgPSAnIzM4YmRmOCc7XG4gICAgdGhpcy5kZWNrSGVhZGVyQWN0LnN0eWxlLmJvcmRlckNvbG9yID0gJyMzOGJkZjgnO1xuXG4gICAgdGhpcy5kZWNrSGVhZGVyQ2hhcHRlci50ZXh0Q29udGVudCA9ICdTZWxlY3QgdGhlIE51YW5jZWQgVGhlbWUgU3RhdGVtZW50JztcbiAgICB0aGlzLmRlY2tDb250ZXh0LnRleHRDb250ZW50ID0gYEFjY291bnQgZm9yICR7dGhpcy5jdXJyZW50Q2FzZS5wcm90YWdvbmlzdH1cdTIwMTlzIGNvbXBsZXRlIGpvdXJuZXkgZnJvbSBBY3QgSSAoJHt0aGlzLmN1cnJlbnRDYXNlLmluaXRpYWxCZWxpZWZ9KSB0aHJvdWdoIEFjdCBJSVx1MjAxOXMgZnJhY3R1cmUgdG8gQWN0IElJSVx1MjAxOXMgdHJhbnNmb3JtYXRpb24uYDtcbiAgICB0aGlzLmRlY2tIaW50LnRleHRDb250ZW50ID0gdGhpcy5pc0NvYXJzZVBvaW50ZXJcbiAgICAgID8gJ1RhcCB0aGUgc3RhdGVtZW50IHRoYXQgY2FwdHVyZXMgYWxsIHRocmVlIGFjdHMuJ1xuICAgICAgOiAnQ2xpY2sgdGhlIHN0YXRlbWVudCB0aGF0IGNhcHR1cmVzIHRoZSBmdWxsIHRocmVlLWFjdCBhcmMgKGtleXMgMVx1MjAxMzQpLic7XG5cbiAgICB0aGlzLmNhcmRzQ29udGFpbmVyLmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMuY3VycmVudENhc2UudGhlbWVDYW5kaWRhdGVzLmZvckVhY2goKGNhbmQsIGkpID0+IHtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGNhcmQudHlwZSA9ICdidXR0b24nO1xuICAgICAgY29uc3QgaXNXcm9uZyA9IHRoaXMuY3VycmVudFRoZW1lV3JvbmdJZHMuaGFzKGNhbmQuaWQpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSBgZXhjZXJwdC1jYXJkIHRoZW1lLWNhcmQke2lzV3JvbmcgPyAnIGlzLXdyb25nJyA6ICcnfWA7XG4gICAgICBjYXJkLmRpc2FibGVkID0gaXNXcm9uZztcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8c3BhbiBjbGFzcz1cImNhcmQtbnVtXCI+JHtpICsgMX08L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwiY2FyZC10ZXh0XCI+JHtjYW5kLnN0YXRlbWVudH08L3NwYW4+XG4gICAgICAgICR7aXNXcm9uZyA/IGA8c3BhbiBjbGFzcz1cImNhcmQtc3RhdHVzIGJhZFwiPiR7Y2FuZC5zY29wZUxhYmVsLnRvVXBwZXJDYXNlKCl9PC9zcGFuPmAgOiAnJ31cbiAgICAgIGA7XG4gICAgICBjYXJkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXR0ZW1wdFNlbGVjdFRoZW1lKGNhbmQpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLmNhcmRzQ29udGFpbmVyLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZW5kZXJGZWVkYmFja0JveChmYWxzZSwgJycpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGZWVkYmFja0JveChzaG93TmV4dEJ0bjogYm9vbGVhbiwgbmV4dExhYmVsOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmZlZWRiYWNrQm94LmNsYXNzTmFtZSA9IGBmZWVkYmFjay1ib3gga2luZC0ke3RoaXMuZmVlZGJhY2tLaW5kfWA7XG4gICAgdGhpcy5mZWVkYmFja1RhZ0VsLnRleHRDb250ZW50ID0gdGhpcy5mZWVkYmFja1RhZztcbiAgICB0aGlzLmZlZWRiYWNrQm9keUVsLnRleHRDb250ZW50ID0gdGhpcy5mZWVkYmFja1RleHQ7XG5cbiAgICB0aGlzLm5leHRBY3Rpb25CdG4uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXNob3dOZXh0QnRuKTtcbiAgICBpZiAoc2hvd05leHRCdG4pIHtcbiAgICAgIHRoaXMubmV4dEFjdGlvbkJ0bi50ZXh0Q29udGVudCA9IG5leHRMYWJlbDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclJlcG9ydENhcmQoKTogdm9pZCB7XG4gICAgdGhpcy5yZXBvcnRSYW5rRWwudGV4dENvbnRlbnQgPSB0aGlzLmdldEVkaXRvclJhbmsoKTtcbiAgICB0aGlzLnJlcG9ydFNjb3JlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG4gICAgdGhpcy5yZXBvcnRBY2N1cmFjeUVsLnRleHRDb250ZW50ID0gYCR7dGhpcy5nZXRBY2N1cmFjeSgpfSVgO1xuICAgIHRoaXMucmVwb3J0Q2FzZUVsLnRleHRDb250ZW50ID0gYCR7dGhpcy5jdXJyZW50Q2FzZS50aXRsZX0gXHUyMDE0ICR7dGhpcy5jdXJyZW50Q2FzZS5wcm90YWdvbmlzdH0gKCR7dGhpcy5jdXJyZW50Q2FzZS5yb2xlfSlgO1xuICAgIHRoaXMucmVwb3J0VGhlbWVFbC50ZXh0Q29udGVudCA9IGBcdTIwMUMke3RoaXMubWFzdGVyZWRTdGF0ZW1lbnR9XHUyMDFEYDtcblxuICAgIC8vIEdyb3VwIHRoZSAzIEFjdHMgKHBpY2sga2V5IHR1cm5pbmctcG9pbnQgZXZpZGVuY2UgcGVyIEFjdClcbiAgICBjb25zdCBhY3RzOiBBcnJheTx7IGFjdDogQWN0TnVtYmVyOyBsYWJlbDogc3RyaW5nIH0+ID0gW1xuICAgICAgeyBhY3Q6IDEsIGxhYmVsOiAnQWN0IEkgXHUwMEI3IEJlbGllZiBUZXN0ZWQnIH0sXG4gICAgICB7IGFjdDogMiwgbGFiZWw6ICdBY3QgSUkgXHUwMEI3IEJlbGllZiBGcmFjdHVyZWQnIH0sXG4gICAgICB7IGFjdDogMywgbGFiZWw6ICdBY3QgSUlJIFx1MDBCNyBCZWxpZWYgVHJhbnNmb3JtZWQnIH1cbiAgICBdO1xuXG4gICAgdGhpcy5yZXBvcnRRdW90ZXNFbC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGEgb2YgYWN0cykge1xuICAgICAgY29uc3QgYWN0UmVjcyA9IHRoaXMucGlubmVkUmVjb3Jkcy5maWx0ZXIoKHIpID0+IHIuYWN0ID09PSBhLmFjdCk7XG4gICAgICBjb25zdCBjb2wgPSBBQ1RfQ09MT1JTW2EuYWN0XS5tYWluO1xuICAgICAgLy8gU2hvdyB0aGUgY3VsbWluYXRpbmcgdHVybmluZyBwb2ludCBvZiBlYWNoIGFjdCAoQ2guIDIsIENoLiA0LCBDaC4gNikgb3IgZmlyc3QgYXZhaWxhYmxlXG4gICAgICBjb25zdCBoaWdobGlnaHQgPSBhY3RSZWNzW2FjdFJlY3MubGVuZ3RoIC0gMV07XG4gICAgICBpZiAoIWhpZ2hsaWdodCkgY29udGludWU7XG5cbiAgICAgIGNvbnN0IHJvdyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgcm93LmNsYXNzTmFtZSA9ICdyZXBvcnQtYWN0LXJvdyc7XG4gICAgICByb3cuc3R5bGUuYm9yZGVyTGVmdENvbG9yID0gY29sO1xuICAgICAgcm93LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInJlcG9ydC1hY3QtdGl0bGVcIiBzdHlsZT1cImNvbG9yOiR7Y29sfVwiPiR7YS5sYWJlbH0gXHUwMEI3IENoLiR7aGlnaGxpZ2h0LmNoYXB0ZXJOdW1iZXJ9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyZXBvcnQtYWN0LXF1b3RlXCI+JHtoaWdobGlnaHQucXVvdGUudGV4dH08L2Rpdj5cbiAgICAgIGA7XG4gICAgICB0aGlzLnJlcG9ydFF1b3Rlc0VsLmFwcGVuZENoaWxkKHJvdyk7XG4gICAgfVxuXG4gICAgY29uc3QgbmV4dElkeCA9ICh0aGlzLmNhc2VJbmRleCArIDEpICUgU1RPUllfQ0FTRVMubGVuZ3RoO1xuICAgIHRoaXMucmVwb3J0TmV4dEJ0bi50ZXh0Q29udGVudCA9IGBOZXh0IENhc2U6ICR7U1RPUllfQ0FTRVNbbmV4dElkeF0udGl0bGV9IFx1MjE5MmA7XG4gIH1cblxuICBwcml2YXRlIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBjaCA9IHRoaXMuY3VycmVudENhc2UuY2hhcHRlcnNbdGhpcy5jaGFwdGVySW5kZXhdO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBjYXNlSWQ6IHRoaXMuY3VycmVudENhc2UuaWQsXG4gICAgICBjYXNlVGl0bGU6IHRoaXMuY3VycmVudENhc2UudGl0bGUsXG4gICAgICBjaGFwdGVySW5kZXg6IHRoaXMuY2hhcHRlckluZGV4LFxuICAgICAgcGlubmVkQ291bnQ6IHRoaXMucGlubmVkUmVjb3Jkcy5sZW5ndGgsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgYXR0ZW1wdHM6IHRoaXMuYXR0ZW1wdHMsXG4gICAgICBjb3JyZWN0UGluczogdGhpcy5jb3JyZWN0UGlucyxcbiAgICAgIGFjY3VyYWN5OiB0aGlzLmdldEFjY3VyYWN5KCksXG4gICAgICB0aGVtZU1hc3RlcmVkOiB0aGlzLnRoZW1lTWFzdGVyZWQsXG4gICAgICBtdXRlZDogdGhpcy5hdWRpby5pc011dGVkKCksXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgcmFuazogdGhpcy5nZXRFZGl0b3JSYW5rKCksXG4gICAgICAgIGFjdGl2ZUNoYXB0ZXI6IGNoLmNoYXB0ZXJOdW1iZXIsXG4gICAgICAgIGFjdGl2ZUFjdDogY2guYWN0XG4gICAgICB9XG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRnJhbWUoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMucmFkYXIuc3RlcChkdCk7XG4gICAgfVxuICAgIGNvbnN0IHRhcmdldFJlY3QgPVxuICAgICAgdGhpcy5zY3JlZW4gPT09ICd0aXRsZScgPyBudWxsIDogdGhpcy5yYWRhclN0YWdlRWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG5cbiAgICB0aGlzLnJhZGFyLnJlbmRlcih7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBzdG9yeUNhc2U6IHRoaXMuY3VycmVudENhc2UsXG4gICAgICBwaW5uZWRDb3VudDogdGhpcy5waW5uZWRSZWNvcmRzLmxlbmd0aCxcbiAgICAgIGFjdGl2ZUNoYXB0ZXJJbmRleDogdGhpcy5jaGFwdGVySW5kZXgsXG4gICAgICBpbnNwZWN0ZWRDaGFwdGVyOiB0aGlzLmluc3BlY3RlZENoYXB0ZXIsXG4gICAgICBkcmFnOiB0aGlzLmRyYWcsXG4gICAgICB0YXJnZXRSZWN0XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0TG9vcCgpOiB2b2lkIHtcbiAgICBjb25zdCB0aWNrID0gKG5vdzogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBkdCA9IHRoaXMubGFzdFRpbWVzdGFtcCA/IChub3cgLSB0aGlzLmxhc3RUaW1lc3RhbXApIC8gMTAwMCA6IDAuMDE2O1xuICAgICAgdGhpcy5sYXN0VGltZXN0YW1wID0gbm93O1xuICAgICAgdGhpcy5yZW5kZXJGcmFtZShkdCk7XG4gICAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICAgIH07XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiBzZWxmLmdldFNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAvIDAuMDE2KSk7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYucmVuZGVyRnJhbWUoMC4wMTYpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnRDYXNlKGNhc2VJZD86IHN0cmluZykge1xuICAgICAgICBzZWxmLnN0YXJ0Q2FzZShjYXNlSWQpO1xuICAgICAgfSxcbiAgICAgIHBpbkFjdGl2ZUNvcnJlY3QoKTogYm9vbGVhbiB7XG4gICAgICAgIGlmIChzZWxmLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHNlbGYucGhhc2UgIT09ICdwaW5uaW5nJykgcmV0dXJuIGZhbHNlO1xuICAgICAgICBpZiAoc2VsZi5jaGFwdGVyU29sdmVkV2FpdGluZykge1xuICAgICAgICAgIHNlbGYuYWR2YW5jZUZyb21DaGFwdGVyKCk7XG4gICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgY2ggPSBzZWxmLmN1cnJlbnRDYXNlLmNoYXB0ZXJzW3NlbGYuY2hhcHRlckluZGV4XTtcbiAgICAgICAgY29uc3QgdHAgPSBjaD8uZXhjZXJwdHMuZmluZCgocSkgPT4gcS5pc1R1cm5pbmdQb2ludCk7XG4gICAgICAgIGlmICghdHApIHJldHVybiBmYWxzZTtcbiAgICAgICAgc2VsZi5hdHRlbXB0UGluRXhjZXJwdCh0cCk7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgfSxcbiAgICAgIHNlbGVjdENvcnJlY3RUaGVtZSgpOiBib29sZWFuIHtcbiAgICAgICAgaWYgKHNlbGYuc2NyZWVuICE9PSAncGxheWluZycgfHwgc2VsZi5waGFzZSAhPT0gJ3N5bnRoZXNpcycpIHJldHVybiBmYWxzZTtcbiAgICAgICAgY29uc3QgZ29vZCA9IHNlbGYuY3VycmVudENhc2UudGhlbWVDYW5kaWRhdGVzLmZpbmQoKHQpID0+IHQuaXNDb3JyZWN0KTtcbiAgICAgICAgaWYgKCFnb29kKSByZXR1cm4gZmFsc2U7XG4gICAgICAgIHNlbGYuYXR0ZW1wdFNlbGVjdFRoZW1lKGdvb2QpO1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgIH1cbiAgICB9O1xuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgd2l0aCBmYWxsYmFjayBmb250cyBpZiBuZWVkZWRcbiAgICB9XG4gIH1cbiAgbmV3IFRoZW1lU2hpZnRHYW1lKCk7XG59XG5cbnZvaWQgYm9vdCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUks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
