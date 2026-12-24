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

  // src/systems/audio.ts
  var ForgeAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "thesis_forge_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load({
          bgm: "assets/audio/workshop_bgm.mp3",
          snap: "assets/audio/snap.wav",
          click: "assets/audio/click.wav",
          unlock: "assets/audio/unlock.wav",
          bounce: "assets/audio/bounce.wav",
          chisel: "assets/audio/chisel.wav",
          stamp: "assets/audio/stamp.wav",
          fanfare: "assets/audio/fanfare.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    play(name, opts) {
      this.manager.unlock();
      this.manager.playSfx(name, {
        volume: opts?.volume ?? 0.85,
        rate: opts?.rate ?? 1,
        jitter: opts?.jitter ?? 0.04
      });
    }
    toggleMute() {
      const next = this.manager.toggleMute();
      return next;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/systems/vfx.ts
  var ForgeVfxCanvas = class {
    canvas;
    ctx;
    bgImg;
    bgReady = false;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    particles = [];
    rings = [];
    motes = [];
    rafId = 0;
    lastTs = 0;
    paused = false;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D context for ForgeVfxCanvas");
      }
      this.ctx = ctx;
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgReady = true;
      };
      this.bgImg.src = "assets/backgrounds/workshop_bg.png";
      this.resize();
      this.seedDustMotes();
      window.addEventListener("resize", this.handleResize);
      this.startLoop();
    }
    handleResize = () => {
      this.resize();
    };
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(240, window.innerHeight);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    seedDustMotes() {
      this.motes = [];
      for (let i = 0; i < 36; i++) {
        this.motes.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          r: 1 + Math.random() * 2.2,
          vx: (Math.random() - 0.5) * 12,
          vy: -5 - Math.random() * 10,
          alpha: 0.14 + Math.random() * 0.28,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    setPaused(paused) {
      this.paused = paused;
    }
    emitSparks(x, y, color, count = 20) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 70 + Math.random() * 220;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          size: 2.2 + Math.random() * 3.5,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.4,
          color,
          gravity: 340,
          shape: i % 2 === 0 ? "spark" : "circle",
          rot: angle,
          vrot: (Math.random() - 0.5) * 8
        });
      }
      this.rings.push({
        x,
        y,
        radius: 10,
        maxRadius: 90,
        life: 0,
        maxLife: 0.42,
        color
      });
    }
    emitChiselShavings(x, y) {
      const colors = ["#f7d979", "#e5a336", "#fff2c2", "#c88d2c"];
      for (let i = 0; i < 28; i++) {
        const angle = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
        const speed = 90 + Math.random() * 240;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 80,
          y: y + (Math.random() - 0.5) * 16,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 3 + Math.random() * 4.5,
          life: 0,
          maxLife: 0.5 + Math.random() * 0.45,
          color: colors[i % colors.length],
          gravity: 460,
          shape: "shard",
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 14
        });
      }
      this.rings.push({
        x,
        y,
        radius: 14,
        maxRadius: 130,
        life: 0,
        maxLife: 0.5,
        color: "#f4c762"
      });
    }
    emitSealBurst(x, y) {
      const colors = ["#e5484d", "#f4c762", "#fff3cf", "#3ec48f"];
      for (let i = 0; i < 42; i++) {
        const angle = i / 42 * Math.PI * 2 + Math.random() * 0.12;
        const speed = 110 + Math.random() * 260;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 3 + Math.random() * 4.5,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.45,
          color: colors[i % colors.length],
          gravity: 190,
          shape: i % 3 === 0 ? "shard" : "spark",
          rot: angle,
          vrot: (Math.random() - 0.5) * 10
        });
      }
      this.rings.push({
        x,
        y,
        radius: 16,
        maxRadius: 210,
        life: 0,
        maxLife: 0.65,
        color: "#f4c762"
      });
    }
    step(dt) {
      if (this.paused) return;
      const clampedDt = Math.min(0.05, Math.max(0, dt));
      this.time += clampedDt;
      for (const m of this.motes) {
        m.x += m.vx * clampedDt + Math.sin(this.time * 0.9 + m.phase) * 4 * clampedDt;
        m.y += m.vy * clampedDt;
        if (m.y < -10) {
          m.y = this.height + 10;
          m.x = Math.random() * this.width;
        }
        if (m.x < -10) m.x = this.width + 10;
        if (m.x > this.width + 10) m.x = -10;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += clampedDt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * clampedDt;
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.rot += p.vrot * clampedDt;
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life += clampedDt;
        if (r.life >= r.maxLife) {
          this.rings.splice(i, 1);
          continue;
        }
        const t = r.life / r.maxLife;
        r.radius = 12 + (r.maxRadius - 12) * (1 - (1 - t) * (1 - t));
      }
      this.render();
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.clearRect(0, 0, w, h);
      if (this.bgReady) {
        const imgAspect = this.bgImg.naturalWidth / Math.max(1, this.bgImg.naturalHeight);
        const viewAspect = w / Math.max(1, h);
        let drawW = w;
        let drawH = h;
        let dx = 0;
        let dy = 0;
        if (viewAspect > imgAspect) {
          drawW = w;
          drawH = w / imgAspect;
          dy = (h - drawH) * 0.5;
        } else {
          drawH = h;
          drawW = h * imgAspect;
          dx = (w - drawW) * 0.5;
        }
        ctx.drawImage(this.bgImg, dx, dy, drawW, drawH);
      } else {
        ctx.fillStyle = "#132036";
        ctx.fillRect(0, 0, w, h);
      }
      const pulse = 0.05 * Math.sin(this.time * 1.4);
      const lampGrad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.14,
        20,
        w * 0.5,
        h * 0.48,
        Math.max(w, h) * 0.78
      );
      lampGrad.addColorStop(0, `rgba(244, 199, 98, ${0.14 + pulse})`);
      lampGrad.addColorStop(0.55, "rgba(15, 25, 44, 0.24)");
      lampGrad.addColorStop(1, "rgba(7, 11, 20, 0.62)");
      ctx.fillStyle = lampGrad;
      ctx.fillRect(0, 0, w, h);
      for (const m of this.motes) {
        const twinkle = 0.6 + 0.4 * Math.sin(this.time * 2.1 + m.phase);
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(250, 224, 160, ${m.alpha * twinkle})`;
        ctx.fill();
      }
      for (const r of this.rings) {
        const alpha = Math.max(0, 1 - r.life / r.maxLife);
        ctx.save();
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = alpha * 0.75;
        ctx.lineWidth = 3 * alpha + 1;
        ctx.stroke();
        ctx.restore();
      }
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        if (p.shape === "spark") {
          ctx.fillRect(-p.size * 1.4, -p.size * 0.35, p.size * 2.8, p.size * 0.7);
        } else if (p.shape === "shard") {
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.85, p.size * 0.7);
          ctx.lineTo(-p.size * 0.85, p.size * 0.5);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    startLoop() {
      const tick = (ts) => {
        const dt = this.lastTs ? (ts - this.lastTs) / 1e3 : 1 / 60;
        this.lastTs = ts;
        this.step(dt);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    destroy() {
      cancelAnimationFrame(this.rafId);
      window.removeEventListener("resize", this.handleResize);
    }
  };

  // ../home/sandbox/node_modules/gsap/gsap-core.js
  function _assertThisInitialized(self) {
    if (self === void 0) {
      throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
    }
    return self;
  }
  function _inheritsLoose(subClass, superClass) {
    subClass.prototype = Object.create(superClass.prototype);
    subClass.prototype.constructor = subClass;
    subClass.__proto__ = superClass;
  }
  var _config = {
    autoSleep: 120,
    force3D: "auto",
    nullTargetWarn: 1,
    units: {
      lineHeight: ""
    }
  };
  var _defaults = {
    duration: 0.5,
    overwrite: false,
    delay: 0
  };
  var _suppressOverwrites;
  var _reverting;
  var _context;
  var _bigNum = 1e8;
  var _tinyNum = 1 / _bigNum;
  var _2PI = Math.PI * 2;
  var _HALF_PI = _2PI / 4;
  var _gsID = 0;
  var _sqrt = Math.sqrt;
  var _cos = Math.cos;
  var _sin = Math.sin;
  var _isString = function _isString2(value) {
    return typeof value === "string";
  };
  var _isFunction = function _isFunction2(value) {
    return typeof value === "function";
  };
  var _isNumber = function _isNumber2(value) {
    return typeof value === "number";
  };
  var _isUndefined = function _isUndefined2(value) {
    return typeof value === "undefined";
  };
  var _isObject = function _isObject2(value) {
    return typeof value === "object";
  };
  var _isNotFalse = function _isNotFalse2(value) {
    return value !== false;
  };
  var _windowExists = function _windowExists2() {
    return typeof window !== "undefined";
  };
  var _isFuncOrString = function _isFuncOrString2(value) {
    return _isFunction(value) || _isString(value);
  };
  var _isTypedArray = typeof ArrayBuffer === "function" && ArrayBuffer.isView || function() {
  };
  var _isArray = Array.isArray;
  var _randomExp = /random\([^)]+\)/g;
  var _commaDelimExp = /,\s*/g;
  var _strictNumExp = /(?:-?\.?\d|\.)+/gi;
  var _numExp = /[-+=.]*\d+[.e\-+]*\d*[e\-+]*\d*/g;
  var _numWithUnitExp = /[-+=.]*\d+[.e-]*\d*[a-z%]*/g;
  var _complexStringNumExp = /[-+=.]*\d+\.?\d*(?:e-|e\+)?\d*/gi;
  var _relExp = /[+-]=-?[.\d]+/;
  var _delimitedValueExp = /[^,'"\[\]\s]+/gi;
  var _unitExp = /^[+\-=e\s\d]*\d+[.\d]*([a-z]*|%)\s*$/i;
  var _globalTimeline;
  var _win;
  var _coreInitted;
  var _doc;
  var _globals = {};
  var _installScope = {};
  var _coreReady;
  var _install = function _install2(scope) {
    return (_installScope = _merge(scope, _globals)) && gsap;
  };
  var _missingPlugin = function _missingPlugin2(property, value) {
    return console.warn("Invalid property", property, "set to", value, "Missing plugin? gsap.registerPlugin()");
  };
  var _warn = function _warn2(message, suppress) {
    return !suppress && console.warn(message);
  };
  var _addGlobal = function _addGlobal2(name, obj) {
    return name && (_globals[name] = obj) && _installScope && (_installScope[name] = obj) || _globals;
  };
  var _emptyFunc = function _emptyFunc2() {
    return 0;
  };
  var _startAtRevertConfig = {
    suppressEvents: true,
    isStart: true,
    kill: false
  };
  var _revertConfigNoKill = {
    suppressEvents: true,
    kill: false
  };
  var _revertConfig = {
    suppressEvents: true
  };
  var _reservedProps = {};
  var _lazyTweens = [];
  var _lazyLookup = {};
  var _lastRenderedFrame;
  var _plugins = {};
  var _effects = {};
  var _nextGCFrame = 30;
  var _harnessPlugins = [];
  var _callbackNames = "";
  var _harness = function _harness2(targets) {
    var target = targets[0], harnessPlugin, i;
    _isObject(target) || _isFunction(target) || (targets = [targets]);
    if (!(harnessPlugin = (target._gsap || {}).harness)) {
      i = _harnessPlugins.length;
      while (i-- && !_harnessPlugins[i].targetTest(target)) {
      }
      harnessPlugin = _harnessPlugins[i];
    }
    i = targets.length;
    while (i--) {
      targets[i] && (targets[i]._gsap || (targets[i]._gsap = new GSCache(targets[i], harnessPlugin))) || targets.splice(i, 1);
    }
    return targets;
  };
  var _getCache = function _getCache2(target) {
    return target._gsap || _harness(toArray(target))[0]._gsap;
  };
  var _getProperty = function _getProperty2(target, property, v) {
    return (v = target[property]) && _isFunction(v) ? target[property]() : _isUndefined(v) && target.getAttribute && target.getAttribute(property) || v;
  };
  var _forEachName = function _forEachName2(names, func) {
    return (names = names.split(",")).forEach(func) || names;
  };
  var _round = function _round2(value) {
    return Math.round(value * 1e5) / 1e5 || 0;
  };
  var _roundPrecise = function _roundPrecise2(value) {
    return Math.round(value * 1e7) / 1e7 || 0;
  };
  var _parseRelative = function _parseRelative2(start, value) {
    var operator = value.charAt(0), end = parseFloat(value.substr(2));
    start = parseFloat(start);
    return operator === "+" ? start + end : operator === "-" ? start - end : operator === "*" ? start * end : start / end;
  };
  var _arrayContainsAny = function _arrayContainsAny2(toSearch, toFind) {
    var l = toFind.length, i = 0;
    for (; toSearch.indexOf(toFind[i]) < 0 && ++i < l; ) {
    }
    return i < l;
  };
  var _lazyRender = function _lazyRender2() {
    var l = _lazyTweens.length, a = _lazyTweens.slice(0), i, tween;
    _lazyLookup = {};
    _lazyTweens.length = 0;
    for (i = 0; i < l; i++) {
      tween = a[i];
      tween && tween._lazy && (tween.render(tween._lazy[0], tween._lazy[1], true)._lazy = 0);
    }
  };
  var _isRevertWorthy = function _isRevertWorthy2(animation) {
    return !!(animation._initted || animation._startAt || animation.add);
  };
  var _lazySafeRender = function _lazySafeRender2(animation, time, suppressEvents, force) {
    _lazyTweens.length && !_reverting && _lazyRender();
    animation.render(time, suppressEvents, force || !!(_reverting && time < 0 && _isRevertWorthy(animation)));
    _lazyTweens.length && !_reverting && _lazyRender();
  };
  var _numericIfPossible = function _numericIfPossible2(value) {
    var n = parseFloat(value);
    return (n || n === 0) && (value + "").match(_delimitedValueExp).length < 2 ? n : _isString(value) ? value.trim() : value;
  };
  var _passThrough = function _passThrough2(p) {
    return p;
  };
  var _setDefaults = function _setDefaults2(obj, defaults2) {
    for (var p in defaults2) {
      p in obj || (obj[p] = defaults2[p]);
    }
    return obj;
  };
  var _setKeyframeDefaults = function _setKeyframeDefaults2(excludeDuration) {
    return function(obj, defaults2) {
      for (var p in defaults2) {
        p in obj || p === "duration" && excludeDuration || p === "ease" || (obj[p] = defaults2[p]);
      }
    };
  };
  var _merge = function _merge2(base, toMerge) {
    for (var p in toMerge) {
      base[p] = toMerge[p];
    }
    return base;
  };
  var _mergeDeep = function _mergeDeep2(base, toMerge) {
    for (var p in toMerge) {
      p !== "__proto__" && p !== "constructor" && p !== "prototype" && (base[p] = _isObject(toMerge[p]) ? _mergeDeep2(base[p] || (base[p] = {}), toMerge[p]) : toMerge[p]);
    }
    return base;
  };
  var _copyExcluding = function _copyExcluding2(obj, excluding) {
    var copy = {}, p;
    for (p in obj) {
      p in excluding || (copy[p] = obj[p]);
    }
    return copy;
  };
  var _inheritDefaults = function _inheritDefaults2(vars) {
    var parent = vars.parent || _globalTimeline, func = vars.keyframes ? _setKeyframeDefaults(_isArray(vars.keyframes)) : _setDefaults;
    if (_isNotFalse(vars.inherit)) {
      while (parent) {
        func(vars, parent.vars.defaults);
        parent = parent.parent || parent._dp;
      }
    }
    return vars;
  };
  var _arraysMatch = function _arraysMatch2(a1, a2) {
    var i = a1.length, match = i === a2.length;
    while (match && i-- && a1[i] === a2[i]) {
    }
    return i < 0;
  };
  var _addLinkedListItem = function _addLinkedListItem2(parent, child, firstProp, lastProp, sortBy) {
    if (firstProp === void 0) {
      firstProp = "_first";
    }
    if (lastProp === void 0) {
      lastProp = "_last";
    }
    var prev = parent[lastProp], t;
    if (sortBy) {
      t = child[sortBy];
      while (prev && prev[sortBy] > t) {
        prev = prev._prev;
      }
    }
    if (prev) {
      child._next = prev._next;
      prev._next = child;
    } else {
      child._next = parent[firstProp];
      parent[firstProp] = child;
    }
    if (child._next) {
      child._next._prev = child;
    } else {
      parent[lastProp] = child;
    }
    child._prev = prev;
    child.parent = child._dp = parent;
    return child;
  };
  var _removeLinkedListItem = function _removeLinkedListItem2(parent, child, firstProp, lastProp) {
    if (firstProp === void 0) {
      firstProp = "_first";
    }
    if (lastProp === void 0) {
      lastProp = "_last";
    }
    var prev = child._prev, next = child._next;
    if (prev) {
      prev._next = next;
    } else if (parent[firstProp] === child) {
      parent[firstProp] = next;
    }
    if (next) {
      next._prev = prev;
    } else if (parent[lastProp] === child) {
      parent[lastProp] = prev;
    }
    child._next = child._prev = child.parent = null;
  };
  var _removeFromParent = function _removeFromParent2(child, onlyIfParentHasAutoRemove) {
    child.parent && (!onlyIfParentHasAutoRemove || child.parent.autoRemoveChildren) && child.parent.remove && child.parent.remove(child);
    child._act = 0;
  };
  var _uncache = function _uncache2(animation, child) {
    if (animation && (!child || child._end > animation._dur || child._start < 0)) {
      var a = animation;
      while (a) {
        a._dirty = 1;
        a = a.parent;
      }
    }
    return animation;
  };
  var _recacheAncestors = function _recacheAncestors2(animation) {
    var parent = animation.parent;
    while (parent && parent.parent) {
      parent._dirty = 1;
      parent.totalDuration();
      parent = parent.parent;
    }
    return animation;
  };
  var _rewindStartAt = function _rewindStartAt2(tween, totalTime, suppressEvents, force) {
    return tween._startAt && (_reverting ? tween._startAt.revert(_revertConfigNoKill) : tween.vars.immediateRender && !tween.vars.autoRevert || tween._startAt.render(totalTime, true, force));
  };
  var _hasNoPausedAncestors = function _hasNoPausedAncestors2(animation) {
    return !animation || animation._ts && _hasNoPausedAncestors2(animation.parent);
  };
  var _elapsedCycleDuration = function _elapsedCycleDuration2(animation) {
    return animation._repeat ? _animationCycle(animation._tTime, animation = animation.duration() + animation._rDelay) * animation : 0;
  };
  var _animationCycle = function _animationCycle2(tTime, cycleDuration) {
    var whole = Math.floor(tTime = _roundPrecise(tTime / cycleDuration));
    return tTime && whole === tTime ? whole - 1 : whole;
  };
  var _parentToChildTotalTime = function _parentToChildTotalTime2(parentTime, child) {
    return (parentTime - child._start) * child._ts + (child._ts >= 0 ? 0 : child._dirty ? child.totalDuration() : child._tDur);
  };
  var _setEnd = function _setEnd2(animation) {
    return animation._end = _roundPrecise(animation._start + (animation._tDur / Math.abs(animation._ts || animation._rts || _tinyNum) || 0));
  };
  var _alignPlayhead = function _alignPlayhead2(animation, totalTime) {
    var parent = animation._dp;
    if (parent && parent.smoothChildTiming && animation._ts) {
      animation._start = _roundPrecise(parent._time - (animation._ts > 0 ? totalTime / animation._ts : ((animation._dirty ? animation.totalDuration() : animation._tDur) - totalTime) / -animation._ts));
      _setEnd(animation);
      parent._dirty || _uncache(parent, animation);
    }
    return animation;
  };
  var _postAddChecks = function _postAddChecks2(timeline2, child) {
    var t;
    if (child._time || !child._dur && child._initted || child._start < timeline2._time && (child._dur || !child.add)) {
      t = _parentToChildTotalTime(timeline2.rawTime(), child);
      if (!child._dur || _clamp(0, child.totalDuration(), t) - child._tTime > _tinyNum) {
        child.render(t, true);
      }
    }
    if (_uncache(timeline2, child)._dp && timeline2._initted && timeline2._time >= timeline2._dur && timeline2._ts) {
      if (timeline2._dur < timeline2.duration()) {
        t = timeline2;
        while (t._dp) {
          t.rawTime() >= 0 && t.totalTime(t._tTime);
          t = t._dp;
        }
      }
      timeline2._zTime = -_tinyNum;
    }
  };
  var _addToTimeline = function _addToTimeline2(timeline2, child, position, skipChecks) {
    child.parent && _removeFromParent(child);
    child._start = _roundPrecise((_isNumber(position) ? position : !position && _isFromOrFromStart(child) && (!timeline2._last || timeline2._last._start >= timeline2._time) ? timeline2._last ? timeline2._last._start : timeline2._time : position || timeline2 !== _globalTimeline ? _parsePosition(timeline2, position, child) : timeline2._time) + child._delay);
    child._end = _roundPrecise(child._start + (child.totalDuration() / Math.abs(child.timeScale()) || 0));
    _addLinkedListItem(timeline2, child, "_first", "_last", timeline2._sort ? "_start" : 0);
    _isFromOrFromStart(child) || (timeline2._recent = child);
    skipChecks || _postAddChecks(timeline2, child);
    timeline2._ts < 0 && _alignPlayhead(timeline2, timeline2._tTime);
    return timeline2;
  };
  var _scrollTrigger = function _scrollTrigger2(animation, trigger) {
    return (_globals.ScrollTrigger || _missingPlugin("scrollTrigger", trigger)) && _globals.ScrollTrigger.create(trigger, animation);
  };
  var _attemptInitTween = function _attemptInitTween2(tween, time, force, suppressEvents, tTime) {
    _initTween(tween, time, tTime);
    if (!tween._initted) {
      return 1;
    }
    if (!force && tween._pt && !_reverting && (tween._dur && tween.vars.lazy !== false || !tween._dur && tween.vars.lazy) && _lastRenderedFrame !== _ticker.frame) {
      _lazyTweens.push(tween);
      tween._lazy = [tTime, suppressEvents];
      return 1;
    }
  };
  var _parentPlayheadIsBeforeStart = function _parentPlayheadIsBeforeStart2(_ref) {
    var parent = _ref.parent;
    return parent && parent._ts && parent._initted && !parent._lock && (parent.rawTime() < 0 || _parentPlayheadIsBeforeStart2(parent));
  };
  var _isFromOrFromStart = function _isFromOrFromStart2(_ref2) {
    var data = _ref2.data;
    return data === "isFromStart" || data === "isStart";
  };
  var _renderZeroDurationTween = function _renderZeroDurationTween2(tween, totalTime, suppressEvents, force) {
    var prevRatio = tween.ratio, ratio = totalTime < 0 || !totalTime && (!tween._start && _parentPlayheadIsBeforeStart(tween) && !(!tween._initted && _isFromOrFromStart(tween)) || (tween._ts < 0 || tween._dp._ts < 0) && !_isFromOrFromStart(tween)) ? 0 : 1, repeatDelay = tween._rDelay, tTime = 0, pt, iteration, prevIteration;
    if (repeatDelay && tween._repeat) {
      tTime = _clamp(0, tween._tDur, totalTime);
      iteration = _animationCycle(tTime, repeatDelay);
      tween._yoyo && iteration & 1 && (ratio = 1 - ratio);
      if (iteration !== _animationCycle(tween._tTime, repeatDelay)) {
        prevRatio = 1 - ratio;
        tween.vars.repeatRefresh && tween._initted && tween.invalidate();
      }
    }
    if (ratio !== prevRatio || _reverting || force || tween._zTime === _tinyNum || !totalTime && tween._zTime) {
      if (!tween._initted && _attemptInitTween(tween, totalTime, force, suppressEvents, tTime)) {
        return;
      }
      prevIteration = tween._zTime;
      tween._zTime = totalTime || (suppressEvents ? _tinyNum : 0);
      suppressEvents || (suppressEvents = totalTime && !prevIteration);
      tween.ratio = ratio;
      tween._from && (ratio = 1 - ratio);
      tween._time = 0;
      tween._tTime = tTime;
      pt = tween._pt;
      while (pt) {
        pt.r(ratio, pt.d);
        pt = pt._next;
      }
      totalTime < 0 && _rewindStartAt(tween, totalTime, suppressEvents, true);
      tween._onUpdate && !suppressEvents && _callback(tween, "onUpdate");
      tTime && tween._repeat && !suppressEvents && tween.parent && _callback(tween, "onRepeat");
      if ((totalTime >= tween._tDur || totalTime < 0) && tween.ratio === ratio) {
        ratio && _removeFromParent(tween, 1);
        if (!suppressEvents && !_reverting) {
          _callback(tween, ratio ? "onComplete" : "onReverseComplete", true);
          tween._prom && tween._prom();
        }
      }
    } else if (!tween._zTime) {
      tween._zTime = totalTime;
    }
  };
  var _findNextPauseTween = function _findNextPauseTween2(animation, prevTime, time) {
    var child;
    if (time > prevTime) {
      child = animation._first;
      while (child && child._start <= time) {
        if (child.data === "isPause" && child._start > prevTime) {
          return child;
        }
        child = child._next;
      }
    } else {
      child = animation._last;
      while (child && child._start >= time) {
        if (child.data === "isPause" && child._start < prevTime) {
          return child;
        }
        child = child._prev;
      }
    }
  };
  var _setDuration = function _setDuration2(animation, duration, skipUncache, leavePlayhead) {
    var repeat = animation._repeat, dur = _roundPrecise(duration) || 0, totalProgress = animation._tTime / animation._tDur;
    totalProgress && !leavePlayhead && (animation._time *= dur / animation._dur);
    animation._dur = dur;
    animation._tDur = !repeat ? dur : repeat < 0 ? 1e10 : _roundPrecise(dur * (repeat + 1) + animation._rDelay * repeat);
    totalProgress > 0 && !leavePlayhead && _alignPlayhead(animation, animation._tTime = animation._tDur * totalProgress);
    animation.parent && _setEnd(animation);
    skipUncache || _uncache(animation.parent, animation);
    return animation;
  };
  var _onUpdateTotalDuration = function _onUpdateTotalDuration2(animation) {
    return animation instanceof Timeline ? _uncache(animation) : _setDuration(animation, animation._dur);
  };
  var _zeroPosition = {
    _start: 0,
    endTime: _emptyFunc,
    totalDuration: _emptyFunc
  };
  var _parsePosition = function _parsePosition2(animation, position, percentAnimation) {
    var labels = animation.labels, recent = animation._recent || _zeroPosition, clippedDuration = animation.duration() >= _bigNum ? recent.endTime(false) : animation._dur, i, offset, isPercent;
    if (_isString(position) && (isNaN(position) || position in labels)) {
      offset = position.charAt(0);
      isPercent = position.substr(-1) === "%";
      i = position.indexOf("=");
      if (offset === "<" || offset === ">") {
        i >= 0 && (position = position.replace(/=/, ""));
        return (offset === "<" ? recent._start : recent.endTime(recent._repeat >= 0)) + (parseFloat(position.substr(1)) || 0) * (isPercent ? (i < 0 ? recent : percentAnimation).totalDuration() / 100 : 1);
      }
      if (i < 0) {
        position in labels || (labels[position] = clippedDuration);
        return labels[position];
      }
      offset = parseFloat(position.charAt(i - 1) + position.substr(i + 1));
      if (isPercent && percentAnimation) {
        offset = offset / 100 * (_isArray(percentAnimation) ? percentAnimation[0] : percentAnimation).totalDuration();
      }
      return i > 1 ? _parsePosition2(animation, position.substr(0, i - 1), percentAnimation) + offset : clippedDuration + offset;
    }
    return position == null ? clippedDuration : +position;
  };
  var _createTweenType = function _createTweenType2(type, params, timeline2) {
    var isLegacy = _isNumber(params[1]), varsIndex = (isLegacy ? 2 : 1) + (type < 2 ? 0 : 1), vars = params[varsIndex], irVars, parent;
    isLegacy && (vars.duration = params[1]);
    vars.parent = timeline2;
    if (type) {
      irVars = vars;
      parent = timeline2;
      while (parent && !("immediateRender" in irVars)) {
        irVars = parent.vars.defaults || {};
        parent = _isNotFalse(parent.vars.inherit) && parent.parent;
      }
      vars.immediateRender = _isNotFalse(irVars.immediateRender);
      type < 2 ? vars.runBackwards = 1 : vars.startAt = params[varsIndex - 1];
    }
    return new Tween(params[0], vars, params[varsIndex + 1]);
  };
  var _conditionalReturn = function _conditionalReturn2(value, func) {
    return value || value === 0 ? func(value) : func;
  };
  var _clamp = function _clamp2(min, max, value) {
    return value < min ? min : value > max ? max : value;
  };
  var getUnit = function getUnit2(value, v) {
    return !_isString(value) || !(v = _unitExp.exec(value)) ? "" : v[1];
  };
  var clamp = function clamp2(min, max, value) {
    return _conditionalReturn(value, function(v) {
      return _clamp(min, max, v);
    });
  };
  var _slice = [].slice;
  var _isArrayLike = function _isArrayLike2(value, nonEmpty) {
    return value && _isObject(value) && "length" in value && (!nonEmpty && !value.length || value.length - 1 in value && _isObject(value[0])) && !value.nodeType && value !== _win;
  };
  var _flatten = function _flatten2(ar, leaveStrings, accumulator) {
    if (accumulator === void 0) {
      accumulator = [];
    }
    return ar.forEach(function(value) {
      var _accumulator;
      return _isString(value) && !leaveStrings || _isArrayLike(value, 1) ? (_accumulator = accumulator).push.apply(_accumulator, toArray(value)) : accumulator.push(value);
    }) || accumulator;
  };
  var toArray = function toArray2(value, scope, leaveStrings) {
    return _context && !scope && _context.selector ? _context.selector(value) : _isString(value) && !leaveStrings && (_coreInitted || !_wake()) ? _slice.call((scope || _doc).querySelectorAll(value), 0) : _isArray(value) ? _flatten(value, leaveStrings) : _isArrayLike(value) ? _slice.call(value, 0) : value ? [value] : [];
  };
  var selector = function selector2(value) {
    value = toArray(value)[0] || _warn("Invalid scope") || {};
    return function(v) {
      var el = value.current || value.nativeElement || value;
      return toArray(v, el.querySelectorAll ? el : el === value ? _warn("Invalid scope") || _doc.createElement("div") : value);
    };
  };
  var shuffle = function shuffle2(a) {
    return a.sort(function() {
      return 0.5 - Math.random();
    });
  };
  var distribute = function distribute2(v) {
    if (_isFunction(v)) {
      return v;
    }
    var vars = _isObject(v) ? v : {
      each: v
    }, ease = _parseEase(vars.ease), from = vars.from || 0, base = parseFloat(vars.base) || 0, cache = {}, isDecimal = from > 0 && from < 1, ratios = isNaN(from) || isDecimal, axis = vars.axis, ratioX = from, ratioY = from;
    if (_isString(from)) {
      ratioX = ratioY = {
        center: 0.5,
        edges: 0.5,
        end: 1
      }[from] || 0;
    } else if (!isDecimal && ratios) {
      ratioX = from[0];
      ratioY = from[1];
    }
    return function(i, target, a) {
      var l = (a || vars).length, distances = cache[l], originX, originY, x, y, d, j, max, min, wrapAt;
      if (!distances) {
        wrapAt = vars.grid === "auto" ? 0 : (vars.grid || [1, _bigNum])[1];
        if (!wrapAt) {
          max = -_bigNum;
          while (max < (max = a[wrapAt++].getBoundingClientRect().left) && wrapAt < l) {
          }
          wrapAt < l && wrapAt--;
        }
        distances = cache[l] = [];
        originX = ratios ? Math.min(wrapAt, l) * ratioX - 0.5 : from % wrapAt;
        originY = wrapAt === _bigNum ? 0 : ratios ? l * ratioY / wrapAt - 0.5 : from / wrapAt | 0;
        max = 0;
        min = _bigNum;
        for (j = 0; j < l; j++) {
          x = j % wrapAt - originX;
          y = originY - (j / wrapAt | 0);
          distances[j] = d = !axis ? _sqrt(x * x + y * y) : Math.abs(axis === "y" ? y : x);
          d > max && (max = d);
          d < min && (min = d);
        }
        from === "random" && shuffle(distances);
        distances.max = max - min;
        distances.min = min;
        distances.v = l = (parseFloat(vars.amount) || parseFloat(vars.each) * (wrapAt > l ? l - 1 : !axis ? Math.max(wrapAt, l / wrapAt) : axis === "y" ? l / wrapAt : wrapAt) || 0) * (from === "edges" ? -1 : 1);
        distances.b = l < 0 ? base - l : base;
        distances.u = getUnit(vars.amount || vars.each) || 0;
        ease = ease && l < 0 ? _invertEase(ease) : ease;
      }
      l = (distances[i] - distances.min) / distances.max || 0;
      return _roundPrecise(distances.b + (ease ? ease(l) : l) * distances.v) + distances.u;
    };
  };
  var _roundModifier = function _roundModifier2(v) {
    var p = Math.pow(10, ((v + "").split(".")[1] || "").length);
    return function(raw) {
      var n = _roundPrecise(Math.round(parseFloat(raw) / v) * v * p);
      return (n - n % 1) / p + (_isNumber(raw) ? 0 : getUnit(raw));
    };
  };
  var snap = function snap2(snapTo, value) {
    var isArray = _isArray(snapTo), radius, is2D;
    if (!isArray && _isObject(snapTo)) {
      radius = isArray = snapTo.radius || _bigNum;
      if (snapTo.values) {
        snapTo = toArray(snapTo.values);
        if (is2D = !_isNumber(snapTo[0])) {
          radius *= radius;
        }
      } else {
        snapTo = _roundModifier(snapTo.increment);
      }
    }
    return _conditionalReturn(value, !isArray ? _roundModifier(snapTo) : _isFunction(snapTo) ? function(raw) {
      is2D = snapTo(raw);
      return Math.abs(is2D - raw) <= radius ? is2D : raw;
    } : function(raw) {
      var x = parseFloat(is2D ? raw.x : raw), y = parseFloat(is2D ? raw.y : 0), min = _bigNum, closest = 0, i = snapTo.length, dx, dy;
      while (i--) {
        if (is2D) {
          dx = snapTo[i].x - x;
          dy = snapTo[i].y - y;
          dx = dx * dx + dy * dy;
        } else {
          dx = Math.abs(snapTo[i] - x);
        }
        if (dx < min) {
          min = dx;
          closest = i;
        }
      }
      closest = !radius || min <= radius ? snapTo[closest] : raw;
      return is2D || closest === raw || _isNumber(raw) ? closest : closest + getUnit(raw);
    });
  };
  var random = function random2(min, max, roundingIncrement, returnFunction) {
    return _conditionalReturn(_isArray(min) ? !max : roundingIncrement === true ? !!(roundingIncrement = 0) : !returnFunction, function() {
      return _isArray(min) ? min[~~(Math.random() * min.length)] : (roundingIncrement = roundingIncrement || 1e-5) && (returnFunction = roundingIncrement < 1 ? Math.pow(10, (roundingIncrement + "").length - 2) : 1) && Math.floor(Math.round((min - roundingIncrement / 2 + Math.random() * (max - min + roundingIncrement * 0.99)) / roundingIncrement) * roundingIncrement * returnFunction) / returnFunction;
    });
  };
  var pipe = function pipe2() {
    for (var _len = arguments.length, functions = new Array(_len), _key = 0; _key < _len; _key++) {
      functions[_key] = arguments[_key];
    }
    return function(value) {
      return functions.reduce(function(v, f) {
        return f(v);
      }, value);
    };
  };
  var unitize = function unitize2(func, unit) {
    return function(value) {
      return func(parseFloat(value)) + (unit || getUnit(value));
    };
  };
  var normalize = function normalize2(min, max, value) {
    return mapRange(min, max, 0, 1, value);
  };
  var _wrapArray = function _wrapArray2(a, wrapper, value) {
    return _conditionalReturn(value, function(index) {
      return a[~~wrapper(index)];
    });
  };
  var wrap = function wrap2(min, max, value) {
    var range = max - min;
    return _isArray(min) ? _wrapArray(min, wrap2(0, min.length), max) : _conditionalReturn(value, function(value2) {
      return (range + (value2 - min) % range) % range + min;
    });
  };
  var wrapYoyo = function wrapYoyo2(min, max, value) {
    var range = max - min, total = range * 2;
    return _isArray(min) ? _wrapArray(min, wrapYoyo2(0, min.length - 1), max) : _conditionalReturn(value, function(value2) {
      value2 = (total + (value2 - min) % total) % total || 0;
      return min + (value2 > range ? total - value2 : value2);
    });
  };
  var _replaceRandom = function _replaceRandom2(s) {
    return s.replace(_randomExp, function(match) {
      var arIndex = match.indexOf("[") + 1, values = match.substring(arIndex || 7, arIndex ? match.indexOf("]") : match.length - 1).split(_commaDelimExp);
      return random(arIndex ? values : +values[0], arIndex ? 0 : +values[1], +values[2] || 1e-5);
    });
  };
  var mapRange = function mapRange2(inMin, inMax, outMin, outMax, value) {
    var inRange = inMax - inMin, outRange = outMax - outMin;
    return _conditionalReturn(value, function(value2) {
      return outMin + ((value2 - inMin) / inRange * outRange || 0);
    });
  };
  var interpolate = function interpolate2(start, end, progress, mutate) {
    var func = isNaN(start + end) ? 0 : function(p2) {
      return (1 - p2) * start + p2 * end;
    };
    if (!func) {
      var isString = _isString(start), master = {}, p, i, interpolators, l, il;
      progress === true && (mutate = 1) && (progress = null);
      if (isString) {
        start = {
          p: start
        };
        end = {
          p: end
        };
      } else if (_isArray(start) && !_isArray(end)) {
        interpolators = [];
        l = start.length;
        il = l - 2;
        for (i = 1; i < l; i++) {
          interpolators.push(interpolate2(start[i - 1], start[i]));
        }
        l--;
        func = function func2(p2) {
          p2 *= l;
          var i2 = Math.min(il, ~~p2);
          return interpolators[i2](p2 - i2);
        };
        progress = end;
      } else if (!mutate) {
        start = _merge(_isArray(start) ? [] : {}, start);
      }
      if (!interpolators) {
        for (p in end) {
          _addPropTween.call(master, start, p, "get", end[p]);
        }
        func = function func2(p2) {
          return _renderPropTweens(p2, master) || (isString ? start.p : start);
        };
      }
    }
    return _conditionalReturn(progress, func);
  };
  var _getLabelInDirection = function _getLabelInDirection2(timeline2, fromTime, backward) {
    var labels = timeline2.labels, min = _bigNum, p, distance, label;
    for (p in labels) {
      distance = labels[p] - fromTime;
      if (distance < 0 === !!backward && distance && min > (distance = Math.abs(distance))) {
        label = p;
        min = distance;
      }
    }
    return label;
  };
  var _callback = function _callback2(animation, type, executeLazyFirst) {
    var v = animation.vars, callback = v[type], prevContext = _context, context3 = animation._ctx, params, scope, result;
    if (!callback) {
      return;
    }
    params = v[type + "Params"];
    scope = v.callbackScope || animation;
    executeLazyFirst && _lazyTweens.length && _lazyRender();
    context3 && (_context = context3);
    result = params ? callback.apply(scope, params) : callback.call(scope);
    _context = prevContext;
    return result;
  };
  var _interrupt = function _interrupt2(animation) {
    _removeFromParent(animation);
    animation.scrollTrigger && animation.scrollTrigger.kill(!!_reverting);
    animation.progress() < 1 && _callback(animation, "onInterrupt");
    return animation;
  };
  var _quickTween;
  var _registerPluginQueue = [];
  var _createPlugin = function _createPlugin2(config3) {
    if (!config3) return;
    config3 = !config3.name && config3["default"] || config3;
    if (_windowExists() || config3.headless) {
      var name = config3.name, isFunc = _isFunction(config3), Plugin = name && !isFunc && config3.init ? function() {
        this._props = [];
      } : config3, instanceDefaults = {
        init: _emptyFunc,
        render: _renderPropTweens,
        add: _addPropTween,
        kill: _killPropTweensOf,
        modifier: _addPluginModifier,
        rawVars: 0
      }, statics = {
        targetTest: 0,
        get: 0,
        getSetter: _getSetter,
        aliases: {},
        register: 0
      };
      _wake();
      if (config3 !== Plugin) {
        if (_plugins[name]) {
          return;
        }
        _setDefaults(Plugin, _setDefaults(_copyExcluding(config3, instanceDefaults), statics));
        _merge(Plugin.prototype, _merge(instanceDefaults, _copyExcluding(config3, statics)));
        _plugins[Plugin.prop = name] = Plugin;
        if (config3.targetTest) {
          _harnessPlugins.push(Plugin);
          _reservedProps[name] = 1;
        }
        name = (name === "css" ? "CSS" : name.charAt(0).toUpperCase() + name.substr(1)) + "Plugin";
      }
      _addGlobal(name, Plugin);
      config3.register && config3.register(gsap, Plugin, PropTween);
    } else {
      _registerPluginQueue.push(config3);
    }
  };
  var _255 = 255;
  var _colorLookup = {
    aqua: [0, _255, _255],
    lime: [0, _255, 0],
    silver: [192, 192, 192],
    black: [0, 0, 0],
    maroon: [128, 0, 0],
    teal: [0, 128, 128],
    blue: [0, 0, _255],
    navy: [0, 0, 128],
    white: [_255, _255, _255],
    olive: [128, 128, 0],
    yellow: [_255, _255, 0],
    orange: [_255, 165, 0],
    gray: [128, 128, 128],
    purple: [128, 0, 128],
    green: [0, 128, 0],
    red: [_255, 0, 0],
    pink: [_255, 192, 203],
    cyan: [0, _255, _255],
    transparent: [_255, _255, _255, 0]
  };
  var _hue = function _hue2(h, m1, m2) {
    h += h < 0 ? 1 : h > 1 ? -1 : 0;
    return (h * 6 < 1 ? m1 + (m2 - m1) * h * 6 : h < 0.5 ? m2 : h * 3 < 2 ? m1 + (m2 - m1) * (2 / 3 - h) * 6 : m1) * _255 + 0.5 | 0;
  };
  var splitColor = function splitColor2(v, toHSL, forceAlpha) {
    var a = !v ? _colorLookup.black : _isNumber(v) ? [v >> 16, v >> 8 & _255, v & _255] : 0, r, g, b, h, s, l, max, min, d, wasHSL;
    if (!a) {
      if (v.substr(-1) === ",") {
        v = v.substr(0, v.length - 1);
      }
      if (_colorLookup[v]) {
        a = _colorLookup[v];
      } else if (v.charAt(0) === "#") {
        if (v.length < 6) {
          r = v.charAt(1);
          g = v.charAt(2);
          b = v.charAt(3);
          v = "#" + r + r + g + g + b + b + (v.length === 5 ? v.charAt(4) + v.charAt(4) : "");
        }
        if (v.length === 9) {
          a = parseInt(v.substr(1, 6), 16);
          return [a >> 16, a >> 8 & _255, a & _255, parseInt(v.substr(7), 16) / 255];
        }
        v = parseInt(v.substr(1), 16);
        a = [v >> 16, v >> 8 & _255, v & _255];
      } else if (v.substr(0, 3) === "hsl") {
        a = wasHSL = v.match(_strictNumExp);
        if (!toHSL) {
          h = +a[0] % 360 / 360;
          s = +a[1] / 100;
          l = +a[2] / 100;
          g = l <= 0.5 ? l * (s + 1) : l + s - l * s;
          r = l * 2 - g;
          a.length > 3 && (a[3] *= 1);
          a[0] = _hue(h + 1 / 3, r, g);
          a[1] = _hue(h, r, g);
          a[2] = _hue(h - 1 / 3, r, g);
        } else if (~v.indexOf("=")) {
          a = v.match(_numExp);
          forceAlpha && a.length < 4 && (a[3] = 1);
          return a;
        }
      } else {
        a = v.match(_strictNumExp) || _colorLookup.transparent;
      }
      a = a.map(Number);
    }
    if (toHSL && !wasHSL) {
      r = a[0] / _255;
      g = a[1] / _255;
      b = a[2] / _255;
      max = Math.max(r, g, b);
      min = Math.min(r, g, b);
      l = (max + min) / 2;
      if (max === min) {
        h = s = 0;
      } else {
        d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
        h *= 60;
      }
      a[0] = ~~(h + 0.5);
      a[1] = ~~(s * 100 + 0.5);
      a[2] = ~~(l * 100 + 0.5);
    }
    forceAlpha && a.length < 4 && (a[3] = 1);
    return a;
  };
  var _colorOrderData = function _colorOrderData2(v) {
    var values = [], c = [], i = -1;
    v.split(_colorExp).forEach(function(v2) {
      var a = v2.match(_numWithUnitExp) || [];
      values.push.apply(values, a);
      c.push(i += a.length + 1);
    });
    values.c = c;
    return values;
  };
  var _formatColors = function _formatColors2(s, toHSL, orderMatchData) {
    var result = "", colors = (s + result).match(_colorExp), type = toHSL ? "hsla(" : "rgba(", i = 0, c, shell, d, l;
    if (!colors) {
      return s;
    }
    colors = colors.map(function(color) {
      return (color = splitColor(color, toHSL, 1)) && type + (toHSL ? color[0] + "," + color[1] + "%," + color[2] + "%," + color[3] : color.join(",")) + ")";
    });
    if (orderMatchData) {
      d = _colorOrderData(s);
      c = orderMatchData.c;
      if (c.join(result) !== d.c.join(result)) {
        shell = s.replace(_colorExp, "1").split(_numWithUnitExp);
        l = shell.length - 1;
        for (; i < l; i++) {
          result += shell[i] + (~c.indexOf(i) ? colors.shift() || type + "0,0,0,0)" : (d.length ? d : colors.length ? colors : orderMatchData).shift());
        }
      }
    }
    if (!shell) {
      shell = s.split(_colorExp);
      l = shell.length - 1;
      for (; i < l; i++) {
        result += shell[i] + colors[i];
      }
    }
    return result + shell[l];
  };
  var _colorExp = (function() {
    var s = "(?:\\b(?:(?:rgb|rgba|hsl|hsla)\\(.+?\\))|\\B#(?:[0-9a-f]{3,4}){1,2}\\b", p;
    for (p in _colorLookup) {
      s += "|" + p + "\\b";
    }
    return new RegExp(s + ")", "gi");
  })();
  var _hslExp = /hsl[a]?\(/;
  var _colorStringFilter = function _colorStringFilter2(a) {
    var combined = a.join(" "), toHSL;
    _colorExp.lastIndex = 0;
    if (_colorExp.test(combined)) {
      toHSL = _hslExp.test(combined);
      a[1] = _formatColors(a[1], toHSL);
      a[0] = _formatColors(a[0], toHSL, _colorOrderData(a[1]));
      return true;
    }
  };
  var _tickerActive;
  var _ticker = (function() {
    var _getTime = Date.now, _lagThreshold = 500, _adjustedLag = 33, _startTime = _getTime(), _lastUpdate = _startTime, _gap = 1e3 / 240, _nextTime = _gap, _listeners2 = [], _id, _req, _raf, _self, _delta, _i, _tick = function _tick2(v) {
      var elapsed = _getTime() - _lastUpdate, manual = v === true, overlap, dispatch, time, frame;
      (elapsed > _lagThreshold || elapsed < 0) && (_startTime += elapsed - _adjustedLag);
      _lastUpdate += elapsed;
      time = _lastUpdate - _startTime;
      overlap = time - _nextTime;
      if (overlap > 0 || manual) {
        frame = ++_self.frame;
        _delta = time - _self.time * 1e3;
        _self.time = time = time / 1e3;
        _nextTime += overlap + (overlap >= _gap ? 0 : _gap - overlap);
        dispatch = 1;
      }
      manual || (_id = _req(_tick2));
      if (dispatch) {
        for (_i = 0; _i < _listeners2.length; _i++) {
          _listeners2[_i](time, _delta, frame, v);
        }
      }
    };
    _self = {
      time: 0,
      frame: 0,
      tick: function tick() {
        _tick(true);
      },
      deltaRatio: function deltaRatio(fps) {
        return _delta / (1e3 / (fps || 60));
      },
      wake: function wake() {
        if (_coreReady) {
          if (!_coreInitted && _windowExists()) {
            _win = _coreInitted = window;
            _doc = _win.document || {};
            _globals.gsap = gsap;
            (_win.gsapVersions || (_win.gsapVersions = [])).push(gsap.version);
            _install(_installScope || _win.GreenSockGlobals || !_win.gsap && _win || {});
            _registerPluginQueue.forEach(_createPlugin);
          }
          _raf = typeof requestAnimationFrame !== "undefined" && requestAnimationFrame;
          _id && _self.sleep();
          _req = _raf || function(f) {
            return setTimeout(f, _nextTime - _self.time * 1e3 + 1 | 0);
          };
          _tickerActive = 1;
          _tick(2);
        }
      },
      sleep: function sleep() {
        (_raf ? cancelAnimationFrame : clearTimeout)(_id);
        _tickerActive = 0;
        _req = _emptyFunc;
      },
      lagSmoothing: function lagSmoothing(threshold, adjustedLag) {
        _lagThreshold = threshold || Infinity;
        _adjustedLag = Math.min(adjustedLag || 33, _lagThreshold);
      },
      fps: function fps(_fps) {
        _gap = 1e3 / (_fps || 240);
        _nextTime = _self.time * 1e3 + _gap;
      },
      add: function add(callback, once, prioritize) {
        var func = once ? function(t, d, f, v) {
          callback(t, d, f, v);
          _self.remove(func);
        } : callback;
        _self.remove(callback);
        _listeners2[prioritize ? "unshift" : "push"](func);
        _wake();
        return func;
      },
      remove: function remove(callback, i) {
        ~(i = _listeners2.indexOf(callback)) && _listeners2.splice(i, 1) && _i >= i && _i--;
      },
      _listeners: _listeners2
    };
    return _self;
  })();
  var _wake = function _wake2() {
    return !_tickerActive && _ticker.wake();
  };
  var _easeMap = {};
  var _customEaseExp = /^[\d.\-M][\d.\-,\s]/;
  var _quotesExp = /["']/g;
  var _parseObjectInString = function _parseObjectInString2(value) {
    var obj = {}, split = value.substr(1, value.length - 3).split(":"), key = split[0], i = 1, l = split.length, index, val, parsedVal;
    for (; i < l; i++) {
      val = split[i];
      index = i !== l - 1 ? val.lastIndexOf(",") : val.length;
      parsedVal = val.substr(0, index);
      obj[key] = isNaN(parsedVal) ? parsedVal.replace(_quotesExp, "").trim() : +parsedVal;
      key = val.substr(index + 1).trim();
    }
    return obj;
  };
  var _valueInParentheses = function _valueInParentheses2(value) {
    var open = value.indexOf("(") + 1, close = value.indexOf(")"), nested = value.indexOf("(", open);
    return value.substring(open, ~nested && nested < close ? value.indexOf(")", close + 1) : close);
  };
  var _configEaseFromString = function _configEaseFromString2(name) {
    var split = (name + "").split("("), ease = _easeMap[split[0]];
    return ease && split.length > 1 && ease.config ? ease.config.apply(null, ~name.indexOf("{") ? [_parseObjectInString(split[1])] : _valueInParentheses(name).split(",").map(_numericIfPossible)) : _easeMap._CE && _customEaseExp.test(name) ? _easeMap._CE("", name) : ease;
  };
  var _invertEase = function _invertEase2(ease) {
    return function(p) {
      return 1 - ease(1 - p);
    };
  };
  var _parseEase = function _parseEase2(ease, defaultEase) {
    return !ease ? defaultEase : (_isFunction(ease) ? ease : _easeMap[ease] || _configEaseFromString(ease)) || defaultEase;
  };
  var _insertEase = function _insertEase2(names, easeIn, easeOut, easeInOut) {
    if (easeOut === void 0) {
      easeOut = function easeOut2(p) {
        return 1 - easeIn(1 - p);
      };
    }
    if (easeInOut === void 0) {
      easeInOut = function easeInOut2(p) {
        return p < 0.5 ? easeIn(p * 2) / 2 : 1 - easeIn((1 - p) * 2) / 2;
      };
    }
    var ease = {
      easeIn,
      easeOut,
      easeInOut
    }, lowercaseName;
    _forEachName(names, function(name) {
      _easeMap[name] = _globals[name] = ease;
      _easeMap[lowercaseName = name.toLowerCase()] = easeOut;
      for (var p in ease) {
        _easeMap[lowercaseName + (p === "easeIn" ? ".in" : p === "easeOut" ? ".out" : ".inOut")] = _easeMap[name + "." + p] = ease[p];
      }
    });
    return ease;
  };
  var _easeInOutFromOut = function _easeInOutFromOut2(easeOut) {
    return function(p) {
      return p < 0.5 ? (1 - easeOut(1 - p * 2)) / 2 : 0.5 + easeOut((p - 0.5) * 2) / 2;
    };
  };
  var _configElastic = function _configElastic2(type, amplitude, period) {
    var p1 = amplitude >= 1 ? amplitude : 1, p2 = (period || (type ? 0.3 : 0.45)) / (amplitude < 1 ? amplitude : 1), p3 = p2 / _2PI * (Math.asin(1 / p1) || 0), easeOut = function easeOut2(p) {
      return p === 1 ? 1 : p1 * Math.pow(2, -10 * p) * _sin((p - p3) * p2) + 1;
    }, ease = type === "out" ? easeOut : type === "in" ? function(p) {
      return 1 - easeOut(1 - p);
    } : _easeInOutFromOut(easeOut);
    p2 = _2PI / p2;
    ease.config = function(amplitude2, period2) {
      return _configElastic2(type, amplitude2, period2);
    };
    return ease;
  };
  var _configBack = function _configBack2(type, overshoot) {
    if (overshoot === void 0) {
      overshoot = 1.70158;
    }
    var easeOut = function easeOut2(p) {
      return p ? --p * p * ((overshoot + 1) * p + overshoot) + 1 : 0;
    }, ease = type === "out" ? easeOut : type === "in" ? function(p) {
      return 1 - easeOut(1 - p);
    } : _easeInOutFromOut(easeOut);
    ease.config = function(overshoot2) {
      return _configBack2(type, overshoot2);
    };
    return ease;
  };
  _forEachName("Linear,Quad,Cubic,Quart,Quint,Strong", function(name, i) {
    var power = i < 5 ? i + 1 : i;
    _insertEase(name + ",Power" + (power - 1), i ? function(p) {
      return Math.pow(p, power);
    } : function(p) {
      return p;
    }, function(p) {
      return 1 - Math.pow(1 - p, power);
    }, function(p) {
      return p < 0.5 ? Math.pow(p * 2, power) / 2 : 1 - Math.pow((1 - p) * 2, power) / 2;
    });
  });
  _easeMap.Linear.easeNone = _easeMap.none = _easeMap.Linear.easeIn;
  _insertEase("Elastic", _configElastic("in"), _configElastic("out"), _configElastic());
  (function(n, c) {
    var n1 = 1 / c, n2 = 2 * n1, n3 = 2.5 * n1, easeOut = function easeOut2(p) {
      return p < n1 ? n * p * p : p < n2 ? n * Math.pow(p - 1.5 / c, 2) + 0.75 : p < n3 ? n * (p -= 2.25 / c) * p + 0.9375 : n * Math.pow(p - 2.625 / c, 2) + 0.984375;
    };
    _insertEase("Bounce", function(p) {
      return 1 - easeOut(1 - p);
    }, easeOut);
  })(7.5625, 2.75);
  _insertEase("Expo", function(p) {
    return Math.pow(2, 10 * (p - 1)) * p + p * p * p * p * p * p * (1 - p);
  });
  _insertEase("Circ", function(p) {
    return -(_sqrt(1 - p * p) - 1);
  });
  _insertEase("Sine", function(p) {
    return p === 1 ? 1 : -_cos(p * _HALF_PI) + 1;
  });
  _insertEase("Back", _configBack("in"), _configBack("out"), _configBack());
  _easeMap.SteppedEase = _easeMap.steps = _globals.SteppedEase = {
    config: function config(steps, immediateStart) {
      if (steps === void 0) {
        steps = 1;
      }
      var p1 = 1 / steps, p2 = steps + (immediateStart ? 0 : 1), p3 = immediateStart ? 1 : 0, max = 1 - _tinyNum;
      return function(p) {
        return ((p2 * _clamp(0, max, p) | 0) + p3) * p1;
      };
    }
  };
  _defaults.ease = _easeMap["quad.out"];
  _forEachName("onComplete,onUpdate,onStart,onRepeat,onReverseComplete,onInterrupt", function(name) {
    return _callbackNames += name + "," + name + "Params,";
  });
  var GSCache = function GSCache2(target, harness) {
    this.id = _gsID++;
    target._gsap = this;
    this.target = target;
    this.harness = harness;
    this.get = harness ? harness.get : _getProperty;
    this.set = harness ? harness.getSetter : _getSetter;
  };
  var Animation = /* @__PURE__ */ (function() {
    function Animation2(vars) {
      this.vars = vars;
      this._delay = +vars.delay || 0;
      if (this._repeat = vars.repeat === Infinity ? -2 : vars.repeat || 0) {
        this._rDelay = vars.repeatDelay || 0;
        this._yoyo = !!vars.yoyo || !!vars.yoyoEase;
      }
      this._ts = 1;
      _setDuration(this, +vars.duration, 1, 1);
      this.data = vars.data;
      if (_context) {
        this._ctx = _context;
        _context.data.push(this);
      }
      _tickerActive || _ticker.wake();
    }
    var _proto = Animation2.prototype;
    _proto.delay = function delay(value) {
      if (value || value === 0) {
        this.parent && this.parent.smoothChildTiming && this.startTime(this._start + value - this._delay);
        this._delay = value;
        return this;
      }
      return this._delay;
    };
    _proto.duration = function duration(value) {
      return arguments.length ? this.totalDuration(this._repeat > 0 ? value + (value + this._rDelay) * this._repeat : value) : this.totalDuration() && this._dur;
    };
    _proto.totalDuration = function totalDuration(value) {
      if (!arguments.length) {
        return this._tDur;
      }
      this._dirty = 0;
      return _setDuration(this, this._repeat < 0 ? value : (value - this._repeat * this._rDelay) / (this._repeat + 1));
    };
    _proto.totalTime = function totalTime(_totalTime, suppressEvents) {
      _wake();
      if (!arguments.length) {
        return this._tTime;
      }
      var parent = this._dp;
      if (parent && parent.smoothChildTiming && this._ts) {
        _alignPlayhead(this, _totalTime);
        !parent._dp || parent.parent || _postAddChecks(parent, this);
        while (parent && parent.parent) {
          if (parent.parent._time !== parent._start + (parent._ts >= 0 ? parent._tTime / parent._ts : (parent.totalDuration() - parent._tTime) / -parent._ts)) {
            parent.totalTime(parent._tTime, true);
          }
          parent = parent.parent;
        }
        if (!this.parent && this._dp.autoRemoveChildren && (this._ts > 0 && _totalTime < this._tDur || this._ts < 0 && _totalTime > 0 || !this._tDur && !_totalTime)) {
          _addToTimeline(this._dp, this, this._start - this._delay);
        }
      }
      if (this._tTime !== _totalTime || !this._dur && !suppressEvents || this._initted && Math.abs(this._zTime) === _tinyNum || !this._initted && this._dur && _totalTime || !_totalTime && !this._initted && (this.add || this._ptLookup)) {
        this._ts || (this._pTime = _totalTime);
        _lazySafeRender(this, _totalTime, suppressEvents);
      }
      return this;
    };
    _proto.time = function time(value, suppressEvents) {
      return arguments.length ? this.totalTime(Math.min(this.totalDuration(), value + _elapsedCycleDuration(this)) % (this._dur + this._rDelay) || (value ? this._dur : 0), suppressEvents) : this._time;
    };
    _proto.totalProgress = function totalProgress(value, suppressEvents) {
      return arguments.length ? this.totalTime(this.totalDuration() * value, suppressEvents) : this.totalDuration() ? Math.min(1, this._tTime / this._tDur) : this.rawTime() >= 0 && this._initted ? 1 : 0;
    };
    _proto.progress = function progress(value, suppressEvents) {
      return arguments.length ? this.totalTime(this.duration() * (this._yoyo && !(this.iteration() & 1) ? 1 - value : value) + _elapsedCycleDuration(this), suppressEvents) : this.duration() ? Math.min(1, this._time / this._dur) : this.rawTime() > 0 ? 1 : 0;
    };
    _proto.iteration = function iteration(value, suppressEvents) {
      var cycleDuration = this.duration() + this._rDelay;
      return arguments.length ? this.totalTime(this._time + (value - 1) * cycleDuration, suppressEvents) : this._repeat ? _animationCycle(this._tTime, cycleDuration) + 1 : 1;
    };
    _proto.timeScale = function timeScale(value, suppressEvents) {
      if (!arguments.length) {
        return this._rts === -_tinyNum ? 0 : this._rts;
      }
      if (this._rts === value) {
        return this;
      }
      var tTime = this.parent && this._ts ? _parentToChildTotalTime(this.parent._time, this) : this._tTime, wasReversed = this._rts < 0;
      this._rts = +value || 0;
      this._ts = this._ps || value === -_tinyNum ? 0 : this._rts;
      var tDur = this.totalDuration();
      if (wasReversed !== this._rts < 0 || tTime > 0 && tTime < tDur) this.totalTime(_clamp(-Math.abs(this._delay), tDur, tTime), suppressEvents !== false);
      _setEnd(this);
      return _recacheAncestors(this);
    };
    _proto.paused = function paused(value) {
      if (!arguments.length) {
        return this._ps;
      }
      if (this._ps !== value) {
        this._ps = value;
        if (value) {
          this._pTime = this._tTime || Math.max(-this._delay, this.rawTime());
          this._ts = this._act = 0;
        } else {
          _wake();
          this._ts = this._rts;
          var tTime = this.parent && !this.parent.smoothChildTiming ? this.rawTime() : this._tTime || this._pTime, suppress = this.progress() === 1 && Math.abs(this._zTime) !== _tinyNum, child;
          if (suppress) {
            this._tTime -= _tinyNum;
            child = this._first;
            while (child) {
              if (!child._dur && child._zTime < 0 && child._ts && child._start <= tTime + _tinyNum) {
                suppress = false;
                break;
              }
              child = child._next;
            }
          }
          this.totalTime(tTime, suppress);
        }
      }
      return this;
    };
    _proto.startTime = function startTime(value) {
      if (arguments.length) {
        this._start = _roundPrecise(value);
        var parent = this.parent || this._dp;
        parent && (parent._sort || !this.parent) && _addToTimeline(parent, this, this._start - this._delay);
        return this;
      }
      return this._start;
    };
    _proto.endTime = function endTime(includeRepeats) {
      return this._start + (_isNotFalse(includeRepeats) ? this.totalDuration() : this.duration()) / Math.abs(this._ts || 1);
    };
    _proto.rawTime = function rawTime(wrapRepeats) {
      var parent = this.parent || this._dp;
      return !parent ? this._tTime : wrapRepeats && (!this._ts || this._repeat && this._time && this.totalProgress() < 1) ? this._tTime % (this._dur + this._rDelay) : !this._ts ? this._tTime : _parentToChildTotalTime(parent.rawTime(wrapRepeats), this);
    };
    _proto.revert = function revert(config3) {
      if (config3 === void 0) {
        config3 = _revertConfig;
      }
      var prevIsReverting = _reverting;
      _reverting = config3;
      if (_isRevertWorthy(this)) {
        this.timeline && this.timeline.revert(config3);
        this.totalTime(-0.01, config3.suppressEvents);
      }
      this.data !== "nested" && config3.kill !== false && this.kill();
      _reverting = prevIsReverting;
      return this;
    };
    _proto.globalTime = function globalTime(rawTime) {
      var animation = this, time = arguments.length ? rawTime : animation.rawTime();
      while (animation) {
        time = animation._start + time / (Math.abs(animation._ts) || 1);
        animation = animation._dp;
      }
      return !this.parent && this._sat ? this._sat.globalTime(rawTime) : time;
    };
    _proto.repeat = function repeat(value) {
      if (arguments.length) {
        this._repeat = value === Infinity ? -2 : value;
        return _onUpdateTotalDuration(this);
      }
      return this._repeat === -2 ? Infinity : this._repeat;
    };
    _proto.repeatDelay = function repeatDelay(value) {
      if (arguments.length) {
        var time = this._time;
        this._rDelay = value;
        _onUpdateTotalDuration(this);
        return time ? this.time(time) : this;
      }
      return this._rDelay;
    };
    _proto.yoyo = function yoyo(value) {
      if (arguments.length) {
        this._yoyo = value;
        return this;
      }
      return this._yoyo;
    };
    _proto.seek = function seek(position, suppressEvents) {
      return this.totalTime(_parsePosition(this, position), _isNotFalse(suppressEvents));
    };
    _proto.restart = function restart(includeDelay, suppressEvents) {
      this.play().totalTime(includeDelay ? -this._delay : 0, _isNotFalse(suppressEvents));
      this._dur || (this._zTime = -_tinyNum);
      return this;
    };
    _proto.play = function play(from, suppressEvents) {
      from != null && this.seek(from, suppressEvents);
      return this.reversed(false).paused(false);
    };
    _proto.reverse = function reverse(from, suppressEvents) {
      from != null && this.seek(from || this.totalDuration(), suppressEvents);
      return this.reversed(true).paused(false);
    };
    _proto.pause = function pause(atTime, suppressEvents) {
      atTime != null && this.seek(atTime, suppressEvents);
      return this.paused(true);
    };
    _proto.resume = function resume() {
      return this.paused(false);
    };
    _proto.reversed = function reversed(value) {
      if (arguments.length) {
        !!value !== this.reversed() && this.timeScale(-this._rts || (value ? -_tinyNum : 0));
        return this;
      }
      return this._rts < 0;
    };
    _proto.invalidate = function invalidate() {
      this._initted = this._act = 0;
      this._zTime = -_tinyNum;
      return this;
    };
    _proto.isActive = function isActive() {
      var parent = this.parent || this._dp, start = this._start, rawTime;
      return !!(!parent || this._ts && this._initted && parent.isActive() && (rawTime = parent.rawTime(true)) >= start && rawTime < this.endTime(true) - _tinyNum);
    };
    _proto.eventCallback = function eventCallback(type, callback, params) {
      var vars = this.vars;
      if (arguments.length > 1) {
        if (!callback) {
          delete vars[type];
        } else {
          vars[type] = callback;
          params && (vars[type + "Params"] = params);
          type === "onUpdate" && (this._onUpdate = callback);
        }
        return this;
      }
      return vars[type];
    };
    _proto.then = function then(onFulfilled) {
      var self = this, prevProm = self._prom;
      return new Promise(function(resolve) {
        var f = _isFunction(onFulfilled) ? onFulfilled : _passThrough, _resolve = function _resolve2() {
          var _then = self.then;
          self.then = null;
          prevProm && prevProm();
          _isFunction(f) && (f = f(self)) && (f.then || f === self) && (self.then = _then);
          resolve(f);
          self.then = _then;
        };
        if (self._initted && self.totalProgress() === 1 && self._ts >= 0 || !self._tTime && self._ts < 0) {
          _resolve();
        } else {
          self._prom = _resolve;
        }
      });
    };
    _proto.kill = function kill() {
      _interrupt(this);
    };
    return Animation2;
  })();
  _setDefaults(Animation.prototype, {
    _time: 0,
    _start: 0,
    _end: 0,
    _tTime: 0,
    _tDur: 0,
    _dirty: 0,
    _repeat: 0,
    _yoyo: false,
    parent: null,
    _initted: false,
    _rDelay: 0,
    _ts: 1,
    _dp: 0,
    ratio: 0,
    _zTime: -_tinyNum,
    _prom: 0,
    _ps: false,
    _rts: 1
  });
  var Timeline = /* @__PURE__ */ (function(_Animation) {
    _inheritsLoose(Timeline2, _Animation);
    function Timeline2(vars, position) {
      var _this;
      if (vars === void 0) {
        vars = {};
      }
      _this = _Animation.call(this, vars) || this;
      _this.labels = {};
      _this.smoothChildTiming = !!vars.smoothChildTiming;
      _this.autoRemoveChildren = !!vars.autoRemoveChildren;
      _this._sort = _isNotFalse(vars.sortChildren);
      _globalTimeline && _addToTimeline(vars.parent || _globalTimeline, _assertThisInitialized(_this), position);
      vars.reversed && _this.reverse();
      vars.paused && _this.paused(true);
      vars.scrollTrigger && _scrollTrigger(_assertThisInitialized(_this), vars.scrollTrigger);
      return _this;
    }
    var _proto2 = Timeline2.prototype;
    _proto2.to = function to(targets, vars, position) {
      _createTweenType(0, arguments, this);
      return this;
    };
    _proto2.from = function from(targets, vars, position) {
      _createTweenType(1, arguments, this);
      return this;
    };
    _proto2.fromTo = function fromTo(targets, fromVars, toVars, position) {
      _createTweenType(2, arguments, this);
      return this;
    };
    _proto2.set = function set(targets, vars, position) {
      vars.duration = 0;
      vars.parent = this;
      _inheritDefaults(vars).repeatDelay || (vars.repeat = 0);
      vars.immediateRender = !!vars.immediateRender;
      new Tween(targets, vars, _parsePosition(this, position), 1);
      return this;
    };
    _proto2.call = function call(callback, params, position) {
      return _addToTimeline(this, Tween.delayedCall(0, callback, params), position);
    };
    _proto2.staggerTo = function staggerTo(targets, duration, vars, stagger, position, onCompleteAll, onCompleteAllParams) {
      vars.duration = duration;
      vars.stagger = vars.stagger || stagger;
      vars.onComplete = onCompleteAll;
      vars.onCompleteParams = onCompleteAllParams;
      vars.parent = this;
      new Tween(targets, vars, _parsePosition(this, position));
      return this;
    };
    _proto2.staggerFrom = function staggerFrom(targets, duration, vars, stagger, position, onCompleteAll, onCompleteAllParams) {
      vars.runBackwards = 1;
      _inheritDefaults(vars).immediateRender = _isNotFalse(vars.immediateRender);
      return this.staggerTo(targets, duration, vars, stagger, position, onCompleteAll, onCompleteAllParams);
    };
    _proto2.staggerFromTo = function staggerFromTo(targets, duration, fromVars, toVars, stagger, position, onCompleteAll, onCompleteAllParams) {
      toVars.startAt = fromVars;
      _inheritDefaults(toVars).immediateRender = _isNotFalse(toVars.immediateRender);
      return this.staggerTo(targets, duration, toVars, stagger, position, onCompleteAll, onCompleteAllParams);
    };
    _proto2.render = function render3(totalTime, suppressEvents, force) {
      var prevTime = this._time, tDur = this._dirty ? this.totalDuration() : this._tDur, dur = this._dur, tTime = totalTime <= 0 ? 0 : _roundPrecise(totalTime), crossingStart = this._zTime < 0 !== totalTime < 0 && (this._initted || !dur), time, child, next, iteration, cycleDuration, prevPaused, pauseTween, timeScale, prevStart, prevIteration, yoyo, isYoyo;
      this !== _globalTimeline && tTime > tDur && totalTime >= 0 && (tTime = tDur);
      if (tTime !== this._tTime || force || crossingStart) {
        if (prevTime !== this._time && dur) {
          tTime += this._time - prevTime;
          totalTime += this._time - prevTime;
        }
        time = tTime;
        prevStart = this._start;
        timeScale = this._ts;
        prevPaused = !timeScale;
        if (crossingStart) {
          dur || (prevTime = this._zTime);
          (totalTime || !suppressEvents) && (this._zTime = totalTime);
        }
        if (this._repeat) {
          yoyo = this._yoyo;
          cycleDuration = dur + this._rDelay;
          if (this._repeat < -1 && totalTime < 0) {
            return this.totalTime(cycleDuration * 100 + totalTime, suppressEvents, force);
          }
          time = _roundPrecise(tTime % cycleDuration);
          if (tTime === tDur) {
            iteration = this._repeat;
            time = dur;
          } else {
            prevIteration = _roundPrecise(tTime / cycleDuration);
            iteration = ~~prevIteration;
            if (iteration && iteration === prevIteration) {
              time = dur;
              iteration--;
            }
            time > dur && (time = dur);
          }
          prevIteration = _animationCycle(this._tTime, cycleDuration);
          !prevTime && this._tTime && prevIteration !== iteration && this._tTime - prevIteration * cycleDuration - this._dur <= 0 && (prevIteration = iteration);
          if (yoyo && iteration & 1) {
            time = dur - time;
            isYoyo = 1;
          }
          if (iteration !== prevIteration && !this._lock) {
            var rewinding = yoyo && prevIteration & 1, doesWrap = rewinding === (yoyo && iteration & 1);
            iteration < prevIteration && (rewinding = !rewinding);
            prevTime = rewinding ? 0 : tTime % dur ? dur : tTime;
            this._lock = 1;
            this.render(prevTime || (isYoyo ? 0 : _roundPrecise(iteration * cycleDuration)), suppressEvents, !dur)._lock = 0;
            this._tTime = tTime;
            !suppressEvents && this.parent && _callback(this, "onRepeat");
            if (this.vars.repeatRefresh && !isYoyo) {
              this.invalidate()._lock = 1;
              prevIteration = iteration;
            }
            if (prevTime && prevTime !== this._time || prevPaused !== !this._ts || this.vars.onRepeat && !this.parent && !this._act) {
              return this;
            }
            dur = this._dur;
            tDur = this._tDur;
            if (doesWrap) {
              this._lock = 2;
              prevTime = rewinding ? dur : -1e-4;
              this.render(prevTime, true);
              this.vars.repeatRefresh && !isYoyo && this.invalidate();
            }
            this._lock = 0;
            if (!this._ts && !prevPaused) {
              return this;
            }
          }
        }
        if (this._hasPause && !this._forcing && this._lock < 2) {
          pauseTween = _findNextPauseTween(this, _roundPrecise(prevTime), _roundPrecise(time));
          if (pauseTween) {
            tTime -= time - (time = pauseTween._start);
          }
        }
        this._tTime = tTime;
        this._time = time;
        this._act = !!timeScale;
        if (!this._initted) {
          this._onUpdate = this.vars.onUpdate;
          this._initted = 1;
          this._zTime = totalTime;
          prevTime = 0;
        }
        if (!prevTime && tTime && dur && !suppressEvents && !prevIteration) {
          _callback(this, "onStart");
          if (this._tTime !== tTime) {
            return this;
          }
        }
        if (time >= prevTime && totalTime >= 0) {
          child = this._first;
          while (child) {
            next = child._next;
            if ((child._act || time >= child._start) && child._ts && pauseTween !== child) {
              if (child.parent !== this) {
                return this.render(totalTime, suppressEvents, force);
              }
              child.render(child._ts > 0 ? (time - child._start) * child._ts : (child._dirty ? child.totalDuration() : child._tDur) + (time - child._start) * child._ts, suppressEvents, force);
              if (time !== this._time || !this._ts && !prevPaused) {
                pauseTween = 0;
                next && (tTime += this._zTime = -_tinyNum);
                break;
              }
            }
            child = next;
          }
        } else {
          child = this._last;
          var adjustedTime = totalTime < 0 ? totalTime : time;
          while (child) {
            next = child._prev;
            if ((child._act || adjustedTime <= child._end) && child._ts && pauseTween !== child) {
              if (child.parent !== this) {
                return this.render(totalTime, suppressEvents, force);
              }
              child.render(child._ts > 0 ? (adjustedTime - child._start) * child._ts : (child._dirty ? child.totalDuration() : child._tDur) + (adjustedTime - child._start) * child._ts, suppressEvents, force || _reverting && _isRevertWorthy(child));
              if (time !== this._time || !this._ts && !prevPaused) {
                pauseTween = 0;
                next && (tTime += this._zTime = adjustedTime ? -_tinyNum : _tinyNum);
                break;
              }
            }
            child = next;
          }
        }
        if (pauseTween && !suppressEvents) {
          this.pause();
          pauseTween.render(time >= prevTime ? 0 : -_tinyNum)._zTime = time >= prevTime ? 1 : -1;
          if (this._ts) {
            this._start = prevStart;
            _setEnd(this);
            return this.render(totalTime, suppressEvents, force);
          }
        }
        this._onUpdate && !suppressEvents && _callback(this, "onUpdate", true);
        if (tTime === tDur && this._tTime >= this.totalDuration() || !tTime && prevTime) {
          if (prevStart === this._start || Math.abs(timeScale) !== Math.abs(this._ts)) {
            if (!this._lock) {
              (totalTime || !dur) && (tTime === tDur && this._ts > 0 || !tTime && this._ts < 0) && _removeFromParent(this, 1);
              if (!suppressEvents && !(totalTime < 0 && !prevTime) && (tTime || prevTime || !tDur)) {
                _callback(this, tTime === tDur && totalTime >= 0 ? "onComplete" : "onReverseComplete", true);
                this._prom && !(tTime < tDur && this.timeScale() > 0) && this._prom();
              }
            }
          }
        }
      }
      return this;
    };
    _proto2.add = function add(child, position) {
      var _this2 = this;
      _isNumber(position) || (position = _parsePosition(this, position, child));
      if (!(child instanceof Animation)) {
        if (_isArray(child)) {
          child.forEach(function(obj) {
            return _this2.add(obj, position);
          });
          return this;
        }
        if (_isString(child)) {
          return this.addLabel(child, position);
        }
        if (_isFunction(child)) {
          child = Tween.delayedCall(0, child);
        } else {
          return this;
        }
      }
      return this !== child ? _addToTimeline(this, child, position) : this;
    };
    _proto2.getChildren = function getChildren(nested, tweens, timelines, ignoreBeforeTime) {
      if (nested === void 0) {
        nested = true;
      }
      if (tweens === void 0) {
        tweens = true;
      }
      if (timelines === void 0) {
        timelines = true;
      }
      if (ignoreBeforeTime === void 0) {
        ignoreBeforeTime = -_bigNum;
      }
      var a = [], child = this._first;
      while (child) {
        if (child._start >= ignoreBeforeTime) {
          if (child instanceof Tween) {
            tweens && a.push(child);
          } else {
            timelines && a.push(child);
            nested && a.push.apply(a, child.getChildren(true, tweens, timelines));
          }
        }
        child = child._next;
      }
      return a;
    };
    _proto2.getById = function getById2(id) {
      var animations = this.getChildren(1, 1, 1), i = animations.length;
      while (i--) {
        if (animations[i].vars.id === id) {
          return animations[i];
        }
      }
    };
    _proto2.remove = function remove(child) {
      if (_isString(child)) {
        return this.removeLabel(child);
      }
      if (_isFunction(child)) {
        return this.killTweensOf(child);
      }
      child.parent === this && _removeLinkedListItem(this, child);
      if (child === this._recent) {
        this._recent = this._last;
      }
      return _uncache(this);
    };
    _proto2.totalTime = function totalTime(_totalTime2, suppressEvents) {
      if (!arguments.length) {
        return this._tTime;
      }
      this._forcing = 1;
      if (!this._dp && this._ts) {
        this._start = _roundPrecise(_ticker.time - (this._ts > 0 ? _totalTime2 / this._ts : (this.totalDuration() - _totalTime2) / -this._ts));
      }
      _Animation.prototype.totalTime.call(this, _totalTime2, suppressEvents);
      this._forcing = 0;
      return this;
    };
    _proto2.addLabel = function addLabel(label, position) {
      this.labels[label] = _parsePosition(this, position);
      return this;
    };
    _proto2.removeLabel = function removeLabel(label) {
      delete this.labels[label];
      return this;
    };
    _proto2.addPause = function addPause(position, callback, params) {
      var t = Tween.delayedCall(0, callback || _emptyFunc, params);
      t.data = "isPause";
      this._hasPause = 1;
      return _addToTimeline(this, t, _parsePosition(this, position));
    };
    _proto2.removePause = function removePause(position) {
      var child = this._first;
      position = _parsePosition(this, position);
      while (child) {
        if (child._start === position && child.data === "isPause") {
          _removeFromParent(child);
        }
        child = child._next;
      }
    };
    _proto2.killTweensOf = function killTweensOf(targets, props, onlyActive) {
      var tweens = this.getTweensOf(targets, onlyActive), i = tweens.length;
      while (i--) {
        _overwritingTween !== tweens[i] && tweens[i].kill(targets, props);
      }
      return this;
    };
    _proto2.getTweensOf = function getTweensOf2(targets, onlyActive) {
      var a = [], parsedTargets = toArray(targets), child = this._first, isGlobalTime = _isNumber(onlyActive), children;
      while (child) {
        if (child instanceof Tween) {
          if (_arrayContainsAny(child._targets, parsedTargets) && (isGlobalTime ? (!_overwritingTween || child._initted && child._ts) && child.globalTime(0) <= onlyActive && child.globalTime(child.totalDuration()) > onlyActive : !onlyActive || child.isActive())) {
            a.push(child);
          }
        } else if ((children = child.getTweensOf(parsedTargets, onlyActive)).length) {
          a.push.apply(a, children);
        }
        child = child._next;
      }
      return a;
    };
    _proto2.tweenTo = function tweenTo(position, vars) {
      vars = vars || {};
      var tl = this, endTime = _parsePosition(tl, position), _vars = vars, startAt = _vars.startAt, _onStart = _vars.onStart, onStartParams = _vars.onStartParams, immediateRender = _vars.immediateRender, initted, tween = Tween.to(tl, _setDefaults({
        ease: vars.ease || "none",
        lazy: false,
        immediateRender: false,
        time: endTime,
        overwrite: "auto",
        duration: vars.duration || Math.abs((endTime - (startAt && "time" in startAt ? startAt.time : tl._time)) / tl.timeScale()) || _tinyNum,
        onStart: function onStart() {
          tl.pause();
          if (!initted) {
            var duration = vars.duration || Math.abs((endTime - (startAt && "time" in startAt ? startAt.time : tl._time)) / tl.timeScale());
            tween._dur !== duration && _setDuration(tween, duration, 0, 1).render(tween._time, true, true);
            initted = 1;
          }
          _onStart && _onStart.apply(tween, onStartParams || []);
        }
      }, vars));
      return immediateRender ? tween.render(0) : tween;
    };
    _proto2.tweenFromTo = function tweenFromTo(fromPosition, toPosition, vars) {
      return this.tweenTo(toPosition, _setDefaults({
        startAt: {
          time: _parsePosition(this, fromPosition)
        }
      }, vars));
    };
    _proto2.recent = function recent() {
      return this._recent;
    };
    _proto2.nextLabel = function nextLabel(afterTime) {
      if (afterTime === void 0) {
        afterTime = this._time;
      }
      return _getLabelInDirection(this, _parsePosition(this, afterTime));
    };
    _proto2.previousLabel = function previousLabel(beforeTime) {
      if (beforeTime === void 0) {
        beforeTime = this._time;
      }
      return _getLabelInDirection(this, _parsePosition(this, beforeTime), 1);
    };
    _proto2.currentLabel = function currentLabel(value) {
      return arguments.length ? this.seek(value, true) : this.previousLabel(this._time + _tinyNum);
    };
    _proto2.shiftChildren = function shiftChildren(amount, adjustLabels, ignoreBeforeTime) {
      if (ignoreBeforeTime === void 0) {
        ignoreBeforeTime = 0;
      }
      var child = this._first, labels = this.labels, p;
      amount = _roundPrecise(amount);
      while (child) {
        if (child._start >= ignoreBeforeTime) {
          child._start += amount;
          child._end += amount;
        }
        child = child._next;
      }
      if (adjustLabels) {
        for (p in labels) {
          if (labels[p] >= ignoreBeforeTime) {
            labels[p] += amount;
          }
        }
      }
      return _uncache(this);
    };
    _proto2.invalidate = function invalidate(soft) {
      var child = this._first;
      this._lock = 0;
      while (child) {
        child.invalidate(soft);
        child = child._next;
      }
      return _Animation.prototype.invalidate.call(this, soft);
    };
    _proto2.clear = function clear(includeLabels) {
      if (includeLabels === void 0) {
        includeLabels = true;
      }
      var child = this._first, next;
      while (child) {
        next = child._next;
        this.remove(child);
        child = next;
      }
      this._dp && (this._time = this._tTime = this._pTime = 0);
      includeLabels && (this.labels = {});
      return _uncache(this);
    };
    _proto2.totalDuration = function totalDuration(value) {
      var max = 0, self = this, child = self._last, prevStart = _bigNum, prev, start, parent;
      if (arguments.length) {
        return self.timeScale((self._repeat < 0 ? self.duration() : self.totalDuration()) / (self.reversed() ? -value : value));
      }
      if (self._dirty) {
        parent = self.parent;
        while (child) {
          prev = child._prev;
          child._dirty && child.totalDuration();
          start = child._start;
          if (start > prevStart && self._sort && child._ts && !self._lock) {
            self._lock = 1;
            _addToTimeline(self, child, start - child._delay, 1)._lock = 0;
          } else {
            prevStart = start;
          }
          if (start < 0 && child._ts) {
            max -= start;
            if (!parent && !self._dp || parent && parent.smoothChildTiming) {
              self._start += _roundPrecise(start / self._ts);
              self._time -= start;
              self._tTime -= start;
            }
            self.shiftChildren(-start, false, -Infinity);
            prevStart = 0;
          }
          child._end > max && child._ts && (max = child._end);
          child = prev;
        }
        _setDuration(self, self === _globalTimeline && self._time > max ? self._time : max, 1, 1);
        self._dirty = 0;
      }
      return self._tDur;
    };
    Timeline2.updateRoot = function updateRoot(time) {
      if (_globalTimeline._ts) {
        _lazySafeRender(_globalTimeline, _parentToChildTotalTime(time, _globalTimeline));
        _lastRenderedFrame = _ticker.frame;
      }
      if (_ticker.frame >= _nextGCFrame) {
        _nextGCFrame += _config.autoSleep || 120;
        var child = _globalTimeline._first;
        if (!child || !child._ts) {
          if (_config.autoSleep && _ticker._listeners.length < 2) {
            while (child && !child._ts) {
              child = child._next;
            }
            child || _ticker.sleep();
          }
        }
      }
    };
    return Timeline2;
  })(Animation);
  _setDefaults(Timeline.prototype, {
    _lock: 0,
    _hasPause: 0,
    _forcing: 0
  });
  var _addComplexStringPropTween = function _addComplexStringPropTween2(target, prop, start, end, setter, stringFilter, funcParam) {
    var pt = new PropTween(this._pt, target, prop, 0, 1, _renderComplexString, null, setter), index = 0, matchIndex = 0, result, startNums, color, endNum, chunk, startNum, hasRandom, a;
    pt.b = start;
    pt.e = end;
    start += "";
    end += "";
    if (hasRandom = ~end.indexOf("random(")) {
      end = _replaceRandom(end);
    }
    if (stringFilter) {
      a = [start, end];
      stringFilter(a, target, prop);
      start = a[0];
      end = a[1];
    }
    startNums = start.match(_complexStringNumExp) || [];
    while (result = _complexStringNumExp.exec(end)) {
      endNum = result[0];
      chunk = end.substring(index, result.index);
      if (color) {
        color = (color + 1) % 5;
      } else if (chunk.substr(-5) === "rgba(") {
        color = 1;
      }
      if (endNum !== startNums[matchIndex++]) {
        startNum = parseFloat(startNums[matchIndex - 1]) || 0;
        pt._pt = {
          _next: pt._pt,
          p: chunk || matchIndex === 1 ? chunk : ",",
          //note: SVG spec allows omission of comma/space when a negative sign is wedged between two numbers, like 2.5-5.3 instead of 2.5,-5.3 but when tweening, the negative value may switch to positive, so we insert the comma just in case.
          s: startNum,
          c: endNum.charAt(1) === "=" ? _parseRelative(startNum, endNum) - startNum : parseFloat(endNum) - startNum,
          m: color && color < 4 ? Math.round : 0
        };
        index = _complexStringNumExp.lastIndex;
      }
    }
    pt.c = index < end.length ? end.substring(index, end.length) : "";
    pt.fp = funcParam;
    if (_relExp.test(end) || hasRandom) {
      pt.e = 0;
    }
    this._pt = pt;
    return pt;
  };
  var _addPropTween = function _addPropTween2(target, prop, start, end, index, targets, modifier, stringFilter, funcParam, optional) {
    _isFunction(end) && (end = end(index || 0, target, targets));
    var currentValue = target[prop], parsedStart = start !== "get" ? start : !_isFunction(currentValue) ? currentValue : funcParam ? target[prop.indexOf("set") || !_isFunction(target["get" + prop.substr(3)]) ? prop : "get" + prop.substr(3)](funcParam) : target[prop](), setter = !_isFunction(currentValue) ? _setterPlain : funcParam ? _setterFuncWithParam : _setterFunc, pt;
    if (_isString(end)) {
      if (~end.indexOf("random(")) {
        end = _replaceRandom(end);
      }
      if (end.charAt(1) === "=") {
        pt = _parseRelative(parsedStart, end) + (getUnit(parsedStart) || 0);
        if (pt || pt === 0) {
          end = pt;
        }
      }
    }
    if (!optional || parsedStart !== end || _forceAllPropTweens) {
      if (!isNaN(parsedStart * end) && end !== "") {
        pt = new PropTween(this._pt, target, prop, +parsedStart || 0, end - (parsedStart || 0), typeof currentValue === "boolean" ? _renderBoolean : _renderPlain, 0, setter);
        funcParam && (pt.fp = funcParam);
        modifier && pt.modifier(modifier, this, target);
        return this._pt = pt;
      }
      !currentValue && !(prop in target) && _missingPlugin(prop, end);
      return _addComplexStringPropTween.call(this, target, prop, parsedStart, end, setter, stringFilter || _config.stringFilter, funcParam);
    }
  };
  var _processVars = function _processVars2(vars, index, target, targets, tween) {
    _isFunction(vars) && (vars = _parseFuncOrString(vars, tween, index, target, targets));
    if (!_isObject(vars) || vars.style && vars.nodeType || _isArray(vars) || _isTypedArray(vars)) {
      return _isString(vars) ? _parseFuncOrString(vars, tween, index, target, targets) : vars;
    }
    var copy = {}, p;
    for (p in vars) {
      copy[p] = _parseFuncOrString(vars[p], tween, index, target, targets);
    }
    return copy;
  };
  var _checkPlugin = function _checkPlugin2(property, vars, tween, index, target, targets) {
    var plugin, pt, ptLookup, i;
    if (_plugins[property] && (plugin = new _plugins[property]()).init(target, plugin.rawVars ? vars[property] : _processVars(vars[property], index, target, targets, tween), tween, index, targets) !== false) {
      tween._pt = pt = new PropTween(tween._pt, target, property, 0, 1, plugin.render, plugin, 0, plugin.priority);
      if (tween !== _quickTween) {
        ptLookup = tween._ptLookup[tween._targets.indexOf(target)];
        i = plugin._props.length;
        while (i--) {
          ptLookup[plugin._props[i]] = pt;
        }
      }
    }
    return plugin;
  };
  var _overwritingTween;
  var _forceAllPropTweens;
  var _initTween = function _initTween2(tween, time, tTime) {
    var vars = tween.vars, ease = vars.ease, startAt = vars.startAt, immediateRender = vars.immediateRender, lazy = vars.lazy, onUpdate = vars.onUpdate, runBackwards = vars.runBackwards, yoyoEase = vars.yoyoEase, keyframes = vars.keyframes, autoRevert = vars.autoRevert, dur = tween._dur, prevStartAt = tween._startAt, targets = tween._targets, parent = tween.parent, fullTargets = parent && parent.data === "nested" ? parent.vars.targets : targets, autoOverwrite = tween._overwrite === "auto" && !_suppressOverwrites, tl = tween.timeline, reverseEase = vars.easeReverse || yoyoEase, cleanVars, i, p, pt, target, hasPriority, gsData, harness, plugin, ptLookup, index, harnessVars, overwritten;
    tl && (!keyframes || !ease) && (ease = "none");
    tween._ease = _parseEase(ease, _defaults.ease);
    tween._rEase = reverseEase && (_parseEase(reverseEase) || tween._ease);
    tween._from = !tl && !!vars.runBackwards;
    if (tween._from) tween.ratio = 1;
    if (!tl || keyframes && !vars.stagger) {
      harness = targets[0] ? _getCache(targets[0]).harness : 0;
      harnessVars = harness && vars[harness.prop];
      cleanVars = _copyExcluding(vars, _reservedProps);
      if (prevStartAt) {
        prevStartAt._zTime < 0 && prevStartAt.progress(1);
        time < 0 && runBackwards && immediateRender && !autoRevert ? prevStartAt.render(-1, true) : prevStartAt.revert(runBackwards && dur ? _revertConfigNoKill : _startAtRevertConfig);
        prevStartAt._lazy = 0;
      }
      if (startAt) {
        _removeFromParent(tween._startAt = Tween.set(targets, _setDefaults({
          data: "isStart",
          overwrite: false,
          parent,
          immediateRender: true,
          lazy: !prevStartAt && _isNotFalse(lazy),
          startAt: null,
          delay: 0,
          onUpdate: onUpdate && function() {
            return _callback(tween, "onUpdate");
          },
          stagger: 0
        }, startAt)));
        tween._startAt._dp = 0;
        tween._startAt._sat = tween;
        time < 0 && (_reverting || !immediateRender && !autoRevert) && tween._startAt.revert(_revertConfigNoKill);
        if (immediateRender) {
          if (dur && time <= 0 && tTime <= 0) {
            time && (tween._zTime = time);
            return;
          }
        }
      } else if (runBackwards && dur) {
        if (!prevStartAt) {
          time && (immediateRender = false);
          p = _setDefaults({
            overwrite: false,
            data: "isFromStart",
            //we tag the tween with as "isFromStart" so that if [inside a plugin] we need to only do something at the very END of a tween, we have a way of identifying this tween as merely the one that's setting the beginning values for a "from()" tween. For example, clearProps in CSSPlugin should only get applied at the very END of a tween and without this tag, from(...{height:100, clearProps:"height", delay:1}) would wipe the height at the beginning of the tween and after 1 second, it'd kick back in.
            lazy: immediateRender && !prevStartAt && _isNotFalse(lazy),
            immediateRender,
            //zero-duration tweens render immediately by default, but if we're not specifically instructed to render this tween immediately, we should skip this and merely _init() to record the starting values (rendering them immediately would push them to completion which is wasteful in that case - we'd have to render(-1) immediately after)
            stagger: 0,
            parent
            //ensures that nested tweens that had a stagger are handled properly, like gsap.from(".class", {y: gsap.utils.wrap([-100,100]), stagger: 0.5})
          }, cleanVars);
          harnessVars && (p[harness.prop] = harnessVars);
          _removeFromParent(tween._startAt = Tween.set(targets, p));
          tween._startAt._dp = 0;
          tween._startAt._sat = tween;
          time < 0 && (_reverting ? tween._startAt.revert(_revertConfigNoKill) : tween._startAt.render(-1, true));
          tween._zTime = time;
          if (!immediateRender) {
            _initTween2(tween._startAt, _tinyNum, _tinyNum);
          } else if (!time) {
            return;
          }
        }
      }
      tween._pt = tween._ptCache = 0;
      lazy = dur && _isNotFalse(lazy) || lazy && !dur;
      for (i = 0; i < targets.length; i++) {
        target = targets[i];
        gsData = target._gsap || _harness(targets)[i]._gsap;
        tween._ptLookup[i] = ptLookup = {};
        _lazyLookup[gsData.id] && _lazyTweens.length && _lazyRender();
        index = fullTargets === targets ? i : fullTargets.indexOf(target);
        if (harness && (plugin = new harness()).init(target, harnessVars || cleanVars, tween, index, fullTargets) !== false) {
          tween._pt = pt = new PropTween(tween._pt, target, plugin.name, 0, 1, plugin.render, plugin, 0, plugin.priority);
          plugin._props.forEach(function(name) {
            ptLookup[name] = pt;
          });
          plugin.priority && (hasPriority = 1);
        }
        if (!harness || harnessVars) {
          for (p in cleanVars) {
            if (_plugins[p] && (plugin = _checkPlugin(p, cleanVars, tween, index, target, fullTargets))) {
              plugin.priority && (hasPriority = 1);
            } else {
              ptLookup[p] = pt = _addPropTween.call(tween, target, p, "get", cleanVars[p], index, fullTargets, 0, vars.stringFilter);
            }
          }
        }
        tween._op && tween._op[i] && tween.kill(target, tween._op[i]);
        if (autoOverwrite && tween._pt) {
          _overwritingTween = tween;
          _globalTimeline.killTweensOf(target, ptLookup, tween.globalTime(time));
          overwritten = !tween.parent;
          _overwritingTween = 0;
        }
        tween._pt && lazy && (_lazyLookup[gsData.id] = 1);
      }
      hasPriority && _sortPropTweensByPriority(tween);
      tween._onInit && tween._onInit(tween);
    }
    tween._onUpdate = onUpdate;
    tween._initted = (!tween._op || tween._pt) && !overwritten;
    keyframes && time <= 0 && tl.render(_bigNum, true, true);
  };
  var _updatePropTweens = function _updatePropTweens2(tween, property, value, start, startIsRelative, ratio, time, skipRecursion) {
    var ptCache = (tween._pt && tween._ptCache || (tween._ptCache = {}))[property], pt, rootPT, lookup, i;
    if (!ptCache) {
      ptCache = tween._ptCache[property] = [];
      lookup = tween._ptLookup;
      i = tween._targets.length;
      while (i--) {
        pt = lookup[i][property];
        if (pt && pt.d && pt.d._pt) {
          pt = pt.d._pt;
          while (pt && pt.p !== property && pt.fp !== property) {
            pt = pt._next;
          }
        }
        if (!pt) {
          _forceAllPropTweens = 1;
          tween.vars[property] = "+=0";
          _initTween(tween, time);
          _forceAllPropTweens = 0;
          return skipRecursion ? _warn(property + " not eligible for reset. Try splitting into individual properties") : 1;
        }
        ptCache.push(pt);
      }
    }
    i = ptCache.length;
    while (i--) {
      rootPT = ptCache[i];
      pt = rootPT._pt || rootPT;
      pt.s = (start || start === 0) && !startIsRelative ? start : pt.s + (start || 0) + ratio * pt.c;
      pt.c = value - pt.s;
      rootPT.e && (rootPT.e = _round(value) + getUnit(rootPT.e));
      rootPT.b && (rootPT.b = pt.s + getUnit(rootPT.b));
    }
  };
  var _addAliasesToVars = function _addAliasesToVars2(targets, vars) {
    var harness = targets[0] ? _getCache(targets[0]).harness : 0, propertyAliases = harness && harness.aliases, copy, p, i, aliases;
    if (!propertyAliases) {
      return vars;
    }
    copy = _merge({}, vars);
    for (p in propertyAliases) {
      if (p in copy) {
        aliases = propertyAliases[p].split(",");
        i = aliases.length;
        while (i--) {
          copy[aliases[i]] = copy[p];
        }
      }
    }
    return copy;
  };
  var _parseKeyframe = function _parseKeyframe2(prop, obj, allProps, easeEach) {
    var ease = obj.ease || easeEach || "power1.inOut", p, a;
    if (_isArray(obj)) {
      a = allProps[prop] || (allProps[prop] = []);
      obj.forEach(function(value, i) {
        return a.push({
          t: i / (obj.length - 1) * 100,
          v: value,
          e: ease
        });
      });
    } else {
      for (p in obj) {
        a = allProps[p] || (allProps[p] = []);
        p === "ease" || a.push({
          t: parseFloat(prop),
          v: obj[p],
          e: ease
        });
      }
    }
  };
  var _parseFuncOrString = function _parseFuncOrString2(value, tween, i, target, targets) {
    return _isFunction(value) ? value.call(tween, i, target, targets) : _isString(value) && ~value.indexOf("random(") ? _replaceRandom(value) : value;
  };
  var _staggerTweenProps = _callbackNames + "repeat,repeatDelay,yoyo,repeatRefresh,yoyoEase,easeReverse,autoRevert";
  var _staggerPropsToSkip = {};
  _forEachName(_staggerTweenProps + ",id,stagger,delay,duration,paused,scrollTrigger", function(name) {
    return _staggerPropsToSkip[name] = 1;
  });
  _staggerTweenProps = _staggerTweenProps.split(",");
  var Tween = /* @__PURE__ */ (function(_Animation2) {
    _inheritsLoose(Tween2, _Animation2);
    function Tween2(targets, vars, position, skipInherit) {
      var _this3;
      if (typeof vars === "number") {
        position.duration = vars;
        vars = position;
        position = null;
      }
      _this3 = _Animation2.call(this, skipInherit ? vars : _inheritDefaults(vars)) || this;
      var _this3$vars = _this3.vars, duration = _this3$vars.duration, delay = _this3$vars.delay, immediateRender = _this3$vars.immediateRender, stagger = _this3$vars.stagger, overwrite = _this3$vars.overwrite, keyframes = _this3$vars.keyframes, defaults2 = _this3$vars.defaults, scrollTrigger = _this3$vars.scrollTrigger, parent = vars.parent || _globalTimeline, parsedTargets = (_isArray(targets) || _isTypedArray(targets) ? _isNumber(targets[0]) : "length" in vars) ? [targets] : toArray(targets), tl, i, copy, l, p, curTarget, staggerFunc, staggerVarsToMerge;
      _this3._targets = parsedTargets.length ? _harness(parsedTargets) : _warn("GSAP target " + targets + " not found. https://gsap.com", !_config.nullTargetWarn) || [];
      _this3._ptLookup = [];
      _this3._overwrite = overwrite;
      if (keyframes || stagger || _isFuncOrString(duration) || _isFuncOrString(delay)) {
        vars = _this3.vars;
        var easeReverse = vars.easeReverse || vars.yoyoEase;
        tl = _this3.timeline = new Timeline({
          data: "nested",
          defaults: defaults2 || {},
          targets: parent && parent.data === "nested" ? parent.vars.targets : parsedTargets
        });
        tl.kill();
        tl.parent = tl._dp = _assertThisInitialized(_this3);
        tl._start = 0;
        if (stagger || _isFuncOrString(duration) || _isFuncOrString(delay)) {
          l = parsedTargets.length;
          staggerFunc = stagger && distribute(stagger);
          if (_isObject(stagger)) {
            for (p in stagger) {
              if (~_staggerTweenProps.indexOf(p)) {
                staggerVarsToMerge || (staggerVarsToMerge = {});
                staggerVarsToMerge[p] = stagger[p];
              }
            }
          }
          for (i = 0; i < l; i++) {
            copy = _copyExcluding(vars, _staggerPropsToSkip);
            copy.stagger = 0;
            easeReverse && (copy.easeReverse = easeReverse);
            staggerVarsToMerge && _merge(copy, staggerVarsToMerge);
            curTarget = parsedTargets[i];
            copy.duration = +_parseFuncOrString(duration, _assertThisInitialized(_this3), i, curTarget, parsedTargets);
            copy.delay = (+_parseFuncOrString(delay, _assertThisInitialized(_this3), i, curTarget, parsedTargets) || 0) - _this3._delay;
            if (!stagger && l === 1 && copy.delay) {
              _this3._delay = delay = copy.delay;
              _this3._start += delay;
              copy.delay = 0;
            }
            tl.to(curTarget, copy, staggerFunc ? staggerFunc(i, curTarget, parsedTargets) : 0);
            tl._ease = _easeMap.none;
          }
          tl.duration() ? duration = delay = 0 : _this3.timeline = 0;
        } else if (keyframes) {
          _inheritDefaults(_setDefaults(tl.vars.defaults, {
            ease: "none"
          }));
          tl._ease = _parseEase(keyframes.ease || vars.ease || "none");
          var time = 0, a, kf, v;
          if (_isArray(keyframes)) {
            keyframes.forEach(function(frame) {
              return tl.to(parsedTargets, frame, ">");
            });
            tl.duration();
          } else {
            copy = {};
            for (p in keyframes) {
              p === "ease" || p === "easeEach" || _parseKeyframe(p, keyframes[p], copy, keyframes.easeEach);
            }
            for (p in copy) {
              a = copy[p].sort(function(a2, b) {
                return a2.t - b.t;
              });
              time = 0;
              for (i = 0; i < a.length; i++) {
                kf = a[i];
                v = {
                  ease: kf.e,
                  duration: (kf.t - (i ? a[i - 1].t : 0)) / 100 * duration
                };
                v[p] = kf.v;
                tl.to(parsedTargets, v, time);
                time += v.duration;
              }
            }
            tl.duration() < duration && tl.to({}, {
              duration: duration - tl.duration()
            });
          }
        }
        duration || _this3.duration(duration = tl.duration());
      } else {
        _this3.timeline = 0;
      }
      if (overwrite === true && !_suppressOverwrites) {
        _overwritingTween = _assertThisInitialized(_this3);
        _globalTimeline.killTweensOf(parsedTargets);
        _overwritingTween = 0;
      }
      _addToTimeline(parent, _assertThisInitialized(_this3), position);
      vars.reversed && _this3.reverse();
      vars.paused && _this3.paused(true);
      if (immediateRender || !duration && !keyframes && _this3._start === _roundPrecise(parent._time) && _isNotFalse(immediateRender) && _hasNoPausedAncestors(_assertThisInitialized(_this3)) && parent.data !== "nested") {
        _this3._tTime = -_tinyNum;
        _this3.render(Math.max(0, -delay) || 0);
      }
      scrollTrigger && _scrollTrigger(_assertThisInitialized(_this3), scrollTrigger);
      return _this3;
    }
    var _proto3 = Tween2.prototype;
    _proto3.render = function render3(totalTime, suppressEvents, force) {
      var prevTime = this._time, tDur = this._tDur, dur = this._dur, isNegative = totalTime < 0, tTime = totalTime > tDur - _tinyNum && !isNegative ? tDur : totalTime < _tinyNum ? 0 : totalTime, time, pt, iteration, cycleDuration, prevIteration, isYoyo, ratio, timeline2;
      if (!dur) {
        _renderZeroDurationTween(this, totalTime, suppressEvents, force);
      } else if (tTime !== this._tTime || !totalTime || force || !this._initted && this._tTime || this._startAt && this._zTime < 0 !== isNegative || this._lazy) {
        time = tTime;
        timeline2 = this.timeline;
        if (this._repeat) {
          cycleDuration = dur + this._rDelay;
          if (this._repeat < -1 && isNegative) {
            return this.totalTime(cycleDuration * 100 + totalTime, suppressEvents, force);
          }
          time = _roundPrecise(tTime % cycleDuration);
          if (tTime === tDur) {
            iteration = this._repeat;
            time = dur;
          } else {
            prevIteration = _roundPrecise(tTime / cycleDuration);
            iteration = ~~prevIteration;
            if (iteration && iteration === prevIteration) {
              time = dur;
              iteration--;
            } else if (time > dur) {
              time = dur;
            }
          }
          isYoyo = this._yoyo && iteration & 1;
          if (isYoyo) time = dur - time;
          prevIteration = _animationCycle(this._tTime, cycleDuration);
          if (time === prevTime && !force && this._initted && iteration === prevIteration) {
            this._tTime = tTime;
            return this;
          }
          if (iteration !== prevIteration) {
            if (this.vars.repeatRefresh && !isYoyo && !this._lock && time !== cycleDuration && this._initted) {
              this._lock = force = 1;
              this.render(_roundPrecise(cycleDuration * iteration), true).invalidate()._lock = 0;
            }
          }
        }
        if (!this._initted) {
          if (_attemptInitTween(this, isNegative ? totalTime : time, force, suppressEvents, tTime)) {
            this._tTime = 0;
            return this;
          }
          if (prevTime !== this._time && !(force && this.vars.repeatRefresh && iteration !== prevIteration)) {
            return this;
          }
          if (dur !== this._dur) {
            return this.render(totalTime, suppressEvents, force);
          }
        }
        if (this._rEase) {
          var inv = time < prevTime;
          if (inv !== this._inv) {
            var segDur = inv ? prevTime : dur - prevTime;
            this._inv = inv;
            if (this._from) this.ratio = 1 - this.ratio;
            this._invRatio = this.ratio;
            this._invTime = prevTime;
            this._invRecip = segDur ? (inv ? -1 : 1) / segDur : 0;
            this._invScale = inv ? -this.ratio : 1 - this.ratio;
            this._invEase = inv ? this._rEase : this._ease;
          }
          this.ratio = ratio = this._invRatio + this._invScale * this._invEase((time - this._invTime) * this._invRecip);
        } else {
          this.ratio = ratio = this._ease(time / dur);
        }
        if (this._from) this.ratio = ratio = 1 - ratio;
        this._tTime = tTime;
        this._time = time;
        if (!this._act && this._ts) {
          this._act = 1;
          this._lazy = 0;
        }
        if (!prevTime && tTime && !suppressEvents && !prevIteration) {
          _callback(this, "onStart");
          if (this._tTime !== tTime) {
            return this;
          }
        }
        pt = this._pt;
        while (pt) {
          pt.r(ratio, pt.d);
          pt = pt._next;
        }
        timeline2 && timeline2.render(totalTime < 0 ? totalTime : timeline2._dur * timeline2._ease(time / this._dur), suppressEvents, force) || this._startAt && (this._zTime = totalTime);
        if (this._onUpdate && !suppressEvents) {
          isNegative && _rewindStartAt(this, totalTime, suppressEvents, force);
          _callback(this, "onUpdate");
        }
        this._repeat && iteration !== prevIteration && this.vars.onRepeat && !suppressEvents && this.parent && _callback(this, "onRepeat");
        if ((tTime === this._tDur || !tTime) && this._tTime === tTime) {
          isNegative && !this._onUpdate && _rewindStartAt(this, totalTime, true, true);
          (totalTime || !dur) && (tTime === this._tDur && this._ts > 0 || !tTime && this._ts < 0) && _removeFromParent(this, 1);
          if (!suppressEvents && !(isNegative && !prevTime) && (tTime || prevTime || isYoyo)) {
            _callback(this, tTime === tDur ? "onComplete" : "onReverseComplete", true);
            this._prom && !(tTime < tDur && this.timeScale() > 0) && this._prom();
          }
        }
      }
      return this;
    };
    _proto3.targets = function targets() {
      return this._targets;
    };
    _proto3.invalidate = function invalidate(soft) {
      (!soft || !this.vars.runBackwards) && (this._startAt = 0);
      this._pt = this._op = this._onUpdate = this._lazy = this.ratio = 0;
      this._ptLookup = [];
      this.timeline && this.timeline.invalidate(soft);
      return _Animation2.prototype.invalidate.call(this, soft);
    };
    _proto3.resetTo = function resetTo(property, value, start, startIsRelative, skipRecursion) {
      _tickerActive || _ticker.wake();
      this._ts || this.play();
      var time = Math.min(this._dur, (this._dp._time - this._start) * this._ts), ratio;
      this._initted || _initTween(this, time);
      ratio = this._ease(time / this._dur);
      if (_updatePropTweens(this, property, value, start, startIsRelative, ratio, time, skipRecursion)) {
        return this.resetTo(property, value, start, startIsRelative, 1);
      }
      _alignPlayhead(this, 0);
      this.parent || _addLinkedListItem(this._dp, this, "_first", "_last", this._dp._sort ? "_start" : 0);
      return this.render(0);
    };
    _proto3.kill = function kill(targets, vars) {
      if (vars === void 0) {
        vars = "all";
      }
      if (!targets && (!vars || vars === "all")) {
        this._lazy = this._pt = 0;
        this.parent ? _interrupt(this) : this.scrollTrigger && this.scrollTrigger.kill(!!_reverting);
        return this;
      }
      if (this.timeline) {
        var tDur = this.timeline.totalDuration();
        this.timeline.killTweensOf(targets, vars, _overwritingTween && _overwritingTween.vars.overwrite !== true)._first || _interrupt(this);
        this.parent && tDur !== this.timeline.totalDuration() && _setDuration(this, this._dur * this.timeline._tDur / tDur, 0, 1);
        return this;
      }
      var parsedTargets = this._targets, killingTargets = targets ? toArray(targets) : parsedTargets, propTweenLookup = this._ptLookup, firstPT = this._pt, overwrittenProps, curLookup, curOverwriteProps, props, p, pt, i;
      if ((!vars || vars === "all") && _arraysMatch(parsedTargets, killingTargets)) {
        vars === "all" && (this._pt = 0);
        return _interrupt(this);
      }
      overwrittenProps = this._op = this._op || [];
      if (vars !== "all") {
        if (_isString(vars)) {
          p = {};
          _forEachName(vars, function(name) {
            return p[name] = 1;
          });
          vars = p;
        }
        vars = _addAliasesToVars(parsedTargets, vars);
      }
      i = parsedTargets.length;
      while (i--) {
        if (~killingTargets.indexOf(parsedTargets[i])) {
          curLookup = propTweenLookup[i];
          if (vars === "all") {
            overwrittenProps[i] = vars;
            props = curLookup;
            curOverwriteProps = {};
          } else {
            curOverwriteProps = overwrittenProps[i] = overwrittenProps[i] || {};
            props = vars;
          }
          for (p in props) {
            pt = curLookup && curLookup[p];
            if (pt) {
              if (!("kill" in pt.d) || pt.d.kill(p) === true) {
                _removeLinkedListItem(this, pt, "_pt");
              }
              delete curLookup[p];
            }
            if (curOverwriteProps !== "all") {
              curOverwriteProps[p] = 1;
            }
          }
        }
      }
      this._initted && !this._pt && firstPT && _interrupt(this);
      return this;
    };
    Tween2.to = function to(targets, vars) {
      return new Tween2(targets, vars, arguments[2]);
    };
    Tween2.from = function from(targets, vars) {
      return _createTweenType(1, arguments);
    };
    Tween2.delayedCall = function delayedCall(delay, callback, params, scope) {
      return new Tween2(callback, 0, {
        immediateRender: false,
        lazy: false,
        overwrite: false,
        delay,
        onComplete: callback,
        onReverseComplete: callback,
        onCompleteParams: params,
        onReverseCompleteParams: params,
        callbackScope: scope
      });
    };
    Tween2.fromTo = function fromTo(targets, fromVars, toVars) {
      return _createTweenType(2, arguments);
    };
    Tween2.set = function set(targets, vars) {
      vars.duration = 0;
      vars.repeatDelay || (vars.repeat = 0);
      return new Tween2(targets, vars);
    };
    Tween2.killTweensOf = function killTweensOf(targets, props, onlyActive) {
      return _globalTimeline.killTweensOf(targets, props, onlyActive);
    };
    return Tween2;
  })(Animation);
  _setDefaults(Tween.prototype, {
    _targets: [],
    _lazy: 0,
    _startAt: 0,
    _op: 0,
    _onInit: 0
  });
  _forEachName("staggerTo,staggerFrom,staggerFromTo", function(name) {
    Tween[name] = function() {
      var tl = new Timeline(), params = _slice.call(arguments, 0);
      params.splice(name === "staggerFromTo" ? 5 : 4, 0, 0);
      return tl[name].apply(tl, params);
    };
  });
  var _setterPlain = function _setterPlain2(target, property, value) {
    return target[property] = value;
  };
  var _setterFunc = function _setterFunc2(target, property, value) {
    return target[property](value);
  };
  var _setterFuncWithParam = function _setterFuncWithParam2(target, property, value, data) {
    return target[property](data.fp, value);
  };
  var _setterAttribute = function _setterAttribute2(target, property, value) {
    return target.setAttribute(property, value);
  };
  var _getSetter = function _getSetter2(target, property) {
    return _isFunction(target[property]) ? _setterFunc : _isUndefined(target[property]) && target.setAttribute ? _setterAttribute : _setterPlain;
  };
  var _renderPlain = function _renderPlain2(ratio, data) {
    return data.set(data.t, data.p, Math.round((data.s + data.c * ratio) * 1e6) / 1e6, data);
  };
  var _renderBoolean = function _renderBoolean2(ratio, data) {
    return data.set(data.t, data.p, !!(data.s + data.c * ratio), data);
  };
  var _renderComplexString = function _renderComplexString2(ratio, data) {
    var pt = data._pt, s = "";
    if (!ratio && data.b) {
      s = data.b;
    } else if (ratio === 1 && data.e) {
      s = data.e;
    } else {
      while (pt) {
        s = pt.p + (pt.m ? pt.m(pt.s + pt.c * ratio) : Math.round((pt.s + pt.c * ratio) * 1e4) / 1e4) + s;
        pt = pt._next;
      }
      s += data.c;
    }
    data.set(data.t, data.p, s, data);
  };
  var _renderPropTweens = function _renderPropTweens2(ratio, data) {
    var pt = data._pt;
    while (pt) {
      pt.r(ratio, pt.d);
      pt = pt._next;
    }
  };
  var _addPluginModifier = function _addPluginModifier2(modifier, tween, target, property) {
    var pt = this._pt, next;
    while (pt) {
      next = pt._next;
      pt.p === property && pt.modifier(modifier, tween, target);
      pt = next;
    }
  };
  var _killPropTweensOf = function _killPropTweensOf2(property) {
    var pt = this._pt, hasNonDependentRemaining, next;
    while (pt) {
      next = pt._next;
      if (pt.p === property && !pt.op || pt.op === property) {
        _removeLinkedListItem(this, pt, "_pt");
      } else if (!pt.dep) {
        hasNonDependentRemaining = 1;
      }
      pt = next;
    }
    return !hasNonDependentRemaining;
  };
  var _setterWithModifier = function _setterWithModifier2(target, property, value, data) {
    data.mSet(target, property, data.m.call(data.tween, value, data.mt), data);
  };
  var _sortPropTweensByPriority = function _sortPropTweensByPriority2(parent) {
    var pt = parent._pt, next, pt2, first, last;
    while (pt) {
      next = pt._next;
      pt2 = first;
      while (pt2 && pt2.pr > pt.pr) {
        pt2 = pt2._next;
      }
      if (pt._prev = pt2 ? pt2._prev : last) {
        pt._prev._next = pt;
      } else {
        first = pt;
      }
      if (pt._next = pt2) {
        pt2._prev = pt;
      } else {
        last = pt;
      }
      pt = next;
    }
    parent._pt = first;
  };
  var PropTween = /* @__PURE__ */ (function() {
    function PropTween2(next, target, prop, start, change, renderer, data, setter, priority) {
      this.t = target;
      this.s = start;
      this.c = change;
      this.p = prop;
      this.r = renderer || _renderPlain;
      this.d = data || this;
      this.set = setter || _setterPlain;
      this.pr = priority || 0;
      this._next = next;
      if (next) {
        next._prev = this;
      }
    }
    var _proto4 = PropTween2.prototype;
    _proto4.modifier = function modifier(func, tween, target) {
      this.mSet = this.mSet || this.set;
      this.set = _setterWithModifier;
      this.m = func;
      this.mt = target;
      this.tween = tween;
    };
    return PropTween2;
  })();
  _forEachName(_callbackNames + "parent,duration,ease,delay,overwrite,runBackwards,startAt,yoyo,immediateRender,repeat,repeatDelay,data,paused,reversed,lazy,callbackScope,stringFilter,id,yoyoEase,stagger,inherit,repeatRefresh,keyframes,autoRevert,scrollTrigger,easeReverse", function(name) {
    return _reservedProps[name] = 1;
  });
  _globals.TweenMax = _globals.TweenLite = Tween;
  _globals.TimelineLite = _globals.TimelineMax = Timeline;
  _globalTimeline = new Timeline({
    sortChildren: false,
    defaults: _defaults,
    autoRemoveChildren: true,
    id: "root",
    smoothChildTiming: true
  });
  _config.stringFilter = _colorStringFilter;
  var _media = [];
  var _listeners = {};
  var _emptyArray = [];
  var _lastMediaTime = 0;
  var _contextID = 0;
  var _dispatch = function _dispatch2(type) {
    return (_listeners[type] || _emptyArray).map(function(f) {
      return f();
    });
  };
  var _onMediaChange = function _onMediaChange2() {
    var time = Date.now(), matches = [];
    if (time - _lastMediaTime > 2) {
      _dispatch("matchMediaInit");
      _media.forEach(function(c) {
        var queries = c.queries, conditions = c.conditions, match, p, anyMatch, toggled;
        for (p in queries) {
          match = _win.matchMedia(queries[p]).matches;
          match && (anyMatch = 1);
          if (match !== conditions[p]) {
            conditions[p] = match;
            toggled = 1;
          }
        }
        if (toggled) {
          c.revert();
          anyMatch && matches.push(c);
        }
      });
      _dispatch("matchMediaRevert");
      matches.forEach(function(c) {
        return c.onMatch(c, function(func) {
          return c.add(null, func);
        });
      });
      _lastMediaTime = time;
      _dispatch("matchMedia");
    }
  };
  var Context = /* @__PURE__ */ (function() {
    function Context2(func, scope) {
      this.selector = scope && selector(scope);
      this.data = [];
      this._r = [];
      this.isReverted = false;
      this.id = _contextID++;
      func && this.add(func);
    }
    var _proto5 = Context2.prototype;
    _proto5.add = function add(name, func, scope) {
      if (_isFunction(name)) {
        scope = func;
        func = name;
        name = _isFunction;
      }
      var self = this, f = function f2() {
        var prev = _context, prevSelector = self.selector, result;
        prev && prev !== self && prev.data.push(self);
        scope && (self.selector = selector(scope));
        _context = self;
        result = func.apply(self, arguments);
        _isFunction(result) && self._r.push(result);
        _context = prev;
        self.selector = prevSelector;
        self.isReverted = false;
        return result;
      };
      self.last = f;
      return name === _isFunction ? f(self, function(func2) {
        return self.add(null, func2);
      }) : name ? self[name] = f : f;
    };
    _proto5.ignore = function ignore(func) {
      var prev = _context;
      _context = null;
      func(this);
      _context = prev;
    };
    _proto5.getTweens = function getTweens() {
      var a = [];
      this.data.forEach(function(e) {
        return e instanceof Context2 ? a.push.apply(a, e.getTweens()) : e instanceof Tween && !(e.parent && e.parent.data === "nested") && a.push(e);
      });
      return a;
    };
    _proto5.clear = function clear() {
      this._r.length = this.data.length = 0;
    };
    _proto5.kill = function kill(revert, matchMedia2) {
      var _this4 = this;
      if (revert) {
        (function() {
          var tweens = _this4.getTweens(), i2 = _this4.data.length, t;
          while (i2--) {
            t = _this4.data[i2];
            if (t.data === "isFlip") {
              t.revert();
              t.getChildren(true, true, false).forEach(function(tween) {
                return tweens.splice(tweens.indexOf(tween), 1);
              });
            }
          }
          tweens.map(function(t2) {
            return {
              g: t2._dur || t2._delay || t2._sat && !t2._sat.vars.immediateRender ? t2.globalTime(0) : -Infinity,
              t: t2
            };
          }).sort(function(a, b) {
            return b.g - a.g || -Infinity;
          }).forEach(function(o) {
            return o.t.revert(revert);
          });
          i2 = _this4.data.length;
          while (i2--) {
            t = _this4.data[i2];
            if (t instanceof Timeline) {
              if (t.data !== "nested") {
                t.scrollTrigger && t.scrollTrigger.revert();
                t.kill();
              }
            } else {
              !(t instanceof Tween) && t.revert && t.revert(revert);
            }
          }
          _this4._r.forEach(function(f) {
            return f(revert, _this4);
          });
          _this4.isReverted = true;
        })();
      } else {
        this.data.forEach(function(e) {
          return e.kill && e.kill();
        });
      }
      this.clear();
      if (matchMedia2) {
        var i = _media.length;
        while (i--) {
          _media[i].id === this.id && _media.splice(i, 1);
        }
        this._mqs && this._mqs.forEach(function(mq) {
          return mq.removeListener ? mq.removeListener(_onMediaChange) : mq.removeEventListener("change", _onMediaChange);
        });
        this._mqs = null;
      }
    };
    _proto5.revert = function revert(config3) {
      this.kill(config3 || {});
    };
    return Context2;
  })();
  var MatchMedia = /* @__PURE__ */ (function() {
    function MatchMedia2(scope) {
      this.contexts = [];
      this.scope = scope;
      _context && _context.data.push(this);
    }
    var _proto6 = MatchMedia2.prototype;
    _proto6.add = function add(conditions, func, scope) {
      _isObject(conditions) || (conditions = {
        matches: conditions
      });
      var context3 = new Context(0, scope || this.scope), cond = context3.conditions = {}, mq, p, active;
      _context && !context3.selector && (context3.selector = _context.selector);
      this.contexts.push(context3);
      func = context3.add("onMatch", func);
      context3.queries = conditions;
      for (p in conditions) {
        if (p === "all") {
          active = 1;
        } else {
          mq = _win.matchMedia(conditions[p]);
          if (mq) {
            _media.indexOf(context3) < 0 && _media.push(context3);
            (cond[p] = mq.matches) && (active = 1);
            mq.addListener ? mq.addListener(_onMediaChange) : mq.addEventListener("change", _onMediaChange);
            (context3._mqs || (context3._mqs = [])).push(mq);
          }
        }
      }
      active && func(context3, function(f) {
        return context3.add(null, f);
      });
      return this;
    };
    _proto6.revert = function revert(config3) {
      this.kill(config3 || {});
    };
    _proto6.kill = function kill(revert) {
      this.contexts.forEach(function(c) {
        return c.kill(revert, true);
      });
    };
    return MatchMedia2;
  })();
  var _gsap = {
    registerPlugin: function registerPlugin() {
      for (var _len2 = arguments.length, args = new Array(_len2), _key2 = 0; _key2 < _len2; _key2++) {
        args[_key2] = arguments[_key2];
      }
      args.forEach(function(config3) {
        return _createPlugin(config3);
      });
    },
    timeline: function timeline(vars) {
      return new Timeline(vars);
    },
    getTweensOf: function getTweensOf(targets, onlyActive) {
      return _globalTimeline.getTweensOf(targets, onlyActive);
    },
    getProperty: function getProperty(target, property, unit, uncache) {
      _isString(target) && (target = toArray(target)[0]);
      var getter = _getCache(target || {}).get, format = unit ? _passThrough : _numericIfPossible;
      unit === "native" && (unit = "");
      return !target ? target : !property ? function(property2, unit2, uncache2) {
        return format((_plugins[property2] && _plugins[property2].get || getter)(target, property2, unit2, uncache2));
      } : format((_plugins[property] && _plugins[property].get || getter)(target, property, unit, uncache));
    },
    quickSetter: function quickSetter(target, property, unit) {
      target = toArray(target);
      if (target.length > 1) {
        var setters = target.map(function(t) {
          return gsap.quickSetter(t, property, unit);
        }), l = setters.length;
        return function(value) {
          var i = l;
          while (i--) {
            setters[i](value);
          }
        };
      }
      target = target[0] || {};
      var Plugin = _plugins[property], cache = _getCache(target), p = cache.harness && (cache.harness.aliases || {})[property] || property, setter = Plugin ? function(value) {
        var p2 = new Plugin();
        _quickTween._pt = 0;
        p2.init(target, unit ? value + unit : value, _quickTween, 0, [target]);
        p2.render(1, p2);
        _quickTween._pt && _renderPropTweens(1, _quickTween);
      } : cache.set(target, p);
      return Plugin ? setter : function(value) {
        return setter(target, p, unit ? value + unit : value, cache, 1);
      };
    },
    quickTo: function quickTo(target, property, vars) {
      var _setDefaults22;
      var tween = gsap.to(target, _setDefaults((_setDefaults22 = {}, _setDefaults22[property] = "+=0.1", _setDefaults22.paused = true, _setDefaults22.stagger = 0, _setDefaults22), vars || {})), func = function func2(value, start, startIsRelative) {
        return tween.resetTo(property, value, start, startIsRelative);
      };
      func.tween = tween;
      return func;
    },
    isTweening: function isTweening(targets) {
      return _globalTimeline.getTweensOf(targets, true).length > 0;
    },
    defaults: function defaults(value) {
      value && value.ease && (value.ease = _parseEase(value.ease, _defaults.ease));
      return _mergeDeep(_defaults, value || {});
    },
    config: function config2(value) {
      return _mergeDeep(_config, value || {});
    },
    registerEffect: function registerEffect(_ref3) {
      var name = _ref3.name, effect = _ref3.effect, plugins = _ref3.plugins, defaults2 = _ref3.defaults, extendTimeline = _ref3.extendTimeline;
      (plugins || "").split(",").forEach(function(pluginName) {
        return pluginName && !_plugins[pluginName] && !_globals[pluginName] && _warn(name + " effect requires " + pluginName + " plugin.");
      });
      _effects[name] = function(targets, vars, tl) {
        return effect(toArray(targets), _setDefaults(vars || {}, defaults2), tl);
      };
      if (extendTimeline) {
        Timeline.prototype[name] = function(targets, vars, position) {
          return this.add(_effects[name](targets, _isObject(vars) ? vars : (position = vars) && {}, this), position);
        };
      }
    },
    registerEase: function registerEase(name, ease) {
      _easeMap[name] = _parseEase(ease);
    },
    parseEase: function parseEase(ease, defaultEase) {
      return arguments.length ? _parseEase(ease, defaultEase) : _easeMap;
    },
    getById: function getById(id) {
      return _globalTimeline.getById(id);
    },
    exportRoot: function exportRoot(vars, includeDelayedCalls) {
      if (vars === void 0) {
        vars = {};
      }
      var tl = new Timeline(vars), child, next;
      tl.smoothChildTiming = _isNotFalse(vars.smoothChildTiming);
      _globalTimeline.remove(tl);
      tl._dp = 0;
      tl._time = tl._tTime = _globalTimeline._time;
      child = _globalTimeline._first;
      while (child) {
        next = child._next;
        if (includeDelayedCalls || !(!child._dur && child instanceof Tween && child.vars.onComplete === child._targets[0])) {
          _addToTimeline(tl, child, child._start - child._delay);
        }
        child = next;
      }
      _addToTimeline(_globalTimeline, tl, 0);
      return tl;
    },
    context: function context(func, scope) {
      return func ? new Context(func, scope) : _context;
    },
    matchMedia: function matchMedia(scope) {
      return new MatchMedia(scope);
    },
    matchMediaRefresh: function matchMediaRefresh() {
      return _media.forEach(function(c) {
        var cond = c.conditions, found, p;
        for (p in cond) {
          if (cond[p]) {
            cond[p] = false;
            found = 1;
          }
        }
        found && c.revert();
      }) || _onMediaChange();
    },
    addEventListener: function addEventListener(type, callback) {
      var a = _listeners[type] || (_listeners[type] = []);
      ~a.indexOf(callback) || a.push(callback);
    },
    removeEventListener: function removeEventListener(type, callback) {
      var a = _listeners[type], i = a && a.indexOf(callback);
      i >= 0 && a.splice(i, 1);
    },
    utils: {
      wrap,
      wrapYoyo,
      distribute,
      random,
      snap,
      normalize,
      getUnit,
      clamp,
      splitColor,
      toArray,
      selector,
      mapRange,
      pipe,
      unitize,
      interpolate,
      shuffle
    },
    install: _install,
    effects: _effects,
    ticker: _ticker,
    updateRoot: Timeline.updateRoot,
    plugins: _plugins,
    globalTimeline: _globalTimeline,
    core: {
      PropTween,
      globals: _addGlobal,
      Tween,
      Timeline,
      Animation,
      getCache: _getCache,
      _removeLinkedListItem,
      reverting: function reverting() {
        return _reverting;
      },
      context: function context2(toAdd) {
        if (toAdd && _context) {
          _context.data.push(toAdd);
          toAdd._ctx = _context;
        }
        return _context;
      },
      suppressOverwrites: function suppressOverwrites(value) {
        return _suppressOverwrites = value;
      }
    }
  };
  _forEachName("to,from,fromTo,delayedCall,set,killTweensOf", function(name) {
    return _gsap[name] = Tween[name];
  });
  _ticker.add(Timeline.updateRoot);
  _quickTween = _gsap.to({}, {
    duration: 0
  });
  var _getPluginPropTween = function _getPluginPropTween2(plugin, prop) {
    var pt = plugin._pt;
    while (pt && pt.p !== prop && pt.op !== prop && pt.fp !== prop) {
      pt = pt._next;
    }
    return pt;
  };
  var _addModifiers = function _addModifiers2(tween, modifiers) {
    var targets = tween._targets, p, i, pt;
    for (p in modifiers) {
      i = targets.length;
      while (i--) {
        pt = tween._ptLookup[i][p];
        if (pt && (pt = pt.d)) {
          if (pt._pt) {
            pt = _getPluginPropTween(pt, p);
          }
          pt && pt.modifier && pt.modifier(modifiers[p], tween, targets[i], p);
        }
      }
    }
  };
  var _buildModifierPlugin = function _buildModifierPlugin2(name, modifier) {
    return {
      name,
      headless: 1,
      rawVars: 1,
      //don't pre-process function-based values or "random()" strings.
      init: function init4(target, vars, tween) {
        tween._onInit = function(tween2) {
          var temp, p;
          if (_isString(vars)) {
            temp = {};
            _forEachName(vars, function(name2) {
              return temp[name2] = 1;
            });
            vars = temp;
          }
          if (modifier) {
            temp = {};
            for (p in vars) {
              temp[p] = modifier(vars[p]);
            }
            vars = temp;
          }
          _addModifiers(tween2, vars);
        };
      }
    };
  };
  var gsap = _gsap.registerPlugin({
    name: "attr",
    init: function init(target, vars, tween, index, targets) {
      var p, pt, v;
      this.tween = tween;
      for (p in vars) {
        v = target.getAttribute(p) || "";
        pt = this.add(target, "setAttribute", (v || 0) + "", vars[p], index, targets, 0, 0, p);
        pt.op = p;
        pt.b = v;
        this._props.push(p);
      }
    },
    render: function render(ratio, data) {
      var pt = data._pt;
      while (pt) {
        _reverting ? pt.set(pt.t, pt.p, pt.b, pt) : pt.r(ratio, pt.d);
        pt = pt._next;
      }
    }
  }, {
    name: "endArray",
    headless: 1,
    init: function init2(target, value) {
      var i = value.length;
      while (i--) {
        this.add(target, i, target[i] || 0, value[i], 0, 0, 0, 0, 0, 1);
      }
    }
  }, _buildModifierPlugin("roundProps", _roundModifier), _buildModifierPlugin("modifiers"), _buildModifierPlugin("snap", snap)) || _gsap;
  Tween.version = Timeline.version = gsap.version = "3.15.1";
  _coreReady = 1;
  _windowExists() && _wake();
  var Power0 = _easeMap.Power0;
  var Power1 = _easeMap.Power1;
  var Power2 = _easeMap.Power2;
  var Power3 = _easeMap.Power3;
  var Power4 = _easeMap.Power4;
  var Linear = _easeMap.Linear;
  var Quad = _easeMap.Quad;
  var Cubic = _easeMap.Cubic;
  var Quart = _easeMap.Quart;
  var Quint = _easeMap.Quint;
  var Strong = _easeMap.Strong;
  var Elastic = _easeMap.Elastic;
  var Back = _easeMap.Back;
  var SteppedEase = _easeMap.SteppedEase;
  var Bounce = _easeMap.Bounce;
  var Sine = _easeMap.Sine;
  var Expo = _easeMap.Expo;
  var Circ = _easeMap.Circ;

  // ../home/sandbox/node_modules/gsap/CSSPlugin.js
  var _win2;
  var _doc2;
  var _docElement;
  var _pluginInitted;
  var _tempDiv;
  var _tempDivStyler;
  var _recentSetterPlugin;
  var _reverting2;
  var _windowExists3 = function _windowExists4() {
    return typeof window !== "undefined";
  };
  var _transformProps = {};
  var _RAD2DEG = 180 / Math.PI;
  var _DEG2RAD = Math.PI / 180;
  var _atan2 = Math.atan2;
  var _bigNum2 = 1e8;
  var _capsExp = /([A-Z])/g;
  var _horizontalExp = /(left|right|width|margin|padding|x)/i;
  var _complexExp = /[\s,\(]\S/;
  var _propertyAliases = {
    autoAlpha: "opacity,visibility",
    scale: "scaleX,scaleY",
    alpha: "opacity"
  };
  var _renderCSSProp = function _renderCSSProp2(ratio, data) {
    return data.set(data.t, data.p, Math.round((data.s + data.c * ratio) * 1e4) / 1e4 + data.u, data);
  };
  var _renderPropWithEnd = function _renderPropWithEnd2(ratio, data) {
    return data.set(data.t, data.p, ratio === 1 ? data.e : Math.round((data.s + data.c * ratio) * 1e4) / 1e4 + data.u, data);
  };
  var _renderCSSPropWithBeginning = function _renderCSSPropWithBeginning2(ratio, data) {
    return data.set(data.t, data.p, ratio ? Math.round((data.s + data.c * ratio) * 1e4) / 1e4 + data.u : data.b, data);
  };
  var _renderCSSPropWithBeginningAndEnd = function _renderCSSPropWithBeginningAndEnd2(ratio, data) {
    return data.set(data.t, data.p, ratio === 1 ? data.e : ratio ? Math.round((data.s + data.c * ratio) * 1e4) / 1e4 + data.u : data.b, data);
  };
  var _renderRoundedCSSProp = function _renderRoundedCSSProp2(ratio, data) {
    var value = data.s + data.c * ratio;
    data.set(data.t, data.p, ~~(value + (value < 0 ? -0.5 : 0.5)) + data.u, data);
  };
  var _renderNonTweeningValue = function _renderNonTweeningValue2(ratio, data) {
    return data.set(data.t, data.p, ratio ? data.e : data.b, data);
  };
  var _renderNonTweeningValueOnlyAtEnd = function _renderNonTweeningValueOnlyAtEnd2(ratio, data) {
    return data.set(data.t, data.p, ratio !== 1 ? data.b : data.e, data);
  };
  var _setterCSSStyle = function _setterCSSStyle2(target, property, value) {
    return target.style[property] = value;
  };
  var _setterCSSProp = function _setterCSSProp2(target, property, value) {
    return target.style.setProperty(property, value);
  };
  var _setterTransform = function _setterTransform2(target, property, value) {
    return target._gsap[property] = value;
  };
  var _setterScale = function _setterScale2(target, property, value) {
    return target._gsap.scaleX = target._gsap.scaleY = value;
  };
  var _setterScaleWithRender = function _setterScaleWithRender2(target, property, value, data, ratio) {
    var cache = target._gsap;
    cache.scaleX = cache.scaleY = value;
    cache.renderTransform(ratio, cache);
  };
  var _setterTransformWithRender = function _setterTransformWithRender2(target, property, value, data, ratio) {
    var cache = target._gsap;
    cache[property] = value;
    cache.renderTransform(ratio, cache);
  };
  var _transformProp = "transform";
  var _transformOriginProp = _transformProp + "Origin";
  var _saveStyle = function _saveStyle2(property, isNotCSS) {
    var _this = this;
    var target = this.target, style = target.style, cache = target._gsap;
    if (property in _transformProps && style) {
      this.tfm = this.tfm || {};
      if (property !== "transform") {
        property = _propertyAliases[property] || property;
        ~property.indexOf(",") ? property.split(",").forEach(function(a) {
          return _this.tfm[a] = _get(target, a);
        }) : this.tfm[property] = cache.x ? cache[property] : _get(target, property);
        property === _transformOriginProp && (this.tfm.zOrigin = cache.zOrigin);
      } else {
        return _propertyAliases.transform.split(",").forEach(function(p) {
          return _saveStyle2.call(_this, p, isNotCSS);
        });
      }
      if (this.props.indexOf(_transformProp) >= 0) {
        return;
      }
      if (cache.svg) {
        this.svgo = target.getAttribute("data-svg-origin");
        this.props.push(_transformOriginProp, isNotCSS, "");
      }
      property = _transformProp;
    }
    (style || isNotCSS) && this.props.push(property, isNotCSS, style[property]);
  };
  var _removeIndependentTransforms = function _removeIndependentTransforms2(style) {
    if (style.translate) {
      style.removeProperty("translate");
      style.removeProperty("scale");
      style.removeProperty("rotate");
    }
  };
  var _revertStyle = function _revertStyle2() {
    var props = this.props, target = this.target, style = target.style, cache = target._gsap, i, p;
    for (i = 0; i < props.length; i += 3) {
      if (!props[i + 1]) {
        props[i + 2] ? style[props[i]] = props[i + 2] : style.removeProperty(props[i].substr(0, 2) === "--" ? props[i] : props[i].replace(_capsExp, "-$1").toLowerCase());
      } else if (props[i + 1] === 2) {
        target[props[i]](props[i + 2]);
      } else {
        target[props[i]] = props[i + 2];
      }
    }
    if (this.tfm) {
      for (p in this.tfm) {
        cache[p] = this.tfm[p];
      }
      if (cache.svg) {
        cache.renderTransform();
        target.setAttribute("data-svg-origin", this.svgo || "");
      }
      i = _reverting2();
      if ((!i || !i.isStart) && !style[_transformProp]) {
        _removeIndependentTransforms(style);
        if (cache.zOrigin && style[_transformOriginProp]) {
          style[_transformOriginProp] += " " + cache.zOrigin + "px";
          cache.zOrigin = 0;
          cache.renderTransform();
        }
        cache.uncache = 1;
      }
    }
  };
  var _getStyleSaver = function _getStyleSaver2(target, properties) {
    var saver = {
      target,
      props: [],
      revert: _revertStyle,
      save: _saveStyle
    };
    target._gsap || gsap.core.getCache(target);
    properties && target.style && target.nodeType && properties.split(",").forEach(function(p) {
      return saver.save(p);
    });
    return saver;
  };
  var _supports3D;
  var _createElement = function _createElement2(type, ns) {
    var e = _doc2.createElementNS ? _doc2.createElementNS((ns || "http://www.w3.org/1999/xhtml").replace(/^https/, "http"), type) : _doc2.createElement(type);
    return e && e.style ? e : _doc2.createElement(type);
  };
  var _getComputedProperty = function _getComputedProperty2(target, property, skipPrefixFallback) {
    var cs = getComputedStyle(target);
    return cs[property] || cs.getPropertyValue(property.replace(_capsExp, "-$1").toLowerCase()) || cs.getPropertyValue(property) || !skipPrefixFallback && _getComputedProperty2(target, _checkPropPrefix(property) || property, 1) || "";
  };
  var _prefixes = "O,Moz,ms,Ms,Webkit".split(",");
  var _checkPropPrefix = function _checkPropPrefix2(property, element, preferPrefix) {
    var e = element || _tempDiv, s = e.style, i = 5;
    if (property in s && !preferPrefix) {
      return property;
    }
    property = property.charAt(0).toUpperCase() + property.substr(1);
    while (i-- && !(_prefixes[i] + property in s)) {
    }
    return i < 0 ? null : (i === 3 ? "ms" : i >= 0 ? _prefixes[i] : "") + property;
  };
  var _initCore = function _initCore2() {
    if (_windowExists3() && window.document) {
      _win2 = window;
      _doc2 = _win2.document;
      _docElement = _doc2.documentElement;
      _tempDiv = _createElement("div") || {
        style: {}
      };
      _tempDivStyler = _createElement("div");
      _transformProp = _checkPropPrefix(_transformProp);
      _transformOriginProp = _transformProp + "Origin";
      _tempDiv.style.cssText = "border-width:0;line-height:0;position:absolute;padding:0";
      _supports3D = !!_checkPropPrefix("perspective");
      _reverting2 = gsap.core.reverting;
      _pluginInitted = 1;
    }
  };
  var _getReparentedCloneBBox = function _getReparentedCloneBBox2(target) {
    var owner = target.ownerSVGElement, svg = _createElement("svg", owner && owner.getAttribute("xmlns") || "http://www.w3.org/2000/svg"), clone = target.cloneNode(true), bbox;
    clone.style.display = "block";
    svg.appendChild(clone);
    _docElement.appendChild(svg);
    try {
      bbox = clone.getBBox();
    } catch (e) {
    }
    svg.removeChild(clone);
    _docElement.removeChild(svg);
    return bbox;
  };
  var _getAttributeFallbacks = function _getAttributeFallbacks2(target, attributesArray) {
    var i = attributesArray.length;
    while (i--) {
      if (target.hasAttribute(attributesArray[i])) {
        return target.getAttribute(attributesArray[i]);
      }
    }
  };
  var _getBBox = function _getBBox2(target) {
    var bounds, cloned;
    try {
      bounds = target.getBBox();
    } catch (error) {
      bounds = _getReparentedCloneBBox(target);
      cloned = 1;
    }
    bounds && (bounds.width || bounds.height) || cloned || (bounds = _getReparentedCloneBBox(target));
    return bounds && !bounds.width && !bounds.x && !bounds.y ? {
      x: +_getAttributeFallbacks(target, ["x", "cx", "x1"]) || 0,
      y: +_getAttributeFallbacks(target, ["y", "cy", "y1"]) || 0,
      width: 0,
      height: 0
    } : bounds;
  };
  var _isSVG = function _isSVG2(e) {
    return !!(e.getCTM && (!e.parentNode || e.ownerSVGElement) && _getBBox(e));
  };
  var _removeProperty = function _removeProperty2(target, property) {
    if (property) {
      var style = target.style, first2Chars;
      if (property in _transformProps && property !== _transformOriginProp) {
        property = _transformProp;
      }
      if (style.removeProperty) {
        first2Chars = property.substr(0, 2);
        if (first2Chars === "ms" || property.substr(0, 6) === "webkit") {
          property = "-" + property;
        }
        style.removeProperty(first2Chars === "--" ? property : property.replace(_capsExp, "-$1").toLowerCase());
      } else {
        style.removeAttribute(property);
      }
    }
  };
  var _addNonTweeningPT = function _addNonTweeningPT2(plugin, target, property, beginning, end, onlySetAtEnd) {
    var pt = new PropTween(plugin._pt, target, property, 0, 1, onlySetAtEnd ? _renderNonTweeningValueOnlyAtEnd : _renderNonTweeningValue);
    plugin._pt = pt;
    pt.b = beginning;
    pt.e = end;
    plugin._props.push(property);
    return pt;
  };
  var _nonConvertibleUnits = {
    deg: 1,
    rad: 1,
    turn: 1
  };
  var _nonStandardLayouts = {
    grid: 1,
    flex: 1
  };
  var _convertToUnit = function _convertToUnit2(target, property, value, unit) {
    var curValue = parseFloat(value) || 0, curUnit = (value + "").trim().substr((curValue + "").length) || "px", style = _tempDiv.style, horizontal = _horizontalExp.test(property), isRootSVG = target.tagName.toLowerCase() === "svg", measureProperty = (isRootSVG ? "client" : "offset") + (horizontal ? "Width" : "Height"), amount = 100, toPixels = unit === "px", toPercent = unit === "%", px, parent, cache, isSVG;
    if (unit === curUnit || !curValue || _nonConvertibleUnits[unit] || _nonConvertibleUnits[curUnit]) {
      return curValue;
    }
    curUnit !== "px" && !toPixels && (curValue = _convertToUnit2(target, property, value, "px"));
    isSVG = target.getCTM && _isSVG(target);
    if ((toPercent || curUnit === "%") && (_transformProps[property] || ~property.indexOf("adius"))) {
      px = isSVG ? target.getBBox()[horizontal ? "width" : "height"] : target[measureProperty];
      return _round(toPercent ? curValue / px * amount : curValue / 100 * px);
    }
    style[horizontal ? "width" : "height"] = amount + (toPixels ? curUnit : unit);
    parent = unit !== "rem" && ~property.indexOf("adius") || unit === "em" && target.appendChild && !isRootSVG ? target : target.parentNode;
    if (isSVG) {
      parent = (target.ownerSVGElement || {}).parentNode;
    }
    if (!parent || parent === _doc2 || !parent.appendChild) {
      parent = _doc2.body;
    }
    cache = parent._gsap;
    if (cache && toPercent && cache.width && horizontal && cache.time === _ticker.time && !cache.uncache) {
      return _round(curValue / cache.width * amount);
    } else {
      if (toPercent && (property === "height" || property === "width")) {
        var v = target.style[property];
        target.style[property] = amount + unit;
        px = target[measureProperty];
        v ? target.style[property] = v : _removeProperty(target, property);
      } else {
        (toPercent || curUnit === "%") && !_nonStandardLayouts[_getComputedProperty(parent, "display")] && (style.position = _getComputedProperty(target, "position"));
        parent === target && (style.position = "static");
        parent.appendChild(_tempDiv);
        px = _tempDiv[measureProperty];
        parent.removeChild(_tempDiv);
        style.position = "absolute";
      }
      if (horizontal && toPercent) {
        cache = _getCache(parent);
        cache.time = _ticker.time;
        cache.width = parent[measureProperty];
      }
    }
    return _round(toPixels ? px * curValue / amount : px && curValue ? amount / px * curValue : 0);
  };
  var _get = function _get2(target, property, unit, uncache) {
    var value;
    _pluginInitted || _initCore();
    if (property in _propertyAliases && property !== "transform") {
      property = _propertyAliases[property];
      if (~property.indexOf(",")) {
        property = property.split(",")[0];
      }
    }
    if (_transformProps[property] && property !== "transform") {
      value = _parseTransform(target, uncache);
      value = property !== "transformOrigin" ? value[property] : value.svg ? value.origin : _firstTwoOnly(_getComputedProperty(target, _transformOriginProp)) + " " + value.zOrigin + "px";
    } else {
      value = target.style[property];
      if (!value || value === "auto" || uncache || ~(value + "").indexOf("calc(")) {
        value = _specialProps[property] && _specialProps[property](target, property, unit) || _getComputedProperty(target, property) || _getProperty(target, property) || (property === "opacity" ? 1 : 0);
      }
    }
    return unit && !~(value + "").trim().indexOf(" ") ? _convertToUnit(target, property, value, unit) + unit : value;
  };
  var _tweenComplexCSSString = function _tweenComplexCSSString2(target, prop, start, end) {
    if (!start || start === "none") {
      var p = _checkPropPrefix(prop, target, 1), s = p && _getComputedProperty(target, p, 1);
      if (s && s !== start) {
        prop = p;
        start = s;
      } else if (prop === "borderColor") {
        start = _getComputedProperty(target, "borderTopColor");
      }
    }
    var pt = new PropTween(this._pt, target.style, prop, 0, 1, _renderComplexString), index = 0, matchIndex = 0, a, result, startValues, startNum, color, startValue, endValue, endNum, chunk, endUnit, startUnit, endValues;
    pt.b = start;
    pt.e = end;
    start += "";
    end += "";
    if (end.substring(0, 6) === "var(--") {
      end = _getComputedProperty(target, end.substring(4, end.indexOf(")")));
    }
    if (end === "auto") {
      startValue = target.style[prop];
      target.style[prop] = end;
      end = _getComputedProperty(target, prop) || end;
      startValue ? target.style[prop] = startValue : _removeProperty(target, prop);
    }
    a = [start, end];
    _colorStringFilter(a);
    start = a[0];
    end = a[1];
    startValues = start.match(_numWithUnitExp) || [];
    endValues = end.match(_numWithUnitExp) || [];
    if (endValues.length) {
      while (result = _numWithUnitExp.exec(end)) {
        endValue = result[0];
        chunk = end.substring(index, result.index);
        if (color) {
          color = (color + 1) % 5;
        } else if (chunk.substr(-5) === "rgba(" || chunk.substr(-5) === "hsla(") {
          color = 1;
        }
        if (endValue !== (startValue = startValues[matchIndex++] || "")) {
          startNum = parseFloat(startValue) || 0;
          startUnit = startValue.substr((startNum + "").length);
          endValue.charAt(1) === "=" && (endValue = _parseRelative(startNum, endValue) + startUnit);
          endNum = parseFloat(endValue);
          endUnit = endValue.substr((endNum + "").length);
          index = _numWithUnitExp.lastIndex - endUnit.length;
          if (!endUnit) {
            endUnit = endUnit || _config.units[prop] || startUnit;
            if (index === end.length) {
              end += endUnit;
              pt.e += endUnit;
            }
          }
          if (startUnit !== endUnit) {
            startNum = _convertToUnit(target, prop, startValue, endUnit) || 0;
          }
          pt._pt = {
            _next: pt._pt,
            p: chunk || matchIndex === 1 ? chunk : ",",
            //note: SVG spec allows omission of comma/space when a negative sign is wedged between two numbers, like 2.5-5.3 instead of 2.5,-5.3 but when tweening, the negative value may switch to positive, so we insert the comma just in case.
            s: startNum,
            c: endNum - startNum,
            m: color && color < 4 || prop === "zIndex" ? Math.round : 0
          };
        }
      }
      pt.c = index < end.length ? end.substring(index, end.length) : "";
    } else {
      pt.r = prop === "display" && end === "none" ? _renderNonTweeningValueOnlyAtEnd : _renderNonTweeningValue;
    }
    _relExp.test(end) && (pt.e = 0);
    this._pt = pt;
    return pt;
  };
  var _keywordToPercent = {
    top: "0%",
    bottom: "100%",
    left: "0%",
    right: "100%",
    center: "50%"
  };
  var _convertKeywordsToPercentages = function _convertKeywordsToPercentages2(value) {
    var split = value.split(" "), x = split[0], y = split[1] || "50%";
    if (x === "top" || x === "bottom" || y === "left" || y === "right") {
      value = x;
      x = y;
      y = value;
    }
    split[0] = _keywordToPercent[x] || x;
    split[1] = _keywordToPercent[y] || y;
    return split.join(" ");
  };
  var _renderClearProps = function _renderClearProps2(ratio, data) {
    if (data.tween && data.tween._time === data.tween._dur) {
      var target = data.t, style = target.style, props = data.u, cache = target._gsap, prop, clearTransforms, i;
      if (props === "all" || props === true) {
        style.cssText = "";
        clearTransforms = 1;
      } else {
        props = props.split(",");
        i = props.length;
        while (--i > -1) {
          prop = props[i];
          if (_transformProps[prop]) {
            clearTransforms = 1;
            prop = prop === "transformOrigin" ? _transformOriginProp : _transformProp;
          }
          _removeProperty(target, prop);
        }
      }
      if (clearTransforms) {
        _removeProperty(target, _transformProp);
        if (cache) {
          cache.svg && target.removeAttribute("transform");
          style.scale = style.rotate = style.translate = "none";
          _parseTransform(target, 1);
          cache.uncache = 1;
          _removeIndependentTransforms(style);
        }
      }
    }
  };
  var _specialProps = {
    clearProps: function clearProps(plugin, target, property, endValue, tween) {
      if (tween.data !== "isFromStart") {
        var pt = plugin._pt = new PropTween(plugin._pt, target, property, 0, 0, _renderClearProps);
        pt.u = endValue;
        pt.pr = -10;
        pt.tween = tween;
        plugin._props.push(property);
        return 1;
      }
    }
    /* className feature (about 0.4kb gzipped).
    , className(plugin, target, property, endValue, tween) {
    	let _renderClassName = (ratio, data) => {
    			data.css.render(ratio, data.css);
    			if (!ratio || ratio === 1) {
    				let inline = data.rmv,
    					target = data.t,
    					p;
    				target.setAttribute("class", ratio ? data.e : data.b);
    				for (p in inline) {
    					_removeProperty(target, p);
    				}
    			}
    		},
    		_getAllStyles = (target) => {
    			let styles = {},
    				computed = getComputedStyle(target),
    				p;
    			for (p in computed) {
    				if (isNaN(p) && p !== "cssText" && p !== "length") {
    					styles[p] = computed[p];
    				}
    			}
    			_setDefaults(styles, _parseTransform(target, 1));
    			return styles;
    		},
    		startClassList = target.getAttribute("class"),
    		style = target.style,
    		cssText = style.cssText,
    		cache = target._gsap,
    		classPT = cache.classPT,
    		inlineToRemoveAtEnd = {},
    		data = {t:target, plugin:plugin, rmv:inlineToRemoveAtEnd, b:startClassList, e:(endValue.charAt(1) !== "=") ? endValue : startClassList.replace(new RegExp("(?:\\s|^)" + endValue.substr(2) + "(?![\\w-])"), "") + ((endValue.charAt(0) === "+") ? " " + endValue.substr(2) : "")},
    		changingVars = {},
    		startVars = _getAllStyles(target),
    		transformRelated = /(transform|perspective)/i,
    		endVars, p;
    	if (classPT) {
    		classPT.r(1, classPT.d);
    		_removeLinkedListItem(classPT.d.plugin, classPT, "_pt");
    	}
    	target.setAttribute("class", data.e);
    	endVars = _getAllStyles(target, true);
    	target.setAttribute("class", startClassList);
    	for (p in endVars) {
    		if (endVars[p] !== startVars[p] && !transformRelated.test(p)) {
    			changingVars[p] = endVars[p];
    			if (!style[p] && style[p] !== "0") {
    				inlineToRemoveAtEnd[p] = 1;
    			}
    		}
    	}
    	cache.classPT = plugin._pt = new PropTween(plugin._pt, target, "className", 0, 0, _renderClassName, data, 0, -11);
    	if (style.cssText !== cssText) { //only apply if things change. Otherwise, in cases like a background-image that's pulled dynamically, it could cause a refresh. See https://gsap.com/forums/topic/20368-possible-gsap-bug-switching-classnames-in-chrome/.
    		style.cssText = cssText; //we recorded cssText before we swapped classes and ran _getAllStyles() because in cases when a className tween is overwritten, we remove all the related tweening properties from that class change (otherwise class-specific stuff can't override properties we've directly set on the target's style object due to specificity).
    	}
    	_parseTransform(target, true); //to clear the caching of transforms
    	data.css = new gsap.plugins.css();
    	data.css.init(target, changingVars, tween);
    	plugin._props.push(...data.css._props);
    	return 1;
    }
    */
  };
  var _identity2DMatrix = [1, 0, 0, 1, 0, 0];
  var _rotationalProperties = {};
  var _isNullTransform = function _isNullTransform2(value) {
    return value === "matrix(1, 0, 0, 1, 0, 0)" || value === "none" || !value;
  };
  var _getComputedTransformMatrixAsArray = function _getComputedTransformMatrixAsArray2(target) {
    var matrixString = _getComputedProperty(target, _transformProp);
    return _isNullTransform(matrixString) ? _identity2DMatrix : matrixString.substr(7).match(_numExp).map(_round);
  };
  var _getMatrix = function _getMatrix2(target, force2D) {
    var cache = target._gsap || _getCache(target), style = target.style, matrix = _getComputedTransformMatrixAsArray(target), parent, nextSibling, temp, addedToDOM;
    if (cache.svg && target.getAttribute("transform")) {
      temp = target.transform.baseVal.consolidate().matrix;
      matrix = [temp.a, temp.b, temp.c, temp.d, temp.e, temp.f];
      return matrix.join(",") === "1,0,0,1,0,0" ? _identity2DMatrix : matrix;
    } else if (matrix === _identity2DMatrix && !target.offsetParent && target !== _docElement && !cache.svg) {
      temp = style.display;
      style.display = "block";
      parent = target.parentNode;
      if (!parent || !target.offsetParent && !target.getBoundingClientRect().width) {
        addedToDOM = 1;
        nextSibling = target.nextElementSibling;
        _docElement.appendChild(target);
      }
      matrix = _getComputedTransformMatrixAsArray(target);
      temp ? style.display = temp : _removeProperty(target, "display");
      if (addedToDOM) {
        nextSibling ? parent.insertBefore(target, nextSibling) : parent ? parent.appendChild(target) : _docElement.removeChild(target);
      }
    }
    return force2D && matrix.length > 6 ? [matrix[0], matrix[1], matrix[4], matrix[5], matrix[12], matrix[13]] : matrix;
  };
  var _applySVGOrigin = function _applySVGOrigin2(target, origin, originIsAbsolute, smooth, matrixArray, pluginToAddPropTweensTo) {
    var cache = target._gsap, matrix = matrixArray || _getMatrix(target, true), xOriginOld = cache.xOrigin || 0, yOriginOld = cache.yOrigin || 0, xOffsetOld = cache.xOffset || 0, yOffsetOld = cache.yOffset || 0, a = matrix[0], b = matrix[1], c = matrix[2], d = matrix[3], tx = matrix[4], ty = matrix[5], originSplit = origin.split(" "), xOrigin = parseFloat(originSplit[0]) || 0, yOrigin = parseFloat(originSplit[1]) || 0, bounds, determinant, x, y;
    if (!originIsAbsolute) {
      bounds = _getBBox(target);
      xOrigin = bounds.x + (~originSplit[0].indexOf("%") ? xOrigin / 100 * bounds.width : xOrigin);
      yOrigin = bounds.y + (~(originSplit[1] || originSplit[0]).indexOf("%") ? yOrigin / 100 * bounds.height : yOrigin);
    } else if (matrix !== _identity2DMatrix && (determinant = a * d - b * c)) {
      x = xOrigin * (d / determinant) + yOrigin * (-c / determinant) + (c * ty - d * tx) / determinant;
      y = xOrigin * (-b / determinant) + yOrigin * (a / determinant) - (a * ty - b * tx) / determinant;
      xOrigin = x;
      yOrigin = y;
    }
    if (smooth || smooth !== false && cache.smooth) {
      tx = xOrigin - xOriginOld;
      ty = yOrigin - yOriginOld;
      cache.xOffset = xOffsetOld + (tx * a + ty * c) - tx;
      cache.yOffset = yOffsetOld + (tx * b + ty * d) - ty;
    } else {
      cache.xOffset = cache.yOffset = 0;
    }
    cache.xOrigin = xOrigin;
    cache.yOrigin = yOrigin;
    cache.smooth = !!smooth;
    cache.origin = origin;
    cache.originIsAbsolute = !!originIsAbsolute;
    target.style[_transformOriginProp] = "0px 0px";
    if (pluginToAddPropTweensTo) {
      _addNonTweeningPT(pluginToAddPropTweensTo, cache, "xOrigin", xOriginOld, xOrigin);
      _addNonTweeningPT(pluginToAddPropTweensTo, cache, "yOrigin", yOriginOld, yOrigin);
      _addNonTweeningPT(pluginToAddPropTweensTo, cache, "xOffset", xOffsetOld, cache.xOffset);
      _addNonTweeningPT(pluginToAddPropTweensTo, cache, "yOffset", yOffsetOld, cache.yOffset);
    }
    target.setAttribute("data-svg-origin", xOrigin + " " + yOrigin);
  };
  var _parseTransform = function _parseTransform2(target, uncache) {
    var cache = target._gsap || new GSCache(target);
    if ("x" in cache && !uncache && !cache.uncache) {
      return cache;
    }
    var style = target.style, invertedScaleX = cache.scaleX < 0, px = "px", deg = "deg", cs = getComputedStyle(target), origin = _getComputedProperty(target, _transformOriginProp) || "0", x, y, z, scaleX, scaleY, rotation, rotationX, rotationY, skewX, skewY, perspective, xOrigin, yOrigin, matrix, angle, cos, sin, a, b, c, d, a12, a22, t1, t2, t3, a13, a23, a33, a42, a43, a32;
    x = y = z = rotation = rotationX = rotationY = skewX = skewY = perspective = 0;
    scaleX = scaleY = 1;
    cache.svg = !!(target.getCTM && _isSVG(target));
    if (cs.translate) {
      if (cs.translate !== "none" || cs.scale !== "none" || cs.rotate !== "none") {
        style[_transformProp] = (cs.translate !== "none" ? "translate3d(" + (cs.translate + " 0 0").split(" ").slice(0, 3).join(", ") + ") " : "") + (cs.rotate !== "none" ? "rotate(" + cs.rotate + ") " : "") + (cs.scale !== "none" ? "scale(" + cs.scale.split(" ").join(",") + ") " : "") + (cs[_transformProp] !== "none" ? cs[_transformProp] : "");
      }
      style.scale = style.rotate = style.translate = "none";
    }
    matrix = _getMatrix(target, cache.svg);
    if (cache.svg) {
      if (cache.uncache) {
        t2 = target.getBBox();
        origin = cache.xOrigin - t2.x + "px " + (cache.yOrigin - t2.y) + "px";
        t1 = "";
      } else {
        t1 = !uncache && target.getAttribute("data-svg-origin");
      }
      _applySVGOrigin(target, t1 || origin, !!t1 || cache.originIsAbsolute, cache.smooth !== false, matrix);
    }
    xOrigin = cache.xOrigin || 0;
    yOrigin = cache.yOrigin || 0;
    if (matrix !== _identity2DMatrix) {
      a = matrix[0];
      b = matrix[1];
      c = matrix[2];
      d = matrix[3];
      x = a12 = matrix[4];
      y = a22 = matrix[5];
      if (matrix.length === 6) {
        scaleX = Math.sqrt(a * a + b * b);
        scaleY = Math.sqrt(d * d + c * c);
        rotation = a || b ? _atan2(b, a) * _RAD2DEG : 0;
        skewX = c || d ? _atan2(c, d) * _RAD2DEG + rotation : 0;
        skewX && (scaleY *= Math.abs(Math.cos(skewX * _DEG2RAD)));
        if (cache.svg) {
          x -= xOrigin - (xOrigin * a + yOrigin * c);
          y -= yOrigin - (xOrigin * b + yOrigin * d);
        }
      } else {
        a32 = matrix[6];
        a42 = matrix[7];
        a13 = matrix[8];
        a23 = matrix[9];
        a33 = matrix[10];
        a43 = matrix[11];
        x = matrix[12];
        y = matrix[13];
        z = matrix[14];
        angle = _atan2(a32, a33);
        rotationX = angle * _RAD2DEG;
        if (angle) {
          cos = Math.cos(-angle);
          sin = Math.sin(-angle);
          t1 = a12 * cos + a13 * sin;
          t2 = a22 * cos + a23 * sin;
          t3 = a32 * cos + a33 * sin;
          a13 = a12 * -sin + a13 * cos;
          a23 = a22 * -sin + a23 * cos;
          a33 = a32 * -sin + a33 * cos;
          a43 = a42 * -sin + a43 * cos;
          a12 = t1;
          a22 = t2;
          a32 = t3;
        }
        angle = _atan2(-c, a33);
        rotationY = angle * _RAD2DEG;
        if (angle) {
          cos = Math.cos(-angle);
          sin = Math.sin(-angle);
          t1 = a * cos - a13 * sin;
          t2 = b * cos - a23 * sin;
          t3 = c * cos - a33 * sin;
          a43 = d * sin + a43 * cos;
          a = t1;
          b = t2;
          c = t3;
        }
        angle = _atan2(b, a);
        rotation = angle * _RAD2DEG;
        if (angle) {
          cos = Math.cos(angle);
          sin = Math.sin(angle);
          t1 = a * cos + b * sin;
          t2 = a12 * cos + a22 * sin;
          b = b * cos - a * sin;
          a22 = a22 * cos - a12 * sin;
          a = t1;
          a12 = t2;
        }
        if (rotationX && Math.abs(rotationX) + Math.abs(rotation) > 359.9) {
          rotationX = rotation = 0;
          rotationY = 180 - rotationY;
        }
        scaleX = _round(Math.sqrt(a * a + b * b + c * c));
        scaleY = _round(Math.sqrt(a22 * a22 + a32 * a32));
        angle = _atan2(a12, a22);
        skewX = Math.abs(angle) > 2e-4 ? angle * _RAD2DEG : 0;
        perspective = a43 ? 1 / (a43 < 0 ? -a43 : a43) : 0;
      }
      if (cache.svg) {
        t1 = target.getAttribute("transform");
        cache.forceCSS = target.setAttribute("transform", "") || !_isNullTransform(_getComputedProperty(target, _transformProp));
        t1 && target.setAttribute("transform", t1);
      }
    }
    if (Math.abs(skewX) > 90 && Math.abs(skewX) < 270) {
      if (invertedScaleX) {
        scaleX *= -1;
        skewX += rotation <= 0 ? 180 : -180;
        rotation += rotation <= 0 ? 180 : -180;
      } else {
        scaleY *= -1;
        skewX += skewX <= 0 ? 180 : -180;
      }
    }
    uncache = uncache || cache.uncache;
    cache.x = x - ((cache.xPercent = x && (!uncache && cache.xPercent || (Math.round(target.offsetWidth / 2) === Math.round(-x) ? -50 : 0))) ? target.offsetWidth * cache.xPercent / 100 : 0) + px;
    cache.y = y - ((cache.yPercent = y && (!uncache && cache.yPercent || (Math.round(target.offsetHeight / 2) === Math.round(-y) ? -50 : 0))) ? target.offsetHeight * cache.yPercent / 100 : 0) + px;
    cache.z = z + px;
    cache.scaleX = _round(scaleX);
    cache.scaleY = _round(scaleY);
    cache.rotation = _round(rotation) + deg;
    cache.rotationX = _round(rotationX) + deg;
    cache.rotationY = _round(rotationY) + deg;
    cache.skewX = skewX + deg;
    cache.skewY = skewY + deg;
    cache.transformPerspective = perspective + px;
    if (cache.zOrigin = parseFloat(origin.split(" ")[2]) || !uncache && cache.zOrigin || 0) {
      style[_transformOriginProp] = _firstTwoOnly(origin);
    }
    cache.xOffset = cache.yOffset = 0;
    cache.force3D = _config.force3D;
    cache.renderTransform = cache.svg ? _renderSVGTransforms : _supports3D ? _renderCSSTransforms : _renderNon3DTransforms;
    cache.uncache = 0;
    return cache;
  };
  var _firstTwoOnly = function _firstTwoOnly2(value) {
    return (value = value.split(" "))[0] + " " + value[1];
  };
  var _addPxTranslate = function _addPxTranslate2(target, start, value) {
    var unit = getUnit(start);
    return _round(parseFloat(start) + parseFloat(_convertToUnit(target, "x", value + "px", unit))) + unit;
  };
  var _renderNon3DTransforms = function _renderNon3DTransforms2(ratio, cache) {
    cache.z = "0px";
    cache.rotationY = cache.rotationX = "0deg";
    cache.force3D = 0;
    _renderCSSTransforms(ratio, cache);
  };
  var _zeroDeg = "0deg";
  var _zeroPx = "0px";
  var _endParenthesis = ") ";
  var _renderCSSTransforms = function _renderCSSTransforms2(ratio, cache) {
    var _ref = cache || this, xPercent = _ref.xPercent, yPercent = _ref.yPercent, x = _ref.x, y = _ref.y, z = _ref.z, rotation = _ref.rotation, rotationY = _ref.rotationY, rotationX = _ref.rotationX, skewX = _ref.skewX, skewY = _ref.skewY, scaleX = _ref.scaleX, scaleY = _ref.scaleY, transformPerspective = _ref.transformPerspective, force3D = _ref.force3D, target = _ref.target, zOrigin = _ref.zOrigin, transforms = "", use3D = force3D === "auto" && ratio && ratio !== 1 || force3D === true;
    if (zOrigin && (rotationX !== _zeroDeg || rotationY !== _zeroDeg)) {
      var angle = parseFloat(rotationY) * _DEG2RAD, a13 = Math.sin(angle), a33 = Math.cos(angle), cos;
      angle = parseFloat(rotationX) * _DEG2RAD;
      cos = Math.cos(angle);
      x = _addPxTranslate(target, x, a13 * cos * -zOrigin);
      y = _addPxTranslate(target, y, -Math.sin(angle) * -zOrigin);
      z = _addPxTranslate(target, z, a33 * cos * -zOrigin + zOrigin);
    }
    if (transformPerspective !== _zeroPx) {
      transforms += "perspective(" + transformPerspective + _endParenthesis;
    }
    if (xPercent || yPercent) {
      transforms += "translate(" + xPercent + "%, " + yPercent + "%) ";
    }
    if (use3D || x !== _zeroPx || y !== _zeroPx || z !== _zeroPx) {
      transforms += z !== _zeroPx || use3D ? "translate3d(" + x + ", " + y + ", " + z + ") " : "translate(" + x + ", " + y + _endParenthesis;
    }
    if (rotation !== _zeroDeg) {
      transforms += "rotate(" + rotation + _endParenthesis;
    }
    if (rotationY !== _zeroDeg) {
      transforms += "rotateY(" + rotationY + _endParenthesis;
    }
    if (rotationX !== _zeroDeg) {
      transforms += "rotateX(" + rotationX + _endParenthesis;
    }
    if (skewX !== _zeroDeg || skewY !== _zeroDeg) {
      transforms += "skew(" + skewX + ", " + skewY + _endParenthesis;
    }
    if (scaleX !== 1 || scaleY !== 1) {
      transforms += "scale(" + scaleX + ", " + scaleY + _endParenthesis;
    }
    target.style[_transformProp] = transforms || "translate(0, 0)";
  };
  var _renderSVGTransforms = function _renderSVGTransforms2(ratio, cache) {
    var _ref2 = cache || this, xPercent = _ref2.xPercent, yPercent = _ref2.yPercent, x = _ref2.x, y = _ref2.y, rotation = _ref2.rotation, skewX = _ref2.skewX, skewY = _ref2.skewY, scaleX = _ref2.scaleX, scaleY = _ref2.scaleY, target = _ref2.target, xOrigin = _ref2.xOrigin, yOrigin = _ref2.yOrigin, xOffset = _ref2.xOffset, yOffset = _ref2.yOffset, forceCSS = _ref2.forceCSS, tx = parseFloat(x), ty = parseFloat(y), a11, a21, a12, a22, temp;
    rotation = parseFloat(rotation);
    skewX = parseFloat(skewX);
    skewY = parseFloat(skewY);
    if (skewY) {
      skewY = parseFloat(skewY);
      skewX += skewY;
      rotation += skewY;
    }
    if (rotation || skewX) {
      rotation *= _DEG2RAD;
      skewX *= _DEG2RAD;
      a11 = Math.cos(rotation) * scaleX;
      a21 = Math.sin(rotation) * scaleX;
      a12 = Math.sin(rotation - skewX) * -scaleY;
      a22 = Math.cos(rotation - skewX) * scaleY;
      if (skewX) {
        skewY *= _DEG2RAD;
        temp = Math.tan(skewX - skewY);
        temp = Math.sqrt(1 + temp * temp);
        a12 *= temp;
        a22 *= temp;
        if (skewY) {
          temp = Math.tan(skewY);
          temp = Math.sqrt(1 + temp * temp);
          a11 *= temp;
          a21 *= temp;
        }
      }
      a11 = _round(a11);
      a21 = _round(a21);
      a12 = _round(a12);
      a22 = _round(a22);
    } else {
      a11 = scaleX;
      a22 = scaleY;
      a21 = a12 = 0;
    }
    if (tx && !~(x + "").indexOf("px") || ty && !~(y + "").indexOf("px")) {
      tx = _convertToUnit(target, "x", x, "px");
      ty = _convertToUnit(target, "y", y, "px");
    }
    if (xOrigin || yOrigin || xOffset || yOffset) {
      tx = _round(tx + xOrigin - (xOrigin * a11 + yOrigin * a12) + xOffset);
      ty = _round(ty + yOrigin - (xOrigin * a21 + yOrigin * a22) + yOffset);
    }
    if (xPercent || yPercent) {
      temp = target.getBBox();
      tx = _round(tx + xPercent / 100 * temp.width);
      ty = _round(ty + yPercent / 100 * temp.height);
    }
    temp = "matrix(" + a11 + "," + a21 + "," + a12 + "," + a22 + "," + tx + "," + ty + ")";
    target.setAttribute("transform", temp);
    forceCSS && (target.style[_transformProp] = temp);
  };
  var _addRotationalPropTween = function _addRotationalPropTween2(plugin, target, property, startNum, endValue) {
    var cap = 360, isString = _isString(endValue), endNum = parseFloat(endValue) * (isString && ~endValue.indexOf("rad") ? _RAD2DEG : 1), change = endNum - startNum, finalValue = startNum + change + "deg", direction, pt;
    if (isString) {
      direction = endValue.split("_")[1];
      if (direction === "short") {
        change %= cap;
        if (change !== change % (cap / 2)) {
          change += change < 0 ? cap : -cap;
        }
      }
      if (direction === "cw" && change < 0) {
        change = (change + cap * _bigNum2) % cap - ~~(change / cap) * cap;
      } else if (direction === "ccw" && change > 0) {
        change = (change - cap * _bigNum2) % cap - ~~(change / cap) * cap;
      }
    }
    plugin._pt = pt = new PropTween(plugin._pt, target, property, startNum, change, _renderPropWithEnd);
    pt.e = finalValue;
    pt.u = "deg";
    plugin._props.push(property);
    return pt;
  };
  var _assign = function _assign2(target, source) {
    for (var p in source) {
      target[p] = source[p];
    }
    return target;
  };
  var _addRawTransformPTs = function _addRawTransformPTs2(plugin, transforms, target) {
    var startCache = _assign({}, target._gsap), exclude = "perspective,force3D,transformOrigin,svgOrigin", style = target.style, endCache, p, startValue, endValue, startNum, endNum, startUnit, endUnit;
    if (startCache.svg) {
      startValue = target.getAttribute("transform");
      target.setAttribute("transform", "");
      style[_transformProp] = transforms;
      endCache = _parseTransform(target, 1);
      _removeProperty(target, _transformProp);
      target.setAttribute("transform", startValue);
    } else {
      startValue = getComputedStyle(target)[_transformProp];
      style[_transformProp] = transforms;
      endCache = _parseTransform(target, 1);
      style[_transformProp] = startValue;
    }
    for (p in _transformProps) {
      startValue = startCache[p];
      endValue = endCache[p];
      if (startValue !== endValue && exclude.indexOf(p) < 0) {
        startUnit = getUnit(startValue);
        endUnit = getUnit(endValue);
        startNum = startUnit !== endUnit ? _convertToUnit(target, p, startValue, endUnit) : parseFloat(startValue);
        endNum = parseFloat(endValue);
        plugin._pt = new PropTween(plugin._pt, endCache, p, startNum, endNum - startNum, _renderCSSProp);
        plugin._pt.u = endUnit || 0;
        plugin._props.push(p);
      }
    }
    _assign(endCache, startCache);
  };
  _forEachName("padding,margin,Width,Radius", function(name, index) {
    var t = "Top", r = "Right", b = "Bottom", l = "Left", props = (index < 3 ? [t, r, b, l] : [t + l, t + r, b + r, b + l]).map(function(side) {
      return index < 2 ? name + side : "border" + side + name;
    });
    _specialProps[index > 1 ? "border" + name : name] = function(plugin, target, property, endValue, tween) {
      var a, vars;
      if (arguments.length < 4) {
        a = props.map(function(prop) {
          return _get(plugin, prop, property);
        });
        vars = a.join(" ");
        return vars.split(a[0]).length === 5 ? a[0] : vars;
      }
      a = (endValue + "").split(" ");
      vars = {};
      props.forEach(function(prop, i) {
        return vars[prop] = a[i] = a[i] || a[(i - 1) / 2 | 0];
      });
      plugin.init(target, vars, tween);
    };
  });
  var CSSPlugin = {
    name: "css",
    register: _initCore,
    targetTest: function targetTest(target) {
      return target.style && target.nodeType;
    },
    init: function init3(target, vars, tween, index, targets) {
      var props = this._props, style = target.style, startAt = tween.vars.startAt, startValue, endValue, endNum, startNum, type, specialProp, p, startUnit, endUnit, relative, isTransformRelated, transformPropTween, cache, smooth, hasPriority, inlineProps, finalTransformValue;
      _pluginInitted || _initCore();
      this.styles = this.styles || _getStyleSaver(target);
      inlineProps = this.styles.props;
      this.tween = tween;
      for (p in vars) {
        if (p === "autoRound") {
          continue;
        }
        endValue = vars[p];
        if (_plugins[p] && _checkPlugin(p, vars, tween, index, target, targets)) {
          continue;
        }
        type = typeof endValue;
        specialProp = _specialProps[p];
        if (type === "function") {
          endValue = endValue.call(tween, index, target, targets);
          type = typeof endValue;
        }
        if (type === "string" && ~endValue.indexOf("random(")) {
          endValue = _replaceRandom(endValue);
        }
        if (specialProp) {
          specialProp(this, target, p, endValue, tween) && (hasPriority = 1);
        } else if (p.substr(0, 2) === "--") {
          startValue = (getComputedStyle(target).getPropertyValue(p) + "").trim();
          endValue += "";
          _colorExp.lastIndex = 0;
          if (!_colorExp.test(startValue)) {
            startUnit = getUnit(startValue);
            endUnit = getUnit(endValue);
            endUnit ? startUnit !== endUnit && (startValue = _convertToUnit(target, p, startValue, endUnit) + endUnit) : startUnit && (endValue += startUnit);
          }
          this.add(style, "setProperty", startValue, endValue, index, targets, 0, 0, p);
          props.push(p);
          inlineProps.push(p, 0, style[p]);
        } else if (type !== "undefined") {
          if (startAt && p in startAt) {
            startValue = typeof startAt[p] === "function" ? startAt[p].call(tween, index, target, targets) : startAt[p];
            _isString(startValue) && ~startValue.indexOf("random(") && (startValue = _replaceRandom(startValue));
            getUnit(startValue + "") || startValue === "auto" || (startValue += _config.units[p] || getUnit(_get(target, p)) || "");
            (startValue + "").charAt(1) === "=" && (startValue = _get(target, p));
          } else {
            startValue = _get(target, p);
          }
          startNum = parseFloat(startValue);
          relative = type === "string" && endValue.charAt(1) === "=" && endValue.substr(0, 2);
          relative && (endValue = endValue.substr(2));
          endNum = parseFloat(endValue);
          if (p in _propertyAliases) {
            if (p === "autoAlpha") {
              if (startNum === 1 && _get(target, "visibility") === "hidden" && endNum) {
                startNum = 0;
              }
              inlineProps.push("visibility", 0, style.visibility);
              _addNonTweeningPT(this, style, "visibility", startNum ? "inherit" : "hidden", endNum ? "inherit" : "hidden", !endNum);
            }
            if (p !== "scale" && p !== "transform") {
              p = _propertyAliases[p];
              ~p.indexOf(",") && (p = p.split(",")[0]);
            }
          }
          isTransformRelated = p in _transformProps;
          if (isTransformRelated) {
            this.styles.save(p);
            finalTransformValue = endValue;
            if (type === "string" && endValue.substring(0, 6) === "var(--") {
              endValue = _getComputedProperty(target, endValue.substring(4, endValue.indexOf(")")));
              if (endValue.substring(0, 5) === "calc(") {
                var origPerspective = target.style.perspective;
                target.style.perspective = endValue;
                endValue = _getComputedProperty(target, "perspective");
                origPerspective ? target.style.perspective = origPerspective : _removeProperty(target, "perspective");
              }
              endNum = parseFloat(endValue);
            }
            if (!transformPropTween) {
              cache = target._gsap;
              cache.renderTransform && !vars.parseTransform || _parseTransform(target, vars.parseTransform);
              smooth = vars.smoothOrigin !== false && cache.smooth;
              transformPropTween = this._pt = new PropTween(this._pt, style, _transformProp, 0, 1, cache.renderTransform, cache, 0, -1);
              transformPropTween.dep = 1;
            }
            if (p === "scale") {
              this._pt = new PropTween(this._pt, cache, "scaleY", cache.scaleY, (relative ? _parseRelative(cache.scaleY, relative + endNum) : endNum) - cache.scaleY || 0, _renderCSSProp);
              this._pt.u = 0;
              props.push("scaleY", p);
              p += "X";
            } else if (p === "transformOrigin") {
              inlineProps.push(_transformOriginProp, 0, style[_transformOriginProp]);
              endValue = _convertKeywordsToPercentages(endValue);
              if (cache.svg) {
                _applySVGOrigin(target, endValue, 0, smooth, 0, this);
              } else {
                endUnit = parseFloat(endValue.split(" ")[2]) || 0;
                endUnit !== cache.zOrigin && _addNonTweeningPT(this, cache, "zOrigin", cache.zOrigin, endUnit);
                _addNonTweeningPT(this, style, p, _firstTwoOnly(startValue), _firstTwoOnly(endValue));
              }
              continue;
            } else if (p === "svgOrigin") {
              _applySVGOrigin(target, endValue, 1, smooth, 0, this);
              continue;
            } else if (p in _rotationalProperties) {
              _addRotationalPropTween(this, cache, p, startNum, relative ? _parseRelative(startNum, relative + endValue) : endValue);
              continue;
            } else if (p === "smoothOrigin") {
              _addNonTweeningPT(this, cache, "smooth", cache.smooth, endValue);
              continue;
            } else if (p === "force3D") {
              cache[p] = endValue;
              continue;
            } else if (p === "transform") {
              _addRawTransformPTs(this, endValue, target);
              continue;
            }
          } else if (!(p in style)) {
            p = _checkPropPrefix(p) || p;
          }
          if (isTransformRelated || (endNum || endNum === 0) && (startNum || startNum === 0) && !_complexExp.test(endValue) && p in style) {
            startUnit = (startValue + "").substr((startNum + "").length);
            endNum || (endNum = 0);
            endUnit = getUnit(endValue) || (p in _config.units ? _config.units[p] : startUnit);
            startUnit !== endUnit && (startNum = _convertToUnit(target, p, startValue, endUnit));
            this._pt = new PropTween(this._pt, isTransformRelated ? cache : style, p, startNum, (relative ? _parseRelative(startNum, relative + endNum) : endNum) - startNum, !isTransformRelated && (endUnit === "px" || p === "zIndex") && vars.autoRound !== false ? _renderRoundedCSSProp : _renderCSSProp);
            this._pt.u = endUnit || 0;
            if (isTransformRelated && finalTransformValue !== endValue) {
              this._pt.b = startValue;
              this._pt.e = finalTransformValue;
              this._pt.r = _renderCSSPropWithBeginningAndEnd;
            } else if (startUnit !== endUnit && endUnit !== "%") {
              this._pt.b = startValue;
              this._pt.r = _renderCSSPropWithBeginning;
            }
          } else if (!(p in style)) {
            if (p in target) {
              this.add(target, p, startValue || target[p], relative ? relative + endValue : endValue, index, targets);
            } else if (p !== "parseTransform") {
              _missingPlugin(p, endValue);
              continue;
            }
          } else {
            _tweenComplexCSSString.call(this, target, p, startValue, relative ? relative + endValue : endValue);
          }
          isTransformRelated || (p in style ? inlineProps.push(p, 0, style[p]) : typeof target[p] === "function" ? inlineProps.push(p, 2, target[p]()) : inlineProps.push(p, 1, startValue || target[p]));
          props.push(p);
        }
      }
      hasPriority && _sortPropTweensByPriority(this);
    },
    render: function render2(ratio, data) {
      if (data.tween._time || !_reverting2()) {
        var pt = data._pt;
        while (pt) {
          pt.r(ratio, pt.d);
          pt = pt._next;
        }
      } else {
        data.styles.revert();
      }
    },
    get: _get,
    aliases: _propertyAliases,
    getSetter: function getSetter(target, property, plugin) {
      var p = _propertyAliases[property];
      p && p.indexOf(",") < 0 && (property = p);
      return property in _transformProps && property !== _transformOriginProp && (target._gsap.x || _get(target, "x")) ? plugin && _recentSetterPlugin === plugin ? property === "scale" ? _setterScale : _setterTransform : (_recentSetterPlugin = plugin || {}) && (property === "scale" ? _setterScaleWithRender : _setterTransformWithRender) : target.style && !_isUndefined(target.style[property]) ? _setterCSSStyle : ~property.indexOf("-") ? _setterCSSProp : _getSetter(target, property);
    },
    core: {
      _removeProperty,
      _getMatrix
    }
  };
  gsap.utils.checkPrefix = _checkPropPrefix;
  gsap.core.getStyleSaver = _getStyleSaver;
  (function(positionAndScale, rotation, others, aliases) {
    var all = _forEachName(positionAndScale + "," + rotation + "," + others, function(name) {
      _transformProps[name] = 1;
    });
    _forEachName(rotation, function(name) {
      _config.units[name] = "deg";
      _rotationalProperties[name] = 1;
    });
    _propertyAliases[all[13]] = positionAndScale + "," + rotation;
    _forEachName(aliases, function(name) {
      var split = name.split(":");
      _propertyAliases[split[1]] = all[split[0]];
    });
  })("x,y,z,scale,scaleX,scaleY,xPercent,yPercent", "rotation,rotationX,rotationY,skewX,skewY", "transform,transformOrigin,svgOrigin,force3D,smoothOrigin,transformPerspective", "0:translateX,1:translateY,2:translateZ,8:rotate,8:rotationZ,8:rotateZ,9:rotateX,10:rotateY");
  _forEachName("x,y,z,top,right,bottom,left,width,height,fontSize,padding,margin,perspective", function(name) {
    _config.units[name] = "px";
  });
  gsap.registerPlugin(CSSPlugin);

  // ../home/sandbox/node_modules/gsap/index.js
  var gsapWithCSS = gsap.registerPlugin(CSSPlugin) || gsap;
  var TweenMaxWithCSS = gsapWithCSS.core.Tween;

  // src/data/blueprints.ts
  var BLUEPRINT_LEVELS = [
    {
      id: "solar-schools",
      title: "Solar Panels for Middle Schools",
      category: "SCIENCE & CIVICS",
      prompt: "Should middle schools invest in installing solar panels on their campus rooftops?",
      tiles: [
        {
          id: "solar-topic-good",
          kind: "topic",
          text: "Installing solar panels on middle school rooftops",
          isValid: true,
          flaw: "none"
        },
        {
          id: "solar-topic-announce",
          kind: "topic",
          text: "In this essay I will write about solar panels at school",
          isValid: false,
          flaw: "announcement",
          fails: { debatable: true, specific: true },
          diagnostic: 'Announcement alert! Drop "In this essay I will" and name the topic directly.'
        },
        {
          id: "solar-claim-good",
          kind: "claim",
          text: "is a smart long-term investment for school districts",
          isValid: true,
          flaw: "none"
        },
        {
          id: "solar-claim-fact",
          kind: "claim",
          text: "uses sunlight to generate electricity during the day",
          isValid: false,
          flaw: "bare_fact",
          fails: { debatable: true },
          diagnostic: "Bare fact! Everyone agrees solar panels use sunlight\u2014take a debatable stance."
        },
        {
          id: "solar-claim-vague",
          kind: "claim",
          text: "is something that is really good and helpful",
          isValid: false,
          flaw: "vague",
          fails: { specific: true },
          diagnostic: 'Too vague! "Really good and helpful" is fuzzy\u2014specify why it is a smart choice.'
        },
        {
          id: "solar-reason-good",
          kind: "reasoning",
          text: "because of the fact that it lowers utility bills, cuts carbon emissions, and creates hands-on science labs.",
          isValid: true,
          flaw: "none"
        },
        {
          id: "solar-reason-weak",
          kind: "reasoning",
          text: "because everyone in the world secretly loves bright sunshine.",
          isValid: false,
          flaw: "unprovable",
          fails: { provable: true },
          diagnostic: "Unprovable reasoning! You cannot prove what everyone secretly loves\u2014give concrete reasons."
        }
      ],
      chisel: {
        clunkyPhrase: "because of the fact that it",
        polishedPhrase: "because it",
        explanation: 'Trimmed wordy filler "because of the fact that" to crisp "because".'
      },
      polishedThesis: "Installing solar panels on middle school rooftops is a smart long-term investment for school districts because it lowers utility bills, cuts carbon emissions, and creates hands-on science labs.",
      outline: [
        {
          heading: "Body Paragraph I \u2014 Lowering Utility Bills",
          detail: "Compare district electricity costs before and after solar installation to prove long-term savings."
        },
        {
          heading: "Body Paragraph II \u2014 Cutting Carbon Emissions",
          detail: "Use campus energy data to show how clean solar power shrinks the school\u2019s environmental footprint."
        },
        {
          heading: "Body Paragraph III \u2014 Hands-On Science Labs",
          detail: "Explain how live rooftop wattage dashboards turn everyday math and science lessons into real experiments."
        }
      ]
    },
    {
      id: "school-start-times",
      title: "Later Middle School Start Times",
      category: "HEALTH & EDUCATION",
      prompt: "Should middle schools shift their daily start time to 8:30 a.m. or later?",
      tiles: [
        {
          id: "start-topic-good",
          kind: "topic",
          text: "Shifting middle school start times to 8:30 a.m. or later",
          isValid: true,
          flaw: "none"
        },
        {
          id: "start-topic-announce",
          kind: "topic",
          text: "This paper is going to discuss school start times",
          isValid: false,
          flaw: "announcement",
          fails: { debatable: true, specific: true },
          diagnostic: 'Announcement alert! Remove "This paper is going to discuss" and jump straight into your subject.'
        },
        {
          id: "start-claim-good",
          kind: "claim",
          text: "significantly strengthens student health and classroom focus",
          isValid: true,
          flaw: "none"
        },
        {
          id: "start-claim-fact",
          kind: "claim",
          text: "means that morning classes begin later in the day",
          isValid: false,
          flaw: "bare_fact",
          fails: { debatable: true },
          diagnostic: "Bare fact! Starting at 8:30 a.m. obviously means classes start later\u2014state an arguable impact."
        },
        {
          id: "start-claim-vague",
          kind: "claim",
          text: "is a very big change for lots of different people",
          isValid: false,
          flaw: "vague",
          fails: { specific: true },
          diagnostic: 'Too vague! Calling it a "big change" does not take a clear side or explain the effect.'
        },
        {
          id: "start-reason-good",
          kind: "reasoning",
          text: "by means of aligning with adolescent sleep cycles, reducing tardiness, and boosting test scores.",
          isValid: true,
          flaw: "none"
        },
        {
          id: "start-reason-weak",
          kind: "reasoning",
          text: "because waking up early is the worst feeling in human history.",
          isValid: false,
          flaw: "unprovable",
          fails: { provable: true },
          diagnostic: "Unprovable exaggeration! Replace personal hyperbole with measurable, evidence-based reasons."
        }
      ],
      chisel: {
        clunkyPhrase: "by means of aligning",
        polishedPhrase: "by aligning",
        explanation: 'Smoothed clunky "by means of aligning" into direct "by aligning".'
      },
      polishedThesis: "Shifting middle school start times to 8:30 a.m. or later significantly strengthens student health and classroom focus by aligning with adolescent sleep cycles, reducing tardiness, and boosting test scores.",
      outline: [
        {
          heading: "Body Paragraph I \u2014 Adolescent Sleep Cycles",
          detail: "Cite pediatric sleep research showing how teen circadian rhythms shift later during middle school."
        },
        {
          heading: "Body Paragraph II \u2014 Reducing Morning Tardiness",
          detail: "Present attendance records from districts that adopted 8:30 a.m. bells and saw fewer late arrivals."
        },
        {
          heading: "Body Paragraph III \u2014 Boosting Test Scores",
          detail: "Connect rested first-period alertness to stronger reading and math assessment outcomes."
        }
      ]
    },
    {
      id: "school-uniforms",
      title: "Middle School Uniform Policies",
      category: "CAMPUS CULTURE",
      prompt: "Do mandatory school uniforms help or harm a middle school learning community?",
      tiles: [
        {
          id: "uni-topic-good",
          kind: "topic",
          text: "Requiring daily school uniforms in middle schools",
          isValid: true,
          flaw: "none"
        },
        {
          id: "uni-topic-fact",
          kind: "topic",
          text: "Many public middle schools across the country have dress codes",
          isValid: false,
          flaw: "bare_fact",
          fails: { debatable: true, specific: true },
          diagnostic: "Bare fact opener! Frame your topic around the specific policy you are evaluating."
        },
        {
          id: "uni-claim-good",
          kind: "claim",
          text: "limits healthy self-expression without solving behavior issues",
          isValid: true,
          flaw: "none"
        },
        {
          id: "uni-claim-announce",
          kind: "claim",
          text: "is what I will explain both sides of in my paragraphs",
          isValid: false,
          flaw: "announcement",
          fails: { debatable: true },
          diagnostic: "Announcement alert! Don\u2019t announce your essay plan\u2014commit to a clear, debatable claim."
        },
        {
          id: "uni-claim-vague",
          kind: "claim",
          text: "is kind of unfair and bad for students overall",
          isValid: false,
          flaw: "vague",
          fails: { specific: true },
          diagnostic: 'Too vague! "Kind of unfair and bad" is weak\u2014name the exact drawback of uniforms.'
        },
        {
          id: "uni-reason-good",
          kind: "reasoning",
          text: "due to the fact that uniforms add family costs, spark dress-code conflicts, and distract from true community building.",
          isValid: true,
          flaw: "none"
        },
        {
          id: "uni-reason-weak",
          kind: "reasoning",
          text: "because nobody on Earth enjoys wearing a plain polo shirt.",
          isValid: false,
          flaw: "unprovable",
          fails: { provable: true },
          diagnostic: 'Unprovable sweeping claim! "Nobody on Earth" can be disproved by a single student\u2014use real evidence.'
        }
      ],
      chisel: {
        clunkyPhrase: "due to the fact that uniforms",
        polishedPhrase: "since uniforms",
        explanation: 'Replaced wordy "due to the fact that" with sleek "since".'
      },
      polishedThesis: "Requiring daily school uniforms in middle schools limits healthy self-expression without solving behavior issues since uniforms add family costs, spark dress-code conflicts, and distract from true community building.",
      outline: [
        {
          heading: "Body Paragraph I \u2014 Added Family Costs",
          detail: "Break down the yearly budget impact of buying separate school-only outfits alongside regular clothes."
        },
        {
          heading: "Body Paragraph II \u2014 Dress-Code Conflicts",
          detail: "Show how strict policing of socks, collars, and jackets pulls instructional time away from class."
        },
        {
          heading: "Body Paragraph III \u2014 True Community Building",
          detail: "Argue that clubs, mentorship, and shared goals build stronger school spirit than matching shirts."
        }
      ]
    },
    {
      id: "social-media-limits",
      title: "Social Media Age Verification",
      category: "DIGITAL CITIZENSHIP",
      prompt: "Should social media platforms enforce stricter age verification for users under 16?",
      tiles: [
        {
          id: "soc-topic-good",
          kind: "topic",
          text: "Enforcing strict age verification on social media platforms",
          isValid: true,
          flaw: "none"
        },
        {
          id: "soc-topic-announce",
          kind: "topic",
          text: "My essay is going to argue about social media apps",
          isValid: false,
          flaw: "announcement",
          fails: { debatable: true, specific: true },
          diagnostic: 'Announcement alert! Cut "My essay is going to argue about" and state the policy directly.'
        },
        {
          id: "soc-claim-good",
          kind: "claim",
          text: "is essential for protecting middle schoolers\u2019 mental well-being",
          isValid: true,
          flaw: "none"
        },
        {
          id: "soc-claim-fact",
          kind: "claim",
          text: "asks new users to type in their birth date online",
          isValid: false,
          flaw: "bare_fact",
          fails: { debatable: true },
          diagnostic: "Bare fact! Describing how sign-up forms work is not an argument\u2014state why strict checks matter."
        },
        {
          id: "soc-claim-vague",
          kind: "claim",
          text: "has a lot of pros and cons for young teenagers",
          isValid: false,
          flaw: "vague",
          fails: { debatable: true, specific: true },
          diagnostic: 'Fence-sitting & vague! "Pros and cons" avoids taking a clear position\u2014pick a defensible claim.'
        },
        {
          id: "soc-reason-good",
          kind: "reasoning",
          text: "in order to make sure it reduces cyberbullying, limits addictive scrolling, and shields youth from data tracking.",
          isValid: true,
          flaw: "none"
        },
        {
          id: "soc-reason-weak",
          kind: "reasoning",
          text: "because smartphones completely ruin every single kid\u2019s entire life.",
          isValid: false,
          flaw: "unprovable",
          fails: { provable: true },
          diagnostic: 'Unprovable extreme! "Every single kid\u2019s entire life" is too absolute\u2014use specific, provable harms.'
        }
      ],
      chisel: {
        clunkyPhrase: "in order to make sure it reduces",
        polishedPhrase: "as it reduces",
        explanation: 'Tightened wordy "in order to make sure it reduces" to crisp "as it reduces".'
      },
      polishedThesis: "Enforcing strict age verification on social media platforms is essential for protecting middle schoolers\u2019 mental well-being as it reduces cyberbullying, limits addictive scrolling, and shields youth from data tracking.",
      outline: [
        {
          heading: "Body Paragraph I \u2014 Reducing Cyberbullying",
          detail: "Examine youth safety surveys linking unmoderated teen accounts to online harassment."
        },
        {
          heading: "Body Paragraph II \u2014 Limiting Addictive Scrolling",
          detail: "Explain how autoplay feeds and late-night notifications disrupt sleep and emotional balance."
        },
        {
          heading: "Body Paragraph III \u2014 Shielding Youth Data",
          detail: "Highlight how stronger age gates prevent targeted ads from tracking underage browsing habits."
        }
      ]
    },
    {
      id: "space-exploration",
      title: "Funding Deep-Space Exploration",
      category: "SCIENCE & POLICY",
      prompt: "Is public government funding for deep-space exploration worth the investment?",
      tiles: [
        {
          id: "spc-topic-good",
          kind: "topic",
          text: "Sustaining public investment in deep-space exploration",
          isValid: true,
          flaw: "none"
        },
        {
          id: "spc-topic-announce",
          kind: "topic",
          text: "Today I will tell you why space funding matters",
          isValid: false,
          flaw: "announcement",
          fails: { debatable: true, specific: true },
          diagnostic: 'Announcement alert! Skip "Today I will tell you" and lead with the subject itself.'
        },
        {
          id: "spc-claim-good",
          kind: "claim",
          text: "delivers vital scientific and economic benefits here on Earth",
          isValid: true,
          flaw: "none"
        },
        {
          id: "spc-claim-fact",
          kind: "claim",
          text: "launches robotic rovers and telescopes beyond our atmosphere",
          isValid: false,
          flaw: "bare_fact",
          fails: { debatable: true },
          diagnostic: "Bare fact! We already know space agencies launch rovers\u2014argue why the funding is worth it."
        },
        {
          id: "spc-claim-vague",
          kind: "claim",
          text: "is super cool even though it costs a bunch of money",
          isValid: false,
          flaw: "vague",
          fails: { specific: true },
          diagnostic: 'Too vague & informal! "Super cool" isn\u2019t a specific academic claim\u2014name the concrete value.'
        },
        {
          id: "spc-reason-good",
          kind: "reasoning",
          text: "by way of driving medical imaging breakthroughs, satellite climate tracking, and future STEM careers.",
          isValid: true,
          flaw: "none"
        },
        {
          id: "spc-reason-weak",
          kind: "reasoning",
          text: "because galaxies look awesome in sci-fi action movies.",
          isValid: false,
          flaw: "unprovable",
          fails: { provable: true },
          diagnostic: "Off-topic reasoning! Movie visuals don\u2019t justify public budgets\u2014cite real-world evidence."
        }
      ],
      chisel: {
        clunkyPhrase: "by way of driving",
        polishedPhrase: "by driving",
        explanation: 'Chiseled wordy "by way of driving" down to clean "by driving".'
      },
      polishedThesis: "Sustaining public investment in deep-space exploration delivers vital scientific and economic benefits here on Earth by driving medical imaging breakthroughs, satellite climate tracking, and future STEM careers.",
      outline: [
        {
          heading: "Body Paragraph I \u2014 Medical Imaging Breakthroughs",
          detail: "Trace how space telescope optics and sensor engineering improved modern MRI and cataract tools."
        },
        {
          heading: "Body Paragraph II \u2014 Satellite Climate Tracking",
          detail: "Show how orbital weather and drought sensors protect farms, coastlines, and emergency planning."
        },
        {
          heading: "Body Paragraph III \u2014 Future STEM Careers",
          detail: "Demonstrate how bold space missions inspire students to enter engineering and high-tech industries."
        }
      ]
    },
    {
      id: "movement-breaks",
      title: "Daily Middle School Movement Breaks",
      category: "STUDENT WELLNESS",
      prompt: "Should middle schools guarantee a daily 30-minute recess or movement break?",
      tiles: [
        {
          id: "mov-topic-good",
          kind: "topic",
          text: "Guaranteeing a daily thirty-minute movement break in middle school",
          isValid: true,
          flaw: "none"
        },
        {
          id: "mov-topic-announce",
          kind: "topic",
          text: "Here are my thoughts about having recess in middle school",
          isValid: false,
          flaw: "announcement",
          fails: { debatable: true, specific: true },
          diagnostic: 'Announcement alert! Cut "Here are my thoughts about" and present the topic cleanly.'
        },
        {
          id: "mov-claim-good",
          kind: "claim",
          text: "strengthens academic stamina and positive peer relationships",
          isValid: true,
          flaw: "none"
        },
        {
          id: "mov-claim-fact",
          kind: "claim",
          text: "gives students thirty minutes away from their desks each day",
          isValid: false,
          flaw: "bare_fact",
          fails: { debatable: true },
          diagnostic: 'Bare fact! Restating "thirty minutes away from desks" isn\u2019t debatable\u2014state the benefit.'
        },
        {
          id: "mov-claim-vague",
          kind: "claim",
          text: "is really fun and enjoyable for most kids",
          isValid: false,
          flaw: "vague",
          fails: { specific: true },
          diagnostic: 'Too vague! "Fun and enjoyable" doesn\u2019t show academic or social impact\u2014be more specific.'
        },
        {
          id: "mov-reason-good",
          kind: "reasoning",
          text: "in a way that works by relieving classroom stress, sharpening afternoon focus, and encouraging screen-free teamwork.",
          isValid: true,
          flaw: "none"
        },
        {
          id: "mov-reason-weak",
          kind: "reasoning",
          text: "because sitting in plastic chairs is boring to every human alive.",
          isValid: false,
          flaw: "unprovable",
          fails: { provable: true },
          diagnostic: 'Unprovable generalization! Swap out "every human alive" for provable classroom benefits.'
        }
      ],
      chisel: {
        clunkyPhrase: "in a way that works by relieving",
        polishedPhrase: "by relieving",
        explanation: 'Trimmed wordy "in a way that works by relieving" to crisp "by relieving".'
      },
      polishedThesis: "Guaranteeing a daily thirty-minute movement break in middle school strengthens academic stamina and positive peer relationships by relieving classroom stress, sharpening afternoon focus, and encouraging screen-free teamwork.",
      outline: [
        {
          heading: "Body Paragraph I \u2014 Relieving Classroom Stress",
          detail: "Discuss how brief physical activity lowers cortisol and resets mood between demanding core classes."
        },
        {
          heading: "Body Paragraph II \u2014 Sharpening Afternoon Focus",
          detail: "Cite classroom studies showing higher on-task attention in periods immediately following active breaks."
        },
        {
          heading: "Body Paragraph III \u2014 Screen-Free Teamwork",
          detail: "Show how informal games and walks help sixth- through eighth-graders build face-to-face friendships."
        }
      ]
    }
  ];

  // src/systems/storage.ts
  var STORAGE_KEY = "thesis_forge_progress_v1";
  var DEFAULT_PROGRESS = {
    highScore: 0,
    bestStreak: 0,
    completedBlueprints: 0
  };
  async function loadProgress() {
    const raw = await loadState(STORAGE_KEY, DEFAULT_PROGRESS);
    return {
      highScore: Number.isFinite(raw?.highScore) ? Number(raw.highScore) : 0,
      bestStreak: Number.isFinite(raw?.bestStreak) ? Number(raw.bestStreak) : 0,
      completedBlueprints: Number.isFinite(raw?.completedBlueprints) ? Number(raw.completedBlueprints) : 0
    };
  }
  async function saveProgress(progress) {
    await saveState(STORAGE_KEY, {
      highScore: Math.max(0, Math.round(progress.highScore)),
      bestStreak: Math.max(0, Math.round(progress.bestStreak)),
      completedBlueprints: Math.max(0, Math.round(progress.completedBlueprints))
    });
  }
  function setupAutoSave(getSnapshot) {
    return registerAutoSave(() => getSnapshot(), {
      intervalMs: 12e3,
      key: STORAGE_KEY
    });
  }

  // src/game.ts
  var SLOT_ORDER = ["topic", "claim", "reasoning"];
  var SLOT_LABELS = {
    topic: "TOPIC",
    claim: "CLAIM",
    reasoning: "LINE OF REASONING"
  };
  var SLOT_COLORS = {
    topic: "#e5a336",
    claim: "#4aa8f0",
    reasoning: "#3ec48f"
  };
  var ThesisForgeGame = class {
    vfx;
    audio;
    screen = "title";
    phase = "assembling";
    levelIndex = 0;
    score = 0;
    streak = 0;
    bestRunStreak = 0;
    attemptsThisLevel = 0;
    chiselDone = false;
    forgedTheses = [];
    progress = {
      highScore: 0,
      bestStreak: 0,
      completedBlueprints: 0
    };
    placed = {
      topic: null,
      claim: null,
      reasoning: null
    };
    shuffledTiles = [];
    selectedSlot = null;
    checklist = {
      debatable: "idle",
      specific: "idle",
      provable: "idle"
    };
    // Drag state
    dragTile = null;
    dragGhost = null;
    dragStartX = 0;
    dragStartY = 0;
    dragMoved = false;
    dragSourceEl = null;
    // DOM refs
    workbenchEl;
    titleOverlayEl;
    outlineOverlayEl;
    summaryOverlayEl;
    helpOverlayEl;
    forgeStageEl;
    trayPanelEl;
    trayGridEl;
    chiselPanelEl;
    chiselSentenceEl;
    chiselSubtitleEl;
    hudLevelEl;
    hudTopicTagEl;
    hudPromptEl;
    hudScoreEl;
    hudStreakEl;
    btnMuteEl;
    btnStressTestEl;
    btnClearEl;
    btnChiselTrimEl;
    btnStampSealEl;
    thesisPreviewEl;
    diagnosticBannerEl;
    titleBestEl;
    slotEls;
    slotTextEls;
    slotHintEls;
    checkEls;
    constructor(vfx, audio) {
      this.vfx = vfx;
      this.audio = audio;
      this.workbenchEl = this.mustEl("workbench");
      this.titleOverlayEl = this.mustEl("title-overlay");
      this.outlineOverlayEl = this.mustEl("outline-overlay");
      this.summaryOverlayEl = this.mustEl("summary-overlay");
      this.helpOverlayEl = this.mustEl("help-overlay");
      this.forgeStageEl = this.mustEl("forge-stage");
      this.trayPanelEl = this.mustEl("tray-panel");
      this.trayGridEl = this.mustEl("tray-grid");
      this.chiselPanelEl = this.mustEl("chisel-panel");
      this.chiselSentenceEl = this.mustEl("chisel-sentence");
      this.chiselSubtitleEl = this.mustEl("chisel-subtitle");
      this.hudLevelEl = this.mustEl("hud-level");
      this.hudTopicTagEl = this.mustEl("hud-topic-tag");
      this.hudPromptEl = this.mustEl("hud-prompt");
      this.hudScoreEl = this.mustEl("hud-score");
      this.hudStreakEl = this.mustEl("hud-streak");
      this.btnMuteEl = this.mustEl("btn-mute");
      this.btnStressTestEl = this.mustEl("btn-stress-test");
      this.btnClearEl = this.mustEl("btn-clear");
      this.btnChiselTrimEl = this.mustEl("btn-chisel-trim");
      this.btnStampSealEl = this.mustEl("btn-stamp-seal");
      this.thesisPreviewEl = this.mustEl("thesis-preview");
      this.diagnosticBannerEl = this.mustEl("diagnostic-banner");
      this.titleBestEl = this.mustEl("title-best");
      this.slotEls = {
        topic: this.mustEl("slot-topic"),
        claim: this.mustEl("slot-claim"),
        reasoning: this.mustEl("slot-reasoning")
      };
      this.slotTextEls = {
        topic: this.mustEl("slot-topic-text"),
        claim: this.mustEl("slot-claim-text"),
        reasoning: this.mustEl("slot-reasoning-text")
      };
      this.slotHintEls = {
        topic: this.mustEl("slot-topic-hint"),
        claim: this.mustEl("slot-claim-hint"),
        reasoning: this.mustEl("slot-reasoning-hint")
      };
      this.checkEls = {
        debatable: this.mustEl("check-debatable"),
        specific: this.mustEl("check-specific"),
        provable: this.mustEl("check-provable")
      };
      this.bindEvents();
      this.registerWindowHandle();
    }
    mustEl(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing DOM element #${id}`);
      return el;
    }
    async init() {
      await this.audio.init();
      this.progress = await loadProgress();
      this.updateTitleBest();
      this.updateMuteButton();
      setupAutoSave(() => ({
        highScore: Math.max(this.progress.highScore, this.score),
        bestStreak: Math.max(this.progress.bestStreak, this.bestRunStreak),
        completedBlueprints: Math.max(this.progress.completedBlueprints, this.forgedTheses.length)
      }));
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      const hintEl = document.getElementById("tray-hint");
      if (hintEl && isCoarse) {
        hintEl.textContent = "Drag a tile into a lock slot, or tap a tile to snap it in.";
      }
    }
    updateTitleBest() {
      if (this.progress.highScore > 0) {
        this.titleBestEl.textContent = `BEST FORGE SCORE: ${this.progress.highScore}  \u2022  BEST STREAK: ${this.progress.bestStreak}`;
      } else {
        this.titleBestEl.textContent = "6 ESSAY BLUEPRINTS READY ON THE DRAFTING TABLE";
      }
    }
    updateMuteButton() {
      const muted = this.audio.isMuted();
      this.btnMuteEl.innerHTML = muted ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>` : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>`;
      this.btnMuteEl.setAttribute("aria-pressed", String(muted));
    }
    bindEvents() {
      this.mustEl("btn-start").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("click");
        this.startNewRun();
      });
      this.mustEl("btn-play-again").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("click");
        this.startNewRun();
      });
      this.mustEl("btn-next-blueprint").addEventListener("click", () => {
        this.audio.play("click");
        this.advanceBlueprint();
      });
      this.btnMuteEl.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.toggleMute();
        this.updateMuteButton();
      });
      this.mustEl("btn-help").addEventListener("click", () => {
        this.audio.play("click");
        this.helpOverlayEl.classList.remove("hidden");
      });
      this.mustEl("btn-close-help").addEventListener("click", () => {
        this.audio.play("click");
        this.helpOverlayEl.classList.add("hidden");
      });
      this.btnClearEl.addEventListener("click", () => {
        if (this.phase !== "assembling") return;
        this.audio.play("click");
        this.clearSlots();
      });
      this.btnStressTestEl.addEventListener("click", () => {
        if (this.phase !== "assembling") return;
        this.runStressTest();
      });
      this.btnChiselTrimEl.addEventListener("click", () => {
        if (this.phase !== "chiseling") return;
        this.applyChiselTrim();
      });
      this.btnStampSealEl.addEventListener("click", () => {
        if (this.phase !== "chiseling") return;
        this.stampBlueprintSeal();
      });
      for (const kind of SLOT_ORDER) {
        const slotEl = this.slotEls[kind];
        slotEl.addEventListener("click", () => {
          if (this.phase !== "assembling") return;
          if (this.placed[kind]) {
            this.placed[kind] = null;
            this.selectedSlot = kind;
            this.audio.play("click", { rate: 0.9 });
            this.resetChecklistUI();
            this.renderSlots();
            this.renderTray();
          } else {
            this.selectedSlot = this.selectedSlot === kind ? null : kind;
            this.audio.play("click", { rate: 1.05 });
            this.renderSlots();
          }
        });
      }
      window.addEventListener("pointermove", this.handlePointerMove);
      window.addEventListener("pointerup", this.handlePointerUp);
      window.addEventListener("pointercancel", this.handlePointerUp);
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.audio.play("click");
          this.startNewRun();
          return;
        }
        if (!this.helpOverlayEl.classList.contains("hidden") && e.key === "Escape") {
          this.helpOverlayEl.classList.add("hidden");
          return;
        }
        if (this.screen === "playing" && this.phase === "assembling" && e.key === "Enter") {
          if (!this.btnStressTestEl.disabled) {
            this.runStressTest();
          }
        }
      });
    }
    startNewRun() {
      this.screen = "playing";
      this.levelIndex = 0;
      this.score = 0;
      this.streak = 0;
      this.bestRunStreak = 0;
      this.forgedTheses = [];
      this.titleOverlayEl.classList.add("hidden");
      this.summaryOverlayEl.classList.add("hidden");
      this.outlineOverlayEl.classList.add("hidden");
      this.helpOverlayEl.classList.add("hidden");
      this.workbenchEl.classList.remove("hidden");
      this.loadLevel(0);
    }
    get currentLevel() {
      return BLUEPRINT_LEVELS[this.levelIndex] ?? BLUEPRINT_LEVELS[0];
    }
    loadLevel(index) {
      this.levelIndex = index;
      this.phase = "assembling";
      this.attemptsThisLevel = 0;
      this.chiselDone = false;
      this.selectedSlot = null;
      this.placed = { topic: null, claim: null, reasoning: null };
      const level = this.currentLevel;
      this.shuffledTiles = this.interleaveTiles(level.tiles, index);
      this.hudLevelEl.textContent = `BLUEPRINT ${index + 1} / ${BLUEPRINT_LEVELS.length}`;
      this.hudTopicTagEl.textContent = `ESSAY PROMPT \u2022 ${level.category}`;
      this.hudPromptEl.textContent = level.prompt;
      this.trayPanelEl.classList.remove("hidden");
      this.chiselPanelEl.classList.add("hidden");
      this.outlineOverlayEl.classList.add("hidden");
      this.resetChecklistUI();
      this.setDiagnostic(
        "Snap Topic + Claim + Line of Reasoning into the 3 locks. Watch out for bare facts, announcements, and vague claims!",
        "neutral"
      );
      this.updateHudStats();
      this.renderSlots();
      this.renderTray();
      this.syncHandle();
    }
    interleaveTiles(tiles, seed) {
      const arr = [...tiles];
      let s = (seed + 1) * 9301 + 49297;
      for (let i = arr.length - 1; i > 0; i--) {
        s = (s * 9301 + 49297) % 233280;
        const j = s % (i + 1);
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }
    updateHudStats() {
      this.hudScoreEl.textContent = String(this.score);
      this.hudStreakEl.textContent = String(this.streak);
    }
    resetChecklistUI() {
      this.checklist = { debatable: "idle", specific: "idle", provable: "idle" };
      this.renderChecklist();
      for (const kind of SLOT_ORDER) {
        this.slotEls[kind].classList.remove("slot-error", "slot-locked");
      }
    }
    renderChecklist() {
      ["debatable", "specific", "provable"].forEach((key) => {
        const el = this.checkEls[key];
        el.classList.remove("pass", "fail");
        if (this.checklist[key] === "pass") el.classList.add("pass");
        if (this.checklist[key] === "fail") el.classList.add("fail");
      });
    }
    setDiagnostic(message, tone) {
      this.diagnosticBannerEl.textContent = message;
      this.diagnosticBannerEl.classList.remove("error", "success");
      if (tone !== "neutral") {
        this.diagnosticBannerEl.classList.add(tone);
      }
    }
    renderSlots() {
      for (const kind of SLOT_ORDER) {
        const el = this.slotEls[kind];
        const tile = this.placed[kind];
        el.classList.toggle("filled", Boolean(tile));
        el.classList.toggle("selected", this.selectedSlot === kind && !tile);
        if (tile) {
          this.slotTextEls[kind].textContent = tile.text;
          this.slotHintEls[kind].textContent = this.phase === "assembling" ? "Click to return" : "Locked \u2713";
        } else {
          this.slotTextEls[kind].textContent = `Drop or click a ${SLOT_LABELS[kind]} tile...`;
          this.slotHintEls[kind].textContent = "";
        }
      }
      const allFilled = SLOT_ORDER.every((k) => this.placed[k] !== null);
      this.btnStressTestEl.disabled = !allFilled || this.phase !== "assembling";
      if (this.placed.topic || this.placed.claim || this.placed.reasoning) {
        const parts = SLOT_ORDER.map(
          (k) => this.placed[k] ? this.placed[k].text : `[${SLOT_LABELS[k]}]`
        );
        this.thesisPreviewEl.innerHTML = `<span class="preview-label">THESIS BEAM:</span> ${this.escapeHtml(parts.join(" "))}`;
      } else {
        this.thesisPreviewEl.innerHTML = '<span class="preview-label">THESIS BEAM:</span> <span class="placeholder">Snap Topic + Claim + Line of Reasoning into the 3 locks above.</span>';
      }
      this.syncHandle();
    }
    renderTray() {
      this.trayGridEl.innerHTML = "";
      const placedIds = new Set(
        SLOT_ORDER.map((k) => this.placed[k]?.id).filter((id) => Boolean(id))
      );
      for (const tile of this.shuffledTiles) {
        if (placedIds.has(tile.id)) continue;
        const card = document.createElement("div");
        card.className = "phrase-tile";
        card.dataset.tileId = tile.id;
        card.dataset.kind = tile.kind;
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");
        const kindLabel = SLOT_LABELS[tile.kind];
        card.innerHTML = `
        <div class="tile-meta">
          <span>${kindLabel}</span>
          <span>DRAG / TAP</span>
        </div>
        <div class="tile-text">${this.escapeHtml(tile.text)}</div>
      `;
        card.addEventListener("pointerdown", (ev) => this.onTilePointerDown(ev, tile, card));
        card.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            this.placeTileSmart(tile);
          }
        });
        this.trayGridEl.appendChild(card);
      }
    }
    onTilePointerDown(ev, tile, cardEl) {
      if (this.phase !== "assembling") return;
      ev.preventDefault();
      this.audio.unlockAndStartBgm();
      this.dragTile = tile;
      this.dragStartX = ev.clientX;
      this.dragStartY = ev.clientY;
      this.dragMoved = false;
      this.dragSourceEl = cardEl;
    }
    handlePointerMove = (ev) => {
      if (!this.dragTile) return;
      const dx = ev.clientX - this.dragStartX;
      const dy = ev.clientY - this.dragStartY;
      if (!this.dragMoved && Math.hypot(dx, dy) > 8) {
        this.dragMoved = true;
        this.dragSourceEl?.classList.add("dragging-source");
        this.dragGhost = document.createElement("div");
        this.dragGhost.className = "drag-ghost";
        this.dragGhost.textContent = this.dragTile.text;
        document.body.appendChild(this.dragGhost);
      }
      if (this.dragMoved && this.dragGhost) {
        this.dragGhost.style.left = `${ev.clientX}px`;
        this.dragGhost.style.top = `${ev.clientY}px`;
        const hovered = this.findSlotAtPoint(ev.clientX, ev.clientY);
        for (const kind of SLOT_ORDER) {
          this.slotEls[kind].classList.toggle("drag-over", hovered === kind);
        }
      }
    };
    handlePointerUp = (ev) => {
      if (!this.dragTile) return;
      const tile = this.dragTile;
      const moved = this.dragMoved;
      this.dragTile = null;
      this.dragMoved = false;
      this.dragSourceEl?.classList.remove("dragging-source");
      this.dragSourceEl = null;
      if (this.dragGhost) {
        this.dragGhost.remove();
        this.dragGhost = null;
      }
      for (const kind of SLOT_ORDER) {
        this.slotEls[kind].classList.remove("drag-over");
      }
      if (moved) {
        const targetSlot = this.findSlotAtPoint(ev.clientX, ev.clientY);
        if (targetSlot) {
          this.placeTileInSlot(tile, targetSlot);
        }
      } else {
        this.placeTileSmart(tile);
      }
    };
    findSlotAtPoint(x, y) {
      for (const kind of SLOT_ORDER) {
        const rect = this.slotEls[kind].getBoundingClientRect();
        if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
          return kind;
        }
      }
      return null;
    }
    placeTileSmart(tile) {
      if (this.phase !== "assembling") return;
      let target = tile.kind;
      if (this.selectedSlot && !this.placed[this.selectedSlot]) {
        target = this.selectedSlot;
      }
      this.placeTileInSlot(tile, target);
    }
    placeTileInSlot(tile, slot) {
      if (this.phase !== "assembling") return;
      for (const k of SLOT_ORDER) {
        if (this.placed[k]?.id === tile.id) {
          this.placed[k] = null;
        }
      }
      this.placed[slot] = tile;
      this.selectedSlot = null;
      this.resetChecklistUI();
      this.renderSlots();
      this.renderTray();
      this.audio.play("snap", { rate: slot === "topic" ? 0.96 : slot === "claim" ? 1.04 : 1.12 });
      const rect = this.slotEls[slot].getBoundingClientRect();
      this.vfx.emitSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, SLOT_COLORS[slot], 16);
      gsapWithCSS.fromTo(
        this.slotEls[slot],
        { scale: 0.95 },
        { scale: 1, duration: 0.22, ease: "back.out(2)" }
      );
    }
    clearSlots() {
      this.placed = { topic: null, claim: null, reasoning: null };
      this.selectedSlot = null;
      this.resetChecklistUI();
      this.setDiagnostic("Slots cleared. Snap a fresh Topic, Claim, and Line of Reasoning!", "neutral");
      this.renderSlots();
      this.renderTray();
    }
    runStressTest() {
      if (this.phase !== "assembling") return;
      const topic = this.placed.topic;
      const claim = this.placed.claim;
      const reasoning = this.placed.reasoning;
      if (!topic || !claim || !reasoning) return;
      this.attemptsThisLevel += 1;
      this.phase = "testing";
      this.btnStressTestEl.disabled = true;
      const badSlots = [];
      let failDebatable = false;
      let failSpecific = false;
      let failProvable = false;
      let clue = "";
      for (const kind of SLOT_ORDER) {
        const tile = this.placed[kind];
        if (tile.kind !== kind) {
          badSlots.push(kind);
          failSpecific = true;
          if (!clue) {
            clue = `Misaligned lock! That tile is a ${SLOT_LABELS[tile.kind]}\u2014move it to the ${SLOT_LABELS[tile.kind]} slot.`;
          }
        } else if (!tile.isValid) {
          badSlots.push(kind);
          if (tile.fails?.debatable) failDebatable = true;
          if (tile.fails?.specific) failSpecific = true;
          if (tile.fails?.provable) failProvable = true;
          if (!clue && tile.diagnostic) {
            clue = tile.diagnostic;
          }
        }
      }
      this.checklist = {
        debatable: failDebatable ? "fail" : "pass",
        specific: failSpecific ? "fail" : "pass",
        provable: failProvable ? "fail" : "pass"
      };
      this.renderChecklist();
      if (badSlots.length > 0) {
        this.streak = 0;
        this.updateHudStats();
        this.audio.play("bounce");
        this.setDiagnostic(clue || "Thesis draft failed the Stress-Test\u2014swap out the weak lock!", "error");
        for (const s of badSlots) {
          this.slotEls[s].classList.add("slot-error");
          const rect = this.slotEls[s].getBoundingClientRect();
          this.vfx.emitSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, "#ff6b6b", 22);
        }
        gsapWithCSS.fromTo(
          this.forgeStageEl,
          { x: -10 },
          {
            x: 0,
            duration: 0.42,
            ease: "elastic.out(1.2, 0.35)",
            onComplete: () => {
              this.phase = "assembling";
              this.renderSlots();
            }
          }
        );
        this.syncHandle();
        return;
      }
      this.audio.play("unlock");
      for (const kind of SLOT_ORDER) {
        this.slotEls[kind].classList.add("slot-locked");
        const rect = this.slotEls[kind].getBoundingClientRect();
        this.vfx.emitSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, "#46e09c", 20);
      }
      this.setDiagnostic(
        "Stress-Test PASSED! Debatable, Specific, and Provable. Use the Refining Chisel to polish clunky phrasing for +150!",
        "success"
      );
      this.enterChiselPhase();
    }
    enterChiselPhase() {
      this.phase = "chiseling";
      this.chiselDone = false;
      this.trayPanelEl.classList.add("hidden");
      this.chiselPanelEl.classList.remove("hidden");
      this.btnChiselTrimEl.disabled = false;
      this.btnChiselTrimEl.textContent = "Chisel Clunky Phrasing (+150)";
      this.btnStampSealEl.textContent = "Skip Polish & Stamp Seal \u2192";
      this.chiselSubtitleEl.textContent = "Your thesis passed! Click the highlighted clunky phrase below (or the Chisel button) to trim it razor-sharp.";
      this.renderChiselSentence();
      this.renderSlots();
      this.syncHandle();
    }
    renderChiselSentence() {
      const level = this.currentLevel;
      const rawSentence = `${this.placed.topic.text} ${this.placed.claim.text} ${this.placed.reasoning.text}`;
      const { clunkyPhrase, polishedPhrase } = level.chisel;
      if (!this.chiselDone) {
        const idx = rawSentence.indexOf(clunkyPhrase);
        if (idx >= 0) {
          const before = this.escapeHtml(rawSentence.slice(0, idx));
          const target = this.escapeHtml(clunkyPhrase);
          const after = this.escapeHtml(rawSentence.slice(idx + clunkyPhrase.length));
          this.chiselSentenceEl.innerHTML = `${before}<span class="clunky-target" id="clunky-phrase-btn" role="button" tabindex="0" title="Click to chisel!">${target}</span>${after}`;
          const spanBtn = document.getElementById("clunky-phrase-btn");
          spanBtn?.addEventListener("click", () => this.applyChiselTrim());
          spanBtn?.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              this.applyChiselTrim();
            }
          });
        } else {
          this.chiselSentenceEl.textContent = rawSentence;
        }
      } else {
        const idx = level.polishedThesis.indexOf(polishedPhrase);
        if (idx >= 0) {
          const before = this.escapeHtml(level.polishedThesis.slice(0, idx));
          const clean = this.escapeHtml(polishedPhrase);
          const after = this.escapeHtml(level.polishedThesis.slice(idx + polishedPhrase.length));
          this.chiselSentenceEl.innerHTML = `${before}<span class="polished-span">${clean}</span>${after}`;
        } else {
          this.chiselSentenceEl.textContent = level.polishedThesis;
        }
      }
    }
    applyChiselTrim() {
      if (this.phase !== "chiseling" || this.chiselDone) return;
      this.chiselDone = true;
      this.audio.play("chisel");
      const rect = this.chiselSentenceEl.getBoundingClientRect();
      this.vfx.emitChiselShavings(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5);
      this.renderChiselSentence();
      this.chiselSubtitleEl.textContent = `Polished! ${this.currentLevel.chisel.explanation}`;
      this.btnChiselTrimEl.disabled = true;
      this.btnChiselTrimEl.textContent = "Chisel Polish Applied (+150) \u2713";
      this.btnStampSealEl.textContent = "Stamp Blueprint Seal \u2192";
      this.btnStampSealEl.className = "btn-primary";
      gsapWithCSS.fromTo(
        this.chiselSentenceEl,
        { scale: 0.98 },
        { scale: 1, duration: 0.25, ease: "back.out(2)" }
      );
      this.syncHandle();
    }
    stampBlueprintSeal() {
      if (this.phase !== "chiseling") return;
      this.phase = "sealed";
      const level = this.currentLevel;
      const basePoints = 300;
      const firstTryBonus = this.attemptsThisLevel === 1 ? 100 : 0;
      const chiselBonus = this.chiselDone ? 150 : 0;
      this.streak += 1;
      this.bestRunStreak = Math.max(this.bestRunStreak, this.streak);
      const streakBonus = this.streak > 1 ? (this.streak - 1) * 50 : 0;
      const roundTotal = basePoints + firstTryBonus + chiselBonus + streakBonus;
      this.score += roundTotal;
      this.updateHudStats();
      const finalThesis = this.chiselDone ? level.polishedThesis : `${this.placed.topic.text} ${this.placed.claim.text} ${this.placed.reasoning.text}`;
      this.forgedTheses.push({ title: level.title, thesis: finalThesis });
      this.progress.highScore = Math.max(this.progress.highScore, this.score);
      this.progress.bestStreak = Math.max(this.progress.bestStreak, this.bestRunStreak);
      this.progress.completedBlueprints = Math.max(
        this.progress.completedBlueprints,
        this.forgedTheses.length
      );
      void saveProgress(this.progress);
      this.mustEl("outline-heading").textContent = level.title;
      this.mustEl("sealed-thesis-box").textContent = `"${finalThesis}"`;
      const outlineList = this.mustEl("outline-list");
      outlineList.innerHTML = level.outline.map(
        (pt) => `
        <div class="outline-item">
          <div class="outline-item-title">${this.escapeHtml(pt.heading)}</div>
          <div class="outline-item-desc">${this.escapeHtml(pt.detail)}</div>
        </div>
      `
      ).join("");
      const breakdownEl = this.mustEl("score-breakdown");
      breakdownEl.innerHTML = [
        `<span class="score-chip">FORGE BASE +${basePoints}</span>`,
        firstTryBonus > 0 ? `<span class="score-chip">FIRST-TRY +${firstTryBonus}</span>` : "",
        chiselBonus > 0 ? `<span class="score-chip">CHISEL POLISH +${chiselBonus}</span>` : "",
        streakBonus > 0 ? `<span class="score-chip">STREAK \xD7${this.streak} +${streakBonus}</span>` : "",
        `<span class="score-chip"><strong>ROUND +${roundTotal}</strong></span>`
      ].filter(Boolean).join("");
      const nextBtn = this.mustEl("btn-next-blueprint");
      nextBtn.textContent = this.levelIndex + 1 < BLUEPRINT_LEVELS.length ? "Next Blueprint \u2192" : "View Master Smith Folio \u2192";
      this.btnStampSealEl.className = "btn-secondary";
      this.outlineOverlayEl.classList.remove("hidden");
      this.audio.play("stamp");
      const sealImg = this.mustEl("wax-seal-img");
      gsapWithCSS.fromTo(
        sealImg,
        { scale: 2.3, rotation: -24, opacity: 0 },
        {
          scale: 1,
          rotation: 0,
          opacity: 1,
          duration: 0.42,
          ease: "back.out(1.7)",
          onComplete: () => {
            const r = sealImg.getBoundingClientRect();
            this.vfx.emitSealBurst(r.left + r.width / 2, r.top + r.height / 2);
          }
        }
      );
      this.syncHandle();
    }
    advanceBlueprint() {
      if (this.levelIndex + 1 < BLUEPRINT_LEVELS.length) {
        this.loadLevel(this.levelIndex + 1);
      } else {
        this.showSummary();
      }
    }
    showSummary() {
      this.screen = "gameover";
      this.outlineOverlayEl.classList.add("hidden");
      this.workbenchEl.classList.add("hidden");
      this.summaryOverlayEl.classList.remove("hidden");
      this.audio.play("fanfare");
      const rank = this.score >= 3200 ? "Grandmaster Essay Smith" : this.score >= 2400 ? "Master Thesis Smith" : "Journeyman Thesis Smith";
      this.mustEl("summary-rank").textContent = rank;
      this.mustEl("summary-stats").innerHTML = `
      <span class="score-chip">FINAL SCORE: <strong>${this.score}</strong></span>
      <span class="score-chip">BEST SCORE: <strong>${this.progress.highScore}</strong></span>
      <span class="score-chip">BEST STREAK: <strong>${this.bestRunStreak}</strong></span>
      <span class="score-chip">BLUEPRINTS SEALED: <strong>${this.forgedTheses.length} / ${BLUEPRINT_LEVELS.length}</strong></span>
    `;
      this.mustEl("summary-theses").innerHTML = this.forgedTheses.map(
        (item, idx) => `
        <div class="outline-item">
          <div class="outline-item-title">${idx + 1}. ${this.escapeHtml(item.title)}</div>
          <div class="outline-item-desc">${this.escapeHtml(item.thesis)}</div>
        </div>
      `
      ).join("");
      this.vfx.emitSealBurst(window.innerWidth * 0.5, window.innerHeight * 0.35);
      this.syncHandle();
    }
    escapeHtml(str) {
      return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
    getSnapshot() {
      return {
        screen: this.screen,
        phase: this.phase,
        score: this.score,
        highScore: this.progress.highScore,
        streak: this.streak,
        lives: 3,
        levelIndex: this.levelIndex,
        totalLevels: BLUEPRINT_LEVELS.length,
        placed: {
          topic: this.placed.topic?.id ?? null,
          claim: this.placed.claim?.id ?? null,
          reasoning: this.placed.reasoning?.id ?? null
        },
        checklist: { ...this.checklist },
        chiselDone: this.chiselDone,
        muted: this.audio.isMuted(),
        player: {
          x: Math.round(window.innerWidth * 0.5),
          y: Math.round(window.innerHeight * 0.5),
          score: this.score,
          streak: this.streak
        }
      };
    }
    syncHandle() {
      if (window.game) {
        window.game.state = this.getSnapshot();
      }
    }
    registerWindowHandle() {
      const handle = {
        state: this.getSnapshot(),
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          for (let i = 0; i < steps; i++) {
            this.vfx.step(1 / 60);
          }
          this.syncHandle();
        },
        pause: () => this.vfx.setPaused(true),
        resume: () => this.vfx.setPaused(false),
        startGame: () => this.startNewRun(),
        selectTile: (tileId, slot) => {
          const found = this.currentLevel.tiles.find((t) => t.id === tileId);
          if (found) {
            this.placeTileInSlot(found, slot ?? found.kind);
          }
        },
        stressTest: () => this.runStressTest(),
        chiselTrim: () => this.applyChiselTrim(),
        stampSeal: () => this.stampBlueprintSeal(),
        nextBlueprint: () => this.advanceBlueprint()
      };
      window.game = handle;
    }
  };

  // src/main.ts
  async function bootstrap() {
    try {
      await document.fonts.ready;
    } catch {
    }
    const canvas = document.getElementById("forge-canvas");
    if (!canvas) {
      throw new Error("Missing #forge-canvas element");
    }
    const vfx = new ForgeVfxCanvas(canvas);
    const audio = new ForgeAudio();
    const game = new ThesisForgeGame(vfx, audio);
    await game.init();
  }
  void bootstrap();
})();
/*! Bundled license information:

gsap/gsap-core.js:
  (*!
   * GSAP 3.15.1
   * https://gsap.com
   *
   * @license Copyright 2008-2026, GreenSock. All rights reserved.
   * Subject to the terms at https://gsap.com/standard-license
   * @author: Jack Doyle, jack@greensock.com
  *)

gsap/CSSPlugin.js:
  (*!
   * CSSPlugin 3.15.1
   * https://gsap.com
   *
   * Copyright 2008-2026, GreenSock. All rights reserved.
   * Subject to the terms at https://gsap.com/standard-license
   * @author: Jack Doyle, jack@greensock.com
  *)
*/
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9zeXN0ZW1zL2F1ZGlvLnRzIiwgIi4uL3NyYy9zeXN0ZW1zL3ZmeC50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2dzYXAvZ3NhcC1jb3JlLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZ3NhcC9DU1NQbHVnaW4uanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9nc2FwL2luZGV4LmpzIiwgIi4uL3NyYy9kYXRhL2JsdWVwcmludHMudHMiLCAiLi4vc3JjL3N5c3RlbXMvc3RvcmFnZS50cyIsICIuLi9zcmMvZ2FtZS50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhOYW1lID0gJ3NuYXAnIHwgJ2NsaWNrJyB8ICd1bmxvY2snIHwgJ2JvdW5jZScgfCAnY2hpc2VsJyB8ICdzdGFtcCcgfCAnZmFuZmFyZSc7XG5cbmV4cG9ydCBjbGFzcyBGb3JnZUF1ZGlvIHtcbiAgcHJpdmF0ZSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAndGhlc2lzX2ZvcmdlX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDAsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vd29ya3Nob3BfYmdtLm1wMycsXG4gICAgICAgIHNuYXA6ICdhc3NldHMvYXVkaW8vc25hcC53YXYnLFxuICAgICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9jbGljay53YXYnLFxuICAgICAgICB1bmxvY2s6ICdhc3NldHMvYXVkaW8vdW5sb2NrLndhdicsXG4gICAgICAgIGJvdW5jZTogJ2Fzc2V0cy9hdWRpby9ib3VuY2Uud2F2JyxcbiAgICAgICAgY2hpc2VsOiAnYXNzZXRzL2F1ZGlvL2NoaXNlbC53YXYnLFxuICAgICAgICBzdGFtcDogJ2Fzc2V0cy9hdWRpby9zdGFtcC53YXYnLFxuICAgICAgICBmYW5mYXJlOiAnYXNzZXRzL2F1ZGlvL2ZhbmZhcmUud2F2JyxcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gQXVkaW8gZGVjb2RlIGZhaWx1cmVzIHNob3VsZCBuZXZlciBibG9jayBnYW1lcGxheVxuICAgIH1cbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheShuYW1lOiBTZnhOYW1lLCBvcHRzPzogeyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXI7IHZvbHVtZT86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KG5hbWUsIHtcbiAgICAgIHZvbHVtZTogb3B0cz8udm9sdW1lID8/IDAuODUsXG4gICAgICByYXRlOiBvcHRzPy5yYXRlID8/IDEsXG4gICAgICBqaXR0ZXI6IG9wdHM/LmppdHRlciA/PyAwLjA0LFxuICAgIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBuZXh0ID0gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbmV4dDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbnRlcmZhY2UgUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbiAgZ3Jhdml0eTogbnVtYmVyO1xuICBzaGFwZTogJ2NpcmNsZScgfCAnc3BhcmsnIHwgJ3NoYXJkJztcbiAgcm90OiBudW1iZXI7XG4gIHZyb3Q6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIER1c3RNb3RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFB1bHNlUmluZyB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgbWF4UmFkaXVzOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xufVxuXG5leHBvcnQgY2xhc3MgRm9yZ2VWZnhDYW52YXMge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmdJbWc6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYmdSZWFkeSA9IGZhbHNlO1xuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSByaW5nczogUHVsc2VSaW5nW10gPSBbXTtcbiAgcHJpdmF0ZSBtb3RlczogRHVzdE1vdGVbXSA9IFtdO1xuICBwcml2YXRlIHJhZklkID0gMDtcbiAgcHJpdmF0ZSBsYXN0VHMgPSAwO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjb250ZXh0IGZvciBGb3JnZVZmeENhbnZhcycpO1xuICAgIH1cbiAgICB0aGlzLmN0eCA9IGN0eDtcblxuICAgIHRoaXMuYmdJbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLmJnSW1nLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdSZWFkeSA9IHRydWU7XG4gICAgfTtcbiAgICB0aGlzLmJnSW1nLnNyYyA9ICdhc3NldHMvYmFja2dyb3VuZHMvd29ya3Nob3BfYmcucG5nJztcblxuICAgIHRoaXMucmVzaXplKCk7XG4gICAgdGhpcy5zZWVkRHVzdE1vdGVzKCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplKTtcbiAgICB0aGlzLnN0YXJ0TG9vcCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUgPSAoKTogdm9pZCA9PiB7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfTtcblxuICByZXNpemUoKTogdm9pZCB7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMzIwLCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgyNDAsIHdpbmRvdy5pbm5lckhlaWdodCk7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZCh0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0odGhpcy5kcHIsIDAsIDAsIHRoaXMuZHByLCAwLCAwKTtcbiAgfVxuXG4gIHByaXZhdGUgc2VlZER1c3RNb3RlcygpOiB2b2lkIHtcbiAgICB0aGlzLm1vdGVzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzNjsgaSsrKSB7XG4gICAgICB0aGlzLm1vdGVzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpICogdGhpcy53aWR0aCxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSAqIHRoaXMuaGVpZ2h0LFxuICAgICAgICByOiAxICsgTWF0aC5yYW5kb20oKSAqIDIuMixcbiAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEyLFxuICAgICAgICB2eTogLTUgLSBNYXRoLnJhbmRvbSgpICogMTAsXG4gICAgICAgIGFscGhhOiAwLjE0ICsgTWF0aC5yYW5kb20oKSAqIDAuMjgsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBzZXRQYXVzZWQocGF1c2VkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBwYXVzZWQ7XG4gIH1cblxuICBlbWl0U3BhcmtzKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogc3RyaW5nLCBjb3VudCA9IDIwKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZWVkID0gNzAgKyBNYXRoLnJhbmRvbSgpICogMjIwO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkIC0gNDAsXG4gICAgICAgIHNpemU6IDIuMiArIE1hdGgucmFuZG9tKCkgKiAzLjUsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuMzUgKyBNYXRoLnJhbmRvbSgpICogMC40LFxuICAgICAgICBjb2xvcixcbiAgICAgICAgZ3Jhdml0eTogMzQwLFxuICAgICAgICBzaGFwZTogaSAlIDIgPT09IDAgPyAnc3BhcmsnIDogJ2NpcmNsZScsXG4gICAgICAgIHJvdDogYW5nbGUsXG4gICAgICAgIHZyb3Q6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDgsXG4gICAgICB9KTtcbiAgICB9XG4gICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgcmFkaXVzOiAxMCxcbiAgICAgIG1heFJhZGl1czogOTAsXG4gICAgICBsaWZlOiAwLFxuICAgICAgbWF4TGlmZTogMC40MixcbiAgICAgIGNvbG9yLFxuICAgIH0pO1xuICB9XG5cbiAgZW1pdENoaXNlbFNoYXZpbmdzKHg6IG51bWJlciwgeTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY29sb3JzID0gWycjZjdkOTc5JywgJyNlNWEzMzYnLCAnI2ZmZjJjMicsICcjYzg4ZDJjJ107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyODsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IC1NYXRoLlBJICogMC4xNSAtIE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMC43O1xuICAgICAgY29uc3Qgc3BlZWQgPSA5MCArIE1hdGgucmFuZG9tKCkgKiAyNDA7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogeCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDgwLFxuICAgICAgICB5OiB5ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTYsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICBzaXplOiAzICsgTWF0aC5yYW5kb20oKSAqIDQuNSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC41ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICAgIGNvbG9yOiBjb2xvcnNbaSAlIGNvbG9ycy5sZW5ndGhdLFxuICAgICAgICBncmF2aXR5OiA0NjAsXG4gICAgICAgIHNoYXBlOiAnc2hhcmQnLFxuICAgICAgICByb3Q6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJLFxuICAgICAgICB2cm90OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxNCxcbiAgICAgIH0pO1xuICAgIH1cbiAgICB0aGlzLnJpbmdzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICByYWRpdXM6IDE0LFxuICAgICAgbWF4UmFkaXVzOiAxMzAsXG4gICAgICBsaWZlOiAwLFxuICAgICAgbWF4TGlmZTogMC41LFxuICAgICAgY29sb3I6ICcjZjRjNzYyJyxcbiAgICB9KTtcbiAgfVxuXG4gIGVtaXRTZWFsQnVyc3QoeDogbnVtYmVyLCB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjb2xvcnMgPSBbJyNlNTQ4NGQnLCAnI2Y0Yzc2MicsICcjZmZmM2NmJywgJyMzZWM0OGYnXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQyOyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKGkgLyA0MikgKiBNYXRoLlBJICogMiArIE1hdGgucmFuZG9tKCkgKiAwLjEyO1xuICAgICAgY29uc3Qgc3BlZWQgPSAxMTAgKyBNYXRoLnJhbmRvbSgpICogMjYwO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICBzaXplOiAzICsgTWF0aC5yYW5kb20oKSAqIDQuNSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC42NSArIE1hdGgucmFuZG9tKCkgKiAwLjQ1LFxuICAgICAgICBjb2xvcjogY29sb3JzW2kgJSBjb2xvcnMubGVuZ3RoXSxcbiAgICAgICAgZ3Jhdml0eTogMTkwLFxuICAgICAgICBzaGFwZTogaSAlIDMgPT09IDAgPyAnc2hhcmQnIDogJ3NwYXJrJyxcbiAgICAgICAgcm90OiBhbmdsZSxcbiAgICAgICAgdnJvdDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTAsXG4gICAgICB9KTtcbiAgICB9XG4gICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgcmFkaXVzOiAxNixcbiAgICAgIG1heFJhZGl1czogMjEwLFxuICAgICAgbGlmZTogMCxcbiAgICAgIG1heExpZmU6IDAuNjUsXG4gICAgICBjb2xvcjogJyNmNGM3NjInLFxuICAgIH0pO1xuICB9XG5cbiAgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMCwgZHQpKTtcbiAgICB0aGlzLnRpbWUgKz0gY2xhbXBlZER0O1xuXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMubW90ZXMpIHtcbiAgICAgIG0ueCArPSBtLnZ4ICogY2xhbXBlZER0ICsgTWF0aC5zaW4odGhpcy50aW1lICogMC45ICsgbS5waGFzZSkgKiA0ICogY2xhbXBlZER0O1xuICAgICAgbS55ICs9IG0udnkgKiBjbGFtcGVkRHQ7XG4gICAgICBpZiAobS55IDwgLTEwKSB7XG4gICAgICAgIG0ueSA9IHRoaXMuaGVpZ2h0ICsgMTA7XG4gICAgICAgIG0ueCA9IE1hdGgucmFuZG9tKCkgKiB0aGlzLndpZHRoO1xuICAgICAgfVxuICAgICAgaWYgKG0ueCA8IC0xMCkgbS54ID0gdGhpcy53aWR0aCArIDEwO1xuICAgICAgaWYgKG0ueCA+IHRoaXMud2lkdGggKyAxMCkgbS54ID0gLTEwO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlICs9IGNsYW1wZWREdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnZ5ICs9IHAuZ3Jhdml0eSAqIGNsYW1wZWREdDtcbiAgICAgIHAueCArPSBwLnZ4ICogY2xhbXBlZER0O1xuICAgICAgcC55ICs9IHAudnkgKiBjbGFtcGVkRHQ7XG4gICAgICBwLnJvdCArPSBwLnZyb3QgKiBjbGFtcGVkRHQ7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucmluZ3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHIgPSB0aGlzLnJpbmdzW2ldO1xuICAgICAgci5saWZlICs9IGNsYW1wZWREdDtcbiAgICAgIGlmIChyLmxpZmUgPj0gci5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucmluZ3Muc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHQgPSByLmxpZmUgLyByLm1heExpZmU7XG4gICAgICByLnJhZGl1cyA9IDEyICsgKHIubWF4UmFkaXVzIC0gMTIpICogKDEgLSAoMSAtIHQpICogKDEgLSB0KSk7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodDtcblxuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBCYXNlIGJhY2tncm91bmQgaW1hZ2UgKGNvdmVyIGZpdClcbiAgICBpZiAodGhpcy5iZ1JlYWR5KSB7XG4gICAgICBjb25zdCBpbWdBc3BlY3QgPSB0aGlzLmJnSW1nLm5hdHVyYWxXaWR0aCAvIE1hdGgubWF4KDEsIHRoaXMuYmdJbWcubmF0dXJhbEhlaWdodCk7XG4gICAgICBjb25zdCB2aWV3QXNwZWN0ID0gdyAvIE1hdGgubWF4KDEsIGgpO1xuICAgICAgbGV0IGRyYXdXID0gdztcbiAgICAgIGxldCBkcmF3SCA9IGg7XG4gICAgICBsZXQgZHggPSAwO1xuICAgICAgbGV0IGR5ID0gMDtcbiAgICAgIGlmICh2aWV3QXNwZWN0ID4gaW1nQXNwZWN0KSB7XG4gICAgICAgIGRyYXdXID0gdztcbiAgICAgICAgZHJhd0ggPSB3IC8gaW1nQXNwZWN0O1xuICAgICAgICBkeSA9IChoIC0gZHJhd0gpICogMC41O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZHJhd0ggPSBoO1xuICAgICAgICBkcmF3VyA9IGggKiBpbWdBc3BlY3Q7XG4gICAgICAgIGR4ID0gKHcgLSBkcmF3VykgKiAwLjU7XG4gICAgICB9XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYmdJbWcsIGR4LCBkeSwgZHJhd1csIGRyYXdIKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMTMyMDM2JztcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcbiAgICB9XG5cbiAgICAvLyBXYXJtIGFuaW1hdGVkIGRlc2sgbGFtcCBnbG93ICsgZGFyayBlZGl0b3JpYWwgdmlnbmV0dGVcbiAgICBjb25zdCBwdWxzZSA9IDAuMDUgKiBNYXRoLnNpbih0aGlzLnRpbWUgKiAxLjQpO1xuICAgIGNvbnN0IGxhbXBHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdyAqIDAuNSxcbiAgICAgIGggKiAwLjE0LFxuICAgICAgMjAsXG4gICAgICB3ICogMC41LFxuICAgICAgaCAqIDAuNDgsXG4gICAgICBNYXRoLm1heCh3LCBoKSAqIDAuNzhcbiAgICApO1xuICAgIGxhbXBHcmFkLmFkZENvbG9yU3RvcCgwLCBgcmdiYSgyNDQsIDE5OSwgOTgsICR7MC4xNCArIHB1bHNlfSlgKTtcbiAgICBsYW1wR3JhZC5hZGRDb2xvclN0b3AoMC41NSwgJ3JnYmEoMTUsIDI1LCA0NCwgMC4yNCknKTtcbiAgICBsYW1wR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNywgMTEsIDIwLCAwLjYyKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBsYW1wR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBGbG9hdGluZyB3YXJtIGR1c3QgbW90ZXNcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5tb3Rlcykge1xuICAgICAgY29uc3QgdHdpbmtsZSA9IDAuNiArIDAuNCAqIE1hdGguc2luKHRoaXMudGltZSAqIDIuMSArIG0ucGhhc2UpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhtLngsIG0ueSwgbS5yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjUwLCAyMjQsIDE2MCwgJHttLmFscGhhICogdHdpbmtsZX0pYDtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gUHVsc2UgcmluZ3NcbiAgICBmb3IgKGNvbnN0IHIgb2YgdGhpcy5yaW5ncykge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gci5saWZlIC8gci5tYXhMaWZlKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHIueCwgci55LCByLnJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gci5jb2xvcjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhICogMC43NTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzICogYWxwaGEgKyAxO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBQYXJ0aWNsZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHAubGlmZSAvIHAubWF4TGlmZSk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnRyYW5zbGF0ZShwLngsIHAueSk7XG4gICAgICBjdHgucm90YXRlKHAucm90KTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuY29sb3I7XG4gICAgICBpZiAocC5zaGFwZSA9PT0gJ3NwYXJrJykge1xuICAgICAgICBjdHguZmlsbFJlY3QoLXAuc2l6ZSAqIDEuNCwgLXAuc2l6ZSAqIDAuMzUsIHAuc2l6ZSAqIDIuOCwgcC5zaXplICogMC43KTtcbiAgICAgIH0gZWxzZSBpZiAocC5zaGFwZSA9PT0gJ3NoYXJkJykge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oMCwgLXAuc2l6ZSk7XG4gICAgICAgIGN0eC5saW5lVG8ocC5zaXplICogMC44NSwgcC5zaXplICogMC43KTtcbiAgICAgICAgY3R4LmxpbmVUbygtcC5zaXplICogMC44NSwgcC5zaXplICogMC41KTtcbiAgICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKDAsIDAsIHAuc2l6ZSAqIDAuNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0TG9vcCgpOiB2b2lkIHtcbiAgICBjb25zdCB0aWNrID0gKHRzOiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGR0ID0gdGhpcy5sYXN0VHMgPyAodHMgLSB0aGlzLmxhc3RUcykgLyAxMDAwIDogMSAvIDYwO1xuICAgICAgdGhpcy5sYXN0VHMgPSB0cztcbiAgICAgIHRoaXMuc3RlcChkdCk7XG4gICAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICAgIH07XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgfVxuXG4gIGRlc3Ryb3koKTogdm9pZCB7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYWZJZCk7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplKTtcbiAgfVxufVxuIiwgImZ1bmN0aW9uIF9hc3NlcnRUaGlzSW5pdGlhbGl6ZWQoc2VsZikgeyBpZiAoc2VsZiA9PT0gdm9pZCAwKSB7IHRocm93IG5ldyBSZWZlcmVuY2VFcnJvcihcInRoaXMgaGFzbid0IGJlZW4gaW5pdGlhbGlzZWQgLSBzdXBlcigpIGhhc24ndCBiZWVuIGNhbGxlZFwiKTsgfSByZXR1cm4gc2VsZjsgfVxuXG5mdW5jdGlvbiBfaW5oZXJpdHNMb29zZShzdWJDbGFzcywgc3VwZXJDbGFzcykgeyBzdWJDbGFzcy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKHN1cGVyQ2xhc3MucHJvdG90eXBlKTsgc3ViQ2xhc3MucHJvdG90eXBlLmNvbnN0cnVjdG9yID0gc3ViQ2xhc3M7IHN1YkNsYXNzLl9fcHJvdG9fXyA9IHN1cGVyQ2xhc3M7IH1cblxuLyohXG4gKiBHU0FQIDMuMTUuMVxuICogaHR0cHM6Ly9nc2FwLmNvbVxuICpcbiAqIEBsaWNlbnNlIENvcHlyaWdodCAyMDA4LTIwMjYsIEdyZWVuU29jay4gQWxsIHJpZ2h0cyByZXNlcnZlZC5cbiAqIFN1YmplY3QgdG8gdGhlIHRlcm1zIGF0IGh0dHBzOi8vZ3NhcC5jb20vc3RhbmRhcmQtbGljZW5zZVxuICogQGF1dGhvcjogSmFjayBEb3lsZSwgamFja0BncmVlbnNvY2suY29tXG4qL1xuXG4vKiBlc2xpbnQtZGlzYWJsZSAqL1xudmFyIF9jb25maWcgPSB7XG4gIGF1dG9TbGVlcDogMTIwLFxuICBmb3JjZTNEOiBcImF1dG9cIixcbiAgbnVsbFRhcmdldFdhcm46IDEsXG4gIHVuaXRzOiB7XG4gICAgbGluZUhlaWdodDogXCJcIlxuICB9XG59LFxuICAgIF9kZWZhdWx0cyA9IHtcbiAgZHVyYXRpb246IC41LFxuICBvdmVyd3JpdGU6IGZhbHNlLFxuICBkZWxheTogMFxufSxcbiAgICBfc3VwcHJlc3NPdmVyd3JpdGVzLFxuICAgIF9yZXZlcnRpbmcsXG4gICAgX2NvbnRleHQsXG4gICAgX2JpZ051bSA9IDFlOCxcbiAgICBfdGlueU51bSA9IDEgLyBfYmlnTnVtLFxuICAgIF8yUEkgPSBNYXRoLlBJICogMixcbiAgICBfSEFMRl9QSSA9IF8yUEkgLyA0LFxuICAgIF9nc0lEID0gMCxcbiAgICBfc3FydCA9IE1hdGguc3FydCxcbiAgICBfY29zID0gTWF0aC5jb3MsXG4gICAgX3NpbiA9IE1hdGguc2luLFxuICAgIF9pc1N0cmluZyA9IGZ1bmN0aW9uIF9pc1N0cmluZyh2YWx1ZSkge1xuICByZXR1cm4gdHlwZW9mIHZhbHVlID09PSBcInN0cmluZ1wiO1xufSxcbiAgICBfaXNGdW5jdGlvbiA9IGZ1bmN0aW9uIF9pc0Z1bmN0aW9uKHZhbHVlKSB7XG4gIHJldHVybiB0eXBlb2YgdmFsdWUgPT09IFwiZnVuY3Rpb25cIjtcbn0sXG4gICAgX2lzTnVtYmVyID0gZnVuY3Rpb24gX2lzTnVtYmVyKHZhbHVlKSB7XG4gIHJldHVybiB0eXBlb2YgdmFsdWUgPT09IFwibnVtYmVyXCI7XG59LFxuICAgIF9pc1VuZGVmaW5lZCA9IGZ1bmN0aW9uIF9pc1VuZGVmaW5lZCh2YWx1ZSkge1xuICByZXR1cm4gdHlwZW9mIHZhbHVlID09PSBcInVuZGVmaW5lZFwiO1xufSxcbiAgICBfaXNPYmplY3QgPSBmdW5jdGlvbiBfaXNPYmplY3QodmFsdWUpIHtcbiAgcmV0dXJuIHR5cGVvZiB2YWx1ZSA9PT0gXCJvYmplY3RcIjtcbn0sXG4gICAgX2lzTm90RmFsc2UgPSBmdW5jdGlvbiBfaXNOb3RGYWxzZSh2YWx1ZSkge1xuICByZXR1cm4gdmFsdWUgIT09IGZhbHNlO1xufSxcbiAgICBfd2luZG93RXhpc3RzID0gZnVuY3Rpb24gX3dpbmRvd0V4aXN0cygpIHtcbiAgcmV0dXJuIHR5cGVvZiB3aW5kb3cgIT09IFwidW5kZWZpbmVkXCI7XG59LFxuICAgIF9pc0Z1bmNPclN0cmluZyA9IGZ1bmN0aW9uIF9pc0Z1bmNPclN0cmluZyh2YWx1ZSkge1xuICByZXR1cm4gX2lzRnVuY3Rpb24odmFsdWUpIHx8IF9pc1N0cmluZyh2YWx1ZSk7XG59LFxuICAgIF9pc1R5cGVkQXJyYXkgPSB0eXBlb2YgQXJyYXlCdWZmZXIgPT09IFwiZnVuY3Rpb25cIiAmJiBBcnJheUJ1ZmZlci5pc1ZpZXcgfHwgZnVuY3Rpb24gKCkge30sXG4gICAgLy8gbm90ZTogSUUxMCBoYXMgQXJyYXlCdWZmZXIsIGJ1dCBOT1QgQXJyYXlCdWZmZXIuaXNWaWV3KCkuXG5faXNBcnJheSA9IEFycmF5LmlzQXJyYXksXG4gICAgX3JhbmRvbUV4cCA9IC9yYW5kb21cXChbXildK1xcKS9nLFxuICAgIF9jb21tYURlbGltRXhwID0gLyxcXHMqL2csXG4gICAgX3N0cmljdE51bUV4cCA9IC8oPzotP1xcLj9cXGR8XFwuKSsvZ2ksXG4gICAgLy9vbmx5IG51bWJlcnMgKGluY2x1ZGluZyBuZWdhdGl2ZXMgYW5kIGRlY2ltYWxzKSBidXQgTk9UIHJlbGF0aXZlIHZhbHVlcy5cbl9udW1FeHAgPSAvWy0rPS5dKlxcZCtbLmVcXC0rXSpcXGQqW2VcXC0rXSpcXGQqL2csXG4gICAgLy9maW5kcyBhbnkgbnVtYmVycywgaW5jbHVkaW5nIG9uZXMgdGhhdCBzdGFydCB3aXRoICs9IG9yIC09LCBuZWdhdGl2ZSBudW1iZXJzLCBhbmQgb25lcyBpbiBzY2llbnRpZmljIG5vdGF0aW9uIGxpa2UgMWUtOC5cbl9udW1XaXRoVW5pdEV4cCA9IC9bLSs9Ll0qXFxkK1suZS1dKlxcZCpbYS16JV0qL2csXG4gICAgX2NvbXBsZXhTdHJpbmdOdW1FeHAgPSAvWy0rPS5dKlxcZCtcXC4/XFxkKig/OmUtfGVcXCspP1xcZCovZ2ksXG4gICAgLy9kdXBsaWNhdGUgc28gdGhhdCB3aGlsZSB3ZSdyZSBsb29waW5nIHRocm91Z2ggbWF0Y2hlcyBmcm9tIGV4ZWMoKSwgaXQgZG9lc24ndCBjb250YW1pbmF0ZSB0aGUgbGFzdEluZGV4IG9mIF9udW1FeHAgd2hpY2ggd2UgdXNlIHRvIHNlYXJjaCBmb3IgY29sb3JzIHRvby5cbl9yZWxFeHAgPSAvWystXT0tP1suXFxkXSsvLFxuICAgIF9kZWxpbWl0ZWRWYWx1ZUV4cCA9IC9bXiwnXCJcXFtcXF1cXHNdKy9naSxcbiAgICAvLyBwcmV2aW91c2x5IC9bI1xcLSsuXSpcXGJbYS16XFxkXFwtPSslLl0rL2dpIGJ1dCBkaWRuJ3QgY2F0Y2ggc3BlY2lhbCBjaGFyYWN0ZXJzLlxuX3VuaXRFeHAgPSAvXlsrXFwtPWVcXHNcXGRdKlxcZCtbLlxcZF0qKFthLXpdKnwlKVxccyokL2ksXG4gICAgX2dsb2JhbFRpbWVsaW5lLFxuICAgIF93aW4sXG4gICAgX2NvcmVJbml0dGVkLFxuICAgIF9kb2MsXG4gICAgX2dsb2JhbHMgPSB7fSxcbiAgICBfaW5zdGFsbFNjb3BlID0ge30sXG4gICAgX2NvcmVSZWFkeSxcbiAgICBfaW5zdGFsbCA9IGZ1bmN0aW9uIF9pbnN0YWxsKHNjb3BlKSB7XG4gIHJldHVybiAoX2luc3RhbGxTY29wZSA9IF9tZXJnZShzY29wZSwgX2dsb2JhbHMpKSAmJiBnc2FwO1xufSxcbiAgICBfbWlzc2luZ1BsdWdpbiA9IGZ1bmN0aW9uIF9taXNzaW5nUGx1Z2luKHByb3BlcnR5LCB2YWx1ZSkge1xuICByZXR1cm4gY29uc29sZS53YXJuKFwiSW52YWxpZCBwcm9wZXJ0eVwiLCBwcm9wZXJ0eSwgXCJzZXQgdG9cIiwgdmFsdWUsIFwiTWlzc2luZyBwbHVnaW4/IGdzYXAucmVnaXN0ZXJQbHVnaW4oKVwiKTtcbn0sXG4gICAgX3dhcm4gPSBmdW5jdGlvbiBfd2FybihtZXNzYWdlLCBzdXBwcmVzcykge1xuICByZXR1cm4gIXN1cHByZXNzICYmIGNvbnNvbGUud2FybihtZXNzYWdlKTtcbn0sXG4gICAgX2FkZEdsb2JhbCA9IGZ1bmN0aW9uIF9hZGRHbG9iYWwobmFtZSwgb2JqKSB7XG4gIHJldHVybiBuYW1lICYmIChfZ2xvYmFsc1tuYW1lXSA9IG9iaikgJiYgX2luc3RhbGxTY29wZSAmJiAoX2luc3RhbGxTY29wZVtuYW1lXSA9IG9iaikgfHwgX2dsb2JhbHM7XG59LFxuICAgIF9lbXB0eUZ1bmMgPSBmdW5jdGlvbiBfZW1wdHlGdW5jKCkge1xuICByZXR1cm4gMDtcbn0sXG4gICAgX3N0YXJ0QXRSZXZlcnRDb25maWcgPSB7XG4gIHN1cHByZXNzRXZlbnRzOiB0cnVlLFxuICBpc1N0YXJ0OiB0cnVlLFxuICBraWxsOiBmYWxzZVxufSxcbiAgICBfcmV2ZXJ0Q29uZmlnTm9LaWxsID0ge1xuICBzdXBwcmVzc0V2ZW50czogdHJ1ZSxcbiAga2lsbDogZmFsc2Vcbn0sXG4gICAgX3JldmVydENvbmZpZyA9IHtcbiAgc3VwcHJlc3NFdmVudHM6IHRydWVcbn0sXG4gICAgX3Jlc2VydmVkUHJvcHMgPSB7fSxcbiAgICBfbGF6eVR3ZWVucyA9IFtdLFxuICAgIF9sYXp5TG9va3VwID0ge30sXG4gICAgX2xhc3RSZW5kZXJlZEZyYW1lLFxuICAgIF9wbHVnaW5zID0ge30sXG4gICAgX2VmZmVjdHMgPSB7fSxcbiAgICBfbmV4dEdDRnJhbWUgPSAzMCxcbiAgICBfaGFybmVzc1BsdWdpbnMgPSBbXSxcbiAgICBfY2FsbGJhY2tOYW1lcyA9IFwiXCIsXG4gICAgX2hhcm5lc3MgPSBmdW5jdGlvbiBfaGFybmVzcyh0YXJnZXRzKSB7XG4gIHZhciB0YXJnZXQgPSB0YXJnZXRzWzBdLFxuICAgICAgaGFybmVzc1BsdWdpbixcbiAgICAgIGk7XG4gIF9pc09iamVjdCh0YXJnZXQpIHx8IF9pc0Z1bmN0aW9uKHRhcmdldCkgfHwgKHRhcmdldHMgPSBbdGFyZ2V0c10pO1xuXG4gIGlmICghKGhhcm5lc3NQbHVnaW4gPSAodGFyZ2V0Ll9nc2FwIHx8IHt9KS5oYXJuZXNzKSkge1xuICAgIC8vIGZpbmQgdGhlIGZpcnN0IHRhcmdldCB3aXRoIGEgaGFybmVzcy4gV2UgYXNzdW1lIHRhcmdldHMgcGFzc2VkIGludG8gYW4gYW5pbWF0aW9uIHdpbGwgYmUgb2Ygc2ltaWxhciB0eXBlLCBtZWFuaW5nIHRoZSBzYW1lIGtpbmQgb2YgaGFybmVzcyBjYW4gYmUgdXNlZCBmb3IgdGhlbSBhbGwgKHBlcmZvcm1hbmNlIG9wdGltaXphdGlvbilcbiAgICBpID0gX2hhcm5lc3NQbHVnaW5zLmxlbmd0aDtcblxuICAgIHdoaWxlIChpLS0gJiYgIV9oYXJuZXNzUGx1Z2luc1tpXS50YXJnZXRUZXN0KHRhcmdldCkpIHt9XG5cbiAgICBoYXJuZXNzUGx1Z2luID0gX2hhcm5lc3NQbHVnaW5zW2ldO1xuICB9XG5cbiAgaSA9IHRhcmdldHMubGVuZ3RoO1xuXG4gIHdoaWxlIChpLS0pIHtcbiAgICB0YXJnZXRzW2ldICYmICh0YXJnZXRzW2ldLl9nc2FwIHx8ICh0YXJnZXRzW2ldLl9nc2FwID0gbmV3IEdTQ2FjaGUodGFyZ2V0c1tpXSwgaGFybmVzc1BsdWdpbikpKSB8fCB0YXJnZXRzLnNwbGljZShpLCAxKTtcbiAgfVxuXG4gIHJldHVybiB0YXJnZXRzO1xufSxcbiAgICBfZ2V0Q2FjaGUgPSBmdW5jdGlvbiBfZ2V0Q2FjaGUodGFyZ2V0KSB7XG4gIHJldHVybiB0YXJnZXQuX2dzYXAgfHwgX2hhcm5lc3ModG9BcnJheSh0YXJnZXQpKVswXS5fZ3NhcDtcbn0sXG4gICAgX2dldFByb3BlcnR5ID0gZnVuY3Rpb24gX2dldFByb3BlcnR5KHRhcmdldCwgcHJvcGVydHksIHYpIHtcbiAgcmV0dXJuICh2ID0gdGFyZ2V0W3Byb3BlcnR5XSkgJiYgX2lzRnVuY3Rpb24odikgPyB0YXJnZXRbcHJvcGVydHldKCkgOiBfaXNVbmRlZmluZWQodikgJiYgdGFyZ2V0LmdldEF0dHJpYnV0ZSAmJiB0YXJnZXQuZ2V0QXR0cmlidXRlKHByb3BlcnR5KSB8fCB2O1xufSxcbiAgICBfZm9yRWFjaE5hbWUgPSBmdW5jdGlvbiBfZm9yRWFjaE5hbWUobmFtZXMsIGZ1bmMpIHtcbiAgcmV0dXJuIChuYW1lcyA9IG5hbWVzLnNwbGl0KFwiLFwiKSkuZm9yRWFjaChmdW5jKSB8fCBuYW1lcztcbn0sXG4gICAgLy9zcGxpdCBhIGNvbW1hLWRlbGltaXRlZCBsaXN0IG9mIG5hbWVzIGludG8gYW4gYXJyYXksIHRoZW4gcnVuIGEgZm9yRWFjaCgpIGZ1bmN0aW9uIGFuZCByZXR1cm4gdGhlIHNwbGl0IGFycmF5ICh0aGlzIGlzIGp1c3QgYSB3YXkgdG8gY29uc29saWRhdGUvc2hvcnRlbiBzb21lIGNvZGUpLlxuX3JvdW5kID0gZnVuY3Rpb24gX3JvdW5kKHZhbHVlKSB7XG4gIHJldHVybiBNYXRoLnJvdW5kKHZhbHVlICogMTAwMDAwKSAvIDEwMDAwMCB8fCAwO1xufSxcbiAgICBfcm91bmRQcmVjaXNlID0gZnVuY3Rpb24gX3JvdW5kUHJlY2lzZSh2YWx1ZSkge1xuICByZXR1cm4gTWF0aC5yb3VuZCh2YWx1ZSAqIDEwMDAwMDAwKSAvIDEwMDAwMDAwIHx8IDA7XG59LFxuICAgIC8vIGluY3JlYXNlZCBwcmVjaXNpb24gbW9zdGx5IGZvciB0aW1pbmcgdmFsdWVzLlxuX3BhcnNlUmVsYXRpdmUgPSBmdW5jdGlvbiBfcGFyc2VSZWxhdGl2ZShzdGFydCwgdmFsdWUpIHtcbiAgdmFyIG9wZXJhdG9yID0gdmFsdWUuY2hhckF0KDApLFxuICAgICAgZW5kID0gcGFyc2VGbG9hdCh2YWx1ZS5zdWJzdHIoMikpO1xuICBzdGFydCA9IHBhcnNlRmxvYXQoc3RhcnQpO1xuICByZXR1cm4gb3BlcmF0b3IgPT09IFwiK1wiID8gc3RhcnQgKyBlbmQgOiBvcGVyYXRvciA9PT0gXCItXCIgPyBzdGFydCAtIGVuZCA6IG9wZXJhdG9yID09PSBcIipcIiA/IHN0YXJ0ICogZW5kIDogc3RhcnQgLyBlbmQ7XG59LFxuICAgIF9hcnJheUNvbnRhaW5zQW55ID0gZnVuY3Rpb24gX2FycmF5Q29udGFpbnNBbnkodG9TZWFyY2gsIHRvRmluZCkge1xuICAvL3NlYXJjaGVzIG9uZSBhcnJheSB0byBmaW5kIG1hdGNoZXMgZm9yIGFueSBvZiB0aGUgaXRlbXMgaW4gdGhlIHRvRmluZCBhcnJheS4gQXMgc29vbiBhcyBvbmUgaXMgZm91bmQsIGl0IHJldHVybnMgdHJ1ZS4gSXQgZG9lcyBOT1QgcmV0dXJuIGFsbCB0aGUgbWF0Y2hlczsgaXQncyBzaW1wbHkgYSBib29sZWFuIHNlYXJjaC5cbiAgdmFyIGwgPSB0b0ZpbmQubGVuZ3RoLFxuICAgICAgaSA9IDA7XG5cbiAgZm9yICg7IHRvU2VhcmNoLmluZGV4T2YodG9GaW5kW2ldKSA8IDAgJiYgKytpIDwgbDspIHt9XG5cbiAgcmV0dXJuIGkgPCBsO1xufSxcbiAgICBfbGF6eVJlbmRlciA9IGZ1bmN0aW9uIF9sYXp5UmVuZGVyKCkge1xuICB2YXIgbCA9IF9sYXp5VHdlZW5zLmxlbmd0aCxcbiAgICAgIGEgPSBfbGF6eVR3ZWVucy5zbGljZSgwKSxcbiAgICAgIGksXG4gICAgICB0d2VlbjtcblxuICBfbGF6eUxvb2t1cCA9IHt9O1xuICBfbGF6eVR3ZWVucy5sZW5ndGggPSAwO1xuXG4gIGZvciAoaSA9IDA7IGkgPCBsOyBpKyspIHtcbiAgICB0d2VlbiA9IGFbaV07XG4gICAgdHdlZW4gJiYgdHdlZW4uX2xhenkgJiYgKHR3ZWVuLnJlbmRlcih0d2Vlbi5fbGF6eVswXSwgdHdlZW4uX2xhenlbMV0sIHRydWUpLl9sYXp5ID0gMCk7XG4gIH1cbn0sXG4gICAgX2lzUmV2ZXJ0V29ydGh5ID0gZnVuY3Rpb24gX2lzUmV2ZXJ0V29ydGh5KGFuaW1hdGlvbikge1xuICByZXR1cm4gISEoYW5pbWF0aW9uLl9pbml0dGVkIHx8IGFuaW1hdGlvbi5fc3RhcnRBdCB8fCBhbmltYXRpb24uYWRkKTtcbn0sXG4gICAgX2xhenlTYWZlUmVuZGVyID0gZnVuY3Rpb24gX2xhenlTYWZlUmVuZGVyKGFuaW1hdGlvbiwgdGltZSwgc3VwcHJlc3NFdmVudHMsIGZvcmNlKSB7XG4gIF9sYXp5VHdlZW5zLmxlbmd0aCAmJiAhX3JldmVydGluZyAmJiBfbGF6eVJlbmRlcigpO1xuICBhbmltYXRpb24ucmVuZGVyKHRpbWUsIHN1cHByZXNzRXZlbnRzLCBmb3JjZSB8fCAhIShfcmV2ZXJ0aW5nICYmIHRpbWUgPCAwICYmIF9pc1JldmVydFdvcnRoeShhbmltYXRpb24pKSk7XG4gIF9sYXp5VHdlZW5zLmxlbmd0aCAmJiAhX3JldmVydGluZyAmJiBfbGF6eVJlbmRlcigpOyAvL2luIGNhc2UgcmVuZGVyaW5nIGNhdXNlZCBhbnkgdHdlZW5zIHRvIGxhenktaW5pdCwgd2Ugc2hvdWxkIHJlbmRlciB0aGVtIGJlY2F1c2UgdHlwaWNhbGx5IHdoZW4gc29tZW9uZSBjYWxscyBzZWVrKCkgb3IgdGltZSgpIG9yIHByb2dyZXNzKCksIHRoZXkgZXhwZWN0IGFuIGltbWVkaWF0ZSByZW5kZXIuXG59LFxuICAgIF9udW1lcmljSWZQb3NzaWJsZSA9IGZ1bmN0aW9uIF9udW1lcmljSWZQb3NzaWJsZSh2YWx1ZSkge1xuICB2YXIgbiA9IHBhcnNlRmxvYXQodmFsdWUpO1xuICByZXR1cm4gKG4gfHwgbiA9PT0gMCkgJiYgKHZhbHVlICsgXCJcIikubWF0Y2goX2RlbGltaXRlZFZhbHVlRXhwKS5sZW5ndGggPCAyID8gbiA6IF9pc1N0cmluZyh2YWx1ZSkgPyB2YWx1ZS50cmltKCkgOiB2YWx1ZTtcbn0sXG4gICAgX3Bhc3NUaHJvdWdoID0gZnVuY3Rpb24gX3Bhc3NUaHJvdWdoKHApIHtcbiAgcmV0dXJuIHA7XG59LFxuICAgIF9zZXREZWZhdWx0cyA9IGZ1bmN0aW9uIF9zZXREZWZhdWx0cyhvYmosIGRlZmF1bHRzKSB7XG4gIGZvciAodmFyIHAgaW4gZGVmYXVsdHMpIHtcbiAgICBwIGluIG9iaiB8fCAob2JqW3BdID0gZGVmYXVsdHNbcF0pO1xuICB9XG5cbiAgcmV0dXJuIG9iajtcbn0sXG4gICAgX3NldEtleWZyYW1lRGVmYXVsdHMgPSBmdW5jdGlvbiBfc2V0S2V5ZnJhbWVEZWZhdWx0cyhleGNsdWRlRHVyYXRpb24pIHtcbiAgcmV0dXJuIGZ1bmN0aW9uIChvYmosIGRlZmF1bHRzKSB7XG4gICAgZm9yICh2YXIgcCBpbiBkZWZhdWx0cykge1xuICAgICAgcCBpbiBvYmogfHwgcCA9PT0gXCJkdXJhdGlvblwiICYmIGV4Y2x1ZGVEdXJhdGlvbiB8fCBwID09PSBcImVhc2VcIiB8fCAob2JqW3BdID0gZGVmYXVsdHNbcF0pO1xuICAgIH1cbiAgfTtcbn0sXG4gICAgX21lcmdlID0gZnVuY3Rpb24gX21lcmdlKGJhc2UsIHRvTWVyZ2UpIHtcbiAgZm9yICh2YXIgcCBpbiB0b01lcmdlKSB7XG4gICAgYmFzZVtwXSA9IHRvTWVyZ2VbcF07XG4gIH1cblxuICByZXR1cm4gYmFzZTtcbn0sXG4gICAgX21lcmdlRGVlcCA9IGZ1bmN0aW9uIF9tZXJnZURlZXAoYmFzZSwgdG9NZXJnZSkge1xuICBmb3IgKHZhciBwIGluIHRvTWVyZ2UpIHtcbiAgICBwICE9PSBcIl9fcHJvdG9fX1wiICYmIHAgIT09IFwiY29uc3RydWN0b3JcIiAmJiBwICE9PSBcInByb3RvdHlwZVwiICYmIChiYXNlW3BdID0gX2lzT2JqZWN0KHRvTWVyZ2VbcF0pID8gX21lcmdlRGVlcChiYXNlW3BdIHx8IChiYXNlW3BdID0ge30pLCB0b01lcmdlW3BdKSA6IHRvTWVyZ2VbcF0pO1xuICB9XG5cbiAgcmV0dXJuIGJhc2U7XG59LFxuICAgIF9jb3B5RXhjbHVkaW5nID0gZnVuY3Rpb24gX2NvcHlFeGNsdWRpbmcob2JqLCBleGNsdWRpbmcpIHtcbiAgdmFyIGNvcHkgPSB7fSxcbiAgICAgIHA7XG5cbiAgZm9yIChwIGluIG9iaikge1xuICAgIHAgaW4gZXhjbHVkaW5nIHx8IChjb3B5W3BdID0gb2JqW3BdKTtcbiAgfVxuXG4gIHJldHVybiBjb3B5O1xufSxcbiAgICBfaW5oZXJpdERlZmF1bHRzID0gZnVuY3Rpb24gX2luaGVyaXREZWZhdWx0cyh2YXJzKSB7XG4gIHZhciBwYXJlbnQgPSB2YXJzLnBhcmVudCB8fCBfZ2xvYmFsVGltZWxpbmUsXG4gICAgICBmdW5jID0gdmFycy5rZXlmcmFtZXMgPyBfc2V0S2V5ZnJhbWVEZWZhdWx0cyhfaXNBcnJheSh2YXJzLmtleWZyYW1lcykpIDogX3NldERlZmF1bHRzO1xuXG4gIGlmIChfaXNOb3RGYWxzZSh2YXJzLmluaGVyaXQpKSB7XG4gICAgd2hpbGUgKHBhcmVudCkge1xuICAgICAgZnVuYyh2YXJzLCBwYXJlbnQudmFycy5kZWZhdWx0cyk7XG4gICAgICBwYXJlbnQgPSBwYXJlbnQucGFyZW50IHx8IHBhcmVudC5fZHA7XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHZhcnM7XG59LFxuICAgIF9hcnJheXNNYXRjaCA9IGZ1bmN0aW9uIF9hcnJheXNNYXRjaChhMSwgYTIpIHtcbiAgdmFyIGkgPSBhMS5sZW5ndGgsXG4gICAgICBtYXRjaCA9IGkgPT09IGEyLmxlbmd0aDtcblxuICB3aGlsZSAobWF0Y2ggJiYgaS0tICYmIGExW2ldID09PSBhMltpXSkge31cblxuICByZXR1cm4gaSA8IDA7XG59LFxuICAgIF9hZGRMaW5rZWRMaXN0SXRlbSA9IGZ1bmN0aW9uIF9hZGRMaW5rZWRMaXN0SXRlbShwYXJlbnQsIGNoaWxkLCBmaXJzdFByb3AsIGxhc3RQcm9wLCBzb3J0QnkpIHtcbiAgaWYgKGZpcnN0UHJvcCA9PT0gdm9pZCAwKSB7XG4gICAgZmlyc3RQcm9wID0gXCJfZmlyc3RcIjtcbiAgfVxuXG4gIGlmIChsYXN0UHJvcCA9PT0gdm9pZCAwKSB7XG4gICAgbGFzdFByb3AgPSBcIl9sYXN0XCI7XG4gIH1cblxuICB2YXIgcHJldiA9IHBhcmVudFtsYXN0UHJvcF0sXG4gICAgICB0O1xuXG4gIGlmIChzb3J0QnkpIHtcbiAgICB0ID0gY2hpbGRbc29ydEJ5XTtcblxuICAgIHdoaWxlIChwcmV2ICYmIHByZXZbc29ydEJ5XSA+IHQpIHtcbiAgICAgIHByZXYgPSBwcmV2Ll9wcmV2O1xuICAgIH1cbiAgfVxuXG4gIGlmIChwcmV2KSB7XG4gICAgY2hpbGQuX25leHQgPSBwcmV2Ll9uZXh0O1xuICAgIHByZXYuX25leHQgPSBjaGlsZDtcbiAgfSBlbHNlIHtcbiAgICBjaGlsZC5fbmV4dCA9IHBhcmVudFtmaXJzdFByb3BdO1xuICAgIHBhcmVudFtmaXJzdFByb3BdID0gY2hpbGQ7XG4gIH1cblxuICBpZiAoY2hpbGQuX25leHQpIHtcbiAgICBjaGlsZC5fbmV4dC5fcHJldiA9IGNoaWxkO1xuICB9IGVsc2Uge1xuICAgIHBhcmVudFtsYXN0UHJvcF0gPSBjaGlsZDtcbiAgfVxuXG4gIGNoaWxkLl9wcmV2ID0gcHJldjtcbiAgY2hpbGQucGFyZW50ID0gY2hpbGQuX2RwID0gcGFyZW50O1xuICByZXR1cm4gY2hpbGQ7XG59LFxuICAgIF9yZW1vdmVMaW5rZWRMaXN0SXRlbSA9IGZ1bmN0aW9uIF9yZW1vdmVMaW5rZWRMaXN0SXRlbShwYXJlbnQsIGNoaWxkLCBmaXJzdFByb3AsIGxhc3RQcm9wKSB7XG4gIGlmIChmaXJzdFByb3AgPT09IHZvaWQgMCkge1xuICAgIGZpcnN0UHJvcCA9IFwiX2ZpcnN0XCI7XG4gIH1cblxuICBpZiAobGFzdFByb3AgPT09IHZvaWQgMCkge1xuICAgIGxhc3RQcm9wID0gXCJfbGFzdFwiO1xuICB9XG5cbiAgdmFyIHByZXYgPSBjaGlsZC5fcHJldixcbiAgICAgIG5leHQgPSBjaGlsZC5fbmV4dDtcblxuICBpZiAocHJldikge1xuICAgIHByZXYuX25leHQgPSBuZXh0O1xuICB9IGVsc2UgaWYgKHBhcmVudFtmaXJzdFByb3BdID09PSBjaGlsZCkge1xuICAgIHBhcmVudFtmaXJzdFByb3BdID0gbmV4dDtcbiAgfVxuXG4gIGlmIChuZXh0KSB7XG4gICAgbmV4dC5fcHJldiA9IHByZXY7XG4gIH0gZWxzZSBpZiAocGFyZW50W2xhc3RQcm9wXSA9PT0gY2hpbGQpIHtcbiAgICBwYXJlbnRbbGFzdFByb3BdID0gcHJldjtcbiAgfVxuXG4gIGNoaWxkLl9uZXh0ID0gY2hpbGQuX3ByZXYgPSBjaGlsZC5wYXJlbnQgPSBudWxsOyAvLyBkb24ndCBkZWxldGUgdGhlIF9kcCBqdXN0IHNvIHdlIGNhbiByZXZlcnQgaWYgbmVjZXNzYXJ5LiBCdXQgcGFyZW50IHNob3VsZCBiZSBudWxsIHRvIGluZGljYXRlIHRoZSBpdGVtIGlzbid0IGluIGEgbGlua2VkIGxpc3QuXG59LFxuICAgIF9yZW1vdmVGcm9tUGFyZW50ID0gZnVuY3Rpb24gX3JlbW92ZUZyb21QYXJlbnQoY2hpbGQsIG9ubHlJZlBhcmVudEhhc0F1dG9SZW1vdmUpIHtcbiAgY2hpbGQucGFyZW50ICYmICghb25seUlmUGFyZW50SGFzQXV0b1JlbW92ZSB8fCBjaGlsZC5wYXJlbnQuYXV0b1JlbW92ZUNoaWxkcmVuKSAmJiBjaGlsZC5wYXJlbnQucmVtb3ZlICYmIGNoaWxkLnBhcmVudC5yZW1vdmUoY2hpbGQpO1xuICBjaGlsZC5fYWN0ID0gMDtcbn0sXG4gICAgX3VuY2FjaGUgPSBmdW5jdGlvbiBfdW5jYWNoZShhbmltYXRpb24sIGNoaWxkKSB7XG4gIGlmIChhbmltYXRpb24gJiYgKCFjaGlsZCB8fCBjaGlsZC5fZW5kID4gYW5pbWF0aW9uLl9kdXIgfHwgY2hpbGQuX3N0YXJ0IDwgMCkpIHtcbiAgICAvLyBwZXJmb3JtYW5jZSBvcHRpbWl6YXRpb246IGlmIGEgY2hpbGQgYW5pbWF0aW9uIGlzIHBhc3NlZCBpbiB3ZSBzaG91bGQgb25seSB1bmNhY2hlIGlmIHRoYXQgY2hpbGQgRVhURU5EUyB0aGUgYW5pbWF0aW9uIChpdHMgZW5kIHRpbWUgaXMgYmV5b25kIHRoZSBlbmQpXG4gICAgdmFyIGEgPSBhbmltYXRpb247XG5cbiAgICB3aGlsZSAoYSkge1xuICAgICAgYS5fZGlydHkgPSAxO1xuICAgICAgYSA9IGEucGFyZW50O1xuICAgIH1cbiAgfVxuXG4gIHJldHVybiBhbmltYXRpb247XG59LFxuICAgIF9yZWNhY2hlQW5jZXN0b3JzID0gZnVuY3Rpb24gX3JlY2FjaGVBbmNlc3RvcnMoYW5pbWF0aW9uKSB7XG4gIHZhciBwYXJlbnQgPSBhbmltYXRpb24ucGFyZW50O1xuXG4gIHdoaWxlIChwYXJlbnQgJiYgcGFyZW50LnBhcmVudCkge1xuICAgIC8vc29tZXRpbWVzIHdlIG11c3QgZm9yY2UgYSByZS1zb3J0IG9mIGFsbCBjaGlsZHJlbiBhbmQgdXBkYXRlIHRoZSBkdXJhdGlvbi90b3RhbER1cmF0aW9uIG9mIGFsbCBhbmNlc3RvciB0aW1lbGluZXMgaW1tZWRpYXRlbHkgaW4gY2FzZSwgZm9yIGV4YW1wbGUsIGluIHRoZSBtaWRkbGUgb2YgYSByZW5kZXIgbG9vcCwgb25lIHR3ZWVuIGFsdGVycyBhbm90aGVyIHR3ZWVuJ3MgdGltZVNjYWxlIHdoaWNoIHNob3ZlcyBpdHMgc3RhcnRUaW1lIGJlZm9yZSAwLCBmb3JjaW5nIHRoZSBwYXJlbnQgdGltZWxpbmUgdG8gc2hpZnQgYXJvdW5kIGFuZCBzaGlmdENoaWxkcmVuKCkgd2hpY2ggY291bGQgYWZmZWN0IHRoYXQgbmV4dCB0d2VlbidzIHJlbmRlciAoc3RhcnRUaW1lKS4gRG9lc24ndCBtYXR0ZXIgZm9yIHRoZSByb290IHRpbWVsaW5lIHRob3VnaC5cbiAgICBwYXJlbnQuX2RpcnR5ID0gMTtcbiAgICBwYXJlbnQudG90YWxEdXJhdGlvbigpO1xuICAgIHBhcmVudCA9IHBhcmVudC5wYXJlbnQ7XG4gIH1cblxuICByZXR1cm4gYW5pbWF0aW9uO1xufSxcbiAgICBfcmV3aW5kU3RhcnRBdCA9IGZ1bmN0aW9uIF9yZXdpbmRTdGFydEF0KHR3ZWVuLCB0b3RhbFRpbWUsIHN1cHByZXNzRXZlbnRzLCBmb3JjZSkge1xuICByZXR1cm4gdHdlZW4uX3N0YXJ0QXQgJiYgKF9yZXZlcnRpbmcgPyB0d2Vlbi5fc3RhcnRBdC5yZXZlcnQoX3JldmVydENvbmZpZ05vS2lsbCkgOiB0d2Vlbi52YXJzLmltbWVkaWF0ZVJlbmRlciAmJiAhdHdlZW4udmFycy5hdXRvUmV2ZXJ0IHx8IHR3ZWVuLl9zdGFydEF0LnJlbmRlcih0b3RhbFRpbWUsIHRydWUsIGZvcmNlKSk7XG59LFxuICAgIF9oYXNOb1BhdXNlZEFuY2VzdG9ycyA9IGZ1bmN0aW9uIF9oYXNOb1BhdXNlZEFuY2VzdG9ycyhhbmltYXRpb24pIHtcbiAgcmV0dXJuICFhbmltYXRpb24gfHwgYW5pbWF0aW9uLl90cyAmJiBfaGFzTm9QYXVzZWRBbmNlc3RvcnMoYW5pbWF0aW9uLnBhcmVudCk7XG59LFxuICAgIF9lbGFwc2VkQ3ljbGVEdXJhdGlvbiA9IGZ1bmN0aW9uIF9lbGFwc2VkQ3ljbGVEdXJhdGlvbihhbmltYXRpb24pIHtcbiAgcmV0dXJuIGFuaW1hdGlvbi5fcmVwZWF0ID8gX2FuaW1hdGlvbkN5Y2xlKGFuaW1hdGlvbi5fdFRpbWUsIGFuaW1hdGlvbiA9IGFuaW1hdGlvbi5kdXJhdGlvbigpICsgYW5pbWF0aW9uLl9yRGVsYXkpICogYW5pbWF0aW9uIDogMDtcbn0sXG4gICAgLy8gZmVlZCBpbiB0aGUgdG90YWxUaW1lIGFuZCBjeWNsZUR1cmF0aW9uIGFuZCBpdCdsbCByZXR1cm4gdGhlIGN5Y2xlIChpdGVyYXRpb24gbWludXMgMSkgYW5kIGlmIHRoZSBwbGF5aGVhZCBpcyBleGFjdGx5IGF0IHRoZSB2ZXJ5IEVORCwgaXQgd2lsbCBOT1QgYnVtcCB1cCB0byB0aGUgbmV4dCBjeWNsZS5cbl9hbmltYXRpb25DeWNsZSA9IGZ1bmN0aW9uIF9hbmltYXRpb25DeWNsZSh0VGltZSwgY3ljbGVEdXJhdGlvbikge1xuICB2YXIgd2hvbGUgPSBNYXRoLmZsb29yKHRUaW1lID0gX3JvdW5kUHJlY2lzZSh0VGltZSAvIGN5Y2xlRHVyYXRpb24pKTtcbiAgcmV0dXJuIHRUaW1lICYmIHdob2xlID09PSB0VGltZSA/IHdob2xlIC0gMSA6IHdob2xlO1xufSxcbiAgICBfcGFyZW50VG9DaGlsZFRvdGFsVGltZSA9IGZ1bmN0aW9uIF9wYXJlbnRUb0NoaWxkVG90YWxUaW1lKHBhcmVudFRpbWUsIGNoaWxkKSB7XG4gIHJldHVybiAocGFyZW50VGltZSAtIGNoaWxkLl9zdGFydCkgKiBjaGlsZC5fdHMgKyAoY2hpbGQuX3RzID49IDAgPyAwIDogY2hpbGQuX2RpcnR5ID8gY2hpbGQudG90YWxEdXJhdGlvbigpIDogY2hpbGQuX3REdXIpO1xufSxcbiAgICBfc2V0RW5kID0gZnVuY3Rpb24gX3NldEVuZChhbmltYXRpb24pIHtcbiAgcmV0dXJuIGFuaW1hdGlvbi5fZW5kID0gX3JvdW5kUHJlY2lzZShhbmltYXRpb24uX3N0YXJ0ICsgKGFuaW1hdGlvbi5fdER1ciAvIE1hdGguYWJzKGFuaW1hdGlvbi5fdHMgfHwgYW5pbWF0aW9uLl9ydHMgfHwgX3RpbnlOdW0pIHx8IDApKTtcbn0sXG4gICAgX2FsaWduUGxheWhlYWQgPSBmdW5jdGlvbiBfYWxpZ25QbGF5aGVhZChhbmltYXRpb24sIHRvdGFsVGltZSkge1xuICAvLyBhZGp1c3RzIHRoZSBhbmltYXRpb24ncyBfc3RhcnQgYW5kIF9lbmQgYWNjb3JkaW5nIHRvIHRoZSBwcm92aWRlZCB0b3RhbFRpbWUgKG9ubHkgaWYgdGhlIHBhcmVudCdzIHNtb290aENoaWxkVGltaW5nIGlzIHRydWUgYW5kIHRoZSBhbmltYXRpb24gaXNuJ3QgcGF1c2VkKS4gSXQgZG9lc24ndCBkbyBhbnkgcmVuZGVyaW5nIG9yIGZvcmNpbmcgdGhpbmdzIGJhY2sgaW50byBwYXJlbnQgdGltZWxpbmVzLCBldGMuIC0gdGhhdCdzIHdoYXQgdG90YWxUaW1lKCkgaXMgZm9yLlxuICB2YXIgcGFyZW50ID0gYW5pbWF0aW9uLl9kcDtcblxuICBpZiAocGFyZW50ICYmIHBhcmVudC5zbW9vdGhDaGlsZFRpbWluZyAmJiBhbmltYXRpb24uX3RzKSB7XG4gICAgYW5pbWF0aW9uLl9zdGFydCA9IF9yb3VuZFByZWNpc2UocGFyZW50Ll90aW1lIC0gKGFuaW1hdGlvbi5fdHMgPiAwID8gdG90YWxUaW1lIC8gYW5pbWF0aW9uLl90cyA6ICgoYW5pbWF0aW9uLl9kaXJ0eSA/IGFuaW1hdGlvbi50b3RhbER1cmF0aW9uKCkgOiBhbmltYXRpb24uX3REdXIpIC0gdG90YWxUaW1lKSAvIC1hbmltYXRpb24uX3RzKSk7XG5cbiAgICBfc2V0RW5kKGFuaW1hdGlvbik7XG5cbiAgICBwYXJlbnQuX2RpcnR5IHx8IF91bmNhY2hlKHBhcmVudCwgYW5pbWF0aW9uKTsgLy9mb3IgcGVyZm9ybWFuY2UgaW1wcm92ZW1lbnQuIElmIHRoZSBwYXJlbnQncyBjYWNoZSBpcyBhbHJlYWR5IGRpcnR5LCBpdCBhbHJlYWR5IHRvb2sgY2FyZSBvZiBtYXJraW5nIHRoZSBhbmNlc3RvcnMgYXMgZGlydHkgdG9vLCBzbyBza2lwIHRoZSBmdW5jdGlvbiBjYWxsIGhlcmUuXG4gIH1cblxuICByZXR1cm4gYW5pbWF0aW9uO1xufSxcblxuLypcbl90b3RhbFRpbWVUb1RpbWUgPSAoY2xhbXBlZFRvdGFsVGltZSwgZHVyYXRpb24sIHJlcGVhdCwgcmVwZWF0RGVsYXksIHlveW8pID0+IHtcblx0bGV0IGN5Y2xlRHVyYXRpb24gPSBkdXJhdGlvbiArIHJlcGVhdERlbGF5LFxuXHRcdHRpbWUgPSBfcm91bmQoY2xhbXBlZFRvdGFsVGltZSAlIGN5Y2xlRHVyYXRpb24pO1xuXHRpZiAodGltZSA+IGR1cmF0aW9uKSB7XG5cdFx0dGltZSA9IGR1cmF0aW9uO1xuXHR9XG5cdHJldHVybiAoeW95byAmJiAofn4oY2xhbXBlZFRvdGFsVGltZSAvIGN5Y2xlRHVyYXRpb24pICYgMSkpID8gZHVyYXRpb24gLSB0aW1lIDogdGltZTtcbn0sXG4qL1xuX3Bvc3RBZGRDaGVja3MgPSBmdW5jdGlvbiBfcG9zdEFkZENoZWNrcyh0aW1lbGluZSwgY2hpbGQpIHtcbiAgdmFyIHQ7XG5cbiAgaWYgKGNoaWxkLl90aW1lIHx8ICFjaGlsZC5fZHVyICYmIGNoaWxkLl9pbml0dGVkIHx8IGNoaWxkLl9zdGFydCA8IHRpbWVsaW5lLl90aW1lICYmIChjaGlsZC5fZHVyIHx8ICFjaGlsZC5hZGQpKSB7XG4gICAgLy8gaW4gY2FzZSwgZm9yIGV4YW1wbGUsIHRoZSBfc3RhcnQgaXMgbW92ZWQgb24gYSB0d2VlbiB0aGF0IGhhcyBhbHJlYWR5IHJlbmRlcmVkLCBvciBpZiBpdCdzIGJlaW5nIGluc2VydGVkIGludG8gYSB0aW1lbGluZSBCRUZPUkUgd2hlcmUgdGhlIHBsYXloZWFkIGlzIGN1cnJlbnRseS4gSW1hZ2luZSBpdCdzIGF0IGl0cyBlbmQgc3RhdGUsIHRoZW4gdGhlIHN0YXJ0VGltZSBpcyBtb3ZlZCBXQVkgbGF0ZXIgKGFmdGVyIHRoZSBlbmQgb2YgdGhpcyB0aW1lbGluZSksIGl0IHNob3VsZCByZW5kZXIgYXQgaXRzIGJlZ2lubmluZy4gU3BlY2lhbCBjYXNlOiBpZiBpdCdzIGEgdGltZWxpbmUgKGhhcyAuYWRkKCkgbWV0aG9kKSBhbmQgbm8gZHVyYXRpb24sIHdlIGNhbiBza2lwIHJlbmRlcmluZyBiZWNhdXNlIHRoZSB1c2VyIG1heSBiZSBwb3B1bGF0aW5nIGl0IEFGVEVSIGFkZGluZyBpdCB0byBhIHBhcmVudCB0aW1lbGluZSAodW5jb252ZW50aW9uYWwsIGJ1dCBwb3NzaWJsZSwgYW5kIHdlIHdvdWxkbid0IHdhbnQgaXQgdG8gZ2V0IHJlbW92ZWQgaWYgdGhlIHBhcmVudCdzIGF1dG9SZW1vdmVDaGlsZHJlbiBpcyB0cnVlKS5cbiAgICB0ID0gX3BhcmVudFRvQ2hpbGRUb3RhbFRpbWUodGltZWxpbmUucmF3VGltZSgpLCBjaGlsZCk7XG5cbiAgICBpZiAoIWNoaWxkLl9kdXIgfHwgX2NsYW1wKDAsIGNoaWxkLnRvdGFsRHVyYXRpb24oKSwgdCkgLSBjaGlsZC5fdFRpbWUgPiBfdGlueU51bSkge1xuICAgICAgY2hpbGQucmVuZGVyKHQsIHRydWUpO1xuICAgIH1cbiAgfSAvL2lmIHRoZSB0aW1lbGluZSBoYXMgYWxyZWFkeSBlbmRlZCBidXQgdGhlIGluc2VydGVkIHR3ZWVuL3RpbWVsaW5lIGV4dGVuZHMgdGhlIGR1cmF0aW9uLCB3ZSBzaG91bGQgZW5hYmxlIHRoaXMgdGltZWxpbmUgYWdhaW4gc28gdGhhdCBpdCByZW5kZXJzIHByb3Blcmx5LiBXZSBzaG91bGQgYWxzbyBhbGlnbiB0aGUgcGxheWhlYWQgd2l0aCB0aGUgcGFyZW50IHRpbWVsaW5lJ3Mgd2hlbiBhcHByb3ByaWF0ZS5cblxuXG4gIGlmIChfdW5jYWNoZSh0aW1lbGluZSwgY2hpbGQpLl9kcCAmJiB0aW1lbGluZS5faW5pdHRlZCAmJiB0aW1lbGluZS5fdGltZSA+PSB0aW1lbGluZS5fZHVyICYmIHRpbWVsaW5lLl90cykge1xuICAgIC8vaW4gY2FzZSBhbnkgb2YgdGhlIGFuY2VzdG9ycyBoYWQgY29tcGxldGVkIGJ1dCBzaG91bGQgbm93IGJlIGVuYWJsZWQuLi5cbiAgICBpZiAodGltZWxpbmUuX2R1ciA8IHRpbWVsaW5lLmR1cmF0aW9uKCkpIHtcbiAgICAgIHQgPSB0aW1lbGluZTtcblxuICAgICAgd2hpbGUgKHQuX2RwKSB7XG4gICAgICAgIHQucmF3VGltZSgpID49IDAgJiYgdC50b3RhbFRpbWUodC5fdFRpbWUpOyAvL21vdmVzIHRoZSB0aW1lbGluZSAoc2hpZnRzIGl0cyBzdGFydFRpbWUpIGlmIG5lY2Vzc2FyeSwgYW5kIGFsc28gZW5hYmxlcyBpdC4gSWYgaXQncyBjdXJyZW50bHkgemVybywgdGhvdWdoLCBpdCBtYXkgbm90IGJlIHNjaGVkdWxlZCB0byByZW5kZXIgdW50aWwgbGF0ZXIgc28gdGhlcmUncyBubyBuZWVkIHRvIGZvcmNlIGl0IHRvIGFsaWduIHdpdGggdGhlIGN1cnJlbnQgcGxheWhlYWQgcG9zaXRpb24uIE9ubHkgbW92ZSB0byBjYXRjaCB1cCB3aXRoIHRoZSBwbGF5aGVhZC5cblxuICAgICAgICB0ID0gdC5fZHA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGltZWxpbmUuX3pUaW1lID0gLV90aW55TnVtOyAvLyBoZWxwcyBlbnN1cmUgdGhhdCB0aGUgbmV4dCByZW5kZXIoKSB3aWxsIGJlIGZvcmNlZCAoY3Jvc3NpbmdTdGFydCA9IHRydWUgaW4gcmVuZGVyKCkpLCBldmVuIGlmIHRoZSBkdXJhdGlvbiBoYXNuJ3QgY2hhbmdlZCAod2UncmUgYWRkaW5nIGEgY2hpbGQgd2hpY2ggd291bGQgbmVlZCB0byBnZXQgcmVuZGVyZWQpLiBEZWZpbml0ZWx5IGFuIGVkZ2UgY2FzZS4gTm90ZTogd2UgTVVTVCBkbyB0aGlzIEFGVEVSIHRoZSBsb29wIGFib3ZlIHdoZXJlIHRoZSB0b3RhbFRpbWUoKSBtaWdodCB0cmlnZ2VyIGEgcmVuZGVyKCkgYmVjYXVzZSB0aGlzIF9hZGRUb1RpbWVsaW5lKCkgbWV0aG9kIGdldHMgY2FsbGVkIGZyb20gdGhlIEFuaW1hdGlvbiBjb25zdHJ1Y3RvciwgQkVGT1JFIHR3ZWVucyBldmVuIHJlY29yZCB0aGVpciB0YXJnZXRzLCBldGMuIHNvIHdlIHdvdWxkbid0IHdhbnQgdGhpbmdzIHRvIGdldCB0cmlnZ2VyZWQgaW4gdGhlIHdyb25nIG9yZGVyLlxuICB9XG59LFxuICAgIF9hZGRUb1RpbWVsaW5lID0gZnVuY3Rpb24gX2FkZFRvVGltZWxpbmUodGltZWxpbmUsIGNoaWxkLCBwb3NpdGlvbiwgc2tpcENoZWNrcykge1xuICBjaGlsZC5wYXJlbnQgJiYgX3JlbW92ZUZyb21QYXJlbnQoY2hpbGQpO1xuICBjaGlsZC5fc3RhcnQgPSBfcm91bmRQcmVjaXNlKChfaXNOdW1iZXIocG9zaXRpb24pID8gcG9zaXRpb24gOiAhcG9zaXRpb24gJiYgX2lzRnJvbU9yRnJvbVN0YXJ0KGNoaWxkKSAmJiAoIXRpbWVsaW5lLl9sYXN0IHx8IHRpbWVsaW5lLl9sYXN0Ll9zdGFydCA+PSB0aW1lbGluZS5fdGltZSkgPyB0aW1lbGluZS5fbGFzdCA/IHRpbWVsaW5lLl9sYXN0Ll9zdGFydCA6IHRpbWVsaW5lLl90aW1lIDogcG9zaXRpb24gfHwgdGltZWxpbmUgIT09IF9nbG9iYWxUaW1lbGluZSA/IF9wYXJzZVBvc2l0aW9uKHRpbWVsaW5lLCBwb3NpdGlvbiwgY2hpbGQpIDogdGltZWxpbmUuX3RpbWUpICsgY2hpbGQuX2RlbGF5KTsgLy8gYSBmcm9tKCkvc3RhcnRBdCB0d2VlbidzIGludGVybmFsIF9zdGFydEF0IGdldHMgYWRkZWQgYW5kIHRoZW4gaW1tZWRpYXRlbHkgcmVtb3ZlZCwgc28gc2tpcCBfcGFyc2VQb3NpdGlvbigpIHdoaWNoIGNhbGxzIGR1cmF0aW9uKCkgKGEgZnVsbCB3YWxrIG9mIGEgZGlydHkgdGltZWxpbmUsIG1ha2luZyBsYXJnZSBmcm9tKCkgdGltZWxpbmVzIE8oblx1MDBCMikpLiBEcm9wcGluZyBpdCBhdCB0aGUgX2xhc3QgY2hpbGQncyBfc3RhcnQga2VlcHMgdGhlIHNvcnRlZCBpbnNlcnQgTygxKSwgYW5kIHRoZSBwbGF5aGVhZCBjaGVjayBhdm9pZHMgYSByZW5kZXIgaW4gX3Bvc3RBZGRDaGVja3MoKS5cblxuICBjaGlsZC5fZW5kID0gX3JvdW5kUHJlY2lzZShjaGlsZC5fc3RhcnQgKyAoY2hpbGQudG90YWxEdXJhdGlvbigpIC8gTWF0aC5hYnMoY2hpbGQudGltZVNjYWxlKCkpIHx8IDApKTtcblxuICBfYWRkTGlua2VkTGlzdEl0ZW0odGltZWxpbmUsIGNoaWxkLCBcIl9maXJzdFwiLCBcIl9sYXN0XCIsIHRpbWVsaW5lLl9zb3J0ID8gXCJfc3RhcnRcIiA6IDApO1xuXG4gIF9pc0Zyb21PckZyb21TdGFydChjaGlsZCkgfHwgKHRpbWVsaW5lLl9yZWNlbnQgPSBjaGlsZCk7XG4gIHNraXBDaGVja3MgfHwgX3Bvc3RBZGRDaGVja3ModGltZWxpbmUsIGNoaWxkKTtcbiAgdGltZWxpbmUuX3RzIDwgMCAmJiBfYWxpZ25QbGF5aGVhZCh0aW1lbGluZSwgdGltZWxpbmUuX3RUaW1lKTsgLy8gaWYgdGhlIHRpbWVsaW5lIGlzIHJldmVyc2VkIGFuZCB0aGUgbmV3IGNoaWxkIG1ha2VzIGl0IGxvbmdlciwgd2UgbWF5IG5lZWQgdG8gYWRqdXN0IHRoZSBwYXJlbnQncyBfc3RhcnQgKHB1c2ggaXQgYmFjaylcblxuICByZXR1cm4gdGltZWxpbmU7XG59LFxuICAgIF9zY3JvbGxUcmlnZ2VyID0gZnVuY3Rpb24gX3Njcm9sbFRyaWdnZXIoYW5pbWF0aW9uLCB0cmlnZ2VyKSB7XG4gIHJldHVybiAoX2dsb2JhbHMuU2Nyb2xsVHJpZ2dlciB8fCBfbWlzc2luZ1BsdWdpbihcInNjcm9sbFRyaWdnZXJcIiwgdHJpZ2dlcikpICYmIF9nbG9iYWxzLlNjcm9sbFRyaWdnZXIuY3JlYXRlKHRyaWdnZXIsIGFuaW1hdGlvbik7XG59LFxuICAgIF9hdHRlbXB0SW5pdFR3ZWVuID0gZnVuY3Rpb24gX2F0dGVtcHRJbml0VHdlZW4odHdlZW4sIHRpbWUsIGZvcmNlLCBzdXBwcmVzc0V2ZW50cywgdFRpbWUpIHtcbiAgX2luaXRUd2Vlbih0d2VlbiwgdGltZSwgdFRpbWUpO1xuXG4gIGlmICghdHdlZW4uX2luaXR0ZWQpIHtcbiAgICByZXR1cm4gMTtcbiAgfVxuXG4gIGlmICghZm9yY2UgJiYgdHdlZW4uX3B0ICYmICFfcmV2ZXJ0aW5nICYmICh0d2Vlbi5fZHVyICYmIHR3ZWVuLnZhcnMubGF6eSAhPT0gZmFsc2UgfHwgIXR3ZWVuLl9kdXIgJiYgdHdlZW4udmFycy5sYXp5KSAmJiBfbGFzdFJlbmRlcmVkRnJhbWUgIT09IF90aWNrZXIuZnJhbWUpIHtcbiAgICBfbGF6eVR3ZWVucy5wdXNoKHR3ZWVuKTtcblxuICAgIHR3ZWVuLl9sYXp5ID0gW3RUaW1lLCBzdXBwcmVzc0V2ZW50c107XG4gICAgcmV0dXJuIDE7XG4gIH1cbn0sXG4gICAgX3BhcmVudFBsYXloZWFkSXNCZWZvcmVTdGFydCA9IGZ1bmN0aW9uIF9wYXJlbnRQbGF5aGVhZElzQmVmb3JlU3RhcnQoX3JlZikge1xuICB2YXIgcGFyZW50ID0gX3JlZi5wYXJlbnQ7XG4gIHJldHVybiBwYXJlbnQgJiYgcGFyZW50Ll90cyAmJiBwYXJlbnQuX2luaXR0ZWQgJiYgIXBhcmVudC5fbG9jayAmJiAocGFyZW50LnJhd1RpbWUoKSA8IDAgfHwgX3BhcmVudFBsYXloZWFkSXNCZWZvcmVTdGFydChwYXJlbnQpKTtcbn0sXG4gICAgLy8gY2hlY2sgcGFyZW50J3MgX2xvY2sgYmVjYXVzZSB3aGVuIGEgdGltZWxpbmUgcmVwZWF0cy95b3lvcyBhbmQgZG9lcyBpdHMgYXJ0aWZpY2lhbCB3cmFwcGluZywgd2Ugc2hvdWxkbid0IGZvcmNlIHRoZSByYXRpbyBiYWNrIHRvIDBcbl9pc0Zyb21PckZyb21TdGFydCA9IGZ1bmN0aW9uIF9pc0Zyb21PckZyb21TdGFydChfcmVmMikge1xuICB2YXIgZGF0YSA9IF9yZWYyLmRhdGE7XG4gIHJldHVybiBkYXRhID09PSBcImlzRnJvbVN0YXJ0XCIgfHwgZGF0YSA9PT0gXCJpc1N0YXJ0XCI7XG59LFxuICAgIF9yZW5kZXJaZXJvRHVyYXRpb25Ud2VlbiA9IGZ1bmN0aW9uIF9yZW5kZXJaZXJvRHVyYXRpb25Ud2Vlbih0d2VlbiwgdG90YWxUaW1lLCBzdXBwcmVzc0V2ZW50cywgZm9yY2UpIHtcbiAgdmFyIHByZXZSYXRpbyA9IHR3ZWVuLnJhdGlvLFxuICAgICAgcmF0aW8gPSB0b3RhbFRpbWUgPCAwIHx8ICF0b3RhbFRpbWUgJiYgKCF0d2Vlbi5fc3RhcnQgJiYgX3BhcmVudFBsYXloZWFkSXNCZWZvcmVTdGFydCh0d2VlbikgJiYgISghdHdlZW4uX2luaXR0ZWQgJiYgX2lzRnJvbU9yRnJvbVN0YXJ0KHR3ZWVuKSkgfHwgKHR3ZWVuLl90cyA8IDAgfHwgdHdlZW4uX2RwLl90cyA8IDApICYmICFfaXNGcm9tT3JGcm9tU3RhcnQodHdlZW4pKSA/IDAgOiAxLFxuICAgICAgLy8gaWYgdGhlIHR3ZWVuIG9yIGl0cyBwYXJlbnQgaXMgcmV2ZXJzZWQgYW5kIHRoZSB0b3RhbFRpbWUgaXMgMCwgd2Ugc2hvdWxkIGdvIHRvIGEgcmF0aW8gb2YgMC4gRWRnZSBjYXNlOiBpZiBhIGZyb20oKSBvciBmcm9tVG8oKSBzdGFnZ2VyIHR3ZWVuIGlzIHBsYWNlZCBsYXRlciBpbiBhIHRpbWVsaW5lLCB0aGUgXCJzdGFydEF0XCIgemVyby1kdXJhdGlvbiB0d2VlbiBjb3VsZCBpbml0aWFsbHkgcmVuZGVyIGF0IGEgdGltZSB3aGVuIHRoZSBwYXJlbnQgdGltZWxpbmUncyBwbGF5aGVhZCBpcyB0ZWNobmljYWxseSBCRUZPUkUgd2hlcmUgdGhpcyB0d2VlbiBpcywgc28gbWFrZSBzdXJlIHRoYXQgYW55IFwiZnJvbVwiIGFuZCBcImZyb21Ub1wiIHN0YXJ0QXQgdHdlZW5zIGFyZSByZW5kZXJlZCB0aGUgZmlyc3QgdGltZSBhdCBhIHJhdGlvIG9mIDEuXG4gIHJlcGVhdERlbGF5ID0gdHdlZW4uX3JEZWxheSxcbiAgICAgIHRUaW1lID0gMCxcbiAgICAgIHB0LFxuICAgICAgaXRlcmF0aW9uLFxuICAgICAgcHJldkl0ZXJhdGlvbjtcblxuICBpZiAocmVwZWF0RGVsYXkgJiYgdHdlZW4uX3JlcGVhdCkge1xuICAgIC8vIGluIGNhc2UgdGhlcmUncyBhIHplcm8tZHVyYXRpb24gdHdlZW4gdGhhdCBoYXMgYSByZXBlYXQgd2l0aCBhIHJlcGVhdERlbGF5XG4gICAgdFRpbWUgPSBfY2xhbXAoMCwgdHdlZW4uX3REdXIsIHRvdGFsVGltZSk7XG4gICAgaXRlcmF0aW9uID0gX2FuaW1hdGlvbkN5Y2xlKHRUaW1lLCByZXBlYXREZWxheSk7XG4gICAgdHdlZW4uX3lveW8gJiYgaXRlcmF0aW9uICYgMSAmJiAocmF0aW8gPSAxIC0gcmF0aW8pO1xuXG4gICAgaWYgKGl0ZXJhdGlvbiAhPT0gX2FuaW1hdGlvbkN5Y2xlKHR3ZWVuLl90VGltZSwgcmVwZWF0RGVsYXkpKSB7XG4gICAgICAvLyBpZiBpdGVyYXRpb24gY2hhbmdlZFxuICAgICAgcHJldlJhdGlvID0gMSAtIHJhdGlvO1xuICAgICAgdHdlZW4udmFycy5yZXBlYXRSZWZyZXNoICYmIHR3ZWVuLl9pbml0dGVkICYmIHR3ZWVuLmludmFsaWRhdGUoKTtcbiAgICB9XG4gIH1cblxuICBpZiAocmF0aW8gIT09IHByZXZSYXRpbyB8fCBfcmV2ZXJ0aW5nIHx8IGZvcmNlIHx8IHR3ZWVuLl96VGltZSA9PT0gX3RpbnlOdW0gfHwgIXRvdGFsVGltZSAmJiB0d2Vlbi5felRpbWUpIHtcbiAgICBpZiAoIXR3ZWVuLl9pbml0dGVkICYmIF9hdHRlbXB0SW5pdFR3ZWVuKHR3ZWVuLCB0b3RhbFRpbWUsIGZvcmNlLCBzdXBwcmVzc0V2ZW50cywgdFRpbWUpKSB7XG4gICAgICAvLyBpZiB3ZSByZW5kZXIgdGhlIHZlcnkgYmVnaW5uaW5nICh0aW1lID09IDApIG9mIGEgZnJvbVRvKCksIHdlIG11c3QgZm9yY2UgdGhlIHJlbmRlciAobm9ybWFsIHR3ZWVucyB3b3VsZG4ndCBuZWVkIHRvIHJlbmRlciBhdCBhIHRpbWUgb2YgMCB3aGVuIHRoZSBwcmV2VGltZSB3YXMgYWxzbyAwKS4gVGhpcyBpcyBhbHNvIG1hbmRhdG9yeSB0byBtYWtlIHN1cmUgb3ZlcndyaXRpbmcga2lja3MgaW4gaW1tZWRpYXRlbHkuXG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgcHJldkl0ZXJhdGlvbiA9IHR3ZWVuLl96VGltZTtcbiAgICB0d2Vlbi5felRpbWUgPSB0b3RhbFRpbWUgfHwgKHN1cHByZXNzRXZlbnRzID8gX3RpbnlOdW0gOiAwKTsgLy8gd2hlbiB0aGUgcGxheWhlYWQgYXJyaXZlcyBhdCBFWEFDVExZIHRpbWUgMCAocmlnaHQgb24gdG9wKSBvZiBhIHplcm8tZHVyYXRpb24gdHdlZW4sIHdlIG5lZWQgdG8gZGlzY2VybiBpZiBldmVudHMgYXJlIHN1cHByZXNzZWQgc28gdGhhdCB3aGVuIHRoZSBwbGF5aGVhZCBtb3ZlcyBhZ2FpbiAobmV4dCB0aW1lKSwgaXQnbGwgdHJpZ2dlciB0aGUgY2FsbGJhY2suIElmIGV2ZW50cyBhcmUgTk9UIHN1cHByZXNzZWQsIG9idmlvdXNseSB0aGUgY2FsbGJhY2sgd291bGQgYmUgdHJpZ2dlcmVkIGluIHRoaXMgcmVuZGVyLiBCYXNpY2FsbHksIHRoZSBjYWxsYmFjayBzaG91bGQgZmlyZSBlaXRoZXIgd2hlbiB0aGUgcGxheWhlYWQgQVJSSVZFUyBvciBMRUFWRVMgdGhpcyBleGFjdCBzcG90LCBub3QgYm90aC4gSW1hZ2luZSBkb2luZyBhIHRpbWVsaW5lLnNlZWsoMCkgYW5kIHRoZXJlJ3MgYSBjYWxsYmFjayB0aGF0IHNpdHMgYXQgMC4gU2luY2UgZXZlbnRzIGFyZSBzdXBwcmVzc2VkIG9uIHRoYXQgc2VlaygpIGJ5IGRlZmF1bHQsIG5vdGhpbmcgd2lsbCBmaXJlLCBidXQgd2hlbiB0aGUgcGxheWhlYWQgbW92ZXMgb2ZmIG9mIHRoYXQgcG9zaXRpb24sIHRoZSBjYWxsYmFjayBzaG91bGQgZmlyZS4gVGhpcyBiZWhhdmlvciBpcyB3aGF0IHBlb3BsZSBpbnR1aXRpdmVseSBleHBlY3QuXG5cbiAgICBzdXBwcmVzc0V2ZW50cyB8fCAoc3VwcHJlc3NFdmVudHMgPSB0b3RhbFRpbWUgJiYgIXByZXZJdGVyYXRpb24pOyAvLyBpZiBpdCB3YXMgcmVuZGVyZWQgcHJldmlvdXNseSBhdCBleGFjdGx5IDAgKF96VGltZSkgYW5kIG5vdyB0aGUgcGxheWhlYWQgaXMgbW92aW5nIGF3YXksIERPTidUIGZpcmUgY2FsbGJhY2tzIG90aGVyd2lzZSB0aGV5J2xsIHNlZW0gbGlrZSBkdXBsaWNhdGVzLlxuXG4gICAgdHdlZW4ucmF0aW8gPSByYXRpbztcbiAgICB0d2Vlbi5fZnJvbSAmJiAocmF0aW8gPSAxIC0gcmF0aW8pO1xuICAgIHR3ZWVuLl90aW1lID0gMDtcbiAgICB0d2Vlbi5fdFRpbWUgPSB0VGltZTtcbiAgICBwdCA9IHR3ZWVuLl9wdDtcblxuICAgIHdoaWxlIChwdCkge1xuICAgICAgcHQucihyYXRpbywgcHQuZCk7XG4gICAgICBwdCA9IHB0Ll9uZXh0O1xuICAgIH1cblxuICAgIHRvdGFsVGltZSA8IDAgJiYgX3Jld2luZFN0YXJ0QXQodHdlZW4sIHRvdGFsVGltZSwgc3VwcHJlc3NFdmVudHMsIHRydWUpO1xuICAgIHR3ZWVuLl9vblVwZGF0ZSAmJiAhc3VwcHJlc3NFdmVudHMgJiYgX2NhbGxiYWNrKHR3ZWVuLCBcIm9uVXBkYXRlXCIpO1xuICAgIHRUaW1lICYmIHR3ZWVuLl9yZXBlYXQgJiYgIXN1cHByZXNzRXZlbnRzICYmIHR3ZWVuLnBhcmVudCAmJiBfY2FsbGJhY2sodHdlZW4sIFwib25SZXBlYXRcIik7XG5cbiAgICBpZiAoKHRvdGFsVGltZSA+PSB0d2Vlbi5fdER1ciB8fCB0b3RhbFRpbWUgPCAwKSAmJiB0d2Vlbi5yYXRpbyA9PT0gcmF0aW8pIHtcbiAgICAgIHJhdGlvICYmIF9yZW1vdmVGcm9tUGFyZW50KHR3ZWVuLCAxKTtcblxuICAgICAgaWYgKCFzdXBwcmVzc0V2ZW50cyAmJiAhX3JldmVydGluZykge1xuICAgICAgICBfY2FsbGJhY2sodHdlZW4sIHJhdGlvID8gXCJvbkNvbXBsZXRlXCIgOiBcIm9uUmV2ZXJzZUNvbXBsZXRlXCIsIHRydWUpO1xuXG4gICAgICAgIHR3ZWVuLl9wcm9tICYmIHR3ZWVuLl9wcm9tKCk7XG4gICAgICB9XG4gICAgfVxuICB9IGVsc2UgaWYgKCF0d2Vlbi5felRpbWUpIHtcbiAgICB0d2Vlbi5felRpbWUgPSB0b3RhbFRpbWU7XG4gIH1cbn0sXG4gICAgX2ZpbmROZXh0UGF1c2VUd2VlbiA9IGZ1bmN0aW9uIF9maW5kTmV4dFBhdXNlVHdlZW4oYW5pbWF0aW9uLCBwcmV2VGltZSwgdGltZSkge1xuICB2YXIgY2hpbGQ7XG5cbiAgaWYgKHRpbWUgPiBwcmV2VGltZSkge1xuICAgIGNoaWxkID0gYW5pbWF0aW9uLl9maXJzdDtcblxuICAgIHdoaWxlIChjaGlsZCAmJiBjaGlsZC5fc3RhcnQgPD0gdGltZSkge1xuICAgICAgaWYgKGNoaWxkLmRhdGEgPT09IFwiaXNQYXVzZVwiICYmIGNoaWxkLl9zdGFydCA+IHByZXZUaW1lKSB7XG4gICAgICAgIHJldHVybiBjaGlsZDtcbiAgICAgIH1cblxuICAgICAgY2hpbGQgPSBjaGlsZC5fbmV4dDtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgY2hpbGQgPSBhbmltYXRpb24uX2xhc3Q7XG5cbiAgICB3aGlsZSAoY2hpbGQgJiYgY2hpbGQuX3N0YXJ0ID49IHRpbWUpIHtcbiAgICAgIGlmIChjaGlsZC5kYXRhID09PSBcImlzUGF1c2VcIiAmJiBjaGlsZC5fc3RhcnQgPCBwcmV2VGltZSkge1xuICAgICAgICByZXR1cm4gY2hpbGQ7XG4gICAgICB9XG5cbiAgICAgIGNoaWxkID0gY2hpbGQuX3ByZXY7XG4gICAgfVxuICB9XG59LFxuICAgIF9zZXREdXJhdGlvbiA9IGZ1bmN0aW9uIF9zZXREdXJhdGlvbihhbmltYXRpb24sIGR1cmF0aW9uLCBza2lwVW5jYWNoZSwgbGVhdmVQbGF5aGVhZCkge1xuICB2YXIgcmVwZWF0ID0gYW5pbWF0aW9uLl9yZXBlYXQsXG4gICAgICBkdXIgPSBfcm91bmRQcmVjaXNlKGR1cmF0aW9uKSB8fCAwLFxuICAgICAgdG90YWxQcm9ncmVzcyA9IGFuaW1hdGlvbi5fdFRpbWUgLyBhbmltYXRpb24uX3REdXI7XG4gIHRvdGFsUHJvZ3Jlc3MgJiYgIWxlYXZlUGxheWhlYWQgJiYgKGFuaW1hdGlvbi5fdGltZSAqPSBkdXIgLyBhbmltYXRpb24uX2R1cik7XG4gIGFuaW1hdGlvbi5fZHVyID0gZHVyO1xuICBhbmltYXRpb24uX3REdXIgPSAhcmVwZWF0ID8gZHVyIDogcmVwZWF0IDwgMCA/IDFlMTAgOiBfcm91bmRQcmVjaXNlKGR1ciAqIChyZXBlYXQgKyAxKSArIGFuaW1hdGlvbi5fckRlbGF5ICogcmVwZWF0KTtcbiAgdG90YWxQcm9ncmVzcyA+IDAgJiYgIWxlYXZlUGxheWhlYWQgJiYgX2FsaWduUGxheWhlYWQoYW5pbWF0aW9uLCBhbmltYXRpb24uX3RUaW1lID0gYW5pbWF0aW9uLl90RHVyICogdG90YWxQcm9ncmVzcyk7XG4gIGFuaW1hdGlvbi5wYXJlbnQgJiYgX3NldEVuZChhbmltYXRpb24pO1xuICBza2lwVW5jYWNoZSB8fCBfdW5jYWNoZShhbmltYXRpb24ucGFyZW50LCBhbmltYXRpb24pO1xuICByZXR1cm4gYW5pbWF0aW9uO1xufSxcbiAgICBfb25VcGRhdGVUb3RhbER1cmF0aW9uID0gZnVuY3Rpb24gX29uVXBkYXRlVG90YWxEdXJhdGlvbihhbmltYXRpb24pIHtcbiAgcmV0dXJuIGFuaW1hdGlvbiBpbnN0YW5jZW9mIFRpbWVsaW5lID8gX3VuY2FjaGUoYW5pbWF0aW9uKSA6IF9zZXREdXJhdGlvbihhbmltYXRpb24sIGFuaW1hdGlvbi5fZHVyKTtcbn0sXG4gICAgX3plcm9Qb3NpdGlvbiA9IHtcbiAgX3N0YXJ0OiAwLFxuICBlbmRUaW1lOiBfZW1wdHlGdW5jLFxuICB0b3RhbER1cmF0aW9uOiBfZW1wdHlGdW5jXG59LFxuICAgIF9wYXJzZVBvc2l0aW9uID0gZnVuY3Rpb24gX3BhcnNlUG9zaXRpb24oYW5pbWF0aW9uLCBwb3NpdGlvbiwgcGVyY2VudEFuaW1hdGlvbikge1xuICB2YXIgbGFiZWxzID0gYW5pbWF0aW9uLmxhYmVscyxcbiAgICAgIHJlY2VudCA9IGFuaW1hdGlvbi5fcmVjZW50IHx8IF96ZXJvUG9zaXRpb24sXG4gICAgICBjbGlwcGVkRHVyYXRpb24gPSBhbmltYXRpb24uZHVyYXRpb24oKSA+PSBfYmlnTnVtID8gcmVjZW50LmVuZFRpbWUoZmFsc2UpIDogYW5pbWF0aW9uLl9kdXIsXG4gICAgICAvL2luIGNhc2UgdGhlcmUncyBhIGNoaWxkIHRoYXQgaW5maW5pdGVseSByZXBlYXRzLCB1c2VycyBhbG1vc3QgbmV2ZXIgaW50ZW5kIGZvciB0aGUgaW5zZXJ0aW9uIHBvaW50IG9mIGEgbmV3IGNoaWxkIHRvIGJlIGJhc2VkIG9uIGEgU1VQRVIgbG9uZyB2YWx1ZSBsaWtlIHRoYXQgc28gd2UgY2xpcCBpdCBhbmQgYXNzdW1lIHRoZSBtb3N0IHJlY2VudGx5LWFkZGVkIGNoaWxkJ3MgZW5kVGltZSBzaG91bGQgYmUgdXNlZCBpbnN0ZWFkLlxuICBpLFxuICAgICAgb2Zmc2V0LFxuICAgICAgaXNQZXJjZW50O1xuXG4gIGlmIChfaXNTdHJpbmcocG9zaXRpb24pICYmIChpc05hTihwb3NpdGlvbikgfHwgcG9zaXRpb24gaW4gbGFiZWxzKSkge1xuICAgIC8vaWYgdGhlIHN0cmluZyBpcyBhIG51bWJlciBsaWtlIFwiMVwiLCBjaGVjayB0byBzZWUgaWYgdGhlcmUncyBhIGxhYmVsIHdpdGggdGhhdCBuYW1lLCBvdGhlcndpc2UgaW50ZXJwcmV0IGl0IGFzIGEgbnVtYmVyIChhYnNvbHV0ZSB2YWx1ZSkuXG4gICAgb2Zmc2V0ID0gcG9zaXRpb24uY2hhckF0KDApO1xuICAgIGlzUGVyY2VudCA9IHBvc2l0aW9uLnN1YnN0cigtMSkgPT09IFwiJVwiO1xuICAgIGkgPSBwb3NpdGlvbi5pbmRleE9mKFwiPVwiKTtcblxuICAgIGlmIChvZmZzZXQgPT09IFwiPFwiIHx8IG9mZnNldCA9PT0gXCI+XCIpIHtcbiAgICAgIGkgPj0gMCAmJiAocG9zaXRpb24gPSBwb3NpdGlvbi5yZXBsYWNlKC89LywgXCJcIikpO1xuICAgICAgcmV0dXJuIChvZmZzZXQgPT09IFwiPFwiID8gcmVjZW50Ll9zdGFydCA6IHJlY2VudC5lbmRUaW1lKHJlY2VudC5fcmVwZWF0ID49IDApKSArIChwYXJzZUZsb2F0KHBvc2l0aW9uLnN1YnN0cigxKSkgfHwgMCkgKiAoaXNQZXJjZW50ID8gKGkgPCAwID8gcmVjZW50IDogcGVyY2VudEFuaW1hdGlvbikudG90YWxEdXJhdGlvbigpIC8gMTAwIDogMSk7XG4gICAgfVxuXG4gICAgaWYgKGkgPCAwKSB7XG4gICAgICBwb3NpdGlvbiBpbiBsYWJlbHMgfHwgKGxhYmVsc1twb3NpdGlvbl0gPSBjbGlwcGVkRHVyYXRpb24pO1xuICAgICAgcmV0dXJuIGxhYmVsc1twb3NpdGlvbl07XG4gICAgfVxuXG4gICAgb2Zmc2V0ID0gcGFyc2VGbG9hdChwb3NpdGlvbi5jaGFyQXQoaSAtIDEpICsgcG9zaXRpb24uc3Vic3RyKGkgKyAxKSk7XG5cbiAgICBpZiAoaXNQZXJjZW50ICYmIHBlcmNlbnRBbmltYXRpb24pIHtcbiAgICAgIG9mZnNldCA9IG9mZnNldCAvIDEwMCAqIChfaXNBcnJheShwZXJjZW50QW5pbWF0aW9uKSA/IHBlcmNlbnRBbmltYXRpb25bMF0gOiBwZXJjZW50QW5pbWF0aW9uKS50b3RhbER1cmF0aW9uKCk7XG4gICAgfVxuXG4gICAgcmV0dXJuIGkgPiAxID8gX3BhcnNlUG9zaXRpb24oYW5pbWF0aW9uLCBwb3NpdGlvbi5zdWJzdHIoMCwgaSAtIDEpLCBwZXJjZW50QW5pbWF0aW9uKSArIG9mZnNldCA6IGNsaXBwZWREdXJhdGlvbiArIG9mZnNldDtcbiAgfVxuXG4gIHJldHVybiBwb3NpdGlvbiA9PSBudWxsID8gY2xpcHBlZER1cmF0aW9uIDogK3Bvc2l0aW9uO1xufSxcbiAgICBfY3JlYXRlVHdlZW5UeXBlID0gZnVuY3Rpb24gX2NyZWF0ZVR3ZWVuVHlwZSh0eXBlLCBwYXJhbXMsIHRpbWVsaW5lKSB7XG4gIHZhciBpc0xlZ2FjeSA9IF9pc051bWJlcihwYXJhbXNbMV0pLFxuICAgICAgdmFyc0luZGV4ID0gKGlzTGVnYWN5ID8gMiA6IDEpICsgKHR5cGUgPCAyID8gMCA6IDEpLFxuICAgICAgdmFycyA9IHBhcmFtc1t2YXJzSW5kZXhdLFxuICAgICAgaXJWYXJzLFxuICAgICAgcGFyZW50O1xuXG4gIGlzTGVnYWN5ICYmICh2YXJzLmR1cmF0aW9uID0gcGFyYW1zWzFdKTtcbiAgdmFycy5wYXJlbnQgPSB0aW1lbGluZTtcblxuICBpZiAodHlwZSkge1xuICAgIGlyVmFycyA9IHZhcnM7XG4gICAgcGFyZW50ID0gdGltZWxpbmU7XG5cbiAgICB3aGlsZSAocGFyZW50ICYmICEoXCJpbW1lZGlhdGVSZW5kZXJcIiBpbiBpclZhcnMpKSB7XG4gICAgICAvLyBpbmhlcml0YW5jZSBoYXNuJ3QgaGFwcGVuZWQgeWV0LCBidXQgc29tZW9uZSBtYXkgaGF2ZSBzZXQgYSBkZWZhdWx0IGluIGFuIGFuY2VzdG9yIHRpbWVsaW5lLiBXZSBjb3VsZCBkbyB2YXJzLmltbWVkaWF0ZVJlbmRlciA9IF9pc05vdEZhbHNlKF9pbmhlcml0RGVmYXVsdHModmFycykuaW1tZWRpYXRlUmVuZGVyKSBidXQgdGhhdCdkIGV4YWN0IGEgc2xpZ2h0IHBlcmZvcm1hbmNlIHBlbmFsdHkgYmVjYXVzZSBfaW5oZXJpdERlZmF1bHRzKCkgYWxzbyBydW5zIGluIHRoZSBUd2VlbiBjb25zdHJ1Y3Rvci4gV2UncmUgcGF5aW5nIGEgc21hbGwga2IgcHJpY2UgaGVyZSB0byBnYWluIHNwZWVkLlxuICAgICAgaXJWYXJzID0gcGFyZW50LnZhcnMuZGVmYXVsdHMgfHwge307XG4gICAgICBwYXJlbnQgPSBfaXNOb3RGYWxzZShwYXJlbnQudmFycy5pbmhlcml0KSAmJiBwYXJlbnQucGFyZW50O1xuICAgIH1cblxuICAgIHZhcnMuaW1tZWRpYXRlUmVuZGVyID0gX2lzTm90RmFsc2UoaXJWYXJzLmltbWVkaWF0ZVJlbmRlcik7XG4gICAgdHlwZSA8IDIgPyB2YXJzLnJ1bkJhY2t3YXJkcyA9IDEgOiB2YXJzLnN0YXJ0QXQgPSBwYXJhbXNbdmFyc0luZGV4IC0gMV07IC8vIFwiZnJvbVwiIHZhcnNcbiAgfVxuXG4gIHJldHVybiBuZXcgVHdlZW4ocGFyYW1zWzBdLCB2YXJzLCBwYXJhbXNbdmFyc0luZGV4ICsgMV0pO1xufSxcbiAgICBfY29uZGl0aW9uYWxSZXR1cm4gPSBmdW5jdGlvbiBfY29uZGl0aW9uYWxSZXR1cm4odmFsdWUsIGZ1bmMpIHtcbiAgcmV0dXJuIHZhbHVlIHx8IHZhbHVlID09PSAwID8gZnVuYyh2YWx1ZSkgOiBmdW5jO1xufSxcbiAgICBfY2xhbXAgPSBmdW5jdGlvbiBfY2xhbXAobWluLCBtYXgsIHZhbHVlKSB7XG4gIHJldHVybiB2YWx1ZSA8IG1pbiA/IG1pbiA6IHZhbHVlID4gbWF4ID8gbWF4IDogdmFsdWU7XG59LFxuICAgIGdldFVuaXQgPSBmdW5jdGlvbiBnZXRVbml0KHZhbHVlLCB2KSB7XG4gIHJldHVybiAhX2lzU3RyaW5nKHZhbHVlKSB8fCAhKHYgPSBfdW5pdEV4cC5leGVjKHZhbHVlKSkgPyBcIlwiIDogdlsxXTtcbn0sXG4gICAgLy8gbm90ZTogcHJvdGVjdCBhZ2FpbnN0IHBhZGRlZCBudW1iZXJzIGFzIHN0cmluZ3MsIGxpa2UgXCIxMDAuMTAwXCIuIFRoYXQgc2hvdWxkbid0IHJldHVybiBcIjAwXCIgYXMgdGhlIHVuaXQuIElmIGl0J3MgbnVtZXJpYywgcmV0dXJuIG5vIHVuaXQuXG5jbGFtcCA9IGZ1bmN0aW9uIGNsYW1wKG1pbiwgbWF4LCB2YWx1ZSkge1xuICByZXR1cm4gX2NvbmRpdGlvbmFsUmV0dXJuKHZhbHVlLCBmdW5jdGlvbiAodikge1xuICAgIHJldHVybiBfY2xhbXAobWluLCBtYXgsIHYpO1xuICB9KTtcbn0sXG4gICAgX3NsaWNlID0gW10uc2xpY2UsXG4gICAgX2lzQXJyYXlMaWtlID0gZnVuY3Rpb24gX2lzQXJyYXlMaWtlKHZhbHVlLCBub25FbXB0eSkge1xuICByZXR1cm4gdmFsdWUgJiYgX2lzT2JqZWN0KHZhbHVlKSAmJiBcImxlbmd0aFwiIGluIHZhbHVlICYmICghbm9uRW1wdHkgJiYgIXZhbHVlLmxlbmd0aCB8fCB2YWx1ZS5sZW5ndGggLSAxIGluIHZhbHVlICYmIF9pc09iamVjdCh2YWx1ZVswXSkpICYmICF2YWx1ZS5ub2RlVHlwZSAmJiB2YWx1ZSAhPT0gX3dpbjtcbn0sXG4gICAgX2ZsYXR0ZW4gPSBmdW5jdGlvbiBfZmxhdHRlbihhciwgbGVhdmVTdHJpbmdzLCBhY2N1bXVsYXRvcikge1xuICBpZiAoYWNjdW11bGF0b3IgPT09IHZvaWQgMCkge1xuICAgIGFjY3VtdWxhdG9yID0gW107XG4gIH1cblxuICByZXR1cm4gYXIuZm9yRWFjaChmdW5jdGlvbiAodmFsdWUpIHtcbiAgICB2YXIgX2FjY3VtdWxhdG9yO1xuXG4gICAgcmV0dXJuIF9pc1N0cmluZyh2YWx1ZSkgJiYgIWxlYXZlU3RyaW5ncyB8fCBfaXNBcnJheUxpa2UodmFsdWUsIDEpID8gKF9hY2N1bXVsYXRvciA9IGFjY3VtdWxhdG9yKS5wdXNoLmFwcGx5KF9hY2N1bXVsYXRvciwgdG9BcnJheSh2YWx1ZSkpIDogYWNjdW11bGF0b3IucHVzaCh2YWx1ZSk7XG4gIH0pIHx8IGFjY3VtdWxhdG9yO1xufSxcbiAgICAvLyB0YWtlcyBhbnkgdmFsdWUgYW5kIHJldHVybnMgYW4gQXJyYXkuIElmIGl0J3MgYSBzdHJpbmcgKGFuZCBsZWF2ZVN0cmluZ3MgaXNuJ3QgdHJ1ZSksIGl0J2xsIHVzZSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCkgYW5kIGNvbnZlcnQgdGhhdCB0byBhbiBhcnJheS4gSXQnbGwgYWxzbyBhY2NlcHQgaXRlcmFibGVzIGxpa2UgalF1ZXJ5IG9iamVjdHMuXG50b0FycmF5ID0gZnVuY3Rpb24gdG9BcnJheSh2YWx1ZSwgc2NvcGUsIGxlYXZlU3RyaW5ncykge1xuICByZXR1cm4gX2NvbnRleHQgJiYgIXNjb3BlICYmIF9jb250ZXh0LnNlbGVjdG9yID8gX2NvbnRleHQuc2VsZWN0b3IodmFsdWUpIDogX2lzU3RyaW5nKHZhbHVlKSAmJiAhbGVhdmVTdHJpbmdzICYmIChfY29yZUluaXR0ZWQgfHwgIV93YWtlKCkpID8gX3NsaWNlLmNhbGwoKHNjb3BlIHx8IF9kb2MpLnF1ZXJ5U2VsZWN0b3JBbGwodmFsdWUpLCAwKSA6IF9pc0FycmF5KHZhbHVlKSA/IF9mbGF0dGVuKHZhbHVlLCBsZWF2ZVN0cmluZ3MpIDogX2lzQXJyYXlMaWtlKHZhbHVlKSA/IF9zbGljZS5jYWxsKHZhbHVlLCAwKSA6IHZhbHVlID8gW3ZhbHVlXSA6IFtdO1xufSxcbiAgICBzZWxlY3RvciA9IGZ1bmN0aW9uIHNlbGVjdG9yKHZhbHVlKSB7XG4gIHZhbHVlID0gdG9BcnJheSh2YWx1ZSlbMF0gfHwgX3dhcm4oXCJJbnZhbGlkIHNjb3BlXCIpIHx8IHt9O1xuICByZXR1cm4gZnVuY3Rpb24gKHYpIHtcbiAgICB2YXIgZWwgPSB2YWx1ZS5jdXJyZW50IHx8IHZhbHVlLm5hdGl2ZUVsZW1lbnQgfHwgdmFsdWU7XG4gICAgcmV0dXJuIHRvQXJyYXkodiwgZWwucXVlcnlTZWxlY3RvckFsbCA/IGVsIDogZWwgPT09IHZhbHVlID8gX3dhcm4oXCJJbnZhbGlkIHNjb3BlXCIpIHx8IF9kb2MuY3JlYXRlRWxlbWVudChcImRpdlwiKSA6IHZhbHVlKTtcbiAgfTtcbn0sXG4gICAgc2h1ZmZsZSA9IGZ1bmN0aW9uIHNodWZmbGUoYSkge1xuICByZXR1cm4gYS5zb3J0KGZ1bmN0aW9uICgpIHtcbiAgICByZXR1cm4gLjUgLSBNYXRoLnJhbmRvbSgpO1xuICB9KTtcbn0sXG4gICAgLy8gYWx0ZXJuYXRpdmUgdGhhdCdzIGEgYml0IGZhc3RlciBhbmQgbW9yZSByZWxpYWJseSBkaXZlcnNlIGJ1dCBiaWdnZXI6ICAgZm9yIChsZXQgaiwgdiwgaSA9IGEubGVuZ3RoOyBpOyBqID0gKE1hdGgucmFuZG9tKCkgKiBpKSB8IDAsIHYgPSBhWy0taV0sIGFbaV0gPSBhW2pdLCBhW2pdID0gdik7IHJldHVybiBhO1xuLy8gZm9yIGRpc3RyaWJ1dGluZyB2YWx1ZXMgYWNyb3NzIGFuIEFycmF5LiBDYW4gYWNjZXB0IGEgbnVtYmVyLCBhIGZ1bmN0aW9uIG9yIChtb3N0IGNvbW1vbmx5KSBhbiBvYmplY3Qgd2hpY2ggY2FuIGNvbnRhaW4gdGhlIGZvbGxvd2luZyBwcm9wZXJ0aWVzOiB7YmFzZSwgYW1vdW50LCBmcm9tLCBlYXNlLCBncmlkLCBheGlzLCBsZW5ndGgsIGVhY2h9LiBSZXR1cm5zIGEgZnVuY3Rpb24gdGhhdCBleHBlY3RzIHRoZSBmb2xsb3dpbmcgcGFyYW1ldGVyczogaW5kZXgsIHRhcmdldCwgYXJyYXkuXG5kaXN0cmlidXRlID0gZnVuY3Rpb24gZGlzdHJpYnV0ZSh2KSB7XG4gIGlmIChfaXNGdW5jdGlvbih2KSkge1xuICAgIHJldHVybiB2O1xuICB9XG5cbiAgdmFyIHZhcnMgPSBfaXNPYmplY3QodikgPyB2IDoge1xuICAgIGVhY2g6IHZcbiAgfSxcbiAgICAgIC8vbjoxIGlzIGp1c3QgdG8gaW5kaWNhdGUgdiB3YXMgYSBudW1iZXI7IHdlIGxldmVyYWdlIHRoYXQgbGF0ZXIgdG8gc2V0IHYgYWNjb3JkaW5nIHRvIHRoZSBsZW5ndGggd2UgZ2V0LiBJZiBhIG51bWJlciBpcyBwYXNzZWQgaW4sIHdlIHRyZWF0IGl0IGxpa2UgdGhlIG9sZCBzdGFnZ2VyIHZhbHVlIHdoZXJlIDAuMSwgZm9yIGV4YW1wbGUsIHdvdWxkIG1lYW4gdGhhdCB0aGluZ3Mgd291bGQgYmUgZGlzdHJpYnV0ZWQgd2l0aCAwLjEgYmV0d2VlbiBlYWNoIGVsZW1lbnQgaW4gdGhlIGFycmF5IHJhdGhlciB0aGFuIGEgdG90YWwgXCJhbW91bnRcIiB0aGF0J3MgY2h1bmtlZCBvdXQgYW1vbmcgdGhlbSBhbGwuXG4gIGVhc2UgPSBfcGFyc2VFYXNlKHZhcnMuZWFzZSksXG4gICAgICBmcm9tID0gdmFycy5mcm9tIHx8IDAsXG4gICAgICBiYXNlID0gcGFyc2VGbG9hdCh2YXJzLmJhc2UpIHx8IDAsXG4gICAgICBjYWNoZSA9IHt9LFxuICAgICAgaXNEZWNpbWFsID0gZnJvbSA+IDAgJiYgZnJvbSA8IDEsXG4gICAgICByYXRpb3MgPSBpc05hTihmcm9tKSB8fCBpc0RlY2ltYWwsXG4gICAgICBheGlzID0gdmFycy5heGlzLFxuICAgICAgcmF0aW9YID0gZnJvbSxcbiAgICAgIHJhdGlvWSA9IGZyb207XG5cbiAgaWYgKF9pc1N0cmluZyhmcm9tKSkge1xuICAgIHJhdGlvWCA9IHJhdGlvWSA9IHtcbiAgICAgIGNlbnRlcjogLjUsXG4gICAgICBlZGdlczogLjUsXG4gICAgICBlbmQ6IDFcbiAgICB9W2Zyb21dIHx8IDA7XG4gIH0gZWxzZSBpZiAoIWlzRGVjaW1hbCAmJiByYXRpb3MpIHtcbiAgICByYXRpb1ggPSBmcm9tWzBdO1xuICAgIHJhdGlvWSA9IGZyb21bMV07XG4gIH1cblxuICByZXR1cm4gZnVuY3Rpb24gKGksIHRhcmdldCwgYSkge1xuICAgIHZhciBsID0gKGEgfHwgdmFycykubGVuZ3RoLFxuICAgICAgICBkaXN0YW5jZXMgPSBjYWNoZVtsXSxcbiAgICAgICAgb3JpZ2luWCxcbiAgICAgICAgb3JpZ2luWSxcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgZCxcbiAgICAgICAgaixcbiAgICAgICAgbWF4LFxuICAgICAgICBtaW4sXG4gICAgICAgIHdyYXBBdDtcblxuICAgIGlmICghZGlzdGFuY2VzKSB7XG4gICAgICB3cmFwQXQgPSB2YXJzLmdyaWQgPT09IFwiYXV0b1wiID8gMCA6ICh2YXJzLmdyaWQgfHwgWzEsIF9iaWdOdW1dKVsxXTtcblxuICAgICAgaWYgKCF3cmFwQXQpIHtcbiAgICAgICAgbWF4ID0gLV9iaWdOdW07XG5cbiAgICAgICAgd2hpbGUgKG1heCA8IChtYXggPSBhW3dyYXBBdCsrXS5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKS5sZWZ0KSAmJiB3cmFwQXQgPCBsKSB7fVxuXG4gICAgICAgIHdyYXBBdCA8IGwgJiYgd3JhcEF0LS07XG4gICAgICB9XG5cbiAgICAgIGRpc3RhbmNlcyA9IGNhY2hlW2xdID0gW107XG4gICAgICBvcmlnaW5YID0gcmF0aW9zID8gTWF0aC5taW4od3JhcEF0LCBsKSAqIHJhdGlvWCAtIC41IDogZnJvbSAlIHdyYXBBdDtcbiAgICAgIG9yaWdpblkgPSB3cmFwQXQgPT09IF9iaWdOdW0gPyAwIDogcmF0aW9zID8gbCAqIHJhdGlvWSAvIHdyYXBBdCAtIC41IDogZnJvbSAvIHdyYXBBdCB8IDA7XG4gICAgICBtYXggPSAwO1xuICAgICAgbWluID0gX2JpZ051bTtcblxuICAgICAgZm9yIChqID0gMDsgaiA8IGw7IGorKykge1xuICAgICAgICB4ID0gaiAlIHdyYXBBdCAtIG9yaWdpblg7XG4gICAgICAgIHkgPSBvcmlnaW5ZIC0gKGogLyB3cmFwQXQgfCAwKTtcbiAgICAgICAgZGlzdGFuY2VzW2pdID0gZCA9ICFheGlzID8gX3NxcnQoeCAqIHggKyB5ICogeSkgOiBNYXRoLmFicyhheGlzID09PSBcInlcIiA/IHkgOiB4KTtcbiAgICAgICAgZCA+IG1heCAmJiAobWF4ID0gZCk7XG4gICAgICAgIGQgPCBtaW4gJiYgKG1pbiA9IGQpO1xuICAgICAgfVxuXG4gICAgICBmcm9tID09PSBcInJhbmRvbVwiICYmIHNodWZmbGUoZGlzdGFuY2VzKTtcbiAgICAgIGRpc3RhbmNlcy5tYXggPSBtYXggLSBtaW47XG4gICAgICBkaXN0YW5jZXMubWluID0gbWluO1xuICAgICAgZGlzdGFuY2VzLnYgPSBsID0gKHBhcnNlRmxvYXQodmFycy5hbW91bnQpIHx8IHBhcnNlRmxvYXQodmFycy5lYWNoKSAqICh3cmFwQXQgPiBsID8gbCAtIDEgOiAhYXhpcyA/IE1hdGgubWF4KHdyYXBBdCwgbCAvIHdyYXBBdCkgOiBheGlzID09PSBcInlcIiA/IGwgLyB3cmFwQXQgOiB3cmFwQXQpIHx8IDApICogKGZyb20gPT09IFwiZWRnZXNcIiA/IC0xIDogMSk7XG4gICAgICBkaXN0YW5jZXMuYiA9IGwgPCAwID8gYmFzZSAtIGwgOiBiYXNlO1xuICAgICAgZGlzdGFuY2VzLnUgPSBnZXRVbml0KHZhcnMuYW1vdW50IHx8IHZhcnMuZWFjaCkgfHwgMDsgLy91bml0XG5cbiAgICAgIGVhc2UgPSBlYXNlICYmIGwgPCAwID8gX2ludmVydEVhc2UoZWFzZSkgOiBlYXNlO1xuICAgIH1cblxuICAgIGwgPSAoZGlzdGFuY2VzW2ldIC0gZGlzdGFuY2VzLm1pbikgLyBkaXN0YW5jZXMubWF4IHx8IDA7XG4gICAgcmV0dXJuIF9yb3VuZFByZWNpc2UoZGlzdGFuY2VzLmIgKyAoZWFzZSA/IGVhc2UobCkgOiBsKSAqIGRpc3RhbmNlcy52KSArIGRpc3RhbmNlcy51OyAvL3JvdW5kIGluIG9yZGVyIHRvIHdvcmsgYXJvdW5kIGZsb2F0aW5nIHBvaW50IGVycm9yc1xuICB9O1xufSxcbiAgICBfcm91bmRNb2RpZmllciA9IGZ1bmN0aW9uIF9yb3VuZE1vZGlmaWVyKHYpIHtcbiAgLy9wYXNzIGluIDAuMSBnZXQgYSBmdW5jdGlvbiB0aGF0J2xsIHJvdW5kIHRvIHRoZSBuZWFyZXN0IHRlbnRoLCBvciA1IHRvIHJvdW5kIHRvIHRoZSBjbG9zZXN0IDUsIG9yIDAuMDAxIHRvIHRoZSBjbG9zZXN0IDEwMDB0aCwgZXRjLlxuICB2YXIgcCA9IE1hdGgucG93KDEwLCAoKHYgKyBcIlwiKS5zcGxpdChcIi5cIilbMV0gfHwgXCJcIikubGVuZ3RoKTsgLy90byBhdm9pZCBmbG9hdGluZyBwb2ludCBtYXRoIGVycm9ycyAobGlrZSAyNCAqIDAuMSA9PSAyLjQwMDAwMDAwMDAwMDAwMDQpLCB3ZSBjaG9wIG9mZiBhdCBhIHNwZWNpZmljIG51bWJlciBvZiBkZWNpbWFsIHBsYWNlcyAobXVjaCBmYXN0ZXIgdGhhbiB0b0ZpeGVkKCkpXG5cbiAgcmV0dXJuIGZ1bmN0aW9uIChyYXcpIHtcbiAgICB2YXIgbiA9IF9yb3VuZFByZWNpc2UoTWF0aC5yb3VuZChwYXJzZUZsb2F0KHJhdykgLyB2KSAqIHYgKiBwKTtcblxuICAgIHJldHVybiAobiAtIG4gJSAxKSAvIHAgKyAoX2lzTnVtYmVyKHJhdykgPyAwIDogZ2V0VW5pdChyYXcpKTsgLy8gbiAtIG4gJSAxIHJlcGxhY2VzIE1hdGguZmxvb3IoKSBpbiBvcmRlciB0byBoYW5kbGUgbmVnYXRpdmUgdmFsdWVzIHByb3Blcmx5LiBGb3IgZXhhbXBsZSwgTWF0aC5mbG9vcigtMTUwLjAwMDAwMDAwMDAwMDAzKSBpcyAxNTEhXG4gIH07XG59LFxuICAgIHNuYXAgPSBmdW5jdGlvbiBzbmFwKHNuYXBUbywgdmFsdWUpIHtcbiAgdmFyIGlzQXJyYXkgPSBfaXNBcnJheShzbmFwVG8pLFxuICAgICAgcmFkaXVzLFxuICAgICAgaXMyRDtcblxuICBpZiAoIWlzQXJyYXkgJiYgX2lzT2JqZWN0KHNuYXBUbykpIHtcbiAgICByYWRpdXMgPSBpc0FycmF5ID0gc25hcFRvLnJhZGl1cyB8fCBfYmlnTnVtO1xuXG4gICAgaWYgKHNuYXBUby52YWx1ZXMpIHtcbiAgICAgIHNuYXBUbyA9IHRvQXJyYXkoc25hcFRvLnZhbHVlcyk7XG5cbiAgICAgIGlmIChpczJEID0gIV9pc051bWJlcihzbmFwVG9bMF0pKSB7XG4gICAgICAgIHJhZGl1cyAqPSByYWRpdXM7IC8vcGVyZm9ybWFuY2Ugb3B0aW1pemF0aW9uIHNvIHdlIGRvbid0IGhhdmUgdG8gTWF0aC5zcXJ0KCkgaW4gdGhlIGxvb3AuXG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHNuYXBUbyA9IF9yb3VuZE1vZGlmaWVyKHNuYXBUby5pbmNyZW1lbnQpO1xuICAgIH1cbiAgfVxuXG4gIHJldHVybiBfY29uZGl0aW9uYWxSZXR1cm4odmFsdWUsICFpc0FycmF5ID8gX3JvdW5kTW9kaWZpZXIoc25hcFRvKSA6IF9pc0Z1bmN0aW9uKHNuYXBUbykgPyBmdW5jdGlvbiAocmF3KSB7XG4gICAgaXMyRCA9IHNuYXBUbyhyYXcpO1xuICAgIHJldHVybiBNYXRoLmFicyhpczJEIC0gcmF3KSA8PSByYWRpdXMgPyBpczJEIDogcmF3O1xuICB9IDogZnVuY3Rpb24gKHJhdykge1xuICAgIHZhciB4ID0gcGFyc2VGbG9hdChpczJEID8gcmF3LnggOiByYXcpLFxuICAgICAgICB5ID0gcGFyc2VGbG9hdChpczJEID8gcmF3LnkgOiAwKSxcbiAgICAgICAgbWluID0gX2JpZ051bSxcbiAgICAgICAgY2xvc2VzdCA9IDAsXG4gICAgICAgIGkgPSBzbmFwVG8ubGVuZ3RoLFxuICAgICAgICBkeCxcbiAgICAgICAgZHk7XG5cbiAgICB3aGlsZSAoaS0tKSB7XG4gICAgICBpZiAoaXMyRCkge1xuICAgICAgICBkeCA9IHNuYXBUb1tpXS54IC0geDtcbiAgICAgICAgZHkgPSBzbmFwVG9baV0ueSAtIHk7XG4gICAgICAgIGR4ID0gZHggKiBkeCArIGR5ICogZHk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBkeCA9IE1hdGguYWJzKHNuYXBUb1tpXSAtIHgpO1xuICAgICAgfVxuXG4gICAgICBpZiAoZHggPCBtaW4pIHtcbiAgICAgICAgbWluID0gZHg7XG4gICAgICAgIGNsb3Nlc3QgPSBpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNsb3Nlc3QgPSAhcmFkaXVzIHx8IG1pbiA8PSByYWRpdXMgPyBzbmFwVG9bY2xvc2VzdF0gOiByYXc7XG4gICAgcmV0dXJuIGlzMkQgfHwgY2xvc2VzdCA9PT0gcmF3IHx8IF9pc051bWJlcihyYXcpID8gY2xvc2VzdCA6IGNsb3Nlc3QgKyBnZXRVbml0KHJhdyk7XG4gIH0pO1xufSxcbiAgICByYW5kb20gPSBmdW5jdGlvbiByYW5kb20obWluLCBtYXgsIHJvdW5kaW5nSW5jcmVtZW50LCByZXR1cm5GdW5jdGlvbikge1xuICByZXR1cm4gX2NvbmRpdGlvbmFsUmV0dXJuKF9pc0FycmF5KG1pbikgPyAhbWF4IDogcm91bmRpbmdJbmNyZW1lbnQgPT09IHRydWUgPyAhIShyb3VuZGluZ0luY3JlbWVudCA9IDApIDogIXJldHVybkZ1bmN0aW9uLCBmdW5jdGlvbiAoKSB7XG4gICAgcmV0dXJuIF9pc0FycmF5KG1pbikgPyBtaW5bfn4oTWF0aC5yYW5kb20oKSAqIG1pbi5sZW5ndGgpXSA6IChyb3VuZGluZ0luY3JlbWVudCA9IHJvdW5kaW5nSW5jcmVtZW50IHx8IDFlLTUpICYmIChyZXR1cm5GdW5jdGlvbiA9IHJvdW5kaW5nSW5jcmVtZW50IDwgMSA/IE1hdGgucG93KDEwLCAocm91bmRpbmdJbmNyZW1lbnQgKyBcIlwiKS5sZW5ndGggLSAyKSA6IDEpICYmIE1hdGguZmxvb3IoTWF0aC5yb3VuZCgobWluIC0gcm91bmRpbmdJbmNyZW1lbnQgLyAyICsgTWF0aC5yYW5kb20oKSAqIChtYXggLSBtaW4gKyByb3VuZGluZ0luY3JlbWVudCAqIC45OSkpIC8gcm91bmRpbmdJbmNyZW1lbnQpICogcm91bmRpbmdJbmNyZW1lbnQgKiByZXR1cm5GdW5jdGlvbikgLyByZXR1cm5GdW5jdGlvbjtcbiAgfSk7XG59LFxuICAgIHBpcGUgPSBmdW5jdGlvbiBwaXBlKCkge1xuICBmb3IgKHZhciBfbGVuID0gYXJndW1lbnRzLmxlbmd0aCwgZnVuY3Rpb25zID0gbmV3IEFycmF5KF9sZW4pLCBfa2V5ID0gMDsgX2tleSA8IF9sZW47IF9rZXkrKykge1xuICAgIGZ1bmN0aW9uc1tfa2V5XSA9IGFyZ3VtZW50c1tfa2V5XTtcbiAgfVxuXG4gIHJldHVybiBmdW5jdGlvbiAodmFsdWUpIHtcbiAgICByZXR1cm4gZnVuY3Rpb25zLnJlZHVjZShmdW5jdGlvbiAodiwgZikge1xuICAgICAgcmV0dXJuIGYodik7XG4gICAgfSwgdmFsdWUpO1xuICB9O1xufSxcbiAgICB1bml0aXplID0gZnVuY3Rpb24gdW5pdGl6ZShmdW5jLCB1bml0KSB7XG4gIHJldHVybiBmdW5jdGlvbiAodmFsdWUpIHtcbiAgICByZXR1cm4gZnVuYyhwYXJzZUZsb2F0KHZhbHVlKSkgKyAodW5pdCB8fCBnZXRVbml0KHZhbHVlKSk7XG4gIH07XG59LFxuICAgIG5vcm1hbGl6ZSA9IGZ1bmN0aW9uIG5vcm1hbGl6ZShtaW4sIG1heCwgdmFsdWUpIHtcbiAgcmV0dXJuIG1hcFJhbmdlKG1pbiwgbWF4LCAwLCAxLCB2YWx1ZSk7XG59LFxuICAgIF93cmFwQXJyYXkgPSBmdW5jdGlvbiBfd3JhcEFycmF5KGEsIHdyYXBwZXIsIHZhbHVlKSB7XG4gIHJldHVybiBfY29uZGl0aW9uYWxSZXR1cm4odmFsdWUsIGZ1bmN0aW9uIChpbmRleCkge1xuICAgIHJldHVybiBhW35+d3JhcHBlcihpbmRleCldO1xuICB9KTtcbn0sXG4gICAgd3JhcCA9IGZ1bmN0aW9uIHdyYXAobWluLCBtYXgsIHZhbHVlKSB7XG4gIC8vIE5PVEU6IHdyYXAoKSBDQU5OT1QgYmUgYW4gYXJyb3cgZnVuY3Rpb24hIEEgdmVyeSBvZGQgY29tcGlsaW5nIGJ1ZyBjYXVzZXMgcHJvYmxlbXMgKHVucmVsYXRlZCB0byBHU0FQKS5cbiAgdmFyIHJhbmdlID0gbWF4IC0gbWluO1xuICByZXR1cm4gX2lzQXJyYXkobWluKSA/IF93cmFwQXJyYXkobWluLCB3cmFwKDAsIG1pbi5sZW5ndGgpLCBtYXgpIDogX2NvbmRpdGlvbmFsUmV0dXJuKHZhbHVlLCBmdW5jdGlvbiAodmFsdWUpIHtcbiAgICByZXR1cm4gKHJhbmdlICsgKHZhbHVlIC0gbWluKSAlIHJhbmdlKSAlIHJhbmdlICsgbWluO1xuICB9KTtcbn0sXG4gICAgd3JhcFlveW8gPSBmdW5jdGlvbiB3cmFwWW95byhtaW4sIG1heCwgdmFsdWUpIHtcbiAgdmFyIHJhbmdlID0gbWF4IC0gbWluLFxuICAgICAgdG90YWwgPSByYW5nZSAqIDI7XG4gIHJldHVybiBfaXNBcnJheShtaW4pID8gX3dyYXBBcnJheShtaW4sIHdyYXBZb3lvKDAsIG1pbi5sZW5ndGggLSAxKSwgbWF4KSA6IF9jb25kaXRpb25hbFJldHVybih2YWx1ZSwgZnVuY3Rpb24gKHZhbHVlKSB7XG4gICAgdmFsdWUgPSAodG90YWwgKyAodmFsdWUgLSBtaW4pICUgdG90YWwpICUgdG90YWwgfHwgMDtcbiAgICByZXR1cm4gbWluICsgKHZhbHVlID4gcmFuZ2UgPyB0b3RhbCAtIHZhbHVlIDogdmFsdWUpO1xuICB9KTtcbn0sXG4gICAgX3JlcGxhY2VSYW5kb20gPSBmdW5jdGlvbiBfcmVwbGFjZVJhbmRvbShzKSB7XG4gIHJldHVybiBzLnJlcGxhY2UoX3JhbmRvbUV4cCwgZnVuY3Rpb24gKG1hdGNoKSB7XG4gICAgLy9yZXBsYWNlcyBhbGwgb2NjdXJyZW5jZXMgb2YgcmFuZG9tKC4uLikgaW4gYSBzdHJpbmcgd2l0aCB0aGUgY2FsY3VsYXRlZCByYW5kb20gdmFsdWUuIGNhbiBiZSBhIHJhbmdlIGxpa2UgcmFuZG9tKC0xMDAsIDEwMCwgNSkgb3IgYW4gYXJyYXkgbGlrZSByYW5kb20oWzAsIDEwMCwgNTAwXSlcbiAgICB2YXIgYXJJbmRleCA9IG1hdGNoLmluZGV4T2YoXCJbXCIpICsgMSxcbiAgICAgICAgdmFsdWVzID0gbWF0Y2guc3Vic3RyaW5nKGFySW5kZXggfHwgNywgYXJJbmRleCA/IG1hdGNoLmluZGV4T2YoXCJdXCIpIDogbWF0Y2gubGVuZ3RoIC0gMSkuc3BsaXQoX2NvbW1hRGVsaW1FeHApO1xuICAgIHJldHVybiByYW5kb20oYXJJbmRleCA/IHZhbHVlcyA6ICt2YWx1ZXNbMF0sIGFySW5kZXggPyAwIDogK3ZhbHVlc1sxXSwgK3ZhbHVlc1syXSB8fCAxZS01KTtcbiAgfSk7XG59LFxuICAgIG1hcFJhbmdlID0gZnVuY3Rpb24gbWFwUmFuZ2UoaW5NaW4sIGluTWF4LCBvdXRNaW4sIG91dE1heCwgdmFsdWUpIHtcbiAgdmFyIGluUmFuZ2UgPSBpbk1heCAtIGluTWluLFxuICAgICAgb3V0UmFuZ2UgPSBvdXRNYXggLSBvdXRNaW47XG4gIHJldHVybiBfY29uZGl0aW9uYWxSZXR1cm4odmFsdWUsIGZ1bmN0aW9uICh2YWx1ZSkge1xuICAgIHJldHVybiBvdXRNaW4gKyAoKHZhbHVlIC0gaW5NaW4pIC8gaW5SYW5nZSAqIG91dFJhbmdlIHx8IDApO1xuICB9KTtcbn0sXG4gICAgaW50ZXJwb2xhdGUgPSBmdW5jdGlvbiBpbnRlcnBvbGF0ZShzdGFydCwgZW5kLCBwcm9ncmVzcywgbXV0YXRlKSB7XG4gIHZhciBmdW5jID0gaXNOYU4oc3RhcnQgKyBlbmQpID8gMCA6IGZ1bmN0aW9uIChwKSB7XG4gICAgcmV0dXJuICgxIC0gcCkgKiBzdGFydCArIHAgKiBlbmQ7XG4gIH07XG5cbiAgaWYgKCFmdW5jKSB7XG4gICAgdmFyIGlzU3RyaW5nID0gX2lzU3RyaW5nKHN0YXJ0KSxcbiAgICAgICAgbWFzdGVyID0ge30sXG4gICAgICAgIHAsXG4gICAgICAgIGksXG4gICAgICAgIGludGVycG9sYXRvcnMsXG4gICAgICAgIGwsXG4gICAgICAgIGlsO1xuXG4gICAgcHJvZ3Jlc3MgPT09IHRydWUgJiYgKG11dGF0ZSA9IDEpICYmIChwcm9ncmVzcyA9IG51bGwpO1xuXG4gICAgaWYgKGlzU3RyaW5nKSB7XG4gICAgICBzdGFydCA9IHtcbiAgICAgICAgcDogc3RhcnRcbiAgICAgIH07XG4gICAgICBlbmQgPSB7XG4gICAgICAgIHA6IGVuZFxuICAgICAgfTtcbiAgICB9IGVsc2UgaWYgKF9pc0FycmF5KHN0YXJ0KSAmJiAhX2lzQXJyYXkoZW5kKSkge1xuICAgICAgaW50ZXJwb2xhdG9ycyA9IFtdO1xuICAgICAgbCA9IHN0YXJ0Lmxlbmd0aDtcbiAgICAgIGlsID0gbCAtIDI7XG5cbiAgICAgIGZvciAoaSA9IDE7IGkgPCBsOyBpKyspIHtcbiAgICAgICAgaW50ZXJwb2xhdG9ycy5wdXNoKGludGVycG9sYXRlKHN0YXJ0W2kgLSAxXSwgc3RhcnRbaV0pKTsgLy9idWlsZCB0aGUgaW50ZXJwb2xhdG9ycyB1cCBmcm9udCBhcyBhIHBlcmZvcm1hbmNlIG9wdGltaXphdGlvbiBzbyB0aGF0IHdoZW4gdGhlIGZ1bmN0aW9uIGlzIGNhbGxlZCBtYW55IHRpbWVzLCBpdCBjYW4ganVzdCByZXVzZSB0aGVtLlxuICAgICAgfVxuXG4gICAgICBsLS07XG5cbiAgICAgIGZ1bmMgPSBmdW5jdGlvbiBmdW5jKHApIHtcbiAgICAgICAgcCAqPSBsO1xuICAgICAgICB2YXIgaSA9IE1hdGgubWluKGlsLCB+fnApO1xuICAgICAgICByZXR1cm4gaW50ZXJwb2xhdG9yc1tpXShwIC0gaSk7XG4gICAgICB9O1xuXG4gICAgICBwcm9ncmVzcyA9IGVuZDtcbiAgICB9IGVsc2UgaWYgKCFtdXRhdGUpIHtcbiAgICAgIHN0YXJ0ID0gX21lcmdlKF9pc0FycmF5KHN0YXJ0KSA/IFtdIDoge30sIHN0YXJ0KTtcbiAgICB9XG5cbiAgICBpZiAoIWludGVycG9sYXRvcnMpIHtcbiAgICAgIGZvciAocCBpbiBlbmQpIHtcbiAgICAgICAgX2FkZFByb3BUd2Vlbi5jYWxsKG1hc3Rlciwgc3RhcnQsIHAsIFwiZ2V0XCIsIGVuZFtwXSk7XG4gICAgICB9XG5cbiAgICAgIGZ1bmMgPSBmdW5jdGlvbiBmdW5jKHApIHtcbiAgICAgICAgcmV0dXJuIF9yZW5kZXJQcm9wVHdlZW5zKHAsIG1hc3RlcikgfHwgKGlzU3RyaW5nID8gc3RhcnQucCA6IHN0YXJ0KTtcbiAgICAgIH07XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIF9jb25kaXRpb25hbFJldHVybihwcm9ncmVzcywgZnVuYyk7XG59LFxuICAgIF9nZXRMYWJlbEluRGlyZWN0aW9uID0gZnVuY3Rpb24gX2dldExhYmVsSW5EaXJlY3Rpb24odGltZWxpbmUsIGZyb21UaW1lLCBiYWNrd2FyZCkge1xuICAvL3VzZWQgZm9yIG5leHRMYWJlbCgpIGFuZCBwcmV2aW91c0xhYmVsKClcbiAgdmFyIGxhYmVscyA9IHRpbWVsaW5lLmxhYmVscyxcbiAgICAgIG1pbiA9IF9iaWdOdW0sXG4gICAgICBwLFxuICAgICAgZGlzdGFuY2UsXG4gICAgICBsYWJlbDtcblxuICBmb3IgKHAgaW4gbGFiZWxzKSB7XG4gICAgZGlzdGFuY2UgPSBsYWJlbHNbcF0gLSBmcm9tVGltZTtcblxuICAgIGlmIChkaXN0YW5jZSA8IDAgPT09ICEhYmFja3dhcmQgJiYgZGlzdGFuY2UgJiYgbWluID4gKGRpc3RhbmNlID0gTWF0aC5hYnMoZGlzdGFuY2UpKSkge1xuICAgICAgbGFiZWwgPSBwO1xuICAgICAgbWluID0gZGlzdGFuY2U7XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIGxhYmVsO1xufSxcbiAgICBfY2FsbGJhY2sgPSBmdW5jdGlvbiBfY2FsbGJhY2soYW5pbWF0aW9uLCB0eXBlLCBleGVjdXRlTGF6eUZpcnN0KSB7XG4gIHZhciB2ID0gYW5pbWF0aW9uLnZhcnMsXG4gICAgICBjYWxsYmFjayA9IHZbdHlwZV0sXG4gICAgICBwcmV2Q29udGV4dCA9IF9jb250ZXh0LFxuICAgICAgY29udGV4dCA9IGFuaW1hdGlvbi5fY3R4LFxuICAgICAgcGFyYW1zLFxuICAgICAgc2NvcGUsXG4gICAgICByZXN1bHQ7XG5cbiAgaWYgKCFjYWxsYmFjaykge1xuICAgIHJldHVybjtcbiAgfVxuXG4gIHBhcmFtcyA9IHZbdHlwZSArIFwiUGFyYW1zXCJdO1xuICBzY29wZSA9IHYuY2FsbGJhY2tTY29wZSB8fCBhbmltYXRpb247XG4gIGV4ZWN1dGVMYXp5Rmlyc3QgJiYgX2xhenlUd2VlbnMubGVuZ3RoICYmIF9sYXp5UmVuZGVyKCk7IC8vaW4gY2FzZSByZW5kZXJpbmcgY2F1c2VkIGFueSB0d2VlbnMgdG8gbGF6eS1pbml0LCB3ZSBzaG91bGQgcmVuZGVyIHRoZW0gYmVjYXVzZSB0eXBpY2FsbHkgd2hlbiBhIHRpbWVsaW5lIGZpbmlzaGVzLCB1c2VycyBleHBlY3QgdGhpbmdzIHRvIGhhdmUgcmVuZGVyZWQgZnVsbHkuIEltYWdpbmUgYW4gb25VcGRhdGUgb24gYSB0aW1lbGluZSB0aGF0IHJlcG9ydHMvY2hlY2tzIHR3ZWVuZWQgdmFsdWVzLlxuXG4gIGNvbnRleHQgJiYgKF9jb250ZXh0ID0gY29udGV4dCk7XG4gIHJlc3VsdCA9IHBhcmFtcyA/IGNhbGxiYWNrLmFwcGx5KHNjb3BlLCBwYXJhbXMpIDogY2FsbGJhY2suY2FsbChzY29wZSk7XG4gIF9jb250ZXh0ID0gcHJldkNvbnRleHQ7XG4gIHJldHVybiByZXN1bHQ7XG59LFxuICAgIF9pbnRlcnJ1cHQgPSBmdW5jdGlvbiBfaW50ZXJydXB0KGFuaW1hdGlvbikge1xuICBfcmVtb3ZlRnJvbVBhcmVudChhbmltYXRpb24pO1xuXG4gIGFuaW1hdGlvbi5zY3JvbGxUcmlnZ2VyICYmIGFuaW1hdGlvbi5zY3JvbGxUcmlnZ2VyLmtpbGwoISFfcmV2ZXJ0aW5nKTtcbiAgYW5pbWF0aW9uLnByb2dyZXNzKCkgPCAxICYmIF9jYWxsYmFjayhhbmltYXRpb24sIFwib25JbnRlcnJ1cHRcIik7XG4gIHJldHVybiBhbmltYXRpb247XG59LFxuICAgIF9xdWlja1R3ZWVuLFxuICAgIF9yZWdpc3RlclBsdWdpblF1ZXVlID0gW10sXG4gICAgX2NyZWF0ZVBsdWdpbiA9IGZ1bmN0aW9uIF9jcmVhdGVQbHVnaW4oY29uZmlnKSB7XG4gIGlmICghY29uZmlnKSByZXR1cm47XG4gIGNvbmZpZyA9ICFjb25maWcubmFtZSAmJiBjb25maWdbXCJkZWZhdWx0XCJdIHx8IGNvbmZpZzsgLy8gVU1EIHBhY2thZ2luZyB3cmFwcyB0aGluZ3Mgb2RkbHksIHNvIGZvciBleGFtcGxlIE1vdGlvblBhdGhIZWxwZXIgYmVjb21lcyB7TW90aW9uUGF0aEhlbHBlcjpNb3Rpb25QYXRoSGVscGVyLCBkZWZhdWx0Ok1vdGlvblBhdGhIZWxwZXJ9LlxuXG4gIGlmIChfd2luZG93RXhpc3RzKCkgfHwgY29uZmlnLmhlYWRsZXNzKSB7XG4gICAgLy8gZWRnZSBjYXNlOiBzb21lIGJ1aWxkIHRvb2xzIG1heSBwYXNzIGluIGEgbnVsbC91bmRlZmluZWQgdmFsdWVcbiAgICB2YXIgbmFtZSA9IGNvbmZpZy5uYW1lLFxuICAgICAgICBpc0Z1bmMgPSBfaXNGdW5jdGlvbihjb25maWcpLFxuICAgICAgICBQbHVnaW4gPSBuYW1lICYmICFpc0Z1bmMgJiYgY29uZmlnLmluaXQgPyBmdW5jdGlvbiAoKSB7XG4gICAgICB0aGlzLl9wcm9wcyA9IFtdO1xuICAgIH0gOiBjb25maWcsXG4gICAgICAgIC8vaW4gY2FzZSBzb21lb25lIHBhc3NlcyBpbiBhbiBvYmplY3QgdGhhdCdzIG5vdCBhIHBsdWdpbiwgbGlrZSBDdXN0b21FYXNlXG4gICAgaW5zdGFuY2VEZWZhdWx0cyA9IHtcbiAgICAgIGluaXQ6IF9lbXB0eUZ1bmMsXG4gICAgICByZW5kZXI6IF9yZW5kZXJQcm9wVHdlZW5zLFxuICAgICAgYWRkOiBfYWRkUHJvcFR3ZWVuLFxuICAgICAga2lsbDogX2tpbGxQcm9wVHdlZW5zT2YsXG4gICAgICBtb2RpZmllcjogX2FkZFBsdWdpbk1vZGlmaWVyLFxuICAgICAgcmF3VmFyczogMFxuICAgIH0sXG4gICAgICAgIHN0YXRpY3MgPSB7XG4gICAgICB0YXJnZXRUZXN0OiAwLFxuICAgICAgZ2V0OiAwLFxuICAgICAgZ2V0U2V0dGVyOiBfZ2V0U2V0dGVyLFxuICAgICAgYWxpYXNlczoge30sXG4gICAgICByZWdpc3RlcjogMFxuICAgIH07XG5cbiAgICBfd2FrZSgpO1xuXG4gICAgaWYgKGNvbmZpZyAhPT0gUGx1Z2luKSB7XG4gICAgICBpZiAoX3BsdWdpbnNbbmFtZV0pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBfc2V0RGVmYXVsdHMoUGx1Z2luLCBfc2V0RGVmYXVsdHMoX2NvcHlFeGNsdWRpbmcoY29uZmlnLCBpbnN0YW5jZURlZmF1bHRzKSwgc3RhdGljcykpOyAvL3N0YXRpYyBtZXRob2RzXG5cblxuICAgICAgX21lcmdlKFBsdWdpbi5wcm90b3R5cGUsIF9tZXJnZShpbnN0YW5jZURlZmF1bHRzLCBfY29weUV4Y2x1ZGluZyhjb25maWcsIHN0YXRpY3MpKSk7IC8vaW5zdGFuY2UgbWV0aG9kc1xuXG5cbiAgICAgIF9wbHVnaW5zW1BsdWdpbi5wcm9wID0gbmFtZV0gPSBQbHVnaW47XG5cbiAgICAgIGlmIChjb25maWcudGFyZ2V0VGVzdCkge1xuICAgICAgICBfaGFybmVzc1BsdWdpbnMucHVzaChQbHVnaW4pO1xuXG4gICAgICAgIF9yZXNlcnZlZFByb3BzW25hbWVdID0gMTtcbiAgICAgIH1cblxuICAgICAgbmFtZSA9IChuYW1lID09PSBcImNzc1wiID8gXCJDU1NcIiA6IG5hbWUuY2hhckF0KDApLnRvVXBwZXJDYXNlKCkgKyBuYW1lLnN1YnN0cigxKSkgKyBcIlBsdWdpblwiOyAvL2ZvciB0aGUgZ2xvYmFsIG5hbWUuIFwibW90aW9uUGF0aFwiIHNob3VsZCBiZWNvbWUgTW90aW9uUGF0aFBsdWdpblxuICAgIH1cblxuICAgIF9hZGRHbG9iYWwobmFtZSwgUGx1Z2luKTtcblxuICAgIGNvbmZpZy5yZWdpc3RlciAmJiBjb25maWcucmVnaXN0ZXIoZ3NhcCwgUGx1Z2luLCBQcm9wVHdlZW4pO1xuICB9IGVsc2Uge1xuICAgIF9yZWdpc3RlclBsdWdpblF1ZXVlLnB1c2goY29uZmlnKTtcbiAgfVxufSxcblxuLypcbiAqIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gKiBDT0xPUlNcbiAqIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gKi9cbl8yNTUgPSAyNTUsXG4gICAgX2NvbG9yTG9va3VwID0ge1xuICBhcXVhOiBbMCwgXzI1NSwgXzI1NV0sXG4gIGxpbWU6IFswLCBfMjU1LCAwXSxcbiAgc2lsdmVyOiBbMTkyLCAxOTIsIDE5Ml0sXG4gIGJsYWNrOiBbMCwgMCwgMF0sXG4gIG1hcm9vbjogWzEyOCwgMCwgMF0sXG4gIHRlYWw6IFswLCAxMjgsIDEyOF0sXG4gIGJsdWU6IFswLCAwLCBfMjU1XSxcbiAgbmF2eTogWzAsIDAsIDEyOF0sXG4gIHdoaXRlOiBbXzI1NSwgXzI1NSwgXzI1NV0sXG4gIG9saXZlOiBbMTI4LCAxMjgsIDBdLFxuICB5ZWxsb3c6IFtfMjU1LCBfMjU1LCAwXSxcbiAgb3JhbmdlOiBbXzI1NSwgMTY1LCAwXSxcbiAgZ3JheTogWzEyOCwgMTI4LCAxMjhdLFxuICBwdXJwbGU6IFsxMjgsIDAsIDEyOF0sXG4gIGdyZWVuOiBbMCwgMTI4LCAwXSxcbiAgcmVkOiBbXzI1NSwgMCwgMF0sXG4gIHBpbms6IFtfMjU1LCAxOTIsIDIwM10sXG4gIGN5YW46IFswLCBfMjU1LCBfMjU1XSxcbiAgdHJhbnNwYXJlbnQ6IFtfMjU1LCBfMjU1LCBfMjU1LCAwXVxufSxcbiAgICAvLyBwb3NzaWJsZSBmdXR1cmUgaWRlYSB0byByZXBsYWNlIHRoZSBoYXJkLWNvZGVkIGNvbG9yIG5hbWUgdmFsdWVzIC0gcHV0IHRoaXMgaW4gdGhlIHRpY2tlci53YWtlKCkgd2hlcmUgd2Ugc2V0IHRoZSBfZG9jOlxuLy8gbGV0IGN0eCA9IF9kb2MuY3JlYXRlRWxlbWVudChcImNhbnZhc1wiKS5nZXRDb250ZXh0KFwiMmRcIik7XG4vLyBfZm9yRWFjaE5hbWUoXCJhcXVhLGxpbWUsc2lsdmVyLGJsYWNrLG1hcm9vbix0ZWFsLGJsdWUsbmF2eSx3aGl0ZSxvbGl2ZSx5ZWxsb3csb3JhbmdlLGdyYXkscHVycGxlLGdyZWVuLHJlZCxwaW5rLGN5YW5cIiwgY29sb3IgPT4ge2N0eC5maWxsU3R5bGUgPSBjb2xvcjsgX2NvbG9yTG9va3VwW2NvbG9yXSA9IHNwbGl0Q29sb3IoY3R4LmZpbGxTdHlsZSl9KTtcbl9odWUgPSBmdW5jdGlvbiBfaHVlKGgsIG0xLCBtMikge1xuICBoICs9IGggPCAwID8gMSA6IGggPiAxID8gLTEgOiAwO1xuICByZXR1cm4gKGggKiA2IDwgMSA/IG0xICsgKG0yIC0gbTEpICogaCAqIDYgOiBoIDwgLjUgPyBtMiA6IGggKiAzIDwgMiA/IG0xICsgKG0yIC0gbTEpICogKDIgLyAzIC0gaCkgKiA2IDogbTEpICogXzI1NSArIC41IHwgMDtcbn0sXG4gICAgc3BsaXRDb2xvciA9IGZ1bmN0aW9uIHNwbGl0Q29sb3IodiwgdG9IU0wsIGZvcmNlQWxwaGEpIHtcbiAgdmFyIGEgPSAhdiA/IF9jb2xvckxvb2t1cC5ibGFjayA6IF9pc051bWJlcih2KSA/IFt2ID4+IDE2LCB2ID4+IDggJiBfMjU1LCB2ICYgXzI1NV0gOiAwLFxuICAgICAgcixcbiAgICAgIGcsXG4gICAgICBiLFxuICAgICAgaCxcbiAgICAgIHMsXG4gICAgICBsLFxuICAgICAgbWF4LFxuICAgICAgbWluLFxuICAgICAgZCxcbiAgICAgIHdhc0hTTDtcblxuICBpZiAoIWEpIHtcbiAgICBpZiAodi5zdWJzdHIoLTEpID09PSBcIixcIikge1xuICAgICAgLy9zb21ldGltZXMgYSB0cmFpbGluZyBjb21tYSBpcyBpbmNsdWRlZCBhbmQgd2Ugc2hvdWxkIGNob3AgaXQgb2ZmICh0eXBpY2FsbHkgZnJvbSBhIGNvbW1hLWRlbGltaXRlZCBsaXN0IG9mIHZhbHVlcyBsaWtlIGEgdGV4dFNoYWRvdzpcIjJweCAycHggMnB4IGJsdWUsIDVweCA1cHggNXB4IHJnYigyNTUsMCwwKVwiIC0gaW4gdGhpcyBleGFtcGxlIFwiYmx1ZSxcIiBoYXMgYSB0cmFpbGluZyBjb21tYS4gV2UgY291bGQgc3RyaXAgaXQgb3V0IGluc2lkZSBwYXJzZUNvbXBsZXgoKSBidXQgd2UnZCBuZWVkIHRvIGRvIGl0IHRvIHRoZSBiZWdpbm5pbmcgYW5kIGVuZGluZyB2YWx1ZXMgcGx1cyBpdCB3b3VsZG4ndCBwcm92aWRlIHByb3RlY3Rpb24gZnJvbSBvdGhlciBwb3RlbnRpYWwgc2NlbmFyaW9zIGxpa2UgaWYgdGhlIHVzZXIgcGFzc2VzIGluIGEgc2ltaWxhciB2YWx1ZS5cbiAgICAgIHYgPSB2LnN1YnN0cigwLCB2Lmxlbmd0aCAtIDEpO1xuICAgIH1cblxuICAgIGlmIChfY29sb3JMb29rdXBbdl0pIHtcbiAgICAgIGEgPSBfY29sb3JMb29rdXBbdl07XG4gICAgfSBlbHNlIGlmICh2LmNoYXJBdCgwKSA9PT0gXCIjXCIpIHtcbiAgICAgIGlmICh2Lmxlbmd0aCA8IDYpIHtcbiAgICAgICAgLy9mb3Igc2hvcnRoYW5kIGxpa2UgIzlGMCBvciAjOUYwRiAoY291bGQgaGF2ZSBhbHBoYSlcbiAgICAgICAgciA9IHYuY2hhckF0KDEpO1xuICAgICAgICBnID0gdi5jaGFyQXQoMik7XG4gICAgICAgIGIgPSB2LmNoYXJBdCgzKTtcbiAgICAgICAgdiA9IFwiI1wiICsgciArIHIgKyBnICsgZyArIGIgKyBiICsgKHYubGVuZ3RoID09PSA1ID8gdi5jaGFyQXQoNCkgKyB2LmNoYXJBdCg0KSA6IFwiXCIpO1xuICAgICAgfVxuXG4gICAgICBpZiAodi5sZW5ndGggPT09IDkpIHtcbiAgICAgICAgLy8gaGV4IHdpdGggYWxwaGEsIGxpa2UgI2ZkNWU1M2ZmXG4gICAgICAgIGEgPSBwYXJzZUludCh2LnN1YnN0cigxLCA2KSwgMTYpO1xuICAgICAgICByZXR1cm4gW2EgPj4gMTYsIGEgPj4gOCAmIF8yNTUsIGEgJiBfMjU1LCBwYXJzZUludCh2LnN1YnN0cig3KSwgMTYpIC8gMjU1XTtcbiAgICAgIH1cblxuICAgICAgdiA9IHBhcnNlSW50KHYuc3Vic3RyKDEpLCAxNik7XG4gICAgICBhID0gW3YgPj4gMTYsIHYgPj4gOCAmIF8yNTUsIHYgJiBfMjU1XTtcbiAgICB9IGVsc2UgaWYgKHYuc3Vic3RyKDAsIDMpID09PSBcImhzbFwiKSB7XG4gICAgICBhID0gd2FzSFNMID0gdi5tYXRjaChfc3RyaWN0TnVtRXhwKTtcblxuICAgICAgaWYgKCF0b0hTTCkge1xuICAgICAgICBoID0gK2FbMF0gJSAzNjAgLyAzNjA7XG4gICAgICAgIHMgPSArYVsxXSAvIDEwMDtcbiAgICAgICAgbCA9ICthWzJdIC8gMTAwO1xuICAgICAgICBnID0gbCA8PSAuNSA/IGwgKiAocyArIDEpIDogbCArIHMgLSBsICogcztcbiAgICAgICAgciA9IGwgKiAyIC0gZztcbiAgICAgICAgYS5sZW5ndGggPiAzICYmIChhWzNdICo9IDEpOyAvL2Nhc3QgYXMgbnVtYmVyXG5cbiAgICAgICAgYVswXSA9IF9odWUoaCArIDEgLyAzLCByLCBnKTtcbiAgICAgICAgYVsxXSA9IF9odWUoaCwgciwgZyk7XG4gICAgICAgIGFbMl0gPSBfaHVlKGggLSAxIC8gMywgciwgZyk7XG4gICAgICB9IGVsc2UgaWYgKH52LmluZGV4T2YoXCI9XCIpKSB7XG4gICAgICAgIC8vaWYgcmVsYXRpdmUgdmFsdWVzIGFyZSBmb3VuZCwganVzdCByZXR1cm4gdGhlIHJhdyBzdHJpbmdzIHdpdGggdGhlIHJlbGF0aXZlIHByZWZpeGVzIGluIHBsYWNlLlxuICAgICAgICBhID0gdi5tYXRjaChfbnVtRXhwKTtcbiAgICAgICAgZm9yY2VBbHBoYSAmJiBhLmxlbmd0aCA8IDQgJiYgKGFbM10gPSAxKTtcbiAgICAgICAgcmV0dXJuIGE7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGEgPSB2Lm1hdGNoKF9zdHJpY3ROdW1FeHApIHx8IF9jb2xvckxvb2t1cC50cmFuc3BhcmVudDtcbiAgICB9XG5cbiAgICBhID0gYS5tYXAoTnVtYmVyKTtcbiAgfVxuXG4gIGlmICh0b0hTTCAmJiAhd2FzSFNMKSB7XG4gICAgciA9IGFbMF0gLyBfMjU1O1xuICAgIGcgPSBhWzFdIC8gXzI1NTtcbiAgICBiID0gYVsyXSAvIF8yNTU7XG4gICAgbWF4ID0gTWF0aC5tYXgociwgZywgYik7XG4gICAgbWluID0gTWF0aC5taW4ociwgZywgYik7XG4gICAgbCA9IChtYXggKyBtaW4pIC8gMjtcblxuICAgIGlmIChtYXggPT09IG1pbikge1xuICAgICAgaCA9IHMgPSAwO1xuICAgIH0gZWxzZSB7XG4gICAgICBkID0gbWF4IC0gbWluO1xuICAgICAgcyA9IGwgPiAwLjUgPyBkIC8gKDIgLSBtYXggLSBtaW4pIDogZCAvIChtYXggKyBtaW4pO1xuICAgICAgaCA9IG1heCA9PT0gciA/IChnIC0gYikgLyBkICsgKGcgPCBiID8gNiA6IDApIDogbWF4ID09PSBnID8gKGIgLSByKSAvIGQgKyAyIDogKHIgLSBnKSAvIGQgKyA0O1xuICAgICAgaCAqPSA2MDtcbiAgICB9XG5cbiAgICBhWzBdID0gfn4oaCArIC41KTtcbiAgICBhWzFdID0gfn4ocyAqIDEwMCArIC41KTtcbiAgICBhWzJdID0gfn4obCAqIDEwMCArIC41KTtcbiAgfVxuXG4gIGZvcmNlQWxwaGEgJiYgYS5sZW5ndGggPCA0ICYmIChhWzNdID0gMSk7XG4gIHJldHVybiBhO1xufSxcbiAgICBfY29sb3JPcmRlckRhdGEgPSBmdW5jdGlvbiBfY29sb3JPcmRlckRhdGEodikge1xuICAvLyBzdHJpcHMgb3V0IHRoZSBjb2xvcnMgZnJvbSB0aGUgc3RyaW5nLCBmaW5kcyBhbGwgdGhlIG51bWVyaWMgc2xvdHMgKHdpdGggdW5pdHMpIGFuZCByZXR1cm5zIGFuIGFycmF5IG9mIHRob3NlLiBUaGUgQXJyYXkgYWxzbyBoYXMgYSBcImNcIiBwcm9wZXJ0eSB3aGljaCBpcyBhbiBBcnJheSBvZiB0aGUgaW5kZXggdmFsdWVzIHdoZXJlIHRoZSBjb2xvcnMgYmVsb25nLiBUaGlzIGlzIHRvIGhlbHAgd29yayBhcm91bmQgaXNzdWVzIHdoZXJlIHRoZXJlJ3MgYSBtaXMtbWF0Y2hlZCBvcmRlciBvZiBjb2xvci9udW1lcmljIGRhdGEgbGlrZSBkcm9wLXNoYWRvdygjZjAwIDBweCAxcHggMnB4KSBhbmQgZHJvcC1zaGFkb3coMHggMXB4IDJweCAjZjAwKS4gVGhpcyBpcyBiYXNpY2FsbHkgYSBoZWxwZXIgZnVuY3Rpb24gdXNlZCBpbiBfZm9ybWF0Q29sb3JzKClcbiAgdmFyIHZhbHVlcyA9IFtdLFxuICAgICAgYyA9IFtdLFxuICAgICAgaSA9IC0xO1xuICB2LnNwbGl0KF9jb2xvckV4cCkuZm9yRWFjaChmdW5jdGlvbiAodikge1xuICAgIHZhciBhID0gdi5tYXRjaChfbnVtV2l0aFVuaXRFeHApIHx8IFtdO1xuICAgIHZhbHVlcy5wdXNoLmFwcGx5KHZhbHVlcywgYSk7XG4gICAgYy5wdXNoKGkgKz0gYS5sZW5ndGggKyAxKTtcbiAgfSk7XG4gIHZhbHVlcy5jID0gYztcbiAgcmV0dXJuIHZhbHVlcztcbn0sXG4gICAgX2Zvcm1hdENvbG9ycyA9IGZ1bmN0aW9uIF9mb3JtYXRDb2xvcnMocywgdG9IU0wsIG9yZGVyTWF0Y2hEYXRhKSB7XG4gIHZhciByZXN1bHQgPSBcIlwiLFxuICAgICAgY29sb3JzID0gKHMgKyByZXN1bHQpLm1hdGNoKF9jb2xvckV4cCksXG4gICAgICB0eXBlID0gdG9IU0wgPyBcImhzbGEoXCIgOiBcInJnYmEoXCIsXG4gICAgICBpID0gMCxcbiAgICAgIGMsXG4gICAgICBzaGVsbCxcbiAgICAgIGQsXG4gICAgICBsO1xuXG4gIGlmICghY29sb3JzKSB7XG4gICAgcmV0dXJuIHM7XG4gIH1cblxuICBjb2xvcnMgPSBjb2xvcnMubWFwKGZ1bmN0aW9uIChjb2xvcikge1xuICAgIHJldHVybiAoY29sb3IgPSBzcGxpdENvbG9yKGNvbG9yLCB0b0hTTCwgMSkpICYmIHR5cGUgKyAodG9IU0wgPyBjb2xvclswXSArIFwiLFwiICsgY29sb3JbMV0gKyBcIiUsXCIgKyBjb2xvclsyXSArIFwiJSxcIiArIGNvbG9yWzNdIDogY29sb3Iuam9pbihcIixcIikpICsgXCIpXCI7XG4gIH0pO1xuXG4gIGlmIChvcmRlck1hdGNoRGF0YSkge1xuICAgIGQgPSBfY29sb3JPcmRlckRhdGEocyk7XG4gICAgYyA9IG9yZGVyTWF0Y2hEYXRhLmM7XG5cbiAgICBpZiAoYy5qb2luKHJlc3VsdCkgIT09IGQuYy5qb2luKHJlc3VsdCkpIHtcbiAgICAgIHNoZWxsID0gcy5yZXBsYWNlKF9jb2xvckV4cCwgXCIxXCIpLnNwbGl0KF9udW1XaXRoVW5pdEV4cCk7XG4gICAgICBsID0gc2hlbGwubGVuZ3RoIC0gMTtcblxuICAgICAgZm9yICg7IGkgPCBsOyBpKyspIHtcbiAgICAgICAgcmVzdWx0ICs9IHNoZWxsW2ldICsgKH5jLmluZGV4T2YoaSkgPyBjb2xvcnMuc2hpZnQoKSB8fCB0eXBlICsgXCIwLDAsMCwwKVwiIDogKGQubGVuZ3RoID8gZCA6IGNvbG9ycy5sZW5ndGggPyBjb2xvcnMgOiBvcmRlck1hdGNoRGF0YSkuc2hpZnQoKSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgaWYgKCFzaGVsbCkge1xuICAgIHNoZWxsID0gcy5zcGxpdChfY29sb3JFeHApO1xuICAgIGwgPSBzaGVsbC5sZW5ndGggLSAxO1xuXG4gICAgZm9yICg7IGkgPCBsOyBpKyspIHtcbiAgICAgIHJlc3VsdCArPSBzaGVsbFtpXSArIGNvbG9yc1tpXTtcbiAgICB9XG4gIH1cblxuICByZXR1cm4gcmVzdWx0ICsgc2hlbGxbbF07XG59LFxuICAgIF9jb2xvckV4cCA9IGZ1bmN0aW9uICgpIHtcbiAgdmFyIHMgPSBcIig/OlxcXFxiKD86KD86cmdifHJnYmF8aHNsfGhzbGEpXFxcXCguKz9cXFxcKSl8XFxcXEIjKD86WzAtOWEtZl17Myw0fSl7MSwyfVxcXFxiXCIsXG4gICAgICAvL3dlJ2xsIGR5bmFtaWNhbGx5IGJ1aWxkIHRoaXMgUmVndWxhciBFeHByZXNzaW9uIHRvIGNvbnNlcnZlIGZpbGUgc2l6ZS4gQWZ0ZXIgYnVpbGRpbmcgaXQsIGl0IHdpbGwgYmUgYWJsZSB0byBmaW5kIHJnYigpLCByZ2JhKCksICMgKGhleGFkZWNpbWFsKSwgYW5kIG5hbWVkIGNvbG9yIHZhbHVlcyBsaWtlIHJlZCwgYmx1ZSwgcHVycGxlLCBldGMuLFxuICBwO1xuXG4gIGZvciAocCBpbiBfY29sb3JMb29rdXApIHtcbiAgICBzICs9IFwifFwiICsgcCArIFwiXFxcXGJcIjtcbiAgfVxuXG4gIHJldHVybiBuZXcgUmVnRXhwKHMgKyBcIilcIiwgXCJnaVwiKTtcbn0oKSxcbiAgICBfaHNsRXhwID0gL2hzbFthXT9cXCgvLFxuICAgIF9jb2xvclN0cmluZ0ZpbHRlciA9IGZ1bmN0aW9uIF9jb2xvclN0cmluZ0ZpbHRlcihhKSB7XG4gIHZhciBjb21iaW5lZCA9IGEuam9pbihcIiBcIiksXG4gICAgICB0b0hTTDtcbiAgX2NvbG9yRXhwLmxhc3RJbmRleCA9IDA7XG5cbiAgaWYgKF9jb2xvckV4cC50ZXN0KGNvbWJpbmVkKSkge1xuICAgIHRvSFNMID0gX2hzbEV4cC50ZXN0KGNvbWJpbmVkKTtcbiAgICBhWzFdID0gX2Zvcm1hdENvbG9ycyhhWzFdLCB0b0hTTCk7XG4gICAgYVswXSA9IF9mb3JtYXRDb2xvcnMoYVswXSwgdG9IU0wsIF9jb2xvck9yZGVyRGF0YShhWzFdKSk7IC8vIG1ha2Ugc3VyZSB0aGUgb3JkZXIgb2YgbnVtYmVycy9jb2xvcnMgbWF0Y2ggd2l0aCB0aGUgRU5EIHZhbHVlLlxuXG4gICAgcmV0dXJuIHRydWU7XG4gIH1cbn0sXG5cbi8qXG4gKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICogVElDS0VSXG4gKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICovXG5fdGlja2VyQWN0aXZlLFxuICAgIF90aWNrZXIgPSBmdW5jdGlvbiAoKSB7XG4gIHZhciBfZ2V0VGltZSA9IERhdGUubm93LFxuICAgICAgX2xhZ1RocmVzaG9sZCA9IDUwMCxcbiAgICAgIF9hZGp1c3RlZExhZyA9IDMzLFxuICAgICAgX3N0YXJ0VGltZSA9IF9nZXRUaW1lKCksXG4gICAgICBfbGFzdFVwZGF0ZSA9IF9zdGFydFRpbWUsXG4gICAgICBfZ2FwID0gMTAwMCAvIDI0MCxcbiAgICAgIF9uZXh0VGltZSA9IF9nYXAsXG4gICAgICBfbGlzdGVuZXJzID0gW10sXG4gICAgICBfaWQsXG4gICAgICBfcmVxLFxuICAgICAgX3JhZixcbiAgICAgIF9zZWxmLFxuICAgICAgX2RlbHRhLFxuICAgICAgX2ksXG4gICAgICBfdGljayA9IGZ1bmN0aW9uIF90aWNrKHYpIHtcbiAgICB2YXIgZWxhcHNlZCA9IF9nZXRUaW1lKCkgLSBfbGFzdFVwZGF0ZSxcbiAgICAgICAgbWFudWFsID0gdiA9PT0gdHJ1ZSxcbiAgICAgICAgb3ZlcmxhcCxcbiAgICAgICAgZGlzcGF0Y2gsXG4gICAgICAgIHRpbWUsXG4gICAgICAgIGZyYW1lO1xuXG4gICAgKGVsYXBzZWQgPiBfbGFnVGhyZXNob2xkIHx8IGVsYXBzZWQgPCAwKSAmJiAoX3N0YXJ0VGltZSArPSBlbGFwc2VkIC0gX2FkanVzdGVkTGFnKTtcbiAgICBfbGFzdFVwZGF0ZSArPSBlbGFwc2VkO1xuICAgIHRpbWUgPSBfbGFzdFVwZGF0ZSAtIF9zdGFydFRpbWU7XG4gICAgb3ZlcmxhcCA9IHRpbWUgLSBfbmV4dFRpbWU7XG5cbiAgICBpZiAob3ZlcmxhcCA+IDAgfHwgbWFudWFsKSB7XG4gICAgICBmcmFtZSA9ICsrX3NlbGYuZnJhbWU7XG4gICAgICBfZGVsdGEgPSB0aW1lIC0gX3NlbGYudGltZSAqIDEwMDA7XG4gICAgICBfc2VsZi50aW1lID0gdGltZSA9IHRpbWUgLyAxMDAwO1xuICAgICAgX25leHRUaW1lICs9IG92ZXJsYXAgKyAob3ZlcmxhcCA+PSBfZ2FwID8gMCA6IF9nYXAgLSBvdmVybGFwKTtcbiAgICAgIGRpc3BhdGNoID0gMTtcbiAgICB9XG5cbiAgICBtYW51YWwgfHwgKF9pZCA9IF9yZXEoX3RpY2spKTsgLy9tYWtlIHN1cmUgdGhlIHJlcXVlc3QgaXMgbWFkZSBiZWZvcmUgd2UgZGlzcGF0Y2ggdGhlIFwidGlja1wiIGV2ZW50IHNvIHRoYXQgdGltaW5nIGlzIG1haW50YWluZWQuIE90aGVyd2lzZSwgaWYgcHJvY2Vzc2luZyB0aGUgXCJ0aWNrXCIgcmVxdWlyZXMgYSBidW5jaCBvZiB0aW1lIChsaWtlIDE1bXMpIGFuZCB3ZSdyZSB1c2luZyBhIHNldFRpbWVvdXQoKSB0aGF0J3MgYmFzZWQgb24gMTYuN21zLCBpdCdkIHRlY2huaWNhbGx5IHRha2UgMzEuN21zIGJldHdlZW4gZnJhbWVzIG90aGVyd2lzZS5cblxuICAgIGlmIChkaXNwYXRjaCkge1xuICAgICAgZm9yIChfaSA9IDA7IF9pIDwgX2xpc3RlbmVycy5sZW5ndGg7IF9pKyspIHtcbiAgICAgICAgLy8gdXNlIF9pIGFuZCBjaGVjayBfbGlzdGVuZXJzLmxlbmd0aCBpbnN0ZWFkIG9mIGEgdmFyaWFibGUgYmVjYXVzZSBhIGxpc3RlbmVyIGNvdWxkIGdldCByZW1vdmVkIGR1cmluZyB0aGUgbG9vcCwgYW5kIGlmIHRoYXQgaGFwcGVucyB0byBhbiBlbGVtZW50IGxlc3MgdGhhbiB0aGUgY3VycmVudCBpbmRleCwgaXQnZCB0aHJvdyB0aGluZ3Mgb2ZmIGluIHRoZSBsb29wLlxuICAgICAgICBfbGlzdGVuZXJzW19pXSh0aW1lLCBfZGVsdGEsIGZyYW1lLCB2KTtcbiAgICAgIH1cbiAgICB9XG4gIH07XG5cbiAgX3NlbGYgPSB7XG4gICAgdGltZTogMCxcbiAgICBmcmFtZTogMCxcbiAgICB0aWNrOiBmdW5jdGlvbiB0aWNrKCkge1xuICAgICAgX3RpY2sodHJ1ZSk7XG4gICAgfSxcbiAgICBkZWx0YVJhdGlvOiBmdW5jdGlvbiBkZWx0YVJhdGlvKGZwcykge1xuICAgICAgcmV0dXJuIF9kZWx0YSAvICgxMDAwIC8gKGZwcyB8fCA2MCkpO1xuICAgIH0sXG4gICAgd2FrZTogZnVuY3Rpb24gd2FrZSgpIHtcbiAgICAgIGlmIChfY29yZVJlYWR5KSB7XG4gICAgICAgIGlmICghX2NvcmVJbml0dGVkICYmIF93aW5kb3dFeGlzdHMoKSkge1xuICAgICAgICAgIF93aW4gPSBfY29yZUluaXR0ZWQgPSB3aW5kb3c7XG4gICAgICAgICAgX2RvYyA9IF93aW4uZG9jdW1lbnQgfHwge307XG4gICAgICAgICAgX2dsb2JhbHMuZ3NhcCA9IGdzYXA7XG4gICAgICAgICAgKF93aW4uZ3NhcFZlcnNpb25zIHx8IChfd2luLmdzYXBWZXJzaW9ucyA9IFtdKSkucHVzaChnc2FwLnZlcnNpb24pO1xuXG4gICAgICAgICAgX2luc3RhbGwoX2luc3RhbGxTY29wZSB8fCBfd2luLkdyZWVuU29ja0dsb2JhbHMgfHwgIV93aW4uZ3NhcCAmJiBfd2luIHx8IHt9KTtcblxuICAgICAgICAgIF9yZWdpc3RlclBsdWdpblF1ZXVlLmZvckVhY2goX2NyZWF0ZVBsdWdpbik7XG4gICAgICAgIH1cblxuICAgICAgICBfcmFmID0gdHlwZW9mIHJlcXVlc3RBbmltYXRpb25GcmFtZSAhPT0gXCJ1bmRlZmluZWRcIiAmJiByZXF1ZXN0QW5pbWF0aW9uRnJhbWU7XG4gICAgICAgIF9pZCAmJiBfc2VsZi5zbGVlcCgpO1xuXG4gICAgICAgIF9yZXEgPSBfcmFmIHx8IGZ1bmN0aW9uIChmKSB7XG4gICAgICAgICAgcmV0dXJuIHNldFRpbWVvdXQoZiwgX25leHRUaW1lIC0gX3NlbGYudGltZSAqIDEwMDAgKyAxIHwgMCk7XG4gICAgICAgIH07XG5cbiAgICAgICAgX3RpY2tlckFjdGl2ZSA9IDE7XG5cbiAgICAgICAgX3RpY2soMik7XG4gICAgICB9XG4gICAgfSxcbiAgICBzbGVlcDogZnVuY3Rpb24gc2xlZXAoKSB7XG4gICAgICAoX3JhZiA/IGNhbmNlbEFuaW1hdGlvbkZyYW1lIDogY2xlYXJUaW1lb3V0KShfaWQpO1xuICAgICAgX3RpY2tlckFjdGl2ZSA9IDA7XG4gICAgICBfcmVxID0gX2VtcHR5RnVuYztcbiAgICB9LFxuICAgIGxhZ1Ntb290aGluZzogZnVuY3Rpb24gbGFnU21vb3RoaW5nKHRocmVzaG9sZCwgYWRqdXN0ZWRMYWcpIHtcbiAgICAgIF9sYWdUaHJlc2hvbGQgPSB0aHJlc2hvbGQgfHwgSW5maW5pdHk7IC8vIHplcm8gc2hvdWxkIGJlIGludGVycHJldGVkIGFzIGJhc2ljYWxseSB1bmxpbWl0ZWRcblxuICAgICAgX2FkanVzdGVkTGFnID0gTWF0aC5taW4oYWRqdXN0ZWRMYWcgfHwgMzMsIF9sYWdUaHJlc2hvbGQpO1xuICAgIH0sXG4gICAgZnBzOiBmdW5jdGlvbiBmcHMoX2Zwcykge1xuICAgICAgX2dhcCA9IDEwMDAgLyAoX2ZwcyB8fCAyNDApO1xuICAgICAgX25leHRUaW1lID0gX3NlbGYudGltZSAqIDEwMDAgKyBfZ2FwO1xuICAgIH0sXG4gICAgYWRkOiBmdW5jdGlvbiBhZGQoY2FsbGJhY2ssIG9uY2UsIHByaW9yaXRpemUpIHtcbiAgICAgIHZhciBmdW5jID0gb25jZSA/IGZ1bmN0aW9uICh0LCBkLCBmLCB2KSB7XG4gICAgICAgIGNhbGxiYWNrKHQsIGQsIGYsIHYpO1xuXG4gICAgICAgIF9zZWxmLnJlbW92ZShmdW5jKTtcbiAgICAgIH0gOiBjYWxsYmFjaztcblxuICAgICAgX3NlbGYucmVtb3ZlKGNhbGxiYWNrKTtcblxuICAgICAgX2xpc3RlbmVyc1twcmlvcml0aXplID8gXCJ1bnNoaWZ0XCIgOiBcInB1c2hcIl0oZnVuYyk7XG5cbiAgICAgIF93YWtlKCk7XG5cbiAgICAgIHJldHVybiBmdW5jO1xuICAgIH0sXG4gICAgcmVtb3ZlOiBmdW5jdGlvbiByZW1vdmUoY2FsbGJhY2ssIGkpIHtcbiAgICAgIH4oaSA9IF9saXN0ZW5lcnMuaW5kZXhPZihjYWxsYmFjaykpICYmIF9saXN0ZW5lcnMuc3BsaWNlKGksIDEpICYmIF9pID49IGkgJiYgX2ktLTtcbiAgICB9LFxuICAgIF9saXN0ZW5lcnM6IF9saXN0ZW5lcnNcbiAgfTtcbiAgcmV0dXJuIF9zZWxmO1xufSgpLFxuICAgIF93YWtlID0gZnVuY3Rpb24gX3dha2UoKSB7XG4gIHJldHVybiAhX3RpY2tlckFjdGl2ZSAmJiBfdGlja2VyLndha2UoKTtcbn0sXG4gICAgLy9hbHNvIGVuc3VyZXMgdGhlIGNvcmUgY2xhc3NlcyBhcmUgaW5pdGlhbGl6ZWQuXG5cbi8qXG4qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbiogRUFTSU5HXG4qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbiovXG5fZWFzZU1hcCA9IHt9LFxuICAgIF9jdXN0b21FYXNlRXhwID0gL15bXFxkLlxcLU1dW1xcZC5cXC0sXFxzXS8sXG4gICAgX3F1b3Rlc0V4cCA9IC9bXCInXS9nLFxuICAgIF9wYXJzZU9iamVjdEluU3RyaW5nID0gZnVuY3Rpb24gX3BhcnNlT2JqZWN0SW5TdHJpbmcodmFsdWUpIHtcbiAgLy90YWtlcyBhIHN0cmluZyBsaWtlIFwie3dpZ2dsZXM6MTAsIHR5cGU6YW50aWNpcGF0ZX0pXCIgYW5kIHR1cm5zIGl0IGludG8gYSByZWFsIG9iamVjdC4gTm90aWNlIGl0IGVuZHMgaW4gXCIpXCIgYW5kIGluY2x1ZGVzIHRoZSB7fSB3cmFwcGVycy4gVGhpcyBpcyBiZWNhdXNlIHdlIG9ubHkgdXNlIHRoaXMgZnVuY3Rpb24gZm9yIHBhcnNpbmcgZWFzZSBjb25maWdzIGFuZCBwcmlvcml0aXplZCBvcHRpbWl6YXRpb24gcmF0aGVyIHRoYW4gcmV1c2FiaWxpdHkuXG4gIHZhciBvYmogPSB7fSxcbiAgICAgIHNwbGl0ID0gdmFsdWUuc3Vic3RyKDEsIHZhbHVlLmxlbmd0aCAtIDMpLnNwbGl0KFwiOlwiKSxcbiAgICAgIGtleSA9IHNwbGl0WzBdLFxuICAgICAgaSA9IDEsXG4gICAgICBsID0gc3BsaXQubGVuZ3RoLFxuICAgICAgaW5kZXgsXG4gICAgICB2YWwsXG4gICAgICBwYXJzZWRWYWw7XG5cbiAgZm9yICg7IGkgPCBsOyBpKyspIHtcbiAgICB2YWwgPSBzcGxpdFtpXTtcbiAgICBpbmRleCA9IGkgIT09IGwgLSAxID8gdmFsLmxhc3RJbmRleE9mKFwiLFwiKSA6IHZhbC5sZW5ndGg7XG4gICAgcGFyc2VkVmFsID0gdmFsLnN1YnN0cigwLCBpbmRleCk7XG4gICAgb2JqW2tleV0gPSBpc05hTihwYXJzZWRWYWwpID8gcGFyc2VkVmFsLnJlcGxhY2UoX3F1b3Rlc0V4cCwgXCJcIikudHJpbSgpIDogK3BhcnNlZFZhbDtcbiAgICBrZXkgPSB2YWwuc3Vic3RyKGluZGV4ICsgMSkudHJpbSgpO1xuICB9XG5cbiAgcmV0dXJuIG9iajtcbn0sXG4gICAgX3ZhbHVlSW5QYXJlbnRoZXNlcyA9IGZ1bmN0aW9uIF92YWx1ZUluUGFyZW50aGVzZXModmFsdWUpIHtcbiAgdmFyIG9wZW4gPSB2YWx1ZS5pbmRleE9mKFwiKFwiKSArIDEsXG4gICAgICBjbG9zZSA9IHZhbHVlLmluZGV4T2YoXCIpXCIpLFxuICAgICAgbmVzdGVkID0gdmFsdWUuaW5kZXhPZihcIihcIiwgb3Blbik7XG4gIHJldHVybiB2YWx1ZS5zdWJzdHJpbmcob3Blbiwgfm5lc3RlZCAmJiBuZXN0ZWQgPCBjbG9zZSA/IHZhbHVlLmluZGV4T2YoXCIpXCIsIGNsb3NlICsgMSkgOiBjbG9zZSk7XG59LFxuICAgIF9jb25maWdFYXNlRnJvbVN0cmluZyA9IGZ1bmN0aW9uIF9jb25maWdFYXNlRnJvbVN0cmluZyhuYW1lKSB7XG4gIC8vbmFtZSBjYW4gYmUgYSBzdHJpbmcgbGlrZSBcImVsYXN0aWMub3V0KDEsMC41KVwiLCBhbmQgcGFzcyBpbiBfZWFzZU1hcCBhcyBvYmogYW5kIGl0J2xsIHBhcnNlIGl0IG91dCBhbmQgY2FsbCB0aGUgYWN0dWFsIGZ1bmN0aW9uIGxpa2UgX2Vhc2VNYXAuRWxhc3RpYy5lYXNlT3V0LmNvbmZpZygxLDAuNSkuIEl0IHdpbGwgYWxzbyBwYXJzZSBjdXN0b20gZWFzZSBzdHJpbmdzIGFzIGxvbmcgYXMgQ3VzdG9tRWFzZSBpcyBsb2FkZWQgYW5kIHJlZ2lzdGVyZWQgKGludGVybmFsbHkgYXMgX2Vhc2VNYXAuX0NFKS5cbiAgdmFyIHNwbGl0ID0gKG5hbWUgKyBcIlwiKS5zcGxpdChcIihcIiksXG4gICAgICBlYXNlID0gX2Vhc2VNYXBbc3BsaXRbMF1dO1xuICByZXR1cm4gZWFzZSAmJiBzcGxpdC5sZW5ndGggPiAxICYmIGVhc2UuY29uZmlnID8gZWFzZS5jb25maWcuYXBwbHkobnVsbCwgfm5hbWUuaW5kZXhPZihcIntcIikgPyBbX3BhcnNlT2JqZWN0SW5TdHJpbmcoc3BsaXRbMV0pXSA6IF92YWx1ZUluUGFyZW50aGVzZXMobmFtZSkuc3BsaXQoXCIsXCIpLm1hcChfbnVtZXJpY0lmUG9zc2libGUpKSA6IF9lYXNlTWFwLl9DRSAmJiBfY3VzdG9tRWFzZUV4cC50ZXN0KG5hbWUpID8gX2Vhc2VNYXAuX0NFKFwiXCIsIG5hbWUpIDogZWFzZTtcbn0sXG4gICAgX2ludmVydEVhc2UgPSBmdW5jdGlvbiBfaW52ZXJ0RWFzZShlYXNlKSB7XG4gIHJldHVybiBmdW5jdGlvbiAocCkge1xuICAgIHJldHVybiAxIC0gZWFzZSgxIC0gcCk7XG4gIH07XG59LFxuICAgIF9wYXJzZUVhc2UgPSBmdW5jdGlvbiBfcGFyc2VFYXNlKGVhc2UsIGRlZmF1bHRFYXNlKSB7XG4gIHJldHVybiAhZWFzZSA/IGRlZmF1bHRFYXNlIDogKF9pc0Z1bmN0aW9uKGVhc2UpID8gZWFzZSA6IF9lYXNlTWFwW2Vhc2VdIHx8IF9jb25maWdFYXNlRnJvbVN0cmluZyhlYXNlKSkgfHwgZGVmYXVsdEVhc2U7XG59LFxuICAgIF9pbnNlcnRFYXNlID0gZnVuY3Rpb24gX2luc2VydEVhc2UobmFtZXMsIGVhc2VJbiwgZWFzZU91dCwgZWFzZUluT3V0KSB7XG4gIGlmIChlYXNlT3V0ID09PSB2b2lkIDApIHtcbiAgICBlYXNlT3V0ID0gZnVuY3Rpb24gZWFzZU91dChwKSB7XG4gICAgICByZXR1cm4gMSAtIGVhc2VJbigxIC0gcCk7XG4gICAgfTtcbiAgfVxuXG4gIGlmIChlYXNlSW5PdXQgPT09IHZvaWQgMCkge1xuICAgIGVhc2VJbk91dCA9IGZ1bmN0aW9uIGVhc2VJbk91dChwKSB7XG4gICAgICByZXR1cm4gcCA8IC41ID8gZWFzZUluKHAgKiAyKSAvIDIgOiAxIC0gZWFzZUluKCgxIC0gcCkgKiAyKSAvIDI7XG4gICAgfTtcbiAgfVxuXG4gIHZhciBlYXNlID0ge1xuICAgIGVhc2VJbjogZWFzZUluLFxuICAgIGVhc2VPdXQ6IGVhc2VPdXQsXG4gICAgZWFzZUluT3V0OiBlYXNlSW5PdXRcbiAgfSxcbiAgICAgIGxvd2VyY2FzZU5hbWU7XG5cbiAgX2ZvckVhY2hOYW1lKG5hbWVzLCBmdW5jdGlvbiAobmFtZSkge1xuICAgIF9lYXNlTWFwW25hbWVdID0gX2dsb2JhbHNbbmFtZV0gPSBlYXNlO1xuICAgIF9lYXNlTWFwW2xvd2VyY2FzZU5hbWUgPSBuYW1lLnRvTG93ZXJDYXNlKCldID0gZWFzZU91dDtcblxuICAgIGZvciAodmFyIHAgaW4gZWFzZSkge1xuICAgICAgX2Vhc2VNYXBbbG93ZXJjYXNlTmFtZSArIChwID09PSBcImVhc2VJblwiID8gXCIuaW5cIiA6IHAgPT09IFwiZWFzZU91dFwiID8gXCIub3V0XCIgOiBcIi5pbk91dFwiKV0gPSBfZWFzZU1hcFtuYW1lICsgXCIuXCIgKyBwXSA9IGVhc2VbcF07XG4gICAgfVxuICB9KTtcblxuICByZXR1cm4gZWFzZTtcbn0sXG4gICAgX2Vhc2VJbk91dEZyb21PdXQgPSBmdW5jdGlvbiBfZWFzZUluT3V0RnJvbU91dChlYXNlT3V0KSB7XG4gIHJldHVybiBmdW5jdGlvbiAocCkge1xuICAgIHJldHVybiBwIDwgLjUgPyAoMSAtIGVhc2VPdXQoMSAtIHAgKiAyKSkgLyAyIDogLjUgKyBlYXNlT3V0KChwIC0gLjUpICogMikgLyAyO1xuICB9O1xufSxcbiAgICBfY29uZmlnRWxhc3RpYyA9IGZ1bmN0aW9uIF9jb25maWdFbGFzdGljKHR5cGUsIGFtcGxpdHVkZSwgcGVyaW9kKSB7XG4gIHZhciBwMSA9IGFtcGxpdHVkZSA+PSAxID8gYW1wbGl0dWRlIDogMSxcbiAgICAgIC8vbm90ZTogaWYgYW1wbGl0dWRlIGlzIDwgMSwgd2Ugc2ltcGx5IGFkanVzdCB0aGUgcGVyaW9kIGZvciBhIG1vcmUgbmF0dXJhbCBmZWVsLiBPdGhlcndpc2UgdGhlIG1hdGggZG9lc24ndCB3b3JrIHJpZ2h0IGFuZCB0aGUgY3VydmUgc3RhcnRzIGF0IDEuXG4gIHAyID0gKHBlcmlvZCB8fCAodHlwZSA/IC4zIDogLjQ1KSkgLyAoYW1wbGl0dWRlIDwgMSA/IGFtcGxpdHVkZSA6IDEpLFxuICAgICAgcDMgPSBwMiAvIF8yUEkgKiAoTWF0aC5hc2luKDEgLyBwMSkgfHwgMCksXG4gICAgICBlYXNlT3V0ID0gZnVuY3Rpb24gZWFzZU91dChwKSB7XG4gICAgcmV0dXJuIHAgPT09IDEgPyAxIDogcDEgKiBNYXRoLnBvdygyLCAtMTAgKiBwKSAqIF9zaW4oKHAgLSBwMykgKiBwMikgKyAxO1xuICB9LFxuICAgICAgZWFzZSA9IHR5cGUgPT09IFwib3V0XCIgPyBlYXNlT3V0IDogdHlwZSA9PT0gXCJpblwiID8gZnVuY3Rpb24gKHApIHtcbiAgICByZXR1cm4gMSAtIGVhc2VPdXQoMSAtIHApO1xuICB9IDogX2Vhc2VJbk91dEZyb21PdXQoZWFzZU91dCk7XG5cbiAgcDIgPSBfMlBJIC8gcDI7IC8vcHJlY2FsY3VsYXRlIHRvIG9wdGltaXplXG5cbiAgZWFzZS5jb25maWcgPSBmdW5jdGlvbiAoYW1wbGl0dWRlLCBwZXJpb2QpIHtcbiAgICByZXR1cm4gX2NvbmZpZ0VsYXN0aWModHlwZSwgYW1wbGl0dWRlLCBwZXJpb2QpO1xuICB9O1xuXG4gIHJldHVybiBlYXNlO1xufSxcbiAgICBfY29uZmlnQmFjayA9IGZ1bmN0aW9uIF9jb25maWdCYWNrKHR5cGUsIG92ZXJzaG9vdCkge1xuICBpZiAob3ZlcnNob290ID09PSB2b2lkIDApIHtcbiAgICBvdmVyc2hvb3QgPSAxLjcwMTU4O1xuICB9XG5cbiAgdmFyIGVhc2VPdXQgPSBmdW5jdGlvbiBlYXNlT3V0KHApIHtcbiAgICByZXR1cm4gcCA/IC0tcCAqIHAgKiAoKG92ZXJzaG9vdCArIDEpICogcCArIG92ZXJzaG9vdCkgKyAxIDogMDtcbiAgfSxcbiAgICAgIGVhc2UgPSB0eXBlID09PSBcIm91dFwiID8gZWFzZU91dCA6IHR5cGUgPT09IFwiaW5cIiA/IGZ1bmN0aW9uIChwKSB7XG4gICAgcmV0dXJuIDEgLSBlYXNlT3V0KDEgLSBwKTtcbiAgfSA6IF9lYXNlSW5PdXRGcm9tT3V0KGVhc2VPdXQpO1xuXG4gIGVhc2UuY29uZmlnID0gZnVuY3Rpb24gKG92ZXJzaG9vdCkge1xuICAgIHJldHVybiBfY29uZmlnQmFjayh0eXBlLCBvdmVyc2hvb3QpO1xuICB9O1xuXG4gIHJldHVybiBlYXNlO1xufTsgLy8gYSBjaGVhcGVyIChrYiBhbmQgY3B1KSBidXQgbW9yZSBtaWxkIHdheSB0byBnZXQgYSBwYXJhbWV0ZXJpemVkIHdlaWdodGVkIGVhc2UgYnkgZmVlZGluZyBpbiBhIHZhbHVlIGJldHdlZW4gLTEgKGVhc2VJbikgYW5kIDEgKGVhc2VPdXQpIHdoZXJlIDAgaXMgbGluZWFyLlxuLy8gX3dlaWdodGVkRWFzZSA9IHJhdGlvID0+IHtcbi8vIFx0bGV0IHkgPSAwLjUgKyByYXRpbyAvIDI7XG4vLyBcdHJldHVybiBwID0+ICgyICogKDEgLSBwKSAqIHAgKiB5ICsgcCAqIHApO1xuLy8gfSxcbi8vIGEgc3Ryb25nZXIgKGJ1dCBtb3JlIGV4cGVuc2l2ZSBrYi9jcHUpIHBhcmFtZXRlcml6ZWQgd2VpZ2h0ZWQgZWFzZSB0aGF0IGxldHMgeW91IGZlZWQgaW4gYSB2YWx1ZSBiZXR3ZWVuIC0xIChlYXNlSW4pIGFuZCAxIChlYXNlT3V0KSB3aGVyZSAwIGlzIGxpbmVhci5cbi8vIF93ZWlnaHRlZEVhc2VTdHJvbmcgPSByYXRpbyA9PiB7XG4vLyBcdHJhdGlvID0gLjUgKyByYXRpbyAvIDI7XG4vLyBcdGxldCBvID0gMSAvIDMgKiAocmF0aW8gPCAuNSA/IHJhdGlvIDogMSAtIHJhdGlvKSxcbi8vIFx0XHRiID0gcmF0aW8gLSBvLFxuLy8gXHRcdGMgPSByYXRpbyArIG87XG4vLyBcdHJldHVybiBwID0+IHAgPT09IDEgPyBwIDogMyAqIGIgKiAoMSAtIHApICogKDEgLSBwKSAqIHAgKyAzICogYyAqICgxIC0gcCkgKiBwICogcCArIHAgKiBwICogcDtcbi8vIH07XG5cblxuX2ZvckVhY2hOYW1lKFwiTGluZWFyLFF1YWQsQ3ViaWMsUXVhcnQsUXVpbnQsU3Ryb25nXCIsIGZ1bmN0aW9uIChuYW1lLCBpKSB7XG4gIHZhciBwb3dlciA9IGkgPCA1ID8gaSArIDEgOiBpO1xuXG4gIF9pbnNlcnRFYXNlKG5hbWUgKyBcIixQb3dlclwiICsgKHBvd2VyIC0gMSksIGkgPyBmdW5jdGlvbiAocCkge1xuICAgIHJldHVybiBNYXRoLnBvdyhwLCBwb3dlcik7XG4gIH0gOiBmdW5jdGlvbiAocCkge1xuICAgIHJldHVybiBwO1xuICB9LCBmdW5jdGlvbiAocCkge1xuICAgIHJldHVybiAxIC0gTWF0aC5wb3coMSAtIHAsIHBvd2VyKTtcbiAgfSwgZnVuY3Rpb24gKHApIHtcbiAgICByZXR1cm4gcCA8IC41ID8gTWF0aC5wb3cocCAqIDIsIHBvd2VyKSAvIDIgOiAxIC0gTWF0aC5wb3coKDEgLSBwKSAqIDIsIHBvd2VyKSAvIDI7XG4gIH0pO1xufSk7XG5cbl9lYXNlTWFwLkxpbmVhci5lYXNlTm9uZSA9IF9lYXNlTWFwLm5vbmUgPSBfZWFzZU1hcC5MaW5lYXIuZWFzZUluO1xuXG5faW5zZXJ0RWFzZShcIkVsYXN0aWNcIiwgX2NvbmZpZ0VsYXN0aWMoXCJpblwiKSwgX2NvbmZpZ0VsYXN0aWMoXCJvdXRcIiksIF9jb25maWdFbGFzdGljKCkpO1xuXG4oZnVuY3Rpb24gKG4sIGMpIHtcbiAgdmFyIG4xID0gMSAvIGMsXG4gICAgICBuMiA9IDIgKiBuMSxcbiAgICAgIG4zID0gMi41ICogbjEsXG4gICAgICBlYXNlT3V0ID0gZnVuY3Rpb24gZWFzZU91dChwKSB7XG4gICAgcmV0dXJuIHAgPCBuMSA/IG4gKiBwICogcCA6IHAgPCBuMiA/IG4gKiBNYXRoLnBvdyhwIC0gMS41IC8gYywgMikgKyAuNzUgOiBwIDwgbjMgPyBuICogKHAgLT0gMi4yNSAvIGMpICogcCArIC45Mzc1IDogbiAqIE1hdGgucG93KHAgLSAyLjYyNSAvIGMsIDIpICsgLjk4NDM3NTtcbiAgfTtcblxuICBfaW5zZXJ0RWFzZShcIkJvdW5jZVwiLCBmdW5jdGlvbiAocCkge1xuICAgIHJldHVybiAxIC0gZWFzZU91dCgxIC0gcCk7XG4gIH0sIGVhc2VPdXQpO1xufSkoNy41NjI1LCAyLjc1KTtcblxuX2luc2VydEVhc2UoXCJFeHBvXCIsIGZ1bmN0aW9uIChwKSB7XG4gIHJldHVybiBNYXRoLnBvdygyLCAxMCAqIChwIC0gMSkpICogcCArIHAgKiBwICogcCAqIHAgKiBwICogcCAqICgxIC0gcCk7XG59KTsgLy8gcHJldmlvdXNseSAyICoqICgxMCAqIChwIC0gMSkpIGJ1dCB0aGF0IGRvZXNuJ3QgZW5kIHVwIHdpdGggdGhlIHZhbHVlIHF1aXRlIGF0IHRoZSByaWdodCBzcG90IHNvIHdlIGRvIGEgYmxlbmRlZCBlYXNlIHRvIGVuc3VyZSBpdCBsYW5kcyB3aGVyZSBpdCBzaG91bGQgcGVyZmVjdGx5LlxuXG5cbl9pbnNlcnRFYXNlKFwiQ2lyY1wiLCBmdW5jdGlvbiAocCkge1xuICByZXR1cm4gLShfc3FydCgxIC0gcCAqIHApIC0gMSk7XG59KTtcblxuX2luc2VydEVhc2UoXCJTaW5lXCIsIGZ1bmN0aW9uIChwKSB7XG4gIHJldHVybiBwID09PSAxID8gMSA6IC1fY29zKHAgKiBfSEFMRl9QSSkgKyAxO1xufSk7XG5cbl9pbnNlcnRFYXNlKFwiQmFja1wiLCBfY29uZmlnQmFjayhcImluXCIpLCBfY29uZmlnQmFjayhcIm91dFwiKSwgX2NvbmZpZ0JhY2soKSk7XG5cbl9lYXNlTWFwLlN0ZXBwZWRFYXNlID0gX2Vhc2VNYXAuc3RlcHMgPSBfZ2xvYmFscy5TdGVwcGVkRWFzZSA9IHtcbiAgY29uZmlnOiBmdW5jdGlvbiBjb25maWcoc3RlcHMsIGltbWVkaWF0ZVN0YXJ0KSB7XG4gICAgaWYgKHN0ZXBzID09PSB2b2lkIDApIHtcbiAgICAgIHN0ZXBzID0gMTtcbiAgICB9XG5cbiAgICB2YXIgcDEgPSAxIC8gc3RlcHMsXG4gICAgICAgIHAyID0gc3RlcHMgKyAoaW1tZWRpYXRlU3RhcnQgPyAwIDogMSksXG4gICAgICAgIHAzID0gaW1tZWRpYXRlU3RhcnQgPyAxIDogMCxcbiAgICAgICAgbWF4ID0gMSAtIF90aW55TnVtO1xuICAgIHJldHVybiBmdW5jdGlvbiAocCkge1xuICAgICAgcmV0dXJuICgocDIgKiBfY2xhbXAoMCwgbWF4LCBwKSB8IDApICsgcDMpICogcDE7XG4gICAgfTtcbiAgfVxufTtcbl9kZWZhdWx0cy5lYXNlID0gX2Vhc2VNYXBbXCJxdWFkLm91dFwiXTtcblxuX2ZvckVhY2hOYW1lKFwib25Db21wbGV0ZSxvblVwZGF0ZSxvblN0YXJ0LG9uUmVwZWF0LG9uUmV2ZXJzZUNvbXBsZXRlLG9uSW50ZXJydXB0XCIsIGZ1bmN0aW9uIChuYW1lKSB7XG4gIHJldHVybiBfY2FsbGJhY2tOYW1lcyArPSBuYW1lICsgXCIsXCIgKyBuYW1lICsgXCJQYXJhbXMsXCI7XG59KTtcbi8qXG4gKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICogQ0FDSEVcbiAqIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gKi9cblxuXG5leHBvcnQgdmFyIEdTQ2FjaGUgPSBmdW5jdGlvbiBHU0NhY2hlKHRhcmdldCwgaGFybmVzcykge1xuICB0aGlzLmlkID0gX2dzSUQrKztcbiAgdGFyZ2V0Ll9nc2FwID0gdGhpcztcbiAgdGhpcy50YXJnZXQgPSB0YXJnZXQ7XG4gIHRoaXMuaGFybmVzcyA9IGhhcm5lc3M7XG4gIHRoaXMuZ2V0ID0gaGFybmVzcyA/IGhhcm5lc3MuZ2V0IDogX2dldFByb3BlcnR5O1xuICB0aGlzLnNldCA9IGhhcm5lc3MgPyBoYXJuZXNzLmdldFNldHRlciA6IF9nZXRTZXR0ZXI7XG59O1xuLypcbiAqIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gKiBBTklNQVRJT05cbiAqIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gKi9cblxuZXhwb3J0IHZhciBBbmltYXRpb24gPSAvKiNfX1BVUkVfXyovZnVuY3Rpb24gKCkge1xuICBmdW5jdGlvbiBBbmltYXRpb24odmFycykge1xuICAgIHRoaXMudmFycyA9IHZhcnM7XG4gICAgdGhpcy5fZGVsYXkgPSArdmFycy5kZWxheSB8fCAwO1xuXG4gICAgaWYgKHRoaXMuX3JlcGVhdCA9IHZhcnMucmVwZWF0ID09PSBJbmZpbml0eSA/IC0yIDogdmFycy5yZXBlYXQgfHwgMCkge1xuICAgICAgLy8gVE9ETzogcmVwZWF0OiBJbmZpbml0eSBvbiBhIHRpbWVsaW5lJ3MgY2hpbGRyZW4gbXVzdCBmbGFnIHRoYXQgdGltZWxpbmUgaW50ZXJuYWxseSBhbmQgYWZmZWN0IGl0cyB0b3RhbER1cmF0aW9uLCBvdGhlcndpc2UgaXQnbGwgc3RvcCBpbiB0aGUgbmVnYXRpdmUgZGlyZWN0aW9uIHdoZW4gcmVhY2hpbmcgdGhlIHN0YXJ0LlxuICAgICAgdGhpcy5fckRlbGF5ID0gdmFycy5yZXBlYXREZWxheSB8fCAwO1xuICAgICAgdGhpcy5feW95byA9ICEhdmFycy55b3lvIHx8ICEhdmFycy55b3lvRWFzZTtcbiAgICB9XG5cbiAgICB0aGlzLl90cyA9IDE7XG5cbiAgICBfc2V0RHVyYXRpb24odGhpcywgK3ZhcnMuZHVyYXRpb24sIDEsIDEpO1xuXG4gICAgdGhpcy5kYXRhID0gdmFycy5kYXRhO1xuXG4gICAgaWYgKF9jb250ZXh0KSB7XG4gICAgICB0aGlzLl9jdHggPSBfY29udGV4dDtcblxuICAgICAgX2NvbnRleHQuZGF0YS5wdXNoKHRoaXMpO1xuICAgIH1cblxuICAgIF90aWNrZXJBY3RpdmUgfHwgX3RpY2tlci53YWtlKCk7XG4gIH1cblxuICB2YXIgX3Byb3RvID0gQW5pbWF0aW9uLnByb3RvdHlwZTtcblxuICBfcHJvdG8uZGVsYXkgPSBmdW5jdGlvbiBkZWxheSh2YWx1ZSkge1xuICAgIGlmICh2YWx1ZSB8fCB2YWx1ZSA9PT0gMCkge1xuICAgICAgdGhpcy5wYXJlbnQgJiYgdGhpcy5wYXJlbnQuc21vb3RoQ2hpbGRUaW1pbmcgJiYgdGhpcy5zdGFydFRpbWUodGhpcy5fc3RhcnQgKyB2YWx1ZSAtIHRoaXMuX2RlbGF5KTtcbiAgICAgIHRoaXMuX2RlbGF5ID0gdmFsdWU7XG4gICAgICByZXR1cm4gdGhpcztcbiAgICB9XG5cbiAgICByZXR1cm4gdGhpcy5fZGVsYXk7XG4gIH07XG5cbiAgX3Byb3RvLmR1cmF0aW9uID0gZnVuY3Rpb24gZHVyYXRpb24odmFsdWUpIHtcbiAgICByZXR1cm4gYXJndW1lbnRzLmxlbmd0aCA/IHRoaXMudG90YWxEdXJhdGlvbih0aGlzLl9yZXBlYXQgPiAwID8gdmFsdWUgKyAodmFsdWUgKyB0aGlzLl9yRGVsYXkpICogdGhpcy5fcmVwZWF0IDogdmFsdWUpIDogdGhpcy50b3RhbER1cmF0aW9uKCkgJiYgdGhpcy5fZHVyO1xuICB9O1xuXG4gIF9wcm90by50b3RhbER1cmF0aW9uID0gZnVuY3Rpb24gdG90YWxEdXJhdGlvbih2YWx1ZSkge1xuICAgIGlmICghYXJndW1lbnRzLmxlbmd0aCkge1xuICAgICAgcmV0dXJuIHRoaXMuX3REdXI7XG4gICAgfVxuXG4gICAgdGhpcy5fZGlydHkgPSAwO1xuICAgIHJldHVybiBfc2V0RHVyYXRpb24odGhpcywgdGhpcy5fcmVwZWF0IDwgMCA/IHZhbHVlIDogKHZhbHVlIC0gdGhpcy5fcmVwZWF0ICogdGhpcy5fckRlbGF5KSAvICh0aGlzLl9yZXBlYXQgKyAxKSk7XG4gIH07XG5cbiAgX3Byb3RvLnRvdGFsVGltZSA9IGZ1bmN0aW9uIHRvdGFsVGltZShfdG90YWxUaW1lLCBzdXBwcmVzc0V2ZW50cykge1xuICAgIF93YWtlKCk7XG5cbiAgICBpZiAoIWFyZ3VtZW50cy5sZW5ndGgpIHtcbiAgICAgIHJldHVybiB0aGlzLl90VGltZTtcbiAgICB9XG5cbiAgICB2YXIgcGFyZW50ID0gdGhpcy5fZHA7XG5cbiAgICBpZiAocGFyZW50ICYmIHBhcmVudC5zbW9vdGhDaGlsZFRpbWluZyAmJiB0aGlzLl90cykge1xuICAgICAgX2FsaWduUGxheWhlYWQodGhpcywgX3RvdGFsVGltZSk7XG5cbiAgICAgICFwYXJlbnQuX2RwIHx8IHBhcmVudC5wYXJlbnQgfHwgX3Bvc3RBZGRDaGVja3MocGFyZW50LCB0aGlzKTsgLy8gZWRnZSBjYXNlOiBpZiB0aGlzIGlzIGEgY2hpbGQgb2YgYSB0aW1lbGluZSB0aGF0IGFscmVhZHkgY29tcGxldGVkLCBmb3IgZXhhbXBsZSwgd2UgbXVzdCByZS1hY3RpdmF0ZSB0aGUgcGFyZW50LlxuICAgICAgLy9pbiBjYXNlIGFueSBvZiB0aGUgYW5jZXN0b3IgdGltZWxpbmVzIGhhZCBjb21wbGV0ZWQgYnV0IHNob3VsZCBub3cgYmUgZW5hYmxlZCwgd2Ugc2hvdWxkIHJlc2V0IHRoZWlyIHRvdGFsVGltZSgpIHdoaWNoIHdpbGwgYWxzbyBlbnN1cmUgdGhhdCB0aGV5J3JlIGxpbmVkIHVwIHByb3Blcmx5IGFuZCBlbmFibGVkLiBTa2lwIGZvciBhbmltYXRpb25zIHRoYXQgYXJlIG9uIHRoZSByb290ICh3YXN0ZWZ1bCkuIEV4YW1wbGU6IGEgVGltZWxpbmVMaXRlLmV4cG9ydFJvb3QoKSBpcyBwZXJmb3JtZWQgd2hlbiB0aGVyZSdzIGEgcGF1c2VkIHR3ZWVuIG9uIHRoZSByb290LCB0aGUgZXhwb3J0IHdpbGwgbm90IGNvbXBsZXRlIHVudGlsIHRoYXQgdHdlZW4gaXMgdW5wYXVzZWQsIGJ1dCBpbWFnaW5lIGEgY2hpbGQgZ2V0cyByZXN0YXJ0ZWQgbGF0ZXIsIGFmdGVyIGFsbCBbdW5wYXVzZWRdIHR3ZWVucyBoYXZlIGNvbXBsZXRlZC4gVGhlIHN0YXJ0IG9mIHRoYXQgY2hpbGQgd291bGQgZ2V0IHB1c2hlZCBvdXQsIGJ1dCBvbmUgb2YgdGhlIGFuY2VzdG9ycyBtYXkgaGF2ZSBjb21wbGV0ZWQuXG5cbiAgICAgIHdoaWxlIChwYXJlbnQgJiYgcGFyZW50LnBhcmVudCkge1xuICAgICAgICBpZiAocGFyZW50LnBhcmVudC5fdGltZSAhPT0gcGFyZW50Ll9zdGFydCArIChwYXJlbnQuX3RzID49IDAgPyBwYXJlbnQuX3RUaW1lIC8gcGFyZW50Ll90cyA6IChwYXJlbnQudG90YWxEdXJhdGlvbigpIC0gcGFyZW50Ll90VGltZSkgLyAtcGFyZW50Ll90cykpIHtcbiAgICAgICAgICBwYXJlbnQudG90YWxUaW1lKHBhcmVudC5fdFRpbWUsIHRydWUpO1xuICAgICAgICB9XG5cbiAgICAgICAgcGFyZW50ID0gcGFyZW50LnBhcmVudDtcbiAgICAgIH1cblxuICAgICAgaWYgKCF0aGlzLnBhcmVudCAmJiB0aGlzLl9kcC5hdXRvUmVtb3ZlQ2hpbGRyZW4gJiYgKHRoaXMuX3RzID4gMCAmJiBfdG90YWxUaW1lIDwgdGhpcy5fdER1ciB8fCB0aGlzLl90cyA8IDAgJiYgX3RvdGFsVGltZSA+IDAgfHwgIXRoaXMuX3REdXIgJiYgIV90b3RhbFRpbWUpKSB7XG4gICAgICAgIC8vaWYgdGhlIGFuaW1hdGlvbiBkb2Vzbid0IGhhdmUgYSBwYXJlbnQsIHB1dCBpdCBiYWNrIGludG8gaXRzIGxhc3QgcGFyZW50IChyZWNvcmRlZCBhcyBfZHAgZm9yIGV4YWN0bHkgY2FzZXMgbGlrZSB0aGlzKS4gTGltaXQgdG8gcGFyZW50cyB3aXRoIGF1dG9SZW1vdmVDaGlsZHJlbiAobGlrZSBnbG9iYWxUaW1lbGluZSkgc28gdGhhdCBpZiB0aGUgdXNlciBtYW51YWxseSByZW1vdmVzIGFuIGFuaW1hdGlvbiBmcm9tIGEgdGltZWxpbmUgYW5kIHRoZW4gYWx0ZXJzIGl0cyBwbGF5aGVhZCwgaXQgZG9lc24ndCBnZXQgYWRkZWQgYmFjayBpbi5cbiAgICAgICAgX2FkZFRvVGltZWxpbmUodGhpcy5fZHAsIHRoaXMsIHRoaXMuX3N0YXJ0IC0gdGhpcy5fZGVsYXkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLl90VGltZSAhPT0gX3RvdGFsVGltZSB8fCAhdGhpcy5fZHVyICYmICFzdXBwcmVzc0V2ZW50cyB8fCB0aGlzLl9pbml0dGVkICYmIE1hdGguYWJzKHRoaXMuX3pUaW1lKSA9PT0gX3RpbnlOdW0gfHwgIXRoaXMuX2luaXR0ZWQgJiYgdGhpcy5fZHVyICYmIF90b3RhbFRpbWUgfHwgIV90b3RhbFRpbWUgJiYgIXRoaXMuX2luaXR0ZWQgJiYgKHRoaXMuYWRkIHx8IHRoaXMuX3B0TG9va3VwKSkge1xuICAgICAgLy8gY2hlY2sgZm9yIF9wdExvb2t1cCBvbiBhIFR3ZWVuIGluc3RhbmNlIHRvIGVuc3VyZSBpdCBoYXMgYWN0dWFsbHkgZmluaXNoZWQgYmVpbmcgaW5zdGFudGlhdGVkLCBvdGhlcndpc2UgaWYgdGhpcy5yZXZlcnNlKCkgZ2V0cyBjYWxsZWQgaW4gdGhlIEFuaW1hdGlvbiBjb25zdHJ1Y3RvciwgaXQgY291bGQgdHJpZ2dlciBhIHJlbmRlcigpIGhlcmUgZXZlbiB0aG91Z2ggdGhlIF90YXJnZXRzIHdlcmVuJ3QgcG9wdWxhdGVkLCB0aHVzIHdoZW4gX2luaXQoKSBpcyBjYWxsZWQgdGhlcmUgd29uJ3QgYmUgYW55IFByb3BUd2VlbnMgKGl0J2xsIGFjdCBsaWtlIHRoZSB0d2VlbiBpcyBub24tZnVuY3Rpb25hbClcbiAgICAgIHRoaXMuX3RzIHx8ICh0aGlzLl9wVGltZSA9IF90b3RhbFRpbWUpOyAvLyBvdGhlcndpc2UsIGlmIGFuIGFuaW1hdGlvbiBpcyBwYXVzZWQsIHRoZW4gdGhlIHBsYXloZWFkIGlzIG1vdmVkIGJhY2sgdG8gemVybywgdGhlbiByZXN1bWVkLCBpdCdkIHJldmVydCBiYWNrIHRvIHRoZSBvcmlnaW5hbCB0aW1lIGF0IHRoZSBwYXVzZVxuICAgICAgLy9pZiAoIXRoaXMuX2xvY2spIHsgLy8gYXZvaWQgZW5kbGVzcyByZWN1cnNpb24gKG5vdCBzdXJlIHdlIG5lZWQgdGhpcyB5ZXQgb3IgaWYgaXQncyB3b3J0aCB0aGUgcGVyZm9ybWFuY2UgaGl0KVxuICAgICAgLy8gICB0aGlzLl9sb2NrID0gMTtcblxuICAgICAgX2xhenlTYWZlUmVuZGVyKHRoaXMsIF90b3RhbFRpbWUsIHN1cHByZXNzRXZlbnRzKTsgLy8gICB0aGlzLl9sb2NrID0gMDtcbiAgICAgIC8vfVxuXG4gICAgfVxuXG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvLnRpbWUgPSBmdW5jdGlvbiB0aW1lKHZhbHVlLCBzdXBwcmVzc0V2ZW50cykge1xuICAgIHJldHVybiBhcmd1bWVudHMubGVuZ3RoID8gdGhpcy50b3RhbFRpbWUoTWF0aC5taW4odGhpcy50b3RhbER1cmF0aW9uKCksIHZhbHVlICsgX2VsYXBzZWRDeWNsZUR1cmF0aW9uKHRoaXMpKSAlICh0aGlzLl9kdXIgKyB0aGlzLl9yRGVsYXkpIHx8ICh2YWx1ZSA/IHRoaXMuX2R1ciA6IDApLCBzdXBwcmVzc0V2ZW50cykgOiB0aGlzLl90aW1lOyAvLyBub3RlOiBpZiB0aGUgbW9kdWx1cyByZXN1bHRzIGluIDAsIHRoZSBwbGF5aGVhZCBjb3VsZCBiZSBleGFjdGx5IGF0IHRoZSBlbmQgb3IgdGhlIGJlZ2lubmluZywgYW5kIHdlIGFsd2F5cyBkZWZlciB0byB0aGUgRU5EIHdpdGggYSBub24temVybyB2YWx1ZSwgb3RoZXJ3aXNlIGlmIHlvdSBzZXQgdGhlIHRpbWUoKSB0byB0aGUgdmVyeSBlbmQgKGR1cmF0aW9uKCkpLCBpdCB3b3VsZCByZW5kZXIgYXQgdGhlIFNUQVJUIVxuICB9O1xuXG4gIF9wcm90by50b3RhbFByb2dyZXNzID0gZnVuY3Rpb24gdG90YWxQcm9ncmVzcyh2YWx1ZSwgc3VwcHJlc3NFdmVudHMpIHtcbiAgICByZXR1cm4gYXJndW1lbnRzLmxlbmd0aCA/IHRoaXMudG90YWxUaW1lKHRoaXMudG90YWxEdXJhdGlvbigpICogdmFsdWUsIHN1cHByZXNzRXZlbnRzKSA6IHRoaXMudG90YWxEdXJhdGlvbigpID8gTWF0aC5taW4oMSwgdGhpcy5fdFRpbWUgLyB0aGlzLl90RHVyKSA6IHRoaXMucmF3VGltZSgpID49IDAgJiYgdGhpcy5faW5pdHRlZCA/IDEgOiAwO1xuICB9O1xuXG4gIF9wcm90by5wcm9ncmVzcyA9IGZ1bmN0aW9uIHByb2dyZXNzKHZhbHVlLCBzdXBwcmVzc0V2ZW50cykge1xuICAgIHJldHVybiBhcmd1bWVudHMubGVuZ3RoID8gdGhpcy50b3RhbFRpbWUodGhpcy5kdXJhdGlvbigpICogKHRoaXMuX3lveW8gJiYgISh0aGlzLml0ZXJhdGlvbigpICYgMSkgPyAxIC0gdmFsdWUgOiB2YWx1ZSkgKyBfZWxhcHNlZEN5Y2xlRHVyYXRpb24odGhpcyksIHN1cHByZXNzRXZlbnRzKSA6IHRoaXMuZHVyYXRpb24oKSA/IE1hdGgubWluKDEsIHRoaXMuX3RpbWUgLyB0aGlzLl9kdXIpIDogdGhpcy5yYXdUaW1lKCkgPiAwID8gMSA6IDA7XG4gIH07XG5cbiAgX3Byb3RvLml0ZXJhdGlvbiA9IGZ1bmN0aW9uIGl0ZXJhdGlvbih2YWx1ZSwgc3VwcHJlc3NFdmVudHMpIHtcbiAgICB2YXIgY3ljbGVEdXJhdGlvbiA9IHRoaXMuZHVyYXRpb24oKSArIHRoaXMuX3JEZWxheTtcblxuICAgIHJldHVybiBhcmd1bWVudHMubGVuZ3RoID8gdGhpcy50b3RhbFRpbWUodGhpcy5fdGltZSArICh2YWx1ZSAtIDEpICogY3ljbGVEdXJhdGlvbiwgc3VwcHJlc3NFdmVudHMpIDogdGhpcy5fcmVwZWF0ID8gX2FuaW1hdGlvbkN5Y2xlKHRoaXMuX3RUaW1lLCBjeWNsZUR1cmF0aW9uKSArIDEgOiAxO1xuICB9IC8vIHBvdGVudGlhbCBmdXR1cmUgYWRkaXRpb246XG4gIC8vIGlzUGxheWluZ0JhY2t3YXJkcygpIHtcbiAgLy8gXHRsZXQgYW5pbWF0aW9uID0gdGhpcyxcbiAgLy8gXHRcdG9yaWVudGF0aW9uID0gMTsgLy8gMSA9IGZvcndhcmQsIC0xID0gYmFja3dhcmRcbiAgLy8gXHR3aGlsZSAoYW5pbWF0aW9uKSB7XG4gIC8vIFx0XHRvcmllbnRhdGlvbiAqPSBhbmltYXRpb24ucmV2ZXJzZWQoKSB8fCAoYW5pbWF0aW9uLnJlcGVhdCgpICYmICEoYW5pbWF0aW9uLml0ZXJhdGlvbigpICYgMSkpID8gLTEgOiAxO1xuICAvLyBcdFx0YW5pbWF0aW9uID0gYW5pbWF0aW9uLnBhcmVudDtcbiAgLy8gXHR9XG4gIC8vIFx0cmV0dXJuIG9yaWVudGF0aW9uIDwgMDtcbiAgLy8gfVxuICA7XG5cbiAgX3Byb3RvLnRpbWVTY2FsZSA9IGZ1bmN0aW9uIHRpbWVTY2FsZSh2YWx1ZSwgc3VwcHJlc3NFdmVudHMpIHtcbiAgICBpZiAoIWFyZ3VtZW50cy5sZW5ndGgpIHtcbiAgICAgIHJldHVybiB0aGlzLl9ydHMgPT09IC1fdGlueU51bSA/IDAgOiB0aGlzLl9ydHM7IC8vIHJlY29yZGVkIHRpbWVTY2FsZS4gU3BlY2lhbCBjYXNlOiBpZiBzb21lb25lIGNhbGxzIHJldmVyc2UoKSBvbiBhbiBhbmltYXRpb24gd2l0aCB0aW1lU2NhbGUgb2YgMCwgd2UgYXNzaWduIGl0IC1fdGlueU51bSB0byByZW1lbWJlciBpdCdzIHJldmVyc2VkLlxuICAgIH1cblxuICAgIGlmICh0aGlzLl9ydHMgPT09IHZhbHVlKSB7XG4gICAgICByZXR1cm4gdGhpcztcbiAgICB9XG5cbiAgICB2YXIgdFRpbWUgPSB0aGlzLnBhcmVudCAmJiB0aGlzLl90cyA/IF9wYXJlbnRUb0NoaWxkVG90YWxUaW1lKHRoaXMucGFyZW50Ll90aW1lLCB0aGlzKSA6IHRoaXMuX3RUaW1lLFxuICAgICAgICAvLyBtYWtlIHN1cmUgdG8gZG8gdGhlIHBhcmVudFRvQ2hpbGRUb3RhbFRpbWUoKSBCRUZPUkUgc2V0dGluZyB0aGUgbmV3IF90cyBiZWNhdXNlIHRoZSBvbGQgb25lIG11c3QgYmUgdXNlZCBpbiB0aGF0IGNhbGN1bGF0aW9uLlxuICAgIHdhc1JldmVyc2VkID0gdGhpcy5fcnRzIDwgMDsgLy8gZnV0dXJlIGFkZGl0aW9uPyBVcCBzaWRlOiBmYXN0IGFuZCBtaW5pbWFsIGZpbGUgc2l6ZS4gRG93biBzaWRlOiBvbmx5IHdvcmtzIG9uIHRoaXMgYW5pbWF0aW9uOyBpZiBhIHRpbWVsaW5lIGlzIHJldmVyc2VkLCBmb3IgZXhhbXBsZSwgaXRzIGNoaWxkcmVucycgb25SZXZlcnNlIHdvdWxkbid0IGdldCBjYWxsZWQuXG4gICAgLy8oK3ZhbHVlIDwgMCAmJiB0aGlzLl9ydHMgPj0gMCkgJiYgX2NhbGxiYWNrKHRoaXMsIFwib25SZXZlcnNlXCIsIHRydWUpO1xuICAgIC8vIHByaW9yaXRpemUgcmVuZGVyaW5nIHdoZXJlIHRoZSBwYXJlbnQncyBwbGF5aGVhZCBsaW5lcyB1cCBpbnN0ZWFkIG9mIHRoaXMuX3RUaW1lIGJlY2F1c2UgdGhlcmUgY291bGQgYmUgYSB0d2VlbiB0aGF0J3MgYW5pbWF0aW5nIGFub3RoZXIgdHdlZW4ncyB0aW1lU2NhbGUgaW4gdGhlIHNhbWUgcmVuZGVyaW5nIGxvb3AgKHNhbWUgcGFyZW50KSwgdGh1cyBpZiB0aGUgdGltZVNjYWxlIHR3ZWVuIHJlbmRlcnMgZmlyc3QsIGl0IHdvdWxkIGFsdGVyIF9zdGFydCBCRUZPUkUgX3RUaW1lIHdhcyBzZXQgb24gdGhhdCB0aWNrIChpbiB0aGUgcmVuZGVyaW5nIGxvb3ApLCBlZmZlY3RpdmVseSBmcmVlemluZyBpdCB1bnRpbCB0aGUgdGltZVNjYWxlIHR3ZWVuIGZpbmlzaGVzLlxuXG4gICAgdGhpcy5fcnRzID0gK3ZhbHVlIHx8IDA7XG4gICAgdGhpcy5fdHMgPSB0aGlzLl9wcyB8fCB2YWx1ZSA9PT0gLV90aW55TnVtID8gMCA6IHRoaXMuX3J0czsgLy8gX3RzIGlzIHRoZSBmdW5jdGlvbmFsIHRpbWVTY2FsZSB3aGljaCB3b3VsZCBiZSAwIGlmIHRoZSBhbmltYXRpb24gaXMgcGF1c2VkLlxuXG4gICAgdmFyIHREdXIgPSB0aGlzLnRvdGFsRHVyYXRpb24oKTtcbiAgICBpZiAod2FzUmV2ZXJzZWQgIT09IHRoaXMuX3J0cyA8IDAgfHwgdFRpbWUgPiAwICYmIHRUaW1lIDwgdER1cikgdGhpcy50b3RhbFRpbWUoX2NsYW1wKC1NYXRoLmFicyh0aGlzLl9kZWxheSksIHREdXIsIHRUaW1lKSwgc3VwcHJlc3NFdmVudHMgIT09IGZhbHNlKTtcblxuICAgIF9zZXRFbmQodGhpcyk7IC8vIGlmIHBhcmVudC5zbW9vdGhDaGlsZFRpbWluZyB3YXMgZmFsc2UsIHRoZSBlbmQgdGltZSBkaWRuJ3QgZ2V0IHVwZGF0ZWQgaW4gdGhlIF9hbGlnblBsYXloZWFkKCkgbWV0aG9kLCBzbyBkbyBpdCBoZXJlLlxuXG5cbiAgICByZXR1cm4gX3JlY2FjaGVBbmNlc3RvcnModGhpcyk7XG4gIH07XG5cbiAgX3Byb3RvLnBhdXNlZCA9IGZ1bmN0aW9uIHBhdXNlZCh2YWx1ZSkge1xuICAgIGlmICghYXJndW1lbnRzLmxlbmd0aCkge1xuICAgICAgcmV0dXJuIHRoaXMuX3BzO1xuICAgIH0gLy8gcG9zc2libGUgZnV0dXJlIGFkZGl0aW9uIC0gaWYgYW4gYW5pbWF0aW9uIGlzIHJlbW92ZWQgZnJvbSBpdHMgcGFyZW50IGFuZCB0aGVuIC5yZXN0YXJ0KCkgb3IgLnBsYXkoKSBvciAucmVzdW1lKCkgaXMgY2FsbGVkLCBwZXJoYXBzIHdlIHNob3VsZCBmb3JjZSBpdCBiYWNrIGludG8gdGhlIGdsb2JhbFRpbWVsaW5lIGJ1dCBiZSBjYXJlZnVsIGJlY2F1c2Ugd2hhdCBpZiBpdCdzIGFscmVhZHkgYXQgaXRzIGVuZD8gV2UgZG9uJ3Qgd2FudCBpdCB0byBqdXN0IHBlcnNpc3QgZm9yZXZlciBhbmQgbm90IGdldCByZWxlYXNlZCBmb3IgR0MuXG4gICAgLy8gIXRoaXMucGFyZW50ICYmICF2YWx1ZSAmJiB0aGlzLl90VGltZSA8IHRoaXMuX3REdXIgJiYgdGhpcyAhPT0gX2dsb2JhbFRpbWVsaW5lICYmIF9nbG9iYWxUaW1lbGluZS5hZGQodGhpcyk7XG5cblxuICAgIGlmICh0aGlzLl9wcyAhPT0gdmFsdWUpIHtcbiAgICAgIHRoaXMuX3BzID0gdmFsdWU7XG5cbiAgICAgIGlmICh2YWx1ZSkge1xuICAgICAgICB0aGlzLl9wVGltZSA9IHRoaXMuX3RUaW1lIHx8IE1hdGgubWF4KC10aGlzLl9kZWxheSwgdGhpcy5yYXdUaW1lKCkpOyAvLyBpZiB0aGUgcGF1c2Ugb2NjdXJzIGR1cmluZyB0aGUgZGVsYXkgcGhhc2UsIG1ha2Ugc3VyZSB0aGF0J3MgZmFjdG9yZWQgaW4gd2hlbiByZXN1bWluZy5cblxuICAgICAgICB0aGlzLl90cyA9IHRoaXMuX2FjdCA9IDA7IC8vIF90cyBpcyB0aGUgZnVuY3Rpb25hbCB0aW1lU2NhbGUsIHNvIGEgcGF1c2VkIHR3ZWVuIHdvdWxkIGVmZmVjdGl2ZWx5IGhhdmUgYSB0aW1lU2NhbGUgb2YgMC4gV2UgcmVjb3JkIHRoZSBcInJlYWxcIiB0aW1lU2NhbGUgYXMgX3J0cyAocmVjb3JkZWQgdGltZSBzY2FsZSlcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIF93YWtlKCk7XG5cbiAgICAgICAgdGhpcy5fdHMgPSB0aGlzLl9ydHM7IC8vb25seSBkZWZlciB0byBfcFRpbWUgKHBhdXNlVGltZSkgaWYgdFRpbWUgaXMgemVyby4gUmVtZW1iZXIsIHNvbWVvbmUgY291bGQgcGF1c2UoKSBhbiBhbmltYXRpb24sIHRoZW4gc2NydWIgdGhlIHBsYXloZWFkIGFuZCByZXN1bWUoKS4gSWYgdGhlIHBhcmVudCBkb2Vzbid0IGhhdmUgc21vb3RoQ2hpbGRUaW1pbmcsIHdlIHJlbmRlciBhdCB0aGUgcmF3VGltZSgpIGJlY2F1c2UgdGhlIHN0YXJ0VGltZSB3b24ndCBnZXQgdXBkYXRlZC5cbiAgICAgICAgLy8gQXQgcHJvZ3Jlc3M9PT0xLCBudWRnZSBfdFRpbWUgc28gdGhlIHJlc3VtZSByZW5kZXIgcnVucyAoYXV0b1JlbW92ZUNoaWxkcmVuIC8gcHJvZ3Jlc3MoMSkucGF1c2UoKS5wbGF5KCkpLiBEb24ndCBzdXBwcmVzcyBpZiBhIG5ldmVyLXJlbmRlcmVkIHplcm8tZHVyYXRpb24gY2hpbGQgKGUuZy4gZGVsYXllZENhbGwoMCkgc2NoZWR1bGVkIHdoaWxlIGlkbGUpIHNpdHMgb24gdGhlIHBsYXloZWFkIFx1MjAxNCBzdXBwcmVzcyB3b3VsZCBjb21wbGV0ZSBpdCBzaWxlbnRseSBhbmQgaXQgd291bGQgbmV2ZXIgZmlyZS5cblxuICAgICAgICB2YXIgdFRpbWUgPSB0aGlzLnBhcmVudCAmJiAhdGhpcy5wYXJlbnQuc21vb3RoQ2hpbGRUaW1pbmcgPyB0aGlzLnJhd1RpbWUoKSA6IHRoaXMuX3RUaW1lIHx8IHRoaXMuX3BUaW1lLFxuICAgICAgICAgICAgc3VwcHJlc3MgPSB0aGlzLnByb2dyZXNzKCkgPT09IDEgJiYgTWF0aC5hYnModGhpcy5felRpbWUpICE9PSBfdGlueU51bSxcbiAgICAgICAgICAgIGNoaWxkO1xuXG4gICAgICAgIGlmIChzdXBwcmVzcykge1xuICAgICAgICAgIHRoaXMuX3RUaW1lIC09IF90aW55TnVtO1xuICAgICAgICAgIGNoaWxkID0gdGhpcy5fZmlyc3Q7XG5cbiAgICAgICAgICB3aGlsZSAoY2hpbGQpIHtcbiAgICAgICAgICAgIGlmICghY2hpbGQuX2R1ciAmJiBjaGlsZC5felRpbWUgPCAwICYmIGNoaWxkLl90cyAmJiBjaGlsZC5fc3RhcnQgPD0gdFRpbWUgKyBfdGlueU51bSkge1xuICAgICAgICAgICAgICBzdXBwcmVzcyA9IGZhbHNlO1xuICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY2hpbGQgPSBjaGlsZC5fbmV4dDtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICB0aGlzLnRvdGFsVGltZSh0VGltZSwgc3VwcHJlc3MpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiB0aGlzO1xuICB9O1xuXG4gIF9wcm90by5zdGFydFRpbWUgPSBmdW5jdGlvbiBzdGFydFRpbWUodmFsdWUpIHtcbiAgICBpZiAoYXJndW1lbnRzLmxlbmd0aCkge1xuICAgICAgdGhpcy5fc3RhcnQgPSBfcm91bmRQcmVjaXNlKHZhbHVlKTtcbiAgICAgIHZhciBwYXJlbnQgPSB0aGlzLnBhcmVudCB8fCB0aGlzLl9kcDtcbiAgICAgIHBhcmVudCAmJiAocGFyZW50Ll9zb3J0IHx8ICF0aGlzLnBhcmVudCkgJiYgX2FkZFRvVGltZWxpbmUocGFyZW50LCB0aGlzLCB0aGlzLl9zdGFydCAtIHRoaXMuX2RlbGF5KTtcbiAgICAgIHJldHVybiB0aGlzO1xuICAgIH1cblxuICAgIHJldHVybiB0aGlzLl9zdGFydDtcbiAgfTtcblxuICBfcHJvdG8uZW5kVGltZSA9IGZ1bmN0aW9uIGVuZFRpbWUoaW5jbHVkZVJlcGVhdHMpIHtcbiAgICByZXR1cm4gdGhpcy5fc3RhcnQgKyAoX2lzTm90RmFsc2UoaW5jbHVkZVJlcGVhdHMpID8gdGhpcy50b3RhbER1cmF0aW9uKCkgOiB0aGlzLmR1cmF0aW9uKCkpIC8gTWF0aC5hYnModGhpcy5fdHMgfHwgMSk7XG4gIH07XG5cbiAgX3Byb3RvLnJhd1RpbWUgPSBmdW5jdGlvbiByYXdUaW1lKHdyYXBSZXBlYXRzKSB7XG4gICAgdmFyIHBhcmVudCA9IHRoaXMucGFyZW50IHx8IHRoaXMuX2RwOyAvLyBfZHAgPSBkZXRhY2hlZCBwYXJlbnRcblxuICAgIHJldHVybiAhcGFyZW50ID8gdGhpcy5fdFRpbWUgOiB3cmFwUmVwZWF0cyAmJiAoIXRoaXMuX3RzIHx8IHRoaXMuX3JlcGVhdCAmJiB0aGlzLl90aW1lICYmIHRoaXMudG90YWxQcm9ncmVzcygpIDwgMSkgPyB0aGlzLl90VGltZSAlICh0aGlzLl9kdXIgKyB0aGlzLl9yRGVsYXkpIDogIXRoaXMuX3RzID8gdGhpcy5fdFRpbWUgOiBfcGFyZW50VG9DaGlsZFRvdGFsVGltZShwYXJlbnQucmF3VGltZSh3cmFwUmVwZWF0cyksIHRoaXMpO1xuICB9O1xuXG4gIF9wcm90by5yZXZlcnQgPSBmdW5jdGlvbiByZXZlcnQoY29uZmlnKSB7XG4gICAgaWYgKGNvbmZpZyA9PT0gdm9pZCAwKSB7XG4gICAgICBjb25maWcgPSBfcmV2ZXJ0Q29uZmlnO1xuICAgIH1cblxuICAgIHZhciBwcmV2SXNSZXZlcnRpbmcgPSBfcmV2ZXJ0aW5nO1xuICAgIF9yZXZlcnRpbmcgPSBjb25maWc7XG5cbiAgICBpZiAoX2lzUmV2ZXJ0V29ydGh5KHRoaXMpKSB7XG4gICAgICB0aGlzLnRpbWVsaW5lICYmIHRoaXMudGltZWxpbmUucmV2ZXJ0KGNvbmZpZyk7XG4gICAgICB0aGlzLnRvdGFsVGltZSgtMC4wMSwgY29uZmlnLnN1cHByZXNzRXZlbnRzKTtcbiAgICB9XG5cbiAgICB0aGlzLmRhdGEgIT09IFwibmVzdGVkXCIgJiYgY29uZmlnLmtpbGwgIT09IGZhbHNlICYmIHRoaXMua2lsbCgpO1xuICAgIF9yZXZlcnRpbmcgPSBwcmV2SXNSZXZlcnRpbmc7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvLmdsb2JhbFRpbWUgPSBmdW5jdGlvbiBnbG9iYWxUaW1lKHJhd1RpbWUpIHtcbiAgICB2YXIgYW5pbWF0aW9uID0gdGhpcyxcbiAgICAgICAgdGltZSA9IGFyZ3VtZW50cy5sZW5ndGggPyByYXdUaW1lIDogYW5pbWF0aW9uLnJhd1RpbWUoKTtcblxuICAgIHdoaWxlIChhbmltYXRpb24pIHtcbiAgICAgIHRpbWUgPSBhbmltYXRpb24uX3N0YXJ0ICsgdGltZSAvIChNYXRoLmFicyhhbmltYXRpb24uX3RzKSB8fCAxKTtcbiAgICAgIGFuaW1hdGlvbiA9IGFuaW1hdGlvbi5fZHA7XG4gICAgfVxuXG4gICAgcmV0dXJuICF0aGlzLnBhcmVudCAmJiB0aGlzLl9zYXQgPyB0aGlzLl9zYXQuZ2xvYmFsVGltZShyYXdUaW1lKSA6IHRpbWU7IC8vIHRoZSBfc3RhcnRBdCB0d2VlbnMgZm9yIC5mcm9tVG8oKSBhbmQgLmZyb20oKSB0aGF0IGhhdmUgaW1tZWRpYXRlUmVuZGVyIHNob3VsZCBhbHdheXMgYmUgRklSU1QgaW4gdGhlIHRpbWVsaW5lIChpbXBvcnRhbnQgZm9yIGNvbnRleHQucmV2ZXJ0KCkpLiBcIl9zYXRcIiBzdGFuZHMgZm9yIF9zdGFydEF0VHdlZW4sIHJlZmVycmluZyB0byB0aGUgcGFyZW50IHR3ZWVuIHRoYXQgY3JlYXRlZCB0aGUgX3N0YXJ0QXQuIFdlIG11c3QgZGlzY2VybiBpZiB0aGF0IHR3ZWVuIGhhZCBpbW1lZGlhdGVSZW5kZXIgc28gdGhhdCB3ZSBjYW4ga25vdyB3aGV0aGVyIG9yIG5vdCB0byBwcmlvcml0aXplIGl0IGluIHJldmVydCgpLlxuICB9O1xuXG4gIF9wcm90by5yZXBlYXQgPSBmdW5jdGlvbiByZXBlYXQodmFsdWUpIHtcbiAgICBpZiAoYXJndW1lbnRzLmxlbmd0aCkge1xuICAgICAgdGhpcy5fcmVwZWF0ID0gdmFsdWUgPT09IEluZmluaXR5ID8gLTIgOiB2YWx1ZTtcbiAgICAgIHJldHVybiBfb25VcGRhdGVUb3RhbER1cmF0aW9uKHRoaXMpO1xuICAgIH1cblxuICAgIHJldHVybiB0aGlzLl9yZXBlYXQgPT09IC0yID8gSW5maW5pdHkgOiB0aGlzLl9yZXBlYXQ7XG4gIH07XG5cbiAgX3Byb3RvLnJlcGVhdERlbGF5ID0gZnVuY3Rpb24gcmVwZWF0RGVsYXkodmFsdWUpIHtcbiAgICBpZiAoYXJndW1lbnRzLmxlbmd0aCkge1xuICAgICAgdmFyIHRpbWUgPSB0aGlzLl90aW1lO1xuICAgICAgdGhpcy5fckRlbGF5ID0gdmFsdWU7XG5cbiAgICAgIF9vblVwZGF0ZVRvdGFsRHVyYXRpb24odGhpcyk7XG5cbiAgICAgIHJldHVybiB0aW1lID8gdGhpcy50aW1lKHRpbWUpIDogdGhpcztcbiAgICB9XG5cbiAgICByZXR1cm4gdGhpcy5fckRlbGF5O1xuICB9O1xuXG4gIF9wcm90by55b3lvID0gZnVuY3Rpb24geW95byh2YWx1ZSkge1xuICAgIGlmIChhcmd1bWVudHMubGVuZ3RoKSB7XG4gICAgICB0aGlzLl95b3lvID0gdmFsdWU7XG4gICAgICByZXR1cm4gdGhpcztcbiAgICB9XG5cbiAgICByZXR1cm4gdGhpcy5feW95bztcbiAgfTtcblxuICBfcHJvdG8uc2VlayA9IGZ1bmN0aW9uIHNlZWsocG9zaXRpb24sIHN1cHByZXNzRXZlbnRzKSB7XG4gICAgcmV0dXJuIHRoaXMudG90YWxUaW1lKF9wYXJzZVBvc2l0aW9uKHRoaXMsIHBvc2l0aW9uKSwgX2lzTm90RmFsc2Uoc3VwcHJlc3NFdmVudHMpKTtcbiAgfTtcblxuICBfcHJvdG8ucmVzdGFydCA9IGZ1bmN0aW9uIHJlc3RhcnQoaW5jbHVkZURlbGF5LCBzdXBwcmVzc0V2ZW50cykge1xuICAgIHRoaXMucGxheSgpLnRvdGFsVGltZShpbmNsdWRlRGVsYXkgPyAtdGhpcy5fZGVsYXkgOiAwLCBfaXNOb3RGYWxzZShzdXBwcmVzc0V2ZW50cykpO1xuICAgIHRoaXMuX2R1ciB8fCAodGhpcy5felRpbWUgPSAtX3RpbnlOdW0pOyAvLyBlbnN1cmVzIG9uQ29tcGxldGUgZmlyZXMgb24gYSB6ZXJvLWR1cmF0aW9uIGFuaW1hdGlvbiB0aGF0IGdldHMgcmVzdGFydGVkLlxuXG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvLnBsYXkgPSBmdW5jdGlvbiBwbGF5KGZyb20sIHN1cHByZXNzRXZlbnRzKSB7XG4gICAgZnJvbSAhPSBudWxsICYmIHRoaXMuc2Vlayhmcm9tLCBzdXBwcmVzc0V2ZW50cyk7XG4gICAgcmV0dXJuIHRoaXMucmV2ZXJzZWQoZmFsc2UpLnBhdXNlZChmYWxzZSk7XG4gIH07XG5cbiAgX3Byb3RvLnJldmVyc2UgPSBmdW5jdGlvbiByZXZlcnNlKGZyb20sIHN1cHByZXNzRXZlbnRzKSB7XG4gICAgZnJvbSAhPSBudWxsICYmIHRoaXMuc2Vlayhmcm9tIHx8IHRoaXMudG90YWxEdXJhdGlvbigpLCBzdXBwcmVzc0V2ZW50cyk7XG4gICAgcmV0dXJuIHRoaXMucmV2ZXJzZWQodHJ1ZSkucGF1c2VkKGZhbHNlKTtcbiAgfTtcblxuICBfcHJvdG8ucGF1c2UgPSBmdW5jdGlvbiBwYXVzZShhdFRpbWUsIHN1cHByZXNzRXZlbnRzKSB7XG4gICAgYXRUaW1lICE9IG51bGwgJiYgdGhpcy5zZWVrKGF0VGltZSwgc3VwcHJlc3NFdmVudHMpO1xuICAgIHJldHVybiB0aGlzLnBhdXNlZCh0cnVlKTtcbiAgfTtcblxuICBfcHJvdG8ucmVzdW1lID0gZnVuY3Rpb24gcmVzdW1lKCkge1xuICAgIHJldHVybiB0aGlzLnBhdXNlZChmYWxzZSk7XG4gIH07XG5cbiAgX3Byb3RvLnJldmVyc2VkID0gZnVuY3Rpb24gcmV2ZXJzZWQodmFsdWUpIHtcbiAgICBpZiAoYXJndW1lbnRzLmxlbmd0aCkge1xuICAgICAgISF2YWx1ZSAhPT0gdGhpcy5yZXZlcnNlZCgpICYmIHRoaXMudGltZVNjYWxlKC10aGlzLl9ydHMgfHwgKHZhbHVlID8gLV90aW55TnVtIDogMCkpOyAvLyBpbiBjYXNlIHRpbWVTY2FsZSBpcyB6ZXJvLCByZXZlcnNpbmcgd291bGQgaGF2ZSBubyBlZmZlY3Qgc28gd2UgdXNlIF90aW55TnVtLlxuXG4gICAgICByZXR1cm4gdGhpcztcbiAgICB9XG5cbiAgICByZXR1cm4gdGhpcy5fcnRzIDwgMDtcbiAgfTtcblxuICBfcHJvdG8uaW52YWxpZGF0ZSA9IGZ1bmN0aW9uIGludmFsaWRhdGUoKSB7XG4gICAgdGhpcy5faW5pdHRlZCA9IHRoaXMuX2FjdCA9IDA7XG4gICAgdGhpcy5felRpbWUgPSAtX3RpbnlOdW07XG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvLmlzQWN0aXZlID0gZnVuY3Rpb24gaXNBY3RpdmUoKSB7XG4gICAgdmFyIHBhcmVudCA9IHRoaXMucGFyZW50IHx8IHRoaXMuX2RwLFxuICAgICAgICBzdGFydCA9IHRoaXMuX3N0YXJ0LFxuICAgICAgICByYXdUaW1lO1xuICAgIHJldHVybiAhISghcGFyZW50IHx8IHRoaXMuX3RzICYmIHRoaXMuX2luaXR0ZWQgJiYgcGFyZW50LmlzQWN0aXZlKCkgJiYgKHJhd1RpbWUgPSBwYXJlbnQucmF3VGltZSh0cnVlKSkgPj0gc3RhcnQgJiYgcmF3VGltZSA8IHRoaXMuZW5kVGltZSh0cnVlKSAtIF90aW55TnVtKTtcbiAgfTtcblxuICBfcHJvdG8uZXZlbnRDYWxsYmFjayA9IGZ1bmN0aW9uIGV2ZW50Q2FsbGJhY2sodHlwZSwgY2FsbGJhY2ssIHBhcmFtcykge1xuICAgIHZhciB2YXJzID0gdGhpcy52YXJzO1xuXG4gICAgaWYgKGFyZ3VtZW50cy5sZW5ndGggPiAxKSB7XG4gICAgICBpZiAoIWNhbGxiYWNrKSB7XG4gICAgICAgIGRlbGV0ZSB2YXJzW3R5cGVdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdmFyc1t0eXBlXSA9IGNhbGxiYWNrO1xuICAgICAgICBwYXJhbXMgJiYgKHZhcnNbdHlwZSArIFwiUGFyYW1zXCJdID0gcGFyYW1zKTtcbiAgICAgICAgdHlwZSA9PT0gXCJvblVwZGF0ZVwiICYmICh0aGlzLl9vblVwZGF0ZSA9IGNhbGxiYWNrKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHRoaXM7XG4gICAgfVxuXG4gICAgcmV0dXJuIHZhcnNbdHlwZV07XG4gIH07XG5cbiAgX3Byb3RvLnRoZW4gPSBmdW5jdGlvbiB0aGVuKG9uRnVsZmlsbGVkKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzLFxuICAgICAgICBwcmV2UHJvbSA9IHNlbGYuX3Byb207XG4gICAgcmV0dXJuIG5ldyBQcm9taXNlKGZ1bmN0aW9uIChyZXNvbHZlKSB7XG4gICAgICB2YXIgZiA9IF9pc0Z1bmN0aW9uKG9uRnVsZmlsbGVkKSA/IG9uRnVsZmlsbGVkIDogX3Bhc3NUaHJvdWdoLFxuICAgICAgICAgIF9yZXNvbHZlID0gZnVuY3Rpb24gX3Jlc29sdmUoKSB7XG4gICAgICAgIHZhciBfdGhlbiA9IHNlbGYudGhlbjtcbiAgICAgICAgc2VsZi50aGVuID0gbnVsbDsgLy8gdGVtcG9yYXJpbHkgbnVsbCB0aGUgdGhlbigpIG1ldGhvZCB0byBhdm9pZCBhbiBpbmZpbml0ZSBsb29wIChzZWUgaHR0cHM6Ly9naXRodWIuY29tL2dyZWVuc29jay9HU0FQL2lzc3Vlcy8zMjIpXG5cbiAgICAgICAgcHJldlByb20gJiYgcHJldlByb20oKTtcbiAgICAgICAgX2lzRnVuY3Rpb24oZikgJiYgKGYgPSBmKHNlbGYpKSAmJiAoZi50aGVuIHx8IGYgPT09IHNlbGYpICYmIChzZWxmLnRoZW4gPSBfdGhlbik7XG4gICAgICAgIHJlc29sdmUoZik7XG4gICAgICAgIHNlbGYudGhlbiA9IF90aGVuO1xuICAgICAgfTtcblxuICAgICAgaWYgKHNlbGYuX2luaXR0ZWQgJiYgc2VsZi50b3RhbFByb2dyZXNzKCkgPT09IDEgJiYgc2VsZi5fdHMgPj0gMCB8fCAhc2VsZi5fdFRpbWUgJiYgc2VsZi5fdHMgPCAwKSB7XG4gICAgICAgIF9yZXNvbHZlKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzZWxmLl9wcm9tID0gX3Jlc29sdmU7XG4gICAgICB9XG4gICAgfSk7XG4gIH07XG5cbiAgX3Byb3RvLmtpbGwgPSBmdW5jdGlvbiBraWxsKCkge1xuICAgIF9pbnRlcnJ1cHQodGhpcyk7XG4gIH07XG5cbiAgcmV0dXJuIEFuaW1hdGlvbjtcbn0oKTtcblxuX3NldERlZmF1bHRzKEFuaW1hdGlvbi5wcm90b3R5cGUsIHtcbiAgX3RpbWU6IDAsXG4gIF9zdGFydDogMCxcbiAgX2VuZDogMCxcbiAgX3RUaW1lOiAwLFxuICBfdER1cjogMCxcbiAgX2RpcnR5OiAwLFxuICBfcmVwZWF0OiAwLFxuICBfeW95bzogZmFsc2UsXG4gIHBhcmVudDogbnVsbCxcbiAgX2luaXR0ZWQ6IGZhbHNlLFxuICBfckRlbGF5OiAwLFxuICBfdHM6IDEsXG4gIF9kcDogMCxcbiAgcmF0aW86IDAsXG4gIF96VGltZTogLV90aW55TnVtLFxuICBfcHJvbTogMCxcbiAgX3BzOiBmYWxzZSxcbiAgX3J0czogMVxufSk7XG4vKlxuICogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICogVElNRUxJTkVcbiAqIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbiAqL1xuXG5cbmV4cG9ydCB2YXIgVGltZWxpbmUgPSAvKiNfX1BVUkVfXyovZnVuY3Rpb24gKF9BbmltYXRpb24pIHtcbiAgX2luaGVyaXRzTG9vc2UoVGltZWxpbmUsIF9BbmltYXRpb24pO1xuXG4gIGZ1bmN0aW9uIFRpbWVsaW5lKHZhcnMsIHBvc2l0aW9uKSB7XG4gICAgdmFyIF90aGlzO1xuXG4gICAgaWYgKHZhcnMgPT09IHZvaWQgMCkge1xuICAgICAgdmFycyA9IHt9O1xuICAgIH1cblxuICAgIF90aGlzID0gX0FuaW1hdGlvbi5jYWxsKHRoaXMsIHZhcnMpIHx8IHRoaXM7XG4gICAgX3RoaXMubGFiZWxzID0ge307XG4gICAgX3RoaXMuc21vb3RoQ2hpbGRUaW1pbmcgPSAhIXZhcnMuc21vb3RoQ2hpbGRUaW1pbmc7XG4gICAgX3RoaXMuYXV0b1JlbW92ZUNoaWxkcmVuID0gISF2YXJzLmF1dG9SZW1vdmVDaGlsZHJlbjtcbiAgICBfdGhpcy5fc29ydCA9IF9pc05vdEZhbHNlKHZhcnMuc29ydENoaWxkcmVuKTtcbiAgICBfZ2xvYmFsVGltZWxpbmUgJiYgX2FkZFRvVGltZWxpbmUodmFycy5wYXJlbnQgfHwgX2dsb2JhbFRpbWVsaW5lLCBfYXNzZXJ0VGhpc0luaXRpYWxpemVkKF90aGlzKSwgcG9zaXRpb24pO1xuICAgIHZhcnMucmV2ZXJzZWQgJiYgX3RoaXMucmV2ZXJzZSgpO1xuICAgIHZhcnMucGF1c2VkICYmIF90aGlzLnBhdXNlZCh0cnVlKTtcbiAgICB2YXJzLnNjcm9sbFRyaWdnZXIgJiYgX3Njcm9sbFRyaWdnZXIoX2Fzc2VydFRoaXNJbml0aWFsaXplZChfdGhpcyksIHZhcnMuc2Nyb2xsVHJpZ2dlcik7XG4gICAgcmV0dXJuIF90aGlzO1xuICB9XG5cbiAgdmFyIF9wcm90bzIgPSBUaW1lbGluZS5wcm90b3R5cGU7XG5cbiAgX3Byb3RvMi50byA9IGZ1bmN0aW9uIHRvKHRhcmdldHMsIHZhcnMsIHBvc2l0aW9uKSB7XG4gICAgX2NyZWF0ZVR3ZWVuVHlwZSgwLCBhcmd1bWVudHMsIHRoaXMpO1xuXG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvMi5mcm9tID0gZnVuY3Rpb24gZnJvbSh0YXJnZXRzLCB2YXJzLCBwb3NpdGlvbikge1xuICAgIF9jcmVhdGVUd2VlblR5cGUoMSwgYXJndW1lbnRzLCB0aGlzKTtcblxuICAgIHJldHVybiB0aGlzO1xuICB9O1xuXG4gIF9wcm90bzIuZnJvbVRvID0gZnVuY3Rpb24gZnJvbVRvKHRhcmdldHMsIGZyb21WYXJzLCB0b1ZhcnMsIHBvc2l0aW9uKSB7XG4gICAgX2NyZWF0ZVR3ZWVuVHlwZSgyLCBhcmd1bWVudHMsIHRoaXMpO1xuXG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvMi5zZXQgPSBmdW5jdGlvbiBzZXQodGFyZ2V0cywgdmFycywgcG9zaXRpb24pIHtcbiAgICB2YXJzLmR1cmF0aW9uID0gMDtcbiAgICB2YXJzLnBhcmVudCA9IHRoaXM7XG4gICAgX2luaGVyaXREZWZhdWx0cyh2YXJzKS5yZXBlYXREZWxheSB8fCAodmFycy5yZXBlYXQgPSAwKTtcbiAgICB2YXJzLmltbWVkaWF0ZVJlbmRlciA9ICEhdmFycy5pbW1lZGlhdGVSZW5kZXI7XG4gICAgbmV3IFR3ZWVuKHRhcmdldHMsIHZhcnMsIF9wYXJzZVBvc2l0aW9uKHRoaXMsIHBvc2l0aW9uKSwgMSk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvMi5jYWxsID0gZnVuY3Rpb24gY2FsbChjYWxsYmFjaywgcGFyYW1zLCBwb3NpdGlvbikge1xuICAgIHJldHVybiBfYWRkVG9UaW1lbGluZSh0aGlzLCBUd2Vlbi5kZWxheWVkQ2FsbCgwLCBjYWxsYmFjaywgcGFyYW1zKSwgcG9zaXRpb24pO1xuICB9IC8vT05MWSBmb3IgYmFja3dhcmQgY29tcGF0aWJpbGl0eSEgTWF5YmUgZGVsZXRlP1xuICA7XG5cbiAgX3Byb3RvMi5zdGFnZ2VyVG8gPSBmdW5jdGlvbiBzdGFnZ2VyVG8odGFyZ2V0cywgZHVyYXRpb24sIHZhcnMsIHN0YWdnZXIsIHBvc2l0aW9uLCBvbkNvbXBsZXRlQWxsLCBvbkNvbXBsZXRlQWxsUGFyYW1zKSB7XG4gICAgdmFycy5kdXJhdGlvbiA9IGR1cmF0aW9uO1xuICAgIHZhcnMuc3RhZ2dlciA9IHZhcnMuc3RhZ2dlciB8fCBzdGFnZ2VyO1xuICAgIHZhcnMub25Db21wbGV0ZSA9IG9uQ29tcGxldGVBbGw7XG4gICAgdmFycy5vbkNvbXBsZXRlUGFyYW1zID0gb25Db21wbGV0ZUFsbFBhcmFtcztcbiAgICB2YXJzLnBhcmVudCA9IHRoaXM7XG4gICAgbmV3IFR3ZWVuKHRhcmdldHMsIHZhcnMsIF9wYXJzZVBvc2l0aW9uKHRoaXMsIHBvc2l0aW9uKSk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvMi5zdGFnZ2VyRnJvbSA9IGZ1bmN0aW9uIHN0YWdnZXJGcm9tKHRhcmdldHMsIGR1cmF0aW9uLCB2YXJzLCBzdGFnZ2VyLCBwb3NpdGlvbiwgb25Db21wbGV0ZUFsbCwgb25Db21wbGV0ZUFsbFBhcmFtcykge1xuICAgIHZhcnMucnVuQmFja3dhcmRzID0gMTtcbiAgICBfaW5oZXJpdERlZmF1bHRzKHZhcnMpLmltbWVkaWF0ZVJlbmRlciA9IF9pc05vdEZhbHNlKHZhcnMuaW1tZWRpYXRlUmVuZGVyKTtcbiAgICByZXR1cm4gdGhpcy5zdGFnZ2VyVG8odGFyZ2V0cywgZHVyYXRpb24sIHZhcnMsIHN0YWdnZXIsIHBvc2l0aW9uLCBvbkNvbXBsZXRlQWxsLCBvbkNvbXBsZXRlQWxsUGFyYW1zKTtcbiAgfTtcblxuICBfcHJvdG8yLnN0YWdnZXJGcm9tVG8gPSBmdW5jdGlvbiBzdGFnZ2VyRnJvbVRvKHRhcmdldHMsIGR1cmF0aW9uLCBmcm9tVmFycywgdG9WYXJzLCBzdGFnZ2VyLCBwb3NpdGlvbiwgb25Db21wbGV0ZUFsbCwgb25Db21wbGV0ZUFsbFBhcmFtcykge1xuICAgIHRvVmFycy5zdGFydEF0ID0gZnJvbVZhcnM7XG4gICAgX2luaGVyaXREZWZhdWx0cyh0b1ZhcnMpLmltbWVkaWF0ZVJlbmRlciA9IF9pc05vdEZhbHNlKHRvVmFycy5pbW1lZGlhdGVSZW5kZXIpO1xuICAgIHJldHVybiB0aGlzLnN0YWdnZXJUbyh0YXJnZXRzLCBkdXJhdGlvbiwgdG9WYXJzLCBzdGFnZ2VyLCBwb3NpdGlvbiwgb25Db21wbGV0ZUFsbCwgb25Db21wbGV0ZUFsbFBhcmFtcyk7XG4gIH07XG5cbiAgX3Byb3RvMi5yZW5kZXIgPSBmdW5jdGlvbiByZW5kZXIodG90YWxUaW1lLCBzdXBwcmVzc0V2ZW50cywgZm9yY2UpIHtcbiAgICB2YXIgcHJldlRpbWUgPSB0aGlzLl90aW1lLFxuICAgICAgICB0RHVyID0gdGhpcy5fZGlydHkgPyB0aGlzLnRvdGFsRHVyYXRpb24oKSA6IHRoaXMuX3REdXIsXG4gICAgICAgIGR1ciA9IHRoaXMuX2R1cixcbiAgICAgICAgdFRpbWUgPSB0b3RhbFRpbWUgPD0gMCA/IDAgOiBfcm91bmRQcmVjaXNlKHRvdGFsVGltZSksXG4gICAgICAgIC8vIGlmIGEgcGF1c2VkIHRpbWVsaW5lIGlzIHJlc3VtZWQgKG9yIGl0cyBfc3RhcnQgaXMgdXBkYXRlZCBmb3IgYW5vdGhlciByZWFzb24uLi53aGljaCByb3VuZHMgaXQpLCB0aGF0IGNvdWxkIHJlc3VsdCBpbiB0aGUgcGxheWhlYWQgc2hpZnRpbmcgYSAqKnRpbnkqKiBhbW91bnQgYW5kIGEgemVyby1kdXJhdGlvbiBjaGlsZCBhdCB0aGF0IHNwb3QgbWF5IGdldCByZW5kZXJlZCBhdCBhIGRpZmZlcmVudCByYXRpbywgbGlrZSBpdHMgdG90YWxUaW1lIGluIHJlbmRlcigpIG1heSBiZSAxZS0xNyBpbnN0ZWFkIG9mIDAsIGZvciBleGFtcGxlLlxuICAgIGNyb3NzaW5nU3RhcnQgPSB0aGlzLl96VGltZSA8IDAgIT09IHRvdGFsVGltZSA8IDAgJiYgKHRoaXMuX2luaXR0ZWQgfHwgIWR1ciksXG4gICAgICAgIHRpbWUsXG4gICAgICAgIGNoaWxkLFxuICAgICAgICBuZXh0LFxuICAgICAgICBpdGVyYXRpb24sXG4gICAgICAgIGN5Y2xlRHVyYXRpb24sXG4gICAgICAgIHByZXZQYXVzZWQsXG4gICAgICAgIHBhdXNlVHdlZW4sXG4gICAgICAgIHRpbWVTY2FsZSxcbiAgICAgICAgcHJldlN0YXJ0LFxuICAgICAgICBwcmV2SXRlcmF0aW9uLFxuICAgICAgICB5b3lvLFxuICAgICAgICBpc1lveW87XG4gICAgdGhpcyAhPT0gX2dsb2JhbFRpbWVsaW5lICYmIHRUaW1lID4gdER1ciAmJiB0b3RhbFRpbWUgPj0gMCAmJiAodFRpbWUgPSB0RHVyKTtcblxuICAgIGlmICh0VGltZSAhPT0gdGhpcy5fdFRpbWUgfHwgZm9yY2UgfHwgY3Jvc3NpbmdTdGFydCkge1xuICAgICAgaWYgKHByZXZUaW1lICE9PSB0aGlzLl90aW1lICYmIGR1cikge1xuICAgICAgICAvL2lmIHRvdGFsRHVyYXRpb24oKSBmaW5kcyBhIGNoaWxkIHdpdGggYSBuZWdhdGl2ZSBzdGFydFRpbWUgYW5kIHNtb290aENoaWxkVGltaW5nIGlzIHRydWUsIHRoaW5ncyBnZXQgc2hpZnRlZCBhcm91bmQgaW50ZXJuYWxseSBzbyB3ZSBuZWVkIHRvIGFkanVzdCB0aGUgdGltZSBhY2NvcmRpbmdseS4gRm9yIGV4YW1wbGUsIGlmIGEgdHdlZW4gc3RhcnRzIGF0IC0zMCB3ZSBtdXN0IHNoaWZ0IEVWRVJZVEhJTkcgZm9yd2FyZCAzMCBzZWNvbmRzIGFuZCBtb3ZlIHRoaXMgdGltZWxpbmUncyBzdGFydFRpbWUgYmFja3dhcmQgYnkgMzAgc2Vjb25kcyBzbyB0aGF0IHRoaW5ncyBhbGlnbiB3aXRoIHRoZSBwbGF5aGVhZCAobm8ganVtcCkuXG4gICAgICAgIHRUaW1lICs9IHRoaXMuX3RpbWUgLSBwcmV2VGltZTtcbiAgICAgICAgdG90YWxUaW1lICs9IHRoaXMuX3RpbWUgLSBwcmV2VGltZTtcbiAgICAgIH1cblxuICAgICAgdGltZSA9IHRUaW1lO1xuICAgICAgcHJldlN0YXJ0ID0gdGhpcy5fc3RhcnQ7XG4gICAgICB0aW1lU2NhbGUgPSB0aGlzLl90cztcbiAgICAgIHByZXZQYXVzZWQgPSAhdGltZVNjYWxlO1xuXG4gICAgICBpZiAoY3Jvc3NpbmdTdGFydCkge1xuICAgICAgICBkdXIgfHwgKHByZXZUaW1lID0gdGhpcy5felRpbWUpOyAvL3doZW4gdGhlIHBsYXloZWFkIGFycml2ZXMgYXQgRVhBQ1RMWSB0aW1lIDAgKHJpZ2h0IG9uIHRvcCkgb2YgYSB6ZXJvLWR1cmF0aW9uIHRpbWVsaW5lLCB3ZSBuZWVkIHRvIGRpc2Nlcm4gaWYgZXZlbnRzIGFyZSBzdXBwcmVzc2VkIHNvIHRoYXQgd2hlbiB0aGUgcGxheWhlYWQgbW92ZXMgYWdhaW4gKG5leHQgdGltZSksIGl0J2xsIHRyaWdnZXIgdGhlIGNhbGxiYWNrLiBJZiBldmVudHMgYXJlIE5PVCBzdXBwcmVzc2VkLCBvYnZpb3VzbHkgdGhlIGNhbGxiYWNrIHdvdWxkIGJlIHRyaWdnZXJlZCBpbiB0aGlzIHJlbmRlci4gQmFzaWNhbGx5LCB0aGUgY2FsbGJhY2sgc2hvdWxkIGZpcmUgZWl0aGVyIHdoZW4gdGhlIHBsYXloZWFkIEFSUklWRVMgb3IgTEVBVkVTIHRoaXMgZXhhY3Qgc3BvdCwgbm90IGJvdGguIEltYWdpbmUgZG9pbmcgYSB0aW1lbGluZS5zZWVrKDApIGFuZCB0aGVyZSdzIGEgY2FsbGJhY2sgdGhhdCBzaXRzIGF0IDAuIFNpbmNlIGV2ZW50cyBhcmUgc3VwcHJlc3NlZCBvbiB0aGF0IHNlZWsoKSBieSBkZWZhdWx0LCBub3RoaW5nIHdpbGwgZmlyZSwgYnV0IHdoZW4gdGhlIHBsYXloZWFkIG1vdmVzIG9mZiBvZiB0aGF0IHBvc2l0aW9uLCB0aGUgY2FsbGJhY2sgc2hvdWxkIGZpcmUuIFRoaXMgYmVoYXZpb3IgaXMgd2hhdCBwZW9wbGUgaW50dWl0aXZlbHkgZXhwZWN0LlxuXG4gICAgICAgICh0b3RhbFRpbWUgfHwgIXN1cHByZXNzRXZlbnRzKSAmJiAodGhpcy5felRpbWUgPSB0b3RhbFRpbWUpO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5fcmVwZWF0KSB7XG4gICAgICAgIC8vYWRqdXN0IHRoZSB0aW1lIGZvciByZXBlYXRzIGFuZCB5b3lvc1xuICAgICAgICB5b3lvID0gdGhpcy5feW95bztcbiAgICAgICAgY3ljbGVEdXJhdGlvbiA9IGR1ciArIHRoaXMuX3JEZWxheTtcblxuICAgICAgICBpZiAodGhpcy5fcmVwZWF0IDwgLTEgJiYgdG90YWxUaW1lIDwgMCkge1xuICAgICAgICAgIHJldHVybiB0aGlzLnRvdGFsVGltZShjeWNsZUR1cmF0aW9uICogMTAwICsgdG90YWxUaW1lLCBzdXBwcmVzc0V2ZW50cywgZm9yY2UpO1xuICAgICAgICB9XG5cbiAgICAgICAgdGltZSA9IF9yb3VuZFByZWNpc2UodFRpbWUgJSBjeWNsZUR1cmF0aW9uKTsgLy9yb3VuZCB0byBhdm9pZCBmbG9hdGluZyBwb2ludCBlcnJvcnMuICg0ICUgMC44IHNob3VsZCBiZSAwIGJ1dCBzb21lIGJyb3dzZXJzIHJlcG9ydCBpdCBhcyAwLjc5OTk5OTk5ISlcblxuICAgICAgICBpZiAodFRpbWUgPT09IHREdXIpIHtcbiAgICAgICAgICAvLyB0aGUgdER1ciA9PT0gdFRpbWUgaXMgZm9yIGVkZ2UgY2FzZXMgd2hlcmUgdGhlcmUncyBhIGxlbmd0aHkgZGVjaW1hbCBvbiB0aGUgZHVyYXRpb24gYW5kIGl0IG1heSByZWFjaCB0aGUgdmVyeSBlbmQgYnV0IHRoZSB0aW1lIGlzIHJlbmRlcmVkIGFzIG5vdC1xdWl0ZS10aGVyZSAocmVtZW1iZXIsIHREdXIgaXMgcm91bmRlZCB0byA0IGRlY2ltYWxzIHdoZXJlYXMgZHVyIGlzbid0KVxuICAgICAgICAgIGl0ZXJhdGlvbiA9IHRoaXMuX3JlcGVhdDtcbiAgICAgICAgICB0aW1lID0gZHVyO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHByZXZJdGVyYXRpb24gPSBfcm91bmRQcmVjaXNlKHRUaW1lIC8gY3ljbGVEdXJhdGlvbik7IC8vIGZ1bGwgZGVjaW1hbCB2ZXJzaW9uIG9mIGl0ZXJhdGlvbnMsIG5vdCB0aGUgcHJldmlvdXMgaXRlcmF0aW9uICh3ZSdyZSByZXVzaW5nIHByZXZJdGVyYXRpb24gdmFyaWFibGUgZm9yIGVmZmljaWVuY3kpXG5cbiAgICAgICAgICBpdGVyYXRpb24gPSB+fnByZXZJdGVyYXRpb247XG5cbiAgICAgICAgICBpZiAoaXRlcmF0aW9uICYmIGl0ZXJhdGlvbiA9PT0gcHJldkl0ZXJhdGlvbikge1xuICAgICAgICAgICAgdGltZSA9IGR1cjtcbiAgICAgICAgICAgIGl0ZXJhdGlvbi0tO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIHRpbWUgPiBkdXIgJiYgKHRpbWUgPSBkdXIpO1xuICAgICAgICB9XG5cbiAgICAgICAgcHJldkl0ZXJhdGlvbiA9IF9hbmltYXRpb25DeWNsZSh0aGlzLl90VGltZSwgY3ljbGVEdXJhdGlvbik7XG4gICAgICAgICFwcmV2VGltZSAmJiB0aGlzLl90VGltZSAmJiBwcmV2SXRlcmF0aW9uICE9PSBpdGVyYXRpb24gJiYgdGhpcy5fdFRpbWUgLSBwcmV2SXRlcmF0aW9uICogY3ljbGVEdXJhdGlvbiAtIHRoaXMuX2R1ciA8PSAwICYmIChwcmV2SXRlcmF0aW9uID0gaXRlcmF0aW9uKTsgLy8gZWRnZSBjYXNlIC0gaWYgc29tZW9uZSBkb2VzIGFkZFBhdXNlKCkgYXQgdGhlIHZlcnkgYmVnaW5uaW5nIG9mIGEgcmVwZWF0aW5nIHRpbWVsaW5lLCB0aGF0IHBhdXNlIGlzIHRlY2huaWNhbGx5IGF0IHRoZSBzYW1lIHNwb3QgYXMgdGhlIGVuZCB3aGljaCBjYXVzZXMgdGhpcy5fdGltZSB0byBnZXQgc2V0IHRvIDAgd2hlbiB0aGUgdG90YWxUaW1lIHdvdWxkIG5vcm1hbGx5IHBsYWNlIHRoZSBwbGF5aGVhZCBhdCB0aGUgZW5kLiBTZWUgaHR0cHM6Ly9nc2FwLmNvbS9mb3J1bXMvdG9waWMvMjM4MjMtY2xvc2luZy1uYXYtYW5pbWF0aW9uLW5vdC13b3JraW5nLW9uLWllLWFuZC1pcGhvbmUtNi1tYXliZS1vdGhlci1vbGRlci1icm93c2VyLz90YWI9Y29tbWVudHMjY29tbWVudC0xMTMwMDUgYWxzbywgdGhpcy5fdFRpbWUgLSBwcmV2SXRlcmF0aW9uICogY3ljbGVEdXJhdGlvbiAtIHRoaXMuX2R1ciA8PSAwIGp1c3QgY2hlY2tzIHRvIG1ha2Ugc3VyZSBpdCB3YXNuJ3QgcHJldmlvdXNseSBpbiB0aGUgXCJyZXBlYXREZWxheVwiIHBvcnRpb25cblxuICAgICAgICBpZiAoeW95byAmJiBpdGVyYXRpb24gJiAxKSB7XG4gICAgICAgICAgdGltZSA9IGR1ciAtIHRpbWU7XG4gICAgICAgICAgaXNZb3lvID0gMTtcbiAgICAgICAgfVxuICAgICAgICAvKlxuICAgICAgICBtYWtlIHN1cmUgY2hpbGRyZW4gYXQgdGhlIGVuZC9iZWdpbm5pbmcgb2YgdGhlIHRpbWVsaW5lIGFyZSByZW5kZXJlZCBwcm9wZXJseS4gSWYsIGZvciBleGFtcGxlLFxuICAgICAgICBhIDMtc2Vjb25kIGxvbmcgdGltZWxpbmUgcmVuZGVyZWQgYXQgMi45IHNlY29uZHMgcHJldmlvdXNseSwgYW5kIG5vdyByZW5kZXJzIGF0IDMuMiBzZWNvbmRzICh3aGljaFxuICAgICAgICB3b3VsZCBnZXQgdHJhbnNsYXRlZCB0byAyLjggc2Vjb25kcyBpZiB0aGUgdGltZWxpbmUgeW95b3Mgb3IgMC4yIHNlY29uZHMgaWYgaXQganVzdCByZXBlYXRzKSwgdGhlcmVcbiAgICAgICAgY291bGQgYmUgYSBjYWxsYmFjayBvciBhIHNob3J0IHR3ZWVuIHRoYXQncyBhdCAyLjk1IG9yIDMgc2Vjb25kcyBpbiB3aGljaCB3b3VsZG4ndCByZW5kZXIuIFNvXG4gICAgICAgIHdlIG5lZWQgdG8gcHVzaCB0aGUgdGltZWxpbmUgdG8gdGhlIGVuZCAoYW5kL29yIGJlZ2lubmluZyBkZXBlbmRpbmcgb24gaXRzIHlveW8gdmFsdWUpLiBBbHNvIHdlIG11c3RcbiAgICAgICAgZW5zdXJlIHRoYXQgemVyby1kdXJhdGlvbiB0d2VlbnMgYXQgdGhlIHZlcnkgYmVnaW5uaW5nIG9yIGVuZCBvZiB0aGUgVGltZWxpbmUgd29yay5cbiAgICAgICAgKi9cblxuXG4gICAgICAgIGlmIChpdGVyYXRpb24gIT09IHByZXZJdGVyYXRpb24gJiYgIXRoaXMuX2xvY2spIHtcbiAgICAgICAgICB2YXIgcmV3aW5kaW5nID0geW95byAmJiBwcmV2SXRlcmF0aW9uICYgMSxcbiAgICAgICAgICAgICAgZG9lc1dyYXAgPSByZXdpbmRpbmcgPT09ICh5b3lvICYmIGl0ZXJhdGlvbiAmIDEpO1xuICAgICAgICAgIGl0ZXJhdGlvbiA8IHByZXZJdGVyYXRpb24gJiYgKHJld2luZGluZyA9ICFyZXdpbmRpbmcpO1xuICAgICAgICAgIHByZXZUaW1lID0gcmV3aW5kaW5nID8gMCA6IHRUaW1lICUgZHVyID8gZHVyIDogdFRpbWU7IC8vIGlmIHRoZSBwbGF5aGVhZCBpcyBsYW5kaW5nIGV4YWN0bHkgYXQgdGhlIGVuZCBvZiBhbiBpdGVyYXRpb24sIHVzZSB0aGF0IHRvdGFsVGltZSByYXRoZXIgdGhhbiBvbmx5IHRoZSBkdXJhdGlvbiwgb3RoZXJ3aXNlIGl0J2xsIHNraXAgdGhlIDJuZCByZW5kZXIgc2luY2UgaXQncyBlZmZlY3RpdmVseSBhdCB0aGUgc2FtZSB0aW1lLlxuXG4gICAgICAgICAgdGhpcy5fbG9jayA9IDE7XG4gICAgICAgICAgdGhpcy5yZW5kZXIocHJldlRpbWUgfHwgKGlzWW95byA/IDAgOiBfcm91bmRQcmVjaXNlKGl0ZXJhdGlvbiAqIGN5Y2xlRHVyYXRpb24pKSwgc3VwcHJlc3NFdmVudHMsICFkdXIpLl9sb2NrID0gMDtcbiAgICAgICAgICB0aGlzLl90VGltZSA9IHRUaW1lOyAvLyBpZiBhIHVzZXIgZ2V0cyB0aGUgaXRlcmF0aW9uKCkgaW5zaWRlIHRoZSBvblJlcGVhdCwgZm9yIGV4YW1wbGUsIGl0IHNob3VsZCBiZSBhY2N1cmF0ZS5cblxuICAgICAgICAgICFzdXBwcmVzc0V2ZW50cyAmJiB0aGlzLnBhcmVudCAmJiBfY2FsbGJhY2sodGhpcywgXCJvblJlcGVhdFwiKTtcblxuICAgICAgICAgIGlmICh0aGlzLnZhcnMucmVwZWF0UmVmcmVzaCAmJiAhaXNZb3lvKSB7XG4gICAgICAgICAgICB0aGlzLmludmFsaWRhdGUoKS5fbG9jayA9IDE7XG4gICAgICAgICAgICBwcmV2SXRlcmF0aW9uID0gaXRlcmF0aW9uOyAvLyBvdGhlcndpc2UsIHRoZSBvblN0YXJ0KCkgbWF5IGZpcmUgb24gdGhlIDJuZCBpdGVyYXRpb24uXG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKHByZXZUaW1lICYmIHByZXZUaW1lICE9PSB0aGlzLl90aW1lIHx8IHByZXZQYXVzZWQgIT09ICF0aGlzLl90cyB8fCB0aGlzLnZhcnMub25SZXBlYXQgJiYgIXRoaXMucGFyZW50ICYmICF0aGlzLl9hY3QpIHtcbiAgICAgICAgICAgIC8vIGlmIHByZXZUaW1lIGlzIDAgYW5kIHdlIHJlbmRlciBhdCB0aGUgdmVyeSBlbmQsIF90aW1lIHdpbGwgYmUgdGhlIGVuZCwgdGh1cyB3b24ndCBtYXRjaC4gU28gaW4gdGhpcyBlZGdlIGNhc2UsIHByZXZUaW1lIHdvbid0IG1hdGNoIF90aW1lIGJ1dCB0aGF0J3Mgb2theS4gSWYgaXQgZ2V0cyBraWxsZWQgaW4gdGhlIG9uUmVwZWF0LCBlamVjdCBhcyB3ZWxsLlxuICAgICAgICAgICAgcmV0dXJuIHRoaXM7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgZHVyID0gdGhpcy5fZHVyOyAvLyBpbiBjYXNlIHRoZSBkdXJhdGlvbiBjaGFuZ2VkIGluIHRoZSBvblJlcGVhdFxuXG4gICAgICAgICAgdER1ciA9IHRoaXMuX3REdXI7XG5cbiAgICAgICAgICBpZiAoZG9lc1dyYXApIHtcbiAgICAgICAgICAgIHRoaXMuX2xvY2sgPSAyO1xuICAgICAgICAgICAgcHJldlRpbWUgPSByZXdpbmRpbmcgPyBkdXIgOiAtMC4wMDAxO1xuICAgICAgICAgICAgdGhpcy5yZW5kZXIocHJldlRpbWUsIHRydWUpO1xuICAgICAgICAgICAgdGhpcy52YXJzLnJlcGVhdFJlZnJlc2ggJiYgIWlzWW95byAmJiB0aGlzLmludmFsaWRhdGUoKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICB0aGlzLl9sb2NrID0gMDtcblxuICAgICAgICAgIGlmICghdGhpcy5fdHMgJiYgIXByZXZQYXVzZWQpIHtcbiAgICAgICAgICAgIHJldHVybiB0aGlzO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5faGFzUGF1c2UgJiYgIXRoaXMuX2ZvcmNpbmcgJiYgdGhpcy5fbG9jayA8IDIpIHtcbiAgICAgICAgcGF1c2VUd2VlbiA9IF9maW5kTmV4dFBhdXNlVHdlZW4odGhpcywgX3JvdW5kUHJlY2lzZShwcmV2VGltZSksIF9yb3VuZFByZWNpc2UodGltZSkpO1xuXG4gICAgICAgIGlmIChwYXVzZVR3ZWVuKSB7XG4gICAgICAgICAgdFRpbWUgLT0gdGltZSAtICh0aW1lID0gcGF1c2VUd2Vlbi5fc3RhcnQpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHRoaXMuX3RUaW1lID0gdFRpbWU7XG4gICAgICB0aGlzLl90aW1lID0gdGltZTtcbiAgICAgIHRoaXMuX2FjdCA9ICEhdGltZVNjYWxlOyAvLyBhcyBsb25nIGFzIGl0J3Mgbm90IHBhdXNlZCwgZm9yY2UgaXQgdG8gYmUgYWN0aXZlIHNvIHRoYXQgaWYgdGhlIHVzZXIgcmVuZGVycyBpbmRlcGVuZGVudCBvZiB0aGUgcGFyZW50IHRpbWVsaW5lLCBpdCdsbCBiZSBmb3JjZWQgdG8gcmUtcmVuZGVyIG9uIHRoZSBuZXh0IHRpY2suXG5cbiAgICAgIGlmICghdGhpcy5faW5pdHRlZCkge1xuICAgICAgICB0aGlzLl9vblVwZGF0ZSA9IHRoaXMudmFycy5vblVwZGF0ZTtcbiAgICAgICAgdGhpcy5faW5pdHRlZCA9IDE7XG4gICAgICAgIHRoaXMuX3pUaW1lID0gdG90YWxUaW1lO1xuICAgICAgICBwcmV2VGltZSA9IDA7IC8vIHVwb24gaW5pdCwgdGhlIHBsYXloZWFkIHNob3VsZCBhbHdheXMgZ28gZm9yd2FyZDsgc29tZW9uZSBjb3VsZCBpbnZhbGlkYXRlKCkgYSBjb21wbGV0ZWQgdGltZWxpbmUgYW5kIHRoZW4gaWYgdGhleSByZXN0YXJ0KCksIHRoYXQgd291bGQgbWFrZSBjaGlsZCB0d2VlbnMgcmVuZGVyIGluIHJldmVyc2Ugb3JkZXIgd2hpY2ggY291bGQgbG9jayBpbiB0aGUgd3Jvbmcgc3RhcnRpbmcgdmFsdWVzIGlmIHRoZXkgYnVpbGQgb24gZWFjaCBvdGhlciwgbGlrZSB0bC50byhvYmosIHt4OiAxMDB9KS50byhvYmosIHt4OiAwfSkuXG4gICAgICB9XG5cbiAgICAgIGlmICghcHJldlRpbWUgJiYgdFRpbWUgJiYgZHVyICYmICFzdXBwcmVzc0V2ZW50cyAmJiAhcHJldkl0ZXJhdGlvbikge1xuICAgICAgICBfY2FsbGJhY2sodGhpcywgXCJvblN0YXJ0XCIpO1xuXG4gICAgICAgIGlmICh0aGlzLl90VGltZSAhPT0gdFRpbWUpIHtcbiAgICAgICAgICAvLyBpbiBjYXNlIHRoZSBvblN0YXJ0IHRyaWdnZXJlZCBhIHJlbmRlciBhdCBhIGRpZmZlcmVudCBzcG90LCBlamVjdC4gTGlrZSBpZiBzb21lb25lIGRpZCBhbmltYXRpb24ucGF1c2UoMC41KSBvciBzb21ldGhpbmcgaW5zaWRlIHRoZSBvblN0YXJ0LlxuICAgICAgICAgIHJldHVybiB0aGlzO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmICh0aW1lID49IHByZXZUaW1lICYmIHRvdGFsVGltZSA+PSAwKSB7XG4gICAgICAgIGNoaWxkID0gdGhpcy5fZmlyc3Q7XG5cbiAgICAgICAgd2hpbGUgKGNoaWxkKSB7XG4gICAgICAgICAgbmV4dCA9IGNoaWxkLl9uZXh0O1xuXG4gICAgICAgICAgaWYgKChjaGlsZC5fYWN0IHx8IHRpbWUgPj0gY2hpbGQuX3N0YXJ0KSAmJiBjaGlsZC5fdHMgJiYgcGF1c2VUd2VlbiAhPT0gY2hpbGQpIHtcbiAgICAgICAgICAgIGlmIChjaGlsZC5wYXJlbnQgIT09IHRoaXMpIHtcbiAgICAgICAgICAgICAgLy8gYW4gZXh0cmVtZSBlZGdlIGNhc2UgLSB0aGUgY2hpbGQncyByZW5kZXIgY291bGQgZG8gc29tZXRoaW5nIGxpa2Uga2lsbCgpIHRoZSBcIm5leHRcIiBvbmUgaW4gdGhlIGxpbmtlZCBsaXN0LCBvciByZXBhcmVudCBpdC4gSW4gdGhhdCBjYXNlIHdlIG11c3QgcmUtaW5pdGlhdGUgdGhlIHdob2xlIHJlbmRlciB0byBiZSBzYWZlLlxuICAgICAgICAgICAgICByZXR1cm4gdGhpcy5yZW5kZXIodG90YWxUaW1lLCBzdXBwcmVzc0V2ZW50cywgZm9yY2UpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBjaGlsZC5yZW5kZXIoY2hpbGQuX3RzID4gMCA/ICh0aW1lIC0gY2hpbGQuX3N0YXJ0KSAqIGNoaWxkLl90cyA6IChjaGlsZC5fZGlydHkgPyBjaGlsZC50b3RhbER1cmF0aW9uKCkgOiBjaGlsZC5fdER1cikgKyAodGltZSAtIGNoaWxkLl9zdGFydCkgKiBjaGlsZC5fdHMsIHN1cHByZXNzRXZlbnRzLCBmb3JjZSk7XG5cbiAgICAgICAgICAgIGlmICh0aW1lICE9PSB0aGlzLl90aW1lIHx8ICF0aGlzLl90cyAmJiAhcHJldlBhdXNlZCkge1xuICAgICAgICAgICAgICAvL2luIGNhc2UgYSB0d2VlbiBwYXVzZXMgb3Igc2Vla3MgdGhlIHRpbWVsaW5lIHdoZW4gcmVuZGVyaW5nLCBsaWtlIGluc2lkZSBvZiBhbiBvblVwZGF0ZS9vbkNvbXBsZXRlXG4gICAgICAgICAgICAgIHBhdXNlVHdlZW4gPSAwO1xuICAgICAgICAgICAgICBuZXh0ICYmICh0VGltZSArPSB0aGlzLl96VGltZSA9IC1fdGlueU51bSk7IC8vIGl0IGRpZG4ndCBmaW5pc2ggcmVuZGVyaW5nLCBzbyBmbGFnIHpUaW1lIGFzIG5lZ2F0aXZlIHNvIHRoYXQgdGhlIG5leHQgdGltZSByZW5kZXIoKSBpcyBjYWxsZWQgaXQnbGwgYmUgZm9yY2VkICh0byByZW5kZXIgYW55IHJlbWFpbmluZyBjaGlsZHJlbilcblxuICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBjaGlsZCA9IG5leHQ7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNoaWxkID0gdGhpcy5fbGFzdDtcbiAgICAgICAgdmFyIGFkanVzdGVkVGltZSA9IHRvdGFsVGltZSA8IDAgPyB0b3RhbFRpbWUgOiB0aW1lOyAvL3doZW4gdGhlIHBsYXloZWFkIGdvZXMgYmFja3dhcmQgYmV5b25kIHRoZSBzdGFydCBvZiB0aGlzIHRpbWVsaW5lLCB3ZSBtdXN0IHBhc3MgdGhhdCBpbmZvcm1hdGlvbiBkb3duIHRvIHRoZSBjaGlsZCBhbmltYXRpb25zIHNvIHRoYXQgemVyby1kdXJhdGlvbiB0d2VlbnMga25vdyB3aGV0aGVyIHRvIHJlbmRlciB0aGVpciBzdGFydGluZyBvciBlbmRpbmcgdmFsdWVzLlxuXG4gICAgICAgIHdoaWxlIChjaGlsZCkge1xuICAgICAgICAgIG5leHQgPSBjaGlsZC5fcHJldjtcblxuICAgICAgICAgIGlmICgoY2hpbGQuX2FjdCB8fCBhZGp1c3RlZFRpbWUgPD0gY2hpbGQuX2VuZCkgJiYgY2hpbGQuX3RzICYmIHBhdXNlVHdlZW4gIT09IGNoaWxkKSB7XG4gICAgICAgICAgICBpZiAoY2hpbGQucGFyZW50ICE9PSB0aGlzKSB7XG4gICAgICAgICAgICAgIC8vIGFuIGV4dHJlbWUgZWRnZSBjYXNlIC0gdGhlIGNoaWxkJ3MgcmVuZGVyIGNvdWxkIGRvIHNvbWV0aGluZyBsaWtlIGtpbGwoKSB0aGUgXCJuZXh0XCIgb25lIGluIHRoZSBsaW5rZWQgbGlzdCwgb3IgcmVwYXJlbnQgaXQuIEluIHRoYXQgY2FzZSB3ZSBtdXN0IHJlLWluaXRpYXRlIHRoZSB3aG9sZSByZW5kZXIgdG8gYmUgc2FmZS5cbiAgICAgICAgICAgICAgcmV0dXJuIHRoaXMucmVuZGVyKHRvdGFsVGltZSwgc3VwcHJlc3NFdmVudHMsIGZvcmNlKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY2hpbGQucmVuZGVyKGNoaWxkLl90cyA+IDAgPyAoYWRqdXN0ZWRUaW1lIC0gY2hpbGQuX3N0YXJ0KSAqIGNoaWxkLl90cyA6IChjaGlsZC5fZGlydHkgPyBjaGlsZC50b3RhbER1cmF0aW9uKCkgOiBjaGlsZC5fdER1cikgKyAoYWRqdXN0ZWRUaW1lIC0gY2hpbGQuX3N0YXJ0KSAqIGNoaWxkLl90cywgc3VwcHJlc3NFdmVudHMsIGZvcmNlIHx8IF9yZXZlcnRpbmcgJiYgX2lzUmV2ZXJ0V29ydGh5KGNoaWxkKSk7IC8vIGlmIHJldmVydGluZywgd2Ugc2hvdWxkIGFsd2F5cyBmb3JjZSByZW5kZXJzIG9mIGluaXR0ZWQgdHdlZW5zIChidXQgcmVtZW1iZXIgdGhhdCAuZnJvbVRvKCkgb3IgLmZyb20oKSBtYXkgaGF2ZSBhIF9zdGFydEF0IGJ1dCBub3QgX2luaXR0ZWQgeWV0KS4gSWYsIGZvciBleGFtcGxlLCBhIC5mcm9tVG8oKSB0d2VlbiB3aXRoIGEgc3RhZ2dlciAod2hpY2ggY3JlYXRlcyBhbiBpbnRlcm5hbCB0aW1lbGluZSkgZ2V0cyByZXZlcnRlZCBCRUZPUkUgc29tZSBvZiBpdHMgY2hpbGQgdHdlZW5zIHJlbmRlciBmb3IgdGhlIGZpcnN0IHRpbWUsIGl0IG1heSBub3QgcHJvcGVybHkgdHJpZ2dlciB0aGVtIHRvIHJldmVydC5cblxuICAgICAgICAgICAgaWYgKHRpbWUgIT09IHRoaXMuX3RpbWUgfHwgIXRoaXMuX3RzICYmICFwcmV2UGF1c2VkKSB7XG4gICAgICAgICAgICAgIC8vaW4gY2FzZSBhIHR3ZWVuIHBhdXNlcyBvciBzZWVrcyB0aGUgdGltZWxpbmUgd2hlbiByZW5kZXJpbmcsIGxpa2UgaW5zaWRlIG9mIGFuIG9uVXBkYXRlL29uQ29tcGxldGVcbiAgICAgICAgICAgICAgcGF1c2VUd2VlbiA9IDA7XG4gICAgICAgICAgICAgIG5leHQgJiYgKHRUaW1lICs9IHRoaXMuX3pUaW1lID0gYWRqdXN0ZWRUaW1lID8gLV90aW55TnVtIDogX3RpbnlOdW0pOyAvLyBpdCBkaWRuJ3QgZmluaXNoIHJlbmRlcmluZywgc28gYWRqdXN0IHpUaW1lIHNvIHRoYXQgc28gdGhhdCB0aGUgbmV4dCB0aW1lIHJlbmRlcigpIGlzIGNhbGxlZCBpdCdsbCBiZSBmb3JjZWQgKHRvIHJlbmRlciBhbnkgcmVtYWluaW5nIGNoaWxkcmVuKVxuXG4gICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIGNoaWxkID0gbmV4dDtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAocGF1c2VUd2VlbiAmJiAhc3VwcHJlc3NFdmVudHMpIHtcbiAgICAgICAgdGhpcy5wYXVzZSgpO1xuICAgICAgICBwYXVzZVR3ZWVuLnJlbmRlcih0aW1lID49IHByZXZUaW1lID8gMCA6IC1fdGlueU51bSkuX3pUaW1lID0gdGltZSA+PSBwcmV2VGltZSA/IDEgOiAtMTtcblxuICAgICAgICBpZiAodGhpcy5fdHMpIHtcbiAgICAgICAgICAvL3RoZSBjYWxsYmFjayByZXN1bWVkIHBsYXliYWNrISBTbyBzaW5jZSB3ZSBtYXkgaGF2ZSBoZWxkIGJhY2sgdGhlIHBsYXloZWFkIGR1ZSB0byB3aGVyZSB0aGUgcGF1c2UgaXMgcG9zaXRpb25lZCwgZ28gYWhlYWQgYW5kIGp1bXAgdG8gd2hlcmUgaXQncyBTVVBQT1NFRCB0byBiZSAoaWYgbm8gcGF1c2UgaGFwcGVuZWQpLlxuICAgICAgICAgIHRoaXMuX3N0YXJ0ID0gcHJldlN0YXJ0OyAvL2lmIHRoZSBwYXVzZSB3YXMgYXQgYW4gZWFybGllciB0aW1lIGFuZCB0aGUgdXNlciByZXN1bWVkIGluIHRoZSBjYWxsYmFjaywgaXQgY291bGQgcmVwb3NpdGlvbiB0aGUgdGltZWxpbmUgKGNoYW5naW5nIGl0cyBzdGFydFRpbWUpLCB0aHJvd2luZyB0aGluZ3Mgb2ZmIHNsaWdodGx5LCBzbyB3ZSBtYWtlIHN1cmUgdGhlIF9zdGFydCBkb2Vzbid0IHNoaWZ0LlxuXG4gICAgICAgICAgX3NldEVuZCh0aGlzKTtcblxuICAgICAgICAgIHJldHVybiB0aGlzLnJlbmRlcih0b3RhbFRpbWUsIHN1cHByZXNzRXZlbnRzLCBmb3JjZSk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdGhpcy5fb25VcGRhdGUgJiYgIXN1cHByZXNzRXZlbnRzICYmIF9jYWxsYmFjayh0aGlzLCBcIm9uVXBkYXRlXCIsIHRydWUpO1xuICAgICAgaWYgKHRUaW1lID09PSB0RHVyICYmIHRoaXMuX3RUaW1lID49IHRoaXMudG90YWxEdXJhdGlvbigpIHx8ICF0VGltZSAmJiBwcmV2VGltZSkgaWYgKHByZXZTdGFydCA9PT0gdGhpcy5fc3RhcnQgfHwgTWF0aC5hYnModGltZVNjYWxlKSAhPT0gTWF0aC5hYnModGhpcy5fdHMpKSBpZiAoIXRoaXMuX2xvY2spIHtcbiAgICAgICAgLy8gcmVtZW1iZXIsIGEgY2hpbGQncyBjYWxsYmFjayBtYXkgYWx0ZXIgdGhpcyB0aW1lbGluZSdzIHBsYXloZWFkIG9yIHRpbWVTY2FsZSB3aGljaCBpcyB3aHkgd2UgbmVlZCB0byBhZGQgc29tZSBvZiB0aGVzZSBjaGVja3MuXG4gICAgICAgICh0b3RhbFRpbWUgfHwgIWR1cikgJiYgKHRUaW1lID09PSB0RHVyICYmIHRoaXMuX3RzID4gMCB8fCAhdFRpbWUgJiYgdGhpcy5fdHMgPCAwKSAmJiBfcmVtb3ZlRnJvbVBhcmVudCh0aGlzLCAxKTsgLy8gZG9uJ3QgcmVtb3ZlIGlmIHRoZSB0aW1lbGluZSBpcyByZXZlcnNlZCBhbmQgdGhlIHBsYXloZWFkIGlzbid0IGF0IDAsIG90aGVyd2lzZSB0bC5wcm9ncmVzcygxKS5yZXZlcnNlKCkgd29uJ3Qgd29yay4gT25seSByZW1vdmUgaWYgdGhlIHBsYXloZWFkIGlzIGF0IHRoZSBlbmQgYW5kIHRpbWVTY2FsZSBpcyBwb3NpdGl2ZSwgb3IgaWYgdGhlIHBsYXloZWFkIGlzIGF0IDAgYW5kIHRoZSB0aW1lU2NhbGUgaXMgbmVnYXRpdmUuXG5cbiAgICAgICAgaWYgKCFzdXBwcmVzc0V2ZW50cyAmJiAhKHRvdGFsVGltZSA8IDAgJiYgIXByZXZUaW1lKSAmJiAodFRpbWUgfHwgcHJldlRpbWUgfHwgIXREdXIpKSB7XG4gICAgICAgICAgX2NhbGxiYWNrKHRoaXMsIHRUaW1lID09PSB0RHVyICYmIHRvdGFsVGltZSA+PSAwID8gXCJvbkNvbXBsZXRlXCIgOiBcIm9uUmV2ZXJzZUNvbXBsZXRlXCIsIHRydWUpO1xuXG4gICAgICAgICAgdGhpcy5fcHJvbSAmJiAhKHRUaW1lIDwgdER1ciAmJiB0aGlzLnRpbWVTY2FsZSgpID4gMCkgJiYgdGhpcy5fcHJvbSgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvMi5hZGQgPSBmdW5jdGlvbiBhZGQoY2hpbGQsIHBvc2l0aW9uKSB7XG4gICAgdmFyIF90aGlzMiA9IHRoaXM7XG5cbiAgICBfaXNOdW1iZXIocG9zaXRpb24pIHx8IChwb3NpdGlvbiA9IF9wYXJzZVBvc2l0aW9uKHRoaXMsIHBvc2l0aW9uLCBjaGlsZCkpO1xuXG4gICAgaWYgKCEoY2hpbGQgaW5zdGFuY2VvZiBBbmltYXRpb24pKSB7XG4gICAgICBpZiAoX2lzQXJyYXkoY2hpbGQpKSB7XG4gICAgICAgIGNoaWxkLmZvckVhY2goZnVuY3Rpb24gKG9iaikge1xuICAgICAgICAgIHJldHVybiBfdGhpczIuYWRkKG9iaiwgcG9zaXRpb24pO1xuICAgICAgICB9KTtcbiAgICAgICAgcmV0dXJuIHRoaXM7XG4gICAgICB9XG5cbiAgICAgIGlmIChfaXNTdHJpbmcoY2hpbGQpKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmFkZExhYmVsKGNoaWxkLCBwb3NpdGlvbik7XG4gICAgICB9XG5cbiAgICAgIGlmIChfaXNGdW5jdGlvbihjaGlsZCkpIHtcbiAgICAgICAgY2hpbGQgPSBUd2Vlbi5kZWxheWVkQ2FsbCgwLCBjaGlsZCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gdGhpcztcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gdGhpcyAhPT0gY2hpbGQgPyBfYWRkVG9UaW1lbGluZSh0aGlzLCBjaGlsZCwgcG9zaXRpb24pIDogdGhpczsgLy9kb24ndCBhbGxvdyBhIHRpbWVsaW5lIHRvIGJlIGFkZGVkIHRvIGl0c2VsZiBhcyBhIGNoaWxkIVxuICB9O1xuXG4gIF9wcm90bzIuZ2V0Q2hpbGRyZW4gPSBmdW5jdGlvbiBnZXRDaGlsZHJlbihuZXN0ZWQsIHR3ZWVucywgdGltZWxpbmVzLCBpZ25vcmVCZWZvcmVUaW1lKSB7XG4gICAgaWYgKG5lc3RlZCA9PT0gdm9pZCAwKSB7XG4gICAgICBuZXN0ZWQgPSB0cnVlO1xuICAgIH1cblxuICAgIGlmICh0d2VlbnMgPT09IHZvaWQgMCkge1xuICAgICAgdHdlZW5zID0gdHJ1ZTtcbiAgICB9XG5cbiAgICBpZiAodGltZWxpbmVzID09PSB2b2lkIDApIHtcbiAgICAgIHRpbWVsaW5lcyA9IHRydWU7XG4gICAgfVxuXG4gICAgaWYgKGlnbm9yZUJlZm9yZVRpbWUgPT09IHZvaWQgMCkge1xuICAgICAgaWdub3JlQmVmb3JlVGltZSA9IC1fYmlnTnVtO1xuICAgIH1cblxuICAgIHZhciBhID0gW10sXG4gICAgICAgIGNoaWxkID0gdGhpcy5fZmlyc3Q7XG5cbiAgICB3aGlsZSAoY2hpbGQpIHtcbiAgICAgIGlmIChjaGlsZC5fc3RhcnQgPj0gaWdub3JlQmVmb3JlVGltZSkge1xuICAgICAgICBpZiAoY2hpbGQgaW5zdGFuY2VvZiBUd2Vlbikge1xuICAgICAgICAgIHR3ZWVucyAmJiBhLnB1c2goY2hpbGQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRpbWVsaW5lcyAmJiBhLnB1c2goY2hpbGQpO1xuICAgICAgICAgIG5lc3RlZCAmJiBhLnB1c2guYXBwbHkoYSwgY2hpbGQuZ2V0Q2hpbGRyZW4odHJ1ZSwgdHdlZW5zLCB0aW1lbGluZXMpKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBjaGlsZCA9IGNoaWxkLl9uZXh0O1xuICAgIH1cblxuICAgIHJldHVybiBhO1xuICB9O1xuXG4gIF9wcm90bzIuZ2V0QnlJZCA9IGZ1bmN0aW9uIGdldEJ5SWQoaWQpIHtcbiAgICB2YXIgYW5pbWF0aW9ucyA9IHRoaXMuZ2V0Q2hpbGRyZW4oMSwgMSwgMSksXG4gICAgICAgIGkgPSBhbmltYXRpb25zLmxlbmd0aDtcblxuICAgIHdoaWxlIChpLS0pIHtcbiAgICAgIGlmIChhbmltYXRpb25zW2ldLnZhcnMuaWQgPT09IGlkKSB7XG4gICAgICAgIHJldHVybiBhbmltYXRpb25zW2ldO1xuICAgICAgfVxuICAgIH1cbiAgfTtcblxuICBfcHJvdG8yLnJlbW92ZSA9IGZ1bmN0aW9uIHJlbW92ZShjaGlsZCkge1xuICAgIGlmIChfaXNTdHJpbmcoY2hpbGQpKSB7XG4gICAgICByZXR1cm4gdGhpcy5yZW1vdmVMYWJlbChjaGlsZCk7XG4gICAgfVxuXG4gICAgaWYgKF9pc0Z1bmN0aW9uKGNoaWxkKSkge1xuICAgICAgcmV0dXJuIHRoaXMua2lsbFR3ZWVuc09mKGNoaWxkKTtcbiAgICB9XG5cbiAgICBjaGlsZC5wYXJlbnQgPT09IHRoaXMgJiYgX3JlbW92ZUxpbmtlZExpc3RJdGVtKHRoaXMsIGNoaWxkKTtcblxuICAgIGlmIChjaGlsZCA9PT0gdGhpcy5fcmVjZW50KSB7XG4gICAgICB0aGlzLl9yZWNlbnQgPSB0aGlzLl9sYXN0O1xuICAgIH1cblxuICAgIHJldHVybiBfdW5jYWNoZSh0aGlzKTtcbiAgfTtcblxuICBfcHJvdG8yLnRvdGFsVGltZSA9IGZ1bmN0aW9uIHRvdGFsVGltZShfdG90YWxUaW1lMiwgc3VwcHJlc3NFdmVudHMpIHtcbiAgICBpZiAoIWFyZ3VtZW50cy5sZW5ndGgpIHtcbiAgICAgIHJldHVybiB0aGlzLl90VGltZTtcbiAgICB9XG5cbiAgICB0aGlzLl9mb3JjaW5nID0gMTtcblxuICAgIGlmICghdGhpcy5fZHAgJiYgdGhpcy5fdHMpIHtcbiAgICAgIC8vc3BlY2lhbCBjYXNlIGZvciB0aGUgZ2xvYmFsIHRpbWVsaW5lIChvciBhbnkgb3RoZXIgdGhhdCBoYXMgbm8gcGFyZW50IG9yIGRldGFjaGVkIHBhcmVudCkuXG4gICAgICB0aGlzLl9zdGFydCA9IF9yb3VuZFByZWNpc2UoX3RpY2tlci50aW1lIC0gKHRoaXMuX3RzID4gMCA/IF90b3RhbFRpbWUyIC8gdGhpcy5fdHMgOiAodGhpcy50b3RhbER1cmF0aW9uKCkgLSBfdG90YWxUaW1lMikgLyAtdGhpcy5fdHMpKTtcbiAgICB9XG5cbiAgICBfQW5pbWF0aW9uLnByb3RvdHlwZS50b3RhbFRpbWUuY2FsbCh0aGlzLCBfdG90YWxUaW1lMiwgc3VwcHJlc3NFdmVudHMpO1xuXG4gICAgdGhpcy5fZm9yY2luZyA9IDA7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvMi5hZGRMYWJlbCA9IGZ1bmN0aW9uIGFkZExhYmVsKGxhYmVsLCBwb3NpdGlvbikge1xuICAgIHRoaXMubGFiZWxzW2xhYmVsXSA9IF9wYXJzZVBvc2l0aW9uKHRoaXMsIHBvc2l0aW9uKTtcbiAgICByZXR1cm4gdGhpcztcbiAgfTtcblxuICBfcHJvdG8yLnJlbW92ZUxhYmVsID0gZnVuY3Rpb24gcmVtb3ZlTGFiZWwobGFiZWwpIHtcbiAgICBkZWxldGUgdGhpcy5sYWJlbHNbbGFiZWxdO1xuICAgIHJldHVybiB0aGlzO1xuICB9O1xuXG4gIF9wcm90bzIuYWRkUGF1c2UgPSBmdW5jdGlvbiBhZGRQYXVzZShwb3NpdGlvbiwgY2FsbGJhY2ssIHBhcmFtcykge1xuICAgIHZhciB0ID0gVHdlZW4uZGVsYXllZENhbGwoMCwgY2FsbGJhY2sgfHwgX2VtcHR5RnVuYywgcGFyYW1zKTtcbiAgICB0LmRhdGEgPSBcImlzUGF1c2VcIjtcbiAgICB0aGlzLl9oYXNQYXVzZSA9IDE7XG4gICAgcmV0dXJuIF9hZGRUb1RpbWVsaW5lKHRoaXMsIHQsIF9wYXJzZVBvc2l0aW9uKHRoaXMsIHBvc2l0aW9uKSk7XG4gIH07XG5cbiAgX3Byb3RvMi5yZW1vdmVQYXVzZSA9IGZ1bmN0aW9uIHJlbW92ZVBhdXNlKHBvc2l0aW9uKSB7XG4gICAgdmFyIGNoaWxkID0gdGhpcy5fZmlyc3Q7XG4gICAgcG9zaXRpb24gPSBfcGFyc2VQb3NpdGlvbih0aGlzLCBwb3NpdGlvbik7XG5cbiAgICB3aGlsZSAoY2hpbGQpIHtcbiAgICAgIGlmIChjaGlsZC5fc3RhcnQgPT09IHBvc2l0aW9uICYmIGNoaWxkLmRhdGEgPT09IFwiaXNQYXVzZVwiKSB7XG4gICAgICAgIF9yZW1vdmVGcm9tUGFyZW50KGNoaWxkKTtcbiAgICAgIH1cblxuICAgICAgY2hpbGQgPSBjaGlsZC5fbmV4dDtcbiAgICB9XG4gIH07XG5cbiAgX3Byb3RvMi5raWxsVHdlZW5zT2YgPSBmdW5jdGlvbiBraWxsVHdlZW5zT2YodGFyZ2V0cywgcHJvcHMsIG9ubHlBY3RpdmUpIHtcbiAgICB2YXIgdHdlZW5zID0gdGhpcy5nZXRUd2VlbnNPZih0YXJnZXRzLCBvbmx5QWN0aXZlKSxcbiAgICAgICAgaSA9IHR3ZWVucy5sZW5ndGg7XG5cbiAgICB3aGlsZSAoaS0tKSB7XG4gICAgICBfb3ZlcndyaXRpbmdUd2VlbiAhPT0gdHdlZW5zW2ldICYmIHR3ZWVuc1tpXS5raWxsKHRhcmdldHMsIHByb3BzKTtcbiAgICB9XG5cbiAgICByZXR1cm4gdGhpcztcbiAgfTtcblxuICBfcHJvdG8yLmdldFR3ZWVuc09mID0gZnVuY3Rpb24gZ2V0VHdlZW5zT2YodGFyZ2V0cywgb25seUFjdGl2ZSkge1xuICAgIHZhciBhID0gW10sXG4gICAgICAgIHBhcnNlZFRhcmdldHMgPSB0b0FycmF5KHRhcmdldHMpLFxuICAgICAgICBjaGlsZCA9IHRoaXMuX2ZpcnN0LFxuICAgICAgICBpc0dsb2JhbFRpbWUgPSBfaXNOdW1iZXIob25seUFjdGl2ZSksXG4gICAgICAgIC8vIGEgbnVtYmVyIGlzIGludGVycHJldGVkIGFzIGEgZ2xvYmFsIHRpbWUuIElmIHRoZSBhbmltYXRpb24gc3BhbnNcbiAgICBjaGlsZHJlbjtcblxuICAgIHdoaWxlIChjaGlsZCkge1xuICAgICAgaWYgKGNoaWxkIGluc3RhbmNlb2YgVHdlZW4pIHtcbiAgICAgICAgaWYgKF9hcnJheUNvbnRhaW5zQW55KGNoaWxkLl90YXJnZXRzLCBwYXJzZWRUYXJnZXRzKSAmJiAoaXNHbG9iYWxUaW1lID8gKCFfb3ZlcndyaXRpbmdUd2VlbiB8fCBjaGlsZC5faW5pdHRlZCAmJiBjaGlsZC5fdHMpICYmIGNoaWxkLmdsb2JhbFRpbWUoMCkgPD0gb25seUFjdGl2ZSAmJiBjaGlsZC5nbG9iYWxUaW1lKGNoaWxkLnRvdGFsRHVyYXRpb24oKSkgPiBvbmx5QWN0aXZlIDogIW9ubHlBY3RpdmUgfHwgY2hpbGQuaXNBY3RpdmUoKSkpIHtcbiAgICAgICAgICAvLyBub3RlOiBpZiB0aGlzIGlzIGZvciBvdmVyd3JpdGluZywgaXQgc2hvdWxkIG9ubHkgYmUgZm9yIHR3ZWVucyB0aGF0IGFyZW4ndCBwYXVzZWQgYW5kIGFyZSBpbml0dGVkLlxuICAgICAgICAgIGEucHVzaChjaGlsZCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoKGNoaWxkcmVuID0gY2hpbGQuZ2V0VHdlZW5zT2YocGFyc2VkVGFyZ2V0cywgb25seUFjdGl2ZSkpLmxlbmd0aCkge1xuICAgICAgICBhLnB1c2guYXBwbHkoYSwgY2hpbGRyZW4pO1xuICAgICAgfVxuXG4gICAgICBjaGlsZCA9IGNoaWxkLl9uZXh0O1xuICAgIH1cblxuICAgIHJldHVybiBhO1xuICB9IC8vIHBvdGVudGlhbCBmdXR1cmUgZmVhdHVyZSAtIHRhcmdldHMoKSBvbiB0aW1lbGluZXNcbiAgLy8gdGFyZ2V0cygpIHtcbiAgLy8gXHRsZXQgcmVzdWx0ID0gW107XG4gIC8vIFx0dGhpcy5nZXRDaGlsZHJlbih0cnVlLCB0cnVlLCBmYWxzZSkuZm9yRWFjaCh0ID0+IHJlc3VsdC5wdXNoKC4uLnQudGFyZ2V0cygpKSk7XG4gIC8vIFx0cmV0dXJuIHJlc3VsdC5maWx0ZXIoKHYsIGkpID0+IHJlc3VsdC5pbmRleE9mKHYpID09PSBpKTtcbiAgLy8gfVxuICA7XG5cbiAgX3Byb3RvMi50d2VlblRvID0gZnVuY3Rpb24gdHdlZW5Ubyhwb3NpdGlvbiwgdmFycykge1xuICAgIHZhcnMgPSB2YXJzIHx8IHt9O1xuXG4gICAgdmFyIHRsID0gdGhpcyxcbiAgICAgICAgZW5kVGltZSA9IF9wYXJzZVBvc2l0aW9uKHRsLCBwb3NpdGlvbiksXG4gICAgICAgIF92YXJzID0gdmFycyxcbiAgICAgICAgc3RhcnRBdCA9IF92YXJzLnN0YXJ0QXQsXG4gICAgICAgIF9vblN0YXJ0ID0gX3ZhcnMub25TdGFydCxcbiAgICAgICAgb25TdGFydFBhcmFtcyA9IF92YXJzLm9uU3RhcnRQYXJhbXMsXG4gICAgICAgIGltbWVkaWF0ZVJlbmRlciA9IF92YXJzLmltbWVkaWF0ZVJlbmRlcixcbiAgICAgICAgaW5pdHRlZCxcbiAgICAgICAgdHdlZW4gPSBUd2Vlbi50byh0bCwgX3NldERlZmF1bHRzKHtcbiAgICAgIGVhc2U6IHZhcnMuZWFzZSB8fCBcIm5vbmVcIixcbiAgICAgIGxhenk6IGZhbHNlLFxuICAgICAgaW1tZWRpYXRlUmVuZGVyOiBmYWxzZSxcbiAgICAgIHRpbWU6IGVuZFRpbWUsXG4gICAgICBvdmVyd3JpdGU6IFwiYXV0b1wiLFxuICAgICAgZHVyYXRpb246IHZhcnMuZHVyYXRpb24gfHwgTWF0aC5hYnMoKGVuZFRpbWUgLSAoc3RhcnRBdCAmJiBcInRpbWVcIiBpbiBzdGFydEF0ID8gc3RhcnRBdC50aW1lIDogdGwuX3RpbWUpKSAvIHRsLnRpbWVTY2FsZSgpKSB8fCBfdGlueU51bSxcbiAgICAgIG9uU3RhcnQ6IGZ1bmN0aW9uIG9uU3RhcnQoKSB7XG4gICAgICAgIHRsLnBhdXNlKCk7XG5cbiAgICAgICAgaWYgKCFpbml0dGVkKSB7XG4gICAgICAgICAgdmFyIGR1cmF0aW9uID0gdmFycy5kdXJhdGlvbiB8fCBNYXRoLmFicygoZW5kVGltZSAtIChzdGFydEF0ICYmIFwidGltZVwiIGluIHN0YXJ0QXQgPyBzdGFydEF0LnRpbWUgOiB0bC5fdGltZSkpIC8gdGwudGltZVNjYWxlKCkpO1xuICAgICAgICAgIHR3ZWVuLl9kdXIgIT09IGR1cmF0aW9uICYmIF9zZXREdXJhdGlvbih0d2VlbiwgZHVyYXRpb24sIDAsIDEpLnJlbmRlcih0d2Vlbi5fdGltZSwgdHJ1ZSwgdHJ1ZSk7XG4gICAgICAgICAgaW5pdHRlZCA9IDE7XG4gICAgICAgIH1cblxuICAgICAgICBfb25TdGFydCAmJiBfb25TdGFydC5hcHBseSh0d2Vlbiwgb25TdGFydFBhcmFtcyB8fCBbXSk7IC8vaW4gY2FzZSB0aGUgdXNlciBoYWQgYW4gb25TdGFydCBpbiB0aGUgdmFycyAtIHdlIGRvbid0IHdhbnQgdG8gb3ZlcndyaXRlIGl0LlxuICAgICAgfVxuICAgIH0sIHZhcnMpKTtcblxuICAgIHJldHVybiBpbW1lZGlhdGVSZW5kZXIgPyB0d2Vlbi5yZW5kZXIoMCkgOiB0d2VlbjtcbiAgfTtcblxuICBfcHJvdG8yLnR3ZWVuRnJvbVRvID0gZnVuY3Rpb24gdHdlZW5Gcm9tVG8oZnJvbVBvc2l0aW9uLCB0b1Bvc2l0aW9uLCB2YXJzKSB7XG4gICAgcmV0dXJuIHRoaXMudHdlZW5Ubyh0b1Bvc2l0aW9uLCBfc2V0RGVmYXVsdHMoe1xuICAgICAgc3RhcnRBdDoge1xuICAgICAgICB0aW1lOiBfcGFyc2VQb3NpdGlvbih0aGlzLCBmcm9tUG9zaXRpb24pXG4gICAgICB9XG4gICAgfSwgdmFycykpO1xuICB9O1xuXG4gIF9wcm90bzIucmVjZW50ID0gZnVuY3Rpb24gcmVjZW50KCkge1xuICAgIHJldHVybiB0aGlzLl9yZWNlbnQ7XG4gIH07XG5cbiAgX3Byb3RvMi5uZXh0TGFiZWwgPSBmdW5jdGlvbiBuZXh0TGFiZWwoYWZ0ZXJUaW1lKSB7XG4gICAgaWYgKGFmdGVyVGltZSA9PT0gdm9pZCAwKSB7XG4gICAgICBhZnRlclRpbWUgPSB0aGlzLl90aW1lO1xuICAgIH1cblxuICAgIHJldHVybiBfZ2V0TGFiZWxJbkRpcmVjdGlvbih0aGlzLCBfcGFyc2VQb3NpdGlvbih0aGlzLCBhZnRlclRpbWUpKTtcbiAgfTtcblxuICBfcHJvdG8yLnByZXZpb3VzTGFiZWwgPSBmdW5jdGlvbiBwcmV2aW91c0xhYmVsKGJlZm9yZVRpbWUpIHtcbiAgICBpZiAoYmVmb3JlVGltZSA9PT0gdm9pZCAwKSB7XG4gICAgICBiZWZvcmVUaW1lID0gdGhpcy5fdGltZTtcbiAgICB9XG5cbiAgICByZXR1cm4gX2dldExhYmVsSW5EaXJlY3Rpb24odGhpcywgX3BhcnNlUG9zaXRpb24odGhpcywgYmVmb3JlVGltZSksIDEpO1xuICB9O1xuXG4gIF9wcm90bzIuY3VycmVudExhYmVsID0gZnVuY3Rpb24gY3VycmVudExhYmVsKHZhbHVlKSB7XG4gICAgcmV0dXJuIGFyZ3VtZW50cy5sZW5ndGggPyB0aGlzLnNlZWsodmFsdWUsIHRydWUpIDogdGhpcy5wcmV2aW91c0xhYmVsKHRoaXMuX3RpbWUgKyBfdGlueU51bSk7XG4gIH07XG5cbiAgX3Byb3RvMi5zaGlmdENoaWxkcmVuID0gZnVuY3Rpb24gc2hpZnRDaGlsZHJlbihhbW91bnQsIGFkanVzdExhYmVscywgaWdub3JlQmVmb3JlVGltZSkge1xuICAgIGlmIChpZ25vcmVCZWZvcmVUaW1lID09PSB2b2lkIDApIHtcbiAgICAgIGlnbm9yZUJlZm9yZVRpbWUgPSAwO1xuICAgIH1cblxuICAgIHZhciBjaGlsZCA9IHRoaXMuX2ZpcnN0LFxuICAgICAgICBsYWJlbHMgPSB0aGlzLmxhYmVscyxcbiAgICAgICAgcDtcbiAgICBhbW91bnQgPSBfcm91bmRQcmVjaXNlKGFtb3VudCk7XG5cbiAgICB3aGlsZSAoY2hpbGQpIHtcbiAgICAgIGlmIChjaGlsZC5fc3RhcnQgPj0gaWdub3JlQmVmb3JlVGltZSkge1xuICAgICAgICBjaGlsZC5fc3RhcnQgKz0gYW1vdW50O1xuICAgICAgICBjaGlsZC5fZW5kICs9IGFtb3VudDtcbiAgICAgIH1cblxuICAgICAgY2hpbGQgPSBjaGlsZC5fbmV4dDtcbiAgICB9XG5cbiAgICBpZiAoYWRqdXN0TGFiZWxzKSB7XG4gICAgICBmb3IgKHAgaW4gbGFiZWxzKSB7XG4gICAgICAgIGlmIChsYWJlbHNbcF0gPj0gaWdub3JlQmVmb3JlVGltZSkge1xuICAgICAgICAgIGxhYmVsc1twXSArPSBhbW91bnQ7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gX3VuY2FjaGUodGhpcyk7XG4gIH07XG5cbiAgX3Byb3RvMi5pbnZhbGlkYXRlID0gZnVuY3Rpb24gaW52YWxpZGF0ZShzb2Z0KSB7XG4gICAgdmFyIGNoaWxkID0gdGhpcy5fZmlyc3Q7XG4gICAgdGhpcy5fbG9jayA9IDA7XG5cbiAgICB3aGlsZSAoY2hpbGQpIHtcbiAgICAgIGNoaWxkLmludmFsaWRhdGUoc29mdCk7XG4gICAgICBjaGlsZCA9IGNoaWxkLl9uZXh0O1xuICAgIH1cblxuICAgIHJldHVybiBfQW5pbWF0aW9uLnByb3RvdHlwZS5pbnZhbGlkYXRlLmNhbGwodGhpcywgc29mdCk7XG4gIH07XG5cbiAgX3Byb3RvMi5jbGVhciA9IGZ1bmN0aW9uIGNsZWFyKGluY2x1ZGVMYWJlbHMpIHtcbiAgICBpZiAoaW5jbHVkZUxhYmVscyA9PT0gdm9pZCAwKSB7XG4gICAgICBpbmNsdWRlTGFiZWxzID0gdHJ1ZTtcbiAgICB9XG5cbiAgICB2YXIgY2hpbGQgPSB0aGlzLl9maXJzdCxcbiAgICAgICAgbmV4dDtcblxuICAgIHdoaWxlIChjaGlsZCkge1xuICAgICAgbmV4dCA9IGNoaWxkLl9uZXh0O1xuICAgICAgdGhpcy5yZW1vdmUoY2hpbGQpO1xuICAgICAgY2hpbGQgPSBuZXh0O1xuICAgIH1cblxuICAgIHRoaXMuX2RwICYmICh0aGlzLl90aW1lID0gdGhpcy5fdFRpbWUgPSB0aGlzLl9wVGltZSA9IDApO1xuICAgIGluY2x1ZGVMYWJlbHMgJiYgKHRoaXMubGFiZWxzID0ge30pO1xuICAgIHJldHVybiBfdW5jYWNoZSh0aGlzKTtcbiAgfTtcblxuICBfcHJvdG8yLnRvdGFsRHVyYXRpb24gPSBmdW5jdGlvbiB0b3RhbER1cmF0aW9uKHZhbHVlKSB7XG4gICAgdmFyIG1heCA9IDAsXG4gICAgICAgIHNlbGYgPSB0aGlzLFxuICAgICAgICBjaGlsZCA9IHNlbGYuX2xhc3QsXG4gICAgICAgIHByZXZTdGFydCA9IF9iaWdOdW0sXG4gICAgICAgIHByZXYsXG4gICAgICAgIHN0YXJ0LFxuICAgICAgICBwYXJlbnQ7XG5cbiAgICBpZiAoYXJndW1lbnRzLmxlbmd0aCkge1xuICAgICAgcmV0dXJuIHNlbGYudGltZVNjYWxlKChzZWxmLl9yZXBlYXQgPCAwID8gc2VsZi5kdXJhdGlvbigpIDogc2VsZi50b3RhbER1cmF0aW9uKCkpIC8gKHNlbGYucmV2ZXJzZWQoKSA/IC12YWx1ZSA6IHZhbHVlKSk7XG4gICAgfVxuXG4gICAgaWYgKHNlbGYuX2RpcnR5KSB7XG4gICAgICBwYXJlbnQgPSBzZWxmLnBhcmVudDtcblxuICAgICAgd2hpbGUgKGNoaWxkKSB7XG4gICAgICAgIHByZXYgPSBjaGlsZC5fcHJldjsgLy9yZWNvcmQgaXQgaGVyZSBpbiBjYXNlIHRoZSB0d2VlbiBjaGFuZ2VzIHBvc2l0aW9uIGluIHRoZSBzZXF1ZW5jZS4uLlxuXG4gICAgICAgIGNoaWxkLl9kaXJ0eSAmJiBjaGlsZC50b3RhbER1cmF0aW9uKCk7IC8vY291bGQgY2hhbmdlIHRoZSB0d2Vlbi5fc3RhcnRUaW1lLCBzbyBtYWtlIHN1cmUgdGhlIGFuaW1hdGlvbidzIGNhY2hlIGlzIGNsZWFuIGJlZm9yZSBhbmFseXppbmcgaXQuXG5cbiAgICAgICAgc3RhcnQgPSBjaGlsZC5fc3RhcnQ7XG5cbiAgICAgICAgaWYgKHN0YXJ0ID4gcHJldlN0YXJ0ICYmIHNlbGYuX3NvcnQgJiYgY2hpbGQuX3RzICYmICFzZWxmLl9sb2NrKSB7XG4gICAgICAgICAgLy9pbiBjYXNlIG9uZSBvZiB0aGUgdHdlZW5zIHNoaWZ0ZWQgb3V0IG9mIG9yZGVyLCBpdCBuZWVkcyB0byBiZSByZS1pbnNlcnRlZCBpbnRvIHRoZSBjb3JyZWN0IHBvc2l0aW9uIGluIHRoZSBzZXF1ZW5jZVxuICAgICAgICAgIHNlbGYuX2xvY2sgPSAxOyAvL3ByZXZlbnQgZW5kbGVzcyByZWN1cnNpdmUgY2FsbHMgLSB0aGVyZSBhcmUgbWV0aG9kcyB0aGF0IGdldCB0cmlnZ2VyZWQgdGhhdCBjaGVjayBkdXJhdGlvbi90b3RhbER1cmF0aW9uIHdoZW4gd2UgYWRkKCkuXG5cbiAgICAgICAgICBfYWRkVG9UaW1lbGluZShzZWxmLCBjaGlsZCwgc3RhcnQgLSBjaGlsZC5fZGVsYXksIDEpLl9sb2NrID0gMDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBwcmV2U3RhcnQgPSBzdGFydDtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChzdGFydCA8IDAgJiYgY2hpbGQuX3RzKSB7XG4gICAgICAgICAgLy9jaGlsZHJlbiBhcmVuJ3QgYWxsb3dlZCB0byBoYXZlIG5lZ2F0aXZlIHN0YXJ0VGltZXMgdW5sZXNzIHNtb290aENoaWxkVGltaW5nIGlzIHRydWUsIHNvIGFkanVzdCBoZXJlIGlmIG9uZSBpcyBmb3VuZC5cbiAgICAgICAgICBtYXggLT0gc3RhcnQ7XG5cbiAgICAgICAgICBpZiAoIXBhcmVudCAmJiAhc2VsZi5fZHAgfHwgcGFyZW50ICYmIHBhcmVudC5zbW9vdGhDaGlsZFRpbWluZykge1xuICAgICAgICAgICAgc2VsZi5fc3RhcnQgKz0gX3JvdW5kUHJlY2lzZShzdGFydCAvIHNlbGYuX3RzKTtcbiAgICAgICAgICAgIHNlbGYuX3RpbWUgLT0gc3RhcnQ7XG4gICAgICAgICAgICBzZWxmLl90VGltZSAtPSBzdGFydDtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLnNoaWZ0Q2hpbGRyZW4oLXN0YXJ0LCBmYWxzZSwgLTFlOTk5KTtcbiAgICAgICAgICBwcmV2U3RhcnQgPSAwO1xuICAgICAgICB9XG5cbiAgICAgICAgY2hpbGQuX2VuZCA+IG1heCAmJiBjaGlsZC5fdHMgJiYgKG1heCA9IGNoaWxkLl9lbmQpO1xuICAgICAgICBjaGlsZCA9IHByZXY7XG4gICAgICB9XG5cbiAgICAgIF9zZXREdXJhdGlvbihzZWxmLCBzZWxmID09PSBfZ2xvYmFsVGltZWxpbmUgJiYgc2VsZi5fdGltZSA+IG1heCA/IHNlbGYuX3RpbWUgOiBtYXgsIDEsIDEpO1xuXG4gICAgICBzZWxmLl9kaXJ0eSA9IDA7XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGYuX3REdXI7XG4gIH07XG5cbiAgVGltZWxpbmUudXBkYXRlUm9vdCA9IGZ1bmN0aW9uIHVwZGF0ZVJvb3QodGltZSkge1xuICAgIGlmIChfZ2xvYmFsVGltZWxpbmUuX3RzKSB7XG4gICAgICBfbGF6eVNhZmVSZW5kZXIoX2dsb2JhbFRpbWVsaW5lLCBfcGFyZW50VG9DaGlsZFRvdGFsVGltZSh0aW1lLCBfZ2xvYmFsVGltZWxpbmUpKTtcblxuICAgICAgX2xhc3RSZW5kZXJlZEZyYW1lID0gX3RpY2tlci5mcmFtZTtcbiAgICB9XG5cbiAgICBpZiAoX3RpY2tlci5mcmFtZSA+PSBfbmV4dEdDRnJhbWUpIHtcbiAgICAgIF9uZXh0R0NGcmFtZSArPSBfY29uZmlnLmF1dG9TbGVlcCB8fCAxMjA7XG4gICAgICB2YXIgY2hpbGQgPSBfZ2xvYmFsVGltZWxpbmUuX2ZpcnN0O1xuICAgICAgaWYgKCFjaGlsZCB8fCAhY2hpbGQuX3RzKSBpZiAoX2NvbmZpZy5hdXRvU2xlZXAgJiYgX3RpY2tlci5fbGlzdGVuZXJzLmxlbmd0aCA8IDIpIHtcbiAgICAgICAgd2hpbGUgKGNoaWxkICYmICFjaGlsZC5fdHMpIHtcbiAgICAgICAgICBjaGlsZCA9IGNoaWxkLl9uZXh0O1xuICAgICAgICB9XG5cbiAgICAgICAgY2hpbGQgfHwgX3RpY2tlci5zbGVlcCgpO1xuICAgICAgfVxuICAgIH1cbiAgfTtcblxuICByZXR1cm4gVGltZWxpbmU7XG59KEFuaW1hdGlvbik7XG5cbl9zZXREZWZhdWx0cyhUaW1lbGluZS5wcm90b3R5cGUsIHtcbiAgX2xvY2s6IDAsXG4gIF9oYXNQYXVzZTogMCxcbiAgX2ZvcmNpbmc6IDBcbn0pO1xuXG52YXIgX2FkZENvbXBsZXhTdHJpbmdQcm9wVHdlZW4gPSBmdW5jdGlvbiBfYWRkQ29tcGxleFN0cmluZ1Byb3BUd2Vlbih0YXJnZXQsIHByb3AsIHN0YXJ0LCBlbmQsIHNldHRlciwgc3RyaW5nRmlsdGVyLCBmdW5jUGFyYW0pIHtcbiAgLy9ub3RlOiB3ZSBjYWxsIF9hZGRDb21wbGV4U3RyaW5nUHJvcFR3ZWVuLmNhbGwodHdlZW5JbnN0YW5jZS4uLikgdG8gZW5zdXJlIHRoYXQgaXQncyBzY29wZWQgcHJvcGVybHkuIFdlIG1heSBjYWxsIGl0IGZyb20gd2l0aGluIGEgcGx1Z2luIHRvbywgdGh1cyBcInRoaXNcIiB3b3VsZCByZWZlciB0byB0aGUgcGx1Z2luLlxuICB2YXIgcHQgPSBuZXcgUHJvcFR3ZWVuKHRoaXMuX3B0LCB0YXJnZXQsIHByb3AsIDAsIDEsIF9yZW5kZXJDb21wbGV4U3RyaW5nLCBudWxsLCBzZXR0ZXIpLFxuICAgICAgaW5kZXggPSAwLFxuICAgICAgbWF0Y2hJbmRleCA9IDAsXG4gICAgICByZXN1bHQsXG4gICAgICBzdGFydE51bXMsXG4gICAgICBjb2xvcixcbiAgICAgIGVuZE51bSxcbiAgICAgIGNodW5rLFxuICAgICAgc3RhcnROdW0sXG4gICAgICBoYXNSYW5kb20sXG4gICAgICBhO1xuICBwdC5iID0gc3RhcnQ7XG4gIHB0LmUgPSBlbmQ7XG4gIHN0YXJ0ICs9IFwiXCI7IC8vZW5zdXJlIHZhbHVlcyBhcmUgc3RyaW5nc1xuXG4gIGVuZCArPSBcIlwiO1xuXG4gIGlmIChoYXNSYW5kb20gPSB+ZW5kLmluZGV4T2YoXCJyYW5kb20oXCIpKSB7XG4gICAgZW5kID0gX3JlcGxhY2VSYW5kb20oZW5kKTtcbiAgfVxuXG4gIGlmIChzdHJpbmdGaWx0ZXIpIHtcbiAgICBhID0gW3N0YXJ0LCBlbmRdO1xuICAgIHN0cmluZ0ZpbHRlcihhLCB0YXJnZXQsIHByb3ApOyAvL3Bhc3MgYW4gYXJyYXkgd2l0aCB0aGUgc3RhcnRpbmcgYW5kIGVuZGluZyB2YWx1ZXMgYW5kIGxldCB0aGUgZmlsdGVyIGRvIHdoYXRldmVyIGl0IG5lZWRzIHRvIHRoZSB2YWx1ZXMuXG5cbiAgICBzdGFydCA9IGFbMF07XG4gICAgZW5kID0gYVsxXTtcbiAgfVxuXG4gIHN0YXJ0TnVtcyA9IHN0YXJ0Lm1hdGNoKF9jb21wbGV4U3RyaW5nTnVtRXhwKSB8fCBbXTtcblxuICB3aGlsZSAocmVzdWx0ID0gX2NvbXBsZXhTdHJpbmdOdW1FeHAuZXhlYyhlbmQpKSB7XG4gICAgZW5kTnVtID0gcmVzdWx0WzBdO1xuICAgIGNodW5rID0gZW5kLnN1YnN0cmluZyhpbmRleCwgcmVzdWx0LmluZGV4KTtcblxuICAgIGlmIChjb2xvcikge1xuICAgICAgY29sb3IgPSAoY29sb3IgKyAxKSAlIDU7XG4gICAgfSBlbHNlIGlmIChjaHVuay5zdWJzdHIoLTUpID09PSBcInJnYmEoXCIpIHtcbiAgICAgIGNvbG9yID0gMTtcbiAgICB9XG5cbiAgICBpZiAoZW5kTnVtICE9PSBzdGFydE51bXNbbWF0Y2hJbmRleCsrXSkge1xuICAgICAgc3RhcnROdW0gPSBwYXJzZUZsb2F0KHN0YXJ0TnVtc1ttYXRjaEluZGV4IC0gMV0pIHx8IDA7IC8vdGhlc2UgbmVzdGVkIFByb3BUd2VlbnMgYXJlIGhhbmRsZWQgaW4gYSBzcGVjaWFsIHdheSAtIHdlJ2xsIG5ldmVyIGFjdHVhbGx5IGNhbGwgYSByZW5kZXIgb3Igc2V0dGVyIG1ldGhvZCBvbiB0aGVtLiBXZSdsbCBqdXN0IGxvb3AgdGhyb3VnaCB0aGVtIGluIHRoZSBwYXJlbnQgY29tcGxleCBzdHJpbmcgUHJvcFR3ZWVuJ3MgcmVuZGVyIG1ldGhvZC5cblxuICAgICAgcHQuX3B0ID0ge1xuICAgICAgICBfbmV4dDogcHQuX3B0LFxuICAgICAgICBwOiBjaHVuayB8fCBtYXRjaEluZGV4ID09PSAxID8gY2h1bmsgOiBcIixcIixcbiAgICAgICAgLy9ub3RlOiBTVkcgc3BlYyBhbGxvd3Mgb21pc3Npb24gb2YgY29tbWEvc3BhY2Ugd2hlbiBhIG5lZ2F0aXZlIHNpZ24gaXMgd2VkZ2VkIGJldHdlZW4gdHdvIG51bWJlcnMsIGxpa2UgMi41LTUuMyBpbnN0ZWFkIG9mIDIuNSwtNS4zIGJ1dCB3aGVuIHR3ZWVuaW5nLCB0aGUgbmVnYXRpdmUgdmFsdWUgbWF5IHN3aXRjaCB0byBwb3NpdGl2ZSwgc28gd2UgaW5zZXJ0IHRoZSBjb21tYSBqdXN0IGluIGNhc2UuXG4gICAgICAgIHM6IHN0YXJ0TnVtLFxuICAgICAgICBjOiBlbmROdW0uY2hhckF0KDEpID09PSBcIj1cIiA/IF9wYXJzZVJlbGF0aXZlKHN0YXJ0TnVtLCBlbmROdW0pIC0gc3RhcnROdW0gOiBwYXJzZUZsb2F0KGVuZE51bSkgLSBzdGFydE51bSxcbiAgICAgICAgbTogY29sb3IgJiYgY29sb3IgPCA0ID8gTWF0aC5yb3VuZCA6IDBcbiAgICAgIH07XG4gICAgICBpbmRleCA9IF9jb21wbGV4U3RyaW5nTnVtRXhwLmxhc3RJbmRleDtcbiAgICB9XG4gIH1cblxuICBwdC5jID0gaW5kZXggPCBlbmQubGVuZ3RoID8gZW5kLnN1YnN0cmluZyhpbmRleCwgZW5kLmxlbmd0aCkgOiBcIlwiOyAvL3dlIHVzZSB0aGUgXCJjXCIgb2YgdGhlIFByb3BUd2VlbiB0byBzdG9yZSB0aGUgZmluYWwgcGFydCBvZiB0aGUgc3RyaW5nIChhZnRlciB0aGUgbGFzdCBudW1iZXIpXG5cbiAgcHQuZnAgPSBmdW5jUGFyYW07XG5cbiAgaWYgKF9yZWxFeHAudGVzdChlbmQpIHx8IGhhc1JhbmRvbSkge1xuICAgIHB0LmUgPSAwOyAvL2lmIHRoZSBlbmQgc3RyaW5nIGNvbnRhaW5zIHJlbGF0aXZlIHZhbHVlcyBvciBkeW5hbWljIHJhbmRvbSguLi4pIHZhbHVlcywgZGVsZXRlIHRoZSBlbmQgaXQgc28gdGhhdCBvbiB0aGUgZmluYWwgcmVuZGVyIHdlIGRvbid0IGFjdHVhbGx5IHNldCBpdCB0byB0aGUgc3RyaW5nIHdpdGggKz0gb3IgLT0gY2hhcmFjdGVycyAoZm9yY2VzIGl0IHRvIHVzZSB0aGUgY2FsY3VsYXRlZCB2YWx1ZSkuXG4gIH1cblxuICB0aGlzLl9wdCA9IHB0OyAvL3N0YXJ0IHRoZSBsaW5rZWQgbGlzdCB3aXRoIHRoaXMgbmV3IFByb3BUd2Vlbi4gUmVtZW1iZXIsIHdlIGNhbGwgX2FkZENvbXBsZXhTdHJpbmdQcm9wVHdlZW4uY2FsbCh0d2Vlbkluc3RhbmNlLi4uKSB0byBlbnN1cmUgdGhhdCBpdCdzIHNjb3BlZCBwcm9wZXJseS4gV2UgbWF5IGNhbGwgaXQgZnJvbSB3aXRoaW4gYSBwbHVnaW4gdG9vLCB0aHVzIFwidGhpc1wiIHdvdWxkIHJlZmVyIHRvIHRoZSBwbHVnaW4uXG5cbiAgcmV0dXJuIHB0O1xufSxcbiAgICBfYWRkUHJvcFR3ZWVuID0gZnVuY3Rpb24gX2FkZFByb3BUd2Vlbih0YXJnZXQsIHByb3AsIHN0YXJ0LCBlbmQsIGluZGV4LCB0YXJnZXRzLCBtb2RpZmllciwgc3RyaW5nRmlsdGVyLCBmdW5jUGFyYW0sIG9wdGlvbmFsKSB7XG4gIF9pc0Z1bmN0aW9uKGVuZCkgJiYgKGVuZCA9IGVuZChpbmRleCB8fCAwLCB0YXJnZXQsIHRhcmdldHMpKTtcbiAgdmFyIGN1cnJlbnRWYWx1ZSA9IHRhcmdldFtwcm9wXSxcbiAgICAgIHBhcnNlZFN0YXJ0ID0gc3RhcnQgIT09IFwiZ2V0XCIgPyBzdGFydCA6ICFfaXNGdW5jdGlvbihjdXJyZW50VmFsdWUpID8gY3VycmVudFZhbHVlIDogZnVuY1BhcmFtID8gdGFyZ2V0W3Byb3AuaW5kZXhPZihcInNldFwiKSB8fCAhX2lzRnVuY3Rpb24odGFyZ2V0W1wiZ2V0XCIgKyBwcm9wLnN1YnN0cigzKV0pID8gcHJvcCA6IFwiZ2V0XCIgKyBwcm9wLnN1YnN0cigzKV0oZnVuY1BhcmFtKSA6IHRhcmdldFtwcm9wXSgpLFxuICAgICAgc2V0dGVyID0gIV9pc0Z1bmN0aW9uKGN1cnJlbnRWYWx1ZSkgPyBfc2V0dGVyUGxhaW4gOiBmdW5jUGFyYW0gPyBfc2V0dGVyRnVuY1dpdGhQYXJhbSA6IF9zZXR0ZXJGdW5jLFxuICAgICAgcHQ7XG5cbiAgaWYgKF9pc1N0cmluZyhlbmQpKSB7XG4gICAgaWYgKH5lbmQuaW5kZXhPZihcInJhbmRvbShcIikpIHtcbiAgICAgIGVuZCA9IF9yZXBsYWNlUmFuZG9tKGVuZCk7XG4gICAgfVxuXG4gICAgaWYgKGVuZC5jaGFyQXQoMSkgPT09IFwiPVwiKSB7XG4gICAgICBwdCA9IF9wYXJzZVJlbGF0aXZlKHBhcnNlZFN0YXJ0LCBlbmQpICsgKGdldFVuaXQocGFyc2VkU3RhcnQpIHx8IDApO1xuXG4gICAgICBpZiAocHQgfHwgcHQgPT09IDApIHtcbiAgICAgICAgLy8gdG8gYXZvaWQgaXNOYU4sIGxpa2UgaWYgc29tZW9uZSBwYXNzZXMgaW4gYSB2YWx1ZSBsaWtlIFwiIT0gd2hhdGV2ZXJcIlxuICAgICAgICBlbmQgPSBwdDtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBpZiAoIW9wdGlvbmFsIHx8IHBhcnNlZFN0YXJ0ICE9PSBlbmQgfHwgX2ZvcmNlQWxsUHJvcFR3ZWVucykge1xuICAgIGlmICghaXNOYU4ocGFyc2VkU3RhcnQgKiBlbmQpICYmIGVuZCAhPT0gXCJcIikge1xuICAgICAgLy8gZnVuIGZhY3Q6IGFueSBudW1iZXIgbXVsdGlwbGllZCBieSBcIlwiIGlzIGV2YWx1YXRlZCBhcyB0aGUgbnVtYmVyIDAhXG4gICAgICBwdCA9IG5ldyBQcm9wVHdlZW4odGhpcy5fcHQsIHRhcmdldCwgcHJvcCwgK3BhcnNlZFN0YXJ0IHx8IDAsIGVuZCAtIChwYXJzZWRTdGFydCB8fCAwKSwgdHlwZW9mIGN1cnJlbnRWYWx1ZSA9PT0gXCJib29sZWFuXCIgPyBfcmVuZGVyQm9vbGVhbiA6IF9yZW5kZXJQbGFpbiwgMCwgc2V0dGVyKTtcbiAgICAgIGZ1bmNQYXJhbSAmJiAocHQuZnAgPSBmdW5jUGFyYW0pO1xuICAgICAgbW9kaWZpZXIgJiYgcHQubW9kaWZpZXIobW9kaWZpZXIsIHRoaXMsIHRhcmdldCk7XG4gICAgICByZXR1cm4gdGhpcy5fcHQgPSBwdDtcbiAgICB9XG5cbiAgICAhY3VycmVudFZhbHVlICYmICEocHJvcCBpbiB0YXJnZXQpICYmIF9taXNzaW5nUGx1Z2luKHByb3AsIGVuZCk7XG4gICAgcmV0dXJuIF9hZGRDb21wbGV4U3RyaW5nUHJvcFR3ZWVuLmNhbGwodGhpcywgdGFyZ2V0LCBwcm9wLCBwYXJzZWRTdGFydCwgZW5kLCBzZXR0ZXIsIHN0cmluZ0ZpbHRlciB8fCBfY29uZmlnLnN0cmluZ0ZpbHRlciwgZnVuY1BhcmFtKTtcbiAgfVxufSxcbiAgICAvL2NyZWF0ZXMgYSBjb3B5IG9mIHRoZSB2YXJzIG9iamVjdCBhbmQgcHJvY2Vzc2VzIGFueSBmdW5jdGlvbi1iYXNlZCB2YWx1ZXMgKHB1dHRpbmcgdGhlIHJlc3VsdGluZyB2YWx1ZXMgZGlyZWN0bHkgaW50byB0aGUgY29weSkgYXMgd2VsbCBhcyBzdHJpbmdzIHdpdGggXCJyYW5kb20oKVwiIGluIHRoZW0uIEl0IGRvZXMgTk9UIHByb2Nlc3MgcmVsYXRpdmUgdmFsdWVzLlxuX3Byb2Nlc3NWYXJzID0gZnVuY3Rpb24gX3Byb2Nlc3NWYXJzKHZhcnMsIGluZGV4LCB0YXJnZXQsIHRhcmdldHMsIHR3ZWVuKSB7XG4gIF9pc0Z1bmN0aW9uKHZhcnMpICYmICh2YXJzID0gX3BhcnNlRnVuY09yU3RyaW5nKHZhcnMsIHR3ZWVuLCBpbmRleCwgdGFyZ2V0LCB0YXJnZXRzKSk7XG5cbiAgaWYgKCFfaXNPYmplY3QodmFycykgfHwgdmFycy5zdHlsZSAmJiB2YXJzLm5vZGVUeXBlIHx8IF9pc0FycmF5KHZhcnMpIHx8IF9pc1R5cGVkQXJyYXkodmFycykpIHtcbiAgICByZXR1cm4gX2lzU3RyaW5nKHZhcnMpID8gX3BhcnNlRnVuY09yU3RyaW5nKHZhcnMsIHR3ZWVuLCBpbmRleCwgdGFyZ2V0LCB0YXJnZXRzKSA6IHZhcnM7XG4gIH1cblxuICB2YXIgY29weSA9IHt9LFxuICAgICAgcDtcblxuICBmb3IgKHAgaW4gdmFycykge1xuICAgIGNvcHlbcF0gPSBfcGFyc2VGdW5jT3JTdHJpbmcodmFyc1twXSwgdHdlZW4sIGluZGV4LCB0YXJnZXQsIHRhcmdldHMpO1xuICB9XG5cbiAgcmV0dXJuIGNvcHk7XG59LFxuICAgIF9jaGVja1BsdWdpbiA9IGZ1bmN0aW9uIF9jaGVja1BsdWdpbihwcm9wZXJ0eSwgdmFycywgdHdlZW4sIGluZGV4LCB0YXJnZXQsIHRhcmdldHMpIHtcbiAgdmFyIHBsdWdpbiwgcHQsIHB0TG9va3VwLCBpO1xuXG4gIGlmIChfcGx1Z2luc1twcm9wZXJ0eV0gJiYgKHBsdWdpbiA9IG5ldyBfcGx1Z2luc1twcm9wZXJ0eV0oKSkuaW5pdCh0YXJnZXQsIHBsdWdpbi5yYXdWYXJzID8gdmFyc1twcm9wZXJ0eV0gOiBfcHJvY2Vzc1ZhcnModmFyc1twcm9wZXJ0eV0sIGluZGV4LCB0YXJnZXQsIHRhcmdldHMsIHR3ZWVuKSwgdHdlZW4sIGluZGV4LCB0YXJnZXRzKSAhPT0gZmFsc2UpIHtcbiAgICB0d2Vlbi5fcHQgPSBwdCA9IG5ldyBQcm9wVHdlZW4odHdlZW4uX3B0LCB0YXJnZXQsIHByb3BlcnR5LCAwLCAxLCBwbHVnaW4ucmVuZGVyLCBwbHVnaW4sIDAsIHBsdWdpbi5wcmlvcml0eSk7XG5cbiAgICBpZiAodHdlZW4gIT09IF9xdWlja1R3ZWVuKSB7XG4gICAgICBwdExvb2t1cCA9IHR3ZWVuLl9wdExvb2t1cFt0d2Vlbi5fdGFyZ2V0cy5pbmRleE9mKHRhcmdldCldOyAvL25vdGU6IHdlIGNhbid0IHVzZSB0d2Vlbi5fcHRMb29rdXBbaW5kZXhdIGJlY2F1c2UgZm9yIHN0YWdnZXJlZCB0d2VlbnMsIHRoZSBpbmRleCBmcm9tIHRoZSBmdWxsVGFyZ2V0cyBhcnJheSB3b24ndCBtYXRjaCB3aGF0IGl0IGlzIGluIGVhY2ggaW5kaXZpZHVhbCB0d2VlbiB0aGF0IHNwYXducyBmcm9tIHRoZSBzdGFnZ2VyLlxuXG4gICAgICBpID0gcGx1Z2luLl9wcm9wcy5sZW5ndGg7XG5cbiAgICAgIHdoaWxlIChpLS0pIHtcbiAgICAgICAgcHRMb29rdXBbcGx1Z2luLl9wcm9wc1tpXV0gPSBwdDtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gcGx1Z2luO1xufSxcbiAgICBfb3ZlcndyaXRpbmdUd2VlbixcbiAgICAvL3N0b3JlIGEgcmVmZXJlbmNlIHRlbXBvcmFyaWx5IHNvIHdlIGNhbiBhdm9pZCBvdmVyd3JpdGluZyBpdHNlbGYuXG5fZm9yY2VBbGxQcm9wVHdlZW5zLFxuICAgIF9pbml0VHdlZW4gPSBmdW5jdGlvbiBfaW5pdFR3ZWVuKHR3ZWVuLCB0aW1lLCB0VGltZSkge1xuICB2YXIgdmFycyA9IHR3ZWVuLnZhcnMsXG4gICAgICBlYXNlID0gdmFycy5lYXNlLFxuICAgICAgc3RhcnRBdCA9IHZhcnMuc3RhcnRBdCxcbiAgICAgIGltbWVkaWF0ZVJlbmRlciA9IHZhcnMuaW1tZWRpYXRlUmVuZGVyLFxuICAgICAgbGF6eSA9IHZhcnMubGF6eSxcbiAgICAgIG9uVXBkYXRlID0gdmFycy5vblVwZGF0ZSxcbiAgICAgIHJ1bkJhY2t3YXJkcyA9IHZhcnMucnVuQmFja3dhcmRzLFxuICAgICAgeW95b0Vhc2UgPSB2YXJzLnlveW9FYXNlLFxuICAgICAga2V5ZnJhbWVzID0gdmFycy5rZXlmcmFtZXMsXG4gICAgICBhdXRvUmV2ZXJ0ID0gdmFycy5hdXRvUmV2ZXJ0LFxuICAgICAgZHVyID0gdHdlZW4uX2R1cixcbiAgICAgIHByZXZTdGFydEF0ID0gdHdlZW4uX3N0YXJ0QXQsXG4gICAgICB0YXJnZXRzID0gdHdlZW4uX3RhcmdldHMsXG4gICAgICBwYXJlbnQgPSB0d2Vlbi5wYXJlbnQsXG4gICAgICBmdWxsVGFyZ2V0cyA9IHBhcmVudCAmJiBwYXJlbnQuZGF0YSA9PT0gXCJuZXN0ZWRcIiA/IHBhcmVudC52YXJzLnRhcmdldHMgOiB0YXJnZXRzLFxuICAgICAgYXV0b092ZXJ3cml0ZSA9IHR3ZWVuLl9vdmVyd3JpdGUgPT09IFwiYXV0b1wiICYmICFfc3VwcHJlc3NPdmVyd3JpdGVzLFxuICAgICAgdGwgPSB0d2Vlbi50aW1lbGluZSxcbiAgICAgIHJldmVyc2VFYXNlID0gdmFycy5lYXNlUmV2ZXJzZSB8fCB5b3lvRWFzZSxcbiAgICAgIGNsZWFuVmFycyxcbiAgICAgIGksXG4gICAgICBwLFxuICAgICAgcHQsXG4gICAgICB0YXJnZXQsXG4gICAgICBoYXNQcmlvcml0eSxcbiAgICAgIGdzRGF0YSxcbiAgICAgIGhhcm5lc3MsXG4gICAgICBwbHVnaW4sXG4gICAgICBwdExvb2t1cCxcbiAgICAgIGluZGV4LFxuICAgICAgaGFybmVzc1ZhcnMsXG4gICAgICBvdmVyd3JpdHRlbjtcbiAgdGwgJiYgKCFrZXlmcmFtZXMgfHwgIWVhc2UpICYmIChlYXNlID0gXCJub25lXCIpO1xuICB0d2Vlbi5fZWFzZSA9IF9wYXJzZUVhc2UoZWFzZSwgX2RlZmF1bHRzLmVhc2UpO1xuICB0d2Vlbi5fckVhc2UgPSByZXZlcnNlRWFzZSAmJiAoX3BhcnNlRWFzZShyZXZlcnNlRWFzZSkgfHwgdHdlZW4uX2Vhc2UpO1xuICB0d2Vlbi5fZnJvbSA9ICF0bCAmJiAhIXZhcnMucnVuQmFja3dhcmRzOyAvL25lc3RlZCB0aW1lbGluZXMgc2hvdWxkIG5ldmVyIHJ1biBiYWNrd2FyZHMgLSB0aGUgYmFja3dhcmRzLW5lc3MgaXMgaW4gdGhlIGNoaWxkIHR3ZWVucy5cblxuICBpZiAodHdlZW4uX2Zyb20pIHR3ZWVuLnJhdGlvID0gMTtcblxuICBpZiAoIXRsIHx8IGtleWZyYW1lcyAmJiAhdmFycy5zdGFnZ2VyKSB7XG4gICAgLy9pZiB0aGVyZSdzIGFuIGludGVybmFsIHRpbWVsaW5lLCBza2lwIGFsbCB0aGUgcGFyc2luZyBiZWNhdXNlIHdlIHBhc3NlZCB0aGF0IHRhc2sgZG93biB0aGUgY2hhaW4uXG4gICAgaGFybmVzcyA9IHRhcmdldHNbMF0gPyBfZ2V0Q2FjaGUodGFyZ2V0c1swXSkuaGFybmVzcyA6IDA7XG4gICAgaGFybmVzc1ZhcnMgPSBoYXJuZXNzICYmIHZhcnNbaGFybmVzcy5wcm9wXTsgLy9zb21lb25lIG1heSBuZWVkIHRvIHNwZWNpZnkgQ1NTLXNwZWNpZmljIHZhbHVlcyBBTkQgbm9uLUNTUyB2YWx1ZXMsIGxpa2UgaWYgdGhlIGVsZW1lbnQgaGFzIGFuIFwieFwiIHByb3BlcnR5IHBsdXMgaXQncyBhIHN0YW5kYXJkIERPTSBlbGVtZW50LiBXZSBhbGxvdyBwZW9wbGUgdG8gZGlzdGluZ3Vpc2ggYnkgd3JhcHBpbmcgcGx1Z2luLXNwZWNpZmljIHN0dWZmIGluIGEgY3NzOnt9IG9iamVjdCBmb3IgZXhhbXBsZS5cblxuICAgIGNsZWFuVmFycyA9IF9jb3B5RXhjbHVkaW5nKHZhcnMsIF9yZXNlcnZlZFByb3BzKTtcblxuICAgIGlmIChwcmV2U3RhcnRBdCkge1xuICAgICAgcHJldlN0YXJ0QXQuX3pUaW1lIDwgMCAmJiBwcmV2U3RhcnRBdC5wcm9ncmVzcygxKTsgLy8gaW4gY2FzZSBpdCdzIGEgbGF6eSBzdGFydEF0IHRoYXQgaGFzbid0IHJlbmRlcmVkIHlldC5cblxuICAgICAgdGltZSA8IDAgJiYgcnVuQmFja3dhcmRzICYmIGltbWVkaWF0ZVJlbmRlciAmJiAhYXV0b1JldmVydCA/IHByZXZTdGFydEF0LnJlbmRlcigtMSwgdHJ1ZSkgOiBwcmV2U3RhcnRBdC5yZXZlcnQocnVuQmFja3dhcmRzICYmIGR1ciA/IF9yZXZlcnRDb25maWdOb0tpbGwgOiBfc3RhcnRBdFJldmVydENvbmZpZyk7IC8vIGlmIGl0J3MgYSBcInN0YXJ0QXRcIiAobm90IFwiZnJvbSgpXCIgb3IgcnVuQmFja3dhcmRzOiB0cnVlKSwgd2Ugb25seSBuZWVkIHRvIGRvIGEgc2hhbGxvdyByZXZlcnQgKGtlZXAgdHJhbnNmb3JtcyBjYWNoZWQgaW4gQ1NTUGx1Z2luKVxuICAgICAgLy8gZG9uJ3QganVzdCBfcmVtb3ZlRnJvbVBhcmVudChwcmV2U3RhcnRBdC5yZW5kZXIoLTEsIHRydWUpKSBiZWNhdXNlIHRoYXQnbGwgbGVhdmUgaW5saW5lIHN0eWxlcy4gV2UncmUgY3JlYXRpbmcgYSBuZXcgX3N0YXJ0QXQgZm9yIFwic3RhcnRBdFwiIHR3ZWVucyB0aGF0IHJlLWNhcHR1cmUgdGhpbmdzIHRvIGVuc3VyZSB0aGF0IGlmIHRoZSBwcmUtdHdlZW4gdmFsdWVzIGNoYW5nZWQgc2luY2UgdGhlIHR3ZWVuIHdhcyBjcmVhdGVkLCB0aGV5J3JlIHJlY29yZGVkLlxuXG4gICAgICBwcmV2U3RhcnRBdC5fbGF6eSA9IDA7XG4gICAgfVxuXG4gICAgaWYgKHN0YXJ0QXQpIHtcbiAgICAgIF9yZW1vdmVGcm9tUGFyZW50KHR3ZWVuLl9zdGFydEF0ID0gVHdlZW4uc2V0KHRhcmdldHMsIF9zZXREZWZhdWx0cyh7XG4gICAgICAgIGRhdGE6IFwiaXNTdGFydFwiLFxuICAgICAgICBvdmVyd3JpdGU6IGZhbHNlLFxuICAgICAgICBwYXJlbnQ6IHBhcmVudCxcbiAgICAgICAgaW1tZWRpYXRlUmVuZGVyOiB0cnVlLFxuICAgICAgICBsYXp5OiAhcHJldlN0YXJ0QXQgJiYgX2lzTm90RmFsc2UobGF6eSksXG4gICAgICAgIHN0YXJ0QXQ6IG51bGwsXG4gICAgICAgIGRlbGF5OiAwLFxuICAgICAgICBvblVwZGF0ZTogb25VcGRhdGUgJiYgZnVuY3Rpb24gKCkge1xuICAgICAgICAgIHJldHVybiBfY2FsbGJhY2sodHdlZW4sIFwib25VcGRhdGVcIik7XG4gICAgICAgIH0sXG4gICAgICAgIHN0YWdnZXI6IDBcbiAgICAgIH0sIHN0YXJ0QXQpKSk7IC8vY29weSB0aGUgcHJvcGVydGllcy92YWx1ZXMgaW50byBhIG5ldyBvYmplY3QgdG8gYXZvaWQgY29sbGlzaW9ucywgbGlrZSB2YXIgdG8gPSB7eDowfSwgZnJvbSA9IHt4OjUwMH07IHRpbWVsaW5lLmZyb21UbyhlLCBmcm9tLCB0bykuZnJvbVRvKGUsIHRvLCBmcm9tKTtcblxuXG4gICAgICB0d2Vlbi5fc3RhcnRBdC5fZHAgPSAwOyAvLyBkb24ndCBhbGxvdyBpdCB0byBnZXQgcHV0IGJhY2sgaW50byByb290IHRpbWVsaW5lISBMaWtlIHdoZW4gcmV2ZXJ0KCkgaXMgY2FsbGVkIGFuZCB0b3RhbFRpbWUoKSBnZXRzIHNldC5cblxuICAgICAgdHdlZW4uX3N0YXJ0QXQuX3NhdCA9IHR3ZWVuOyAvLyB1c2VkIGluIGdsb2JhbFRpbWUoKS4gX3NhdCBzdGFuZHMgZm9yIF9zdGFydEF0VHdlZW5cblxuICAgICAgdGltZSA8IDAgJiYgKF9yZXZlcnRpbmcgfHwgIWltbWVkaWF0ZVJlbmRlciAmJiAhYXV0b1JldmVydCkgJiYgdHdlZW4uX3N0YXJ0QXQucmV2ZXJ0KF9yZXZlcnRDb25maWdOb0tpbGwpOyAvLyByYXJlIGVkZ2UgY2FzZSwgbGlrZSBpZiBhIHJlbmRlciBpcyBmb3JjZWQgaW4gdGhlIG5lZ2F0aXZlIGRpcmVjdGlvbiBvZiBhIG5vbi1pbml0dGVkIHR3ZWVuLlxuXG4gICAgICBpZiAoaW1tZWRpYXRlUmVuZGVyKSB7XG4gICAgICAgIGlmIChkdXIgJiYgdGltZSA8PSAwICYmIHRUaW1lIDw9IDApIHtcbiAgICAgICAgICAvLyBjaGVjayB0VGltZSBoZXJlIGJlY2F1c2UgaW4gdGhlIGNhc2Ugb2YgYSB5b3lvIHR3ZWVuIHdob3NlIHBsYXloZWFkIGdldHMgcHVzaGVkIHRvIHRoZSBlbmQgbGlrZSB0d2Vlbi5wcm9ncmVzcygxKSwgd2Ugc2hvdWxkIGFsbG93IGl0IHRocm91Z2ggc28gdGhhdCB0aGUgb25Db21wbGV0ZSBnZXRzIGZpcmVkIHByb3Blcmx5LlxuICAgICAgICAgIHRpbWUgJiYgKHR3ZWVuLl96VGltZSA9IHRpbWUpO1xuICAgICAgICAgIHJldHVybjsgLy93ZSBza2lwIGluaXRpYWxpemF0aW9uIGhlcmUgc28gdGhhdCBvdmVyd3JpdGluZyBkb2Vzbid0IG9jY3VyIHVudGlsIHRoZSB0d2VlbiBhY3R1YWxseSBiZWdpbnMuIE90aGVyd2lzZSwgaWYgeW91IGNyZWF0ZSBzZXZlcmFsIGltbWVkaWF0ZVJlbmRlcjp0cnVlIHR3ZWVucyBvZiB0aGUgc2FtZSB0YXJnZXQvcHJvcGVydGllcyB0byBkcm9wIGludG8gYSBUaW1lbGluZSwgdGhlIGxhc3Qgb25lIGNyZWF0ZWQgd291bGQgb3ZlcndyaXRlIHRoZSBmaXJzdCBvbmVzIGJlY2F1c2UgdGhleSBkaWRuJ3QgZ2V0IHBsYWNlZCBpbnRvIHRoZSB0aW1lbGluZSB5ZXQgYmVmb3JlIHRoZSBmaXJzdCByZW5kZXIgb2NjdXJzIGFuZCBraWNrcyBpbiBvdmVyd3JpdGluZy5cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAocnVuQmFja3dhcmRzICYmIGR1cikge1xuICAgICAgLy8gZnJvbSgpIHR3ZWVucyBtdXN0IGJlIGhhbmRsZWQgdW5pcXVlbHk6IHRoZWlyIGJlZ2lubmluZyB2YWx1ZXMgbXVzdCBiZSByZW5kZXJlZCBidXQgd2UgZG9uJ3Qgd2FudCBvdmVyd3JpdGluZyB0byBvY2N1ciB5ZXQgKHdoZW4gdGltZSBpcyBzdGlsbCAwKS4gV2FpdCB1bnRpbCB0aGUgdHdlZW4gYWN0dWFsbHkgYmVnaW5zIGJlZm9yZSBkb2luZyBhbGwgdGhlIHJvdXRpbmVzIGxpa2Ugb3ZlcndyaXRpbmcuIEF0IHRoYXQgdGltZSwgd2Ugc2hvdWxkIHJlbmRlciBhdCB0aGUgRU5EIG9mIHRoZSB0d2VlbiB0byBlbnN1cmUgdGhhdCB0aGluZ3MgaW5pdGlhbGl6ZSBjb3JyZWN0bHkgKHJlbWVtYmVyLCBmcm9tKCkgdHdlZW5zIGdvIGJhY2t3YXJkcylcbiAgICAgIGlmICghcHJldlN0YXJ0QXQpIHtcbiAgICAgICAgdGltZSAmJiAoaW1tZWRpYXRlUmVuZGVyID0gZmFsc2UpOyAvL2luIHJhcmUgY2FzZXMgKGxpa2UgaWYgYSBmcm9tKCkgdHdlZW4gcnVucyBhbmQgdGhlbiBpcyBpbnZhbGlkYXRlKCktZWQpLCBpbW1lZGlhdGVSZW5kZXIgY291bGQgYmUgdHJ1ZSBidXQgdGhlIGluaXRpYWwgZm9yY2VkLXJlbmRlciBnZXRzIHNraXBwZWQsIHNvIHRoZXJlJ3Mgbm8gbmVlZCB0byBmb3JjZSB0aGUgcmVuZGVyIGluIHRoaXMgY29udGV4dCB3aGVuIHRoZSBfdGltZSBpcyBncmVhdGVyIHRoYW4gMFxuXG4gICAgICAgIHAgPSBfc2V0RGVmYXVsdHMoe1xuICAgICAgICAgIG92ZXJ3cml0ZTogZmFsc2UsXG4gICAgICAgICAgZGF0YTogXCJpc0Zyb21TdGFydFwiLFxuICAgICAgICAgIC8vd2UgdGFnIHRoZSB0d2VlbiB3aXRoIGFzIFwiaXNGcm9tU3RhcnRcIiBzbyB0aGF0IGlmIFtpbnNpZGUgYSBwbHVnaW5dIHdlIG5lZWQgdG8gb25seSBkbyBzb21ldGhpbmcgYXQgdGhlIHZlcnkgRU5EIG9mIGEgdHdlZW4sIHdlIGhhdmUgYSB3YXkgb2YgaWRlbnRpZnlpbmcgdGhpcyB0d2VlbiBhcyBtZXJlbHkgdGhlIG9uZSB0aGF0J3Mgc2V0dGluZyB0aGUgYmVnaW5uaW5nIHZhbHVlcyBmb3IgYSBcImZyb20oKVwiIHR3ZWVuLiBGb3IgZXhhbXBsZSwgY2xlYXJQcm9wcyBpbiBDU1NQbHVnaW4gc2hvdWxkIG9ubHkgZ2V0IGFwcGxpZWQgYXQgdGhlIHZlcnkgRU5EIG9mIGEgdHdlZW4gYW5kIHdpdGhvdXQgdGhpcyB0YWcsIGZyb20oLi4ue2hlaWdodDoxMDAsIGNsZWFyUHJvcHM6XCJoZWlnaHRcIiwgZGVsYXk6MX0pIHdvdWxkIHdpcGUgdGhlIGhlaWdodCBhdCB0aGUgYmVnaW5uaW5nIG9mIHRoZSB0d2VlbiBhbmQgYWZ0ZXIgMSBzZWNvbmQsIGl0J2Qga2ljayBiYWNrIGluLlxuICAgICAgICAgIGxhenk6IGltbWVkaWF0ZVJlbmRlciAmJiAhcHJldlN0YXJ0QXQgJiYgX2lzTm90RmFsc2UobGF6eSksXG4gICAgICAgICAgaW1tZWRpYXRlUmVuZGVyOiBpbW1lZGlhdGVSZW5kZXIsXG4gICAgICAgICAgLy96ZXJvLWR1cmF0aW9uIHR3ZWVucyByZW5kZXIgaW1tZWRpYXRlbHkgYnkgZGVmYXVsdCwgYnV0IGlmIHdlJ3JlIG5vdCBzcGVjaWZpY2FsbHkgaW5zdHJ1Y3RlZCB0byByZW5kZXIgdGhpcyB0d2VlbiBpbW1lZGlhdGVseSwgd2Ugc2hvdWxkIHNraXAgdGhpcyBhbmQgbWVyZWx5IF9pbml0KCkgdG8gcmVjb3JkIHRoZSBzdGFydGluZyB2YWx1ZXMgKHJlbmRlcmluZyB0aGVtIGltbWVkaWF0ZWx5IHdvdWxkIHB1c2ggdGhlbSB0byBjb21wbGV0aW9uIHdoaWNoIGlzIHdhc3RlZnVsIGluIHRoYXQgY2FzZSAtIHdlJ2QgaGF2ZSB0byByZW5kZXIoLTEpIGltbWVkaWF0ZWx5IGFmdGVyKVxuICAgICAgICAgIHN0YWdnZXI6IDAsXG4gICAgICAgICAgcGFyZW50OiBwYXJlbnQgLy9lbnN1cmVzIHRoYXQgbmVzdGVkIHR3ZWVucyB0aGF0IGhhZCBhIHN0YWdnZXIgYXJlIGhhbmRsZWQgcHJvcGVybHksIGxpa2UgZ3NhcC5mcm9tKFwiLmNsYXNzXCIsIHt5OiBnc2FwLnV0aWxzLndyYXAoWy0xMDAsMTAwXSksIHN0YWdnZXI6IDAuNX0pXG5cbiAgICAgICAgfSwgY2xlYW5WYXJzKTtcbiAgICAgICAgaGFybmVzc1ZhcnMgJiYgKHBbaGFybmVzcy5wcm9wXSA9IGhhcm5lc3NWYXJzKTsgLy8gaW4gY2FzZSBzb21lb25lIGRvZXMgc29tZXRoaW5nIGxpa2UgLmZyb20oLi4uLCB7Y3NzOnt9fSlcblxuICAgICAgICBfcmVtb3ZlRnJvbVBhcmVudCh0d2Vlbi5fc3RhcnRBdCA9IFR3ZWVuLnNldCh0YXJnZXRzLCBwKSk7XG5cbiAgICAgICAgdHdlZW4uX3N0YXJ0QXQuX2RwID0gMDsgLy8gZG9uJ3QgYWxsb3cgaXQgdG8gZ2V0IHB1dCBiYWNrIGludG8gcm9vdCB0aW1lbGluZSFcblxuICAgICAgICB0d2Vlbi5fc3RhcnRBdC5fc2F0ID0gdHdlZW47IC8vIHVzZWQgaW4gZ2xvYmFsVGltZSgpXG5cbiAgICAgICAgdGltZSA8IDAgJiYgKF9yZXZlcnRpbmcgPyB0d2Vlbi5fc3RhcnRBdC5yZXZlcnQoX3JldmVydENvbmZpZ05vS2lsbCkgOiB0d2Vlbi5fc3RhcnRBdC5yZW5kZXIoLTEsIHRydWUpKTtcbiAgICAgICAgdHdlZW4uX3pUaW1lID0gdGltZTtcblxuICAgICAgICBpZiAoIWltbWVkaWF0ZVJlbmRlcikge1xuICAgICAgICAgIF9pbml0VHdlZW4odHdlZW4uX3N0YXJ0QXQsIF90aW55TnVtLCBfdGlueU51bSk7IC8vZW5zdXJlcyB0aGF0IHRoZSBpbml0aWFsIHZhbHVlcyBhcmUgcmVjb3JkZWRcblxuICAgICAgICB9IGVsc2UgaWYgKCF0aW1lKSB7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdHdlZW4uX3B0ID0gdHdlZW4uX3B0Q2FjaGUgPSAwO1xuICAgIGxhenkgPSBkdXIgJiYgX2lzTm90RmFsc2UobGF6eSkgfHwgbGF6eSAmJiAhZHVyO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IHRhcmdldHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIHRhcmdldCA9IHRhcmdldHNbaV07XG4gICAgICBnc0RhdGEgPSB0YXJnZXQuX2dzYXAgfHwgX2hhcm5lc3ModGFyZ2V0cylbaV0uX2dzYXA7XG4gICAgICB0d2Vlbi5fcHRMb29rdXBbaV0gPSBwdExvb2t1cCA9IHt9O1xuICAgICAgX2xhenlMb29rdXBbZ3NEYXRhLmlkXSAmJiBfbGF6eVR3ZWVucy5sZW5ndGggJiYgX2xhenlSZW5kZXIoKTsgLy9pZiBvdGhlciB0d2VlbnMgb2YgdGhlIHNhbWUgdGFyZ2V0IGhhdmUgcmVjZW50bHkgaW5pdHRlZCBidXQgaGF2ZW4ndCByZW5kZXJlZCB5ZXQsIHdlJ3ZlIGdvdCB0byBmb3JjZSB0aGUgcmVuZGVyIHNvIHRoYXQgdGhlIHN0YXJ0aW5nIHZhbHVlcyBhcmUgY29ycmVjdCAoaW1hZ2luZSBwb3B1bGF0aW5nIGEgdGltZWxpbmUgd2l0aCBhIGJ1bmNoIG9mIHNlcXVlbnRpYWwgdHdlZW5zIGFuZCB0aGVuIGp1bXBpbmcgdG8gdGhlIGVuZClcblxuICAgICAgaW5kZXggPSBmdWxsVGFyZ2V0cyA9PT0gdGFyZ2V0cyA/IGkgOiBmdWxsVGFyZ2V0cy5pbmRleE9mKHRhcmdldCk7XG5cbiAgICAgIGlmIChoYXJuZXNzICYmIChwbHVnaW4gPSBuZXcgaGFybmVzcygpKS5pbml0KHRhcmdldCwgaGFybmVzc1ZhcnMgfHwgY2xlYW5WYXJzLCB0d2VlbiwgaW5kZXgsIGZ1bGxUYXJnZXRzKSAhPT0gZmFsc2UpIHtcbiAgICAgICAgdHdlZW4uX3B0ID0gcHQgPSBuZXcgUHJvcFR3ZWVuKHR3ZWVuLl9wdCwgdGFyZ2V0LCBwbHVnaW4ubmFtZSwgMCwgMSwgcGx1Z2luLnJlbmRlciwgcGx1Z2luLCAwLCBwbHVnaW4ucHJpb3JpdHkpO1xuXG4gICAgICAgIHBsdWdpbi5fcHJvcHMuZm9yRWFjaChmdW5jdGlvbiAobmFtZSkge1xuICAgICAgICAgIHB0TG9va3VwW25hbWVdID0gcHQ7XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHBsdWdpbi5wcmlvcml0eSAmJiAoaGFzUHJpb3JpdHkgPSAxKTtcbiAgICAgIH1cblxuICAgICAgaWYgKCFoYXJuZXNzIHx8IGhhcm5lc3NWYXJzKSB7XG4gICAgICAgIGZvciAocCBpbiBjbGVhblZhcnMpIHtcbiAgICAgICAgICBpZiAoX3BsdWdpbnNbcF0gJiYgKHBsdWdpbiA9IF9jaGVja1BsdWdpbihwLCBjbGVhblZhcnMsIHR3ZWVuLCBpbmRleCwgdGFyZ2V0LCBmdWxsVGFyZ2V0cykpKSB7XG4gICAgICAgICAgICBwbHVnaW4ucHJpb3JpdHkgJiYgKGhhc1ByaW9yaXR5ID0gMSk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHB0TG9va3VwW3BdID0gcHQgPSBfYWRkUHJvcFR3ZWVuLmNhbGwodHdlZW4sIHRhcmdldCwgcCwgXCJnZXRcIiwgY2xlYW5WYXJzW3BdLCBpbmRleCwgZnVsbFRhcmdldHMsIDAsIHZhcnMuc3RyaW5nRmlsdGVyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdHdlZW4uX29wICYmIHR3ZWVuLl9vcFtpXSAmJiB0d2Vlbi5raWxsKHRhcmdldCwgdHdlZW4uX29wW2ldKTtcblxuICAgICAgaWYgKGF1dG9PdmVyd3JpdGUgJiYgdHdlZW4uX3B0KSB7XG4gICAgICAgIF9vdmVyd3JpdGluZ1R3ZWVuID0gdHdlZW47XG5cbiAgICAgICAgX2dsb2JhbFRpbWVsaW5lLmtpbGxUd2VlbnNPZih0YXJnZXQsIHB0TG9va3VwLCB0d2Vlbi5nbG9iYWxUaW1lKHRpbWUpKTsgLy8gbWFrZSBzdXJlIHRoZSBvdmVyd3JpdGluZyBkb2Vzbid0IG92ZXJ3cml0ZSBUSElTIHR3ZWVuISEhXG5cblxuICAgICAgICBvdmVyd3JpdHRlbiA9ICF0d2Vlbi5wYXJlbnQ7XG4gICAgICAgIF9vdmVyd3JpdGluZ1R3ZWVuID0gMDtcbiAgICAgIH1cblxuICAgICAgdHdlZW4uX3B0ICYmIGxhenkgJiYgKF9sYXp5TG9va3VwW2dzRGF0YS5pZF0gPSAxKTtcbiAgICB9XG5cbiAgICBoYXNQcmlvcml0eSAmJiBfc29ydFByb3BUd2VlbnNCeVByaW9yaXR5KHR3ZWVuKTtcbiAgICB0d2Vlbi5fb25Jbml0ICYmIHR3ZWVuLl9vbkluaXQodHdlZW4pOyAvL3BsdWdpbnMgbGlrZSBSb3VuZFByb3BzIG11c3Qgd2FpdCB1bnRpbCBBTEwgb2YgdGhlIFByb3BUd2VlbnMgYXJlIGluc3RhbnRpYXRlZC4gSW4gdGhlIHBsdWdpbidzIGluaXQoKSBmdW5jdGlvbiwgaXQgc2V0cyB0aGUgX29uSW5pdCBvbiB0aGUgdHdlZW4gaW5zdGFuY2UuIE1heSBub3QgYmUgcHJldHR5L2ludHVpdGl2ZSwgYnV0IGl0J3MgZmFzdCBhbmQga2VlcHMgZmlsZSBzaXplIGRvd24uXG4gIH1cblxuICB0d2Vlbi5fb25VcGRhdGUgPSBvblVwZGF0ZTtcbiAgdHdlZW4uX2luaXR0ZWQgPSAoIXR3ZWVuLl9vcCB8fCB0d2Vlbi5fcHQpICYmICFvdmVyd3JpdHRlbjsgLy8gaWYgb3ZlcndyaXR0ZW5Qcm9wcyByZXN1bHRlZCBpbiB0aGUgZW50aXJlIHR3ZWVuIGJlaW5nIGtpbGxlZCwgZG8gTk9UIGZsYWcgaXQgYXMgaW5pdHRlZCBvciBlbHNlIGl0IG1heSByZW5kZXIgZm9yIG9uZSB0aWNrLlxuXG4gIGtleWZyYW1lcyAmJiB0aW1lIDw9IDAgJiYgdGwucmVuZGVyKF9iaWdOdW0sIHRydWUsIHRydWUpOyAvLyBpZiB0aGVyZSdzIGEgMCUga2V5ZnJhbWUsIGl0J2xsIHJlbmRlciBpbiB0aGUgXCJiZWZvcmVcIiBzdGF0ZSBmb3IgYW55IHN0YWdnZXJlZC9kZWxheWVkIGFuaW1hdGlvbnMgdGh1cyB3aGVuIHRoZSBmb2xsb3dpbmcgdHdlZW4gaW5pdGlhbGl6ZXMsIGl0J2xsIHVzZSB0aGUgXCJiZWZvcmVcIiBzdGF0ZSBpbnN0ZWFkIG9mIHRoZSBcImFmdGVyXCIgc3RhdGUgYXMgdGhlIGluaXRpYWwgdmFsdWVzLlxufSxcbiAgICBfdXBkYXRlUHJvcFR3ZWVucyA9IGZ1bmN0aW9uIF91cGRhdGVQcm9wVHdlZW5zKHR3ZWVuLCBwcm9wZXJ0eSwgdmFsdWUsIHN0YXJ0LCBzdGFydElzUmVsYXRpdmUsIHJhdGlvLCB0aW1lLCBza2lwUmVjdXJzaW9uKSB7XG4gIHZhciBwdENhY2hlID0gKHR3ZWVuLl9wdCAmJiB0d2Vlbi5fcHRDYWNoZSB8fCAodHdlZW4uX3B0Q2FjaGUgPSB7fSkpW3Byb3BlcnR5XSxcbiAgICAgIHB0LFxuICAgICAgcm9vdFBULFxuICAgICAgbG9va3VwLFxuICAgICAgaTtcblxuICBpZiAoIXB0Q2FjaGUpIHtcbiAgICBwdENhY2hlID0gdHdlZW4uX3B0Q2FjaGVbcHJvcGVydHldID0gW107XG4gICAgbG9va3VwID0gdHdlZW4uX3B0TG9va3VwO1xuICAgIGkgPSB0d2Vlbi5fdGFyZ2V0cy5sZW5ndGg7XG5cbiAgICB3aGlsZSAoaS0tKSB7XG4gICAgICBwdCA9IGxvb2t1cFtpXVtwcm9wZXJ0eV07XG5cbiAgICAgIGlmIChwdCAmJiBwdC5kICYmIHB0LmQuX3B0KSB7XG4gICAgICAgIC8vIGl0J3MgYSBwbHVnaW4sIHNvIGZpbmQgdGhlIG5lc3RlZCBQcm9wVHdlZW5cbiAgICAgICAgcHQgPSBwdC5kLl9wdDtcblxuICAgICAgICB3aGlsZSAocHQgJiYgcHQucCAhPT0gcHJvcGVydHkgJiYgcHQuZnAgIT09IHByb3BlcnR5KSB7XG4gICAgICAgICAgLy8gXCJmcFwiIGlzIGZ1bmN0aW9uUGFyYW0gZm9yIHRoaW5ncyBsaWtlIHNldHRpbmcgQ1NTIHZhcmlhYmxlcyB3aGljaCByZXF1aXJlIC5zZXRQcm9wZXJ0eShcIi0tdmFyLW5hbWVcIiwgdmFsdWUpXG4gICAgICAgICAgcHQgPSBwdC5fbmV4dDtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoIXB0KSB7XG4gICAgICAgIC8vIHRoZXJlIGlzIG5vIFByb3BUd2VlbiBhc3NvY2lhdGVkIHdpdGggdGhhdCBwcm9wZXJ0eSwgc28gd2UgbXVzdCBGT1JDRSBvbmUgdG8gYmUgY3JlYXRlZCBhbmQgZGl0Y2ggb3V0IG9mIHRoaXNcbiAgICAgICAgLy8gaWYgdGhlIHR3ZWVuIGhhcyBvdGhlciBwcm9wZXJ0aWVzIHRoYXQgYWxyZWFkeSByZW5kZXJlZCBhdCBuZXcgcG9zaXRpb25zLCB3ZSdkIG5vcm1hbGx5IGhhdmUgdG8gcmV3aW5kIHRvIHB1dCB0aGVtIGJhY2sgbGlrZSB0d2Vlbi5yZW5kZXIoMCwgdHJ1ZSkgYmVmb3JlIGZvcmNpbmcgYW4gX2luaXRUd2VlbigpLCBidXQgdGhhdCBjYW4gY3JlYXRlIGFub3RoZXIgZWRnZSBjYXNlIGxpa2UgdHdlZW5pbmcgYSB0aW1lbGluZSdzIHByb2dyZXNzIHdvdWxkIHRyaWdnZXIgb25VcGRhdGVzIHRvIGZpcmUgd2hpY2ggY291bGQgbW92ZSBvdGhlciB0aGluZ3MgYXJvdW5kLiBJdCdzIGJldHRlciB0byBqdXN0IGluZm9ybSB1c2VycyB0aGF0IC5yZXNldFRvKCkgc2hvdWxkIE9OTFkgYmUgdXNlZCBmb3IgdHdlZW5zIHRoYXQgYWxyZWFkeSBoYXZlIHRoYXQgcHJvcGVydHkuIEZvciBleGFtcGxlLCB5b3UgY2FuJ3QgZ3NhcC50byguLi57IHk6IDAgfSkgYW5kIHRoZW4gdHdlZW4ucmVzdFRvKFwieFwiLCAyMDApIGZvciBleGFtcGxlLlxuICAgICAgICBfZm9yY2VBbGxQcm9wVHdlZW5zID0gMTsgLy8gb3RoZXJ3aXNlLCB3aGVuIHdlIF9hZGRQcm9wVHdlZW4oKSBhbmQgaXQgZmluZHMgbm8gY2hhbmdlIGJldHdlZW4gdGhlIHN0YXJ0IGFuZCBlbmQgdmFsdWVzLCBpdCBza2lwcyBjcmVhdGluZyBhIFByb3BUd2VlbiAoZm9yIGVmZmljaWVuY3kuLi53aHkgdHdlZW4gd2hlbiB0aGVyZSdzIG5vIGRpZmZlcmVuY2U/KSBidXQgaW4gdGhpcyBjYXNlIHdlIE5FRUQgdGhhdCBQcm9wVHdlZW4gY3JlYXRlZCBzbyB3ZSBjYW4gZWRpdCBpdC5cblxuICAgICAgICB0d2Vlbi52YXJzW3Byb3BlcnR5XSA9IFwiKz0wXCI7XG5cbiAgICAgICAgX2luaXRUd2Vlbih0d2VlbiwgdGltZSk7XG5cbiAgICAgICAgX2ZvcmNlQWxsUHJvcFR3ZWVucyA9IDA7XG4gICAgICAgIHJldHVybiBza2lwUmVjdXJzaW9uID8gX3dhcm4ocHJvcGVydHkgKyBcIiBub3QgZWxpZ2libGUgZm9yIHJlc2V0LiBUcnkgc3BsaXR0aW5nIGludG8gaW5kaXZpZHVhbCBwcm9wZXJ0aWVzXCIpIDogMTsgLy8gaWYgc29tZW9uZSB0cmllcyB0byBkbyBhIHF1aWNrVG8oKSBvbiBhIHNwZWNpYWwgcHJvcGVydHkgbGlrZSBib3JkZXJSYWRpdXMgd2hpY2ggbXVzdCBnZXQgc3BsaXQgaW50byA0IGRpZmZlcmVudCBwcm9wZXJ0aWVzLCB0aGF0J3Mgbm90IGVsaWdpYmxlIGZvciAucmVzZXRUbygpLlxuICAgICAgfVxuXG4gICAgICBwdENhY2hlLnB1c2gocHQpO1xuICAgIH1cbiAgfVxuXG4gIGkgPSBwdENhY2hlLmxlbmd0aDtcblxuICB3aGlsZSAoaS0tKSB7XG4gICAgcm9vdFBUID0gcHRDYWNoZVtpXTtcbiAgICBwdCA9IHJvb3RQVC5fcHQgfHwgcm9vdFBUOyAvLyBjb21wbGV4IHZhbHVlcyBtYXkgaGF2ZSBuZXN0ZWQgUHJvcFR3ZWVucy4gV2Ugb25seSBhY2NvbW1vZGF0ZSB0aGUgRklSU1QgdmFsdWUuXG5cbiAgICBwdC5zID0gKHN0YXJ0IHx8IHN0YXJ0ID09PSAwKSAmJiAhc3RhcnRJc1JlbGF0aXZlID8gc3RhcnQgOiBwdC5zICsgKHN0YXJ0IHx8IDApICsgcmF0aW8gKiBwdC5jO1xuICAgIHB0LmMgPSB2YWx1ZSAtIHB0LnM7XG4gICAgcm9vdFBULmUgJiYgKHJvb3RQVC5lID0gX3JvdW5kKHZhbHVlKSArIGdldFVuaXQocm9vdFBULmUpKTsgLy8gbWFpbmx5IGZvciBDU1NQbHVnaW4gKGVuZCB2YWx1ZSlcblxuICAgIHJvb3RQVC5iICYmIChyb290UFQuYiA9IHB0LnMgKyBnZXRVbml0KHJvb3RQVC5iKSk7IC8vIChiZWdpbm5pbmcgdmFsdWUpXG4gIH1cbn0sXG4gICAgX2FkZEFsaWFzZXNUb1ZhcnMgPSBmdW5jdGlvbiBfYWRkQWxpYXNlc1RvVmFycyh0YXJnZXRzLCB2YXJzKSB7XG4gIHZhciBoYXJuZXNzID0gdGFyZ2V0c1swXSA/IF9nZXRDYWNoZSh0YXJnZXRzWzBdKS5oYXJuZXNzIDogMCxcbiAgICAgIHByb3BlcnR5QWxpYXNlcyA9IGhhcm5lc3MgJiYgaGFybmVzcy5hbGlhc2VzLFxuICAgICAgY29weSxcbiAgICAgIHAsXG4gICAgICBpLFxuICAgICAgYWxpYXNlcztcblxuICBpZiAoIXByb3BlcnR5QWxpYXNlcykge1xuICAgIHJldHVybiB2YXJzO1xuICB9XG5cbiAgY29weSA9IF9tZXJnZSh7fSwgdmFycyk7XG5cbiAgZm9yIChwIGluIHByb3BlcnR5QWxpYXNlcykge1xuICAgIGlmIChwIGluIGNvcHkpIHtcbiAgICAgIGFsaWFzZXMgPSBwcm9wZXJ0eUFsaWFzZXNbcF0uc3BsaXQoXCIsXCIpO1xuICAgICAgaSA9IGFsaWFzZXMubGVuZ3RoO1xuXG4gICAgICB3aGlsZSAoaS0tKSB7XG4gICAgICAgIGNvcHlbYWxpYXNlc1tpXV0gPSBjb3B5W3BdO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiBjb3B5O1xufSxcbiAgICAvLyBwYXJzZXMgbXVsdGlwbGUgZm9ybWF0cywgbGlrZSB7XCIwJVwiOiB7eDogMTAwfSwge1wiNTAlXCI6IHt4OiAtMjB9fSBhbmQgeyB4OiB7XCIwJVwiOiAxMDAsIFwiNTAlXCI6IC0yMH0gfSwgYW5kIGFuIFwiZWFzZVwiIGNhbiBiZSBzZXQgb24gYW55IG9iamVjdC4gV2UgcG9wdWxhdGUgYW4gXCJhbGxQcm9wc1wiIG9iamVjdCB3aXRoIGFuIEFycmF5IGZvciBlYWNoIHByb3BlcnR5LCBsaWtlIHt4OiBbe30sIHt9XSwgeTpbe30sIHt9XX0gd2l0aCBkYXRhIGZvciBlYWNoIHByb3BlcnR5IHR3ZWVuLiBUaGUgb2JqZWN0cyBoYXZlIGEgXCJ0XCIgKHRpbWUpLCBcInZcIiwgKHZhbHVlKSwgYW5kIFwiZVwiIChlYXNlKSBwcm9wZXJ0eS4gVGhpcyBhbGxvd3MgdXMgdG8gcGllY2UgdG9nZXRoZXIgYSB0aW1lbGluZSBsYXRlci5cbl9wYXJzZUtleWZyYW1lID0gZnVuY3Rpb24gX3BhcnNlS2V5ZnJhbWUocHJvcCwgb2JqLCBhbGxQcm9wcywgZWFzZUVhY2gpIHtcbiAgdmFyIGVhc2UgPSBvYmouZWFzZSB8fCBlYXNlRWFjaCB8fCBcInBvd2VyMS5pbk91dFwiLFxuICAgICAgcCxcbiAgICAgIGE7XG5cbiAgaWYgKF9pc0FycmF5KG9iaikpIHtcbiAgICBhID0gYWxsUHJvcHNbcHJvcF0gfHwgKGFsbFByb3BzW3Byb3BdID0gW10pOyAvLyB0ID0gdGltZSAob3V0IG9mIDEwMCksIHYgPSB2YWx1ZSwgZSA9IGVhc2VcblxuICAgIG9iai5mb3JFYWNoKGZ1bmN0aW9uICh2YWx1ZSwgaSkge1xuICAgICAgcmV0dXJuIGEucHVzaCh7XG4gICAgICAgIHQ6IGkgLyAob2JqLmxlbmd0aCAtIDEpICogMTAwLFxuICAgICAgICB2OiB2YWx1ZSxcbiAgICAgICAgZTogZWFzZVxuICAgICAgfSk7XG4gICAgfSk7XG4gIH0gZWxzZSB7XG4gICAgZm9yIChwIGluIG9iaikge1xuICAgICAgYSA9IGFsbFByb3BzW3BdIHx8IChhbGxQcm9wc1twXSA9IFtdKTtcbiAgICAgIHAgPT09IFwiZWFzZVwiIHx8IGEucHVzaCh7XG4gICAgICAgIHQ6IHBhcnNlRmxvYXQocHJvcCksXG4gICAgICAgIHY6IG9ialtwXSxcbiAgICAgICAgZTogZWFzZVxuICAgICAgfSk7XG4gICAgfVxuICB9XG59LFxuICAgIF9wYXJzZUZ1bmNPclN0cmluZyA9IGZ1bmN0aW9uIF9wYXJzZUZ1bmNPclN0cmluZyh2YWx1ZSwgdHdlZW4sIGksIHRhcmdldCwgdGFyZ2V0cykge1xuICByZXR1cm4gX2lzRnVuY3Rpb24odmFsdWUpID8gdmFsdWUuY2FsbCh0d2VlbiwgaSwgdGFyZ2V0LCB0YXJnZXRzKSA6IF9pc1N0cmluZyh2YWx1ZSkgJiYgfnZhbHVlLmluZGV4T2YoXCJyYW5kb20oXCIpID8gX3JlcGxhY2VSYW5kb20odmFsdWUpIDogdmFsdWU7XG59LFxuICAgIF9zdGFnZ2VyVHdlZW5Qcm9wcyA9IF9jYWxsYmFja05hbWVzICsgXCJyZXBlYXQscmVwZWF0RGVsYXkseW95byxyZXBlYXRSZWZyZXNoLHlveW9FYXNlLGVhc2VSZXZlcnNlLGF1dG9SZXZlcnRcIixcbiAgICBfc3RhZ2dlclByb3BzVG9Ta2lwID0ge307XG5cbl9mb3JFYWNoTmFtZShfc3RhZ2dlclR3ZWVuUHJvcHMgKyBcIixpZCxzdGFnZ2VyLGRlbGF5LGR1cmF0aW9uLHBhdXNlZCxzY3JvbGxUcmlnZ2VyXCIsIGZ1bmN0aW9uIChuYW1lKSB7XG4gIHJldHVybiBfc3RhZ2dlclByb3BzVG9Ta2lwW25hbWVdID0gMTtcbn0pO1xuXG5fc3RhZ2dlclR3ZWVuUHJvcHMgPSBfc3RhZ2dlclR3ZWVuUHJvcHMuc3BsaXQoXCIsXCIpO1xuLypcbiAqIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gKiBUV0VFTlxuICogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbiAqL1xuXG5leHBvcnQgdmFyIFR3ZWVuID0gLyojX19QVVJFX18qL2Z1bmN0aW9uIChfQW5pbWF0aW9uMikge1xuICBfaW5oZXJpdHNMb29zZShUd2VlbiwgX0FuaW1hdGlvbjIpO1xuXG4gIGZ1bmN0aW9uIFR3ZWVuKHRhcmdldHMsIHZhcnMsIHBvc2l0aW9uLCBza2lwSW5oZXJpdCkge1xuICAgIHZhciBfdGhpczM7XG5cbiAgICBpZiAodHlwZW9mIHZhcnMgPT09IFwibnVtYmVyXCIpIHtcbiAgICAgIHBvc2l0aW9uLmR1cmF0aW9uID0gdmFycztcbiAgICAgIHZhcnMgPSBwb3NpdGlvbjtcbiAgICAgIHBvc2l0aW9uID0gbnVsbDtcbiAgICB9XG5cbiAgICBfdGhpczMgPSBfQW5pbWF0aW9uMi5jYWxsKHRoaXMsIHNraXBJbmhlcml0ID8gdmFycyA6IF9pbmhlcml0RGVmYXVsdHModmFycykpIHx8IHRoaXM7XG4gICAgdmFyIF90aGlzMyR2YXJzID0gX3RoaXMzLnZhcnMsXG4gICAgICAgIGR1cmF0aW9uID0gX3RoaXMzJHZhcnMuZHVyYXRpb24sXG4gICAgICAgIGRlbGF5ID0gX3RoaXMzJHZhcnMuZGVsYXksXG4gICAgICAgIGltbWVkaWF0ZVJlbmRlciA9IF90aGlzMyR2YXJzLmltbWVkaWF0ZVJlbmRlcixcbiAgICAgICAgc3RhZ2dlciA9IF90aGlzMyR2YXJzLnN0YWdnZXIsXG4gICAgICAgIG92ZXJ3cml0ZSA9IF90aGlzMyR2YXJzLm92ZXJ3cml0ZSxcbiAgICAgICAga2V5ZnJhbWVzID0gX3RoaXMzJHZhcnMua2V5ZnJhbWVzLFxuICAgICAgICBkZWZhdWx0cyA9IF90aGlzMyR2YXJzLmRlZmF1bHRzLFxuICAgICAgICBzY3JvbGxUcmlnZ2VyID0gX3RoaXMzJHZhcnMuc2Nyb2xsVHJpZ2dlcixcbiAgICAgICAgcGFyZW50ID0gdmFycy5wYXJlbnQgfHwgX2dsb2JhbFRpbWVsaW5lLFxuICAgICAgICBwYXJzZWRUYXJnZXRzID0gKF9pc0FycmF5KHRhcmdldHMpIHx8IF9pc1R5cGVkQXJyYXkodGFyZ2V0cykgPyBfaXNOdW1iZXIodGFyZ2V0c1swXSkgOiBcImxlbmd0aFwiIGluIHZhcnMpID8gW3RhcmdldHNdIDogdG9BcnJheSh0YXJnZXRzKSxcbiAgICAgICAgdGwsXG4gICAgICAgIGksXG4gICAgICAgIGNvcHksXG4gICAgICAgIGwsXG4gICAgICAgIHAsXG4gICAgICAgIGN1clRhcmdldCxcbiAgICAgICAgc3RhZ2dlckZ1bmMsXG4gICAgICAgIHN0YWdnZXJWYXJzVG9NZXJnZTtcbiAgICBfdGhpczMuX3RhcmdldHMgPSBwYXJzZWRUYXJnZXRzLmxlbmd0aCA/IF9oYXJuZXNzKHBhcnNlZFRhcmdldHMpIDogX3dhcm4oXCJHU0FQIHRhcmdldCBcIiArIHRhcmdldHMgKyBcIiBub3QgZm91bmQuIGh0dHBzOi8vZ3NhcC5jb21cIiwgIV9jb25maWcubnVsbFRhcmdldFdhcm4pIHx8IFtdO1xuICAgIF90aGlzMy5fcHRMb29rdXAgPSBbXTsgLy9Qcm9wVHdlZW4gbG9va3VwLiBBbiBhcnJheSBjb250YWluaW5nIGFuIG9iamVjdCBmb3IgZWFjaCB0YXJnZXQsIGhhdmluZyBrZXlzIGZvciBlYWNoIHR3ZWVuaW5nIHByb3BlcnR5XG5cbiAgICBfdGhpczMuX292ZXJ3cml0ZSA9IG92ZXJ3cml0ZTtcblxuICAgIGlmIChrZXlmcmFtZXMgfHwgc3RhZ2dlciB8fCBfaXNGdW5jT3JTdHJpbmcoZHVyYXRpb24pIHx8IF9pc0Z1bmNPclN0cmluZyhkZWxheSkpIHtcbiAgICAgIHZhcnMgPSBfdGhpczMudmFycztcbiAgICAgIHZhciBlYXNlUmV2ZXJzZSA9IHZhcnMuZWFzZVJldmVyc2UgfHwgdmFycy55b3lvRWFzZTtcbiAgICAgIHRsID0gX3RoaXMzLnRpbWVsaW5lID0gbmV3IFRpbWVsaW5lKHtcbiAgICAgICAgZGF0YTogXCJuZXN0ZWRcIixcbiAgICAgICAgZGVmYXVsdHM6IGRlZmF1bHRzIHx8IHt9LFxuICAgICAgICB0YXJnZXRzOiBwYXJlbnQgJiYgcGFyZW50LmRhdGEgPT09IFwibmVzdGVkXCIgPyBwYXJlbnQudmFycy50YXJnZXRzIDogcGFyc2VkVGFyZ2V0c1xuICAgICAgfSk7IC8vIHdlIG5lZWQgdG8gc3RvcmUgdGhlIHRhcmdldHMgYmVjYXVzZSBmb3Igc3RhZ2dlcnMgYW5kIGtleWZyYW1lcywgd2UgZW5kIHVwIGNyZWF0aW5nIGFuIGluZGl2aWR1YWwgdHdlZW4gZm9yIGVhY2ggYnV0IGZ1bmN0aW9uLWJhc2VkIHZhbHVlcyBuZWVkIHRvIGtub3cgdGhlIGluZGV4IGFuZCB0aGUgd2hvbGUgQXJyYXkgb2YgdGFyZ2V0cy5cblxuICAgICAgdGwua2lsbCgpO1xuICAgICAgdGwucGFyZW50ID0gdGwuX2RwID0gX2Fzc2VydFRoaXNJbml0aWFsaXplZChfdGhpczMpO1xuICAgICAgdGwuX3N0YXJ0ID0gMDtcblxuICAgICAgaWYgKHN0YWdnZXIgfHwgX2lzRnVuY09yU3RyaW5nKGR1cmF0aW9uKSB8fCBfaXNGdW5jT3JTdHJpbmcoZGVsYXkpKSB7XG4gICAgICAgIGwgPSBwYXJzZWRUYXJnZXRzLmxlbmd0aDtcbiAgICAgICAgc3RhZ2dlckZ1bmMgPSBzdGFnZ2VyICYmIGRpc3RyaWJ1dGUoc3RhZ2dlcik7XG5cbiAgICAgICAgaWYgKF9pc09iamVjdChzdGFnZ2VyKSkge1xuICAgICAgICAgIC8vdXNlcnMgY2FuIHBhc3MgaW4gY2FsbGJhY2tzIGxpa2Ugb25TdGFydC9vbkNvbXBsZXRlIGluIHRoZSBzdGFnZ2VyIG9iamVjdC4gVGhlc2Ugc2hvdWxkIGZpcmUgd2l0aCBlYWNoIGluZGl2aWR1YWwgdHdlZW4uXG4gICAgICAgICAgZm9yIChwIGluIHN0YWdnZXIpIHtcbiAgICAgICAgICAgIGlmICh+X3N0YWdnZXJUd2VlblByb3BzLmluZGV4T2YocCkpIHtcbiAgICAgICAgICAgICAgc3RhZ2dlclZhcnNUb01lcmdlIHx8IChzdGFnZ2VyVmFyc1RvTWVyZ2UgPSB7fSk7XG4gICAgICAgICAgICAgIHN0YWdnZXJWYXJzVG9NZXJnZVtwXSA9IHN0YWdnZXJbcF07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgZm9yIChpID0gMDsgaSA8IGw7IGkrKykge1xuICAgICAgICAgIGNvcHkgPSBfY29weUV4Y2x1ZGluZyh2YXJzLCBfc3RhZ2dlclByb3BzVG9Ta2lwKTtcbiAgICAgICAgICBjb3B5LnN0YWdnZXIgPSAwO1xuICAgICAgICAgIGVhc2VSZXZlcnNlICYmIChjb3B5LmVhc2VSZXZlcnNlID0gZWFzZVJldmVyc2UpO1xuICAgICAgICAgIHN0YWdnZXJWYXJzVG9NZXJnZSAmJiBfbWVyZ2UoY29weSwgc3RhZ2dlclZhcnNUb01lcmdlKTtcbiAgICAgICAgICBjdXJUYXJnZXQgPSBwYXJzZWRUYXJnZXRzW2ldOyAvL2Rvbid0IGp1c3QgY29weSBkdXJhdGlvbiBvciBkZWxheSBiZWNhdXNlIGlmIHRoZXkncmUgYSBzdHJpbmcgb3IgZnVuY3Rpb24sIHdlJ2QgZW5kIHVwIGluIGFuIGluZmluaXRlIGxvb3AgYmVjYXVzZSBfaXNGdW5jT3JTdHJpbmcoKSB3b3VsZCBldmFsdWF0ZSBhcyB0cnVlIGluIHRoZSBjaGlsZCB0d2VlbnMsIGVudGVyaW5nIHRoaXMgbG9vcCwgZXRjLiBTbyB3ZSBwYXJzZSB0aGUgdmFsdWUgc3RyYWlnaHQgZnJvbSB2YXJzIGFuZCBkZWZhdWx0IHRvIDAuXG5cbiAgICAgICAgICBjb3B5LmR1cmF0aW9uID0gK19wYXJzZUZ1bmNPclN0cmluZyhkdXJhdGlvbiwgX2Fzc2VydFRoaXNJbml0aWFsaXplZChfdGhpczMpLCBpLCBjdXJUYXJnZXQsIHBhcnNlZFRhcmdldHMpO1xuICAgICAgICAgIGNvcHkuZGVsYXkgPSAoK19wYXJzZUZ1bmNPclN0cmluZyhkZWxheSwgX2Fzc2VydFRoaXNJbml0aWFsaXplZChfdGhpczMpLCBpLCBjdXJUYXJnZXQsIHBhcnNlZFRhcmdldHMpIHx8IDApIC0gX3RoaXMzLl9kZWxheTtcblxuICAgICAgICAgIGlmICghc3RhZ2dlciAmJiBsID09PSAxICYmIGNvcHkuZGVsYXkpIHtcbiAgICAgICAgICAgIC8vIGlmIHNvbWVvbmUgZG9lcyBkZWxheTpcInJhbmRvbSgxLCA1KVwiLCByZXBlYXQ6LTEsIGZvciBleGFtcGxlLCB0aGUgZGVsYXkgc2hvdWxkbid0IGJlIGluc2lkZSB0aGUgcmVwZWF0LlxuICAgICAgICAgICAgX3RoaXMzLl9kZWxheSA9IGRlbGF5ID0gY29weS5kZWxheTtcbiAgICAgICAgICAgIF90aGlzMy5fc3RhcnQgKz0gZGVsYXk7XG4gICAgICAgICAgICBjb3B5LmRlbGF5ID0gMDtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICB0bC50byhjdXJUYXJnZXQsIGNvcHksIHN0YWdnZXJGdW5jID8gc3RhZ2dlckZ1bmMoaSwgY3VyVGFyZ2V0LCBwYXJzZWRUYXJnZXRzKSA6IDApO1xuICAgICAgICAgIHRsLl9lYXNlID0gX2Vhc2VNYXAubm9uZTtcbiAgICAgICAgfVxuXG4gICAgICAgIHRsLmR1cmF0aW9uKCkgPyBkdXJhdGlvbiA9IGRlbGF5ID0gMCA6IF90aGlzMy50aW1lbGluZSA9IDA7IC8vIGlmIHRoZSB0aW1lbGluZSdzIGR1cmF0aW9uIGlzIDAsIHdlIGRvbid0IG5lZWQgYSB0aW1lbGluZSBpbnRlcm5hbGx5IVxuICAgICAgfSBlbHNlIGlmIChrZXlmcmFtZXMpIHtcbiAgICAgICAgX2luaGVyaXREZWZhdWx0cyhfc2V0RGVmYXVsdHModGwudmFycy5kZWZhdWx0cywge1xuICAgICAgICAgIGVhc2U6IFwibm9uZVwiXG4gICAgICAgIH0pKTtcblxuICAgICAgICB0bC5fZWFzZSA9IF9wYXJzZUVhc2Uoa2V5ZnJhbWVzLmVhc2UgfHwgdmFycy5lYXNlIHx8IFwibm9uZVwiKTtcbiAgICAgICAgdmFyIHRpbWUgPSAwLFxuICAgICAgICAgICAgYSxcbiAgICAgICAgICAgIGtmLFxuICAgICAgICAgICAgdjtcblxuICAgICAgICBpZiAoX2lzQXJyYXkoa2V5ZnJhbWVzKSkge1xuICAgICAgICAgIGtleWZyYW1lcy5mb3JFYWNoKGZ1bmN0aW9uIChmcmFtZSkge1xuICAgICAgICAgICAgcmV0dXJuIHRsLnRvKHBhcnNlZFRhcmdldHMsIGZyYW1lLCBcIj5cIik7XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgdGwuZHVyYXRpb24oKTsgLy8gdG8gZW5zdXJlIHRsLl9kdXIgaXMgY2FjaGVkIGJlY2F1c2Ugd2UgdGFwIGludG8gaXQgZm9yIHBlcmZvcm1hbmNlIHB1cnBvc2VzIGluIHRoZSByZW5kZXIoKSBtZXRob2QuXG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29weSA9IHt9O1xuXG4gICAgICAgICAgZm9yIChwIGluIGtleWZyYW1lcykge1xuICAgICAgICAgICAgcCA9PT0gXCJlYXNlXCIgfHwgcCA9PT0gXCJlYXNlRWFjaFwiIHx8IF9wYXJzZUtleWZyYW1lKHAsIGtleWZyYW1lc1twXSwgY29weSwga2V5ZnJhbWVzLmVhc2VFYWNoKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBmb3IgKHAgaW4gY29weSkge1xuICAgICAgICAgICAgYSA9IGNvcHlbcF0uc29ydChmdW5jdGlvbiAoYSwgYikge1xuICAgICAgICAgICAgICByZXR1cm4gYS50IC0gYi50O1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB0aW1lID0gMDtcblxuICAgICAgICAgICAgZm9yIChpID0gMDsgaSA8IGEubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgICAga2YgPSBhW2ldO1xuICAgICAgICAgICAgICB2ID0ge1xuICAgICAgICAgICAgICAgIGVhc2U6IGtmLmUsXG4gICAgICAgICAgICAgICAgZHVyYXRpb246IChrZi50IC0gKGkgPyBhW2kgLSAxXS50IDogMCkpIC8gMTAwICogZHVyYXRpb25cbiAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgICAgdltwXSA9IGtmLnY7XG4gICAgICAgICAgICAgIHRsLnRvKHBhcnNlZFRhcmdldHMsIHYsIHRpbWUpO1xuICAgICAgICAgICAgICB0aW1lICs9IHYuZHVyYXRpb247XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgdGwuZHVyYXRpb24oKSA8IGR1cmF0aW9uICYmIHRsLnRvKHt9LCB7XG4gICAgICAgICAgICBkdXJhdGlvbjogZHVyYXRpb24gLSB0bC5kdXJhdGlvbigpXG4gICAgICAgICAgfSk7IC8vIGluIGNhc2Uga2V5ZnJhbWVzIGRpZG4ndCBnbyB0byAxMDAlXG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgZHVyYXRpb24gfHwgX3RoaXMzLmR1cmF0aW9uKGR1cmF0aW9uID0gdGwuZHVyYXRpb24oKSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIF90aGlzMy50aW1lbGluZSA9IDA7IC8vc3BlZWQgb3B0aW1pemF0aW9uLCBmYXN0ZXIgbG9va3VwcyAobm8gZ29pbmcgdXAgdGhlIHByb3RvdHlwZSBjaGFpbilcbiAgICB9XG5cbiAgICBpZiAob3ZlcndyaXRlID09PSB0cnVlICYmICFfc3VwcHJlc3NPdmVyd3JpdGVzKSB7XG4gICAgICBfb3ZlcndyaXRpbmdUd2VlbiA9IF9hc3NlcnRUaGlzSW5pdGlhbGl6ZWQoX3RoaXMzKTtcblxuICAgICAgX2dsb2JhbFRpbWVsaW5lLmtpbGxUd2VlbnNPZihwYXJzZWRUYXJnZXRzKTtcblxuICAgICAgX292ZXJ3cml0aW5nVHdlZW4gPSAwO1xuICAgIH1cblxuICAgIF9hZGRUb1RpbWVsaW5lKHBhcmVudCwgX2Fzc2VydFRoaXNJbml0aWFsaXplZChfdGhpczMpLCBwb3NpdGlvbik7XG5cbiAgICB2YXJzLnJldmVyc2VkICYmIF90aGlzMy5yZXZlcnNlKCk7XG4gICAgdmFycy5wYXVzZWQgJiYgX3RoaXMzLnBhdXNlZCh0cnVlKTtcblxuICAgIGlmIChpbW1lZGlhdGVSZW5kZXIgfHwgIWR1cmF0aW9uICYmICFrZXlmcmFtZXMgJiYgX3RoaXMzLl9zdGFydCA9PT0gX3JvdW5kUHJlY2lzZShwYXJlbnQuX3RpbWUpICYmIF9pc05vdEZhbHNlKGltbWVkaWF0ZVJlbmRlcikgJiYgX2hhc05vUGF1c2VkQW5jZXN0b3JzKF9hc3NlcnRUaGlzSW5pdGlhbGl6ZWQoX3RoaXMzKSkgJiYgcGFyZW50LmRhdGEgIT09IFwibmVzdGVkXCIpIHtcbiAgICAgIF90aGlzMy5fdFRpbWUgPSAtX3RpbnlOdW07IC8vZm9yY2VzIGEgcmVuZGVyIHdpdGhvdXQgaGF2aW5nIHRvIHNldCB0aGUgcmVuZGVyKCkgXCJmb3JjZVwiIHBhcmFtZXRlciB0byB0cnVlIGJlY2F1c2Ugd2Ugd2FudCB0byBhbGxvdyBsYXp5aW5nIGJ5IGRlZmF1bHQgKHVzaW5nIHRoZSBcImZvcmNlXCIgcGFyYW1ldGVyIGFsd2F5cyBmb3JjZXMgYW4gaW1tZWRpYXRlIGZ1bGwgcmVuZGVyKVxuXG4gICAgICBfdGhpczMucmVuZGVyKE1hdGgubWF4KDAsIC1kZWxheSkgfHwgMCk7IC8vaW4gY2FzZSBkZWxheSBpcyBuZWdhdGl2ZVxuXG4gICAgfVxuXG4gICAgc2Nyb2xsVHJpZ2dlciAmJiBfc2Nyb2xsVHJpZ2dlcihfYXNzZXJ0VGhpc0luaXRpYWxpemVkKF90aGlzMyksIHNjcm9sbFRyaWdnZXIpO1xuICAgIHJldHVybiBfdGhpczM7XG4gIH1cblxuICB2YXIgX3Byb3RvMyA9IFR3ZWVuLnByb3RvdHlwZTtcblxuICBfcHJvdG8zLnJlbmRlciA9IGZ1bmN0aW9uIHJlbmRlcih0b3RhbFRpbWUsIHN1cHByZXNzRXZlbnRzLCBmb3JjZSkge1xuICAgIHZhciBwcmV2VGltZSA9IHRoaXMuX3RpbWUsXG4gICAgICAgIHREdXIgPSB0aGlzLl90RHVyLFxuICAgICAgICBkdXIgPSB0aGlzLl9kdXIsXG4gICAgICAgIGlzTmVnYXRpdmUgPSB0b3RhbFRpbWUgPCAwLFxuICAgICAgICB0VGltZSA9IHRvdGFsVGltZSA+IHREdXIgLSBfdGlueU51bSAmJiAhaXNOZWdhdGl2ZSA/IHREdXIgOiB0b3RhbFRpbWUgPCBfdGlueU51bSA/IDAgOiB0b3RhbFRpbWUsXG4gICAgICAgIHRpbWUsXG4gICAgICAgIHB0LFxuICAgICAgICBpdGVyYXRpb24sXG4gICAgICAgIGN5Y2xlRHVyYXRpb24sXG4gICAgICAgIHByZXZJdGVyYXRpb24sXG4gICAgICAgIGlzWW95byxcbiAgICAgICAgcmF0aW8sXG4gICAgICAgIHRpbWVsaW5lO1xuXG4gICAgaWYgKCFkdXIpIHtcbiAgICAgIF9yZW5kZXJaZXJvRHVyYXRpb25Ud2Vlbih0aGlzLCB0b3RhbFRpbWUsIHN1cHByZXNzRXZlbnRzLCBmb3JjZSk7XG4gICAgfSBlbHNlIGlmICh0VGltZSAhPT0gdGhpcy5fdFRpbWUgfHwgIXRvdGFsVGltZSB8fCBmb3JjZSB8fCAhdGhpcy5faW5pdHRlZCAmJiB0aGlzLl90VGltZSB8fCB0aGlzLl9zdGFydEF0ICYmIHRoaXMuX3pUaW1lIDwgMCAhPT0gaXNOZWdhdGl2ZSB8fCB0aGlzLl9sYXp5KSB7XG4gICAgICAvLyB0aGlzIHNlbnNlcyBpZiB3ZSdyZSBjcm9zc2luZyBvdmVyIHRoZSBzdGFydCB0aW1lLCBpbiB3aGljaCBjYXNlIHdlIG11c3QgcmVjb3JkIF96VGltZSBhbmQgZm9yY2UgdGhlIHJlbmRlciwgYnV0IHdlIGRvIGl0IGluIHRoaXMgbGVuZ3RoeSBjb25kaXRpb25hbCB3YXkgZm9yIHBlcmZvcm1hbmNlIHJlYXNvbnMgKHVzdWFsbHkgd2UgY2FuIHNraXAgdGhlIGNhbGN1bGF0aW9ucyk6IHRoaXMuX2luaXR0ZWQgJiYgKHRoaXMuX3pUaW1lIDwgMCkgIT09ICh0b3RhbFRpbWUgPCAwKVxuICAgICAgdGltZSA9IHRUaW1lO1xuICAgICAgdGltZWxpbmUgPSB0aGlzLnRpbWVsaW5lO1xuXG4gICAgICBpZiAodGhpcy5fcmVwZWF0KSB7XG4gICAgICAgIC8vYWRqdXN0IHRoZSB0aW1lIGZvciByZXBlYXRzIGFuZCB5b3lvc1xuICAgICAgICBjeWNsZUR1cmF0aW9uID0gZHVyICsgdGhpcy5fckRlbGF5O1xuXG4gICAgICAgIGlmICh0aGlzLl9yZXBlYXQgPCAtMSAmJiBpc05lZ2F0aXZlKSB7XG4gICAgICAgICAgcmV0dXJuIHRoaXMudG90YWxUaW1lKGN5Y2xlRHVyYXRpb24gKiAxMDAgKyB0b3RhbFRpbWUsIHN1cHByZXNzRXZlbnRzLCBmb3JjZSk7XG4gICAgICAgIH1cblxuICAgICAgICB0aW1lID0gX3JvdW5kUHJlY2lzZSh0VGltZSAlIGN5Y2xlRHVyYXRpb24pOyAvL3JvdW5kIHRvIGF2b2lkIGZsb2F0aW5nIHBvaW50IGVycm9ycy4gKDQgJSAwLjggc2hvdWxkIGJlIDAgYnV0IHNvbWUgYnJvd3NlcnMgcmVwb3J0IGl0IGFzIDAuNzk5OTk5OTkhKVxuXG4gICAgICAgIGlmICh0VGltZSA9PT0gdER1cikge1xuICAgICAgICAgIC8vIHRoZSB0RHVyID09PSB0VGltZSBpcyBmb3IgZWRnZSBjYXNlcyB3aGVyZSB0aGVyZSdzIGEgbGVuZ3RoeSBkZWNpbWFsIG9uIHRoZSBkdXJhdGlvbiBhbmQgaXQgbWF5IHJlYWNoIHRoZSB2ZXJ5IGVuZCBidXQgdGhlIHRpbWUgaXMgcmVuZGVyZWQgYXMgbm90LXF1aXRlLXRoZXJlIChyZW1lbWJlciwgdER1ciBpcyByb3VuZGVkIHRvIDQgZGVjaW1hbHMgd2hlcmVhcyBkdXIgaXNuJ3QpXG4gICAgICAgICAgaXRlcmF0aW9uID0gdGhpcy5fcmVwZWF0O1xuICAgICAgICAgIHRpbWUgPSBkdXI7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcHJldkl0ZXJhdGlvbiA9IF9yb3VuZFByZWNpc2UodFRpbWUgLyBjeWNsZUR1cmF0aW9uKTsgLy8gZnVsbCBkZWNpbWFsIHZlcnNpb24gb2YgaXRlcmF0aW9ucywgbm90IHRoZSBwcmV2aW91cyBpdGVyYXRpb24gKHdlJ3JlIHJldXNpbmcgcHJldkl0ZXJhdGlvbiB2YXJpYWJsZSBmb3IgZWZmaWNpZW5jeSlcblxuICAgICAgICAgIGl0ZXJhdGlvbiA9IH5+cHJldkl0ZXJhdGlvbjtcblxuICAgICAgICAgIGlmIChpdGVyYXRpb24gJiYgaXRlcmF0aW9uID09PSBwcmV2SXRlcmF0aW9uKSB7XG4gICAgICAgICAgICB0aW1lID0gZHVyO1xuICAgICAgICAgICAgaXRlcmF0aW9uLS07XG4gICAgICAgICAgfSBlbHNlIGlmICh0aW1lID4gZHVyKSB7XG4gICAgICAgICAgICB0aW1lID0gZHVyO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGlzWW95byA9IHRoaXMuX3lveW8gJiYgaXRlcmF0aW9uICYgMTtcbiAgICAgICAgaWYgKGlzWW95bykgdGltZSA9IGR1ciAtIHRpbWU7XG4gICAgICAgIHByZXZJdGVyYXRpb24gPSBfYW5pbWF0aW9uQ3ljbGUodGhpcy5fdFRpbWUsIGN5Y2xlRHVyYXRpb24pO1xuXG4gICAgICAgIGlmICh0aW1lID09PSBwcmV2VGltZSAmJiAhZm9yY2UgJiYgdGhpcy5faW5pdHRlZCAmJiBpdGVyYXRpb24gPT09IHByZXZJdGVyYXRpb24pIHtcbiAgICAgICAgICAvL2NvdWxkIGJlIGR1cmluZyB0aGUgcmVwZWF0RGVsYXkgcGFydC4gTm8gbmVlZCB0byByZW5kZXIgYW5kIGZpcmUgY2FsbGJhY2tzLlxuICAgICAgICAgIHRoaXMuX3RUaW1lID0gdFRpbWU7XG4gICAgICAgICAgcmV0dXJuIHRoaXM7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoaXRlcmF0aW9uICE9PSBwcmV2SXRlcmF0aW9uKSB7XG4gICAgICAgICAgLy9yZXBlYXRSZWZyZXNoIGZ1bmN0aW9uYWxpdHlcbiAgICAgICAgICBpZiAodGhpcy52YXJzLnJlcGVhdFJlZnJlc2ggJiYgIWlzWW95byAmJiAhdGhpcy5fbG9jayAmJiB0aW1lICE9PSBjeWNsZUR1cmF0aW9uICYmIHRoaXMuX2luaXR0ZWQpIHtcbiAgICAgICAgICAgIC8vIHRoaXMuX3RpbWUgd2lsbCA9PT0gY3ljbGVEdXJhdGlvbiB3aGVuIHdlIHJlbmRlciBhdCBFWEFDVExZIHRoZSBlbmQgb2YgYW4gaXRlcmF0aW9uLiBXaXRob3V0IHRoaXMgY29uZGl0aW9uLCBpdCdkIG9mdGVuIGRvIHRoZSByZXBlYXRSZWZyZXNoIHJlbmRlciBUV0lDRSAoYWdhaW4gb24gdGhlIHZlcnkgbmV4dCB0aWNrKS5cbiAgICAgICAgICAgIHRoaXMuX2xvY2sgPSBmb3JjZSA9IDE7IC8vZm9yY2UsIG90aGVyd2lzZSBpZiBsYXp5IGlzIHRydWUsIHRoZSBfYXR0ZW1wdEluaXRUd2VlbigpIHdpbGwgcmV0dXJuIGFuZCB3ZSdsbCBqdW1wIG91dCBhbmQgZ2V0IGNhdWdodCBib3VuY2luZyBvbiBlYWNoIHRpY2suXG5cbiAgICAgICAgICAgIHRoaXMucmVuZGVyKF9yb3VuZFByZWNpc2UoY3ljbGVEdXJhdGlvbiAqIGl0ZXJhdGlvbiksIHRydWUpLmludmFsaWRhdGUoKS5fbG9jayA9IDA7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmICghdGhpcy5faW5pdHRlZCkge1xuICAgICAgICBpZiAoX2F0dGVtcHRJbml0VHdlZW4odGhpcywgaXNOZWdhdGl2ZSA/IHRvdGFsVGltZSA6IHRpbWUsIGZvcmNlLCBzdXBwcmVzc0V2ZW50cywgdFRpbWUpKSB7XG4gICAgICAgICAgdGhpcy5fdFRpbWUgPSAwOyAvLyBpbiBjb25zdHJ1Y3RvciBpZiBpbW1lZGlhdGVSZW5kZXIgaXMgdHJ1ZSwgd2Ugc2V0IF90VGltZSB0byAtX3RpbnlOdW0gdG8gaGF2ZSB0aGUgcGxheWhlYWQgY3Jvc3MgdGhlIHN0YXJ0aW5nIHBvaW50IGJ1dCB3ZSBjYW4ndCBsZWF2ZSBfdFRpbWUgYXMgYSBuZWdhdGl2ZSBudW1iZXIuXG5cbiAgICAgICAgICByZXR1cm4gdGhpcztcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChwcmV2VGltZSAhPT0gdGhpcy5fdGltZSAmJiAhKGZvcmNlICYmIHRoaXMudmFycy5yZXBlYXRSZWZyZXNoICYmIGl0ZXJhdGlvbiAhPT0gcHJldkl0ZXJhdGlvbikpIHtcbiAgICAgICAgICAvLyByYXJlIGVkZ2UgY2FzZSAtIGR1cmluZyBpbml0aWFsaXphdGlvbiwgYW4gb25VcGRhdGUgaW4gdGhlIF9zdGFydEF0ICguZnJvbVRvKCkpIG1pZ2h0IGZvcmNlIHRoaXMgdHdlZW4gdG8gcmVuZGVyIGF0IGEgZGlmZmVyZW50IHNwb3QgaW4gd2hpY2ggY2FzZSB3ZSBzaG91bGQgZGl0Y2ggdGhpcyByZW5kZXIoKSBjYWxsIHNvIHRoYXQgaXQgZG9lc24ndCByZXZlcnQgdGhlIHZhbHVlcy4gQnV0IHdlIGFsc28gZG9uJ3Qgd2FudCB0byBkdW1wIGlmIHdlJ3JlIGRvaW5nIGEgcmVwZWF0UmVmcmVzaCByZW5kZXIhXG4gICAgICAgICAgcmV0dXJuIHRoaXM7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoZHVyICE9PSB0aGlzLl9kdXIpIHtcbiAgICAgICAgICAvLyB3aGlsZSBpbml0dGluZywgYSBwbHVnaW4gbGlrZSBJbmVydGlhUGx1Z2luIG1pZ2h0IGFsdGVyIHRoZSBkdXJhdGlvbiwgc28gcmVydW4gZnJvbSB0aGUgc3RhcnQgdG8gZW5zdXJlIGV2ZXJ5dGhpbmcgcmVuZGVycyBhcyBpdCBzaG91bGQuXG4gICAgICAgICAgcmV0dXJuIHRoaXMucmVuZGVyKHRvdGFsVGltZSwgc3VwcHJlc3NFdmVudHMsIGZvcmNlKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5fckVhc2UpIHtcbiAgICAgICAgdmFyIGludiA9IHRpbWUgPCBwcmV2VGltZTtcblxuICAgICAgICBpZiAoaW52ICE9PSB0aGlzLl9pbnYpIHtcbiAgICAgICAgICB2YXIgc2VnRHVyID0gaW52ID8gcHJldlRpbWUgOiBkdXIgLSBwcmV2VGltZTtcbiAgICAgICAgICB0aGlzLl9pbnYgPSBpbnY7XG4gICAgICAgICAgaWYgKHRoaXMuX2Zyb20pIHRoaXMucmF0aW8gPSAxIC0gdGhpcy5yYXRpbztcbiAgICAgICAgICB0aGlzLl9pbnZSYXRpbyA9IHRoaXMucmF0aW87XG4gICAgICAgICAgdGhpcy5faW52VGltZSA9IHByZXZUaW1lO1xuICAgICAgICAgIHRoaXMuX2ludlJlY2lwID0gc2VnRHVyID8gKGludiA/IC0xIDogMSkgLyBzZWdEdXIgOiAwO1xuICAgICAgICAgIHRoaXMuX2ludlNjYWxlID0gaW52ID8gLXRoaXMucmF0aW8gOiAxIC0gdGhpcy5yYXRpbztcbiAgICAgICAgICB0aGlzLl9pbnZFYXNlID0gaW52ID8gdGhpcy5fckVhc2UgOiB0aGlzLl9lYXNlO1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5yYXRpbyA9IHJhdGlvID0gdGhpcy5faW52UmF0aW8gKyB0aGlzLl9pbnZTY2FsZSAqIHRoaXMuX2ludkVhc2UoKHRpbWUgLSB0aGlzLl9pbnZUaW1lKSAqIHRoaXMuX2ludlJlY2lwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMucmF0aW8gPSByYXRpbyA9IHRoaXMuX2Vhc2UodGltZSAvIGR1cik7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLl9mcm9tKSB0aGlzLnJhdGlvID0gcmF0aW8gPSAxIC0gcmF0aW87XG4gICAgICB0aGlzLl90VGltZSA9IHRUaW1lO1xuICAgICAgdGhpcy5fdGltZSA9IHRpbWU7XG5cbiAgICAgIGlmICghdGhpcy5fYWN0ICYmIHRoaXMuX3RzKSB7XG4gICAgICAgIHRoaXMuX2FjdCA9IDE7IC8vYXMgbG9uZyBhcyBpdCdzIG5vdCBwYXVzZWQsIGZvcmNlIGl0IHRvIGJlIGFjdGl2ZSBzbyB0aGF0IGlmIHRoZSB1c2VyIHJlbmRlcnMgaW5kZXBlbmRlbnQgb2YgdGhlIHBhcmVudCB0aW1lbGluZSwgaXQnbGwgYmUgZm9yY2VkIHRvIHJlLXJlbmRlciBvbiB0aGUgbmV4dCB0aWNrLlxuXG4gICAgICAgIHRoaXMuX2xhenkgPSAwO1xuICAgICAgfVxuXG4gICAgICBpZiAoIXByZXZUaW1lICYmIHRUaW1lICYmICFzdXBwcmVzc0V2ZW50cyAmJiAhcHJldkl0ZXJhdGlvbikge1xuICAgICAgICBfY2FsbGJhY2sodGhpcywgXCJvblN0YXJ0XCIpO1xuXG4gICAgICAgIGlmICh0aGlzLl90VGltZSAhPT0gdFRpbWUpIHtcbiAgICAgICAgICAvLyBpbiBjYXNlIHRoZSBvblN0YXJ0IHRyaWdnZXJlZCBhIHJlbmRlciBhdCBhIGRpZmZlcmVudCBzcG90LCBlamVjdC4gTGlrZSBpZiBzb21lb25lIGRpZCBhbmltYXRpb24ucGF1c2UoMC41KSBvciBzb21ldGhpbmcgaW5zaWRlIHRoZSBvblN0YXJ0LlxuICAgICAgICAgIHJldHVybiB0aGlzO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHB0ID0gdGhpcy5fcHQ7XG5cbiAgICAgIHdoaWxlIChwdCkge1xuICAgICAgICBwdC5yKHJhdGlvLCBwdC5kKTtcbiAgICAgICAgcHQgPSBwdC5fbmV4dDtcbiAgICAgIH1cblxuICAgICAgdGltZWxpbmUgJiYgdGltZWxpbmUucmVuZGVyKHRvdGFsVGltZSA8IDAgPyB0b3RhbFRpbWUgOiB0aW1lbGluZS5fZHVyICogdGltZWxpbmUuX2Vhc2UodGltZSAvIHRoaXMuX2R1ciksIHN1cHByZXNzRXZlbnRzLCBmb3JjZSkgfHwgdGhpcy5fc3RhcnRBdCAmJiAodGhpcy5felRpbWUgPSB0b3RhbFRpbWUpO1xuXG4gICAgICBpZiAodGhpcy5fb25VcGRhdGUgJiYgIXN1cHByZXNzRXZlbnRzKSB7XG4gICAgICAgIGlzTmVnYXRpdmUgJiYgX3Jld2luZFN0YXJ0QXQodGhpcywgdG90YWxUaW1lLCBzdXBwcmVzc0V2ZW50cywgZm9yY2UpOyAvL25vdGU6IGZvciBwZXJmb3JtYW5jZSByZWFzb25zLCB3ZSB0dWNrIHRoaXMgY29uZGl0aW9uYWwgbG9naWMgaW5zaWRlIGxlc3MgdHJhdmVsZWQgYXJlYXMgKG1vc3QgdHdlZW5zIGRvbid0IGhhdmUgYW4gb25VcGRhdGUpLiBXZSdkIGp1c3QgaGF2ZSBpdCBhdCB0aGUgZW5kIGJlZm9yZSB0aGUgb25Db21wbGV0ZSwgYnV0IHRoZSB2YWx1ZXMgc2hvdWxkIGJlIHVwZGF0ZWQgYmVmb3JlIGFueSBvblVwZGF0ZSBpcyBjYWxsZWQsIHNvIHdlIEFMU08gcHV0IGl0IGhlcmUgYW5kIHRoZW4gaWYgaXQncyBub3QgY2FsbGVkLCB3ZSBkbyBzbyBsYXRlciBuZWFyIHRoZSBvbkNvbXBsZXRlLlxuXG4gICAgICAgIF9jYWxsYmFjayh0aGlzLCBcIm9uVXBkYXRlXCIpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLl9yZXBlYXQgJiYgaXRlcmF0aW9uICE9PSBwcmV2SXRlcmF0aW9uICYmIHRoaXMudmFycy5vblJlcGVhdCAmJiAhc3VwcHJlc3NFdmVudHMgJiYgdGhpcy5wYXJlbnQgJiYgX2NhbGxiYWNrKHRoaXMsIFwib25SZXBlYXRcIik7XG5cbiAgICAgIGlmICgodFRpbWUgPT09IHRoaXMuX3REdXIgfHwgIXRUaW1lKSAmJiB0aGlzLl90VGltZSA9PT0gdFRpbWUpIHtcbiAgICAgICAgaXNOZWdhdGl2ZSAmJiAhdGhpcy5fb25VcGRhdGUgJiYgX3Jld2luZFN0YXJ0QXQodGhpcywgdG90YWxUaW1lLCB0cnVlLCB0cnVlKTtcbiAgICAgICAgKHRvdGFsVGltZSB8fCAhZHVyKSAmJiAodFRpbWUgPT09IHRoaXMuX3REdXIgJiYgdGhpcy5fdHMgPiAwIHx8ICF0VGltZSAmJiB0aGlzLl90cyA8IDApICYmIF9yZW1vdmVGcm9tUGFyZW50KHRoaXMsIDEpOyAvLyBkb24ndCByZW1vdmUgaWYgd2UncmUgcmVuZGVyaW5nIGF0IGV4YWN0bHkgYSB0aW1lIG9mIDAsIGFzIHRoZXJlIGNvdWxkIGJlIGF1dG9SZXZlcnQgdmFsdWVzIHRoYXQgc2hvdWxkIGdldCBzZXQgb24gdGhlIG5leHQgdGljayAoaWYgdGhlIHBsYXloZWFkIGdvZXMgYmFja3dhcmQgYmV5b25kIHRoZSBzdGFydFRpbWUsIG5lZ2F0aXZlIHRvdGFsVGltZSkuIERvbid0IHJlbW92ZSBpZiB0aGUgdGltZWxpbmUgaXMgcmV2ZXJzZWQgYW5kIHRoZSBwbGF5aGVhZCBpc24ndCBhdCAwLCBvdGhlcndpc2UgdGwucHJvZ3Jlc3MoMSkucmV2ZXJzZSgpIHdvbid0IHdvcmsuIE9ubHkgcmVtb3ZlIGlmIHRoZSBwbGF5aGVhZCBpcyBhdCB0aGUgZW5kIGFuZCB0aW1lU2NhbGUgaXMgcG9zaXRpdmUsIG9yIGlmIHRoZSBwbGF5aGVhZCBpcyBhdCAwIGFuZCB0aGUgdGltZVNjYWxlIGlzIG5lZ2F0aXZlLlxuXG4gICAgICAgIGlmICghc3VwcHJlc3NFdmVudHMgJiYgIShpc05lZ2F0aXZlICYmICFwcmV2VGltZSkgJiYgKHRUaW1lIHx8IHByZXZUaW1lIHx8IGlzWW95bykpIHtcbiAgICAgICAgICAvLyBpZiBwcmV2VGltZSBhbmQgdFRpbWUgYXJlIHplcm8sIHdlIHNob3VsZG4ndCBmaXJlIHRoZSBvblJldmVyc2VDb21wbGV0ZS4gVGhpcyBjb3VsZCBoYXBwZW4gaWYgeW91IGdzYXAudG8oLi4uIHtwYXVzZWQ6dHJ1ZX0pLnBsYXkoKTtcbiAgICAgICAgICBfY2FsbGJhY2sodGhpcywgdFRpbWUgPT09IHREdXIgPyBcIm9uQ29tcGxldGVcIiA6IFwib25SZXZlcnNlQ29tcGxldGVcIiwgdHJ1ZSk7XG5cbiAgICAgICAgICB0aGlzLl9wcm9tICYmICEodFRpbWUgPCB0RHVyICYmIHRoaXMudGltZVNjYWxlKCkgPiAwKSAmJiB0aGlzLl9wcm9tKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gdGhpcztcbiAgfTtcblxuICBfcHJvdG8zLnRhcmdldHMgPSBmdW5jdGlvbiB0YXJnZXRzKCkge1xuICAgIHJldHVybiB0aGlzLl90YXJnZXRzO1xuICB9O1xuXG4gIF9wcm90bzMuaW52YWxpZGF0ZSA9IGZ1bmN0aW9uIGludmFsaWRhdGUoc29mdCkge1xuICAgIC8vIFwic29mdFwiIGdpdmVzIHVzIGEgd2F5IHRvIGNsZWFyIG91dCBldmVyeXRoaW5nIEVYQ0VQVCB0aGUgcmVjb3JkZWQgcHJlLVwiZnJvbVwiIHBvcnRpb24gb2YgZnJvbSgpIHR3ZWVucy4gT3RoZXJ3aXNlLCBmb3IgZXhhbXBsZSwgaWYgeW91IHR3ZWVuLnByb2dyZXNzKDEpLnJlbmRlcigwLCB0cnVlIHRydWUpLmludmFsaWRhdGUoKSwgdGhlIFwiZnJvbVwiIHZhbHVlcyB3b3VsZCBwZXJzaXN0IGFuZCB0aGVuIG9uIHRoZSBuZXh0IHJlbmRlciwgdGhlIGZyb20oKSB0d2VlbnMgd291bGQgaW5pdGlhbGl6ZSBhbmQgdGhlIGN1cnJlbnQgdmFsdWUgd291bGQgbWF0Y2ggdGhlIFwiZnJvbVwiIHZhbHVlcywgdGh1cyBhbmltYXRlIGZyb20gdGhlIHNhbWUgdmFsdWUgdG8gdGhlIHNhbWUgdmFsdWUgKG5vIGFuaW1hdGlvbikuIFdlIHRhcCBpbnRvIHRoaXMgaW4gU2Nyb2xsVHJpZ2dlcidzIHJlZnJlc2goKSB3aGVyZSB3ZSBtdXN0IHB1c2ggYSB0d2VlbiB0byBjb21wbGV0aW9uIGFuZCB0aGVuIGJhY2sgYWdhaW4gYnV0IGhvbm9yIGl0cyBpbml0IHN0YXRlIGluIGNhc2UgdGhlIHR3ZWVuIGlzIGRlcGVuZGVudCBvbiBhbm90aGVyIHR3ZWVuIGZ1cnRoZXIgdXAgb24gdGhlIHBhZ2UuXG4gICAgKCFzb2Z0IHx8ICF0aGlzLnZhcnMucnVuQmFja3dhcmRzKSAmJiAodGhpcy5fc3RhcnRBdCA9IDApO1xuICAgIHRoaXMuX3B0ID0gdGhpcy5fb3AgPSB0aGlzLl9vblVwZGF0ZSA9IHRoaXMuX2xhenkgPSB0aGlzLnJhdGlvID0gMDtcbiAgICB0aGlzLl9wdExvb2t1cCA9IFtdO1xuICAgIHRoaXMudGltZWxpbmUgJiYgdGhpcy50aW1lbGluZS5pbnZhbGlkYXRlKHNvZnQpO1xuICAgIHJldHVybiBfQW5pbWF0aW9uMi5wcm90b3R5cGUuaW52YWxpZGF0ZS5jYWxsKHRoaXMsIHNvZnQpO1xuICB9O1xuXG4gIF9wcm90bzMucmVzZXRUbyA9IGZ1bmN0aW9uIHJlc2V0VG8ocHJvcGVydHksIHZhbHVlLCBzdGFydCwgc3RhcnRJc1JlbGF0aXZlLCBza2lwUmVjdXJzaW9uKSB7XG4gICAgX3RpY2tlckFjdGl2ZSB8fCBfdGlja2VyLndha2UoKTtcbiAgICB0aGlzLl90cyB8fCB0aGlzLnBsYXkoKTtcbiAgICB2YXIgdGltZSA9IE1hdGgubWluKHRoaXMuX2R1ciwgKHRoaXMuX2RwLl90aW1lIC0gdGhpcy5fc3RhcnQpICogdGhpcy5fdHMpLFxuICAgICAgICByYXRpbztcbiAgICB0aGlzLl9pbml0dGVkIHx8IF9pbml0VHdlZW4odGhpcywgdGltZSk7XG4gICAgcmF0aW8gPSB0aGlzLl9lYXNlKHRpbWUgLyB0aGlzLl9kdXIpOyAvLyBkb24ndCBqdXN0IGdldCB0d2Vlbi5yYXRpbyBiZWNhdXNlIGl0IG1heSBub3QgaGF2ZSByZW5kZXJlZCB5ZXQuXG4gICAgLy8gcG9zc2libGUgZnV0dXJlIGFkZGl0aW9uIHRvIGFsbG93IGFuIG9iamVjdCB3aXRoIG11bHRpcGxlIHZhbHVlcyB0byB1cGRhdGUsIGxpa2UgdHdlZW4ucmVzZXRUbyh7eDogMTAwLCB5OiAyMDB9KTsgQXQgdGhpcyBwb2ludCwgaXQgZG9lc24ndCBzZWVtIHdvcnRoIHRoZSBhZGRlZCBrYiBnaXZlbiB0aGUgZmFjdCB0aGF0IG1vc3QgdXNlcnMgd2lsbCBsaWtlbHkgb3B0IGZvciB0aGUgY29udmVuaWVudCBnc2FwLnF1aWNrVG8oKSB3YXkgb2YgaW50ZXJhY3Rpbmcgd2l0aCB0aGlzIG1ldGhvZC5cbiAgICAvLyBpZiAoX2lzT2JqZWN0KHByb3BlcnR5KSkgeyAvLyBwZXJmb3JtYW5jZSBvcHRpbWl6YXRpb25cbiAgICAvLyBcdGZvciAocCBpbiBwcm9wZXJ0eSkge1xuICAgIC8vIFx0XHRpZiAoX3VwZGF0ZVByb3BUd2VlbnModGhpcywgcCwgcHJvcGVydHlbcF0sIHZhbHVlID8gdmFsdWVbcF0gOiBudWxsLCBzdGFydCwgcmF0aW8sIHRpbWUpKSB7XG4gICAgLy8gXHRcdFx0cmV0dXJuIHRoaXMucmVzZXRUbyhwcm9wZXJ0eSwgdmFsdWUsIHN0YXJ0LCBzdGFydElzUmVsYXRpdmUpOyAvLyBpZiBhIFByb3BUd2VlbiB3YXNuJ3QgZm91bmQgZm9yIHRoZSBwcm9wZXJ0eSwgaXQnbGwgZ2V0IGZvcmNlZCB3aXRoIGEgcmUtaW5pdGlhbGl6YXRpb24gc28gd2UgbmVlZCB0byBqdW1wIG91dCBhbmQgc3RhcnQgb3ZlciBhZ2Fpbi5cbiAgICAvLyBcdFx0fVxuICAgIC8vIFx0fVxuICAgIC8vIH0gZWxzZSB7XG5cbiAgICBpZiAoX3VwZGF0ZVByb3BUd2VlbnModGhpcywgcHJvcGVydHksIHZhbHVlLCBzdGFydCwgc3RhcnRJc1JlbGF0aXZlLCByYXRpbywgdGltZSwgc2tpcFJlY3Vyc2lvbikpIHtcbiAgICAgIHJldHVybiB0aGlzLnJlc2V0VG8ocHJvcGVydHksIHZhbHVlLCBzdGFydCwgc3RhcnRJc1JlbGF0aXZlLCAxKTsgLy8gaWYgYSBQcm9wVHdlZW4gd2Fzbid0IGZvdW5kIGZvciB0aGUgcHJvcGVydHksIGl0J2xsIGdldCBmb3JjZWQgd2l0aCBhIHJlLWluaXRpYWxpemF0aW9uIHNvIHdlIG5lZWQgdG8ganVtcCBvdXQgYW5kIHN0YXJ0IG92ZXIgYWdhaW4uXG4gICAgfSAvL31cblxuXG4gICAgX2FsaWduUGxheWhlYWQodGhpcywgMCk7XG5cbiAgICB0aGlzLnBhcmVudCB8fCBfYWRkTGlua2VkTGlzdEl0ZW0odGhpcy5fZHAsIHRoaXMsIFwiX2ZpcnN0XCIsIFwiX2xhc3RcIiwgdGhpcy5fZHAuX3NvcnQgPyBcIl9zdGFydFwiIDogMCk7XG4gICAgcmV0dXJuIHRoaXMucmVuZGVyKDApO1xuICB9O1xuXG4gIF9wcm90bzMua2lsbCA9IGZ1bmN0aW9uIGtpbGwodGFyZ2V0cywgdmFycykge1xuICAgIGlmICh2YXJzID09PSB2b2lkIDApIHtcbiAgICAgIHZhcnMgPSBcImFsbFwiO1xuICAgIH1cblxuICAgIGlmICghdGFyZ2V0cyAmJiAoIXZhcnMgfHwgdmFycyA9PT0gXCJhbGxcIikpIHtcbiAgICAgIHRoaXMuX2xhenkgPSB0aGlzLl9wdCA9IDA7XG4gICAgICB0aGlzLnBhcmVudCA/IF9pbnRlcnJ1cHQodGhpcykgOiB0aGlzLnNjcm9sbFRyaWdnZXIgJiYgdGhpcy5zY3JvbGxUcmlnZ2VyLmtpbGwoISFfcmV2ZXJ0aW5nKTtcbiAgICAgIHJldHVybiB0aGlzO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnRpbWVsaW5lKSB7XG4gICAgICB2YXIgdER1ciA9IHRoaXMudGltZWxpbmUudG90YWxEdXJhdGlvbigpO1xuICAgICAgdGhpcy50aW1lbGluZS5raWxsVHdlZW5zT2YodGFyZ2V0cywgdmFycywgX292ZXJ3cml0aW5nVHdlZW4gJiYgX292ZXJ3cml0aW5nVHdlZW4udmFycy5vdmVyd3JpdGUgIT09IHRydWUpLl9maXJzdCB8fCBfaW50ZXJydXB0KHRoaXMpOyAvLyBpZiBub3RoaW5nIGlzIGxlZnQgdHdlZW5pbmcsIGludGVycnVwdC5cblxuICAgICAgdGhpcy5wYXJlbnQgJiYgdER1ciAhPT0gdGhpcy50aW1lbGluZS50b3RhbER1cmF0aW9uKCkgJiYgX3NldER1cmF0aW9uKHRoaXMsIHRoaXMuX2R1ciAqIHRoaXMudGltZWxpbmUuX3REdXIgLyB0RHVyLCAwLCAxKTsgLy8gaWYgYSBuZXN0ZWQgdHdlZW4gaXMga2lsbGVkIHRoYXQgY2hhbmdlcyB0aGUgZHVyYXRpb24sIGl0IHNob3VsZCBhZmZlY3QgdGhpcyB0d2VlbidzIGR1cmF0aW9uLiBXZSBtdXN0IHVzZSB0aGUgcmF0aW8sIHRob3VnaCwgYmVjYXVzZSBzb21ldGltZXMgdGhlIGludGVybmFsIHRpbWVsaW5lIGlzIHN0cmV0Y2hlZCBsaWtlIGZvciBrZXlmcmFtZXMgd2hlcmUgdGhleSBkb24ndCBhbGwgYWRkIHVwIHRvIHdoYXRldmVyIHRoZSBwYXJlbnQgdHdlZW4ncyBkdXJhdGlvbiB3YXMgc2V0IHRvLlxuXG4gICAgICByZXR1cm4gdGhpcztcbiAgICB9XG5cbiAgICB2YXIgcGFyc2VkVGFyZ2V0cyA9IHRoaXMuX3RhcmdldHMsXG4gICAgICAgIGtpbGxpbmdUYXJnZXRzID0gdGFyZ2V0cyA/IHRvQXJyYXkodGFyZ2V0cykgOiBwYXJzZWRUYXJnZXRzLFxuICAgICAgICBwcm9wVHdlZW5Mb29rdXAgPSB0aGlzLl9wdExvb2t1cCxcbiAgICAgICAgZmlyc3RQVCA9IHRoaXMuX3B0LFxuICAgICAgICBvdmVyd3JpdHRlblByb3BzLFxuICAgICAgICBjdXJMb29rdXAsXG4gICAgICAgIGN1ck92ZXJ3cml0ZVByb3BzLFxuICAgICAgICBwcm9wcyxcbiAgICAgICAgcCxcbiAgICAgICAgcHQsXG4gICAgICAgIGk7XG5cbiAgICBpZiAoKCF2YXJzIHx8IHZhcnMgPT09IFwiYWxsXCIpICYmIF9hcnJheXNNYXRjaChwYXJzZWRUYXJnZXRzLCBraWxsaW5nVGFyZ2V0cykpIHtcbiAgICAgIHZhcnMgPT09IFwiYWxsXCIgJiYgKHRoaXMuX3B0ID0gMCk7XG4gICAgICByZXR1cm4gX2ludGVycnVwdCh0aGlzKTtcbiAgICB9XG5cbiAgICBvdmVyd3JpdHRlblByb3BzID0gdGhpcy5fb3AgPSB0aGlzLl9vcCB8fCBbXTtcblxuICAgIGlmICh2YXJzICE9PSBcImFsbFwiKSB7XG4gICAgICAvL3NvIHBlb3BsZSBjYW4gcGFzcyBpbiBhIGNvbW1hLWRlbGltaXRlZCBsaXN0IG9mIHByb3BlcnR5IG5hbWVzXG4gICAgICBpZiAoX2lzU3RyaW5nKHZhcnMpKSB7XG4gICAgICAgIHAgPSB7fTtcblxuICAgICAgICBfZm9yRWFjaE5hbWUodmFycywgZnVuY3Rpb24gKG5hbWUpIHtcbiAgICAgICAgICByZXR1cm4gcFtuYW1lXSA9IDE7XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHZhcnMgPSBwO1xuICAgICAgfVxuXG4gICAgICB2YXJzID0gX2FkZEFsaWFzZXNUb1ZhcnMocGFyc2VkVGFyZ2V0cywgdmFycyk7XG4gICAgfVxuXG4gICAgaSA9IHBhcnNlZFRhcmdldHMubGVuZ3RoO1xuXG4gICAgd2hpbGUgKGktLSkge1xuICAgICAgaWYgKH5raWxsaW5nVGFyZ2V0cy5pbmRleE9mKHBhcnNlZFRhcmdldHNbaV0pKSB7XG4gICAgICAgIGN1ckxvb2t1cCA9IHByb3BUd2Vlbkxvb2t1cFtpXTtcblxuICAgICAgICBpZiAodmFycyA9PT0gXCJhbGxcIikge1xuICAgICAgICAgIG92ZXJ3cml0dGVuUHJvcHNbaV0gPSB2YXJzO1xuICAgICAgICAgIHByb3BzID0gY3VyTG9va3VwO1xuICAgICAgICAgIGN1ck92ZXJ3cml0ZVByb3BzID0ge307XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY3VyT3ZlcndyaXRlUHJvcHMgPSBvdmVyd3JpdHRlblByb3BzW2ldID0gb3ZlcndyaXR0ZW5Qcm9wc1tpXSB8fCB7fTtcbiAgICAgICAgICBwcm9wcyA9IHZhcnM7XG4gICAgICAgIH1cblxuICAgICAgICBmb3IgKHAgaW4gcHJvcHMpIHtcbiAgICAgICAgICBwdCA9IGN1ckxvb2t1cCAmJiBjdXJMb29rdXBbcF07XG5cbiAgICAgICAgICBpZiAocHQpIHtcbiAgICAgICAgICAgIGlmICghKFwia2lsbFwiIGluIHB0LmQpIHx8IHB0LmQua2lsbChwKSA9PT0gdHJ1ZSkge1xuICAgICAgICAgICAgICBfcmVtb3ZlTGlua2VkTGlzdEl0ZW0odGhpcywgcHQsIFwiX3B0XCIpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBkZWxldGUgY3VyTG9va3VwW3BdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmIChjdXJPdmVyd3JpdGVQcm9wcyAhPT0gXCJhbGxcIikge1xuICAgICAgICAgICAgY3VyT3ZlcndyaXRlUHJvcHNbcF0gPSAxO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuX2luaXR0ZWQgJiYgIXRoaXMuX3B0ICYmIGZpcnN0UFQgJiYgX2ludGVycnVwdCh0aGlzKTsgLy9pZiBhbGwgdHdlZW5pbmcgcHJvcGVydGllcyBhcmUga2lsbGVkLCBraWxsIHRoZSB0d2Vlbi4gV2l0aG91dCB0aGlzIGxpbmUsIGlmIHRoZXJlJ3MgYSB0d2VlbiB3aXRoIG11bHRpcGxlIHRhcmdldHMgYW5kIHRoZW4geW91IGtpbGxUd2VlbnNPZigpIGVhY2ggdGFyZ2V0IGluZGl2aWR1YWxseSwgdGhlIHR3ZWVuIHdvdWxkIHRlY2huaWNhbGx5IHN0aWxsIHJlbWFpbiBhY3RpdmUgYW5kIGZpcmUgaXRzIG9uQ29tcGxldGUgZXZlbiB0aG91Z2ggdGhlcmUgYXJlbid0IGFueSBtb3JlIHByb3BlcnRpZXMgdHdlZW5pbmcuXG5cbiAgICByZXR1cm4gdGhpcztcbiAgfTtcblxuICBUd2Vlbi50byA9IGZ1bmN0aW9uIHRvKHRhcmdldHMsIHZhcnMpIHtcbiAgICByZXR1cm4gbmV3IFR3ZWVuKHRhcmdldHMsIHZhcnMsIGFyZ3VtZW50c1syXSk7XG4gIH07XG5cbiAgVHdlZW4uZnJvbSA9IGZ1bmN0aW9uIGZyb20odGFyZ2V0cywgdmFycykge1xuICAgIHJldHVybiBfY3JlYXRlVHdlZW5UeXBlKDEsIGFyZ3VtZW50cyk7XG4gIH07XG5cbiAgVHdlZW4uZGVsYXllZENhbGwgPSBmdW5jdGlvbiBkZWxheWVkQ2FsbChkZWxheSwgY2FsbGJhY2ssIHBhcmFtcywgc2NvcGUpIHtcbiAgICByZXR1cm4gbmV3IFR3ZWVuKGNhbGxiYWNrLCAwLCB7XG4gICAgICBpbW1lZGlhdGVSZW5kZXI6IGZhbHNlLFxuICAgICAgbGF6eTogZmFsc2UsXG4gICAgICBvdmVyd3JpdGU6IGZhbHNlLFxuICAgICAgZGVsYXk6IGRlbGF5LFxuICAgICAgb25Db21wbGV0ZTogY2FsbGJhY2ssXG4gICAgICBvblJldmVyc2VDb21wbGV0ZTogY2FsbGJhY2ssXG4gICAgICBvbkNvbXBsZXRlUGFyYW1zOiBwYXJhbXMsXG4gICAgICBvblJldmVyc2VDb21wbGV0ZVBhcmFtczogcGFyYW1zLFxuICAgICAgY2FsbGJhY2tTY29wZTogc2NvcGVcbiAgICB9KTsgLy8gd2UgbXVzdCB1c2Ugb25SZXZlcnNlQ29tcGxldGUgdG9vIGZvciB0aGluZ3MgbGlrZSB0aW1lbGluZS5hZGQoKCkgPT4gey4uLn0pIHdoaWNoIHNob3VsZCBiZSB0cmlnZ2VyZWQgaW4gQk9USCBkaXJlY3Rpb25zIChmb3J3YXJkIGFuZCByZXZlcnNlKVxuICB9O1xuXG4gIFR3ZWVuLmZyb21UbyA9IGZ1bmN0aW9uIGZyb21Ubyh0YXJnZXRzLCBmcm9tVmFycywgdG9WYXJzKSB7XG4gICAgcmV0dXJuIF9jcmVhdGVUd2VlblR5cGUoMiwgYXJndW1lbnRzKTtcbiAgfTtcblxuICBUd2Vlbi5zZXQgPSBmdW5jdGlvbiBzZXQodGFyZ2V0cywgdmFycykge1xuICAgIHZhcnMuZHVyYXRpb24gPSAwO1xuICAgIHZhcnMucmVwZWF0RGVsYXkgfHwgKHZhcnMucmVwZWF0ID0gMCk7XG4gICAgcmV0dXJuIG5ldyBUd2Vlbih0YXJnZXRzLCB2YXJzKTtcbiAgfTtcblxuICBUd2Vlbi5raWxsVHdlZW5zT2YgPSBmdW5jdGlvbiBraWxsVHdlZW5zT2YodGFyZ2V0cywgcHJvcHMsIG9ubHlBY3RpdmUpIHtcbiAgICByZXR1cm4gX2dsb2JhbFRpbWVsaW5lLmtpbGxUd2VlbnNPZih0YXJnZXRzLCBwcm9wcywgb25seUFjdGl2ZSk7XG4gIH07XG5cbiAgcmV0dXJuIFR3ZWVuO1xufShBbmltYXRpb24pO1xuXG5fc2V0RGVmYXVsdHMoVHdlZW4ucHJvdG90eXBlLCB7XG4gIF90YXJnZXRzOiBbXSxcbiAgX2xhenk6IDAsXG4gIF9zdGFydEF0OiAwLFxuICBfb3A6IDAsXG4gIF9vbkluaXQ6IDBcbn0pOyAvL2FkZCB0aGUgcGVydGluZW50IHRpbWVsaW5lIG1ldGhvZHMgdG8gVHdlZW4gaW5zdGFuY2VzIHNvIHRoYXQgdXNlcnMgY2FuIGNoYWluIGNvbnZlbmllbnRseSBhbmQgY3JlYXRlIGEgdGltZWxpbmUgYXV0b21hdGljYWxseS4gKHJlbW92ZWQgZHVlIHRvIGNvbmNlcm5zIHRoYXQgaXQnZCB1bHRpbWF0ZWx5IGFkZCB0byBtb3JlIGNvbmZ1c2lvbiBlc3BlY2lhbGx5IGZvciBiZWdpbm5lcnMpXG4vLyBfZm9yRWFjaE5hbWUoXCJ0byxmcm9tLGZyb21UbyxzZXQsY2FsbCxhZGQsYWRkTGFiZWwsYWRkUGF1c2VcIiwgbmFtZSA9PiB7XG4vLyBcdFR3ZWVuLnByb3RvdHlwZVtuYW1lXSA9IGZ1bmN0aW9uKCkge1xuLy8gXHRcdGxldCB0bCA9IG5ldyBUaW1lbGluZSgpO1xuLy8gXHRcdHJldHVybiBfYWRkVG9UaW1lbGluZSh0bCwgdGhpcylbbmFtZV0uYXBwbHkodGwsIHRvQXJyYXkoYXJndW1lbnRzKSk7XG4vLyBcdH1cbi8vIH0pO1xuLy9mb3IgYmFja3dhcmQgY29tcGF0aWJpbGl0eS4gTGV2ZXJhZ2UgdGhlIHRpbWVsaW5lIGNhbGxzLlxuXG5cbl9mb3JFYWNoTmFtZShcInN0YWdnZXJUbyxzdGFnZ2VyRnJvbSxzdGFnZ2VyRnJvbVRvXCIsIGZ1bmN0aW9uIChuYW1lKSB7XG4gIFR3ZWVuW25hbWVdID0gZnVuY3Rpb24gKCkge1xuICAgIHZhciB0bCA9IG5ldyBUaW1lbGluZSgpLFxuICAgICAgICBwYXJhbXMgPSBfc2xpY2UuY2FsbChhcmd1bWVudHMsIDApO1xuXG4gICAgcGFyYW1zLnNwbGljZShuYW1lID09PSBcInN0YWdnZXJGcm9tVG9cIiA/IDUgOiA0LCAwLCAwKTtcbiAgICByZXR1cm4gdGxbbmFtZV0uYXBwbHkodGwsIHBhcmFtcyk7XG4gIH07XG59KTtcbi8qXG4gKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICogUFJPUFRXRUVOXG4gKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICovXG5cblxudmFyIF9zZXR0ZXJQbGFpbiA9IGZ1bmN0aW9uIF9zZXR0ZXJQbGFpbih0YXJnZXQsIHByb3BlcnR5LCB2YWx1ZSkge1xuICByZXR1cm4gdGFyZ2V0W3Byb3BlcnR5XSA9IHZhbHVlO1xufSxcbiAgICBfc2V0dGVyRnVuYyA9IGZ1bmN0aW9uIF9zZXR0ZXJGdW5jKHRhcmdldCwgcHJvcGVydHksIHZhbHVlKSB7XG4gIHJldHVybiB0YXJnZXRbcHJvcGVydHldKHZhbHVlKTtcbn0sXG4gICAgX3NldHRlckZ1bmNXaXRoUGFyYW0gPSBmdW5jdGlvbiBfc2V0dGVyRnVuY1dpdGhQYXJhbSh0YXJnZXQsIHByb3BlcnR5LCB2YWx1ZSwgZGF0YSkge1xuICByZXR1cm4gdGFyZ2V0W3Byb3BlcnR5XShkYXRhLmZwLCB2YWx1ZSk7XG59LFxuICAgIF9zZXR0ZXJBdHRyaWJ1dGUgPSBmdW5jdGlvbiBfc2V0dGVyQXR0cmlidXRlKHRhcmdldCwgcHJvcGVydHksIHZhbHVlKSB7XG4gIHJldHVybiB0YXJnZXQuc2V0QXR0cmlidXRlKHByb3BlcnR5LCB2YWx1ZSk7XG59LFxuICAgIF9nZXRTZXR0ZXIgPSBmdW5jdGlvbiBfZ2V0U2V0dGVyKHRhcmdldCwgcHJvcGVydHkpIHtcbiAgcmV0dXJuIF9pc0Z1bmN0aW9uKHRhcmdldFtwcm9wZXJ0eV0pID8gX3NldHRlckZ1bmMgOiBfaXNVbmRlZmluZWQodGFyZ2V0W3Byb3BlcnR5XSkgJiYgdGFyZ2V0LnNldEF0dHJpYnV0ZSA/IF9zZXR0ZXJBdHRyaWJ1dGUgOiBfc2V0dGVyUGxhaW47XG59LFxuICAgIF9yZW5kZXJQbGFpbiA9IGZ1bmN0aW9uIF9yZW5kZXJQbGFpbihyYXRpbywgZGF0YSkge1xuICByZXR1cm4gZGF0YS5zZXQoZGF0YS50LCBkYXRhLnAsIE1hdGgucm91bmQoKGRhdGEucyArIGRhdGEuYyAqIHJhdGlvKSAqIDEwMDAwMDApIC8gMTAwMDAwMCwgZGF0YSk7XG59LFxuICAgIF9yZW5kZXJCb29sZWFuID0gZnVuY3Rpb24gX3JlbmRlckJvb2xlYW4ocmF0aW8sIGRhdGEpIHtcbiAgcmV0dXJuIGRhdGEuc2V0KGRhdGEudCwgZGF0YS5wLCAhIShkYXRhLnMgKyBkYXRhLmMgKiByYXRpbyksIGRhdGEpO1xufSxcbiAgICBfcmVuZGVyQ29tcGxleFN0cmluZyA9IGZ1bmN0aW9uIF9yZW5kZXJDb21wbGV4U3RyaW5nKHJhdGlvLCBkYXRhKSB7XG4gIHZhciBwdCA9IGRhdGEuX3B0LFxuICAgICAgcyA9IFwiXCI7XG5cbiAgaWYgKCFyYXRpbyAmJiBkYXRhLmIpIHtcbiAgICAvL2IgPSBiZWdpbm5pbmcgc3RyaW5nXG4gICAgcyA9IGRhdGEuYjtcbiAgfSBlbHNlIGlmIChyYXRpbyA9PT0gMSAmJiBkYXRhLmUpIHtcbiAgICAvL2UgPSBlbmRpbmcgc3RyaW5nXG4gICAgcyA9IGRhdGEuZTtcbiAgfSBlbHNlIHtcbiAgICB3aGlsZSAocHQpIHtcbiAgICAgIHMgPSBwdC5wICsgKHB0Lm0gPyBwdC5tKHB0LnMgKyBwdC5jICogcmF0aW8pIDogTWF0aC5yb3VuZCgocHQucyArIHB0LmMgKiByYXRpbykgKiAxMDAwMCkgLyAxMDAwMCkgKyBzOyAvL3dlIHVzZSB0aGUgXCJwXCIgcHJvcGVydHkgZm9yIHRoZSB0ZXh0IGluYmV0d2VlbiAobGlrZSBhIHN1ZmZpeCkuIEFuZCBpbiB0aGUgY29udGV4dCBvZiBhIGNvbXBsZXggc3RyaW5nLCB0aGUgbW9kaWZpZXIgKG0pIGlzIHR5cGljYWxseSBqdXN0IE1hdGgucm91bmQoKSwgbGlrZSBmb3IgUkdCIGNvbG9ycy5cblxuICAgICAgcHQgPSBwdC5fbmV4dDtcbiAgICB9XG5cbiAgICBzICs9IGRhdGEuYzsgLy93ZSB1c2UgdGhlIFwiY1wiIG9mIHRoZSBQcm9wVHdlZW4gdG8gc3RvcmUgdGhlIGZpbmFsIGNodW5rIG9mIG5vbi1udW1lcmljIHRleHQuXG4gIH1cblxuICBkYXRhLnNldChkYXRhLnQsIGRhdGEucCwgcywgZGF0YSk7XG59LFxuICAgIF9yZW5kZXJQcm9wVHdlZW5zID0gZnVuY3Rpb24gX3JlbmRlclByb3BUd2VlbnMocmF0aW8sIGRhdGEpIHtcbiAgdmFyIHB0ID0gZGF0YS5fcHQ7XG5cbiAgd2hpbGUgKHB0KSB7XG4gICAgcHQucihyYXRpbywgcHQuZCk7XG4gICAgcHQgPSBwdC5fbmV4dDtcbiAgfVxufSxcbiAgICBfYWRkUGx1Z2luTW9kaWZpZXIgPSBmdW5jdGlvbiBfYWRkUGx1Z2luTW9kaWZpZXIobW9kaWZpZXIsIHR3ZWVuLCB0YXJnZXQsIHByb3BlcnR5KSB7XG4gIHZhciBwdCA9IHRoaXMuX3B0LFxuICAgICAgbmV4dDtcblxuICB3aGlsZSAocHQpIHtcbiAgICBuZXh0ID0gcHQuX25leHQ7XG4gICAgcHQucCA9PT0gcHJvcGVydHkgJiYgcHQubW9kaWZpZXIobW9kaWZpZXIsIHR3ZWVuLCB0YXJnZXQpO1xuICAgIHB0ID0gbmV4dDtcbiAgfVxufSxcbiAgICBfa2lsbFByb3BUd2VlbnNPZiA9IGZ1bmN0aW9uIF9raWxsUHJvcFR3ZWVuc09mKHByb3BlcnR5KSB7XG4gIHZhciBwdCA9IHRoaXMuX3B0LFxuICAgICAgaGFzTm9uRGVwZW5kZW50UmVtYWluaW5nLFxuICAgICAgbmV4dDtcblxuICB3aGlsZSAocHQpIHtcbiAgICBuZXh0ID0gcHQuX25leHQ7XG5cbiAgICBpZiAocHQucCA9PT0gcHJvcGVydHkgJiYgIXB0Lm9wIHx8IHB0Lm9wID09PSBwcm9wZXJ0eSkge1xuICAgICAgX3JlbW92ZUxpbmtlZExpc3RJdGVtKHRoaXMsIHB0LCBcIl9wdFwiKTtcbiAgICB9IGVsc2UgaWYgKCFwdC5kZXApIHtcbiAgICAgIGhhc05vbkRlcGVuZGVudFJlbWFpbmluZyA9IDE7XG4gICAgfVxuXG4gICAgcHQgPSBuZXh0O1xuICB9XG5cbiAgcmV0dXJuICFoYXNOb25EZXBlbmRlbnRSZW1haW5pbmc7XG59LFxuICAgIF9zZXR0ZXJXaXRoTW9kaWZpZXIgPSBmdW5jdGlvbiBfc2V0dGVyV2l0aE1vZGlmaWVyKHRhcmdldCwgcHJvcGVydHksIHZhbHVlLCBkYXRhKSB7XG4gIGRhdGEubVNldCh0YXJnZXQsIHByb3BlcnR5LCBkYXRhLm0uY2FsbChkYXRhLnR3ZWVuLCB2YWx1ZSwgZGF0YS5tdCksIGRhdGEpO1xufSxcbiAgICBfc29ydFByb3BUd2VlbnNCeVByaW9yaXR5ID0gZnVuY3Rpb24gX3NvcnRQcm9wVHdlZW5zQnlQcmlvcml0eShwYXJlbnQpIHtcbiAgdmFyIHB0ID0gcGFyZW50Ll9wdCxcbiAgICAgIG5leHQsXG4gICAgICBwdDIsXG4gICAgICBmaXJzdCxcbiAgICAgIGxhc3Q7IC8vc29ydHMgdGhlIFByb3BUd2VlbiBsaW5rZWQgbGlzdCBpbiBvcmRlciBvZiBwcmlvcml0eSBiZWNhdXNlIHNvbWUgcGx1Z2lucyBuZWVkIHRvIGRvIHRoZWlyIHdvcmsgYWZ0ZXIgQUxMIG9mIHRoZSBQcm9wVHdlZW5zIHdlcmUgY3JlYXRlZCAobGlrZSBSb3VuZFByb3BzUGx1Z2luIGFuZCBNb2RpZmllcnNQbHVnaW4pXG5cbiAgd2hpbGUgKHB0KSB7XG4gICAgbmV4dCA9IHB0Ll9uZXh0O1xuICAgIHB0MiA9IGZpcnN0O1xuXG4gICAgd2hpbGUgKHB0MiAmJiBwdDIucHIgPiBwdC5wcikge1xuICAgICAgcHQyID0gcHQyLl9uZXh0O1xuICAgIH1cblxuICAgIGlmIChwdC5fcHJldiA9IHB0MiA/IHB0Mi5fcHJldiA6IGxhc3QpIHtcbiAgICAgIHB0Ll9wcmV2Ll9uZXh0ID0gcHQ7XG4gICAgfSBlbHNlIHtcbiAgICAgIGZpcnN0ID0gcHQ7XG4gICAgfVxuXG4gICAgaWYgKHB0Ll9uZXh0ID0gcHQyKSB7XG4gICAgICBwdDIuX3ByZXYgPSBwdDtcbiAgICB9IGVsc2Uge1xuICAgICAgbGFzdCA9IHB0O1xuICAgIH1cblxuICAgIHB0ID0gbmV4dDtcbiAgfVxuXG4gIHBhcmVudC5fcHQgPSBmaXJzdDtcbn07IC8vUHJvcFR3ZWVuIGtleTogdCA9IHRhcmdldCwgcCA9IHByb3AsIHIgPSByZW5kZXJlciwgZCA9IGRhdGEsIHMgPSBzdGFydCwgYyA9IGNoYW5nZSwgb3AgPSBvdmVyd3JpdGVQcm9wZXJ0eSAoT05MWSBwb3B1bGF0ZWQgd2hlbiBpdCdzIGRpZmZlcmVudCB0aGFuIHApLCBwciA9IHByaW9yaXR5LCBfbmV4dC9fcHJldiBmb3IgdGhlIGxpbmtlZCBsaXN0IHNpYmxpbmdzLCBzZXQgPSBzZXR0ZXIsIG0gPSBtb2RpZmllciwgbVNldCA9IG1vZGlmaWVyU2V0dGVyICh0aGUgb3JpZ2luYWwgc2V0dGVyLCBiZWZvcmUgYSBtb2RpZmllciB3YXMgYWRkZWQpXG5cblxuZXhwb3J0IHZhciBQcm9wVHdlZW4gPSAvKiNfX1BVUkVfXyovZnVuY3Rpb24gKCkge1xuICBmdW5jdGlvbiBQcm9wVHdlZW4obmV4dCwgdGFyZ2V0LCBwcm9wLCBzdGFydCwgY2hhbmdlLCByZW5kZXJlciwgZGF0YSwgc2V0dGVyLCBwcmlvcml0eSkge1xuICAgIHRoaXMudCA9IHRhcmdldDtcbiAgICB0aGlzLnMgPSBzdGFydDtcbiAgICB0aGlzLmMgPSBjaGFuZ2U7XG4gICAgdGhpcy5wID0gcHJvcDtcbiAgICB0aGlzLnIgPSByZW5kZXJlciB8fCBfcmVuZGVyUGxhaW47XG4gICAgdGhpcy5kID0gZGF0YSB8fCB0aGlzO1xuICAgIHRoaXMuc2V0ID0gc2V0dGVyIHx8IF9zZXR0ZXJQbGFpbjtcbiAgICB0aGlzLnByID0gcHJpb3JpdHkgfHwgMDtcbiAgICB0aGlzLl9uZXh0ID0gbmV4dDtcblxuICAgIGlmIChuZXh0KSB7XG4gICAgICBuZXh0Ll9wcmV2ID0gdGhpcztcbiAgICB9XG4gIH1cblxuICB2YXIgX3Byb3RvNCA9IFByb3BUd2Vlbi5wcm90b3R5cGU7XG5cbiAgX3Byb3RvNC5tb2RpZmllciA9IGZ1bmN0aW9uIG1vZGlmaWVyKGZ1bmMsIHR3ZWVuLCB0YXJnZXQpIHtcbiAgICB0aGlzLm1TZXQgPSB0aGlzLm1TZXQgfHwgdGhpcy5zZXQ7IC8vaW4gY2FzZSBpdCB3YXMgYWxyZWFkeSBzZXQgKGEgUHJvcFR3ZWVuIGNhbiBvbmx5IGhhdmUgb25lIG1vZGlmaWVyKVxuXG4gICAgdGhpcy5zZXQgPSBfc2V0dGVyV2l0aE1vZGlmaWVyO1xuICAgIHRoaXMubSA9IGZ1bmM7XG4gICAgdGhpcy5tdCA9IHRhcmdldDsgLy9tb2RpZmllciB0YXJnZXRcblxuICAgIHRoaXMudHdlZW4gPSB0d2VlbjtcbiAgfTtcblxuICByZXR1cm4gUHJvcFR3ZWVuO1xufSgpOyAvL0luaXRpYWxpemF0aW9uIHRhc2tzXG5cbl9mb3JFYWNoTmFtZShfY2FsbGJhY2tOYW1lcyArIFwicGFyZW50LGR1cmF0aW9uLGVhc2UsZGVsYXksb3ZlcndyaXRlLHJ1bkJhY2t3YXJkcyxzdGFydEF0LHlveW8saW1tZWRpYXRlUmVuZGVyLHJlcGVhdCxyZXBlYXREZWxheSxkYXRhLHBhdXNlZCxyZXZlcnNlZCxsYXp5LGNhbGxiYWNrU2NvcGUsc3RyaW5nRmlsdGVyLGlkLHlveW9FYXNlLHN0YWdnZXIsaW5oZXJpdCxyZXBlYXRSZWZyZXNoLGtleWZyYW1lcyxhdXRvUmV2ZXJ0LHNjcm9sbFRyaWdnZXIsZWFzZVJldmVyc2VcIiwgZnVuY3Rpb24gKG5hbWUpIHtcbiAgcmV0dXJuIF9yZXNlcnZlZFByb3BzW25hbWVdID0gMTtcbn0pO1xuXG5fZ2xvYmFscy5Ud2Vlbk1heCA9IF9nbG9iYWxzLlR3ZWVuTGl0ZSA9IFR3ZWVuO1xuX2dsb2JhbHMuVGltZWxpbmVMaXRlID0gX2dsb2JhbHMuVGltZWxpbmVNYXggPSBUaW1lbGluZTtcbl9nbG9iYWxUaW1lbGluZSA9IG5ldyBUaW1lbGluZSh7XG4gIHNvcnRDaGlsZHJlbjogZmFsc2UsXG4gIGRlZmF1bHRzOiBfZGVmYXVsdHMsXG4gIGF1dG9SZW1vdmVDaGlsZHJlbjogdHJ1ZSxcbiAgaWQ6IFwicm9vdFwiLFxuICBzbW9vdGhDaGlsZFRpbWluZzogdHJ1ZVxufSk7XG5fY29uZmlnLnN0cmluZ0ZpbHRlciA9IF9jb2xvclN0cmluZ0ZpbHRlcjtcblxudmFyIF9tZWRpYSA9IFtdLFxuICAgIF9saXN0ZW5lcnMgPSB7fSxcbiAgICBfZW1wdHlBcnJheSA9IFtdLFxuICAgIF9sYXN0TWVkaWFUaW1lID0gMCxcbiAgICBfY29udGV4dElEID0gMCxcbiAgICBfZGlzcGF0Y2ggPSBmdW5jdGlvbiBfZGlzcGF0Y2godHlwZSkge1xuICByZXR1cm4gKF9saXN0ZW5lcnNbdHlwZV0gfHwgX2VtcHR5QXJyYXkpLm1hcChmdW5jdGlvbiAoZikge1xuICAgIHJldHVybiBmKCk7XG4gIH0pO1xufSxcbiAgICBfb25NZWRpYUNoYW5nZSA9IGZ1bmN0aW9uIF9vbk1lZGlhQ2hhbmdlKCkge1xuICB2YXIgdGltZSA9IERhdGUubm93KCksXG4gICAgICBtYXRjaGVzID0gW107XG5cbiAgaWYgKHRpbWUgLSBfbGFzdE1lZGlhVGltZSA+IDIpIHtcbiAgICBfZGlzcGF0Y2goXCJtYXRjaE1lZGlhSW5pdFwiKTtcblxuICAgIF9tZWRpYS5mb3JFYWNoKGZ1bmN0aW9uIChjKSB7XG4gICAgICB2YXIgcXVlcmllcyA9IGMucXVlcmllcyxcbiAgICAgICAgICBjb25kaXRpb25zID0gYy5jb25kaXRpb25zLFxuICAgICAgICAgIG1hdGNoLFxuICAgICAgICAgIHAsXG4gICAgICAgICAgYW55TWF0Y2gsXG4gICAgICAgICAgdG9nZ2xlZDtcblxuICAgICAgZm9yIChwIGluIHF1ZXJpZXMpIHtcbiAgICAgICAgbWF0Y2ggPSBfd2luLm1hdGNoTWVkaWEocXVlcmllc1twXSkubWF0Y2hlczsgLy8gRmlyZWZveCBkb2Vzbid0IHVwZGF0ZSB0aGUgXCJtYXRjaGVzXCIgcHJvcGVydHkgb2YgdGhlIE1lZGlhUXVlcnlMaXN0IG9iamVjdCBjb3JyZWN0bHkgLSBpdCBvbmx5IGRvZXMgc28gYXMgaXQgY2FsbHMgaXRzIGNoYW5nZSBoYW5kbGVyIC0gc28gd2UgbXVzdCByZS1jcmVhdGUgYSBtZWRpYSBxdWVyeSBoZXJlIHRvIGVuc3VyZSBpdCdzIGFjY3VyYXRlLlxuXG4gICAgICAgIG1hdGNoICYmIChhbnlNYXRjaCA9IDEpO1xuXG4gICAgICAgIGlmIChtYXRjaCAhPT0gY29uZGl0aW9uc1twXSkge1xuICAgICAgICAgIGNvbmRpdGlvbnNbcF0gPSBtYXRjaDtcbiAgICAgICAgICB0b2dnbGVkID0gMTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAodG9nZ2xlZCkge1xuICAgICAgICBjLnJldmVydCgpO1xuICAgICAgICBhbnlNYXRjaCAmJiBtYXRjaGVzLnB1c2goYyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBfZGlzcGF0Y2goXCJtYXRjaE1lZGlhUmV2ZXJ0XCIpO1xuXG4gICAgbWF0Y2hlcy5mb3JFYWNoKGZ1bmN0aW9uIChjKSB7XG4gICAgICByZXR1cm4gYy5vbk1hdGNoKGMsIGZ1bmN0aW9uIChmdW5jKSB7XG4gICAgICAgIHJldHVybiBjLmFkZChudWxsLCBmdW5jKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICAgIF9sYXN0TWVkaWFUaW1lID0gdGltZTtcblxuICAgIF9kaXNwYXRjaChcIm1hdGNoTWVkaWFcIik7XG4gIH1cbn07XG5cbnZhciBDb250ZXh0ID0gLyojX19QVVJFX18qL2Z1bmN0aW9uICgpIHtcbiAgZnVuY3Rpb24gQ29udGV4dChmdW5jLCBzY29wZSkge1xuICAgIHRoaXMuc2VsZWN0b3IgPSBzY29wZSAmJiBzZWxlY3RvcihzY29wZSk7XG4gICAgdGhpcy5kYXRhID0gW107XG4gICAgdGhpcy5fciA9IFtdOyAvLyByZXR1cm5lZC9jbGVhbnVwIGZ1bmN0aW9uc1xuXG4gICAgdGhpcy5pc1JldmVydGVkID0gZmFsc2U7XG4gICAgdGhpcy5pZCA9IF9jb250ZXh0SUQrKzsgLy8gdG8gd29yayBhcm91bmQgaXNzdWVzIHRoYXQgZnJhbWV3b3JrcyBsaWtlIFZ1ZSBjYXVzZSBieSBtYWtpbmcgdGhpbmdzIGludG8gUHJveGllcyB3aGljaCBtYWtlIGl0IGltcG9zc2libGUgdG8gZG8gc29tZXRoaW5nIGxpa2UgX21lZGlhLmluZGV4T2YodGhpcykgYmVjYXVzZSBcInRoaXNcIiB3b3VsZCBubyBsb25nZXIgcmVmZXIgdG8gdGhlIENvbnRleHQgaW5zdGFuY2UgaXRzZWxmIC0gaXQnZCByZWZlciB0byBhIFByb3h5ISBXZSBuZWVkZWQgYSB3YXkgdG8gaWRlbnRpZnkgdGhlIGNvbnRleHQgdW5pcXVlbHlcblxuICAgIGZ1bmMgJiYgdGhpcy5hZGQoZnVuYyk7XG4gIH1cblxuICB2YXIgX3Byb3RvNSA9IENvbnRleHQucHJvdG90eXBlO1xuXG4gIF9wcm90bzUuYWRkID0gZnVuY3Rpb24gYWRkKG5hbWUsIGZ1bmMsIHNjb3BlKSB7XG4gICAgLy8gcG9zc2libGUgZnV0dXJlIGFkZGl0aW9uIGlmIHdlIG5lZWQgdGhlIGFiaWxpdHkgdG8gYWRkKCkgYW4gYW5pbWF0aW9uIHRvIGEgY29udGV4dCBhbmQgZm9yIHdoYXRldmVyIHJlYXNvbiBjYW5ub3QgY3JlYXRlIHRoYXQgYW5pbWF0aW9uIGluc2lkZSBvZiBhIGNvbnRleHQuYWRkKCgpID0+IHsuLi59KSBmdW5jdGlvbi5cbiAgICAvLyBpZiAobmFtZSAmJiBfaXNGdW5jdGlvbihuYW1lLnJldmVydCkpIHtcbiAgICAvLyBcdHRoaXMuZGF0YS5wdXNoKG5hbWUpO1xuICAgIC8vIFx0cmV0dXJuIChuYW1lLl9jdHggPSB0aGlzKTtcbiAgICAvLyB9XG4gICAgaWYgKF9pc0Z1bmN0aW9uKG5hbWUpKSB7XG4gICAgICBzY29wZSA9IGZ1bmM7XG4gICAgICBmdW5jID0gbmFtZTtcbiAgICAgIG5hbWUgPSBfaXNGdW5jdGlvbjtcbiAgICB9XG5cbiAgICB2YXIgc2VsZiA9IHRoaXMsXG4gICAgICAgIGYgPSBmdW5jdGlvbiBmKCkge1xuICAgICAgdmFyIHByZXYgPSBfY29udGV4dCxcbiAgICAgICAgICBwcmV2U2VsZWN0b3IgPSBzZWxmLnNlbGVjdG9yLFxuICAgICAgICAgIHJlc3VsdDtcbiAgICAgIHByZXYgJiYgcHJldiAhPT0gc2VsZiAmJiBwcmV2LmRhdGEucHVzaChzZWxmKTtcbiAgICAgIHNjb3BlICYmIChzZWxmLnNlbGVjdG9yID0gc2VsZWN0b3Ioc2NvcGUpKTtcbiAgICAgIF9jb250ZXh0ID0gc2VsZjtcbiAgICAgIHJlc3VsdCA9IGZ1bmMuYXBwbHkoc2VsZiwgYXJndW1lbnRzKTtcbiAgICAgIF9pc0Z1bmN0aW9uKHJlc3VsdCkgJiYgc2VsZi5fci5wdXNoKHJlc3VsdCk7XG4gICAgICBfY29udGV4dCA9IHByZXY7XG4gICAgICBzZWxmLnNlbGVjdG9yID0gcHJldlNlbGVjdG9yO1xuICAgICAgc2VsZi5pc1JldmVydGVkID0gZmFsc2U7XG4gICAgICByZXR1cm4gcmVzdWx0O1xuICAgIH07XG5cbiAgICBzZWxmLmxhc3QgPSBmO1xuICAgIHJldHVybiBuYW1lID09PSBfaXNGdW5jdGlvbiA/IGYoc2VsZiwgZnVuY3Rpb24gKGZ1bmMpIHtcbiAgICAgIHJldHVybiBzZWxmLmFkZChudWxsLCBmdW5jKTtcbiAgICB9KSA6IG5hbWUgPyBzZWxmW25hbWVdID0gZiA6IGY7XG4gIH07XG5cbiAgX3Byb3RvNS5pZ25vcmUgPSBmdW5jdGlvbiBpZ25vcmUoZnVuYykge1xuICAgIHZhciBwcmV2ID0gX2NvbnRleHQ7XG4gICAgX2NvbnRleHQgPSBudWxsO1xuICAgIGZ1bmModGhpcyk7XG4gICAgX2NvbnRleHQgPSBwcmV2O1xuICB9O1xuXG4gIF9wcm90bzUuZ2V0VHdlZW5zID0gZnVuY3Rpb24gZ2V0VHdlZW5zKCkge1xuICAgIHZhciBhID0gW107XG4gICAgdGhpcy5kYXRhLmZvckVhY2goZnVuY3Rpb24gKGUpIHtcbiAgICAgIHJldHVybiBlIGluc3RhbmNlb2YgQ29udGV4dCA/IGEucHVzaC5hcHBseShhLCBlLmdldFR3ZWVucygpKSA6IGUgaW5zdGFuY2VvZiBUd2VlbiAmJiAhKGUucGFyZW50ICYmIGUucGFyZW50LmRhdGEgPT09IFwibmVzdGVkXCIpICYmIGEucHVzaChlKTtcbiAgICB9KTtcbiAgICByZXR1cm4gYTtcbiAgfTtcblxuICBfcHJvdG81LmNsZWFyID0gZnVuY3Rpb24gY2xlYXIoKSB7XG4gICAgdGhpcy5fci5sZW5ndGggPSB0aGlzLmRhdGEubGVuZ3RoID0gMDtcbiAgfTtcblxuICBfcHJvdG81LmtpbGwgPSBmdW5jdGlvbiBraWxsKHJldmVydCwgbWF0Y2hNZWRpYSkge1xuICAgIHZhciBfdGhpczQgPSB0aGlzO1xuXG4gICAgaWYgKHJldmVydCkge1xuICAgICAgKGZ1bmN0aW9uICgpIHtcbiAgICAgICAgdmFyIHR3ZWVucyA9IF90aGlzNC5nZXRUd2VlbnMoKSxcbiAgICAgICAgICAgIGkgPSBfdGhpczQuZGF0YS5sZW5ndGgsXG4gICAgICAgICAgICB0O1xuXG4gICAgICAgIHdoaWxlIChpLS0pIHtcbiAgICAgICAgICAvLyBGbGlwIHBsdWdpbiB0d2VlbnMgYXJlIHZlcnkgZGlmZmVyZW50IGluIHRoYXQgdGhleSBzaG91bGQgYWN0dWFsbHkgYmUgcHVzaGVkIHRvIHRoZWlyIGVuZC4gVGhlIHBsdWdpbiByZXBsYWNlcyB0aGUgdGltZWxpbmUncyAucmV2ZXJ0KCkgbWV0aG9kIHRvIGRvIGV4YWN0bHkgdGhhdC4gQnV0IHdlIGFsc28gbmVlZCB0byByZW1vdmUgYW55IG9mIHRob3NlIG5lc3RlZCB0d2VlbnMgaW5zaWRlIHRoZSBmbGlwIHRpbWVsaW5lIHNvIHRoYXQgdGhleSBkb24ndCBnZXQgaW5kaXZpZHVhbGx5IHJldmVydGVkLlxuICAgICAgICAgIHQgPSBfdGhpczQuZGF0YVtpXTtcblxuICAgICAgICAgIGlmICh0LmRhdGEgPT09IFwiaXNGbGlwXCIpIHtcbiAgICAgICAgICAgIHQucmV2ZXJ0KCk7XG4gICAgICAgICAgICB0LmdldENoaWxkcmVuKHRydWUsIHRydWUsIGZhbHNlKS5mb3JFYWNoKGZ1bmN0aW9uICh0d2Vlbikge1xuICAgICAgICAgICAgICByZXR1cm4gdHdlZW5zLnNwbGljZSh0d2VlbnMuaW5kZXhPZih0d2VlbiksIDEpO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9IC8vIHNhdmUgYXMgYW4gb2JqZWN0IHNvIHRoYXQgd2UgY2FuIGNhY2hlIHRoZSBnbG9iYWxUaW1lIGZvciBlYWNoIHR3ZWVuIHRvIG9wdGltaXplIHBlcmZvcm1hbmNlIGR1cmluZyB0aGUgc29ydFxuXG5cbiAgICAgICAgdHdlZW5zLm1hcChmdW5jdGlvbiAodCkge1xuICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBnOiB0Ll9kdXIgfHwgdC5fZGVsYXkgfHwgdC5fc2F0ICYmICF0Ll9zYXQudmFycy5pbW1lZGlhdGVSZW5kZXIgPyB0Lmdsb2JhbFRpbWUoMCkgOiAtSW5maW5pdHksXG4gICAgICAgICAgICB0OiB0XG4gICAgICAgICAgfTtcbiAgICAgICAgfSkuc29ydChmdW5jdGlvbiAoYSwgYikge1xuICAgICAgICAgIHJldHVybiBiLmcgLSBhLmcgfHwgLUluZmluaXR5O1xuICAgICAgICB9KS5mb3JFYWNoKGZ1bmN0aW9uIChvKSB7XG4gICAgICAgICAgcmV0dXJuIG8udC5yZXZlcnQocmV2ZXJ0KTtcbiAgICAgICAgfSk7IC8vIG5vdGU6IGFsbCBvZiB0aGUgX3N0YXJ0QXQgdHdlZW5zIHNob3VsZCBiZSByZXZlcnRlZCBpbiByZXZlcnNlIG9yZGVyIHRoYXQgdGhleSB3ZXJlIGNyZWF0ZWQsIGFuZCB0aGV5J2xsIGFsbCBoYXZlIHRoZSBzYW1lIGdsb2JhbFRpbWUgKC0xKSBzbyB0aGUgXCIgfHwgLTFcIiBpbiB0aGUgc29ydCBrZWVwcyB0aGUgb3JkZXIgcHJvcGVybHkuXG5cbiAgICAgICAgaSA9IF90aGlzNC5kYXRhLmxlbmd0aDtcblxuICAgICAgICB3aGlsZSAoaS0tKSB7XG4gICAgICAgICAgLy8gbWFrZSBzdXJlIHdlIGxvb3AgYmFja3dhcmRzIHNvIHRoYXQsIGZvciBleGFtcGxlLCBTcGxpdFRleHRzIHRoYXQgd2VyZSBjcmVhdGVkIGxhdGVyIG9uIHRoZSBzYW1lIGVsZW1lbnQgZ2V0IHJldmVydGVkIGZpcnN0XG4gICAgICAgICAgdCA9IF90aGlzNC5kYXRhW2ldO1xuXG4gICAgICAgICAgaWYgKHQgaW5zdGFuY2VvZiBUaW1lbGluZSkge1xuICAgICAgICAgICAgaWYgKHQuZGF0YSAhPT0gXCJuZXN0ZWRcIikge1xuICAgICAgICAgICAgICB0LnNjcm9sbFRyaWdnZXIgJiYgdC5zY3JvbGxUcmlnZ2VyLnJldmVydCgpO1xuICAgICAgICAgICAgICB0LmtpbGwoKTsgLy8gZG9uJ3QgcmV2ZXJ0KCkgdGhlIHRpbWVsaW5lIGJlY2F1c2UgdGhhdCdzIGR1cGxpY2F0aW5nIGVmZm9ydHMgc2luY2Ugd2UgYWxyZWFkeSByZXZlcnRlZCBhbGwgdGhlIHR3ZWVuc1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAhKHQgaW5zdGFuY2VvZiBUd2VlbikgJiYgdC5yZXZlcnQgJiYgdC5yZXZlcnQocmV2ZXJ0KTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBfdGhpczQuX3IuZm9yRWFjaChmdW5jdGlvbiAoZikge1xuICAgICAgICAgIHJldHVybiBmKHJldmVydCwgX3RoaXM0KTtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgX3RoaXM0LmlzUmV2ZXJ0ZWQgPSB0cnVlO1xuICAgICAgfSkoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5kYXRhLmZvckVhY2goZnVuY3Rpb24gKGUpIHtcbiAgICAgICAgcmV0dXJuIGUua2lsbCAmJiBlLmtpbGwoKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuY2xlYXIoKTtcblxuICAgIGlmIChtYXRjaE1lZGlhKSB7XG4gICAgICB2YXIgaSA9IF9tZWRpYS5sZW5ndGg7XG5cbiAgICAgIHdoaWxlIChpLS0pIHtcbiAgICAgICAgLy8gcHJldmlvdXNseSwgd2UgY2hlY2tlZCBfbWVkaWEuaW5kZXhPZih0aGlzKSwgYnV0IHNvbWUgZnJhbWV3b3JrcyBsaWtlIFZ1ZSBlbmZvcmNlIFByb3h5IG9iamVjdHMgdGhhdCBtYWtlIGl0IGltcG9zc2libGUgdG8gZ2V0IHRoZSBwcm9wZXIgcmVzdWx0IHRoYXQgd2F5LCBzbyB3ZSBtdXN0IHVzZSBhIHVuaXF1ZSBJRCBudW1iZXIgaW5zdGVhZC5cbiAgICAgICAgX21lZGlhW2ldLmlkID09PSB0aGlzLmlkICYmIF9tZWRpYS5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuX21xcyAmJiB0aGlzLl9tcXMuZm9yRWFjaChmdW5jdGlvbiAobXEpIHtcbiAgICAgICAgcmV0dXJuIG1xLnJlbW92ZUxpc3RlbmVyID8gbXEucmVtb3ZlTGlzdGVuZXIoX29uTWVkaWFDaGFuZ2UpIDogbXEucmVtb3ZlRXZlbnRMaXN0ZW5lcihcImNoYW5nZVwiLCBfb25NZWRpYUNoYW5nZSk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuX21xcyA9IG51bGw7XG4gICAgfVxuICB9IC8vIGtpbGxXaXRoQ2xlYW51cCgpIHtcbiAgLy8gXHR0aGlzLmtpbGwoKTtcbiAgLy8gXHR0aGlzLl9yLmZvckVhY2goZiA9PiBmKGZhbHNlLCB0aGlzKSk7XG4gIC8vIH1cbiAgO1xuXG4gIF9wcm90bzUucmV2ZXJ0ID0gZnVuY3Rpb24gcmV2ZXJ0KGNvbmZpZykge1xuICAgIHRoaXMua2lsbChjb25maWcgfHwge30pO1xuICB9O1xuXG4gIHJldHVybiBDb250ZXh0O1xufSgpO1xuXG52YXIgTWF0Y2hNZWRpYSA9IC8qI19fUFVSRV9fKi9mdW5jdGlvbiAoKSB7XG4gIGZ1bmN0aW9uIE1hdGNoTWVkaWEoc2NvcGUpIHtcbiAgICB0aGlzLmNvbnRleHRzID0gW107XG4gICAgdGhpcy5zY29wZSA9IHNjb3BlO1xuICAgIF9jb250ZXh0ICYmIF9jb250ZXh0LmRhdGEucHVzaCh0aGlzKTtcbiAgfVxuXG4gIHZhciBfcHJvdG82ID0gTWF0Y2hNZWRpYS5wcm90b3R5cGU7XG5cbiAgX3Byb3RvNi5hZGQgPSBmdW5jdGlvbiBhZGQoY29uZGl0aW9ucywgZnVuYywgc2NvcGUpIHtcbiAgICBfaXNPYmplY3QoY29uZGl0aW9ucykgfHwgKGNvbmRpdGlvbnMgPSB7XG4gICAgICBtYXRjaGVzOiBjb25kaXRpb25zXG4gICAgfSk7XG4gICAgdmFyIGNvbnRleHQgPSBuZXcgQ29udGV4dCgwLCBzY29wZSB8fCB0aGlzLnNjb3BlKSxcbiAgICAgICAgY29uZCA9IGNvbnRleHQuY29uZGl0aW9ucyA9IHt9LFxuICAgICAgICBtcSxcbiAgICAgICAgcCxcbiAgICAgICAgYWN0aXZlO1xuICAgIF9jb250ZXh0ICYmICFjb250ZXh0LnNlbGVjdG9yICYmIChjb250ZXh0LnNlbGVjdG9yID0gX2NvbnRleHQuc2VsZWN0b3IpOyAvLyBpbiBjYXNlIGEgY29udGV4dCBpcyBjcmVhdGVkIGluc2lkZSBhIGNvbnRleHQuIExpa2UgYSBnc2FwLm1hdGNoTWVkaWEoKSB0aGF0J3MgaW5zaWRlIGEgc2NvcGVkIGdzYXAuY29udGV4dCgpXG5cbiAgICB0aGlzLmNvbnRleHRzLnB1c2goY29udGV4dCk7XG4gICAgZnVuYyA9IGNvbnRleHQuYWRkKFwib25NYXRjaFwiLCBmdW5jKTtcbiAgICBjb250ZXh0LnF1ZXJpZXMgPSBjb25kaXRpb25zO1xuXG4gICAgZm9yIChwIGluIGNvbmRpdGlvbnMpIHtcbiAgICAgIGlmIChwID09PSBcImFsbFwiKSB7XG4gICAgICAgIGFjdGl2ZSA9IDE7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBtcSA9IF93aW4ubWF0Y2hNZWRpYShjb25kaXRpb25zW3BdKTtcblxuICAgICAgICBpZiAobXEpIHtcbiAgICAgICAgICBfbWVkaWEuaW5kZXhPZihjb250ZXh0KSA8IDAgJiYgX21lZGlhLnB1c2goY29udGV4dCk7XG4gICAgICAgICAgKGNvbmRbcF0gPSBtcS5tYXRjaGVzKSAmJiAoYWN0aXZlID0gMSk7XG4gICAgICAgICAgbXEuYWRkTGlzdGVuZXIgPyBtcS5hZGRMaXN0ZW5lcihfb25NZWRpYUNoYW5nZSkgOiBtcS5hZGRFdmVudExpc3RlbmVyKFwiY2hhbmdlXCIsIF9vbk1lZGlhQ2hhbmdlKTtcbiAgICAgICAgICAoY29udGV4dC5fbXFzIHx8IChjb250ZXh0Ll9tcXMgPSBbXSkpLnB1c2gobXEpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgYWN0aXZlICYmIGZ1bmMoY29udGV4dCwgZnVuY3Rpb24gKGYpIHtcbiAgICAgIHJldHVybiBjb250ZXh0LmFkZChudWxsLCBmKTtcbiAgICB9KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfSAvLyByZWZyZXNoKCkge1xuICAvLyBcdGxldCB0aW1lID0gX2xhc3RNZWRpYVRpbWUsXG4gIC8vIFx0XHRtZWRpYSA9IF9tZWRpYTtcbiAgLy8gXHRfbGFzdE1lZGlhVGltZSA9IC0xO1xuICAvLyBcdF9tZWRpYSA9IHRoaXMuY29udGV4dHM7XG4gIC8vIFx0X29uTWVkaWFDaGFuZ2UoKTtcbiAgLy8gXHRfbGFzdE1lZGlhVGltZSA9IHRpbWU7XG4gIC8vIFx0X21lZGlhID0gbWVkaWE7XG4gIC8vIH1cbiAgO1xuXG4gIF9wcm90bzYucmV2ZXJ0ID0gZnVuY3Rpb24gcmV2ZXJ0KGNvbmZpZykge1xuICAgIHRoaXMua2lsbChjb25maWcgfHwge30pO1xuICB9O1xuXG4gIF9wcm90bzYua2lsbCA9IGZ1bmN0aW9uIGtpbGwocmV2ZXJ0KSB7XG4gICAgdGhpcy5jb250ZXh0cy5mb3JFYWNoKGZ1bmN0aW9uIChjKSB7XG4gICAgICByZXR1cm4gYy5raWxsKHJldmVydCwgdHJ1ZSk7XG4gICAgfSk7XG4gIH07XG5cbiAgcmV0dXJuIE1hdGNoTWVkaWE7XG59KCk7XG4vKlxuICogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbiAqIEdTQVBcbiAqIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gKi9cblxuXG52YXIgX2dzYXAgPSB7XG4gIHJlZ2lzdGVyUGx1Z2luOiBmdW5jdGlvbiByZWdpc3RlclBsdWdpbigpIHtcbiAgICBmb3IgKHZhciBfbGVuMiA9IGFyZ3VtZW50cy5sZW5ndGgsIGFyZ3MgPSBuZXcgQXJyYXkoX2xlbjIpLCBfa2V5MiA9IDA7IF9rZXkyIDwgX2xlbjI7IF9rZXkyKyspIHtcbiAgICAgIGFyZ3NbX2tleTJdID0gYXJndW1lbnRzW19rZXkyXTtcbiAgICB9XG5cbiAgICBhcmdzLmZvckVhY2goZnVuY3Rpb24gKGNvbmZpZykge1xuICAgICAgcmV0dXJuIF9jcmVhdGVQbHVnaW4oY29uZmlnKTtcbiAgICB9KTtcbiAgfSxcbiAgdGltZWxpbmU6IGZ1bmN0aW9uIHRpbWVsaW5lKHZhcnMpIHtcbiAgICByZXR1cm4gbmV3IFRpbWVsaW5lKHZhcnMpO1xuICB9LFxuICBnZXRUd2VlbnNPZjogZnVuY3Rpb24gZ2V0VHdlZW5zT2YodGFyZ2V0cywgb25seUFjdGl2ZSkge1xuICAgIHJldHVybiBfZ2xvYmFsVGltZWxpbmUuZ2V0VHdlZW5zT2YodGFyZ2V0cywgb25seUFjdGl2ZSk7XG4gIH0sXG4gIGdldFByb3BlcnR5OiBmdW5jdGlvbiBnZXRQcm9wZXJ0eSh0YXJnZXQsIHByb3BlcnR5LCB1bml0LCB1bmNhY2hlKSB7XG4gICAgX2lzU3RyaW5nKHRhcmdldCkgJiYgKHRhcmdldCA9IHRvQXJyYXkodGFyZ2V0KVswXSk7IC8vaW4gY2FzZSBzZWxlY3RvciB0ZXh0IG9yIGFuIGFycmF5IGlzIHBhc3NlZCBpblxuXG4gICAgdmFyIGdldHRlciA9IF9nZXRDYWNoZSh0YXJnZXQgfHwge30pLmdldCxcbiAgICAgICAgZm9ybWF0ID0gdW5pdCA/IF9wYXNzVGhyb3VnaCA6IF9udW1lcmljSWZQb3NzaWJsZTtcblxuICAgIHVuaXQgPT09IFwibmF0aXZlXCIgJiYgKHVuaXQgPSBcIlwiKTtcbiAgICByZXR1cm4gIXRhcmdldCA/IHRhcmdldCA6ICFwcm9wZXJ0eSA/IGZ1bmN0aW9uIChwcm9wZXJ0eSwgdW5pdCwgdW5jYWNoZSkge1xuICAgICAgcmV0dXJuIGZvcm1hdCgoX3BsdWdpbnNbcHJvcGVydHldICYmIF9wbHVnaW5zW3Byb3BlcnR5XS5nZXQgfHwgZ2V0dGVyKSh0YXJnZXQsIHByb3BlcnR5LCB1bml0LCB1bmNhY2hlKSk7XG4gICAgfSA6IGZvcm1hdCgoX3BsdWdpbnNbcHJvcGVydHldICYmIF9wbHVnaW5zW3Byb3BlcnR5XS5nZXQgfHwgZ2V0dGVyKSh0YXJnZXQsIHByb3BlcnR5LCB1bml0LCB1bmNhY2hlKSk7XG4gIH0sXG4gIHF1aWNrU2V0dGVyOiBmdW5jdGlvbiBxdWlja1NldHRlcih0YXJnZXQsIHByb3BlcnR5LCB1bml0KSB7XG4gICAgdGFyZ2V0ID0gdG9BcnJheSh0YXJnZXQpO1xuXG4gICAgaWYgKHRhcmdldC5sZW5ndGggPiAxKSB7XG4gICAgICB2YXIgc2V0dGVycyA9IHRhcmdldC5tYXAoZnVuY3Rpb24gKHQpIHtcbiAgICAgICAgcmV0dXJuIGdzYXAucXVpY2tTZXR0ZXIodCwgcHJvcGVydHksIHVuaXQpO1xuICAgICAgfSksXG4gICAgICAgICAgbCA9IHNldHRlcnMubGVuZ3RoO1xuICAgICAgcmV0dXJuIGZ1bmN0aW9uICh2YWx1ZSkge1xuICAgICAgICB2YXIgaSA9IGw7XG5cbiAgICAgICAgd2hpbGUgKGktLSkge1xuICAgICAgICAgIHNldHRlcnNbaV0odmFsdWUpO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgIH1cblxuICAgIHRhcmdldCA9IHRhcmdldFswXSB8fCB7fTtcblxuICAgIHZhciBQbHVnaW4gPSBfcGx1Z2luc1twcm9wZXJ0eV0sXG4gICAgICAgIGNhY2hlID0gX2dldENhY2hlKHRhcmdldCksXG4gICAgICAgIHAgPSBjYWNoZS5oYXJuZXNzICYmIChjYWNoZS5oYXJuZXNzLmFsaWFzZXMgfHwge30pW3Byb3BlcnR5XSB8fCBwcm9wZXJ0eSxcbiAgICAgICAgLy8gaW4gY2FzZSBpdCdzIGFuIGFsaWFzLCBsaWtlIFwicm90YXRlXCIgZm9yIFwicm90YXRpb25cIi5cbiAgICBzZXR0ZXIgPSBQbHVnaW4gPyBmdW5jdGlvbiAodmFsdWUpIHtcbiAgICAgIHZhciBwID0gbmV3IFBsdWdpbigpO1xuICAgICAgX3F1aWNrVHdlZW4uX3B0ID0gMDtcbiAgICAgIHAuaW5pdCh0YXJnZXQsIHVuaXQgPyB2YWx1ZSArIHVuaXQgOiB2YWx1ZSwgX3F1aWNrVHdlZW4sIDAsIFt0YXJnZXRdKTtcbiAgICAgIHAucmVuZGVyKDEsIHApO1xuICAgICAgX3F1aWNrVHdlZW4uX3B0ICYmIF9yZW5kZXJQcm9wVHdlZW5zKDEsIF9xdWlja1R3ZWVuKTtcbiAgICB9IDogY2FjaGUuc2V0KHRhcmdldCwgcCk7XG5cbiAgICByZXR1cm4gUGx1Z2luID8gc2V0dGVyIDogZnVuY3Rpb24gKHZhbHVlKSB7XG4gICAgICByZXR1cm4gc2V0dGVyKHRhcmdldCwgcCwgdW5pdCA/IHZhbHVlICsgdW5pdCA6IHZhbHVlLCBjYWNoZSwgMSk7XG4gICAgfTtcbiAgfSxcbiAgcXVpY2tUbzogZnVuY3Rpb24gcXVpY2tUbyh0YXJnZXQsIHByb3BlcnR5LCB2YXJzKSB7XG4gICAgdmFyIF9zZXREZWZhdWx0czI7XG5cbiAgICB2YXIgdHdlZW4gPSBnc2FwLnRvKHRhcmdldCwgX3NldERlZmF1bHRzKChfc2V0RGVmYXVsdHMyID0ge30sIF9zZXREZWZhdWx0czJbcHJvcGVydHldID0gXCIrPTAuMVwiLCBfc2V0RGVmYXVsdHMyLnBhdXNlZCA9IHRydWUsIF9zZXREZWZhdWx0czIuc3RhZ2dlciA9IDAsIF9zZXREZWZhdWx0czIpLCB2YXJzIHx8IHt9KSksXG4gICAgICAgIGZ1bmMgPSBmdW5jdGlvbiBmdW5jKHZhbHVlLCBzdGFydCwgc3RhcnRJc1JlbGF0aXZlKSB7XG4gICAgICByZXR1cm4gdHdlZW4ucmVzZXRUbyhwcm9wZXJ0eSwgdmFsdWUsIHN0YXJ0LCBzdGFydElzUmVsYXRpdmUpO1xuICAgIH07XG5cbiAgICBmdW5jLnR3ZWVuID0gdHdlZW47XG4gICAgcmV0dXJuIGZ1bmM7XG4gIH0sXG4gIGlzVHdlZW5pbmc6IGZ1bmN0aW9uIGlzVHdlZW5pbmcodGFyZ2V0cykge1xuICAgIHJldHVybiBfZ2xvYmFsVGltZWxpbmUuZ2V0VHdlZW5zT2YodGFyZ2V0cywgdHJ1ZSkubGVuZ3RoID4gMDtcbiAgfSxcbiAgZGVmYXVsdHM6IGZ1bmN0aW9uIGRlZmF1bHRzKHZhbHVlKSB7XG4gICAgdmFsdWUgJiYgdmFsdWUuZWFzZSAmJiAodmFsdWUuZWFzZSA9IF9wYXJzZUVhc2UodmFsdWUuZWFzZSwgX2RlZmF1bHRzLmVhc2UpKTtcbiAgICByZXR1cm4gX21lcmdlRGVlcChfZGVmYXVsdHMsIHZhbHVlIHx8IHt9KTtcbiAgfSxcbiAgY29uZmlnOiBmdW5jdGlvbiBjb25maWcodmFsdWUpIHtcbiAgICByZXR1cm4gX21lcmdlRGVlcChfY29uZmlnLCB2YWx1ZSB8fCB7fSk7XG4gIH0sXG4gIHJlZ2lzdGVyRWZmZWN0OiBmdW5jdGlvbiByZWdpc3RlckVmZmVjdChfcmVmMykge1xuICAgIHZhciBuYW1lID0gX3JlZjMubmFtZSxcbiAgICAgICAgZWZmZWN0ID0gX3JlZjMuZWZmZWN0LFxuICAgICAgICBwbHVnaW5zID0gX3JlZjMucGx1Z2lucyxcbiAgICAgICAgZGVmYXVsdHMgPSBfcmVmMy5kZWZhdWx0cyxcbiAgICAgICAgZXh0ZW5kVGltZWxpbmUgPSBfcmVmMy5leHRlbmRUaW1lbGluZTtcbiAgICAocGx1Z2lucyB8fCBcIlwiKS5zcGxpdChcIixcIikuZm9yRWFjaChmdW5jdGlvbiAocGx1Z2luTmFtZSkge1xuICAgICAgcmV0dXJuIHBsdWdpbk5hbWUgJiYgIV9wbHVnaW5zW3BsdWdpbk5hbWVdICYmICFfZ2xvYmFsc1twbHVnaW5OYW1lXSAmJiBfd2FybihuYW1lICsgXCIgZWZmZWN0IHJlcXVpcmVzIFwiICsgcGx1Z2luTmFtZSArIFwiIHBsdWdpbi5cIik7XG4gICAgfSk7XG5cbiAgICBfZWZmZWN0c1tuYW1lXSA9IGZ1bmN0aW9uICh0YXJnZXRzLCB2YXJzLCB0bCkge1xuICAgICAgcmV0dXJuIGVmZmVjdCh0b0FycmF5KHRhcmdldHMpLCBfc2V0RGVmYXVsdHModmFycyB8fCB7fSwgZGVmYXVsdHMpLCB0bCk7XG4gICAgfTtcblxuICAgIGlmIChleHRlbmRUaW1lbGluZSkge1xuICAgICAgVGltZWxpbmUucHJvdG90eXBlW25hbWVdID0gZnVuY3Rpb24gKHRhcmdldHMsIHZhcnMsIHBvc2l0aW9uKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmFkZChfZWZmZWN0c1tuYW1lXSh0YXJnZXRzLCBfaXNPYmplY3QodmFycykgPyB2YXJzIDogKHBvc2l0aW9uID0gdmFycykgJiYge30sIHRoaXMpLCBwb3NpdGlvbik7XG4gICAgICB9O1xuICAgIH1cbiAgfSxcbiAgcmVnaXN0ZXJFYXNlOiBmdW5jdGlvbiByZWdpc3RlckVhc2UobmFtZSwgZWFzZSkge1xuICAgIF9lYXNlTWFwW25hbWVdID0gX3BhcnNlRWFzZShlYXNlKTtcbiAgfSxcbiAgcGFyc2VFYXNlOiBmdW5jdGlvbiBwYXJzZUVhc2UoZWFzZSwgZGVmYXVsdEVhc2UpIHtcbiAgICByZXR1cm4gYXJndW1lbnRzLmxlbmd0aCA/IF9wYXJzZUVhc2UoZWFzZSwgZGVmYXVsdEVhc2UpIDogX2Vhc2VNYXA7XG4gIH0sXG4gIGdldEJ5SWQ6IGZ1bmN0aW9uIGdldEJ5SWQoaWQpIHtcbiAgICByZXR1cm4gX2dsb2JhbFRpbWVsaW5lLmdldEJ5SWQoaWQpO1xuICB9LFxuICBleHBvcnRSb290OiBmdW5jdGlvbiBleHBvcnRSb290KHZhcnMsIGluY2x1ZGVEZWxheWVkQ2FsbHMpIHtcbiAgICBpZiAodmFycyA9PT0gdm9pZCAwKSB7XG4gICAgICB2YXJzID0ge307XG4gICAgfVxuXG4gICAgdmFyIHRsID0gbmV3IFRpbWVsaW5lKHZhcnMpLFxuICAgICAgICBjaGlsZCxcbiAgICAgICAgbmV4dDtcbiAgICB0bC5zbW9vdGhDaGlsZFRpbWluZyA9IF9pc05vdEZhbHNlKHZhcnMuc21vb3RoQ2hpbGRUaW1pbmcpO1xuXG4gICAgX2dsb2JhbFRpbWVsaW5lLnJlbW92ZSh0bCk7XG5cbiAgICB0bC5fZHAgPSAwOyAvL290aGVyd2lzZSBpdCdsbCBnZXQgcmUtYWN0aXZhdGVkIHdoZW4gYWRkaW5nIGNoaWxkcmVuIGFuZCBiZSByZS1pbnRyb2R1Y2VkIGludG8gX2dsb2JhbFRpbWVsaW5lJ3MgbGlua2VkIGxpc3QgKHRoZW4gYWRkZWQgdG8gaXRzZWxmKS5cblxuICAgIHRsLl90aW1lID0gdGwuX3RUaW1lID0gX2dsb2JhbFRpbWVsaW5lLl90aW1lO1xuICAgIGNoaWxkID0gX2dsb2JhbFRpbWVsaW5lLl9maXJzdDtcblxuICAgIHdoaWxlIChjaGlsZCkge1xuICAgICAgbmV4dCA9IGNoaWxkLl9uZXh0O1xuXG4gICAgICBpZiAoaW5jbHVkZURlbGF5ZWRDYWxscyB8fCAhKCFjaGlsZC5fZHVyICYmIGNoaWxkIGluc3RhbmNlb2YgVHdlZW4gJiYgY2hpbGQudmFycy5vbkNvbXBsZXRlID09PSBjaGlsZC5fdGFyZ2V0c1swXSkpIHtcbiAgICAgICAgX2FkZFRvVGltZWxpbmUodGwsIGNoaWxkLCBjaGlsZC5fc3RhcnQgLSBjaGlsZC5fZGVsYXkpO1xuICAgICAgfVxuXG4gICAgICBjaGlsZCA9IG5leHQ7XG4gICAgfVxuXG4gICAgX2FkZFRvVGltZWxpbmUoX2dsb2JhbFRpbWVsaW5lLCB0bCwgMCk7XG5cbiAgICByZXR1cm4gdGw7XG4gIH0sXG4gIGNvbnRleHQ6IGZ1bmN0aW9uIGNvbnRleHQoZnVuYywgc2NvcGUpIHtcbiAgICByZXR1cm4gZnVuYyA/IG5ldyBDb250ZXh0KGZ1bmMsIHNjb3BlKSA6IF9jb250ZXh0O1xuICB9LFxuICBtYXRjaE1lZGlhOiBmdW5jdGlvbiBtYXRjaE1lZGlhKHNjb3BlKSB7XG4gICAgcmV0dXJuIG5ldyBNYXRjaE1lZGlhKHNjb3BlKTtcbiAgfSxcbiAgbWF0Y2hNZWRpYVJlZnJlc2g6IGZ1bmN0aW9uIG1hdGNoTWVkaWFSZWZyZXNoKCkge1xuICAgIHJldHVybiBfbWVkaWEuZm9yRWFjaChmdW5jdGlvbiAoYykge1xuICAgICAgdmFyIGNvbmQgPSBjLmNvbmRpdGlvbnMsXG4gICAgICAgICAgZm91bmQsXG4gICAgICAgICAgcDtcblxuICAgICAgZm9yIChwIGluIGNvbmQpIHtcbiAgICAgICAgaWYgKGNvbmRbcF0pIHtcbiAgICAgICAgICBjb25kW3BdID0gZmFsc2U7XG4gICAgICAgICAgZm91bmQgPSAxO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGZvdW5kICYmIGMucmV2ZXJ0KCk7XG4gICAgfSkgfHwgX29uTWVkaWFDaGFuZ2UoKTtcbiAgfSxcbiAgYWRkRXZlbnRMaXN0ZW5lcjogZnVuY3Rpb24gYWRkRXZlbnRMaXN0ZW5lcih0eXBlLCBjYWxsYmFjaykge1xuICAgIHZhciBhID0gX2xpc3RlbmVyc1t0eXBlXSB8fCAoX2xpc3RlbmVyc1t0eXBlXSA9IFtdKTtcbiAgICB+YS5pbmRleE9mKGNhbGxiYWNrKSB8fCBhLnB1c2goY2FsbGJhY2spO1xuICB9LFxuICByZW1vdmVFdmVudExpc3RlbmVyOiBmdW5jdGlvbiByZW1vdmVFdmVudExpc3RlbmVyKHR5cGUsIGNhbGxiYWNrKSB7XG4gICAgdmFyIGEgPSBfbGlzdGVuZXJzW3R5cGVdLFxuICAgICAgICBpID0gYSAmJiBhLmluZGV4T2YoY2FsbGJhY2spO1xuICAgIGkgPj0gMCAmJiBhLnNwbGljZShpLCAxKTtcbiAgfSxcbiAgdXRpbHM6IHtcbiAgICB3cmFwOiB3cmFwLFxuICAgIHdyYXBZb3lvOiB3cmFwWW95byxcbiAgICBkaXN0cmlidXRlOiBkaXN0cmlidXRlLFxuICAgIHJhbmRvbTogcmFuZG9tLFxuICAgIHNuYXA6IHNuYXAsXG4gICAgbm9ybWFsaXplOiBub3JtYWxpemUsXG4gICAgZ2V0VW5pdDogZ2V0VW5pdCxcbiAgICBjbGFtcDogY2xhbXAsXG4gICAgc3BsaXRDb2xvcjogc3BsaXRDb2xvcixcbiAgICB0b0FycmF5OiB0b0FycmF5LFxuICAgIHNlbGVjdG9yOiBzZWxlY3RvcixcbiAgICBtYXBSYW5nZTogbWFwUmFuZ2UsXG4gICAgcGlwZTogcGlwZSxcbiAgICB1bml0aXplOiB1bml0aXplLFxuICAgIGludGVycG9sYXRlOiBpbnRlcnBvbGF0ZSxcbiAgICBzaHVmZmxlOiBzaHVmZmxlXG4gIH0sXG4gIGluc3RhbGw6IF9pbnN0YWxsLFxuICBlZmZlY3RzOiBfZWZmZWN0cyxcbiAgdGlja2VyOiBfdGlja2VyLFxuICB1cGRhdGVSb290OiBUaW1lbGluZS51cGRhdGVSb290LFxuICBwbHVnaW5zOiBfcGx1Z2lucyxcbiAgZ2xvYmFsVGltZWxpbmU6IF9nbG9iYWxUaW1lbGluZSxcbiAgY29yZToge1xuICAgIFByb3BUd2VlbjogUHJvcFR3ZWVuLFxuICAgIGdsb2JhbHM6IF9hZGRHbG9iYWwsXG4gICAgVHdlZW46IFR3ZWVuLFxuICAgIFRpbWVsaW5lOiBUaW1lbGluZSxcbiAgICBBbmltYXRpb246IEFuaW1hdGlvbixcbiAgICBnZXRDYWNoZTogX2dldENhY2hlLFxuICAgIF9yZW1vdmVMaW5rZWRMaXN0SXRlbTogX3JlbW92ZUxpbmtlZExpc3RJdGVtLFxuICAgIHJldmVydGluZzogZnVuY3Rpb24gcmV2ZXJ0aW5nKCkge1xuICAgICAgcmV0dXJuIF9yZXZlcnRpbmc7XG4gICAgfSxcbiAgICBjb250ZXh0OiBmdW5jdGlvbiBjb250ZXh0KHRvQWRkKSB7XG4gICAgICBpZiAodG9BZGQgJiYgX2NvbnRleHQpIHtcbiAgICAgICAgX2NvbnRleHQuZGF0YS5wdXNoKHRvQWRkKTtcblxuICAgICAgICB0b0FkZC5fY3R4ID0gX2NvbnRleHQ7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBfY29udGV4dDtcbiAgICB9LFxuICAgIHN1cHByZXNzT3ZlcndyaXRlczogZnVuY3Rpb24gc3VwcHJlc3NPdmVyd3JpdGVzKHZhbHVlKSB7XG4gICAgICByZXR1cm4gX3N1cHByZXNzT3ZlcndyaXRlcyA9IHZhbHVlO1xuICAgIH1cbiAgfVxufTtcblxuX2ZvckVhY2hOYW1lKFwidG8sZnJvbSxmcm9tVG8sZGVsYXllZENhbGwsc2V0LGtpbGxUd2VlbnNPZlwiLCBmdW5jdGlvbiAobmFtZSkge1xuICByZXR1cm4gX2dzYXBbbmFtZV0gPSBUd2VlbltuYW1lXTtcbn0pO1xuXG5fdGlja2VyLmFkZChUaW1lbGluZS51cGRhdGVSb290KTtcblxuX3F1aWNrVHdlZW4gPSBfZ3NhcC50byh7fSwge1xuICBkdXJhdGlvbjogMFxufSk7IC8vIC0tLS0gRVhUUkEgUExVR0lOUyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuXG52YXIgX2dldFBsdWdpblByb3BUd2VlbiA9IGZ1bmN0aW9uIF9nZXRQbHVnaW5Qcm9wVHdlZW4ocGx1Z2luLCBwcm9wKSB7XG4gIHZhciBwdCA9IHBsdWdpbi5fcHQ7XG5cbiAgd2hpbGUgKHB0ICYmIHB0LnAgIT09IHByb3AgJiYgcHQub3AgIT09IHByb3AgJiYgcHQuZnAgIT09IHByb3ApIHtcbiAgICBwdCA9IHB0Ll9uZXh0O1xuICB9XG5cbiAgcmV0dXJuIHB0O1xufSxcbiAgICBfYWRkTW9kaWZpZXJzID0gZnVuY3Rpb24gX2FkZE1vZGlmaWVycyh0d2VlbiwgbW9kaWZpZXJzKSB7XG4gIHZhciB0YXJnZXRzID0gdHdlZW4uX3RhcmdldHMsXG4gICAgICBwLFxuICAgICAgaSxcbiAgICAgIHB0O1xuXG4gIGZvciAocCBpbiBtb2RpZmllcnMpIHtcbiAgICBpID0gdGFyZ2V0cy5sZW5ndGg7XG5cbiAgICB3aGlsZSAoaS0tKSB7XG4gICAgICBwdCA9IHR3ZWVuLl9wdExvb2t1cFtpXVtwXTtcblxuICAgICAgaWYgKHB0ICYmIChwdCA9IHB0LmQpKSB7XG4gICAgICAgIGlmIChwdC5fcHQpIHtcbiAgICAgICAgICAvLyBpcyBhIHBsdWdpblxuICAgICAgICAgIHB0ID0gX2dldFBsdWdpblByb3BUd2VlbihwdCwgcCk7XG4gICAgICAgIH1cblxuICAgICAgICBwdCAmJiBwdC5tb2RpZmllciAmJiBwdC5tb2RpZmllcihtb2RpZmllcnNbcF0sIHR3ZWVuLCB0YXJnZXRzW2ldLCBwKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbn0sXG4gICAgX2J1aWxkTW9kaWZpZXJQbHVnaW4gPSBmdW5jdGlvbiBfYnVpbGRNb2RpZmllclBsdWdpbihuYW1lLCBtb2RpZmllcikge1xuICByZXR1cm4ge1xuICAgIG5hbWU6IG5hbWUsXG4gICAgaGVhZGxlc3M6IDEsXG4gICAgcmF3VmFyczogMSxcbiAgICAvL2Rvbid0IHByZS1wcm9jZXNzIGZ1bmN0aW9uLWJhc2VkIHZhbHVlcyBvciBcInJhbmRvbSgpXCIgc3RyaW5ncy5cbiAgICBpbml0OiBmdW5jdGlvbiBpbml0KHRhcmdldCwgdmFycywgdHdlZW4pIHtcbiAgICAgIHR3ZWVuLl9vbkluaXQgPSBmdW5jdGlvbiAodHdlZW4pIHtcbiAgICAgICAgdmFyIHRlbXAsIHA7XG5cbiAgICAgICAgaWYgKF9pc1N0cmluZyh2YXJzKSkge1xuICAgICAgICAgIHRlbXAgPSB7fTtcblxuICAgICAgICAgIF9mb3JFYWNoTmFtZSh2YXJzLCBmdW5jdGlvbiAobmFtZSkge1xuICAgICAgICAgICAgcmV0dXJuIHRlbXBbbmFtZV0gPSAxO1xuICAgICAgICAgIH0pOyAvL2lmIHRoZSB1c2VyIHBhc3NlcyBpbiBhIGNvbW1hLWRlbGltaXRlZCBsaXN0IG9mIHByb3BlcnR5IG5hbWVzIHRvIHJvdW5kUHJvcHMsIGxpa2UgXCJ4LHlcIiwgd2Ugcm91bmQgdG8gd2hvbGUgbnVtYmVycy5cblxuXG4gICAgICAgICAgdmFycyA9IHRlbXA7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAobW9kaWZpZXIpIHtcbiAgICAgICAgICB0ZW1wID0ge307XG5cbiAgICAgICAgICBmb3IgKHAgaW4gdmFycykge1xuICAgICAgICAgICAgdGVtcFtwXSA9IG1vZGlmaWVyKHZhcnNbcF0pO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIHZhcnMgPSB0ZW1wO1xuICAgICAgICB9XG5cbiAgICAgICAgX2FkZE1vZGlmaWVycyh0d2VlbiwgdmFycyk7XG4gICAgICB9O1xuICAgIH1cbiAgfTtcbn07IC8vcmVnaXN0ZXIgY29yZSBwbHVnaW5zXG5cblxuZXhwb3J0IHZhciBnc2FwID0gX2dzYXAucmVnaXN0ZXJQbHVnaW4oe1xuICBuYW1lOiBcImF0dHJcIixcbiAgaW5pdDogZnVuY3Rpb24gaW5pdCh0YXJnZXQsIHZhcnMsIHR3ZWVuLCBpbmRleCwgdGFyZ2V0cykge1xuICAgIHZhciBwLCBwdCwgdjtcbiAgICB0aGlzLnR3ZWVuID0gdHdlZW47XG5cbiAgICBmb3IgKHAgaW4gdmFycykge1xuICAgICAgdiA9IHRhcmdldC5nZXRBdHRyaWJ1dGUocCkgfHwgXCJcIjtcbiAgICAgIHB0ID0gdGhpcy5hZGQodGFyZ2V0LCBcInNldEF0dHJpYnV0ZVwiLCAodiB8fCAwKSArIFwiXCIsIHZhcnNbcF0sIGluZGV4LCB0YXJnZXRzLCAwLCAwLCBwKTtcbiAgICAgIHB0Lm9wID0gcDtcbiAgICAgIHB0LmIgPSB2OyAvLyByZWNvcmQgdGhlIGJlZ2lubmluZyB2YWx1ZSBzbyB3ZSBjYW4gcmV2ZXJ0KClcblxuICAgICAgdGhpcy5fcHJvcHMucHVzaChwKTtcbiAgICB9XG4gIH0sXG4gIHJlbmRlcjogZnVuY3Rpb24gcmVuZGVyKHJhdGlvLCBkYXRhKSB7XG4gICAgdmFyIHB0ID0gZGF0YS5fcHQ7XG5cbiAgICB3aGlsZSAocHQpIHtcbiAgICAgIF9yZXZlcnRpbmcgPyBwdC5zZXQocHQudCwgcHQucCwgcHQuYiwgcHQpIDogcHQucihyYXRpbywgcHQuZCk7IC8vIGlmIHJldmVydGluZywgZ28gYmFjayB0byB0aGUgb3JpZ2luYWwgKHB0LmIpXG5cbiAgICAgIHB0ID0gcHQuX25leHQ7XG4gICAgfVxuICB9XG59LCB7XG4gIG5hbWU6IFwiZW5kQXJyYXlcIixcbiAgaGVhZGxlc3M6IDEsXG4gIGluaXQ6IGZ1bmN0aW9uIGluaXQodGFyZ2V0LCB2YWx1ZSkge1xuICAgIHZhciBpID0gdmFsdWUubGVuZ3RoO1xuXG4gICAgd2hpbGUgKGktLSkge1xuICAgICAgdGhpcy5hZGQodGFyZ2V0LCBpLCB0YXJnZXRbaV0gfHwgMCwgdmFsdWVbaV0sIDAsIDAsIDAsIDAsIDAsIDEpO1xuICAgIH1cbiAgfVxufSwgX2J1aWxkTW9kaWZpZXJQbHVnaW4oXCJyb3VuZFByb3BzXCIsIF9yb3VuZE1vZGlmaWVyKSwgX2J1aWxkTW9kaWZpZXJQbHVnaW4oXCJtb2RpZmllcnNcIiksIF9idWlsZE1vZGlmaWVyUGx1Z2luKFwic25hcFwiLCBzbmFwKSkgfHwgX2dzYXA7IC8vdG8gcHJldmVudCB0aGUgY29yZSBwbHVnaW5zIGZyb20gYmVpbmcgZHJvcHBlZCB2aWEgYWdncmVzc2l2ZSB0cmVlIHNoYWtpbmcsIHdlIG11c3QgaW5jbHVkZSB0aGVtIGluIHRoZSB2YXJpYWJsZSBkZWNsYXJhdGlvbiBpbiB0aGlzIHdheS5cblxuVHdlZW4udmVyc2lvbiA9IFRpbWVsaW5lLnZlcnNpb24gPSBnc2FwLnZlcnNpb24gPSBcIjMuMTUuMVwiO1xuX2NvcmVSZWFkeSA9IDE7XG5fd2luZG93RXhpc3RzKCkgJiYgX3dha2UoKTtcbnZhciBQb3dlcjAgPSBfZWFzZU1hcC5Qb3dlcjAsXG4gICAgUG93ZXIxID0gX2Vhc2VNYXAuUG93ZXIxLFxuICAgIFBvd2VyMiA9IF9lYXNlTWFwLlBvd2VyMixcbiAgICBQb3dlcjMgPSBfZWFzZU1hcC5Qb3dlcjMsXG4gICAgUG93ZXI0ID0gX2Vhc2VNYXAuUG93ZXI0LFxuICAgIExpbmVhciA9IF9lYXNlTWFwLkxpbmVhcixcbiAgICBRdWFkID0gX2Vhc2VNYXAuUXVhZCxcbiAgICBDdWJpYyA9IF9lYXNlTWFwLkN1YmljLFxuICAgIFF1YXJ0ID0gX2Vhc2VNYXAuUXVhcnQsXG4gICAgUXVpbnQgPSBfZWFzZU1hcC5RdWludCxcbiAgICBTdHJvbmcgPSBfZWFzZU1hcC5TdHJvbmcsXG4gICAgRWxhc3RpYyA9IF9lYXNlTWFwLkVsYXN0aWMsXG4gICAgQmFjayA9IF9lYXNlTWFwLkJhY2ssXG4gICAgU3RlcHBlZEVhc2UgPSBfZWFzZU1hcC5TdGVwcGVkRWFzZSxcbiAgICBCb3VuY2UgPSBfZWFzZU1hcC5Cb3VuY2UsXG4gICAgU2luZSA9IF9lYXNlTWFwLlNpbmUsXG4gICAgRXhwbyA9IF9lYXNlTWFwLkV4cG8sXG4gICAgQ2lyYyA9IF9lYXNlTWFwLkNpcmM7XG5leHBvcnQgeyBQb3dlcjAsIFBvd2VyMSwgUG93ZXIyLCBQb3dlcjMsIFBvd2VyNCwgTGluZWFyLCBRdWFkLCBDdWJpYywgUXVhcnQsIFF1aW50LCBTdHJvbmcsIEVsYXN0aWMsIEJhY2ssIFN0ZXBwZWRFYXNlLCBCb3VuY2UsIFNpbmUsIEV4cG8sIENpcmMgfTtcbmV4cG9ydCB7IFR3ZWVuIGFzIFR3ZWVuTWF4LCBUd2VlbiBhcyBUd2VlbkxpdGUsIFRpbWVsaW5lIGFzIFRpbWVsaW5lTWF4LCBUaW1lbGluZSBhcyBUaW1lbGluZUxpdGUsIGdzYXAgYXMgZGVmYXVsdCwgd3JhcCwgd3JhcFlveW8sIGRpc3RyaWJ1dGUsIHJhbmRvbSwgc25hcCwgbm9ybWFsaXplLCBnZXRVbml0LCBjbGFtcCwgc3BsaXRDb2xvciwgdG9BcnJheSwgc2VsZWN0b3IsIG1hcFJhbmdlLCBwaXBlLCB1bml0aXplLCBpbnRlcnBvbGF0ZSwgc2h1ZmZsZSB9OyAvL2V4cG9ydCBzb21lIGludGVybmFsIG1ldGhvZHMvb3JvamVjdHMgZm9yIHVzZSBpbiBDU1NQbHVnaW4gc28gdGhhdCB3ZSBjYW4gZXh0ZXJuYWxpemUgdGhhdCBmaWxlIGFuZCBhbGxvdyBjdXN0b20gYnVpbGRzIHRoYXQgZXhjbHVkZSBpdC5cblxuZXhwb3J0IHsgX2dldFByb3BlcnR5LCBfbnVtRXhwLCBfbnVtV2l0aFVuaXRFeHAsIF9pc1N0cmluZywgX2lzVW5kZWZpbmVkLCBfcmVuZGVyQ29tcGxleFN0cmluZywgX3JlbEV4cCwgX3NldERlZmF1bHRzLCBfcmVtb3ZlTGlua2VkTGlzdEl0ZW0sIF9mb3JFYWNoTmFtZSwgX3NvcnRQcm9wVHdlZW5zQnlQcmlvcml0eSwgX2NvbG9yU3RyaW5nRmlsdGVyLCBfcmVwbGFjZVJhbmRvbSwgX2NoZWNrUGx1Z2luLCBfcGx1Z2lucywgX3RpY2tlciwgX2NvbmZpZywgX3JvdW5kTW9kaWZpZXIsIF9yb3VuZCwgX21pc3NpbmdQbHVnaW4sIF9nZXRTZXR0ZXIsIF9nZXRDYWNoZSwgX2NvbG9yRXhwLCBfcGFyc2VSZWxhdGl2ZSB9OyIsICIvKiFcbiAqIENTU1BsdWdpbiAzLjE1LjFcbiAqIGh0dHBzOi8vZ3NhcC5jb21cbiAqXG4gKiBDb3B5cmlnaHQgMjAwOC0yMDI2LCBHcmVlblNvY2suIEFsbCByaWdodHMgcmVzZXJ2ZWQuXG4gKiBTdWJqZWN0IHRvIHRoZSB0ZXJtcyBhdCBodHRwczovL2dzYXAuY29tL3N0YW5kYXJkLWxpY2Vuc2VcbiAqIEBhdXRob3I6IEphY2sgRG95bGUsIGphY2tAZ3JlZW5zb2NrLmNvbVxuKi9cblxuLyogZXNsaW50LWRpc2FibGUgKi9cbmltcG9ydCB7IGdzYXAsIF9nZXRQcm9wZXJ0eSwgX251bUV4cCwgX251bVdpdGhVbml0RXhwLCBnZXRVbml0LCBfaXNTdHJpbmcsIF9pc1VuZGVmaW5lZCwgX3JlbmRlckNvbXBsZXhTdHJpbmcsIF9yZWxFeHAsIF9mb3JFYWNoTmFtZSwgX3NvcnRQcm9wVHdlZW5zQnlQcmlvcml0eSwgX2NvbG9yU3RyaW5nRmlsdGVyLCBfY2hlY2tQbHVnaW4sIF9yZXBsYWNlUmFuZG9tLCBfcGx1Z2lucywgR1NDYWNoZSwgUHJvcFR3ZWVuLCBfY29uZmlnLCBfdGlja2VyLCBfcm91bmQsIF9taXNzaW5nUGx1Z2luLCBfZ2V0U2V0dGVyLCBfZ2V0Q2FjaGUsIF9jb2xvckV4cCwgX3BhcnNlUmVsYXRpdmUsIF9zZXREZWZhdWx0cywgX3JlbW92ZUxpbmtlZExpc3RJdGVtIC8vZm9yIHRoZSBjb21tZW50ZWQtb3V0IGNsYXNzTmFtZSBmZWF0dXJlLlxufSBmcm9tIFwiLi9nc2FwLWNvcmUuanNcIjtcblxudmFyIF93aW4sXG4gICAgX2RvYyxcbiAgICBfZG9jRWxlbWVudCxcbiAgICBfcGx1Z2luSW5pdHRlZCxcbiAgICBfdGVtcERpdixcbiAgICBfdGVtcERpdlN0eWxlcixcbiAgICBfcmVjZW50U2V0dGVyUGx1Z2luLFxuICAgIF9yZXZlcnRpbmcsXG4gICAgX3dpbmRvd0V4aXN0cyA9IGZ1bmN0aW9uIF93aW5kb3dFeGlzdHMoKSB7XG4gIHJldHVybiB0eXBlb2Ygd2luZG93ICE9PSBcInVuZGVmaW5lZFwiO1xufSxcbiAgICBfdHJhbnNmb3JtUHJvcHMgPSB7fSxcbiAgICBfUkFEMkRFRyA9IDE4MCAvIE1hdGguUEksXG4gICAgX0RFRzJSQUQgPSBNYXRoLlBJIC8gMTgwLFxuICAgIF9hdGFuMiA9IE1hdGguYXRhbjIsXG4gICAgX2JpZ051bSA9IDFlOCxcbiAgICBfY2Fwc0V4cCA9IC8oW0EtWl0pL2csXG4gICAgX2hvcml6b250YWxFeHAgPSAvKGxlZnR8cmlnaHR8d2lkdGh8bWFyZ2lufHBhZGRpbmd8eCkvaSxcbiAgICBfY29tcGxleEV4cCA9IC9bXFxzLFxcKF1cXFMvLFxuICAgIF9wcm9wZXJ0eUFsaWFzZXMgPSB7XG4gIGF1dG9BbHBoYTogXCJvcGFjaXR5LHZpc2liaWxpdHlcIixcbiAgc2NhbGU6IFwic2NhbGVYLHNjYWxlWVwiLFxuICBhbHBoYTogXCJvcGFjaXR5XCJcbn0sXG4gICAgX3JlbmRlckNTU1Byb3AgPSBmdW5jdGlvbiBfcmVuZGVyQ1NTUHJvcChyYXRpbywgZGF0YSkge1xuICByZXR1cm4gZGF0YS5zZXQoZGF0YS50LCBkYXRhLnAsIE1hdGgucm91bmQoKGRhdGEucyArIGRhdGEuYyAqIHJhdGlvKSAqIDEwMDAwKSAvIDEwMDAwICsgZGF0YS51LCBkYXRhKTtcbn0sXG4gICAgX3JlbmRlclByb3BXaXRoRW5kID0gZnVuY3Rpb24gX3JlbmRlclByb3BXaXRoRW5kKHJhdGlvLCBkYXRhKSB7XG4gIHJldHVybiBkYXRhLnNldChkYXRhLnQsIGRhdGEucCwgcmF0aW8gPT09IDEgPyBkYXRhLmUgOiBNYXRoLnJvdW5kKChkYXRhLnMgKyBkYXRhLmMgKiByYXRpbykgKiAxMDAwMCkgLyAxMDAwMCArIGRhdGEudSwgZGF0YSk7XG59LFxuICAgIF9yZW5kZXJDU1NQcm9wV2l0aEJlZ2lubmluZyA9IGZ1bmN0aW9uIF9yZW5kZXJDU1NQcm9wV2l0aEJlZ2lubmluZyhyYXRpbywgZGF0YSkge1xuICByZXR1cm4gZGF0YS5zZXQoZGF0YS50LCBkYXRhLnAsIHJhdGlvID8gTWF0aC5yb3VuZCgoZGF0YS5zICsgZGF0YS5jICogcmF0aW8pICogMTAwMDApIC8gMTAwMDAgKyBkYXRhLnUgOiBkYXRhLmIsIGRhdGEpO1xufSxcbiAgICAvL2lmIHVuaXRzIGNoYW5nZSwgd2UgbmVlZCBhIHdheSB0byByZW5kZXIgdGhlIG9yaWdpbmFsIHVuaXQvdmFsdWUgd2hlbiB0aGUgdHdlZW4gZ29lcyBhbGwgdGhlIHdheSBiYWNrIHRvIHRoZSBiZWdpbm5pbmcgKHJhdGlvOjApXG5fcmVuZGVyQ1NTUHJvcFdpdGhCZWdpbm5pbmdBbmRFbmQgPSBmdW5jdGlvbiBfcmVuZGVyQ1NTUHJvcFdpdGhCZWdpbm5pbmdBbmRFbmQocmF0aW8sIGRhdGEpIHtcbiAgcmV0dXJuIGRhdGEuc2V0KGRhdGEudCwgZGF0YS5wLCByYXRpbyA9PT0gMSA/IGRhdGEuZSA6IHJhdGlvID8gTWF0aC5yb3VuZCgoZGF0YS5zICsgZGF0YS5jICogcmF0aW8pICogMTAwMDApIC8gMTAwMDAgKyBkYXRhLnUgOiBkYXRhLmIsIGRhdGEpO1xufSxcbiAgICAvL2lmIHVuaXRzIGNoYW5nZSwgd2UgbmVlZCBhIHdheSB0byByZW5kZXIgdGhlIG9yaWdpbmFsIHVuaXQvdmFsdWUgd2hlbiB0aGUgdHdlZW4gZ29lcyBhbGwgdGhlIHdheSBiYWNrIHRvIHRoZSBiZWdpbm5pbmcgKHJhdGlvOjApXG5fcmVuZGVyUm91bmRlZENTU1Byb3AgPSBmdW5jdGlvbiBfcmVuZGVyUm91bmRlZENTU1Byb3AocmF0aW8sIGRhdGEpIHtcbiAgdmFyIHZhbHVlID0gZGF0YS5zICsgZGF0YS5jICogcmF0aW87XG4gIGRhdGEuc2V0KGRhdGEudCwgZGF0YS5wLCB+fih2YWx1ZSArICh2YWx1ZSA8IDAgPyAtLjUgOiAuNSkpICsgZGF0YS51LCBkYXRhKTtcbn0sXG4gICAgX3JlbmRlck5vblR3ZWVuaW5nVmFsdWUgPSBmdW5jdGlvbiBfcmVuZGVyTm9uVHdlZW5pbmdWYWx1ZShyYXRpbywgZGF0YSkge1xuICByZXR1cm4gZGF0YS5zZXQoZGF0YS50LCBkYXRhLnAsIHJhdGlvID8gZGF0YS5lIDogZGF0YS5iLCBkYXRhKTtcbn0sXG4gICAgX3JlbmRlck5vblR3ZWVuaW5nVmFsdWVPbmx5QXRFbmQgPSBmdW5jdGlvbiBfcmVuZGVyTm9uVHdlZW5pbmdWYWx1ZU9ubHlBdEVuZChyYXRpbywgZGF0YSkge1xuICByZXR1cm4gZGF0YS5zZXQoZGF0YS50LCBkYXRhLnAsIHJhdGlvICE9PSAxID8gZGF0YS5iIDogZGF0YS5lLCBkYXRhKTtcbn0sXG4gICAgX3NldHRlckNTU1N0eWxlID0gZnVuY3Rpb24gX3NldHRlckNTU1N0eWxlKHRhcmdldCwgcHJvcGVydHksIHZhbHVlKSB7XG4gIHJldHVybiB0YXJnZXQuc3R5bGVbcHJvcGVydHldID0gdmFsdWU7XG59LFxuICAgIF9zZXR0ZXJDU1NQcm9wID0gZnVuY3Rpb24gX3NldHRlckNTU1Byb3AodGFyZ2V0LCBwcm9wZXJ0eSwgdmFsdWUpIHtcbiAgcmV0dXJuIHRhcmdldC5zdHlsZS5zZXRQcm9wZXJ0eShwcm9wZXJ0eSwgdmFsdWUpO1xufSxcbiAgICBfc2V0dGVyVHJhbnNmb3JtID0gZnVuY3Rpb24gX3NldHRlclRyYW5zZm9ybSh0YXJnZXQsIHByb3BlcnR5LCB2YWx1ZSkge1xuICByZXR1cm4gdGFyZ2V0Ll9nc2FwW3Byb3BlcnR5XSA9IHZhbHVlO1xufSxcbiAgICBfc2V0dGVyU2NhbGUgPSBmdW5jdGlvbiBfc2V0dGVyU2NhbGUodGFyZ2V0LCBwcm9wZXJ0eSwgdmFsdWUpIHtcbiAgcmV0dXJuIHRhcmdldC5fZ3NhcC5zY2FsZVggPSB0YXJnZXQuX2dzYXAuc2NhbGVZID0gdmFsdWU7XG59LFxuICAgIF9zZXR0ZXJTY2FsZVdpdGhSZW5kZXIgPSBmdW5jdGlvbiBfc2V0dGVyU2NhbGVXaXRoUmVuZGVyKHRhcmdldCwgcHJvcGVydHksIHZhbHVlLCBkYXRhLCByYXRpbykge1xuICB2YXIgY2FjaGUgPSB0YXJnZXQuX2dzYXA7XG4gIGNhY2hlLnNjYWxlWCA9IGNhY2hlLnNjYWxlWSA9IHZhbHVlO1xuICBjYWNoZS5yZW5kZXJUcmFuc2Zvcm0ocmF0aW8sIGNhY2hlKTtcbn0sXG4gICAgX3NldHRlclRyYW5zZm9ybVdpdGhSZW5kZXIgPSBmdW5jdGlvbiBfc2V0dGVyVHJhbnNmb3JtV2l0aFJlbmRlcih0YXJnZXQsIHByb3BlcnR5LCB2YWx1ZSwgZGF0YSwgcmF0aW8pIHtcbiAgdmFyIGNhY2hlID0gdGFyZ2V0Ll9nc2FwO1xuICBjYWNoZVtwcm9wZXJ0eV0gPSB2YWx1ZTtcbiAgY2FjaGUucmVuZGVyVHJhbnNmb3JtKHJhdGlvLCBjYWNoZSk7XG59LFxuICAgIF90cmFuc2Zvcm1Qcm9wID0gXCJ0cmFuc2Zvcm1cIixcbiAgICBfdHJhbnNmb3JtT3JpZ2luUHJvcCA9IF90cmFuc2Zvcm1Qcm9wICsgXCJPcmlnaW5cIixcbiAgICBfc2F2ZVN0eWxlID0gZnVuY3Rpb24gX3NhdmVTdHlsZShwcm9wZXJ0eSwgaXNOb3RDU1MpIHtcbiAgdmFyIF90aGlzID0gdGhpcztcblxuICB2YXIgdGFyZ2V0ID0gdGhpcy50YXJnZXQsXG4gICAgICBzdHlsZSA9IHRhcmdldC5zdHlsZSxcbiAgICAgIGNhY2hlID0gdGFyZ2V0Ll9nc2FwO1xuXG4gIGlmIChwcm9wZXJ0eSBpbiBfdHJhbnNmb3JtUHJvcHMgJiYgc3R5bGUpIHtcbiAgICB0aGlzLnRmbSA9IHRoaXMudGZtIHx8IHt9O1xuXG4gICAgaWYgKHByb3BlcnR5ICE9PSBcInRyYW5zZm9ybVwiKSB7XG4gICAgICBwcm9wZXJ0eSA9IF9wcm9wZXJ0eUFsaWFzZXNbcHJvcGVydHldIHx8IHByb3BlcnR5O1xuICAgICAgfnByb3BlcnR5LmluZGV4T2YoXCIsXCIpID8gcHJvcGVydHkuc3BsaXQoXCIsXCIpLmZvckVhY2goZnVuY3Rpb24gKGEpIHtcbiAgICAgICAgcmV0dXJuIF90aGlzLnRmbVthXSA9IF9nZXQodGFyZ2V0LCBhKTtcbiAgICAgIH0pIDogdGhpcy50Zm1bcHJvcGVydHldID0gY2FjaGUueCA/IGNhY2hlW3Byb3BlcnR5XSA6IF9nZXQodGFyZ2V0LCBwcm9wZXJ0eSk7IC8vIG5vdGU6IHNjYWxlIHdvdWxkIG1hcCB0byBcInNjYWxlWCxzY2FsZVlcIiwgdGh1cyB3ZSBsb29wIGFuZCBhcHBseSB0aGVtIGJvdGguXG5cbiAgICAgIHByb3BlcnR5ID09PSBfdHJhbnNmb3JtT3JpZ2luUHJvcCAmJiAodGhpcy50Zm0uek9yaWdpbiA9IGNhY2hlLnpPcmlnaW4pO1xuICAgIH0gZWxzZSB7XG4gICAgICByZXR1cm4gX3Byb3BlcnR5QWxpYXNlcy50cmFuc2Zvcm0uc3BsaXQoXCIsXCIpLmZvckVhY2goZnVuY3Rpb24gKHApIHtcbiAgICAgICAgcmV0dXJuIF9zYXZlU3R5bGUuY2FsbChfdGhpcywgcCwgaXNOb3RDU1MpO1xuICAgICAgfSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucHJvcHMuaW5kZXhPZihfdHJhbnNmb3JtUHJvcCkgPj0gMCkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChjYWNoZS5zdmcpIHtcbiAgICAgIHRoaXMuc3ZnbyA9IHRhcmdldC5nZXRBdHRyaWJ1dGUoXCJkYXRhLXN2Zy1vcmlnaW5cIik7XG4gICAgICB0aGlzLnByb3BzLnB1c2goX3RyYW5zZm9ybU9yaWdpblByb3AsIGlzTm90Q1NTLCBcIlwiKTtcbiAgICB9XG5cbiAgICBwcm9wZXJ0eSA9IF90cmFuc2Zvcm1Qcm9wO1xuICB9XG5cbiAgKHN0eWxlIHx8IGlzTm90Q1NTKSAmJiB0aGlzLnByb3BzLnB1c2gocHJvcGVydHksIGlzTm90Q1NTLCBzdHlsZVtwcm9wZXJ0eV0pO1xufSxcbiAgICBfcmVtb3ZlSW5kZXBlbmRlbnRUcmFuc2Zvcm1zID0gZnVuY3Rpb24gX3JlbW92ZUluZGVwZW5kZW50VHJhbnNmb3JtcyhzdHlsZSkge1xuICBpZiAoc3R5bGUudHJhbnNsYXRlKSB7XG4gICAgc3R5bGUucmVtb3ZlUHJvcGVydHkoXCJ0cmFuc2xhdGVcIik7XG4gICAgc3R5bGUucmVtb3ZlUHJvcGVydHkoXCJzY2FsZVwiKTtcbiAgICBzdHlsZS5yZW1vdmVQcm9wZXJ0eShcInJvdGF0ZVwiKTtcbiAgfVxufSxcbiAgICBfcmV2ZXJ0U3R5bGUgPSBmdW5jdGlvbiBfcmV2ZXJ0U3R5bGUoKSB7XG4gIHZhciBwcm9wcyA9IHRoaXMucHJvcHMsXG4gICAgICB0YXJnZXQgPSB0aGlzLnRhcmdldCxcbiAgICAgIHN0eWxlID0gdGFyZ2V0LnN0eWxlLFxuICAgICAgY2FjaGUgPSB0YXJnZXQuX2dzYXAsXG4gICAgICBpLFxuICAgICAgcDtcblxuICBmb3IgKGkgPSAwOyBpIDwgcHJvcHMubGVuZ3RoOyBpICs9IDMpIHtcbiAgICAvLyBzdG9yZWQgbGlrZSB0aGlzOiBwcm9wZXJ0eSwgaXNOb3RDU1MsIHZhbHVlXG4gICAgaWYgKCFwcm9wc1tpICsgMV0pIHtcbiAgICAgIHByb3BzW2kgKyAyXSA/IHN0eWxlW3Byb3BzW2ldXSA9IHByb3BzW2kgKyAyXSA6IHN0eWxlLnJlbW92ZVByb3BlcnR5KHByb3BzW2ldLnN1YnN0cigwLCAyKSA9PT0gXCItLVwiID8gcHJvcHNbaV0gOiBwcm9wc1tpXS5yZXBsYWNlKF9jYXBzRXhwLCBcIi0kMVwiKS50b0xvd2VyQ2FzZSgpKTtcbiAgICB9IGVsc2UgaWYgKHByb3BzW2kgKyAxXSA9PT0gMikge1xuICAgICAgLy8gbm9uLUNTUyB2YWx1ZSAoZnVuY3Rpb24tYmFzZWQpXG4gICAgICB0YXJnZXRbcHJvcHNbaV1dKHByb3BzW2kgKyAyXSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIG5vbi1DU1MgdmFsdWUgKG5vdCBmdW5jdGlvbi1iYXNlZClcbiAgICAgIHRhcmdldFtwcm9wc1tpXV0gPSBwcm9wc1tpICsgMl07XG4gICAgfVxuICB9XG5cbiAgaWYgKHRoaXMudGZtKSB7XG4gICAgZm9yIChwIGluIHRoaXMudGZtKSB7XG4gICAgICBjYWNoZVtwXSA9IHRoaXMudGZtW3BdO1xuICAgIH1cblxuICAgIGlmIChjYWNoZS5zdmcpIHtcbiAgICAgIGNhY2hlLnJlbmRlclRyYW5zZm9ybSgpO1xuICAgICAgdGFyZ2V0LnNldEF0dHJpYnV0ZShcImRhdGEtc3ZnLW9yaWdpblwiLCB0aGlzLnN2Z28gfHwgXCJcIik7XG4gICAgfVxuXG4gICAgaSA9IF9yZXZlcnRpbmcoKTtcblxuICAgIGlmICgoIWkgfHwgIWkuaXNTdGFydCkgJiYgIXN0eWxlW190cmFuc2Zvcm1Qcm9wXSkge1xuICAgICAgX3JlbW92ZUluZGVwZW5kZW50VHJhbnNmb3JtcyhzdHlsZSk7XG5cbiAgICAgIGlmIChjYWNoZS56T3JpZ2luICYmIHN0eWxlW190cmFuc2Zvcm1PcmlnaW5Qcm9wXSkge1xuICAgICAgICBzdHlsZVtfdHJhbnNmb3JtT3JpZ2luUHJvcF0gKz0gXCIgXCIgKyBjYWNoZS56T3JpZ2luICsgXCJweFwiOyAvLyBzaW5jZSB3ZSdyZSB1bmNhY2hpbmcsIHdlIG11c3QgcHV0IHRoZSB6T3JpZ2luIGJhY2sgaW50byB0aGUgdHJhbnNmb3JtT3JpZ2luIHNvIHRoYXQgd2UgY2FuIHB1bGwgaXQgb3V0IGFjY3VyYXRlbHkgd2hlbiB3ZSBwYXJzZSBhZ2Fpbi4gT3RoZXJ3aXNlLCB3ZSdkIGxvc2UgdGhlIHogcG9ydGlvbiBvZiB0aGUgb3JpZ2luIHNpbmNlIHdlIGV4dHJhY3QgaXQgdG8gcHJvdGVjdCBmcm9tIFNhZmFyaSBidWdzLlxuXG4gICAgICAgIGNhY2hlLnpPcmlnaW4gPSAwO1xuICAgICAgICBjYWNoZS5yZW5kZXJUcmFuc2Zvcm0oKTtcbiAgICAgIH1cblxuICAgICAgY2FjaGUudW5jYWNoZSA9IDE7IC8vIGlmIGl0J3MgYSBzdGFydEF0IHRoYXQncyBiZWluZyByZXZlcnRlZCBpbiB0aGUgX2luaXRUd2VlbigpIG9mIHRoZSBjb3JlLCB3ZSBkb24ndCBuZWVkIHRvIHVuY2FjaGUgdHJhbnNmb3Jtcy4gVGhpcyBpcyBwdXJlbHkgYSBwZXJmb3JtYW5jZSBvcHRpbWl6YXRpb24uXG4gICAgfVxuICB9XG59LFxuICAgIF9nZXRTdHlsZVNhdmVyID0gZnVuY3Rpb24gX2dldFN0eWxlU2F2ZXIodGFyZ2V0LCBwcm9wZXJ0aWVzKSB7XG4gIHZhciBzYXZlciA9IHtcbiAgICB0YXJnZXQ6IHRhcmdldCxcbiAgICBwcm9wczogW10sXG4gICAgcmV2ZXJ0OiBfcmV2ZXJ0U3R5bGUsXG4gICAgc2F2ZTogX3NhdmVTdHlsZVxuICB9O1xuICB0YXJnZXQuX2dzYXAgfHwgZ3NhcC5jb3JlLmdldENhY2hlKHRhcmdldCk7IC8vIGp1c3QgbWFrZSBzdXJlIHRoZXJlJ3MgYSBfZ3NhcCBjYWNoZSBkZWZpbmVkIGJlY2F1c2Ugd2UgcmVhZCBmcm9tIGl0IGluIF9zYXZlU3R5bGUoKSBhbmQgaXQncyBtb3JlIGVmZmljaWVudCB0byBqdXN0IGNoZWNrIGl0IGhlcmUgb25jZS5cblxuICBwcm9wZXJ0aWVzICYmIHRhcmdldC5zdHlsZSAmJiB0YXJnZXQubm9kZVR5cGUgJiYgcHJvcGVydGllcy5zcGxpdChcIixcIikuZm9yRWFjaChmdW5jdGlvbiAocCkge1xuICAgIHJldHVybiBzYXZlci5zYXZlKHApO1xuICB9KTsgLy8gbWFrZSBzdXJlIGl0J3MgYSBET00gbm9kZSB0b28uXG5cbiAgcmV0dXJuIHNhdmVyO1xufSxcbiAgICBfc3VwcG9ydHMzRCxcbiAgICBfY3JlYXRlRWxlbWVudCA9IGZ1bmN0aW9uIF9jcmVhdGVFbGVtZW50KHR5cGUsIG5zKSB7XG4gIHZhciBlID0gX2RvYy5jcmVhdGVFbGVtZW50TlMgPyBfZG9jLmNyZWF0ZUVsZW1lbnROUygobnMgfHwgXCJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hodG1sXCIpLnJlcGxhY2UoL15odHRwcy8sIFwiaHR0cFwiKSwgdHlwZSkgOiBfZG9jLmNyZWF0ZUVsZW1lbnQodHlwZSk7IC8vc29tZSBzZXJ2ZXJzIHN3YXAgaW4gaHR0cHMgZm9yIGh0dHAgaW4gdGhlIG5hbWVzcGFjZSB3aGljaCBjYW4gYnJlYWsgdGhpbmdzLCBtYWtpbmcgXCJzdHlsZVwiIGluYWNjZXNzaWJsZS5cblxuICByZXR1cm4gZSAmJiBlLnN0eWxlID8gZSA6IF9kb2MuY3JlYXRlRWxlbWVudCh0eXBlKTsgLy9zb21lIGVudmlyb25tZW50cyB3b24ndCBhbGxvdyBhY2Nlc3MgdG8gdGhlIGVsZW1lbnQncyBzdHlsZSB3aGVuIGNyZWF0ZWQgd2l0aCBhIG5hbWVzcGFjZSBpbiB3aGljaCBjYXNlIHdlIGRlZmF1bHQgdG8gdGhlIHN0YW5kYXJkIGNyZWF0ZUVsZW1lbnQoKSB0byB3b3JrIGFyb3VuZCB0aGUgaXNzdWUuIEFsc28gbm90ZSB0aGF0IHdoZW4gR1NBUCBpcyBlbWJlZGRlZCBkaXJlY3RseSBpbnNpZGUgYW4gU1ZHIGZpbGUsIGNyZWF0ZUVsZW1lbnQoKSB3b24ndCBhbGxvdyBhY2Nlc3MgdG8gdGhlIHN0eWxlIG9iamVjdCBpbiBGaXJlZm94IChzZWUgaHR0cHM6Ly9nc2FwLmNvbS9mb3J1bXMvdG9waWMvMjAyMTUtcHJvYmxlbS11c2luZy10d2Vlbm1heC1pbi1zdGFuZGFsb25lLXNlbGYtY29udGFpbmluZy1zdmctZmlsZS1lcnItY2Fubm90LXNldC1wcm9wZXJ0eS1jc3N0ZXh0LW9mLXVuZGVmaW5lZC8pLlxufSxcbiAgICBfZ2V0Q29tcHV0ZWRQcm9wZXJ0eSA9IGZ1bmN0aW9uIF9nZXRDb21wdXRlZFByb3BlcnR5KHRhcmdldCwgcHJvcGVydHksIHNraXBQcmVmaXhGYWxsYmFjaykge1xuICB2YXIgY3MgPSBnZXRDb21wdXRlZFN0eWxlKHRhcmdldCk7XG4gIHJldHVybiBjc1twcm9wZXJ0eV0gfHwgY3MuZ2V0UHJvcGVydHlWYWx1ZShwcm9wZXJ0eS5yZXBsYWNlKF9jYXBzRXhwLCBcIi0kMVwiKS50b0xvd2VyQ2FzZSgpKSB8fCBjcy5nZXRQcm9wZXJ0eVZhbHVlKHByb3BlcnR5KSB8fCAhc2tpcFByZWZpeEZhbGxiYWNrICYmIF9nZXRDb21wdXRlZFByb3BlcnR5KHRhcmdldCwgX2NoZWNrUHJvcFByZWZpeChwcm9wZXJ0eSkgfHwgcHJvcGVydHksIDEpIHx8IFwiXCI7IC8vY3NzIHZhcmlhYmxlcyBtYXkgbm90IG5lZWQgY2FwcyBzd2FwcGVkIG91dCBmb3IgZGFzaGVzIGFuZCBsb3dlcmNhc2UuXG59LFxuICAgIF9wcmVmaXhlcyA9IFwiTyxNb3osbXMsTXMsV2Via2l0XCIuc3BsaXQoXCIsXCIpLFxuICAgIF9jaGVja1Byb3BQcmVmaXggPSBmdW5jdGlvbiBfY2hlY2tQcm9wUHJlZml4KHByb3BlcnR5LCBlbGVtZW50LCBwcmVmZXJQcmVmaXgpIHtcbiAgdmFyIGUgPSBlbGVtZW50IHx8IF90ZW1wRGl2LFxuICAgICAgcyA9IGUuc3R5bGUsXG4gICAgICBpID0gNTtcblxuICBpZiAocHJvcGVydHkgaW4gcyAmJiAhcHJlZmVyUHJlZml4KSB7XG4gICAgcmV0dXJuIHByb3BlcnR5O1xuICB9XG5cbiAgcHJvcGVydHkgPSBwcm9wZXJ0eS5jaGFyQXQoMCkudG9VcHBlckNhc2UoKSArIHByb3BlcnR5LnN1YnN0cigxKTtcblxuICB3aGlsZSAoaS0tICYmICEoX3ByZWZpeGVzW2ldICsgcHJvcGVydHkgaW4gcykpIHt9XG5cbiAgcmV0dXJuIGkgPCAwID8gbnVsbCA6IChpID09PSAzID8gXCJtc1wiIDogaSA+PSAwID8gX3ByZWZpeGVzW2ldIDogXCJcIikgKyBwcm9wZXJ0eTtcbn0sXG4gICAgX2luaXRDb3JlID0gZnVuY3Rpb24gX2luaXRDb3JlKCkge1xuICBpZiAoX3dpbmRvd0V4aXN0cygpICYmIHdpbmRvdy5kb2N1bWVudCkge1xuICAgIF93aW4gPSB3aW5kb3c7XG4gICAgX2RvYyA9IF93aW4uZG9jdW1lbnQ7XG4gICAgX2RvY0VsZW1lbnQgPSBfZG9jLmRvY3VtZW50RWxlbWVudDtcbiAgICBfdGVtcERpdiA9IF9jcmVhdGVFbGVtZW50KFwiZGl2XCIpIHx8IHtcbiAgICAgIHN0eWxlOiB7fVxuICAgIH07XG4gICAgX3RlbXBEaXZTdHlsZXIgPSBfY3JlYXRlRWxlbWVudChcImRpdlwiKTtcbiAgICBfdHJhbnNmb3JtUHJvcCA9IF9jaGVja1Byb3BQcmVmaXgoX3RyYW5zZm9ybVByb3ApO1xuICAgIF90cmFuc2Zvcm1PcmlnaW5Qcm9wID0gX3RyYW5zZm9ybVByb3AgKyBcIk9yaWdpblwiO1xuICAgIF90ZW1wRGl2LnN0eWxlLmNzc1RleHQgPSBcImJvcmRlci13aWR0aDowO2xpbmUtaGVpZ2h0OjA7cG9zaXRpb246YWJzb2x1dGU7cGFkZGluZzowXCI7IC8vbWFrZSBzdXJlIHRvIG92ZXJyaWRlIGNlcnRhaW4gcHJvcGVydGllcyB0aGF0IG1heSBjb250YW1pbmF0ZSBtZWFzdXJlbWVudHMsIGluIGNhc2UgdGhlIHVzZXIgaGFzIG92ZXJyZWFjaGluZyBzdHlsZSBzaGVldHMuXG5cbiAgICBfc3VwcG9ydHMzRCA9ICEhX2NoZWNrUHJvcFByZWZpeChcInBlcnNwZWN0aXZlXCIpO1xuICAgIF9yZXZlcnRpbmcgPSBnc2FwLmNvcmUucmV2ZXJ0aW5nO1xuICAgIF9wbHVnaW5Jbml0dGVkID0gMTtcbiAgfVxufSxcbiAgICBfZ2V0UmVwYXJlbnRlZENsb25lQkJveCA9IGZ1bmN0aW9uIF9nZXRSZXBhcmVudGVkQ2xvbmVCQm94KHRhcmdldCkge1xuICAvL3dvcmtzIGFyb3VuZCBpc3N1ZXMgaW4gc29tZSBicm93c2VycyAobGlrZSBGaXJlZm94KSB0aGF0IGRvbid0IGNvcnJlY3RseSByZXBvcnQgZ2V0QkJveCgpIG9uIFNWRyBlbGVtZW50cyBpbnNpZGUgYSA8ZGVmcz4gZWxlbWVudCBhbmQvb3IgPG1hc2s+LiBXZSB0cnkgY3JlYXRpbmcgYW4gU1ZHLCBhZGRpbmcgaXQgdG8gdGhlIGRvY3VtZW50RWxlbWVudCBhbmQgdG9zcyB0aGUgZWxlbWVudCBpbiB0aGVyZSBzbyB0aGF0IGl0J3MgZGVmaW5pdGVseSBwYXJ0IG9mIHRoZSByZW5kZXJpbmcgdHJlZSwgdGhlbiBncmFiIHRoZSBiYm94IGFuZCBpZiBpdCB3b3Jrcywgd2UgYWN0dWFsbHkgc3dhcCBvdXQgdGhlIG9yaWdpbmFsIGdldEJCb3goKSBtZXRob2QgZm9yIG91ciBvd24gdGhhdCBkb2VzIHRoZXNlIGV4dHJhIHN0ZXBzIHdoZW5ldmVyIGdldEJCb3ggaXMgbmVlZGVkLiBUaGlzIGhlbHBzIGVuc3VyZSB0aGF0IHBlcmZvcm1hbmNlIGlzIG9wdGltYWwgKG9ubHkgZG8gYWxsIHRoZXNlIGV4dHJhIHN0ZXBzIHdoZW4gYWJzb2x1dGVseSBuZWNlc3NhcnkuLi5tb3N0IGVsZW1lbnRzIGRvbid0IG5lZWQgaXQpLlxuICB2YXIgb3duZXIgPSB0YXJnZXQub3duZXJTVkdFbGVtZW50LFxuICAgICAgc3ZnID0gX2NyZWF0ZUVsZW1lbnQoXCJzdmdcIiwgb3duZXIgJiYgb3duZXIuZ2V0QXR0cmlidXRlKFwieG1sbnNcIikgfHwgXCJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2Z1wiKSxcbiAgICAgIGNsb25lID0gdGFyZ2V0LmNsb25lTm9kZSh0cnVlKSxcbiAgICAgIGJib3g7XG5cbiAgY2xvbmUuc3R5bGUuZGlzcGxheSA9IFwiYmxvY2tcIjtcbiAgc3ZnLmFwcGVuZENoaWxkKGNsb25lKTtcblxuICBfZG9jRWxlbWVudC5hcHBlbmRDaGlsZChzdmcpO1xuXG4gIHRyeSB7XG4gICAgYmJveCA9IGNsb25lLmdldEJCb3goKTtcbiAgfSBjYXRjaCAoZSkge31cblxuICBzdmcucmVtb3ZlQ2hpbGQoY2xvbmUpO1xuXG4gIF9kb2NFbGVtZW50LnJlbW92ZUNoaWxkKHN2Zyk7XG5cbiAgcmV0dXJuIGJib3g7XG59LFxuICAgIF9nZXRBdHRyaWJ1dGVGYWxsYmFja3MgPSBmdW5jdGlvbiBfZ2V0QXR0cmlidXRlRmFsbGJhY2tzKHRhcmdldCwgYXR0cmlidXRlc0FycmF5KSB7XG4gIHZhciBpID0gYXR0cmlidXRlc0FycmF5Lmxlbmd0aDtcblxuICB3aGlsZSAoaS0tKSB7XG4gICAgaWYgKHRhcmdldC5oYXNBdHRyaWJ1dGUoYXR0cmlidXRlc0FycmF5W2ldKSkge1xuICAgICAgcmV0dXJuIHRhcmdldC5nZXRBdHRyaWJ1dGUoYXR0cmlidXRlc0FycmF5W2ldKTtcbiAgICB9XG4gIH1cbn0sXG4gICAgX2dldEJCb3ggPSBmdW5jdGlvbiBfZ2V0QkJveCh0YXJnZXQpIHtcbiAgdmFyIGJvdW5kcywgY2xvbmVkO1xuXG4gIHRyeSB7XG4gICAgYm91bmRzID0gdGFyZ2V0LmdldEJCb3goKTsgLy9GaXJlZm94IHRocm93cyBlcnJvcnMgaWYgeW91IHRyeSBjYWxsaW5nIGdldEJCb3goKSBvbiBhbiBTVkcgZWxlbWVudCB0aGF0J3Mgbm90IHJlbmRlcmVkIChsaWtlIGluIGEgPHN5bWJvbD4gb3IgPGRlZnM+KS4gaHR0cHM6Ly9idWd6aWxsYS5tb3ppbGxhLm9yZy9zaG93X2J1Zy5jZ2k/aWQ9NjEyMTE4XG4gIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgYm91bmRzID0gX2dldFJlcGFyZW50ZWRDbG9uZUJCb3godGFyZ2V0KTtcbiAgICBjbG9uZWQgPSAxO1xuICB9XG5cbiAgYm91bmRzICYmIChib3VuZHMud2lkdGggfHwgYm91bmRzLmhlaWdodCkgfHwgY2xvbmVkIHx8IChib3VuZHMgPSBfZ2V0UmVwYXJlbnRlZENsb25lQkJveCh0YXJnZXQpKTsgLy9zb21lIGJyb3dzZXJzIChsaWtlIEZpcmVmb3gpIG1pc3JlcG9ydCB0aGUgYm91bmRzIGlmIHRoZSBlbGVtZW50IGhhcyB6ZXJvIHdpZHRoIGFuZCBoZWlnaHQgKGl0IGp1c3QgYXNzdW1lcyBpdCdzIGF0IHg6MCwgeTowKSwgdGh1cyB3ZSBuZWVkIHRvIG1hbnVhbGx5IGdyYWIgdGhlIHBvc2l0aW9uIGluIHRoYXQgY2FzZS5cblxuICByZXR1cm4gYm91bmRzICYmICFib3VuZHMud2lkdGggJiYgIWJvdW5kcy54ICYmICFib3VuZHMueSA/IHtcbiAgICB4OiArX2dldEF0dHJpYnV0ZUZhbGxiYWNrcyh0YXJnZXQsIFtcInhcIiwgXCJjeFwiLCBcIngxXCJdKSB8fCAwLFxuICAgIHk6ICtfZ2V0QXR0cmlidXRlRmFsbGJhY2tzKHRhcmdldCwgW1wieVwiLCBcImN5XCIsIFwieTFcIl0pIHx8IDAsXG4gICAgd2lkdGg6IDAsXG4gICAgaGVpZ2h0OiAwXG4gIH0gOiBib3VuZHM7XG59LFxuICAgIF9pc1NWRyA9IGZ1bmN0aW9uIF9pc1NWRyhlKSB7XG4gIHJldHVybiAhIShlLmdldENUTSAmJiAoIWUucGFyZW50Tm9kZSB8fCBlLm93bmVyU1ZHRWxlbWVudCkgJiYgX2dldEJCb3goZSkpO1xufSxcbiAgICAvL3JlcG9ydHMgaWYgdGhlIGVsZW1lbnQgaXMgYW4gU1ZHIG9uIHdoaWNoIGdldEJCb3goKSBhY3R1YWxseSB3b3Jrc1xuX3JlbW92ZVByb3BlcnR5ID0gZnVuY3Rpb24gX3JlbW92ZVByb3BlcnR5KHRhcmdldCwgcHJvcGVydHkpIHtcbiAgaWYgKHByb3BlcnR5KSB7XG4gICAgdmFyIHN0eWxlID0gdGFyZ2V0LnN0eWxlLFxuICAgICAgICBmaXJzdDJDaGFycztcblxuICAgIGlmIChwcm9wZXJ0eSBpbiBfdHJhbnNmb3JtUHJvcHMgJiYgcHJvcGVydHkgIT09IF90cmFuc2Zvcm1PcmlnaW5Qcm9wKSB7XG4gICAgICBwcm9wZXJ0eSA9IF90cmFuc2Zvcm1Qcm9wO1xuICAgIH1cblxuICAgIGlmIChzdHlsZS5yZW1vdmVQcm9wZXJ0eSkge1xuICAgICAgZmlyc3QyQ2hhcnMgPSBwcm9wZXJ0eS5zdWJzdHIoMCwgMik7XG5cbiAgICAgIGlmIChmaXJzdDJDaGFycyA9PT0gXCJtc1wiIHx8IHByb3BlcnR5LnN1YnN0cigwLCA2KSA9PT0gXCJ3ZWJraXRcIikge1xuICAgICAgICAvL01pY3Jvc29mdCBhbmQgc29tZSBXZWJraXQgYnJvd3NlcnMgZG9uJ3QgY29uZm9ybSB0byB0aGUgc3RhbmRhcmQgb2YgY2FwaXRhbGl6aW5nIHRoZSBmaXJzdCBwcmVmaXggY2hhcmFjdGVyLCBzbyB3ZSBhZGp1c3Qgc28gdGhhdCB3aGVuIHdlIHByZWZpeCB0aGUgY2FwcyB3aXRoIGEgZGFzaCwgaXQncyBjb3JyZWN0IChvdGhlcndpc2UgaXQnZCBiZSBcIm1zLXRyYW5zZm9ybVwiIGluc3RlYWQgb2YgXCItbXMtdHJhbnNmb3JtXCIgZm9yIElFOSwgZm9yIGV4YW1wbGUpXG4gICAgICAgIHByb3BlcnR5ID0gXCItXCIgKyBwcm9wZXJ0eTtcbiAgICAgIH1cblxuICAgICAgc3R5bGUucmVtb3ZlUHJvcGVydHkoZmlyc3QyQ2hhcnMgPT09IFwiLS1cIiA/IHByb3BlcnR5IDogcHJvcGVydHkucmVwbGFjZShfY2Fwc0V4cCwgXCItJDFcIikudG9Mb3dlckNhc2UoKSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vbm90ZTogb2xkIHZlcnNpb25zIG9mIElFIHVzZSBcInJlbW92ZUF0dHJpYnV0ZSgpXCIgaW5zdGVhZCBvZiBcInJlbW92ZVByb3BlcnR5KClcIlxuICAgICAgc3R5bGUucmVtb3ZlQXR0cmlidXRlKHByb3BlcnR5KTtcbiAgICB9XG4gIH1cbn0sXG4gICAgX2FkZE5vblR3ZWVuaW5nUFQgPSBmdW5jdGlvbiBfYWRkTm9uVHdlZW5pbmdQVChwbHVnaW4sIHRhcmdldCwgcHJvcGVydHksIGJlZ2lubmluZywgZW5kLCBvbmx5U2V0QXRFbmQpIHtcbiAgdmFyIHB0ID0gbmV3IFByb3BUd2VlbihwbHVnaW4uX3B0LCB0YXJnZXQsIHByb3BlcnR5LCAwLCAxLCBvbmx5U2V0QXRFbmQgPyBfcmVuZGVyTm9uVHdlZW5pbmdWYWx1ZU9ubHlBdEVuZCA6IF9yZW5kZXJOb25Ud2VlbmluZ1ZhbHVlKTtcbiAgcGx1Z2luLl9wdCA9IHB0O1xuICBwdC5iID0gYmVnaW5uaW5nO1xuICBwdC5lID0gZW5kO1xuXG4gIHBsdWdpbi5fcHJvcHMucHVzaChwcm9wZXJ0eSk7XG5cbiAgcmV0dXJuIHB0O1xufSxcbiAgICBfbm9uQ29udmVydGlibGVVbml0cyA9IHtcbiAgZGVnOiAxLFxuICByYWQ6IDEsXG4gIHR1cm46IDFcbn0sXG4gICAgX25vblN0YW5kYXJkTGF5b3V0cyA9IHtcbiAgZ3JpZDogMSxcbiAgZmxleDogMVxufSxcbiAgICAvL3Rha2VzIGEgc2luZ2xlIHZhbHVlIGxpa2UgMjBweCBhbmQgY29udmVydHMgaXQgdG8gdGhlIHVuaXQgc3BlY2lmaWVkLCBsaWtlIFwiJVwiLCByZXR1cm5pbmcgb25seSB0aGUgbnVtZXJpYyBhbW91bnQuXG5fY29udmVydFRvVW5pdCA9IGZ1bmN0aW9uIF9jb252ZXJ0VG9Vbml0KHRhcmdldCwgcHJvcGVydHksIHZhbHVlLCB1bml0KSB7XG4gIHZhciBjdXJWYWx1ZSA9IHBhcnNlRmxvYXQodmFsdWUpIHx8IDAsXG4gICAgICBjdXJVbml0ID0gKHZhbHVlICsgXCJcIikudHJpbSgpLnN1YnN0cigoY3VyVmFsdWUgKyBcIlwiKS5sZW5ndGgpIHx8IFwicHhcIixcbiAgICAgIC8vIHNvbWUgYnJvd3NlcnMgbGVhdmUgZXh0cmEgd2hpdGVzcGFjZSBhdCB0aGUgYmVnaW5uaW5nIG9mIENTUyB2YXJpYWJsZXMsIGhlbmNlIHRoZSBuZWVkIHRvIHRyaW0oKVxuICBzdHlsZSA9IF90ZW1wRGl2LnN0eWxlLFxuICAgICAgaG9yaXpvbnRhbCA9IF9ob3Jpem9udGFsRXhwLnRlc3QocHJvcGVydHkpLFxuICAgICAgaXNSb290U1ZHID0gdGFyZ2V0LnRhZ05hbWUudG9Mb3dlckNhc2UoKSA9PT0gXCJzdmdcIixcbiAgICAgIG1lYXN1cmVQcm9wZXJ0eSA9IChpc1Jvb3RTVkcgPyBcImNsaWVudFwiIDogXCJvZmZzZXRcIikgKyAoaG9yaXpvbnRhbCA/IFwiV2lkdGhcIiA6IFwiSGVpZ2h0XCIpLFxuICAgICAgYW1vdW50ID0gMTAwLFxuICAgICAgdG9QaXhlbHMgPSB1bml0ID09PSBcInB4XCIsXG4gICAgICB0b1BlcmNlbnQgPSB1bml0ID09PSBcIiVcIixcbiAgICAgIHB4LFxuICAgICAgcGFyZW50LFxuICAgICAgY2FjaGUsXG4gICAgICBpc1NWRztcblxuICBpZiAodW5pdCA9PT0gY3VyVW5pdCB8fCAhY3VyVmFsdWUgfHwgX25vbkNvbnZlcnRpYmxlVW5pdHNbdW5pdF0gfHwgX25vbkNvbnZlcnRpYmxlVW5pdHNbY3VyVW5pdF0pIHtcbiAgICByZXR1cm4gY3VyVmFsdWU7XG4gIH1cblxuICBjdXJVbml0ICE9PSBcInB4XCIgJiYgIXRvUGl4ZWxzICYmIChjdXJWYWx1ZSA9IF9jb252ZXJ0VG9Vbml0KHRhcmdldCwgcHJvcGVydHksIHZhbHVlLCBcInB4XCIpKTtcbiAgaXNTVkcgPSB0YXJnZXQuZ2V0Q1RNICYmIF9pc1NWRyh0YXJnZXQpO1xuXG4gIGlmICgodG9QZXJjZW50IHx8IGN1clVuaXQgPT09IFwiJVwiKSAmJiAoX3RyYW5zZm9ybVByb3BzW3Byb3BlcnR5XSB8fCB+cHJvcGVydHkuaW5kZXhPZihcImFkaXVzXCIpKSkge1xuICAgIHB4ID0gaXNTVkcgPyB0YXJnZXQuZ2V0QkJveCgpW2hvcml6b250YWwgPyBcIndpZHRoXCIgOiBcImhlaWdodFwiXSA6IHRhcmdldFttZWFzdXJlUHJvcGVydHldO1xuICAgIHJldHVybiBfcm91bmQodG9QZXJjZW50ID8gY3VyVmFsdWUgLyBweCAqIGFtb3VudCA6IGN1clZhbHVlIC8gMTAwICogcHgpO1xuICB9XG5cbiAgc3R5bGVbaG9yaXpvbnRhbCA/IFwid2lkdGhcIiA6IFwiaGVpZ2h0XCJdID0gYW1vdW50ICsgKHRvUGl4ZWxzID8gY3VyVW5pdCA6IHVuaXQpO1xuICBwYXJlbnQgPSB1bml0ICE9PSBcInJlbVwiICYmIH5wcm9wZXJ0eS5pbmRleE9mKFwiYWRpdXNcIikgfHwgdW5pdCA9PT0gXCJlbVwiICYmIHRhcmdldC5hcHBlbmRDaGlsZCAmJiAhaXNSb290U1ZHID8gdGFyZ2V0IDogdGFyZ2V0LnBhcmVudE5vZGU7XG5cbiAgaWYgKGlzU1ZHKSB7XG4gICAgcGFyZW50ID0gKHRhcmdldC5vd25lclNWR0VsZW1lbnQgfHwge30pLnBhcmVudE5vZGU7XG4gIH1cblxuICBpZiAoIXBhcmVudCB8fCBwYXJlbnQgPT09IF9kb2MgfHwgIXBhcmVudC5hcHBlbmRDaGlsZCkge1xuICAgIHBhcmVudCA9IF9kb2MuYm9keTtcbiAgfVxuXG4gIGNhY2hlID0gcGFyZW50Ll9nc2FwO1xuXG4gIGlmIChjYWNoZSAmJiB0b1BlcmNlbnQgJiYgY2FjaGUud2lkdGggJiYgaG9yaXpvbnRhbCAmJiBjYWNoZS50aW1lID09PSBfdGlja2VyLnRpbWUgJiYgIWNhY2hlLnVuY2FjaGUpIHtcbiAgICByZXR1cm4gX3JvdW5kKGN1clZhbHVlIC8gY2FjaGUud2lkdGggKiBhbW91bnQpO1xuICB9IGVsc2Uge1xuICAgIGlmICh0b1BlcmNlbnQgJiYgKHByb3BlcnR5ID09PSBcImhlaWdodFwiIHx8IHByb3BlcnR5ID09PSBcIndpZHRoXCIpKSB7XG4gICAgICAvLyBpZiB3ZSdyZSBkZWFsaW5nIHdpdGggd2lkdGgvaGVpZ2h0IHRoYXQncyBpbnNpZGUgYSBjb250YWluZXIgd2l0aCBwYWRkaW5nIGFuZC9vciBpdCdzIGEgZmxleGJveC9ncmlkIGNvbnRhaW5lciwgd2UgbXVzdCBhcHBseSBpdCB0byB0aGUgdGFyZ2V0IGl0c2VsZiByYXRoZXIgdGhhbiB0aGUgX3RlbXBEaXYgaW4gb3JkZXIgdG8gZW5zdXJlIGNvbXBsZXRlIGFjY3VyYWN5LCBmYWN0b3JpbmcgaW4gdGhlIHBhcmVudCdzIHBhZGRpbmcuXG4gICAgICB2YXIgdiA9IHRhcmdldC5zdHlsZVtwcm9wZXJ0eV07XG4gICAgICB0YXJnZXQuc3R5bGVbcHJvcGVydHldID0gYW1vdW50ICsgdW5pdDtcbiAgICAgIHB4ID0gdGFyZ2V0W21lYXN1cmVQcm9wZXJ0eV07XG4gICAgICB2ID8gdGFyZ2V0LnN0eWxlW3Byb3BlcnR5XSA9IHYgOiBfcmVtb3ZlUHJvcGVydHkodGFyZ2V0LCBwcm9wZXJ0eSk7XG4gICAgfSBlbHNlIHtcbiAgICAgICh0b1BlcmNlbnQgfHwgY3VyVW5pdCA9PT0gXCIlXCIpICYmICFfbm9uU3RhbmRhcmRMYXlvdXRzW19nZXRDb21wdXRlZFByb3BlcnR5KHBhcmVudCwgXCJkaXNwbGF5XCIpXSAmJiAoc3R5bGUucG9zaXRpb24gPSBfZ2V0Q29tcHV0ZWRQcm9wZXJ0eSh0YXJnZXQsIFwicG9zaXRpb25cIikpO1xuICAgICAgcGFyZW50ID09PSB0YXJnZXQgJiYgKHN0eWxlLnBvc2l0aW9uID0gXCJzdGF0aWNcIik7IC8vIGxpa2UgZm9yIGJvcmRlclJhZGl1cywgaWYgaXQncyBhICUgd2UgbXVzdCBoYXZlIGl0IHJlbGF0aXZlIHRvIHRoZSB0YXJnZXQgaXRzZWxmIGJ1dCB0aGF0IG1heSBub3QgaGF2ZSBwb3NpdGlvbjogcmVsYXRpdmUgb3IgcG9zaXRpb246IGFic29sdXRlIGluIHdoaWNoIGNhc2UgaXQnZCBnbyB1cCB0aGUgY2hhaW4gdW50aWwgaXQgZmluZHMgaXRzIG9mZnNldFBhcmVudCAoYmFkKS4gcG9zaXRpb246IHN0YXRpYyBwcm90ZWN0cyBhZ2FpbnN0IHRoYXQuXG5cbiAgICAgIHBhcmVudC5hcHBlbmRDaGlsZChfdGVtcERpdik7XG4gICAgICBweCA9IF90ZW1wRGl2W21lYXN1cmVQcm9wZXJ0eV07XG4gICAgICBwYXJlbnQucmVtb3ZlQ2hpbGQoX3RlbXBEaXYpO1xuICAgICAgc3R5bGUucG9zaXRpb24gPSBcImFic29sdXRlXCI7XG4gICAgfVxuXG4gICAgaWYgKGhvcml6b250YWwgJiYgdG9QZXJjZW50KSB7XG4gICAgICBjYWNoZSA9IF9nZXRDYWNoZShwYXJlbnQpO1xuICAgICAgY2FjaGUudGltZSA9IF90aWNrZXIudGltZTtcbiAgICAgIGNhY2hlLndpZHRoID0gcGFyZW50W21lYXN1cmVQcm9wZXJ0eV07XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIF9yb3VuZCh0b1BpeGVscyA/IHB4ICogY3VyVmFsdWUgLyBhbW91bnQgOiBweCAmJiBjdXJWYWx1ZSA/IGFtb3VudCAvIHB4ICogY3VyVmFsdWUgOiAwKTtcbn0sXG4gICAgX2dldCA9IGZ1bmN0aW9uIF9nZXQodGFyZ2V0LCBwcm9wZXJ0eSwgdW5pdCwgdW5jYWNoZSkge1xuICB2YXIgdmFsdWU7XG4gIF9wbHVnaW5Jbml0dGVkIHx8IF9pbml0Q29yZSgpO1xuXG4gIGlmIChwcm9wZXJ0eSBpbiBfcHJvcGVydHlBbGlhc2VzICYmIHByb3BlcnR5ICE9PSBcInRyYW5zZm9ybVwiKSB7XG4gICAgcHJvcGVydHkgPSBfcHJvcGVydHlBbGlhc2VzW3Byb3BlcnR5XTtcblxuICAgIGlmICh+cHJvcGVydHkuaW5kZXhPZihcIixcIikpIHtcbiAgICAgIHByb3BlcnR5ID0gcHJvcGVydHkuc3BsaXQoXCIsXCIpWzBdO1xuICAgIH1cbiAgfVxuXG4gIGlmIChfdHJhbnNmb3JtUHJvcHNbcHJvcGVydHldICYmIHByb3BlcnR5ICE9PSBcInRyYW5zZm9ybVwiKSB7XG4gICAgdmFsdWUgPSBfcGFyc2VUcmFuc2Zvcm0odGFyZ2V0LCB1bmNhY2hlKTtcbiAgICB2YWx1ZSA9IHByb3BlcnR5ICE9PSBcInRyYW5zZm9ybU9yaWdpblwiID8gdmFsdWVbcHJvcGVydHldIDogdmFsdWUuc3ZnID8gdmFsdWUub3JpZ2luIDogX2ZpcnN0VHdvT25seShfZ2V0Q29tcHV0ZWRQcm9wZXJ0eSh0YXJnZXQsIF90cmFuc2Zvcm1PcmlnaW5Qcm9wKSkgKyBcIiBcIiArIHZhbHVlLnpPcmlnaW4gKyBcInB4XCI7XG4gIH0gZWxzZSB7XG4gICAgdmFsdWUgPSB0YXJnZXQuc3R5bGVbcHJvcGVydHldO1xuXG4gICAgaWYgKCF2YWx1ZSB8fCB2YWx1ZSA9PT0gXCJhdXRvXCIgfHwgdW5jYWNoZSB8fCB+KHZhbHVlICsgXCJcIikuaW5kZXhPZihcImNhbGMoXCIpKSB7XG4gICAgICB2YWx1ZSA9IF9zcGVjaWFsUHJvcHNbcHJvcGVydHldICYmIF9zcGVjaWFsUHJvcHNbcHJvcGVydHldKHRhcmdldCwgcHJvcGVydHksIHVuaXQpIHx8IF9nZXRDb21wdXRlZFByb3BlcnR5KHRhcmdldCwgcHJvcGVydHkpIHx8IF9nZXRQcm9wZXJ0eSh0YXJnZXQsIHByb3BlcnR5KSB8fCAocHJvcGVydHkgPT09IFwib3BhY2l0eVwiID8gMSA6IDApOyAvLyBub3RlOiBzb21lIGJyb3dzZXJzLCBsaWtlIEZpcmVmb3gsIGRvbid0IHJlcG9ydCBib3JkZXJSYWRpdXMgY29ycmVjdGx5ISBJbnN0ZWFkLCBpdCBvbmx5IHJlcG9ydHMgZXZlcnkgY29ybmVyIGxpa2UgIGJvcmRlclRvcExlZnRSYWRpdXNcbiAgICB9XG4gIH1cblxuICByZXR1cm4gdW5pdCAmJiAhfih2YWx1ZSArIFwiXCIpLnRyaW0oKS5pbmRleE9mKFwiIFwiKSA/IF9jb252ZXJ0VG9Vbml0KHRhcmdldCwgcHJvcGVydHksIHZhbHVlLCB1bml0KSArIHVuaXQgOiB2YWx1ZTtcbn0sXG4gICAgX3R3ZWVuQ29tcGxleENTU1N0cmluZyA9IGZ1bmN0aW9uIF90d2VlbkNvbXBsZXhDU1NTdHJpbmcodGFyZ2V0LCBwcm9wLCBzdGFydCwgZW5kKSB7XG4gIC8vIG5vdGU6IHdlIGNhbGwgX3R3ZWVuQ29tcGxleENTU1N0cmluZy5jYWxsKHBsdWdpbkluc3RhbmNlLi4uKSB0byBlbnN1cmUgdGhhdCBpdCdzIHNjb3BlZCBwcm9wZXJseS4gV2UgbWF5IGNhbGwgaXQgZnJvbSB3aXRoaW4gYSBwbHVnaW4gdG9vLCB0aHVzIFwidGhpc1wiIHdvdWxkIHJlZmVyIHRvIHRoZSBwbHVnaW4uXG4gIGlmICghc3RhcnQgfHwgc3RhcnQgPT09IFwibm9uZVwiKSB7XG4gICAgLy8gc29tZSBicm93c2VycyBsaWtlIFNhZmFyaSBhY3R1YWxseSBQUkVGRVIgdGhlIHByZWZpeGVkIHByb3BlcnR5IGFuZCBtaXMtcmVwb3J0IHRoZSB1bnByZWZpeGVkIHZhbHVlIGxpa2UgY2xpcFBhdGggKEJVRykuIEluIG90aGVyIHdvcmRzLCBldmVuIHRob3VnaCBjbGlwUGF0aCBleGlzdHMgaW4gdGhlIHN0eWxlIChcImNsaXBQYXRoXCIgaW4gdGFyZ2V0LnN0eWxlKSBhbmQgaXQncyBzZXQgaW4gdGhlIENTUyBwcm9wZXJseSAoYWxvbmcgd2l0aCAtd2Via2l0LWNsaXAtcGF0aCksIFNhZmFyaSByZXBvcnRzIGNsaXBQYXRoIGFzIFwibm9uZVwiIHdoZXJlYXMgV2Via2l0Q2xpcFBhdGggcmVwb3J0cyBhY2N1cmF0ZWx5IGxpa2UgXCJlbGxpcHNlKDEwMCUgMCUgYXQgNTAlIDAlKVwiLCBzbyBpbiB0aGlzIGNhc2Ugd2UgbXVzdCBTV0lUQ0ggdG8gdXNpbmcgdGhlIHByZWZpeGVkIHByb3BlcnR5IGluc3RlYWQuIFNlZSBodHRwczovL2dzYXAuY29tL2ZvcnVtcy90b3BpYy8xODMxMC1jbGlwcGF0aC1kb2VzbnQtd29yay1vbi1pb3MvXG4gICAgdmFyIHAgPSBfY2hlY2tQcm9wUHJlZml4KHByb3AsIHRhcmdldCwgMSksXG4gICAgICAgIHMgPSBwICYmIF9nZXRDb21wdXRlZFByb3BlcnR5KHRhcmdldCwgcCwgMSk7XG5cbiAgICBpZiAocyAmJiBzICE9PSBzdGFydCkge1xuICAgICAgcHJvcCA9IHA7XG4gICAgICBzdGFydCA9IHM7XG4gICAgfSBlbHNlIGlmIChwcm9wID09PSBcImJvcmRlckNvbG9yXCIpIHtcbiAgICAgIHN0YXJ0ID0gX2dldENvbXB1dGVkUHJvcGVydHkodGFyZ2V0LCBcImJvcmRlclRvcENvbG9yXCIpOyAvLyBGaXJlZm94IGJ1ZzogYWx3YXlzIHJlcG9ydHMgXCJib3JkZXJDb2xvclwiIGFzIFwiXCIsIHNvIHdlIG11c3QgZmFsbCBiYWNrIHRvIGJvcmRlclRvcENvbG9yLiBTZWUgaHR0cHM6Ly9nc2FwLmNvbS9mb3J1bXMvdG9waWMvMjQ1ODMtaG93LXRvLXJldHVybi1jb2xvcnMtdGhhdC1pLWhhZC1hZnRlci1yZXZlcnNlL1xuICAgIH1cbiAgfVxuXG4gIHZhciBwdCA9IG5ldyBQcm9wVHdlZW4odGhpcy5fcHQsIHRhcmdldC5zdHlsZSwgcHJvcCwgMCwgMSwgX3JlbmRlckNvbXBsZXhTdHJpbmcpLFxuICAgICAgaW5kZXggPSAwLFxuICAgICAgbWF0Y2hJbmRleCA9IDAsXG4gICAgICBhLFxuICAgICAgcmVzdWx0LFxuICAgICAgc3RhcnRWYWx1ZXMsXG4gICAgICBzdGFydE51bSxcbiAgICAgIGNvbG9yLFxuICAgICAgc3RhcnRWYWx1ZSxcbiAgICAgIGVuZFZhbHVlLFxuICAgICAgZW5kTnVtLFxuICAgICAgY2h1bmssXG4gICAgICBlbmRVbml0LFxuICAgICAgc3RhcnRVbml0LFxuICAgICAgZW5kVmFsdWVzO1xuICBwdC5iID0gc3RhcnQ7XG4gIHB0LmUgPSBlbmQ7XG4gIHN0YXJ0ICs9IFwiXCI7IC8vIGVuc3VyZSB2YWx1ZXMgYXJlIHN0cmluZ3NcblxuICBlbmQgKz0gXCJcIjtcblxuICBpZiAoZW5kLnN1YnN0cmluZygwLCA2KSA9PT0gXCJ2YXIoLS1cIikge1xuICAgIGVuZCA9IF9nZXRDb21wdXRlZFByb3BlcnR5KHRhcmdldCwgZW5kLnN1YnN0cmluZyg0LCBlbmQuaW5kZXhPZihcIilcIikpKTtcbiAgfVxuXG4gIGlmIChlbmQgPT09IFwiYXV0b1wiKSB7XG4gICAgc3RhcnRWYWx1ZSA9IHRhcmdldC5zdHlsZVtwcm9wXTtcbiAgICB0YXJnZXQuc3R5bGVbcHJvcF0gPSBlbmQ7XG4gICAgZW5kID0gX2dldENvbXB1dGVkUHJvcGVydHkodGFyZ2V0LCBwcm9wKSB8fCBlbmQ7XG4gICAgc3RhcnRWYWx1ZSA/IHRhcmdldC5zdHlsZVtwcm9wXSA9IHN0YXJ0VmFsdWUgOiBfcmVtb3ZlUHJvcGVydHkodGFyZ2V0LCBwcm9wKTtcbiAgfVxuXG4gIGEgPSBbc3RhcnQsIGVuZF07XG5cbiAgX2NvbG9yU3RyaW5nRmlsdGVyKGEpOyAvLyBwYXNzIGFuIGFycmF5IHdpdGggdGhlIHN0YXJ0aW5nIGFuZCBlbmRpbmcgdmFsdWVzIGFuZCBsZXQgdGhlIGZpbHRlciBkbyB3aGF0ZXZlciBpdCBuZWVkcyB0byB0aGUgdmFsdWVzLiBJZiBjb2xvcnMgYXJlIGZvdW5kLCBpdCByZXR1cm5zIHRydWUgYW5kIHRoZW4gd2UgbXVzdCBtYXRjaCB3aGVyZSB0aGUgY29sb3Igc2hvd3MgdXAgb3JkZXItd2lzZSBiZWNhdXNlIGZvciB0aGluZ3MgbGlrZSBib3hTaGFkb3csIHNvbWV0aW1lcyB0aGUgYnJvd3NlciBwcm92aWRlcyB0aGUgY29tcHV0ZWQgdmFsdWVzIHdpdGggdGhlIGNvbG9yIEZJUlNULCBidXQgdGhlIHVzZXIgcHJvdmlkZXMgaXQgd2l0aCB0aGUgY29sb3IgTEFTVCwgc28gZmxpcCB0aGVtIGlmIG5lY2Vzc2FyeS4gU2FtZSBmb3IgZHJvcC1zaGFkb3coKS5cblxuXG4gIHN0YXJ0ID0gYVswXTtcbiAgZW5kID0gYVsxXTtcbiAgc3RhcnRWYWx1ZXMgPSBzdGFydC5tYXRjaChfbnVtV2l0aFVuaXRFeHApIHx8IFtdO1xuICBlbmRWYWx1ZXMgPSBlbmQubWF0Y2goX251bVdpdGhVbml0RXhwKSB8fCBbXTtcblxuICBpZiAoZW5kVmFsdWVzLmxlbmd0aCkge1xuICAgIHdoaWxlIChyZXN1bHQgPSBfbnVtV2l0aFVuaXRFeHAuZXhlYyhlbmQpKSB7XG4gICAgICBlbmRWYWx1ZSA9IHJlc3VsdFswXTtcbiAgICAgIGNodW5rID0gZW5kLnN1YnN0cmluZyhpbmRleCwgcmVzdWx0LmluZGV4KTtcblxuICAgICAgaWYgKGNvbG9yKSB7XG4gICAgICAgIGNvbG9yID0gKGNvbG9yICsgMSkgJSA1O1xuICAgICAgfSBlbHNlIGlmIChjaHVuay5zdWJzdHIoLTUpID09PSBcInJnYmEoXCIgfHwgY2h1bmsuc3Vic3RyKC01KSA9PT0gXCJoc2xhKFwiKSB7XG4gICAgICAgIGNvbG9yID0gMTtcbiAgICAgIH1cblxuICAgICAgaWYgKGVuZFZhbHVlICE9PSAoc3RhcnRWYWx1ZSA9IHN0YXJ0VmFsdWVzW21hdGNoSW5kZXgrK10gfHwgXCJcIikpIHtcbiAgICAgICAgc3RhcnROdW0gPSBwYXJzZUZsb2F0KHN0YXJ0VmFsdWUpIHx8IDA7XG4gICAgICAgIHN0YXJ0VW5pdCA9IHN0YXJ0VmFsdWUuc3Vic3RyKChzdGFydE51bSArIFwiXCIpLmxlbmd0aCk7XG4gICAgICAgIGVuZFZhbHVlLmNoYXJBdCgxKSA9PT0gXCI9XCIgJiYgKGVuZFZhbHVlID0gX3BhcnNlUmVsYXRpdmUoc3RhcnROdW0sIGVuZFZhbHVlKSArIHN0YXJ0VW5pdCk7XG4gICAgICAgIGVuZE51bSA9IHBhcnNlRmxvYXQoZW5kVmFsdWUpO1xuICAgICAgICBlbmRVbml0ID0gZW5kVmFsdWUuc3Vic3RyKChlbmROdW0gKyBcIlwiKS5sZW5ndGgpO1xuICAgICAgICBpbmRleCA9IF9udW1XaXRoVW5pdEV4cC5sYXN0SW5kZXggLSBlbmRVbml0Lmxlbmd0aDtcblxuICAgICAgICBpZiAoIWVuZFVuaXQpIHtcbiAgICAgICAgICAvL2lmIHNvbWV0aGluZyBsaWtlIFwicGVyc3BlY3RpdmU6MzAwXCIgaXMgcGFzc2VkIGluIGFuZCB3ZSBtdXN0IGFkZCBhIHVuaXQgdG8gdGhlIGVuZFxuICAgICAgICAgIGVuZFVuaXQgPSBlbmRVbml0IHx8IF9jb25maWcudW5pdHNbcHJvcF0gfHwgc3RhcnRVbml0O1xuXG4gICAgICAgICAgaWYgKGluZGV4ID09PSBlbmQubGVuZ3RoKSB7XG4gICAgICAgICAgICBlbmQgKz0gZW5kVW5pdDtcbiAgICAgICAgICAgIHB0LmUgKz0gZW5kVW5pdDtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoc3RhcnRVbml0ICE9PSBlbmRVbml0KSB7XG4gICAgICAgICAgc3RhcnROdW0gPSBfY29udmVydFRvVW5pdCh0YXJnZXQsIHByb3AsIHN0YXJ0VmFsdWUsIGVuZFVuaXQpIHx8IDA7XG4gICAgICAgIH0gLy8gdGhlc2UgbmVzdGVkIFByb3BUd2VlbnMgYXJlIGhhbmRsZWQgaW4gYSBzcGVjaWFsIHdheSAtIHdlJ2xsIG5ldmVyIGFjdHVhbGx5IGNhbGwgYSByZW5kZXIgb3Igc2V0dGVyIG1ldGhvZCBvbiB0aGVtLiBXZSdsbCBqdXN0IGxvb3AgdGhyb3VnaCB0aGVtIGluIHRoZSBwYXJlbnQgY29tcGxleCBzdHJpbmcgUHJvcFR3ZWVuJ3MgcmVuZGVyIG1ldGhvZC5cblxuXG4gICAgICAgIHB0Ll9wdCA9IHtcbiAgICAgICAgICBfbmV4dDogcHQuX3B0LFxuICAgICAgICAgIHA6IGNodW5rIHx8IG1hdGNoSW5kZXggPT09IDEgPyBjaHVuayA6IFwiLFwiLFxuICAgICAgICAgIC8vbm90ZTogU1ZHIHNwZWMgYWxsb3dzIG9taXNzaW9uIG9mIGNvbW1hL3NwYWNlIHdoZW4gYSBuZWdhdGl2ZSBzaWduIGlzIHdlZGdlZCBiZXR3ZWVuIHR3byBudW1iZXJzLCBsaWtlIDIuNS01LjMgaW5zdGVhZCBvZiAyLjUsLTUuMyBidXQgd2hlbiB0d2VlbmluZywgdGhlIG5lZ2F0aXZlIHZhbHVlIG1heSBzd2l0Y2ggdG8gcG9zaXRpdmUsIHNvIHdlIGluc2VydCB0aGUgY29tbWEganVzdCBpbiBjYXNlLlxuICAgICAgICAgIHM6IHN0YXJ0TnVtLFxuICAgICAgICAgIGM6IGVuZE51bSAtIHN0YXJ0TnVtLFxuICAgICAgICAgIG06IGNvbG9yICYmIGNvbG9yIDwgNCB8fCBwcm9wID09PSBcInpJbmRleFwiID8gTWF0aC5yb3VuZCA6IDBcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBwdC5jID0gaW5kZXggPCBlbmQubGVuZ3RoID8gZW5kLnN1YnN0cmluZyhpbmRleCwgZW5kLmxlbmd0aCkgOiBcIlwiOyAvL3dlIHVzZSB0aGUgXCJjXCIgb2YgdGhlIFByb3BUd2VlbiB0byBzdG9yZSB0aGUgZmluYWwgcGFydCBvZiB0aGUgc3RyaW5nIChhZnRlciB0aGUgbGFzdCBudW1iZXIpXG4gIH0gZWxzZSB7XG4gICAgcHQuciA9IHByb3AgPT09IFwiZGlzcGxheVwiICYmIGVuZCA9PT0gXCJub25lXCIgPyBfcmVuZGVyTm9uVHdlZW5pbmdWYWx1ZU9ubHlBdEVuZCA6IF9yZW5kZXJOb25Ud2VlbmluZ1ZhbHVlO1xuICB9XG5cbiAgX3JlbEV4cC50ZXN0KGVuZCkgJiYgKHB0LmUgPSAwKTsgLy9pZiB0aGUgZW5kIHN0cmluZyBjb250YWlucyByZWxhdGl2ZSB2YWx1ZXMgb3IgZHluYW1pYyByYW5kb20oLi4uKSB2YWx1ZXMsIGRlbGV0ZSB0aGUgZW5kIGl0IHNvIHRoYXQgb24gdGhlIGZpbmFsIHJlbmRlciB3ZSBkb24ndCBhY3R1YWxseSBzZXQgaXQgdG8gdGhlIHN0cmluZyB3aXRoICs9IG9yIC09IGNoYXJhY3RlcnMgKGZvcmNlcyBpdCB0byB1c2UgdGhlIGNhbGN1bGF0ZWQgdmFsdWUpLlxuXG4gIHRoaXMuX3B0ID0gcHQ7IC8vc3RhcnQgdGhlIGxpbmtlZCBsaXN0IHdpdGggdGhpcyBuZXcgUHJvcFR3ZWVuLiBSZW1lbWJlciwgd2UgY2FsbCBfdHdlZW5Db21wbGV4Q1NTU3RyaW5nLmNhbGwocGx1Z2luSW5zdGFuY2UuLi4pIHRvIGVuc3VyZSB0aGF0IGl0J3Mgc2NvcGVkIHByb3Blcmx5LiBXZSBtYXkgY2FsbCBpdCBmcm9tIHdpdGhpbiBhbm90aGVyIHBsdWdpbiB0b28sIHRodXMgXCJ0aGlzXCIgd291bGQgcmVmZXIgdG8gdGhlIHBsdWdpbi5cblxuICByZXR1cm4gcHQ7XG59LFxuICAgIF9rZXl3b3JkVG9QZXJjZW50ID0ge1xuICB0b3A6IFwiMCVcIixcbiAgYm90dG9tOiBcIjEwMCVcIixcbiAgbGVmdDogXCIwJVwiLFxuICByaWdodDogXCIxMDAlXCIsXG4gIGNlbnRlcjogXCI1MCVcIlxufSxcbiAgICBfY29udmVydEtleXdvcmRzVG9QZXJjZW50YWdlcyA9IGZ1bmN0aW9uIF9jb252ZXJ0S2V5d29yZHNUb1BlcmNlbnRhZ2VzKHZhbHVlKSB7XG4gIHZhciBzcGxpdCA9IHZhbHVlLnNwbGl0KFwiIFwiKSxcbiAgICAgIHggPSBzcGxpdFswXSxcbiAgICAgIHkgPSBzcGxpdFsxXSB8fCBcIjUwJVwiO1xuXG4gIGlmICh4ID09PSBcInRvcFwiIHx8IHggPT09IFwiYm90dG9tXCIgfHwgeSA9PT0gXCJsZWZ0XCIgfHwgeSA9PT0gXCJyaWdodFwiKSB7XG4gICAgLy90aGUgdXNlciBwcm92aWRlZCB0aGVtIGluIHRoZSB3cm9uZyBvcmRlciwgc28gZmxpcCB0aGVtXG4gICAgdmFsdWUgPSB4O1xuICAgIHggPSB5O1xuICAgIHkgPSB2YWx1ZTtcbiAgfVxuXG4gIHNwbGl0WzBdID0gX2tleXdvcmRUb1BlcmNlbnRbeF0gfHwgeDtcbiAgc3BsaXRbMV0gPSBfa2V5d29yZFRvUGVyY2VudFt5XSB8fCB5O1xuICByZXR1cm4gc3BsaXQuam9pbihcIiBcIik7XG59LFxuICAgIF9yZW5kZXJDbGVhclByb3BzID0gZnVuY3Rpb24gX3JlbmRlckNsZWFyUHJvcHMocmF0aW8sIGRhdGEpIHtcbiAgaWYgKGRhdGEudHdlZW4gJiYgZGF0YS50d2Vlbi5fdGltZSA9PT0gZGF0YS50d2Vlbi5fZHVyKSB7XG4gICAgdmFyIHRhcmdldCA9IGRhdGEudCxcbiAgICAgICAgc3R5bGUgPSB0YXJnZXQuc3R5bGUsXG4gICAgICAgIHByb3BzID0gZGF0YS51LFxuICAgICAgICBjYWNoZSA9IHRhcmdldC5fZ3NhcCxcbiAgICAgICAgcHJvcCxcbiAgICAgICAgY2xlYXJUcmFuc2Zvcm1zLFxuICAgICAgICBpO1xuXG4gICAgaWYgKHByb3BzID09PSBcImFsbFwiIHx8IHByb3BzID09PSB0cnVlKSB7XG4gICAgICBzdHlsZS5jc3NUZXh0ID0gXCJcIjtcbiAgICAgIGNsZWFyVHJhbnNmb3JtcyA9IDE7XG4gICAgfSBlbHNlIHtcbiAgICAgIHByb3BzID0gcHJvcHMuc3BsaXQoXCIsXCIpO1xuICAgICAgaSA9IHByb3BzLmxlbmd0aDtcblxuICAgICAgd2hpbGUgKC0taSA+IC0xKSB7XG4gICAgICAgIHByb3AgPSBwcm9wc1tpXTtcblxuICAgICAgICBpZiAoX3RyYW5zZm9ybVByb3BzW3Byb3BdKSB7XG4gICAgICAgICAgY2xlYXJUcmFuc2Zvcm1zID0gMTtcbiAgICAgICAgICBwcm9wID0gcHJvcCA9PT0gXCJ0cmFuc2Zvcm1PcmlnaW5cIiA/IF90cmFuc2Zvcm1PcmlnaW5Qcm9wIDogX3RyYW5zZm9ybVByb3A7XG4gICAgICAgIH1cblxuICAgICAgICBfcmVtb3ZlUHJvcGVydHkodGFyZ2V0LCBwcm9wKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoY2xlYXJUcmFuc2Zvcm1zKSB7XG4gICAgICBfcmVtb3ZlUHJvcGVydHkodGFyZ2V0LCBfdHJhbnNmb3JtUHJvcCk7XG5cbiAgICAgIGlmIChjYWNoZSkge1xuICAgICAgICBjYWNoZS5zdmcgJiYgdGFyZ2V0LnJlbW92ZUF0dHJpYnV0ZShcInRyYW5zZm9ybVwiKTtcbiAgICAgICAgc3R5bGUuc2NhbGUgPSBzdHlsZS5yb3RhdGUgPSBzdHlsZS50cmFuc2xhdGUgPSBcIm5vbmVcIjtcblxuICAgICAgICBfcGFyc2VUcmFuc2Zvcm0odGFyZ2V0LCAxKTsgLy8gZm9yY2UgYWxsIHRoZSBjYWNoZWQgdmFsdWVzIGJhY2sgdG8gXCJub3JtYWxcIi9pZGVudGl0eSwgb3RoZXJ3aXNlIGlmIHRoZXJlJ3MgYW5vdGhlciB0d2VlbiB0aGF0J3MgYWxyZWFkeSBzZXQgdG8gcmVuZGVyIHRyYW5zZm9ybXMgb24gdGhpcyBlbGVtZW50LCBpdCBjb3VsZCBkaXNwbGF5IHRoZSB3cm9uZyB2YWx1ZXMuXG5cblxuICAgICAgICBjYWNoZS51bmNhY2hlID0gMTtcblxuICAgICAgICBfcmVtb3ZlSW5kZXBlbmRlbnRUcmFuc2Zvcm1zKHN0eWxlKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbn0sXG4gICAgLy8gbm90ZTogc3BlY2lhbFByb3BzIHNob3VsZCByZXR1cm4gMSBpZiAoYW5kIG9ubHkgaWYpIHRoZXkgaGF2ZSBhIG5vbi16ZXJvIHByaW9yaXR5LiBJdCBpbmRpY2F0ZXMgd2UgbmVlZCB0byBzb3J0IHRoZSBsaW5rZWQgbGlzdC5cbl9zcGVjaWFsUHJvcHMgPSB7XG4gIGNsZWFyUHJvcHM6IGZ1bmN0aW9uIGNsZWFyUHJvcHMocGx1Z2luLCB0YXJnZXQsIHByb3BlcnR5LCBlbmRWYWx1ZSwgdHdlZW4pIHtcbiAgICBpZiAodHdlZW4uZGF0YSAhPT0gXCJpc0Zyb21TdGFydFwiKSB7XG4gICAgICB2YXIgcHQgPSBwbHVnaW4uX3B0ID0gbmV3IFByb3BUd2VlbihwbHVnaW4uX3B0LCB0YXJnZXQsIHByb3BlcnR5LCAwLCAwLCBfcmVuZGVyQ2xlYXJQcm9wcyk7XG4gICAgICBwdC51ID0gZW5kVmFsdWU7XG4gICAgICBwdC5wciA9IC0xMDtcbiAgICAgIHB0LnR3ZWVuID0gdHdlZW47XG5cbiAgICAgIHBsdWdpbi5fcHJvcHMucHVzaChwcm9wZXJ0eSk7XG5cbiAgICAgIHJldHVybiAxO1xuICAgIH1cbiAgfVxuICAvKiBjbGFzc05hbWUgZmVhdHVyZSAoYWJvdXQgMC40a2IgZ3ppcHBlZCkuXG4gICwgY2xhc3NOYW1lKHBsdWdpbiwgdGFyZ2V0LCBwcm9wZXJ0eSwgZW5kVmFsdWUsIHR3ZWVuKSB7XG4gIFx0bGV0IF9yZW5kZXJDbGFzc05hbWUgPSAocmF0aW8sIGRhdGEpID0+IHtcbiAgXHRcdFx0ZGF0YS5jc3MucmVuZGVyKHJhdGlvLCBkYXRhLmNzcyk7XG4gIFx0XHRcdGlmICghcmF0aW8gfHwgcmF0aW8gPT09IDEpIHtcbiAgXHRcdFx0XHRsZXQgaW5saW5lID0gZGF0YS5ybXYsXG4gIFx0XHRcdFx0XHR0YXJnZXQgPSBkYXRhLnQsXG4gIFx0XHRcdFx0XHRwO1xuICBcdFx0XHRcdHRhcmdldC5zZXRBdHRyaWJ1dGUoXCJjbGFzc1wiLCByYXRpbyA/IGRhdGEuZSA6IGRhdGEuYik7XG4gIFx0XHRcdFx0Zm9yIChwIGluIGlubGluZSkge1xuICBcdFx0XHRcdFx0X3JlbW92ZVByb3BlcnR5KHRhcmdldCwgcCk7XG4gIFx0XHRcdFx0fVxuICBcdFx0XHR9XG4gIFx0XHR9LFxuICBcdFx0X2dldEFsbFN0eWxlcyA9ICh0YXJnZXQpID0+IHtcbiAgXHRcdFx0bGV0IHN0eWxlcyA9IHt9LFxuICBcdFx0XHRcdGNvbXB1dGVkID0gZ2V0Q29tcHV0ZWRTdHlsZSh0YXJnZXQpLFxuICBcdFx0XHRcdHA7XG4gIFx0XHRcdGZvciAocCBpbiBjb21wdXRlZCkge1xuICBcdFx0XHRcdGlmIChpc05hTihwKSAmJiBwICE9PSBcImNzc1RleHRcIiAmJiBwICE9PSBcImxlbmd0aFwiKSB7XG4gIFx0XHRcdFx0XHRzdHlsZXNbcF0gPSBjb21wdXRlZFtwXTtcbiAgXHRcdFx0XHR9XG4gIFx0XHRcdH1cbiAgXHRcdFx0X3NldERlZmF1bHRzKHN0eWxlcywgX3BhcnNlVHJhbnNmb3JtKHRhcmdldCwgMSkpO1xuICBcdFx0XHRyZXR1cm4gc3R5bGVzO1xuICBcdFx0fSxcbiAgXHRcdHN0YXJ0Q2xhc3NMaXN0ID0gdGFyZ2V0LmdldEF0dHJpYnV0ZShcImNsYXNzXCIpLFxuICBcdFx0c3R5bGUgPSB0YXJnZXQuc3R5bGUsXG4gIFx0XHRjc3NUZXh0ID0gc3R5bGUuY3NzVGV4dCxcbiAgXHRcdGNhY2hlID0gdGFyZ2V0Ll9nc2FwLFxuICBcdFx0Y2xhc3NQVCA9IGNhY2hlLmNsYXNzUFQsXG4gIFx0XHRpbmxpbmVUb1JlbW92ZUF0RW5kID0ge30sXG4gIFx0XHRkYXRhID0ge3Q6dGFyZ2V0LCBwbHVnaW46cGx1Z2luLCBybXY6aW5saW5lVG9SZW1vdmVBdEVuZCwgYjpzdGFydENsYXNzTGlzdCwgZTooZW5kVmFsdWUuY2hhckF0KDEpICE9PSBcIj1cIikgPyBlbmRWYWx1ZSA6IHN0YXJ0Q2xhc3NMaXN0LnJlcGxhY2UobmV3IFJlZ0V4cChcIig/OlxcXFxzfF4pXCIgKyBlbmRWYWx1ZS5zdWJzdHIoMikgKyBcIig/IVtcXFxcdy1dKVwiKSwgXCJcIikgKyAoKGVuZFZhbHVlLmNoYXJBdCgwKSA9PT0gXCIrXCIpID8gXCIgXCIgKyBlbmRWYWx1ZS5zdWJzdHIoMikgOiBcIlwiKX0sXG4gIFx0XHRjaGFuZ2luZ1ZhcnMgPSB7fSxcbiAgXHRcdHN0YXJ0VmFycyA9IF9nZXRBbGxTdHlsZXModGFyZ2V0KSxcbiAgXHRcdHRyYW5zZm9ybVJlbGF0ZWQgPSAvKHRyYW5zZm9ybXxwZXJzcGVjdGl2ZSkvaSxcbiAgXHRcdGVuZFZhcnMsIHA7XG4gIFx0aWYgKGNsYXNzUFQpIHtcbiAgXHRcdGNsYXNzUFQucigxLCBjbGFzc1BULmQpO1xuICBcdFx0X3JlbW92ZUxpbmtlZExpc3RJdGVtKGNsYXNzUFQuZC5wbHVnaW4sIGNsYXNzUFQsIFwiX3B0XCIpO1xuICBcdH1cbiAgXHR0YXJnZXQuc2V0QXR0cmlidXRlKFwiY2xhc3NcIiwgZGF0YS5lKTtcbiAgXHRlbmRWYXJzID0gX2dldEFsbFN0eWxlcyh0YXJnZXQsIHRydWUpO1xuICBcdHRhcmdldC5zZXRBdHRyaWJ1dGUoXCJjbGFzc1wiLCBzdGFydENsYXNzTGlzdCk7XG4gIFx0Zm9yIChwIGluIGVuZFZhcnMpIHtcbiAgXHRcdGlmIChlbmRWYXJzW3BdICE9PSBzdGFydFZhcnNbcF0gJiYgIXRyYW5zZm9ybVJlbGF0ZWQudGVzdChwKSkge1xuICBcdFx0XHRjaGFuZ2luZ1ZhcnNbcF0gPSBlbmRWYXJzW3BdO1xuICBcdFx0XHRpZiAoIXN0eWxlW3BdICYmIHN0eWxlW3BdICE9PSBcIjBcIikge1xuICBcdFx0XHRcdGlubGluZVRvUmVtb3ZlQXRFbmRbcF0gPSAxO1xuICBcdFx0XHR9XG4gIFx0XHR9XG4gIFx0fVxuICBcdGNhY2hlLmNsYXNzUFQgPSBwbHVnaW4uX3B0ID0gbmV3IFByb3BUd2VlbihwbHVnaW4uX3B0LCB0YXJnZXQsIFwiY2xhc3NOYW1lXCIsIDAsIDAsIF9yZW5kZXJDbGFzc05hbWUsIGRhdGEsIDAsIC0xMSk7XG4gIFx0aWYgKHN0eWxlLmNzc1RleHQgIT09IGNzc1RleHQpIHsgLy9vbmx5IGFwcGx5IGlmIHRoaW5ncyBjaGFuZ2UuIE90aGVyd2lzZSwgaW4gY2FzZXMgbGlrZSBhIGJhY2tncm91bmQtaW1hZ2UgdGhhdCdzIHB1bGxlZCBkeW5hbWljYWxseSwgaXQgY291bGQgY2F1c2UgYSByZWZyZXNoLiBTZWUgaHR0cHM6Ly9nc2FwLmNvbS9mb3J1bXMvdG9waWMvMjAzNjgtcG9zc2libGUtZ3NhcC1idWctc3dpdGNoaW5nLWNsYXNzbmFtZXMtaW4tY2hyb21lLy5cbiAgXHRcdHN0eWxlLmNzc1RleHQgPSBjc3NUZXh0OyAvL3dlIHJlY29yZGVkIGNzc1RleHQgYmVmb3JlIHdlIHN3YXBwZWQgY2xhc3NlcyBhbmQgcmFuIF9nZXRBbGxTdHlsZXMoKSBiZWNhdXNlIGluIGNhc2VzIHdoZW4gYSBjbGFzc05hbWUgdHdlZW4gaXMgb3ZlcndyaXR0ZW4sIHdlIHJlbW92ZSBhbGwgdGhlIHJlbGF0ZWQgdHdlZW5pbmcgcHJvcGVydGllcyBmcm9tIHRoYXQgY2xhc3MgY2hhbmdlIChvdGhlcndpc2UgY2xhc3Mtc3BlY2lmaWMgc3R1ZmYgY2FuJ3Qgb3ZlcnJpZGUgcHJvcGVydGllcyB3ZSd2ZSBkaXJlY3RseSBzZXQgb24gdGhlIHRhcmdldCdzIHN0eWxlIG9iamVjdCBkdWUgdG8gc3BlY2lmaWNpdHkpLlxuICBcdH1cbiAgXHRfcGFyc2VUcmFuc2Zvcm0odGFyZ2V0LCB0cnVlKTsgLy90byBjbGVhciB0aGUgY2FjaGluZyBvZiB0cmFuc2Zvcm1zXG4gIFx0ZGF0YS5jc3MgPSBuZXcgZ3NhcC5wbHVnaW5zLmNzcygpO1xuICBcdGRhdGEuY3NzLmluaXQodGFyZ2V0LCBjaGFuZ2luZ1ZhcnMsIHR3ZWVuKTtcbiAgXHRwbHVnaW4uX3Byb3BzLnB1c2goLi4uZGF0YS5jc3MuX3Byb3BzKTtcbiAgXHRyZXR1cm4gMTtcbiAgfVxuICAqL1xuXG59LFxuXG4vKlxuICogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbiAqIFRSQU5TRk9STVNcbiAqIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gKi9cbl9pZGVudGl0eTJETWF0cml4ID0gWzEsIDAsIDAsIDEsIDAsIDBdLFxuICAgIF9yb3RhdGlvbmFsUHJvcGVydGllcyA9IHt9LFxuICAgIF9pc051bGxUcmFuc2Zvcm0gPSBmdW5jdGlvbiBfaXNOdWxsVHJhbnNmb3JtKHZhbHVlKSB7XG4gIHJldHVybiB2YWx1ZSA9PT0gXCJtYXRyaXgoMSwgMCwgMCwgMSwgMCwgMClcIiB8fCB2YWx1ZSA9PT0gXCJub25lXCIgfHwgIXZhbHVlO1xufSxcbiAgICBfZ2V0Q29tcHV0ZWRUcmFuc2Zvcm1NYXRyaXhBc0FycmF5ID0gZnVuY3Rpb24gX2dldENvbXB1dGVkVHJhbnNmb3JtTWF0cml4QXNBcnJheSh0YXJnZXQpIHtcbiAgdmFyIG1hdHJpeFN0cmluZyA9IF9nZXRDb21wdXRlZFByb3BlcnR5KHRhcmdldCwgX3RyYW5zZm9ybVByb3ApO1xuXG4gIHJldHVybiBfaXNOdWxsVHJhbnNmb3JtKG1hdHJpeFN0cmluZykgPyBfaWRlbnRpdHkyRE1hdHJpeCA6IG1hdHJpeFN0cmluZy5zdWJzdHIoNykubWF0Y2goX251bUV4cCkubWFwKF9yb3VuZCk7XG59LFxuICAgIF9nZXRNYXRyaXggPSBmdW5jdGlvbiBfZ2V0TWF0cml4KHRhcmdldCwgZm9yY2UyRCkge1xuICB2YXIgY2FjaGUgPSB0YXJnZXQuX2dzYXAgfHwgX2dldENhY2hlKHRhcmdldCksXG4gICAgICBzdHlsZSA9IHRhcmdldC5zdHlsZSxcbiAgICAgIG1hdHJpeCA9IF9nZXRDb21wdXRlZFRyYW5zZm9ybU1hdHJpeEFzQXJyYXkodGFyZ2V0KSxcbiAgICAgIHBhcmVudCxcbiAgICAgIG5leHRTaWJsaW5nLFxuICAgICAgdGVtcCxcbiAgICAgIGFkZGVkVG9ET007XG5cbiAgaWYgKGNhY2hlLnN2ZyAmJiB0YXJnZXQuZ2V0QXR0cmlidXRlKFwidHJhbnNmb3JtXCIpKSB7XG4gICAgdGVtcCA9IHRhcmdldC50cmFuc2Zvcm0uYmFzZVZhbC5jb25zb2xpZGF0ZSgpLm1hdHJpeDsgLy9lbnN1cmVzIHRoYXQgZXZlbiBjb21wbGV4IHZhbHVlcyBsaWtlIFwidHJhbnNsYXRlKDUwLDYwKSByb3RhdGUoMTM1LDAsMClcIiBhcmUgcGFyc2VkIGJlY2F1c2UgaXQgbWFzaGVzIGl0IGludG8gYSBtYXRyaXguXG5cbiAgICBtYXRyaXggPSBbdGVtcC5hLCB0ZW1wLmIsIHRlbXAuYywgdGVtcC5kLCB0ZW1wLmUsIHRlbXAuZl07XG4gICAgcmV0dXJuIG1hdHJpeC5qb2luKFwiLFwiKSA9PT0gXCIxLDAsMCwxLDAsMFwiID8gX2lkZW50aXR5MkRNYXRyaXggOiBtYXRyaXg7XG4gIH0gZWxzZSBpZiAobWF0cml4ID09PSBfaWRlbnRpdHkyRE1hdHJpeCAmJiAhdGFyZ2V0Lm9mZnNldFBhcmVudCAmJiB0YXJnZXQgIT09IF9kb2NFbGVtZW50ICYmICFjYWNoZS5zdmcpIHtcbiAgICAvL25vdGU6IGlmIG9mZnNldFBhcmVudCBpcyBudWxsLCB0aGF0IG1lYW5zIHRoZSBlbGVtZW50IGlzbid0IGluIHRoZSBub3JtYWwgZG9jdW1lbnQgZmxvdywgbGlrZSBpZiBpdCBoYXMgZGlzcGxheTpub25lIG9yIG9uZSBvZiBpdHMgYW5jZXN0b3JzIGhhcyBkaXNwbGF5Om5vbmUpLiBGaXJlZm94IHJldHVybnMgbnVsbCBmb3IgZ2V0Q29tcHV0ZWRTdHlsZSgpIGlmIHRoZSBlbGVtZW50IGlzIGluIGFuIGlmcmFtZSB0aGF0IGhhcyBkaXNwbGF5Om5vbmUuIGh0dHBzOi8vYnVnemlsbGEubW96aWxsYS5vcmcvc2hvd19idWcuY2dpP2lkPTU0ODM5N1xuICAgIC8vYnJvd3NlcnMgZG9uJ3QgcmVwb3J0IHRyYW5zZm9ybXMgYWNjdXJhdGVseSB1bmxlc3MgdGhlIGVsZW1lbnQgaXMgaW4gdGhlIERPTSBhbmQgaGFzIGEgZGlzcGxheSB2YWx1ZSB0aGF0J3Mgbm90IFwibm9uZVwiLiBGaXJlZm94IGFuZCBNaWNyb3NvZnQgYnJvd3NlcnMgaGF2ZSBhIHBhcnRpYWwgYnVnIHdoZXJlIHRoZXknbGwgcmVwb3J0IHRyYW5zZm9ybXMgZXZlbiBpZiBkaXNwbGF5Om5vbmUgQlVUIG5vdCBhbnkgcGVyY2VudGFnZS1iYXNlZCB2YWx1ZXMgbGlrZSB0cmFuc2xhdGUoLTUwJSwgOHB4KSB3aWxsIGJlIHJlcG9ydGVkIGFzIGlmIGl0J3MgdHJhbnNsYXRlKDAsIDhweCkuXG4gICAgdGVtcCA9IHN0eWxlLmRpc3BsYXk7XG4gICAgc3R5bGUuZGlzcGxheSA9IFwiYmxvY2tcIjtcbiAgICBwYXJlbnQgPSB0YXJnZXQucGFyZW50Tm9kZTtcblxuICAgIGlmICghcGFyZW50IHx8ICF0YXJnZXQub2Zmc2V0UGFyZW50ICYmICF0YXJnZXQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkud2lkdGgpIHtcbiAgICAgIC8vIG5vdGU6IGluIDMuMy4wIHdlIHN3aXRjaGVkIHRhcmdldC5vZmZzZXRQYXJlbnQgdG8gX2RvYy5ib2R5LmNvbnRhaW5zKHRhcmdldCkgdG8gYXZvaWQgW3NvbWV0aW1lcyB1bm5lY2Vzc2FyeV0gTXV0YXRpb25PYnNlcnZlciBjYWxscyBidXQgdGhhdCB3YXNuJ3QgYWRlcXVhdGUgYmVjYXVzZSB0aGVyZSBhcmUgZWRnZSBjYXNlcyB3aGVyZSBuZXN0ZWQgcG9zaXRpb246IGZpeGVkIGVsZW1lbnRzIG5lZWQgdG8gZ2V0IHJlcGFyZW50ZWQgdG8gYWNjdXJhdGVseSBzZW5zZSB0cmFuc2Zvcm1zLiBTZWUgaHR0cHM6Ly9naXRodWIuY29tL2dyZWVuc29jay9HU0FQL2lzc3Vlcy8zODggYW5kIGh0dHBzOi8vZ2l0aHViLmNvbS9ncmVlbnNvY2svR1NBUC9pc3N1ZXMvMzc1LiBOb3RlOiBwb3NpdGlvbjogZml4ZWQgZWxlbWVudHMgcmVwb3J0IGEgbnVsbCBvZmZzZXRQYXJlbnQgYnV0IHRoZXkgY291bGQgYWxzbyBiZSBpbnZpc2libGUgYmVjYXVzZSB0aGV5J3JlIGluIGFuIGFuY2VzdG9yIHdpdGggZGlzcGxheTogbm9uZSwgc28gd2UgY2hlY2sgZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkuIFdlIG9ubHkgd2FudCB0byBhbHRlciB0aGUgRE9NIGlmIHdlIGFic29sdXRlbHkgaGF2ZSB0byBiZWNhdXNlIGl0IGNhbiBjYXVzZSBpZnJhbWUgY29udGVudCB0byByZWxvYWQsIGxpa2UgYSBWaW1lbyB2aWRlby5cbiAgICAgIGFkZGVkVG9ET00gPSAxOyAvL2ZsYWdcblxuICAgICAgbmV4dFNpYmxpbmcgPSB0YXJnZXQubmV4dEVsZW1lbnRTaWJsaW5nO1xuXG4gICAgICBfZG9jRWxlbWVudC5hcHBlbmRDaGlsZCh0YXJnZXQpOyAvL3dlIG11c3QgYWRkIGl0IHRvIHRoZSBET00gaW4gb3JkZXIgdG8gZ2V0IHZhbHVlcyBwcm9wZXJseVxuXG4gICAgfVxuXG4gICAgbWF0cml4ID0gX2dldENvbXB1dGVkVHJhbnNmb3JtTWF0cml4QXNBcnJheSh0YXJnZXQpO1xuICAgIHRlbXAgPyBzdHlsZS5kaXNwbGF5ID0gdGVtcCA6IF9yZW1vdmVQcm9wZXJ0eSh0YXJnZXQsIFwiZGlzcGxheVwiKTtcblxuICAgIGlmIChhZGRlZFRvRE9NKSB7XG4gICAgICBuZXh0U2libGluZyA/IHBhcmVudC5pbnNlcnRCZWZvcmUodGFyZ2V0LCBuZXh0U2libGluZykgOiBwYXJlbnQgPyBwYXJlbnQuYXBwZW5kQ2hpbGQodGFyZ2V0KSA6IF9kb2NFbGVtZW50LnJlbW92ZUNoaWxkKHRhcmdldCk7XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIGZvcmNlMkQgJiYgbWF0cml4Lmxlbmd0aCA+IDYgPyBbbWF0cml4WzBdLCBtYXRyaXhbMV0sIG1hdHJpeFs0XSwgbWF0cml4WzVdLCBtYXRyaXhbMTJdLCBtYXRyaXhbMTNdXSA6IG1hdHJpeDtcbn0sXG4gICAgX2FwcGx5U1ZHT3JpZ2luID0gZnVuY3Rpb24gX2FwcGx5U1ZHT3JpZ2luKHRhcmdldCwgb3JpZ2luLCBvcmlnaW5Jc0Fic29sdXRlLCBzbW9vdGgsIG1hdHJpeEFycmF5LCBwbHVnaW5Ub0FkZFByb3BUd2VlbnNUbykge1xuICB2YXIgY2FjaGUgPSB0YXJnZXQuX2dzYXAsXG4gICAgICBtYXRyaXggPSBtYXRyaXhBcnJheSB8fCBfZ2V0TWF0cml4KHRhcmdldCwgdHJ1ZSksXG4gICAgICB4T3JpZ2luT2xkID0gY2FjaGUueE9yaWdpbiB8fCAwLFxuICAgICAgeU9yaWdpbk9sZCA9IGNhY2hlLnlPcmlnaW4gfHwgMCxcbiAgICAgIHhPZmZzZXRPbGQgPSBjYWNoZS54T2Zmc2V0IHx8IDAsXG4gICAgICB5T2Zmc2V0T2xkID0gY2FjaGUueU9mZnNldCB8fCAwLFxuICAgICAgYSA9IG1hdHJpeFswXSxcbiAgICAgIGIgPSBtYXRyaXhbMV0sXG4gICAgICBjID0gbWF0cml4WzJdLFxuICAgICAgZCA9IG1hdHJpeFszXSxcbiAgICAgIHR4ID0gbWF0cml4WzRdLFxuICAgICAgdHkgPSBtYXRyaXhbNV0sXG4gICAgICBvcmlnaW5TcGxpdCA9IG9yaWdpbi5zcGxpdChcIiBcIiksXG4gICAgICB4T3JpZ2luID0gcGFyc2VGbG9hdChvcmlnaW5TcGxpdFswXSkgfHwgMCxcbiAgICAgIHlPcmlnaW4gPSBwYXJzZUZsb2F0KG9yaWdpblNwbGl0WzFdKSB8fCAwLFxuICAgICAgYm91bmRzLFxuICAgICAgZGV0ZXJtaW5hbnQsXG4gICAgICB4LFxuICAgICAgeTtcblxuICBpZiAoIW9yaWdpbklzQWJzb2x1dGUpIHtcbiAgICBib3VuZHMgPSBfZ2V0QkJveCh0YXJnZXQpO1xuICAgIHhPcmlnaW4gPSBib3VuZHMueCArICh+b3JpZ2luU3BsaXRbMF0uaW5kZXhPZihcIiVcIikgPyB4T3JpZ2luIC8gMTAwICogYm91bmRzLndpZHRoIDogeE9yaWdpbik7XG4gICAgeU9yaWdpbiA9IGJvdW5kcy55ICsgKH4ob3JpZ2luU3BsaXRbMV0gfHwgb3JpZ2luU3BsaXRbMF0pLmluZGV4T2YoXCIlXCIpID8geU9yaWdpbiAvIDEwMCAqIGJvdW5kcy5oZWlnaHQgOiB5T3JpZ2luKTsgLy8gaWYgKCEoXCJ4T3JpZ2luXCIgaW4gY2FjaGUpICYmICh4T3JpZ2luIHx8IHlPcmlnaW4pKSB7IC8vIGFkZGVkIGluIDMuMTIuMywgcmV2ZXJ0ZWQgaW4gMy4xMi40OyByZXF1aXJlcyBtb3JlIGV4cGxvcmF0aW9uXG4gICAgLy8gXHR4T3JpZ2luIC09IGJvdW5kcy54O1xuICAgIC8vIFx0eU9yaWdpbiAtPSBib3VuZHMueTtcbiAgICAvLyB9XG4gIH0gZWxzZSBpZiAobWF0cml4ICE9PSBfaWRlbnRpdHkyRE1hdHJpeCAmJiAoZGV0ZXJtaW5hbnQgPSBhICogZCAtIGIgKiBjKSkge1xuICAgIC8vaWYgaXQncyB6ZXJvIChsaWtlIGlmIHNjYWxlWCBhbmQgc2NhbGVZIGFyZSB6ZXJvKSwgc2tpcCBpdCB0byBhdm9pZCBlcnJvcnMgd2l0aCBkaXZpZGluZyBieSB6ZXJvLlxuICAgIHggPSB4T3JpZ2luICogKGQgLyBkZXRlcm1pbmFudCkgKyB5T3JpZ2luICogKC1jIC8gZGV0ZXJtaW5hbnQpICsgKGMgKiB0eSAtIGQgKiB0eCkgLyBkZXRlcm1pbmFudDtcbiAgICB5ID0geE9yaWdpbiAqICgtYiAvIGRldGVybWluYW50KSArIHlPcmlnaW4gKiAoYSAvIGRldGVybWluYW50KSAtIChhICogdHkgLSBiICogdHgpIC8gZGV0ZXJtaW5hbnQ7XG4gICAgeE9yaWdpbiA9IHg7XG4gICAgeU9yaWdpbiA9IHk7IC8vIHRoZW9yeTogd2Ugb25seSBoYWQgdG8gZG8gdGhpcyBmb3Igc21vb3RoaW5nIGFuZCBpdCBhc3N1bWVzIHRoYXQgdGhlIHByZXZpb3VzIG9uZSB3YXMgbm90IG9yaWdpbklzQWJzb2x1dGUuXG4gIH1cblxuICBpZiAoc21vb3RoIHx8IHNtb290aCAhPT0gZmFsc2UgJiYgY2FjaGUuc21vb3RoKSB7XG4gICAgdHggPSB4T3JpZ2luIC0geE9yaWdpbk9sZDtcbiAgICB0eSA9IHlPcmlnaW4gLSB5T3JpZ2luT2xkO1xuICAgIGNhY2hlLnhPZmZzZXQgPSB4T2Zmc2V0T2xkICsgKHR4ICogYSArIHR5ICogYykgLSB0eDtcbiAgICBjYWNoZS55T2Zmc2V0ID0geU9mZnNldE9sZCArICh0eCAqIGIgKyB0eSAqIGQpIC0gdHk7XG4gIH0gZWxzZSB7XG4gICAgY2FjaGUueE9mZnNldCA9IGNhY2hlLnlPZmZzZXQgPSAwO1xuICB9XG5cbiAgY2FjaGUueE9yaWdpbiA9IHhPcmlnaW47XG4gIGNhY2hlLnlPcmlnaW4gPSB5T3JpZ2luO1xuICBjYWNoZS5zbW9vdGggPSAhIXNtb290aDtcbiAgY2FjaGUub3JpZ2luID0gb3JpZ2luO1xuICBjYWNoZS5vcmlnaW5Jc0Fic29sdXRlID0gISFvcmlnaW5Jc0Fic29sdXRlO1xuICB0YXJnZXQuc3R5bGVbX3RyYW5zZm9ybU9yaWdpblByb3BdID0gXCIwcHggMHB4XCI7IC8vb3RoZXJ3aXNlLCBpZiBzb21lb25lIHNldHMgIGFuIG9yaWdpbiB2aWEgQ1NTLCBpdCB3aWxsIGxpa2VseSBpbnRlcmZlcmUgd2l0aCB0aGUgU1ZHIHRyYW5zZm9ybSBhdHRyaWJ1dGUgb25lcyAoYmVjYXVzZSByZW1lbWJlciwgd2UncmUgYmFraW5nIHRoZSBvcmlnaW4gaW50byB0aGUgbWF0cml4KCkgdmFsdWUpLlxuXG4gIGlmIChwbHVnaW5Ub0FkZFByb3BUd2VlbnNUbykge1xuICAgIF9hZGROb25Ud2VlbmluZ1BUKHBsdWdpblRvQWRkUHJvcFR3ZWVuc1RvLCBjYWNoZSwgXCJ4T3JpZ2luXCIsIHhPcmlnaW5PbGQsIHhPcmlnaW4pO1xuXG4gICAgX2FkZE5vblR3ZWVuaW5nUFQocGx1Z2luVG9BZGRQcm9wVHdlZW5zVG8sIGNhY2hlLCBcInlPcmlnaW5cIiwgeU9yaWdpbk9sZCwgeU9yaWdpbik7XG5cbiAgICBfYWRkTm9uVHdlZW5pbmdQVChwbHVnaW5Ub0FkZFByb3BUd2VlbnNUbywgY2FjaGUsIFwieE9mZnNldFwiLCB4T2Zmc2V0T2xkLCBjYWNoZS54T2Zmc2V0KTtcblxuICAgIF9hZGROb25Ud2VlbmluZ1BUKHBsdWdpblRvQWRkUHJvcFR3ZWVuc1RvLCBjYWNoZSwgXCJ5T2Zmc2V0XCIsIHlPZmZzZXRPbGQsIGNhY2hlLnlPZmZzZXQpO1xuICB9XG5cbiAgdGFyZ2V0LnNldEF0dHJpYnV0ZShcImRhdGEtc3ZnLW9yaWdpblwiLCB4T3JpZ2luICsgXCIgXCIgKyB5T3JpZ2luKTtcbn0sXG4gICAgX3BhcnNlVHJhbnNmb3JtID0gZnVuY3Rpb24gX3BhcnNlVHJhbnNmb3JtKHRhcmdldCwgdW5jYWNoZSkge1xuICB2YXIgY2FjaGUgPSB0YXJnZXQuX2dzYXAgfHwgbmV3IEdTQ2FjaGUodGFyZ2V0KTtcblxuICBpZiAoXCJ4XCIgaW4gY2FjaGUgJiYgIXVuY2FjaGUgJiYgIWNhY2hlLnVuY2FjaGUpIHtcbiAgICByZXR1cm4gY2FjaGU7XG4gIH1cblxuICB2YXIgc3R5bGUgPSB0YXJnZXQuc3R5bGUsXG4gICAgICBpbnZlcnRlZFNjYWxlWCA9IGNhY2hlLnNjYWxlWCA8IDAsXG4gICAgICBweCA9IFwicHhcIixcbiAgICAgIGRlZyA9IFwiZGVnXCIsXG4gICAgICBjcyA9IGdldENvbXB1dGVkU3R5bGUodGFyZ2V0KSxcbiAgICAgIG9yaWdpbiA9IF9nZXRDb21wdXRlZFByb3BlcnR5KHRhcmdldCwgX3RyYW5zZm9ybU9yaWdpblByb3ApIHx8IFwiMFwiLFxuICAgICAgeCxcbiAgICAgIHksXG4gICAgICB6LFxuICAgICAgc2NhbGVYLFxuICAgICAgc2NhbGVZLFxuICAgICAgcm90YXRpb24sXG4gICAgICByb3RhdGlvblgsXG4gICAgICByb3RhdGlvblksXG4gICAgICBza2V3WCxcbiAgICAgIHNrZXdZLFxuICAgICAgcGVyc3BlY3RpdmUsXG4gICAgICB4T3JpZ2luLFxuICAgICAgeU9yaWdpbixcbiAgICAgIG1hdHJpeCxcbiAgICAgIGFuZ2xlLFxuICAgICAgY29zLFxuICAgICAgc2luLFxuICAgICAgYSxcbiAgICAgIGIsXG4gICAgICBjLFxuICAgICAgZCxcbiAgICAgIGExMixcbiAgICAgIGEyMixcbiAgICAgIHQxLFxuICAgICAgdDIsXG4gICAgICB0MyxcbiAgICAgIGExMyxcbiAgICAgIGEyMyxcbiAgICAgIGEzMyxcbiAgICAgIGE0MixcbiAgICAgIGE0MyxcbiAgICAgIGEzMjtcbiAgeCA9IHkgPSB6ID0gcm90YXRpb24gPSByb3RhdGlvblggPSByb3RhdGlvblkgPSBza2V3WCA9IHNrZXdZID0gcGVyc3BlY3RpdmUgPSAwO1xuICBzY2FsZVggPSBzY2FsZVkgPSAxO1xuICBjYWNoZS5zdmcgPSAhISh0YXJnZXQuZ2V0Q1RNICYmIF9pc1NWRyh0YXJnZXQpKTtcblxuICBpZiAoY3MudHJhbnNsYXRlKSB7XG4gICAgLy8gYWNjb21tb2RhdGUgaW5kZXBlbmRlbnQgdHJhbnNmb3JtcyBieSBjb21iaW5pbmcgdGhlbSBpbnRvIG5vcm1hbCBvbmVzLlxuICAgIGlmIChjcy50cmFuc2xhdGUgIT09IFwibm9uZVwiIHx8IGNzLnNjYWxlICE9PSBcIm5vbmVcIiB8fCBjcy5yb3RhdGUgIT09IFwibm9uZVwiKSB7XG4gICAgICBzdHlsZVtfdHJhbnNmb3JtUHJvcF0gPSAoY3MudHJhbnNsYXRlICE9PSBcIm5vbmVcIiA/IFwidHJhbnNsYXRlM2QoXCIgKyAoY3MudHJhbnNsYXRlICsgXCIgMCAwXCIpLnNwbGl0KFwiIFwiKS5zbGljZSgwLCAzKS5qb2luKFwiLCBcIikgKyBcIikgXCIgOiBcIlwiKSArIChjcy5yb3RhdGUgIT09IFwibm9uZVwiID8gXCJyb3RhdGUoXCIgKyBjcy5yb3RhdGUgKyBcIikgXCIgOiBcIlwiKSArIChjcy5zY2FsZSAhPT0gXCJub25lXCIgPyBcInNjYWxlKFwiICsgY3Muc2NhbGUuc3BsaXQoXCIgXCIpLmpvaW4oXCIsXCIpICsgXCIpIFwiIDogXCJcIikgKyAoY3NbX3RyYW5zZm9ybVByb3BdICE9PSBcIm5vbmVcIiA/IGNzW190cmFuc2Zvcm1Qcm9wXSA6IFwiXCIpO1xuICAgIH1cblxuICAgIHN0eWxlLnNjYWxlID0gc3R5bGUucm90YXRlID0gc3R5bGUudHJhbnNsYXRlID0gXCJub25lXCI7XG4gIH1cblxuICBtYXRyaXggPSBfZ2V0TWF0cml4KHRhcmdldCwgY2FjaGUuc3ZnKTtcblxuICBpZiAoY2FjaGUuc3ZnKSB7XG4gICAgaWYgKGNhY2hlLnVuY2FjaGUpIHtcbiAgICAgIC8vIGlmIGNhY2hlLnVuY2FjaGUgaXMgdHJ1ZSAoYW5kIG1heWJlIGlmIG9yaWdpbiBpcyAwLDApLCB3ZSBuZWVkIHRvIHNldCBlbGVtZW50LnN0eWxlLnRyYW5zZm9ybU9yaWdpbiA9IChjYWNoZS54T3JpZ2luIC0gYmJveC54KSArIFwicHggXCIgKyAoY2FjaGUueU9yaWdpbiAtIGJib3gueSkgKyBcInB4XCIuIFByZXZpb3VzbHkgd2UgbGV0IHRoZSBkYXRhLXN2Zy1vcmlnaW4gc3RheSBpbnN0ZWFkLCBidXQgd2hlbiBpbnRyb2R1Y2luZyByZXZlcnQoKSwgaXQgY29tcGxpY2F0ZWQgdGhpbmdzLlxuICAgICAgdDIgPSB0YXJnZXQuZ2V0QkJveCgpO1xuICAgICAgb3JpZ2luID0gY2FjaGUueE9yaWdpbiAtIHQyLnggKyBcInB4IFwiICsgKGNhY2hlLnlPcmlnaW4gLSB0Mi55KSArIFwicHhcIjtcbiAgICAgIHQxID0gXCJcIjtcbiAgICB9IGVsc2Uge1xuICAgICAgdDEgPSAhdW5jYWNoZSAmJiB0YXJnZXQuZ2V0QXR0cmlidXRlKFwiZGF0YS1zdmctb3JpZ2luXCIpOyAvLyAgUmVtZW1iZXIsIHRvIHdvcmsgYXJvdW5kIGJyb3dzZXIgaW5jb25zaXN0ZW5jaWVzIHdlIGFsd2F5cyBmb3JjZSBTVkcgZWxlbWVudHMnIHRyYW5zZm9ybU9yaWdpbiB0byAwLDAgYW5kIG9mZnNldCB0aGUgdHJhbnNsYXRpb24gYWNjb3JkaW5nbHkuXG4gICAgfVxuXG4gICAgX2FwcGx5U1ZHT3JpZ2luKHRhcmdldCwgdDEgfHwgb3JpZ2luLCAhIXQxIHx8IGNhY2hlLm9yaWdpbklzQWJzb2x1dGUsIGNhY2hlLnNtb290aCAhPT0gZmFsc2UsIG1hdHJpeCk7XG4gIH1cblxuICB4T3JpZ2luID0gY2FjaGUueE9yaWdpbiB8fCAwO1xuICB5T3JpZ2luID0gY2FjaGUueU9yaWdpbiB8fCAwO1xuXG4gIGlmIChtYXRyaXggIT09IF9pZGVudGl0eTJETWF0cml4KSB7XG4gICAgYSA9IG1hdHJpeFswXTsgLy9hMTFcblxuICAgIGIgPSBtYXRyaXhbMV07IC8vYTIxXG5cbiAgICBjID0gbWF0cml4WzJdOyAvL2EzMVxuXG4gICAgZCA9IG1hdHJpeFszXTsgLy9hNDFcblxuICAgIHggPSBhMTIgPSBtYXRyaXhbNF07XG4gICAgeSA9IGEyMiA9IG1hdHJpeFs1XTsgLy8yRCBtYXRyaXhcblxuICAgIGlmIChtYXRyaXgubGVuZ3RoID09PSA2KSB7XG4gICAgICBzY2FsZVggPSBNYXRoLnNxcnQoYSAqIGEgKyBiICogYik7XG4gICAgICBzY2FsZVkgPSBNYXRoLnNxcnQoZCAqIGQgKyBjICogYyk7XG4gICAgICByb3RhdGlvbiA9IGEgfHwgYiA/IF9hdGFuMihiLCBhKSAqIF9SQUQyREVHIDogMDsgLy9ub3RlOiBpZiBzY2FsZVggaXMgMCwgd2UgY2Fubm90IGFjY3VyYXRlbHkgbWVhc3VyZSByb3RhdGlvbi4gU2FtZSBmb3Igc2tld1ggd2l0aCBhIHNjYWxlWSBvZiAwLiBUaGVyZWZvcmUsIHdlIGRlZmF1bHQgdG8gdGhlIHByZXZpb3VzbHkgcmVjb3JkZWQgdmFsdWUgKG9yIHplcm8gaWYgdGhhdCBkb2Vzbid0IGV4aXN0KS5cblxuICAgICAgc2tld1ggPSBjIHx8IGQgPyBfYXRhbjIoYywgZCkgKiBfUkFEMkRFRyArIHJvdGF0aW9uIDogMDtcbiAgICAgIHNrZXdYICYmIChzY2FsZVkgKj0gTWF0aC5hYnMoTWF0aC5jb3Moc2tld1ggKiBfREVHMlJBRCkpKTtcblxuICAgICAgaWYgKGNhY2hlLnN2Zykge1xuICAgICAgICB4IC09IHhPcmlnaW4gLSAoeE9yaWdpbiAqIGEgKyB5T3JpZ2luICogYyk7XG4gICAgICAgIHkgLT0geU9yaWdpbiAtICh4T3JpZ2luICogYiArIHlPcmlnaW4gKiBkKTtcbiAgICAgIH0gLy8zRCBtYXRyaXhcblxuICAgIH0gZWxzZSB7XG4gICAgICBhMzIgPSBtYXRyaXhbNl07XG4gICAgICBhNDIgPSBtYXRyaXhbN107XG4gICAgICBhMTMgPSBtYXRyaXhbOF07XG4gICAgICBhMjMgPSBtYXRyaXhbOV07XG4gICAgICBhMzMgPSBtYXRyaXhbMTBdO1xuICAgICAgYTQzID0gbWF0cml4WzExXTtcbiAgICAgIHggPSBtYXRyaXhbMTJdO1xuICAgICAgeSA9IG1hdHJpeFsxM107XG4gICAgICB6ID0gbWF0cml4WzE0XTtcbiAgICAgIGFuZ2xlID0gX2F0YW4yKGEzMiwgYTMzKTtcbiAgICAgIHJvdGF0aW9uWCA9IGFuZ2xlICogX1JBRDJERUc7IC8vcm90YXRpb25YXG5cbiAgICAgIGlmIChhbmdsZSkge1xuICAgICAgICBjb3MgPSBNYXRoLmNvcygtYW5nbGUpO1xuICAgICAgICBzaW4gPSBNYXRoLnNpbigtYW5nbGUpO1xuICAgICAgICB0MSA9IGExMiAqIGNvcyArIGExMyAqIHNpbjtcbiAgICAgICAgdDIgPSBhMjIgKiBjb3MgKyBhMjMgKiBzaW47XG4gICAgICAgIHQzID0gYTMyICogY29zICsgYTMzICogc2luO1xuICAgICAgICBhMTMgPSBhMTIgKiAtc2luICsgYTEzICogY29zO1xuICAgICAgICBhMjMgPSBhMjIgKiAtc2luICsgYTIzICogY29zO1xuICAgICAgICBhMzMgPSBhMzIgKiAtc2luICsgYTMzICogY29zO1xuICAgICAgICBhNDMgPSBhNDIgKiAtc2luICsgYTQzICogY29zO1xuICAgICAgICBhMTIgPSB0MTtcbiAgICAgICAgYTIyID0gdDI7XG4gICAgICAgIGEzMiA9IHQzO1xuICAgICAgfSAvL3JvdGF0aW9uWVxuXG5cbiAgICAgIGFuZ2xlID0gX2F0YW4yKC1jLCBhMzMpO1xuICAgICAgcm90YXRpb25ZID0gYW5nbGUgKiBfUkFEMkRFRztcblxuICAgICAgaWYgKGFuZ2xlKSB7XG4gICAgICAgIGNvcyA9IE1hdGguY29zKC1hbmdsZSk7XG4gICAgICAgIHNpbiA9IE1hdGguc2luKC1hbmdsZSk7XG4gICAgICAgIHQxID0gYSAqIGNvcyAtIGExMyAqIHNpbjtcbiAgICAgICAgdDIgPSBiICogY29zIC0gYTIzICogc2luO1xuICAgICAgICB0MyA9IGMgKiBjb3MgLSBhMzMgKiBzaW47XG4gICAgICAgIGE0MyA9IGQgKiBzaW4gKyBhNDMgKiBjb3M7XG4gICAgICAgIGEgPSB0MTtcbiAgICAgICAgYiA9IHQyO1xuICAgICAgICBjID0gdDM7XG4gICAgICB9IC8vcm90YXRpb25aXG5cblxuICAgICAgYW5nbGUgPSBfYXRhbjIoYiwgYSk7XG4gICAgICByb3RhdGlvbiA9IGFuZ2xlICogX1JBRDJERUc7XG5cbiAgICAgIGlmIChhbmdsZSkge1xuICAgICAgICBjb3MgPSBNYXRoLmNvcyhhbmdsZSk7XG4gICAgICAgIHNpbiA9IE1hdGguc2luKGFuZ2xlKTtcbiAgICAgICAgdDEgPSBhICogY29zICsgYiAqIHNpbjtcbiAgICAgICAgdDIgPSBhMTIgKiBjb3MgKyBhMjIgKiBzaW47XG4gICAgICAgIGIgPSBiICogY29zIC0gYSAqIHNpbjtcbiAgICAgICAgYTIyID0gYTIyICogY29zIC0gYTEyICogc2luO1xuICAgICAgICBhID0gdDE7XG4gICAgICAgIGExMiA9IHQyO1xuICAgICAgfVxuXG4gICAgICBpZiAocm90YXRpb25YICYmIE1hdGguYWJzKHJvdGF0aW9uWCkgKyBNYXRoLmFicyhyb3RhdGlvbikgPiAzNTkuOSkge1xuICAgICAgICAvL3doZW4gcm90YXRpb25ZIGlzIHNldCwgaXQgd2lsbCBvZnRlbiBiZSBwYXJzZWQgYXMgMTgwIGRlZ3JlZXMgZGlmZmVyZW50IHRoYW4gaXQgc2hvdWxkIGJlLCBhbmQgcm90YXRpb25YIGFuZCByb3RhdGlvbiBib3RoIGJlaW5nIDE4MCAoaXQgbG9va3MgdGhlIHNhbWUpLCBzbyB3ZSBhZGp1c3QgZm9yIHRoYXQgaGVyZS5cbiAgICAgICAgcm90YXRpb25YID0gcm90YXRpb24gPSAwO1xuICAgICAgICByb3RhdGlvblkgPSAxODAgLSByb3RhdGlvblk7XG4gICAgICB9XG5cbiAgICAgIHNjYWxlWCA9IF9yb3VuZChNYXRoLnNxcnQoYSAqIGEgKyBiICogYiArIGMgKiBjKSk7XG4gICAgICBzY2FsZVkgPSBfcm91bmQoTWF0aC5zcXJ0KGEyMiAqIGEyMiArIGEzMiAqIGEzMikpO1xuICAgICAgYW5nbGUgPSBfYXRhbjIoYTEyLCBhMjIpO1xuICAgICAgc2tld1ggPSBNYXRoLmFicyhhbmdsZSkgPiAwLjAwMDIgPyBhbmdsZSAqIF9SQUQyREVHIDogMDtcbiAgICAgIHBlcnNwZWN0aXZlID0gYTQzID8gMSAvIChhNDMgPCAwID8gLWE0MyA6IGE0MykgOiAwO1xuICAgIH1cblxuICAgIGlmIChjYWNoZS5zdmcpIHtcbiAgICAgIC8vc2Vuc2UgaWYgdGhlcmUgYXJlIENTUyB0cmFuc2Zvcm1zIGFwcGxpZWQgb24gYW4gU1ZHIGVsZW1lbnQgaW4gd2hpY2ggY2FzZSB3ZSBtdXN0IG92ZXJ3cml0ZSB0aGVtIHdoZW4gcmVuZGVyaW5nLiBUaGUgdHJhbnNmb3JtIGF0dHJpYnV0ZSBpcyBtb3JlIHJlbGlhYmxlIGNyb3NzLWJyb3dzZXIsIGJ1dCB3ZSBjYW4ndCBqdXN0IHJlbW92ZSB0aGUgQ1NTIG9uZXMgYmVjYXVzZSB0aGV5IG1heSBiZSBhcHBsaWVkIGluIGEgQ1NTIHJ1bGUgc29tZXdoZXJlIChub3QganVzdCBpbmxpbmUpLlxuICAgICAgdDEgPSB0YXJnZXQuZ2V0QXR0cmlidXRlKFwidHJhbnNmb3JtXCIpO1xuICAgICAgY2FjaGUuZm9yY2VDU1MgPSB0YXJnZXQuc2V0QXR0cmlidXRlKFwidHJhbnNmb3JtXCIsIFwiXCIpIHx8ICFfaXNOdWxsVHJhbnNmb3JtKF9nZXRDb21wdXRlZFByb3BlcnR5KHRhcmdldCwgX3RyYW5zZm9ybVByb3ApKTtcbiAgICAgIHQxICYmIHRhcmdldC5zZXRBdHRyaWJ1dGUoXCJ0cmFuc2Zvcm1cIiwgdDEpO1xuICAgIH1cbiAgfVxuXG4gIGlmIChNYXRoLmFicyhza2V3WCkgPiA5MCAmJiBNYXRoLmFicyhza2V3WCkgPCAyNzApIHtcbiAgICBpZiAoaW52ZXJ0ZWRTY2FsZVgpIHtcbiAgICAgIHNjYWxlWCAqPSAtMTtcbiAgICAgIHNrZXdYICs9IHJvdGF0aW9uIDw9IDAgPyAxODAgOiAtMTgwO1xuICAgICAgcm90YXRpb24gKz0gcm90YXRpb24gPD0gMCA/IDE4MCA6IC0xODA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHNjYWxlWSAqPSAtMTtcbiAgICAgIHNrZXdYICs9IHNrZXdYIDw9IDAgPyAxODAgOiAtMTgwO1xuICAgIH1cbiAgfVxuXG4gIHVuY2FjaGUgPSB1bmNhY2hlIHx8IGNhY2hlLnVuY2FjaGU7XG4gIGNhY2hlLnggPSB4IC0gKChjYWNoZS54UGVyY2VudCA9IHggJiYgKCF1bmNhY2hlICYmIGNhY2hlLnhQZXJjZW50IHx8IChNYXRoLnJvdW5kKHRhcmdldC5vZmZzZXRXaWR0aCAvIDIpID09PSBNYXRoLnJvdW5kKC14KSA/IC01MCA6IDApKSkgPyB0YXJnZXQub2Zmc2V0V2lkdGggKiBjYWNoZS54UGVyY2VudCAvIDEwMCA6IDApICsgcHg7XG4gIGNhY2hlLnkgPSB5IC0gKChjYWNoZS55UGVyY2VudCA9IHkgJiYgKCF1bmNhY2hlICYmIGNhY2hlLnlQZXJjZW50IHx8IChNYXRoLnJvdW5kKHRhcmdldC5vZmZzZXRIZWlnaHQgLyAyKSA9PT0gTWF0aC5yb3VuZCgteSkgPyAtNTAgOiAwKSkpID8gdGFyZ2V0Lm9mZnNldEhlaWdodCAqIGNhY2hlLnlQZXJjZW50IC8gMTAwIDogMCkgKyBweDtcbiAgY2FjaGUueiA9IHogKyBweDtcbiAgY2FjaGUuc2NhbGVYID0gX3JvdW5kKHNjYWxlWCk7XG4gIGNhY2hlLnNjYWxlWSA9IF9yb3VuZChzY2FsZVkpO1xuICBjYWNoZS5yb3RhdGlvbiA9IF9yb3VuZChyb3RhdGlvbikgKyBkZWc7XG4gIGNhY2hlLnJvdGF0aW9uWCA9IF9yb3VuZChyb3RhdGlvblgpICsgZGVnO1xuICBjYWNoZS5yb3RhdGlvblkgPSBfcm91bmQocm90YXRpb25ZKSArIGRlZztcbiAgY2FjaGUuc2tld1ggPSBza2V3WCArIGRlZztcbiAgY2FjaGUuc2tld1kgPSBza2V3WSArIGRlZztcbiAgY2FjaGUudHJhbnNmb3JtUGVyc3BlY3RpdmUgPSBwZXJzcGVjdGl2ZSArIHB4O1xuXG4gIGlmIChjYWNoZS56T3JpZ2luID0gcGFyc2VGbG9hdChvcmlnaW4uc3BsaXQoXCIgXCIpWzJdKSB8fCAhdW5jYWNoZSAmJiBjYWNoZS56T3JpZ2luIHx8IDApIHtcbiAgICBzdHlsZVtfdHJhbnNmb3JtT3JpZ2luUHJvcF0gPSBfZmlyc3RUd29Pbmx5KG9yaWdpbik7XG4gIH1cblxuICBjYWNoZS54T2Zmc2V0ID0gY2FjaGUueU9mZnNldCA9IDA7XG4gIGNhY2hlLmZvcmNlM0QgPSBfY29uZmlnLmZvcmNlM0Q7XG4gIGNhY2hlLnJlbmRlclRyYW5zZm9ybSA9IGNhY2hlLnN2ZyA/IF9yZW5kZXJTVkdUcmFuc2Zvcm1zIDogX3N1cHBvcnRzM0QgPyBfcmVuZGVyQ1NTVHJhbnNmb3JtcyA6IF9yZW5kZXJOb24zRFRyYW5zZm9ybXM7XG4gIGNhY2hlLnVuY2FjaGUgPSAwO1xuICByZXR1cm4gY2FjaGU7XG59LFxuICAgIF9maXJzdFR3b09ubHkgPSBmdW5jdGlvbiBfZmlyc3RUd29Pbmx5KHZhbHVlKSB7XG4gIHJldHVybiAodmFsdWUgPSB2YWx1ZS5zcGxpdChcIiBcIikpWzBdICsgXCIgXCIgKyB2YWx1ZVsxXTtcbn0sXG4gICAgLy9mb3IgaGFuZGxpbmcgdHJhbnNmb3JtT3JpZ2luIHZhbHVlcywgc3RyaXBwaW5nIG91dCB0aGUgM3JkIGRpbWVuc2lvblxuX2FkZFB4VHJhbnNsYXRlID0gZnVuY3Rpb24gX2FkZFB4VHJhbnNsYXRlKHRhcmdldCwgc3RhcnQsIHZhbHVlKSB7XG4gIHZhciB1bml0ID0gZ2V0VW5pdChzdGFydCk7XG4gIHJldHVybiBfcm91bmQocGFyc2VGbG9hdChzdGFydCkgKyBwYXJzZUZsb2F0KF9jb252ZXJ0VG9Vbml0KHRhcmdldCwgXCJ4XCIsIHZhbHVlICsgXCJweFwiLCB1bml0KSkpICsgdW5pdDtcbn0sXG4gICAgX3JlbmRlck5vbjNEVHJhbnNmb3JtcyA9IGZ1bmN0aW9uIF9yZW5kZXJOb24zRFRyYW5zZm9ybXMocmF0aW8sIGNhY2hlKSB7XG4gIGNhY2hlLnogPSBcIjBweFwiO1xuICBjYWNoZS5yb3RhdGlvblkgPSBjYWNoZS5yb3RhdGlvblggPSBcIjBkZWdcIjtcbiAgY2FjaGUuZm9yY2UzRCA9IDA7XG5cbiAgX3JlbmRlckNTU1RyYW5zZm9ybXMocmF0aW8sIGNhY2hlKTtcbn0sXG4gICAgX3plcm9EZWcgPSBcIjBkZWdcIixcbiAgICBfemVyb1B4ID0gXCIwcHhcIixcbiAgICBfZW5kUGFyZW50aGVzaXMgPSBcIikgXCIsXG4gICAgX3JlbmRlckNTU1RyYW5zZm9ybXMgPSBmdW5jdGlvbiBfcmVuZGVyQ1NTVHJhbnNmb3JtcyhyYXRpbywgY2FjaGUpIHtcbiAgdmFyIF9yZWYgPSBjYWNoZSB8fCB0aGlzLFxuICAgICAgeFBlcmNlbnQgPSBfcmVmLnhQZXJjZW50LFxuICAgICAgeVBlcmNlbnQgPSBfcmVmLnlQZXJjZW50LFxuICAgICAgeCA9IF9yZWYueCxcbiAgICAgIHkgPSBfcmVmLnksXG4gICAgICB6ID0gX3JlZi56LFxuICAgICAgcm90YXRpb24gPSBfcmVmLnJvdGF0aW9uLFxuICAgICAgcm90YXRpb25ZID0gX3JlZi5yb3RhdGlvblksXG4gICAgICByb3RhdGlvblggPSBfcmVmLnJvdGF0aW9uWCxcbiAgICAgIHNrZXdYID0gX3JlZi5za2V3WCxcbiAgICAgIHNrZXdZID0gX3JlZi5za2V3WSxcbiAgICAgIHNjYWxlWCA9IF9yZWYuc2NhbGVYLFxuICAgICAgc2NhbGVZID0gX3JlZi5zY2FsZVksXG4gICAgICB0cmFuc2Zvcm1QZXJzcGVjdGl2ZSA9IF9yZWYudHJhbnNmb3JtUGVyc3BlY3RpdmUsXG4gICAgICBmb3JjZTNEID0gX3JlZi5mb3JjZTNELFxuICAgICAgdGFyZ2V0ID0gX3JlZi50YXJnZXQsXG4gICAgICB6T3JpZ2luID0gX3JlZi56T3JpZ2luLFxuICAgICAgdHJhbnNmb3JtcyA9IFwiXCIsXG4gICAgICB1c2UzRCA9IGZvcmNlM0QgPT09IFwiYXV0b1wiICYmIHJhdGlvICYmIHJhdGlvICE9PSAxIHx8IGZvcmNlM0QgPT09IHRydWU7IC8vIFNhZmFyaSBoYXMgYSBidWcgdGhhdCBjYXVzZXMgaXQgbm90IHRvIHJlbmRlciAzRCB0cmFuc2Zvcm0tb3JpZ2luIHZhbHVlcyBwcm9wZXJseSwgc28gd2UgZm9yY2UgdGhlIHogb3JpZ2luIHRvIDAsIHJlY29yZCBpdCBpbiB0aGUgY2FjaGUsIGFuZCB0aGVuIGRvIHRoZSBtYXRoIGhlcmUgdG8gb2Zmc2V0IHRoZSB0cmFuc2xhdGUgdmFsdWVzIGFjY29yZGluZ2x5IChiYXNpY2FsbHkgZG8gdGhlIDNEIHRyYW5zZm9ybS1vcmlnaW4gcGFydCBtYW51YWxseSlcblxuXG4gIGlmICh6T3JpZ2luICYmIChyb3RhdGlvblggIT09IF96ZXJvRGVnIHx8IHJvdGF0aW9uWSAhPT0gX3plcm9EZWcpKSB7XG4gICAgdmFyIGFuZ2xlID0gcGFyc2VGbG9hdChyb3RhdGlvblkpICogX0RFRzJSQUQsXG4gICAgICAgIGExMyA9IE1hdGguc2luKGFuZ2xlKSxcbiAgICAgICAgYTMzID0gTWF0aC5jb3MoYW5nbGUpLFxuICAgICAgICBjb3M7XG5cbiAgICBhbmdsZSA9IHBhcnNlRmxvYXQocm90YXRpb25YKSAqIF9ERUcyUkFEO1xuICAgIGNvcyA9IE1hdGguY29zKGFuZ2xlKTtcbiAgICB4ID0gX2FkZFB4VHJhbnNsYXRlKHRhcmdldCwgeCwgYTEzICogY29zICogLXpPcmlnaW4pO1xuICAgIHkgPSBfYWRkUHhUcmFuc2xhdGUodGFyZ2V0LCB5LCAtTWF0aC5zaW4oYW5nbGUpICogLXpPcmlnaW4pO1xuICAgIHogPSBfYWRkUHhUcmFuc2xhdGUodGFyZ2V0LCB6LCBhMzMgKiBjb3MgKiAtek9yaWdpbiArIHpPcmlnaW4pO1xuICB9XG5cbiAgaWYgKHRyYW5zZm9ybVBlcnNwZWN0aXZlICE9PSBfemVyb1B4KSB7XG4gICAgdHJhbnNmb3JtcyArPSBcInBlcnNwZWN0aXZlKFwiICsgdHJhbnNmb3JtUGVyc3BlY3RpdmUgKyBfZW5kUGFyZW50aGVzaXM7XG4gIH1cblxuICBpZiAoeFBlcmNlbnQgfHwgeVBlcmNlbnQpIHtcbiAgICB0cmFuc2Zvcm1zICs9IFwidHJhbnNsYXRlKFwiICsgeFBlcmNlbnQgKyBcIiUsIFwiICsgeVBlcmNlbnQgKyBcIiUpIFwiO1xuICB9XG5cbiAgaWYgKHVzZTNEIHx8IHggIT09IF96ZXJvUHggfHwgeSAhPT0gX3plcm9QeCB8fCB6ICE9PSBfemVyb1B4KSB7XG4gICAgdHJhbnNmb3JtcyArPSB6ICE9PSBfemVyb1B4IHx8IHVzZTNEID8gXCJ0cmFuc2xhdGUzZChcIiArIHggKyBcIiwgXCIgKyB5ICsgXCIsIFwiICsgeiArIFwiKSBcIiA6IFwidHJhbnNsYXRlKFwiICsgeCArIFwiLCBcIiArIHkgKyBfZW5kUGFyZW50aGVzaXM7XG4gIH1cblxuICBpZiAocm90YXRpb24gIT09IF96ZXJvRGVnKSB7XG4gICAgdHJhbnNmb3JtcyArPSBcInJvdGF0ZShcIiArIHJvdGF0aW9uICsgX2VuZFBhcmVudGhlc2lzO1xuICB9XG5cbiAgaWYgKHJvdGF0aW9uWSAhPT0gX3plcm9EZWcpIHtcbiAgICB0cmFuc2Zvcm1zICs9IFwicm90YXRlWShcIiArIHJvdGF0aW9uWSArIF9lbmRQYXJlbnRoZXNpcztcbiAgfVxuXG4gIGlmIChyb3RhdGlvblggIT09IF96ZXJvRGVnKSB7XG4gICAgdHJhbnNmb3JtcyArPSBcInJvdGF0ZVgoXCIgKyByb3RhdGlvblggKyBfZW5kUGFyZW50aGVzaXM7XG4gIH1cblxuICBpZiAoc2tld1ggIT09IF96ZXJvRGVnIHx8IHNrZXdZICE9PSBfemVyb0RlZykge1xuICAgIHRyYW5zZm9ybXMgKz0gXCJza2V3KFwiICsgc2tld1ggKyBcIiwgXCIgKyBza2V3WSArIF9lbmRQYXJlbnRoZXNpcztcbiAgfVxuXG4gIGlmIChzY2FsZVggIT09IDEgfHwgc2NhbGVZICE9PSAxKSB7XG4gICAgdHJhbnNmb3JtcyArPSBcInNjYWxlKFwiICsgc2NhbGVYICsgXCIsIFwiICsgc2NhbGVZICsgX2VuZFBhcmVudGhlc2lzO1xuICB9XG5cbiAgdGFyZ2V0LnN0eWxlW190cmFuc2Zvcm1Qcm9wXSA9IHRyYW5zZm9ybXMgfHwgXCJ0cmFuc2xhdGUoMCwgMClcIjtcbn0sXG4gICAgX3JlbmRlclNWR1RyYW5zZm9ybXMgPSBmdW5jdGlvbiBfcmVuZGVyU1ZHVHJhbnNmb3JtcyhyYXRpbywgY2FjaGUpIHtcbiAgdmFyIF9yZWYyID0gY2FjaGUgfHwgdGhpcyxcbiAgICAgIHhQZXJjZW50ID0gX3JlZjIueFBlcmNlbnQsXG4gICAgICB5UGVyY2VudCA9IF9yZWYyLnlQZXJjZW50LFxuICAgICAgeCA9IF9yZWYyLngsXG4gICAgICB5ID0gX3JlZjIueSxcbiAgICAgIHJvdGF0aW9uID0gX3JlZjIucm90YXRpb24sXG4gICAgICBza2V3WCA9IF9yZWYyLnNrZXdYLFxuICAgICAgc2tld1kgPSBfcmVmMi5za2V3WSxcbiAgICAgIHNjYWxlWCA9IF9yZWYyLnNjYWxlWCxcbiAgICAgIHNjYWxlWSA9IF9yZWYyLnNjYWxlWSxcbiAgICAgIHRhcmdldCA9IF9yZWYyLnRhcmdldCxcbiAgICAgIHhPcmlnaW4gPSBfcmVmMi54T3JpZ2luLFxuICAgICAgeU9yaWdpbiA9IF9yZWYyLnlPcmlnaW4sXG4gICAgICB4T2Zmc2V0ID0gX3JlZjIueE9mZnNldCxcbiAgICAgIHlPZmZzZXQgPSBfcmVmMi55T2Zmc2V0LFxuICAgICAgZm9yY2VDU1MgPSBfcmVmMi5mb3JjZUNTUyxcbiAgICAgIHR4ID0gcGFyc2VGbG9hdCh4KSxcbiAgICAgIHR5ID0gcGFyc2VGbG9hdCh5KSxcbiAgICAgIGExMSxcbiAgICAgIGEyMSxcbiAgICAgIGExMixcbiAgICAgIGEyMixcbiAgICAgIHRlbXA7XG5cbiAgcm90YXRpb24gPSBwYXJzZUZsb2F0KHJvdGF0aW9uKTtcbiAgc2tld1ggPSBwYXJzZUZsb2F0KHNrZXdYKTtcbiAgc2tld1kgPSBwYXJzZUZsb2F0KHNrZXdZKTtcblxuICBpZiAoc2tld1kpIHtcbiAgICAvL2ZvciBwZXJmb3JtYW5jZSByZWFzb25zLCB3ZSBjb21iaW5lIGFsbCBza2V3aW5nIGludG8gdGhlIHNrZXdYIGFuZCByb3RhdGlvbiB2YWx1ZXMuIFJlbWVtYmVyLCBhIHNrZXdZIG9mIDEwIGRlZ3JlZXMgbG9va3MgdGhlIHNhbWUgYXMgYSByb3RhdGlvbiBvZiAxMCBkZWdyZWVzIHBsdXMgYSBza2V3WCBvZiAxMCBkZWdyZWVzLlxuICAgIHNrZXdZID0gcGFyc2VGbG9hdChza2V3WSk7XG4gICAgc2tld1ggKz0gc2tld1k7XG4gICAgcm90YXRpb24gKz0gc2tld1k7XG4gIH1cblxuICBpZiAocm90YXRpb24gfHwgc2tld1gpIHtcbiAgICByb3RhdGlvbiAqPSBfREVHMlJBRDtcbiAgICBza2V3WCAqPSBfREVHMlJBRDtcbiAgICBhMTEgPSBNYXRoLmNvcyhyb3RhdGlvbikgKiBzY2FsZVg7XG4gICAgYTIxID0gTWF0aC5zaW4ocm90YXRpb24pICogc2NhbGVYO1xuICAgIGExMiA9IE1hdGguc2luKHJvdGF0aW9uIC0gc2tld1gpICogLXNjYWxlWTtcbiAgICBhMjIgPSBNYXRoLmNvcyhyb3RhdGlvbiAtIHNrZXdYKSAqIHNjYWxlWTtcblxuICAgIGlmIChza2V3WCkge1xuICAgICAgc2tld1kgKj0gX0RFRzJSQUQ7XG4gICAgICB0ZW1wID0gTWF0aC50YW4oc2tld1ggLSBza2V3WSk7XG4gICAgICB0ZW1wID0gTWF0aC5zcXJ0KDEgKyB0ZW1wICogdGVtcCk7XG4gICAgICBhMTIgKj0gdGVtcDtcbiAgICAgIGEyMiAqPSB0ZW1wO1xuXG4gICAgICBpZiAoc2tld1kpIHtcbiAgICAgICAgdGVtcCA9IE1hdGgudGFuKHNrZXdZKTtcbiAgICAgICAgdGVtcCA9IE1hdGguc3FydCgxICsgdGVtcCAqIHRlbXApO1xuICAgICAgICBhMTEgKj0gdGVtcDtcbiAgICAgICAgYTIxICo9IHRlbXA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgYTExID0gX3JvdW5kKGExMSk7XG4gICAgYTIxID0gX3JvdW5kKGEyMSk7XG4gICAgYTEyID0gX3JvdW5kKGExMik7XG4gICAgYTIyID0gX3JvdW5kKGEyMik7XG4gIH0gZWxzZSB7XG4gICAgYTExID0gc2NhbGVYO1xuICAgIGEyMiA9IHNjYWxlWTtcbiAgICBhMjEgPSBhMTIgPSAwO1xuICB9XG5cbiAgaWYgKHR4ICYmICF+KHggKyBcIlwiKS5pbmRleE9mKFwicHhcIikgfHwgdHkgJiYgIX4oeSArIFwiXCIpLmluZGV4T2YoXCJweFwiKSkge1xuICAgIHR4ID0gX2NvbnZlcnRUb1VuaXQodGFyZ2V0LCBcInhcIiwgeCwgXCJweFwiKTtcbiAgICB0eSA9IF9jb252ZXJ0VG9Vbml0KHRhcmdldCwgXCJ5XCIsIHksIFwicHhcIik7XG4gIH1cblxuICBpZiAoeE9yaWdpbiB8fCB5T3JpZ2luIHx8IHhPZmZzZXQgfHwgeU9mZnNldCkge1xuICAgIHR4ID0gX3JvdW5kKHR4ICsgeE9yaWdpbiAtICh4T3JpZ2luICogYTExICsgeU9yaWdpbiAqIGExMikgKyB4T2Zmc2V0KTtcbiAgICB0eSA9IF9yb3VuZCh0eSArIHlPcmlnaW4gLSAoeE9yaWdpbiAqIGEyMSArIHlPcmlnaW4gKiBhMjIpICsgeU9mZnNldCk7XG4gIH1cblxuICBpZiAoeFBlcmNlbnQgfHwgeVBlcmNlbnQpIHtcbiAgICAvL1RoZSBTVkcgc3BlYyBkb2Vzbid0IHN1cHBvcnQgcGVyY2VudGFnZS1iYXNlZCB0cmFuc2xhdGlvbiBpbiB0aGUgXCJ0cmFuc2Zvcm1cIiBhdHRyaWJ1dGUsIHNvIHdlIG1lcmdlIGl0IGludG8gdGhlIHRyYW5zbGF0aW9uIHRvIHNpbXVsYXRlIGl0LlxuICAgIHRlbXAgPSB0YXJnZXQuZ2V0QkJveCgpO1xuICAgIHR4ID0gX3JvdW5kKHR4ICsgeFBlcmNlbnQgLyAxMDAgKiB0ZW1wLndpZHRoKTtcbiAgICB0eSA9IF9yb3VuZCh0eSArIHlQZXJjZW50IC8gMTAwICogdGVtcC5oZWlnaHQpO1xuICB9XG5cbiAgdGVtcCA9IFwibWF0cml4KFwiICsgYTExICsgXCIsXCIgKyBhMjEgKyBcIixcIiArIGExMiArIFwiLFwiICsgYTIyICsgXCIsXCIgKyB0eCArIFwiLFwiICsgdHkgKyBcIilcIjtcbiAgdGFyZ2V0LnNldEF0dHJpYnV0ZShcInRyYW5zZm9ybVwiLCB0ZW1wKTtcbiAgZm9yY2VDU1MgJiYgKHRhcmdldC5zdHlsZVtfdHJhbnNmb3JtUHJvcF0gPSB0ZW1wKTsgLy9zb21lIGJyb3dzZXJzIHByaW9yaXRpemUgQ1NTIHRyYW5zZm9ybXMgb3ZlciB0aGUgdHJhbnNmb3JtIGF0dHJpYnV0ZS4gV2hlbiB3ZSBzZW5zZSB0aGF0IHRoZSB1c2VyIGhhcyBDU1MgdHJhbnNmb3JtcyBhcHBsaWVkLCB3ZSBtdXN0IG92ZXJ3cml0ZSB0aGVtIHRoaXMgd2F5IChvdGhlcndpc2Ugc29tZSBicm93c2VyIHNpbXBseSB3b24ndCByZW5kZXIgdGhlIHRyYW5zZm9ybSBhdHRyaWJ1dGUgY2hhbmdlcyEpXG59LFxuICAgIF9hZGRSb3RhdGlvbmFsUHJvcFR3ZWVuID0gZnVuY3Rpb24gX2FkZFJvdGF0aW9uYWxQcm9wVHdlZW4ocGx1Z2luLCB0YXJnZXQsIHByb3BlcnR5LCBzdGFydE51bSwgZW5kVmFsdWUpIHtcbiAgdmFyIGNhcCA9IDM2MCxcbiAgICAgIGlzU3RyaW5nID0gX2lzU3RyaW5nKGVuZFZhbHVlKSxcbiAgICAgIGVuZE51bSA9IHBhcnNlRmxvYXQoZW5kVmFsdWUpICogKGlzU3RyaW5nICYmIH5lbmRWYWx1ZS5pbmRleE9mKFwicmFkXCIpID8gX1JBRDJERUcgOiAxKSxcbiAgICAgIGNoYW5nZSA9IGVuZE51bSAtIHN0YXJ0TnVtLFxuICAgICAgZmluYWxWYWx1ZSA9IHN0YXJ0TnVtICsgY2hhbmdlICsgXCJkZWdcIixcbiAgICAgIGRpcmVjdGlvbixcbiAgICAgIHB0O1xuXG4gIGlmIChpc1N0cmluZykge1xuICAgIGRpcmVjdGlvbiA9IGVuZFZhbHVlLnNwbGl0KFwiX1wiKVsxXTtcblxuICAgIGlmIChkaXJlY3Rpb24gPT09IFwic2hvcnRcIikge1xuICAgICAgY2hhbmdlICU9IGNhcDtcblxuICAgICAgaWYgKGNoYW5nZSAhPT0gY2hhbmdlICUgKGNhcCAvIDIpKSB7XG4gICAgICAgIGNoYW5nZSArPSBjaGFuZ2UgPCAwID8gY2FwIDogLWNhcDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoZGlyZWN0aW9uID09PSBcImN3XCIgJiYgY2hhbmdlIDwgMCkge1xuICAgICAgY2hhbmdlID0gKGNoYW5nZSArIGNhcCAqIF9iaWdOdW0pICUgY2FwIC0gfn4oY2hhbmdlIC8gY2FwKSAqIGNhcDtcbiAgICB9IGVsc2UgaWYgKGRpcmVjdGlvbiA9PT0gXCJjY3dcIiAmJiBjaGFuZ2UgPiAwKSB7XG4gICAgICBjaGFuZ2UgPSAoY2hhbmdlIC0gY2FwICogX2JpZ051bSkgJSBjYXAgLSB+fihjaGFuZ2UgLyBjYXApICogY2FwO1xuICAgIH1cbiAgfVxuXG4gIHBsdWdpbi5fcHQgPSBwdCA9IG5ldyBQcm9wVHdlZW4ocGx1Z2luLl9wdCwgdGFyZ2V0LCBwcm9wZXJ0eSwgc3RhcnROdW0sIGNoYW5nZSwgX3JlbmRlclByb3BXaXRoRW5kKTtcbiAgcHQuZSA9IGZpbmFsVmFsdWU7XG4gIHB0LnUgPSBcImRlZ1wiO1xuXG4gIHBsdWdpbi5fcHJvcHMucHVzaChwcm9wZXJ0eSk7XG5cbiAgcmV0dXJuIHB0O1xufSxcbiAgICBfYXNzaWduID0gZnVuY3Rpb24gX2Fzc2lnbih0YXJnZXQsIHNvdXJjZSkge1xuICAvLyBJbnRlcm5ldCBFeHBsb3JlciBkb2Vzbid0IGhhdmUgT2JqZWN0LmFzc2lnbigpLCBzbyB3ZSByZWNyZWF0ZSBpdCBoZXJlLlxuICBmb3IgKHZhciBwIGluIHNvdXJjZSkge1xuICAgIHRhcmdldFtwXSA9IHNvdXJjZVtwXTtcbiAgfVxuXG4gIHJldHVybiB0YXJnZXQ7XG59LFxuICAgIF9hZGRSYXdUcmFuc2Zvcm1QVHMgPSBmdW5jdGlvbiBfYWRkUmF3VHJhbnNmb3JtUFRzKHBsdWdpbiwgdHJhbnNmb3JtcywgdGFyZ2V0KSB7XG4gIC8vZm9yIGhhbmRsaW5nIGNhc2VzIHdoZXJlIHNvbWVvbmUgcGFzc2VzIGluIGEgd2hvbGUgdHJhbnNmb3JtIHN0cmluZywgbGlrZSB0cmFuc2Zvcm06IFwic2NhbGUoMiwgMykgcm90YXRlKDIwZGVnKSB0cmFuc2xhdGVZKDMwZW0pXCJcbiAgdmFyIHN0YXJ0Q2FjaGUgPSBfYXNzaWduKHt9LCB0YXJnZXQuX2dzYXApLFxuICAgICAgZXhjbHVkZSA9IFwicGVyc3BlY3RpdmUsZm9yY2UzRCx0cmFuc2Zvcm1PcmlnaW4sc3ZnT3JpZ2luXCIsXG4gICAgICBzdHlsZSA9IHRhcmdldC5zdHlsZSxcbiAgICAgIGVuZENhY2hlLFxuICAgICAgcCxcbiAgICAgIHN0YXJ0VmFsdWUsXG4gICAgICBlbmRWYWx1ZSxcbiAgICAgIHN0YXJ0TnVtLFxuICAgICAgZW5kTnVtLFxuICAgICAgc3RhcnRVbml0LFxuICAgICAgZW5kVW5pdDtcblxuICBpZiAoc3RhcnRDYWNoZS5zdmcpIHtcbiAgICBzdGFydFZhbHVlID0gdGFyZ2V0LmdldEF0dHJpYnV0ZShcInRyYW5zZm9ybVwiKTtcbiAgICB0YXJnZXQuc2V0QXR0cmlidXRlKFwidHJhbnNmb3JtXCIsIFwiXCIpO1xuICAgIHN0eWxlW190cmFuc2Zvcm1Qcm9wXSA9IHRyYW5zZm9ybXM7XG4gICAgZW5kQ2FjaGUgPSBfcGFyc2VUcmFuc2Zvcm0odGFyZ2V0LCAxKTtcblxuICAgIF9yZW1vdmVQcm9wZXJ0eSh0YXJnZXQsIF90cmFuc2Zvcm1Qcm9wKTtcblxuICAgIHRhcmdldC5zZXRBdHRyaWJ1dGUoXCJ0cmFuc2Zvcm1cIiwgc3RhcnRWYWx1ZSk7XG4gIH0gZWxzZSB7XG4gICAgc3RhcnRWYWx1ZSA9IGdldENvbXB1dGVkU3R5bGUodGFyZ2V0KVtfdHJhbnNmb3JtUHJvcF07XG4gICAgc3R5bGVbX3RyYW5zZm9ybVByb3BdID0gdHJhbnNmb3JtcztcbiAgICBlbmRDYWNoZSA9IF9wYXJzZVRyYW5zZm9ybSh0YXJnZXQsIDEpO1xuICAgIHN0eWxlW190cmFuc2Zvcm1Qcm9wXSA9IHN0YXJ0VmFsdWU7XG4gIH1cblxuICBmb3IgKHAgaW4gX3RyYW5zZm9ybVByb3BzKSB7XG4gICAgc3RhcnRWYWx1ZSA9IHN0YXJ0Q2FjaGVbcF07XG4gICAgZW5kVmFsdWUgPSBlbmRDYWNoZVtwXTtcblxuICAgIGlmIChzdGFydFZhbHVlICE9PSBlbmRWYWx1ZSAmJiBleGNsdWRlLmluZGV4T2YocCkgPCAwKSB7XG4gICAgICAvL3R3ZWVuaW5nIHRvIG5vIHBlcnNwZWN0aXZlIGdpdmVzIHZlcnkgdW5pbnR1aXRpdmUgcmVzdWx0cyAtIGp1c3Qga2VlcCB0aGUgc2FtZSBwZXJzcGVjdGl2ZSBpbiB0aGF0IGNhc2UuXG4gICAgICBzdGFydFVuaXQgPSBnZXRVbml0KHN0YXJ0VmFsdWUpO1xuICAgICAgZW5kVW5pdCA9IGdldFVuaXQoZW5kVmFsdWUpO1xuICAgICAgc3RhcnROdW0gPSBzdGFydFVuaXQgIT09IGVuZFVuaXQgPyBfY29udmVydFRvVW5pdCh0YXJnZXQsIHAsIHN0YXJ0VmFsdWUsIGVuZFVuaXQpIDogcGFyc2VGbG9hdChzdGFydFZhbHVlKTtcbiAgICAgIGVuZE51bSA9IHBhcnNlRmxvYXQoZW5kVmFsdWUpO1xuICAgICAgcGx1Z2luLl9wdCA9IG5ldyBQcm9wVHdlZW4ocGx1Z2luLl9wdCwgZW5kQ2FjaGUsIHAsIHN0YXJ0TnVtLCBlbmROdW0gLSBzdGFydE51bSwgX3JlbmRlckNTU1Byb3ApO1xuICAgICAgcGx1Z2luLl9wdC51ID0gZW5kVW5pdCB8fCAwO1xuXG4gICAgICBwbHVnaW4uX3Byb3BzLnB1c2gocCk7XG4gICAgfVxuICB9XG5cbiAgX2Fzc2lnbihlbmRDYWNoZSwgc3RhcnRDYWNoZSk7XG59OyAvLyBoYW5kbGUgc3BsaXR0aW5nIGFwYXJ0IHBhZGRpbmcsIG1hcmdpbiwgYm9yZGVyV2lkdGgsIGFuZCBib3JkZXJSYWRpdXMgaW50byB0aGVpciA0IGNvbXBvbmVudHMuIEZpcmVmb3gsIGZvciBleGFtcGxlLCB3b24ndCByZXBvcnQgYm9yZGVyUmFkaXVzIGNvcnJlY3RseSAtIGl0IHdpbGwgb25seSBkbyBib3JkZXJUb3BMZWZ0UmFkaXVzIGFuZCB0aGUgb3RoZXIgY29ybmVycy4gV2UgYWxzbyB3YW50IHRvIGhhbmRsZSBwYWRkaW5nVG9wLCBtYXJnaW5MZWZ0LCBib3JkZXJSaWdodFdpZHRoLCBldGMuXG5cblxuX2ZvckVhY2hOYW1lKFwicGFkZGluZyxtYXJnaW4sV2lkdGgsUmFkaXVzXCIsIGZ1bmN0aW9uIChuYW1lLCBpbmRleCkge1xuICB2YXIgdCA9IFwiVG9wXCIsXG4gICAgICByID0gXCJSaWdodFwiLFxuICAgICAgYiA9IFwiQm90dG9tXCIsXG4gICAgICBsID0gXCJMZWZ0XCIsXG4gICAgICBwcm9wcyA9IChpbmRleCA8IDMgPyBbdCwgciwgYiwgbF0gOiBbdCArIGwsIHQgKyByLCBiICsgciwgYiArIGxdKS5tYXAoZnVuY3Rpb24gKHNpZGUpIHtcbiAgICByZXR1cm4gaW5kZXggPCAyID8gbmFtZSArIHNpZGUgOiBcImJvcmRlclwiICsgc2lkZSArIG5hbWU7XG4gIH0pO1xuXG4gIF9zcGVjaWFsUHJvcHNbaW5kZXggPiAxID8gXCJib3JkZXJcIiArIG5hbWUgOiBuYW1lXSA9IGZ1bmN0aW9uIChwbHVnaW4sIHRhcmdldCwgcHJvcGVydHksIGVuZFZhbHVlLCB0d2Vlbikge1xuICAgIHZhciBhLCB2YXJzO1xuXG4gICAgaWYgKGFyZ3VtZW50cy5sZW5ndGggPCA0KSB7XG4gICAgICAvLyBnZXR0ZXIsIHBhc3NlZCB0YXJnZXQsIHByb3BlcnR5LCBhbmQgdW5pdCAoZnJvbSBfZ2V0KCkpXG4gICAgICBhID0gcHJvcHMubWFwKGZ1bmN0aW9uIChwcm9wKSB7XG4gICAgICAgIHJldHVybiBfZ2V0KHBsdWdpbiwgcHJvcCwgcHJvcGVydHkpO1xuICAgICAgfSk7XG4gICAgICB2YXJzID0gYS5qb2luKFwiIFwiKTtcbiAgICAgIHJldHVybiB2YXJzLnNwbGl0KGFbMF0pLmxlbmd0aCA9PT0gNSA/IGFbMF0gOiB2YXJzO1xuICAgIH1cblxuICAgIGEgPSAoZW5kVmFsdWUgKyBcIlwiKS5zcGxpdChcIiBcIik7XG4gICAgdmFycyA9IHt9O1xuICAgIHByb3BzLmZvckVhY2goZnVuY3Rpb24gKHByb3AsIGkpIHtcbiAgICAgIHJldHVybiB2YXJzW3Byb3BdID0gYVtpXSA9IGFbaV0gfHwgYVsoaSAtIDEpIC8gMiB8IDBdO1xuICAgIH0pO1xuICAgIHBsdWdpbi5pbml0KHRhcmdldCwgdmFycywgdHdlZW4pO1xuICB9O1xufSk7XG5cbmV4cG9ydCB2YXIgQ1NTUGx1Z2luID0ge1xuICBuYW1lOiBcImNzc1wiLFxuICByZWdpc3RlcjogX2luaXRDb3JlLFxuICB0YXJnZXRUZXN0OiBmdW5jdGlvbiB0YXJnZXRUZXN0KHRhcmdldCkge1xuICAgIHJldHVybiB0YXJnZXQuc3R5bGUgJiYgdGFyZ2V0Lm5vZGVUeXBlO1xuICB9LFxuICBpbml0OiBmdW5jdGlvbiBpbml0KHRhcmdldCwgdmFycywgdHdlZW4sIGluZGV4LCB0YXJnZXRzKSB7XG4gICAgdmFyIHByb3BzID0gdGhpcy5fcHJvcHMsXG4gICAgICAgIHN0eWxlID0gdGFyZ2V0LnN0eWxlLFxuICAgICAgICBzdGFydEF0ID0gdHdlZW4udmFycy5zdGFydEF0LFxuICAgICAgICBzdGFydFZhbHVlLFxuICAgICAgICBlbmRWYWx1ZSxcbiAgICAgICAgZW5kTnVtLFxuICAgICAgICBzdGFydE51bSxcbiAgICAgICAgdHlwZSxcbiAgICAgICAgc3BlY2lhbFByb3AsXG4gICAgICAgIHAsXG4gICAgICAgIHN0YXJ0VW5pdCxcbiAgICAgICAgZW5kVW5pdCxcbiAgICAgICAgcmVsYXRpdmUsXG4gICAgICAgIGlzVHJhbnNmb3JtUmVsYXRlZCxcbiAgICAgICAgdHJhbnNmb3JtUHJvcFR3ZWVuLFxuICAgICAgICBjYWNoZSxcbiAgICAgICAgc21vb3RoLFxuICAgICAgICBoYXNQcmlvcml0eSxcbiAgICAgICAgaW5saW5lUHJvcHMsXG4gICAgICAgIGZpbmFsVHJhbnNmb3JtVmFsdWU7XG4gICAgX3BsdWdpbkluaXR0ZWQgfHwgX2luaXRDb3JlKCk7IC8vIHdlIG1heSBjYWxsIGluaXQoKSBtdWx0aXBsZSB0aW1lcyBvbiB0aGUgc2FtZSBwbHVnaW4gaW5zdGFuY2UsIGxpa2Ugd2hlbiBhZGRpbmcgc3BlY2lhbCBwcm9wZXJ0aWVzLCBzbyBtYWtlIHN1cmUgd2UgZG9uJ3Qgb3ZlcndyaXRlIHRoZSByZXZlcnQgZGF0YSBvciBpbmxpbmVQcm9wc1xuXG4gICAgdGhpcy5zdHlsZXMgPSB0aGlzLnN0eWxlcyB8fCBfZ2V0U3R5bGVTYXZlcih0YXJnZXQpO1xuICAgIGlubGluZVByb3BzID0gdGhpcy5zdHlsZXMucHJvcHM7XG4gICAgdGhpcy50d2VlbiA9IHR3ZWVuO1xuXG4gICAgZm9yIChwIGluIHZhcnMpIHtcbiAgICAgIGlmIChwID09PSBcImF1dG9Sb3VuZFwiKSB7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICBlbmRWYWx1ZSA9IHZhcnNbcF07XG5cbiAgICAgIGlmIChfcGx1Z2luc1twXSAmJiBfY2hlY2tQbHVnaW4ocCwgdmFycywgdHdlZW4sIGluZGV4LCB0YXJnZXQsIHRhcmdldHMpKSB7XG4gICAgICAgIC8vIHBsdWdpbnNcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIHR5cGUgPSB0eXBlb2YgZW5kVmFsdWU7XG4gICAgICBzcGVjaWFsUHJvcCA9IF9zcGVjaWFsUHJvcHNbcF07XG5cbiAgICAgIGlmICh0eXBlID09PSBcImZ1bmN0aW9uXCIpIHtcbiAgICAgICAgZW5kVmFsdWUgPSBlbmRWYWx1ZS5jYWxsKHR3ZWVuLCBpbmRleCwgdGFyZ2V0LCB0YXJnZXRzKTtcbiAgICAgICAgdHlwZSA9IHR5cGVvZiBlbmRWYWx1ZTtcbiAgICAgIH1cblxuICAgICAgaWYgKHR5cGUgPT09IFwic3RyaW5nXCIgJiYgfmVuZFZhbHVlLmluZGV4T2YoXCJyYW5kb20oXCIpKSB7XG4gICAgICAgIGVuZFZhbHVlID0gX3JlcGxhY2VSYW5kb20oZW5kVmFsdWUpO1xuICAgICAgfVxuXG4gICAgICBpZiAoc3BlY2lhbFByb3ApIHtcbiAgICAgICAgc3BlY2lhbFByb3AodGhpcywgdGFyZ2V0LCBwLCBlbmRWYWx1ZSwgdHdlZW4pICYmIChoYXNQcmlvcml0eSA9IDEpO1xuICAgICAgfSBlbHNlIGlmIChwLnN1YnN0cigwLCAyKSA9PT0gXCItLVwiKSB7XG4gICAgICAgIC8vQ1NTIHZhcmlhYmxlXG4gICAgICAgIHN0YXJ0VmFsdWUgPSAoZ2V0Q29tcHV0ZWRTdHlsZSh0YXJnZXQpLmdldFByb3BlcnR5VmFsdWUocCkgKyBcIlwiKS50cmltKCk7XG4gICAgICAgIGVuZFZhbHVlICs9IFwiXCI7XG4gICAgICAgIF9jb2xvckV4cC5sYXN0SW5kZXggPSAwO1xuXG4gICAgICAgIGlmICghX2NvbG9yRXhwLnRlc3Qoc3RhcnRWYWx1ZSkpIHtcbiAgICAgICAgICAvLyBjb2xvcnMgZG9uJ3QgaGF2ZSB1bml0c1xuICAgICAgICAgIHN0YXJ0VW5pdCA9IGdldFVuaXQoc3RhcnRWYWx1ZSk7XG4gICAgICAgICAgZW5kVW5pdCA9IGdldFVuaXQoZW5kVmFsdWUpO1xuICAgICAgICAgIGVuZFVuaXQgPyBzdGFydFVuaXQgIT09IGVuZFVuaXQgJiYgKHN0YXJ0VmFsdWUgPSBfY29udmVydFRvVW5pdCh0YXJnZXQsIHAsIHN0YXJ0VmFsdWUsIGVuZFVuaXQpICsgZW5kVW5pdCkgOiBzdGFydFVuaXQgJiYgKGVuZFZhbHVlICs9IHN0YXJ0VW5pdCk7XG4gICAgICAgIH1cblxuICAgICAgICB0aGlzLmFkZChzdHlsZSwgXCJzZXRQcm9wZXJ0eVwiLCBzdGFydFZhbHVlLCBlbmRWYWx1ZSwgaW5kZXgsIHRhcmdldHMsIDAsIDAsIHApO1xuICAgICAgICBwcm9wcy5wdXNoKHApO1xuICAgICAgICBpbmxpbmVQcm9wcy5wdXNoKHAsIDAsIHN0eWxlW3BdKTtcbiAgICAgIH0gZWxzZSBpZiAodHlwZSAhPT0gXCJ1bmRlZmluZWRcIikge1xuICAgICAgICBpZiAoc3RhcnRBdCAmJiBwIGluIHN0YXJ0QXQpIHtcbiAgICAgICAgICAvLyBpbiBjYXNlIHNvbWVvbmUgaGFyZC1jb2RlcyBhIGNvbXBsZXggdmFsdWUgYXMgdGhlIHN0YXJ0LCBsaWtlIHRvcDogXCJjYWxjKDJ2aCAvIDIpXCIuIFdpdGhvdXQgdGhpcywgaXQnZCB1c2UgdGhlIGNvbXB1dGVkIHZhbHVlIChhbHdheXMgaW4gcHgpXG4gICAgICAgICAgc3RhcnRWYWx1ZSA9IHR5cGVvZiBzdGFydEF0W3BdID09PSBcImZ1bmN0aW9uXCIgPyBzdGFydEF0W3BdLmNhbGwodHdlZW4sIGluZGV4LCB0YXJnZXQsIHRhcmdldHMpIDogc3RhcnRBdFtwXTtcbiAgICAgICAgICBfaXNTdHJpbmcoc3RhcnRWYWx1ZSkgJiYgfnN0YXJ0VmFsdWUuaW5kZXhPZihcInJhbmRvbShcIikgJiYgKHN0YXJ0VmFsdWUgPSBfcmVwbGFjZVJhbmRvbShzdGFydFZhbHVlKSk7XG4gICAgICAgICAgZ2V0VW5pdChzdGFydFZhbHVlICsgXCJcIikgfHwgc3RhcnRWYWx1ZSA9PT0gXCJhdXRvXCIgfHwgKHN0YXJ0VmFsdWUgKz0gX2NvbmZpZy51bml0c1twXSB8fCBnZXRVbml0KF9nZXQodGFyZ2V0LCBwKSkgfHwgXCJcIik7IC8vIGZvciBjYXNlcyB3aGVuIHNvbWVvbmUgcGFzc2VzIGluIGEgdW5pdGxlc3MgdmFsdWUgbGlrZSB7eDogMTAwfTsgaWYgd2UgdHJ5IHNldHRpbmcgdHJhbnNsYXRlKDEwMCwgMHB4KSBpdCB3b24ndCB3b3JrLlxuXG4gICAgICAgICAgKHN0YXJ0VmFsdWUgKyBcIlwiKS5jaGFyQXQoMSkgPT09IFwiPVwiICYmIChzdGFydFZhbHVlID0gX2dldCh0YXJnZXQsIHApKTsgLy8gY2FuJ3Qgd29yayB3aXRoIHJlbGF0aXZlIHZhbHVlc1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHN0YXJ0VmFsdWUgPSBfZ2V0KHRhcmdldCwgcCk7XG4gICAgICAgIH1cblxuICAgICAgICBzdGFydE51bSA9IHBhcnNlRmxvYXQoc3RhcnRWYWx1ZSk7XG4gICAgICAgIHJlbGF0aXZlID0gdHlwZSA9PT0gXCJzdHJpbmdcIiAmJiBlbmRWYWx1ZS5jaGFyQXQoMSkgPT09IFwiPVwiICYmIGVuZFZhbHVlLnN1YnN0cigwLCAyKTtcbiAgICAgICAgcmVsYXRpdmUgJiYgKGVuZFZhbHVlID0gZW5kVmFsdWUuc3Vic3RyKDIpKTtcbiAgICAgICAgZW5kTnVtID0gcGFyc2VGbG9hdChlbmRWYWx1ZSk7XG5cbiAgICAgICAgaWYgKHAgaW4gX3Byb3BlcnR5QWxpYXNlcykge1xuICAgICAgICAgIGlmIChwID09PSBcImF1dG9BbHBoYVwiKSB7XG4gICAgICAgICAgICAvL3NwZWNpYWwgY2FzZSB3aGVyZSB3ZSBjb250cm9sIHRoZSB2aXNpYmlsaXR5IGFsb25nIHdpdGggb3BhY2l0eS4gV2Ugc3RpbGwgYWxsb3cgdGhlIG9wYWNpdHkgdmFsdWUgdG8gcGFzcyB0aHJvdWdoIGFuZCBnZXQgdHdlZW5lZC5cbiAgICAgICAgICAgIGlmIChzdGFydE51bSA9PT0gMSAmJiBfZ2V0KHRhcmdldCwgXCJ2aXNpYmlsaXR5XCIpID09PSBcImhpZGRlblwiICYmIGVuZE51bSkge1xuICAgICAgICAgICAgICAvL2lmIHZpc2liaWxpdHkgaXMgaW5pdGlhbGx5IHNldCB0byBcImhpZGRlblwiLCB3ZSBzaG91bGQgaW50ZXJwcmV0IHRoYXQgYXMgaW50ZW50IHRvIG1ha2Ugb3BhY2l0eSAwIChhIGNvbnZlbmllbmNlKVxuICAgICAgICAgICAgICBzdGFydE51bSA9IDA7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlubGluZVByb3BzLnB1c2goXCJ2aXNpYmlsaXR5XCIsIDAsIHN0eWxlLnZpc2liaWxpdHkpO1xuXG4gICAgICAgICAgICBfYWRkTm9uVHdlZW5pbmdQVCh0aGlzLCBzdHlsZSwgXCJ2aXNpYmlsaXR5XCIsIHN0YXJ0TnVtID8gXCJpbmhlcml0XCIgOiBcImhpZGRlblwiLCBlbmROdW0gPyBcImluaGVyaXRcIiA6IFwiaGlkZGVuXCIsICFlbmROdW0pO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmIChwICE9PSBcInNjYWxlXCIgJiYgcCAhPT0gXCJ0cmFuc2Zvcm1cIikge1xuICAgICAgICAgICAgcCA9IF9wcm9wZXJ0eUFsaWFzZXNbcF07XG4gICAgICAgICAgICB+cC5pbmRleE9mKFwiLFwiKSAmJiAocCA9IHAuc3BsaXQoXCIsXCIpWzBdKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBpc1RyYW5zZm9ybVJlbGF0ZWQgPSBwIGluIF90cmFuc2Zvcm1Qcm9wczsgLy8tLS0gVFJBTlNGT1JNLVJFTEFURUQgLS0tXG5cbiAgICAgICAgaWYgKGlzVHJhbnNmb3JtUmVsYXRlZCkge1xuICAgICAgICAgIHRoaXMuc3R5bGVzLnNhdmUocCk7XG4gICAgICAgICAgZmluYWxUcmFuc2Zvcm1WYWx1ZSA9IGVuZFZhbHVlOyAvLyB0aGlzIGlzIGFsd2F5cyB0aGUgc2FtZSBhcyBlbmRWYWx1ZSBleGNlcHQgd2hlbiBpdCdzIGEgdmFyKC0tKSB2YWx1ZSwgaW4gd2hpY2ggY2FzZSB3ZSBuZWVkIHRvIGNhbGN1bGF0ZSB0aGUgZW5kIHZhbHVlLlxuXG4gICAgICAgICAgaWYgKHR5cGUgPT09IFwic3RyaW5nXCIgJiYgZW5kVmFsdWUuc3Vic3RyaW5nKDAsIDYpID09PSBcInZhcigtLVwiKSB7XG4gICAgICAgICAgICBlbmRWYWx1ZSA9IF9nZXRDb21wdXRlZFByb3BlcnR5KHRhcmdldCwgZW5kVmFsdWUuc3Vic3RyaW5nKDQsIGVuZFZhbHVlLmluZGV4T2YoXCIpXCIpKSk7XG5cbiAgICAgICAgICAgIGlmIChlbmRWYWx1ZS5zdWJzdHJpbmcoMCwgNSkgPT09IFwiY2FsYyhcIikge1xuICAgICAgICAgICAgICB2YXIgb3JpZ1BlcnNwZWN0aXZlID0gdGFyZ2V0LnN0eWxlLnBlcnNwZWN0aXZlO1xuICAgICAgICAgICAgICB0YXJnZXQuc3R5bGUucGVyc3BlY3RpdmUgPSBlbmRWYWx1ZTtcbiAgICAgICAgICAgICAgZW5kVmFsdWUgPSBfZ2V0Q29tcHV0ZWRQcm9wZXJ0eSh0YXJnZXQsIFwicGVyc3BlY3RpdmVcIik7XG4gICAgICAgICAgICAgIG9yaWdQZXJzcGVjdGl2ZSA/IHRhcmdldC5zdHlsZS5wZXJzcGVjdGl2ZSA9IG9yaWdQZXJzcGVjdGl2ZSA6IF9yZW1vdmVQcm9wZXJ0eSh0YXJnZXQsIFwicGVyc3BlY3RpdmVcIik7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGVuZE51bSA9IHBhcnNlRmxvYXQoZW5kVmFsdWUpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmICghdHJhbnNmb3JtUHJvcFR3ZWVuKSB7XG4gICAgICAgICAgICBjYWNoZSA9IHRhcmdldC5fZ3NhcDtcbiAgICAgICAgICAgIGNhY2hlLnJlbmRlclRyYW5zZm9ybSAmJiAhdmFycy5wYXJzZVRyYW5zZm9ybSB8fCBfcGFyc2VUcmFuc2Zvcm0odGFyZ2V0LCB2YXJzLnBhcnNlVHJhbnNmb3JtKTsgLy8gaWYsIGZvciBleGFtcGxlLCBnc2FwLnNldCguLi4ge3RyYW5zZm9ybTpcInRyYW5zbGF0ZVgoNTB2dylcIn0pLCB0aGUgX2dldCgpIGNhbGwgZG9lc24ndCBwYXJzZSB0aGUgdHJhbnNmb3JtLCB0aHVzIGNhY2hlLnJlbmRlclRyYW5zZm9ybSB3b24ndCBiZSBzZXQgeWV0IHNvIGZvcmNlIHRoZSBwYXJzaW5nIG9mIHRoZSB0cmFuc2Zvcm0gaGVyZS5cblxuICAgICAgICAgICAgc21vb3RoID0gdmFycy5zbW9vdGhPcmlnaW4gIT09IGZhbHNlICYmIGNhY2hlLnNtb290aDtcbiAgICAgICAgICAgIHRyYW5zZm9ybVByb3BUd2VlbiA9IHRoaXMuX3B0ID0gbmV3IFByb3BUd2Vlbih0aGlzLl9wdCwgc3R5bGUsIF90cmFuc2Zvcm1Qcm9wLCAwLCAxLCBjYWNoZS5yZW5kZXJUcmFuc2Zvcm0sIGNhY2hlLCAwLCAtMSk7IC8vdGhlIGZpcnN0IHRpbWUgdGhyb3VnaCwgY3JlYXRlIHRoZSByZW5kZXJpbmcgUHJvcFR3ZWVuIHNvIHRoYXQgaXQgcnVucyBMQVNUIChpbiB0aGUgbGlua2VkIGxpc3QsIHdlIGtlZXAgYWRkaW5nIHRvIHRoZSBiZWdpbm5pbmcpXG5cbiAgICAgICAgICAgIHRyYW5zZm9ybVByb3BUd2Vlbi5kZXAgPSAxOyAvL2ZsYWcgaXQgYXMgZGVwZW5kZW50IHNvIHRoYXQgaWYgdGhpbmdzIGdldCBraWxsZWQvb3ZlcndyaXR0ZW4gYW5kIHRoaXMgaXMgdGhlIG9ubHkgUHJvcFR3ZWVuIGxlZnQsIHdlIGNhbiBzYWZlbHkga2lsbCB0aGUgd2hvbGUgdHdlZW4uXG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKHAgPT09IFwic2NhbGVcIikge1xuICAgICAgICAgICAgdGhpcy5fcHQgPSBuZXcgUHJvcFR3ZWVuKHRoaXMuX3B0LCBjYWNoZSwgXCJzY2FsZVlcIiwgY2FjaGUuc2NhbGVZLCAocmVsYXRpdmUgPyBfcGFyc2VSZWxhdGl2ZShjYWNoZS5zY2FsZVksIHJlbGF0aXZlICsgZW5kTnVtKSA6IGVuZE51bSkgLSBjYWNoZS5zY2FsZVkgfHwgMCwgX3JlbmRlckNTU1Byb3ApO1xuICAgICAgICAgICAgdGhpcy5fcHQudSA9IDA7XG4gICAgICAgICAgICBwcm9wcy5wdXNoKFwic2NhbGVZXCIsIHApO1xuICAgICAgICAgICAgcCArPSBcIlhcIjtcbiAgICAgICAgICB9IGVsc2UgaWYgKHAgPT09IFwidHJhbnNmb3JtT3JpZ2luXCIpIHtcbiAgICAgICAgICAgIGlubGluZVByb3BzLnB1c2goX3RyYW5zZm9ybU9yaWdpblByb3AsIDAsIHN0eWxlW190cmFuc2Zvcm1PcmlnaW5Qcm9wXSk7XG4gICAgICAgICAgICBlbmRWYWx1ZSA9IF9jb252ZXJ0S2V5d29yZHNUb1BlcmNlbnRhZ2VzKGVuZFZhbHVlKTsgLy9pbiBjYXNlIHNvbWV0aGluZyBsaWtlIFwibGVmdCB0b3BcIiBvciBcImJvdHRvbSByaWdodFwiIGlzIHBhc3NlZCBpbi4gQ29udmVydCB0byBwZXJjZW50YWdlcy5cblxuICAgICAgICAgICAgaWYgKGNhY2hlLnN2Zykge1xuICAgICAgICAgICAgICBfYXBwbHlTVkdPcmlnaW4odGFyZ2V0LCBlbmRWYWx1ZSwgMCwgc21vb3RoLCAwLCB0aGlzKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIGVuZFVuaXQgPSBwYXJzZUZsb2F0KGVuZFZhbHVlLnNwbGl0KFwiIFwiKVsyXSkgfHwgMDsgLy9oYW5kbGUgdGhlIHpPcmlnaW4gc2VwYXJhdGVseSFcblxuICAgICAgICAgICAgICBlbmRVbml0ICE9PSBjYWNoZS56T3JpZ2luICYmIF9hZGROb25Ud2VlbmluZ1BUKHRoaXMsIGNhY2hlLCBcInpPcmlnaW5cIiwgY2FjaGUuek9yaWdpbiwgZW5kVW5pdCk7XG5cbiAgICAgICAgICAgICAgX2FkZE5vblR3ZWVuaW5nUFQodGhpcywgc3R5bGUsIHAsIF9maXJzdFR3b09ubHkoc3RhcnRWYWx1ZSksIF9maXJzdFR3b09ubHkoZW5kVmFsdWUpKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgfSBlbHNlIGlmIChwID09PSBcInN2Z09yaWdpblwiKSB7XG4gICAgICAgICAgICBfYXBwbHlTVkdPcmlnaW4odGFyZ2V0LCBlbmRWYWx1ZSwgMSwgc21vb3RoLCAwLCB0aGlzKTtcblxuICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgfSBlbHNlIGlmIChwIGluIF9yb3RhdGlvbmFsUHJvcGVydGllcykge1xuICAgICAgICAgICAgX2FkZFJvdGF0aW9uYWxQcm9wVHdlZW4odGhpcywgY2FjaGUsIHAsIHN0YXJ0TnVtLCByZWxhdGl2ZSA/IF9wYXJzZVJlbGF0aXZlKHN0YXJ0TnVtLCByZWxhdGl2ZSArIGVuZFZhbHVlKSA6IGVuZFZhbHVlKTtcblxuICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgfSBlbHNlIGlmIChwID09PSBcInNtb290aE9yaWdpblwiKSB7XG4gICAgICAgICAgICBfYWRkTm9uVHdlZW5pbmdQVCh0aGlzLCBjYWNoZSwgXCJzbW9vdGhcIiwgY2FjaGUuc21vb3RoLCBlbmRWYWx1ZSk7XG5cbiAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgIH0gZWxzZSBpZiAocCA9PT0gXCJmb3JjZTNEXCIpIHtcbiAgICAgICAgICAgIGNhY2hlW3BdID0gZW5kVmFsdWU7XG4gICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICB9IGVsc2UgaWYgKHAgPT09IFwidHJhbnNmb3JtXCIpIHtcbiAgICAgICAgICAgIF9hZGRSYXdUcmFuc2Zvcm1QVHModGhpcywgZW5kVmFsdWUsIHRhcmdldCk7XG5cbiAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIGlmICghKHAgaW4gc3R5bGUpKSB7XG4gICAgICAgICAgcCA9IF9jaGVja1Byb3BQcmVmaXgocCkgfHwgcDtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChpc1RyYW5zZm9ybVJlbGF0ZWQgfHwgKGVuZE51bSB8fCBlbmROdW0gPT09IDApICYmIChzdGFydE51bSB8fCBzdGFydE51bSA9PT0gMCkgJiYgIV9jb21wbGV4RXhwLnRlc3QoZW5kVmFsdWUpICYmIHAgaW4gc3R5bGUpIHtcbiAgICAgICAgICBzdGFydFVuaXQgPSAoc3RhcnRWYWx1ZSArIFwiXCIpLnN1YnN0cigoc3RhcnROdW0gKyBcIlwiKS5sZW5ndGgpO1xuICAgICAgICAgIGVuZE51bSB8fCAoZW5kTnVtID0gMCk7IC8vIHByb3RlY3QgYWdhaW5zdCBOYU5cblxuICAgICAgICAgIGVuZFVuaXQgPSBnZXRVbml0KGVuZFZhbHVlKSB8fCAocCBpbiBfY29uZmlnLnVuaXRzID8gX2NvbmZpZy51bml0c1twXSA6IHN0YXJ0VW5pdCk7XG4gICAgICAgICAgc3RhcnRVbml0ICE9PSBlbmRVbml0ICYmIChzdGFydE51bSA9IF9jb252ZXJ0VG9Vbml0KHRhcmdldCwgcCwgc3RhcnRWYWx1ZSwgZW5kVW5pdCkpO1xuICAgICAgICAgIHRoaXMuX3B0ID0gbmV3IFByb3BUd2Vlbih0aGlzLl9wdCwgaXNUcmFuc2Zvcm1SZWxhdGVkID8gY2FjaGUgOiBzdHlsZSwgcCwgc3RhcnROdW0sIChyZWxhdGl2ZSA/IF9wYXJzZVJlbGF0aXZlKHN0YXJ0TnVtLCByZWxhdGl2ZSArIGVuZE51bSkgOiBlbmROdW0pIC0gc3RhcnROdW0sICFpc1RyYW5zZm9ybVJlbGF0ZWQgJiYgKGVuZFVuaXQgPT09IFwicHhcIiB8fCBwID09PSBcInpJbmRleFwiKSAmJiB2YXJzLmF1dG9Sb3VuZCAhPT0gZmFsc2UgPyBfcmVuZGVyUm91bmRlZENTU1Byb3AgOiBfcmVuZGVyQ1NTUHJvcCk7XG4gICAgICAgICAgdGhpcy5fcHQudSA9IGVuZFVuaXQgfHwgMDtcblxuICAgICAgICAgIGlmIChpc1RyYW5zZm9ybVJlbGF0ZWQgJiYgZmluYWxUcmFuc2Zvcm1WYWx1ZSAhPT0gZW5kVmFsdWUpIHtcbiAgICAgICAgICAgIHRoaXMuX3B0LmIgPSBzdGFydFZhbHVlO1xuICAgICAgICAgICAgdGhpcy5fcHQuZSA9IGZpbmFsVHJhbnNmb3JtVmFsdWU7XG4gICAgICAgICAgICB0aGlzLl9wdC5yID0gX3JlbmRlckNTU1Byb3BXaXRoQmVnaW5uaW5nQW5kRW5kO1xuICAgICAgICAgIH0gZWxzZSBpZiAoc3RhcnRVbml0ICE9PSBlbmRVbml0ICYmIGVuZFVuaXQgIT09IFwiJVwiKSB7XG4gICAgICAgICAgICAvL3doZW4gdGhlIHR3ZWVuIGdvZXMgYWxsIHRoZSB3YXkgYmFjayB0byB0aGUgYmVnaW5uaW5nLCB3ZSBuZWVkIHRvIHJldmVydCBpdCB0byB0aGUgT0xEL09SSUdJTkFMIHZhbHVlICh3aXRoIHRob3NlIHVuaXRzKS4gV2UgcmVjb3JkIHRoYXQgYXMgYSBcImJcIiAoYmVnaW5uaW5nKSBwcm9wZXJ0eSBhbmQgcG9pbnQgdG8gYSByZW5kZXIgbWV0aG9kIHRoYXQgaGFuZGxlcyB0aGF0LiAocGVyZm9ybWFuY2Ugb3B0aW1pemF0aW9uKVxuICAgICAgICAgICAgdGhpcy5fcHQuYiA9IHN0YXJ0VmFsdWU7XG4gICAgICAgICAgICB0aGlzLl9wdC5yID0gX3JlbmRlckNTU1Byb3BXaXRoQmVnaW5uaW5nO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIGlmICghKHAgaW4gc3R5bGUpKSB7XG4gICAgICAgICAgaWYgKHAgaW4gdGFyZ2V0KSB7XG4gICAgICAgICAgICAvL21heWJlIGl0J3Mgbm90IGEgc3R5bGUgLSBpdCBjb3VsZCBiZSBhIHByb3BlcnR5IGFkZGVkIGRpcmVjdGx5IHRvIGFuIGVsZW1lbnQgaW4gd2hpY2ggY2FzZSB3ZSdsbCB0cnkgdG8gYW5pbWF0ZSB0aGF0LlxuICAgICAgICAgICAgdGhpcy5hZGQodGFyZ2V0LCBwLCBzdGFydFZhbHVlIHx8IHRhcmdldFtwXSwgcmVsYXRpdmUgPyByZWxhdGl2ZSArIGVuZFZhbHVlIDogZW5kVmFsdWUsIGluZGV4LCB0YXJnZXRzKTtcbiAgICAgICAgICB9IGVsc2UgaWYgKHAgIT09IFwicGFyc2VUcmFuc2Zvcm1cIikge1xuICAgICAgICAgICAgX21pc3NpbmdQbHVnaW4ocCwgZW5kVmFsdWUpO1xuXG4gICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgX3R3ZWVuQ29tcGxleENTU1N0cmluZy5jYWxsKHRoaXMsIHRhcmdldCwgcCwgc3RhcnRWYWx1ZSwgcmVsYXRpdmUgPyByZWxhdGl2ZSArIGVuZFZhbHVlIDogZW5kVmFsdWUpO1xuICAgICAgICB9XG5cbiAgICAgICAgaXNUcmFuc2Zvcm1SZWxhdGVkIHx8IChwIGluIHN0eWxlID8gaW5saW5lUHJvcHMucHVzaChwLCAwLCBzdHlsZVtwXSkgOiB0eXBlb2YgdGFyZ2V0W3BdID09PSBcImZ1bmN0aW9uXCIgPyBpbmxpbmVQcm9wcy5wdXNoKHAsIDIsIHRhcmdldFtwXSgpKSA6IGlubGluZVByb3BzLnB1c2gocCwgMSwgc3RhcnRWYWx1ZSB8fCB0YXJnZXRbcF0pKTtcbiAgICAgICAgcHJvcHMucHVzaChwKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBoYXNQcmlvcml0eSAmJiBfc29ydFByb3BUd2VlbnNCeVByaW9yaXR5KHRoaXMpO1xuICB9LFxuICByZW5kZXI6IGZ1bmN0aW9uIHJlbmRlcihyYXRpbywgZGF0YSkge1xuICAgIGlmIChkYXRhLnR3ZWVuLl90aW1lIHx8ICFfcmV2ZXJ0aW5nKCkpIHtcbiAgICAgIHZhciBwdCA9IGRhdGEuX3B0O1xuXG4gICAgICB3aGlsZSAocHQpIHtcbiAgICAgICAgcHQucihyYXRpbywgcHQuZCk7XG4gICAgICAgIHB0ID0gcHQuX25leHQ7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGRhdGEuc3R5bGVzLnJldmVydCgpO1xuICAgIH1cbiAgfSxcbiAgZ2V0OiBfZ2V0LFxuICBhbGlhc2VzOiBfcHJvcGVydHlBbGlhc2VzLFxuICBnZXRTZXR0ZXI6IGZ1bmN0aW9uIGdldFNldHRlcih0YXJnZXQsIHByb3BlcnR5LCBwbHVnaW4pIHtcbiAgICAvL3JldHVybnMgYSBzZXR0ZXIgZnVuY3Rpb24gdGhhdCBhY2NlcHRzIHRhcmdldCwgcHJvcGVydHksIHZhbHVlIGFuZCBhcHBsaWVzIGl0IGFjY29yZGluZ2x5LiBSZW1lbWJlciwgcHJvcGVydGllcyBsaWtlIFwieFwiIGFyZW4ndCBhcyBzaW1wbGUgYXMgdGFyZ2V0LnN0eWxlLnByb3BlcnR5ID0gdmFsdWUgYmVjYXVzZSB0aGV5J3ZlIGdvdCB0byBiZSBhcHBsaWVkIHRvIGEgcHJveHkgb2JqZWN0IGFuZCB0aGVuIG1lcmdlZCBpbnRvIGEgdHJhbnNmb3JtIHN0cmluZyBpbiBhIHJlbmRlcmVyLlxuICAgIHZhciBwID0gX3Byb3BlcnR5QWxpYXNlc1twcm9wZXJ0eV07XG4gICAgcCAmJiBwLmluZGV4T2YoXCIsXCIpIDwgMCAmJiAocHJvcGVydHkgPSBwKTtcbiAgICByZXR1cm4gcHJvcGVydHkgaW4gX3RyYW5zZm9ybVByb3BzICYmIHByb3BlcnR5ICE9PSBfdHJhbnNmb3JtT3JpZ2luUHJvcCAmJiAodGFyZ2V0Ll9nc2FwLnggfHwgX2dldCh0YXJnZXQsIFwieFwiKSkgPyBwbHVnaW4gJiYgX3JlY2VudFNldHRlclBsdWdpbiA9PT0gcGx1Z2luID8gcHJvcGVydHkgPT09IFwic2NhbGVcIiA/IF9zZXR0ZXJTY2FsZSA6IF9zZXR0ZXJUcmFuc2Zvcm0gOiAoX3JlY2VudFNldHRlclBsdWdpbiA9IHBsdWdpbiB8fCB7fSkgJiYgKHByb3BlcnR5ID09PSBcInNjYWxlXCIgPyBfc2V0dGVyU2NhbGVXaXRoUmVuZGVyIDogX3NldHRlclRyYW5zZm9ybVdpdGhSZW5kZXIpIDogdGFyZ2V0LnN0eWxlICYmICFfaXNVbmRlZmluZWQodGFyZ2V0LnN0eWxlW3Byb3BlcnR5XSkgPyBfc2V0dGVyQ1NTU3R5bGUgOiB+cHJvcGVydHkuaW5kZXhPZihcIi1cIikgPyBfc2V0dGVyQ1NTUHJvcCA6IF9nZXRTZXR0ZXIodGFyZ2V0LCBwcm9wZXJ0eSk7XG4gIH0sXG4gIGNvcmU6IHtcbiAgICBfcmVtb3ZlUHJvcGVydHk6IF9yZW1vdmVQcm9wZXJ0eSxcbiAgICBfZ2V0TWF0cml4OiBfZ2V0TWF0cml4XG4gIH1cbn07XG5nc2FwLnV0aWxzLmNoZWNrUHJlZml4ID0gX2NoZWNrUHJvcFByZWZpeDtcbmdzYXAuY29yZS5nZXRTdHlsZVNhdmVyID0gX2dldFN0eWxlU2F2ZXI7XG5cbihmdW5jdGlvbiAocG9zaXRpb25BbmRTY2FsZSwgcm90YXRpb24sIG90aGVycywgYWxpYXNlcykge1xuICB2YXIgYWxsID0gX2ZvckVhY2hOYW1lKHBvc2l0aW9uQW5kU2NhbGUgKyBcIixcIiArIHJvdGF0aW9uICsgXCIsXCIgKyBvdGhlcnMsIGZ1bmN0aW9uIChuYW1lKSB7XG4gICAgX3RyYW5zZm9ybVByb3BzW25hbWVdID0gMTtcbiAgfSk7XG5cbiAgX2ZvckVhY2hOYW1lKHJvdGF0aW9uLCBmdW5jdGlvbiAobmFtZSkge1xuICAgIF9jb25maWcudW5pdHNbbmFtZV0gPSBcImRlZ1wiO1xuICAgIF9yb3RhdGlvbmFsUHJvcGVydGllc1tuYW1lXSA9IDE7XG4gIH0pO1xuXG4gIF9wcm9wZXJ0eUFsaWFzZXNbYWxsWzEzXV0gPSBwb3NpdGlvbkFuZFNjYWxlICsgXCIsXCIgKyByb3RhdGlvbjtcblxuICBfZm9yRWFjaE5hbWUoYWxpYXNlcywgZnVuY3Rpb24gKG5hbWUpIHtcbiAgICB2YXIgc3BsaXQgPSBuYW1lLnNwbGl0KFwiOlwiKTtcbiAgICBfcHJvcGVydHlBbGlhc2VzW3NwbGl0WzFdXSA9IGFsbFtzcGxpdFswXV07XG4gIH0pO1xufSkoXCJ4LHkseixzY2FsZSxzY2FsZVgsc2NhbGVZLHhQZXJjZW50LHlQZXJjZW50XCIsIFwicm90YXRpb24scm90YXRpb25YLHJvdGF0aW9uWSxza2V3WCxza2V3WVwiLCBcInRyYW5zZm9ybSx0cmFuc2Zvcm1PcmlnaW4sc3ZnT3JpZ2luLGZvcmNlM0Qsc21vb3RoT3JpZ2luLHRyYW5zZm9ybVBlcnNwZWN0aXZlXCIsIFwiMDp0cmFuc2xhdGVYLDE6dHJhbnNsYXRlWSwyOnRyYW5zbGF0ZVosODpyb3RhdGUsODpyb3RhdGlvblosODpyb3RhdGVaLDk6cm90YXRlWCwxMDpyb3RhdGVZXCIpO1xuXG5fZm9yRWFjaE5hbWUoXCJ4LHkseix0b3AscmlnaHQsYm90dG9tLGxlZnQsd2lkdGgsaGVpZ2h0LGZvbnRTaXplLHBhZGRpbmcsbWFyZ2luLHBlcnNwZWN0aXZlXCIsIGZ1bmN0aW9uIChuYW1lKSB7XG4gIF9jb25maWcudW5pdHNbbmFtZV0gPSBcInB4XCI7XG59KTtcblxuZ3NhcC5yZWdpc3RlclBsdWdpbihDU1NQbHVnaW4pO1xuZXhwb3J0IHsgQ1NTUGx1Z2luIGFzIGRlZmF1bHQsIF9nZXRCQm94LCBfY3JlYXRlRWxlbWVudCwgX2NoZWNrUHJvcFByZWZpeCBhcyBjaGVja1ByZWZpeCB9OyIsICJpbXBvcnQgeyBnc2FwLCBQb3dlcjAsIFBvd2VyMSwgUG93ZXIyLCBQb3dlcjMsIFBvd2VyNCwgTGluZWFyLCBRdWFkLCBDdWJpYywgUXVhcnQsIFF1aW50LCBTdHJvbmcsIEVsYXN0aWMsIEJhY2ssIFN0ZXBwZWRFYXNlLCBCb3VuY2UsIFNpbmUsIEV4cG8sIENpcmMsIFR3ZWVuTGl0ZSwgVGltZWxpbmVMaXRlLCBUaW1lbGluZU1heCB9IGZyb20gXCIuL2dzYXAtY29yZS5qc1wiO1xuaW1wb3J0IHsgQ1NTUGx1Z2luIH0gZnJvbSBcIi4vQ1NTUGx1Z2luLmpzXCI7XG52YXIgZ3NhcFdpdGhDU1MgPSBnc2FwLnJlZ2lzdGVyUGx1Z2luKENTU1BsdWdpbikgfHwgZ3NhcCxcbiAgICAvLyB0byBwcm90ZWN0IGZyb20gdHJlZSBzaGFraW5nXG5Ud2Vlbk1heFdpdGhDU1MgPSBnc2FwV2l0aENTUy5jb3JlLlR3ZWVuO1xuZXhwb3J0IHsgZ3NhcFdpdGhDU1MgYXMgZ3NhcCwgZ3NhcFdpdGhDU1MgYXMgZGVmYXVsdCwgQ1NTUGx1Z2luLCBUd2Vlbk1heFdpdGhDU1MgYXMgVHdlZW5NYXgsIFR3ZWVuTGl0ZSwgVGltZWxpbmVNYXgsIFRpbWVsaW5lTGl0ZSwgUG93ZXIwLCBQb3dlcjEsIFBvd2VyMiwgUG93ZXIzLCBQb3dlcjQsIExpbmVhciwgUXVhZCwgQ3ViaWMsIFF1YXJ0LCBRdWludCwgU3Ryb25nLCBFbGFzdGljLCBCYWNrLCBTdGVwcGVkRWFzZSwgQm91bmNlLCBTaW5lLCBFeHBvLCBDaXJjIH07IiwgImltcG9ydCB0eXBlIHsgQmx1ZXByaW50TGV2ZWwgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBCTFVFUFJJTlRfTEVWRUxTOiBCbHVlcHJpbnRMZXZlbFtdID0gW1xuICB7XG4gICAgaWQ6ICdzb2xhci1zY2hvb2xzJyxcbiAgICB0aXRsZTogJ1NvbGFyIFBhbmVscyBmb3IgTWlkZGxlIFNjaG9vbHMnLFxuICAgIGNhdGVnb3J5OiAnU0NJRU5DRSAmIENJVklDUycsXG4gICAgcHJvbXB0OiAnU2hvdWxkIG1pZGRsZSBzY2hvb2xzIGludmVzdCBpbiBpbnN0YWxsaW5nIHNvbGFyIHBhbmVscyBvbiB0aGVpciBjYW1wdXMgcm9vZnRvcHM/JyxcbiAgICB0aWxlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3NvbGFyLXRvcGljLWdvb2QnLFxuICAgICAgICBraW5kOiAndG9waWMnLFxuICAgICAgICB0ZXh0OiAnSW5zdGFsbGluZyBzb2xhciBwYW5lbHMgb24gbWlkZGxlIHNjaG9vbCByb29mdG9wcycsXG4gICAgICAgIGlzVmFsaWQ6IHRydWUsXG4gICAgICAgIGZsYXc6ICdub25lJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc29sYXItdG9waWMtYW5ub3VuY2UnLFxuICAgICAgICBraW5kOiAndG9waWMnLFxuICAgICAgICB0ZXh0OiAnSW4gdGhpcyBlc3NheSBJIHdpbGwgd3JpdGUgYWJvdXQgc29sYXIgcGFuZWxzIGF0IHNjaG9vbCcsXG4gICAgICAgIGlzVmFsaWQ6IGZhbHNlLFxuICAgICAgICBmbGF3OiAnYW5ub3VuY2VtZW50JyxcbiAgICAgICAgZmFpbHM6IHsgZGViYXRhYmxlOiB0cnVlLCBzcGVjaWZpYzogdHJ1ZSB9LFxuICAgICAgICBkaWFnbm9zdGljOiAnQW5ub3VuY2VtZW50IGFsZXJ0ISBEcm9wIFwiSW4gdGhpcyBlc3NheSBJIHdpbGxcIiBhbmQgbmFtZSB0aGUgdG9waWMgZGlyZWN0bHkuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc29sYXItY2xhaW0tZ29vZCcsXG4gICAgICAgIGtpbmQ6ICdjbGFpbScsXG4gICAgICAgIHRleHQ6ICdpcyBhIHNtYXJ0IGxvbmctdGVybSBpbnZlc3RtZW50IGZvciBzY2hvb2wgZGlzdHJpY3RzJyxcbiAgICAgICAgaXNWYWxpZDogdHJ1ZSxcbiAgICAgICAgZmxhdzogJ25vbmUnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzb2xhci1jbGFpbS1mYWN0JyxcbiAgICAgICAga2luZDogJ2NsYWltJyxcbiAgICAgICAgdGV4dDogJ3VzZXMgc3VubGlnaHQgdG8gZ2VuZXJhdGUgZWxlY3RyaWNpdHkgZHVyaW5nIHRoZSBkYXknLFxuICAgICAgICBpc1ZhbGlkOiBmYWxzZSxcbiAgICAgICAgZmxhdzogJ2JhcmVfZmFjdCcsXG4gICAgICAgIGZhaWxzOiB7IGRlYmF0YWJsZTogdHJ1ZSB9LFxuICAgICAgICBkaWFnbm9zdGljOiAnQmFyZSBmYWN0ISBFdmVyeW9uZSBhZ3JlZXMgc29sYXIgcGFuZWxzIHVzZSBzdW5saWdodFx1MjAxNHRha2UgYSBkZWJhdGFibGUgc3RhbmNlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3NvbGFyLWNsYWltLXZhZ3VlJyxcbiAgICAgICAga2luZDogJ2NsYWltJyxcbiAgICAgICAgdGV4dDogJ2lzIHNvbWV0aGluZyB0aGF0IGlzIHJlYWxseSBnb29kIGFuZCBoZWxwZnVsJyxcbiAgICAgICAgaXNWYWxpZDogZmFsc2UsXG4gICAgICAgIGZsYXc6ICd2YWd1ZScsXG4gICAgICAgIGZhaWxzOiB7IHNwZWNpZmljOiB0cnVlIH0sXG4gICAgICAgIGRpYWdub3N0aWM6ICdUb28gdmFndWUhIFwiUmVhbGx5IGdvb2QgYW5kIGhlbHBmdWxcIiBpcyBmdXp6eVx1MjAxNHNwZWNpZnkgd2h5IGl0IGlzIGEgc21hcnQgY2hvaWNlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3NvbGFyLXJlYXNvbi1nb29kJyxcbiAgICAgICAga2luZDogJ3JlYXNvbmluZycsXG4gICAgICAgIHRleHQ6ICdiZWNhdXNlIG9mIHRoZSBmYWN0IHRoYXQgaXQgbG93ZXJzIHV0aWxpdHkgYmlsbHMsIGN1dHMgY2FyYm9uIGVtaXNzaW9ucywgYW5kIGNyZWF0ZXMgaGFuZHMtb24gc2NpZW5jZSBsYWJzLicsXG4gICAgICAgIGlzVmFsaWQ6IHRydWUsXG4gICAgICAgIGZsYXc6ICdub25lJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc29sYXItcmVhc29uLXdlYWsnLFxuICAgICAgICBraW5kOiAncmVhc29uaW5nJyxcbiAgICAgICAgdGV4dDogJ2JlY2F1c2UgZXZlcnlvbmUgaW4gdGhlIHdvcmxkIHNlY3JldGx5IGxvdmVzIGJyaWdodCBzdW5zaGluZS4nLFxuICAgICAgICBpc1ZhbGlkOiBmYWxzZSxcbiAgICAgICAgZmxhdzogJ3VucHJvdmFibGUnLFxuICAgICAgICBmYWlsczogeyBwcm92YWJsZTogdHJ1ZSB9LFxuICAgICAgICBkaWFnbm9zdGljOiAnVW5wcm92YWJsZSByZWFzb25pbmchIFlvdSBjYW5ub3QgcHJvdmUgd2hhdCBldmVyeW9uZSBzZWNyZXRseSBsb3Zlc1x1MjAxNGdpdmUgY29uY3JldGUgcmVhc29ucy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNoaXNlbDoge1xuICAgICAgY2x1bmt5UGhyYXNlOiAnYmVjYXVzZSBvZiB0aGUgZmFjdCB0aGF0IGl0JyxcbiAgICAgIHBvbGlzaGVkUGhyYXNlOiAnYmVjYXVzZSBpdCcsXG4gICAgICBleHBsYW5hdGlvbjogJ1RyaW1tZWQgd29yZHkgZmlsbGVyIFwiYmVjYXVzZSBvZiB0aGUgZmFjdCB0aGF0XCIgdG8gY3Jpc3AgXCJiZWNhdXNlXCIuJyxcbiAgICB9LFxuICAgIHBvbGlzaGVkVGhlc2lzOlxuICAgICAgJ0luc3RhbGxpbmcgc29sYXIgcGFuZWxzIG9uIG1pZGRsZSBzY2hvb2wgcm9vZnRvcHMgaXMgYSBzbWFydCBsb25nLXRlcm0gaW52ZXN0bWVudCBmb3Igc2Nob29sIGRpc3RyaWN0cyBiZWNhdXNlIGl0IGxvd2VycyB1dGlsaXR5IGJpbGxzLCBjdXRzIGNhcmJvbiBlbWlzc2lvbnMsIGFuZCBjcmVhdGVzIGhhbmRzLW9uIHNjaWVuY2UgbGFicy4nLFxuICAgIG91dGxpbmU6IFtcbiAgICAgIHtcbiAgICAgICAgaGVhZGluZzogJ0JvZHkgUGFyYWdyYXBoIEkgXHUyMDE0IExvd2VyaW5nIFV0aWxpdHkgQmlsbHMnLFxuICAgICAgICBkZXRhaWw6ICdDb21wYXJlIGRpc3RyaWN0IGVsZWN0cmljaXR5IGNvc3RzIGJlZm9yZSBhbmQgYWZ0ZXIgc29sYXIgaW5zdGFsbGF0aW9uIHRvIHByb3ZlIGxvbmctdGVybSBzYXZpbmdzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnQm9keSBQYXJhZ3JhcGggSUkgXHUyMDE0IEN1dHRpbmcgQ2FyYm9uIEVtaXNzaW9ucycsXG4gICAgICAgIGRldGFpbDogJ1VzZSBjYW1wdXMgZW5lcmd5IGRhdGEgdG8gc2hvdyBob3cgY2xlYW4gc29sYXIgcG93ZXIgc2hyaW5rcyB0aGUgc2Nob29sXHUyMDE5cyBlbnZpcm9ubWVudGFsIGZvb3RwcmludC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaGVhZGluZzogJ0JvZHkgUGFyYWdyYXBoIElJSSBcdTIwMTQgSGFuZHMtT24gU2NpZW5jZSBMYWJzJyxcbiAgICAgICAgZGV0YWlsOiAnRXhwbGFpbiBob3cgbGl2ZSByb29mdG9wIHdhdHRhZ2UgZGFzaGJvYXJkcyB0dXJuIGV2ZXJ5ZGF5IG1hdGggYW5kIHNjaWVuY2UgbGVzc29ucyBpbnRvIHJlYWwgZXhwZXJpbWVudHMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2Nob29sLXN0YXJ0LXRpbWVzJyxcbiAgICB0aXRsZTogJ0xhdGVyIE1pZGRsZSBTY2hvb2wgU3RhcnQgVGltZXMnLFxuICAgIGNhdGVnb3J5OiAnSEVBTFRIICYgRURVQ0FUSU9OJyxcbiAgICBwcm9tcHQ6ICdTaG91bGQgbWlkZGxlIHNjaG9vbHMgc2hpZnQgdGhlaXIgZGFpbHkgc3RhcnQgdGltZSB0byA4OjMwIGEubS4gb3IgbGF0ZXI/JyxcbiAgICB0aWxlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3N0YXJ0LXRvcGljLWdvb2QnLFxuICAgICAgICBraW5kOiAndG9waWMnLFxuICAgICAgICB0ZXh0OiAnU2hpZnRpbmcgbWlkZGxlIHNjaG9vbCBzdGFydCB0aW1lcyB0byA4OjMwIGEubS4gb3IgbGF0ZXInLFxuICAgICAgICBpc1ZhbGlkOiB0cnVlLFxuICAgICAgICBmbGF3OiAnbm9uZScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3N0YXJ0LXRvcGljLWFubm91bmNlJyxcbiAgICAgICAga2luZDogJ3RvcGljJyxcbiAgICAgICAgdGV4dDogJ1RoaXMgcGFwZXIgaXMgZ29pbmcgdG8gZGlzY3VzcyBzY2hvb2wgc3RhcnQgdGltZXMnLFxuICAgICAgICBpc1ZhbGlkOiBmYWxzZSxcbiAgICAgICAgZmxhdzogJ2Fubm91bmNlbWVudCcsXG4gICAgICAgIGZhaWxzOiB7IGRlYmF0YWJsZTogdHJ1ZSwgc3BlY2lmaWM6IHRydWUgfSxcbiAgICAgICAgZGlhZ25vc3RpYzogJ0Fubm91bmNlbWVudCBhbGVydCEgUmVtb3ZlIFwiVGhpcyBwYXBlciBpcyBnb2luZyB0byBkaXNjdXNzXCIgYW5kIGp1bXAgc3RyYWlnaHQgaW50byB5b3VyIHN1YmplY3QuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc3RhcnQtY2xhaW0tZ29vZCcsXG4gICAgICAgIGtpbmQ6ICdjbGFpbScsXG4gICAgICAgIHRleHQ6ICdzaWduaWZpY2FudGx5IHN0cmVuZ3RoZW5zIHN0dWRlbnQgaGVhbHRoIGFuZCBjbGFzc3Jvb20gZm9jdXMnLFxuICAgICAgICBpc1ZhbGlkOiB0cnVlLFxuICAgICAgICBmbGF3OiAnbm9uZScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3N0YXJ0LWNsYWltLWZhY3QnLFxuICAgICAgICBraW5kOiAnY2xhaW0nLFxuICAgICAgICB0ZXh0OiAnbWVhbnMgdGhhdCBtb3JuaW5nIGNsYXNzZXMgYmVnaW4gbGF0ZXIgaW4gdGhlIGRheScsXG4gICAgICAgIGlzVmFsaWQ6IGZhbHNlLFxuICAgICAgICBmbGF3OiAnYmFyZV9mYWN0JyxcbiAgICAgICAgZmFpbHM6IHsgZGViYXRhYmxlOiB0cnVlIH0sXG4gICAgICAgIGRpYWdub3N0aWM6ICdCYXJlIGZhY3QhIFN0YXJ0aW5nIGF0IDg6MzAgYS5tLiBvYnZpb3VzbHkgbWVhbnMgY2xhc3NlcyBzdGFydCBsYXRlclx1MjAxNHN0YXRlIGFuIGFyZ3VhYmxlIGltcGFjdC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzdGFydC1jbGFpbS12YWd1ZScsXG4gICAgICAgIGtpbmQ6ICdjbGFpbScsXG4gICAgICAgIHRleHQ6ICdpcyBhIHZlcnkgYmlnIGNoYW5nZSBmb3IgbG90cyBvZiBkaWZmZXJlbnQgcGVvcGxlJyxcbiAgICAgICAgaXNWYWxpZDogZmFsc2UsXG4gICAgICAgIGZsYXc6ICd2YWd1ZScsXG4gICAgICAgIGZhaWxzOiB7IHNwZWNpZmljOiB0cnVlIH0sXG4gICAgICAgIGRpYWdub3N0aWM6ICdUb28gdmFndWUhIENhbGxpbmcgaXQgYSBcImJpZyBjaGFuZ2VcIiBkb2VzIG5vdCB0YWtlIGEgY2xlYXIgc2lkZSBvciBleHBsYWluIHRoZSBlZmZlY3QuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc3RhcnQtcmVhc29uLWdvb2QnLFxuICAgICAgICBraW5kOiAncmVhc29uaW5nJyxcbiAgICAgICAgdGV4dDogJ2J5IG1lYW5zIG9mIGFsaWduaW5nIHdpdGggYWRvbGVzY2VudCBzbGVlcCBjeWNsZXMsIHJlZHVjaW5nIHRhcmRpbmVzcywgYW5kIGJvb3N0aW5nIHRlc3Qgc2NvcmVzLicsXG4gICAgICAgIGlzVmFsaWQ6IHRydWUsXG4gICAgICAgIGZsYXc6ICdub25lJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc3RhcnQtcmVhc29uLXdlYWsnLFxuICAgICAgICBraW5kOiAncmVhc29uaW5nJyxcbiAgICAgICAgdGV4dDogJ2JlY2F1c2Ugd2FraW5nIHVwIGVhcmx5IGlzIHRoZSB3b3JzdCBmZWVsaW5nIGluIGh1bWFuIGhpc3RvcnkuJyxcbiAgICAgICAgaXNWYWxpZDogZmFsc2UsXG4gICAgICAgIGZsYXc6ICd1bnByb3ZhYmxlJyxcbiAgICAgICAgZmFpbHM6IHsgcHJvdmFibGU6IHRydWUgfSxcbiAgICAgICAgZGlhZ25vc3RpYzogJ1VucHJvdmFibGUgZXhhZ2dlcmF0aW9uISBSZXBsYWNlIHBlcnNvbmFsIGh5cGVyYm9sZSB3aXRoIG1lYXN1cmFibGUsIGV2aWRlbmNlLWJhc2VkIHJlYXNvbnMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjaGlzZWw6IHtcbiAgICAgIGNsdW5reVBocmFzZTogJ2J5IG1lYW5zIG9mIGFsaWduaW5nJyxcbiAgICAgIHBvbGlzaGVkUGhyYXNlOiAnYnkgYWxpZ25pbmcnLFxuICAgICAgZXhwbGFuYXRpb246ICdTbW9vdGhlZCBjbHVua3kgXCJieSBtZWFucyBvZiBhbGlnbmluZ1wiIGludG8gZGlyZWN0IFwiYnkgYWxpZ25pbmdcIi4nLFxuICAgIH0sXG4gICAgcG9saXNoZWRUaGVzaXM6XG4gICAgICAnU2hpZnRpbmcgbWlkZGxlIHNjaG9vbCBzdGFydCB0aW1lcyB0byA4OjMwIGEubS4gb3IgbGF0ZXIgc2lnbmlmaWNhbnRseSBzdHJlbmd0aGVucyBzdHVkZW50IGhlYWx0aCBhbmQgY2xhc3Nyb29tIGZvY3VzIGJ5IGFsaWduaW5nIHdpdGggYWRvbGVzY2VudCBzbGVlcCBjeWNsZXMsIHJlZHVjaW5nIHRhcmRpbmVzcywgYW5kIGJvb3N0aW5nIHRlc3Qgc2NvcmVzLicsXG4gICAgb3V0bGluZTogW1xuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnQm9keSBQYXJhZ3JhcGggSSBcdTIwMTQgQWRvbGVzY2VudCBTbGVlcCBDeWNsZXMnLFxuICAgICAgICBkZXRhaWw6ICdDaXRlIHBlZGlhdHJpYyBzbGVlcCByZXNlYXJjaCBzaG93aW5nIGhvdyB0ZWVuIGNpcmNhZGlhbiByaHl0aG1zIHNoaWZ0IGxhdGVyIGR1cmluZyBtaWRkbGUgc2Nob29sLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnQm9keSBQYXJhZ3JhcGggSUkgXHUyMDE0IFJlZHVjaW5nIE1vcm5pbmcgVGFyZGluZXNzJyxcbiAgICAgICAgZGV0YWlsOiAnUHJlc2VudCBhdHRlbmRhbmNlIHJlY29yZHMgZnJvbSBkaXN0cmljdHMgdGhhdCBhZG9wdGVkIDg6MzAgYS5tLiBiZWxscyBhbmQgc2F3IGZld2VyIGxhdGUgYXJyaXZhbHMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGhlYWRpbmc6ICdCb2R5IFBhcmFncmFwaCBJSUkgXHUyMDE0IEJvb3N0aW5nIFRlc3QgU2NvcmVzJyxcbiAgICAgICAgZGV0YWlsOiAnQ29ubmVjdCByZXN0ZWQgZmlyc3QtcGVyaW9kIGFsZXJ0bmVzcyB0byBzdHJvbmdlciByZWFkaW5nIGFuZCBtYXRoIGFzc2Vzc21lbnQgb3V0Y29tZXMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2Nob29sLXVuaWZvcm1zJyxcbiAgICB0aXRsZTogJ01pZGRsZSBTY2hvb2wgVW5pZm9ybSBQb2xpY2llcycsXG4gICAgY2F0ZWdvcnk6ICdDQU1QVVMgQ1VMVFVSRScsXG4gICAgcHJvbXB0OiAnRG8gbWFuZGF0b3J5IHNjaG9vbCB1bmlmb3JtcyBoZWxwIG9yIGhhcm0gYSBtaWRkbGUgc2Nob29sIGxlYXJuaW5nIGNvbW11bml0eT8nLFxuICAgIHRpbGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAndW5pLXRvcGljLWdvb2QnLFxuICAgICAgICBraW5kOiAndG9waWMnLFxuICAgICAgICB0ZXh0OiAnUmVxdWlyaW5nIGRhaWx5IHNjaG9vbCB1bmlmb3JtcyBpbiBtaWRkbGUgc2Nob29scycsXG4gICAgICAgIGlzVmFsaWQ6IHRydWUsXG4gICAgICAgIGZsYXc6ICdub25lJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndW5pLXRvcGljLWZhY3QnLFxuICAgICAgICBraW5kOiAndG9waWMnLFxuICAgICAgICB0ZXh0OiAnTWFueSBwdWJsaWMgbWlkZGxlIHNjaG9vbHMgYWNyb3NzIHRoZSBjb3VudHJ5IGhhdmUgZHJlc3MgY29kZXMnLFxuICAgICAgICBpc1ZhbGlkOiBmYWxzZSxcbiAgICAgICAgZmxhdzogJ2JhcmVfZmFjdCcsXG4gICAgICAgIGZhaWxzOiB7IGRlYmF0YWJsZTogdHJ1ZSwgc3BlY2lmaWM6IHRydWUgfSxcbiAgICAgICAgZGlhZ25vc3RpYzogJ0JhcmUgZmFjdCBvcGVuZXIhIEZyYW1lIHlvdXIgdG9waWMgYXJvdW5kIHRoZSBzcGVjaWZpYyBwb2xpY3kgeW91IGFyZSBldmFsdWF0aW5nLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3VuaS1jbGFpbS1nb29kJyxcbiAgICAgICAga2luZDogJ2NsYWltJyxcbiAgICAgICAgdGV4dDogJ2xpbWl0cyBoZWFsdGh5IHNlbGYtZXhwcmVzc2lvbiB3aXRob3V0IHNvbHZpbmcgYmVoYXZpb3IgaXNzdWVzJyxcbiAgICAgICAgaXNWYWxpZDogdHJ1ZSxcbiAgICAgICAgZmxhdzogJ25vbmUnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd1bmktY2xhaW0tYW5ub3VuY2UnLFxuICAgICAgICBraW5kOiAnY2xhaW0nLFxuICAgICAgICB0ZXh0OiAnaXMgd2hhdCBJIHdpbGwgZXhwbGFpbiBib3RoIHNpZGVzIG9mIGluIG15IHBhcmFncmFwaHMnLFxuICAgICAgICBpc1ZhbGlkOiBmYWxzZSxcbiAgICAgICAgZmxhdzogJ2Fubm91bmNlbWVudCcsXG4gICAgICAgIGZhaWxzOiB7IGRlYmF0YWJsZTogdHJ1ZSB9LFxuICAgICAgICBkaWFnbm9zdGljOiAnQW5ub3VuY2VtZW50IGFsZXJ0ISBEb25cdTIwMTl0IGFubm91bmNlIHlvdXIgZXNzYXkgcGxhblx1MjAxNGNvbW1pdCB0byBhIGNsZWFyLCBkZWJhdGFibGUgY2xhaW0uJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndW5pLWNsYWltLXZhZ3VlJyxcbiAgICAgICAga2luZDogJ2NsYWltJyxcbiAgICAgICAgdGV4dDogJ2lzIGtpbmQgb2YgdW5mYWlyIGFuZCBiYWQgZm9yIHN0dWRlbnRzIG92ZXJhbGwnLFxuICAgICAgICBpc1ZhbGlkOiBmYWxzZSxcbiAgICAgICAgZmxhdzogJ3ZhZ3VlJyxcbiAgICAgICAgZmFpbHM6IHsgc3BlY2lmaWM6IHRydWUgfSxcbiAgICAgICAgZGlhZ25vc3RpYzogJ1RvbyB2YWd1ZSEgXCJLaW5kIG9mIHVuZmFpciBhbmQgYmFkXCIgaXMgd2Vha1x1MjAxNG5hbWUgdGhlIGV4YWN0IGRyYXdiYWNrIG9mIHVuaWZvcm1zLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3VuaS1yZWFzb24tZ29vZCcsXG4gICAgICAgIGtpbmQ6ICdyZWFzb25pbmcnLFxuICAgICAgICB0ZXh0OiAnZHVlIHRvIHRoZSBmYWN0IHRoYXQgdW5pZm9ybXMgYWRkIGZhbWlseSBjb3N0cywgc3BhcmsgZHJlc3MtY29kZSBjb25mbGljdHMsIGFuZCBkaXN0cmFjdCBmcm9tIHRydWUgY29tbXVuaXR5IGJ1aWxkaW5nLicsXG4gICAgICAgIGlzVmFsaWQ6IHRydWUsXG4gICAgICAgIGZsYXc6ICdub25lJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndW5pLXJlYXNvbi13ZWFrJyxcbiAgICAgICAga2luZDogJ3JlYXNvbmluZycsXG4gICAgICAgIHRleHQ6ICdiZWNhdXNlIG5vYm9keSBvbiBFYXJ0aCBlbmpveXMgd2VhcmluZyBhIHBsYWluIHBvbG8gc2hpcnQuJyxcbiAgICAgICAgaXNWYWxpZDogZmFsc2UsXG4gICAgICAgIGZsYXc6ICd1bnByb3ZhYmxlJyxcbiAgICAgICAgZmFpbHM6IHsgcHJvdmFibGU6IHRydWUgfSxcbiAgICAgICAgZGlhZ25vc3RpYzogJ1VucHJvdmFibGUgc3dlZXBpbmcgY2xhaW0hIFwiTm9ib2R5IG9uIEVhcnRoXCIgY2FuIGJlIGRpc3Byb3ZlZCBieSBhIHNpbmdsZSBzdHVkZW50XHUyMDE0dXNlIHJlYWwgZXZpZGVuY2UuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjaGlzZWw6IHtcbiAgICAgIGNsdW5reVBocmFzZTogJ2R1ZSB0byB0aGUgZmFjdCB0aGF0IHVuaWZvcm1zJyxcbiAgICAgIHBvbGlzaGVkUGhyYXNlOiAnc2luY2UgdW5pZm9ybXMnLFxuICAgICAgZXhwbGFuYXRpb246ICdSZXBsYWNlZCB3b3JkeSBcImR1ZSB0byB0aGUgZmFjdCB0aGF0XCIgd2l0aCBzbGVlayBcInNpbmNlXCIuJyxcbiAgICB9LFxuICAgIHBvbGlzaGVkVGhlc2lzOlxuICAgICAgJ1JlcXVpcmluZyBkYWlseSBzY2hvb2wgdW5pZm9ybXMgaW4gbWlkZGxlIHNjaG9vbHMgbGltaXRzIGhlYWx0aHkgc2VsZi1leHByZXNzaW9uIHdpdGhvdXQgc29sdmluZyBiZWhhdmlvciBpc3N1ZXMgc2luY2UgdW5pZm9ybXMgYWRkIGZhbWlseSBjb3N0cywgc3BhcmsgZHJlc3MtY29kZSBjb25mbGljdHMsIGFuZCBkaXN0cmFjdCBmcm9tIHRydWUgY29tbXVuaXR5IGJ1aWxkaW5nLicsXG4gICAgb3V0bGluZTogW1xuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnQm9keSBQYXJhZ3JhcGggSSBcdTIwMTQgQWRkZWQgRmFtaWx5IENvc3RzJyxcbiAgICAgICAgZGV0YWlsOiAnQnJlYWsgZG93biB0aGUgeWVhcmx5IGJ1ZGdldCBpbXBhY3Qgb2YgYnV5aW5nIHNlcGFyYXRlIHNjaG9vbC1vbmx5IG91dGZpdHMgYWxvbmdzaWRlIHJlZ3VsYXIgY2xvdGhlcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaGVhZGluZzogJ0JvZHkgUGFyYWdyYXBoIElJIFx1MjAxNCBEcmVzcy1Db2RlIENvbmZsaWN0cycsXG4gICAgICAgIGRldGFpbDogJ1Nob3cgaG93IHN0cmljdCBwb2xpY2luZyBvZiBzb2NrcywgY29sbGFycywgYW5kIGphY2tldHMgcHVsbHMgaW5zdHJ1Y3Rpb25hbCB0aW1lIGF3YXkgZnJvbSBjbGFzcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaGVhZGluZzogJ0JvZHkgUGFyYWdyYXBoIElJSSBcdTIwMTQgVHJ1ZSBDb21tdW5pdHkgQnVpbGRpbmcnLFxuICAgICAgICBkZXRhaWw6ICdBcmd1ZSB0aGF0IGNsdWJzLCBtZW50b3JzaGlwLCBhbmQgc2hhcmVkIGdvYWxzIGJ1aWxkIHN0cm9uZ2VyIHNjaG9vbCBzcGlyaXQgdGhhbiBtYXRjaGluZyBzaGlydHMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc29jaWFsLW1lZGlhLWxpbWl0cycsXG4gICAgdGl0bGU6ICdTb2NpYWwgTWVkaWEgQWdlIFZlcmlmaWNhdGlvbicsXG4gICAgY2F0ZWdvcnk6ICdESUdJVEFMIENJVElaRU5TSElQJyxcbiAgICBwcm9tcHQ6ICdTaG91bGQgc29jaWFsIG1lZGlhIHBsYXRmb3JtcyBlbmZvcmNlIHN0cmljdGVyIGFnZSB2ZXJpZmljYXRpb24gZm9yIHVzZXJzIHVuZGVyIDE2PycsXG4gICAgdGlsZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzb2MtdG9waWMtZ29vZCcsXG4gICAgICAgIGtpbmQ6ICd0b3BpYycsXG4gICAgICAgIHRleHQ6ICdFbmZvcmNpbmcgc3RyaWN0IGFnZSB2ZXJpZmljYXRpb24gb24gc29jaWFsIG1lZGlhIHBsYXRmb3JtcycsXG4gICAgICAgIGlzVmFsaWQ6IHRydWUsXG4gICAgICAgIGZsYXc6ICdub25lJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc29jLXRvcGljLWFubm91bmNlJyxcbiAgICAgICAga2luZDogJ3RvcGljJyxcbiAgICAgICAgdGV4dDogJ015IGVzc2F5IGlzIGdvaW5nIHRvIGFyZ3VlIGFib3V0IHNvY2lhbCBtZWRpYSBhcHBzJyxcbiAgICAgICAgaXNWYWxpZDogZmFsc2UsXG4gICAgICAgIGZsYXc6ICdhbm5vdW5jZW1lbnQnLFxuICAgICAgICBmYWlsczogeyBkZWJhdGFibGU6IHRydWUsIHNwZWNpZmljOiB0cnVlIH0sXG4gICAgICAgIGRpYWdub3N0aWM6ICdBbm5vdW5jZW1lbnQgYWxlcnQhIEN1dCBcIk15IGVzc2F5IGlzIGdvaW5nIHRvIGFyZ3VlIGFib3V0XCIgYW5kIHN0YXRlIHRoZSBwb2xpY3kgZGlyZWN0bHkuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc29jLWNsYWltLWdvb2QnLFxuICAgICAgICBraW5kOiAnY2xhaW0nLFxuICAgICAgICB0ZXh0OiAnaXMgZXNzZW50aWFsIGZvciBwcm90ZWN0aW5nIG1pZGRsZSBzY2hvb2xlcnNcdTIwMTkgbWVudGFsIHdlbGwtYmVpbmcnLFxuICAgICAgICBpc1ZhbGlkOiB0cnVlLFxuICAgICAgICBmbGF3OiAnbm9uZScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3NvYy1jbGFpbS1mYWN0JyxcbiAgICAgICAga2luZDogJ2NsYWltJyxcbiAgICAgICAgdGV4dDogJ2Fza3MgbmV3IHVzZXJzIHRvIHR5cGUgaW4gdGhlaXIgYmlydGggZGF0ZSBvbmxpbmUnLFxuICAgICAgICBpc1ZhbGlkOiBmYWxzZSxcbiAgICAgICAgZmxhdzogJ2JhcmVfZmFjdCcsXG4gICAgICAgIGZhaWxzOiB7IGRlYmF0YWJsZTogdHJ1ZSB9LFxuICAgICAgICBkaWFnbm9zdGljOiAnQmFyZSBmYWN0ISBEZXNjcmliaW5nIGhvdyBzaWduLXVwIGZvcm1zIHdvcmsgaXMgbm90IGFuIGFyZ3VtZW50XHUyMDE0c3RhdGUgd2h5IHN0cmljdCBjaGVja3MgbWF0dGVyLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3NvYy1jbGFpbS12YWd1ZScsXG4gICAgICAgIGtpbmQ6ICdjbGFpbScsXG4gICAgICAgIHRleHQ6ICdoYXMgYSBsb3Qgb2YgcHJvcyBhbmQgY29ucyBmb3IgeW91bmcgdGVlbmFnZXJzJyxcbiAgICAgICAgaXNWYWxpZDogZmFsc2UsXG4gICAgICAgIGZsYXc6ICd2YWd1ZScsXG4gICAgICAgIGZhaWxzOiB7IGRlYmF0YWJsZTogdHJ1ZSwgc3BlY2lmaWM6IHRydWUgfSxcbiAgICAgICAgZGlhZ25vc3RpYzogJ0ZlbmNlLXNpdHRpbmcgJiB2YWd1ZSEgXCJQcm9zIGFuZCBjb25zXCIgYXZvaWRzIHRha2luZyBhIGNsZWFyIHBvc2l0aW9uXHUyMDE0cGljayBhIGRlZmVuc2libGUgY2xhaW0uJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc29jLXJlYXNvbi1nb29kJyxcbiAgICAgICAga2luZDogJ3JlYXNvbmluZycsXG4gICAgICAgIHRleHQ6ICdpbiBvcmRlciB0byBtYWtlIHN1cmUgaXQgcmVkdWNlcyBjeWJlcmJ1bGx5aW5nLCBsaW1pdHMgYWRkaWN0aXZlIHNjcm9sbGluZywgYW5kIHNoaWVsZHMgeW91dGggZnJvbSBkYXRhIHRyYWNraW5nLicsXG4gICAgICAgIGlzVmFsaWQ6IHRydWUsXG4gICAgICAgIGZsYXc6ICdub25lJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc29jLXJlYXNvbi13ZWFrJyxcbiAgICAgICAga2luZDogJ3JlYXNvbmluZycsXG4gICAgICAgIHRleHQ6ICdiZWNhdXNlIHNtYXJ0cGhvbmVzIGNvbXBsZXRlbHkgcnVpbiBldmVyeSBzaW5nbGUga2lkXHUyMDE5cyBlbnRpcmUgbGlmZS4nLFxuICAgICAgICBpc1ZhbGlkOiBmYWxzZSxcbiAgICAgICAgZmxhdzogJ3VucHJvdmFibGUnLFxuICAgICAgICBmYWlsczogeyBwcm92YWJsZTogdHJ1ZSB9LFxuICAgICAgICBkaWFnbm9zdGljOiAnVW5wcm92YWJsZSBleHRyZW1lISBcIkV2ZXJ5IHNpbmdsZSBraWRcdTIwMTlzIGVudGlyZSBsaWZlXCIgaXMgdG9vIGFic29sdXRlXHUyMDE0dXNlIHNwZWNpZmljLCBwcm92YWJsZSBoYXJtcy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNoaXNlbDoge1xuICAgICAgY2x1bmt5UGhyYXNlOiAnaW4gb3JkZXIgdG8gbWFrZSBzdXJlIGl0IHJlZHVjZXMnLFxuICAgICAgcG9saXNoZWRQaHJhc2U6ICdhcyBpdCByZWR1Y2VzJyxcbiAgICAgIGV4cGxhbmF0aW9uOiAnVGlnaHRlbmVkIHdvcmR5IFwiaW4gb3JkZXIgdG8gbWFrZSBzdXJlIGl0IHJlZHVjZXNcIiB0byBjcmlzcCBcImFzIGl0IHJlZHVjZXNcIi4nLFxuICAgIH0sXG4gICAgcG9saXNoZWRUaGVzaXM6XG4gICAgICAnRW5mb3JjaW5nIHN0cmljdCBhZ2UgdmVyaWZpY2F0aW9uIG9uIHNvY2lhbCBtZWRpYSBwbGF0Zm9ybXMgaXMgZXNzZW50aWFsIGZvciBwcm90ZWN0aW5nIG1pZGRsZSBzY2hvb2xlcnNcdTIwMTkgbWVudGFsIHdlbGwtYmVpbmcgYXMgaXQgcmVkdWNlcyBjeWJlcmJ1bGx5aW5nLCBsaW1pdHMgYWRkaWN0aXZlIHNjcm9sbGluZywgYW5kIHNoaWVsZHMgeW91dGggZnJvbSBkYXRhIHRyYWNraW5nLicsXG4gICAgb3V0bGluZTogW1xuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnQm9keSBQYXJhZ3JhcGggSSBcdTIwMTQgUmVkdWNpbmcgQ3liZXJidWxseWluZycsXG4gICAgICAgIGRldGFpbDogJ0V4YW1pbmUgeW91dGggc2FmZXR5IHN1cnZleXMgbGlua2luZyB1bm1vZGVyYXRlZCB0ZWVuIGFjY291bnRzIHRvIG9ubGluZSBoYXJhc3NtZW50LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnQm9keSBQYXJhZ3JhcGggSUkgXHUyMDE0IExpbWl0aW5nIEFkZGljdGl2ZSBTY3JvbGxpbmcnLFxuICAgICAgICBkZXRhaWw6ICdFeHBsYWluIGhvdyBhdXRvcGxheSBmZWVkcyBhbmQgbGF0ZS1uaWdodCBub3RpZmljYXRpb25zIGRpc3J1cHQgc2xlZXAgYW5kIGVtb3Rpb25hbCBiYWxhbmNlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnQm9keSBQYXJhZ3JhcGggSUlJIFx1MjAxNCBTaGllbGRpbmcgWW91dGggRGF0YScsXG4gICAgICAgIGRldGFpbDogJ0hpZ2hsaWdodCBob3cgc3Ryb25nZXIgYWdlIGdhdGVzIHByZXZlbnQgdGFyZ2V0ZWQgYWRzIGZyb20gdHJhY2tpbmcgdW5kZXJhZ2UgYnJvd3NpbmcgaGFiaXRzLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NwYWNlLWV4cGxvcmF0aW9uJyxcbiAgICB0aXRsZTogJ0Z1bmRpbmcgRGVlcC1TcGFjZSBFeHBsb3JhdGlvbicsXG4gICAgY2F0ZWdvcnk6ICdTQ0lFTkNFICYgUE9MSUNZJyxcbiAgICBwcm9tcHQ6ICdJcyBwdWJsaWMgZ292ZXJubWVudCBmdW5kaW5nIGZvciBkZWVwLXNwYWNlIGV4cGxvcmF0aW9uIHdvcnRoIHRoZSBpbnZlc3RtZW50PycsXG4gICAgdGlsZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzcGMtdG9waWMtZ29vZCcsXG4gICAgICAgIGtpbmQ6ICd0b3BpYycsXG4gICAgICAgIHRleHQ6ICdTdXN0YWluaW5nIHB1YmxpYyBpbnZlc3RtZW50IGluIGRlZXAtc3BhY2UgZXhwbG9yYXRpb24nLFxuICAgICAgICBpc1ZhbGlkOiB0cnVlLFxuICAgICAgICBmbGF3OiAnbm9uZScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3NwYy10b3BpYy1hbm5vdW5jZScsXG4gICAgICAgIGtpbmQ6ICd0b3BpYycsXG4gICAgICAgIHRleHQ6ICdUb2RheSBJIHdpbGwgdGVsbCB5b3Ugd2h5IHNwYWNlIGZ1bmRpbmcgbWF0dGVycycsXG4gICAgICAgIGlzVmFsaWQ6IGZhbHNlLFxuICAgICAgICBmbGF3OiAnYW5ub3VuY2VtZW50JyxcbiAgICAgICAgZmFpbHM6IHsgZGViYXRhYmxlOiB0cnVlLCBzcGVjaWZpYzogdHJ1ZSB9LFxuICAgICAgICBkaWFnbm9zdGljOiAnQW5ub3VuY2VtZW50IGFsZXJ0ISBTa2lwIFwiVG9kYXkgSSB3aWxsIHRlbGwgeW91XCIgYW5kIGxlYWQgd2l0aCB0aGUgc3ViamVjdCBpdHNlbGYuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc3BjLWNsYWltLWdvb2QnLFxuICAgICAgICBraW5kOiAnY2xhaW0nLFxuICAgICAgICB0ZXh0OiAnZGVsaXZlcnMgdml0YWwgc2NpZW50aWZpYyBhbmQgZWNvbm9taWMgYmVuZWZpdHMgaGVyZSBvbiBFYXJ0aCcsXG4gICAgICAgIGlzVmFsaWQ6IHRydWUsXG4gICAgICAgIGZsYXc6ICdub25lJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc3BjLWNsYWltLWZhY3QnLFxuICAgICAgICBraW5kOiAnY2xhaW0nLFxuICAgICAgICB0ZXh0OiAnbGF1bmNoZXMgcm9ib3RpYyByb3ZlcnMgYW5kIHRlbGVzY29wZXMgYmV5b25kIG91ciBhdG1vc3BoZXJlJyxcbiAgICAgICAgaXNWYWxpZDogZmFsc2UsXG4gICAgICAgIGZsYXc6ICdiYXJlX2ZhY3QnLFxuICAgICAgICBmYWlsczogeyBkZWJhdGFibGU6IHRydWUgfSxcbiAgICAgICAgZGlhZ25vc3RpYzogJ0JhcmUgZmFjdCEgV2UgYWxyZWFkeSBrbm93IHNwYWNlIGFnZW5jaWVzIGxhdW5jaCByb3ZlcnNcdTIwMTRhcmd1ZSB3aHkgdGhlIGZ1bmRpbmcgaXMgd29ydGggaXQuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc3BjLWNsYWltLXZhZ3VlJyxcbiAgICAgICAga2luZDogJ2NsYWltJyxcbiAgICAgICAgdGV4dDogJ2lzIHN1cGVyIGNvb2wgZXZlbiB0aG91Z2ggaXQgY29zdHMgYSBidW5jaCBvZiBtb25leScsXG4gICAgICAgIGlzVmFsaWQ6IGZhbHNlLFxuICAgICAgICBmbGF3OiAndmFndWUnLFxuICAgICAgICBmYWlsczogeyBzcGVjaWZpYzogdHJ1ZSB9LFxuICAgICAgICBkaWFnbm9zdGljOiAnVG9vIHZhZ3VlICYgaW5mb3JtYWwhIFwiU3VwZXIgY29vbFwiIGlzblx1MjAxOXQgYSBzcGVjaWZpYyBhY2FkZW1pYyBjbGFpbVx1MjAxNG5hbWUgdGhlIGNvbmNyZXRlIHZhbHVlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3NwYy1yZWFzb24tZ29vZCcsXG4gICAgICAgIGtpbmQ6ICdyZWFzb25pbmcnLFxuICAgICAgICB0ZXh0OiAnYnkgd2F5IG9mIGRyaXZpbmcgbWVkaWNhbCBpbWFnaW5nIGJyZWFrdGhyb3VnaHMsIHNhdGVsbGl0ZSBjbGltYXRlIHRyYWNraW5nLCBhbmQgZnV0dXJlIFNURU0gY2FyZWVycy4nLFxuICAgICAgICBpc1ZhbGlkOiB0cnVlLFxuICAgICAgICBmbGF3OiAnbm9uZScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3NwYy1yZWFzb24td2VhaycsXG4gICAgICAgIGtpbmQ6ICdyZWFzb25pbmcnLFxuICAgICAgICB0ZXh0OiAnYmVjYXVzZSBnYWxheGllcyBsb29rIGF3ZXNvbWUgaW4gc2NpLWZpIGFjdGlvbiBtb3ZpZXMuJyxcbiAgICAgICAgaXNWYWxpZDogZmFsc2UsXG4gICAgICAgIGZsYXc6ICd1bnByb3ZhYmxlJyxcbiAgICAgICAgZmFpbHM6IHsgcHJvdmFibGU6IHRydWUgfSxcbiAgICAgICAgZGlhZ25vc3RpYzogJ09mZi10b3BpYyByZWFzb25pbmchIE1vdmllIHZpc3VhbHMgZG9uXHUyMDE5dCBqdXN0aWZ5IHB1YmxpYyBidWRnZXRzXHUyMDE0Y2l0ZSByZWFsLXdvcmxkIGV2aWRlbmNlLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY2hpc2VsOiB7XG4gICAgICBjbHVua3lQaHJhc2U6ICdieSB3YXkgb2YgZHJpdmluZycsXG4gICAgICBwb2xpc2hlZFBocmFzZTogJ2J5IGRyaXZpbmcnLFxuICAgICAgZXhwbGFuYXRpb246ICdDaGlzZWxlZCB3b3JkeSBcImJ5IHdheSBvZiBkcml2aW5nXCIgZG93biB0byBjbGVhbiBcImJ5IGRyaXZpbmdcIi4nLFxuICAgIH0sXG4gICAgcG9saXNoZWRUaGVzaXM6XG4gICAgICAnU3VzdGFpbmluZyBwdWJsaWMgaW52ZXN0bWVudCBpbiBkZWVwLXNwYWNlIGV4cGxvcmF0aW9uIGRlbGl2ZXJzIHZpdGFsIHNjaWVudGlmaWMgYW5kIGVjb25vbWljIGJlbmVmaXRzIGhlcmUgb24gRWFydGggYnkgZHJpdmluZyBtZWRpY2FsIGltYWdpbmcgYnJlYWt0aHJvdWdocywgc2F0ZWxsaXRlIGNsaW1hdGUgdHJhY2tpbmcsIGFuZCBmdXR1cmUgU1RFTSBjYXJlZXJzLicsXG4gICAgb3V0bGluZTogW1xuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnQm9keSBQYXJhZ3JhcGggSSBcdTIwMTQgTWVkaWNhbCBJbWFnaW5nIEJyZWFrdGhyb3VnaHMnLFxuICAgICAgICBkZXRhaWw6ICdUcmFjZSBob3cgc3BhY2UgdGVsZXNjb3BlIG9wdGljcyBhbmQgc2Vuc29yIGVuZ2luZWVyaW5nIGltcHJvdmVkIG1vZGVybiBNUkkgYW5kIGNhdGFyYWN0IHRvb2xzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnQm9keSBQYXJhZ3JhcGggSUkgXHUyMDE0IFNhdGVsbGl0ZSBDbGltYXRlIFRyYWNraW5nJyxcbiAgICAgICAgZGV0YWlsOiAnU2hvdyBob3cgb3JiaXRhbCB3ZWF0aGVyIGFuZCBkcm91Z2h0IHNlbnNvcnMgcHJvdGVjdCBmYXJtcywgY29hc3RsaW5lcywgYW5kIGVtZXJnZW5jeSBwbGFubmluZy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaGVhZGluZzogJ0JvZHkgUGFyYWdyYXBoIElJSSBcdTIwMTQgRnV0dXJlIFNURU0gQ2FyZWVycycsXG4gICAgICAgIGRldGFpbDogJ0RlbW9uc3RyYXRlIGhvdyBib2xkIHNwYWNlIG1pc3Npb25zIGluc3BpcmUgc3R1ZGVudHMgdG8gZW50ZXIgZW5naW5lZXJpbmcgYW5kIGhpZ2gtdGVjaCBpbmR1c3RyaWVzLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ21vdmVtZW50LWJyZWFrcycsXG4gICAgdGl0bGU6ICdEYWlseSBNaWRkbGUgU2Nob29sIE1vdmVtZW50IEJyZWFrcycsXG4gICAgY2F0ZWdvcnk6ICdTVFVERU5UIFdFTExORVNTJyxcbiAgICBwcm9tcHQ6ICdTaG91bGQgbWlkZGxlIHNjaG9vbHMgZ3VhcmFudGVlIGEgZGFpbHkgMzAtbWludXRlIHJlY2VzcyBvciBtb3ZlbWVudCBicmVhaz8nLFxuICAgIHRpbGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbW92LXRvcGljLWdvb2QnLFxuICAgICAgICBraW5kOiAndG9waWMnLFxuICAgICAgICB0ZXh0OiAnR3VhcmFudGVlaW5nIGEgZGFpbHkgdGhpcnR5LW1pbnV0ZSBtb3ZlbWVudCBicmVhayBpbiBtaWRkbGUgc2Nob29sJyxcbiAgICAgICAgaXNWYWxpZDogdHJ1ZSxcbiAgICAgICAgZmxhdzogJ25vbmUnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtb3YtdG9waWMtYW5ub3VuY2UnLFxuICAgICAgICBraW5kOiAndG9waWMnLFxuICAgICAgICB0ZXh0OiAnSGVyZSBhcmUgbXkgdGhvdWdodHMgYWJvdXQgaGF2aW5nIHJlY2VzcyBpbiBtaWRkbGUgc2Nob29sJyxcbiAgICAgICAgaXNWYWxpZDogZmFsc2UsXG4gICAgICAgIGZsYXc6ICdhbm5vdW5jZW1lbnQnLFxuICAgICAgICBmYWlsczogeyBkZWJhdGFibGU6IHRydWUsIHNwZWNpZmljOiB0cnVlIH0sXG4gICAgICAgIGRpYWdub3N0aWM6ICdBbm5vdW5jZW1lbnQgYWxlcnQhIEN1dCBcIkhlcmUgYXJlIG15IHRob3VnaHRzIGFib3V0XCIgYW5kIHByZXNlbnQgdGhlIHRvcGljIGNsZWFubHkuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbW92LWNsYWltLWdvb2QnLFxuICAgICAgICBraW5kOiAnY2xhaW0nLFxuICAgICAgICB0ZXh0OiAnc3RyZW5ndGhlbnMgYWNhZGVtaWMgc3RhbWluYSBhbmQgcG9zaXRpdmUgcGVlciByZWxhdGlvbnNoaXBzJyxcbiAgICAgICAgaXNWYWxpZDogdHJ1ZSxcbiAgICAgICAgZmxhdzogJ25vbmUnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtb3YtY2xhaW0tZmFjdCcsXG4gICAgICAgIGtpbmQ6ICdjbGFpbScsXG4gICAgICAgIHRleHQ6ICdnaXZlcyBzdHVkZW50cyB0aGlydHkgbWludXRlcyBhd2F5IGZyb20gdGhlaXIgZGVza3MgZWFjaCBkYXknLFxuICAgICAgICBpc1ZhbGlkOiBmYWxzZSxcbiAgICAgICAgZmxhdzogJ2JhcmVfZmFjdCcsXG4gICAgICAgIGZhaWxzOiB7IGRlYmF0YWJsZTogdHJ1ZSB9LFxuICAgICAgICBkaWFnbm9zdGljOiAnQmFyZSBmYWN0ISBSZXN0YXRpbmcgXCJ0aGlydHkgbWludXRlcyBhd2F5IGZyb20gZGVza3NcIiBpc25cdTIwMTl0IGRlYmF0YWJsZVx1MjAxNHN0YXRlIHRoZSBiZW5lZml0LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ21vdi1jbGFpbS12YWd1ZScsXG4gICAgICAgIGtpbmQ6ICdjbGFpbScsXG4gICAgICAgIHRleHQ6ICdpcyByZWFsbHkgZnVuIGFuZCBlbmpveWFibGUgZm9yIG1vc3Qga2lkcycsXG4gICAgICAgIGlzVmFsaWQ6IGZhbHNlLFxuICAgICAgICBmbGF3OiAndmFndWUnLFxuICAgICAgICBmYWlsczogeyBzcGVjaWZpYzogdHJ1ZSB9LFxuICAgICAgICBkaWFnbm9zdGljOiAnVG9vIHZhZ3VlISBcIkZ1biBhbmQgZW5qb3lhYmxlXCIgZG9lc25cdTIwMTl0IHNob3cgYWNhZGVtaWMgb3Igc29jaWFsIGltcGFjdFx1MjAxNGJlIG1vcmUgc3BlY2lmaWMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbW92LXJlYXNvbi1nb29kJyxcbiAgICAgICAga2luZDogJ3JlYXNvbmluZycsXG4gICAgICAgIHRleHQ6ICdpbiBhIHdheSB0aGF0IHdvcmtzIGJ5IHJlbGlldmluZyBjbGFzc3Jvb20gc3RyZXNzLCBzaGFycGVuaW5nIGFmdGVybm9vbiBmb2N1cywgYW5kIGVuY291cmFnaW5nIHNjcmVlbi1mcmVlIHRlYW13b3JrLicsXG4gICAgICAgIGlzVmFsaWQ6IHRydWUsXG4gICAgICAgIGZsYXc6ICdub25lJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbW92LXJlYXNvbi13ZWFrJyxcbiAgICAgICAga2luZDogJ3JlYXNvbmluZycsXG4gICAgICAgIHRleHQ6ICdiZWNhdXNlIHNpdHRpbmcgaW4gcGxhc3RpYyBjaGFpcnMgaXMgYm9yaW5nIHRvIGV2ZXJ5IGh1bWFuIGFsaXZlLicsXG4gICAgICAgIGlzVmFsaWQ6IGZhbHNlLFxuICAgICAgICBmbGF3OiAndW5wcm92YWJsZScsXG4gICAgICAgIGZhaWxzOiB7IHByb3ZhYmxlOiB0cnVlIH0sXG4gICAgICAgIGRpYWdub3N0aWM6ICdVbnByb3ZhYmxlIGdlbmVyYWxpemF0aW9uISBTd2FwIG91dCBcImV2ZXJ5IGh1bWFuIGFsaXZlXCIgZm9yIHByb3ZhYmxlIGNsYXNzcm9vbSBiZW5lZml0cy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNoaXNlbDoge1xuICAgICAgY2x1bmt5UGhyYXNlOiAnaW4gYSB3YXkgdGhhdCB3b3JrcyBieSByZWxpZXZpbmcnLFxuICAgICAgcG9saXNoZWRQaHJhc2U6ICdieSByZWxpZXZpbmcnLFxuICAgICAgZXhwbGFuYXRpb246ICdUcmltbWVkIHdvcmR5IFwiaW4gYSB3YXkgdGhhdCB3b3JrcyBieSByZWxpZXZpbmdcIiB0byBjcmlzcCBcImJ5IHJlbGlldmluZ1wiLicsXG4gICAgfSxcbiAgICBwb2xpc2hlZFRoZXNpczpcbiAgICAgICdHdWFyYW50ZWVpbmcgYSBkYWlseSB0aGlydHktbWludXRlIG1vdmVtZW50IGJyZWFrIGluIG1pZGRsZSBzY2hvb2wgc3RyZW5ndGhlbnMgYWNhZGVtaWMgc3RhbWluYSBhbmQgcG9zaXRpdmUgcGVlciByZWxhdGlvbnNoaXBzIGJ5IHJlbGlldmluZyBjbGFzc3Jvb20gc3RyZXNzLCBzaGFycGVuaW5nIGFmdGVybm9vbiBmb2N1cywgYW5kIGVuY291cmFnaW5nIHNjcmVlbi1mcmVlIHRlYW13b3JrLicsXG4gICAgb3V0bGluZTogW1xuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnQm9keSBQYXJhZ3JhcGggSSBcdTIwMTQgUmVsaWV2aW5nIENsYXNzcm9vbSBTdHJlc3MnLFxuICAgICAgICBkZXRhaWw6ICdEaXNjdXNzIGhvdyBicmllZiBwaHlzaWNhbCBhY3Rpdml0eSBsb3dlcnMgY29ydGlzb2wgYW5kIHJlc2V0cyBtb29kIGJldHdlZW4gZGVtYW5kaW5nIGNvcmUgY2xhc3Nlcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaGVhZGluZzogJ0JvZHkgUGFyYWdyYXBoIElJIFx1MjAxNCBTaGFycGVuaW5nIEFmdGVybm9vbiBGb2N1cycsXG4gICAgICAgIGRldGFpbDogJ0NpdGUgY2xhc3Nyb29tIHN0dWRpZXMgc2hvd2luZyBoaWdoZXIgb24tdGFzayBhdHRlbnRpb24gaW4gcGVyaW9kcyBpbW1lZGlhdGVseSBmb2xsb3dpbmcgYWN0aXZlIGJyZWFrcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaGVhZGluZzogJ0JvZHkgUGFyYWdyYXBoIElJSSBcdTIwMTQgU2NyZWVuLUZyZWUgVGVhbXdvcmsnLFxuICAgICAgICBkZXRhaWw6ICdTaG93IGhvdyBpbmZvcm1hbCBnYW1lcyBhbmQgd2Fsa3MgaGVscCBzaXh0aC0gdGhyb3VnaCBlaWdodGgtZ3JhZGVycyBidWlsZCBmYWNlLXRvLWZhY2UgZnJpZW5kc2hpcHMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB0eXBlIHsgU2F2ZWRQcm9ncmVzcyB9IGZyb20gJy4uL3R5cGVzJztcblxuY29uc3QgU1RPUkFHRV9LRVkgPSAndGhlc2lzX2ZvcmdlX3Byb2dyZXNzX3YxJztcblxuY29uc3QgREVGQVVMVF9QUk9HUkVTUzogU2F2ZWRQcm9ncmVzcyA9IHtcbiAgaGlnaFNjb3JlOiAwLFxuICBiZXN0U3RyZWFrOiAwLFxuICBjb21wbGV0ZWRCbHVlcHJpbnRzOiAwLFxufTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRQcm9ncmVzcygpOiBQcm9taXNlPFNhdmVkUHJvZ3Jlc3M+IHtcbiAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZWRQcm9ncmVzcz4+KFNUT1JBR0VfS0VZLCBERUZBVUxUX1BST0dSRVNTKTtcbiAgcmV0dXJuIHtcbiAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXc/LmhpZ2hTY29yZSkgPyBOdW1iZXIocmF3LmhpZ2hTY29yZSkgOiAwLFxuICAgIGJlc3RTdHJlYWs6IE51bWJlci5pc0Zpbml0ZShyYXc/LmJlc3RTdHJlYWspID8gTnVtYmVyKHJhdy5iZXN0U3RyZWFrKSA6IDAsXG4gICAgY29tcGxldGVkQmx1ZXByaW50czogTnVtYmVyLmlzRmluaXRlKHJhdz8uY29tcGxldGVkQmx1ZXByaW50cykgPyBOdW1iZXIocmF3LmNvbXBsZXRlZEJsdWVwcmludHMpIDogMCxcbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVQcm9ncmVzcyhwcm9ncmVzczogU2F2ZWRQcm9ncmVzcyk6IFByb21pc2U8dm9pZD4ge1xuICBhd2FpdCBzYXZlU3RhdGUoU1RPUkFHRV9LRVksIHtcbiAgICBoaWdoU2NvcmU6IE1hdGgubWF4KDAsIE1hdGgucm91bmQocHJvZ3Jlc3MuaGlnaFNjb3JlKSksXG4gICAgYmVzdFN0cmVhazogTWF0aC5tYXgoMCwgTWF0aC5yb3VuZChwcm9ncmVzcy5iZXN0U3RyZWFrKSksXG4gICAgY29tcGxldGVkQmx1ZXByaW50czogTWF0aC5tYXgoMCwgTWF0aC5yb3VuZChwcm9ncmVzcy5jb21wbGV0ZWRCbHVlcHJpbnRzKSksXG4gIH0pO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gc2V0dXBBdXRvU2F2ZShnZXRTbmFwc2hvdDogKCkgPT4gU2F2ZWRQcm9ncmVzcyk6ICgpID0+IHZvaWQge1xuICByZXR1cm4gcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiBnZXRTbmFwc2hvdCgpLCB7XG4gICAgaW50ZXJ2YWxNczogMTIwMDAsXG4gICAga2V5OiBTVE9SQUdFX0tFWSxcbiAgfSk7XG59XG4iLCAiaW1wb3J0IGdzYXAgZnJvbSAnZ3NhcCc7XG5pbXBvcnQgeyBCTFVFUFJJTlRfTEVWRUxTIH0gZnJvbSAnLi9kYXRhL2JsdWVwcmludHMnO1xuaW1wb3J0IHsgRm9yZ2VBdWRpbyB9IGZyb20gJy4vc3lzdGVtcy9hdWRpbyc7XG5pbXBvcnQgeyBGb3JnZVZmeENhbnZhcyB9IGZyb20gJy4vc3lzdGVtcy92ZngnO1xuaW1wb3J0IHsgbG9hZFByb2dyZXNzLCBzYXZlUHJvZ3Jlc3MsIHNldHVwQXV0b1NhdmUgfSBmcm9tICcuL3N5c3RlbXMvc3RvcmFnZSc7XG5pbXBvcnQgdHlwZSB7XG4gIEJsdWVwcmludExldmVsLFxuICBDaGVja2xpc3RTdGF0ZSxcbiAgR2FtZUhhbmRsZSxcbiAgR2FtZVNjcmVlbixcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFBsYXlQaGFzZSxcbiAgU2F2ZWRQcm9ncmVzcyxcbiAgU2xvdEtpbmQsXG4gIFRpbGVEYXRhLFxufSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0xPVF9PUkRFUjogU2xvdEtpbmRbXSA9IFsndG9waWMnLCAnY2xhaW0nLCAncmVhc29uaW5nJ107XG5cbmNvbnN0IFNMT1RfTEFCRUxTOiBSZWNvcmQ8U2xvdEtpbmQsIHN0cmluZz4gPSB7XG4gIHRvcGljOiAnVE9QSUMnLFxuICBjbGFpbTogJ0NMQUlNJyxcbiAgcmVhc29uaW5nOiAnTElORSBPRiBSRUFTT05JTkcnLFxufTtcblxuY29uc3QgU0xPVF9DT0xPUlM6IFJlY29yZDxTbG90S2luZCwgc3RyaW5nPiA9IHtcbiAgdG9waWM6ICcjZTVhMzM2JyxcbiAgY2xhaW06ICcjNGFhOGYwJyxcbiAgcmVhc29uaW5nOiAnIzNlYzQ4ZicsXG59O1xuXG5leHBvcnQgY2xhc3MgVGhlc2lzRm9yZ2VHYW1lIHtcbiAgcHJpdmF0ZSB2Zng6IEZvcmdlVmZ4Q2FudmFzO1xuICBwcml2YXRlIGF1ZGlvOiBGb3JnZUF1ZGlvO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwaGFzZTogUGxheVBoYXNlID0gJ2Fzc2VtYmxpbmcnO1xuICBwcml2YXRlIGxldmVsSW5kZXggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuICBwcml2YXRlIGJlc3RSdW5TdHJlYWsgPSAwO1xuICBwcml2YXRlIGF0dGVtcHRzVGhpc0xldmVsID0gMDtcbiAgcHJpdmF0ZSBjaGlzZWxEb25lID0gZmFsc2U7XG4gIHByaXZhdGUgZm9yZ2VkVGhlc2VzOiB7IHRpdGxlOiBzdHJpbmc7IHRoZXNpczogc3RyaW5nIH1bXSA9IFtdO1xuXG4gIHByaXZhdGUgcHJvZ3Jlc3M6IFNhdmVkUHJvZ3Jlc3MgPSB7XG4gICAgaGlnaFNjb3JlOiAwLFxuICAgIGJlc3RTdHJlYWs6IDAsXG4gICAgY29tcGxldGVkQmx1ZXByaW50czogMCxcbiAgfTtcblxuICBwcml2YXRlIHBsYWNlZDogUmVjb3JkPFNsb3RLaW5kLCBUaWxlRGF0YSB8IG51bGw+ID0ge1xuICAgIHRvcGljOiBudWxsLFxuICAgIGNsYWltOiBudWxsLFxuICAgIHJlYXNvbmluZzogbnVsbCxcbiAgfTtcbiAgcHJpdmF0ZSBzaHVmZmxlZFRpbGVzOiBUaWxlRGF0YVtdID0gW107XG4gIHByaXZhdGUgc2VsZWN0ZWRTbG90OiBTbG90S2luZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNoZWNrbGlzdDogQ2hlY2tsaXN0U3RhdGUgPSB7XG4gICAgZGViYXRhYmxlOiAnaWRsZScsXG4gICAgc3BlY2lmaWM6ICdpZGxlJyxcbiAgICBwcm92YWJsZTogJ2lkbGUnLFxuICB9O1xuXG4gIC8vIERyYWcgc3RhdGVcbiAgcHJpdmF0ZSBkcmFnVGlsZTogVGlsZURhdGEgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnR2hvc3Q6IEhUTUxEaXZFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJhZ1N0YXJ0WCA9IDA7XG4gIHByaXZhdGUgZHJhZ1N0YXJ0WSA9IDA7XG4gIHByaXZhdGUgZHJhZ01vdmVkID0gZmFsc2U7XG4gIHByaXZhdGUgZHJhZ1NvdXJjZUVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuXG4gIC8vIERPTSByZWZzXG4gIHByaXZhdGUgd29ya2JlbmNoRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBvdXRsaW5lT3ZlcmxheUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5T3ZlcmxheUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBoZWxwT3ZlcmxheUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmb3JnZVN0YWdlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRyYXlQYW5lbEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0cmF5R3JpZEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjaGlzZWxQYW5lbEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjaGlzZWxTZW50ZW5jZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjaGlzZWxTdWJ0aXRsZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRMZXZlbEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRUb3BpY1RhZ0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRQcm9tcHRFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU2NvcmVFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU3RyZWFrRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGVFbDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RyZXNzVGVzdEVsOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DbGVhckVsOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DaGlzZWxUcmltRWw6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blN0YW1wU2VhbEVsOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aGVzaXNQcmV2aWV3RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRpYWdub3N0aWNCYW5uZXJFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVCZXN0RWw6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgc2xvdEVsczogUmVjb3JkPFNsb3RLaW5kLCBIVE1MRWxlbWVudD47XG4gIHByaXZhdGUgc2xvdFRleHRFbHM6IFJlY29yZDxTbG90S2luZCwgSFRNTEVsZW1lbnQ+O1xuICBwcml2YXRlIHNsb3RIaW50RWxzOiBSZWNvcmQ8U2xvdEtpbmQsIEhUTUxFbGVtZW50PjtcbiAgcHJpdmF0ZSBjaGVja0VsczogUmVjb3JkPGtleW9mIENoZWNrbGlzdFN0YXRlLCBIVE1MRWxlbWVudD47XG5cbiAgY29uc3RydWN0b3IodmZ4OiBGb3JnZVZmeENhbnZhcywgYXVkaW86IEZvcmdlQXVkaW8pIHtcbiAgICB0aGlzLnZmeCA9IHZmeDtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG5cbiAgICB0aGlzLndvcmtiZW5jaEVsID0gdGhpcy5tdXN0RWwoJ3dvcmtiZW5jaCcpO1xuICAgIHRoaXMudGl0bGVPdmVybGF5RWwgPSB0aGlzLm11c3RFbCgndGl0bGUtb3ZlcmxheScpO1xuICAgIHRoaXMub3V0bGluZU92ZXJsYXlFbCA9IHRoaXMubXVzdEVsKCdvdXRsaW5lLW92ZXJsYXknKTtcbiAgICB0aGlzLnN1bW1hcnlPdmVybGF5RWwgPSB0aGlzLm11c3RFbCgnc3VtbWFyeS1vdmVybGF5Jyk7XG4gICAgdGhpcy5oZWxwT3ZlcmxheUVsID0gdGhpcy5tdXN0RWwoJ2hlbHAtb3ZlcmxheScpO1xuICAgIHRoaXMuZm9yZ2VTdGFnZUVsID0gdGhpcy5tdXN0RWwoJ2ZvcmdlLXN0YWdlJyk7XG4gICAgdGhpcy50cmF5UGFuZWxFbCA9IHRoaXMubXVzdEVsKCd0cmF5LXBhbmVsJyk7XG4gICAgdGhpcy50cmF5R3JpZEVsID0gdGhpcy5tdXN0RWwoJ3RyYXktZ3JpZCcpO1xuICAgIHRoaXMuY2hpc2VsUGFuZWxFbCA9IHRoaXMubXVzdEVsKCdjaGlzZWwtcGFuZWwnKTtcbiAgICB0aGlzLmNoaXNlbFNlbnRlbmNlRWwgPSB0aGlzLm11c3RFbCgnY2hpc2VsLXNlbnRlbmNlJyk7XG4gICAgdGhpcy5jaGlzZWxTdWJ0aXRsZUVsID0gdGhpcy5tdXN0RWwoJ2NoaXNlbC1zdWJ0aXRsZScpO1xuICAgIHRoaXMuaHVkTGV2ZWxFbCA9IHRoaXMubXVzdEVsKCdodWQtbGV2ZWwnKTtcbiAgICB0aGlzLmh1ZFRvcGljVGFnRWwgPSB0aGlzLm11c3RFbCgnaHVkLXRvcGljLXRhZycpO1xuICAgIHRoaXMuaHVkUHJvbXB0RWwgPSB0aGlzLm11c3RFbCgnaHVkLXByb21wdCcpO1xuICAgIHRoaXMuaHVkU2NvcmVFbCA9IHRoaXMubXVzdEVsKCdodWQtc2NvcmUnKTtcbiAgICB0aGlzLmh1ZFN0cmVha0VsID0gdGhpcy5tdXN0RWwoJ2h1ZC1zdHJlYWsnKTtcbiAgICB0aGlzLmJ0bk11dGVFbCA9IHRoaXMubXVzdEVsKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuU3RyZXNzVGVzdEVsID0gdGhpcy5tdXN0RWwoJ2J0bi1zdHJlc3MtdGVzdCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuQ2xlYXJFbCA9IHRoaXMubXVzdEVsKCdidG4tY2xlYXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bkNoaXNlbFRyaW1FbCA9IHRoaXMubXVzdEVsKCdidG4tY2hpc2VsLXRyaW0nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0blN0YW1wU2VhbEVsID0gdGhpcy5tdXN0RWwoJ2J0bi1zdGFtcC1zZWFsJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy50aGVzaXNQcmV2aWV3RWwgPSB0aGlzLm11c3RFbCgndGhlc2lzLXByZXZpZXcnKTtcbiAgICB0aGlzLmRpYWdub3N0aWNCYW5uZXJFbCA9IHRoaXMubXVzdEVsKCdkaWFnbm9zdGljLWJhbm5lcicpO1xuICAgIHRoaXMudGl0bGVCZXN0RWwgPSB0aGlzLm11c3RFbCgndGl0bGUtYmVzdCcpO1xuXG4gICAgdGhpcy5zbG90RWxzID0ge1xuICAgICAgdG9waWM6IHRoaXMubXVzdEVsKCdzbG90LXRvcGljJyksXG4gICAgICBjbGFpbTogdGhpcy5tdXN0RWwoJ3Nsb3QtY2xhaW0nKSxcbiAgICAgIHJlYXNvbmluZzogdGhpcy5tdXN0RWwoJ3Nsb3QtcmVhc29uaW5nJyksXG4gICAgfTtcbiAgICB0aGlzLnNsb3RUZXh0RWxzID0ge1xuICAgICAgdG9waWM6IHRoaXMubXVzdEVsKCdzbG90LXRvcGljLXRleHQnKSxcbiAgICAgIGNsYWltOiB0aGlzLm11c3RFbCgnc2xvdC1jbGFpbS10ZXh0JyksXG4gICAgICByZWFzb25pbmc6IHRoaXMubXVzdEVsKCdzbG90LXJlYXNvbmluZy10ZXh0JyksXG4gICAgfTtcbiAgICB0aGlzLnNsb3RIaW50RWxzID0ge1xuICAgICAgdG9waWM6IHRoaXMubXVzdEVsKCdzbG90LXRvcGljLWhpbnQnKSxcbiAgICAgIGNsYWltOiB0aGlzLm11c3RFbCgnc2xvdC1jbGFpbS1oaW50JyksXG4gICAgICByZWFzb25pbmc6IHRoaXMubXVzdEVsKCdzbG90LXJlYXNvbmluZy1oaW50JyksXG4gICAgfTtcbiAgICB0aGlzLmNoZWNrRWxzID0ge1xuICAgICAgZGViYXRhYmxlOiB0aGlzLm11c3RFbCgnY2hlY2stZGViYXRhYmxlJyksXG4gICAgICBzcGVjaWZpYzogdGhpcy5tdXN0RWwoJ2NoZWNrLXNwZWNpZmljJyksXG4gICAgICBwcm92YWJsZTogdGhpcy5tdXN0RWwoJ2NoZWNrLXByb3ZhYmxlJyksXG4gICAgfTtcblxuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgbXVzdEVsKGlkOiBzdHJpbmcpOiBIVE1MRWxlbWVudCB7XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gICAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIERPTSBlbGVtZW50ICMke2lkfWApO1xuICAgIHJldHVybiBlbDtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5pbml0KCk7XG4gICAgdGhpcy5wcm9ncmVzcyA9IGF3YWl0IGxvYWRQcm9ncmVzcygpO1xuICAgIHRoaXMudXBkYXRlVGl0bGVCZXN0KCk7XG4gICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG5cbiAgICBzZXR1cEF1dG9TYXZlKCgpID0+ICh7XG4gICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMucHJvZ3Jlc3MuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgIGJlc3RTdHJlYWs6IE1hdGgubWF4KHRoaXMucHJvZ3Jlc3MuYmVzdFN0cmVhaywgdGhpcy5iZXN0UnVuU3RyZWFrKSxcbiAgICAgIGNvbXBsZXRlZEJsdWVwcmludHM6IE1hdGgubWF4KHRoaXMucHJvZ3Jlc3MuY29tcGxldGVkQmx1ZXByaW50cywgdGhpcy5mb3JnZWRUaGVzZXMubGVuZ3RoKSxcbiAgICB9KSk7XG5cbiAgICAvLyBBZGFwdCB0cmF5IGhpbnQgZm9yIHRvdWNoIHZzIGRlc2t0b3BcbiAgICBjb25zdCBpc0NvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICBjb25zdCBoaW50RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHJheS1oaW50Jyk7XG4gICAgaWYgKGhpbnRFbCAmJiBpc0NvYXJzZSkge1xuICAgICAgaGludEVsLnRleHRDb250ZW50ID0gJ0RyYWcgYSB0aWxlIGludG8gYSBsb2NrIHNsb3QsIG9yIHRhcCBhIHRpbGUgdG8gc25hcCBpdCBpbi4nO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVGl0bGVCZXN0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnByb2dyZXNzLmhpZ2hTY29yZSA+IDApIHtcbiAgICAgIHRoaXMudGl0bGVCZXN0RWwudGV4dENvbnRlbnQgPSBgQkVTVCBGT1JHRSBTQ09SRTogJHt0aGlzLnByb2dyZXNzLmhpZ2hTY29yZX0gIFx1MjAyMiAgQkVTVCBTVFJFQUs6ICR7dGhpcy5wcm9ncmVzcy5iZXN0U3RyZWFrfWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGl0bGVCZXN0RWwudGV4dENvbnRlbnQgPSAnNiBFU1NBWSBCTFVFUFJJTlRTIFJFQURZIE9OIFRIRSBEUkFGVElORyBUQUJMRSc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlQnV0dG9uKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5idG5NdXRlRWwuaW5uZXJIVE1MID0gbXV0ZWRcbiAgICAgID8gYDxzdmcgd2lkdGg9XCIyMFwiIGhlaWdodD1cIjIwXCIgdmlld0JveD1cIjAgMCAyNCAyNFwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiY3VycmVudENvbG9yXCIgc3Ryb2tlLXdpZHRoPVwiMi4yXCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIHN0cm9rZS1saW5lam9pbj1cInJvdW5kXCIgYXJpYS1oaWRkZW49XCJ0cnVlXCI+PHBvbHlnb24gcG9pbnRzPVwiMTEgNSA2IDkgMiA5IDIgMTUgNiAxNSAxMSAxOSAxMSA1XCI+PC9wb2x5Z29uPjxsaW5lIHgxPVwiMjNcIiB5MT1cIjlcIiB4Mj1cIjE3XCIgeTI9XCIxNVwiPjwvbGluZT48bGluZSB4MT1cIjE3XCIgeTE9XCI5XCIgeDI9XCIyM1wiIHkyPVwiMTVcIj48L2xpbmU+PC9zdmc+YFxuICAgICAgOiBgPHN2ZyB3aWR0aD1cIjIwXCIgaGVpZ2h0PVwiMjBcIiB2aWV3Qm94PVwiMCAwIDI0IDI0XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCJjdXJyZW50Q29sb3JcIiBzdHJva2Utd2lkdGg9XCIyLjJcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIgc3Ryb2tlLWxpbmVqb2luPVwicm91bmRcIiBhcmlhLWhpZGRlbj1cInRydWVcIj48cG9seWdvbiBwb2ludHM9XCIxMSA1IDYgOSAyIDkgMiAxNSA2IDE1IDExIDE5IDExIDVcIj48L3BvbHlnb24+PHBhdGggZD1cIk0xNS41NCA4LjQ2YTUgNSAwIDAgMSAwIDcuMDdcIj48L3BhdGg+PHBhdGggZD1cIk0xOS4wNyA0LjkzYTEwIDEwIDAgMCAxIDAgMTQuMTRcIj48L3BhdGg+PC9zdmc+YDtcbiAgICB0aGlzLmJ0bk11dGVFbC5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhtdXRlZCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMubXVzdEVsKCdidG4tc3RhcnQnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICB9KTtcblxuICAgIHRoaXMubXVzdEVsKCdidG4tcGxheS1hZ2FpbicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tdXN0RWwoJ2J0bi1uZXh0LWJsdWVwcmludCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5hZHZhbmNlQmx1ZXByaW50KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGVFbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm11c3RFbCgnYnRuLWhlbHAnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuaGVscE92ZXJsYXlFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMubXVzdEVsKCdidG4tY2xvc2UtaGVscCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5oZWxwT3ZlcmxheUVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DbGVhckVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucGhhc2UgIT09ICdhc3NlbWJsaW5nJykgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5jbGVhclNsb3RzKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blN0cmVzc1Rlc3RFbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnBoYXNlICE9PSAnYXNzZW1ibGluZycpIHJldHVybjtcbiAgICAgIHRoaXMucnVuU3RyZXNzVGVzdCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DaGlzZWxUcmltRWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5waGFzZSAhPT0gJ2NoaXNlbGluZycpIHJldHVybjtcbiAgICAgIHRoaXMuYXBwbHlDaGlzZWxUcmltKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blN0YW1wU2VhbEVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucGhhc2UgIT09ICdjaGlzZWxpbmcnKSByZXR1cm47XG4gICAgICB0aGlzLnN0YW1wQmx1ZXByaW50U2VhbCgpO1xuICAgIH0pO1xuXG4gICAgLy8gU2xvdCBjbGljayBpbnRlcmFjdGlvbnMgKHJlbW92ZSB0aWxlIG9yIHNlbGVjdCBzbG90KVxuICAgIGZvciAoY29uc3Qga2luZCBvZiBTTE9UX09SREVSKSB7XG4gICAgICBjb25zdCBzbG90RWwgPSB0aGlzLnNsb3RFbHNba2luZF07XG4gICAgICBzbG90RWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnBoYXNlICE9PSAnYXNzZW1ibGluZycpIHJldHVybjtcbiAgICAgICAgaWYgKHRoaXMucGxhY2VkW2tpbmRdKSB7XG4gICAgICAgICAgdGhpcy5wbGFjZWRba2luZF0gPSBudWxsO1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWRTbG90ID0ga2luZDtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJywgeyByYXRlOiAwLjkgfSk7XG4gICAgICAgICAgdGhpcy5yZXNldENoZWNrbGlzdFVJKCk7XG4gICAgICAgICAgdGhpcy5yZW5kZXJTbG90cygpO1xuICAgICAgICAgIHRoaXMucmVuZGVyVHJheSgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWRTbG90ID0gdGhpcy5zZWxlY3RlZFNsb3QgPT09IGtpbmQgPyBudWxsIDoga2luZDtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJywgeyByYXRlOiAxLjA1IH0pO1xuICAgICAgICAgIHRoaXMucmVuZGVyU2xvdHMoKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gR2xvYmFsIHBvaW50ZXIgbW92ZS91cCBmb3Igc21vb3RoIGRyYWctYW5kLWRyb3BcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCB0aGlzLmhhbmRsZVBvaW50ZXJNb3ZlKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgdGhpcy5oYW5kbGVQb2ludGVyVXApO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgdGhpcy5oYW5kbGVQb2ludGVyVXApO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICghdGhpcy5oZWxwT3ZlcmxheUVsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykgJiYgZS5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIHRoaXMuaGVscE92ZXJsYXlFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5waGFzZSA9PT0gJ2Fzc2VtYmxpbmcnICYmIGUua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICAgIGlmICghdGhpcy5idG5TdHJlc3NUZXN0RWwuZGlzYWJsZWQpIHtcbiAgICAgICAgICB0aGlzLnJ1blN0cmVzc1Rlc3QoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgc3RhcnROZXdSdW4oKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5sZXZlbEluZGV4ID0gMDtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5iZXN0UnVuU3RyZWFrID0gMDtcbiAgICB0aGlzLmZvcmdlZFRoZXNlcyA9IFtdO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXlFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN1bW1hcnlPdmVybGF5RWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5vdXRsaW5lT3ZlcmxheUVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaGVscE92ZXJsYXlFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLndvcmtiZW5jaEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgdGhpcy5sb2FkTGV2ZWwoMCk7XG4gIH1cblxuICBwcml2YXRlIGdldCBjdXJyZW50TGV2ZWwoKTogQmx1ZXByaW50TGV2ZWwge1xuICAgIHJldHVybiBCTFVFUFJJTlRfTEVWRUxTW3RoaXMubGV2ZWxJbmRleF0gPz8gQkxVRVBSSU5UX0xFVkVMU1swXTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZExldmVsKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmxldmVsSW5kZXggPSBpbmRleDtcbiAgICB0aGlzLnBoYXNlID0gJ2Fzc2VtYmxpbmcnO1xuICAgIHRoaXMuYXR0ZW1wdHNUaGlzTGV2ZWwgPSAwO1xuICAgIHRoaXMuY2hpc2VsRG9uZSA9IGZhbHNlO1xuICAgIHRoaXMuc2VsZWN0ZWRTbG90ID0gbnVsbDtcbiAgICB0aGlzLnBsYWNlZCA9IHsgdG9waWM6IG51bGwsIGNsYWltOiBudWxsLCByZWFzb25pbmc6IG51bGwgfTtcblxuICAgIGNvbnN0IGxldmVsID0gdGhpcy5jdXJyZW50TGV2ZWw7XG4gICAgLy8gRGV0ZXJtaW5pc3RpYy1mcmllbmRseSBpbnRlcmxlYXZlZCBvcmRlciAobm90IGdyb3VwZWQgcHVyZWx5IGJ5IHZhbGlkL2ludmFsaWQpXG4gICAgdGhpcy5zaHVmZmxlZFRpbGVzID0gdGhpcy5pbnRlcmxlYXZlVGlsZXMobGV2ZWwudGlsZXMsIGluZGV4KTtcblxuICAgIHRoaXMuaHVkTGV2ZWxFbC50ZXh0Q29udGVudCA9IGBCTFVFUFJJTlQgJHtpbmRleCArIDF9IC8gJHtCTFVFUFJJTlRfTEVWRUxTLmxlbmd0aH1gO1xuICAgIHRoaXMuaHVkVG9waWNUYWdFbC50ZXh0Q29udGVudCA9IGBFU1NBWSBQUk9NUFQgXHUyMDIyICR7bGV2ZWwuY2F0ZWdvcnl9YDtcbiAgICB0aGlzLmh1ZFByb21wdEVsLnRleHRDb250ZW50ID0gbGV2ZWwucHJvbXB0O1xuXG4gICAgdGhpcy50cmF5UGFuZWxFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNoaXNlbFBhbmVsRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5vdXRsaW5lT3ZlcmxheUVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuXG4gICAgdGhpcy5yZXNldENoZWNrbGlzdFVJKCk7XG4gICAgdGhpcy5zZXREaWFnbm9zdGljKFxuICAgICAgJ1NuYXAgVG9waWMgKyBDbGFpbSArIExpbmUgb2YgUmVhc29uaW5nIGludG8gdGhlIDMgbG9ja3MuIFdhdGNoIG91dCBmb3IgYmFyZSBmYWN0cywgYW5ub3VuY2VtZW50cywgYW5kIHZhZ3VlIGNsYWltcyEnLFxuICAgICAgJ25ldXRyYWwnXG4gICAgKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZFN0YXRzKCk7XG4gICAgdGhpcy5yZW5kZXJTbG90cygpO1xuICAgIHRoaXMucmVuZGVyVHJheSgpO1xuICAgIHRoaXMuc3luY0hhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBpbnRlcmxlYXZlVGlsZXModGlsZXM6IFRpbGVEYXRhW10sIHNlZWQ6IG51bWJlcik6IFRpbGVEYXRhW10ge1xuICAgIGNvbnN0IGFyciA9IFsuLi50aWxlc107XG4gICAgLy8gRGV0ZXJtaW5pc3RpYyBGaXNoZXItWWF0ZXMgdXNpbmcgbGV2ZWwgc2VlZCBzbyBlYWNoIGxldmVsIGhhcyBhIHZhcmllZCBsYXlvdXRcbiAgICBsZXQgcyA9IChzZWVkICsgMSkgKiA5MzAxICsgNDkyOTc7XG4gICAgZm9yIChsZXQgaSA9IGFyci5sZW5ndGggLSAxOyBpID4gMDsgaS0tKSB7XG4gICAgICBzID0gKHMgKiA5MzAxICsgNDkyOTcpICUgMjMzMjgwO1xuICAgICAgY29uc3QgaiA9IHMgJSAoaSArIDEpO1xuICAgICAgW2FycltpXSwgYXJyW2pdXSA9IFthcnJbal0sIGFycltpXV07XG4gICAgfVxuICAgIHJldHVybiBhcnI7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUh1ZFN0YXRzKCk6IHZvaWQge1xuICAgIHRoaXMuaHVkU2NvcmVFbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNjb3JlKTtcbiAgICB0aGlzLmh1ZFN0cmVha0VsLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc3RyZWFrKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVzZXRDaGVja2xpc3RVSSgpOiB2b2lkIHtcbiAgICB0aGlzLmNoZWNrbGlzdCA9IHsgZGViYXRhYmxlOiAnaWRsZScsIHNwZWNpZmljOiAnaWRsZScsIHByb3ZhYmxlOiAnaWRsZScgfTtcbiAgICB0aGlzLnJlbmRlckNoZWNrbGlzdCgpO1xuICAgIGZvciAoY29uc3Qga2luZCBvZiBTTE9UX09SREVSKSB7XG4gICAgICB0aGlzLnNsb3RFbHNba2luZF0uY2xhc3NMaXN0LnJlbW92ZSgnc2xvdC1lcnJvcicsICdzbG90LWxvY2tlZCcpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ2hlY2tsaXN0KCk6IHZvaWQge1xuICAgIChbJ2RlYmF0YWJsZScsICdzcGVjaWZpYycsICdwcm92YWJsZSddIGFzIGNvbnN0KS5mb3JFYWNoKChrZXkpID0+IHtcbiAgICAgIGNvbnN0IGVsID0gdGhpcy5jaGVja0Vsc1trZXldO1xuICAgICAgZWwuY2xhc3NMaXN0LnJlbW92ZSgncGFzcycsICdmYWlsJyk7XG4gICAgICBpZiAodGhpcy5jaGVja2xpc3Rba2V5XSA9PT0gJ3Bhc3MnKSBlbC5jbGFzc0xpc3QuYWRkKCdwYXNzJyk7XG4gICAgICBpZiAodGhpcy5jaGVja2xpc3Rba2V5XSA9PT0gJ2ZhaWwnKSBlbC5jbGFzc0xpc3QuYWRkKCdmYWlsJyk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNldERpYWdub3N0aWMobWVzc2FnZTogc3RyaW5nLCB0b25lOiAnbmV1dHJhbCcgfCAnZXJyb3InIHwgJ3N1Y2Nlc3MnKTogdm9pZCB7XG4gICAgdGhpcy5kaWFnbm9zdGljQmFubmVyRWwudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMuZGlhZ25vc3RpY0Jhbm5lckVsLmNsYXNzTGlzdC5yZW1vdmUoJ2Vycm9yJywgJ3N1Y2Nlc3MnKTtcbiAgICBpZiAodG9uZSAhPT0gJ25ldXRyYWwnKSB7XG4gICAgICB0aGlzLmRpYWdub3N0aWNCYW5uZXJFbC5jbGFzc0xpc3QuYWRkKHRvbmUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU2xvdHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBraW5kIG9mIFNMT1RfT1JERVIpIHtcbiAgICAgIGNvbnN0IGVsID0gdGhpcy5zbG90RWxzW2tpbmRdO1xuICAgICAgY29uc3QgdGlsZSA9IHRoaXMucGxhY2VkW2tpbmRdO1xuICAgICAgZWwuY2xhc3NMaXN0LnRvZ2dsZSgnZmlsbGVkJywgQm9vbGVhbih0aWxlKSk7XG4gICAgICBlbC5jbGFzc0xpc3QudG9nZ2xlKCdzZWxlY3RlZCcsIHRoaXMuc2VsZWN0ZWRTbG90ID09PSBraW5kICYmICF0aWxlKTtcblxuICAgICAgaWYgKHRpbGUpIHtcbiAgICAgICAgdGhpcy5zbG90VGV4dEVsc1traW5kXS50ZXh0Q29udGVudCA9IHRpbGUudGV4dDtcbiAgICAgICAgdGhpcy5zbG90SGludEVsc1traW5kXS50ZXh0Q29udGVudCA9IHRoaXMucGhhc2UgPT09ICdhc3NlbWJsaW5nJyA/ICdDbGljayB0byByZXR1cm4nIDogJ0xvY2tlZCBcdTI3MTMnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zbG90VGV4dEVsc1traW5kXS50ZXh0Q29udGVudCA9IGBEcm9wIG9yIGNsaWNrIGEgJHtTTE9UX0xBQkVMU1traW5kXX0gdGlsZS4uLmA7XG4gICAgICAgIHRoaXMuc2xvdEhpbnRFbHNba2luZF0udGV4dENvbnRlbnQgPSAnJztcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBhbGxGaWxsZWQgPSBTTE9UX09SREVSLmV2ZXJ5KChrKSA9PiB0aGlzLnBsYWNlZFtrXSAhPT0gbnVsbCk7XG4gICAgdGhpcy5idG5TdHJlc3NUZXN0RWwuZGlzYWJsZWQgPSAhYWxsRmlsbGVkIHx8IHRoaXMucGhhc2UgIT09ICdhc3NlbWJsaW5nJztcblxuICAgIGlmICh0aGlzLnBsYWNlZC50b3BpYyB8fCB0aGlzLnBsYWNlZC5jbGFpbSB8fCB0aGlzLnBsYWNlZC5yZWFzb25pbmcpIHtcbiAgICAgIGNvbnN0IHBhcnRzID0gU0xPVF9PUkRFUi5tYXAoKGspID0+XG4gICAgICAgIHRoaXMucGxhY2VkW2tdID8gdGhpcy5wbGFjZWRba10hLnRleHQgOiBgWyR7U0xPVF9MQUJFTFNba119XWBcbiAgICAgICk7XG4gICAgICB0aGlzLnRoZXNpc1ByZXZpZXdFbC5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJwcmV2aWV3LWxhYmVsXCI+VEhFU0lTIEJFQU06PC9zcGFuPiAke3RoaXMuZXNjYXBlSHRtbChwYXJ0cy5qb2luKCcgJykpfWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGhlc2lzUHJldmlld0VsLmlubmVySFRNTCA9XG4gICAgICAgICc8c3BhbiBjbGFzcz1cInByZXZpZXctbGFiZWxcIj5USEVTSVMgQkVBTTo8L3NwYW4+IDxzcGFuIGNsYXNzPVwicGxhY2Vob2xkZXJcIj5TbmFwIFRvcGljICsgQ2xhaW0gKyBMaW5lIG9mIFJlYXNvbmluZyBpbnRvIHRoZSAzIGxvY2tzIGFib3ZlLjwvc3Bhbj4nO1xuICAgIH1cbiAgICB0aGlzLnN5bmNIYW5kbGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVHJheSgpOiB2b2lkIHtcbiAgICB0aGlzLnRyYXlHcmlkRWwuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3QgcGxhY2VkSWRzID0gbmV3IFNldChcbiAgICAgIFNMT1RfT1JERVIubWFwKChrKSA9PiB0aGlzLnBsYWNlZFtrXT8uaWQpLmZpbHRlcigoaWQpOiBpZCBpcyBzdHJpbmcgPT4gQm9vbGVhbihpZCkpXG4gICAgKTtcblxuICAgIGZvciAoY29uc3QgdGlsZSBvZiB0aGlzLnNodWZmbGVkVGlsZXMpIHtcbiAgICAgIGlmIChwbGFjZWRJZHMuaGFzKHRpbGUuaWQpKSBjb250aW51ZTtcblxuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAncGhyYXNlLXRpbGUnO1xuICAgICAgY2FyZC5kYXRhc2V0LnRpbGVJZCA9IHRpbGUuaWQ7XG4gICAgICBjYXJkLmRhdGFzZXQua2luZCA9IHRpbGUua2luZDtcbiAgICAgIGNhcmQuc2V0QXR0cmlidXRlKCdyb2xlJywgJ2J1dHRvbicpO1xuICAgICAgY2FyZC5zZXRBdHRyaWJ1dGUoJ3RhYmluZGV4JywgJzAnKTtcblxuICAgICAgY29uc3Qga2luZExhYmVsID0gU0xPVF9MQUJFTFNbdGlsZS5raW5kXTtcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwidGlsZS1tZXRhXCI+XG4gICAgICAgICAgPHNwYW4+JHtraW5kTGFiZWx9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuPkRSQUcgLyBUQVA8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGlsZS10ZXh0XCI+JHt0aGlzLmVzY2FwZUh0bWwodGlsZS50ZXh0KX08L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZXYpID0+IHRoaXMub25UaWxlUG9pbnRlckRvd24oZXYsIHRpbGUsIGNhcmQpKTtcbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChldikgPT4ge1xuICAgICAgICBpZiAoZXYua2V5ID09PSAnRW50ZXInIHx8IGV2LmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnBsYWNlVGlsZVNtYXJ0KHRpbGUpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgdGhpcy50cmF5R3JpZEVsLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb25UaWxlUG9pbnRlckRvd24oZXY6IFBvaW50ZXJFdmVudCwgdGlsZTogVGlsZURhdGEsIGNhcmRFbDogSFRNTEVsZW1lbnQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ2Fzc2VtYmxpbmcnKSByZXR1cm47XG4gICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICB0aGlzLmRyYWdUaWxlID0gdGlsZTtcbiAgICB0aGlzLmRyYWdTdGFydFggPSBldi5jbGllbnRYO1xuICAgIHRoaXMuZHJhZ1N0YXJ0WSA9IGV2LmNsaWVudFk7XG4gICAgdGhpcy5kcmFnTW92ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmRyYWdTb3VyY2VFbCA9IGNhcmRFbDtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlck1vdmUgPSAoZXY6IFBvaW50ZXJFdmVudCk6IHZvaWQgPT4ge1xuICAgIGlmICghdGhpcy5kcmFnVGlsZSkgcmV0dXJuO1xuICAgIGNvbnN0IGR4ID0gZXYuY2xpZW50WCAtIHRoaXMuZHJhZ1N0YXJ0WDtcbiAgICBjb25zdCBkeSA9IGV2LmNsaWVudFkgLSB0aGlzLmRyYWdTdGFydFk7XG5cbiAgICBpZiAoIXRoaXMuZHJhZ01vdmVkICYmIE1hdGguaHlwb3QoZHgsIGR5KSA+IDgpIHtcbiAgICAgIHRoaXMuZHJhZ01vdmVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuZHJhZ1NvdXJjZUVsPy5jbGFzc0xpc3QuYWRkKCdkcmFnZ2luZy1zb3VyY2UnKTtcbiAgICAgIHRoaXMuZHJhZ0dob3N0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICB0aGlzLmRyYWdHaG9zdC5jbGFzc05hbWUgPSAnZHJhZy1naG9zdCc7XG4gICAgICB0aGlzLmRyYWdHaG9zdC50ZXh0Q29udGVudCA9IHRoaXMuZHJhZ1RpbGUudGV4dDtcbiAgICAgIGRvY3VtZW50LmJvZHkuYXBwZW5kQ2hpbGQodGhpcy5kcmFnR2hvc3QpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmRyYWdNb3ZlZCAmJiB0aGlzLmRyYWdHaG9zdCkge1xuICAgICAgdGhpcy5kcmFnR2hvc3Quc3R5bGUubGVmdCA9IGAke2V2LmNsaWVudFh9cHhgO1xuICAgICAgdGhpcy5kcmFnR2hvc3Quc3R5bGUudG9wID0gYCR7ZXYuY2xpZW50WX1weGA7XG4gICAgICBjb25zdCBob3ZlcmVkID0gdGhpcy5maW5kU2xvdEF0UG9pbnQoZXYuY2xpZW50WCwgZXYuY2xpZW50WSk7XG4gICAgICBmb3IgKGNvbnN0IGtpbmQgb2YgU0xPVF9PUkRFUikge1xuICAgICAgICB0aGlzLnNsb3RFbHNba2luZF0uY2xhc3NMaXN0LnRvZ2dsZSgnZHJhZy1vdmVyJywgaG92ZXJlZCA9PT0ga2luZCk7XG4gICAgICB9XG4gICAgfVxuICB9O1xuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlclVwID0gKGV2OiBQb2ludGVyRXZlbnQpOiB2b2lkID0+IHtcbiAgICBpZiAoIXRoaXMuZHJhZ1RpbGUpIHJldHVybjtcbiAgICBjb25zdCB0aWxlID0gdGhpcy5kcmFnVGlsZTtcbiAgICBjb25zdCBtb3ZlZCA9IHRoaXMuZHJhZ01vdmVkO1xuXG4gICAgdGhpcy5kcmFnVGlsZSA9IG51bGw7XG4gICAgdGhpcy5kcmFnTW92ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmRyYWdTb3VyY2VFbD8uY2xhc3NMaXN0LnJlbW92ZSgnZHJhZ2dpbmctc291cmNlJyk7XG4gICAgdGhpcy5kcmFnU291cmNlRWwgPSBudWxsO1xuXG4gICAgaWYgKHRoaXMuZHJhZ0dob3N0KSB7XG4gICAgICB0aGlzLmRyYWdHaG9zdC5yZW1vdmUoKTtcbiAgICAgIHRoaXMuZHJhZ0dob3N0ID0gbnVsbDtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IGtpbmQgb2YgU0xPVF9PUkRFUikge1xuICAgICAgdGhpcy5zbG90RWxzW2tpbmRdLmNsYXNzTGlzdC5yZW1vdmUoJ2RyYWctb3ZlcicpO1xuICAgIH1cblxuICAgIGlmIChtb3ZlZCkge1xuICAgICAgY29uc3QgdGFyZ2V0U2xvdCA9IHRoaXMuZmluZFNsb3RBdFBvaW50KGV2LmNsaWVudFgsIGV2LmNsaWVudFkpO1xuICAgICAgaWYgKHRhcmdldFNsb3QpIHtcbiAgICAgICAgdGhpcy5wbGFjZVRpbGVJblNsb3QodGlsZSwgdGFyZ2V0U2xvdCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFRhcCAvIGNsaWNrLXRvLXBsYWNlIVxuICAgICAgdGhpcy5wbGFjZVRpbGVTbWFydCh0aWxlKTtcbiAgICB9XG4gIH07XG5cbiAgcHJpdmF0ZSBmaW5kU2xvdEF0UG9pbnQoeDogbnVtYmVyLCB5OiBudW1iZXIpOiBTbG90S2luZCB8IG51bGwge1xuICAgIGZvciAoY29uc3Qga2luZCBvZiBTTE9UX09SREVSKSB7XG4gICAgICBjb25zdCByZWN0ID0gdGhpcy5zbG90RWxzW2tpbmRdLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgaWYgKHggPj0gcmVjdC5sZWZ0ICYmIHggPD0gcmVjdC5yaWdodCAmJiB5ID49IHJlY3QudG9wICYmIHkgPD0gcmVjdC5ib3R0b20pIHtcbiAgICAgICAgcmV0dXJuIGtpbmQ7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBwbGFjZVRpbGVTbWFydCh0aWxlOiBUaWxlRGF0YSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAnYXNzZW1ibGluZycpIHJldHVybjtcbiAgICAvLyBJZiB1c2VyIGV4cGxpY2l0bHkgc2VsZWN0ZWQgYW4gZW1wdHkgc2xvdCwgdXNlIGl0OyBvdGhlcndpc2Ugc25hcCBpbnRvIG1hdGNoaW5nIGtpbmQgc2xvdFxuICAgIGxldCB0YXJnZXQ6IFNsb3RLaW5kID0gdGlsZS5raW5kO1xuICAgIGlmICh0aGlzLnNlbGVjdGVkU2xvdCAmJiAhdGhpcy5wbGFjZWRbdGhpcy5zZWxlY3RlZFNsb3RdKSB7XG4gICAgICB0YXJnZXQgPSB0aGlzLnNlbGVjdGVkU2xvdDtcbiAgICB9XG4gICAgdGhpcy5wbGFjZVRpbGVJblNsb3QodGlsZSwgdGFyZ2V0KTtcbiAgfVxuXG4gIHBsYWNlVGlsZUluU2xvdCh0aWxlOiBUaWxlRGF0YSwgc2xvdDogU2xvdEtpbmQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ2Fzc2VtYmxpbmcnKSByZXR1cm47XG4gICAgLy8gUmVtb3ZlIGlmIHRpbGUgd2FzIGFscmVhZHkgcGxhY2VkIGVsc2V3aGVyZVxuICAgIGZvciAoY29uc3QgayBvZiBTTE9UX09SREVSKSB7XG4gICAgICBpZiAodGhpcy5wbGFjZWRba10/LmlkID09PSB0aWxlLmlkKSB7XG4gICAgICAgIHRoaXMucGxhY2VkW2tdID0gbnVsbDtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5wbGFjZWRbc2xvdF0gPSB0aWxlO1xuICAgIHRoaXMuc2VsZWN0ZWRTbG90ID0gbnVsbDtcbiAgICB0aGlzLnJlc2V0Q2hlY2tsaXN0VUkoKTtcbiAgICB0aGlzLnJlbmRlclNsb3RzKCk7XG4gICAgdGhpcy5yZW5kZXJUcmF5KCk7XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NuYXAnLCB7IHJhdGU6IHNsb3QgPT09ICd0b3BpYycgPyAwLjk2IDogc2xvdCA9PT0gJ2NsYWltJyA/IDEuMDQgOiAxLjEyIH0pO1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLnNsb3RFbHNbc2xvdF0uZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgdGhpcy52ZnguZW1pdFNwYXJrcyhyZWN0LmxlZnQgKyByZWN0LndpZHRoIC8gMiwgcmVjdC50b3AgKyByZWN0LmhlaWdodCAvIDIsIFNMT1RfQ09MT1JTW3Nsb3RdLCAxNik7XG5cbiAgICBnc2FwLmZyb21UbyhcbiAgICAgIHRoaXMuc2xvdEVsc1tzbG90XSxcbiAgICAgIHsgc2NhbGU6IDAuOTUgfSxcbiAgICAgIHsgc2NhbGU6IDEsIGR1cmF0aW9uOiAwLjIyLCBlYXNlOiAnYmFjay5vdXQoMiknIH1cbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhclNsb3RzKCk6IHZvaWQge1xuICAgIHRoaXMucGxhY2VkID0geyB0b3BpYzogbnVsbCwgY2xhaW06IG51bGwsIHJlYXNvbmluZzogbnVsbCB9O1xuICAgIHRoaXMuc2VsZWN0ZWRTbG90ID0gbnVsbDtcbiAgICB0aGlzLnJlc2V0Q2hlY2tsaXN0VUkoKTtcbiAgICB0aGlzLnNldERpYWdub3N0aWMoJ1Nsb3RzIGNsZWFyZWQuIFNuYXAgYSBmcmVzaCBUb3BpYywgQ2xhaW0sIGFuZCBMaW5lIG9mIFJlYXNvbmluZyEnLCAnbmV1dHJhbCcpO1xuICAgIHRoaXMucmVuZGVyU2xvdHMoKTtcbiAgICB0aGlzLnJlbmRlclRyYXkoKTtcbiAgfVxuXG4gIHJ1blN0cmVzc1Rlc3QoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICdhc3NlbWJsaW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IHRvcGljID0gdGhpcy5wbGFjZWQudG9waWM7XG4gICAgY29uc3QgY2xhaW0gPSB0aGlzLnBsYWNlZC5jbGFpbTtcbiAgICBjb25zdCByZWFzb25pbmcgPSB0aGlzLnBsYWNlZC5yZWFzb25pbmc7XG4gICAgaWYgKCF0b3BpYyB8fCAhY2xhaW0gfHwgIXJlYXNvbmluZykgcmV0dXJuO1xuXG4gICAgdGhpcy5hdHRlbXB0c1RoaXNMZXZlbCArPSAxO1xuICAgIHRoaXMucGhhc2UgPSAndGVzdGluZyc7XG4gICAgdGhpcy5idG5TdHJlc3NUZXN0RWwuZGlzYWJsZWQgPSB0cnVlO1xuXG4gICAgLy8gRXZhbHVhdGUgc2xvdCBwbGFjZW1lbnQgJiBjb250ZW50IGZsYXdzXG4gICAgY29uc3QgYmFkU2xvdHM6IFNsb3RLaW5kW10gPSBbXTtcbiAgICBsZXQgZmFpbERlYmF0YWJsZSA9IGZhbHNlO1xuICAgIGxldCBmYWlsU3BlY2lmaWMgPSBmYWxzZTtcbiAgICBsZXQgZmFpbFByb3ZhYmxlID0gZmFsc2U7XG4gICAgbGV0IGNsdWUgPSAnJztcblxuICAgIGZvciAoY29uc3Qga2luZCBvZiBTTE9UX09SREVSKSB7XG4gICAgICBjb25zdCB0aWxlID0gdGhpcy5wbGFjZWRba2luZF0hO1xuICAgICAgaWYgKHRpbGUua2luZCAhPT0ga2luZCkge1xuICAgICAgICBiYWRTbG90cy5wdXNoKGtpbmQpO1xuICAgICAgICBmYWlsU3BlY2lmaWMgPSB0cnVlO1xuICAgICAgICBpZiAoIWNsdWUpIHtcbiAgICAgICAgICBjbHVlID0gYE1pc2FsaWduZWQgbG9jayEgVGhhdCB0aWxlIGlzIGEgJHtTTE9UX0xBQkVMU1t0aWxlLmtpbmRdfVx1MjAxNG1vdmUgaXQgdG8gdGhlICR7U0xPVF9MQUJFTFNbdGlsZS5raW5kXX0gc2xvdC5gO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKCF0aWxlLmlzVmFsaWQpIHtcbiAgICAgICAgYmFkU2xvdHMucHVzaChraW5kKTtcbiAgICAgICAgaWYgKHRpbGUuZmFpbHM/LmRlYmF0YWJsZSkgZmFpbERlYmF0YWJsZSA9IHRydWU7XG4gICAgICAgIGlmICh0aWxlLmZhaWxzPy5zcGVjaWZpYykgZmFpbFNwZWNpZmljID0gdHJ1ZTtcbiAgICAgICAgaWYgKHRpbGUuZmFpbHM/LnByb3ZhYmxlKSBmYWlsUHJvdmFibGUgPSB0cnVlO1xuICAgICAgICBpZiAoIWNsdWUgJiYgdGlsZS5kaWFnbm9zdGljKSB7XG4gICAgICAgICAgY2x1ZSA9IHRpbGUuZGlhZ25vc3RpYztcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuY2hlY2tsaXN0ID0ge1xuICAgICAgZGViYXRhYmxlOiBmYWlsRGViYXRhYmxlID8gJ2ZhaWwnIDogJ3Bhc3MnLFxuICAgICAgc3BlY2lmaWM6IGZhaWxTcGVjaWZpYyA/ICdmYWlsJyA6ICdwYXNzJyxcbiAgICAgIHByb3ZhYmxlOiBmYWlsUHJvdmFibGUgPyAnZmFpbCcgOiAncGFzcycsXG4gICAgfTtcbiAgICB0aGlzLnJlbmRlckNoZWNrbGlzdCgpO1xuXG4gICAgaWYgKGJhZFNsb3RzLmxlbmd0aCA+IDApIHtcbiAgICAgIC8vIEJvdW5jZS1iYWNrIHJlamVjdGlvbiFcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMudXBkYXRlSHVkU3RhdHMoKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnYm91bmNlJyk7XG4gICAgICB0aGlzLnNldERpYWdub3N0aWMoY2x1ZSB8fCAnVGhlc2lzIGRyYWZ0IGZhaWxlZCB0aGUgU3RyZXNzLVRlc3RcdTIwMTRzd2FwIG91dCB0aGUgd2VhayBsb2NrIScsICdlcnJvcicpO1xuXG4gICAgICBmb3IgKGNvbnN0IHMgb2YgYmFkU2xvdHMpIHtcbiAgICAgICAgdGhpcy5zbG90RWxzW3NdLmNsYXNzTGlzdC5hZGQoJ3Nsb3QtZXJyb3InKTtcbiAgICAgICAgY29uc3QgcmVjdCA9IHRoaXMuc2xvdEVsc1tzXS5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgICAgdGhpcy52ZnguZW1pdFNwYXJrcyhyZWN0LmxlZnQgKyByZWN0LndpZHRoIC8gMiwgcmVjdC50b3AgKyByZWN0LmhlaWdodCAvIDIsICcjZmY2YjZiJywgMjIpO1xuICAgICAgfVxuXG4gICAgICBnc2FwLmZyb21UbyhcbiAgICAgICAgdGhpcy5mb3JnZVN0YWdlRWwsXG4gICAgICAgIHsgeDogLTEwIH0sXG4gICAgICAgIHtcbiAgICAgICAgICB4OiAwLFxuICAgICAgICAgIGR1cmF0aW9uOiAwLjQyLFxuICAgICAgICAgIGVhc2U6ICdlbGFzdGljLm91dCgxLjIsIDAuMzUpJyxcbiAgICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLnBoYXNlID0gJ2Fzc2VtYmxpbmcnO1xuICAgICAgICAgICAgdGhpcy5yZW5kZXJTbG90cygpO1xuICAgICAgICAgIH0sXG4gICAgICAgIH1cbiAgICAgICk7XG4gICAgICB0aGlzLnN5bmNIYW5kbGUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBBbGwgMyBjaGVja3MgUEFTU0VEIVxuICAgIHRoaXMuYXVkaW8ucGxheSgndW5sb2NrJyk7XG4gICAgZm9yIChjb25zdCBraW5kIG9mIFNMT1RfT1JERVIpIHtcbiAgICAgIHRoaXMuc2xvdEVsc1traW5kXS5jbGFzc0xpc3QuYWRkKCdzbG90LWxvY2tlZCcpO1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuc2xvdEVsc1traW5kXS5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIHRoaXMudmZ4LmVtaXRTcGFya3MocmVjdC5sZWZ0ICsgcmVjdC53aWR0aCAvIDIsIHJlY3QudG9wICsgcmVjdC5oZWlnaHQgLyAyLCAnIzQ2ZTA5YycsIDIwKTtcbiAgICB9XG5cbiAgICB0aGlzLnNldERpYWdub3N0aWMoXG4gICAgICAnU3RyZXNzLVRlc3QgUEFTU0VEISBEZWJhdGFibGUsIFNwZWNpZmljLCBhbmQgUHJvdmFibGUuIFVzZSB0aGUgUmVmaW5pbmcgQ2hpc2VsIHRvIHBvbGlzaCBjbHVua3kgcGhyYXNpbmcgZm9yICsxNTAhJyxcbiAgICAgICdzdWNjZXNzJ1xuICAgICk7XG5cbiAgICB0aGlzLmVudGVyQ2hpc2VsUGhhc2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgZW50ZXJDaGlzZWxQaGFzZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gJ2NoaXNlbGluZyc7XG4gICAgdGhpcy5jaGlzZWxEb25lID0gZmFsc2U7XG4gICAgdGhpcy50cmF5UGFuZWxFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNoaXNlbFBhbmVsRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICB0aGlzLmJ0bkNoaXNlbFRyaW1FbC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnRuQ2hpc2VsVHJpbUVsLnRleHRDb250ZW50ID0gJ0NoaXNlbCBDbHVua3kgUGhyYXNpbmcgKCsxNTApJztcbiAgICB0aGlzLmJ0blN0YW1wU2VhbEVsLnRleHRDb250ZW50ID0gJ1NraXAgUG9saXNoICYgU3RhbXAgU2VhbCBcdTIxOTInO1xuICAgIHRoaXMuY2hpc2VsU3VidGl0bGVFbC50ZXh0Q29udGVudCA9XG4gICAgICAnWW91ciB0aGVzaXMgcGFzc2VkISBDbGljayB0aGUgaGlnaGxpZ2h0ZWQgY2x1bmt5IHBocmFzZSBiZWxvdyAob3IgdGhlIENoaXNlbCBidXR0b24pIHRvIHRyaW0gaXQgcmF6b3Itc2hhcnAuJztcblxuICAgIHRoaXMucmVuZGVyQ2hpc2VsU2VudGVuY2UoKTtcbiAgICB0aGlzLnJlbmRlclNsb3RzKCk7XG4gICAgdGhpcy5zeW5jSGFuZGxlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNoaXNlbFNlbnRlbmNlKCk6IHZvaWQge1xuICAgIGNvbnN0IGxldmVsID0gdGhpcy5jdXJyZW50TGV2ZWw7XG4gICAgY29uc3QgcmF3U2VudGVuY2UgPSBgJHt0aGlzLnBsYWNlZC50b3BpYyEudGV4dH0gJHt0aGlzLnBsYWNlZC5jbGFpbSEudGV4dH0gJHt0aGlzLnBsYWNlZC5yZWFzb25pbmchLnRleHR9YDtcbiAgICBjb25zdCB7IGNsdW5reVBocmFzZSwgcG9saXNoZWRQaHJhc2UgfSA9IGxldmVsLmNoaXNlbDtcblxuICAgIGlmICghdGhpcy5jaGlzZWxEb25lKSB7XG4gICAgICBjb25zdCBpZHggPSByYXdTZW50ZW5jZS5pbmRleE9mKGNsdW5reVBocmFzZSk7XG4gICAgICBpZiAoaWR4ID49IDApIHtcbiAgICAgICAgY29uc3QgYmVmb3JlID0gdGhpcy5lc2NhcGVIdG1sKHJhd1NlbnRlbmNlLnNsaWNlKDAsIGlkeCkpO1xuICAgICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmVzY2FwZUh0bWwoY2x1bmt5UGhyYXNlKTtcbiAgICAgICAgY29uc3QgYWZ0ZXIgPSB0aGlzLmVzY2FwZUh0bWwocmF3U2VudGVuY2Uuc2xpY2UoaWR4ICsgY2x1bmt5UGhyYXNlLmxlbmd0aCkpO1xuICAgICAgICB0aGlzLmNoaXNlbFNlbnRlbmNlRWwuaW5uZXJIVE1MID0gYCR7YmVmb3JlfTxzcGFuIGNsYXNzPVwiY2x1bmt5LXRhcmdldFwiIGlkPVwiY2x1bmt5LXBocmFzZS1idG5cIiByb2xlPVwiYnV0dG9uXCIgdGFiaW5kZXg9XCIwXCIgdGl0bGU9XCJDbGljayB0byBjaGlzZWwhXCI+JHt0YXJnZXR9PC9zcGFuPiR7YWZ0ZXJ9YDtcbiAgICAgICAgY29uc3Qgc3BhbkJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjbHVua3ktcGhyYXNlLWJ0bicpO1xuICAgICAgICBzcGFuQnRuPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYXBwbHlDaGlzZWxUcmltKCkpO1xuICAgICAgICBzcGFuQnRuPy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgICAgdGhpcy5hcHBseUNoaXNlbFRyaW0oKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jaGlzZWxTZW50ZW5jZUVsLnRleHRDb250ZW50ID0gcmF3U2VudGVuY2U7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGlkeCA9IGxldmVsLnBvbGlzaGVkVGhlc2lzLmluZGV4T2YocG9saXNoZWRQaHJhc2UpO1xuICAgICAgaWYgKGlkeCA+PSAwKSB7XG4gICAgICAgIGNvbnN0IGJlZm9yZSA9IHRoaXMuZXNjYXBlSHRtbChsZXZlbC5wb2xpc2hlZFRoZXNpcy5zbGljZSgwLCBpZHgpKTtcbiAgICAgICAgY29uc3QgY2xlYW4gPSB0aGlzLmVzY2FwZUh0bWwocG9saXNoZWRQaHJhc2UpO1xuICAgICAgICBjb25zdCBhZnRlciA9IHRoaXMuZXNjYXBlSHRtbChsZXZlbC5wb2xpc2hlZFRoZXNpcy5zbGljZShpZHggKyBwb2xpc2hlZFBocmFzZS5sZW5ndGgpKTtcbiAgICAgICAgdGhpcy5jaGlzZWxTZW50ZW5jZUVsLmlubmVySFRNTCA9IGAke2JlZm9yZX08c3BhbiBjbGFzcz1cInBvbGlzaGVkLXNwYW5cIj4ke2NsZWFufTwvc3Bhbj4ke2FmdGVyfWA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmNoaXNlbFNlbnRlbmNlRWwudGV4dENvbnRlbnQgPSBsZXZlbC5wb2xpc2hlZFRoZXNpcztcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBhcHBseUNoaXNlbFRyaW0oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICdjaGlzZWxpbmcnIHx8IHRoaXMuY2hpc2VsRG9uZSkgcmV0dXJuO1xuICAgIHRoaXMuY2hpc2VsRG9uZSA9IHRydWU7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjaGlzZWwnKTtcblxuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNoaXNlbFNlbnRlbmNlRWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgdGhpcy52ZnguZW1pdENoaXNlbFNoYXZpbmdzKHJlY3QubGVmdCArIHJlY3Qud2lkdGggKiAwLjUsIHJlY3QudG9wICsgcmVjdC5oZWlnaHQgKiAwLjUpO1xuXG4gICAgdGhpcy5yZW5kZXJDaGlzZWxTZW50ZW5jZSgpO1xuICAgIHRoaXMuY2hpc2VsU3VidGl0bGVFbC50ZXh0Q29udGVudCA9IGBQb2xpc2hlZCEgJHt0aGlzLmN1cnJlbnRMZXZlbC5jaGlzZWwuZXhwbGFuYXRpb259YDtcbiAgICB0aGlzLmJ0bkNoaXNlbFRyaW1FbC5kaXNhYmxlZCA9IHRydWU7XG4gICAgdGhpcy5idG5DaGlzZWxUcmltRWwudGV4dENvbnRlbnQgPSAnQ2hpc2VsIFBvbGlzaCBBcHBsaWVkICgrMTUwKSBcdTI3MTMnO1xuICAgIHRoaXMuYnRuU3RhbXBTZWFsRWwudGV4dENvbnRlbnQgPSAnU3RhbXAgQmx1ZXByaW50IFNlYWwgXHUyMTkyJztcbiAgICB0aGlzLmJ0blN0YW1wU2VhbEVsLmNsYXNzTmFtZSA9ICdidG4tcHJpbWFyeSc7XG5cbiAgICBnc2FwLmZyb21UbyhcbiAgICAgIHRoaXMuY2hpc2VsU2VudGVuY2VFbCxcbiAgICAgIHsgc2NhbGU6IDAuOTggfSxcbiAgICAgIHsgc2NhbGU6IDEsIGR1cmF0aW9uOiAwLjI1LCBlYXNlOiAnYmFjay5vdXQoMiknIH1cbiAgICApO1xuICAgIHRoaXMuc3luY0hhbmRsZSgpO1xuICB9XG5cbiAgc3RhbXBCbHVlcHJpbnRTZWFsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAnY2hpc2VsaW5nJykgcmV0dXJuO1xuICAgIHRoaXMucGhhc2UgPSAnc2VhbGVkJztcblxuICAgIGNvbnN0IGxldmVsID0gdGhpcy5jdXJyZW50TGV2ZWw7XG4gICAgY29uc3QgYmFzZVBvaW50cyA9IDMwMDtcbiAgICBjb25zdCBmaXJzdFRyeUJvbnVzID0gdGhpcy5hdHRlbXB0c1RoaXNMZXZlbCA9PT0gMSA/IDEwMCA6IDA7XG4gICAgY29uc3QgY2hpc2VsQm9udXMgPSB0aGlzLmNoaXNlbERvbmUgPyAxNTAgOiAwO1xuICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgdGhpcy5iZXN0UnVuU3RyZWFrID0gTWF0aC5tYXgodGhpcy5iZXN0UnVuU3RyZWFrLCB0aGlzLnN0cmVhayk7XG4gICAgY29uc3Qgc3RyZWFrQm9udXMgPSB0aGlzLnN0cmVhayA+IDEgPyAodGhpcy5zdHJlYWsgLSAxKSAqIDUwIDogMDtcbiAgICBjb25zdCByb3VuZFRvdGFsID0gYmFzZVBvaW50cyArIGZpcnN0VHJ5Qm9udXMgKyBjaGlzZWxCb251cyArIHN0cmVha0JvbnVzO1xuXG4gICAgdGhpcy5zY29yZSArPSByb3VuZFRvdGFsO1xuICAgIHRoaXMudXBkYXRlSHVkU3RhdHMoKTtcblxuICAgIGNvbnN0IGZpbmFsVGhlc2lzID0gdGhpcy5jaGlzZWxEb25lXG4gICAgICA/IGxldmVsLnBvbGlzaGVkVGhlc2lzXG4gICAgICA6IGAke3RoaXMucGxhY2VkLnRvcGljIS50ZXh0fSAke3RoaXMucGxhY2VkLmNsYWltIS50ZXh0fSAke3RoaXMucGxhY2VkLnJlYXNvbmluZyEudGV4dH1gO1xuICAgIHRoaXMuZm9yZ2VkVGhlc2VzLnB1c2goeyB0aXRsZTogbGV2ZWwudGl0bGUsIHRoZXNpczogZmluYWxUaGVzaXMgfSk7XG5cbiAgICAvLyBQZXJzaXN0IGxpZmV0aW1lIGhpZ2ggc2NvcmVcbiAgICB0aGlzLnByb2dyZXNzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMucHJvZ3Jlc3MuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICB0aGlzLnByb2dyZXNzLmJlc3RTdHJlYWsgPSBNYXRoLm1heCh0aGlzLnByb2dyZXNzLmJlc3RTdHJlYWssIHRoaXMuYmVzdFJ1blN0cmVhayk7XG4gICAgdGhpcy5wcm9ncmVzcy5jb21wbGV0ZWRCbHVlcHJpbnRzID0gTWF0aC5tYXgoXG4gICAgICB0aGlzLnByb2dyZXNzLmNvbXBsZXRlZEJsdWVwcmludHMsXG4gICAgICB0aGlzLmZvcmdlZFRoZXNlcy5sZW5ndGhcbiAgICApO1xuICAgIHZvaWQgc2F2ZVByb2dyZXNzKHRoaXMucHJvZ3Jlc3MpO1xuXG4gICAgLy8gUG9wdWxhdGUgVW5sb2NrZWQgRXNzYXkgT3V0bGluZSBtb2RhbFxuICAgIHRoaXMubXVzdEVsKCdvdXRsaW5lLWhlYWRpbmcnKS50ZXh0Q29udGVudCA9IGxldmVsLnRpdGxlO1xuICAgIHRoaXMubXVzdEVsKCdzZWFsZWQtdGhlc2lzLWJveCcpLnRleHRDb250ZW50ID0gYFwiJHtmaW5hbFRoZXNpc31cImA7XG5cbiAgICBjb25zdCBvdXRsaW5lTGlzdCA9IHRoaXMubXVzdEVsKCdvdXRsaW5lLWxpc3QnKTtcbiAgICBvdXRsaW5lTGlzdC5pbm5lckhUTUwgPSBsZXZlbC5vdXRsaW5lXG4gICAgICAubWFwKFxuICAgICAgICAocHQpID0+IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm91dGxpbmUtaXRlbVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJvdXRsaW5lLWl0ZW0tdGl0bGVcIj4ke3RoaXMuZXNjYXBlSHRtbChwdC5oZWFkaW5nKX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwib3V0bGluZS1pdGVtLWRlc2NcIj4ke3RoaXMuZXNjYXBlSHRtbChwdC5kZXRhaWwpfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGBcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIGNvbnN0IGJyZWFrZG93bkVsID0gdGhpcy5tdXN0RWwoJ3Njb3JlLWJyZWFrZG93bicpO1xuICAgIGJyZWFrZG93bkVsLmlubmVySFRNTCA9IFtcbiAgICAgIGA8c3BhbiBjbGFzcz1cInNjb3JlLWNoaXBcIj5GT1JHRSBCQVNFICske2Jhc2VQb2ludHN9PC9zcGFuPmAsXG4gICAgICBmaXJzdFRyeUJvbnVzID4gMCA/IGA8c3BhbiBjbGFzcz1cInNjb3JlLWNoaXBcIj5GSVJTVC1UUlkgKyR7Zmlyc3RUcnlCb251c308L3NwYW4+YCA6ICcnLFxuICAgICAgY2hpc2VsQm9udXMgPiAwID8gYDxzcGFuIGNsYXNzPVwic2NvcmUtY2hpcFwiPkNISVNFTCBQT0xJU0ggKyR7Y2hpc2VsQm9udXN9PC9zcGFuPmAgOiAnJyxcbiAgICAgIHN0cmVha0JvbnVzID4gMCA/IGA8c3BhbiBjbGFzcz1cInNjb3JlLWNoaXBcIj5TVFJFQUsgXHUwMEQ3JHt0aGlzLnN0cmVha30gKyR7c3RyZWFrQm9udXN9PC9zcGFuPmAgOiAnJyxcbiAgICAgIGA8c3BhbiBjbGFzcz1cInNjb3JlLWNoaXBcIj48c3Ryb25nPlJPVU5EICske3JvdW5kVG90YWx9PC9zdHJvbmc+PC9zcGFuPmAsXG4gICAgXVxuICAgICAgLmZpbHRlcihCb29sZWFuKVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgY29uc3QgbmV4dEJ0biA9IHRoaXMubXVzdEVsKCdidG4tbmV4dC1ibHVlcHJpbnQnKTtcbiAgICBuZXh0QnRuLnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMubGV2ZWxJbmRleCArIDEgPCBCTFVFUFJJTlRfTEVWRUxTLmxlbmd0aFxuICAgICAgICA/ICdOZXh0IEJsdWVwcmludCBcdTIxOTInXG4gICAgICAgIDogJ1ZpZXcgTWFzdGVyIFNtaXRoIEZvbGlvIFx1MjE5Mic7XG5cbiAgICAvLyBSZXNldCBzdGFtcCBidXR0b24gY2xhc3MgZm9yIG5leHQgbGV2ZWxcbiAgICB0aGlzLmJ0blN0YW1wU2VhbEVsLmNsYXNzTmFtZSA9ICdidG4tc2Vjb25kYXJ5JztcblxuICAgIC8vIFNob3cgbW9kYWwgYW5kIHNsYW0gd2F4IHNlYWwgYW5pbWF0aW9uIVxuICAgIHRoaXMub3V0bGluZU92ZXJsYXlFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3N0YW1wJyk7XG5cbiAgICBjb25zdCBzZWFsSW1nID0gdGhpcy5tdXN0RWwoJ3dheC1zZWFsLWltZycpO1xuICAgIGdzYXAuZnJvbVRvKFxuICAgICAgc2VhbEltZyxcbiAgICAgIHsgc2NhbGU6IDIuMywgcm90YXRpb246IC0yNCwgb3BhY2l0eTogMCB9LFxuICAgICAge1xuICAgICAgICBzY2FsZTogMSxcbiAgICAgICAgcm90YXRpb246IDAsXG4gICAgICAgIG9wYWNpdHk6IDEsXG4gICAgICAgIGR1cmF0aW9uOiAwLjQyLFxuICAgICAgICBlYXNlOiAnYmFjay5vdXQoMS43KScsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgICBjb25zdCByID0gc2VhbEltZy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgICAgICB0aGlzLnZmeC5lbWl0U2VhbEJ1cnN0KHIubGVmdCArIHIud2lkdGggLyAyLCByLnRvcCArIHIuaGVpZ2h0IC8gMik7XG4gICAgICAgIH0sXG4gICAgICB9XG4gICAgKTtcblxuICAgIHRoaXMuc3luY0hhbmRsZSgpO1xuICB9XG5cbiAgYWR2YW5jZUJsdWVwcmludCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5sZXZlbEluZGV4ICsgMSA8IEJMVUVQUklOVF9MRVZFTFMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmxvYWRMZXZlbCh0aGlzLmxldmVsSW5kZXggKyAxKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zaG93U3VtbWFyeSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd1N1bW1hcnkoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMub3V0bGluZU92ZXJsYXlFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLndvcmtiZW5jaEVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3VtbWFyeU92ZXJsYXlFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2ZhbmZhcmUnKTtcblxuICAgIGNvbnN0IHJhbmsgPVxuICAgICAgdGhpcy5zY29yZSA+PSAzMjAwXG4gICAgICAgID8gJ0dyYW5kbWFzdGVyIEVzc2F5IFNtaXRoJ1xuICAgICAgICA6IHRoaXMuc2NvcmUgPj0gMjQwMFxuICAgICAgICAgID8gJ01hc3RlciBUaGVzaXMgU21pdGgnXG4gICAgICAgICAgOiAnSm91cm5leW1hbiBUaGVzaXMgU21pdGgnO1xuXG4gICAgdGhpcy5tdXN0RWwoJ3N1bW1hcnktcmFuaycpLnRleHRDb250ZW50ID0gcmFuaztcbiAgICB0aGlzLm11c3RFbCgnc3VtbWFyeS1zdGF0cycpLmlubmVySFRNTCA9IGBcbiAgICAgIDxzcGFuIGNsYXNzPVwic2NvcmUtY2hpcFwiPkZJTkFMIFNDT1JFOiA8c3Ryb25nPiR7dGhpcy5zY29yZX08L3N0cm9uZz48L3NwYW4+XG4gICAgICA8c3BhbiBjbGFzcz1cInNjb3JlLWNoaXBcIj5CRVNUIFNDT1JFOiA8c3Ryb25nPiR7dGhpcy5wcm9ncmVzcy5oaWdoU2NvcmV9PC9zdHJvbmc+PC9zcGFuPlxuICAgICAgPHNwYW4gY2xhc3M9XCJzY29yZS1jaGlwXCI+QkVTVCBTVFJFQUs6IDxzdHJvbmc+JHt0aGlzLmJlc3RSdW5TdHJlYWt9PC9zdHJvbmc+PC9zcGFuPlxuICAgICAgPHNwYW4gY2xhc3M9XCJzY29yZS1jaGlwXCI+QkxVRVBSSU5UUyBTRUFMRUQ6IDxzdHJvbmc+JHt0aGlzLmZvcmdlZFRoZXNlcy5sZW5ndGh9IC8gJHtCTFVFUFJJTlRfTEVWRUxTLmxlbmd0aH08L3N0cm9uZz48L3NwYW4+XG4gICAgYDtcblxuICAgIHRoaXMubXVzdEVsKCdzdW1tYXJ5LXRoZXNlcycpLmlubmVySFRNTCA9IHRoaXMuZm9yZ2VkVGhlc2VzXG4gICAgICAubWFwKFxuICAgICAgICAoaXRlbSwgaWR4KSA9PiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJvdXRsaW5lLWl0ZW1cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwib3V0bGluZS1pdGVtLXRpdGxlXCI+JHtpZHggKyAxfS4gJHt0aGlzLmVzY2FwZUh0bWwoaXRlbS50aXRsZSl9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm91dGxpbmUtaXRlbS1kZXNjXCI+JHt0aGlzLmVzY2FwZUh0bWwoaXRlbS50aGVzaXMpfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGBcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHRoaXMudmZ4LmVtaXRTZWFsQnVyc3Qod2luZG93LmlubmVyV2lkdGggKiAwLjUsIHdpbmRvdy5pbm5lckhlaWdodCAqIDAuMzUpO1xuICAgIHRoaXMuc3luY0hhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBlc2NhcGVIdG1sKHN0cjogc3RyaW5nKTogc3RyaW5nIHtcbiAgICByZXR1cm4gc3RyXG4gICAgICAucmVwbGFjZSgvJi9nLCAnJmFtcDsnKVxuICAgICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgICAgLnJlcGxhY2UoLz4vZywgJyZndDsnKVxuICAgICAgLnJlcGxhY2UoL1wiL2csICcmcXVvdDsnKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5wcm9ncmVzcy5oaWdoU2NvcmUsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICBsZXZlbEluZGV4OiB0aGlzLmxldmVsSW5kZXgsXG4gICAgICB0b3RhbExldmVsczogQkxVRVBSSU5UX0xFVkVMUy5sZW5ndGgsXG4gICAgICBwbGFjZWQ6IHtcbiAgICAgICAgdG9waWM6IHRoaXMucGxhY2VkLnRvcGljPy5pZCA/PyBudWxsLFxuICAgICAgICBjbGFpbTogdGhpcy5wbGFjZWQuY2xhaW0/LmlkID8/IG51bGwsXG4gICAgICAgIHJlYXNvbmluZzogdGhpcy5wbGFjZWQucmVhc29uaW5nPy5pZCA/PyBudWxsLFxuICAgICAgfSxcbiAgICAgIGNoZWNrbGlzdDogeyAuLi50aGlzLmNoZWNrbGlzdCB9LFxuICAgICAgY2hpc2VsRG9uZTogdGhpcy5jaGlzZWxEb25lLFxuICAgICAgbXV0ZWQ6IHRoaXMuYXVkaW8uaXNNdXRlZCgpLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE1hdGgucm91bmQod2luZG93LmlubmVyV2lkdGggKiAwLjUpLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKHdpbmRvdy5pbm5lckhlaWdodCAqIDAuNSksXG4gICAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jSGFuZGxlKCk6IHZvaWQge1xuICAgIGlmICh3aW5kb3cuZ2FtZSkge1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUgPSB0aGlzLmdldFNuYXBzaG90KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgICBzdGF0ZTogdGhpcy5nZXRTbmFwc2hvdCgpLFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy52Znguc3RlcCgxIC8gNjApO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc3luY0hhbmRsZSgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB0aGlzLnZmeC5zZXRQYXVzZWQodHJ1ZSksXG4gICAgICByZXN1bWU6ICgpID0+IHRoaXMudmZ4LnNldFBhdXNlZChmYWxzZSksXG4gICAgICBzdGFydEdhbWU6ICgpID0+IHRoaXMuc3RhcnROZXdSdW4oKSxcbiAgICAgIHNlbGVjdFRpbGU6ICh0aWxlSWQ6IHN0cmluZywgc2xvdD86IFNsb3RLaW5kKSA9PiB7XG4gICAgICAgIGNvbnN0IGZvdW5kID0gdGhpcy5jdXJyZW50TGV2ZWwudGlsZXMuZmluZCgodCkgPT4gdC5pZCA9PT0gdGlsZUlkKTtcbiAgICAgICAgaWYgKGZvdW5kKSB7XG4gICAgICAgICAgdGhpcy5wbGFjZVRpbGVJblNsb3QoZm91bmQsIHNsb3QgPz8gZm91bmQua2luZCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBzdHJlc3NUZXN0OiAoKSA9PiB0aGlzLnJ1blN0cmVzc1Rlc3QoKSxcbiAgICAgIGNoaXNlbFRyaW06ICgpID0+IHRoaXMuYXBwbHlDaGlzZWxUcmltKCksXG4gICAgICBzdGFtcFNlYWw6ICgpID0+IHRoaXMuc3RhbXBCbHVlcHJpbnRTZWFsKCksXG4gICAgICBuZXh0Qmx1ZXByaW50OiAoKSA9PiB0aGlzLmFkdmFuY2VCbHVlcHJpbnQoKSxcbiAgICB9O1xuICAgIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgRm9yZ2VBdWRpbyB9IGZyb20gJy4vc3lzdGVtcy9hdWRpbyc7XG5pbXBvcnQgeyBGb3JnZVZmeENhbnZhcyB9IGZyb20gJy4vc3lzdGVtcy92ZngnO1xuaW1wb3J0IHsgVGhlc2lzRm9yZ2VHYW1lIH0gZnJvbSAnLi9nYW1lJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICB9IGNhdGNoIHtcbiAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgZm9udCByZWFkaW5lc3MgY2hlY2sgcmVqZWN0c1xuICB9XG5cbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZvcmdlLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgaWYgKCFjYW52YXMpIHtcbiAgICB0aHJvdyBuZXcgRXJyb3IoJ01pc3NpbmcgI2ZvcmdlLWNhbnZhcyBlbGVtZW50Jyk7XG4gIH1cblxuICBjb25zdCB2ZnggPSBuZXcgRm9yZ2VWZnhDYW52YXMoY2FudmFzKTtcbiAgY29uc3QgYXVkaW8gPSBuZXcgRm9yZ2VBdWRpbygpO1xuICBjb25zdCBnYW1lID0gbmV3IFRoZXNpc0ZvcmdlR2FtZSh2ZngsIGF1ZGlvKTtcbiAgYXdhaXQgZ2FtZS5pbml0KCk7XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdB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Q0E7QUFBQSxVQUNFLFNBQVM7QUFBQSxVQUNULFFBQVE7QUFBQSxRQUNWO0FBQUEsUUFDQTtBQUFBLFVBQ0UsU0FBUztBQUFBLFVBQ1QsUUFBUTtBQUFBLFFBQ1Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxRQUNMO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixTQUFTO0FBQUEsVUFDVCxNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLFNBQVM7QUFBQSxVQUNULE1BQU07QUFBQSxVQUNOLE9BQU8sRUFBRSxXQUFXLE1BQU0sVUFBVSxLQUFLO0FBQUEsVUFDekMsWUFBWTtBQUFBLFFBQ2Q7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixTQUFTO0FBQUEsVUFDVCxNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLFNBQVM7QUFBQSxVQUNULE1BQU07QUFBQSxVQUNOLE9BQU8sRUFBRSxXQUFXLEtBQUs7QUFBQSxVQUN6QixZQUFZO0FBQUEsUUFDZDtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLFNBQVM7QUFBQSxVQUNULE1BQU07QUFBQSxVQUNOLE9BQU8sRUFBRSxVQUFVLEtBQUs7QUFBQSxVQUN4QixZQUFZO0FBQUEsUUFDZDtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLFNBQVM7QUFBQSxVQUNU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SUFBSSxNQUFNLCtCQUErQjtBQUFBLElBQ2pEO0FBRUEsVUFBTSxNQUFNLElBQUksZUFBZSxNQUFNO0FBQ3JDLFVBQU0sUUFBUSxJQUFJLFdBQVc7QUFDN0IsVUFBTSxPQUFPLElBQUksZ0JBQWdCLEtBQUssS0FBSztBQUMzQyxVQUFNLEtBQUssS0FBSztBQUFBLEVBQ2xCO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJfaXNTdHJpbmciLCAiX2lzRnVuY3Rpb24iLCAiX2lzTnVtYmVyIiwgIl9pc1VuZGVmaW5lZCIsICJfaXNPYmplY3QiLCAiX2lzTm90RmFsc2UiLCAiX3dpbmRvd0V4aXN0cyIsICJfaXNGdW5jT3JTdHJpbmciLCAiX2luc3RhbGwiLCAiX21pc3NpbmdQbHVnaW4iLCAiX3dhcm4iLCAiX2FkZEdsb2JhbCIsICJfZW1wdHlGdW5jIiwgIl9oYXJuZXNzIiwgIl9nZXRDYWNoZSIsICJfZ2V0UHJvcGVydHkiLCAiX2ZvckVhY2hOYW1lIiwgIl9yb3VuZCIsICJfcm91bmRQcmVjaXNlIiwgIl9wYXJzZVJlbGF0aXZlIiwgIl9hcnJheUNvbnRhaW5zQW55IiwgIl9sYXp5UmVuZGVyIiwgIl9pc1JldmVydFdvcnRoeSIsICJfbGF6eVNhZmVSZW5kZXIiLCAiX251bWVyaWNJZlBvc3NpYmxlIiwgIl9wYXNzVGhyb3VnaCIsICJfc2V0RGVmYXVsdHMiLCAiZGVmYXVsdHMiLCAiX3NldEtleWZyYW1lRGVmYXVsdHMiLCAiX21lcmdlIiwgIl9tZXJnZURlZXAiLCAiX2NvcHlFeGNsdWRpbmciLCAiX2luaGVyaXREZWZhdWx0cyIsICJfYXJyYXlzTWF0Y2giLCAiX2FkZExpbmtlZExpc3RJdGVtIiwgIl9yZW1vdmVMaW5rZWRMaXN0SXRlbSIsICJfcmVtb3ZlRnJvbVBhcmVudCIsICJfdW5jYWNoZSIsICJfcmVjYWNoZUFuY2VzdG9ycyIsICJfcmV3aW5kU3RhcnRBdCIsICJfaGFzTm9QYXVzZWRBbmNlc3RvcnMiLCAiX2VsYXBzZWRDeWNsZUR1cmF0aW9uIiwgIl9hbmltYXRpb25DeWNsZSIsICJfcGFyZW50VG9DaGlsZFRvdGFsVGltZSIsICJfc2V0RW5kIiwgIl9hbGlnblBsYXloZWFkIiwgIl9wb3N0QWRkQ2hlY2tzIiwgInRpbWVsaW5lIiwgIl9hZGRUb1RpbWVsaW5lIiwgIl9zY3JvbGxUcmlnZ2VyIiwgIl9hdHRlbXB0SW5pdFR3ZWVuIiwgIl9wYXJlbnRQbGF5aGVhZElzQmVmb3JlU3RhcnQiLCAiX2lzRnJvbU9yRnJvbVN0YXJ0IiwgIl9yZW5kZXJaZXJvRHVyYXRpb25Ud2VlbiIsICJfZmluZE5leHRQYXVzZVR3ZWVuIiwgIl9zZXREdXJhdGlvbiIsICJfb25VcGRhdGVUb3RhbER1cmF0aW9uIiwgIl9wYXJzZVBvc2l0aW9uIiwgIl9jcmVhdGVUd2VlblR5cGUiLCAiX2NvbmRpdGlvbmFsUmV0dXJuIiwgIl9jbGFtcCIsICJnZXRVbml0IiwgImNsYW1wIiwgIl9pc0FycmF5TGlrZSIsICJfZmxhdHRlbiIsICJ0b0FycmF5IiwgInNlbGVjdG9yIiwgInNodWZmbGUiLCAiZGlzdHJpYnV0ZSIsICJfcm91bmRNb2RpZmllciIsICJzbmFwIiwgInJhbmRvbSIsICJwaXBlIiwgInVuaXRpemUiLCAibm9ybWFsaXplIiwgIl93cmFwQXJyYXkiLCAid3JhcCIsICJ2YWx1ZSIsICJ3cmFwWW95byIsICJfcmVwbGFjZVJhbmRvbSIsICJtYXBSYW5nZSIsICJpbnRlcnBvbGF0ZSIsICJwIiwgImZ1bmMiLCAiaSIsICJfZ2V0TGFiZWxJbkRpcmVjdGlvbiIsICJfY2FsbGJhY2siLCAiY29udGV4dCIsICJfaW50ZXJydXB0IiwgIl9jcmVhdGVQbHVnaW4iLCAiY29uZmlnIiwgIl9odWUiLCAic3BsaXRDb2xvciIsICJfY29sb3JPcmRlckRhdGEiLCAidiIsICJfZm9ybWF0Q29sb3JzIiwgIl9jb2xvclN0cmluZ0ZpbHRlciIsICJfbGlzdGVuZXJzIiwgIl90aWNrIiwgIl93YWtlIiwgIl9wYXJzZU9iamVjdEluU3RyaW5nIiwgIl92YWx1ZUluUGFyZW50aGVzZXMiLCAiX2NvbmZpZ0Vhc2VGcm9tU3RyaW5nIiwgIl9pbnZlcnRFYXNlIiwgIl9wYXJzZUVhc2UiLCAiX2luc2VydEVhc2UiLCAiZWFzZU91dCIsICJlYXNlSW5PdXQiLCAiX2Vhc2VJbk91dEZyb21PdXQiLCAiX2NvbmZpZ0VsYXN0aWMiLCAiYW1wbGl0dWRlIiwgInBlcmlvZCIsICJfY29uZmlnQmFjayIsICJvdmVyc2hvb3QiLCAiR1NDYWNoZSIsICJBbmltYXRpb24iLCAiX3Jlc29sdmUiLCAiVGltZWxpbmUiLCAicmVuZGVyIiwgImdldEJ5SWQiLCAiZ2V0VHdlZW5zT2YiLCAiX2FkZENvbXBsZXhTdHJpbmdQcm9wVHdlZW4iLCAiX2FkZFByb3BUd2VlbiIsICJfcHJvY2Vzc1ZhcnMiLCAiX2NoZWNrUGx1Z2luIiwgIl9pbml0VHdlZW4iLCAiX3VwZGF0ZVByb3BUd2VlbnMiLCAiX2FkZEFsaWFzZXNUb1ZhcnMiLCAiX3BhcnNlS2V5ZnJhbWUiLCAiX3BhcnNlRnVuY09yU3RyaW5nIiwgIlR3ZWVuIiwgImEiLCAiX3NldHRlclBsYWluIiwgIl9zZXR0ZXJGdW5jIiwgIl9zZXR0ZXJGdW5jV2l0aFBhcmFtIiwgIl9zZXR0ZXJBdHRyaWJ1dGUiLCAiX2dldFNldHRlciIsICJfcmVuZGVyUGxhaW4iLCAiX3JlbmRlckJvb2xlYW4iLCAiX3JlbmRlckNvbXBsZXhTdHJpbmciLCAiX3JlbmRlclByb3BUd2VlbnMiLCAiX2FkZFBsdWdpbk1vZGlmaWVyIiwgIl9raWxsUHJvcFR3ZWVuc09mIiwgIl9zZXR0ZXJXaXRoTW9kaWZpZXIiLCAiX3NvcnRQcm9wVHdlZW5zQnlQcmlvcml0eSIsICJQcm9wVHdlZW4iLCAiX2Rpc3BhdGNoIiwgIl9vbk1lZGlhQ2hhbmdlIiwgIkNvbnRleHQiLCAiZiIsICJtYXRjaE1lZGlhIiwgInQiLCAiTWF0Y2hNZWRpYSIsICJwcm9wZXJ0eSIsICJ1bml0IiwgInVuY2FjaGUiLCAiX3NldERlZmF1bHRzMiIsICJfZ2V0UGx1Z2luUHJvcFR3ZWVuIiwgIl9hZGRNb2RpZmllcnMiLCAiX2J1aWxkTW9kaWZpZXJQbHVnaW4iLCAiaW5pdCIsICJ0d2VlbiIsICJuYW1lIiwgIl93aW4iLCAiX2RvYyIsICJfcmV2ZXJ0aW5nIiwgIl93aW5kb3dFeGlzdHMiLCAiX2JpZ051bSIsICJfcmVuZGVyQ1NTUHJvcCIsICJfcmVuZGVyUHJvcFdpdGhFbmQiLCAiX3JlbmRlckNTU1Byb3BXaXRoQmVnaW5uaW5nIiwgIl9yZW5kZXJDU1NQcm9wV2l0aEJlZ2lubmluZ0FuZEVuZCIsICJfcmVuZGVyUm91bmRlZENTU1Byb3AiLCAiX3JlbmRlck5vblR3ZWVuaW5nVmFsdWUiLCAiX3JlbmRlck5vblR3ZWVuaW5nVmFsdWVPbmx5QXRFbmQiLCAiX3NldHRlckNTU1N0eWxlIiwgIl9zZXR0ZXJDU1NQcm9wIiwgIl9zZXR0ZXJUcmFuc2Zvcm0iLCAiX3NldHRlclNjYWxlIiwgIl9zZXR0ZXJTY2FsZVdpdGhSZW5kZXIiLCAiX3NldHRlclRyYW5zZm9ybVdpdGhSZW5kZXIiLCAiX3NhdmVTdHlsZSIsICJfcmVtb3ZlSW5kZXBlbmRlbnRUcmFuc2Zvcm1zIiwgIl9yZXZlcnRTdHlsZSIsICJfZ2V0U3R5bGVTYXZlciIsICJfY3JlYXRlRWxlbWVudCIsICJfZ2V0Q29tcHV0ZWRQcm9wZXJ0eSIsICJfY2hlY2tQcm9wUHJlZml4IiwgIl9pbml0Q29yZSIsICJfZ2V0UmVwYXJlbnRlZENsb25lQkJveCIsICJfZ2V0QXR0cmlidXRlRmFsbGJhY2tzIiwgIl9nZXRCQm94IiwgIl9pc1NWRyIsICJfcmVtb3ZlUHJvcGVydHkiLCAiX2FkZE5vblR3ZWVuaW5nUFQiLCAiX2NvbnZlcnRUb1VuaXQiLCAiX2dldCIsICJfdHdlZW5Db21wbGV4Q1NTU3RyaW5nIiwgIl9jb252ZXJ0S2V5d29yZHNUb1BlcmNlbnRhZ2VzIiwgIl9yZW5kZXJDbGVhclByb3BzIiwgIl9pc051bGxUcmFuc2Zvcm0iLCAiX2dldENvbXB1dGVkVHJhbnNmb3JtTWF0cml4QXNBcnJheSIsICJfZ2V0TWF0cml4IiwgIl9hcHBseVNWR09yaWdpbiIsICJfcGFyc2VUcmFuc2Zvcm0iLCAiX2ZpcnN0VHdvT25seSIsICJfYWRkUHhUcmFuc2xhdGUiLCAiX3JlbmRlck5vbjNEVHJhbnNmb3JtcyIsICJfcmVuZGVyQ1NTVHJhbnNmb3JtcyIsICJfcmVuZGVyU1ZHVHJhbnNmb3JtcyIsICJfYWRkUm90YXRpb25hbFByb3BUd2VlbiIsICJfYXNzaWduIiwgIl9hZGRSYXdUcmFuc2Zvcm1QVHMiLCAiaW5pdCIsICJyZW5kZXIiXQp9Cg==
