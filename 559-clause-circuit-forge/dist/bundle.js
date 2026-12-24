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
  var WorkshopAudio = class {
    audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: "ccf_muted"
    });
    bgmLoaded = false;
    bgmStarted = false;
    async init() {
      try {
        const res = await this.audio.load({
          bgm: "assets/audio/workshop_bgm.mp3"
        });
        this.bgmLoaded = res.loaded.includes("bgm");
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, fadeMs: 900 });
      }
    }
    toggleMute() {
      this.audio.unlock();
      this.audio.toggleMute();
      return this.audio.isMuted();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    /** Crisp machined brass click when selecting a connector or socket */
    playSelect() {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.045);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 6e-3);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.065);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.07);
    }
    /** Warm brass relay snap + ascending golden circuit chime */
    playLockIn(streak) {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const semitoneBoost = Math.min(streak, 8) * 1;
      const baseFreq = 440 * Math.pow(2, semitoneBoost / 12);
      const snap = ctx.createOscillator();
      const snapGain = ctx.createGain();
      snap.type = "square";
      snap.frequency.setValueAtTime(220, now);
      snap.frequency.exponentialRampToValueAtTime(90, now + 0.035);
      snapGain.gain.setValueAtTime(0.14, now);
      snapGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.04);
      snap.connect(snapGain);
      snapGain.connect(out);
      snap.start(now);
      snap.stop(now + 0.045);
      const notes = [baseFreq, baseFreq * 1.25, baseFreq * 1.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.045;
        osc.type = idx === 2 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.18 - idx * 0.03, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.32);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.34);
      });
    }
    /** Electric red circuit short spark crackle + buzz (or cushioned metallic deflect if insulated) */
    playCircuitShort(insulated) {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      if (insulated) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(290, now + 0.18);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.22);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + 0.24);
        return;
      }
      const buzz = ctx.createOscillator();
      const buzzGain = ctx.createGain();
      buzz.type = "sawtooth";
      buzz.frequency.setValueAtTime(145, now);
      buzz.frequency.linearRampToValueAtTime(92, now + 0.28);
      buzzGain.gain.setValueAtTime(0.2, now);
      buzzGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.3);
      buzz.connect(buzzGain);
      buzzGain.connect(out);
      buzz.start(now);
      buzz.stop(now + 0.32);
      const bufferSize = Math.floor(ctx.sampleRate * 0.22);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2600, now);
      filter.Q.setValueAtTime(1.8, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.32, now);
      nGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.22);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(out);
      noise.start(now);
    }
    /** Viscous spilled ink drop */
    playInkSplat() {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(78, now + 0.14);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.16);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.17);
    }
    /** Crisp cloth wipe when clearing ink */
    playInkWipe() {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 0.12);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin(i / bufferSize * Math.PI);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(1100, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.12);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      noise.start(now);
    }
    /** Warm glowing workshop chord when a manuscript is energized */
    playManuscriptClear() {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const chord = [392, 493.88, 587.33, 783.99];
      chord.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.08;
        osc.type = i % 2 === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.2, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.72);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.75);
      });
    }
    /** Heavy brass ratchet + chime on purchasing a Brass Toolset upgrade */
    playUpgrade() {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.055;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.28);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    }
  };

  // src/canvasRenderer.ts
  var WorkshopCanvasRenderer = class {
    canvas;
    ctx;
    fxCanvas;
    fxCtx;
    bgImg;
    bgLoaded = false;
    width = 1280;
    height = 720;
    time = 0;
    workshopGlow = 0;
    targetGlow = 0;
    redFlash = 0;
    particles = [];
    rings = [];
    dust = [];
    activeToolAnchor = null;
    socketAnchors = [];
    constructor(canvas, fxCanvas) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = context;
      this.fxCanvas = fxCanvas ?? null;
      this.fxCtx = this.fxCanvas ? this.fxCanvas.getContext("2d") : null;
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgLoaded = true;
      };
      this.bgImg.src = "assets/backgrounds/workshop_bg.png";
      this.resize();
      this.initDust();
    }
    initDust() {
      this.dust = [];
      for (let i = 0; i < 28; i++) {
        this.dust.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: (Math.random() - 0.5) * 12,
          vy: -5 - Math.random() * 10,
          r: 1 + Math.random() * 2.2,
          alpha: 0.14 + Math.random() * 0.24,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(1, window.innerWidth);
      this.height = Math.max(1, window.innerHeight);
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (this.fxCanvas && this.fxCtx) {
        this.fxCanvas.width = Math.round(this.width * dpr);
        this.fxCanvas.height = Math.round(this.height * dpr);
        this.fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
    setCircuitAnchors(toolAnchor, sockets) {
      this.activeToolAnchor = toolAnchor;
      this.socketAnchors = sockets;
    }
    setWorkshopGlow(amount) {
      this.targetGlow = Math.max(0, Math.min(1, amount));
    }
    spawnGoldBurst(x, y) {
      this.rings.push({
        x,
        y,
        radius: 10,
        maxRadius: 96,
        life: 0.55,
        maxLife: 0.55,
        color: "#f5c76b"
      });
      for (let i = 0; i < 24; i++) {
        const angle = Math.PI * 2 * i / 24 + (Math.random() - 0.5) * 0.25;
        const speed = 70 + Math.random() * 180;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          size: 2 + Math.random() * 3,
          color: i % 3 === 0 ? "#fff2c2" : "#e5a93c",
          gravity: 160
        });
      }
    }
    spawnShortSparks(x, y, insulated) {
      this.redFlash = insulated ? 0.25 : 0.65;
      this.rings.push({
        x,
        y,
        radius: 8,
        maxRadius: 82,
        life: 0.42,
        maxLife: 0.42,
        color: insulated ? "#5ce1e6" : "#ff4d4d"
      });
      const count = insulated ? 18 : 34;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 110 + Math.random() * 260;
        const palette = insulated ? ["#5ce1e6", "#b8f7fa", "#e5a93c"] : ["#ff4d4d", "#ff9933", "#fff0b3"];
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          life: 0.35 + Math.random() * 0.42,
          maxLife: 0.77,
          size: 2 + Math.random() * 3.2,
          color: palette[i % palette.length],
          gravity: 420
        });
      }
    }
    spawnInkSplash(x, y) {
      for (let i = 0; i < 14; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 40 + Math.random() * 110;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6,
          size: 3 + Math.random() * 3.5,
          color: "#2c3552",
          gravity: 180
        });
      }
    }
    spawnWorkshopCelebration() {
      const cx = this.width * 0.5;
      const cy = this.height * 0.45;
      this.rings.push({
        x: cx,
        y: cy,
        radius: 30,
        maxRadius: Math.max(this.width, this.height) * 0.55,
        life: 1,
        maxLife: 1,
        color: "#f5c76b"
      });
      for (let i = 0; i < 42; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 90 + Math.random() * 260;
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 260,
          y: cy + (Math.random() - 0.5) * 120,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 70,
          life: 0.7 + Math.random() * 0.6,
          maxLife: 1.3,
          size: 2.5 + Math.random() * 3.5,
          color: i % 2 === 0 ? "#f5c76b" : "#fff5d1",
          gravity: 120
        });
      }
    }
    update(dt) {
      const clampedDt = Math.min(dt, 0.05);
      this.time += clampedDt;
      this.workshopGlow += (this.targetGlow - this.workshopGlow) * Math.min(1, clampedDt * 3.2);
      this.redFlash = Math.max(0, this.redFlash - clampedDt * 1.9);
      for (const d of this.dust) {
        d.x += d.vx * clampedDt;
        d.y += d.vy * clampedDt;
        if (d.y < -10) {
          d.y = this.height + 10;
          d.x = Math.random() * this.width;
        }
        if (d.x < -10) d.x = this.width + 10;
        if (d.x > this.width + 10) d.x = -10;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= clampedDt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * clampedDt;
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= clampedDt;
        if (r.life <= 0) {
          this.rings.splice(i, 1);
          continue;
        }
        const progress = 1 - r.life / r.maxLife;
        r.radius = 10 + (r.maxRadius - 10) * (1 - Math.pow(1 - progress, 3));
      }
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.fillStyle = "#141820";
      ctx.fillRect(0, 0, w, h);
      if (this.bgLoaded && this.bgImg.naturalWidth > 0) {
        const imgRatio = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
        const viewRatio = w / h;
        let drawW = w;
        let drawH = h;
        let ox = 0;
        let oy = 0;
        if (viewRatio > imgRatio) {
          drawH = w / imgRatio;
          oy = (h - drawH) * 0.5;
        } else {
          drawW = h * imgRatio;
          ox = (w - drawW) * 0.5;
        }
        ctx.save();
        ctx.globalAlpha = 0.84;
        ctx.drawImage(this.bgImg, ox, oy, drawW, drawH);
        ctx.restore();
      }
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.12, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      vig.addColorStop(0, "rgba(20, 24, 32, 0.25)");
      vig.addColorStop(1, "rgba(10, 13, 19, 0.62)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      if (this.workshopGlow > 0.01) {
        const glow = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.45, Math.max(w, h) * 0.65);
        glow.addColorStop(0, `rgba(245, 199, 107, ${0.32 * this.workshopGlow})`);
        glow.addColorStop(0.5, `rgba(229, 169, 60, ${0.14 * this.workshopGlow})`);
        glow.addColorStop(1, "rgba(229, 169, 60, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
      }
      if (this.redFlash > 0.01) {
        ctx.fillStyle = `rgba(255, 77, 77, ${this.redFlash * 0.16})`;
        ctx.fillRect(0, 0, w, h);
      }
      this.drawCircuitTraces(ctx);
      for (const d of this.dust) {
        const twinkle = 0.65 + 0.35 * Math.sin(this.time * 2.2 + d.phase);
        ctx.fillStyle = `rgba(245, 199, 107, ${d.alpha * twinkle * (1 + this.workshopGlow * 0.8)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      const fx = this.fxCtx ?? ctx;
      if (this.fxCtx) {
        this.fxCtx.clearRect(0, 0, w, h);
      }
      for (const r of this.rings) {
        const alpha = Math.max(0, r.life / r.maxLife);
        fx.save();
        fx.strokeStyle = r.color;
        fx.globalAlpha = alpha * 0.85;
        fx.lineWidth = 2.6;
        fx.beginPath();
        fx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        fx.stroke();
        fx.restore();
      }
      for (const p of this.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        fx.save();
        fx.globalAlpha = alpha;
        fx.fillStyle = p.color;
        fx.shadowColor = p.color;
        fx.shadowBlur = 8;
        fx.beginPath();
        fx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        fx.fill();
        fx.restore();
      }
    }
    drawCircuitTraces(ctx) {
      const activeSocket = this.socketAnchors.find((s) => s.active);
      if (this.activeToolAnchor && activeSocket) {
        const x1 = this.activeToolAnchor.x;
        const y1 = this.activeToolAnchor.y;
        const x2 = activeSocket.x;
        const y2 = activeSocket.y;
        const midY = y1 - Math.max(24, (y1 - y2) * 0.35);
        ctx.save();
        ctx.strokeStyle = "rgba(229, 169, 60, 0.38)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1, midY);
        ctx.lineTo(x2, midY);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        const seg1 = Math.abs(y1 - midY);
        const seg2 = Math.abs(x2 - x1);
        const seg3 = Math.abs(midY - y2);
        const total = Math.max(1, seg1 + seg2 + seg3);
        const travel = this.time * 220 % total;
        let px = x1;
        let py = y1;
        if (travel < seg1) {
          py = y1 - travel;
        } else if (travel < seg1 + seg2) {
          py = midY;
          const t = travel - seg1;
          px = x1 + Math.sign(x2 - x1) * t;
        } else {
          px = x2;
          const t = travel - seg1 - seg2;
          py = midY - t;
        }
        ctx.fillStyle = "#fff0b3";
        ctx.shadowColor = "#f5c76b";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  };

  // src/data/manuscripts.ts
  var MANUSCRIPTS = [
    {
      id: "ms-1",
      folio: "FOLIO I",
      title: "The Horologist's Ledger",
      inkEnabled: false,
      inkIntervalSec: 0,
      baseReward: 140,
      segments: [
        { type: "text", text: "The brass pendulum stopped at midnight", clauseKind: "independent" },
        { type: "socket", socketId: "s1" },
        { type: "text", text: " only one gear had slipped from its track. ", clauseKind: "independent" },
        { type: "text", text: "The apprentice packed three essentials", clauseKind: "independent" },
        { type: "socket", socketId: "s2" },
        { type: "text", text: " oil, tweezers, and a magnifying loupe.", clauseKind: "list" }
      ],
      sockets: {
        s1: {
          id: "s1",
          expected: "semicolon",
          magnifierHint: 'Two complete, closely linked clauses with no "and/but" \u2192 Semicolon (;)',
          shortDiagrams: {
            colon: {
              headline: "Colon needs a list or explanation\u2014these are two equal full clauses!",
              badSchematic: "[Full Clause] \u2715 [ : ] \u2715 [Related Full Clause]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ ; ] \u2500\u2500 [Full Clause]"
            },
            emdash: {
              headline: "No abrupt interruption here\u2014join two balanced full clauses cleanly!",
              badSchematic: "[Full Clause] \u2715 [ \u2014 ] \u2715 [Balanced Clause]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ ; ] \u2500\u2500 [Full Clause]"
            }
          }
        },
        s2: {
          id: "s2",
          expected: "colon",
          magnifierHint: 'Full clause introducing an exact list ("oil, tweezers, and a loupe") \u2192 Colon (:)',
          shortDiagrams: {
            semicolon: {
              headline: "Semicolon short! A semicolon cannot precede a bare list fragment.",
              badSchematic: "[Full Clause] \u2715 [ ; ] \u2715 [List Fragment]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ : ] \u2500\u2500 [List]"
            },
            emdash: {
              headline: "Use the Colon Spotlight to introduce a formal list after a full clause!",
              badSchematic: "[Three Essentials] \u2715 [ \u2014 ] \u2715 [List]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ : ] \u2500\u2500 [List]"
            }
          }
        }
      }
    },
    {
      id: "ms-2",
      folio: "FOLIO II",
      title: "Botanical Dispatch",
      inkEnabled: true,
      inkIntervalSec: 11,
      baseReward: 165,
      segments: [
        { type: "text", text: "The glasshouse held a rare specimen", clauseKind: "independent" },
        { type: "socket", socketId: "s1" },
        { type: "text", text: " a midnight orchid not seen in sixty years! ", clauseKind: "aside" },
        { type: "text", text: "Frost crept across the upper panes", clauseKind: "independent" },
        { type: "socket", socketId: "s2" },
        { type: "text", text: " however, the copper steam pipes kept the roots warm.", clauseKind: "independent" }
      ],
      sockets: {
        s1: {
          id: "s1",
          expected: "emdash",
          magnifierHint: 'Dramatic punchy reveal / emphatic break ("a midnight orchid...!") \u2192 Em-Dash (\u2014)',
          shortDiagrams: {
            semicolon: {
              headline: 'Semicolon short! "a midnight orchid..." is a fragment, not a full clause.',
              badSchematic: "[Full Clause] \u2715 [ ; ] \u2715 [Fragment]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Dramatic Aside]"
            },
            colon: {
              headline: "This exclamation swings into a dramatic aside\u2014use the Em-Dash!",
              badSchematic: "[Clause] \u2715 [ : ] \u2715 [Sudden Exclamation!]",
              goodSchematic: "[Clause] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Dramatic Reveal!]"
            }
          }
        },
        s2: {
          id: "s2",
          expected: "semicolon",
          magnifierHint: 'Two full clauses joined with "however," \u2192 Semicolon (;) before "however"',
          shortDiagrams: {
            colon: {
              headline: 'Colon short! Never place a colon before a conjunctive adverb like "however".',
              badSchematic: "[Clause] \u2715 [ : ] \u2715 [however, Clause]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ ; ] \u2500\u2500 [however, Full Clause]"
            },
            emdash: {
              headline: 'Pair conjunctive adverbs ("however,") between full clauses with a Semicolon!',
              badSchematic: "[Clause] \u2715 [ \u2014 ] \u2715 [however, Clause]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ ; ] \u2500\u2500 [however, Full Clause]"
            }
          }
        }
      }
    },
    {
      id: "ms-3",
      folio: "FOLIO III",
      title: "Observatory Monograph",
      inkEnabled: true,
      inkIntervalSec: 10,
      baseReward: 190,
      segments: [
        { type: "text", text: "The brass telescope revealed one certainty", clauseKind: "independent" },
        { type: "socket", socketId: "s1" },
        { type: "text", text: " the comet would skim the outer rings by dawn. ", clauseKind: "explanation" },
        { type: "text", text: "Every astronomer", clauseKind: "fragment" },
        { type: "socket", socketId: "s2" },
        { type: "text", text: " even the skeptical chief curator", clauseKind: "aside" },
        { type: "socket", socketId: "s3" },
        { type: "text", text: " leaned forward to verify the brass dial.", clauseKind: "fragment" }
      ],
      sockets: {
        s1: {
          id: "s1",
          expected: "colon",
          magnifierHint: 'Full clause ("revealed one certainty") introducing an explanation \u2192 Colon (:)',
          shortDiagrams: {
            semicolon: {
              headline: 'Here the second clause directly defines "one certainty"\u2014spotlight it with a Colon!',
              badSchematic: "[One Certainty] \u2715 [ ; ] \u2715 [Definition]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ : ] \u2500\u2500 [Explanation]"
            },
            emdash: {
              headline: "Formal monograph introducing a stated certainty calls for a Colon Spotlight!",
              badSchematic: "[One Certainty] \u2715 [ \u2014 ] \u2715 [Explanation]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ : ] \u2500\u2500 [Explanation]"
            }
          }
        },
        s2: {
          id: "s2",
          expected: "emdash",
          magnifierHint: "Mid-sentence parenthetical aside after a subject fragment \u2192 Em-Dash (\u2014)",
          shortDiagrams: {
            colon: {
              headline: 'Colon short! "Every astronomer" is only a subject fragment\u2014never put a colon there!',
              badSchematic: "[Subject Fragment] \u2715 [ : ]",
              goodSchematic: "[Subject] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Aside] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Verb]"
            },
            semicolon: {
              headline: 'Semicolon short! "Every astronomer" is not a complete clause.',
              badSchematic: "[Fragment] \u2715 [ ; ] \u2715 [Aside]",
              goodSchematic: "[Subject] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Aside] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Verb]"
            }
          }
        },
        s3: {
          id: "s3",
          expected: "emdash",
          magnifierHint: "Closing the paired mid-sentence aside before the verb \u2192 Em-Dash (\u2014)",
          shortDiagrams: {
            colon: {
              headline: 'Colon short! You cannot place a colon right before the main verb "leaned"!',
              badSchematic: "[Aside] \u2715 [ : ] \u2715 [Main Verb]",
              goodSchematic: "[Subject] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Aside] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Verb]"
            },
            semicolon: {
              headline: 'Semicolon short! "leaned forward..." lacks a subject\u2014close the Em-Dash pair!',
              badSchematic: "[Aside] \u2715 [ ; ] \u2715 [Verb Fragment]",
              goodSchematic: "[Subject] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Aside] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Verb]"
            }
          }
        }
      }
    },
    {
      id: "ms-4",
      folio: "FOLIO IV",
      title: "Steam-Press Editorial",
      inkEnabled: true,
      inkIntervalSec: 9.5,
      baseReward: 215,
      segments: [
        { type: "text", text: "The iron rollers hissed under pressure", clauseKind: "independent" },
        { type: "socket", socketId: "s1" },
        { type: "text", text: " fresh ink perfumed the entire pressroom. ", clauseKind: "independent" },
        { type: "text", text: "Our morning edition promised three breakthroughs", clauseKind: "independent" },
        { type: "socket", socketId: "s2" },
        { type: "text", text: " cleaner copper plates, sharper serifs, and zero smudges", clauseKind: "list" },
        { type: "socket", socketId: "s3" },
        { type: "text", text: " if the boiler held steady.", clauseKind: "aside" }
      ],
      sockets: {
        s1: {
          id: "s1",
          expected: "semicolon",
          magnifierHint: "Two independent clauses painting one scene \u2192 Semicolon (;)",
          shortDiagrams: {
            colon: {
              headline: "Colon short! The second clause is a parallel scene, not a list or definition.",
              badSchematic: "[Scene A] \u2715 [ : ] \u2715 [Scene B]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ ; ] \u2500\u2500 [Full Clause]"
            },
            emdash: {
              headline: "No sudden twist here\u2014couple these two full clauses smoothly with a Semicolon!",
              badSchematic: "[Full Clause] \u2715 [ \u2014 ] \u2715 [Full Clause]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ ; ] \u2500\u2500 [Full Clause]"
            }
          }
        },
        s2: {
          id: "s2",
          expected: "colon",
          magnifierHint: "Full clause introducing a numbered trio of breakthroughs \u2192 Colon (:)",
          shortDiagrams: {
            semicolon: {
              headline: "Semicolon short! A semicolon cannot introduce a noun list.",
              badSchematic: "[Full Clause] \u2715 [ ; ] \u2715 [List]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ : ] \u2500\u2500 [List]"
            },
            emdash: {
              headline: 'Use a Colon Spotlight right after "three breakthroughs" to launch the list!',
              badSchematic: "[Three Breakthroughs] \u2715 [ \u2014 ] \u2715 [List]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ : ] \u2500\u2500 [List]"
            }
          }
        },
        s3: {
          id: "s3",
          expected: "emdash",
          magnifierHint: 'Trailing punchy conditional aside ("if the boiler held steady") \u2192 Em-Dash (\u2014)',
          shortDiagrams: {
            semicolon: {
              headline: 'Semicolon short! "if the boiler held steady" is a dependent clause\u2014never use a semicolon!',
              badSchematic: '[Clause] \u2715 [ ; ] \u2715 [Dependent "if..." Clause]',
              goodSchematic: '[Clause] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Punchy "if..." Aside]'
            },
            colon: {
              headline: "Colon short! A second colon in one sentence creates a double-spotlight short.",
              badSchematic: "[List] \u2715 [ : ] \u2715 [Dependent Clause]",
              goodSchematic: "[List] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Dramatic Caveat]"
            }
          }
        }
      }
    },
    {
      id: "ms-5",
      folio: "FOLIO V",
      title: "Cartographer's Addendum",
      inkEnabled: true,
      inkIntervalSec: 9,
      baseReward: 240,
      segments: [
        { type: "text", text: "The northern strait looked calm on parchment", clauseKind: "independent" },
        { type: "socket", socketId: "s1" },
        { type: "text", text: " in reality, hidden reefs tore past every keel. ", clauseKind: "independent" },
        { type: "text", text: "Captain Vale ignored the harbor master", clauseKind: "independent" },
        { type: "socket", socketId: "s2" },
        { type: "text", text: " a mistake that cost three brass compasses", clauseKind: "aside" },
        { type: "socket", socketId: "s3" },
        { type: "text", text: " yet still charted the cove.", clauseKind: "fragment" }
      ],
      sockets: {
        s1: {
          id: "s1",
          expected: "semicolon",
          magnifierHint: 'Two contrasting full clauses ("looked calm" vs "hidden reefs tore") \u2192 Semicolon (;)',
          shortDiagrams: {
            colon: {
              headline: "Colon short! The second full clause contrasts the first\u2014join them with a Semicolon!",
              badSchematic: "[Full Clause] \u2715 [ : ] \u2715 [Contrasting Clause]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ ; ] \u2500\u2500 [in reality, Full Clause]"
            },
            emdash: {
              headline: 'Formal contrast using "in reality," pairs cleanly with a Semicolon Coupler!',
              badSchematic: "[Full Clause] \u2715 [ \u2014 ] \u2715 [in reality, Clause]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ ; ] \u2500\u2500 [Full Clause]"
            }
          }
        },
        s2: {
          id: "s2",
          expected: "emdash",
          magnifierHint: "Interrupting editorial aside mid-sentence \u2192 Em-Dash (\u2014)",
          shortDiagrams: {
            semicolon: {
              headline: 'Semicolon short! "a mistake that cost..." is a noun phrase, not an independent clause.',
              badSchematic: "[Clause] \u2715 [ ; ] \u2715 [Noun Fragment]",
              goodSchematic: "[Clause] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Aside] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Continuation]"
            },
            colon: {
              headline: 'This editorial remark interrupts the sentence before "yet still charted"\u2014use Em-Dashes!',
              badSchematic: "[Clause] \u2715 [ : ] \u2715 [Mid-Sentence Aside]",
              goodSchematic: "[Clause] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Aside] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Continuation]"
            }
          }
        },
        s3: {
          id: "s3",
          expected: "emdash",
          magnifierHint: 'Closing the paired em-dash aside before "yet still charted" \u2192 Em-Dash (\u2014)',
          shortDiagrams: {
            semicolon: {
              headline: 'Semicolon short! "yet still charted the cove" has no subject\u2014close the Em-Dash pair!',
              badSchematic: "[Aside] \u2715 [ ; ] \u2715 [Verb Phrase]",
              goodSchematic: "[Clause] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Aside] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Verb Phrase]"
            },
            colon: {
              headline: 'Colon short! Never place a colon before "yet" or an incomplete verb phrase.',
              badSchematic: "[Aside] \u2715 [ : ] \u2715 [yet Verb Phrase]",
              goodSchematic: "[Clause] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Aside] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Verb Phrase]"
            }
          }
        }
      }
    },
    {
      id: "ms-6",
      folio: "FOLIO VI",
      title: "The Archivist's Proof",
      inkEnabled: true,
      inkIntervalSec: 8.5,
      baseReward: 270,
      segments: [
        { type: "text", text: "The vault demanded strict protocol", clauseKind: "independent" },
        { type: "socket", socketId: "s1" },
        { type: "text", text: " cotton gloves, low lamps, and silent footsteps. ", clauseKind: "list" },
        { type: "text", text: "One folio lay unsealed on the slate desk", clauseKind: "independent" },
        { type: "socket", socketId: "s2" },
        { type: "text", text: " someone had already broken the wax. ", clauseKind: "independent" },
        { type: "text", text: "The culprit left only a clue", clauseKind: "independent" },
        { type: "socket", socketId: "s3" },
        { type: "text", text: " a single brass semicolon gleaming in the dust.", clauseKind: "aside" }
      ],
      sockets: {
        s1: {
          id: "s1",
          expected: "colon",
          magnifierHint: "Full clause introducing a 3-item protocol list \u2192 Colon (:)",
          shortDiagrams: {
            semicolon: {
              headline: 'Semicolon short! "cotton gloves, low lamps..." is a list, not a full clause.',
              badSchematic: "[Full Clause] \u2715 [ ; ] \u2715 [List]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ : ] \u2500\u2500 [List]"
            },
            emdash: {
              headline: "Formal protocol followed by an exact three-item list calls for a Colon!",
              badSchematic: "[Strict Protocol] \u2715 [ \u2014 ] \u2715 [List]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ : ] \u2500\u2500 [List]"
            }
          }
        },
        s2: {
          id: "s2",
          expected: "semicolon",
          magnifierHint: "Two tense, closely connected full clauses \u2192 Semicolon (;)",
          shortDiagrams: {
            colon: {
              headline: "These are two independent observations\u2014couple them with a Semicolon!",
              badSchematic: "[Observation A] \u2715 [ : ] \u2715 [Observation B]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ ; ] \u2500\u2500 [Full Clause]"
            },
            emdash: {
              headline: "Link two balanced independent clauses cleanly using the Semicolon Coupler!",
              badSchematic: "[Full Clause] \u2715 [ \u2014 ] \u2715 [Full Clause]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ ; ] \u2500\u2500 [Full Clause]"
            }
          }
        },
        s3: {
          id: "s3",
          expected: "emdash",
          magnifierHint: "Dramatic mystery reveal of a single striking object \u2192 Em-Dash (\u2014)",
          shortDiagrams: {
            semicolon: {
              headline: 'Semicolon short! "a single brass semicolon..." has no verb\u2014it is a fragment!',
              badSchematic: "[Full Clause] \u2715 [ ; ] \u2715 [Noun Fragment]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Dramatic Reveal]"
            },
            colon: {
              headline: "Give this dramatic mystery reveal a sharp pause with the Em-Dash!",
              badSchematic: "[Only a Clue] \u2715 [ : ] \u2715 [Cliffhanger Twist]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Dramatic Reveal]"
            }
          }
        }
      }
    },
    {
      id: "ms-7",
      folio: "FOLIO VII",
      title: "Grand Foundry Manifesto",
      inkEnabled: true,
      inkIntervalSec: 8,
      baseReward: 320,
      segments: [
        { type: "text", text: "Great prose relies on one rule", clauseKind: "independent" },
        { type: "socket", socketId: "s1" },
        { type: "text", text: " every mark must carry exact voltage. ", clauseKind: "explanation" },
        { type: "text", text: "A careless comma weakens the bridge", clauseKind: "independent" },
        { type: "socket", socketId: "s2" },
        { type: "text", text: " a forged brass coupler holds fast. ", clauseKind: "independent" },
        { type: "text", text: "Master typographers", clauseKind: "fragment" },
        { type: "socket", socketId: "s3" },
        { type: "text", text: " armed with steady hands and sharp eyes", clauseKind: "aside" },
        { type: "socket", socketId: "s4" },
        { type: "text", text: " turn raw clauses into living light.", clauseKind: "fragment" }
      ],
      sockets: {
        s1: {
          id: "s1",
          expected: "colon",
          magnifierHint: 'Full clause ("relies on one rule") directly introducing that rule \u2192 Colon (:)',
          shortDiagrams: {
            semicolon: {
              headline: 'The second clause explicitly defines "one rule"\u2014spotlight it with a Colon!',
              badSchematic: "[One Rule] \u2715 [ ; ] \u2715 [The Rule]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ : ] \u2500\u2500 [Explanation]"
            },
            emdash: {
              headline: "Stating a formal rule after a full clause calls for the Colon Spotlight!",
              badSchematic: "[One Rule] \u2715 [ \u2014 ] \u2715 [Formal Rule]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ : ] \u2500\u2500 [Explanation]"
            }
          }
        },
        s2: {
          id: "s2",
          expected: "semicolon",
          magnifierHint: "Two parallel, balanced independent clauses in contrast \u2192 Semicolon (;)",
          shortDiagrams: {
            colon: {
              headline: "Colon short! These two parallel full clauses contrast each other\u2014use a Semicolon!",
              badSchematic: "[Weakens] \u2715 [ : ] \u2715 [Holds Fast]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ ; ] \u2500\u2500 [Contrasting Full Clause]"
            },
            emdash: {
              headline: "Parallel balanced clauses belong together with a Semicolon Coupler!",
              badSchematic: "[Clause A] \u2715 [ \u2014 ] \u2715 [Balanced Clause B]",
              goodSchematic: "[Full Clause] \u2500\u2500 [ ; ] \u2500\u2500 [Full Clause]"
            }
          }
        },
        s3: {
          id: "s3",
          expected: "emdash",
          magnifierHint: 'Opening a mid-sentence aside right after the subject "Master typographers" \u2192 Em-Dash (\u2014)',
          shortDiagrams: {
            colon: {
              headline: 'Colon short! "Master typographers" is only a subject fragment\u2014never use a colon!',
              badSchematic: "[Subject Fragment] \u2715 [ : ]",
              goodSchematic: "[Subject] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Aside] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Verb]"
            },
            semicolon: {
              headline: 'Semicolon short! "Master typographers" is not a complete clause.',
              badSchematic: "[Fragment] \u2715 [ ; ] \u2715 [Aside]",
              goodSchematic: "[Subject] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Aside] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Verb]"
            }
          }
        },
        s4: {
          id: "s4",
          expected: "emdash",
          magnifierHint: 'Closing the paired aside before the main verb "turn raw clauses..." \u2192 Em-Dash (\u2014)',
          shortDiagrams: {
            colon: {
              headline: 'Colon short! Never place a colon directly before the main verb "turn"!',
              badSchematic: '[Aside] \u2715 [ : ] \u2715 [Verb "turn..."]',
              goodSchematic: "[Subject] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Aside] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Verb]"
            },
            semicolon: {
              headline: 'Semicolon short! "turn raw clauses into living light" has no subject\u2014close the Em-Dash!',
              badSchematic: "[Aside] \u2715 [ ; ] \u2715 [Verb Phrase]",
              goodSchematic: "[Subject] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Aside] \u2500\u2500 [ \u2014 ] \u2500\u2500 [Verb]"
            }
          }
        }
      }
    }
  ];

  // src/data/upgrades.ts
  var BRASS_UPGRADES = [
    {
      id: "insulated",
      name: "Insulated Coupler",
      maxLevel: 3,
      costs: [120, 220, 340],
      descriptions: [
        "Absorbs 1 circuit short per manuscript without breaking your streak.",
        "Absorbs 2 circuit shorts per manuscript with instant recovery.",
        "Absorbs 3 circuit shorts per manuscript\u2014full surge immunity."
      ]
    },
    {
      id: "repellent",
      name: "Ink Repellent",
      maxLevel: 3,
      costs: [100, 190, 300],
      descriptions: [
        "Shrinks spilled ink blotches by 25% and slows ink drips.",
        "Shrinks ink blotches by 45%\u2014one quick tap wipes any spill.",
        "Coats the drafting slate: 65% smaller blotches and rare spills."
      ]
    },
    {
      id: "magnifier",
      name: "Precision Magnifier",
      maxLevel: 3,
      costs: [110, 210, 320],
      descriptions: [
        "Underlines full clauses in gold and fragments/asides in cyan.",
        "Adds inline [FULL CLAUSE] and [ASIDE/LIST] circuit badges.",
        "Reveals a live clause-circuit schematic hint for the active socket."
      ]
    }
  ];

  // src/storage.ts
  var SAVE_KEY = "clause_circuit_forge_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestStreak: 0,
    manuscriptsMastered: 0
  };
  async function loadRecords() {
    try {
      const raw = await loadState(SAVE_KEY, null);
      if (!raw || typeof raw !== "object") {
        return { ...DEFAULT_SAVE };
      }
      return {
        schemaVersion: 1,
        highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
        bestStreak: Number.isFinite(raw.bestStreak) ? Math.max(0, Number(raw.bestStreak)) : 0,
        manuscriptsMastered: Number.isFinite(raw.manuscriptsMastered) ? Math.max(0, Number(raw.manuscriptsMastered)) : 0
      };
    } catch {
      return { ...DEFAULT_SAVE };
    }
  }
  async function saveRecords(data) {
    try {
      await saveState(SAVE_KEY, {
        schemaVersion: 1,
        highScore: Math.max(0, Math.round(data.highScore)),
        bestStreak: Math.max(0, Math.round(data.bestStreak)),
        manuscriptsMastered: Math.max(0, Math.round(data.manuscriptsMastered))
      });
    } catch {
    }
  }
  function bindAutoSave(getSnapshot) {
    return registerAutoSave(
      () => ({
        [SAVE_KEY]: getSnapshot()
      }),
      { intervalMs: 12e3 }
    );
  }

  // src/game.ts
  var GLYPH_MAP = {
    semicolon: ";",
    colon: ":",
    emdash: "\u2014"
  };
  var TOOL_ORDER = ["semicolon", "colon", "emdash"];
  var ClauseCircuitGame = class {
    renderer;
    audio;
    // Core state
    screen = "title";
    score = 0;
    streak = 0;
    bestStreak = 0;
    manuscriptIndex = 0;
    selectedTool = "semicolon";
    activeSocketId = null;
    filledSockets = {};
    upgrades = { insulated: 0, repellent: 0, magnifier: 0 };
    insulatorCharges = 0;
    attempts = 0;
    correctCount = 0;
    roundPointsEarned = 0;
    // Timers
    paused = false;
    shortLockSec = 0;
    shortBannerSec = 0;
    clearDelaySec = 0;
    inkSpawnTimer = 0;
    nextInkId = 1;
    inkBlots = [];
    // Gamepad edge detection
    prevGamepadButtons = [];
    // Persistent records
    records = {
      schemaVersion: 1,
      highScore: 0,
      bestStreak: 0,
      manuscriptsMastered: 0
    };
    unsubAutoSave = null;
    // DOM references
    hudBar = document.getElementById("hud-bar");
    hudManuscriptVal = document.getElementById("hud-manuscript-val");
    hudPointsVal = document.getElementById("hud-points-val");
    hudStreakVal = document.getElementById("hud-streak-val");
    hudShieldPill = document.getElementById("hud-shield-pill");
    hudShieldVal = document.getElementById("hud-shield-val");
    screenTitle = document.getElementById("screen-title");
    screenPlay = document.getElementById("screen-play");
    screenShop = document.getElementById("screen-shop");
    screenVictory = document.getElementById("screen-victory");
    titleRecords = document.getElementById("title-records");
    recBestScore = document.getElementById("rec-best-score");
    recBestStreak = document.getElementById("rec-best-streak");
    manuscriptCard = document.getElementById("manuscript-card");
    msFolio = document.getElementById("ms-folio");
    msTitle = document.getElementById("ms-title");
    msSocketsLabel = document.getElementById("ms-sockets-label");
    msProgressFill = document.getElementById("ms-progress-fill");
    manuscriptProse = document.getElementById("manuscript-prose");
    inkLayer = document.getElementById("ink-layer");
    magnifierHint = document.getElementById("magnifier-hint");
    shortDiagram = document.getElementById("short-diagram");
    shortBadge = document.getElementById("short-badge");
    shortHeadline = document.getElementById("short-headline");
    shortBad = document.getElementById("short-bad");
    shortGood = document.getElementById("short-good");
    shopClearedTitle = document.getElementById("shop-cleared-title");
    shopSummary = document.getElementById("shop-summary");
    shopCards = document.getElementById("shop-cards");
    vScore = document.getElementById("v-score");
    vAccuracy = document.getElementById("v-accuracy");
    vStreak = document.getElementById("v-streak");
    modalGuide = document.getElementById("modal-guide");
    muteIcon = document.getElementById("mute-icon");
    controlHint = document.getElementById("control-hint");
    toolButtons;
    lastFrameMs = 0;
    rafId = 0;
    constructor(renderer, audio) {
      this.renderer = renderer;
      this.audio = audio;
      this.toolButtons = {
        semicolon: document.getElementById("tool-semicolon"),
        colon: document.getElementById("tool-colon"),
        emdash: document.getElementById("tool-emdash")
      };
      this.bindEvents();
      this.updateDeviceHint();
      this.registerWindowHandle();
    }
    async init() {
      this.records = await loadRecords();
      this.updateTitleRecords();
      this.muteIcon.textContent = this.audio.isMuted() ? "\u2715" : "\u266A";
      this.unsubAutoSave = bindAutoSave(() => ({
        schemaVersion: 1,
        highScore: Math.max(this.records.highScore, this.score),
        bestStreak: Math.max(this.records.bestStreak, this.bestStreak),
        manuscriptsMastered: this.records.manuscriptsMastered
      }));
      this.setScreen("title");
      this.lastFrameMs = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
    updateDeviceHint() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      if (isCoarse) {
        this.controlHint.textContent = "Tap a brass connector below to wire the glowing socket. Tap spilled ink to wipe it clear.";
      }
    }
    bindEvents() {
      window.addEventListener("resize", () => {
        this.renderer.resize();
        this.syncCanvasAnchors();
      });
      const startBtn = document.getElementById("btn-start");
      startBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSelect();
        this.startNewRun();
      });
      document.getElementById("btn-next-manuscript").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSelect();
        this.advanceToNextManuscript();
      });
      document.getElementById("btn-replay").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSelect();
        this.startNewRun();
      });
      document.getElementById("btn-mute").addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.muteIcon.textContent = muted ? "\u2715" : "\u266A";
      });
      document.getElementById("btn-guide").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSelect();
        this.modalGuide.classList.remove("hidden");
      });
      document.getElementById("btn-close-guide").addEventListener("click", () => {
        this.audio.playSelect();
        this.modalGuide.classList.add("hidden");
      });
      this.modalGuide.addEventListener("click", (e) => {
        if (e.target === this.modalGuide) {
          this.modalGuide.classList.add("hidden");
        }
      });
      for (const tool of TOOL_ORDER) {
        const btn = this.toolButtons[tool];
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          if (this.screen !== "playing" || this.shortLockSec > 0 || this.clearDelaySec > 0) return;
          this.selectTool(tool);
          if (this.activeSocketId) {
            this.attemptSlot(this.activeSocketId, tool);
          }
        });
        btn.addEventListener("dragstart", (e) => {
          this.audio.unlockAndStartBgm();
          this.selectTool(tool);
          e.dataTransfer?.setData("text/plain", tool);
        });
      }
      window.addEventListener("keydown", (e) => {
        if (!this.modalGuide.classList.contains("hidden")) {
          if (e.key === "Escape") {
            this.modalGuide.classList.add("hidden");
          }
          return;
        }
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.audio.playSelect();
          this.startNewRun();
          return;
        }
        if (this.screen === "shop" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.audio.playSelect();
          this.advanceToNextManuscript();
          return;
        }
        if (this.screen !== "playing" || this.shortLockSec > 0 || this.clearDelaySec > 0) return;
        if (e.key === "1") {
          this.audio.unlockAndStartBgm();
          this.selectTool("semicolon");
          if (this.activeSocketId) this.attemptSlot(this.activeSocketId, "semicolon");
        } else if (e.key === "2") {
          this.audio.unlockAndStartBgm();
          this.selectTool("colon");
          if (this.activeSocketId) this.attemptSlot(this.activeSocketId, "colon");
        } else if (e.key === "3") {
          this.audio.unlockAndStartBgm();
          this.selectTool("emdash");
          if (this.activeSocketId) this.attemptSlot(this.activeSocketId, "emdash");
        } else if (e.key === "Tab" || e.key === "ArrowRight") {
          e.preventDefault();
          this.cycleActiveSocket(1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          this.cycleActiveSocket(-1);
        }
      });
    }
    pollGamepad() {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      const pressed = (idx) => {
        const cur = Boolean(pad.buttons[idx]?.pressed);
        const prev = Boolean(this.prevGamepadButtons[idx]);
        return cur && !prev;
      };
      if (this.screen === "title" && (pressed(0) || pressed(9))) {
        this.audio.unlockAndStartBgm();
        this.startNewRun();
      } else if (this.screen === "shop" && pressed(0)) {
        this.advanceToNextManuscript();
      } else if (this.screen === "playing" && this.shortLockSec <= 0 && this.clearDelaySec <= 0) {
        if (pressed(2) && this.activeSocketId) {
          this.selectTool("semicolon");
          this.attemptSlot(this.activeSocketId, "semicolon");
        } else if (pressed(3) && this.activeSocketId) {
          this.selectTool("colon");
          this.attemptSlot(this.activeSocketId, "colon");
        } else if (pressed(1) && this.activeSocketId) {
          this.selectTool("emdash");
          this.attemptSlot(this.activeSocketId, "emdash");
        } else if (pressed(4)) {
          this.cycleActiveSocket(-1);
        } else if (pressed(5)) {
          this.cycleActiveSocket(1);
        }
      }
      this.prevGamepadButtons = pad.buttons.map((b) => Boolean(b.pressed));
    }
    setScreen(next) {
      this.screen = next;
      this.screenTitle.classList.toggle("hidden", next !== "title");
      this.screenPlay.classList.toggle("hidden", next !== "playing");
      this.screenShop.classList.toggle("hidden", next !== "shop");
      this.screenVictory.classList.toggle("hidden", next !== "victory");
      this.hudBar.classList.toggle("hidden", next === "title" || next === "victory");
      if (next === "title") {
        this.renderer.setWorkshopGlow(0.18);
        this.renderer.setCircuitAnchors(null, []);
      } else if (next === "shop" || next === "victory") {
        this.renderer.setWorkshopGlow(0.85);
        this.renderer.setCircuitAnchors(null, []);
      } else {
        this.renderer.setWorkshopGlow(0.12);
      }
      this.syncWindowState();
    }
    updateTitleRecords() {
      if (this.records.highScore > 0) {
        this.titleRecords.classList.remove("hidden");
        this.recBestScore.textContent = String(this.records.highScore);
        this.recBestStreak.textContent = `${this.records.bestStreak}\xD7`;
      } else {
        this.titleRecords.classList.add("hidden");
      }
    }
    startNewRun() {
      this.score = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.manuscriptIndex = 0;
      this.attempts = 0;
      this.correctCount = 0;
      this.upgrades = { insulated: 0, repellent: 0, magnifier: 0 };
      this.loadManuscript(0);
      this.setScreen("playing");
    }
    getCurrentManuscript() {
      return MANUSCRIPTS[Math.min(this.manuscriptIndex, MANUSCRIPTS.length - 1)];
    }
    loadManuscript(index) {
      this.manuscriptIndex = index;
      const ms = this.getCurrentManuscript();
      this.filledSockets = {};
      this.roundPointsEarned = 0;
      this.shortLockSec = 0;
      this.shortBannerSec = 0;
      this.clearDelaySec = 0;
      this.inkBlots = [];
      this.inkLayer.innerHTML = "";
      this.shortDiagram.classList.add("hidden");
      this.manuscriptCard.classList.remove("illuminated", "short-flash");
      this.insulatorCharges = this.upgrades.insulated;
      const repellentSlow = 1 + this.upgrades.repellent * 0.35;
      this.inkSpawnTimer = ms.inkEnabled ? Math.max(4.5, ms.inkIntervalSec * 0.65 * repellentSlow) : 0;
      const firstSocket = ms.segments.find((s) => s.type === "socket");
      this.activeSocketId = firstSocket && firstSocket.type === "socket" ? firstSocket.socketId : null;
      this.selectTool(this.selectedTool, true);
      this.renderManuscriptDOM();
      this.updateHud();
      this.syncCanvasAnchors();
    }
    selectTool(tool, silent = false) {
      this.selectedTool = tool;
      for (const t of TOOL_ORDER) {
        this.toolButtons[t].classList.toggle("selected", t === tool);
      }
      if (!silent) {
        this.audio.playSelect();
      }
      this.syncCanvasAnchors();
      this.syncWindowState();
    }
    cycleActiveSocket(dir) {
      const ms = this.getCurrentManuscript();
      const openIds = ms.segments.filter((s) => s.type === "socket").map((s) => s.socketId).filter((id) => !this.filledSockets[id]);
      if (openIds.length === 0) return;
      const curIdx = this.activeSocketId ? openIds.indexOf(this.activeSocketId) : 0;
      const nextIdx = (curIdx + dir + openIds.length) % openIds.length;
      this.activeSocketId = openIds[nextIdx];
      this.audio.playSelect();
      this.renderManuscriptDOM();
      this.syncCanvasAnchors();
    }
    renderManuscriptDOM() {
      const ms = this.getCurrentManuscript();
      this.msFolio.textContent = ms.folio;
      this.msTitle.textContent = ms.title;
      const total = Object.keys(ms.sockets).length;
      const filled = Object.keys(this.filledSockets).length;
      this.msSocketsLabel.textContent = `${filled} / ${total} WIRED`;
      this.msProgressFill.style.width = `${total > 0 ? Math.round(filled / total * 100) : 0}%`;
      this.manuscriptProse.innerHTML = "";
      const magLvl = this.upgrades.magnifier;
      for (const seg of ms.segments) {
        if (seg.type === "text") {
          const isFull = seg.clauseKind === "independent";
          const magClass = magLvl >= 1 && seg.clauseKind ? isFull ? " mag-independent" : " mag-fragment" : "";
          const tokens = seg.text.split(/(\s+)/);
          for (const tok of tokens) {
            if (!tok) continue;
            if (/^\s+$/.test(tok)) {
              this.manuscriptProse.appendChild(document.createTextNode(tok));
            } else {
              const wordSpan = document.createElement("span");
              wordSpan.className = `clause-span${magClass}`;
              wordSpan.textContent = tok;
              this.manuscriptProse.appendChild(wordSpan);
            }
          }
          if (magLvl >= 2 && seg.clauseKind) {
            const tag = document.createElement("span");
            tag.className = isFull ? "clause-tag" : "clause-tag tag-frag";
            tag.textContent = isFull ? "FULL CLAUSE" : seg.clauseKind.toUpperCase();
            this.manuscriptProse.appendChild(tag);
          }
        } else {
          const sid = seg.socketId;
          const placed = this.filledSockets[sid];
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "punc-socket";
          btn.dataset.socketId = sid;
          if (placed) {
            btn.classList.add("filled");
            btn.textContent = GLYPH_MAP[placed];
            btn.disabled = true;
            btn.setAttribute("aria-label", `Wired ${placed}`);
          } else {
            if (sid === this.activeSocketId) {
              btn.classList.add("active");
            }
            btn.textContent = "[ ? ]";
            btn.setAttribute("aria-label", `Empty punctuation socket ${sid}`);
            btn.addEventListener("click", () => {
              this.audio.unlockAndStartBgm();
              if (this.shortLockSec > 0 || this.clearDelaySec > 0) return;
              if (this.activeSocketId !== sid) {
                this.activeSocketId = sid;
                this.audio.playSelect();
                this.renderManuscriptDOM();
                this.syncCanvasAnchors();
              } else {
                this.attemptSlot(sid, this.selectedTool);
              }
            });
            btn.addEventListener("dragover", (e) => {
              e.preventDefault();
              btn.classList.add("drag-over");
            });
            btn.addEventListener("dragleave", () => {
              btn.classList.remove("drag-over");
            });
            btn.addEventListener("drop", (e) => {
              e.preventDefault();
              btn.classList.remove("drag-over");
              const dragged = e.dataTransfer?.getData("text/plain");
              const tool = dragged && TOOL_ORDER.includes(dragged) ? dragged : this.selectedTool;
              this.activeSocketId = sid;
              this.attemptSlot(sid, tool);
            });
          }
          this.manuscriptProse.appendChild(btn);
        }
      }
      if (magLvl >= 3 && this.activeSocketId && ms.sockets[this.activeSocketId]) {
        this.magnifierHint.textContent = `MAGNIFIER: ${ms.sockets[this.activeSocketId].magnifierHint}`;
        this.magnifierHint.classList.remove("hidden");
      } else {
        this.magnifierHint.classList.add("hidden");
      }
    }
    getSocketCenter(socketId) {
      const el = this.manuscriptProse.querySelector(`[data-socket-id="${socketId}"]`);
      if (el) {
        const rect = el.getBoundingClientRect();
        return { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
      }
      return { x: window.innerWidth * 0.5, y: window.innerHeight * 0.45 };
    }
    attemptSlot(socketId, tool) {
      const ms = this.getCurrentManuscript();
      const spec = ms.sockets[socketId];
      if (!spec || this.filledSockets[socketId]) return;
      this.attempts += 1;
      const center = this.getSocketCenter(socketId);
      if (tool === spec.expected) {
        this.correctCount += 1;
        this.filledSockets[socketId] = tool;
        this.streak += 1;
        if (this.streak > this.bestStreak) this.bestStreak = this.streak;
        const gain = 60 + Math.min(this.streak - 1, 6) * 15;
        this.score += gain;
        this.roundPointsEarned += gain;
        this.audio.playLockIn(this.streak);
        this.renderer.spawnGoldBurst(center.x, center.y);
        navigator.vibrate?.(15);
        this.shortDiagram.classList.add("hidden");
        this.shortBannerSec = 0;
        const nextOpen = ms.segments.find(
          (s) => s.type === "socket" && !this.filledSockets[s.socketId]
        );
        this.activeSocketId = nextOpen && nextOpen.type === "socket" ? nextOpen.socketId : null;
        this.renderManuscriptDOM();
        this.updateHud();
        this.syncCanvasAnchors();
        if (!this.activeSocketId) {
          this.onManuscriptCleared();
        }
      } else {
        const absorbed = this.insulatorCharges > 0;
        if (absorbed) {
          this.insulatorCharges -= 1;
        } else {
          this.streak = 0;
          this.shortLockSec = 1;
          this.setToolButtonsDisabled(true);
        }
        this.audio.playCircuitShort(absorbed);
        this.renderer.spawnShortSparks(center.x, center.y, absorbed);
        navigator.vibrate?.(absorbed ? 12 : 35);
        const sockEl = this.manuscriptProse.querySelector(`[data-socket-id="${socketId}"]`);
        if (sockEl) {
          sockEl.classList.remove("shorted");
          void sockEl.offsetWidth;
          sockEl.classList.add("shorted");
        }
        if (!absorbed) {
          this.manuscriptCard.classList.add("short-flash");
        }
        const rule = spec.shortDiagrams[tool] ?? {
          headline: "Circuit mismatch! Check whether both sides are full clauses.",
          badSchematic: `[Clause] \u2715 [ ${GLYPH_MAP[tool]} ]`,
          goodSchematic: `[Clause] \u2500\u2500 [ ${GLYPH_MAP[spec.expected]} ]`
        };
        this.shortDiagram.classList.remove("hidden");
        this.shortDiagram.classList.toggle("insulated", absorbed);
        this.shortBadge.textContent = absorbed ? "INSULATED" : "CIRCUIT SHORT";
        this.shortHeadline.textContent = rule.headline;
        this.shortBad.textContent = rule.badSchematic;
        this.shortGood.textContent = rule.goodSchematic;
        this.shortBannerSec = 5.5;
        this.updateHud();
      }
      this.syncWindowState();
    }
    setToolButtonsDisabled(disabled) {
      for (const t of TOOL_ORDER) {
        this.toolButtons[t].disabled = disabled;
      }
    }
    onManuscriptCleared() {
      const ms = this.getCurrentManuscript();
      this.score += ms.baseReward;
      this.roundPointsEarned += ms.baseReward;
      this.inkBlots = [];
      this.inkLayer.innerHTML = "";
      this.manuscriptCard.classList.add("illuminated");
      this.renderer.setWorkshopGlow(0.95);
      this.renderer.spawnWorkshopCelebration();
      this.audio.playManuscriptClear();
      this.records.highScore = Math.max(this.records.highScore, this.score);
      this.records.bestStreak = Math.max(this.records.bestStreak, this.bestStreak);
      this.records.manuscriptsMastered = Math.max(
        this.records.manuscriptsMastered,
        this.manuscriptIndex + 1
      );
      void saveRecords(this.records);
      this.updateHud();
      this.clearDelaySec = 1.25;
    }
    openShopOrVictory() {
      if (this.manuscriptIndex >= MANUSCRIPTS.length - 1) {
        const acc = this.attempts > 0 ? Math.round(this.correctCount / this.attempts * 100) : 100;
        this.vScore.textContent = String(this.score);
        this.vAccuracy.textContent = `${acc}%`;
        this.vStreak.textContent = `${this.bestStreak}\xD7`;
        this.updateTitleRecords();
        this.setScreen("victory");
        return;
      }
      const ms = this.getCurrentManuscript();
      this.shopClearedTitle.textContent = `${ms.folio} Illuminated \u2014 Brass Toolset`;
      this.shopSummary.textContent = `Earned +${this.roundPointsEarned} Precision Points \u2022 Available: ${this.score} pts`;
      this.renderShopCards();
      this.setScreen("shop");
    }
    renderShopCards() {
      this.shopCards.innerHTML = "";
      for (const upg of BRASS_UPGRADES) {
        const lvl = this.upgrades[upg.id];
        const maxed = lvl >= upg.maxLevel;
        const cost = maxed ? 0 : upg.costs[lvl];
        const canAfford = !maxed && this.score >= cost;
        const card = document.createElement("div");
        card.className = "upgrade-card";
        const head = document.createElement("div");
        head.className = "upgrade-head";
        const title = document.createElement("h3");
        title.className = "upgrade-name";
        title.textContent = upg.name;
        const badge = document.createElement("span");
        badge.className = "upgrade-lvl";
        badge.textContent = maxed ? "MAX" : `LV ${lvl}/${upg.maxLevel}`;
        head.append(title, badge);
        const desc = document.createElement("p");
        desc.className = "upgrade-desc";
        desc.textContent = maxed ? upg.descriptions[upg.maxLevel - 1] : upg.descriptions[lvl];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "upgrade-buy-btn";
        btn.disabled = !canAfford;
        btn.textContent = maxed ? "Forged (Max)" : `Forge \u2014 ${cost} pts`;
        btn.addEventListener("click", () => this.buyUpgrade(upg.id));
        card.append(head, desc, btn);
        this.shopCards.appendChild(card);
      }
    }
    buyUpgrade(id) {
      const def = BRASS_UPGRADES.find((u) => u.id === id);
      if (!def) return;
      const lvl = this.upgrades[id];
      if (lvl >= def.maxLevel) return;
      const cost = def.costs[lvl];
      if (this.score < cost) return;
      this.score -= cost;
      this.upgrades[id] = lvl + 1;
      this.audio.playUpgrade();
      this.shopSummary.textContent = `Brass Toolset upgraded \u2022 Available: ${this.score} pts`;
      this.updateHud();
      this.renderShopCards();
      this.syncWindowState();
    }
    advanceToNextManuscript() {
      this.loadManuscript(this.manuscriptIndex + 1);
      this.setScreen("playing");
    }
    spawnInkBlot() {
      if (this.screen !== "playing" || this.clearDelaySec > 0) return;
      if (this.inkBlots.length >= 2) return;
      const repLvl = this.upgrades.repellent;
      const scale = repLvl === 0 ? 1 : repLvl === 1 ? 0.75 : repLvl === 2 ? 0.55 : 0.42;
      const widthPx = Math.round((130 + Math.random() * 60) * scale);
      const heightPx = Math.round((62 + Math.random() * 28) * scale);
      const blot = {
        id: this.nextInkId++,
        xPct: 12 + Math.random() * 62,
        yPct: 10 + Math.random() * 58,
        widthPx,
        heightPx,
        tapsLeft: repLvl >= 2 ? 1 : 2
      };
      this.inkBlots.push(blot);
      this.audio.playInkSplat();
      this.renderInkBlotEl(blot);
      this.syncWindowState();
    }
    renderInkBlotEl(blot) {
      const el = document.createElement("div");
      el.className = "ink-blot";
      el.dataset.inkId = String(blot.id);
      el.style.left = `${blot.xPct}%`;
      el.style.top = `${blot.yPct}%`;
      el.style.width = `${blot.widthPx}px`;
      el.style.height = `${blot.heightPx}px`;
      el.title = "Click or tap to wipe spilled ink";
      const wipeHandler = (e) => {
        e.stopPropagation();
        this.audio.unlockAndStartBgm();
        this.wipeInkBlot(blot.id, el);
      };
      el.addEventListener("pointerdown", wipeHandler);
      this.inkLayer.appendChild(el);
    }
    wipeInkBlot(id, el) {
      const idx = this.inkBlots.findIndex((b) => b.id === id);
      if (idx === -1) return;
      const blot = this.inkBlots[idx];
      blot.tapsLeft -= 1;
      const rect = el.getBoundingClientRect();
      this.renderer.spawnInkSplash(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5);
      this.audio.playInkWipe();
      if (blot.tapsLeft <= 0) {
        this.inkBlots.splice(idx, 1);
        el.style.opacity = "0";
        el.style.transform = "scale(0.35)";
        setTimeout(() => el.remove(), 180);
      } else {
        el.style.opacity = "0.68";
        el.style.transform = "scale(0.78)";
      }
      this.syncWindowState();
    }
    updateHud() {
      this.hudManuscriptVal.textContent = `${this.manuscriptIndex + 1} / ${MANUSCRIPTS.length}`;
      this.hudPointsVal.textContent = String(this.score);
      this.hudStreakVal.textContent = `${this.streak}\xD7`;
      if (this.upgrades.insulated > 0) {
        this.hudShieldPill.classList.remove("hidden");
        this.hudShieldVal.textContent = String(this.insulatorCharges);
      } else {
        this.hudShieldPill.classList.add("hidden");
      }
    }
    syncCanvasAnchors() {
      if (this.screen !== "playing") {
        this.renderer.setCircuitAnchors(null, []);
        return;
      }
      const toolBtn = this.toolButtons[this.selectedTool];
      const tRect = toolBtn.getBoundingClientRect();
      const toolAnchor = tRect.width > 0 ? { x: tRect.left + tRect.width * 0.5, y: tRect.top } : null;
      const socketEls = this.manuscriptProse.querySelectorAll(".punc-socket");
      const anchors = Array.from(socketEls).map((el) => {
        const r = el.getBoundingClientRect();
        return {
          x: r.left + r.width * 0.5,
          y: r.top + r.height * 0.5,
          filled: el.classList.contains("filled"),
          active: el.classList.contains("active")
        };
      });
      this.renderer.setCircuitAnchors(toolAnchor, anchors);
    }
    step(dt) {
      if (this.paused) return;
      this.pollGamepad();
      this.renderer.update(dt);
      if (this.screen === "playing") {
        if (this.shortLockSec > 0) {
          this.shortLockSec = Math.max(0, this.shortLockSec - dt);
          if (this.shortLockSec === 0) {
            this.setToolButtonsDisabled(false);
            this.manuscriptCard.classList.remove("short-flash");
          }
        }
        if (this.shortBannerSec > 0) {
          this.shortBannerSec = Math.max(0, this.shortBannerSec - dt);
          if (this.shortBannerSec === 0) {
            this.shortDiagram.classList.add("hidden");
          }
        }
        if (this.clearDelaySec > 0) {
          this.clearDelaySec = Math.max(0, this.clearDelaySec - dt);
          if (this.clearDelaySec === 0) {
            this.openShopOrVictory();
          }
        } else {
          const ms = this.getCurrentManuscript();
          if (ms.inkEnabled && this.inkSpawnTimer > 0) {
            this.inkSpawnTimer -= dt;
            if (this.inkSpawnTimer <= 0) {
              this.spawnInkBlot();
              const repellentSlow = 1 + this.upgrades.repellent * 0.4;
              this.inkSpawnTimer = ms.inkIntervalSec * repellentSlow;
            }
          }
        }
      }
      this.syncWindowState();
    }
    loop = (nowMs) => {
      const dt = Math.min(0.05, Math.max(0, (nowMs - this.lastFrameMs) / 1e3));
      this.lastFrameMs = nowMs;
      this.step(dt);
      this.renderer.render();
      this.rafId = requestAnimationFrame(this.loop);
    };
    registerWindowHandle() {
      const handle = {
        state: {
          screen: this.screen,
          score: this.score,
          streak: this.streak,
          bestStreak: this.bestStreak,
          manuscriptIndex: this.manuscriptIndex,
          manuscriptCount: MANUSCRIPTS.length,
          activeSocketId: this.activeSocketId,
          selectedTool: this.selectedTool,
          filledSockets: Object.keys(this.filledSockets).length,
          totalSockets: Object.keys(this.getCurrentManuscript().sockets).length,
          inkCount: this.inkBlots.length,
          shortLockSec: this.shortLockSec,
          insulatorCharges: this.insulatorCharges,
          upgrades: { ...this.upgrades },
          attempts: this.attempts,
          correctCount: this.correctCount
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.step(dt);
          }
          this.renderer.render();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
          this.lastFrameMs = performance.now();
        },
        spawnInkNow: () => {
          this.spawnInkBlot();
        }
      };
      window.game = handle;
    }
    syncWindowState() {
      if (!window.game) return;
      const ms = this.getCurrentManuscript();
      const s = window.game.state;
      s.screen = this.screen;
      s.score = this.score;
      s.streak = this.streak;
      s.bestStreak = this.bestStreak;
      s.manuscriptIndex = this.manuscriptIndex;
      s.manuscriptCount = MANUSCRIPTS.length;
      s.activeSocketId = this.activeSocketId;
      s.selectedTool = this.selectedTool;
      s.filledSockets = Object.keys(this.filledSockets).length;
      s.totalSockets = Object.keys(ms.sockets).length;
      s.inkCount = this.inkBlots.length;
      s.shortLockSec = this.shortLockSec;
      s.insulatorCharges = this.insulatorCharges;
      s.upgrades = { ...this.upgrades };
      s.attempts = this.attempts;
      s.correctCount = this.correctCount;
    }
    dispose() {
      cancelAnimationFrame(this.rafId);
      this.unsubAutoSave?.();
    }
  };

  // src/main.ts
  async function bootstrap() {
    const canvas = document.getElementById("workshop-canvas");
    if (!canvas) {
      throw new Error("Missing #workshop-canvas element");
    }
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const fxCanvas = document.getElementById("fx-canvas");
    const renderer = new WorkshopCanvasRenderer(canvas, fxCanvas);
    const audio = new WorkshopAudio();
    const game = new ClauseCircuitGame(renderer, audio);
    await Promise.all([audio.init(), game.init()]);
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY2FudmFzUmVuZGVyZXIudHMiLCAiLi4vc3JjL2RhdGEvbWFudXNjcmlwdHMudHMiLCAiLi4vc3JjL2RhdGEvdXBncmFkZXMudHMiLCAiLi4vc3JjL3N0b3JhZ2UudHMiLCAiLi4vc3JjL2dhbWUudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbyB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgV29ya3Nob3BBdWRpbyB7XG4gIHByaXZhdGUgYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgIHNmeFZvbHVtZTogMC43MixcbiAgICBtdXRlU3RvcmFnZUtleTogJ2NjZl9tdXRlZCcsXG4gIH0pO1xuICBwcml2YXRlIGJnbUxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByZXMgPSBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vd29ya3Nob3BfYmdtLm1wMycsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuYmdtTG9hZGVkID0gcmVzLmxvYWRlZC5pbmNsdWRlcygnYmdtJyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKHRoaXMuYmdtTG9hZGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgZmFkZU1zOiA5MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgLyoqIENyaXNwIG1hY2hpbmVkIGJyYXNzIGNsaWNrIHdoZW4gc2VsZWN0aW5nIGEgY29ubmVjdG9yIG9yIHNvY2tldCAqL1xuICBwbGF5U2VsZWN0KCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNjgwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgxMTgwLCBub3cgKyAwLjA0NSk7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMiwgbm93ICsgMC4wMDYpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA2NSk7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA3KTtcbiAgfVxuXG4gIC8qKiBXYXJtIGJyYXNzIHJlbGF5IHNuYXAgKyBhc2NlbmRpbmcgZ29sZGVuIGNpcmN1aXQgY2hpbWUgKi9cbiAgcGxheUxvY2tJbihzdHJlYWs6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IHNlbWl0b25lQm9vc3QgPSBNYXRoLm1pbihzdHJlYWssIDgpICogMS4wO1xuICAgIGNvbnN0IGJhc2VGcmVxID0gNDQwICogTWF0aC5wb3coMiwgc2VtaXRvbmVCb29zdCAvIDEyKTtcblxuICAgIC8vIE1lY2hhbmljYWwgYnJhc3MgcmVsYXkgc25hcFxuICAgIGNvbnN0IHNuYXAgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IHNuYXBHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBzbmFwLnR5cGUgPSAnc3F1YXJlJztcbiAgICBzbmFwLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgyMjAsIG5vdyk7XG4gICAgc25hcC5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg5MCwgbm93ICsgMC4wMzUpO1xuICAgIHNuYXBHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNCwgbm93KTtcbiAgICBzbmFwR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDQpO1xuICAgIHNuYXAuY29ubmVjdChzbmFwR2Fpbik7XG4gICAgc25hcEdhaW4uY29ubmVjdChvdXQpO1xuICAgIHNuYXAuc3RhcnQobm93KTtcbiAgICBzbmFwLnN0b3Aobm93ICsgMC4wNDUpO1xuXG4gICAgLy8gR29sZGVuIGhhcm1vbmljIHR3by1ub3RlIGNoaW1lXG4gICAgY29uc3Qgbm90ZXMgPSBbYmFzZUZyZXEsIGJhc2VGcmVxICogMS4yNSwgYmFzZUZyZXEgKiAxLjVdO1xuICAgIG5vdGVzLmZvckVhY2goKGZyZXEsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdCA9IG5vdyArIGlkeCAqIDAuMDQ1O1xuICAgICAgb3NjLnR5cGUgPSBpZHggPT09IDIgPyAnc2luZScgOiAndHJpYW5nbGUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCB0KTtcblxuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE4IC0gaWR4ICogMC4wMywgdCArIDAuMDEyKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4zMik7XG5cbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC4zNCk7XG4gICAgfSk7XG4gIH1cblxuICAvKiogRWxlY3RyaWMgcmVkIGNpcmN1aXQgc2hvcnQgc3BhcmsgY3JhY2tsZSArIGJ1enogKG9yIGN1c2hpb25lZCBtZXRhbGxpYyBkZWZsZWN0IGlmIGluc3VsYXRlZCkgKi9cbiAgcGxheUNpcmN1aXRTaG9ydChpbnN1bGF0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGlmIChpbnN1bGF0ZWQpIHtcbiAgICAgIC8vIEN1c2hpb25lZCBjeWFuIGluc3VsYXRvciBkZWZsZWN0aW9uXG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNTIwLCBub3cpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDI5MCwgbm93ICsgMC4xOCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yMiwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjIyKTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQobm93KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIDAuMjQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIExvdyBlbGVjdHJpYyBzYXcgYnV6elxuICAgIGNvbnN0IGJ1enogPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGJ1enpHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBidXp6LnR5cGUgPSAnc2F3dG9vdGgnO1xuICAgIGJ1enouZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDE0NSwgbm93KTtcbiAgICBidXp6LmZyZXF1ZW5jeS5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSg5Miwgbm93ICsgMC4yOCk7XG4gICAgYnV6ekdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjIsIG5vdyk7XG4gICAgYnV6ekdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjMpO1xuICAgIGJ1enouY29ubmVjdChidXp6R2Fpbik7XG4gICAgYnV6ekdhaW4uY29ubmVjdChvdXQpO1xuICAgIGJ1enouc3RhcnQobm93KTtcbiAgICBidXp6LnN0b3Aobm93ICsgMC4zMik7XG5cbiAgICAvLyBGaWx0ZXJlZCBub2lzZSBzcGFyayBjcmFja2xlXG4gICAgY29uc3QgYnVmZmVyU2l6ZSA9IE1hdGguZmxvb3IoY3R4LnNhbXBsZVJhdGUgKiAwLjIyKTtcbiAgICBjb25zdCBidWZmZXIgPSBjdHguY3JlYXRlQnVmZmVyKDEsIGJ1ZmZlclNpemUsIGN0eC5zYW1wbGVSYXRlKTtcbiAgICBjb25zdCBkYXRhID0gYnVmZmVyLmdldENoYW5uZWxEYXRhKDApO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYnVmZmVyU2l6ZTsgaSsrKSB7XG4gICAgICBkYXRhW2ldID0gKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBNYXRoLmV4cCgtaSAvIChidWZmZXJTaXplICogMC4zNSkpO1xuICAgIH1cbiAgICBjb25zdCBub2lzZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICBub2lzZS5idWZmZXIgPSBidWZmZXI7XG5cbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMjYwMCwgbm93KTtcbiAgICBmaWx0ZXIuUS5zZXRWYWx1ZUF0VGltZSgxLjgsIG5vdyk7XG5cbiAgICBjb25zdCBuR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgbkdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjMyLCBub3cpO1xuICAgIG5HYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4yMik7XG5cbiAgICBub2lzZS5jb25uZWN0KGZpbHRlcik7XG4gICAgZmlsdGVyLmNvbm5lY3QobkdhaW4pO1xuICAgIG5HYWluLmNvbm5lY3Qob3V0KTtcbiAgICBub2lzZS5zdGFydChub3cpO1xuICB9XG5cbiAgLyoqIFZpc2NvdXMgc3BpbGxlZCBpbmsgZHJvcCAqL1xuICBwbGF5SW5rU3BsYXQoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhb3V0IHx8IHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDI0MCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoNzgsIG5vdyArIDAuMTQpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjIyLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjE2KTtcblxuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMTcpO1xuICB9XG5cbiAgLyoqIENyaXNwIGNsb3RoIHdpcGUgd2hlbiBjbGVhcmluZyBpbmsgKi9cbiAgcGxheUlua1dpcGUoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhb3V0IHx8IHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3QgYnVmZmVyU2l6ZSA9IE1hdGguZmxvb3IoY3R4LnNhbXBsZVJhdGUgKiAwLjEyKTtcbiAgICBjb25zdCBidWZmZXIgPSBjdHguY3JlYXRlQnVmZmVyKDEsIGJ1ZmZlclNpemUsIGN0eC5zYW1wbGVSYXRlKTtcbiAgICBjb25zdCBkYXRhID0gYnVmZmVyLmdldENoYW5uZWxEYXRhKDApO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYnVmZmVyU2l6ZTsgaSsrKSB7XG4gICAgICBkYXRhW2ldID0gKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBNYXRoLnNpbigoaSAvIGJ1ZmZlclNpemUpICogTWF0aC5QSSk7XG4gICAgfVxuICAgIGNvbnN0IG5vaXNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgIG5vaXNlLmJ1ZmZlciA9IGJ1ZmZlcjtcblxuICAgIGNvbnN0IGZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBmaWx0ZXIudHlwZSA9ICdoaWdocGFzcyc7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxMTAwLCBub3cpO1xuXG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTgsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMTIpO1xuXG4gICAgbm9pc2UuY29ubmVjdChmaWx0ZXIpO1xuICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG5vaXNlLnN0YXJ0KG5vdyk7XG4gIH1cblxuICAvKiogV2FybSBnbG93aW5nIHdvcmtzaG9wIGNob3JkIHdoZW4gYSBtYW51c2NyaXB0IGlzIGVuZXJnaXplZCAqL1xuICBwbGF5TWFudXNjcmlwdENsZWFyKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IGNob3JkID0gWzM5Mi4wLCA0OTMuODgsIDU4Ny4zMywgNzgzLjk5XTsgLy8gRzQsIEI0LCBENSwgRzVcbiAgICBjaG9yZC5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaSAqIDAuMDg7XG4gICAgICBvc2MudHlwZSA9IGkgJSAyID09PSAwID8gJ3RyaWFuZ2xlJyA6ICdzaW5lJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG5cbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgdCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yLCB0ICsgMC4wMik7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuNzIpO1xuXG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuNzUpO1xuICAgIH0pO1xuICB9XG5cbiAgLyoqIEhlYXZ5IGJyYXNzIHJhdGNoZXQgKyBjaGltZSBvbiBwdXJjaGFzaW5nIGEgQnJhc3MgVG9vbHNldCB1cGdyYWRlICovXG4gIHBsYXlVcGdyYWRlKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG5vdGVzID0gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTldO1xuICAgIG5vdGVzLmZvckVhY2goKGZyZXEsIGkpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpICogMC4wNTU7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE4LCB0ICsgMC4wMSk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMjgpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyAwLjMpO1xuICAgIH0pO1xuICB9XG59XG4iLCAiaW50ZXJmYWNlIFBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIGdyYXZpdHk6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFB1bHNlUmluZyB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgbWF4UmFkaXVzOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xufVxuXG5pbnRlcmZhY2UgRHVzdE1vdGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIENpcmN1aXRBbmNob3Ige1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgZmlsbGVkOiBib29sZWFuO1xuICBhY3RpdmU6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBXb3Jrc2hvcENhbnZhc1JlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGZ4Q2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCB8IG51bGw7XG4gIHByaXZhdGUgZnhDdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCB8IG51bGw7XG4gIHByaXZhdGUgYmdJbWc6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYmdMb2FkZWQgPSBmYWxzZTtcblxuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgdGltZSA9IDA7XG5cbiAgcHJpdmF0ZSB3b3Jrc2hvcEdsb3cgPSAwO1xuICBwcml2YXRlIHRhcmdldEdsb3cgPSAwO1xuICBwcml2YXRlIHJlZEZsYXNoID0gMDtcblxuICBwcml2YXRlIHBhcnRpY2xlczogUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHJpbmdzOiBQdWxzZVJpbmdbXSA9IFtdO1xuICBwcml2YXRlIGR1c3Q6IER1c3RNb3RlW10gPSBbXTtcblxuICBwcml2YXRlIGFjdGl2ZVRvb2xBbmNob3I6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNvY2tldEFuY2hvcnM6IENpcmN1aXRBbmNob3JbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsIGZ4Q2FudmFzPzogSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsKSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY29udGV4dCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY29udGV4dCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIH1cbiAgICB0aGlzLmN0eCA9IGNvbnRleHQ7XG4gICAgdGhpcy5meENhbnZhcyA9IGZ4Q2FudmFzID8/IG51bGw7XG4gICAgdGhpcy5meEN0eCA9IHRoaXMuZnhDYW52YXMgPyB0aGlzLmZ4Q2FudmFzLmdldENvbnRleHQoJzJkJykgOiBudWxsO1xuXG4gICAgdGhpcy5iZ0ltZyA9IG5ldyBJbWFnZSgpO1xuICAgIHRoaXMuYmdJbWcub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5iZ0xvYWRlZCA9IHRydWU7XG4gICAgfTtcbiAgICB0aGlzLmJnSW1nLnNyYyA9ICdhc3NldHMvYmFja2dyb3VuZHMvd29ya3Nob3BfYmcucG5nJztcblxuICAgIHRoaXMucmVzaXplKCk7XG4gICAgdGhpcy5pbml0RHVzdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBpbml0RHVzdCgpOiB2b2lkIHtcbiAgICB0aGlzLmR1c3QgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI4OyBpKyspIHtcbiAgICAgIHRoaXMuZHVzdC5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSAqIHRoaXMud2lkdGgsXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCkgKiB0aGlzLmhlaWdodCxcbiAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEyLFxuICAgICAgICB2eTogLTUgLSBNYXRoLnJhbmRvbSgpICogMTAsXG4gICAgICAgIHI6IDEgKyBNYXRoLnJhbmRvbSgpICogMi4yLFxuICAgICAgICBhbHBoYTogMC4xNCArIE1hdGgucmFuZG9tKCkgKiAwLjI0LFxuICAgICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgxLCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgxLCB3aW5kb3cuaW5uZXJIZWlnaHQpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh0aGlzLndpZHRoICogZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuXG4gICAgaWYgKHRoaXMuZnhDYW52YXMgJiYgdGhpcy5meEN0eCkge1xuICAgICAgdGhpcy5meENhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIGRwcik7XG4gICAgICB0aGlzLmZ4Q2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQodGhpcy5oZWlnaHQgKiBkcHIpO1xuICAgICAgdGhpcy5meEN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICAgIH1cbiAgfVxuXG4gIHNldENpcmN1aXRBbmNob3JzKFxuICAgIHRvb2xBbmNob3I6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB8IG51bGwsXG4gICAgc29ja2V0czogQ2lyY3VpdEFuY2hvcltdLFxuICApOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZVRvb2xBbmNob3IgPSB0b29sQW5jaG9yO1xuICAgIHRoaXMuc29ja2V0QW5jaG9ycyA9IHNvY2tldHM7XG4gIH1cblxuICBzZXRXb3Jrc2hvcEdsb3coYW1vdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnRhcmdldEdsb3cgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBhbW91bnQpKTtcbiAgfVxuXG4gIHNwYXduR29sZEJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgcmFkaXVzOiAxMCxcbiAgICAgIG1heFJhZGl1czogOTYsXG4gICAgICBsaWZlOiAwLjU1LFxuICAgICAgbWF4TGlmZTogMC41NSxcbiAgICAgIGNvbG9yOiAnI2Y1Yzc2YicsXG4gICAgfSk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI0OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKE1hdGguUEkgKiAyICogaSkgLyAyNCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMjU7XG4gICAgICBjb25zdCBzcGVlZCA9IDcwICsgTWF0aC5yYW5kb20oKSAqIDE4MDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCAtIDIwLFxuICAgICAgICBsaWZlOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIG1heExpZmU6IDAuOCxcbiAgICAgICAgc2l6ZTogMiArIE1hdGgucmFuZG9tKCkgKiAzLFxuICAgICAgICBjb2xvcjogaSAlIDMgPT09IDAgPyAnI2ZmZjJjMicgOiAnI2U1YTkzYycsXG4gICAgICAgIGdyYXZpdHk6IDE2MCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHNwYXduU2hvcnRTcGFya3MoeDogbnVtYmVyLCB5OiBudW1iZXIsIGluc3VsYXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucmVkRmxhc2ggPSBpbnN1bGF0ZWQgPyAwLjI1IDogMC42NTtcbiAgICB0aGlzLnJpbmdzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICByYWRpdXM6IDgsXG4gICAgICBtYXhSYWRpdXM6IDgyLFxuICAgICAgbGlmZTogMC40MixcbiAgICAgIG1heExpZmU6IDAuNDIsXG4gICAgICBjb2xvcjogaW5zdWxhdGVkID8gJyM1Y2UxZTYnIDogJyNmZjRkNGQnLFxuICAgIH0pO1xuXG4gICAgY29uc3QgY291bnQgPSBpbnN1bGF0ZWQgPyAxOCA6IDM0O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBzcGVlZCA9IDExMCArIE1hdGgucmFuZG9tKCkgKiAyNjA7XG4gICAgICBjb25zdCBwYWxldHRlID0gaW5zdWxhdGVkXG4gICAgICAgID8gWycjNWNlMWU2JywgJyNiOGY3ZmEnLCAnI2U1YTkzYyddXG4gICAgICAgIDogWycjZmY0ZDRkJywgJyNmZjk5MzMnLCAnI2ZmZjBiMyddO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkIC0gNjAsXG4gICAgICAgIGxpZmU6IDAuMzUgKyBNYXRoLnJhbmRvbSgpICogMC40MixcbiAgICAgICAgbWF4TGlmZTogMC43NyxcbiAgICAgICAgc2l6ZTogMiArIE1hdGgucmFuZG9tKCkgKiAzLjIsXG4gICAgICAgIGNvbG9yOiBwYWxldHRlW2kgJSBwYWxldHRlLmxlbmd0aF0sXG4gICAgICAgIGdyYXZpdHk6IDQyMCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHNwYXduSW5rU3BsYXNoKHg6IG51bWJlciwgeTogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZWVkID0gNDAgKyBNYXRoLnJhbmRvbSgpICogMTEwO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICBsaWZlOiAwLjM1ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUsXG4gICAgICAgIG1heExpZmU6IDAuNixcbiAgICAgICAgc2l6ZTogMyArIE1hdGgucmFuZG9tKCkgKiAzLjUsXG4gICAgICAgIGNvbG9yOiAnIzJjMzU1MicsXG4gICAgICAgIGdyYXZpdHk6IDE4MCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHNwYXduV29ya3Nob3BDZWxlYnJhdGlvbigpOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IHRoaXMud2lkdGggKiAwLjU7XG4gICAgY29uc3QgY3kgPSB0aGlzLmhlaWdodCAqIDAuNDU7XG4gICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgIHg6IGN4LFxuICAgICAgeTogY3ksXG4gICAgICByYWRpdXM6IDMwLFxuICAgICAgbWF4UmFkaXVzOiBNYXRoLm1heCh0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjU1LFxuICAgICAgbGlmZTogMS4wLFxuICAgICAgbWF4TGlmZTogMS4wLFxuICAgICAgY29sb3I6ICcjZjVjNzZiJyxcbiAgICB9KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQyOyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BlZWQgPSA5MCArIE1hdGgucmFuZG9tKCkgKiAyNjA7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogY3ggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyNjAsXG4gICAgICAgIHk6IGN5ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTIwLFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCAtIDcwLFxuICAgICAgICBsaWZlOiAwLjcgKyBNYXRoLnJhbmRvbSgpICogMC42LFxuICAgICAgICBtYXhMaWZlOiAxLjMsXG4gICAgICAgIHNpemU6IDIuNSArIE1hdGgucmFuZG9tKCkgKiAzLjUsXG4gICAgICAgIGNvbG9yOiBpICUgMiA9PT0gMCA/ICcjZjVjNzZiJyA6ICcjZmZmNWQxJyxcbiAgICAgICAgZ3Jhdml0eTogMTIwLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBNYXRoLm1pbihkdCwgMC4wNSk7XG4gICAgdGhpcy50aW1lICs9IGNsYW1wZWREdDtcbiAgICB0aGlzLndvcmtzaG9wR2xvdyArPSAodGhpcy50YXJnZXRHbG93IC0gdGhpcy53b3Jrc2hvcEdsb3cpICogTWF0aC5taW4oMSwgY2xhbXBlZER0ICogMy4yKTtcbiAgICB0aGlzLnJlZEZsYXNoID0gTWF0aC5tYXgoMCwgdGhpcy5yZWRGbGFzaCAtIGNsYW1wZWREdCAqIDEuOSk7XG5cbiAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy5kdXN0KSB7XG4gICAgICBkLnggKz0gZC52eCAqIGNsYW1wZWREdDtcbiAgICAgIGQueSArPSBkLnZ5ICogY2xhbXBlZER0O1xuICAgICAgaWYgKGQueSA8IC0xMCkge1xuICAgICAgICBkLnkgPSB0aGlzLmhlaWdodCArIDEwO1xuICAgICAgICBkLnggPSBNYXRoLnJhbmRvbSgpICogdGhpcy53aWR0aDtcbiAgICAgIH1cbiAgICAgIGlmIChkLnggPCAtMTApIGQueCA9IHRoaXMud2lkdGggKyAxMDtcbiAgICAgIGlmIChkLnggPiB0aGlzLndpZHRoICsgMTApIGQueCA9IC0xMDtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSAtPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAocC5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAudnkgKz0gcC5ncmF2aXR5ICogY2xhbXBlZER0O1xuICAgICAgcC54ICs9IHAudnggKiBjbGFtcGVkRHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGNsYW1wZWREdDtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5yaW5ncy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgciA9IHRoaXMucmluZ3NbaV07XG4gICAgICByLmxpZmUgLT0gY2xhbXBlZER0O1xuICAgICAgaWYgKHIubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMucmluZ3Muc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHByb2dyZXNzID0gMSAtIHIubGlmZSAvIHIubWF4TGlmZTtcbiAgICAgIHIucmFkaXVzID0gMTAgKyAoci5tYXhSYWRpdXMgLSAxMCkgKiAoMSAtIE1hdGgucG93KDEgLSBwcm9ncmVzcywgMykpO1xuICAgIH1cbiAgfVxuXG4gIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyMxNDE4MjAnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIERyYXcgZ2VuZXJhdGVkIHdvcmtzaG9wIGJhY2tkcm9wIChjb3ZlciBtb2RlKVxuICAgIGlmICh0aGlzLmJnTG9hZGVkICYmIHRoaXMuYmdJbWcubmF0dXJhbFdpZHRoID4gMCkge1xuICAgICAgY29uc3QgaW1nUmF0aW8gPSB0aGlzLmJnSW1nLm5hdHVyYWxXaWR0aCAvIHRoaXMuYmdJbWcubmF0dXJhbEhlaWdodDtcbiAgICAgIGNvbnN0IHZpZXdSYXRpbyA9IHcgLyBoO1xuICAgICAgbGV0IGRyYXdXID0gdztcbiAgICAgIGxldCBkcmF3SCA9IGg7XG4gICAgICBsZXQgb3ggPSAwO1xuICAgICAgbGV0IG95ID0gMDtcbiAgICAgIGlmICh2aWV3UmF0aW8gPiBpbWdSYXRpbykge1xuICAgICAgICBkcmF3SCA9IHcgLyBpbWdSYXRpbztcbiAgICAgICAgb3kgPSAoaCAtIGRyYXdIKSAqIDAuNTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGRyYXdXID0gaCAqIGltZ1JhdGlvO1xuICAgICAgICBveCA9ICh3IC0gZHJhd1cpICogMC41O1xuICAgICAgfVxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuODQ7XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYmdJbWcsIG94LCBveSwgZHJhd1csIGRyYXdIKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGRhcmstc2xhdGUgY2VudGVyIHJhZGlhbCB2aWduZXR0ZSBmb3IgZWRpdG9yaWFsIGxlZ2liaWxpdHlcbiAgICBjb25zdCB2aWcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQodyAqIDAuNSwgaCAqIDAuNSwgaCAqIDAuMTIsIHcgKiAwLjUsIGggKiAwLjUsIE1hdGgubWF4KHcsIGgpICogMC43Mik7XG4gICAgdmlnLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyMCwgMjQsIDMyLCAwLjI1KScpO1xuICAgIHZpZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTAsIDEzLCAxOSwgMC42MiknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gdmlnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFdhcm0gZ29sZGVuIHdvcmtzaG9wIGlsbHVtaW5hdGlvbiBibG9vbSB3aGVuIGNsZWFyaW5nIG1hbnVzY3JpcHRzXG4gICAgaWYgKHRoaXMud29ya3Nob3BHbG93ID4gMC4wMSkge1xuICAgICAgY29uc3QgZ2xvdyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCh3ICogMC41LCBoICogMC40NSwgMjAsIHcgKiAwLjUsIGggKiAwLjQ1LCBNYXRoLm1heCh3LCBoKSAqIDAuNjUpO1xuICAgICAgZ2xvdy5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMjQ1LCAxOTksIDEwNywgJHswLjMyICogdGhpcy53b3Jrc2hvcEdsb3d9KWApO1xuICAgICAgZ2xvdy5hZGRDb2xvclN0b3AoMC41LCBgcmdiYSgyMjksIDE2OSwgNjAsICR7MC4xNCAqIHRoaXMud29ya3Nob3BHbG93fSlgKTtcbiAgICAgIGdsb3cuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDIyOSwgMTY5LCA2MCwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBnbG93O1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuICAgIH1cblxuICAgIC8vIFJlZCBzaG9ydCBmbGFzaCBvdmVybGF5XG4gICAgaWYgKHRoaXMucmVkRmxhc2ggPiAwLjAxKSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjU1LCA3NywgNzcsICR7dGhpcy5yZWRGbGFzaCAqIDAuMTZ9KWA7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG4gICAgfVxuXG4gICAgLy8gTGl2ZSBicmFzcyBjaXJjdWl0IHRyYWNlcyBiZXR3ZWVuIHRvb2wgZG9jayBhbmQgc29ja2V0c1xuICAgIHRoaXMuZHJhd0NpcmN1aXRUcmFjZXMoY3R4KTtcblxuICAgIC8vIEZsb2F0aW5nIHdhcm0gZHVzdCBtb3Rlc1xuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLmR1c3QpIHtcbiAgICAgIGNvbnN0IHR3aW5rbGUgPSAwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMudGltZSAqIDIuMiArIGQucGhhc2UpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDI0NSwgMTk5LCAxMDcsICR7ZC5hbHBoYSAqIHR3aW5rbGUgKiAoMSArIHRoaXMud29ya3Nob3BHbG93ICogMC44KX0pYDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoZC54LCBkLnksIGQuciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBFeHBhbmRpbmcgaGFybW9uaWMgLyBzcGFyayByaW5ncyAmIHBhcnRpY2xlcyBvbiBmb3JlZ3JvdW5kIEZYIGNhbnZhc1xuICAgIGNvbnN0IGZ4ID0gdGhpcy5meEN0eCA/PyBjdHg7XG4gICAgaWYgKHRoaXMuZnhDdHgpIHtcbiAgICAgIHRoaXMuZnhDdHguY2xlYXJSZWN0KDAsIDAsIHcsIGgpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnJpbmdzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIHIubGlmZSAvIHIubWF4TGlmZSk7XG4gICAgICBmeC5zYXZlKCk7XG4gICAgICBmeC5zdHJva2VTdHlsZSA9IHIuY29sb3I7XG4gICAgICBmeC5nbG9iYWxBbHBoYSA9IGFscGhhICogMC44NTtcbiAgICAgIGZ4LmxpbmVXaWR0aCA9IDIuNjtcbiAgICAgIGZ4LmJlZ2luUGF0aCgpO1xuICAgICAgZnguYXJjKHIueCwgci55LCByLnJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgZnguc3Ryb2tlKCk7XG4gICAgICBmeC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIHAubGlmZSAvIHAubWF4TGlmZSk7XG4gICAgICBmeC5zYXZlKCk7XG4gICAgICBmeC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgZnguZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIGZ4LnNoYWRvd0NvbG9yID0gcC5jb2xvcjtcbiAgICAgIGZ4LnNoYWRvd0JsdXIgPSA4O1xuICAgICAgZnguYmVnaW5QYXRoKCk7XG4gICAgICBmeC5hcmMocC54LCBwLnksIHAuc2l6ZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgZnguZmlsbCgpO1xuICAgICAgZngucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NpcmN1aXRUcmFjZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpOiB2b2lkIHtcbiAgICBjb25zdCBhY3RpdmVTb2NrZXQgPSB0aGlzLnNvY2tldEFuY2hvcnMuZmluZCgocykgPT4gcy5hY3RpdmUpO1xuICAgIGlmICh0aGlzLmFjdGl2ZVRvb2xBbmNob3IgJiYgYWN0aXZlU29ja2V0KSB7XG4gICAgICBjb25zdCB4MSA9IHRoaXMuYWN0aXZlVG9vbEFuY2hvci54O1xuICAgICAgY29uc3QgeTEgPSB0aGlzLmFjdGl2ZVRvb2xBbmNob3IueTtcbiAgICAgIGNvbnN0IHgyID0gYWN0aXZlU29ja2V0Lng7XG4gICAgICBjb25zdCB5MiA9IGFjdGl2ZVNvY2tldC55O1xuICAgICAgY29uc3QgbWlkWSA9IHkxIC0gTWF0aC5tYXgoMjQsICh5MSAtIHkyKSAqIDAuMzUpO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjI5LCAxNjksIDYwLCAwLjM4KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4MSwgeTEpO1xuICAgICAgY3R4LmxpbmVUbyh4MSwgbWlkWSk7XG4gICAgICBjdHgubGluZVRvKHgyLCBtaWRZKTtcbiAgICAgIGN0eC5saW5lVG8oeDIsIHkyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gQW5pbWF0ZWQgdHJhdmVsaW5nIGdvbGRlbiBwdWxzZSBkb3QgYWxvbmcgdGhlIG9ydGhvZ29uYWwgY2lyY3VpdCBwYXRoXG4gICAgICBjb25zdCBzZWcxID0gTWF0aC5hYnMoeTEgLSBtaWRZKTtcbiAgICAgIGNvbnN0IHNlZzIgPSBNYXRoLmFicyh4MiAtIHgxKTtcbiAgICAgIGNvbnN0IHNlZzMgPSBNYXRoLmFicyhtaWRZIC0geTIpO1xuICAgICAgY29uc3QgdG90YWwgPSBNYXRoLm1heCgxLCBzZWcxICsgc2VnMiArIHNlZzMpO1xuICAgICAgY29uc3QgdHJhdmVsID0gKCh0aGlzLnRpbWUgKiAyMjApICUgdG90YWwpO1xuXG4gICAgICBsZXQgcHggPSB4MTtcbiAgICAgIGxldCBweSA9IHkxO1xuICAgICAgaWYgKHRyYXZlbCA8IHNlZzEpIHtcbiAgICAgICAgcHkgPSB5MSAtIHRyYXZlbDtcbiAgICAgIH0gZWxzZSBpZiAodHJhdmVsIDwgc2VnMSArIHNlZzIpIHtcbiAgICAgICAgcHkgPSBtaWRZO1xuICAgICAgICBjb25zdCB0ID0gdHJhdmVsIC0gc2VnMTtcbiAgICAgICAgcHggPSB4MSArIE1hdGguc2lnbih4MiAtIHgxKSAqIHQ7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBweCA9IHgyO1xuICAgICAgICBjb25zdCB0ID0gdHJhdmVsIC0gc2VnMSAtIHNlZzI7XG4gICAgICAgIHB5ID0gbWlkWSAtIHQ7XG4gICAgICB9XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZjBiMyc7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAnI2Y1Yzc2Yic7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDEwO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhweCwgcHksIDMuNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBNYW51c2NyaXB0IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTUFOVVNDUklQVFM6IE1hbnVzY3JpcHRbXSA9IFtcbiAge1xuICAgIGlkOiAnbXMtMScsXG4gICAgZm9saW86ICdGT0xJTyBJJyxcbiAgICB0aXRsZTogXCJUaGUgSG9yb2xvZ2lzdCdzIExlZGdlclwiLFxuICAgIGlua0VuYWJsZWQ6IGZhbHNlLFxuICAgIGlua0ludGVydmFsU2VjOiAwLFxuICAgIGJhc2VSZXdhcmQ6IDE0MCxcbiAgICBzZWdtZW50czogW1xuICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICdUaGUgYnJhc3MgcGVuZHVsdW0gc3RvcHBlZCBhdCBtaWRuaWdodCcsIGNsYXVzZUtpbmQ6ICdpbmRlcGVuZGVudCcgfSxcbiAgICAgIHsgdHlwZTogJ3NvY2tldCcsIHNvY2tldElkOiAnczEnIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJyBvbmx5IG9uZSBnZWFyIGhhZCBzbGlwcGVkIGZyb20gaXRzIHRyYWNrLiAnLCBjbGF1c2VLaW5kOiAnaW5kZXBlbmRlbnQnIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJ1RoZSBhcHByZW50aWNlIHBhY2tlZCB0aHJlZSBlc3NlbnRpYWxzJywgY2xhdXNlS2luZDogJ2luZGVwZW5kZW50JyB9LFxuICAgICAgeyB0eXBlOiAnc29ja2V0Jywgc29ja2V0SWQ6ICdzMicgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnIG9pbCwgdHdlZXplcnMsIGFuZCBhIG1hZ25pZnlpbmcgbG91cGUuJywgY2xhdXNlS2luZDogJ2xpc3QnIH0sXG4gICAgXSxcbiAgICBzb2NrZXRzOiB7XG4gICAgICBzMToge1xuICAgICAgICBpZDogJ3MxJyxcbiAgICAgICAgZXhwZWN0ZWQ6ICdzZW1pY29sb24nLFxuICAgICAgICBtYWduaWZpZXJIaW50OiAnVHdvIGNvbXBsZXRlLCBjbG9zZWx5IGxpbmtlZCBjbGF1c2VzIHdpdGggbm8gXCJhbmQvYnV0XCIgXHUyMTkyIFNlbWljb2xvbiAoOyknLFxuICAgICAgICBzaG9ydERpYWdyYW1zOiB7XG4gICAgICAgICAgY29sb246IHtcbiAgICAgICAgICAgIGhlYWRsaW5lOiAnQ29sb24gbmVlZHMgYSBsaXN0IG9yIGV4cGxhbmF0aW9uXHUyMDE0dGhlc2UgYXJlIHR3byBlcXVhbCBmdWxsIGNsYXVzZXMhJyxcbiAgICAgICAgICAgIGJhZFNjaGVtYXRpYzogJ1tGdWxsIENsYXVzZV0gXHUyNzE1IFsgOiBdIFx1MjcxNSBbUmVsYXRlZCBGdWxsIENsYXVzZV0nLFxuICAgICAgICAgICAgZ29vZFNjaGVtYXRpYzogJ1tGdWxsIENsYXVzZV0gXHUyNTAwXHUyNTAwIFsgOyBdIFx1MjUwMFx1MjUwMCBbRnVsbCBDbGF1c2VdJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGVtZGFzaDoge1xuICAgICAgICAgICAgaGVhZGxpbmU6ICdObyBhYnJ1cHQgaW50ZXJydXB0aW9uIGhlcmVcdTIwMTRqb2luIHR3byBiYWxhbmNlZCBmdWxsIGNsYXVzZXMgY2xlYW5seSEnLFxuICAgICAgICAgICAgYmFkU2NoZW1hdGljOiAnW0Z1bGwgQ2xhdXNlXSBcdTI3MTUgWyBcdTIwMTQgXSBcdTI3MTUgW0JhbGFuY2VkIENsYXVzZV0nLFxuICAgICAgICAgICAgZ29vZFNjaGVtYXRpYzogJ1tGdWxsIENsYXVzZV0gXHUyNTAwXHUyNTAwIFsgOyBdIFx1MjUwMFx1MjUwMCBbRnVsbCBDbGF1c2VdJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHMyOiB7XG4gICAgICAgIGlkOiAnczInLFxuICAgICAgICBleHBlY3RlZDogJ2NvbG9uJyxcbiAgICAgICAgbWFnbmlmaWVySGludDogJ0Z1bGwgY2xhdXNlIGludHJvZHVjaW5nIGFuIGV4YWN0IGxpc3QgKFwib2lsLCB0d2VlemVycywgYW5kIGEgbG91cGVcIikgXHUyMTkyIENvbG9uICg6KScsXG4gICAgICAgIHNob3J0RGlhZ3JhbXM6IHtcbiAgICAgICAgICBzZW1pY29sb246IHtcbiAgICAgICAgICAgIGhlYWRsaW5lOiAnU2VtaWNvbG9uIHNob3J0ISBBIHNlbWljb2xvbiBjYW5ub3QgcHJlY2VkZSBhIGJhcmUgbGlzdCBmcmFnbWVudC4nLFxuICAgICAgICAgICAgYmFkU2NoZW1hdGljOiAnW0Z1bGwgQ2xhdXNlXSBcdTI3MTUgWyA7IF0gXHUyNzE1IFtMaXN0IEZyYWdtZW50XScsXG4gICAgICAgICAgICBnb29kU2NoZW1hdGljOiAnW0Z1bGwgQ2xhdXNlXSBcdTI1MDBcdTI1MDAgWyA6IF0gXHUyNTAwXHUyNTAwIFtMaXN0XScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBlbWRhc2g6IHtcbiAgICAgICAgICAgIGhlYWRsaW5lOiAnVXNlIHRoZSBDb2xvbiBTcG90bGlnaHQgdG8gaW50cm9kdWNlIGEgZm9ybWFsIGxpc3QgYWZ0ZXIgYSBmdWxsIGNsYXVzZSEnLFxuICAgICAgICAgICAgYmFkU2NoZW1hdGljOiAnW1RocmVlIEVzc2VudGlhbHNdIFx1MjcxNSBbIFx1MjAxNCBdIFx1MjcxNSBbTGlzdF0nLFxuICAgICAgICAgICAgZ29vZFNjaGVtYXRpYzogJ1tGdWxsIENsYXVzZV0gXHUyNTAwXHUyNTAwIFsgOiBdIFx1MjUwMFx1MjUwMCBbTGlzdF0nLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ21zLTInLFxuICAgIGZvbGlvOiAnRk9MSU8gSUknLFxuICAgIHRpdGxlOiAnQm90YW5pY2FsIERpc3BhdGNoJyxcbiAgICBpbmtFbmFibGVkOiB0cnVlLFxuICAgIGlua0ludGVydmFsU2VjOiAxMSxcbiAgICBiYXNlUmV3YXJkOiAxNjUsXG4gICAgc2VnbWVudHM6IFtcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnVGhlIGdsYXNzaG91c2UgaGVsZCBhIHJhcmUgc3BlY2ltZW4nLCBjbGF1c2VLaW5kOiAnaW5kZXBlbmRlbnQnIH0sXG4gICAgICB7IHR5cGU6ICdzb2NrZXQnLCBzb2NrZXRJZDogJ3MxJyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcgYSBtaWRuaWdodCBvcmNoaWQgbm90IHNlZW4gaW4gc2l4dHkgeWVhcnMhICcsIGNsYXVzZUtpbmQ6ICdhc2lkZScgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnRnJvc3QgY3JlcHQgYWNyb3NzIHRoZSB1cHBlciBwYW5lcycsIGNsYXVzZUtpbmQ6ICdpbmRlcGVuZGVudCcgfSxcbiAgICAgIHsgdHlwZTogJ3NvY2tldCcsIHNvY2tldElkOiAnczInIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJyBob3dldmVyLCB0aGUgY29wcGVyIHN0ZWFtIHBpcGVzIGtlcHQgdGhlIHJvb3RzIHdhcm0uJywgY2xhdXNlS2luZDogJ2luZGVwZW5kZW50JyB9LFxuICAgIF0sXG4gICAgc29ja2V0czoge1xuICAgICAgczE6IHtcbiAgICAgICAgaWQ6ICdzMScsXG4gICAgICAgIGV4cGVjdGVkOiAnZW1kYXNoJyxcbiAgICAgICAgbWFnbmlmaWVySGludDogJ0RyYW1hdGljIHB1bmNoeSByZXZlYWwgLyBlbXBoYXRpYyBicmVhayAoXCJhIG1pZG5pZ2h0IG9yY2hpZC4uLiFcIikgXHUyMTkyIEVtLURhc2ggKFx1MjAxNCknLFxuICAgICAgICBzaG9ydERpYWdyYW1zOiB7XG4gICAgICAgICAgc2VtaWNvbG9uOiB7XG4gICAgICAgICAgICBoZWFkbGluZTogJ1NlbWljb2xvbiBzaG9ydCEgXCJhIG1pZG5pZ2h0IG9yY2hpZC4uLlwiIGlzIGEgZnJhZ21lbnQsIG5vdCBhIGZ1bGwgY2xhdXNlLicsXG4gICAgICAgICAgICBiYWRTY2hlbWF0aWM6ICdbRnVsbCBDbGF1c2VdIFx1MjcxNSBbIDsgXSBcdTI3MTUgW0ZyYWdtZW50XScsXG4gICAgICAgICAgICBnb29kU2NoZW1hdGljOiAnW0Z1bGwgQ2xhdXNlXSBcdTI1MDBcdTI1MDAgWyBcdTIwMTQgXSBcdTI1MDBcdTI1MDAgW0RyYW1hdGljIEFzaWRlXScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBjb2xvbjoge1xuICAgICAgICAgICAgaGVhZGxpbmU6ICdUaGlzIGV4Y2xhbWF0aW9uIHN3aW5ncyBpbnRvIGEgZHJhbWF0aWMgYXNpZGVcdTIwMTR1c2UgdGhlIEVtLURhc2ghJyxcbiAgICAgICAgICAgIGJhZFNjaGVtYXRpYzogJ1tDbGF1c2VdIFx1MjcxNSBbIDogXSBcdTI3MTUgW1N1ZGRlbiBFeGNsYW1hdGlvbiFdJyxcbiAgICAgICAgICAgIGdvb2RTY2hlbWF0aWM6ICdbQ2xhdXNlXSBcdTI1MDBcdTI1MDAgWyBcdTIwMTQgXSBcdTI1MDBcdTI1MDAgW0RyYW1hdGljIFJldmVhbCFdJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHMyOiB7XG4gICAgICAgIGlkOiAnczInLFxuICAgICAgICBleHBlY3RlZDogJ3NlbWljb2xvbicsXG4gICAgICAgIG1hZ25pZmllckhpbnQ6ICdUd28gZnVsbCBjbGF1c2VzIGpvaW5lZCB3aXRoIFwiaG93ZXZlcixcIiBcdTIxOTIgU2VtaWNvbG9uICg7KSBiZWZvcmUgXCJob3dldmVyXCInLFxuICAgICAgICBzaG9ydERpYWdyYW1zOiB7XG4gICAgICAgICAgY29sb246IHtcbiAgICAgICAgICAgIGhlYWRsaW5lOiAnQ29sb24gc2hvcnQhIE5ldmVyIHBsYWNlIGEgY29sb24gYmVmb3JlIGEgY29uanVuY3RpdmUgYWR2ZXJiIGxpa2UgXCJob3dldmVyXCIuJyxcbiAgICAgICAgICAgIGJhZFNjaGVtYXRpYzogJ1tDbGF1c2VdIFx1MjcxNSBbIDogXSBcdTI3MTUgW2hvd2V2ZXIsIENsYXVzZV0nLFxuICAgICAgICAgICAgZ29vZFNjaGVtYXRpYzogJ1tGdWxsIENsYXVzZV0gXHUyNTAwXHUyNTAwIFsgOyBdIFx1MjUwMFx1MjUwMCBbaG93ZXZlciwgRnVsbCBDbGF1c2VdJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGVtZGFzaDoge1xuICAgICAgICAgICAgaGVhZGxpbmU6ICdQYWlyIGNvbmp1bmN0aXZlIGFkdmVyYnMgKFwiaG93ZXZlcixcIikgYmV0d2VlbiBmdWxsIGNsYXVzZXMgd2l0aCBhIFNlbWljb2xvbiEnLFxuICAgICAgICAgICAgYmFkU2NoZW1hdGljOiAnW0NsYXVzZV0gXHUyNzE1IFsgXHUyMDE0IF0gXHUyNzE1IFtob3dldmVyLCBDbGF1c2VdJyxcbiAgICAgICAgICAgIGdvb2RTY2hlbWF0aWM6ICdbRnVsbCBDbGF1c2VdIFx1MjUwMFx1MjUwMCBbIDsgXSBcdTI1MDBcdTI1MDAgW2hvd2V2ZXIsIEZ1bGwgQ2xhdXNlXScsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbXMtMycsXG4gICAgZm9saW86ICdGT0xJTyBJSUknLFxuICAgIHRpdGxlOiAnT2JzZXJ2YXRvcnkgTW9ub2dyYXBoJyxcbiAgICBpbmtFbmFibGVkOiB0cnVlLFxuICAgIGlua0ludGVydmFsU2VjOiAxMCxcbiAgICBiYXNlUmV3YXJkOiAxOTAsXG4gICAgc2VnbWVudHM6IFtcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnVGhlIGJyYXNzIHRlbGVzY29wZSByZXZlYWxlZCBvbmUgY2VydGFpbnR5JywgY2xhdXNlS2luZDogJ2luZGVwZW5kZW50JyB9LFxuICAgICAgeyB0eXBlOiAnc29ja2V0Jywgc29ja2V0SWQ6ICdzMScgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnIHRoZSBjb21ldCB3b3VsZCBza2ltIHRoZSBvdXRlciByaW5ncyBieSBkYXduLiAnLCBjbGF1c2VLaW5kOiAnZXhwbGFuYXRpb24nIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJ0V2ZXJ5IGFzdHJvbm9tZXInLCBjbGF1c2VLaW5kOiAnZnJhZ21lbnQnIH0sXG4gICAgICB7IHR5cGU6ICdzb2NrZXQnLCBzb2NrZXRJZDogJ3MyJyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcgZXZlbiB0aGUgc2tlcHRpY2FsIGNoaWVmIGN1cmF0b3InLCBjbGF1c2VLaW5kOiAnYXNpZGUnIH0sXG4gICAgICB7IHR5cGU6ICdzb2NrZXQnLCBzb2NrZXRJZDogJ3MzJyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcgbGVhbmVkIGZvcndhcmQgdG8gdmVyaWZ5IHRoZSBicmFzcyBkaWFsLicsIGNsYXVzZUtpbmQ6ICdmcmFnbWVudCcgfSxcbiAgICBdLFxuICAgIHNvY2tldHM6IHtcbiAgICAgIHMxOiB7XG4gICAgICAgIGlkOiAnczEnLFxuICAgICAgICBleHBlY3RlZDogJ2NvbG9uJyxcbiAgICAgICAgbWFnbmlmaWVySGludDogJ0Z1bGwgY2xhdXNlIChcInJldmVhbGVkIG9uZSBjZXJ0YWludHlcIikgaW50cm9kdWNpbmcgYW4gZXhwbGFuYXRpb24gXHUyMTkyIENvbG9uICg6KScsXG4gICAgICAgIHNob3J0RGlhZ3JhbXM6IHtcbiAgICAgICAgICBzZW1pY29sb246IHtcbiAgICAgICAgICAgIGhlYWRsaW5lOiAnSGVyZSB0aGUgc2Vjb25kIGNsYXVzZSBkaXJlY3RseSBkZWZpbmVzIFwib25lIGNlcnRhaW50eVwiXHUyMDE0c3BvdGxpZ2h0IGl0IHdpdGggYSBDb2xvbiEnLFxuICAgICAgICAgICAgYmFkU2NoZW1hdGljOiAnW09uZSBDZXJ0YWludHldIFx1MjcxNSBbIDsgXSBcdTI3MTUgW0RlZmluaXRpb25dJyxcbiAgICAgICAgICAgIGdvb2RTY2hlbWF0aWM6ICdbRnVsbCBDbGF1c2VdIFx1MjUwMFx1MjUwMCBbIDogXSBcdTI1MDBcdTI1MDAgW0V4cGxhbmF0aW9uXScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBlbWRhc2g6IHtcbiAgICAgICAgICAgIGhlYWRsaW5lOiAnRm9ybWFsIG1vbm9ncmFwaCBpbnRyb2R1Y2luZyBhIHN0YXRlZCBjZXJ0YWludHkgY2FsbHMgZm9yIGEgQ29sb24gU3BvdGxpZ2h0IScsXG4gICAgICAgICAgICBiYWRTY2hlbWF0aWM6ICdbT25lIENlcnRhaW50eV0gXHUyNzE1IFsgXHUyMDE0IF0gXHUyNzE1IFtFeHBsYW5hdGlvbl0nLFxuICAgICAgICAgICAgZ29vZFNjaGVtYXRpYzogJ1tGdWxsIENsYXVzZV0gXHUyNTAwXHUyNTAwIFsgOiBdIFx1MjUwMFx1MjUwMCBbRXhwbGFuYXRpb25dJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHMyOiB7XG4gICAgICAgIGlkOiAnczInLFxuICAgICAgICBleHBlY3RlZDogJ2VtZGFzaCcsXG4gICAgICAgIG1hZ25pZmllckhpbnQ6ICdNaWQtc2VudGVuY2UgcGFyZW50aGV0aWNhbCBhc2lkZSBhZnRlciBhIHN1YmplY3QgZnJhZ21lbnQgXHUyMTkyIEVtLURhc2ggKFx1MjAxNCknLFxuICAgICAgICBzaG9ydERpYWdyYW1zOiB7XG4gICAgICAgICAgY29sb246IHtcbiAgICAgICAgICAgIGhlYWRsaW5lOiAnQ29sb24gc2hvcnQhIFwiRXZlcnkgYXN0cm9ub21lclwiIGlzIG9ubHkgYSBzdWJqZWN0IGZyYWdtZW50XHUyMDE0bmV2ZXIgcHV0IGEgY29sb24gdGhlcmUhJyxcbiAgICAgICAgICAgIGJhZFNjaGVtYXRpYzogJ1tTdWJqZWN0IEZyYWdtZW50XSBcdTI3MTUgWyA6IF0nLFxuICAgICAgICAgICAgZ29vZFNjaGVtYXRpYzogJ1tTdWJqZWN0XSBcdTI1MDBcdTI1MDAgWyBcdTIwMTQgXSBcdTI1MDBcdTI1MDAgW0FzaWRlXSBcdTI1MDBcdTI1MDAgWyBcdTIwMTQgXSBcdTI1MDBcdTI1MDAgW1ZlcmJdJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHNlbWljb2xvbjoge1xuICAgICAgICAgICAgaGVhZGxpbmU6ICdTZW1pY29sb24gc2hvcnQhIFwiRXZlcnkgYXN0cm9ub21lclwiIGlzIG5vdCBhIGNvbXBsZXRlIGNsYXVzZS4nLFxuICAgICAgICAgICAgYmFkU2NoZW1hdGljOiAnW0ZyYWdtZW50XSBcdTI3MTUgWyA7IF0gXHUyNzE1IFtBc2lkZV0nLFxuICAgICAgICAgICAgZ29vZFNjaGVtYXRpYzogJ1tTdWJqZWN0XSBcdTI1MDBcdTI1MDAgWyBcdTIwMTQgXSBcdTI1MDBcdTI1MDAgW0FzaWRlXSBcdTI1MDBcdTI1MDAgWyBcdTIwMTQgXSBcdTI1MDBcdTI1MDAgW1ZlcmJdJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHMzOiB7XG4gICAgICAgIGlkOiAnczMnLFxuICAgICAgICBleHBlY3RlZDogJ2VtZGFzaCcsXG4gICAgICAgIG1hZ25pZmllckhpbnQ6ICdDbG9zaW5nIHRoZSBwYWlyZWQgbWlkLXNlbnRlbmNlIGFzaWRlIGJlZm9yZSB0aGUgdmVyYiBcdTIxOTIgRW0tRGFzaCAoXHUyMDE0KScsXG4gICAgICAgIHNob3J0RGlhZ3JhbXM6IHtcbiAgICAgICAgICBjb2xvbjoge1xuICAgICAgICAgICAgaGVhZGxpbmU6ICdDb2xvbiBzaG9ydCEgWW91IGNhbm5vdCBwbGFjZSBhIGNvbG9uIHJpZ2h0IGJlZm9yZSB0aGUgbWFpbiB2ZXJiIFwibGVhbmVkXCIhJyxcbiAgICAgICAgICAgIGJhZFNjaGVtYXRpYzogJ1tBc2lkZV0gXHUyNzE1IFsgOiBdIFx1MjcxNSBbTWFpbiBWZXJiXScsXG4gICAgICAgICAgICBnb29kU2NoZW1hdGljOiAnW1N1YmplY3RdIFx1MjUwMFx1MjUwMCBbIFx1MjAxNCBdIFx1MjUwMFx1MjUwMCBbQXNpZGVdIFx1MjUwMFx1MjUwMCBbIFx1MjAxNCBdIFx1MjUwMFx1MjUwMCBbVmVyYl0nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgc2VtaWNvbG9uOiB7XG4gICAgICAgICAgICBoZWFkbGluZTogJ1NlbWljb2xvbiBzaG9ydCEgXCJsZWFuZWQgZm9yd2FyZC4uLlwiIGxhY2tzIGEgc3ViamVjdFx1MjAxNGNsb3NlIHRoZSBFbS1EYXNoIHBhaXIhJyxcbiAgICAgICAgICAgIGJhZFNjaGVtYXRpYzogJ1tBc2lkZV0gXHUyNzE1IFsgOyBdIFx1MjcxNSBbVmVyYiBGcmFnbWVudF0nLFxuICAgICAgICAgICAgZ29vZFNjaGVtYXRpYzogJ1tTdWJqZWN0XSBcdTI1MDBcdTI1MDAgWyBcdTIwMTQgXSBcdTI1MDBcdTI1MDAgW0FzaWRlXSBcdTI1MDBcdTI1MDAgWyBcdTIwMTQgXSBcdTI1MDBcdTI1MDAgW1ZlcmJdJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdtcy00JyxcbiAgICBmb2xpbzogJ0ZPTElPIElWJyxcbiAgICB0aXRsZTogJ1N0ZWFtLVByZXNzIEVkaXRvcmlhbCcsXG4gICAgaW5rRW5hYmxlZDogdHJ1ZSxcbiAgICBpbmtJbnRlcnZhbFNlYzogOS41LFxuICAgIGJhc2VSZXdhcmQ6IDIxNSxcbiAgICBzZWdtZW50czogW1xuICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICdUaGUgaXJvbiByb2xsZXJzIGhpc3NlZCB1bmRlciBwcmVzc3VyZScsIGNsYXVzZUtpbmQ6ICdpbmRlcGVuZGVudCcgfSxcbiAgICAgIHsgdHlwZTogJ3NvY2tldCcsIHNvY2tldElkOiAnczEnIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJyBmcmVzaCBpbmsgcGVyZnVtZWQgdGhlIGVudGlyZSBwcmVzc3Jvb20uICcsIGNsYXVzZUtpbmQ6ICdpbmRlcGVuZGVudCcgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnT3VyIG1vcm5pbmcgZWRpdGlvbiBwcm9taXNlZCB0aHJlZSBicmVha3Rocm91Z2hzJywgY2xhdXNlS2luZDogJ2luZGVwZW5kZW50JyB9LFxuICAgICAgeyB0eXBlOiAnc29ja2V0Jywgc29ja2V0SWQ6ICdzMicgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnIGNsZWFuZXIgY29wcGVyIHBsYXRlcywgc2hhcnBlciBzZXJpZnMsIGFuZCB6ZXJvIHNtdWRnZXMnLCBjbGF1c2VLaW5kOiAnbGlzdCcgfSxcbiAgICAgIHsgdHlwZTogJ3NvY2tldCcsIHNvY2tldElkOiAnczMnIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJyBpZiB0aGUgYm9pbGVyIGhlbGQgc3RlYWR5LicsIGNsYXVzZUtpbmQ6ICdhc2lkZScgfSxcbiAgICBdLFxuICAgIHNvY2tldHM6IHtcbiAgICAgIHMxOiB7XG4gICAgICAgIGlkOiAnczEnLFxuICAgICAgICBleHBlY3RlZDogJ3NlbWljb2xvbicsXG4gICAgICAgIG1hZ25pZmllckhpbnQ6ICdUd28gaW5kZXBlbmRlbnQgY2xhdXNlcyBwYWludGluZyBvbmUgc2NlbmUgXHUyMTkyIFNlbWljb2xvbiAoOyknLFxuICAgICAgICBzaG9ydERpYWdyYW1zOiB7XG4gICAgICAgICAgY29sb246IHtcbiAgICAgICAgICAgIGhlYWRsaW5lOiAnQ29sb24gc2hvcnQhIFRoZSBzZWNvbmQgY2xhdXNlIGlzIGEgcGFyYWxsZWwgc2NlbmUsIG5vdCBhIGxpc3Qgb3IgZGVmaW5pdGlvbi4nLFxuICAgICAgICAgICAgYmFkU2NoZW1hdGljOiAnW1NjZW5lIEFdIFx1MjcxNSBbIDogXSBcdTI3MTUgW1NjZW5lIEJdJyxcbiAgICAgICAgICAgIGdvb2RTY2hlbWF0aWM6ICdbRnVsbCBDbGF1c2VdIFx1MjUwMFx1MjUwMCBbIDsgXSBcdTI1MDBcdTI1MDAgW0Z1bGwgQ2xhdXNlXScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBlbWRhc2g6IHtcbiAgICAgICAgICAgIGhlYWRsaW5lOiAnTm8gc3VkZGVuIHR3aXN0IGhlcmVcdTIwMTRjb3VwbGUgdGhlc2UgdHdvIGZ1bGwgY2xhdXNlcyBzbW9vdGhseSB3aXRoIGEgU2VtaWNvbG9uIScsXG4gICAgICAgICAgICBiYWRTY2hlbWF0aWM6ICdbRnVsbCBDbGF1c2VdIFx1MjcxNSBbIFx1MjAxNCBdIFx1MjcxNSBbRnVsbCBDbGF1c2VdJyxcbiAgICAgICAgICAgIGdvb2RTY2hlbWF0aWM6ICdbRnVsbCBDbGF1c2VdIFx1MjUwMFx1MjUwMCBbIDsgXSBcdTI1MDBcdTI1MDAgW0Z1bGwgQ2xhdXNlXScsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICBzMjoge1xuICAgICAgICBpZDogJ3MyJyxcbiAgICAgICAgZXhwZWN0ZWQ6ICdjb2xvbicsXG4gICAgICAgIG1hZ25pZmllckhpbnQ6ICdGdWxsIGNsYXVzZSBpbnRyb2R1Y2luZyBhIG51bWJlcmVkIHRyaW8gb2YgYnJlYWt0aHJvdWdocyBcdTIxOTIgQ29sb24gKDopJyxcbiAgICAgICAgc2hvcnREaWFncmFtczoge1xuICAgICAgICAgIHNlbWljb2xvbjoge1xuICAgICAgICAgICAgaGVhZGxpbmU6ICdTZW1pY29sb24gc2hvcnQhIEEgc2VtaWNvbG9uIGNhbm5vdCBpbnRyb2R1Y2UgYSBub3VuIGxpc3QuJyxcbiAgICAgICAgICAgIGJhZFNjaGVtYXRpYzogJ1tGdWxsIENsYXVzZV0gXHUyNzE1IFsgOyBdIFx1MjcxNSBbTGlzdF0nLFxuICAgICAgICAgICAgZ29vZFNjaGVtYXRpYzogJ1tGdWxsIENsYXVzZV0gXHUyNTAwXHUyNTAwIFsgOiBdIFx1MjUwMFx1MjUwMCBbTGlzdF0nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgZW1kYXNoOiB7XG4gICAgICAgICAgICBoZWFkbGluZTogJ1VzZSBhIENvbG9uIFNwb3RsaWdodCByaWdodCBhZnRlciBcInRocmVlIGJyZWFrdGhyb3VnaHNcIiB0byBsYXVuY2ggdGhlIGxpc3QhJyxcbiAgICAgICAgICAgIGJhZFNjaGVtYXRpYzogJ1tUaHJlZSBCcmVha3Rocm91Z2hzXSBcdTI3MTUgWyBcdTIwMTQgXSBcdTI3MTUgW0xpc3RdJyxcbiAgICAgICAgICAgIGdvb2RTY2hlbWF0aWM6ICdbRnVsbCBDbGF1c2VdIFx1MjUwMFx1MjUwMCBbIDogXSBcdTI1MDBcdTI1MDAgW0xpc3RdJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHMzOiB7XG4gICAgICAgIGlkOiAnczMnLFxuICAgICAgICBleHBlY3RlZDogJ2VtZGFzaCcsXG4gICAgICAgIG1hZ25pZmllckhpbnQ6ICdUcmFpbGluZyBwdW5jaHkgY29uZGl0aW9uYWwgYXNpZGUgKFwiaWYgdGhlIGJvaWxlciBoZWxkIHN0ZWFkeVwiKSBcdTIxOTIgRW0tRGFzaCAoXHUyMDE0KScsXG4gICAgICAgIHNob3J0RGlhZ3JhbXM6IHtcbiAgICAgICAgICBzZW1pY29sb246IHtcbiAgICAgICAgICAgIGhlYWRsaW5lOiAnU2VtaWNvbG9uIHNob3J0ISBcImlmIHRoZSBib2lsZXIgaGVsZCBzdGVhZHlcIiBpcyBhIGRlcGVuZGVudCBjbGF1c2VcdTIwMTRuZXZlciB1c2UgYSBzZW1pY29sb24hJyxcbiAgICAgICAgICAgIGJhZFNjaGVtYXRpYzogJ1tDbGF1c2VdIFx1MjcxNSBbIDsgXSBcdTI3MTUgW0RlcGVuZGVudCBcImlmLi4uXCIgQ2xhdXNlXScsXG4gICAgICAgICAgICBnb29kU2NoZW1hdGljOiAnW0NsYXVzZV0gXHUyNTAwXHUyNTAwIFsgXHUyMDE0IF0gXHUyNTAwXHUyNTAwIFtQdW5jaHkgXCJpZi4uLlwiIEFzaWRlXScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBjb2xvbjoge1xuICAgICAgICAgICAgaGVhZGxpbmU6ICdDb2xvbiBzaG9ydCEgQSBzZWNvbmQgY29sb24gaW4gb25lIHNlbnRlbmNlIGNyZWF0ZXMgYSBkb3VibGUtc3BvdGxpZ2h0IHNob3J0LicsXG4gICAgICAgICAgICBiYWRTY2hlbWF0aWM6ICdbTGlzdF0gXHUyNzE1IFsgOiBdIFx1MjcxNSBbRGVwZW5kZW50IENsYXVzZV0nLFxuICAgICAgICAgICAgZ29vZFNjaGVtYXRpYzogJ1tMaXN0XSBcdTI1MDBcdTI1MDAgWyBcdTIwMTQgXSBcdTI1MDBcdTI1MDAgW0RyYW1hdGljIENhdmVhdF0nLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ21zLTUnLFxuICAgIGZvbGlvOiAnRk9MSU8gVicsXG4gICAgdGl0bGU6IFwiQ2FydG9ncmFwaGVyJ3MgQWRkZW5kdW1cIixcbiAgICBpbmtFbmFibGVkOiB0cnVlLFxuICAgIGlua0ludGVydmFsU2VjOiA5LFxuICAgIGJhc2VSZXdhcmQ6IDI0MCxcbiAgICBzZWdtZW50czogW1xuICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICdUaGUgbm9ydGhlcm4gc3RyYWl0IGxvb2tlZCBjYWxtIG9uIHBhcmNobWVudCcsIGNsYXVzZUtpbmQ6ICdpbmRlcGVuZGVudCcgfSxcbiAgICAgIHsgdHlwZTogJ3NvY2tldCcsIHNvY2tldElkOiAnczEnIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJyBpbiByZWFsaXR5LCBoaWRkZW4gcmVlZnMgdG9yZSBwYXN0IGV2ZXJ5IGtlZWwuICcsIGNsYXVzZUtpbmQ6ICdpbmRlcGVuZGVudCcgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnQ2FwdGFpbiBWYWxlIGlnbm9yZWQgdGhlIGhhcmJvciBtYXN0ZXInLCBjbGF1c2VLaW5kOiAnaW5kZXBlbmRlbnQnIH0sXG4gICAgICB7IHR5cGU6ICdzb2NrZXQnLCBzb2NrZXRJZDogJ3MyJyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcgYSBtaXN0YWtlIHRoYXQgY29zdCB0aHJlZSBicmFzcyBjb21wYXNzZXMnLCBjbGF1c2VLaW5kOiAnYXNpZGUnIH0sXG4gICAgICB7IHR5cGU6ICdzb2NrZXQnLCBzb2NrZXRJZDogJ3MzJyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcgeWV0IHN0aWxsIGNoYXJ0ZWQgdGhlIGNvdmUuJywgY2xhdXNlS2luZDogJ2ZyYWdtZW50JyB9LFxuICAgIF0sXG4gICAgc29ja2V0czoge1xuICAgICAgczE6IHtcbiAgICAgICAgaWQ6ICdzMScsXG4gICAgICAgIGV4cGVjdGVkOiAnc2VtaWNvbG9uJyxcbiAgICAgICAgbWFnbmlmaWVySGludDogJ1R3byBjb250cmFzdGluZyBmdWxsIGNsYXVzZXMgKFwibG9va2VkIGNhbG1cIiB2cyBcImhpZGRlbiByZWVmcyB0b3JlXCIpIFx1MjE5MiBTZW1pY29sb24gKDspJyxcbiAgICAgICAgc2hvcnREaWFncmFtczoge1xuICAgICAgICAgIGNvbG9uOiB7XG4gICAgICAgICAgICBoZWFkbGluZTogJ0NvbG9uIHNob3J0ISBUaGUgc2Vjb25kIGZ1bGwgY2xhdXNlIGNvbnRyYXN0cyB0aGUgZmlyc3RcdTIwMTRqb2luIHRoZW0gd2l0aCBhIFNlbWljb2xvbiEnLFxuICAgICAgICAgICAgYmFkU2NoZW1hdGljOiAnW0Z1bGwgQ2xhdXNlXSBcdTI3MTUgWyA6IF0gXHUyNzE1IFtDb250cmFzdGluZyBDbGF1c2VdJyxcbiAgICAgICAgICAgIGdvb2RTY2hlbWF0aWM6ICdbRnVsbCBDbGF1c2VdIFx1MjUwMFx1MjUwMCBbIDsgXSBcdTI1MDBcdTI1MDAgW2luIHJlYWxpdHksIEZ1bGwgQ2xhdXNlXScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBlbWRhc2g6IHtcbiAgICAgICAgICAgIGhlYWRsaW5lOiAnRm9ybWFsIGNvbnRyYXN0IHVzaW5nIFwiaW4gcmVhbGl0eSxcIiBwYWlycyBjbGVhbmx5IHdpdGggYSBTZW1pY29sb24gQ291cGxlciEnLFxuICAgICAgICAgICAgYmFkU2NoZW1hdGljOiAnW0Z1bGwgQ2xhdXNlXSBcdTI3MTUgWyBcdTIwMTQgXSBcdTI3MTUgW2luIHJlYWxpdHksIENsYXVzZV0nLFxuICAgICAgICAgICAgZ29vZFNjaGVtYXRpYzogJ1tGdWxsIENsYXVzZV0gXHUyNTAwXHUyNTAwIFsgOyBdIFx1MjUwMFx1MjUwMCBbRnVsbCBDbGF1c2VdJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHMyOiB7XG4gICAgICAgIGlkOiAnczInLFxuICAgICAgICBleHBlY3RlZDogJ2VtZGFzaCcsXG4gICAgICAgIG1hZ25pZmllckhpbnQ6ICdJbnRlcnJ1cHRpbmcgZWRpdG9yaWFsIGFzaWRlIG1pZC1zZW50ZW5jZSBcdTIxOTIgRW0tRGFzaCAoXHUyMDE0KScsXG4gICAgICAgIHNob3J0RGlhZ3JhbXM6IHtcbiAgICAgICAgICBzZW1pY29sb246IHtcbiAgICAgICAgICAgIGhlYWRsaW5lOiAnU2VtaWNvbG9uIHNob3J0ISBcImEgbWlzdGFrZSB0aGF0IGNvc3QuLi5cIiBpcyBhIG5vdW4gcGhyYXNlLCBub3QgYW4gaW5kZXBlbmRlbnQgY2xhdXNlLicsXG4gICAgICAgICAgICBiYWRTY2hlbWF0aWM6ICdbQ2xhdXNlXSBcdTI3MTUgWyA7IF0gXHUyNzE1IFtOb3VuIEZyYWdtZW50XScsXG4gICAgICAgICAgICBnb29kU2NoZW1hdGljOiAnW0NsYXVzZV0gXHUyNTAwXHUyNTAwIFsgXHUyMDE0IF0gXHUyNTAwXHUyNTAwIFtBc2lkZV0gXHUyNTAwXHUyNTAwIFsgXHUyMDE0IF0gXHUyNTAwXHUyNTAwIFtDb250aW51YXRpb25dJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGNvbG9uOiB7XG4gICAgICAgICAgICBoZWFkbGluZTogJ1RoaXMgZWRpdG9yaWFsIHJlbWFyayBpbnRlcnJ1cHRzIHRoZSBzZW50ZW5jZSBiZWZvcmUgXCJ5ZXQgc3RpbGwgY2hhcnRlZFwiXHUyMDE0dXNlIEVtLURhc2hlcyEnLFxuICAgICAgICAgICAgYmFkU2NoZW1hdGljOiAnW0NsYXVzZV0gXHUyNzE1IFsgOiBdIFx1MjcxNSBbTWlkLVNlbnRlbmNlIEFzaWRlXScsXG4gICAgICAgICAgICBnb29kU2NoZW1hdGljOiAnW0NsYXVzZV0gXHUyNTAwXHUyNTAwIFsgXHUyMDE0IF0gXHUyNTAwXHUyNTAwIFtBc2lkZV0gXHUyNTAwXHUyNTAwIFsgXHUyMDE0IF0gXHUyNTAwXHUyNTAwIFtDb250aW51YXRpb25dJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHMzOiB7XG4gICAgICAgIGlkOiAnczMnLFxuICAgICAgICBleHBlY3RlZDogJ2VtZGFzaCcsXG4gICAgICAgIG1hZ25pZmllckhpbnQ6ICdDbG9zaW5nIHRoZSBwYWlyZWQgZW0tZGFzaCBhc2lkZSBiZWZvcmUgXCJ5ZXQgc3RpbGwgY2hhcnRlZFwiIFx1MjE5MiBFbS1EYXNoIChcdTIwMTQpJyxcbiAgICAgICAgc2hvcnREaWFncmFtczoge1xuICAgICAgICAgIHNlbWljb2xvbjoge1xuICAgICAgICAgICAgaGVhZGxpbmU6ICdTZW1pY29sb24gc2hvcnQhIFwieWV0IHN0aWxsIGNoYXJ0ZWQgdGhlIGNvdmVcIiBoYXMgbm8gc3ViamVjdFx1MjAxNGNsb3NlIHRoZSBFbS1EYXNoIHBhaXIhJyxcbiAgICAgICAgICAgIGJhZFNjaGVtYXRpYzogJ1tBc2lkZV0gXHUyNzE1IFsgOyBdIFx1MjcxNSBbVmVyYiBQaHJhc2VdJyxcbiAgICAgICAgICAgIGdvb2RTY2hlbWF0aWM6ICdbQ2xhdXNlXSBcdTI1MDBcdTI1MDAgWyBcdTIwMTQgXSBcdTI1MDBcdTI1MDAgW0FzaWRlXSBcdTI1MDBcdTI1MDAgWyBcdTIwMTQgXSBcdTI1MDBcdTI1MDAgW1ZlcmIgUGhyYXNlXScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBjb2xvbjoge1xuICAgICAgICAgICAgaGVhZGxpbmU6ICdDb2xvbiBzaG9ydCEgTmV2ZXIgcGxhY2UgYSBjb2xvbiBiZWZvcmUgXCJ5ZXRcIiBvciBhbiBpbmNvbXBsZXRlIHZlcmIgcGhyYXNlLicsXG4gICAgICAgICAgICBiYWRTY2hlbWF0aWM6ICdbQXNpZGVdIFx1MjcxNSBbIDogXSBcdTI3MTUgW3lldCBWZXJiIFBocmFzZV0nLFxuICAgICAgICAgICAgZ29vZFNjaGVtYXRpYzogJ1tDbGF1c2VdIFx1MjUwMFx1MjUwMCBbIFx1MjAxNCBdIFx1MjUwMFx1MjUwMCBbQXNpZGVdIFx1MjUwMFx1MjUwMCBbIFx1MjAxNCBdIFx1MjUwMFx1MjUwMCBbVmVyYiBQaHJhc2VdJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdtcy02JyxcbiAgICBmb2xpbzogJ0ZPTElPIFZJJyxcbiAgICB0aXRsZTogXCJUaGUgQXJjaGl2aXN0J3MgUHJvb2ZcIixcbiAgICBpbmtFbmFibGVkOiB0cnVlLFxuICAgIGlua0ludGVydmFsU2VjOiA4LjUsXG4gICAgYmFzZVJld2FyZDogMjcwLFxuICAgIHNlZ21lbnRzOiBbXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJ1RoZSB2YXVsdCBkZW1hbmRlZCBzdHJpY3QgcHJvdG9jb2wnLCBjbGF1c2VLaW5kOiAnaW5kZXBlbmRlbnQnIH0sXG4gICAgICB7IHR5cGU6ICdzb2NrZXQnLCBzb2NrZXRJZDogJ3MxJyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcgY290dG9uIGdsb3ZlcywgbG93IGxhbXBzLCBhbmQgc2lsZW50IGZvb3RzdGVwcy4gJywgY2xhdXNlS2luZDogJ2xpc3QnIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJ09uZSBmb2xpbyBsYXkgdW5zZWFsZWQgb24gdGhlIHNsYXRlIGRlc2snLCBjbGF1c2VLaW5kOiAnaW5kZXBlbmRlbnQnIH0sXG4gICAgICB7IHR5cGU6ICdzb2NrZXQnLCBzb2NrZXRJZDogJ3MyJyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcgc29tZW9uZSBoYWQgYWxyZWFkeSBicm9rZW4gdGhlIHdheC4gJywgY2xhdXNlS2luZDogJ2luZGVwZW5kZW50JyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICdUaGUgY3VscHJpdCBsZWZ0IG9ubHkgYSBjbHVlJywgY2xhdXNlS2luZDogJ2luZGVwZW5kZW50JyB9LFxuICAgICAgeyB0eXBlOiAnc29ja2V0Jywgc29ja2V0SWQ6ICdzMycgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnIGEgc2luZ2xlIGJyYXNzIHNlbWljb2xvbiBnbGVhbWluZyBpbiB0aGUgZHVzdC4nLCBjbGF1c2VLaW5kOiAnYXNpZGUnIH0sXG4gICAgXSxcbiAgICBzb2NrZXRzOiB7XG4gICAgICBzMToge1xuICAgICAgICBpZDogJ3MxJyxcbiAgICAgICAgZXhwZWN0ZWQ6ICdjb2xvbicsXG4gICAgICAgIG1hZ25pZmllckhpbnQ6ICdGdWxsIGNsYXVzZSBpbnRyb2R1Y2luZyBhIDMtaXRlbSBwcm90b2NvbCBsaXN0IFx1MjE5MiBDb2xvbiAoOiknLFxuICAgICAgICBzaG9ydERpYWdyYW1zOiB7XG4gICAgICAgICAgc2VtaWNvbG9uOiB7XG4gICAgICAgICAgICBoZWFkbGluZTogJ1NlbWljb2xvbiBzaG9ydCEgXCJjb3R0b24gZ2xvdmVzLCBsb3cgbGFtcHMuLi5cIiBpcyBhIGxpc3QsIG5vdCBhIGZ1bGwgY2xhdXNlLicsXG4gICAgICAgICAgICBiYWRTY2hlbWF0aWM6ICdbRnVsbCBDbGF1c2VdIFx1MjcxNSBbIDsgXSBcdTI3MTUgW0xpc3RdJyxcbiAgICAgICAgICAgIGdvb2RTY2hlbWF0aWM6ICdbRnVsbCBDbGF1c2VdIFx1MjUwMFx1MjUwMCBbIDogXSBcdTI1MDBcdTI1MDAgW0xpc3RdJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGVtZGFzaDoge1xuICAgICAgICAgICAgaGVhZGxpbmU6ICdGb3JtYWwgcHJvdG9jb2wgZm9sbG93ZWQgYnkgYW4gZXhhY3QgdGhyZWUtaXRlbSBsaXN0IGNhbGxzIGZvciBhIENvbG9uIScsXG4gICAgICAgICAgICBiYWRTY2hlbWF0aWM6ICdbU3RyaWN0IFByb3RvY29sXSBcdTI3MTUgWyBcdTIwMTQgXSBcdTI3MTUgW0xpc3RdJyxcbiAgICAgICAgICAgIGdvb2RTY2hlbWF0aWM6ICdbRnVsbCBDbGF1c2VdIFx1MjUwMFx1MjUwMCBbIDogXSBcdTI1MDBcdTI1MDAgW0xpc3RdJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHMyOiB7XG4gICAgICAgIGlkOiAnczInLFxuICAgICAgICBleHBlY3RlZDogJ3NlbWljb2xvbicsXG4gICAgICAgIG1hZ25pZmllckhpbnQ6ICdUd28gdGVuc2UsIGNsb3NlbHkgY29ubmVjdGVkIGZ1bGwgY2xhdXNlcyBcdTIxOTIgU2VtaWNvbG9uICg7KScsXG4gICAgICAgIHNob3J0RGlhZ3JhbXM6IHtcbiAgICAgICAgICBjb2xvbjoge1xuICAgICAgICAgICAgaGVhZGxpbmU6ICdUaGVzZSBhcmUgdHdvIGluZGVwZW5kZW50IG9ic2VydmF0aW9uc1x1MjAxNGNvdXBsZSB0aGVtIHdpdGggYSBTZW1pY29sb24hJyxcbiAgICAgICAgICAgIGJhZFNjaGVtYXRpYzogJ1tPYnNlcnZhdGlvbiBBXSBcdTI3MTUgWyA6IF0gXHUyNzE1IFtPYnNlcnZhdGlvbiBCXScsXG4gICAgICAgICAgICBnb29kU2NoZW1hdGljOiAnW0Z1bGwgQ2xhdXNlXSBcdTI1MDBcdTI1MDAgWyA7IF0gXHUyNTAwXHUyNTAwIFtGdWxsIENsYXVzZV0nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgZW1kYXNoOiB7XG4gICAgICAgICAgICBoZWFkbGluZTogJ0xpbmsgdHdvIGJhbGFuY2VkIGluZGVwZW5kZW50IGNsYXVzZXMgY2xlYW5seSB1c2luZyB0aGUgU2VtaWNvbG9uIENvdXBsZXIhJyxcbiAgICAgICAgICAgIGJhZFNjaGVtYXRpYzogJ1tGdWxsIENsYXVzZV0gXHUyNzE1IFsgXHUyMDE0IF0gXHUyNzE1IFtGdWxsIENsYXVzZV0nLFxuICAgICAgICAgICAgZ29vZFNjaGVtYXRpYzogJ1tGdWxsIENsYXVzZV0gXHUyNTAwXHUyNTAwIFsgOyBdIFx1MjUwMFx1MjUwMCBbRnVsbCBDbGF1c2VdJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHMzOiB7XG4gICAgICAgIGlkOiAnczMnLFxuICAgICAgICBleHBlY3RlZDogJ2VtZGFzaCcsXG4gICAgICAgIG1hZ25pZmllckhpbnQ6ICdEcmFtYXRpYyBteXN0ZXJ5IHJldmVhbCBvZiBhIHNpbmdsZSBzdHJpa2luZyBvYmplY3QgXHUyMTkyIEVtLURhc2ggKFx1MjAxNCknLFxuICAgICAgICBzaG9ydERpYWdyYW1zOiB7XG4gICAgICAgICAgc2VtaWNvbG9uOiB7XG4gICAgICAgICAgICBoZWFkbGluZTogJ1NlbWljb2xvbiBzaG9ydCEgXCJhIHNpbmdsZSBicmFzcyBzZW1pY29sb24uLi5cIiBoYXMgbm8gdmVyYlx1MjAxNGl0IGlzIGEgZnJhZ21lbnQhJyxcbiAgICAgICAgICAgIGJhZFNjaGVtYXRpYzogJ1tGdWxsIENsYXVzZV0gXHUyNzE1IFsgOyBdIFx1MjcxNSBbTm91biBGcmFnbWVudF0nLFxuICAgICAgICAgICAgZ29vZFNjaGVtYXRpYzogJ1tGdWxsIENsYXVzZV0gXHUyNTAwXHUyNTAwIFsgXHUyMDE0IF0gXHUyNTAwXHUyNTAwIFtEcmFtYXRpYyBSZXZlYWxdJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGNvbG9uOiB7XG4gICAgICAgICAgICBoZWFkbGluZTogJ0dpdmUgdGhpcyBkcmFtYXRpYyBteXN0ZXJ5IHJldmVhbCBhIHNoYXJwIHBhdXNlIHdpdGggdGhlIEVtLURhc2ghJyxcbiAgICAgICAgICAgIGJhZFNjaGVtYXRpYzogJ1tPbmx5IGEgQ2x1ZV0gXHUyNzE1IFsgOiBdIFx1MjcxNSBbQ2xpZmZoYW5nZXIgVHdpc3RdJyxcbiAgICAgICAgICAgIGdvb2RTY2hlbWF0aWM6ICdbRnVsbCBDbGF1c2VdIFx1MjUwMFx1MjUwMCBbIFx1MjAxNCBdIFx1MjUwMFx1MjUwMCBbRHJhbWF0aWMgUmV2ZWFsXScsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbXMtNycsXG4gICAgZm9saW86ICdGT0xJTyBWSUknLFxuICAgIHRpdGxlOiAnR3JhbmQgRm91bmRyeSBNYW5pZmVzdG8nLFxuICAgIGlua0VuYWJsZWQ6IHRydWUsXG4gICAgaW5rSW50ZXJ2YWxTZWM6IDgsXG4gICAgYmFzZVJld2FyZDogMzIwLFxuICAgIHNlZ21lbnRzOiBbXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJ0dyZWF0IHByb3NlIHJlbGllcyBvbiBvbmUgcnVsZScsIGNsYXVzZUtpbmQ6ICdpbmRlcGVuZGVudCcgfSxcbiAgICAgIHsgdHlwZTogJ3NvY2tldCcsIHNvY2tldElkOiAnczEnIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJyBldmVyeSBtYXJrIG11c3QgY2FycnkgZXhhY3Qgdm9sdGFnZS4gJywgY2xhdXNlS2luZDogJ2V4cGxhbmF0aW9uJyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICdBIGNhcmVsZXNzIGNvbW1hIHdlYWtlbnMgdGhlIGJyaWRnZScsIGNsYXVzZUtpbmQ6ICdpbmRlcGVuZGVudCcgfSxcbiAgICAgIHsgdHlwZTogJ3NvY2tldCcsIHNvY2tldElkOiAnczInIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJyBhIGZvcmdlZCBicmFzcyBjb3VwbGVyIGhvbGRzIGZhc3QuICcsIGNsYXVzZUtpbmQ6ICdpbmRlcGVuZGVudCcgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnTWFzdGVyIHR5cG9ncmFwaGVycycsIGNsYXVzZUtpbmQ6ICdmcmFnbWVudCcgfSxcbiAgICAgIHsgdHlwZTogJ3NvY2tldCcsIHNvY2tldElkOiAnczMnIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJyBhcm1lZCB3aXRoIHN0ZWFkeSBoYW5kcyBhbmQgc2hhcnAgZXllcycsIGNsYXVzZUtpbmQ6ICdhc2lkZScgfSxcbiAgICAgIHsgdHlwZTogJ3NvY2tldCcsIHNvY2tldElkOiAnczQnIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJyB0dXJuIHJhdyBjbGF1c2VzIGludG8gbGl2aW5nIGxpZ2h0LicsIGNsYXVzZUtpbmQ6ICdmcmFnbWVudCcgfSxcbiAgICBdLFxuICAgIHNvY2tldHM6IHtcbiAgICAgIHMxOiB7XG4gICAgICAgIGlkOiAnczEnLFxuICAgICAgICBleHBlY3RlZDogJ2NvbG9uJyxcbiAgICAgICAgbWFnbmlmaWVySGludDogJ0Z1bGwgY2xhdXNlIChcInJlbGllcyBvbiBvbmUgcnVsZVwiKSBkaXJlY3RseSBpbnRyb2R1Y2luZyB0aGF0IHJ1bGUgXHUyMTkyIENvbG9uICg6KScsXG4gICAgICAgIHNob3J0RGlhZ3JhbXM6IHtcbiAgICAgICAgICBzZW1pY29sb246IHtcbiAgICAgICAgICAgIGhlYWRsaW5lOiAnVGhlIHNlY29uZCBjbGF1c2UgZXhwbGljaXRseSBkZWZpbmVzIFwib25lIHJ1bGVcIlx1MjAxNHNwb3RsaWdodCBpdCB3aXRoIGEgQ29sb24hJyxcbiAgICAgICAgICAgIGJhZFNjaGVtYXRpYzogJ1tPbmUgUnVsZV0gXHUyNzE1IFsgOyBdIFx1MjcxNSBbVGhlIFJ1bGVdJyxcbiAgICAgICAgICAgIGdvb2RTY2hlbWF0aWM6ICdbRnVsbCBDbGF1c2VdIFx1MjUwMFx1MjUwMCBbIDogXSBcdTI1MDBcdTI1MDAgW0V4cGxhbmF0aW9uXScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBlbWRhc2g6IHtcbiAgICAgICAgICAgIGhlYWRsaW5lOiAnU3RhdGluZyBhIGZvcm1hbCBydWxlIGFmdGVyIGEgZnVsbCBjbGF1c2UgY2FsbHMgZm9yIHRoZSBDb2xvbiBTcG90bGlnaHQhJyxcbiAgICAgICAgICAgIGJhZFNjaGVtYXRpYzogJ1tPbmUgUnVsZV0gXHUyNzE1IFsgXHUyMDE0IF0gXHUyNzE1IFtGb3JtYWwgUnVsZV0nLFxuICAgICAgICAgICAgZ29vZFNjaGVtYXRpYzogJ1tGdWxsIENsYXVzZV0gXHUyNTAwXHUyNTAwIFsgOiBdIFx1MjUwMFx1MjUwMCBbRXhwbGFuYXRpb25dJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHMyOiB7XG4gICAgICAgIGlkOiAnczInLFxuICAgICAgICBleHBlY3RlZDogJ3NlbWljb2xvbicsXG4gICAgICAgIG1hZ25pZmllckhpbnQ6ICdUd28gcGFyYWxsZWwsIGJhbGFuY2VkIGluZGVwZW5kZW50IGNsYXVzZXMgaW4gY29udHJhc3QgXHUyMTkyIFNlbWljb2xvbiAoOyknLFxuICAgICAgICBzaG9ydERpYWdyYW1zOiB7XG4gICAgICAgICAgY29sb246IHtcbiAgICAgICAgICAgIGhlYWRsaW5lOiAnQ29sb24gc2hvcnQhIFRoZXNlIHR3byBwYXJhbGxlbCBmdWxsIGNsYXVzZXMgY29udHJhc3QgZWFjaCBvdGhlclx1MjAxNHVzZSBhIFNlbWljb2xvbiEnLFxuICAgICAgICAgICAgYmFkU2NoZW1hdGljOiAnW1dlYWtlbnNdIFx1MjcxNSBbIDogXSBcdTI3MTUgW0hvbGRzIEZhc3RdJyxcbiAgICAgICAgICAgIGdvb2RTY2hlbWF0aWM6ICdbRnVsbCBDbGF1c2VdIFx1MjUwMFx1MjUwMCBbIDsgXSBcdTI1MDBcdTI1MDAgW0NvbnRyYXN0aW5nIEZ1bGwgQ2xhdXNlXScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBlbWRhc2g6IHtcbiAgICAgICAgICAgIGhlYWRsaW5lOiAnUGFyYWxsZWwgYmFsYW5jZWQgY2xhdXNlcyBiZWxvbmcgdG9nZXRoZXIgd2l0aCBhIFNlbWljb2xvbiBDb3VwbGVyIScsXG4gICAgICAgICAgICBiYWRTY2hlbWF0aWM6ICdbQ2xhdXNlIEFdIFx1MjcxNSBbIFx1MjAxNCBdIFx1MjcxNSBbQmFsYW5jZWQgQ2xhdXNlIEJdJyxcbiAgICAgICAgICAgIGdvb2RTY2hlbWF0aWM6ICdbRnVsbCBDbGF1c2VdIFx1MjUwMFx1MjUwMCBbIDsgXSBcdTI1MDBcdTI1MDAgW0Z1bGwgQ2xhdXNlXScsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICBzMzoge1xuICAgICAgICBpZDogJ3MzJyxcbiAgICAgICAgZXhwZWN0ZWQ6ICdlbWRhc2gnLFxuICAgICAgICBtYWduaWZpZXJIaW50OiAnT3BlbmluZyBhIG1pZC1zZW50ZW5jZSBhc2lkZSByaWdodCBhZnRlciB0aGUgc3ViamVjdCBcIk1hc3RlciB0eXBvZ3JhcGhlcnNcIiBcdTIxOTIgRW0tRGFzaCAoXHUyMDE0KScsXG4gICAgICAgIHNob3J0RGlhZ3JhbXM6IHtcbiAgICAgICAgICBjb2xvbjoge1xuICAgICAgICAgICAgaGVhZGxpbmU6ICdDb2xvbiBzaG9ydCEgXCJNYXN0ZXIgdHlwb2dyYXBoZXJzXCIgaXMgb25seSBhIHN1YmplY3QgZnJhZ21lbnRcdTIwMTRuZXZlciB1c2UgYSBjb2xvbiEnLFxuICAgICAgICAgICAgYmFkU2NoZW1hdGljOiAnW1N1YmplY3QgRnJhZ21lbnRdIFx1MjcxNSBbIDogXScsXG4gICAgICAgICAgICBnb29kU2NoZW1hdGljOiAnW1N1YmplY3RdIFx1MjUwMFx1MjUwMCBbIFx1MjAxNCBdIFx1MjUwMFx1MjUwMCBbQXNpZGVdIFx1MjUwMFx1MjUwMCBbIFx1MjAxNCBdIFx1MjUwMFx1MjUwMCBbVmVyYl0nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgc2VtaWNvbG9uOiB7XG4gICAgICAgICAgICBoZWFkbGluZTogJ1NlbWljb2xvbiBzaG9ydCEgXCJNYXN0ZXIgdHlwb2dyYXBoZXJzXCIgaXMgbm90IGEgY29tcGxldGUgY2xhdXNlLicsXG4gICAgICAgICAgICBiYWRTY2hlbWF0aWM6ICdbRnJhZ21lbnRdIFx1MjcxNSBbIDsgXSBcdTI3MTUgW0FzaWRlXScsXG4gICAgICAgICAgICBnb29kU2NoZW1hdGljOiAnW1N1YmplY3RdIFx1MjUwMFx1MjUwMCBbIFx1MjAxNCBdIFx1MjUwMFx1MjUwMCBbQXNpZGVdIFx1MjUwMFx1MjUwMCBbIFx1MjAxNCBdIFx1MjUwMFx1MjUwMCBbVmVyYl0nLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAgczQ6IHtcbiAgICAgICAgaWQ6ICdzNCcsXG4gICAgICAgIGV4cGVjdGVkOiAnZW1kYXNoJyxcbiAgICAgICAgbWFnbmlmaWVySGludDogJ0Nsb3NpbmcgdGhlIHBhaXJlZCBhc2lkZSBiZWZvcmUgdGhlIG1haW4gdmVyYiBcInR1cm4gcmF3IGNsYXVzZXMuLi5cIiBcdTIxOTIgRW0tRGFzaCAoXHUyMDE0KScsXG4gICAgICAgIHNob3J0RGlhZ3JhbXM6IHtcbiAgICAgICAgICBjb2xvbjoge1xuICAgICAgICAgICAgaGVhZGxpbmU6ICdDb2xvbiBzaG9ydCEgTmV2ZXIgcGxhY2UgYSBjb2xvbiBkaXJlY3RseSBiZWZvcmUgdGhlIG1haW4gdmVyYiBcInR1cm5cIiEnLFxuICAgICAgICAgICAgYmFkU2NoZW1hdGljOiAnW0FzaWRlXSBcdTI3MTUgWyA6IF0gXHUyNzE1IFtWZXJiIFwidHVybi4uLlwiXScsXG4gICAgICAgICAgICBnb29kU2NoZW1hdGljOiAnW1N1YmplY3RdIFx1MjUwMFx1MjUwMCBbIFx1MjAxNCBdIFx1MjUwMFx1MjUwMCBbQXNpZGVdIFx1MjUwMFx1MjUwMCBbIFx1MjAxNCBdIFx1MjUwMFx1MjUwMCBbVmVyYl0nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgc2VtaWNvbG9uOiB7XG4gICAgICAgICAgICBoZWFkbGluZTogJ1NlbWljb2xvbiBzaG9ydCEgXCJ0dXJuIHJhdyBjbGF1c2VzIGludG8gbGl2aW5nIGxpZ2h0XCIgaGFzIG5vIHN1YmplY3RcdTIwMTRjbG9zZSB0aGUgRW0tRGFzaCEnLFxuICAgICAgICAgICAgYmFkU2NoZW1hdGljOiAnW0FzaWRlXSBcdTI3MTUgWyA7IF0gXHUyNzE1IFtWZXJiIFBocmFzZV0nLFxuICAgICAgICAgICAgZ29vZFNjaGVtYXRpYzogJ1tTdWJqZWN0XSBcdTI1MDBcdTI1MDAgWyBcdTIwMTQgXSBcdTI1MDBcdTI1MDAgW0FzaWRlXSBcdTI1MDBcdTI1MDAgWyBcdTIwMTQgXSBcdTI1MDBcdTI1MDAgW1ZlcmJdJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICB9LFxuICB9LFxuXTtcbiIsICJpbXBvcnQgdHlwZSB7IFVwZ3JhZGVEZWYgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBCUkFTU19VUEdSQURFUzogVXBncmFkZURlZltdID0gW1xuICB7XG4gICAgaWQ6ICdpbnN1bGF0ZWQnLFxuICAgIG5hbWU6ICdJbnN1bGF0ZWQgQ291cGxlcicsXG4gICAgbWF4TGV2ZWw6IDMsXG4gICAgY29zdHM6IFsxMjAsIDIyMCwgMzQwXSxcbiAgICBkZXNjcmlwdGlvbnM6IFtcbiAgICAgICdBYnNvcmJzIDEgY2lyY3VpdCBzaG9ydCBwZXIgbWFudXNjcmlwdCB3aXRob3V0IGJyZWFraW5nIHlvdXIgc3RyZWFrLicsXG4gICAgICAnQWJzb3JicyAyIGNpcmN1aXQgc2hvcnRzIHBlciBtYW51c2NyaXB0IHdpdGggaW5zdGFudCByZWNvdmVyeS4nLFxuICAgICAgJ0Fic29yYnMgMyBjaXJjdWl0IHNob3J0cyBwZXIgbWFudXNjcmlwdFx1MjAxNGZ1bGwgc3VyZ2UgaW1tdW5pdHkuJyxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyZXBlbGxlbnQnLFxuICAgIG5hbWU6ICdJbmsgUmVwZWxsZW50JyxcbiAgICBtYXhMZXZlbDogMyxcbiAgICBjb3N0czogWzEwMCwgMTkwLCAzMDBdLFxuICAgIGRlc2NyaXB0aW9uczogW1xuICAgICAgJ1Nocmlua3Mgc3BpbGxlZCBpbmsgYmxvdGNoZXMgYnkgMjUlIGFuZCBzbG93cyBpbmsgZHJpcHMuJyxcbiAgICAgICdTaHJpbmtzIGluayBibG90Y2hlcyBieSA0NSVcdTIwMTRvbmUgcXVpY2sgdGFwIHdpcGVzIGFueSBzcGlsbC4nLFxuICAgICAgJ0NvYXRzIHRoZSBkcmFmdGluZyBzbGF0ZTogNjUlIHNtYWxsZXIgYmxvdGNoZXMgYW5kIHJhcmUgc3BpbGxzLicsXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWFnbmlmaWVyJyxcbiAgICBuYW1lOiAnUHJlY2lzaW9uIE1hZ25pZmllcicsXG4gICAgbWF4TGV2ZWw6IDMsXG4gICAgY29zdHM6IFsxMTAsIDIxMCwgMzIwXSxcbiAgICBkZXNjcmlwdGlvbnM6IFtcbiAgICAgICdVbmRlcmxpbmVzIGZ1bGwgY2xhdXNlcyBpbiBnb2xkIGFuZCBmcmFnbWVudHMvYXNpZGVzIGluIGN5YW4uJyxcbiAgICAgICdBZGRzIGlubGluZSBbRlVMTCBDTEFVU0VdIGFuZCBbQVNJREUvTElTVF0gY2lyY3VpdCBiYWRnZXMuJyxcbiAgICAgICdSZXZlYWxzIGEgbGl2ZSBjbGF1c2UtY2lyY3VpdCBzY2hlbWF0aWMgaGludCBmb3IgdGhlIGFjdGl2ZSBzb2NrZXQuJyxcbiAgICBdLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHR5cGUgeyBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdjbGF1c2VfY2lyY3VpdF9mb3JnZV92MSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdFN0cmVhazogMCxcbiAgbWFudXNjcmlwdHNNYXN0ZXJlZDogMCxcbn07XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkUmVjb3JkcygpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+IHwgbnVsbD4oU0FWRV9LRVksIG51bGwpO1xuICAgIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSB7XG4gICAgICByZXR1cm4geyAuLi5ERUZBVUxUX1NBVkUgfTtcbiAgICB9XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXcuaGlnaFNjb3JlKSA/IE1hdGgubWF4KDAsIE51bWJlcihyYXcuaGlnaFNjb3JlKSkgOiAwLFxuICAgICAgYmVzdFN0cmVhazogTnVtYmVyLmlzRmluaXRlKHJhdy5iZXN0U3RyZWFrKSA/IE1hdGgubWF4KDAsIE51bWJlcihyYXcuYmVzdFN0cmVhaykpIDogMCxcbiAgICAgIG1hbnVzY3JpcHRzTWFzdGVyZWQ6IE51bWJlci5pc0Zpbml0ZShyYXcubWFudXNjcmlwdHNNYXN0ZXJlZClcbiAgICAgICAgPyBNYXRoLm1heCgwLCBOdW1iZXIocmF3Lm1hbnVzY3JpcHRzTWFzdGVyZWQpKVxuICAgICAgICA6IDAsXG4gICAgfTtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIHsgLi4uREVGQVVMVF9TQVZFIH07XG4gIH1cbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVSZWNvcmRzKGRhdGE6IFNhdmVEYXRhKTogUHJvbWlzZTx2b2lkPiB7XG4gIHRyeSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKGRhdGEuaGlnaFNjb3JlKSksXG4gICAgICBiZXN0U3RyZWFrOiBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKGRhdGEuYmVzdFN0cmVhaykpLFxuICAgICAgbWFudXNjcmlwdHNNYXN0ZXJlZDogTWF0aC5tYXgoMCwgTWF0aC5yb3VuZChkYXRhLm1hbnVzY3JpcHRzTWFzdGVyZWQpKSxcbiAgICB9KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIHN0b3JhZ2UgZXJyb3JzIGluIHJlc3RyaWN0ZWQgZW52aXJvbm1lbnRzXG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGJpbmRBdXRvU2F2ZShnZXRTbmFwc2hvdDogKCkgPT4gU2F2ZURhdGEpOiAoKSA9PiB2b2lkIHtcbiAgcmV0dXJuIHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgKCkgPT4gKHtcbiAgICAgIFtTQVZFX0tFWV06IGdldFNuYXBzaG90KCksXG4gICAgfSksXG4gICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9LFxuICApO1xufVxuIiwgImltcG9ydCB7IE1BTlVTQ1JJUFRTIH0gZnJvbSAnLi9kYXRhL21hbnVzY3JpcHRzJztcbmltcG9ydCB7IEJSQVNTX1VQR1JBREVTIH0gZnJvbSAnLi9kYXRhL3VwZ3JhZGVzJztcbmltcG9ydCB7IFdvcmtzaG9wQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFdvcmtzaG9wQ2FudmFzUmVuZGVyZXIgfSBmcm9tICcuL2NhbnZhc1JlbmRlcmVyJztcbmltcG9ydCB7IGJpbmRBdXRvU2F2ZSwgbG9hZFJlY29yZHMsIHNhdmVSZWNvcmRzIH0gZnJvbSAnLi9zdG9yYWdlJztcbmltcG9ydCB0eXBlIHtcbiAgR2FtZUhhbmRsZSxcbiAgR2FtZVNjcmVlbixcbiAgSW5rQmxvdCxcbiAgTWFudXNjcmlwdCxcbiAgUHVuY3R1YXRpb25UeXBlLFxuICBTYXZlRGF0YSxcbiAgU2hvcnRSdWxlSW5mbyxcbiAgVXBncmFkZUlkLFxuICBVcGdyYWRlTGV2ZWxzLFxufSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgR0xZUEhfTUFQOiBSZWNvcmQ8UHVuY3R1YXRpb25UeXBlLCBzdHJpbmc+ID0ge1xuICBzZW1pY29sb246ICc7JyxcbiAgY29sb246ICc6JyxcbiAgZW1kYXNoOiAnXHUyMDE0Jyxcbn07XG5cbmNvbnN0IFRPT0xfT1JERVI6IFB1bmN0dWF0aW9uVHlwZVtdID0gWydzZW1pY29sb24nLCAnY29sb24nLCAnZW1kYXNoJ107XG5cbmV4cG9ydCBjbGFzcyBDbGF1c2VDaXJjdWl0R2FtZSB7XG4gIHByaXZhdGUgcmVuZGVyZXI6IFdvcmtzaG9wQ2FudmFzUmVuZGVyZXI7XG4gIHByaXZhdGUgYXVkaW86IFdvcmtzaG9wQXVkaW87XG5cbiAgLy8gQ29yZSBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgYmVzdFN0cmVhayA9IDA7XG4gIHByaXZhdGUgbWFudXNjcmlwdEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBzZWxlY3RlZFRvb2w6IFB1bmN0dWF0aW9uVHlwZSA9ICdzZW1pY29sb24nO1xuICBwcml2YXRlIGFjdGl2ZVNvY2tldElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBmaWxsZWRTb2NrZXRzOiBSZWNvcmQ8c3RyaW5nLCBQdW5jdHVhdGlvblR5cGU+ID0ge307XG4gIHByaXZhdGUgdXBncmFkZXM6IFVwZ3JhZGVMZXZlbHMgPSB7IGluc3VsYXRlZDogMCwgcmVwZWxsZW50OiAwLCBtYWduaWZpZXI6IDAgfTtcbiAgcHJpdmF0ZSBpbnN1bGF0b3JDaGFyZ2VzID0gMDtcblxuICBwcml2YXRlIGF0dGVtcHRzID0gMDtcbiAgcHJpdmF0ZSBjb3JyZWN0Q291bnQgPSAwO1xuICBwcml2YXRlIHJvdW5kUG9pbnRzRWFybmVkID0gMDtcblxuICAvLyBUaW1lcnNcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzaG9ydExvY2tTZWMgPSAwO1xuICBwcml2YXRlIHNob3J0QmFubmVyU2VjID0gMDtcbiAgcHJpdmF0ZSBjbGVhckRlbGF5U2VjID0gMDtcbiAgcHJpdmF0ZSBpbmtTcGF3blRpbWVyID0gMDtcbiAgcHJpdmF0ZSBuZXh0SW5rSWQgPSAxO1xuICBwcml2YXRlIGlua0Jsb3RzOiBJbmtCbG90W10gPSBbXTtcblxuICAvLyBHYW1lcGFkIGVkZ2UgZGV0ZWN0aW9uXG4gIHByaXZhdGUgcHJldkdhbWVwYWRCdXR0b25zOiBib29sZWFuW10gPSBbXTtcblxuICAvLyBQZXJzaXN0ZW50IHJlY29yZHNcbiAgcHJpdmF0ZSByZWNvcmRzOiBTYXZlRGF0YSA9IHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGhpZ2hTY29yZTogMCxcbiAgICBiZXN0U3RyZWFrOiAwLFxuICAgIG1hbnVzY3JpcHRzTWFzdGVyZWQ6IDAsXG4gIH07XG4gIHByaXZhdGUgdW5zdWJBdXRvU2F2ZTogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSBodWRCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJhcicpITtcbiAgcHJpdmF0ZSBodWRNYW51c2NyaXB0VmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1tYW51c2NyaXB0LXZhbCcpITtcbiAgcHJpdmF0ZSBodWRQb2ludHNWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXBvaW50cy12YWwnKSE7XG4gIHByaXZhdGUgaHVkU3RyZWFrVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdHJlYWstdmFsJykhO1xuICBwcml2YXRlIGh1ZFNoaWVsZFBpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNoaWVsZC1waWxsJykhO1xuICBwcml2YXRlIGh1ZFNoaWVsZFZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2hpZWxkLXZhbCcpITtcblxuICBwcml2YXRlIHNjcmVlblRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjcmVlbi10aXRsZScpITtcbiAgcHJpdmF0ZSBzY3JlZW5QbGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjcmVlbi1wbGF5JykhO1xuICBwcml2YXRlIHNjcmVlblNob3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NyZWVuLXNob3AnKSE7XG4gIHByaXZhdGUgc2NyZWVuVmljdG9yeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY3JlZW4tdmljdG9yeScpITtcblxuICBwcml2YXRlIHRpdGxlUmVjb3JkcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1yZWNvcmRzJykhO1xuICBwcml2YXRlIHJlY0Jlc3RTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZWMtYmVzdC1zY29yZScpITtcbiAgcHJpdmF0ZSByZWNCZXN0U3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlYy1iZXN0LXN0cmVhaycpITtcblxuICBwcml2YXRlIG1hbnVzY3JpcHRDYXJkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hbnVzY3JpcHQtY2FyZCcpITtcbiAgcHJpdmF0ZSBtc0ZvbGlvID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21zLWZvbGlvJykhO1xuICBwcml2YXRlIG1zVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbXMtdGl0bGUnKSE7XG4gIHByaXZhdGUgbXNTb2NrZXRzTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbXMtc29ja2V0cy1sYWJlbCcpITtcbiAgcHJpdmF0ZSBtc1Byb2dyZXNzRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtcy1wcm9ncmVzcy1maWxsJykhO1xuICBwcml2YXRlIG1hbnVzY3JpcHRQcm9zZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtYW51c2NyaXB0LXByb3NlJykhO1xuICBwcml2YXRlIGlua0xheWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2luay1sYXllcicpITtcbiAgcHJpdmF0ZSBtYWduaWZpZXJIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hZ25pZmllci1oaW50JykhO1xuXG4gIHByaXZhdGUgc2hvcnREaWFncmFtID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Nob3J0LWRpYWdyYW0nKSE7XG4gIHByaXZhdGUgc2hvcnRCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaG9ydC1iYWRnZScpITtcbiAgcHJpdmF0ZSBzaG9ydEhlYWRsaW5lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Nob3J0LWhlYWRsaW5lJykhO1xuICBwcml2YXRlIHNob3J0QmFkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Nob3J0LWJhZCcpITtcbiAgcHJpdmF0ZSBzaG9ydEdvb2QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hvcnQtZ29vZCcpITtcblxuICBwcml2YXRlIHNob3BDbGVhcmVkVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hvcC1jbGVhcmVkLXRpdGxlJykhO1xuICBwcml2YXRlIHNob3BTdW1tYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Nob3Atc3VtbWFyeScpITtcbiAgcHJpdmF0ZSBzaG9wQ2FyZHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hvcC1jYXJkcycpITtcblxuICBwcml2YXRlIHZTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2LXNjb3JlJykhO1xuICBwcml2YXRlIHZBY2N1cmFjeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2LWFjY3VyYWN5JykhO1xuICBwcml2YXRlIHZTdHJlYWsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndi1zdHJlYWsnKSE7XG5cbiAgcHJpdmF0ZSBtb2RhbEd1aWRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWd1aWRlJykhO1xuICBwcml2YXRlIG11dGVJY29uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ211dGUtaWNvbicpITtcbiAgcHJpdmF0ZSBjb250cm9sSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250cm9sLWhpbnQnKSE7XG5cbiAgcHJpdmF0ZSB0b29sQnV0dG9uczogUmVjb3JkPFB1bmN0dWF0aW9uVHlwZSwgSFRNTEJ1dHRvbkVsZW1lbnQ+O1xuXG4gIHByaXZhdGUgbGFzdEZyYW1lTXMgPSAwO1xuICBwcml2YXRlIHJhZklkID0gMDtcblxuICBjb25zdHJ1Y3RvcihyZW5kZXJlcjogV29ya3Nob3BDYW52YXNSZW5kZXJlciwgYXVkaW86IFdvcmtzaG9wQXVkaW8pIHtcbiAgICB0aGlzLnJlbmRlcmVyID0gcmVuZGVyZXI7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuXG4gICAgdGhpcy50b29sQnV0dG9ucyA9IHtcbiAgICAgIHNlbWljb2xvbjogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rvb2wtc2VtaWNvbG9uJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgICBjb2xvbjogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rvb2wtY29sb24nKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICAgIGVtZGFzaDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rvb2wtZW1kYXNoJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgfTtcblxuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMudXBkYXRlRGV2aWNlSGludCgpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5yZWNvcmRzID0gYXdhaXQgbG9hZFJlY29yZHMoKTtcbiAgICB0aGlzLnVwZGF0ZVRpdGxlUmVjb3JkcygpO1xuICAgIHRoaXMubXV0ZUljb24udGV4dENvbnRlbnQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdcdTI3MTUnIDogJ1x1MjY2QSc7XG5cbiAgICB0aGlzLnVuc3ViQXV0b1NhdmUgPSBiaW5kQXV0b1NhdmUoKCkgPT4gKHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMucmVjb3Jkcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgYmVzdFN0cmVhazogTWF0aC5tYXgodGhpcy5yZWNvcmRzLmJlc3RTdHJlYWssIHRoaXMuYmVzdFN0cmVhayksXG4gICAgICBtYW51c2NyaXB0c01hc3RlcmVkOiB0aGlzLnJlY29yZHMubWFudXNjcmlwdHNNYXN0ZXJlZCxcbiAgICB9KSk7XG5cbiAgICB0aGlzLnNldFNjcmVlbigndGl0bGUnKTtcbiAgICB0aGlzLmxhc3RGcmFtZU1zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVEZXZpY2VIaW50KCk6IHZvaWQge1xuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGlmIChpc0NvYXJzZSkge1xuICAgICAgdGhpcy5jb250cm9sSGludC50ZXh0Q29udGVudCA9XG4gICAgICAgICdUYXAgYSBicmFzcyBjb25uZWN0b3IgYmVsb3cgdG8gd2lyZSB0aGUgZ2xvd2luZyBzb2NrZXQuIFRhcCBzcGlsbGVkIGluayB0byB3aXBlIGl0IGNsZWFyLic7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB7XG4gICAgICB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpO1xuICAgICAgdGhpcy5zeW5jQ2FudmFzQW5jaG9ycygpO1xuICAgIH0pO1xuXG4gICAgY29uc3Qgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykhO1xuICAgIHN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2VsZWN0KCk7XG4gICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtbWFudXNjcmlwdCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNlbGVjdCgpO1xuICAgICAgdGhpcy5hZHZhbmNlVG9OZXh0TWFudXNjcmlwdCgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXBsYXknKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZWxlY3QoKTtcbiAgICAgIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLm11dGVJY29uLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHUyNzE1JyA6ICdcdTI2NkEnO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1ndWlkZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNlbGVjdCgpO1xuICAgICAgdGhpcy5tb2RhbEd1aWRlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS1ndWlkZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNlbGVjdCgpO1xuICAgICAgdGhpcy5tb2RhbEd1aWRlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tb2RhbEd1aWRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5tb2RhbEd1aWRlKSB7XG4gICAgICAgIHRoaXMubW9kYWxHdWlkZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEJyYXNzIGNvbm5lY3RvciBidXR0b25zIChjbGljayB0byBpbW1lZGlhdGVseSB3aXJlIGFjdGl2ZSBzb2NrZXQsIG9yIGRyYWcgb250byBhbnkgc29ja2V0KVxuICAgIGZvciAoY29uc3QgdG9vbCBvZiBUT09MX09SREVSKSB7XG4gICAgICBjb25zdCBidG4gPSB0aGlzLnRvb2xCdXR0b25zW3Rvb2xdO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc2hvcnRMb2NrU2VjID4gMCB8fCB0aGlzLmNsZWFyRGVsYXlTZWMgPiAwKSByZXR1cm47XG4gICAgICAgIHRoaXMuc2VsZWN0VG9vbCh0b29sKTtcbiAgICAgICAgaWYgKHRoaXMuYWN0aXZlU29ja2V0SWQpIHtcbiAgICAgICAgICB0aGlzLmF0dGVtcHRTbG90KHRoaXMuYWN0aXZlU29ja2V0SWQsIHRvb2wpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2RyYWdzdGFydCcsIChlKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zZWxlY3RUb29sKHRvb2wpO1xuICAgICAgICBlLmRhdGFUcmFuc2Zlcj8uc2V0RGF0YSgndGV4dC9wbGFpbicsIHRvb2wpO1xuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gS2V5Ym9hcmQgY29udHJvbHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoIXRoaXMubW9kYWxHdWlkZS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgICB0aGlzLm1vZGFsR3VpZGUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZWxlY3QoKTtcbiAgICAgICAgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3Nob3AnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNlbGVjdCgpO1xuICAgICAgICB0aGlzLmFkdmFuY2VUb05leHRNYW51c2NyaXB0KCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zaG9ydExvY2tTZWMgPiAwIHx8IHRoaXMuY2xlYXJEZWxheVNlYyA+IDApIHJldHVybjtcblxuICAgICAgaWYgKGUua2V5ID09PSAnMScpIHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnNlbGVjdFRvb2woJ3NlbWljb2xvbicpO1xuICAgICAgICBpZiAodGhpcy5hY3RpdmVTb2NrZXRJZCkgdGhpcy5hdHRlbXB0U2xvdCh0aGlzLmFjdGl2ZVNvY2tldElkLCAnc2VtaWNvbG9uJyk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnMicpIHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnNlbGVjdFRvb2woJ2NvbG9uJyk7XG4gICAgICAgIGlmICh0aGlzLmFjdGl2ZVNvY2tldElkKSB0aGlzLmF0dGVtcHRTbG90KHRoaXMuYWN0aXZlU29ja2V0SWQsICdjb2xvbicpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJzMnKSB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zZWxlY3RUb29sKCdlbWRhc2gnKTtcbiAgICAgICAgaWYgKHRoaXMuYWN0aXZlU29ja2V0SWQpIHRoaXMuYXR0ZW1wdFNsb3QodGhpcy5hY3RpdmVTb2NrZXRJZCwgJ2VtZGFzaCcpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ1RhYicgfHwgZS5rZXkgPT09ICdBcnJvd1JpZ2h0Jykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuY3ljbGVBY3RpdmVTb2NrZXQoMSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0Jykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuY3ljbGVBY3RpdmVTb2NrZXQoLTEpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZCgpOiB2b2lkIHtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWQgPSBwYWRzWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBjb25zdCBwcmVzc2VkID0gKGlkeDogbnVtYmVyKTogYm9vbGVhbiA9PiB7XG4gICAgICBjb25zdCBjdXIgPSBCb29sZWFuKHBhZC5idXR0b25zW2lkeF0/LnByZXNzZWQpO1xuICAgICAgY29uc3QgcHJldiA9IEJvb2xlYW4odGhpcy5wcmV2R2FtZXBhZEJ1dHRvbnNbaWR4XSk7XG4gICAgICByZXR1cm4gY3VyICYmICFwcmV2O1xuICAgIH07XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKHByZXNzZWQoMCkgfHwgcHJlc3NlZCg5KSkpIHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAnc2hvcCcgJiYgcHJlc3NlZCgwKSkge1xuICAgICAgdGhpcy5hZHZhbmNlVG9OZXh0TWFudXNjcmlwdCgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLnNob3J0TG9ja1NlYyA8PSAwICYmIHRoaXMuY2xlYXJEZWxheVNlYyA8PSAwKSB7XG4gICAgICBpZiAocHJlc3NlZCgyKSAmJiB0aGlzLmFjdGl2ZVNvY2tldElkKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0VG9vbCgnc2VtaWNvbG9uJyk7XG4gICAgICAgIHRoaXMuYXR0ZW1wdFNsb3QodGhpcy5hY3RpdmVTb2NrZXRJZCwgJ3NlbWljb2xvbicpO1xuICAgICAgfSBlbHNlIGlmIChwcmVzc2VkKDMpICYmIHRoaXMuYWN0aXZlU29ja2V0SWQpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RUb29sKCdjb2xvbicpO1xuICAgICAgICB0aGlzLmF0dGVtcHRTbG90KHRoaXMuYWN0aXZlU29ja2V0SWQsICdjb2xvbicpO1xuICAgICAgfSBlbHNlIGlmIChwcmVzc2VkKDEpICYmIHRoaXMuYWN0aXZlU29ja2V0SWQpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RUb29sKCdlbWRhc2gnKTtcbiAgICAgICAgdGhpcy5hdHRlbXB0U2xvdCh0aGlzLmFjdGl2ZVNvY2tldElkLCAnZW1kYXNoJyk7XG4gICAgICB9IGVsc2UgaWYgKHByZXNzZWQoNCkpIHtcbiAgICAgICAgdGhpcy5jeWNsZUFjdGl2ZVNvY2tldCgtMSk7XG4gICAgICB9IGVsc2UgaWYgKHByZXNzZWQoNSkpIHtcbiAgICAgICAgdGhpcy5jeWNsZUFjdGl2ZVNvY2tldCgxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnByZXZHYW1lcGFkQnV0dG9ucyA9IHBhZC5idXR0b25zLm1hcCgoYikgPT4gQm9vbGVhbihiLnByZXNzZWQpKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0U2NyZWVuKG5leHQ6IEdhbWVTY3JlZW4pOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9IG5leHQ7XG4gICAgdGhpcy5zY3JlZW5UaXRsZS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBuZXh0ICE9PSAndGl0bGUnKTtcbiAgICB0aGlzLnNjcmVlblBsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgbmV4dCAhPT0gJ3BsYXlpbmcnKTtcbiAgICB0aGlzLnNjcmVlblNob3AuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgbmV4dCAhPT0gJ3Nob3AnKTtcbiAgICB0aGlzLnNjcmVlblZpY3RvcnkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgbmV4dCAhPT0gJ3ZpY3RvcnknKTtcbiAgICB0aGlzLmh1ZEJhci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBuZXh0ID09PSAndGl0bGUnIHx8IG5leHQgPT09ICd2aWN0b3J5Jyk7XG5cbiAgICBpZiAobmV4dCA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5yZW5kZXJlci5zZXRXb3Jrc2hvcEdsb3coMC4xOCk7XG4gICAgICB0aGlzLnJlbmRlcmVyLnNldENpcmN1aXRBbmNob3JzKG51bGwsIFtdKTtcbiAgICB9IGVsc2UgaWYgKG5leHQgPT09ICdzaG9wJyB8fCBuZXh0ID09PSAndmljdG9yeScpIHtcbiAgICAgIHRoaXMucmVuZGVyZXIuc2V0V29ya3Nob3BHbG93KDAuODUpO1xuICAgICAgdGhpcy5yZW5kZXJlci5zZXRDaXJjdWl0QW5jaG9ycyhudWxsLCBbXSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucmVuZGVyZXIuc2V0V29ya3Nob3BHbG93KDAuMTIpO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRpdGxlUmVjb3JkcygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5yZWNvcmRzLmhpZ2hTY29yZSA+IDApIHtcbiAgICAgIHRoaXMudGl0bGVSZWNvcmRzLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5yZWNCZXN0U2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5yZWNvcmRzLmhpZ2hTY29yZSk7XG4gICAgICB0aGlzLnJlY0Jlc3RTdHJlYWsudGV4dENvbnRlbnQgPSBgJHt0aGlzLnJlY29yZHMuYmVzdFN0cmVha31cdTAwRDdgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRpdGxlUmVjb3Jkcy5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0TmV3UnVuKCk6IHZvaWQge1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmJlc3RTdHJlYWsgPSAwO1xuICAgIHRoaXMubWFudXNjcmlwdEluZGV4ID0gMDtcbiAgICB0aGlzLmF0dGVtcHRzID0gMDtcbiAgICB0aGlzLmNvcnJlY3RDb3VudCA9IDA7XG4gICAgdGhpcy51cGdyYWRlcyA9IHsgaW5zdWxhdGVkOiAwLCByZXBlbGxlbnQ6IDAsIG1hZ25pZmllcjogMCB9O1xuICAgIHRoaXMubG9hZE1hbnVzY3JpcHQoMCk7XG4gICAgdGhpcy5zZXRTY3JlZW4oJ3BsYXlpbmcnKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3VycmVudE1hbnVzY3JpcHQoKTogTWFudXNjcmlwdCB7XG4gICAgcmV0dXJuIE1BTlVTQ1JJUFRTW01hdGgubWluKHRoaXMubWFudXNjcmlwdEluZGV4LCBNQU5VU0NSSVBUUy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBwcml2YXRlIGxvYWRNYW51c2NyaXB0KGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLm1hbnVzY3JpcHRJbmRleCA9IGluZGV4O1xuICAgIGNvbnN0IG1zID0gdGhpcy5nZXRDdXJyZW50TWFudXNjcmlwdCgpO1xuICAgIHRoaXMuZmlsbGVkU29ja2V0cyA9IHt9O1xuICAgIHRoaXMucm91bmRQb2ludHNFYXJuZWQgPSAwO1xuICAgIHRoaXMuc2hvcnRMb2NrU2VjID0gMDtcbiAgICB0aGlzLnNob3J0QmFubmVyU2VjID0gMDtcbiAgICB0aGlzLmNsZWFyRGVsYXlTZWMgPSAwO1xuICAgIHRoaXMuaW5rQmxvdHMgPSBbXTtcbiAgICB0aGlzLmlua0xheWVyLmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMuc2hvcnREaWFncmFtLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubWFudXNjcmlwdENhcmQuY2xhc3NMaXN0LnJlbW92ZSgnaWxsdW1pbmF0ZWQnLCAnc2hvcnQtZmxhc2gnKTtcblxuICAgIC8vIFJlZnJlc2ggSW5zdWxhdGVkIENvdXBsZXIgY2hhcmdlcyBwZXIgbWFudXNjcmlwdFxuICAgIHRoaXMuaW5zdWxhdG9yQ2hhcmdlcyA9IHRoaXMudXBncmFkZXMuaW5zdWxhdGVkO1xuXG4gICAgLy8gU2NoZWR1bGUgZmlyc3QgaW5rIHNwaWxsIGlmIGVuYWJsZWQgb24gdGhpcyBtYW51c2NyaXB0XG4gICAgY29uc3QgcmVwZWxsZW50U2xvdyA9IDEgKyB0aGlzLnVwZ3JhZGVzLnJlcGVsbGVudCAqIDAuMzU7XG4gICAgdGhpcy5pbmtTcGF3blRpbWVyID0gbXMuaW5rRW5hYmxlZCA/IE1hdGgubWF4KDQuNSwgbXMuaW5rSW50ZXJ2YWxTZWMgKiAwLjY1ICogcmVwZWxsZW50U2xvdykgOiAwO1xuXG4gICAgLy8gU2V0IGFjdGl2ZSBzb2NrZXQgdG8gdGhlIGZpcnN0IHNvY2tldCBpbiBtYW51c2NyaXB0IG9yZGVyXG4gICAgY29uc3QgZmlyc3RTb2NrZXQgPSBtcy5zZWdtZW50cy5maW5kKChzKSA9PiBzLnR5cGUgPT09ICdzb2NrZXQnKTtcbiAgICB0aGlzLmFjdGl2ZVNvY2tldElkID0gZmlyc3RTb2NrZXQgJiYgZmlyc3RTb2NrZXQudHlwZSA9PT0gJ3NvY2tldCcgPyBmaXJzdFNvY2tldC5zb2NrZXRJZCA6IG51bGw7XG5cbiAgICB0aGlzLnNlbGVjdFRvb2wodGhpcy5zZWxlY3RlZFRvb2wsIHRydWUpO1xuICAgIHRoaXMucmVuZGVyTWFudXNjcmlwdERPTSgpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgdGhpcy5zeW5jQ2FudmFzQW5jaG9ycygpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZWxlY3RUb29sKHRvb2w6IFB1bmN0dWF0aW9uVHlwZSwgc2lsZW50ID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkVG9vbCA9IHRvb2w7XG4gICAgZm9yIChjb25zdCB0IG9mIFRPT0xfT1JERVIpIHtcbiAgICAgIHRoaXMudG9vbEJ1dHRvbnNbdF0uY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCB0ID09PSB0b29sKTtcbiAgICB9XG4gICAgaWYgKCFzaWxlbnQpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNlbGVjdCgpO1xuICAgIH1cbiAgICB0aGlzLnN5bmNDYW52YXNBbmNob3JzKCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgY3ljbGVBY3RpdmVTb2NrZXQoZGlyOiAxIHwgLTEpOiB2b2lkIHtcbiAgICBjb25zdCBtcyA9IHRoaXMuZ2V0Q3VycmVudE1hbnVzY3JpcHQoKTtcbiAgICBjb25zdCBvcGVuSWRzID0gbXMuc2VnbWVudHNcbiAgICAgIC5maWx0ZXIoKHMpOiBzIGlzIHsgdHlwZTogJ3NvY2tldCc7IHNvY2tldElkOiBzdHJpbmcgfSA9PiBzLnR5cGUgPT09ICdzb2NrZXQnKVxuICAgICAgLm1hcCgocykgPT4gcy5zb2NrZXRJZClcbiAgICAgIC5maWx0ZXIoKGlkKSA9PiAhdGhpcy5maWxsZWRTb2NrZXRzW2lkXSk7XG4gICAgaWYgKG9wZW5JZHMubGVuZ3RoID09PSAwKSByZXR1cm47XG5cbiAgICBjb25zdCBjdXJJZHggPSB0aGlzLmFjdGl2ZVNvY2tldElkID8gb3Blbklkcy5pbmRleE9mKHRoaXMuYWN0aXZlU29ja2V0SWQpIDogMDtcbiAgICBjb25zdCBuZXh0SWR4ID0gKGN1cklkeCArIGRpciArIG9wZW5JZHMubGVuZ3RoKSAlIG9wZW5JZHMubGVuZ3RoO1xuICAgIHRoaXMuYWN0aXZlU29ja2V0SWQgPSBvcGVuSWRzW25leHRJZHhdO1xuICAgIHRoaXMuYXVkaW8ucGxheVNlbGVjdCgpO1xuICAgIHRoaXMucmVuZGVyTWFudXNjcmlwdERPTSgpO1xuICAgIHRoaXMuc3luY0NhbnZhc0FuY2hvcnMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTWFudXNjcmlwdERPTSgpOiB2b2lkIHtcbiAgICBjb25zdCBtcyA9IHRoaXMuZ2V0Q3VycmVudE1hbnVzY3JpcHQoKTtcbiAgICB0aGlzLm1zRm9saW8udGV4dENvbnRlbnQgPSBtcy5mb2xpbztcbiAgICB0aGlzLm1zVGl0bGUudGV4dENvbnRlbnQgPSBtcy50aXRsZTtcblxuICAgIGNvbnN0IHRvdGFsID0gT2JqZWN0LmtleXMobXMuc29ja2V0cykubGVuZ3RoO1xuICAgIGNvbnN0IGZpbGxlZCA9IE9iamVjdC5rZXlzKHRoaXMuZmlsbGVkU29ja2V0cykubGVuZ3RoO1xuICAgIHRoaXMubXNTb2NrZXRzTGFiZWwudGV4dENvbnRlbnQgPSBgJHtmaWxsZWR9IC8gJHt0b3RhbH0gV0lSRURgO1xuICAgIHRoaXMubXNQcm9ncmVzc0ZpbGwuc3R5bGUud2lkdGggPSBgJHt0b3RhbCA+IDAgPyBNYXRoLnJvdW5kKChmaWxsZWQgLyB0b3RhbCkgKiAxMDApIDogMH0lYDtcblxuICAgIHRoaXMubWFudXNjcmlwdFByb3NlLmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IG1hZ0x2bCA9IHRoaXMudXBncmFkZXMubWFnbmlmaWVyO1xuXG4gICAgZm9yIChjb25zdCBzZWcgb2YgbXMuc2VnbWVudHMpIHtcbiAgICAgIGlmIChzZWcudHlwZSA9PT0gJ3RleHQnKSB7XG4gICAgICAgIGNvbnN0IGlzRnVsbCA9IHNlZy5jbGF1c2VLaW5kID09PSAnaW5kZXBlbmRlbnQnO1xuICAgICAgICBjb25zdCBtYWdDbGFzcyA9XG4gICAgICAgICAgbWFnTHZsID49IDEgJiYgc2VnLmNsYXVzZUtpbmRcbiAgICAgICAgICAgID8gaXNGdWxsXG4gICAgICAgICAgICAgID8gJyBtYWctaW5kZXBlbmRlbnQnXG4gICAgICAgICAgICAgIDogJyBtYWctZnJhZ21lbnQnXG4gICAgICAgICAgICA6ICcnO1xuXG4gICAgICAgIGNvbnN0IHRva2VucyA9IHNlZy50ZXh0LnNwbGl0KC8oXFxzKykvKTtcbiAgICAgICAgZm9yIChjb25zdCB0b2sgb2YgdG9rZW5zKSB7XG4gICAgICAgICAgaWYgKCF0b2spIGNvbnRpbnVlO1xuICAgICAgICAgIGlmICgvXlxccyskLy50ZXN0KHRvaykpIHtcbiAgICAgICAgICAgIHRoaXMubWFudXNjcmlwdFByb3NlLmFwcGVuZENoaWxkKGRvY3VtZW50LmNyZWF0ZVRleHROb2RlKHRvaykpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBjb25zdCB3b3JkU3BhbiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgICAgICAgIHdvcmRTcGFuLmNsYXNzTmFtZSA9IGBjbGF1c2Utc3BhbiR7bWFnQ2xhc3N9YDtcbiAgICAgICAgICAgIHdvcmRTcGFuLnRleHRDb250ZW50ID0gdG9rO1xuICAgICAgICAgICAgdGhpcy5tYW51c2NyaXB0UHJvc2UuYXBwZW5kQ2hpbGQod29yZFNwYW4pO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChtYWdMdmwgPj0gMiAmJiBzZWcuY2xhdXNlS2luZCkge1xuICAgICAgICAgIGNvbnN0IHRhZyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgICAgICB0YWcuY2xhc3NOYW1lID0gaXNGdWxsID8gJ2NsYXVzZS10YWcnIDogJ2NsYXVzZS10YWcgdGFnLWZyYWcnO1xuICAgICAgICAgIHRhZy50ZXh0Q29udGVudCA9IGlzRnVsbCA/ICdGVUxMIENMQVVTRScgOiBzZWcuY2xhdXNlS2luZC50b1VwcGVyQ2FzZSgpO1xuICAgICAgICAgIHRoaXMubWFudXNjcmlwdFByb3NlLmFwcGVuZENoaWxkKHRhZyk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHNpZCA9IHNlZy5zb2NrZXRJZDtcbiAgICAgICAgY29uc3QgcGxhY2VkID0gdGhpcy5maWxsZWRTb2NrZXRzW3NpZF07XG4gICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gJ3B1bmMtc29ja2V0JztcbiAgICAgICAgYnRuLmRhdGFzZXQuc29ja2V0SWQgPSBzaWQ7XG5cbiAgICAgICAgaWYgKHBsYWNlZCkge1xuICAgICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdmaWxsZWQnKTtcbiAgICAgICAgICBidG4udGV4dENvbnRlbnQgPSBHTFlQSF9NQVBbcGxhY2VkXTtcbiAgICAgICAgICBidG4uZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgICAgIGJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnLCBgV2lyZWQgJHtwbGFjZWR9YCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgaWYgKHNpZCA9PT0gdGhpcy5hY3RpdmVTb2NrZXRJZCkge1xuICAgICAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBidG4udGV4dENvbnRlbnQgPSAnWyA/IF0nO1xuICAgICAgICAgIGJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnLCBgRW1wdHkgcHVuY3R1YXRpb24gc29ja2V0ICR7c2lkfWApO1xuXG4gICAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgICAgaWYgKHRoaXMuc2hvcnRMb2NrU2VjID4gMCB8fCB0aGlzLmNsZWFyRGVsYXlTZWMgPiAwKSByZXR1cm47XG4gICAgICAgICAgICBpZiAodGhpcy5hY3RpdmVTb2NrZXRJZCAhPT0gc2lkKSB7XG4gICAgICAgICAgICAgIHRoaXMuYWN0aXZlU29ja2V0SWQgPSBzaWQ7XG4gICAgICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNlbGVjdCgpO1xuICAgICAgICAgICAgICB0aGlzLnJlbmRlck1hbnVzY3JpcHRET00oKTtcbiAgICAgICAgICAgICAgdGhpcy5zeW5jQ2FudmFzQW5jaG9ycygpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgdGhpcy5hdHRlbXB0U2xvdChzaWQsIHRoaXMuc2VsZWN0ZWRUb29sKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcblxuICAgICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdkcmFnb3ZlcicsIChlKSA9PiB7XG4gICAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgnZHJhZy1vdmVyJyk7XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2RyYWdsZWF2ZScsICgpID0+IHtcbiAgICAgICAgICAgIGJ0bi5jbGFzc0xpc3QucmVtb3ZlKCdkcmFnLW92ZXInKTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignZHJvcCcsIChlKSA9PiB7XG4gICAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgICBidG4uY2xhc3NMaXN0LnJlbW92ZSgnZHJhZy1vdmVyJyk7XG4gICAgICAgICAgICBjb25zdCBkcmFnZ2VkID0gZS5kYXRhVHJhbnNmZXI/LmdldERhdGEoJ3RleHQvcGxhaW4nKSBhcyBQdW5jdHVhdGlvblR5cGUgfCB1bmRlZmluZWQ7XG4gICAgICAgICAgICBjb25zdCB0b29sID0gZHJhZ2dlZCAmJiBUT09MX09SREVSLmluY2x1ZGVzKGRyYWdnZWQpID8gZHJhZ2dlZCA6IHRoaXMuc2VsZWN0ZWRUb29sO1xuICAgICAgICAgICAgdGhpcy5hY3RpdmVTb2NrZXRJZCA9IHNpZDtcbiAgICAgICAgICAgIHRoaXMuYXR0ZW1wdFNsb3Qoc2lkLCB0b29sKTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuXG4gICAgICAgIHRoaXMubWFudXNjcmlwdFByb3NlLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTGV2ZWwgMyBNYWduaWZpZXIgbGl2ZSBoaW50XG4gICAgaWYgKG1hZ0x2bCA+PSAzICYmIHRoaXMuYWN0aXZlU29ja2V0SWQgJiYgbXMuc29ja2V0c1t0aGlzLmFjdGl2ZVNvY2tldElkXSkge1xuICAgICAgdGhpcy5tYWduaWZpZXJIaW50LnRleHRDb250ZW50ID0gYE1BR05JRklFUjogJHttcy5zb2NrZXRzW3RoaXMuYWN0aXZlU29ja2V0SWRdLm1hZ25pZmllckhpbnR9YDtcbiAgICAgIHRoaXMubWFnbmlmaWVySGludC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5tYWduaWZpZXJIaW50LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0U29ja2V0Q2VudGVyKHNvY2tldElkOiBzdHJpbmcpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IGVsID0gdGhpcy5tYW51c2NyaXB0UHJvc2UucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oYFtkYXRhLXNvY2tldC1pZD1cIiR7c29ja2V0SWR9XCJdYCk7XG4gICAgaWYgKGVsKSB7XG4gICAgICBjb25zdCByZWN0ID0gZWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICByZXR1cm4geyB4OiByZWN0LmxlZnQgKyByZWN0LndpZHRoICogMC41LCB5OiByZWN0LnRvcCArIHJlY3QuaGVpZ2h0ICogMC41IH07XG4gICAgfVxuICAgIHJldHVybiB7IHg6IHdpbmRvdy5pbm5lcldpZHRoICogMC41LCB5OiB3aW5kb3cuaW5uZXJIZWlnaHQgKiAwLjQ1IH07XG4gIH1cblxuICBwcml2YXRlIGF0dGVtcHRTbG90KHNvY2tldElkOiBzdHJpbmcsIHRvb2w6IFB1bmN0dWF0aW9uVHlwZSk6IHZvaWQge1xuICAgIGNvbnN0IG1zID0gdGhpcy5nZXRDdXJyZW50TWFudXNjcmlwdCgpO1xuICAgIGNvbnN0IHNwZWMgPSBtcy5zb2NrZXRzW3NvY2tldElkXTtcbiAgICBpZiAoIXNwZWMgfHwgdGhpcy5maWxsZWRTb2NrZXRzW3NvY2tldElkXSkgcmV0dXJuO1xuXG4gICAgdGhpcy5hdHRlbXB0cyArPSAxO1xuICAgIGNvbnN0IGNlbnRlciA9IHRoaXMuZ2V0U29ja2V0Q2VudGVyKHNvY2tldElkKTtcblxuICAgIGlmICh0b29sID09PSBzcGVjLmV4cGVjdGVkKSB7XG4gICAgICAvLyBDb3JyZWN0IGJyYXNzIGNvbm5lY3RvciFcbiAgICAgIHRoaXMuY29ycmVjdENvdW50ICs9IDE7XG4gICAgICB0aGlzLmZpbGxlZFNvY2tldHNbc29ja2V0SWRdID0gdG9vbDtcbiAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgICBpZiAodGhpcy5zdHJlYWsgPiB0aGlzLmJlc3RTdHJlYWspIHRoaXMuYmVzdFN0cmVhayA9IHRoaXMuc3RyZWFrO1xuXG4gICAgICBjb25zdCBnYWluID0gNjAgKyBNYXRoLm1pbih0aGlzLnN0cmVhayAtIDEsIDYpICogMTU7XG4gICAgICB0aGlzLnNjb3JlICs9IGdhaW47XG4gICAgICB0aGlzLnJvdW5kUG9pbnRzRWFybmVkICs9IGdhaW47XG5cbiAgICAgIHRoaXMuYXVkaW8ucGxheUxvY2tJbih0aGlzLnN0cmVhayk7XG4gICAgICB0aGlzLnJlbmRlcmVyLnNwYXduR29sZEJ1cnN0KGNlbnRlci54LCBjZW50ZXIueSk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDE1KTtcblxuICAgICAgdGhpcy5zaG9ydERpYWdyYW0uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNob3J0QmFubmVyU2VjID0gMDtcblxuICAgICAgLy8gQWR2YW5jZSB0byBuZXh0IG9wZW4gc29ja2V0XG4gICAgICBjb25zdCBuZXh0T3BlbiA9IG1zLnNlZ21lbnRzLmZpbmQoXG4gICAgICAgIChzKSA9PiBzLnR5cGUgPT09ICdzb2NrZXQnICYmICF0aGlzLmZpbGxlZFNvY2tldHNbcy5zb2NrZXRJZF0sXG4gICAgICApO1xuICAgICAgdGhpcy5hY3RpdmVTb2NrZXRJZCA9IG5leHRPcGVuICYmIG5leHRPcGVuLnR5cGUgPT09ICdzb2NrZXQnID8gbmV4dE9wZW4uc29ja2V0SWQgOiBudWxsO1xuXG4gICAgICB0aGlzLnJlbmRlck1hbnVzY3JpcHRET00oKTtcbiAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgICB0aGlzLnN5bmNDYW52YXNBbmNob3JzKCk7XG5cbiAgICAgIC8vIENoZWNrIG1hbnVzY3JpcHQgY29tcGxldGlvblxuICAgICAgaWYgKCF0aGlzLmFjdGl2ZVNvY2tldElkKSB7XG4gICAgICAgIHRoaXMub25NYW51c2NyaXB0Q2xlYXJlZCgpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBDaXJjdWl0IFNob3J0IVxuICAgICAgY29uc3QgYWJzb3JiZWQgPSB0aGlzLmluc3VsYXRvckNoYXJnZXMgPiAwO1xuICAgICAgaWYgKGFic29yYmVkKSB7XG4gICAgICAgIHRoaXMuaW5zdWxhdG9yQ2hhcmdlcyAtPSAxO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgICAgICB0aGlzLnNob3J0TG9ja1NlYyA9IDEuMDtcbiAgICAgICAgdGhpcy5zZXRUb29sQnV0dG9uc0Rpc2FibGVkKHRydWUpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDaXJjdWl0U2hvcnQoYWJzb3JiZWQpO1xuICAgICAgdGhpcy5yZW5kZXJlci5zcGF3blNob3J0U3BhcmtzKGNlbnRlci54LCBjZW50ZXIueSwgYWJzb3JiZWQpO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LihhYnNvcmJlZCA/IDEyIDogMzUpO1xuXG4gICAgICBjb25zdCBzb2NrRWwgPSB0aGlzLm1hbnVzY3JpcHRQcm9zZS5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PihgW2RhdGEtc29ja2V0LWlkPVwiJHtzb2NrZXRJZH1cIl1gKTtcbiAgICAgIGlmIChzb2NrRWwpIHtcbiAgICAgICAgc29ja0VsLmNsYXNzTGlzdC5yZW1vdmUoJ3Nob3J0ZWQnKTtcbiAgICAgICAgdm9pZCBzb2NrRWwub2Zmc2V0V2lkdGg7XG4gICAgICAgIHNvY2tFbC5jbGFzc0xpc3QuYWRkKCdzaG9ydGVkJyk7XG4gICAgICB9XG5cbiAgICAgIGlmICghYWJzb3JiZWQpIHtcbiAgICAgICAgdGhpcy5tYW51c2NyaXB0Q2FyZC5jbGFzc0xpc3QuYWRkKCdzaG9ydC1mbGFzaCcpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBydWxlOiBTaG9ydFJ1bGVJbmZvID0gc3BlYy5zaG9ydERpYWdyYW1zW3Rvb2xdID8/IHtcbiAgICAgICAgaGVhZGxpbmU6ICdDaXJjdWl0IG1pc21hdGNoISBDaGVjayB3aGV0aGVyIGJvdGggc2lkZXMgYXJlIGZ1bGwgY2xhdXNlcy4nLFxuICAgICAgICBiYWRTY2hlbWF0aWM6IGBbQ2xhdXNlXSBcdTI3MTUgWyAke0dMWVBIX01BUFt0b29sXX0gXWAsXG4gICAgICAgIGdvb2RTY2hlbWF0aWM6IGBbQ2xhdXNlXSBcdTI1MDBcdTI1MDAgWyAke0dMWVBIX01BUFtzcGVjLmV4cGVjdGVkXX0gXWAsXG4gICAgICB9O1xuXG4gICAgICB0aGlzLnNob3J0RGlhZ3JhbS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2hvcnREaWFncmFtLmNsYXNzTGlzdC50b2dnbGUoJ2luc3VsYXRlZCcsIGFic29yYmVkKTtcbiAgICAgIHRoaXMuc2hvcnRCYWRnZS50ZXh0Q29udGVudCA9IGFic29yYmVkID8gJ0lOU1VMQVRFRCcgOiAnQ0lSQ1VJVCBTSE9SVCc7XG4gICAgICB0aGlzLnNob3J0SGVhZGxpbmUudGV4dENvbnRlbnQgPSBydWxlLmhlYWRsaW5lO1xuICAgICAgdGhpcy5zaG9ydEJhZC50ZXh0Q29udGVudCA9IHJ1bGUuYmFkU2NoZW1hdGljO1xuICAgICAgdGhpcy5zaG9ydEdvb2QudGV4dENvbnRlbnQgPSBydWxlLmdvb2RTY2hlbWF0aWM7XG4gICAgICB0aGlzLnNob3J0QmFubmVyU2VjID0gNS41O1xuXG4gICAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHNldFRvb2xCdXR0b25zRGlzYWJsZWQoZGlzYWJsZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHQgb2YgVE9PTF9PUkRFUikge1xuICAgICAgdGhpcy50b29sQnV0dG9uc1t0XS5kaXNhYmxlZCA9IGRpc2FibGVkO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb25NYW51c2NyaXB0Q2xlYXJlZCgpOiB2b2lkIHtcbiAgICBjb25zdCBtcyA9IHRoaXMuZ2V0Q3VycmVudE1hbnVzY3JpcHQoKTtcbiAgICB0aGlzLnNjb3JlICs9IG1zLmJhc2VSZXdhcmQ7XG4gICAgdGhpcy5yb3VuZFBvaW50c0Vhcm5lZCArPSBtcy5iYXNlUmV3YXJkO1xuICAgIHRoaXMuaW5rQmxvdHMgPSBbXTtcbiAgICB0aGlzLmlua0xheWVyLmlubmVySFRNTCA9ICcnO1xuXG4gICAgdGhpcy5tYW51c2NyaXB0Q2FyZC5jbGFzc0xpc3QuYWRkKCdpbGx1bWluYXRlZCcpO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0V29ya3Nob3BHbG93KDAuOTUpO1xuICAgIHRoaXMucmVuZGVyZXIuc3Bhd25Xb3Jrc2hvcENlbGVicmF0aW9uKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5TWFudXNjcmlwdENsZWFyKCk7XG5cbiAgICB0aGlzLnJlY29yZHMuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5yZWNvcmRzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgdGhpcy5yZWNvcmRzLmJlc3RTdHJlYWsgPSBNYXRoLm1heCh0aGlzLnJlY29yZHMuYmVzdFN0cmVhaywgdGhpcy5iZXN0U3RyZWFrKTtcbiAgICB0aGlzLnJlY29yZHMubWFudXNjcmlwdHNNYXN0ZXJlZCA9IE1hdGgubWF4KFxuICAgICAgdGhpcy5yZWNvcmRzLm1hbnVzY3JpcHRzTWFzdGVyZWQsXG4gICAgICB0aGlzLm1hbnVzY3JpcHRJbmRleCArIDEsXG4gICAgKTtcbiAgICB2b2lkIHNhdmVSZWNvcmRzKHRoaXMucmVjb3Jkcyk7XG5cbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIHRoaXMuY2xlYXJEZWxheVNlYyA9IDEuMjU7XG4gIH1cblxuICBwcml2YXRlIG9wZW5TaG9wT3JWaWN0b3J5KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm1hbnVzY3JpcHRJbmRleCA+PSBNQU5VU0NSSVBUUy5sZW5ndGggLSAxKSB7XG4gICAgICBjb25zdCBhY2MgPSB0aGlzLmF0dGVtcHRzID4gMCA/IE1hdGgucm91bmQoKHRoaXMuY29ycmVjdENvdW50IC8gdGhpcy5hdHRlbXB0cykgKiAxMDApIDogMTAwO1xuICAgICAgdGhpcy52U2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG4gICAgICB0aGlzLnZBY2N1cmFjeS50ZXh0Q29udGVudCA9IGAke2FjY30lYDtcbiAgICAgIHRoaXMudlN0cmVhay50ZXh0Q29udGVudCA9IGAke3RoaXMuYmVzdFN0cmVha31cdTAwRDdgO1xuICAgICAgdGhpcy51cGRhdGVUaXRsZVJlY29yZHMoKTtcbiAgICAgIHRoaXMuc2V0U2NyZWVuKCd2aWN0b3J5Jyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgbXMgPSB0aGlzLmdldEN1cnJlbnRNYW51c2NyaXB0KCk7XG4gICAgdGhpcy5zaG9wQ2xlYXJlZFRpdGxlLnRleHRDb250ZW50ID0gYCR7bXMuZm9saW99IElsbHVtaW5hdGVkIFx1MjAxNCBCcmFzcyBUb29sc2V0YDtcbiAgICB0aGlzLnNob3BTdW1tYXJ5LnRleHRDb250ZW50ID0gYEVhcm5lZCArJHt0aGlzLnJvdW5kUG9pbnRzRWFybmVkfSBQcmVjaXNpb24gUG9pbnRzIFx1MjAyMiBBdmFpbGFibGU6ICR7dGhpcy5zY29yZX0gcHRzYDtcbiAgICB0aGlzLnJlbmRlclNob3BDYXJkcygpO1xuICAgIHRoaXMuc2V0U2NyZWVuKCdzaG9wJyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclNob3BDYXJkcygpOiB2b2lkIHtcbiAgICB0aGlzLnNob3BDYXJkcy5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHVwZyBvZiBCUkFTU19VUEdSQURFUykge1xuICAgICAgY29uc3QgbHZsID0gdGhpcy51cGdyYWRlc1t1cGcuaWRdO1xuICAgICAgY29uc3QgbWF4ZWQgPSBsdmwgPj0gdXBnLm1heExldmVsO1xuICAgICAgY29uc3QgY29zdCA9IG1heGVkID8gMCA6IHVwZy5jb3N0c1tsdmxdO1xuICAgICAgY29uc3QgY2FuQWZmb3JkID0gIW1heGVkICYmIHRoaXMuc2NvcmUgPj0gY29zdDtcblxuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAndXBncmFkZS1jYXJkJztcblxuICAgICAgY29uc3QgaGVhZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgaGVhZC5jbGFzc05hbWUgPSAndXBncmFkZS1oZWFkJztcblxuICAgICAgY29uc3QgdGl0bGUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdoMycpO1xuICAgICAgdGl0bGUuY2xhc3NOYW1lID0gJ3VwZ3JhZGUtbmFtZSc7XG4gICAgICB0aXRsZS50ZXh0Q29udGVudCA9IHVwZy5uYW1lO1xuXG4gICAgICBjb25zdCBiYWRnZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIGJhZGdlLmNsYXNzTmFtZSA9ICd1cGdyYWRlLWx2bCc7XG4gICAgICBiYWRnZS50ZXh0Q29udGVudCA9IG1heGVkID8gJ01BWCcgOiBgTFYgJHtsdmx9LyR7dXBnLm1heExldmVsfWA7XG5cbiAgICAgIGhlYWQuYXBwZW5kKHRpdGxlLCBiYWRnZSk7XG5cbiAgICAgIGNvbnN0IGRlc2MgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdwJyk7XG4gICAgICBkZXNjLmNsYXNzTmFtZSA9ICd1cGdyYWRlLWRlc2MnO1xuICAgICAgZGVzYy50ZXh0Q29udGVudCA9IG1heGVkXG4gICAgICAgID8gdXBnLmRlc2NyaXB0aW9uc1t1cGcubWF4TGV2ZWwgLSAxXVxuICAgICAgICA6IHVwZy5kZXNjcmlwdGlvbnNbbHZsXTtcblxuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICd1cGdyYWRlLWJ1eS1idG4nO1xuICAgICAgYnRuLmRpc2FibGVkID0gIWNhbkFmZm9yZDtcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IG1heGVkID8gJ0ZvcmdlZCAoTWF4KScgOiBgRm9yZ2UgXHUyMDE0ICR7Y29zdH0gcHRzYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYnV5VXBncmFkZSh1cGcuaWQpKTtcblxuICAgICAgY2FyZC5hcHBlbmQoaGVhZCwgZGVzYywgYnRuKTtcbiAgICAgIHRoaXMuc2hvcENhcmRzLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYnV5VXBncmFkZShpZDogVXBncmFkZUlkKTogdm9pZCB7XG4gICAgY29uc3QgZGVmID0gQlJBU1NfVVBHUkFERVMuZmluZCgodSkgPT4gdS5pZCA9PT0gaWQpO1xuICAgIGlmICghZGVmKSByZXR1cm47XG4gICAgY29uc3QgbHZsID0gdGhpcy51cGdyYWRlc1tpZF07XG4gICAgaWYgKGx2bCA+PSBkZWYubWF4TGV2ZWwpIHJldHVybjtcbiAgICBjb25zdCBjb3N0ID0gZGVmLmNvc3RzW2x2bF07XG4gICAgaWYgKHRoaXMuc2NvcmUgPCBjb3N0KSByZXR1cm47XG5cbiAgICB0aGlzLnNjb3JlIC09IGNvc3Q7XG4gICAgdGhpcy51cGdyYWRlc1tpZF0gPSBsdmwgKyAxO1xuICAgIHRoaXMuYXVkaW8ucGxheVVwZ3JhZGUoKTtcblxuICAgIHRoaXMuc2hvcFN1bW1hcnkudGV4dENvbnRlbnQgPSBgQnJhc3MgVG9vbHNldCB1cGdyYWRlZCBcdTIwMjIgQXZhaWxhYmxlOiAke3RoaXMuc2NvcmV9IHB0c2A7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnJlbmRlclNob3BDYXJkcygpO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VUb05leHRNYW51c2NyaXB0KCk6IHZvaWQge1xuICAgIHRoaXMubG9hZE1hbnVzY3JpcHQodGhpcy5tYW51c2NyaXB0SW5kZXggKyAxKTtcbiAgICB0aGlzLnNldFNjcmVlbigncGxheWluZycpO1xuICB9XG5cbiAgc3Bhd25JbmtCbG90KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuY2xlYXJEZWxheVNlYyA+IDApIHJldHVybjtcbiAgICBpZiAodGhpcy5pbmtCbG90cy5sZW5ndGggPj0gMikgcmV0dXJuO1xuXG4gICAgY29uc3QgcmVwTHZsID0gdGhpcy51cGdyYWRlcy5yZXBlbGxlbnQ7XG4gICAgY29uc3Qgc2NhbGUgPSByZXBMdmwgPT09IDAgPyAxIDogcmVwTHZsID09PSAxID8gMC43NSA6IHJlcEx2bCA9PT0gMiA/IDAuNTUgOiAwLjQyO1xuICAgIGNvbnN0IHdpZHRoUHggPSBNYXRoLnJvdW5kKCgxMzAgKyBNYXRoLnJhbmRvbSgpICogNjApICogc2NhbGUpO1xuICAgIGNvbnN0IGhlaWdodFB4ID0gTWF0aC5yb3VuZCgoNjIgKyBNYXRoLnJhbmRvbSgpICogMjgpICogc2NhbGUpO1xuXG4gICAgY29uc3QgYmxvdDogSW5rQmxvdCA9IHtcbiAgICAgIGlkOiB0aGlzLm5leHRJbmtJZCsrLFxuICAgICAgeFBjdDogMTIgKyBNYXRoLnJhbmRvbSgpICogNjIsXG4gICAgICB5UGN0OiAxMCArIE1hdGgucmFuZG9tKCkgKiA1OCxcbiAgICAgIHdpZHRoUHgsXG4gICAgICBoZWlnaHRQeCxcbiAgICAgIHRhcHNMZWZ0OiByZXBMdmwgPj0gMiA/IDEgOiAyLFxuICAgIH07XG4gICAgdGhpcy5pbmtCbG90cy5wdXNoKGJsb3QpO1xuICAgIHRoaXMuYXVkaW8ucGxheUlua1NwbGF0KCk7XG4gICAgdGhpcy5yZW5kZXJJbmtCbG90RWwoYmxvdCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySW5rQmxvdEVsKGJsb3Q6IElua0Jsb3QpOiB2b2lkIHtcbiAgICBjb25zdCBlbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGVsLmNsYXNzTmFtZSA9ICdpbmstYmxvdCc7XG4gICAgZWwuZGF0YXNldC5pbmtJZCA9IFN0cmluZyhibG90LmlkKTtcbiAgICBlbC5zdHlsZS5sZWZ0ID0gYCR7YmxvdC54UGN0fSVgO1xuICAgIGVsLnN0eWxlLnRvcCA9IGAke2Jsb3QueVBjdH0lYDtcbiAgICBlbC5zdHlsZS53aWR0aCA9IGAke2Jsb3Qud2lkdGhQeH1weGA7XG4gICAgZWwuc3R5bGUuaGVpZ2h0ID0gYCR7YmxvdC5oZWlnaHRQeH1weGA7XG4gICAgZWwudGl0bGUgPSAnQ2xpY2sgb3IgdGFwIHRvIHdpcGUgc3BpbGxlZCBpbmsnO1xuXG4gICAgY29uc3Qgd2lwZUhhbmRsZXIgPSAoZTogRXZlbnQpID0+IHtcbiAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLndpcGVJbmtCbG90KGJsb3QuaWQsIGVsKTtcbiAgICB9O1xuXG4gICAgZWwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCB3aXBlSGFuZGxlcik7XG4gICAgdGhpcy5pbmtMYXllci5hcHBlbmRDaGlsZChlbCk7XG4gIH1cblxuICBwcml2YXRlIHdpcGVJbmtCbG90KGlkOiBudW1iZXIsIGVsOiBIVE1MRWxlbWVudCk6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IHRoaXMuaW5rQmxvdHMuZmluZEluZGV4KChiKSA9PiBiLmlkID09PSBpZCk7XG4gICAgaWYgKGlkeCA9PT0gLTEpIHJldHVybjtcbiAgICBjb25zdCBibG90ID0gdGhpcy5pbmtCbG90c1tpZHhdO1xuICAgIGJsb3QudGFwc0xlZnQgLT0gMTtcblxuICAgIGNvbnN0IHJlY3QgPSBlbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICB0aGlzLnJlbmRlcmVyLnNwYXduSW5rU3BsYXNoKHJlY3QubGVmdCArIHJlY3Qud2lkdGggKiAwLjUsIHJlY3QudG9wICsgcmVjdC5oZWlnaHQgKiAwLjUpO1xuICAgIHRoaXMuYXVkaW8ucGxheUlua1dpcGUoKTtcblxuICAgIGlmIChibG90LnRhcHNMZWZ0IDw9IDApIHtcbiAgICAgIHRoaXMuaW5rQmxvdHMuc3BsaWNlKGlkeCwgMSk7XG4gICAgICBlbC5zdHlsZS5vcGFjaXR5ID0gJzAnO1xuICAgICAgZWwuc3R5bGUudHJhbnNmb3JtID0gJ3NjYWxlKDAuMzUpJztcbiAgICAgIHNldFRpbWVvdXQoKCkgPT4gZWwucmVtb3ZlKCksIDE4MCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGVsLnN0eWxlLm9wYWNpdHkgPSAnMC42OCc7XG4gICAgICBlbC5zdHlsZS50cmFuc2Zvcm0gPSAnc2NhbGUoMC43OCknO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUh1ZCgpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZE1hbnVzY3JpcHRWYWwudGV4dENvbnRlbnQgPSBgJHt0aGlzLm1hbnVzY3JpcHRJbmRleCArIDF9IC8gJHtNQU5VU0NSSVBUUy5sZW5ndGh9YDtcbiAgICB0aGlzLmh1ZFBvaW50c1ZhbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNjb3JlKTtcbiAgICB0aGlzLmh1ZFN0cmVha1ZhbC50ZXh0Q29udGVudCA9IGAke3RoaXMuc3RyZWFrfVx1MDBEN2A7XG5cbiAgICBpZiAodGhpcy51cGdyYWRlcy5pbnN1bGF0ZWQgPiAwKSB7XG4gICAgICB0aGlzLmh1ZFNoaWVsZFBpbGwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmh1ZFNoaWVsZFZhbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLmluc3VsYXRvckNoYXJnZXMpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmh1ZFNoaWVsZFBpbGwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzeW5jQ2FudmFzQW5jaG9ycygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5yZW5kZXJlci5zZXRDaXJjdWl0QW5jaG9ycyhudWxsLCBbXSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgdG9vbEJ0biA9IHRoaXMudG9vbEJ1dHRvbnNbdGhpcy5zZWxlY3RlZFRvb2xdO1xuICAgIGNvbnN0IHRSZWN0ID0gdG9vbEJ0bi5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB0b29sQW5jaG9yID1cbiAgICAgIHRSZWN0LndpZHRoID4gMFxuICAgICAgICA/IHsgeDogdFJlY3QubGVmdCArIHRSZWN0LndpZHRoICogMC41LCB5OiB0UmVjdC50b3AgfVxuICAgICAgICA6IG51bGw7XG5cbiAgICBjb25zdCBzb2NrZXRFbHMgPSB0aGlzLm1hbnVzY3JpcHRQcm9zZS5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLnB1bmMtc29ja2V0Jyk7XG4gICAgY29uc3QgYW5jaG9ycyA9IEFycmF5LmZyb20oc29ja2V0RWxzKS5tYXAoKGVsKSA9PiB7XG4gICAgICBjb25zdCByID0gZWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICB4OiByLmxlZnQgKyByLndpZHRoICogMC41LFxuICAgICAgICB5OiByLnRvcCArIHIuaGVpZ2h0ICogMC41LFxuICAgICAgICBmaWxsZWQ6IGVsLmNsYXNzTGlzdC5jb250YWlucygnZmlsbGVkJyksXG4gICAgICAgIGFjdGl2ZTogZWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdhY3RpdmUnKSxcbiAgICAgIH07XG4gICAgfSk7XG5cbiAgICB0aGlzLnJlbmRlcmVyLnNldENpcmN1aXRBbmNob3JzKHRvb2xBbmNob3IsIGFuY2hvcnMpO1xuICB9XG5cbiAgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG5cbiAgICB0aGlzLnBvbGxHYW1lcGFkKCk7XG4gICAgdGhpcy5yZW5kZXJlci51cGRhdGUoZHQpO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGlmICh0aGlzLnNob3J0TG9ja1NlYyA+IDApIHtcbiAgICAgICAgdGhpcy5zaG9ydExvY2tTZWMgPSBNYXRoLm1heCgwLCB0aGlzLnNob3J0TG9ja1NlYyAtIGR0KTtcbiAgICAgICAgaWYgKHRoaXMuc2hvcnRMb2NrU2VjID09PSAwKSB7XG4gICAgICAgICAgdGhpcy5zZXRUb29sQnV0dG9uc0Rpc2FibGVkKGZhbHNlKTtcbiAgICAgICAgICB0aGlzLm1hbnVzY3JpcHRDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ3Nob3J0LWZsYXNoJyk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2hvcnRCYW5uZXJTZWMgPiAwKSB7XG4gICAgICAgIHRoaXMuc2hvcnRCYW5uZXJTZWMgPSBNYXRoLm1heCgwLCB0aGlzLnNob3J0QmFubmVyU2VjIC0gZHQpO1xuICAgICAgICBpZiAodGhpcy5zaG9ydEJhbm5lclNlYyA9PT0gMCkge1xuICAgICAgICAgIHRoaXMuc2hvcnREaWFncmFtLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmNsZWFyRGVsYXlTZWMgPiAwKSB7XG4gICAgICAgIHRoaXMuY2xlYXJEZWxheVNlYyA9IE1hdGgubWF4KDAsIHRoaXMuY2xlYXJEZWxheVNlYyAtIGR0KTtcbiAgICAgICAgaWYgKHRoaXMuY2xlYXJEZWxheVNlYyA9PT0gMCkge1xuICAgICAgICAgIHRoaXMub3BlblNob3BPclZpY3RvcnkoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgbXMgPSB0aGlzLmdldEN1cnJlbnRNYW51c2NyaXB0KCk7XG4gICAgICAgIGlmIChtcy5pbmtFbmFibGVkICYmIHRoaXMuaW5rU3Bhd25UaW1lciA+IDApIHtcbiAgICAgICAgICB0aGlzLmlua1NwYXduVGltZXIgLT0gZHQ7XG4gICAgICAgICAgaWYgKHRoaXMuaW5rU3Bhd25UaW1lciA8PSAwKSB7XG4gICAgICAgICAgICB0aGlzLnNwYXduSW5rQmxvdCgpO1xuICAgICAgICAgICAgY29uc3QgcmVwZWxsZW50U2xvdyA9IDEgKyB0aGlzLnVwZ3JhZGVzLnJlcGVsbGVudCAqIDAuNDtcbiAgICAgICAgICAgIHRoaXMuaW5rU3Bhd25UaW1lciA9IG1zLmlua0ludGVydmFsU2VjICogcmVwZWxsZW50U2xvdztcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb29wID0gKG5vd01zOiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAsIChub3dNcyAtIHRoaXMubGFzdEZyYW1lTXMpIC8gMTAwMCkpO1xuICAgIHRoaXMubGFzdEZyYW1lTXMgPSBub3dNcztcbiAgICB0aGlzLnN0ZXAoZHQpO1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9O1xuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgICAgc3RhdGU6IHtcbiAgICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICAgIGJlc3RTdHJlYWs6IHRoaXMuYmVzdFN0cmVhayxcbiAgICAgICAgbWFudXNjcmlwdEluZGV4OiB0aGlzLm1hbnVzY3JpcHRJbmRleCxcbiAgICAgICAgbWFudXNjcmlwdENvdW50OiBNQU5VU0NSSVBUUy5sZW5ndGgsXG4gICAgICAgIGFjdGl2ZVNvY2tldElkOiB0aGlzLmFjdGl2ZVNvY2tldElkLFxuICAgICAgICBzZWxlY3RlZFRvb2w6IHRoaXMuc2VsZWN0ZWRUb29sLFxuICAgICAgICBmaWxsZWRTb2NrZXRzOiBPYmplY3Qua2V5cyh0aGlzLmZpbGxlZFNvY2tldHMpLmxlbmd0aCxcbiAgICAgICAgdG90YWxTb2NrZXRzOiBPYmplY3Qua2V5cyh0aGlzLmdldEN1cnJlbnRNYW51c2NyaXB0KCkuc29ja2V0cykubGVuZ3RoLFxuICAgICAgICBpbmtDb3VudDogdGhpcy5pbmtCbG90cy5sZW5ndGgsXG4gICAgICAgIHNob3J0TG9ja1NlYzogdGhpcy5zaG9ydExvY2tTZWMsXG4gICAgICAgIGluc3VsYXRvckNoYXJnZXM6IHRoaXMuaW5zdWxhdG9yQ2hhcmdlcyxcbiAgICAgICAgdXBncmFkZXM6IHsgLi4udGhpcy51cGdyYWRlcyB9LFxuICAgICAgICBhdHRlbXB0czogdGhpcy5hdHRlbXB0cyxcbiAgICAgICAgY29ycmVjdENvdW50OiB0aGlzLmNvcnJlY3RDb3VudCxcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5zdGVwKGR0KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcigpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5sYXN0RnJhbWVNcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgICAgfSxcbiAgICAgIHNwYXduSW5rTm93OiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc3Bhd25JbmtCbG90KCk7XG4gICAgICB9LFxuICAgIH07XG4gICAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG4gIH1cblxuICBwcml2YXRlIHN5bmNXaW5kb3dTdGF0ZSgpOiB2b2lkIHtcbiAgICBpZiAoIXdpbmRvdy5nYW1lKSByZXR1cm47XG4gICAgY29uc3QgbXMgPSB0aGlzLmdldEN1cnJlbnRNYW51c2NyaXB0KCk7XG4gICAgY29uc3QgcyA9IHdpbmRvdy5nYW1lLnN0YXRlO1xuICAgIHMuc2NyZWVuID0gdGhpcy5zY3JlZW47XG4gICAgcy5zY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgcy5zdHJlYWsgPSB0aGlzLnN0cmVhaztcbiAgICBzLmJlc3RTdHJlYWsgPSB0aGlzLmJlc3RTdHJlYWs7XG4gICAgcy5tYW51c2NyaXB0SW5kZXggPSB0aGlzLm1hbnVzY3JpcHRJbmRleDtcbiAgICBzLm1hbnVzY3JpcHRDb3VudCA9IE1BTlVTQ1JJUFRTLmxlbmd0aDtcbiAgICBzLmFjdGl2ZVNvY2tldElkID0gdGhpcy5hY3RpdmVTb2NrZXRJZDtcbiAgICBzLnNlbGVjdGVkVG9vbCA9IHRoaXMuc2VsZWN0ZWRUb29sO1xuICAgIHMuZmlsbGVkU29ja2V0cyA9IE9iamVjdC5rZXlzKHRoaXMuZmlsbGVkU29ja2V0cykubGVuZ3RoO1xuICAgIHMudG90YWxTb2NrZXRzID0gT2JqZWN0LmtleXMobXMuc29ja2V0cykubGVuZ3RoO1xuICAgIHMuaW5rQ291bnQgPSB0aGlzLmlua0Jsb3RzLmxlbmd0aDtcbiAgICBzLnNob3J0TG9ja1NlYyA9IHRoaXMuc2hvcnRMb2NrU2VjO1xuICAgIHMuaW5zdWxhdG9yQ2hhcmdlcyA9IHRoaXMuaW5zdWxhdG9yQ2hhcmdlcztcbiAgICBzLnVwZ3JhZGVzID0geyAuLi50aGlzLnVwZ3JhZGVzIH07XG4gICAgcy5hdHRlbXB0cyA9IHRoaXMuYXR0ZW1wdHM7XG4gICAgcy5jb3JyZWN0Q291bnQgPSB0aGlzLmNvcnJlY3RDb3VudDtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYWZJZCk7XG4gICAgdGhpcy51bnN1YkF1dG9TYXZlPy4oKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IFdvcmtzaG9wQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFdvcmtzaG9wQ2FudmFzUmVuZGVyZXIgfSBmcm9tICcuL2NhbnZhc1JlbmRlcmVyJztcbmltcG9ydCB7IENsYXVzZUNpcmN1aXRHYW1lIH0gZnJvbSAnLi9nYW1lJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd29ya3Nob3AtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsO1xuICBpZiAoIWNhbnZhcykge1xuICAgIHRocm93IG5ldyBFcnJvcignTWlzc2luZyAjd29ya3Nob3AtY2FudmFzIGVsZW1lbnQnKTtcbiAgfVxuXG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfVxuXG4gIGNvbnN0IGZ4Q2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Z4LWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgY29uc3QgcmVuZGVyZXIgPSBuZXcgV29ya3Nob3BDYW52YXNSZW5kZXJlcihjYW52YXMsIGZ4Q2FudmFzKTtcbiAgY29uc3QgYXVkaW8gPSBuZXcgV29ya3Nob3BBdWRpbygpO1xuICBjb25zdCBnYW1lID0gbmV3IENsYXVzZUNpcmN1aXRHYW1lKHJlbmRlcmVyLCBhdWRpbyk7XG5cbiAgYXdhaXQgUHJvbWlzZS5hbGwoW2F1ZGlvLmluaXQoKSwgZ2FtZS5pbml0KCldKTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtBQUNGLFlBQU0sTUFBTSxXQUFXLGNBQWMsUUFBUSxHQUFHO0FBQ2hELFVBQUksUUFBUSxRQUFRLFFBQVEsT0FBVyxRQUFPO0FBQzlDLGFBQU8sS0FBSyxNQUFNLEdBQUc7QUFBQSxJQUN2QixRQUFRO0FBQ04sYUFBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBRUEsV0FBUyxrQkFBa0IsS0FBYSxPQUFzQjtBQUM1RCxRQUFJO0FBQ0YsVUFBSSxVQUFVLFFBQVc7QUFDdkIsbUJBQVcsY0FBYyxXQUFXLEdBQUc7QUFDdkM7QUFBQSxNQUNGO0FBQ0EsWUFBTSxhQUFhLEtBQUssVUFBVSxLQUFLO0FBQ3ZDLFVBQUksZUFBZSxRQUFXO0FBQzVCLG1CQUFXLGNBQWMsUUFBUSxLQUFLLFVBQVU7QUFBQSxNQUNsRDtBQUFBLElBQ0YsUUFBUTtBQUFBLElBRVI7QUFBQSxFQUNGO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxjQUE2QjtBQUMzRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixjQUFNLFFBQVEsTUFBTTtBQUFBLFVBQWdCO0FBQUEsVUFBUyxNQUMzQyxRQUFRLElBQU8sS0FBSyxZQUFZO0FBQUEsUUFDbEM7QUFDQSxlQUFPLFVBQVUsUUFBUSxVQUFVLFNBQVksZUFBZTtBQUFBLE1BQ2hFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLFdBQU8saUJBQWlCLEtBQUssWUFBWTtBQUFBLEVBQzNDO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxPQUFzQjtBQUNwRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixlQUFPLE1BQU0sZ0JBQWdCLFNBQVMsTUFBTSxRQUFRLElBQUksS0FBSyxLQUFLLENBQUM7QUFBQSxNQUNyRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxzQkFBa0IsS0FBSyxLQUFLO0FBQzVCLFdBQU87QUFBQSxFQUNUO0FBb0JBLFdBQVMsNkJBQ1AsTUFDQSxTQUNNO0FBQ04sUUFBSSxTQUFTLFVBQWEsU0FBUyxLQUFNO0FBQ3pDLFFBQUksUUFBUSxLQUFLO0FBQ2Ysd0JBQWtCLFFBQVEsS0FBSyxJQUFJO0FBQUEsSUFDckMsV0FBVyxPQUFPLFNBQVMsWUFBWSxDQUFDLE1BQU0sUUFBUSxJQUFJLEdBQUc7QUFDM0QsaUJBQVcsQ0FBQyxHQUFHLENBQUMsS0FBSyxPQUFPLFFBQVEsSUFBK0IsR0FBRztBQUNwRSxZQUFJLE1BQU0sT0FBVyxtQkFBa0IsR0FBRyxDQUFDO0FBQUEsTUFDN0M7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLGlCQUFlLHNCQUNiLE1BQ0EsU0FDZTtBQUNmLFFBQUksU0FBUyxVQUFhLFNBQVMsS0FBTTtBQUN6QyxRQUFJLFFBQVEsS0FBSztBQUNmLFlBQU0sVUFBVSxRQUFRLEtBQUssSUFBSTtBQUFBLElBQ25DLFdBQVcsT0FBTyxTQUFTLFlBQVksQ0FBQyxNQUFNLFFBQVEsSUFBSSxHQUFHO0FBQzNELFlBQU0sUUFBUTtBQUFBLFFBQ1osT0FBTyxRQUFRLElBQStCLEVBQzNDLE9BQU8sQ0FBQyxDQUFDLEVBQUUsQ0FBQyxNQUFNLE1BQU0sTUFBUyxFQUNqQyxJQUFJLENBQUMsQ0FBQyxHQUFHLENBQUMsTUFBTSxVQUFVLEdBQUcsQ0FBQyxDQUFDO0FBQUEsTUFDcEM7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQU9PLFdBQVMsaUJBQ2QsVUFDQSxVQUEyQixDQUFDLEdBQ2hCO0FBQ1osVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsY0FBYyxDQUFDLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUN6RCxhQUFPLFFBQVEsV0FBVyxPQUFPLFdBQVc7QUFDMUMsY0FBTSxPQUFPLE1BQU0sU0FBUyxNQUFNO0FBQ2xDLFlBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGdCQUFNLHNCQUFzQixNQUFNLE9BQU87QUFDekMsaUJBQU87QUFBQSxRQUNUO0FBSUEscUNBQTZCLE1BQU0sT0FBTztBQUMxQyxlQUFPO0FBQUEsTUFDVCxHQUFHLE9BQU87QUFBQSxJQUNaO0FBRUEsUUFBSSxXQUFXO0FBQ2YsVUFBTSxNQUFNLE9BQU8sV0FBbUI7QUFDcEMsVUFBSSxTQUFVO0FBQ2QsVUFBSTtBQUNGLGNBQU0sT0FBTyxNQUFNLFNBQVMsTUFBTTtBQUNsQyxjQUFNLHNCQUFzQixNQUFNLE9BQU87QUFBQSxNQUMzQyxTQUFTLE9BQU87QUFDZCxnQkFBUSxNQUFNLHdCQUF3QixLQUFLO0FBQUEsTUFDN0M7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksZ0JBQWdCO0FBQ2xDLFVBQU0sZUFBZSxFQUFDLFFBQVEsTUFBTSxPQUFNO0FBQzFDLFVBQU0sTUFBTyxXQUFxQztBQUNsRCxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsU0FBSztBQUFBLE1BQ0g7QUFBQSxNQUNBLE1BQU07QUFDSixZQUFJLEtBQUssb0JBQW9CLFNBQVUsTUFBSyxJQUFJLGtCQUFrQjtBQUFBLE1BQ3BFO0FBQUEsTUFDQTtBQUFBLElBQ0Y7QUFDQSxTQUFLLGlCQUFpQixZQUFZLE1BQU0sS0FBSyxJQUFJLFVBQVUsR0FBRyxZQUFZO0FBRTFFLFVBQU0sY0FBYyxRQUFRLGNBQWM7QUFDMUMsUUFBSSxRQUErQztBQUNuRCxRQUFJLE9BQU8sU0FBUyxXQUFXLEtBQUssY0FBYyxHQUFHO0FBQ25ELFlBQU0sWUFBWSxLQUFLLElBQUksS0FBTSxXQUFXO0FBQzVDLGNBQVEsWUFBWSxNQUFNLEtBQUssSUFBSSxVQUFVLEdBQUcsU0FBUztBQUFBLElBQzNEO0FBRUEsV0FBTyxNQUFNO0FBQ1gsaUJBQVc7QUFDWCxZQUFNLE1BQU07QUFDWixVQUFJLFVBQVUsS0FBTSxlQUFjLEtBQUs7QUFBQSxJQUN6QztBQUFBLEVBQ0Y7OztBQ3ZNQSxXQUFTLFFBQVEsR0FBbUI7QUFDbEMsV0FBTyxPQUFPLFNBQVMsQ0FBQyxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLENBQUMsQ0FBQyxJQUFJO0FBQUEsRUFDNUQ7QUFFQSxpQkFBZSxjQUFjLEtBQXNDO0FBQ2pFLFVBQU0sTUFBTSxNQUFNLFVBQTBCLEtBQUssSUFBSTtBQUNyRCxXQUFPLE9BQU8sUUFBUSxZQUFZLE1BQU07QUFBQSxFQUMxQztBQUVBLFdBQVMsZUFBZSxLQUFhLE9BQXNCO0FBQ3pELFNBQUssVUFBVSxLQUFLLEtBQUs7QUFBQSxFQUMzQjtBQUdPLFdBQVMsWUFBWSxVQUF3QixDQUFDLEdBQWlCO0FBQ3BFLFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksUUFBUSxRQUFRLFFBQVEsU0FBUyxLQUFLO0FBQzFDLFVBQU0saUJBQWlCLFFBQVE7QUFDL0IsVUFBTSxxQkFBcUIsS0FBSyxJQUFJLEdBQUcsUUFBUSxzQkFBc0IsRUFBRTtBQUN2RSxVQUFNLE1BQU0sUUFBUSxRQUFRLE1BQU0sWUFBWSxJQUFJO0FBRWxELFFBQUksTUFBMkI7QUFDL0IsUUFBSSxhQUE4QjtBQUNsQyxRQUFJLFVBQTJCO0FBQy9CLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxXQUFXO0FBQ2YsUUFBSSxvQkFBb0I7QUFFeEIsVUFBTSxXQUFXLG9CQUFJLElBQXlCO0FBQzlDLFVBQU0sVUFBVSxvQkFBSSxJQUF5QjtBQUM3QyxVQUFNLGVBQWUsb0JBQUksSUFBMkI7QUFDcEQsVUFBTSxpQkFBaUIsb0JBQUksSUFBWTtBQUN2QyxVQUFNLGlCQUFpQixvQkFBSSxJQUF5QztBQUNwRSxVQUFNLFlBQVksb0JBQUksSUFBb0I7QUFFMUMsUUFBSSxhQUlPO0FBQ1gsUUFBSSxhQUF5RDtBQUM3RCxRQUFJLGdCQUErQjtBQUNuQyxRQUFJLGdCQUFnQjtBQUVwQixRQUFJLGdCQUFnQjtBQUNsQixXQUFLLGNBQWMsY0FBYyxFQUFFLEtBQUssQ0FBQyxVQUFVO0FBQ2pELFlBQUksQ0FBQyxZQUFZLENBQUMscUJBQXFCLFVBQVUsTUFBTTtBQUNyRCxrQkFBUTtBQUNSLG9CQUFVO0FBQUEsUUFDWjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFlBQWtCO0FBQ3pCLFVBQUksV0FBWSxZQUFXLEtBQUssUUFBUSxRQUFRLElBQUk7QUFDcEQsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQ2xDLFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUFBLElBQ3BDO0FBRUEsYUFBUyxnQkFBcUM7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFDckIsVUFBSSxJQUFLLFFBQU87QUFDaEIsWUFBTSxPQUNKLFFBQVEsa0JBQ1AsTUFBTTtBQUNMLGNBQU0sV0FDSixXQUFXLGdCQUNWLFdBQ0U7QUFDTCxZQUFJLENBQUMsU0FBVSxPQUFNLElBQUksTUFBTSwwQkFBMEI7QUFDekQsZUFBTyxJQUFJLFNBQVM7QUFBQSxNQUN0QjtBQUNGLFVBQUk7QUFDRixjQUFNLEtBQUs7QUFDWCxxQkFBYSxJQUFJLFdBQVc7QUFDNUIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGtCQUFVLElBQUksV0FBVztBQUN6QixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLG1CQUFXLFFBQVEsSUFBSSxXQUFXO0FBQ2xDLGtCQUFVO0FBQ1YsZUFBTztBQUFBLE1BQ1QsUUFBUTtBQUNOLGNBQU07QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxXQUFXLEtBQWdEO0FBQ3hFLFVBQUk7QUFFRixjQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sR0FBRyxDQUFDO0FBQ25DLFlBQUksQ0FBQyxJQUFJLEdBQUksUUFBTztBQUNwQixlQUFPLE1BQU0sSUFBSSxZQUFZO0FBQUEsTUFDL0IsUUFBUTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLGNBQWMsVUFBK0M7QUFDMUUsVUFBSSxTQUFVLFFBQU87QUFDckIsWUFBTSxTQUFTLFFBQVEsSUFBSSxRQUFRO0FBQ25DLFVBQUksT0FBUSxRQUFPO0FBQ25CLFlBQU0sV0FBVyxlQUFlLElBQUksUUFBUTtBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUVyQixZQUFNLFFBQVEsWUFBWTtBQUN4QixZQUFJO0FBQ0YsZ0JBQU0sY0FBYyxhQUFhLElBQUksUUFBUTtBQUM3QyxjQUFJLGFBQWE7QUFDZixrQkFBTTtBQUNOLGdCQUFJLFNBQVUsUUFBTztBQUNyQixrQkFBTSxZQUFZLFFBQVEsSUFBSSxRQUFRO0FBQ3RDLGdCQUFJLFVBQVcsUUFBTztBQUFBLFVBQ3hCO0FBQ0EsZ0JBQU0sV0FBVyxjQUFjO0FBQy9CLGNBQUksQ0FBQyxTQUFVLFFBQU87QUFDdEIsY0FBSSxRQUFRLFNBQVMsSUFBSSxRQUFRO0FBQ2pDLGNBQUksQ0FBQyxPQUFPO0FBQ1YsZ0JBQUksZUFBZSxJQUFJLFFBQVEsRUFBRyxRQUFPO0FBQ3pDLGtCQUFNLFVBQVUsTUFBTSxXQUFXLFFBQVE7QUFDekMsZ0JBQUksQ0FBQyxXQUFXLFNBQVUsUUFBTztBQUNqQyxvQkFBUTtBQUFBLFVBQ1Y7QUFFQSxnQkFBTSxNQUFNLE1BQU0sU0FBUyxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUN6RCxjQUFJLFNBQVUsUUFBTztBQUNyQixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsa0JBQVEsSUFBSSxVQUFVLEdBQUc7QUFDekIsaUJBQU87QUFBQSxRQUNULFFBQVE7QUFDTixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsaUJBQU87QUFBQSxRQUNULFVBQUU7QUFDQSx5QkFBZSxPQUFPLFFBQVE7QUFBQSxRQUNoQztBQUFBLE1BQ0YsR0FBRztBQUNILHFCQUFlLElBQUksVUFBVSxJQUFJO0FBQ2pDLGFBQU87QUFBQSxJQUNUO0FBRUEsYUFBUyxRQUFRLFNBQVMsR0FBUztBQUNqQztBQUNBLG1CQUFhO0FBQ2Isc0JBQWdCO0FBQ2hCLFVBQUksQ0FBQyxXQUFZO0FBQ2pCLFlBQU0sU0FBUztBQUNmLG1CQUFhO0FBQ2IsVUFBSTtBQUNGLFlBQUksU0FBUyxLQUFLLE9BQU8sT0FBTyxLQUFLLEtBQUsseUJBQXlCO0FBQ2pFLGdCQUFNLElBQUksSUFBSTtBQUNkLGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsQ0FBQztBQUMxQyxpQkFBTyxLQUFLLEtBQUssaUJBQWlCLE9BQU8sS0FBSyxLQUFLLE9BQU8sQ0FBQztBQUMzRCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLEdBQUcsSUFBSSxTQUFTLEdBQUk7QUFDN0QsaUJBQU8sT0FBTyxLQUFLLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDdEMsT0FBTztBQUNMLGlCQUFPLE9BQU8sS0FBSztBQUFBLFFBQ3JCO0FBQUEsTUFDRixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxhQUFTLFlBQVksS0FBYSxNQUFzQixLQUFtQjtBQUN6RSxzQkFBZ0I7QUFDaEIsV0FBSyxjQUFjLEdBQUcsRUFBRSxLQUFLLENBQUMsV0FBVztBQUN2QyxZQUFJLFFBQVEsaUJBQWlCLGtCQUFrQixLQUFLO0FBQ2xELDBCQUFnQjtBQUFBLFFBQ2xCO0FBQ0EsWUFBSSxZQUFZLFFBQVEsaUJBQWlCLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxTQUFTO0FBQ3BFO0FBQUEsUUFDRjtBQUNBLFlBQUksSUFBSSxVQUFVLGFBQWE7QUFDN0IsdUJBQWEsRUFBQyxLQUFLLEtBQUk7QUFDdkI7QUFBQSxRQUNGO0FBQ0EsY0FBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsY0FBTSxZQUFZLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsZUFBTyxTQUFTO0FBQ2hCLGVBQU8sT0FBTyxLQUFLLFFBQVE7QUFDM0IsZUFBTyxRQUFRLElBQUk7QUFDbkIsYUFBSyxRQUFRLE9BQU87QUFDcEIsY0FBTSxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssVUFBVSxDQUFDO0FBQzNDLFlBQUksU0FBUyxLQUFLLEtBQUssS0FBSyx5QkFBeUI7QUFDbkQsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsZUFBSyxLQUFLLGlCQUFpQixHQUFHLENBQUM7QUFDL0IsZUFBSyxLQUFLLHdCQUF3QixXQUFXLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDaEUsT0FBTztBQUNMLGVBQUssS0FBSyxRQUFRO0FBQUEsUUFDcEI7QUFDQSxlQUFPLFVBQVUsTUFBTTtBQUNyQixjQUFJLFlBQVksV0FBVyxRQUFRO0FBQ2pDLHlCQUFhO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLE1BQU07QUFDYixxQkFBYSxFQUFDLEtBQUssUUFBUSxLQUFJO0FBQUEsTUFDakMsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFFBQVEsVUFBa0IsT0FBdUIsQ0FBQyxHQUFTO0FBQ2xFLFVBQUksU0FBVTtBQUNkLFVBQUksWUFBWSxRQUFRLFlBQVksa0JBQWtCLFNBQVU7QUFDaEUsY0FBUSxLQUFLLFVBQVUsQ0FBQztBQUN4QixZQUFNLE1BQU0sRUFBRTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxhQUFhO0FBQy9DLHFCQUFhLEVBQUMsS0FBSyxVQUFVLEtBQUk7QUFDakM7QUFBQSxNQUNGO0FBQ0Esa0JBQVksVUFBVSxNQUFNLEdBQUc7QUFBQSxJQUNqQztBQUVBLG1CQUFlLFNBQXdCO0FBQ3JDLFVBQUksU0FBVTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxTQUFVO0FBQ2YsVUFBSSxTQUFTLFVBQVUsYUFBYTtBQUNsQyxZQUFJO0FBQ0YsZ0JBQU0sU0FBUyxPQUFPO0FBQUEsUUFDeEIsUUFBUTtBQUNOO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFNBQVMsVUFBVSxXQUFXO0FBQ2hDLGNBQU0sTUFBTTtBQUNaLFlBQUksY0FBYyxDQUFDLFVBQVU7QUFDM0IsZ0JBQU0sRUFBQyxLQUFLLEtBQUksSUFBSTtBQUNwQix1QkFBYTtBQUNiLHNCQUFZLEtBQUssTUFBTSxhQUFhO0FBQUEsUUFDdEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFVBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsUUFBSSxLQUFLLGtCQUFrQjtBQUN6QixZQUFNLFlBQVksTUFBTTtBQUN0QixhQUFLLE9BQU87QUFBQSxNQUNkO0FBQ0EsVUFBSSxpQkFBaUIsZUFBZSxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUNyRSxVQUFJLGlCQUFpQixXQUFXLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQUEsSUFDbkU7QUFFQSxXQUFPO0FBQUEsTUFDTCxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQTtBQUFBLE1BQ0EsTUFBTSxLQUFLLFFBQVE7QUFDakIsWUFBSSxTQUFVLFFBQU8sRUFBQyxRQUFRLENBQUMsR0FBRyxRQUFRLE9BQU8sS0FBSyxNQUFNLEVBQUM7QUFDN0QsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFFBQVE7QUFBQSxVQUNaLE9BQU8sUUFBUSxNQUFNLEVBQUUsSUFBSSxDQUFDLENBQUMsS0FBSyxHQUFHLE1BQU07QUFDekMsMkJBQWUsSUFBSSxHQUFHO0FBQ3RCLGtCQUFNLFFBQVEsWUFBWTtBQUN4QixvQkFBTSxRQUFRLE1BQU0sV0FBVyxHQUFHO0FBQ2xDLGtCQUFJLENBQUMsU0FBUyxVQUFVO0FBQ3RCLHVCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsY0FDRjtBQUNBLGtCQUFJLEtBQUs7QUFDUCxvQkFBSTtBQUNGLHdCQUFNLE1BQU0sTUFBTSxJQUFJLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3BELHNCQUFJLFVBQVU7QUFDWiwyQkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGtCQUNGO0FBQ0EsMEJBQVEsSUFBSSxLQUFLLEdBQUc7QUFDcEIseUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRixRQUFRO0FBQ04seUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRjtBQUFBLGNBQ0Y7QUFDQSx1QkFBUyxJQUFJLEtBQUssS0FBSztBQUN2QixxQkFBTyxLQUFLLEdBQUc7QUFBQSxZQUNqQixHQUFHO0FBQ0gsa0JBQU0sVUFBVSxLQUFLLFFBQVEsTUFBTTtBQUNqQyxrQkFBSSxhQUFhLElBQUksR0FBRyxNQUFNLFNBQVM7QUFDckMsNkJBQWEsT0FBTyxHQUFHO0FBQUEsY0FDekI7QUFBQSxZQUNGLENBQUM7QUFDRCx5QkFBYSxJQUFJLEtBQUssT0FBTztBQUM3QixtQkFBTztBQUFBLFVBQ1QsQ0FBQztBQUFBLFFBQ0g7QUFDQSxlQUFPLEVBQUMsUUFBUSxPQUFNO0FBQUEsTUFDeEI7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0EsUUFBUSxVQUFVLE9BQU8sQ0FBQyxHQUFHO0FBQzNCLFlBQUksWUFBWSxNQUFPO0FBQ3ZCLGNBQU0sV0FBVyxjQUFjO0FBQy9CLFlBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxlQUFlLENBQUMsUUFBUztBQUM3RCxjQUFNLFNBQVMsS0FBSyxZQUFZO0FBQ2hDLGNBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBTSxPQUFPLFVBQVUsSUFBSSxRQUFRO0FBQ25DLFlBQUksU0FBUyxLQUFLLFNBQVMsVUFBYSxJQUFJLE9BQU8sT0FBUTtBQUMzRCxrQkFBVSxJQUFJLFVBQVUsQ0FBQztBQUV6QixhQUFLLGNBQWMsUUFBUSxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQzVDLGNBQUksWUFBWSxTQUFTLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxRQUFTO0FBQ3RELGdCQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsZ0JBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsaUJBQU8sU0FBUztBQUNoQixnQkFBTSxXQUFXLEtBQUssUUFBUTtBQUM5QixnQkFBTSxTQUFTLEtBQUssVUFBVTtBQUM5QixjQUFJLE9BQU8sY0FBYztBQUN2QixtQkFBTyxhQUFhLFFBQ2xCLFNBQVMsSUFDTCxLQUFLLElBQUksTUFBTSxZQUFZLEtBQUssT0FBTyxJQUFJLElBQUksS0FBSyxNQUFNLElBQzFEO0FBQUEsVUFDUjtBQUNBLGVBQUssS0FBSyxRQUFRLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsaUJBQU8sUUFBUSxJQUFJO0FBQ25CLGVBQUssUUFBUSxPQUFPO0FBQ3BCLGlCQUFPLE1BQU07QUFBQSxRQUNmLENBQUM7QUFBQSxNQUNIO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFDYiw0QkFBb0I7QUFDcEIsZ0JBQVEsUUFBUSxJQUFJO0FBQ3BCLGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUFBLE1BQzFEO0FBQUEsTUFDQSxhQUFhO0FBQ1gsNEJBQW9CO0FBQ3BCLGdCQUFRLENBQUM7QUFDVCxrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFDeEQsZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUFBLE1BQ2YsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxVQUFVO0FBQ1IsbUJBQVc7QUFDWCxnQkFBUTtBQUNSLGNBQU0sTUFBTTtBQUNaLGNBQU0sVUFBVTtBQUNoQixjQUFNO0FBQ04scUJBQWE7QUFDYixrQkFBVTtBQUNWLGtCQUFVO0FBQ1YsYUFBSyxTQUFTLFFBQVEsRUFBRSxNQUFNLE1BQU07QUFBQSxRQUFDLENBQUM7QUFBQSxNQUN4QztBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUMxYk8sTUFBTSxnQkFBTixNQUFvQjtBQUFBLElBQ2pCLFFBQVEsWUFBWTtBQUFBLE1BQzFCLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLGdCQUFnQjtBQUFBLElBQ2xCLENBQUM7QUFBQSxJQUNPLFlBQVk7QUFBQSxJQUNaLGFBQWE7QUFBQSxJQUVyQixNQUFNLE9BQXNCO0FBQzFCLFVBQUk7QUFDRixjQUFNLE1BQU0sTUFBTSxLQUFLLE1BQU0sS0FBSztBQUFBLFVBQ2hDLEtBQUs7QUFBQSxRQUNQLENBQUM7QUFDRCxhQUFLLFlBQVksSUFBSSxPQUFPLFNBQVMsS0FBSztBQUFBLE1BQzVDLFFBQVE7QUFDTixhQUFLLFlBQVk7QUFBQSxNQUNuQjtBQUFBLElBQ0Y7QUFBQSxJQUVBLG9CQUEwQjtBQUN4QixXQUFLLE1BQU0sT0FBTztBQUNsQixVQUFJLEtBQUssYUFBYSxDQUFDLEtBQUssWUFBWTtBQUN0QyxhQUFLLGFBQWE7QUFDbEIsYUFBSyxNQUFNLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLElBQUksQ0FBQztBQUFBLE1BQ3ZEO0FBQUEsSUFDRjtBQUFBLElBRUEsYUFBc0I7QUFDcEIsV0FBSyxNQUFNLE9BQU87QUFDbEIsV0FBSyxNQUFNLFdBQVc7QUFDdEIsYUFBTyxLQUFLLE1BQU0sUUFBUTtBQUFBLElBQzVCO0FBQUEsSUFFQSxVQUFtQjtBQUNqQixhQUFPLEtBQUssTUFBTSxRQUFRO0FBQUEsSUFDNUI7QUFBQTtBQUFBLElBR0EsYUFBbUI7QUFDakIsWUFBTSxNQUFNLEtBQUssTUFBTTtBQUN2QixZQUFNLE1BQU0sS0FBSyxNQUFNO0FBQ3ZCLFVBQUksQ0FBQyxPQUFPLENBQUMsT0FBTyxLQUFLLE1BQU0sUUFBUSxFQUFHO0FBRTFDLFlBQU0sTUFBTSxJQUFJO0FBQ2hCLFlBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxZQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLFVBQUksT0FBTztBQUNYLFVBQUksVUFBVSxlQUFlLEtBQUssR0FBRztBQUNyQyxVQUFJLFVBQVUsNkJBQTZCLE1BQU0sTUFBTSxLQUFLO0FBRTVELFdBQUssS0FBSyxlQUFlLE1BQU8sR0FBRztBQUNuQyxXQUFLLEtBQUssd0JBQXdCLEtBQUssTUFBTSxJQUFLO0FBQ2xELFdBQUssS0FBSyw2QkFBNkIsTUFBTyxNQUFNLEtBQUs7QUFFekQsVUFBSSxRQUFRLElBQUk7QUFDaEIsV0FBSyxRQUFRLEdBQUc7QUFDaEIsVUFBSSxNQUFNLEdBQUc7QUFDYixVQUFJLEtBQUssTUFBTSxJQUFJO0FBQUEsSUFDckI7QUFBQTtBQUFBLElBR0EsV0FBVyxRQUFzQjtBQUMvQixZQUFNLE1BQU0sS0FBSyxNQUFNO0FBQ3ZCLFlBQU0sTUFBTSxLQUFLLE1BQU07QUFDdkIsVUFBSSxDQUFDLE9BQU8sQ0FBQyxPQUFPLEtBQUssTUFBTSxRQUFRLEVBQUc7QUFFMUMsWUFBTSxNQUFNLElBQUk7QUFDaEIsWUFBTSxnQkFBZ0IsS0FBSyxJQUFJLFFBQVEsQ0FBQyxJQUFJO0FBQzVDLFlBQU0sV0FBVyxNQUFNLEtBQUssSUFBSSxHQUFHLGdCQUFnQixFQUFFO0FBR3JELFlBQU0sT0FBTyxJQUFJLGlCQUFpQjtBQUNsQyxZQUFNLFdBQVcsSUFBSSxXQUFXO0FBQ2hDLFdBQUssT0FBTztBQUNaLFdBQUssVUFBVSxlQUFlLEtBQUssR0FBRztBQUN0QyxXQUFLLFVBQVUsNkJBQTZCLElBQUksTUFBTSxLQUFLO0FBQzNELGVBQVMsS0FBSyxlQUFlLE1BQU0sR0FBRztBQUN0QyxlQUFTLEtBQUssNkJBQTZCLE1BQU8sTUFBTSxJQUFJO0FBQzVELFdBQUssUUFBUSxRQUFRO0FBQ3JCLGVBQVMsUUFBUSxHQUFHO0FBQ3BCLFdBQUssTUFBTSxHQUFHO0FBQ2QsV0FBSyxLQUFLLE1BQU0sS0FBSztBQUdyQixZQUFNLFFBQVEsQ0FBQyxVQUFVLFdBQVcsTUFBTSxXQUFXLEdBQUc7QUFDeEQsWUFBTSxRQUFRLENBQUMsTUFBTSxRQUFRO0FBQzNCLGNBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxjQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGNBQU0sSUFBSSxNQUFNLE1BQU07QUFDdEIsWUFBSSxPQUFPLFFBQVEsSUFBSSxTQUFTO0FBQ2hDLFlBQUksVUFBVSxlQUFlLE1BQU0sQ0FBQztBQUVwQyxhQUFLLEtBQUssZUFBZSxNQUFPLENBQUM7QUFDakMsYUFBSyxLQUFLLHdCQUF3QixPQUFPLE1BQU0sTUFBTSxJQUFJLEtBQUs7QUFDOUQsYUFBSyxLQUFLLDZCQUE2QixNQUFPLElBQUksSUFBSTtBQUV0RCxZQUFJLFFBQVEsSUFBSTtBQUNoQixhQUFLLFFBQVEsR0FBRztBQUNoQixZQUFJLE1BQU0sQ0FBQztBQUNYLFlBQUksS0FBSyxJQUFJLElBQUk7QUFBQSxNQUNuQixDQUFDO0FBQUEsSUFDSDtBQUFBO0FBQUEsSUFHQSxpQkFBaUIsV0FBMEI7QUFDekMsWUFBTSxNQUFNLEtBQUssTUFBTTtBQUN2QixZQUFNLE1BQU0sS0FBSyxNQUFNO0FBQ3ZCLFVBQUksQ0FBQyxPQUFPLENBQUMsT0FBTyxLQUFLLE1BQU0sUUFBUSxFQUFHO0FBRTFDLFlBQU0sTUFBTSxJQUFJO0FBRWhCLFVBQUksV0FBVztBQUViLGNBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxjQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLFlBQUksT0FBTztBQUNYLFlBQUksVUFBVSxlQUFlLEtBQUssR0FBRztBQUNyQyxZQUFJLFVBQVUsNkJBQTZCLEtBQUssTUFBTSxJQUFJO0FBQzFELGFBQUssS0FBSyxlQUFlLE1BQU0sR0FBRztBQUNsQyxhQUFLLEtBQUssNkJBQTZCLE1BQU8sTUFBTSxJQUFJO0FBQ3hELFlBQUksUUFBUSxJQUFJO0FBQ2hCLGFBQUssUUFBUSxHQUFHO0FBQ2hCLFlBQUksTUFBTSxHQUFHO0FBQ2IsWUFBSSxLQUFLLE1BQU0sSUFBSTtBQUNuQjtBQUFBLE1BQ0Y7QUFHQSxZQUFNLE9BQU8sSUFBSSxpQkFBaUI7QUFDbEMsWUFBTSxXQUFXLElBQUksV0FBVztBQUNoQyxXQUFLLE9BQU87QUFDWixXQUFLLFVBQVUsZUFBZSxLQUFLLEdBQUc7QUFDdEMsV0FBSyxVQUFVLHdCQUF3QixJQUFJLE1BQU0sSUFBSTtBQUNyRCxlQUFTLEtBQUssZUFBZSxLQUFLLEdBQUc7QUFDckMsZUFBUyxLQUFLLDZCQUE2QixNQUFPLE1BQU0sR0FBRztBQUMzRCxXQUFLLFFBQVEsUUFBUTtBQUNyQixlQUFTLFFBQVEsR0FBRztBQUNwQixXQUFLLE1BQU0sR0FBRztBQUNkLFdBQUssS0FBSyxNQUFNLElBQUk7QUFHcEIsWUFBTSxhQUFhLEtBQUssTUFBTSxJQUFJLGFBQWEsSUFBSTtBQUNuRCxZQUFNLFNBQVMsSUFBSSxhQUFhLEdBQUcsWUFBWSxJQUFJLFVBQVU7QUFDN0QsWUFBTSxPQUFPLE9BQU8sZUFBZSxDQUFDO0FBQ3BDLGVBQVMsSUFBSSxHQUFHLElBQUksWUFBWSxLQUFLO0FBQ25DLGFBQUssQ0FBQyxLQUFLLEtBQUssT0FBTyxJQUFJLElBQUksS0FBSyxLQUFLLElBQUksQ0FBQyxLQUFLLGFBQWEsS0FBSztBQUFBLE1BQ3ZFO0FBQ0EsWUFBTSxRQUFRLElBQUksbUJBQW1CO0FBQ3JDLFlBQU0sU0FBUztBQUVmLFlBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxhQUFPLE9BQU87QUFDZCxhQUFPLFVBQVUsZUFBZSxNQUFNLEdBQUc7QUFDekMsYUFBTyxFQUFFLGVBQWUsS0FBSyxHQUFHO0FBRWhDLFlBQU0sUUFBUSxJQUFJLFdBQVc7QUFDN0IsWUFBTSxLQUFLLGVBQWUsTUFBTSxHQUFHO0FBQ25DLFlBQU0sS0FBSyw2QkFBNkIsTUFBTyxNQUFNLElBQUk7QUFFekQsWUFBTSxRQUFRLE1BQU07QUFDcEIsYUFBTyxRQUFRLEtBQUs7QUFDcEIsWUFBTSxRQUFRLEdBQUc7QUFDakIsWUFBTSxNQUFNLEdBQUc7QUFBQSxJQUNqQjtBQUFBO0FBQUEsSUFHQSxlQUFxQjtBQUNuQixZQUFNLE1BQU0sS0FBSyxNQUFNO0FBQ3ZCLFlBQU0sTUFBTSxLQUFLLE1BQU07QUFDdkIsVUFBSSxDQUFDLE9BQU8sQ0FBQyxPQUFPLEtBQUssTUFBTSxRQUFRLEVBQUc7QUFFMUMsWUFBTSxNQUFNLElBQUk7QUFDaEIsWUFBTSxNQUFNLElBQUksaUJBQWlCO0FBQ2pDLFlBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsVUFBSSxPQUFPO0FBQ1gsVUFBSSxVQUFVLGVBQWUsS0FBSyxHQUFHO0FBQ3JDLFVBQUksVUFBVSw2QkFBNkIsSUFBSSxNQUFNLElBQUk7QUFDekQsV0FBSyxLQUFLLGVBQWUsTUFBTSxHQUFHO0FBQ2xDLFdBQUssS0FBSyw2QkFBNkIsTUFBTyxNQUFNLElBQUk7QUFFeEQsVUFBSSxRQUFRLElBQUk7QUFDaEIsV0FBSyxRQUFRLEdBQUc7QUFDaEIsVUFBSSxNQUFNLEdBQUc7QUFDYixVQUFJLEtBQUssTUFBTSxJQUFJO0FBQUEsSUFDckI7QUFBQTtBQUFBLElBR0EsY0FBb0I7QUFDbEIsWUFBTSxNQUFNLEtBQUssTUFBTTtBQUN2QixZQUFNLE1BQU0sS0FBSyxNQUFNO0FBQ3ZCLFVBQUksQ0FBQyxPQUFPLENBQUMsT0FBTyxLQUFLLE1BQU0sUUFBUSxFQUFHO0FBRTFDLFlBQU0sTUFBTSxJQUFJO0FBQ2hCLFlBQU0sYUFBYSxLQUFLLE1BQU0sSUFBSSxhQUFhLElBQUk7QUFDbkQsWUFBTSxTQUFTLElBQUksYUFBYSxHQUFHLFlBQVksSUFBSSxVQUFVO0FBQzdELFlBQU0sT0FBTyxPQUFPLGVBQWUsQ0FBQztBQUNwQyxlQUFTLElBQUksR0FBRyxJQUFJLFlBQVksS0FBSztBQUNuQyxhQUFLLENBQUMsS0FBSyxLQUFLLE9BQU8sSUFBSSxJQUFJLEtBQUssS0FBSyxJQUFLLElBQUksYUFBYyxLQUFLLEVBQUU7QUFBQSxNQUN6RTtBQUNBLFlBQU0sUUFBUSxJQUFJLG1CQUFtQjtBQUNyQyxZQUFNLFNBQVM7QUFFZixZQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsYUFBTyxPQUFPO0FBQ2QsYUFBTyxVQUFVLGVBQWUsTUFBTSxHQUFHO0FBRXpDLFlBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsV0FBSyxLQUFLLGVBQWUsTUFBTSxHQUFHO0FBQ2xDLFdBQUssS0FBSyw2QkFBNkIsTUFBTyxNQUFNLElBQUk7QUFFeEQsWUFBTSxRQUFRLE1BQU07QUFDcEIsYUFBTyxRQUFRLElBQUk7QUFDbkIsV0FBSyxRQUFRLEdBQUc7QUFDaEIsWUFBTSxNQUFNLEdBQUc7QUFBQSxJQUNqQjtBQUFBO0FBQUEsSUFHQSxzQkFBNEI7QUFDMUIsWUFBTSxNQUFNLEtBQUssTUFBTTtBQUN2QixZQUFNLE1BQU0sS0FBSyxNQUFNO0FBQ3ZCLFVBQUksQ0FBQyxPQUFPLENBQUMsT0FBTyxLQUFLLE1BQU0sUUFBUSxFQUFHO0FBRTFDLFlBQU0sTUFBTSxJQUFJO0FBQ2hCLFlBQU0sUUFBUSxDQUFDLEtBQU8sUUFBUSxRQUFRLE1BQU07QUFDNUMsWUFBTSxRQUFRLENBQUMsTUFBTSxNQUFNO0FBQ3pCLGNBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxjQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGNBQU0sSUFBSSxNQUFNLElBQUk7QUFDcEIsWUFBSSxPQUFPLElBQUksTUFBTSxJQUFJLGFBQWE7QUFDdEMsWUFBSSxVQUFVLGVBQWUsTUFBTSxDQUFDO0FBRXBDLGFBQUssS0FBSyxlQUFlLE1BQU8sQ0FBQztBQUNqQyxhQUFLLEtBQUssd0JBQXdCLEtBQUssSUFBSSxJQUFJO0FBQy9DLGFBQUssS0FBSyw2QkFBNkIsTUFBTyxJQUFJLElBQUk7QUFFdEQsWUFBSSxRQUFRLElBQUk7QUFDaEIsYUFBSyxRQUFRLEdBQUc7QUFDaEIsWUFBSSxNQUFNLENBQUM7QUFDWCxZQUFJLEtBQUssSUFBSSxJQUFJO0FBQUEsTUFDbkIsQ0FBQztBQUFBLElBQ0g7QUFBQTtBQUFBLElBR0EsY0FBb0I7QUFDbEIsWUFBTSxNQUFNLEtBQUssTUFBTTtBQUN2QixZQUFNLE1BQU0sS0FBSyxNQUFNO0FBQ3ZCLFVBQUksQ0FBQyxPQUFPLENBQUMsT0FBTyxLQUFLLE1BQU0sUUFBUSxFQUFHO0FBRTFDLFlBQU0sTUFBTSxJQUFJO0FBQ2hCLFlBQU0sUUFBUSxDQUFDLFFBQVEsUUFBUSxNQUFNO0FBQ3JDLFlBQU0sUUFBUSxDQUFDLE1BQU0sTUFBTTtBQUN6QixjQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixjQUFNLElBQUksTUFBTSxJQUFJO0FBQ3BCLFlBQUksT0FBTztBQUNYLFlBQUksVUFBVSxlQUFlLE1BQU0sQ0FBQztBQUNwQyxhQUFLLEtBQUssZUFBZSxNQUFPLENBQUM7QUFDakMsYUFBSyxLQUFLLHdCQUF3QixNQUFNLElBQUksSUFBSTtBQUNoRCxhQUFLLEtBQUssNkJBQTZCLE1BQU8sSUFBSSxJQUFJO0FBQ3RELFlBQUksUUFBUSxJQUFJO0FBQ2hCLGFBQUssUUFBUSxHQUFHO0FBQ2hCLFlBQUksTUFBTSxDQUFDO0FBQ1gsWUFBSSxLQUFLLElBQUksR0FBRztBQUFBLE1BQ2xCLENBQUM7QUFBQSxJQUNIO0FBQUEsRUFDRjs7O0FDck9PLE1BQU0seUJBQU4sTUFBNkI7QUFBQSxJQUMxQjtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBLFdBQVc7QUFBQSxJQUVYLFFBQVE7QUFBQSxJQUNSLFNBQVM7QUFBQSxJQUNULE9BQU87QUFBQSxJQUVQLGVBQWU7QUFBQSxJQUNmLGFBQWE7QUFBQSxJQUNiLFdBQVc7QUFBQSxJQUVYLFlBQXdCLENBQUM7QUFBQSxJQUN6QixRQUFxQixDQUFDO0FBQUEsSUFDdEIsT0FBbUIsQ0FBQztBQUFBLElBRXBCLG1CQUFvRDtBQUFBLElBQ3BELGdCQUFpQyxDQUFDO0FBQUEsSUFFMUMsWUFBWSxRQUEyQixVQUFxQztBQUMxRSxXQUFLLFNBQVM7QUFDZCxZQUFNLFVBQVUsT0FBTyxXQUFXLElBQUk7QUFDdEMsVUFBSSxDQUFDLFNBQVM7QUFDWixjQUFNLElBQUksTUFBTSx3Q0FBd0M7QUFBQSxNQUMxRDtBQUNBLFdBQUssTUFBTTtBQUNYLFdBQUssV0FBVyxZQUFZO0FBQzVCLFdBQUssUUFBUSxLQUFLLFdBQVcsS0FBSyxTQUFTLFdBQVcsSUFBSSxJQUFJO0FBRTlELFdBQUssUUFBUSxJQUFJLE1BQU07QUFDdkIsV0FBSyxNQUFNLFNBQVMsTUFBTTtBQUN4QixhQUFLLFdBQVc7QUFBQSxNQUNsQjtBQUNBLFdBQUssTUFBTSxNQUFNO0FBRWpCLFdBQUssT0FBTztBQUNaLFdBQUssU0FBUztBQUFBLElBQ2hCO0FBQUEsSUFFUSxXQUFpQjtBQUN2QixXQUFLLE9BQU8sQ0FBQztBQUNiLGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGFBQUssS0FBSyxLQUFLO0FBQUEsVUFDYixHQUFHLEtBQUssT0FBTyxJQUFJLEtBQUs7QUFBQSxVQUN4QixHQUFHLEtBQUssT0FBTyxJQUFJLEtBQUs7QUFBQSxVQUN4QixLQUFLLEtBQUssT0FBTyxJQUFJLE9BQU87QUFBQSxVQUM1QixJQUFJLEtBQUssS0FBSyxPQUFPLElBQUk7QUFBQSxVQUN6QixHQUFHLElBQUksS0FBSyxPQUFPLElBQUk7QUFBQSxVQUN2QixPQUFPLE9BQU8sS0FBSyxPQUFPLElBQUk7QUFBQSxVQUM5QixPQUFPLEtBQUssT0FBTyxJQUFJLEtBQUssS0FBSztBQUFBLFFBQ25DLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRjtBQUFBLElBRUEsU0FBZTtBQUNiLFlBQU0sTUFBTSxLQUFLLElBQUksT0FBTyxvQkFBb0IsR0FBRyxDQUFDO0FBQ3BELFdBQUssUUFBUSxLQUFLLElBQUksR0FBRyxPQUFPLFVBQVU7QUFDMUMsV0FBSyxTQUFTLEtBQUssSUFBSSxHQUFHLE9BQU8sV0FBVztBQUM1QyxXQUFLLE9BQU8sUUFBUSxLQUFLLE1BQU0sS0FBSyxRQUFRLEdBQUc7QUFDL0MsV0FBSyxPQUFPLFNBQVMsS0FBSyxNQUFNLEtBQUssU0FBUyxHQUFHO0FBQ2pELFdBQUssSUFBSSxhQUFhLEtBQUssR0FBRyxHQUFHLEtBQUssR0FBRyxDQUFDO0FBRTFDLFVBQUksS0FBSyxZQUFZLEtBQUssT0FBTztBQUMvQixhQUFLLFNBQVMsUUFBUSxLQUFLLE1BQU0sS0FBSyxRQUFRLEdBQUc7QUFDakQsYUFBSyxTQUFTLFNBQVMsS0FBSyxNQUFNLEtBQUssU0FBUyxHQUFHO0FBQ25ELGFBQUssTUFBTSxhQUFhLEtBQUssR0FBRyxHQUFHLEtBQUssR0FBRyxDQUFDO0FBQUEsTUFDOUM7QUFBQSxJQUNGO0FBQUEsSUFFQSxrQkFDRSxZQUNBLFNBQ007QUFDTixXQUFLLG1CQUFtQjtBQUN4QixXQUFLLGdCQUFnQjtBQUFBLElBQ3ZCO0FBQUEsSUFFQSxnQkFBZ0IsUUFBc0I7QUFDcEMsV0FBSyxhQUFhLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLE1BQU0sQ0FBQztBQUFBLElBQ25EO0FBQUEsSUFFQSxlQUFlLEdBQVcsR0FBaUI7QUFDekMsV0FBSyxNQUFNLEtBQUs7QUFBQSxRQUNkO0FBQUEsUUFDQTtBQUFBLFFBQ0EsUUFBUTtBQUFBLFFBQ1IsV0FBVztBQUFBLFFBQ1gsTUFBTTtBQUFBLFFBQ04sU0FBUztBQUFBLFFBQ1QsT0FBTztBQUFBLE1BQ1QsQ0FBQztBQUVELGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGNBQU0sUUFBUyxLQUFLLEtBQUssSUFBSSxJQUFLLE1BQU0sS0FBSyxPQUFPLElBQUksT0FBTztBQUMvRCxjQUFNLFFBQVEsS0FBSyxLQUFLLE9BQU8sSUFBSTtBQUNuQyxhQUFLLFVBQVUsS0FBSztBQUFBLFVBQ2xCO0FBQUEsVUFDQTtBQUFBLFVBQ0EsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsVUFDdEIsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJLFFBQVE7QUFBQSxVQUM5QixNQUFNLE9BQU8sS0FBSyxPQUFPLElBQUk7QUFBQSxVQUM3QixTQUFTO0FBQUEsVUFDVCxNQUFNLElBQUksS0FBSyxPQUFPLElBQUk7QUFBQSxVQUMxQixPQUFPLElBQUksTUFBTSxJQUFJLFlBQVk7QUFBQSxVQUNqQyxTQUFTO0FBQUEsUUFDWCxDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0Y7QUFBQSxJQUVBLGlCQUFpQixHQUFXLEdBQVcsV0FBMEI7QUFDL0QsV0FBSyxXQUFXLFlBQVksT0FBTztBQUNuQyxXQUFLLE1BQU0sS0FBSztBQUFBLFFBQ2Q7QUFBQSxRQUNBO0FBQUEsUUFDQSxRQUFRO0FBQUEsUUFDUixXQUFXO0FBQUEsUUFDWCxNQUFNO0FBQUEsUUFDTixTQUFTO0FBQUEsUUFDVCxPQUFPLFlBQVksWUFBWTtBQUFBLE1BQ2pDLENBQUM7QUFFRCxZQUFNLFFBQVEsWUFBWSxLQUFLO0FBQy9CLGVBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGNBQU0sUUFBUSxLQUFLLE9BQU8sSUFBSSxLQUFLLEtBQUs7QUFDeEMsY0FBTSxRQUFRLE1BQU0sS0FBSyxPQUFPLElBQUk7QUFDcEMsY0FBTSxVQUFVLFlBQ1osQ0FBQyxXQUFXLFdBQVcsU0FBUyxJQUNoQyxDQUFDLFdBQVcsV0FBVyxTQUFTO0FBQ3BDLGFBQUssVUFBVSxLQUFLO0FBQUEsVUFDbEI7QUFBQSxVQUNBO0FBQUEsVUFDQSxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUk7QUFBQSxVQUN0QixJQUFJLEtBQUssSUFBSSxLQUFLLElBQUksUUFBUTtBQUFBLFVBQzlCLE1BQU0sT0FBTyxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQzdCLFNBQVM7QUFBQSxVQUNULE1BQU0sSUFBSSxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQzFCLE9BQU8sUUFBUSxJQUFJLFFBQVEsTUFBTTtBQUFBLFVBQ2pDLFNBQVM7QUFBQSxRQUNYLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRjtBQUFBLElBRUEsZUFBZSxHQUFXLEdBQWlCO0FBQ3pDLGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGNBQU0sUUFBUSxLQUFLLE9BQU8sSUFBSSxLQUFLLEtBQUs7QUFDeEMsY0FBTSxRQUFRLEtBQUssS0FBSyxPQUFPLElBQUk7QUFDbkMsYUFBSyxVQUFVLEtBQUs7QUFBQSxVQUNsQjtBQUFBLFVBQ0E7QUFBQSxVQUNBLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSTtBQUFBLFVBQ3RCLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSTtBQUFBLFVBQ3RCLE1BQU0sT0FBTyxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQzdCLFNBQVM7QUFBQSxVQUNULE1BQU0sSUFBSSxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQzFCLE9BQU87QUFBQSxVQUNQLFNBQVM7QUFBQSxRQUNYLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRjtBQUFBLElBRUEsMkJBQWlDO0FBQy9CLFlBQU0sS0FBSyxLQUFLLFFBQVE7QUFDeEIsWUFBTSxLQUFLLEtBQUssU0FBUztBQUN6QixXQUFLLE1BQU0sS0FBSztBQUFBLFFBQ2QsR0FBRztBQUFBLFFBQ0gsR0FBRztBQUFBLFFBQ0gsUUFBUTtBQUFBLFFBQ1IsV0FBVyxLQUFLLElBQUksS0FBSyxPQUFPLEtBQUssTUFBTSxJQUFJO0FBQUEsUUFDL0MsTUFBTTtBQUFBLFFBQ04sU0FBUztBQUFBLFFBQ1QsT0FBTztBQUFBLE1BQ1QsQ0FBQztBQUNELGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGNBQU0sUUFBUSxLQUFLLE9BQU8sSUFBSSxLQUFLLEtBQUs7QUFDeEMsY0FBTSxRQUFRLEtBQUssS0FBSyxPQUFPLElBQUk7QUFDbkMsYUFBSyxVQUFVLEtBQUs7QUFBQSxVQUNsQixHQUFHLE1BQU0sS0FBSyxPQUFPLElBQUksT0FBTztBQUFBLFVBQ2hDLEdBQUcsTUFBTSxLQUFLLE9BQU8sSUFBSSxPQUFPO0FBQUEsVUFDaEMsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsVUFDdEIsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJLFFBQVE7QUFBQSxVQUM5QixNQUFNLE1BQU0sS0FBSyxPQUFPLElBQUk7QUFBQSxVQUM1QixTQUFTO0FBQUEsVUFDVCxNQUFNLE1BQU0sS0FBSyxPQUFPLElBQUk7QUFBQSxVQUM1QixPQUFPLElBQUksTUFBTSxJQUFJLFlBQVk7QUFBQSxVQUNqQyxTQUFTO0FBQUEsUUFDWCxDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0Y7QUFBQSxJQUVBLE9BQU8sSUFBa0I7QUFDdkIsWUFBTSxZQUFZLEtBQUssSUFBSSxJQUFJLElBQUk7QUFDbkMsV0FBSyxRQUFRO0FBQ2IsV0FBSyxpQkFBaUIsS0FBSyxhQUFhLEtBQUssZ0JBQWdCLEtBQUssSUFBSSxHQUFHLFlBQVksR0FBRztBQUN4RixXQUFLLFdBQVcsS0FBSyxJQUFJLEdBQUcsS0FBSyxXQUFXLFlBQVksR0FBRztBQUUzRCxpQkFBVyxLQUFLLEtBQUssTUFBTTtBQUN6QixVQUFFLEtBQUssRUFBRSxLQUFLO0FBQ2QsVUFBRSxLQUFLLEVBQUUsS0FBSztBQUNkLFlBQUksRUFBRSxJQUFJLEtBQUs7QUFDYixZQUFFLElBQUksS0FBSyxTQUFTO0FBQ3BCLFlBQUUsSUFBSSxLQUFLLE9BQU8sSUFBSSxLQUFLO0FBQUEsUUFDN0I7QUFDQSxZQUFJLEVBQUUsSUFBSSxJQUFLLEdBQUUsSUFBSSxLQUFLLFFBQVE7QUFDbEMsWUFBSSxFQUFFLElBQUksS0FBSyxRQUFRLEdBQUksR0FBRSxJQUFJO0FBQUEsTUFDbkM7QUFFQSxlQUFTLElBQUksS0FBSyxVQUFVLFNBQVMsR0FBRyxLQUFLLEdBQUcsS0FBSztBQUNuRCxjQUFNLElBQUksS0FBSyxVQUFVLENBQUM7QUFDMUIsVUFBRSxRQUFRO0FBQ1YsWUFBSSxFQUFFLFFBQVEsR0FBRztBQUNmLGVBQUssVUFBVSxPQUFPLEdBQUcsQ0FBQztBQUMxQjtBQUFBLFFBQ0Y7QUFDQSxVQUFFLE1BQU0sRUFBRSxVQUFVO0FBQ3BCLFVBQUUsS0FBSyxFQUFFLEtBQUs7QUFDZCxVQUFFLEtBQUssRUFBRSxLQUFLO0FBQUEsTUFDaEI7QUFFQSxlQUFTLElBQUksS0FBSyxNQUFNLFNBQVMsR0FBRyxLQUFLLEdBQUcsS0FBSztBQUMvQyxjQUFNLElBQUksS0FBSyxNQUFNLENBQUM7QUFDdEIsVUFBRSxRQUFRO0FBQ1YsWUFBSSxFQUFFLFFBQVEsR0FBRztBQUNmLGVBQUssTUFBTSxPQUFPLEdBQUcsQ0FBQztBQUN0QjtBQUFBLFFBQ0Y7QUFDQSxjQUFNLFdBQVcsSUFBSSxFQUFFLE9BQU8sRUFBRTtBQUNoQyxVQUFFLFNBQVMsTUFBTSxFQUFFLFlBQVksT0FBTyxJQUFJLEtBQUssSUFBSSxJQUFJLFVBQVUsQ0FBQztBQUFBLE1BQ3BFO0FBQUEsSUFDRjtBQUFBLElBRUEsU0FBZTtBQUNiLFlBQU0sTUFBTSxLQUFLO0FBQ2pCLFlBQU0sSUFBSSxLQUFLO0FBQ2YsWUFBTSxJQUFJLEtBQUs7QUFFZixVQUFJLFlBQVk7QUFDaEIsVUFBSSxTQUFTLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFHdkIsVUFBSSxLQUFLLFlBQVksS0FBSyxNQUFNLGVBQWUsR0FBRztBQUNoRCxjQUFNLFdBQVcsS0FBSyxNQUFNLGVBQWUsS0FBSyxNQUFNO0FBQ3RELGNBQU0sWUFBWSxJQUFJO0FBQ3RCLFlBQUksUUFBUTtBQUNaLFlBQUksUUFBUTtBQUNaLFlBQUksS0FBSztBQUNULFlBQUksS0FBSztBQUNULFlBQUksWUFBWSxVQUFVO0FBQ3hCLGtCQUFRLElBQUk7QUFDWixnQkFBTSxJQUFJLFNBQVM7QUFBQSxRQUNyQixPQUFPO0FBQ0wsa0JBQVEsSUFBSTtBQUNaLGdCQUFNLElBQUksU0FBUztBQUFBLFFBQ3JCO0FBQ0EsWUFBSSxLQUFLO0FBQ1QsWUFBSSxjQUFjO0FBQ2xCLFlBQUksVUFBVSxLQUFLLE9BQU8sSUFBSSxJQUFJLE9BQU8sS0FBSztBQUM5QyxZQUFJLFFBQVE7QUFBQSxNQUNkO0FBR0EsWUFBTSxNQUFNLElBQUkscUJBQXFCLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSSxNQUFNLElBQUksS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLEdBQUcsQ0FBQyxJQUFJLElBQUk7QUFDeEcsVUFBSSxhQUFhLEdBQUcsd0JBQXdCO0FBQzVDLFVBQUksYUFBYSxHQUFHLHdCQUF3QjtBQUM1QyxVQUFJLFlBQVk7QUFDaEIsVUFBSSxTQUFTLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFHdkIsVUFBSSxLQUFLLGVBQWUsTUFBTTtBQUM1QixjQUFNLE9BQU8sSUFBSSxxQkFBcUIsSUFBSSxLQUFLLElBQUksTUFBTSxJQUFJLElBQUksS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLEdBQUcsQ0FBQyxJQUFJLElBQUk7QUFDckcsYUFBSyxhQUFhLEdBQUcsdUJBQXVCLE9BQU8sS0FBSyxZQUFZLEdBQUc7QUFDdkUsYUFBSyxhQUFhLEtBQUssc0JBQXNCLE9BQU8sS0FBSyxZQUFZLEdBQUc7QUFDeEUsYUFBSyxhQUFhLEdBQUcsdUJBQXVCO0FBQzVDLFlBQUksWUFBWTtBQUNoQixZQUFJLFNBQVMsR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUFBLE1BQ3pCO0FBR0EsVUFBSSxLQUFLLFdBQVcsTUFBTTtBQUN4QixZQUFJLFlBQVkscUJBQXFCLEtBQUssV0FBVyxJQUFJO0FBQ3pELFlBQUksU0FBUyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQUEsTUFDekI7QUFHQSxXQUFLLGtCQUFrQixHQUFHO0FBRzFCLGlCQUFXLEtBQUssS0FBSyxNQUFNO0FBQ3pCLGNBQU0sVUFBVSxPQUFPLE9BQU8sS0FBSyxJQUFJLEtBQUssT0FBTyxNQUFNLEVBQUUsS0FBSztBQUNoRSxZQUFJLFlBQVksdUJBQXVCLEVBQUUsUUFBUSxXQUFXLElBQUksS0FBSyxlQUFlLElBQUk7QUFDeEYsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLEVBQUUsR0FBRyxFQUFFLEdBQUcsRUFBRSxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDckMsWUFBSSxLQUFLO0FBQUEsTUFDWDtBQUdBLFlBQU0sS0FBSyxLQUFLLFNBQVM7QUFDekIsVUFBSSxLQUFLLE9BQU87QUFDZCxhQUFLLE1BQU0sVUFBVSxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQUEsTUFDakM7QUFFQSxpQkFBVyxLQUFLLEtBQUssT0FBTztBQUMxQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsRUFBRSxPQUFPLEVBQUUsT0FBTztBQUM1QyxXQUFHLEtBQUs7QUFDUixXQUFHLGNBQWMsRUFBRTtBQUNuQixXQUFHLGNBQWMsUUFBUTtBQUN6QixXQUFHLFlBQVk7QUFDZixXQUFHLFVBQVU7QUFDYixXQUFHLElBQUksRUFBRSxHQUFHLEVBQUUsR0FBRyxFQUFFLFFBQVEsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUN6QyxXQUFHLE9BQU87QUFDVixXQUFHLFFBQVE7QUFBQSxNQUNiO0FBRUEsaUJBQVcsS0FBSyxLQUFLLFdBQVc7QUFDOUIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEVBQUUsT0FBTyxFQUFFLE9BQU87QUFDNUMsV0FBRyxLQUFLO0FBQ1IsV0FBRyxjQUFjO0FBQ2pCLFdBQUcsWUFBWSxFQUFFO0FBQ2pCLFdBQUcsY0FBYyxFQUFFO0FBQ25CLFdBQUcsYUFBYTtBQUNoQixXQUFHLFVBQVU7QUFDYixXQUFHLElBQUksRUFBRSxHQUFHLEVBQUUsR0FBRyxFQUFFLE1BQU0sR0FBRyxLQUFLLEtBQUssQ0FBQztBQUN2QyxXQUFHLEtBQUs7QUFDUixXQUFHLFFBQVE7QUFBQSxNQUNiO0FBQUEsSUFDRjtBQUFBLElBRVEsa0JBQWtCLEtBQXFDO0FBQzdELFlBQU0sZUFBZSxLQUFLLGNBQWMsS0FBSyxDQUFDLE1BQU0sRUFBRSxNQUFNO0FBQzVELFVBQUksS0FBSyxvQkFBb0IsY0FBYztBQUN6QyxjQUFNLEtBQUssS0FBSyxpQkFBaUI7QUFDakMsY0FBTSxLQUFLLEtBQUssaUJBQWlCO0FBQ2pDLGNBQU0sS0FBSyxhQUFhO0FBQ3hCLGNBQU0sS0FBSyxhQUFhO0FBQ3hCLGNBQU0sT0FBTyxLQUFLLEtBQUssSUFBSSxLQUFLLEtBQUssTUFBTSxJQUFJO0FBRS9DLFlBQUksS0FBSztBQUNULFlBQUksY0FBYztBQUNsQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLElBQUksRUFBRTtBQUNqQixZQUFJLE9BQU8sSUFBSSxJQUFJO0FBQ25CLFlBQUksT0FBTyxJQUFJLElBQUk7QUFDbkIsWUFBSSxPQUFPLElBQUksRUFBRTtBQUNqQixZQUFJLE9BQU87QUFHWCxjQUFNLE9BQU8sS0FBSyxJQUFJLEtBQUssSUFBSTtBQUMvQixjQUFNLE9BQU8sS0FBSyxJQUFJLEtBQUssRUFBRTtBQUM3QixjQUFNLE9BQU8sS0FBSyxJQUFJLE9BQU8sRUFBRTtBQUMvQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsT0FBTyxPQUFPLElBQUk7QUFDNUMsY0FBTSxTQUFXLEtBQUssT0FBTyxNQUFPO0FBRXBDLFlBQUksS0FBSztBQUNULFlBQUksS0FBSztBQUNULFlBQUksU0FBUyxNQUFNO0FBQ2pCLGVBQUssS0FBSztBQUFBLFFBQ1osV0FBVyxTQUFTLE9BQU8sTUFBTTtBQUMvQixlQUFLO0FBQ0wsZ0JBQU0sSUFBSSxTQUFTO0FBQ25CLGVBQUssS0FBSyxLQUFLLEtBQUssS0FBSyxFQUFFLElBQUk7QUFBQSxRQUNqQyxPQUFPO0FBQ0wsZUFBSztBQUNMLGdCQUFNLElBQUksU0FBUyxPQUFPO0FBQzFCLGVBQUssT0FBTztBQUFBLFFBQ2Q7QUFFQSxZQUFJLFlBQVk7QUFDaEIsWUFBSSxjQUFjO0FBQ2xCLFlBQUksYUFBYTtBQUNqQixZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksSUFBSSxJQUFJLEtBQUssR0FBRyxLQUFLLEtBQUssQ0FBQztBQUNuQyxZQUFJLEtBQUs7QUFDVCxZQUFJLFFBQVE7QUFBQSxNQUNkO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBQ2hhTyxNQUFNLGNBQTRCO0FBQUEsSUFDdkM7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE9BQU87QUFBQSxNQUNQLFlBQVk7QUFBQSxNQUNaLGdCQUFnQjtBQUFBLE1BQ2hCLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxRQUNSLEVBQUUsTUFBTSxRQUFRLE1BQU0sMENBQTBDLFlBQVksY0FBYztBQUFBLFFBQzFGLEVBQUUsTUFBTSxVQUFVLFVBQVUsS0FBSztBQUFBLFFBQ2pDLEVBQUUsTUFBTSxRQUFRLE1BQU0sK0NBQStDLFlBQVksY0FBYztBQUFBLFFBQy9GLEVBQUUsTUFBTSxRQUFRLE1BQU0sMENBQTBDLFlBQVksY0FBYztBQUFBLFFBQzFGLEVBQUUsTUFBTSxVQUFVLFVBQVUsS0FBSztBQUFBLFFBQ2pDLEVBQUUsTUFBTSxRQUFRLE1BQU0sMkNBQTJDLFlBQVksT0FBTztBQUFBLE1BQ3RGO0FBQUEsTUFDQSxTQUFTO0FBQUEsUUFDUCxJQUFJO0FBQUEsVUFDRixJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixlQUFlO0FBQUEsVUFDZixlQUFlO0FBQUEsWUFDYixPQUFPO0FBQUEsY0FDTCxVQUFVO0FBQUEsY0FDVixjQUFjO0FBQUEsY0FDZCxlQUFlO0FBQUEsWUFDakI7QUFBQSxZQUNBLFFBQVE7QUFBQSxjQUNOLFVBQVU7QUFBQSxjQUNWLGNBQWM7QUFBQSxjQUNkLGVBQWU7QUFBQSxZQUNqQjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxJQUFJO0FBQUEsVUFDRixJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixlQUFlO0FBQUEsVUFDZixlQUFlO0FBQUEsWUFDYixXQUFXO0FBQUEsY0FDVCxVQUFVO0FBQUEsY0FDVixjQUFjO0FBQUEsY0FDZCxlQUFlO0FBQUEsWUFDakI7QUFBQSxZQUNBLFFBQVE7QUFBQSxjQUNOLFVBQVU7QUFBQSxjQUNWLGNBQWM7QUFBQSxjQUNkLGVBQWU7QUFBQSxZQUNqQjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxZQUFZO0FBQUEsTUFDWixnQkFBZ0I7QUFBQSxNQUNoQixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsUUFDUixFQUFFLE1BQU0sUUFBUSxNQUFNLHVDQUF1QyxZQUFZLGNBQWM7QUFBQSxRQUN2RixFQUFFLE1BQU0sVUFBVSxVQUFVLEtBQUs7QUFBQSxRQUNqQyxFQUFFLE1BQU0sUUFBUSxNQUFNLGdEQUFnRCxZQUFZLFFBQVE7QUFBQSxRQUMxRixFQUFFLE1BQU0sUUFBUSxNQUFNLHNDQUFzQyxZQUFZLGNBQWM7QUFBQSxRQUN0RixFQUFFLE1BQU0sVUFBVSxVQUFVLEtBQUs7QUFBQSxRQUNqQyxFQUFFLE1BQU0sUUFBUSxNQUFNLHlEQUF5RCxZQUFZLGNBQWM7QUFBQSxNQUMzRztBQUFBLE1BQ0EsU0FBUztBQUFBLFFBQ1AsSUFBSTtBQUFBLFVBQ0YsSUFBSTtBQUFBLFVBQ0osVUFBVTtBQUFBLFVBQ1YsZUFBZTtBQUFBLFVBQ2YsZUFBZTtBQUFBLFlBQ2IsV0FBVztBQUFBLGNBQ1QsVUFBVTtBQUFBLGNBQ1YsY0FBYztBQUFBLGNBQ2QsZUFBZTtBQUFBLFlBQ2pCO0FBQUEsWUFDQSxPQUFPO0FBQUEsY0FDTCxVQUFVO0FBQUEsY0FDVixjQUFjO0FBQUEsY0FDZCxlQUFlO0FBQUEsWUFDakI7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLFFBQ0EsSUFBSTtBQUFBLFVBQ0YsSUFBSTtBQUFBLFVBQ0osVUFBVTtBQUFBLFVBQ1YsZUFBZTtBQUFBLFVBQ2YsZUFBZTtBQUFBLFlBQ2IsT0FBTztBQUFBLGNBQ0wsVUFBVTtBQUFBLGNBQ1YsY0FBYztBQUFBLGNBQ2QsZUFBZTtBQUFBLFlBQ2pCO0FBQUEsWUFDQSxRQUFRO0FBQUEsY0FDTixVQUFVO0FBQUEsY0FDVixjQUFjO0FBQUEsY0FDZCxlQUFlO0FBQUEsWUFDakI7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsWUFBWTtBQUFBLE1BQ1osZ0JBQWdCO0FBQUEsTUFDaEIsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLFFBQ1IsRUFBRSxNQUFNLFFBQVEsTUFBTSw4Q0FBOEMsWUFBWSxjQUFjO0FBQUEsUUFDOUYsRUFBRSxNQUFNLFVBQVUsVUFBVSxLQUFLO0FBQUEsUUFDakMsRUFBRSxNQUFNLFFBQVEsTUFBTSxtREFBbUQsWUFBWSxjQUFjO0FBQUEsUUFDbkcsRUFBRSxNQUFNLFFBQVEsTUFBTSxvQkFBb0IsWUFBWSxXQUFXO0FBQUEsUUFDakUsRUFBRSxNQUFNLFVBQVUsVUFBVSxLQUFLO0FBQUEsUUFDakMsRUFBRSxNQUFNLFFBQVEsTUFBTSxxQ0FBcUMsWUFBWSxRQUFRO0FBQUEsUUFDL0UsRUFBRSxNQUFNLFVBQVUsVUFBVSxLQUFLO0FBQUEsUUFDakMsRUFBRSxNQUFNLFFBQVEsTUFBTSw2Q0FBNkMsWUFBWSxXQUFXO0FBQUEsTUFDNUY7QUFBQSxNQUNBLFNBQVM7QUFBQSxRQUNQLElBQUk7QUFBQSxVQUNGLElBQUk7QUFBQSxVQUNKLFVBQVU7QUFBQSxVQUNWLGVBQWU7QUFBQSxVQUNmLGVBQWU7QUFBQSxZQUNiLFdBQVc7QUFBQSxjQUNULFVBQVU7QUFBQSxjQUNWLGNBQWM7QUFBQSxjQUNkLGVBQWU7QUFBQSxZQUNqQjtBQUFBLFlBQ0EsUUFBUTtBQUFBLGNBQ04sVUFBVTtBQUFBLGNBQ1YsY0FBYztBQUFBLGNBQ2QsZUFBZTtBQUFBLFlBQ2pCO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLElBQUk7QUFBQSxVQUNGLElBQUk7QUFBQSxVQUNKLFVBQVU7QUFBQSxVQUNWLGVBQWU7QUFBQSxVQUNmLGVBQWU7QUFBQSxZQUNiLE9BQU87QUFBQSxjQUNMLFVBQVU7QUFBQSxjQUNWLGNBQWM7QUFBQSxjQUNkLGVBQWU7QUFBQSxZQUNqQjtBQUFBLFlBQ0EsV0FBVztBQUFBLGNBQ1QsVUFBVTtBQUFBLGNBQ1YsY0FBYztBQUFBLGNBQ2QsZUFBZTtBQUFBLFlBQ2pCO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLElBQUk7QUFBQSxVQUNGLElBQUk7QUFBQSxVQUNKLFVBQVU7QUFBQSxVQUNWLGVBQWU7QUFBQSxVQUNmLGVBQWU7QUFBQSxZQUNiLE9BQU87QUFBQSxjQUNMLFVBQVU7QUFBQSxjQUNWLGNBQWM7QUFBQSxjQUNkLGVBQWU7QUFBQSxZQUNqQjtBQUFBLFlBQ0EsV0FBVztBQUFBLGNBQ1QsVUFBVTtBQUFBLGNBQ1YsY0FBYztBQUFBLGNBQ2QsZUFBZTtBQUFBLFlBQ2pCO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE9BQU87QUFBQSxNQUNQLFlBQVk7QUFBQSxNQUNaLGdCQUFnQjtBQUFBLE1BQ2hCLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxRQUNSLEVBQUUsTUFBTSxRQUFRLE1BQU0sMENBQTBDLFlBQVksY0FBYztBQUFBLFFBQzFGLEVBQUUsTUFBTSxVQUFVLFVBQVUsS0FBSztBQUFBLFFBQ2pDLEVBQUUsTUFBTSxRQUFRLE1BQU0sOENBQThDLFlBQVksY0FBYztBQUFBLFFBQzlGLEVBQUUsTUFBTSxRQUFRLE1BQU0sb0RBQW9ELFlBQVksY0FBYztBQUFBLFFBQ3BHLEVBQUUsTUFBTSxVQUFVLFVBQVUsS0FBSztBQUFBLFFBQ2pDLEVBQUUsTUFBTSxRQUFRLE1BQU0sNERBQTRELFlBQVksT0FBTztBQUFBLFFBQ3JHLEVBQUUsTUFBTSxVQUFVLFVBQVUsS0FBSztBQUFBLFFBQ2pDLEVBQUUsTUFBTSxRQUFRLE1BQU0sK0JBQStCLFlBQVksUUFBUTtBQUFBLE1BQzNFO0FBQUEsTUFDQSxTQUFTO0FBQUEsUUFDUCxJQUFJO0FBQUEsVUFDRixJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixlQUFlO0FBQUEsVUFDZixlQUFlO0FBQUEsWUFDYixPQUFPO0FBQUEsY0FDTCxVQUFVO0FBQUEsY0FDVixjQUFjO0FBQUEsY0FDZCxlQUFlO0FBQUEsWUFDakI7QUFBQSxZQUNBLFFBQVE7QUFBQSxjQUNOLFVBQVU7QUFBQSxjQUNWLGNBQWM7QUFBQSxjQUNkLGVBQWU7QUFBQSxZQUNqQjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxJQUFJO0FBQUEsVUFDRixJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixlQUFlO0FBQUEsVUFDZixlQUFlO0FBQUEsWUFDYixXQUFXO0FBQUEsY0FDVCxVQUFVO0FBQUEsY0FDVixjQUFjO0FBQUEsY0FDZCxlQUFlO0FBQUEsWUFDakI7QUFBQSxZQUNBLFFBQVE7QUFBQSxjQUNOLFVBQVU7QUFBQSxjQUNWLGNBQWM7QUFBQSxjQUNkLGVBQWU7QUFBQSxZQUNqQjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxJQUFJO0FBQUEsVUFDRixJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixlQUFlO0FBQUEsVUFDZixlQUFlO0FBQUEsWUFDYixXQUFXO0FBQUEsY0FDVCxVQUFVO0FBQUEsY0FDVixjQUFjO0FBQUEsY0FDZCxlQUFlO0FBQUEsWUFDakI7QUFBQSxZQUNBLE9BQU87QUFBQSxjQUNMLFVBQVU7QUFBQSxjQUNWLGNBQWM7QUFBQSxjQUNkLGVBQWU7QUFBQSxZQUNqQjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxZQUFZO0FBQUEsTUFDWixnQkFBZ0I7QUFBQSxNQUNoQixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsUUFDUixFQUFFLE1BQU0sUUFBUSxNQUFNLGdEQUFnRCxZQUFZLGNBQWM7QUFBQSxRQUNoRyxFQUFFLE1BQU0sVUFBVSxVQUFVLEtBQUs7QUFBQSxRQUNqQyxFQUFFLE1BQU0sUUFBUSxNQUFNLG9EQUFvRCxZQUFZLGNBQWM7QUFBQSxRQUNwRyxFQUFFLE1BQU0sUUFBUSxNQUFNLDBDQUEwQyxZQUFZLGNBQWM7QUFBQSxRQUMxRixFQUFFLE1BQU0sVUFBVSxVQUFVLEtBQUs7QUFBQSxRQUNqQyxFQUFFLE1BQU0sUUFBUSxNQUFNLDhDQUE4QyxZQUFZLFFBQVE7QUFBQSxRQUN4RixFQUFFLE1BQU0sVUFBVSxVQUFVLEtBQUs7QUFBQSxRQUNqQyxFQUFFLE1BQU0sUUFBUSxNQUFNLGdDQUFnQyxZQUFZLFdBQVc7QUFBQSxNQUMvRTtBQUFBLE1BQ0EsU0FBUztBQUFBLFFBQ1AsSUFBSTtBQUFBLFVBQ0YsSUFBSTtBQUFBLFVBQ0osVUFBVTtBQUFBLFVBQ1YsZUFBZTtBQUFBLFVBQ2YsZUFBZTtBQUFBLFlBQ2IsT0FBTztBQUFBLGNBQ0wsVUFBVTtBQUFBLGNBQ1YsY0FBYztBQUFBLGNBQ2QsZUFBZTtBQUFBLFlBQ2pCO0FBQUEsWUFDQSxRQUFRO0FBQUEsY0FDTixVQUFVO0FBQUEsY0FDVixjQUFjO0FBQUEsY0FDZCxlQUFlO0FBQUEsWUFDakI7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLFFBQ0EsSUFBSTtBQUFBLFVBQ0YsSUFBSTtBQUFBLFVBQ0osVUFBVTtBQUFBLFVBQ1YsZUFBZTtBQUFBLFVBQ2YsZUFBZTtBQUFBLFlBQ2IsV0FBVztBQUFBLGNBQ1QsVUFBVTtBQUFBLGNBQ1YsY0FBYztBQUFBLGNBQ2QsZUFBZTtBQUFBLFlBQ2pCO0FBQUEsWUFDQSxPQUFPO0FBQUEsY0FDTCxVQUFVO0FBQUEsY0FDVixjQUFjO0FBQUEsY0FDZCxlQUFlO0FBQUEsWUFDakI7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLFFBQ0EsSUFBSTtBQUFBLFVBQ0YsSUFBSTtBQUFBLFVBQ0osVUFBVTtBQUFBLFVBQ1YsZUFBZTtBQUFBLFVBQ2YsZUFBZTtBQUFBLFlBQ2IsV0FBVztBQUFBLGNBQ1QsVUFBVTtBQUFBLGNBQ1YsY0FBYztBQUFBLGNBQ2QsZUFBZTtBQUFBLFlBQ2pCO0FBQUEsWUFDQSxPQUFPO0FBQUEsY0FDTCxVQUFVO0FBQUEsY0FDVixjQUFjO0FBQUEsY0FDZCxlQUFlO0FBQUEsWUFDakI7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsWUFBWTtBQUFBLE1BQ1osZ0JBQWdCO0FBQUEsTUFDaEIsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLFFBQ1IsRUFBRSxNQUFNLFFBQVEsTUFBTSxzQ0FBc0MsWUFBWSxjQUFjO0FBQUEsUUFDdEYsRUFBRSxNQUFNLFVBQVUsVUFBVSxLQUFLO0FBQUEsUUFDakMsRUFBRSxNQUFNLFFBQVEsTUFBTSxxREFBcUQsWUFBWSxPQUFPO0FBQUEsUUFDOUYsRUFBRSxNQUFNLFFBQVEsTUFBTSw0Q0FBNEMsWUFBWSxjQUFjO0FBQUEsUUFDNUYsRUFBRSxNQUFNLFVBQVUsVUFBVSxLQUFLO0FBQUEsUUFDakMsRUFBRSxNQUFNLFFBQVEsTUFBTSx5Q0FBeUMsWUFBWSxjQUFjO0FBQUEsUUFDekYsRUFBRSxNQUFNLFFBQVEsTUFBTSxnQ0FBZ0MsWUFBWSxjQUFjO0FBQUEsUUFDaEYsRUFBRSxNQUFNLFVBQVUsVUFBVSxLQUFLO0FBQUEsUUFDakMsRUFBRSxNQUFNLFFBQVEsTUFBTSxtREFBbUQsWUFBWSxRQUFRO0FBQUEsTUFDL0Y7QUFBQSxNQUNBLFNBQVM7QUFBQSxRQUNQLElBQUk7QUFBQSxVQUNGLElBQUk7QUFBQSxVQUNKLFVBQVU7QUFBQSxVQUNWLGVBQWU7QUFBQSxVQUNmLGVBQWU7QUFBQSxZQUNiLFdBQVc7QUFBQSxjQUNULFVBQVU7QUFBQSxjQUNWLGNBQWM7QUFBQSxjQUNkLGVBQWU7QUFBQSxZQUNqQjtBQUFBLFlBQ0EsUUFBUTtBQUFBLGNBQ04sVUFBVTtBQUFBLGNBQ1YsY0FBYztBQUFBLGNBQ2QsZUFBZTtBQUFBLFlBQ2pCO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLElBQUk7QUFBQSxVQUNGLElBQUk7QUFBQSxVQUNKLFVBQVU7QUFBQSxVQUNWLGVBQWU7QUFBQSxVQUNmLGVBQWU7QUFBQSxZQUNiLE9BQU87QUFBQSxjQUNMLFVBQVU7QUFBQSxjQUNWLGNBQWM7QUFBQSxjQUNkLGVBQWU7QUFBQSxZQUNqQjtBQUFBLFlBQ0EsUUFBUTtBQUFBLGNBQ04sVUFBVTtBQUFBLGNBQ1YsY0FBYztBQUFBLGNBQ2QsZUFBZTtBQUFBLFlBQ2pCO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLElBQUk7QUFBQSxVQUNGLElBQUk7QUFBQSxVQUNKLFVBQVU7QUFBQSxVQUNWLGVBQWU7QUFBQSxVQUNmLGVBQWU7QUFBQSxZQUNiLFdBQVc7QUFBQSxjQUNULFVBQVU7QUFBQSxjQUNWLGNBQWM7QUFBQSxjQUNkLGVBQWU7QUFBQSxZQUNqQjtBQUFBLFlBQ0EsT0FBTztBQUFBLGNBQ0wsVUFBVTtBQUFBLGNBQ1YsY0FBYztBQUFBLGNBQ2QsZUFBZTtBQUFBLFlBQ2pCO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE9BQU87QUFBQSxNQUNQLFlBQVk7QUFBQSxNQUNaLGdCQUFnQjtBQUFBLE1BQ2hCLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxRQUNSLEVBQUUsTUFBTSxRQUFRLE1BQU0sa0NBQWtDLFlBQVksY0FBYztBQUFBLFFBQ2xGLEVBQUUsTUFBTSxVQUFVLFVBQVUsS0FBSztBQUFBLFFBQ2pDLEVBQUUsTUFBTSxRQUFRLE1BQU0sMENBQTBDLFlBQVksY0FBYztBQUFBLFFBQzFGLEVBQUUsTUFBTSxRQUFRLE1BQU0sdUNBQXVDLFlBQVksY0FBYztBQUFBLFFBQ3ZGLEVBQUUsTUFBTSxVQUFVLFVBQVUsS0FBSztBQUFBLFFBQ2pDLEVBQUUsTUFBTSxRQUFRLE1BQU0sd0NBQXdDLFlBQVksY0FBYztBQUFBLFFBQ3hGLEVBQUUsTUFBTSxRQUFRLE1BQU0sdUJBQXVCLFlBQVksV0FBVztBQUFBLFFBQ3BFLEVBQUUsTUFBTSxVQUFVLFVBQVUsS0FBSztBQUFBLFFBQ2pDLEVBQUUsTUFBTSxRQUFRLE1BQU0sMkNBQTJDLFlBQVksUUFBUTtBQUFBLFFBQ3JGLEVBQUUsTUFBTSxVQUFVLFVBQVUsS0FBSztBQUFBLFFBQ2pDLEVBQUUsTUFBTSxRQUFRLE1BQU0sd0NBQXdDLFlBQVksV0FBVztBQUFBLE1BQ3ZGO0FBQUEsTUFDQSxTQUFTO0FBQUEsUUFDUCxJQUFJO0FBQUEsVUFDRixJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixlQUFlO0FBQUEsVUFDZixlQUFlO0FBQUEsWUFDYixXQUFXO0FBQUEsY0FDVCxVQUFVO0FBQUEsY0FDVixjQUFjO0FBQUEsY0FDZCxlQUFlO0FBQUEsWUFDakI7QUFBQSxZQUNBLFFBQVE7QUFBQSxjQUNOLFVBQVU7QUFBQSxjQUNWLGNBQWM7QUFBQSxjQUNkLGVBQWU7QUFBQSxZQUNqQjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxJQUFJO0FBQUEsVUFDRixJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixlQUFlO0FBQUEsVUFDZixlQUFlO0FBQUEsWUFDYixPQUFPO0FBQUEsY0FDTCxVQUFVO0FBQUEsY0FDVixjQUFjO0FBQUEsY0FDZCxlQUFlO0FBQUEsWUFDakI7QUFBQSxZQUNBLFFBQVE7QUFBQSxjQUNOLFVBQVU7QUFBQSxjQUNWLGNBQWM7QUFBQSxjQUNkLGVBQWU7QUFBQSxZQUNqQjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxJQUFJO0FBQUEsVUFDRixJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixlQUFlO0FBQUEsVUFDZixlQUFlO0FBQUEsWUFDYixPQUFPO0FBQUEsY0FDTCxVQUFVO0FBQUEsY0FDVixjQUFjO0FBQUEsY0FDZCxlQUFlO0FBQUEsWUFDakI7QUFBQSxZQUNBLFdBQVc7QUFBQSxjQUNULFVBQVU7QUFBQSxjQUNWLGNBQWM7QUFBQSxjQUNkLGVBQWU7QUFBQSxZQUNqQjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxJQUFJO0FBQUEsVUFDRixJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixlQUFlO0FBQUEsVUFDZixlQUFlO0FBQUEsWUFDYixPQUFPO0FBQUEsY0FDTCxVQUFVO0FBQUEsY0FDVixjQUFjO0FBQUEsY0FDZCxlQUFlO0FBQUEsWUFDakI7QUFBQSxZQUNBLFdBQVc7QUFBQSxjQUNULFVBQVU7QUFBQSxjQUNWLGNBQWM7QUFBQSxjQUNkLGVBQWU7QUFBQSxZQUNqQjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUNqZU8sTUFBTSxpQkFBK0I7QUFBQSxJQUMxQztBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsT0FBTyxDQUFDLEtBQUssS0FBSyxHQUFHO0FBQUEsTUFDckIsY0FBYztBQUFBLFFBQ1o7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsT0FBTyxDQUFDLEtBQUssS0FBSyxHQUFHO0FBQUEsTUFDckIsY0FBYztBQUFBLFFBQ1o7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsT0FBTyxDQUFDLEtBQUssS0FBSyxHQUFHO0FBQUEsTUFDckIsY0FBYztBQUFBLFFBQ1o7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FDakNBLE1BQU0sV0FBVztBQUVqQixNQUFNLGVBQXlCO0FBQUEsSUFDN0IsZUFBZTtBQUFBLElBQ2YsV0FBVztBQUFBLElBQ1gsWUFBWTtBQUFBLElBQ1oscUJBQXFCO0FBQUEsRUFDdkI7QUFFQSxpQkFBc0IsY0FBaUM7QUFDckQsUUFBSTtBQUNGLFlBQU0sTUFBTSxNQUFNLFVBQW9DLFVBQVUsSUFBSTtBQUNwRSxVQUFJLENBQUMsT0FBTyxPQUFPLFFBQVEsVUFBVTtBQUNuQyxlQUFPLEVBQUUsR0FBRyxhQUFhO0FBQUEsTUFDM0I7QUFDQSxhQUFPO0FBQUEsUUFDTCxlQUFlO0FBQUEsUUFDZixXQUFXLE9BQU8sU0FBUyxJQUFJLFNBQVMsSUFBSSxLQUFLLElBQUksR0FBRyxPQUFPLElBQUksU0FBUyxDQUFDLElBQUk7QUFBQSxRQUNqRixZQUFZLE9BQU8sU0FBUyxJQUFJLFVBQVUsSUFBSSxLQUFLLElBQUksR0FBRyxPQUFPLElBQUksVUFBVSxDQUFDLElBQUk7QUFBQSxRQUNwRixxQkFBcUIsT0FBTyxTQUFTLElBQUksbUJBQW1CLElBQ3hELEtBQUssSUFBSSxHQUFHLE9BQU8sSUFBSSxtQkFBbUIsQ0FBQyxJQUMzQztBQUFBLE1BQ047QUFBQSxJQUNGLFFBQVE7QUFDTixhQUFPLEVBQUUsR0FBRyxhQUFhO0FBQUEsSUFDM0I7QUFBQSxFQUNGO0FBRUEsaUJBQXNCLFlBQVksTUFBK0I7QUFDL0QsUUFBSTtBQUNGLFlBQU0sVUFBVSxVQUFVO0FBQUEsUUFDeEIsZUFBZTtBQUFBLFFBQ2YsV0FBVyxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sS0FBSyxTQUFTLENBQUM7QUFBQSxRQUNqRCxZQUFZLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxLQUFLLFVBQVUsQ0FBQztBQUFBLFFBQ25ELHFCQUFxQixLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sS0FBSyxtQkFBbUIsQ0FBQztBQUFBLE1BQ3ZFLENBQUM7QUFBQSxJQUNILFFBQVE7QUFBQSxJQUVSO0FBQUEsRUFDRjtBQUVPLFdBQVMsYUFBYSxhQUF5QztBQUNwRSxXQUFPO0FBQUEsTUFDTCxPQUFPO0FBQUEsUUFDTCxDQUFDLFFBQVEsR0FBRyxZQUFZO0FBQUEsTUFDMUI7QUFBQSxNQUNBLEVBQUUsWUFBWSxLQUFNO0FBQUEsSUFDdEI7QUFBQSxFQUNGOzs7QUNsQ0EsTUFBTSxZQUE2QztBQUFBLElBQ2pELFdBQVc7QUFBQSxJQUNYLE9BQU87QUFBQSxJQUNQLFFBQVE7QUFBQSxFQUNWO0FBRUEsTUFBTSxhQUFnQyxDQUFDLGFBQWEsU0FBUyxRQUFRO0FBRTlELE1BQU0sb0JBQU4sTUFBd0I7QUFBQSxJQUNyQjtBQUFBLElBQ0E7QUFBQTtBQUFBLElBR0EsU0FBcUI7QUFBQSxJQUNyQixRQUFRO0FBQUEsSUFDUixTQUFTO0FBQUEsSUFDVCxhQUFhO0FBQUEsSUFDYixrQkFBa0I7QUFBQSxJQUNsQixlQUFnQztBQUFBLElBQ2hDLGlCQUFnQztBQUFBLElBQ2hDLGdCQUFpRCxDQUFDO0FBQUEsSUFDbEQsV0FBMEIsRUFBRSxXQUFXLEdBQUcsV0FBVyxHQUFHLFdBQVcsRUFBRTtBQUFBLElBQ3JFLG1CQUFtQjtBQUFBLElBRW5CLFdBQVc7QUFBQSxJQUNYLGVBQWU7QUFBQSxJQUNmLG9CQUFvQjtBQUFBO0FBQUEsSUFHcEIsU0FBUztBQUFBLElBQ1QsZUFBZTtBQUFBLElBQ2YsaUJBQWlCO0FBQUEsSUFDakIsZ0JBQWdCO0FBQUEsSUFDaEIsZ0JBQWdCO0FBQUEsSUFDaEIsWUFBWTtBQUFBLElBQ1osV0FBc0IsQ0FBQztBQUFBO0FBQUEsSUFHdkIscUJBQWdDLENBQUM7QUFBQTtBQUFBLElBR2pDLFVBQW9CO0FBQUEsTUFDMUIsZUFBZTtBQUFBLE1BQ2YsV0FBVztBQUFBLE1BQ1gsWUFBWTtBQUFBLE1BQ1oscUJBQXFCO0FBQUEsSUFDdkI7QUFBQSxJQUNRLGdCQUFxQztBQUFBO0FBQUEsSUFHckMsU0FBUyxTQUFTLGVBQWUsU0FBUztBQUFBLElBQzFDLG1CQUFtQixTQUFTLGVBQWUsb0JBQW9CO0FBQUEsSUFDL0QsZUFBZSxTQUFTLGVBQWUsZ0JBQWdCO0FBQUEsSUFDdkQsZUFBZSxTQUFTLGVBQWUsZ0JBQWdCO0FBQUEsSUFDdkQsZ0JBQWdCLFNBQVMsZUFBZSxpQkFBaUI7QUFBQSxJQUN6RCxlQUFlLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxJQUV2RCxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDcEQsYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBQ2xELGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUNsRCxnQkFBZ0IsU0FBUyxlQUFlLGdCQUFnQjtBQUFBLElBRXhELGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxlQUFlLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxJQUN2RCxnQkFBZ0IsU0FBUyxlQUFlLGlCQUFpQjtBQUFBLElBRXpELGlCQUFpQixTQUFTLGVBQWUsaUJBQWlCO0FBQUEsSUFDMUQsVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUFBLElBQzVDLFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFBQSxJQUM1QyxpQkFBaUIsU0FBUyxlQUFlLGtCQUFrQjtBQUFBLElBQzNELGlCQUFpQixTQUFTLGVBQWUsa0JBQWtCO0FBQUEsSUFDM0Qsa0JBQWtCLFNBQVMsZUFBZSxrQkFBa0I7QUFBQSxJQUM1RCxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsZ0JBQWdCLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxJQUV4RCxlQUFlLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDdEQsYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBQ2xELGdCQUFnQixTQUFTLGVBQWUsZ0JBQWdCO0FBQUEsSUFDeEQsV0FBVyxTQUFTLGVBQWUsV0FBVztBQUFBLElBQzlDLFlBQVksU0FBUyxlQUFlLFlBQVk7QUFBQSxJQUVoRCxtQkFBbUIsU0FBUyxlQUFlLG9CQUFvQjtBQUFBLElBQy9ELGNBQWMsU0FBUyxlQUFlLGNBQWM7QUFBQSxJQUNwRCxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQUEsSUFFaEQsU0FBUyxTQUFTLGVBQWUsU0FBUztBQUFBLElBQzFDLFlBQVksU0FBUyxlQUFlLFlBQVk7QUFBQSxJQUNoRCxVQUFVLFNBQVMsZUFBZSxVQUFVO0FBQUEsSUFFNUMsYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBQ2xELFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUM5QyxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFFcEQ7QUFBQSxJQUVBLGNBQWM7QUFBQSxJQUNkLFFBQVE7QUFBQSxJQUVoQixZQUFZLFVBQWtDLE9BQXNCO0FBQ2xFLFdBQUssV0FBVztBQUNoQixXQUFLLFFBQVE7QUFFYixXQUFLLGNBQWM7QUFBQSxRQUNqQixXQUFXLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxRQUNuRCxPQUFPLFNBQVMsZUFBZSxZQUFZO0FBQUEsUUFDM0MsUUFBUSxTQUFTLGVBQWUsYUFBYTtBQUFBLE1BQy9DO0FBRUEsV0FBSyxXQUFXO0FBQ2hCLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUsscUJBQXFCO0FBQUEsSUFDNUI7QUFBQSxJQUVBLE1BQU0sT0FBc0I7QUFDMUIsV0FBSyxVQUFVLE1BQU0sWUFBWTtBQUNqQyxXQUFLLG1CQUFtQjtBQUN4QixXQUFLLFNBQVMsY0FBYyxLQUFLLE1BQU0sUUFBUSxJQUFJLFdBQU07QUFFekQsV0FBSyxnQkFBZ0IsYUFBYSxPQUFPO0FBQUEsUUFDdkMsZUFBZTtBQUFBLFFBQ2YsV0FBVyxLQUFLLElBQUksS0FBSyxRQUFRLFdBQVcsS0FBSyxLQUFLO0FBQUEsUUFDdEQsWUFBWSxLQUFLLElBQUksS0FBSyxRQUFRLFlBQVksS0FBSyxVQUFVO0FBQUEsUUFDN0QscUJBQXFCLEtBQUssUUFBUTtBQUFBLE1BQ3BDLEVBQUU7QUFFRixXQUFLLFVBQVUsT0FBTztBQUN0QixXQUFLLGNBQWMsWUFBWSxJQUFJO0FBQ25DLFdBQUssUUFBUSxzQkFBc0IsS0FBSyxJQUFJO0FBQUEsSUFDOUM7QUFBQSxJQUVRLG1CQUF5QjtBQUMvQixZQUFNLFdBQVcsT0FBTyxhQUFhLG1CQUFtQixFQUFFO0FBQzFELFVBQUksVUFBVTtBQUNaLGFBQUssWUFBWSxjQUNmO0FBQUEsTUFDSjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGFBQW1CO0FBQ3pCLGFBQU8saUJBQWlCLFVBQVUsTUFBTTtBQUN0QyxhQUFLLFNBQVMsT0FBTztBQUNyQixhQUFLLGtCQUFrQjtBQUFBLE1BQ3pCLENBQUM7QUFFRCxZQUFNLFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFDcEQsZUFBUyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3ZDLGFBQUssTUFBTSxrQkFBa0I7QUFDN0IsYUFBSyxNQUFNLFdBQVc7QUFDdEIsYUFBSyxZQUFZO0FBQUEsTUFDbkIsQ0FBQztBQUVELGVBQVMsZUFBZSxxQkFBcUIsRUFBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQzlFLGFBQUssTUFBTSxrQkFBa0I7QUFDN0IsYUFBSyxNQUFNLFdBQVc7QUFDdEIsYUFBSyx3QkFBd0I7QUFBQSxNQUMvQixDQUFDO0FBRUQsZUFBUyxlQUFlLFlBQVksRUFBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3JFLGFBQUssTUFBTSxrQkFBa0I7QUFDN0IsYUFBSyxNQUFNLFdBQVc7QUFDdEIsYUFBSyxZQUFZO0FBQUEsTUFDbkIsQ0FBQztBQUVELGVBQVMsZUFBZSxVQUFVLEVBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUNuRSxjQUFNLFFBQVEsS0FBSyxNQUFNLFdBQVc7QUFDcEMsYUFBSyxTQUFTLGNBQWMsUUFBUSxXQUFNO0FBQUEsTUFDNUMsQ0FBQztBQUVELGVBQVMsZUFBZSxXQUFXLEVBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUNwRSxhQUFLLE1BQU0sa0JBQWtCO0FBQzdCLGFBQUssTUFBTSxXQUFXO0FBQ3RCLGFBQUssV0FBVyxVQUFVLE9BQU8sUUFBUTtBQUFBLE1BQzNDLENBQUM7QUFFRCxlQUFTLGVBQWUsaUJBQWlCLEVBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUMxRSxhQUFLLE1BQU0sV0FBVztBQUN0QixhQUFLLFdBQVcsVUFBVSxJQUFJLFFBQVE7QUFBQSxNQUN4QyxDQUFDO0FBRUQsV0FBSyxXQUFXLGlCQUFpQixTQUFTLENBQUMsTUFBTTtBQUMvQyxZQUFJLEVBQUUsV0FBVyxLQUFLLFlBQVk7QUFDaEMsZUFBSyxXQUFXLFVBQVUsSUFBSSxRQUFRO0FBQUEsUUFDeEM7QUFBQSxNQUNGLENBQUM7QUFHRCxpQkFBVyxRQUFRLFlBQVk7QUFDN0IsY0FBTSxNQUFNLEtBQUssWUFBWSxJQUFJO0FBQ2pDLFlBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxlQUFLLE1BQU0sa0JBQWtCO0FBQzdCLGNBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxlQUFlLEtBQUssS0FBSyxnQkFBZ0IsRUFBRztBQUNsRixlQUFLLFdBQVcsSUFBSTtBQUNwQixjQUFJLEtBQUssZ0JBQWdCO0FBQ3ZCLGlCQUFLLFlBQVksS0FBSyxnQkFBZ0IsSUFBSTtBQUFBLFVBQzVDO0FBQUEsUUFDRixDQUFDO0FBRUQsWUFBSSxpQkFBaUIsYUFBYSxDQUFDLE1BQU07QUFDdkMsZUFBSyxNQUFNLGtCQUFrQjtBQUM3QixlQUFLLFdBQVcsSUFBSTtBQUNwQixZQUFFLGNBQWMsUUFBUSxjQUFjLElBQUk7QUFBQSxRQUM1QyxDQUFDO0FBQUEsTUFDSDtBQUdBLGFBQU8saUJBQWlCLFdBQVcsQ0FBQyxNQUFNO0FBQ3hDLFlBQUksQ0FBQyxLQUFLLFdBQVcsVUFBVSxTQUFTLFFBQVEsR0FBRztBQUNqRCxjQUFJLEVBQUUsUUFBUSxVQUFVO0FBQ3RCLGlCQUFLLFdBQVcsVUFBVSxJQUFJLFFBQVE7QUFBQSxVQUN4QztBQUNBO0FBQUEsUUFDRjtBQUVBLFlBQUksS0FBSyxXQUFXLFlBQVksRUFBRSxRQUFRLFdBQVcsRUFBRSxRQUFRLE1BQU07QUFDbkUsWUFBRSxlQUFlO0FBQ2pCLGVBQUssTUFBTSxrQkFBa0I7QUFDN0IsZUFBSyxNQUFNLFdBQVc7QUFDdEIsZUFBSyxZQUFZO0FBQ2pCO0FBQUEsUUFDRjtBQUVBLFlBQUksS0FBSyxXQUFXLFdBQVcsRUFBRSxRQUFRLFdBQVcsRUFBRSxRQUFRLE1BQU07QUFDbEUsWUFBRSxlQUFlO0FBQ2pCLGVBQUssTUFBTSxXQUFXO0FBQ3RCLGVBQUssd0JBQXdCO0FBQzdCO0FBQUEsUUFDRjtBQUVBLFlBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxlQUFlLEtBQUssS0FBSyxnQkFBZ0IsRUFBRztBQUVsRixZQUFJLEVBQUUsUUFBUSxLQUFLO0FBQ2pCLGVBQUssTUFBTSxrQkFBa0I7QUFDN0IsZUFBSyxXQUFXLFdBQVc7QUFDM0IsY0FBSSxLQUFLLGVBQWdCLE1BQUssWUFBWSxLQUFLLGdCQUFnQixXQUFXO0FBQUEsUUFDNUUsV0FBVyxFQUFFLFFBQVEsS0FBSztBQUN4QixlQUFLLE1BQU0sa0JBQWtCO0FBQzdCLGVBQUssV0FBVyxPQUFPO0FBQ3ZCLGNBQUksS0FBSyxlQUFnQixNQUFLLFlBQVksS0FBSyxnQkFBZ0IsT0FBTztBQUFBLFFBQ3hFLFdBQVcsRUFBRSxRQUFRLEtBQUs7QUFDeEIsZUFBSyxNQUFNLGtCQUFrQjtBQUM3QixlQUFLLFdBQVcsUUFBUTtBQUN4QixjQUFJLEtBQUssZUFBZ0IsTUFBSyxZQUFZLEtBQUssZ0JBQWdCLFFBQVE7QUFBQSxRQUN6RSxXQUFXLEVBQUUsUUFBUSxTQUFTLEVBQUUsUUFBUSxjQUFjO0FBQ3BELFlBQUUsZUFBZTtBQUNqQixlQUFLLGtCQUFrQixDQUFDO0FBQUEsUUFDMUIsV0FBVyxFQUFFLFFBQVEsYUFBYTtBQUNoQyxZQUFFLGVBQWU7QUFDakIsZUFBSyxrQkFBa0IsRUFBRTtBQUFBLFFBQzNCO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsY0FBb0I7QUFDMUIsWUFBTSxPQUFPLFVBQVUsY0FBYztBQUNyQyxVQUFJLENBQUMsS0FBTTtBQUNYLFlBQU0sTUFBTSxLQUFLLENBQUM7QUFDbEIsVUFBSSxDQUFDLElBQUs7QUFFVixZQUFNLFVBQVUsQ0FBQyxRQUF5QjtBQUN4QyxjQUFNLE1BQU0sUUFBUSxJQUFJLFFBQVEsR0FBRyxHQUFHLE9BQU87QUFDN0MsY0FBTSxPQUFPLFFBQVEsS0FBSyxtQkFBbUIsR0FBRyxDQUFDO0FBQ2pELGVBQU8sT0FBTyxDQUFDO0FBQUEsTUFDakI7QUFFQSxVQUFJLEtBQUssV0FBVyxZQUFZLFFBQVEsQ0FBQyxLQUFLLFFBQVEsQ0FBQyxJQUFJO0FBQ3pELGFBQUssTUFBTSxrQkFBa0I7QUFDN0IsYUFBSyxZQUFZO0FBQUEsTUFDbkIsV0FBVyxLQUFLLFdBQVcsVUFBVSxRQUFRLENBQUMsR0FBRztBQUMvQyxhQUFLLHdCQUF3QjtBQUFBLE1BQy9CLFdBQVcsS0FBSyxXQUFXLGFBQWEsS0FBSyxnQkFBZ0IsS0FBSyxLQUFLLGlCQUFpQixHQUFHO0FBQ3pGLFlBQUksUUFBUSxDQUFDLEtBQUssS0FBSyxnQkFBZ0I7QUFDckMsZUFBSyxXQUFXLFdBQVc7QUFDM0IsZUFBSyxZQUFZLEtBQUssZ0JBQWdCLFdBQVc7QUFBQSxRQUNuRCxXQUFXLFFBQVEsQ0FBQyxLQUFLLEtBQUssZ0JBQWdCO0FBQzVDLGVBQUssV0FBVyxPQUFPO0FBQ3ZCLGVBQUssWUFBWSxLQUFLLGdCQUFnQixPQUFPO0FBQUEsUUFDL0MsV0FBVyxRQUFRLENBQUMsS0FBSyxLQUFLLGdCQUFnQjtBQUM1QyxlQUFLLFdBQVcsUUFBUTtBQUN4QixlQUFLLFlBQVksS0FBSyxnQkFBZ0IsUUFBUTtBQUFBLFFBQ2hELFdBQVcsUUFBUSxDQUFDLEdBQUc7QUFDckIsZUFBSyxrQkFBa0IsRUFBRTtBQUFBLFFBQzNCLFdBQVcsUUFBUSxDQUFDLEdBQUc7QUFDckIsZUFBSyxrQkFBa0IsQ0FBQztBQUFBLFFBQzFCO0FBQUEsTUFDRjtBQUVBLFdBQUsscUJBQXFCLElBQUksUUFBUSxJQUFJLENBQUMsTUFBTSxRQUFRLEVBQUUsT0FBTyxDQUFDO0FBQUEsSUFDckU7QUFBQSxJQUVRLFVBQVUsTUFBd0I7QUFDeEMsV0FBSyxTQUFTO0FBQ2QsV0FBSyxZQUFZLFVBQVUsT0FBTyxVQUFVLFNBQVMsT0FBTztBQUM1RCxXQUFLLFdBQVcsVUFBVSxPQUFPLFVBQVUsU0FBUyxTQUFTO0FBQzdELFdBQUssV0FBVyxVQUFVLE9BQU8sVUFBVSxTQUFTLE1BQU07QUFDMUQsV0FBSyxjQUFjLFVBQVUsT0FBTyxVQUFVLFNBQVMsU0FBUztBQUNoRSxXQUFLLE9BQU8sVUFBVSxPQUFPLFVBQVUsU0FBUyxXQUFXLFNBQVMsU0FBUztBQUU3RSxVQUFJLFNBQVMsU0FBUztBQUNwQixhQUFLLFNBQVMsZ0JBQWdCLElBQUk7QUFDbEMsYUFBSyxTQUFTLGtCQUFrQixNQUFNLENBQUMsQ0FBQztBQUFBLE1BQzFDLFdBQVcsU0FBUyxVQUFVLFNBQVMsV0FBVztBQUNoRCxhQUFLLFNBQVMsZ0JBQWdCLElBQUk7QUFDbEMsYUFBSyxTQUFTLGtCQUFrQixNQUFNLENBQUMsQ0FBQztBQUFBLE1BQzFDLE9BQU87QUFDTCxhQUFLLFNBQVMsZ0JBQWdCLElBQUk7QUFBQSxNQUNwQztBQUVBLFdBQUssZ0JBQWdCO0FBQUEsSUFDdkI7QUFBQSxJQUVRLHFCQUEyQjtBQUNqQyxVQUFJLEtBQUssUUFBUSxZQUFZLEdBQUc7QUFDOUIsYUFBSyxhQUFhLFVBQVUsT0FBTyxRQUFRO0FBQzNDLGFBQUssYUFBYSxjQUFjLE9BQU8sS0FBSyxRQUFRLFNBQVM7QUFDN0QsYUFBSyxjQUFjLGNBQWMsR0FBRyxLQUFLLFFBQVEsVUFBVTtBQUFBLE1BQzdELE9BQU87QUFDTCxhQUFLLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFBQSxNQUMxQztBQUFBLElBQ0Y7QUFBQSxJQUVRLGNBQW9CO0FBQzFCLFdBQUssUUFBUTtBQUNiLFdBQUssU0FBUztBQUNkLFdBQUssYUFBYTtBQUNsQixXQUFLLGtCQUFrQjtBQUN2QixXQUFLLFdBQVc7QUFDaEIsV0FBSyxlQUFlO0FBQ3BCLFdBQUssV0FBVyxFQUFFLFdBQVcsR0FBRyxXQUFXLEdBQUcsV0FBVyxFQUFFO0FBQzNELFdBQUssZUFBZSxDQUFDO0FBQ3JCLFdBQUssVUFBVSxTQUFTO0FBQUEsSUFDMUI7QUFBQSxJQUVRLHVCQUFtQztBQUN6QyxhQUFPLFlBQVksS0FBSyxJQUFJLEtBQUssaUJBQWlCLFlBQVksU0FBUyxDQUFDLENBQUM7QUFBQSxJQUMzRTtBQUFBLElBRVEsZUFBZSxPQUFxQjtBQUMxQyxXQUFLLGtCQUFrQjtBQUN2QixZQUFNLEtBQUssS0FBSyxxQkFBcUI7QUFDckMsV0FBSyxnQkFBZ0IsQ0FBQztBQUN0QixXQUFLLG9CQUFvQjtBQUN6QixXQUFLLGVBQWU7QUFDcEIsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxXQUFXLENBQUM7QUFDakIsV0FBSyxTQUFTLFlBQVk7QUFDMUIsV0FBSyxhQUFhLFVBQVUsSUFBSSxRQUFRO0FBQ3hDLFdBQUssZUFBZSxVQUFVLE9BQU8sZUFBZSxhQUFhO0FBR2pFLFdBQUssbUJBQW1CLEtBQUssU0FBUztBQUd0QyxZQUFNLGdCQUFnQixJQUFJLEtBQUssU0FBUyxZQUFZO0FBQ3BELFdBQUssZ0JBQWdCLEdBQUcsYUFBYSxLQUFLLElBQUksS0FBSyxHQUFHLGlCQUFpQixPQUFPLGFBQWEsSUFBSTtBQUcvRixZQUFNLGNBQWMsR0FBRyxTQUFTLEtBQUssQ0FBQyxNQUFNLEVBQUUsU0FBUyxRQUFRO0FBQy9ELFdBQUssaUJBQWlCLGVBQWUsWUFBWSxTQUFTLFdBQVcsWUFBWSxXQUFXO0FBRTVGLFdBQUssV0FBVyxLQUFLLGNBQWMsSUFBSTtBQUN2QyxXQUFLLG9CQUFvQjtBQUN6QixXQUFLLFVBQVU7QUFDZixXQUFLLGtCQUFrQjtBQUFBLElBQ3pCO0FBQUEsSUFFUSxXQUFXLE1BQXVCLFNBQVMsT0FBYTtBQUM5RCxXQUFLLGVBQWU7QUFDcEIsaUJBQVcsS0FBSyxZQUFZO0FBQzFCLGFBQUssWUFBWSxDQUFDLEVBQUUsVUFBVSxPQUFPLFlBQVksTUFBTSxJQUFJO0FBQUEsTUFDN0Q7QUFDQSxVQUFJLENBQUMsUUFBUTtBQUNYLGFBQUssTUFBTSxXQUFXO0FBQUEsTUFDeEI7QUFDQSxXQUFLLGtCQUFrQjtBQUN2QixXQUFLLGdCQUFnQjtBQUFBLElBQ3ZCO0FBQUEsSUFFUSxrQkFBa0IsS0FBbUI7QUFDM0MsWUFBTSxLQUFLLEtBQUsscUJBQXFCO0FBQ3JDLFlBQU0sVUFBVSxHQUFHLFNBQ2hCLE9BQU8sQ0FBQyxNQUFpRCxFQUFFLFNBQVMsUUFBUSxFQUM1RSxJQUFJLENBQUMsTUFBTSxFQUFFLFFBQVEsRUFDckIsT0FBTyxDQUFDLE9BQU8sQ0FBQyxLQUFLLGNBQWMsRUFBRSxDQUFDO0FBQ3pDLFVBQUksUUFBUSxXQUFXLEVBQUc7QUFFMUIsWUFBTSxTQUFTLEtBQUssaUJBQWlCLFFBQVEsUUFBUSxLQUFLLGNBQWMsSUFBSTtBQUM1RSxZQUFNLFdBQVcsU0FBUyxNQUFNLFFBQVEsVUFBVSxRQUFRO0FBQzFELFdBQUssaUJBQWlCLFFBQVEsT0FBTztBQUNyQyxXQUFLLE1BQU0sV0FBVztBQUN0QixXQUFLLG9CQUFvQjtBQUN6QixXQUFLLGtCQUFrQjtBQUFBLElBQ3pCO0FBQUEsSUFFUSxzQkFBNEI7QUFDbEMsWUFBTSxLQUFLLEtBQUsscUJBQXFCO0FBQ3JDLFdBQUssUUFBUSxjQUFjLEdBQUc7QUFDOUIsV0FBSyxRQUFRLGNBQWMsR0FBRztBQUU5QixZQUFNLFFBQVEsT0FBTyxLQUFLLEdBQUcsT0FBTyxFQUFFO0FBQ3RDLFlBQU0sU0FBUyxPQUFPLEtBQUssS0FBSyxhQUFhLEVBQUU7QUFDL0MsV0FBSyxlQUFlLGNBQWMsR0FBRyxNQUFNLE1BQU0sS0FBSztBQUN0RCxXQUFLLGVBQWUsTUFBTSxRQUFRLEdBQUcsUUFBUSxJQUFJLEtBQUssTUFBTyxTQUFTLFFBQVMsR0FBRyxJQUFJLENBQUM7QUFFdkYsV0FBSyxnQkFBZ0IsWUFBWTtBQUNqQyxZQUFNLFNBQVMsS0FBSyxTQUFTO0FBRTdCLGlCQUFXLE9BQU8sR0FBRyxVQUFVO0FBQzdCLFlBQUksSUFBSSxTQUFTLFFBQVE7QUFDdkIsZ0JBQU0sU0FBUyxJQUFJLGVBQWU7QUFDbEMsZ0JBQU0sV0FDSixVQUFVLEtBQUssSUFBSSxhQUNmLFNBQ0UscUJBQ0Esa0JBQ0Y7QUFFTixnQkFBTSxTQUFTLElBQUksS0FBSyxNQUFNLE9BQU87QUFDckMscUJBQVcsT0FBTyxRQUFRO0FBQ3hCLGdCQUFJLENBQUMsSUFBSztBQUNWLGdCQUFJLFFBQVEsS0FBSyxHQUFHLEdBQUc7QUFDckIsbUJBQUssZ0JBQWdCLFlBQVksU0FBUyxlQUFlLEdBQUcsQ0FBQztBQUFBLFlBQy9ELE9BQU87QUFDTCxvQkFBTSxXQUFXLFNBQVMsY0FBYyxNQUFNO0FBQzlDLHVCQUFTLFlBQVksY0FBYyxRQUFRO0FBQzNDLHVCQUFTLGNBQWM7QUFDdkIsbUJBQUssZ0JBQWdCLFlBQVksUUFBUTtBQUFBLFlBQzNDO0FBQUEsVUFDRjtBQUVBLGNBQUksVUFBVSxLQUFLLElBQUksWUFBWTtBQUNqQyxrQkFBTSxNQUFNLFNBQVMsY0FBYyxNQUFNO0FBQ3pDLGdCQUFJLFlBQVksU0FBUyxlQUFlO0FBQ3hDLGdCQUFJLGNBQWMsU0FBUyxnQkFBZ0IsSUFBSSxXQUFXLFlBQVk7QUFDdEUsaUJBQUssZ0JBQWdCLFlBQVksR0FBRztBQUFBLFVBQ3RDO0FBQUEsUUFDRixPQUFPO0FBQ0wsZ0JBQU0sTUFBTSxJQUFJO0FBQ2hCLGdCQUFNLFNBQVMsS0FBSyxjQUFjLEdBQUc7QUFDckMsZ0JBQU0sTUFBTSxTQUFTLGNBQWMsUUFBUTtBQUMzQyxjQUFJLE9BQU87QUFDWCxjQUFJLFlBQVk7QUFDaEIsY0FBSSxRQUFRLFdBQVc7QUFFdkIsY0FBSSxRQUFRO0FBQ1YsZ0JBQUksVUFBVSxJQUFJLFFBQVE7QUFDMUIsZ0JBQUksY0FBYyxVQUFVLE1BQU07QUFDbEMsZ0JBQUksV0FBVztBQUNmLGdCQUFJLGFBQWEsY0FBYyxTQUFTLE1BQU0sRUFBRTtBQUFBLFVBQ2xELE9BQU87QUFDTCxnQkFBSSxRQUFRLEtBQUssZ0JBQWdCO0FBQy9CLGtCQUFJLFVBQVUsSUFBSSxRQUFRO0FBQUEsWUFDNUI7QUFDQSxnQkFBSSxjQUFjO0FBQ2xCLGdCQUFJLGFBQWEsY0FBYyw0QkFBNEIsR0FBRyxFQUFFO0FBRWhFLGdCQUFJLGlCQUFpQixTQUFTLE1BQU07QUFDbEMsbUJBQUssTUFBTSxrQkFBa0I7QUFDN0Isa0JBQUksS0FBSyxlQUFlLEtBQUssS0FBSyxnQkFBZ0IsRUFBRztBQUNyRCxrQkFBSSxLQUFLLG1CQUFtQixLQUFLO0FBQy9CLHFCQUFLLGlCQUFpQjtBQUN0QixxQkFBSyxNQUFNLFdBQVc7QUFDdEIscUJBQUssb0JBQW9CO0FBQ3pCLHFCQUFLLGtCQUFrQjtBQUFBLGNBQ3pCLE9BQU87QUFDTCxxQkFBSyxZQUFZLEtBQUssS0FBSyxZQUFZO0FBQUEsY0FDekM7QUFBQSxZQUNGLENBQUM7QUFFRCxnQkFBSSxpQkFBaUIsWUFBWSxDQUFDLE1BQU07QUFDdEMsZ0JBQUUsZUFBZTtBQUNqQixrQkFBSSxVQUFVLElBQUksV0FBVztBQUFBLFlBQy9CLENBQUM7QUFDRCxnQkFBSSxpQkFBaUIsYUFBYSxNQUFNO0FBQ3RDLGtCQUFJLFVBQVUsT0FBTyxXQUFXO0FBQUEsWUFDbEMsQ0FBQztBQUNELGdCQUFJLGlCQUFpQixRQUFRLENBQUMsTUFBTTtBQUNsQyxnQkFBRSxlQUFlO0FBQ2pCLGtCQUFJLFVBQVUsT0FBTyxXQUFXO0FBQ2hDLG9CQUFNLFVBQVUsRUFBRSxjQUFjLFFBQVEsWUFBWTtBQUNwRCxvQkFBTSxPQUFPLFdBQVcsV0FBVyxTQUFTLE9BQU8sSUFBSSxVQUFVLEtBQUs7QUFDdEUsbUJBQUssaUJBQWlCO0FBQ3RCLG1CQUFLLFlBQVksS0FBSyxJQUFJO0FBQUEsWUFDNUIsQ0FBQztBQUFBLFVBQ0g7QUFFQSxlQUFLLGdCQUFnQixZQUFZLEdBQUc7QUFBQSxRQUN0QztBQUFBLE1BQ0Y7QUFHQSxVQUFJLFVBQVUsS0FBSyxLQUFLLGtCQUFrQixHQUFHLFFBQVEsS0FBSyxjQUFjLEdBQUc7QUFDekUsYUFBSyxjQUFjLGNBQWMsY0FBYyxHQUFHLFFBQVEsS0FBSyxjQUFjLEVBQUUsYUFBYTtBQUM1RixhQUFLLGNBQWMsVUFBVSxPQUFPLFFBQVE7QUFBQSxNQUM5QyxPQUFPO0FBQ0wsYUFBSyxjQUFjLFVBQVUsSUFBSSxRQUFRO0FBQUEsTUFDM0M7QUFBQSxJQUNGO0FBQUEsSUFFUSxnQkFBZ0IsVUFBNEM7QUFDbEUsWUFBTSxLQUFLLEtBQUssZ0JBQWdCLGNBQTJCLG9CQUFvQixRQUFRLElBQUk7QUFDM0YsVUFBSSxJQUFJO0FBQ04sY0FBTSxPQUFPLEdBQUcsc0JBQXNCO0FBQ3RDLGVBQU8sRUFBRSxHQUFHLEtBQUssT0FBTyxLQUFLLFFBQVEsS0FBSyxHQUFHLEtBQUssTUFBTSxLQUFLLFNBQVMsSUFBSTtBQUFBLE1BQzVFO0FBQ0EsYUFBTyxFQUFFLEdBQUcsT0FBTyxhQUFhLEtBQUssR0FBRyxPQUFPLGNBQWMsS0FBSztBQUFBLElBQ3BFO0FBQUEsSUFFUSxZQUFZLFVBQWtCLE1BQTZCO0FBQ2pFLFlBQU0sS0FBSyxLQUFLLHFCQUFxQjtBQUNyQyxZQUFNLE9BQU8sR0FBRyxRQUFRLFFBQVE7QUFDaEMsVUFBSSxDQUFDLFFBQVEsS0FBSyxjQUFjLFFBQVEsRUFBRztBQUUzQyxXQUFLLFlBQVk7QUFDakIsWUFBTSxTQUFTLEtBQUssZ0JBQWdCLFFBQVE7QUFFNUMsVUFBSSxTQUFTLEtBQUssVUFBVTtBQUUxQixhQUFLLGdCQUFnQjtBQUNyQixhQUFLLGNBQWMsUUFBUSxJQUFJO0FBQy9CLGFBQUssVUFBVTtBQUNmLFlBQUksS0FBSyxTQUFTLEtBQUssV0FBWSxNQUFLLGFBQWEsS0FBSztBQUUxRCxjQUFNLE9BQU8sS0FBSyxLQUFLLElBQUksS0FBSyxTQUFTLEdBQUcsQ0FBQyxJQUFJO0FBQ2pELGFBQUssU0FBUztBQUNkLGFBQUsscUJBQXFCO0FBRTFCLGFBQUssTUFBTSxXQUFXLEtBQUssTUFBTTtBQUNqQyxhQUFLLFNBQVMsZUFBZSxPQUFPLEdBQUcsT0FBTyxDQUFDO0FBQy9DLGtCQUFVLFVBQVUsRUFBRTtBQUV0QixhQUFLLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFDeEMsYUFBSyxpQkFBaUI7QUFHdEIsY0FBTSxXQUFXLEdBQUcsU0FBUztBQUFBLFVBQzNCLENBQUMsTUFBTSxFQUFFLFNBQVMsWUFBWSxDQUFDLEtBQUssY0FBYyxFQUFFLFFBQVE7QUFBQSxRQUM5RDtBQUNBLGFBQUssaUJBQWlCLFlBQVksU0FBUyxTQUFTLFdBQVcsU0FBUyxXQUFXO0FBRW5GLGFBQUssb0JBQW9CO0FBQ3pCLGFBQUssVUFBVTtBQUNmLGFBQUssa0JBQWtCO0FBR3ZCLFlBQUksQ0FBQyxLQUFLLGdCQUFnQjtBQUN4QixlQUFLLG9CQUFvQjtBQUFBLFFBQzNCO0FBQUEsTUFDRixPQUFPO0FBRUwsY0FBTSxXQUFXLEtBQUssbUJBQW1CO0FBQ3pDLFlBQUksVUFBVTtBQUNaLGVBQUssb0JBQW9CO0FBQUEsUUFDM0IsT0FBTztBQUNMLGVBQUssU0FBUztBQUNkLGVBQUssZUFBZTtBQUNwQixlQUFLLHVCQUF1QixJQUFJO0FBQUEsUUFDbEM7QUFFQSxhQUFLLE1BQU0saUJBQWlCLFFBQVE7QUFDcEMsYUFBSyxTQUFTLGlCQUFpQixPQUFPLEdBQUcsT0FBTyxHQUFHLFFBQVE7QUFDM0Qsa0JBQVUsVUFBVSxXQUFXLEtBQUssRUFBRTtBQUV0QyxjQUFNLFNBQVMsS0FBSyxnQkFBZ0IsY0FBMkIsb0JBQW9CLFFBQVEsSUFBSTtBQUMvRixZQUFJLFFBQVE7QUFDVixpQkFBTyxVQUFVLE9BQU8sU0FBUztBQUNqQyxlQUFLLE9BQU87QUFDWixpQkFBTyxVQUFVLElBQUksU0FBUztBQUFBLFFBQ2hDO0FBRUEsWUFBSSxDQUFDLFVBQVU7QUFDYixlQUFLLGVBQWUsVUFBVSxJQUFJLGFBQWE7QUFBQSxRQUNqRDtBQUVBLGNBQU0sT0FBc0IsS0FBSyxjQUFjLElBQUksS0FBSztBQUFBLFVBQ3RELFVBQVU7QUFBQSxVQUNWLGNBQWMscUJBQWdCLFVBQVUsSUFBSSxDQUFDO0FBQUEsVUFDN0MsZUFBZSwyQkFBaUIsVUFBVSxLQUFLLFFBQVEsQ0FBQztBQUFBLFFBQzFEO0FBRUEsYUFBSyxhQUFhLFVBQVUsT0FBTyxRQUFRO0FBQzNDLGFBQUssYUFBYSxVQUFVLE9BQU8sYUFBYSxRQUFRO0FBQ3hELGFBQUssV0FBVyxjQUFjLFdBQVcsY0FBYztBQUN2RCxhQUFLLGNBQWMsY0FBYyxLQUFLO0FBQ3RDLGFBQUssU0FBUyxjQUFjLEtBQUs7QUFDakMsYUFBSyxVQUFVLGNBQWMsS0FBSztBQUNsQyxhQUFLLGlCQUFpQjtBQUV0QixhQUFLLFVBQVU7QUFBQSxNQUNqQjtBQUVBLFdBQUssZ0JBQWdCO0FBQUEsSUFDdkI7QUFBQSxJQUVRLHVCQUF1QixVQUF5QjtBQUN0RCxpQkFBVyxLQUFLLFlBQVk7QUFDMUIsYUFBSyxZQUFZLENBQUMsRUFBRSxXQUFXO0FBQUEsTUFDakM7QUFBQSxJQUNGO0FBQUEsSUFFUSxzQkFBNEI7QUFDbEMsWUFBTSxLQUFLLEtBQUsscUJBQXFCO0FBQ3JDLFdBQUssU0FBUyxHQUFHO0FBQ2pCLFdBQUsscUJBQXFCLEdBQUc7QUFDN0IsV0FBSyxXQUFXLENBQUM7QUFDakIsV0FBSyxTQUFTLFlBQVk7QUFFMUIsV0FBSyxlQUFlLFVBQVUsSUFBSSxhQUFhO0FBQy9DLFdBQUssU0FBUyxnQkFBZ0IsSUFBSTtBQUNsQyxXQUFLLFNBQVMseUJBQXlCO0FBQ3ZDLFdBQUssTUFBTSxvQkFBb0I7QUFFL0IsV0FBSyxRQUFRLFlBQVksS0FBSyxJQUFJLEtBQUssUUFBUSxXQUFXLEtBQUssS0FBSztBQUNwRSxXQUFLLFFBQVEsYUFBYSxLQUFLLElBQUksS0FBSyxRQUFRLFlBQVksS0FBSyxVQUFVO0FBQzNFLFdBQUssUUFBUSxzQkFBc0IsS0FBSztBQUFBLFFBQ3RDLEtBQUssUUFBUTtBQUFBLFFBQ2IsS0FBSyxrQkFBa0I7QUFBQSxNQUN6QjtBQUNBLFdBQUssWUFBWSxLQUFLLE9BQU87QUFFN0IsV0FBSyxVQUFVO0FBQ2YsV0FBSyxnQkFBZ0I7QUFBQSxJQUN2QjtBQUFBLElBRVEsb0JBQTBCO0FBQ2hDLFVBQUksS0FBSyxtQkFBbUIsWUFBWSxTQUFTLEdBQUc7QUFDbEQsY0FBTSxNQUFNLEtBQUssV0FBVyxJQUFJLEtBQUssTUFBTyxLQUFLLGVBQWUsS0FBSyxXQUFZLEdBQUcsSUFBSTtBQUN4RixhQUFLLE9BQU8sY0FBYyxPQUFPLEtBQUssS0FBSztBQUMzQyxhQUFLLFVBQVUsY0FBYyxHQUFHLEdBQUc7QUFDbkMsYUFBSyxRQUFRLGNBQWMsR0FBRyxLQUFLLFVBQVU7QUFDN0MsYUFBSyxtQkFBbUI7QUFDeEIsYUFBSyxVQUFVLFNBQVM7QUFDeEI7QUFBQSxNQUNGO0FBRUEsWUFBTSxLQUFLLEtBQUsscUJBQXFCO0FBQ3JDLFdBQUssaUJBQWlCLGNBQWMsR0FBRyxHQUFHLEtBQUs7QUFDL0MsV0FBSyxZQUFZLGNBQWMsV0FBVyxLQUFLLGlCQUFpQix1Q0FBa0MsS0FBSyxLQUFLO0FBQzVHLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssVUFBVSxNQUFNO0FBQUEsSUFDdkI7QUFBQSxJQUVRLGtCQUF3QjtBQUM5QixXQUFLLFVBQVUsWUFBWTtBQUMzQixpQkFBVyxPQUFPLGdCQUFnQjtBQUNoQyxjQUFNLE1BQU0sS0FBSyxTQUFTLElBQUksRUFBRTtBQUNoQyxjQUFNLFFBQVEsT0FBTyxJQUFJO0FBQ3pCLGNBQU0sT0FBTyxRQUFRLElBQUksSUFBSSxNQUFNLEdBQUc7QUFDdEMsY0FBTSxZQUFZLENBQUMsU0FBUyxLQUFLLFNBQVM7QUFFMUMsY0FBTSxPQUFPLFNBQVMsY0FBYyxLQUFLO0FBQ3pDLGFBQUssWUFBWTtBQUVqQixjQUFNLE9BQU8sU0FBUyxjQUFjLEtBQUs7QUFDekMsYUFBSyxZQUFZO0FBRWpCLGNBQU0sUUFBUSxTQUFTLGNBQWMsSUFBSTtBQUN6QyxjQUFNLFlBQVk7QUFDbEIsY0FBTSxjQUFjLElBQUk7QUFFeEIsY0FBTSxRQUFRLFNBQVMsY0FBYyxNQUFNO0FBQzNDLGNBQU0sWUFBWTtBQUNsQixjQUFNLGNBQWMsUUFBUSxRQUFRLE1BQU0sR0FBRyxJQUFJLElBQUksUUFBUTtBQUU3RCxhQUFLLE9BQU8sT0FBTyxLQUFLO0FBRXhCLGNBQU0sT0FBTyxTQUFTLGNBQWMsR0FBRztBQUN2QyxhQUFLLFlBQVk7QUFDakIsYUFBSyxjQUFjLFFBQ2YsSUFBSSxhQUFhLElBQUksV0FBVyxDQUFDLElBQ2pDLElBQUksYUFBYSxHQUFHO0FBRXhCLGNBQU0sTUFBTSxTQUFTLGNBQWMsUUFBUTtBQUMzQyxZQUFJLE9BQU87QUFDWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxXQUFXLENBQUM7QUFDaEIsWUFBSSxjQUFjLFFBQVEsaUJBQWlCLGdCQUFXLElBQUk7QUFDMUQsWUFBSSxpQkFBaUIsU0FBUyxNQUFNLEtBQUssV0FBVyxJQUFJLEVBQUUsQ0FBQztBQUUzRCxhQUFLLE9BQU8sTUFBTSxNQUFNLEdBQUc7QUFDM0IsYUFBSyxVQUFVLFlBQVksSUFBSTtBQUFBLE1BQ2pDO0FBQUEsSUFDRjtBQUFBLElBRVEsV0FBVyxJQUFxQjtBQUN0QyxZQUFNLE1BQU0sZUFBZSxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sRUFBRTtBQUNsRCxVQUFJLENBQUMsSUFBSztBQUNWLFlBQU0sTUFBTSxLQUFLLFNBQVMsRUFBRTtBQUM1QixVQUFJLE9BQU8sSUFBSSxTQUFVO0FBQ3pCLFlBQU0sT0FBTyxJQUFJLE1BQU0sR0FBRztBQUMxQixVQUFJLEtBQUssUUFBUSxLQUFNO0FBRXZCLFdBQUssU0FBUztBQUNkLFdBQUssU0FBUyxFQUFFLElBQUksTUFBTTtBQUMxQixXQUFLLE1BQU0sWUFBWTtBQUV2QixXQUFLLFlBQVksY0FBYyw0Q0FBdUMsS0FBSyxLQUFLO0FBQ2hGLFdBQUssVUFBVTtBQUNmLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssZ0JBQWdCO0FBQUEsSUFDdkI7QUFBQSxJQUVRLDBCQUFnQztBQUN0QyxXQUFLLGVBQWUsS0FBSyxrQkFBa0IsQ0FBQztBQUM1QyxXQUFLLFVBQVUsU0FBUztBQUFBLElBQzFCO0FBQUEsSUFFQSxlQUFxQjtBQUNuQixVQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssZ0JBQWdCLEVBQUc7QUFDekQsVUFBSSxLQUFLLFNBQVMsVUFBVSxFQUFHO0FBRS9CLFlBQU0sU0FBUyxLQUFLLFNBQVM7QUFDN0IsWUFBTSxRQUFRLFdBQVcsSUFBSSxJQUFJLFdBQVcsSUFBSSxPQUFPLFdBQVcsSUFBSSxPQUFPO0FBQzdFLFlBQU0sVUFBVSxLQUFLLE9BQU8sTUFBTSxLQUFLLE9BQU8sSUFBSSxNQUFNLEtBQUs7QUFDN0QsWUFBTSxXQUFXLEtBQUssT0FBTyxLQUFLLEtBQUssT0FBTyxJQUFJLE1BQU0sS0FBSztBQUU3RCxZQUFNLE9BQWdCO0FBQUEsUUFDcEIsSUFBSSxLQUFLO0FBQUEsUUFDVCxNQUFNLEtBQUssS0FBSyxPQUFPLElBQUk7QUFBQSxRQUMzQixNQUFNLEtBQUssS0FBSyxPQUFPLElBQUk7QUFBQSxRQUMzQjtBQUFBLFFBQ0E7QUFBQSxRQUNBLFVBQVUsVUFBVSxJQUFJLElBQUk7QUFBQSxNQUM5QjtBQUNBLFdBQUssU0FBUyxLQUFLLElBQUk7QUFDdkIsV0FBSyxNQUFNLGFBQWE7QUFDeEIsV0FBSyxnQkFBZ0IsSUFBSTtBQUN6QixXQUFLLGdCQUFnQjtBQUFBLElBQ3ZCO0FBQUEsSUFFUSxnQkFBZ0IsTUFBcUI7QUFDM0MsWUFBTSxLQUFLLFNBQVMsY0FBYyxLQUFLO0FBQ3ZDLFNBQUcsWUFBWTtBQUNmLFNBQUcsUUFBUSxRQUFRLE9BQU8sS0FBSyxFQUFFO0FBQ2pDLFNBQUcsTUFBTSxPQUFPLEdBQUcsS0FBSyxJQUFJO0FBQzVCLFNBQUcsTUFBTSxNQUFNLEdBQUcsS0FBSyxJQUFJO0FBQzNCLFNBQUcsTUFBTSxRQUFRLEdBQUcsS0FBSyxPQUFPO0FBQ2hDLFNBQUcsTUFBTSxTQUFTLEdBQUcsS0FBSyxRQUFRO0FBQ2xDLFNBQUcsUUFBUTtBQUVYLFlBQU0sY0FBYyxDQUFDLE1BQWE7QUFDaEMsVUFBRSxnQkFBZ0I7QUFDbEIsYUFBSyxNQUFNLGtCQUFrQjtBQUM3QixhQUFLLFlBQVksS0FBSyxJQUFJLEVBQUU7QUFBQSxNQUM5QjtBQUVBLFNBQUcsaUJBQWlCLGVBQWUsV0FBVztBQUM5QyxXQUFLLFNBQVMsWUFBWSxFQUFFO0FBQUEsSUFDOUI7QUFBQSxJQUVRLFlBQVksSUFBWSxJQUF1QjtBQUNyRCxZQUFNLE1BQU0sS0FBSyxTQUFTLFVBQVUsQ0FBQyxNQUFNLEVBQUUsT0FBTyxFQUFFO0FBQ3RELFVBQUksUUFBUSxHQUFJO0FBQ2hCLFlBQU0sT0FBTyxLQUFLLFNBQVMsR0FBRztBQUM5QixXQUFLLFlBQVk7QUFFakIsWUFBTSxPQUFPLEdBQUcsc0JBQXNCO0FBQ3RDLFdBQUssU0FBUyxlQUFlLEtBQUssT0FBTyxLQUFLLFFBQVEsS0FBSyxLQUFLLE1BQU0sS0FBSyxTQUFTLEdBQUc7QUFDdkYsV0FBSyxNQUFNLFlBQVk7QUFFdkIsVUFBSSxLQUFLLFlBQVksR0FBRztBQUN0QixhQUFLLFNBQVMsT0FBTyxLQUFLLENBQUM7QUFDM0IsV0FBRyxNQUFNLFVBQVU7QUFDbkIsV0FBRyxNQUFNLFlBQVk7QUFDckIsbUJBQVcsTUFBTSxHQUFHLE9BQU8sR0FBRyxHQUFHO0FBQUEsTUFDbkMsT0FBTztBQUNMLFdBQUcsTUFBTSxVQUFVO0FBQ25CLFdBQUcsTUFBTSxZQUFZO0FBQUEsTUFDdkI7QUFFQSxXQUFLLGdCQUFnQjtBQUFBLElBQ3ZCO0FBQUEsSUFFUSxZQUFrQjtBQUN4QixXQUFLLGlCQUFpQixjQUFjLEdBQUcsS0FBSyxrQkFBa0IsQ0FBQyxNQUFNLFlBQVksTUFBTTtBQUN2RixXQUFLLGFBQWEsY0FBYyxPQUFPLEtBQUssS0FBSztBQUNqRCxXQUFLLGFBQWEsY0FBYyxHQUFHLEtBQUssTUFBTTtBQUU5QyxVQUFJLEtBQUssU0FBUyxZQUFZLEdBQUc7QUFDL0IsYUFBSyxjQUFjLFVBQVUsT0FBTyxRQUFRO0FBQzVDLGFBQUssYUFBYSxjQUFjLE9BQU8sS0FBSyxnQkFBZ0I7QUFBQSxNQUM5RCxPQUFPO0FBQ0wsYUFBSyxjQUFjLFVBQVUsSUFBSSxRQUFRO0FBQUEsTUFDM0M7QUFBQSxJQUNGO0FBQUEsSUFFUSxvQkFBMEI7QUFDaEMsVUFBSSxLQUFLLFdBQVcsV0FBVztBQUM3QixhQUFLLFNBQVMsa0JBQWtCLE1BQU0sQ0FBQyxDQUFDO0FBQ3hDO0FBQUEsTUFDRjtBQUVBLFlBQU0sVUFBVSxLQUFLLFlBQVksS0FBSyxZQUFZO0FBQ2xELFlBQU0sUUFBUSxRQUFRLHNCQUFzQjtBQUM1QyxZQUFNLGFBQ0osTUFBTSxRQUFRLElBQ1YsRUFBRSxHQUFHLE1BQU0sT0FBTyxNQUFNLFFBQVEsS0FBSyxHQUFHLE1BQU0sSUFBSSxJQUNsRDtBQUVOLFlBQU0sWUFBWSxLQUFLLGdCQUFnQixpQkFBOEIsY0FBYztBQUNuRixZQUFNLFVBQVUsTUFBTSxLQUFLLFNBQVMsRUFBRSxJQUFJLENBQUMsT0FBTztBQUNoRCxjQUFNLElBQUksR0FBRyxzQkFBc0I7QUFDbkMsZUFBTztBQUFBLFVBQ0wsR0FBRyxFQUFFLE9BQU8sRUFBRSxRQUFRO0FBQUEsVUFDdEIsR0FBRyxFQUFFLE1BQU0sRUFBRSxTQUFTO0FBQUEsVUFDdEIsUUFBUSxHQUFHLFVBQVUsU0FBUyxRQUFRO0FBQUEsVUFDdEMsUUFBUSxHQUFHLFVBQVUsU0FBUyxRQUFRO0FBQUEsUUFDeEM7QUFBQSxNQUNGLENBQUM7QUFFRCxXQUFLLFNBQVMsa0JBQWtCLFlBQVksT0FBTztBQUFBLElBQ3JEO0FBQUEsSUFFQSxLQUFLLElBQWtCO0FBQ3JCLFVBQUksS0FBSyxPQUFRO0FBRWpCLFdBQUssWUFBWTtBQUNqQixXQUFLLFNBQVMsT0FBTyxFQUFFO0FBRXZCLFVBQUksS0FBSyxXQUFXLFdBQVc7QUFDN0IsWUFBSSxLQUFLLGVBQWUsR0FBRztBQUN6QixlQUFLLGVBQWUsS0FBSyxJQUFJLEdBQUcsS0FBSyxlQUFlLEVBQUU7QUFDdEQsY0FBSSxLQUFLLGlCQUFpQixHQUFHO0FBQzNCLGlCQUFLLHVCQUF1QixLQUFLO0FBQ2pDLGlCQUFLLGVBQWUsVUFBVSxPQUFPLGFBQWE7QUFBQSxVQUNwRDtBQUFBLFFBQ0Y7QUFFQSxZQUFJLEtBQUssaUJBQWlCLEdBQUc7QUFDM0IsZUFBSyxpQkFBaUIsS0FBSyxJQUFJLEdBQUcsS0FBSyxpQkFBaUIsRUFBRTtBQUMxRCxjQUFJLEtBQUssbUJBQW1CLEdBQUc7QUFDN0IsaUJBQUssYUFBYSxVQUFVLElBQUksUUFBUTtBQUFBLFVBQzFDO0FBQUEsUUFDRjtBQUVBLFlBQUksS0FBSyxnQkFBZ0IsR0FBRztBQUMxQixlQUFLLGdCQUFnQixLQUFLLElBQUksR0FBRyxLQUFLLGdCQUFnQixFQUFFO0FBQ3hELGNBQUksS0FBSyxrQkFBa0IsR0FBRztBQUM1QixpQkFBSyxrQkFBa0I7QUFBQSxVQUN6QjtBQUFBLFFBQ0YsT0FBTztBQUNMLGdCQUFNLEtBQUssS0FBSyxxQkFBcUI7QUFDckMsY0FBSSxHQUFHLGNBQWMsS0FBSyxnQkFBZ0IsR0FBRztBQUMzQyxpQkFBSyxpQkFBaUI7QUFDdEIsZ0JBQUksS0FBSyxpQkFBaUIsR0FBRztBQUMzQixtQkFBSyxhQUFhO0FBQ2xCLG9CQUFNLGdCQUFnQixJQUFJLEtBQUssU0FBUyxZQUFZO0FBQ3BELG1CQUFLLGdCQUFnQixHQUFHLGlCQUFpQjtBQUFBLFlBQzNDO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBRUEsV0FBSyxnQkFBZ0I7QUFBQSxJQUN2QjtBQUFBLElBRVEsT0FBTyxDQUFDLFVBQXdCO0FBQ3RDLFlBQU0sS0FBSyxLQUFLLElBQUksTUFBTSxLQUFLLElBQUksSUFBSSxRQUFRLEtBQUssZUFBZSxHQUFJLENBQUM7QUFDeEUsV0FBSyxjQUFjO0FBQ25CLFdBQUssS0FBSyxFQUFFO0FBQ1osV0FBSyxTQUFTLE9BQU87QUFDckIsV0FBSyxRQUFRLHNCQUFzQixLQUFLLElBQUk7QUFBQSxJQUM5QztBQUFBLElBRVEsdUJBQTZCO0FBQ25DLFlBQU0sU0FBcUI7QUFBQSxRQUN6QixPQUFPO0FBQUEsVUFDTCxRQUFRLEtBQUs7QUFBQSxVQUNiLE9BQU8sS0FBSztBQUFBLFVBQ1osUUFBUSxLQUFLO0FBQUEsVUFDYixZQUFZLEtBQUs7QUFBQSxVQUNqQixpQkFBaUIsS0FBSztBQUFBLFVBQ3RCLGlCQUFpQixZQUFZO0FBQUEsVUFDN0IsZ0JBQWdCLEtBQUs7QUFBQSxVQUNyQixjQUFjLEtBQUs7QUFBQSxVQUNuQixlQUFlLE9BQU8sS0FBSyxLQUFLLGFBQWEsRUFBRTtBQUFBLFVBQy9DLGNBQWMsT0FBTyxLQUFLLEtBQUsscUJBQXFCLEVBQUUsT0FBTyxFQUFFO0FBQUEsVUFDL0QsVUFBVSxLQUFLLFNBQVM7QUFBQSxVQUN4QixjQUFjLEtBQUs7QUFBQSxVQUNuQixrQkFBa0IsS0FBSztBQUFBLFVBQ3ZCLFVBQVUsRUFBRSxHQUFHLEtBQUssU0FBUztBQUFBLFVBQzdCLFVBQVUsS0FBSztBQUFBLFVBQ2YsY0FBYyxLQUFLO0FBQUEsUUFDckI7QUFBQSxRQUNBLEtBQUssQ0FBQyxZQUFvQjtBQUN4QixnQkFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxnQkFBTSxLQUFLLFVBQVU7QUFDckIsbUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGlCQUFLLEtBQUssRUFBRTtBQUFBLFVBQ2Q7QUFDQSxlQUFLLFNBQVMsT0FBTztBQUFBLFFBQ3ZCO0FBQUEsUUFDQSxPQUFPLE1BQU07QUFDWCxlQUFLLFNBQVM7QUFBQSxRQUNoQjtBQUFBLFFBQ0EsUUFBUSxNQUFNO0FBQ1osZUFBSyxTQUFTO0FBQ2QsZUFBSyxjQUFjLFlBQVksSUFBSTtBQUFBLFFBQ3JDO0FBQUEsUUFDQSxhQUFhLE1BQU07QUFDakIsZUFBSyxhQUFhO0FBQUEsUUFDcEI7QUFBQSxNQUNGO0FBQ0EsYUFBTyxPQUFPO0FBQUEsSUFDaEI7QUFBQSxJQUVRLGtCQUF3QjtBQUM5QixVQUFJLENBQUMsT0FBTyxLQUFNO0FBQ2xCLFlBQU0sS0FBSyxLQUFLLHFCQUFxQjtBQUNyQyxZQUFNLElBQUksT0FBTyxLQUFLO0FBQ3RCLFFBQUUsU0FBUyxLQUFLO0FBQ2hCLFFBQUUsUUFBUSxLQUFLO0FBQ2YsUUFBRSxTQUFTLEtBQUs7QUFDaEIsUUFBRSxhQUFhLEtBQUs7QUFDcEIsUUFBRSxrQkFBa0IsS0FBSztBQUN6QixRQUFFLGtCQUFrQixZQUFZO0FBQ2hDLFFBQUUsaUJBQWlCLEtBQUs7QUFDeEIsUUFBRSxlQUFlLEtBQUs7QUFDdEIsUUFBRSxnQkFBZ0IsT0FBTyxLQUFLLEtBQUssYUFBYSxFQUFFO0FBQ2xELFFBQUUsZUFBZSxPQUFPLEtBQUssR0FBRyxPQUFPLEVBQUU7QUFDekMsUUFBRSxXQUFXLEtBQUssU0FBUztBQUMzQixRQUFFLGVBQWUsS0FBSztBQUN0QixRQUFFLG1CQUFtQixLQUFLO0FBQzFCLFFBQUUsV0FBVyxFQUFFLEdBQUcsS0FBSyxTQUFTO0FBQ2hDLFFBQUUsV0FBVyxLQUFLO0FBQ2xCLFFBQUUsZUFBZSxLQUFLO0FBQUEsSUFDeEI7QUFBQSxJQUVBLFVBQWdCO0FBQ2QsMkJBQXFCLEtBQUssS0FBSztBQUMvQixXQUFLLGdCQUFnQjtBQUFBLElBQ3ZCO0FBQUEsRUFDRjs7O0FDajdCQSxpQkFBZSxZQUEyQjtBQUN4QyxVQUFNLFNBQVMsU0FBUyxlQUFlLGlCQUFpQjtBQUN4RCxRQUFJLENBQUMsUUFBUTtBQUNYLFlBQU0sSUFBSSxNQUFNLGtDQUFrQztBQUFBLElBQ3BEO0FBRUEsUUFBSSxTQUFTLE9BQU8sT0FBTztBQUN6QixZQUFNLFNBQVMsTUFBTTtBQUFBLElBQ3ZCO0FBRUEsVUFBTSxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQ3BELFVBQU0sV0FBVyxJQUFJLHVCQUF1QixRQUFRLFFBQVE7QUFDNUQsVUFBTSxRQUFRLElBQUksY0FBYztBQUNoQyxVQUFNLE9BQU8sSUFBSSxrQkFBa0IsVUFBVSxLQUFLO0FBRWxELFVBQU0sUUFBUSxJQUFJLENBQUMsTUFBTSxLQUFLLEdBQUcsS0FBSyxLQUFLLENBQUMsQ0FBQztBQUFBLEVBQy9DO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogW10KfQo=
