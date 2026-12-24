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
  var EditorialAudio = class {
    manager;
    bgmTimer = null;
    bgmStep = 0;
    bgmPlaying = false;
    // Warm, focused lo-fi editorial progression (Fmaj7 -> Dm9 -> Bbmaj7 -> C6/9)
    chords = [
      [174.61, 220, 261.63, 329.63],
      // Fmaj7
      [146.83, 220, 261.63, 329.63],
      // Dm9 (voicing)
      [116.54, 174.61, 220, 293.66],
      // Bbmaj7
      [130.81, 196, 220, 293.66]
      // C6/9
    ];
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "originality_audit_muted",
        defaultSfxMinGapMs: 40
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmPlaying) {
        this.startBgmLoop();
      }
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      if (!muted && !this.bgmPlaying) {
        this.startBgmLoop();
      }
      return muted;
    }
    startBgmLoop() {
      if (this.bgmPlaying) return;
      this.bgmPlaying = true;
      const stepMs = 460;
      const tick = () => {
        if (!this.bgmPlaying) return;
        this.scheduleBgmBeat(this.bgmStep);
        this.bgmStep = (this.bgmStep + 1) % 32;
      };
      tick();
      this.bgmTimer = window.setInterval(tick, stepMs);
    }
    scheduleBgmBeat(step) {
      const ctx = this.manager.context;
      const bus = this.manager.bgmGain;
      if (!ctx || !bus || ctx.state !== "running" || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const chordIdx = Math.floor(step / 8) % this.chords.length;
      const chord = this.chords[chordIdx];
      if (step % 8 === 0) {
        for (let i = 0; i < chord.length; i++) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const filter = ctx.createBiquadFilter();
          osc.type = i === 0 ? "sine" : "triangle";
          osc.frequency.setValueAtTime(chord[i], now);
          filter.type = "lowpass";
          filter.frequency.setValueAtTime(950, now);
          gain.gain.setValueAtTime(1e-4, now);
          gain.gain.linearRampToValueAtTime(i === 0 ? 0.09 : 0.045, now + 0.08);
          gain.gain.exponentialRampToValueAtTime(8e-4, now + 3.2);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(bus);
          osc.start(now);
          osc.stop(now + 3.3);
        }
      }
      if (step % 4 === 2 || step % 8 === 5) {
        const noteFreq = chord[step % 3 + 1] * 2;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(noteFreq, now);
        gain.gain.setValueAtTime(1e-4, now);
        gain.gain.linearRampToValueAtTime(0.028, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(5e-4, now + 0.55);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(now);
        osc.stop(now + 0.6);
      }
      if (step % 2 === 0) {
        this.playSoftPulse(ctx, bus, now, step % 4 === 0 ? 0.022 : 0.011);
      }
    }
    playSoftPulse(ctx, bus, now, level) {
      const bufferSize = Math.floor(ctx.sampleRate * 0.03);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2400, now);
      filter.Q.setValueAtTime(1.8, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(level, now);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      noise.start(now);
    }
    playHighlightClick() {
      const ctx = this.manager.context;
      const bus = this.manager.sfxGain;
      if (!ctx || !bus || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 5e-3);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.055);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.06);
    }
    playPaperRustle() {
      const ctx = this.manager.context;
      const bus = this.manager.sfxGain;
      if (!ctx || !bus || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const duration = 0.14;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const env = Math.sin(i / bufferSize * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1800, now);
      filter.frequency.linearRampToValueAtTime(3200, now + duration);
      filter.Q.setValueAtTime(0.9, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      src.start(now);
    }
    playScannerSweep() {
      const ctx = this.manager.context;
      const bus = this.manager.sfxGain;
      if (!ctx || !bus || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.16);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.24);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.26);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.28);
    }
    playStampThud(heavy = false) {
      const ctx = this.manager.context;
      const bus = this.manager.sfxGain;
      if (!ctx || !bus || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(heavy ? 155 : 185, now);
      osc.frequency.exponentialRampToValueAtTime(heavy ? 42 : 56, now + (heavy ? 0.19 : 0.12));
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(heavy ? 0.55 : 0.34, now + 8e-3);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + (heavy ? 0.22 : 0.14));
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.24);
      const bufLen = Math.floor(ctx.sampleRate * 0.045);
      const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.22));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1100, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(heavy ? 0.32 : 0.18, now);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(bus);
      noise.start(now);
    }
    playSuccessChime() {
      const ctx = this.manager.context;
      const bus = this.manager.sfxGain;
      if (!ctx || !bus || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.065;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.26);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(t);
        osc.stop(t + 0.28);
      });
    }
    playWarningTone() {
      const ctx = this.manager.context;
      const bus = this.manager.sfxGain;
      if (!ctx || !bus || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      [392, 349.23].forEach((freq, idx) => {
        const t = now + idx * 0.09;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1200, t);
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.16);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(bus);
        osc.start(t);
        osc.stop(t + 0.18);
      });
    }
    playErrorBuzz() {
      const ctx = this.manager.context;
      const bus = this.manager.sfxGain;
      if (!ctx || !bus || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.linearRampToValueAtTime(132, now + 0.22);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(680, now);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.25);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.26);
    }
    playCaseVerdict(stamp) {
      this.playStampThud(true);
      window.setTimeout(() => {
        if (stamp === "PASS") {
          this.playSuccessChime();
        } else if (stamp === "REVISE") {
          this.playWarningTone();
        } else {
          this.playErrorBuzz();
        }
      }, 110);
    }
    dispose() {
      this.bgmPlaying = false;
      if (this.bgmTimer !== null) {
        window.clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
      this.manager.dispose();
    }
  };

  // src/cases.ts
  var AUDIT_CASES = [
    {
      id: "case-1-coral",
      caseNumber: 1,
      discipline: "MARINE BIOLOGY",
      topic: "Coral Reef Symbiosis",
      difficulty: "Level 1",
      brief: "Spot exact word-for-word lifting and lazy synonym swaps, then attach the matching citation.",
      source: {
        author: "Vance",
        year: 2021,
        page: 14,
        title: "Living Architecture of the Reef",
        publication: "Oceanic Science Review"
      },
      sourceSentences: [
        {
          id: "s1",
          text: "Shallow-water corals rely on microscopic algae called zooxanthellae that live inside their tissues and supply up to ninety percent of the reef\u2019s energy through photosynthesis.",
          keyConcept: "Coral-algae energy exchange (90% via photosynthesis)"
        },
        {
          id: "s2",
          text: "When ocean temperatures stay unusually high for several weeks, stressed coral polyps expel these colorful algae, turning the skeleton ghostly white in a process known as bleaching.",
          keyConcept: "Heat stress triggers algae expulsion and bleaching"
        }
      ],
      draftTitle: "How Coral Reefs Survive Warm Oceans",
      studentName: "Student Draft #104",
      draftSegments: [
        { type: "clean", text: "Coral reefs are among the most diverse ecosystems on Earth, yet they depend on tiny partners to thrive. " },
        { type: "flagged", passageId: "c1-p1" },
        { type: "clean", text: " However, rising sea temperatures threaten this fragile partnership. " },
        { type: "flagged", passageId: "c1-p2" },
        { type: "clean", text: " Without swift cooling, bleached reefs can struggle to recover." }
      ],
      passages: [
        {
          id: "c1-p1",
          sourceSentenceId: "s1",
          flagKind: "lift",
          originalDraftText: "Shallow-water corals rely on microscopic algae called zooxanthellae that live inside their tissues and supply up to ninety percent of the reef\u2019s energy through photosynthesis.",
          overlapPercent: 98,
          diagnostic: "WORD-FOR-WORD LIFT \xB7 98% identical wording copied without quotation marks or citation.",
          recommendedApproach: "paraphrase",
          options: [
            {
              id: "c1-p1-a",
              text: "Shallow-water corals depend on tiny algae named zooxanthellae that reside within their tissues and provide up to ninety percent of the reef\u2019s fuel through photosynthesis.",
              verdict: "patchwrite",
              integrityDelta: 45,
              overlapPercent: 68,
              label: "Patchwriting (Synonym Swap)",
              feedback: 'Swapping "rely" -> "depend" and "microscopic" -> "tiny" keeps the exact same sentence skeleton. Reorder the idea in your own structure.'
            },
            {
              id: "c1-p1-b",
              text: "By converting sunlight into nutrients inside coral tissue, microscopic zooxanthellae generate nearly all of the energy shallow reefs need to grow.",
              verdict: "paraphrase",
              integrityDelta: 100,
              overlapPercent: 14,
              label: "Genuine Structural Paraphrase",
              feedback: "Excellent! You flipped the clause order, synthesized the 90% photosynthesis fact accurately, and used fresh phrasing."
            },
            {
              id: "c1-p1-c",
              text: "Shallow-water corals rely on microscopic algae called zooxanthellae that supply up to ninety percent of the reef\u2019s energy.",
              verdict: "lift",
              integrityDelta: 15,
              overlapPercent: 86,
              label: "Word-for-Word Lift",
              feedback: "Trimming a few words still leaves a verbatim copied passage without quotation marks."
            },
            {
              id: "c1-p1-d",
              text: "Deep-sea corals manufacture their own sunlight so that zooxanthellae can survive without photosynthesis.",
              verdict: "distorted",
              integrityDelta: 25,
              overlapPercent: 12,
              label: "Distorted Meaning",
              feedback: "Original phrasing, but factually wrong: shallow corals depend on algae for photosynthesis, not the reverse."
            }
          ],
          citations: [
            { id: "c1-p1-cit1", text: "(Vance, 2021, p. 14)", isCorrect: true },
            { id: "c1-p1-cit2", text: "(Vance, 2019, p. 14)", isCorrect: false, errorReason: "Wrong publication year (source is 2021, not 2019)." },
            { id: "c1-p1-cit3", text: "(Vance, 2021)", isCorrect: false, errorReason: "Missing specific page number (p. 14) for this passage." }
          ]
        },
        {
          id: "c1-p2",
          sourceSentenceId: "s2",
          flagKind: "patchwrite",
          originalDraftText: "When sea warmth remains unusually elevated for multiple weeks, stressed coral polyps eject these vibrant algae, making the skeleton pale white in an event called bleaching.",
          overlapPercent: 64,
          diagnostic: "PATCHWRITING \xB7 Identical clause-by-clause skeleton with swapped thesaurus synonyms.",
          recommendedApproach: "paraphrase",
          options: [
            {
              id: "c1-p2-a",
              text: "Coral bleaching occurs when prolonged heatwaves force polyps to push out their resident algae, leaving only stark white skeletons behind.",
              verdict: "paraphrase",
              integrityDelta: 100,
              overlapPercent: 16,
              label: "Genuine Structural Paraphrase",
              feedback: 'Strong structural shift: opens with the effect ("Coral bleaching occurs") and condenses the cause cleanly.'
            },
            {
              id: "c1-p2-b",
              text: "When ocean heat stays abnormally high for several weeks, overwhelmed coral polyps cast out these bright algae, turning the frame ghostly white in a process called bleaching.",
              verdict: "patchwrite",
              integrityDelta: 40,
              overlapPercent: 66,
              label: "Patchwriting (Synonym Swap)",
              feedback: 'Still mirrors the source clause for clause ("When... stay high... stressed polyps expel... turning...").'
            },
            {
              id: "c1-p2-c",
              text: "Stressed coral polyps expel these colorful algae, turning the skeleton ghostly white in a process known as bleaching.",
              verdict: "lift",
              integrityDelta: 15,
              overlapPercent: 90,
              label: "Word-for-Word Lift",
              feedback: "Verbatim wording copied directly from the source without quotation marks."
            },
            {
              id: "c1-p2-d",
              text: "Coral polyps absorb extra algae during winter storms so their skeletons stay bright white year-round.",
              verdict: "distorted",
              integrityDelta: 20,
              overlapPercent: 10,
              label: "Distorted Meaning",
              feedback: "Reverses the science: bleaching happens from prolonged heat stress and algae loss, not winter absorption."
            }
          ],
          citations: [
            { id: "c1-p2-cit1", text: "(Oceanic Review, p. 14)", isCorrect: false, errorReason: "Use the author\u2019s last name (Vance), not the journal title." },
            { id: "c1-p2-cit2", text: "(Vance, 2021, p. 14)", isCorrect: true },
            { id: "c1-p2-cit3", text: "(Vance, 2021, p. 41)", isCorrect: false, errorReason: "Transposed page number (source is p. 14, not p. 41)." }
          ]
        }
      ]
    },
    {
      id: "case-2-printing",
      caseNumber: 2,
      discipline: "WORLD HISTORY",
      topic: "The Movable-Type Printing Press",
      difficulty: "Level 2",
      brief: "Distinguish when to structurally paraphrase versus when to preserve a memorable phrase as a properly formatted direct quote.",
      source: {
        author: "Okafor",
        year: 2019,
        page: 82,
        title: "Ink, Lead, and Literacy",
        publication: "Journal of Early Modern Studies"
      },
      sourceSentences: [
        {
          id: "s1",
          text: "Before mechanical movable type spread across fifteenth-century Europe, scribes copied manuscripts by hand so slowly that a single book could cost as much as a small farm.",
          keyConcept: "Hand-copying made pre-press books extraordinarily expensive"
        },
        {
          id: "s2",
          text: 'By casting reusable metal letters and locking them into wooden frames, workshops turned books into what historians call "the first true engine of mass debate."',
          keyConcept: "Reusable metal type enabled mass public debate"
        }
      ],
      draftTitle: "How the Printing Press Changed Europe",
      studentName: "Student Draft #219",
      draftSegments: [
        { type: "clean", text: "In the 1400s, access to written knowledge transformed almost overnight. " },
        { type: "flagged", passageId: "c2-p1" },
        { type: "clean", text: " Mechanical presses shattered that barrier by speeding up production dramatically. " },
        { type: "flagged", passageId: "c2-p2" },
        { type: "clean", text: " As prices fell, pamphlets and books reached townspeople far beyond royal libraries." }
      ],
      passages: [
        {
          id: "c2-p1",
          sourceSentenceId: "s1",
          flagKind: "patchwrite",
          originalDraftText: "Prior to mechanical movable type spreading through fifteenth-century Europe, writers duplicated texts by hand so gradually that one volume could be priced like a modest farm.",
          overlapPercent: 62,
          diagnostic: "PATCHWRITING \xB7 Mirror-image clause order with simple word substitutions.",
          recommendedApproach: "paraphrase",
          options: [
            {
              id: "c2-p1-a",
              text: "Because copying texts manually took immense labor in early fifteenth-century Europe, owning even one book rivaled the price of farmland before movable type arrived.",
              verdict: "paraphrase",
              integrityDelta: 100,
              overlapPercent: 15,
              label: "Genuine Structural Paraphrase",
              feedback: "Well structured! You led with the cause-and-effect relationship and expressed the economic cost in original words."
            },
            {
              id: "c2-p1-b",
              text: "Before mechanical movable type traveled across fifteenth-century Europe, scribes copied books by hand so slowly that a single volume cost as much as a tiny farm.",
              verdict: "patchwrite",
              integrityDelta: 38,
              overlapPercent: 76,
              label: "Patchwriting (Synonym Swap)",
              feedback: 'Too close to the original syntax and phrasing ("Before... across fifteenth-century Europe, scribes copied...").'
            },
            {
              id: "c2-p1-c",
              text: "Scribes copied manuscripts by hand so slowly that a single book could cost as much as a small farm.",
              verdict: "lift",
              integrityDelta: 15,
              overlapPercent: 92,
              label: "Word-for-Word Lift",
              feedback: "Exact source text lifted without quotation marks."
            },
            {
              id: "c2-p1-d",
              text: "Fifteenth-century farmers refused to sell land unless buyers paid them in hand-copied European manuscripts.",
              verdict: "distorted",
              integrityDelta: 20,
              overlapPercent: 12,
              label: "Distorted Meaning",
              feedback: "Misreads the comparison: the source compares the cost of a book to a farm, not how land was purchased."
            }
          ],
          citations: [
            { id: "c2-p1-cit1", text: "(Okafor, 2019, p. 82)", isCorrect: true },
            { id: "c2-p1-cit2", text: "(Okafor, 2021, p. 82)", isCorrect: false, errorReason: "Wrong year: Okafor\u2019s article was published in 2019." },
            { id: "c2-p1-cit3", text: "(Okafor, p. 82)", isCorrect: false, errorReason: "Missing publication year (2019) in the parenthetical citation." }
          ]
        },
        {
          id: "c2-p2",
          sourceSentenceId: "s2",
          flagKind: "lift",
          originalDraftText: "Workshops used reusable metal letters and turned printed books into the first true engine of mass debate.",
          overlapPercent: 84,
          diagnostic: "UNQUOTED DIRECT PHRASE \xB7 Distinctive phrase lifted verbatim without quotation marks.",
          recommendedApproach: "quote",
          options: [
            {
              id: "c2-p2-a",
              text: 'Using interchangeable metal type locked in frames, early printers created what Okafor describes as "the first true engine of mass debate."',
              verdict: "quote",
              integrityDelta: 100,
              overlapPercent: 18,
              label: "Properly Integrated Direct Quote",
              feedback: "Spot on! You framed the vivid phrase with quotation marks, credited the author, and paraphrased the surrounding context."
            },
            {
              id: "c2-p2-b",
              text: "By molding reusable metal letters and securing them in wooden frames, shops turned books into the first genuine motor of public argument.",
              verdict: "patchwrite",
              integrityDelta: 45,
              overlapPercent: 64,
              label: "Patchwriting (Synonym Swap)",
              feedback: 'Clunky synonym swap ("engine" -> "motor", "debate" -> "argument") that keeps the exact source structure.'
            },
            {
              id: "c2-p2-c",
              text: "By casting reusable metal letters and locking them into wooden frames, workshops turned books into the first true engine of mass debate.",
              verdict: "lift",
              integrityDelta: 10,
              overlapPercent: 95,
              label: "Word-for-Word Lift",
              feedback: "Copies nearly the whole sentence verbatim without quotation marks."
            },
            {
              id: "c2-p2-d",
              text: "Metal printing frames banned public debate by locking wooden books inside fifteenth-century workshops.",
              verdict: "distorted",
              integrityDelta: 15,
              overlapPercent: 14,
              label: "Distorted Meaning",
              feedback: "Contradicts the source: printing expanded mass debate rather than banning it."
            }
          ],
          citations: [
            { id: "c2-p2-cit1", text: "(Okafor, 2019, p. 28)", isCorrect: false, errorReason: "Incorrect page number (source is p. 82, not p. 28)." },
            { id: "c2-p2-cit2", text: "(Okafor, 2019, p. 82)", isCorrect: true },
            { id: "c2-p2-cit3", text: "(Ink, Lead, 2019)", isCorrect: false, errorReason: "Cite the author\u2019s surname (Okafor) and page number, not the title." }
          ]
        }
      ]
    },
    {
      id: "case-3-exoplanets",
      caseNumber: 3,
      discipline: "ASTRONOMY",
      topic: "Detecting Distant Exoplanets",
      difficulty: "Level 3",
      brief: "Navigate technical astronomy jargon by restructuring concepts cleanly instead of swapping technical terms.",
      source: {
        author: "Patel",
        year: 2023,
        page: 57,
        title: "Shadows Across Starlight",
        publication: "Astrophysics Today"
      },
      sourceSentences: [
        {
          id: "s1",
          text: "Because distant planets are dwarfed by the glare of their host stars, astronomers rarely photograph them directly and instead track subtle dips in starlight called transits.",
          keyConcept: "Transit method measures starlight dips rather than direct photos"
        },
        {
          id: "s2",
          text: "A deeper drop in brightness reveals a larger planetary radius, while the interval between repeating dips allows scientists to calculate the world\u2019s orbital period.",
          keyConcept: "Dip depth = planet size; dip timing = orbital period"
        },
        {
          id: "s3",
          text: "Space telescopes must stare at thousands of stars simultaneously because a transit is visible only when a planet\u2019s orbit aligns edge-on with Earth\u2019s line of sight.",
          keyConcept: "Edge-on alignment is rare, requiring wide star monitoring"
        }
      ],
      draftTitle: "How Astronomers Hunt Hidden Worlds",
      studentName: "Student Draft #307",
      draftSegments: [
        { type: "clean", text: "Finding planets beyond our solar system requires clever indirect measurements. " },
        { type: "flagged", passageId: "c3-p1" },
        { type: "clean", text: " Once a transit curve is recorded, every detail of the shadow carries clues. " },
        { type: "flagged", passageId: "c3-p2" },
        { type: "clean", text: " Even with sensitive instruments, geometry makes discovery challenging. " },
        { type: "flagged", passageId: "c3-p3" }
      ],
      passages: [
        {
          id: "c3-p1",
          sourceSentenceId: "s1",
          flagKind: "lift",
          originalDraftText: "Astronomers rarely photograph them directly and instead track subtle dips in starlight called transits.",
          overlapPercent: 91,
          diagnostic: "WORD-FOR-WORD LIFT \xB7 Copied exact main clause without quotation marks.",
          recommendedApproach: "paraphrase",
          options: [
            {
              id: "c3-p1-a",
              text: "Since intense starlight hides nearby worlds from direct imaging, researchers detect exoplanets by watching for tiny, periodic dimming events known as transits.",
              verdict: "paraphrase",
              integrityDelta: 100,
              overlapPercent: 16,
              label: "Genuine Structural Paraphrase",
              feedback: 'Crisp rewrite: keeps essential domain terms ("transits", "exoplanets") while rebuilding the sentence from scratch.'
            },
            {
              id: "c3-p1-b",
              text: "Because faraway worlds are overwhelmed by the glare of their parent stars, scientists seldom picture them directly and instead follow slight drops in starlight called transits.",
              verdict: "patchwrite",
              integrityDelta: 42,
              overlapPercent: 66,
              label: "Patchwriting (Synonym Swap)",
              feedback: 'Follows the exact template of the source ("Because... are [verb] by the glare of... instead [verb] slight drops...").'
            },
            {
              id: "c3-p1-c",
              text: "Because distant planets are dwarfed by the glare of their host stars, astronomers rarely photograph them directly.",
              verdict: "lift",
              integrityDelta: 15,
              overlapPercent: 94,
              label: "Word-for-Word Lift",
              feedback: "Direct copy of the first half of the source sentence without quotation marks."
            },
            {
              id: "c3-p1-d",
              text: "Astronomers easily snap clear photographs of exoplanets whenever host stars briefly switch off their glare.",
              verdict: "distorted",
              integrityDelta: 20,
              overlapPercent: 12,
              label: "Distorted Meaning",
              feedback: "Inaccurate: stars do not switch off; planets block a tiny fraction of light during transits."
            }
          ],
          citations: [
            { id: "c3-p1-cit1", text: "(Patel, 2023, p. 57)", isCorrect: true },
            { id: "c3-p1-cit2", text: "(Patel, 2023, p. 75)", isCorrect: false, errorReason: "Wrong page number: the source passage is on p. 57." },
            { id: "c3-p1-cit3", text: "(Patel, 2020, p. 57)", isCorrect: false, errorReason: "Wrong year: Patel published this in 2023." }
          ]
        },
        {
          id: "c3-p2",
          sourceSentenceId: "s2",
          flagKind: "patchwrite",
          originalDraftText: "A bigger decrease in light shows a wider planetary size, while the gap between recurring drops lets astronomers determine the planet\u2019s orbital length.",
          overlapPercent: 65,
          diagnostic: "PATCHWRITING \xB7 Parallel two-clause structure copied with thesaurus replacements.",
          recommendedApproach: "paraphrase",
          options: [
            {
              id: "c3-p2-a",
              text: "Scientists deduce two key traits from a light curve: how often the dimming repeats indicates the length of a planet\u2019s year, and how much light disappears reflects the planet\u2019s width.",
              verdict: "paraphrase",
              integrityDelta: 100,
              overlapPercent: 14,
              label: "Genuine Structural Paraphrase",
              feedback: "Great conceptual restructuring! You flipped the order of the two facts and explained them clearly."
            },
            {
              id: "c3-p2-b",
              text: "A deeper fall in illumination reveals a larger planetary diameter, while the spacing between repeating dips helps researchers compute the world\u2019s orbital period.",
              verdict: "patchwrite",
              integrityDelta: 40,
              overlapPercent: 70,
              label: "Patchwriting (Synonym Swap)",
              feedback: 'Same "A deeper X reveals Y, while the Z between repeating dips..." frame as the original.'
            },
            {
              id: "c3-p2-c",
              text: "A deeper drop in brightness reveals a larger planetary radius, while the interval between repeating dips allows scientists to calculate the world\u2019s orbital period.",
              verdict: "lift",
              integrityDelta: 10,
              overlapPercent: 100,
              label: "Word-for-Word Lift",
              feedback: "Copied word for word from Patel without quotation marks."
            },
            {
              id: "c3-p2-d",
              text: "A brighter star flare proves a planet is tiny, while random gaps show the planet has stopped orbiting.",
              verdict: "distorted",
              integrityDelta: 15,
              overlapPercent: 10,
              label: "Distorted Meaning",
              feedback: "Distorts both measurements: transits are regular dips in brightness, not flares or halted orbits."
            }
          ],
          citations: [
            { id: "c3-p2-cit1", text: "(Astrophysics Today, 2023)", isCorrect: false, errorReason: "Cite author Patel and page 57 rather than the magazine title." },
            { id: "c3-p2-cit2", text: "(Patel, 2023, p. 57)", isCorrect: true },
            { id: "c3-p2-cit3", text: "(Patel, p. 57)", isCorrect: false, errorReason: "Missing the publication year (2023)." }
          ]
        },
        {
          id: "c3-p3",
          sourceSentenceId: "s3",
          flagKind: "patchwrite",
          originalDraftText: "Orbital observatories must watch thousands of suns at once because a crossing is seen only when a world\u2019s path lines up edge-on with Earth\u2019s viewpoint.",
          overlapPercent: 67,
          diagnostic: 'PATCHWRITING \xB7 Exact syntax copied ("must [verb]... because... only when...").',
          recommendedApproach: "paraphrase",
          options: [
            {
              id: "c3-p3-a",
              text: "Because Earth must sit directly in the plane of a planet\u2019s orbit to witness a transit, telescopes survey vast fields of stars at once to improve the odds of catching one.",
              verdict: "paraphrase",
              integrityDelta: 100,
              overlapPercent: 17,
              label: "Genuine Structural Paraphrase",
              feedback: "Clean inversion! Starting with the geometric constraint explains *why* wide surveys are needed in fresh syntax."
            },
            {
              id: "c3-p3-b",
              text: "Space telescopes must monitor thousands of stars at the same time because a transit is detectable only when a planet\u2019s orbit aligns edge-on with Earth\u2019s line of sight.",
              verdict: "patchwrite",
              integrityDelta: 35,
              overlapPercent: 80,
              label: "Patchwriting (Synonym Swap)",
              feedback: 'Almost verbatim with only two words swapped ("stare" -> "monitor", "visible" -> "detectable").'
            },
            {
              id: "c3-p3-c",
              text: "A transit is visible only when a planet\u2019s orbit aligns edge-on with Earth\u2019s line of sight.",
              verdict: "lift",
              integrityDelta: 15,
              overlapPercent: 94,
              label: "Word-for-Word Lift",
              feedback: "Lifts the entire second clause verbatim without quotation marks."
            },
            {
              id: "c3-p3-d",
              text: "Space telescopes only examine one star per decade so that planets have time to tilt their orbits toward Earth.",
              verdict: "distorted",
              integrityDelta: 20,
              overlapPercent: 11,
              label: "Distorted Meaning",
              feedback: "Incorrect: telescopes monitor thousands of stars simultaneously because orbital alignment is fixed and rare."
            }
          ],
          citations: [
            { id: "c3-p3-cit1", text: "(Patel, 2023)", isCorrect: false, errorReason: "Include the page number (p. 57) for this specific claim." },
            { id: "c3-p3-cit2", text: "(Vance, 2023, p. 57)", isCorrect: false, errorReason: "Wrong author! This source is by Patel, not Vance." },
            { id: "c3-p3-cit3", text: "(Patel, 2023, p. 57)", isCorrect: true }
          ]
        }
      ]
    },
    {
      id: "case-4-mycelium",
      caseNumber: 4,
      discipline: "FOREST ECOLOGY",
      topic: "Underground Mycelium Networks",
      difficulty: "Level 4",
      brief: 'Unpack dense biological jargon ("mycorrhizal symbiosis", "carbon allocation") into clear, accurate student prose.',
      source: {
        author: "Lin",
        year: 2022,
        page: 113,
        title: "The Hidden Web Beneath the Canopy",
        publication: "Forestry & Ecology Quarterly"
      },
      sourceSentences: [
        {
          id: "s1",
          text: "Beneath the forest floor, threadlike fungal filaments known as mycelium fuse with tree roots in a mycorrhizal symbiosis, trading soil phosphorus and nitrogen for photosynthetic sugars.",
          keyConcept: "Fungi trade soil minerals for tree sugars via root symbiosis"
        },
        {
          id: "s2",
          text: "Isotope-tracing experiments demonstrate that shaded seedlings can receive surplus carbon allocations routed through shared fungal highways from older, sunlit canopy trees.",
          keyConcept: "Isotope tracing shows carbon moving from sunlit trees to shaded seedlings"
        },
        {
          id: "s3",
          text: 'Ecologists caution against calling this exchange pure altruism, noting that fungi act as "shrewd subterranean brokers" that direct nutrients toward whichever hosts offer the richest sugar supply.',
          keyConcept: "Fungi act strategically rather than purely altruistically"
        }
      ],
      draftTitle: "How Trees Communicate Underground",
      studentName: "Student Draft #412",
      draftSegments: [
        { type: "clean", text: "A woodland looks like a collection of separate trunks, yet soil hides a bustling biological marketplace. " },
        { type: "flagged", passageId: "c4-p1" },
        { type: "clean", text: " These fungal threads link neighboring trees of different ages together. " },
        { type: "flagged", passageId: "c4-p2" },
        { type: "clean", text: " Still, scientists warn not to romanticize the forest floor too quickly. " },
        { type: "flagged", passageId: "c4-p3" }
      ],
      passages: [
        {
          id: "c4-p1",
          sourceSentenceId: "s1",
          flagKind: "patchwrite",
          originalDraftText: "Underneath the woodland ground, hairlike fungal strands called mycelium merge with tree roots in a mycorrhizal partnership, exchanging dirt phosphorus and nitrogen for plant sugars.",
          overlapPercent: 69,
          diagnostic: "PATCHWRITING \xB7 Dense jargon kept in the exact same clause sequence with word swaps.",
          recommendedApproach: "paraphrase",
          options: [
            {
              id: "c4-p1-a",
              text: "Trees and underground fungi form a nutrient-swapping partnership: roots feed mycelium sugars made from sunlight, while the fungal threads deliver vital minerals like nitrogen and phosphorus from the soil.",
              verdict: "paraphrase",
              integrityDelta: 100,
              overlapPercent: 15,
              label: "Genuine Structural Paraphrase",
              feedback: 'Masterful unpacking of jargon! You translated "mycorrhizal symbiosis" into a clear two-way exchange in fresh structure.'
            },
            {
              id: "c4-p1-b",
              text: "Beneath the forest earth, threadlike fungal fibers known as mycelium bond with tree roots in a mycorrhizal symbiosis, swapping soil phosphorus and nitrogen for photosynthetic sugars.",
              verdict: "patchwrite",
              integrityDelta: 35,
              overlapPercent: 78,
              label: "Patchwriting (Synonym Swap)",
              feedback: 'Merely swapped "floor" -> "earth" and "trading" -> "swapping" while copying the exact grammatical frame.'
            },
            {
              id: "c4-p1-c",
              text: "Threadlike fungal filaments known as mycelium fuse with tree roots in a mycorrhizal symbiosis, trading soil phosphorus and nitrogen for photosynthetic sugars.",
              verdict: "lift",
              integrityDelta: 10,
              overlapPercent: 95,
              label: "Word-for-Word Lift",
              feedback: "Direct copy of the source sentence without quotation marks."
            },
            {
              id: "c4-p1-d",
              text: "Mycelium threads choke tree roots underground to steal soil nitrogen and block sunlight from reaching the canopy.",
              verdict: "distorted",
              integrityDelta: 15,
              overlapPercent: 12,
              label: "Distorted Meaning",
              feedback: "Misrepresents the symbiosis as harmful parasitism rather than a mutual mineral-for-sugar trade."
            }
          ],
          citations: [
            { id: "c4-p1-cit1", text: "(Lin, 2022, p. 113)", isCorrect: true },
            { id: "c4-p1-cit2", text: "(Lin, 2022, p. 131)", isCorrect: false, errorReason: "Transposed digits: the source page is p. 113, not p. 131." },
            { id: "c4-p1-cit3", text: "(Lin, 2021, p. 113)", isCorrect: false, errorReason: "Wrong publication year (source is 2022)." }
          ]
        },
        {
          id: "c4-p2",
          sourceSentenceId: "s2",
          flagKind: "lift",
          originalDraftText: "Shaded seedlings can receive surplus carbon allocations routed through shared fungal highways from older, sunlit canopy trees.",
          overlapPercent: 93,
          diagnostic: "WORD-FOR-WORD LIFT \xB7 Copied dense scientific clause verbatim without quotes.",
          recommendedApproach: "paraphrase",
          options: [
            {
              id: "c4-p2-a",
              text: "Using chemical tracers, researchers have tracked extra carbon traveling from mature, sun-drenched trees through connected fungi to younger saplings growing in the shade.",
              verdict: "paraphrase",
              integrityDelta: 100,
              overlapPercent: 14,
              label: "Genuine Structural Paraphrase",
              feedback: 'Excellent conceptual rewrite! You turned passive jargon ("surplus carbon allocations routed") into clear, active phrasing.'
            },
            {
              id: "c4-p2-b",
              text: "Isotope-tracking tests show that dim seedlings can obtain extra carbon supplies sent via shared fungal roads from taller, sunlit canopy trees.",
              verdict: "patchwrite",
              integrityDelta: 40,
              overlapPercent: 64,
              label: "Patchwriting (Synonym Swap)",
              feedback: 'Direct word-for-word slot replacement ("experiments" -> "tests", "highways" -> "roads") without restructuring.'
            },
            {
              id: "c4-p2-c",
              text: "Isotope-tracing experiments demonstrate that shaded seedlings can receive surplus carbon allocations from older canopy trees.",
              verdict: "lift",
              integrityDelta: 15,
              overlapPercent: 89,
              label: "Word-for-Word Lift",
              feedback: "Verbatim phrases lifted directly from Lin without quotation marks."
            },
            {
              id: "c4-p2-d",
              text: "Shaded seedlings pump extra sunlight upward through fungal roots so that older canopy trees do not run out of carbon.",
              verdict: "distorted",
              integrityDelta: 15,
              overlapPercent: 12,
              label: "Distorted Meaning",
              feedback: "Backwards direction: sunlit canopy trees send carbon to shaded seedlings, not the other way around."
            }
          ],
          citations: [
            { id: "c4-p2-cit1", text: "(Lin, p. 113)", isCorrect: false, errorReason: "Missing the publication year (2022)." },
            { id: "c4-p2-cit2", text: "(Lin, 2022, p. 113)", isCorrect: true },
            { id: "c4-p2-cit3", text: "(Forestry Quarterly, 2022)", isCorrect: false, errorReason: "Cite the author\u2019s last name (Lin) and page number." }
          ]
        },
        {
          id: "c4-p3",
          sourceSentenceId: "s3",
          flagKind: "lift",
          originalDraftText: "Fungi act as shrewd subterranean brokers that direct nutrients toward whichever hosts offer the richest sugar supply.",
          overlapPercent: 90,
          diagnostic: "UNQUOTED METAPHOR & LIFT \xB7 Copied vivid quoted metaphor without quotation marks.",
          recommendedApproach: "quote",
          options: [
            {
              id: "c4-p3-a",
              text: 'Rather than giving nutrients away out of generosity, fungi behave like what Lin calls "shrewd subterranean brokers," favoring trees that pay back the most sugar.',
              verdict: "quote",
              integrityDelta: 100,
              overlapPercent: 18,
              label: "Properly Integrated Direct Quote",
              feedback: "Sharp editorial instinct! You quoted the vivid metaphor accurately in quotation marks and paraphrased the explanation."
            },
            {
              id: "c4-p3-b",
              text: "Scientists warn against labeling this trade pure kindness, observing that fungi serve as clever underground dealers that send minerals to whichever trees provide the biggest sugar supply.",
              verdict: "patchwrite",
              integrityDelta: 42,
              overlapPercent: 63,
              label: "Patchwriting (Synonym Swap)",
              feedback: 'Swapping "shrewd subterranean brokers" -> "clever underground dealers" inside the identical sentence frame is classic patchwriting.'
            },
            {
              id: "c4-p3-c",
              text: "Ecologists caution against calling this exchange pure altruism, noting that fungi act as shrewd subterranean brokers.",
              verdict: "lift",
              integrityDelta: 12,
              overlapPercent: 94,
              label: "Word-for-Word Lift",
              feedback: "Copies the author\u2019s exact wording\u2014including a quoted metaphor\u2014without quotation marks."
            },
            {
              id: "c4-p3-d",
              text: "Ecologists agree that fungi are purely altruistic and ignore how much sugar a host tree can produce.",
              verdict: "distorted",
              integrityDelta: 15,
              overlapPercent: 11,
              label: "Distorted Meaning",
              feedback: "States the exact opposite of the source\u2019s caution against calling the exchange pure altruism."
            }
          ],
          citations: [
            { id: "c4-p3-cit1", text: "(Lin, 2022)", isCorrect: false, errorReason: "Direct quotes require the exact page number (p. 113)." },
            { id: "c4-p3-cit2", text: "(Patel, 2022, p. 113)", isCorrect: false, errorReason: "Wrong author! This ecology source is by Lin." },
            { id: "c4-p3-cit3", text: "(Lin, 2022, p. 113)", isCorrect: true }
          ]
        }
      ]
    },
    {
      id: "case-5-concrete",
      caseNumber: 5,
      discipline: "ANCIENT ENGINEERING",
      topic: "Self-Healing Roman Concrete",
      difficulty: "Level 5",
      brief: "Final Master Audit: tackle multi-clause materials science prose combining structural paraphrasing, precision quoting, and citation verification.",
      source: {
        author: "Moretti",
        year: 2024,
        page: 206,
        title: "Chemistry of the Ancient Harbors",
        publication: "Materials & Antiquity"
      },
      sourceSentences: [
        {
          id: "s1",
          text: "While modern Portland cement often deteriorates after decades of saltwater exposure, two-thousand-year-old Roman seawalls remain intact because builders mixed volcanic ash with quicklime at extreme temperatures.",
          keyConcept: "Hot-mixed quicklime + volcanic ash gives Roman seawalls 2,000-year durability"
        },
        {
          id: "s2",
          text: "This hot-mixing method left tiny white mineral pockets called lime clasts embedded throughout the mortar rather than dissolving them completely.",
          keyConcept: "Hot-mixing preserved solid lime clasts inside the mortar"
        },
        {
          id: "s3",
          text: 'Whenever hairline fractures let rainwater seep inside, the dormant clasts dissolve and recrystallize as calcium carbonate, sealing cracks before they spread\u2014a mechanism engineers praise as "built-in chemical armor."',
          keyConcept: 'Water triggers lime clasts to seal micro-cracks ("built-in chemical armor")'
        }
      ],
      draftTitle: "Why Roman Seawalls Outlast Modern Piers",
      studentName: "Student Draft #508",
      draftSegments: [
        { type: "clean", text: "Coastal engineers have long wondered why ancient Mediterranean piers still stand against crashing waves. " },
        { type: "flagged", passageId: "c5-p1" },
        { type: "clean", text: " For years, historians assumed small white flecks in the concrete were sloppy workmanship. " },
        { type: "flagged", passageId: "c5-p2" },
        { type: "clean", text: " In reality, those flecks were the secret to centuries of resilience. " },
        { type: "flagged", passageId: "c5-p3" }
      ],
      passages: [
        {
          id: "c5-p1",
          sourceSentenceId: "s1",
          flagKind: "patchwrite",
          originalDraftText: "Although today\u2019s Portland cement frequently breaks down after decades of ocean-water contact, two-thousand-year-old Roman breakwaters stay whole because masons blended volcanic ash with quicklime at intense heat.",
          overlapPercent: 67,
          diagnostic: 'PATCHWRITING \xB7 Exact contrast structure ("While... because...") with synonym swaps.',
          recommendedApproach: "paraphrase",
          options: [
            {
              id: "c5-p1-a",
              text: "Roman builders achieved multi-millennium seawall durability by combining quicklime and volcanic ash under high heat, creating a material far more resistant to seawater than contemporary Portland cement.",
              verdict: "paraphrase",
              integrityDelta: 100,
              overlapPercent: 16,
              label: "Genuine Structural Paraphrase",
              feedback: "Superb synthesis! You inverted the comparison, led with the Roman technique, and preserved every technical fact."
            },
            {
              id: "c5-p1-b",
              text: "While modern Portland cement often erodes after decades of saltwater exposure, two-thousand-year-old Roman seawalls stay intact because workers mixed volcanic ash with quicklime at high temperatures.",
              verdict: "patchwrite",
              integrityDelta: 34,
              overlapPercent: 82,
              label: "Patchwriting (Synonym Swap)",
              feedback: 'Only replaced three words ("deteriorates" -> "erodes", "remain" -> "stay", "builders" -> "workers").'
            },
            {
              id: "c5-p1-c",
              text: "Two-thousand-year-old Roman seawalls remain intact because builders mixed volcanic ash with quicklime at extreme temperatures.",
              verdict: "lift",
              integrityDelta: 12,
              overlapPercent: 96,
              label: "Word-for-Word Lift",
              feedback: "Exact clause copied directly from Moretti without quotation marks."
            },
            {
              id: "c5-p1-d",
              text: "Modern Portland cement lasts two thousand years in seawater because engineers freeze quicklime with volcanic ash.",
              verdict: "distorted",
              integrityDelta: 15,
              overlapPercent: 14,
              label: "Distorted Meaning",
              feedback: "Confuses modern cement with Roman concrete and replaces extreme heat with freezing."
            }
          ],
          citations: [
            { id: "c5-p1-cit1", text: "(Moretti, 2024, p. 206)", isCorrect: true },
            { id: "c5-p1-cit2", text: "(Moretti, 2024, p. 260)", isCorrect: false, errorReason: "Wrong page number: source is p. 206, not p. 260." },
            { id: "c5-p1-cit3", text: "(Moretti, 2023, p. 206)", isCorrect: false, errorReason: "Wrong publication year: Moretti published this in 2024." }
          ]
        },
        {
          id: "c5-p2",
          sourceSentenceId: "s2",
          flagKind: "lift",
          originalDraftText: "This hot-mixing method left tiny white mineral pockets called lime clasts embedded throughout the mortar rather than dissolving them completely.",
          overlapPercent: 100,
          diagnostic: "WORD-FOR-WORD LIFT \xB7 100% verbatim sentence copied without quotes or attribution.",
          recommendedApproach: "paraphrase",
          options: [
            {
              id: "c5-p2-a",
              text: "Instead of blending all ingredients into a uniform paste, high-temperature mixing intentionally trapped small, undissolved nodules of lime clasts inside the concrete.",
              verdict: "paraphrase",
              integrityDelta: 100,
              overlapPercent: 15,
              label: "Genuine Structural Paraphrase",
              feedback: 'Clean structural flip! Opens with the contrast ("Instead of...") and retains the essential technical term "lime clasts".'
            },
            {
              id: "c5-p2-b",
              text: "This hot-mixing technique left small white mineral dots named lime clasts lodged across the mortar instead of melting them completely.",
              verdict: "patchwrite",
              integrityDelta: 38,
              overlapPercent: 68,
              label: "Patchwriting (Synonym Swap)",
              feedback: "Preserves the exact word-by-word sequence of the source with shallow substitutions."
            },
            {
              id: "c5-p2-c",
              text: "Left tiny white mineral pockets called lime clasts embedded throughout the mortar rather than dissolving them completely.",
              verdict: "lift",
              integrityDelta: 10,
              overlapPercent: 95,
              label: "Word-for-Word Lift",
              feedback: "Lifts the entire predicate verbatim without quotation marks."
            },
            {
              id: "c5-p2-d",
              text: "Hot-mixing dissolved every lime clast completely so that no white mineral pockets remained in Roman mortar.",
              verdict: "distorted",
              integrityDelta: 15,
              overlapPercent: 16,
              label: "Distorted Meaning",
              feedback: "Opposite of the source: hot-mixing preserved lime clasts rather than dissolving them."
            }
          ],
          citations: [
            { id: "c5-p2-cit1", text: "(Moretti, p. 206)", isCorrect: false, errorReason: "Missing publication year (2024)." },
            { id: "c5-p2-cit2", text: "(Moretti, 2024, p. 206)", isCorrect: true },
            { id: "c5-p2-cit3", text: "(Materials & Antiquity, 2024)", isCorrect: false, errorReason: "Use the author\u2019s surname (Moretti) and page 206." }
          ]
        },
        {
          id: "c5-p3",
          sourceSentenceId: "s3",
          flagKind: "lift",
          originalDraftText: "The dormant clasts dissolve and recrystallize as calcium carbonate, sealing cracks before they spread\u2014a mechanism engineers praise as built-in chemical armor.",
          overlapPercent: 92,
          diagnostic: "WORD-FOR-WORD LIFT & UNQUOTED QUOTE \xB7 Exact explanation and metaphor lifted without quotes.",
          recommendedApproach: "quote",
          options: [
            {
              id: "c5-p3-a",
              text: 'Moisture entering microscopic fractures activates those lime pockets to form fresh calcium carbonate plugs, giving the concrete what Moretti notes engineers call "built-in chemical armor."',
              verdict: "quote",
              integrityDelta: 100,
              overlapPercent: 18,
              label: "Properly Integrated Direct Quote",
              feedback: "Editorial perfection! Paraphrases the chemical self-healing process cleanly and quotes the punchy metaphor with quotation marks."
            },
            {
              id: "c5-p3-b",
              text: "Whenever thin cracks let rain trickle inside, the sleeping clasts melt and harden as calcium carbonate, closing gaps before they widen\u2014a system experts call built-in chemical shields.",
              verdict: "patchwrite",
              integrityDelta: 40,
              overlapPercent: 64,
              label: "Patchwriting (Synonym Swap)",
              feedback: 'Mirrors every clause and even synonym-swaps the quoted metaphor ("armor" -> "shields") without quoting.'
            },
            {
              id: "c5-p3-c",
              text: "Whenever hairline fractures let rainwater seep inside, the dormant clasts dissolve and recrystallize as calcium carbonate, sealing cracks before they spread.",
              verdict: "lift",
              integrityDelta: 10,
              overlapPercent: 96,
              label: "Word-for-Word Lift",
              feedback: "Direct verbatim copy without quotation marks."
            },
            {
              id: "c5-p3-d",
              text: "Rainwater washes calcium carbonate out of the seawalls, causing dormant clasts to widen hairline cracks into large gaps.",
              verdict: "distorted",
              integrityDelta: 15,
              overlapPercent: 14,
              label: "Distorted Meaning",
              feedback: "Reverses the self-healing mechanism: recrystallized calcium carbonate seals cracks rather than widening them."
            }
          ],
          citations: [
            { id: "c5-p3-cit1", text: "(Moretti, 2024)", isCorrect: false, errorReason: "Include the page number (p. 206), especially with a direct quote." },
            { id: "c5-p3-cit2", text: "(Lin, 2024, p. 206)", isCorrect: false, errorReason: "Wrong author: this source is by Moretti, not Lin." },
            { id: "c5-p3-cit3", text: "(Moretti, 2024, p. 206)", isCorrect: true }
          ]
        }
      ]
    }
  ];

  // src/scaleCanvas.ts
  var BalanceScaleRenderer = class {
    canvas;
    ctx;
    mode;
    width = 320;
    height = 92;
    dpr = 1;
    // Physics state: integrity in [0, 100], 0 = full left (plagiarized), 100 = full right (pass)
    targetIntegrity = 35;
    displayIntegrity = 35;
    angle = -0.18;
    // radians, negative = tipped left (risk), positive = tipped right (original)
    angularVelocity = 0;
    riskWeights = 2;
    verifiedWeights = 0;
    time = 0;
    scanProgress = -1;
    scanColor = "#0D8566";
    particles = [];
    constructor(canvas, mode) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("2D canvas context unavailable");
      }
      this.ctx = context;
      this.mode = mode;
      this.resize();
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(160, Math.round(rect.width || (this.mode === "hero" ? 960 : 320)));
      const h = Math.max(72, Math.round(rect.height || (this.mode === "hero" ? 540 : 92)));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (this.width !== w || this.height !== h || this.canvas.width !== Math.round(w * this.dpr)) {
        this.width = w;
        this.height = h;
        this.canvas.width = Math.round(w * this.dpr);
        this.canvas.height = Math.round(h * this.dpr);
      }
    }
    setMetrics(integrityPercent, riskCount, verifiedCount, immediate = false) {
      const clamped = Math.max(0, Math.min(100, integrityPercent));
      this.targetIntegrity = clamped;
      this.riskWeights = Math.max(0, riskCount);
      this.verifiedWeights = Math.max(0, verifiedCount);
      if (immediate) {
        this.displayIntegrity = clamped;
        this.angle = this.integrityToAngle(clamped);
        this.angularVelocity = 0;
      } else {
        const targetAngle = this.integrityToAngle(clamped);
        this.angularVelocity += (targetAngle - this.angle) * 2.4;
      }
    }
    triggerScan(color = "#0D8566") {
      this.scanProgress = 0;
      this.scanColor = color;
    }
    triggerBurst(color, count = 16) {
      const cx = this.width * 0.5;
      const cy = this.mode === "hero" ? this.height * 0.44 : this.height * 0.48;
      for (let i = 0; i < count; i++) {
        const a = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.35;
        const spd = 45 + Math.random() * 95;
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 30,
          y: cy + (Math.random() - 0.5) * 14,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 24,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
          size: 2.2 + Math.random() * 2.6,
          color
        });
      }
    }
    integrityToAngle(integrity) {
      return (integrity - 50) / 50 * 0.25;
    }
    update(dt) {
      const clampedDt = Math.min(dt, 0.05);
      this.time += clampedDt;
      if (this.mode === "hero") {
        this.targetIntegrity = 52 + Math.sin(this.time * 0.85) * 28;
        this.riskWeights = this.targetIntegrity < 50 ? 2 : 1;
        this.verifiedWeights = this.targetIntegrity > 50 ? 2 : 1;
      }
      this.displayIntegrity += (this.targetIntegrity - this.displayIntegrity) * Math.min(1, clampedDt * 6);
      const targetAngle = this.integrityToAngle(this.targetIntegrity);
      const stiffness = 34;
      const damping = 6.2;
      const accel = (targetAngle - this.angle) * stiffness - this.angularVelocity * damping;
      this.angularVelocity += accel * clampedDt;
      this.angle += this.angularVelocity * clampedDt;
      if (this.scanProgress >= 0) {
        this.scanProgress += clampedDt * 1.9;
        if (this.scanProgress > 1.2) {
          this.scanProgress = -1;
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += clampedDt;
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.vy += 180 * clampedDt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
        }
      }
    }
    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, this.width, this.height);
      if (this.mode === "hero") {
        this.renderHeroBackdrop(ctx);
      } else {
        this.renderCompactScale(ctx);
      }
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }
    renderHeroBackdrop(ctx) {
      const w = this.width;
      const h = this.height;
      ctx.strokeStyle = "rgba(27, 35, 44, 0.055)";
      ctx.lineWidth = 1;
      const step = 36;
      for (let x = 0; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      const sweepX = this.time * 48 % (w + 180) - 90;
      const grad = ctx.createLinearGradient(sweepX - 70, 0, sweepX + 18, 0);
      grad.addColorStop(0, "rgba(13, 133, 102, 0)");
      grad.addColorStop(0.85, "rgba(13, 133, 102, 0.09)");
      grad.addColorStop(1, "rgba(13, 133, 102, 0.22)");
      ctx.fillStyle = grad;
      ctx.fillRect(sweepX - 70, 0, 88, h);
      const cx = w * 0.5;
      const baseY = h * 0.78;
      const pivotY = h * 0.34;
      const beamHalf = Math.min(w * 0.28, 220);
      ctx.save();
      ctx.globalAlpha = 0.24;
      this.drawBalanceMechanism(ctx, cx, pivotY, baseY, beamHalf, 1.35, false);
      ctx.restore();
    }
    renderCompactScale(ctx) {
      const w = this.width;
      const h = this.height;
      ctx.fillStyle = "#F3ECE0";
      ctx.strokeStyle = "#C9BDA8";
      ctx.lineWidth = 1.25;
      this.roundRect(ctx, 1, 1, w - 2, h - 2, 8);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(27, 35, 44, 0.06)";
      ctx.lineWidth = 1;
      for (let x = 16; x < w - 16; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, 6);
        ctx.lineTo(x, h - 6);
        ctx.stroke();
      }
      const cx = w * 0.5;
      const pivotY = h * 0.35;
      const baseY = h * 0.77;
      const beamHalf = Math.min(w * 0.31, 94);
      this.drawBalanceMechanism(ctx, cx, pivotY, baseY, beamHalf, 0.78, true);
      ctx.font = '700 9px "SpaceMono", monospace';
      ctx.textBaseline = "top";
      ctx.textAlign = "left";
      ctx.fillStyle = "#B82130";
      ctx.fillText("RISK", 10, 7);
      ctx.textAlign = "right";
      ctx.fillStyle = "#0D8566";
      ctx.fillText("ORIGINAL", w - 10, 7);
      const pct = Math.round(this.displayIntegrity);
      const badgeColor = pct >= 80 ? "#0D8566" : pct >= 50 ? "#C96A09" : "#B82130";
      ctx.font = '700 11px "SpaceMono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillStyle = badgeColor;
      ctx.fillText(`${pct}% INTEGRITY`, cx, h - 4);
      if (this.scanProgress >= 0 && this.scanProgress <= 1.1) {
        const sx = this.scanProgress * w;
        const g = ctx.createLinearGradient(sx - 34, 0, sx + 4, 0);
        g.addColorStop(0, "rgba(13, 133, 102, 0)");
        g.addColorStop(0.85, this.hexWithAlpha(this.scanColor, 0.22));
        g.addColorStop(1, this.hexWithAlpha(this.scanColor, 0.72));
        ctx.fillStyle = g;
        ctx.fillRect(Math.max(2, sx - 34), 2, Math.min(38, w - 4), h - 4);
      }
    }
    drawBalanceMechanism(ctx, cx, pivotY, baseY, beamHalf, scale, showArc) {
      if (showArc) {
        const r = 24 * scale;
        const startA = Math.PI + 0.35;
        const endA = Math.PI * 2 - 0.35;
        const mid1 = startA + (endA - startA) * 0.42;
        const mid2 = startA + (endA - startA) * 0.74;
        ctx.lineWidth = 3.5;
        ctx.lineCap = "round";
        ctx.strokeStyle = "#D94B56";
        ctx.beginPath();
        ctx.arc(cx, pivotY + 2, r, startA, mid1);
        ctx.stroke();
        ctx.strokeStyle = "#E08A1E";
        ctx.beginPath();
        ctx.arc(cx, pivotY + 2, r, mid1, mid2);
        ctx.stroke();
        ctx.strokeStyle = "#0D8566";
        ctx.beginPath();
        ctx.arc(cx, pivotY + 2, r, mid2, endA);
        ctx.stroke();
      }
      ctx.strokeStyle = "#3B424D";
      ctx.fillStyle = "#3B424D";
      ctx.lineWidth = 2.6 * scale;
      ctx.beginPath();
      ctx.moveTo(cx, pivotY);
      ctx.lineTo(cx, baseY - 8 * scale);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 18 * scale, baseY - 6 * scale);
      ctx.lineTo(cx + 18 * scale, baseY - 6 * scale);
      ctx.lineTo(cx + 12 * scale, baseY - 12 * scale);
      ctx.lineTo(cx - 12 * scale, baseY - 12 * scale);
      ctx.closePath();
      ctx.fill();
      const cos = Math.cos(this.angle);
      const sin = Math.sin(this.angle);
      const lx = cx - cos * beamHalf;
      const ly = pivotY - sin * beamHalf;
      const rx = cx + cos * beamHalf;
      const ry = pivotY + sin * beamHalf;
      const needleLen = 22 * scale;
      const nx = cx + Math.sin(this.angle * 2.6) * needleLen;
      const ny = pivotY - Math.cos(this.angle * 2.6) * needleLen;
      ctx.strokeStyle = "#1B232C";
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(cx, pivotY);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      ctx.strokeStyle = "#2B333E";
      ctx.lineWidth = 3.2 * scale;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(rx, ry);
      ctx.stroke();
      this.drawPan(ctx, lx, ly, scale, "#C42432", this.riskWeights);
      this.drawPan(ctx, rx, ry, scale, "#0D8566", this.verifiedWeights);
      ctx.fillStyle = "#B8893A";
      ctx.strokeStyle = "#1B232C";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, pivotY, 4.5 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    drawPan(ctx, x, y, scale, weightColor, weightCount) {
      const drop = 20 * scale;
      const panW = 24 * scale;
      ctx.strokeStyle = "rgba(43, 51, 62, 0.55)";
      ctx.lineWidth = 1.2 * scale;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - panW * 0.45, y + drop);
      ctx.moveTo(x, y);
      ctx.lineTo(x + panW * 0.45, y + drop);
      ctx.stroke();
      ctx.fillStyle = "#D2C4AC";
      ctx.strokeStyle = "#2B333E";
      ctx.lineWidth = 1.5 * scale;
      ctx.beginPath();
      ctx.moveTo(x - panW * 0.55, y + drop);
      ctx.lineTo(x + panW * 0.55, y + drop);
      ctx.quadraticCurveTo(x, y + drop + 7 * scale, x - panW * 0.55, y + drop);
      ctx.fill();
      ctx.stroke();
      const capped = Math.min(3, weightCount);
      for (let i = 0; i < capped; i++) {
        const bw = (11 - i * 1.4) * scale;
        const bh = 4.6 * scale;
        const bx = x - bw * 0.5;
        const by = y + drop - (i + 1) * (bh + 1.2 * scale);
        ctx.fillStyle = weightColor;
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = "rgba(27, 35, 44, 0.45)";
        ctx.lineWidth = 0.8;
        ctx.strokeRect(bx, by, bw, bh);
      }
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
    hexWithAlpha(hex, alpha) {
      const clean = hex.replace("#", "");
      if (clean.length !== 6) return `rgba(13, 133, 102, ${alpha})`;
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestScore: 0,
    casesPassed: 0,
    completedCases: {}
  };
  var OPTION_KEYS = ["A", "B", "C", "D"];
  var OriginalityAuditGame = class {
    audio = new EditorialAudio();
    titleScale;
    hudScale;
    // DOM references
    titleScreen = document.getElementById("title-screen");
    gameScreen = document.getElementById("game-screen");
    startAuditBtn = document.getElementById("start-audit-btn");
    titleMuteBtn = document.getElementById("title-mute-btn");
    titleRecord = document.getElementById("title-record");
    caseKicker = document.getElementById("case-kicker");
    caseTitle = document.getElementById("case-title");
    hudScore = document.getElementById("hud-score");
    hudStreak = document.getElementById("hud-streak");
    legendBtn = document.getElementById("legend-btn");
    muteBtn = document.getElementById("mute-btn");
    sourcePub = document.getElementById("source-pub");
    sourceMetaBar = document.getElementById("source-meta-bar");
    sourceBody = document.getElementById("source-body");
    conceptBar = document.getElementById("concept-bar");
    draftStudent = document.getElementById("draft-student");
    draftBody = document.getElementById("draft-body");
    flagProgress = document.getElementById("flag-progress");
    finalAuditBtn = document.getElementById("final-audit-btn");
    wbDiagnostic = document.getElementById("wb-diagnostic");
    wbStepHint = document.getElementById("wb-step-hint");
    optionsGrid = document.getElementById("options-grid");
    citationGroup = document.getElementById("citation-group");
    stampBtn = document.getElementById("stamp-btn");
    wbFeedback = document.getElementById("wb-feedback");
    caseReportModal = document.getElementById("case-report-modal");
    reportKicker = document.getElementById("report-kicker");
    reportTitle = document.getElementById("report-title");
    reportStamp = document.getElementById("report-stamp");
    reportIntegrity = document.getElementById("report-integrity");
    reportCitations = document.getElementById("report-citations");
    reportPoints = document.getElementById("report-points");
    reportFeedbackList = document.getElementById("report-feedback-list");
    reauditCaseBtn = document.getElementById("reaudit-case-btn");
    nextCaseBtn = document.getElementById("next-case-btn");
    finalReportModal = document.getElementById("final-report-modal");
    finalRankTitle = document.getElementById("final-rank-title");
    finalStamp = document.getElementById("final-stamp");
    finalScore = document.getElementById("final-score");
    finalPassed = document.getElementById("final-passed");
    finalBest = document.getElementById("final-best");
    finalLedger = document.getElementById("final-ledger");
    playAgainBtn = document.getElementById("play-again-btn");
    legendModal = document.getElementById("legend-modal");
    closeLegendBtn = document.getElementById("close-legend-btn");
    legendOkBtn = document.getElementById("legend-ok-btn");
    // Game state
    phase = "title";
    paused = false;
    caseIndex = 0;
    score = 0;
    streak = 0;
    lives = 3;
    selectedPassageId = null;
    draftOptionId = null;
    draftCitationId = null;
    resolutions = /* @__PURE__ */ new Map();
    caseResults = /* @__PURE__ */ new Map();
    lastStamp = null;
    saved = structuredClone(DEFAULT_SAVE);
    rafId = null;
    lastFrameTs = 0;
    lastGamepadPress = 0;
    constructor() {
      const titleCanvas = document.getElementById("title-canvas");
      const scaleCanvas = document.getElementById("scale-canvas");
      this.titleScale = new BalanceScaleRenderer(titleCanvas, "hero");
      this.hudScale = new BalanceScaleRenderer(scaleCanvas, "compact");
      this.bindEvents();
      this.registerWindowHandle();
      this.updateMuteButtons();
      void this.hydrateSave();
      document.fonts?.ready.then(() => {
        this.titleScale.resize();
        this.hudScale.resize();
      });
      this.startLoop();
    }
    async hydrateSave() {
      try {
        const loaded = await loadState("originality_audit_save", DEFAULT_SAVE);
        if (loaded && typeof loaded === "object") {
          this.saved = {
            ...structuredClone(DEFAULT_SAVE),
            ...loaded,
            bestScore: Number.isFinite(loaded.bestScore) ? loaded.bestScore : 0,
            casesPassed: Number.isFinite(loaded.casesPassed) ? loaded.casesPassed : 0,
            completedCases: loaded.completedCases && typeof loaded.completedCases === "object" ? { ...loaded.completedCases } : {}
          };
        }
      } catch {
        this.saved = structuredClone(DEFAULT_SAVE);
      }
      this.updateTitleRecord();
      registerAutoSave(
        () => ({
          originality_audit_save: {
            ...this.saved,
            bestScore: Math.max(this.saved.bestScore, this.score)
          }
        }),
        { intervalMs: 12e3 }
      );
    }
    updateTitleRecord() {
      const passedCount = Object.values(this.saved.completedCases).filter((s) => s === "PASS").length;
      if (this.saved.bestScore > 0) {
        this.titleRecord.textContent = `Best Score: ${this.saved.bestScore} \xB7 Cases Passed: ${passedCount} / ${AUDIT_CASES.length}`;
      } else {
        this.titleRecord.textContent = `${AUDIT_CASES.length} Progressive Cases \xB7 Grades 6\u20138 Academic Integrity`;
      }
    }
    bindEvents() {
      const unlockAudioOnce = () => {
        this.audio.unlockAndStartBgm();
        this.updateMuteButtons();
      };
      window.addEventListener("pointerdown", unlockAudioOnce, { once: true });
      window.addEventListener("keydown", unlockAudioOnce, { once: true });
      window.addEventListener("resize", () => {
        this.titleScale.resize();
        this.hudScale.resize();
      });
      this.startAuditBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.startNewRun();
      });
      this.titleMuteBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.toggleMute();
        this.updateMuteButtons();
      });
      this.muteBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.toggleMute();
        this.updateMuteButtons();
      });
      this.legendBtn.addEventListener("click", () => {
        this.audio.playHighlightClick();
        this.legendModal.classList.remove("hidden");
      });
      const closeLegend = () => {
        this.audio.playHighlightClick();
        this.legendModal.classList.add("hidden");
      };
      this.closeLegendBtn.addEventListener("click", closeLegend);
      this.legendOkBtn.addEventListener("click", closeLegend);
      this.stampBtn.addEventListener("click", () => this.stampSelectedPassage());
      this.finalAuditBtn.addEventListener("click", () => this.runFinalCaseAudit());
      this.reauditCaseBtn.addEventListener("click", () => {
        this.audio.playPaperRustle();
        this.caseReportModal.classList.add("hidden");
        this.loadCase(this.caseIndex);
      });
      this.nextCaseBtn.addEventListener("click", () => {
        this.audio.playPaperRustle();
        this.caseReportModal.classList.add("hidden");
        if (this.caseIndex + 1 < AUDIT_CASES.length) {
          this.loadCase(this.caseIndex + 1);
        } else {
          this.showFinalReport();
        }
      });
      this.playAgainBtn.addEventListener("click", () => {
        this.audio.playPaperRustle();
        this.finalReportModal.classList.add("hidden");
        this.startNewRun();
      });
      window.addEventListener("keydown", (e) => this.handleKeyDown(e));
    }
    handleKeyDown(e) {
      if (e.key === "Escape" && !this.legendModal.classList.contains("hidden")) {
        this.legendModal.classList.add("hidden");
        return;
      }
      if (e.key === "m" || e.key === "M") {
        this.audio.toggleMute();
        this.updateMuteButtons();
        return;
      }
      if (this.phase === "title") {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.startNewRun();
        }
        return;
      }
      if (this.phase === "case_report") {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.nextCaseBtn.click();
        }
        return;
      }
      if (this.phase === "final_report") {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.playAgainBtn.click();
        }
        return;
      }
      if (this.phase !== "playing" || !this.legendModal.classList.contains("hidden")) return;
      const passage = this.getSelectedPassage();
      if (passage && !this.resolutions.has(passage.id)) {
        if (["1", "2", "3", "4"].includes(e.key)) {
          const idx = Number(e.key) - 1;
          if (passage.options[idx]) {
            this.selectOption(passage.options[idx].id);
          }
        } else if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "d" || e.key === "D") {
          e.preventDefault();
          const curIdx = passage.options.findIndex((o) => o.id === this.draftOptionId);
          const nextIdx = (curIdx + 1) % passage.options.length;
          this.selectOption(passage.options[nextIdx].id);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "a" || e.key === "A") {
          e.preventDefault();
          const curIdx = passage.options.findIndex((o) => o.id === this.draftOptionId);
          const nextIdx = curIdx <= 0 ? passage.options.length - 1 : curIdx - 1;
          this.selectOption(passage.options[nextIdx].id);
        } else if (["q", "Q", "w", "W", "e", "E"].includes(e.key)) {
          const idx = e.key.toLowerCase() === "q" ? 0 : e.key.toLowerCase() === "w" ? 1 : 2;
          if (passage.citations[idx]) {
            this.selectCitation(passage.citations[idx].id);
          }
        } else if (e.key === " ") {
          e.preventDefault();
          if (!this.draftOptionId && passage.options[0]) {
            this.selectOption(passage.options[0].id);
          } else {
            const curCit = passage.citations.findIndex((c) => c.id === this.draftCitationId);
            const nextCit = (curCit + 1) % passage.citations.length;
            this.selectCitation(passage.citations[nextCit].id);
          }
        } else if (e.key === "Enter") {
          if (!this.stampBtn.disabled) {
            this.stampSelectedPassage();
          }
        }
      } else if ((e.key === "Enter" || e.key === " ") && !this.finalAuditBtn.disabled) {
        e.preventDefault();
        this.runFinalCaseAudit();
      }
    }
    pollGamepad(now) {
      if (!navigator.getGamepads || now - this.lastGamepadPress < 220) return;
      const pads = navigator.getGamepads();
      const pad = pads[0];
      if (!pad) return;
      const aPressed = pad.buttons[0]?.pressed;
      const leftPressed = pad.buttons[14]?.pressed || (pad.axes[0] ?? 0) < -0.5;
      const rightPressed = pad.buttons[15]?.pressed || (pad.axes[0] ?? 0) > 0.5;
      if (!aPressed && !leftPressed && !rightPressed) return;
      this.lastGamepadPress = now;
      if (this.phase === "title" && aPressed) {
        this.audio.unlockAndStartBgm();
        this.startNewRun();
        return;
      }
      if (this.phase === "playing") {
        const passage = this.getSelectedPassage();
        if (passage && !this.resolutions.has(passage.id)) {
          if (leftPressed || rightPressed) {
            const curIdx = passage.options.findIndex((o) => o.id === this.draftOptionId);
            const dir = rightPressed ? 1 : -1;
            const nextIdx = (curIdx + dir + passage.options.length) % passage.options.length;
            this.selectOption(passage.options[nextIdx].id);
          } else if (aPressed && !this.stampBtn.disabled) {
            this.stampSelectedPassage();
          }
        } else if (aPressed && !this.finalAuditBtn.disabled) {
          this.runFinalCaseAudit();
        }
      } else if (this.phase === "case_report" && aPressed) {
        this.nextCaseBtn.click();
      } else if (this.phase === "final_report" && aPressed) {
        this.playAgainBtn.click();
      }
    }
    updateMuteButtons() {
      const muted = this.audio.isMuted();
      this.titleMuteBtn.textContent = muted ? "Audio: OFF" : "Audio: ON";
      this.muteBtn.textContent = muted ? "OFF" : "SFX";
    }
    startNewRun() {
      this.score = 0;
      this.streak = 0;
      this.lives = 3;
      this.caseResults.clear();
      this.lastStamp = null;
      this.titleScreen.classList.add("hidden");
      this.caseReportModal.classList.add("hidden");
      this.finalReportModal.classList.add("hidden");
      this.gameScreen.classList.remove("hidden");
      this.audio.playPaperRustle();
      this.loadCase(0);
    }
    loadCase(index) {
      this.caseIndex = Math.max(0, Math.min(AUDIT_CASES.length - 1, index));
      this.phase = "playing";
      this.resolutions.clear();
      this.draftOptionId = null;
      this.draftCitationId = null;
      const current = this.getCurrentCase();
      this.selectedPassageId = current.passages[0]?.id ?? null;
      this.hudScale.resize();
      this.updateScaleFromCaseState(true);
      this.hudScale.triggerScan("#C42432");
      this.audio.playScannerSweep();
      this.renderCaseHeader();
      this.renderSourcePanel();
      this.renderDraftPanel();
      this.renderWorkbench();
      this.updateHudStats();
    }
    getCurrentCase() {
      return AUDIT_CASES[this.caseIndex];
    }
    getSelectedPassage() {
      if (!this.selectedPassageId) return null;
      return this.getCurrentCase().passages.find((p) => p.id === this.selectedPassageId) ?? null;
    }
    computeCaseIntegrity() {
      const current = this.getCurrentCase();
      if (!current.passages.length) return 100;
      let total = 0;
      for (const p of current.passages) {
        const res = this.resolutions.get(p.id);
        if (res) {
          total += res.passageScore;
        } else {
          total += p.flagKind === "lift" ? 12 : 36;
        }
      }
      return Math.round(total / current.passages.length);
    }
    updateScaleFromCaseState(immediate = false) {
      const current = this.getCurrentCase();
      const integrity = this.computeCaseIntegrity();
      let riskCount = 0;
      let verifiedCount = 0;
      for (const p of current.passages) {
        const res = this.resolutions.get(p.id);
        if (!res) {
          riskCount++;
        } else if (res.status === "verified" || res.status === "quoted") {
          verifiedCount++;
        } else {
          riskCount++;
        }
      }
      this.hudScale.setMetrics(integrity, riskCount, verifiedCount, immediate);
    }
    renderCaseHeader() {
      const c = this.getCurrentCase();
      this.caseKicker.textContent = `CASE ${c.caseNumber} / ${AUDIT_CASES.length} \xB7 ${c.discipline} \xB7 ${c.difficulty}`;
      this.caseTitle.textContent = c.topic;
    }
    updateHudStats() {
      this.hudScore.textContent = String(this.score);
      this.hudStreak.textContent = String(this.streak);
    }
    renderSourcePanel() {
      const c = this.getCurrentCase();
      const activePassage = this.getSelectedPassage();
      const activeRes = activePassage ? this.resolutions.get(activePassage.id) : void 0;
      this.sourcePub.textContent = c.source.publication;
      this.sourceMetaBar.innerHTML = `
      <span class="meta-item"><strong>AUTHOR</strong>${c.source.author}</span>
      <span class="meta-item"><strong>YEAR</strong>${c.source.year}</span>
      <span class="meta-item"><strong>PAGE</strong>p. ${c.source.page}</span>
      <span class="meta-item"><strong>TITLE</strong>\u201C${c.source.title}\u201D</span>
    `;
      this.sourceBody.innerHTML = "";
      let activeConcept = "Select a highlighted passage in the Student Draft to inspect its source match.";
      for (const s of c.sourceSentences) {
        const span = document.createElement("span");
        span.className = "source-sentence";
        span.textContent = `${s.text} `;
        if (activePassage && activePassage.sourceSentenceId === s.id) {
          if (activeRes) {
            span.classList.add(
              activeRes.status === "verified" || activeRes.status === "quoted" ? "synced-pass" : activeRes.status === "warning" ? "synced-patch" : "synced-lift"
            );
          } else {
            span.classList.add(activePassage.flagKind === "lift" ? "synced-lift" : "synced-patch");
          }
          if (s.keyConcept) {
            activeConcept = `KEY CONCEPT: ${s.keyConcept}`;
          }
        }
        this.sourceBody.appendChild(span);
      }
      this.conceptBar.textContent = activeConcept;
    }
    renderDraftPanel() {
      const c = this.getCurrentCase();
      this.draftStudent.textContent = `${c.studentName}`;
      this.draftBody.innerHTML = "";
      for (const seg of c.draftSegments) {
        if (seg.type === "clean") {
          const textNode = document.createTextNode(seg.text ?? "");
          this.draftBody.appendChild(textNode);
          continue;
        }
        const passage = c.passages.find((p) => p.id === seg.passageId);
        if (!passage) continue;
        const res = this.resolutions.get(passage.id);
        const span = document.createElement("span");
        span.className = "flag-span";
        span.setAttribute("role", "button");
        span.setAttribute("tabindex", "0");
        const tag = document.createElement("span");
        tag.className = "inline-tag";
        let bodyText = passage.originalDraftText;
        let citeText = "";
        let citeBad = false;
        if (!res) {
          span.classList.add(passage.flagKind === "lift" ? "flag-lift" : "flag-patch");
          tag.classList.add(passage.flagKind === "lift" ? "lift" : "patch");
          tag.textContent = passage.flagKind === "lift" ? "LIFT" : "PATCHWRITE";
        } else {
          const chosenOpt = passage.options.find((o) => o.id === res.optionId);
          const chosenCit = passage.citations.find((cit) => cit.id === res.citationId);
          bodyText = chosenOpt?.text ?? passage.originalDraftText;
          citeText = chosenCit?.text ?? "";
          citeBad = !res.citationCorrect;
          if (res.status === "verified") {
            span.classList.add("flag-verified");
            tag.classList.add("pass");
            tag.textContent = "VERIFIED";
          } else if (res.status === "quoted") {
            span.classList.add("flag-quoted");
            tag.classList.add("pass");
            tag.textContent = "CITED QUOTE";
          } else if (res.status === "warning") {
            span.classList.add("flag-warning");
            tag.classList.add("patch");
            tag.textContent = res.citationCorrect ? "PATCHWRITE" : "CITE ERR";
          } else {
            span.classList.add("flag-plagiarized");
            tag.classList.add("lift");
            tag.textContent = "FLAGGED";
          }
        }
        if (this.selectedPassageId === passage.id) {
          span.classList.add("active");
        }
        span.appendChild(tag);
        span.appendChild(document.createTextNode(bodyText));
        if (citeText) {
          const citeEl = document.createElement("span");
          citeEl.className = `inline-cite${citeBad ? " bad" : ""}`;
          citeEl.textContent = citeText;
          span.appendChild(citeEl);
        }
        span.addEventListener("click", () => this.selectPassage(passage.id));
        span.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.selectPassage(passage.id);
          }
        });
        this.draftBody.appendChild(span);
      }
      const resolvedCount = this.resolutions.size;
      const totalCount = c.passages.length;
      this.flagProgress.textContent = `${resolvedCount} / ${totalCount} Flagged Passages Stamped`;
      this.finalAuditBtn.disabled = resolvedCount < totalCount;
    }
    selectPassage(passageId) {
      this.selectedPassageId = passageId;
      const existing = this.resolutions.get(passageId);
      this.draftOptionId = existing?.optionId ?? null;
      this.draftCitationId = existing?.citationId ?? null;
      this.audio.playHighlightClick();
      this.renderSourcePanel();
      this.renderDraftPanel();
      this.renderWorkbench();
    }
    renderWorkbench() {
      const passage = this.getSelectedPassage();
      if (!passage) return;
      const res = this.resolutions.get(passage.id);
      const isLocked = Boolean(res);
      this.wbDiagnostic.className = "diagnostic-pill";
      if (!res) {
        this.wbDiagnostic.classList.add(passage.flagKind === "lift" ? "lift" : "patch");
        this.wbDiagnostic.textContent = passage.diagnostic;
      } else if (res.status === "verified" || res.status === "quoted") {
        this.wbDiagnostic.classList.add("pass");
        this.wbDiagnostic.textContent = `STAMPED \xB7 ${res.status === "quoted" ? "Valid Direct Quote" : "Genuine Structural Paraphrase"} (${res.passageScore}% Integrity)`;
      } else if (res.status === "warning") {
        this.wbDiagnostic.classList.add("patch");
        this.wbDiagnostic.textContent = `STAMPED \xB7 Needs Revision (${res.passageScore}% Integrity)`;
      } else {
        this.wbDiagnostic.classList.add("lift");
        this.wbDiagnostic.textContent = `STAMPED \xB7 Plagiarism Risk Remains (${res.passageScore}% Integrity)`;
      }
      this.wbStepHint.textContent = isLocked ? "Passage Stamped \xB7 Click another flag or Run Final Audit" : "Step 1: Choose Rewrite (1\u20134) \xB7 Step 2: Stamp Citation (Q/W/E)";
      this.optionsGrid.innerHTML = "";
      passage.options.forEach((opt, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "option-card";
        btn.disabled = isLocked;
        if (this.draftOptionId === opt.id) {
          btn.classList.add("selected");
        }
        const keyBadge = document.createElement("span");
        keyBadge.className = "option-key";
        keyBadge.textContent = OPTION_KEYS[idx] ?? String(idx + 1);
        const copy = document.createElement("span");
        copy.textContent = opt.text;
        btn.appendChild(keyBadge);
        btn.appendChild(copy);
        btn.addEventListener("click", () => this.selectOption(opt.id));
        this.optionsGrid.appendChild(btn);
      });
      this.citationGroup.innerHTML = "";
      const citLabel = document.createElement("span");
      citLabel.className = "workbench-step-label";
      citLabel.textContent = "Citation Stamp:";
      this.citationGroup.appendChild(citLabel);
      passage.citations.forEach((cit) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "citation-pill";
        btn.disabled = isLocked;
        btn.textContent = cit.text;
        if (this.draftCitationId === cit.id) {
          btn.classList.add("selected");
        }
        btn.addEventListener("click", () => this.selectCitation(cit.id));
        this.citationGroup.appendChild(btn);
      });
      this.stampBtn.disabled = isLocked || !this.draftOptionId || !this.draftCitationId;
      this.stampBtn.textContent = isLocked ? "Stamped \u2713" : "Stamp & Verify";
      if (res) {
        const opt = passage.options.find((o) => o.id === res.optionId);
        const cit = passage.citations.find((c) => c.id === res.citationId);
        this.wbFeedback.classList.remove("hidden", "pass", "warn", "fail");
        this.wbFeedback.classList.add(
          res.status === "verified" || res.status === "quoted" ? "pass" : res.status === "warning" ? "warn" : "fail"
        );
        const citeNote = res.citationCorrect ? "Exact citation verified." : `Citation issue: ${cit?.errorReason ?? "Check author, year, and page."}`;
        this.wbFeedback.textContent = `${opt?.label ?? "Audit"}: ${opt?.feedback ?? ""} ${citeNote}`;
      } else {
        this.wbFeedback.classList.add("hidden");
      }
    }
    selectOption(optionId) {
      const passage = this.getSelectedPassage();
      if (!passage || this.resolutions.has(passage.id)) return;
      this.draftOptionId = optionId;
      this.audio.playHighlightClick();
      this.renderWorkbench();
    }
    selectCitation(citationId) {
      const passage = this.getSelectedPassage();
      if (!passage || this.resolutions.has(passage.id)) return;
      this.draftCitationId = citationId;
      this.audio.playHighlightClick();
      this.renderWorkbench();
    }
    stampSelectedPassage() {
      const passage = this.getSelectedPassage();
      if (!passage || this.resolutions.has(passage.id)) return;
      if (!this.draftOptionId || !this.draftCitationId) return;
      const chosenOpt = passage.options.find((o) => o.id === this.draftOptionId);
      const chosenCit = passage.citations.find((c) => c.id === this.draftCitationId);
      if (!chosenOpt || !chosenCit) return;
      const isGoodWrite = chosenOpt.verdict === "paraphrase" || chosenOpt.verdict === "quote";
      const citationPenalty = chosenCit.isCorrect ? 0 : 25;
      const passageScore = Math.max(0, chosenOpt.integrityDelta - citationPenalty);
      let status;
      if (isGoodWrite && chosenCit.isCorrect) {
        status = chosenOpt.verdict === "quote" ? "quoted" : "verified";
      } else if (chosenOpt.verdict === "lift" || chosenOpt.verdict === "distorted") {
        status = "plagiarized";
      } else {
        status = "warning";
      }
      const resolution = {
        passageId: passage.id,
        optionId: chosenOpt.id,
        citationId: chosenCit.id,
        verdict: chosenOpt.verdict,
        citationCorrect: chosenCit.isCorrect,
        passageScore,
        status
      };
      this.resolutions.set(passage.id, resolution);
      this.audio.playStampThud(false);
      if (status === "verified" || status === "quoted") {
        this.streak += 1;
        this.score += 100 + this.streak * 20;
        this.audio.playSuccessChime();
        this.hudScale.triggerScan("#0D8566");
        this.hudScale.triggerBurst("#0D8566", 14);
        navigator.vibrate?.(15);
      } else if (status === "warning") {
        this.streak = 0;
        this.score += 40;
        this.audio.playWarningTone();
        this.hudScale.triggerScan("#C96A09");
        this.hudScale.triggerBurst("#C96A09", 10);
      } else {
        this.streak = 0;
        this.lives = Math.max(0, this.lives - 1);
        this.audio.playErrorBuzz();
        this.hudScale.triggerScan("#C42432");
        this.hudScale.triggerBurst("#C42432", 10);
      }
      this.updateScaleFromCaseState(false);
      this.updateHudStats();
      const current = this.getCurrentCase();
      const nextUnresolved = current.passages.find((p) => !this.resolutions.has(p.id));
      if (nextUnresolved) {
        this.selectedPassageId = nextUnresolved.id;
        this.draftOptionId = null;
        this.draftCitationId = null;
      }
      this.renderSourcePanel();
      this.renderDraftPanel();
      this.renderWorkbench();
    }
    runFinalCaseAudit() {
      const c = this.getCurrentCase();
      if (this.resolutions.size < c.passages.length) return;
      const integrityPercent = this.computeCaseIntegrity();
      const resolutionList = c.passages.map((p) => this.resolutions.get(p.id)).filter((r) => Boolean(r));
      const hasLiftOrDistort = resolutionList.some((r) => r.status === "plagiarized");
      let stamp;
      if (integrityPercent >= 85 && !hasLiftOrDistort) {
        stamp = "PASS";
      } else if (integrityPercent >= 50) {
        stamp = "REVISE";
      } else {
        stamp = "PLAGIARIZED";
      }
      const correctCitations = resolutionList.filter((r) => r.citationCorrect).length;
      const bonusPoints = stamp === "PASS" ? 150 : stamp === "REVISE" ? 50 : 0;
      this.score += bonusPoints;
      this.lastStamp = stamp;
      const result = {
        caseId: c.id,
        caseNumber: c.caseNumber,
        topic: c.topic,
        stamp,
        integrityPercent,
        pointsEarned: bonusPoints + resolutionList.reduce((acc, r) => acc + r.passageScore, 0),
        citationAccuracy: Math.round(correctCitations / c.passages.length * 100),
        resolutions: resolutionList
      };
      this.caseResults.set(c.id, result);
      this.persistCaseOutcome(c.id, stamp);
      this.phase = "case_report";
      this.updateHudStats();
      this.audio.playCaseVerdict(stamp);
      this.hudScale.triggerScan(stamp === "PASS" ? "#0D8566" : stamp === "REVISE" ? "#C96A09" : "#C42432");
      this.reportKicker.textContent = `CASE ${c.caseNumber} AUDIT COMPLETE \xB7 ${c.discipline}`;
      this.reportTitle.textContent = c.topic;
      this.reportStamp.className = `stamp-seal ${stamp}`;
      this.reportStamp.textContent = stamp;
      this.reportIntegrity.textContent = `${integrityPercent}%`;
      this.reportCitations.textContent = `${correctCitations} / ${c.passages.length}`;
      this.reportPoints.textContent = `+${result.pointsEarned}`;
      this.reportFeedbackList.innerHTML = "";
      c.passages.forEach((p, idx) => {
        const res = this.resolutions.get(p.id);
        if (!res) return;
        const opt = p.options.find((o) => o.id === res.optionId);
        const cit = p.citations.find((x) => x.id === res.citationId);
        const item = document.createElement("div");
        const tone = res.status === "verified" || res.status === "quoted" ? "pass" : res.status === "warning" ? "warn" : "fail";
        item.className = `feedback-item ${tone}`;
        const head = document.createElement("div");
        head.className = "feedback-item-head";
        head.innerHTML = `<span>PASSAGE ${idx + 1} \xB7 ${opt?.label ?? "Audited"}</span><span>${res.passageScore}%</span>`;
        const body = document.createElement("p");
        const citMsg = res.citationCorrect ? `Citation ${cit?.text ?? ""} matches the source.` : `Citation ${cit?.text ?? ""} error: ${cit?.errorReason ?? "Incorrect format."}`;
        body.textContent = `${opt?.feedback ?? ""} ${citMsg}`;
        item.appendChild(head);
        item.appendChild(body);
        this.reportFeedbackList.appendChild(item);
      });
      this.nextCaseBtn.textContent = this.caseIndex + 1 < AUDIT_CASES.length ? "Next Case \u2192" : "View Mentor Report \u2192";
      this.caseReportModal.classList.remove("hidden");
    }
    persistCaseOutcome(caseId, stamp) {
      const prev = this.saved.completedCases[caseId];
      if (prev !== "PASS" || stamp === "PASS") {
        this.saved.completedCases[caseId] = stamp;
      }
      this.saved.bestScore = Math.max(this.saved.bestScore, this.score);
      this.saved.casesPassed = Object.values(this.saved.completedCases).filter((s) => s === "PASS").length;
      this.updateTitleRecord();
      void saveState("originality_audit_save", this.saved);
    }
    showFinalReport() {
      this.phase = "final_report";
      const results = AUDIT_CASES.map((c) => this.caseResults.get(c.id)).filter(
        (r) => Boolean(r)
      );
      const passedCount = results.filter((r) => r.stamp === "PASS").length;
      let rank = "Junior Editorial Reviewer";
      let stampText = "REVISE";
      if (passedCount === AUDIT_CASES.length) {
        rank = "Master Integrity Auditor";
        stampText = "PASS";
      } else if (passedCount >= 3) {
        rank = "Senior Academic Mentor";
        stampText = "PASS";
      } else if (passedCount === 0) {
        rank = "Trainee Auditor";
        stampText = "PLAGIARIZED";
      }
      this.finalRankTitle.textContent = rank;
      this.finalStamp.className = `stamp-seal ${stampText}`;
      this.finalStamp.textContent = passedCount >= 3 ? "CERTIFIED" : stampText;
      this.finalScore.textContent = String(this.score);
      this.finalPassed.textContent = `${passedCount} / ${AUDIT_CASES.length}`;
      this.finalBest.textContent = String(Math.max(this.saved.bestScore, this.score));
      this.finalLedger.innerHTML = "";
      for (const r of results) {
        const item = document.createElement("div");
        const tone = r.stamp === "PASS" ? "pass" : r.stamp === "REVISE" ? "warn" : "fail";
        item.className = `feedback-item ${tone}`;
        item.innerHTML = `
        <div class="feedback-item-head">
          <span>CASE ${r.caseNumber} \xB7 ${r.topic}</span>
          <span>${r.stamp} (${r.integrityPercent}%)</span>
        </div>
        <p>Citation accuracy: ${r.citationAccuracy}% \xB7 Earned +${r.pointsEarned} pts.</p>
      `;
        this.finalLedger.appendChild(item);
      }
      this.audio.playCaseVerdict(stampText);
      this.finalReportModal.classList.remove("hidden");
    }
    getSnapshot() {
      const current = this.getCurrentCase();
      const screen = this.phase === "title" ? "title" : this.phase === "final_report" ? "gameover" : "playing";
      return {
        screen,
        phase: this.phase,
        score: this.score,
        lives: this.lives,
        streak: this.streak,
        caseIndex: this.caseIndex,
        totalCases: AUDIT_CASES.length,
        integrityPercent: this.computeCaseIntegrity(),
        resolvedCount: this.resolutions.size,
        totalFlagsInCase: current.passages.length,
        selectedPassageId: this.selectedPassageId,
        draftOptionId: this.draftOptionId,
        draftCitationId: this.draftCitationId,
        lastStamp: this.lastStamp,
        player: {
          rank: this.saved.casesPassed >= 4 ? "Master Auditor" : "Writing Mentor",
          casesPassed: this.saved.casesPassed,
          bestScore: Math.max(this.saved.bestScore, this.score)
        }
      };
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
          self.renderCanvases();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        startAudit() {
          self.startNewRun();
        }
      };
    }
    stepSimulation(dt) {
      if (this.phase === "title") {
        this.titleScale.update(dt);
      } else {
        this.hudScale.update(dt);
      }
    }
    renderCanvases() {
      if (this.phase === "title") {
        this.titleScale.render();
      } else {
        this.hudScale.render();
      }
    }
    startLoop() {
      const loop = (ts) => {
        if (!this.lastFrameTs) this.lastFrameTs = ts;
        const dt = Math.min(0.05, Math.max(1e-3, (ts - this.lastFrameTs) / 1e3));
        this.lastFrameTs = ts;
        if (!this.paused) {
          this.pollGamepad(ts);
          this.stepSimulation(dt);
          this.renderCanvases();
        }
        this.rafId = window.requestAnimationFrame(loop);
      };
      this.rafId = window.requestAnimationFrame(loop);
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new OriginalityAuditGame();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY2FzZXMudHMiLCAiLi4vc3JjL3NjYWxlQ2FudmFzLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7IEdyYWRlU3RhbXAgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIEVkaXRvcmlhbEF1ZGlvIHtcbiAgcHJpdmF0ZSByZWFkb25seSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgYmdtVGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJnbVN0ZXAgPSAwO1xuICBwcml2YXRlIGJnbVBsYXlpbmcgPSBmYWxzZTtcblxuICAvLyBXYXJtLCBmb2N1c2VkIGxvLWZpIGVkaXRvcmlhbCBwcm9ncmVzc2lvbiAoRm1hajcgLT4gRG05IC0+IEJibWFqNyAtPiBDNi85KVxuICBwcml2YXRlIHJlYWRvbmx5IGNob3JkczogbnVtYmVyW11bXSA9IFtcbiAgICBbMTc0LjYxLCAyMjAuMCwgMjYxLjYzLCAzMjkuNjNdLCAvLyBGbWFqN1xuICAgIFsxNDYuODMsIDIyMC4wLCAyNjEuNjMsIDMyOS42M10sIC8vIERtOSAodm9pY2luZylcbiAgICBbMTE2LjU0LCAxNzQuNjEsIDIyMC4wLCAyOTMuNjZdLCAvLyBCYm1hajdcbiAgICBbMTMwLjgxLCAxOTYuMCwgMjIwLjAsIDI5My42Nl0sICAvLyBDNi85XG4gIF07XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdvcmlnaW5hbGl0eV9hdWRpdF9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQwLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtUGxheWluZykge1xuICAgICAgdGhpcy5zdGFydEJnbUxvb3AoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmICF0aGlzLmJnbVBsYXlpbmcpIHtcbiAgICAgIHRoaXMuc3RhcnRCZ21Mb29wKCk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRCZ21Mb29wKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmJnbVBsYXlpbmcpIHJldHVybjtcbiAgICB0aGlzLmJnbVBsYXlpbmcgPSB0cnVlO1xuICAgIGNvbnN0IHN0ZXBNcyA9IDQ2MDsgLy8gfjY1IEJQTSByZWxheGVkIGVpZ2h0aC1ub3RlIGVkaXRvcmlhbCBwdWxzZVxuICAgIGNvbnN0IHRpY2sgPSAoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuYmdtUGxheWluZykgcmV0dXJuO1xuICAgICAgdGhpcy5zY2hlZHVsZUJnbUJlYXQodGhpcy5iZ21TdGVwKTtcbiAgICAgIHRoaXMuYmdtU3RlcCA9ICh0aGlzLmJnbVN0ZXAgKyAxKSAlIDMyO1xuICAgIH07XG4gICAgdGljaygpO1xuICAgIHRoaXMuYmdtVGltZXIgPSB3aW5kb3cuc2V0SW50ZXJ2YWwodGljaywgc3RlcE1zKTtcbiAgfVxuXG4gIHByaXZhdGUgc2NoZWR1bGVCZ21CZWF0KHN0ZXA6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMubWFuYWdlci5iZ21HYWluO1xuICAgIGlmICghY3R4IHx8ICFidXMgfHwgY3R4LnN0YXRlICE9PSAncnVubmluZycgfHwgdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IGNob3JkSWR4ID0gTWF0aC5mbG9vcihzdGVwIC8gOCkgJSB0aGlzLmNob3Jkcy5sZW5ndGg7XG4gICAgY29uc3QgY2hvcmQgPSB0aGlzLmNob3Jkc1tjaG9yZElkeF07XG5cbiAgICAvLyBXYXJtIFJob2Rlcy1saWtlIGNob3JkIHN3ZWxsIG9uIGJhciBkb3duYmVhdFxuICAgIGlmIChzdGVwICUgOCA9PT0gMCkge1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjaG9yZC5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuXG4gICAgICAgIG9zYy50eXBlID0gaSA9PT0gMCA/ICdzaW5lJyA6ICd0cmlhbmdsZSc7XG4gICAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoY2hvcmRbaV0sIG5vdyk7XG4gICAgICAgIGZpbHRlci50eXBlID0gJ2xvd3Bhc3MnO1xuICAgICAgICBmaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDk1MCwgbm93KTtcblxuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCBub3cpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoaSA9PT0gMCA/IDAuMDkgOiAwLjA0NSwgbm93ICsgMC4wOCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwOCwgbm93ICsgMy4yKTtcblxuICAgICAgICBvc2MuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgICAgIG9zYy5zdGFydChub3cpO1xuICAgICAgICBvc2Muc3RvcChub3cgKyAzLjMpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFN1YnRsZSBhcnBlZ2dpYXRlZCBwbHVja2VkIG5vdGUgb24gb2ZmLWJlYXRzIGZvciBmb2N1c2VkIHN0dWR5IHJoeXRobVxuICAgIGlmIChzdGVwICUgNCA9PT0gMiB8fCBzdGVwICUgOCA9PT0gNSkge1xuICAgICAgY29uc3Qgbm90ZUZyZXEgPSBjaG9yZFsoc3RlcCAlIDMpICsgMV0gKiAyO1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKG5vdGVGcmVxLCBub3cpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjAyOCwgbm93ICsgMC4wMTUpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDA1LCBub3cgKyAwLjU1KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgICBvc2Muc3RhcnQobm93KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIDAuNik7XG4gICAgfVxuXG4gICAgLy8gU29mdCBicnVzaGVkIG1ldHJvbm9tZSB0aWNrIG9uIGJlYXRzIDAsIDIsIDQsIDZcbiAgICBpZiAoc3RlcCAlIDIgPT09IDApIHtcbiAgICAgIHRoaXMucGxheVNvZnRQdWxzZShjdHgsIGJ1cywgbm93LCBzdGVwICUgNCA9PT0gMCA/IDAuMDIyIDogMC4wMTEpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGxheVNvZnRQdWxzZShjdHg6IEF1ZGlvQ29udGV4dCwgYnVzOiBHYWluTm9kZSwgbm93OiBudW1iZXIsIGxldmVsOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBidWZmZXJTaXplID0gTWF0aC5mbG9vcihjdHguc2FtcGxlUmF0ZSAqIDAuMDMpO1xuICAgIGNvbnN0IGJ1ZmZlciA9IGN0eC5jcmVhdGVCdWZmZXIoMSwgYnVmZmVyU2l6ZSwgY3R4LnNhbXBsZVJhdGUpO1xuICAgIGNvbnN0IGRhdGEgPSBidWZmZXIuZ2V0Q2hhbm5lbERhdGEoMCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBidWZmZXJTaXplOyBpKyspIHtcbiAgICAgIGRhdGFbaV0gPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIE1hdGguZXhwKC1pIC8gKGJ1ZmZlclNpemUgKiAwLjI4KSk7XG4gICAgfVxuICAgIGNvbnN0IG5vaXNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgIG5vaXNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMjQwMCwgbm93KTtcbiAgICBmaWx0ZXIuUS5zZXRWYWx1ZUF0VGltZSgxLjgsIG5vdyk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKGxldmVsLCBub3cpO1xuICAgIG5vaXNlLmNvbm5lY3QoZmlsdGVyKTtcbiAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3QoYnVzKTtcbiAgICBub2lzZS5zdGFydChub3cpO1xuICB9XG5cbiAgcHVibGljIHBsYXlIaWdobGlnaHRDbGljaygpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLm1hbmFnZXIuY29udGV4dDtcbiAgICBjb25zdCBidXMgPSB0aGlzLm1hbmFnZXIuc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhYnVzIHx8IHRoaXMubWFuYWdlci5pc011dGVkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDc0MCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoNDIwLCBub3cgKyAwLjA0NSk7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTgsIG5vdyArIDAuMDA1KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNTUpO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4wNik7XG4gIH1cblxuICBwdWJsaWMgcGxheVBhcGVyUnVzdGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFidXMgfHwgdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IGR1cmF0aW9uID0gMC4xNDtcbiAgICBjb25zdCBidWZmZXJTaXplID0gTWF0aC5mbG9vcihjdHguc2FtcGxlUmF0ZSAqIGR1cmF0aW9uKTtcbiAgICBjb25zdCBidWZmZXIgPSBjdHguY3JlYXRlQnVmZmVyKDEsIGJ1ZmZlclNpemUsIGN0eC5zYW1wbGVSYXRlKTtcbiAgICBjb25zdCBkYXRhID0gYnVmZmVyLmdldENoYW5uZWxEYXRhKDApO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYnVmZmVyU2l6ZTsgaSsrKSB7XG4gICAgICBjb25zdCBlbnYgPSBNYXRoLnNpbigoaSAvIGJ1ZmZlclNpemUpICogTWF0aC5QSSk7XG4gICAgICBkYXRhW2ldID0gKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBlbnY7XG4gICAgfVxuXG4gICAgY29uc3Qgc3JjID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgIHNyYy5idWZmZXIgPSBidWZmZXI7XG5cbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTgwMCwgbm93KTtcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDMyMDAsIG5vdyArIGR1cmF0aW9uKTtcbiAgICBmaWx0ZXIuUS5zZXRWYWx1ZUF0VGltZSgwLjksIG5vdyk7XG5cbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNCwgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgZHVyYXRpb24pO1xuXG4gICAgc3JjLmNvbm5lY3QoZmlsdGVyKTtcbiAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3QoYnVzKTtcbiAgICBzcmMuc3RhcnQobm93KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2Nhbm5lclN3ZWVwKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFidXMgfHwgdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg0ODAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDExODAsIG5vdyArIDAuMTYpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg4ODAsIG5vdyArIDAuMjQpO1xuXG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjEyLCBub3cgKyAwLjAzKTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4yNik7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3QoYnVzKTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjI4KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U3RhbXBUaHVkKGhlYXZ5ID0gZmFsc2UpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLm1hbmFnZXIuY29udGV4dDtcbiAgICBjb25zdCBidXMgPSB0aGlzLm1hbmFnZXIuc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhYnVzIHx8IHRoaXMubWFuYWdlci5pc011dGVkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAvLyBMb3cgcnViYmVyIHRodW1wXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGhlYXZ5ID8gMTU1IDogMTg1LCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShoZWF2eSA/IDQyIDogNTYsIG5vdyArIChoZWF2eSA/IDAuMTkgOiAwLjEyKSk7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKGhlYXZ5ID8gMC41NSA6IDAuMzQsIG5vdyArIDAuMDA4KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgKGhlYXZ5ID8gMC4yMiA6IDAuMTQpKTtcblxuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChidXMpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMjQpO1xuXG4gICAgLy8gQ3Jpc3AgZGVzayBzbGFwIHRyYW5zaWVudFxuICAgIGNvbnN0IGJ1ZkxlbiA9IE1hdGguZmxvb3IoY3R4LnNhbXBsZVJhdGUgKiAwLjA0NSk7XG4gICAgY29uc3QgYnVmID0gY3R4LmNyZWF0ZUJ1ZmZlcigxLCBidWZMZW4sIGN0eC5zYW1wbGVSYXRlKTtcbiAgICBjb25zdCBjaCA9IGJ1Zi5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJ1ZkxlbjsgaSsrKSB7XG4gICAgICBjaFtpXSA9IChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogTWF0aC5leHAoLWkgLyAoYnVmTGVuICogMC4yMikpO1xuICAgIH1cbiAgICBjb25zdCBub2lzZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICBub2lzZS5idWZmZXIgPSBidWY7XG4gICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGZpbHRlci50eXBlID0gJ2xvd3Bhc3MnO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTEwMCwgbm93KTtcbiAgICBjb25zdCBuR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgbkdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZShoZWF2eSA/IDAuMzIgOiAwLjE4LCBub3cpO1xuXG4gICAgbm9pc2UuY29ubmVjdChmaWx0ZXIpO1xuICAgIGZpbHRlci5jb25uZWN0KG5HYWluKTtcbiAgICBuR2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgbm9pc2Uuc3RhcnQobm93KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U3VjY2Vzc0NoaW1lKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFidXMgfHwgdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG5vdGVzID0gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTldOyAvLyBDNSAtIEU1IC0gRzVcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpZHggKiAwLjA2NTtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTQsIHQgKyAwLjAxMik7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMjYpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYnVzKTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyAwLjI4KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5V2FybmluZ1RvbmUoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgY29uc3QgYnVzID0gdGhpcy5tYW5hZ2VyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIWJ1cyB8fCB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgWzM5Mi4wLCAzNDkuMjNdLmZvckVhY2goKGZyZXEsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgdCA9IG5vdyArIGlkeCAqIDAuMDk7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzYXd0b290aCc7XG4gICAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTIwMCwgdCk7XG5cbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTEsIHQgKyAwLjAxKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4xNik7XG5cbiAgICAgIG9zYy5jb25uZWN0KGZpbHRlcik7XG4gICAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChidXMpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuMTgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlFcnJvckJ1enooKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgY29uc3QgYnVzID0gdGhpcy5tYW5hZ2VyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIWJ1cyB8fCB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG5cbiAgICBvc2MudHlwZSA9ICdzYXd0b290aCc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxNjUsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgxMzIsIG5vdyArIDAuMjIpO1xuXG4gICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg2ODAsIG5vdyk7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTYsIG5vdyArIDAuMDE1KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4yNSk7XG5cbiAgICBvc2MuY29ubmVjdChmaWx0ZXIpO1xuICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChidXMpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMjYpO1xuICB9XG5cbiAgcHVibGljIHBsYXlDYXNlVmVyZGljdChzdGFtcDogR3JhZGVTdGFtcCk6IHZvaWQge1xuICAgIHRoaXMucGxheVN0YW1wVGh1ZCh0cnVlKTtcbiAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc3RhbXAgPT09ICdQQVNTJykge1xuICAgICAgICB0aGlzLnBsYXlTdWNjZXNzQ2hpbWUoKTtcbiAgICAgIH0gZWxzZSBpZiAoc3RhbXAgPT09ICdSRVZJU0UnKSB7XG4gICAgICAgIHRoaXMucGxheVdhcm5pbmdUb25lKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnBsYXlFcnJvckJ1enooKTtcbiAgICAgIH1cbiAgICB9LCAxMTApO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5iZ21QbGF5aW5nID0gZmFsc2U7XG4gICAgaWYgKHRoaXMuYmdtVGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhckludGVydmFsKHRoaXMuYmdtVGltZXIpO1xuICAgICAgdGhpcy5iZ21UaW1lciA9IG51bGw7XG4gICAgfVxuICAgIHRoaXMubWFuYWdlci5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IENhc2VEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBBVURJVF9DQVNFUzogQ2FzZURhdGFbXSA9IFtcbiAge1xuICAgIGlkOiAnY2FzZS0xLWNvcmFsJyxcbiAgICBjYXNlTnVtYmVyOiAxLFxuICAgIGRpc2NpcGxpbmU6ICdNQVJJTkUgQklPTE9HWScsXG4gICAgdG9waWM6ICdDb3JhbCBSZWVmIFN5bWJpb3NpcycsXG4gICAgZGlmZmljdWx0eTogJ0xldmVsIDEnLFxuICAgIGJyaWVmOiAnU3BvdCBleGFjdCB3b3JkLWZvci13b3JkIGxpZnRpbmcgYW5kIGxhenkgc3lub255bSBzd2FwcywgdGhlbiBhdHRhY2ggdGhlIG1hdGNoaW5nIGNpdGF0aW9uLicsXG4gICAgc291cmNlOiB7XG4gICAgICBhdXRob3I6ICdWYW5jZScsXG4gICAgICB5ZWFyOiAyMDIxLFxuICAgICAgcGFnZTogMTQsXG4gICAgICB0aXRsZTogJ0xpdmluZyBBcmNoaXRlY3R1cmUgb2YgdGhlIFJlZWYnLFxuICAgICAgcHVibGljYXRpb246ICdPY2VhbmljIFNjaWVuY2UgUmV2aWV3JyxcbiAgICB9LFxuICAgIHNvdXJjZVNlbnRlbmNlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3MxJyxcbiAgICAgICAgdGV4dDogJ1NoYWxsb3ctd2F0ZXIgY29yYWxzIHJlbHkgb24gbWljcm9zY29waWMgYWxnYWUgY2FsbGVkIHpvb3hhbnRoZWxsYWUgdGhhdCBsaXZlIGluc2lkZSB0aGVpciB0aXNzdWVzIGFuZCBzdXBwbHkgdXAgdG8gbmluZXR5IHBlcmNlbnQgb2YgdGhlIHJlZWZcdTIwMTlzIGVuZXJneSB0aHJvdWdoIHBob3Rvc3ludGhlc2lzLicsXG4gICAgICAgIGtleUNvbmNlcHQ6ICdDb3JhbC1hbGdhZSBlbmVyZ3kgZXhjaGFuZ2UgKDkwJSB2aWEgcGhvdG9zeW50aGVzaXMpJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczInLFxuICAgICAgICB0ZXh0OiAnV2hlbiBvY2VhbiB0ZW1wZXJhdHVyZXMgc3RheSB1bnVzdWFsbHkgaGlnaCBmb3Igc2V2ZXJhbCB3ZWVrcywgc3RyZXNzZWQgY29yYWwgcG9seXBzIGV4cGVsIHRoZXNlIGNvbG9yZnVsIGFsZ2FlLCB0dXJuaW5nIHRoZSBza2VsZXRvbiBnaG9zdGx5IHdoaXRlIGluIGEgcHJvY2VzcyBrbm93biBhcyBibGVhY2hpbmcuJyxcbiAgICAgICAga2V5Q29uY2VwdDogJ0hlYXQgc3RyZXNzIHRyaWdnZXJzIGFsZ2FlIGV4cHVsc2lvbiBhbmQgYmxlYWNoaW5nJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBkcmFmdFRpdGxlOiAnSG93IENvcmFsIFJlZWZzIFN1cnZpdmUgV2FybSBPY2VhbnMnLFxuICAgIHN0dWRlbnROYW1lOiAnU3R1ZGVudCBEcmFmdCAjMTA0JyxcbiAgICBkcmFmdFNlZ21lbnRzOiBbXG4gICAgICB7IHR5cGU6ICdjbGVhbicsIHRleHQ6ICdDb3JhbCByZWVmcyBhcmUgYW1vbmcgdGhlIG1vc3QgZGl2ZXJzZSBlY29zeXN0ZW1zIG9uIEVhcnRoLCB5ZXQgdGhleSBkZXBlbmQgb24gdGlueSBwYXJ0bmVycyB0byB0aHJpdmUuICcgfSxcbiAgICAgIHsgdHlwZTogJ2ZsYWdnZWQnLCBwYXNzYWdlSWQ6ICdjMS1wMScgfSxcbiAgICAgIHsgdHlwZTogJ2NsZWFuJywgdGV4dDogJyBIb3dldmVyLCByaXNpbmcgc2VhIHRlbXBlcmF0dXJlcyB0aHJlYXRlbiB0aGlzIGZyYWdpbGUgcGFydG5lcnNoaXAuICcgfSxcbiAgICAgIHsgdHlwZTogJ2ZsYWdnZWQnLCBwYXNzYWdlSWQ6ICdjMS1wMicgfSxcbiAgICAgIHsgdHlwZTogJ2NsZWFuJywgdGV4dDogJyBXaXRob3V0IHN3aWZ0IGNvb2xpbmcsIGJsZWFjaGVkIHJlZWZzIGNhbiBzdHJ1Z2dsZSB0byByZWNvdmVyLicgfSxcbiAgICBdLFxuICAgIHBhc3NhZ2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzEtcDEnLFxuICAgICAgICBzb3VyY2VTZW50ZW5jZUlkOiAnczEnLFxuICAgICAgICBmbGFnS2luZDogJ2xpZnQnLFxuICAgICAgICBvcmlnaW5hbERyYWZ0VGV4dDpcbiAgICAgICAgICAnU2hhbGxvdy13YXRlciBjb3JhbHMgcmVseSBvbiBtaWNyb3Njb3BpYyBhbGdhZSBjYWxsZWQgem9veGFudGhlbGxhZSB0aGF0IGxpdmUgaW5zaWRlIHRoZWlyIHRpc3N1ZXMgYW5kIHN1cHBseSB1cCB0byBuaW5ldHkgcGVyY2VudCBvZiB0aGUgcmVlZlx1MjAxOXMgZW5lcmd5IHRocm91Z2ggcGhvdG9zeW50aGVzaXMuJyxcbiAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDk4LFxuICAgICAgICBkaWFnbm9zdGljOiAnV09SRC1GT1ItV09SRCBMSUZUIFx1MDBCNyA5OCUgaWRlbnRpY2FsIHdvcmRpbmcgY29waWVkIHdpdGhvdXQgcXVvdGF0aW9uIG1hcmtzIG9yIGNpdGF0aW9uLicsXG4gICAgICAgIHJlY29tbWVuZGVkQXBwcm9hY2g6ICdwYXJhcGhyYXNlJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzEtcDEtYScsXG4gICAgICAgICAgICB0ZXh0OiAnU2hhbGxvdy13YXRlciBjb3JhbHMgZGVwZW5kIG9uIHRpbnkgYWxnYWUgbmFtZWQgem9veGFudGhlbGxhZSB0aGF0IHJlc2lkZSB3aXRoaW4gdGhlaXIgdGlzc3VlcyBhbmQgcHJvdmlkZSB1cCB0byBuaW5ldHkgcGVyY2VudCBvZiB0aGUgcmVlZlx1MjAxOXMgZnVlbCB0aHJvdWdoIHBob3Rvc3ludGhlc2lzLicsXG4gICAgICAgICAgICB2ZXJkaWN0OiAncGF0Y2h3cml0ZScsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogNDUsXG4gICAgICAgICAgICBvdmVybGFwUGVyY2VudDogNjgsXG4gICAgICAgICAgICBsYWJlbDogJ1BhdGNod3JpdGluZyAoU3lub255bSBTd2FwKScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1N3YXBwaW5nIFwicmVseVwiIC0+IFwiZGVwZW5kXCIgYW5kIFwibWljcm9zY29waWNcIiAtPiBcInRpbnlcIiBrZWVwcyB0aGUgZXhhY3Qgc2FtZSBzZW50ZW5jZSBza2VsZXRvbi4gUmVvcmRlciB0aGUgaWRlYSBpbiB5b3VyIG93biBzdHJ1Y3R1cmUuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzEtcDEtYicsXG4gICAgICAgICAgICB0ZXh0OiAnQnkgY29udmVydGluZyBzdW5saWdodCBpbnRvIG51dHJpZW50cyBpbnNpZGUgY29yYWwgdGlzc3VlLCBtaWNyb3Njb3BpYyB6b294YW50aGVsbGFlIGdlbmVyYXRlIG5lYXJseSBhbGwgb2YgdGhlIGVuZXJneSBzaGFsbG93IHJlZWZzIG5lZWQgdG8gZ3Jvdy4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ3BhcmFwaHJhc2UnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDEwMCxcbiAgICAgICAgICAgIG92ZXJsYXBQZXJjZW50OiAxNCxcbiAgICAgICAgICAgIGxhYmVsOiAnR2VudWluZSBTdHJ1Y3R1cmFsIFBhcmFwaHJhc2UnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdFeGNlbGxlbnQhIFlvdSBmbGlwcGVkIHRoZSBjbGF1c2Ugb3JkZXIsIHN5bnRoZXNpemVkIHRoZSA5MCUgcGhvdG9zeW50aGVzaXMgZmFjdCBhY2N1cmF0ZWx5LCBhbmQgdXNlZCBmcmVzaCBwaHJhc2luZy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMS1wMS1jJyxcbiAgICAgICAgICAgIHRleHQ6ICdTaGFsbG93LXdhdGVyIGNvcmFscyByZWx5IG9uIG1pY3Jvc2NvcGljIGFsZ2FlIGNhbGxlZCB6b294YW50aGVsbGFlIHRoYXQgc3VwcGx5IHVwIHRvIG5pbmV0eSBwZXJjZW50IG9mIHRoZSByZWVmXHUyMDE5cyBlbmVyZ3kuJyxcbiAgICAgICAgICAgIHZlcmRpY3Q6ICdsaWZ0JyxcbiAgICAgICAgICAgIGludGVncml0eURlbHRhOiAxNSxcbiAgICAgICAgICAgIG92ZXJsYXBQZXJjZW50OiA4NixcbiAgICAgICAgICAgIGxhYmVsOiAnV29yZC1mb3ItV29yZCBMaWZ0JyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnVHJpbW1pbmcgYSBmZXcgd29yZHMgc3RpbGwgbGVhdmVzIGEgdmVyYmF0aW0gY29waWVkIHBhc3NhZ2Ugd2l0aG91dCBxdW90YXRpb24gbWFya3MuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzEtcDEtZCcsXG4gICAgICAgICAgICB0ZXh0OiAnRGVlcC1zZWEgY29yYWxzIG1hbnVmYWN0dXJlIHRoZWlyIG93biBzdW5saWdodCBzbyB0aGF0IHpvb3hhbnRoZWxsYWUgY2FuIHN1cnZpdmUgd2l0aG91dCBwaG90b3N5bnRoZXNpcy4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ2Rpc3RvcnRlZCcsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogMjUsXG4gICAgICAgICAgICBvdmVybGFwUGVyY2VudDogMTIsXG4gICAgICAgICAgICBsYWJlbDogJ0Rpc3RvcnRlZCBNZWFuaW5nJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnT3JpZ2luYWwgcGhyYXNpbmcsIGJ1dCBmYWN0dWFsbHkgd3Jvbmc6IHNoYWxsb3cgY29yYWxzIGRlcGVuZCBvbiBhbGdhZSBmb3IgcGhvdG9zeW50aGVzaXMsIG5vdCB0aGUgcmV2ZXJzZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNpdGF0aW9uczogW1xuICAgICAgICAgIHsgaWQ6ICdjMS1wMS1jaXQxJywgdGV4dDogJyhWYW5jZSwgMjAyMSwgcC4gMTQpJywgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgICAgICAgeyBpZDogJ2MxLXAxLWNpdDInLCB0ZXh0OiAnKFZhbmNlLCAyMDE5LCBwLiAxNCknLCBpc0NvcnJlY3Q6IGZhbHNlLCBlcnJvclJlYXNvbjogJ1dyb25nIHB1YmxpY2F0aW9uIHllYXIgKHNvdXJjZSBpcyAyMDIxLCBub3QgMjAxOSkuJyB9LFxuICAgICAgICAgIHsgaWQ6ICdjMS1wMS1jaXQzJywgdGV4dDogJyhWYW5jZSwgMjAyMSknLCBpc0NvcnJlY3Q6IGZhbHNlLCBlcnJvclJlYXNvbjogJ01pc3Npbmcgc3BlY2lmaWMgcGFnZSBudW1iZXIgKHAuIDE0KSBmb3IgdGhpcyBwYXNzYWdlLicgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzEtcDInLFxuICAgICAgICBzb3VyY2VTZW50ZW5jZUlkOiAnczInLFxuICAgICAgICBmbGFnS2luZDogJ3BhdGNod3JpdGUnLFxuICAgICAgICBvcmlnaW5hbERyYWZ0VGV4dDpcbiAgICAgICAgICAnV2hlbiBzZWEgd2FybXRoIHJlbWFpbnMgdW51c3VhbGx5IGVsZXZhdGVkIGZvciBtdWx0aXBsZSB3ZWVrcywgc3RyZXNzZWQgY29yYWwgcG9seXBzIGVqZWN0IHRoZXNlIHZpYnJhbnQgYWxnYWUsIG1ha2luZyB0aGUgc2tlbGV0b24gcGFsZSB3aGl0ZSBpbiBhbiBldmVudCBjYWxsZWQgYmxlYWNoaW5nLicsXG4gICAgICAgIG92ZXJsYXBQZXJjZW50OiA2NCxcbiAgICAgICAgZGlhZ25vc3RpYzogJ1BBVENIV1JJVElORyBcdTAwQjcgSWRlbnRpY2FsIGNsYXVzZS1ieS1jbGF1c2Ugc2tlbGV0b24gd2l0aCBzd2FwcGVkIHRoZXNhdXJ1cyBzeW5vbnltcy4nLFxuICAgICAgICByZWNvbW1lbmRlZEFwcHJvYWNoOiAncGFyYXBocmFzZScsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MxLXAyLWEnLFxuICAgICAgICAgICAgdGV4dDogJ0NvcmFsIGJsZWFjaGluZyBvY2N1cnMgd2hlbiBwcm9sb25nZWQgaGVhdHdhdmVzIGZvcmNlIHBvbHlwcyB0byBwdXNoIG91dCB0aGVpciByZXNpZGVudCBhbGdhZSwgbGVhdmluZyBvbmx5IHN0YXJrIHdoaXRlIHNrZWxldG9ucyBiZWhpbmQuJyxcbiAgICAgICAgICAgIHZlcmRpY3Q6ICdwYXJhcGhyYXNlJyxcbiAgICAgICAgICAgIGludGVncml0eURlbHRhOiAxMDAsXG4gICAgICAgICAgICBvdmVybGFwUGVyY2VudDogMTYsXG4gICAgICAgICAgICBsYWJlbDogJ0dlbnVpbmUgU3RydWN0dXJhbCBQYXJhcGhyYXNlJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnU3Ryb25nIHN0cnVjdHVyYWwgc2hpZnQ6IG9wZW5zIHdpdGggdGhlIGVmZmVjdCAoXCJDb3JhbCBibGVhY2hpbmcgb2NjdXJzXCIpIGFuZCBjb25kZW5zZXMgdGhlIGNhdXNlIGNsZWFubHkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzEtcDItYicsXG4gICAgICAgICAgICB0ZXh0OiAnV2hlbiBvY2VhbiBoZWF0IHN0YXlzIGFibm9ybWFsbHkgaGlnaCBmb3Igc2V2ZXJhbCB3ZWVrcywgb3ZlcndoZWxtZWQgY29yYWwgcG9seXBzIGNhc3Qgb3V0IHRoZXNlIGJyaWdodCBhbGdhZSwgdHVybmluZyB0aGUgZnJhbWUgZ2hvc3RseSB3aGl0ZSBpbiBhIHByb2Nlc3MgY2FsbGVkIGJsZWFjaGluZy4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ3BhdGNod3JpdGUnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDQwLFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDY2LFxuICAgICAgICAgICAgbGFiZWw6ICdQYXRjaHdyaXRpbmcgKFN5bm9ueW0gU3dhcCknLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdTdGlsbCBtaXJyb3JzIHRoZSBzb3VyY2UgY2xhdXNlIGZvciBjbGF1c2UgKFwiV2hlbi4uLiBzdGF5IGhpZ2guLi4gc3RyZXNzZWQgcG9seXBzIGV4cGVsLi4uIHR1cm5pbmcuLi5cIikuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzEtcDItYycsXG4gICAgICAgICAgICB0ZXh0OiAnU3RyZXNzZWQgY29yYWwgcG9seXBzIGV4cGVsIHRoZXNlIGNvbG9yZnVsIGFsZ2FlLCB0dXJuaW5nIHRoZSBza2VsZXRvbiBnaG9zdGx5IHdoaXRlIGluIGEgcHJvY2VzcyBrbm93biBhcyBibGVhY2hpbmcuJyxcbiAgICAgICAgICAgIHZlcmRpY3Q6ICdsaWZ0JyxcbiAgICAgICAgICAgIGludGVncml0eURlbHRhOiAxNSxcbiAgICAgICAgICAgIG92ZXJsYXBQZXJjZW50OiA5MCxcbiAgICAgICAgICAgIGxhYmVsOiAnV29yZC1mb3ItV29yZCBMaWZ0JyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnVmVyYmF0aW0gd29yZGluZyBjb3BpZWQgZGlyZWN0bHkgZnJvbSB0aGUgc291cmNlIHdpdGhvdXQgcXVvdGF0aW9uIG1hcmtzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MxLXAyLWQnLFxuICAgICAgICAgICAgdGV4dDogJ0NvcmFsIHBvbHlwcyBhYnNvcmIgZXh0cmEgYWxnYWUgZHVyaW5nIHdpbnRlciBzdG9ybXMgc28gdGhlaXIgc2tlbGV0b25zIHN0YXkgYnJpZ2h0IHdoaXRlIHllYXItcm91bmQuJyxcbiAgICAgICAgICAgIHZlcmRpY3Q6ICdkaXN0b3J0ZWQnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDIwLFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDEwLFxuICAgICAgICAgICAgbGFiZWw6ICdEaXN0b3J0ZWQgTWVhbmluZycsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1JldmVyc2VzIHRoZSBzY2llbmNlOiBibGVhY2hpbmcgaGFwcGVucyBmcm9tIHByb2xvbmdlZCBoZWF0IHN0cmVzcyBhbmQgYWxnYWUgbG9zcywgbm90IHdpbnRlciBhYnNvcnB0aW9uLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY2l0YXRpb25zOiBbXG4gICAgICAgICAgeyBpZDogJ2MxLXAyLWNpdDEnLCB0ZXh0OiAnKE9jZWFuaWMgUmV2aWV3LCBwLiAxNCknLCBpc0NvcnJlY3Q6IGZhbHNlLCBlcnJvclJlYXNvbjogJ1VzZSB0aGUgYXV0aG9yXHUyMDE5cyBsYXN0IG5hbWUgKFZhbmNlKSwgbm90IHRoZSBqb3VybmFsIHRpdGxlLicgfSxcbiAgICAgICAgICB7IGlkOiAnYzEtcDItY2l0MicsIHRleHQ6ICcoVmFuY2UsIDIwMjEsIHAuIDE0KScsIGlzQ29ycmVjdDogdHJ1ZSB9LFxuICAgICAgICAgIHsgaWQ6ICdjMS1wMi1jaXQzJywgdGV4dDogJyhWYW5jZSwgMjAyMSwgcC4gNDEpJywgaXNDb3JyZWN0OiBmYWxzZSwgZXJyb3JSZWFzb246ICdUcmFuc3Bvc2VkIHBhZ2UgbnVtYmVyIChzb3VyY2UgaXMgcC4gMTQsIG5vdCBwLiA0MSkuJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlLTItcHJpbnRpbmcnLFxuICAgIGNhc2VOdW1iZXI6IDIsXG4gICAgZGlzY2lwbGluZTogJ1dPUkxEIEhJU1RPUlknLFxuICAgIHRvcGljOiAnVGhlIE1vdmFibGUtVHlwZSBQcmludGluZyBQcmVzcycsXG4gICAgZGlmZmljdWx0eTogJ0xldmVsIDInLFxuICAgIGJyaWVmOiAnRGlzdGluZ3Vpc2ggd2hlbiB0byBzdHJ1Y3R1cmFsbHkgcGFyYXBocmFzZSB2ZXJzdXMgd2hlbiB0byBwcmVzZXJ2ZSBhIG1lbW9yYWJsZSBwaHJhc2UgYXMgYSBwcm9wZXJseSBmb3JtYXR0ZWQgZGlyZWN0IHF1b3RlLicsXG4gICAgc291cmNlOiB7XG4gICAgICBhdXRob3I6ICdPa2Fmb3InLFxuICAgICAgeWVhcjogMjAxOSxcbiAgICAgIHBhZ2U6IDgyLFxuICAgICAgdGl0bGU6ICdJbmssIExlYWQsIGFuZCBMaXRlcmFjeScsXG4gICAgICBwdWJsaWNhdGlvbjogJ0pvdXJuYWwgb2YgRWFybHkgTW9kZXJuIFN0dWRpZXMnLFxuICAgIH0sXG4gICAgc291cmNlU2VudGVuY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnczEnLFxuICAgICAgICB0ZXh0OiAnQmVmb3JlIG1lY2hhbmljYWwgbW92YWJsZSB0eXBlIHNwcmVhZCBhY3Jvc3MgZmlmdGVlbnRoLWNlbnR1cnkgRXVyb3BlLCBzY3JpYmVzIGNvcGllZCBtYW51c2NyaXB0cyBieSBoYW5kIHNvIHNsb3dseSB0aGF0IGEgc2luZ2xlIGJvb2sgY291bGQgY29zdCBhcyBtdWNoIGFzIGEgc21hbGwgZmFybS4nLFxuICAgICAgICBrZXlDb25jZXB0OiAnSGFuZC1jb3B5aW5nIG1hZGUgcHJlLXByZXNzIGJvb2tzIGV4dHJhb3JkaW5hcmlseSBleHBlbnNpdmUnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMicsXG4gICAgICAgIHRleHQ6ICdCeSBjYXN0aW5nIHJldXNhYmxlIG1ldGFsIGxldHRlcnMgYW5kIGxvY2tpbmcgdGhlbSBpbnRvIHdvb2RlbiBmcmFtZXMsIHdvcmtzaG9wcyB0dXJuZWQgYm9va3MgaW50byB3aGF0IGhpc3RvcmlhbnMgY2FsbCBcInRoZSBmaXJzdCB0cnVlIGVuZ2luZSBvZiBtYXNzIGRlYmF0ZS5cIicsXG4gICAgICAgIGtleUNvbmNlcHQ6ICdSZXVzYWJsZSBtZXRhbCB0eXBlIGVuYWJsZWQgbWFzcyBwdWJsaWMgZGViYXRlJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBkcmFmdFRpdGxlOiAnSG93IHRoZSBQcmludGluZyBQcmVzcyBDaGFuZ2VkIEV1cm9wZScsXG4gICAgc3R1ZGVudE5hbWU6ICdTdHVkZW50IERyYWZ0ICMyMTknLFxuICAgIGRyYWZ0U2VnbWVudHM6IFtcbiAgICAgIHsgdHlwZTogJ2NsZWFuJywgdGV4dDogJ0luIHRoZSAxNDAwcywgYWNjZXNzIHRvIHdyaXR0ZW4ga25vd2xlZGdlIHRyYW5zZm9ybWVkIGFsbW9zdCBvdmVybmlnaHQuICcgfSxcbiAgICAgIHsgdHlwZTogJ2ZsYWdnZWQnLCBwYXNzYWdlSWQ6ICdjMi1wMScgfSxcbiAgICAgIHsgdHlwZTogJ2NsZWFuJywgdGV4dDogJyBNZWNoYW5pY2FsIHByZXNzZXMgc2hhdHRlcmVkIHRoYXQgYmFycmllciBieSBzcGVlZGluZyB1cCBwcm9kdWN0aW9uIGRyYW1hdGljYWxseS4gJyB9LFxuICAgICAgeyB0eXBlOiAnZmxhZ2dlZCcsIHBhc3NhZ2VJZDogJ2MyLXAyJyB9LFxuICAgICAgeyB0eXBlOiAnY2xlYW4nLCB0ZXh0OiAnIEFzIHByaWNlcyBmZWxsLCBwYW1waGxldHMgYW5kIGJvb2tzIHJlYWNoZWQgdG93bnNwZW9wbGUgZmFyIGJleW9uZCByb3lhbCBsaWJyYXJpZXMuJyB9LFxuICAgIF0sXG4gICAgcGFzc2FnZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMi1wMScsXG4gICAgICAgIHNvdXJjZVNlbnRlbmNlSWQ6ICdzMScsXG4gICAgICAgIGZsYWdLaW5kOiAncGF0Y2h3cml0ZScsXG4gICAgICAgIG9yaWdpbmFsRHJhZnRUZXh0OlxuICAgICAgICAgICdQcmlvciB0byBtZWNoYW5pY2FsIG1vdmFibGUgdHlwZSBzcHJlYWRpbmcgdGhyb3VnaCBmaWZ0ZWVudGgtY2VudHVyeSBFdXJvcGUsIHdyaXRlcnMgZHVwbGljYXRlZCB0ZXh0cyBieSBoYW5kIHNvIGdyYWR1YWxseSB0aGF0IG9uZSB2b2x1bWUgY291bGQgYmUgcHJpY2VkIGxpa2UgYSBtb2Rlc3QgZmFybS4nLFxuICAgICAgICBvdmVybGFwUGVyY2VudDogNjIsXG4gICAgICAgIGRpYWdub3N0aWM6ICdQQVRDSFdSSVRJTkcgXHUwMEI3IE1pcnJvci1pbWFnZSBjbGF1c2Ugb3JkZXIgd2l0aCBzaW1wbGUgd29yZCBzdWJzdGl0dXRpb25zLicsXG4gICAgICAgIHJlY29tbWVuZGVkQXBwcm9hY2g6ICdwYXJhcGhyYXNlJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzItcDEtYScsXG4gICAgICAgICAgICB0ZXh0OiAnQmVjYXVzZSBjb3B5aW5nIHRleHRzIG1hbnVhbGx5IHRvb2sgaW1tZW5zZSBsYWJvciBpbiBlYXJseSBmaWZ0ZWVudGgtY2VudHVyeSBFdXJvcGUsIG93bmluZyBldmVuIG9uZSBib29rIHJpdmFsZWQgdGhlIHByaWNlIG9mIGZhcm1sYW5kIGJlZm9yZSBtb3ZhYmxlIHR5cGUgYXJyaXZlZC4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ3BhcmFwaHJhc2UnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDEwMCxcbiAgICAgICAgICAgIG92ZXJsYXBQZXJjZW50OiAxNSxcbiAgICAgICAgICAgIGxhYmVsOiAnR2VudWluZSBTdHJ1Y3R1cmFsIFBhcmFwaHJhc2UnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdXZWxsIHN0cnVjdHVyZWQhIFlvdSBsZWQgd2l0aCB0aGUgY2F1c2UtYW5kLWVmZmVjdCByZWxhdGlvbnNoaXAgYW5kIGV4cHJlc3NlZCB0aGUgZWNvbm9taWMgY29zdCBpbiBvcmlnaW5hbCB3b3Jkcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMi1wMS1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdCZWZvcmUgbWVjaGFuaWNhbCBtb3ZhYmxlIHR5cGUgdHJhdmVsZWQgYWNyb3NzIGZpZnRlZW50aC1jZW50dXJ5IEV1cm9wZSwgc2NyaWJlcyBjb3BpZWQgYm9va3MgYnkgaGFuZCBzbyBzbG93bHkgdGhhdCBhIHNpbmdsZSB2b2x1bWUgY29zdCBhcyBtdWNoIGFzIGEgdGlueSBmYXJtLicsXG4gICAgICAgICAgICB2ZXJkaWN0OiAncGF0Y2h3cml0ZScsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogMzgsXG4gICAgICAgICAgICBvdmVybGFwUGVyY2VudDogNzYsXG4gICAgICAgICAgICBsYWJlbDogJ1BhdGNod3JpdGluZyAoU3lub255bSBTd2FwKScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RvbyBjbG9zZSB0byB0aGUgb3JpZ2luYWwgc3ludGF4IGFuZCBwaHJhc2luZyAoXCJCZWZvcmUuLi4gYWNyb3NzIGZpZnRlZW50aC1jZW50dXJ5IEV1cm9wZSwgc2NyaWJlcyBjb3BpZWQuLi5cIikuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzItcDEtYycsXG4gICAgICAgICAgICB0ZXh0OiAnU2NyaWJlcyBjb3BpZWQgbWFudXNjcmlwdHMgYnkgaGFuZCBzbyBzbG93bHkgdGhhdCBhIHNpbmdsZSBib29rIGNvdWxkIGNvc3QgYXMgbXVjaCBhcyBhIHNtYWxsIGZhcm0uJyxcbiAgICAgICAgICAgIHZlcmRpY3Q6ICdsaWZ0JyxcbiAgICAgICAgICAgIGludGVncml0eURlbHRhOiAxNSxcbiAgICAgICAgICAgIG92ZXJsYXBQZXJjZW50OiA5MixcbiAgICAgICAgICAgIGxhYmVsOiAnV29yZC1mb3ItV29yZCBMaWZ0JyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRXhhY3Qgc291cmNlIHRleHQgbGlmdGVkIHdpdGhvdXQgcXVvdGF0aW9uIG1hcmtzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MyLXAxLWQnLFxuICAgICAgICAgICAgdGV4dDogJ0ZpZnRlZW50aC1jZW50dXJ5IGZhcm1lcnMgcmVmdXNlZCB0byBzZWxsIGxhbmQgdW5sZXNzIGJ1eWVycyBwYWlkIHRoZW0gaW4gaGFuZC1jb3BpZWQgRXVyb3BlYW4gbWFudXNjcmlwdHMuJyxcbiAgICAgICAgICAgIHZlcmRpY3Q6ICdkaXN0b3J0ZWQnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDIwLFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDEyLFxuICAgICAgICAgICAgbGFiZWw6ICdEaXN0b3J0ZWQgTWVhbmluZycsXG4gICAgICAgICAgICBmZWVkYmFjazogJ01pc3JlYWRzIHRoZSBjb21wYXJpc29uOiB0aGUgc291cmNlIGNvbXBhcmVzIHRoZSBjb3N0IG9mIGEgYm9vayB0byBhIGZhcm0sIG5vdCBob3cgbGFuZCB3YXMgcHVyY2hhc2VkLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY2l0YXRpb25zOiBbXG4gICAgICAgICAgeyBpZDogJ2MyLXAxLWNpdDEnLCB0ZXh0OiAnKE9rYWZvciwgMjAxOSwgcC4gODIpJywgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgICAgICAgeyBpZDogJ2MyLXAxLWNpdDInLCB0ZXh0OiAnKE9rYWZvciwgMjAyMSwgcC4gODIpJywgaXNDb3JyZWN0OiBmYWxzZSwgZXJyb3JSZWFzb246ICdXcm9uZyB5ZWFyOiBPa2Fmb3JcdTIwMTlzIGFydGljbGUgd2FzIHB1Ymxpc2hlZCBpbiAyMDE5LicgfSxcbiAgICAgICAgICB7IGlkOiAnYzItcDEtY2l0MycsIHRleHQ6ICcoT2thZm9yLCBwLiA4MiknLCBpc0NvcnJlY3Q6IGZhbHNlLCBlcnJvclJlYXNvbjogJ01pc3NpbmcgcHVibGljYXRpb24geWVhciAoMjAxOSkgaW4gdGhlIHBhcmVudGhldGljYWwgY2l0YXRpb24uJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMi1wMicsXG4gICAgICAgIHNvdXJjZVNlbnRlbmNlSWQ6ICdzMicsXG4gICAgICAgIGZsYWdLaW5kOiAnbGlmdCcsXG4gICAgICAgIG9yaWdpbmFsRHJhZnRUZXh0OlxuICAgICAgICAgICdXb3Jrc2hvcHMgdXNlZCByZXVzYWJsZSBtZXRhbCBsZXR0ZXJzIGFuZCB0dXJuZWQgcHJpbnRlZCBib29rcyBpbnRvIHRoZSBmaXJzdCB0cnVlIGVuZ2luZSBvZiBtYXNzIGRlYmF0ZS4nLFxuICAgICAgICBvdmVybGFwUGVyY2VudDogODQsXG4gICAgICAgIGRpYWdub3N0aWM6ICdVTlFVT1RFRCBESVJFQ1QgUEhSQVNFIFx1MDBCNyBEaXN0aW5jdGl2ZSBwaHJhc2UgbGlmdGVkIHZlcmJhdGltIHdpdGhvdXQgcXVvdGF0aW9uIG1hcmtzLicsXG4gICAgICAgIHJlY29tbWVuZGVkQXBwcm9hY2g6ICdxdW90ZScsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MyLXAyLWEnLFxuICAgICAgICAgICAgdGV4dDogJ1VzaW5nIGludGVyY2hhbmdlYWJsZSBtZXRhbCB0eXBlIGxvY2tlZCBpbiBmcmFtZXMsIGVhcmx5IHByaW50ZXJzIGNyZWF0ZWQgd2hhdCBPa2Fmb3IgZGVzY3JpYmVzIGFzIFwidGhlIGZpcnN0IHRydWUgZW5naW5lIG9mIG1hc3MgZGViYXRlLlwiJyxcbiAgICAgICAgICAgIHZlcmRpY3Q6ICdxdW90ZScsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogMTAwLFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDE4LFxuICAgICAgICAgICAgbGFiZWw6ICdQcm9wZXJseSBJbnRlZ3JhdGVkIERpcmVjdCBRdW90ZScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1Nwb3Qgb24hIFlvdSBmcmFtZWQgdGhlIHZpdmlkIHBocmFzZSB3aXRoIHF1b3RhdGlvbiBtYXJrcywgY3JlZGl0ZWQgdGhlIGF1dGhvciwgYW5kIHBhcmFwaHJhc2VkIHRoZSBzdXJyb3VuZGluZyBjb250ZXh0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MyLXAyLWInLFxuICAgICAgICAgICAgdGV4dDogJ0J5IG1vbGRpbmcgcmV1c2FibGUgbWV0YWwgbGV0dGVycyBhbmQgc2VjdXJpbmcgdGhlbSBpbiB3b29kZW4gZnJhbWVzLCBzaG9wcyB0dXJuZWQgYm9va3MgaW50byB0aGUgZmlyc3QgZ2VudWluZSBtb3RvciBvZiBwdWJsaWMgYXJndW1lbnQuJyxcbiAgICAgICAgICAgIHZlcmRpY3Q6ICdwYXRjaHdyaXRlJyxcbiAgICAgICAgICAgIGludGVncml0eURlbHRhOiA0NSxcbiAgICAgICAgICAgIG92ZXJsYXBQZXJjZW50OiA2NCxcbiAgICAgICAgICAgIGxhYmVsOiAnUGF0Y2h3cml0aW5nIChTeW5vbnltIFN3YXApJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ2x1bmt5IHN5bm9ueW0gc3dhcCAoXCJlbmdpbmVcIiAtPiBcIm1vdG9yXCIsIFwiZGViYXRlXCIgLT4gXCJhcmd1bWVudFwiKSB0aGF0IGtlZXBzIHRoZSBleGFjdCBzb3VyY2Ugc3RydWN0dXJlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MyLXAyLWMnLFxuICAgICAgICAgICAgdGV4dDogJ0J5IGNhc3RpbmcgcmV1c2FibGUgbWV0YWwgbGV0dGVycyBhbmQgbG9ja2luZyB0aGVtIGludG8gd29vZGVuIGZyYW1lcywgd29ya3Nob3BzIHR1cm5lZCBib29rcyBpbnRvIHRoZSBmaXJzdCB0cnVlIGVuZ2luZSBvZiBtYXNzIGRlYmF0ZS4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ2xpZnQnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDEwLFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDk1LFxuICAgICAgICAgICAgbGFiZWw6ICdXb3JkLWZvci1Xb3JkIExpZnQnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDb3BpZXMgbmVhcmx5IHRoZSB3aG9sZSBzZW50ZW5jZSB2ZXJiYXRpbSB3aXRob3V0IHF1b3RhdGlvbiBtYXJrcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMi1wMi1kJyxcbiAgICAgICAgICAgIHRleHQ6ICdNZXRhbCBwcmludGluZyBmcmFtZXMgYmFubmVkIHB1YmxpYyBkZWJhdGUgYnkgbG9ja2luZyB3b29kZW4gYm9va3MgaW5zaWRlIGZpZnRlZW50aC1jZW50dXJ5IHdvcmtzaG9wcy4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ2Rpc3RvcnRlZCcsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogMTUsXG4gICAgICAgICAgICBvdmVybGFwUGVyY2VudDogMTQsXG4gICAgICAgICAgICBsYWJlbDogJ0Rpc3RvcnRlZCBNZWFuaW5nJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ29udHJhZGljdHMgdGhlIHNvdXJjZTogcHJpbnRpbmcgZXhwYW5kZWQgbWFzcyBkZWJhdGUgcmF0aGVyIHRoYW4gYmFubmluZyBpdC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNpdGF0aW9uczogW1xuICAgICAgICAgIHsgaWQ6ICdjMi1wMi1jaXQxJywgdGV4dDogJyhPa2Fmb3IsIDIwMTksIHAuIDI4KScsIGlzQ29ycmVjdDogZmFsc2UsIGVycm9yUmVhc29uOiAnSW5jb3JyZWN0IHBhZ2UgbnVtYmVyIChzb3VyY2UgaXMgcC4gODIsIG5vdCBwLiAyOCkuJyB9LFxuICAgICAgICAgIHsgaWQ6ICdjMi1wMi1jaXQyJywgdGV4dDogJyhPa2Fmb3IsIDIwMTksIHAuIDgyKScsIGlzQ29ycmVjdDogdHJ1ZSB9LFxuICAgICAgICAgIHsgaWQ6ICdjMi1wMi1jaXQzJywgdGV4dDogJyhJbmssIExlYWQsIDIwMTkpJywgaXNDb3JyZWN0OiBmYWxzZSwgZXJyb3JSZWFzb246ICdDaXRlIHRoZSBhdXRob3JcdTIwMTlzIHN1cm5hbWUgKE9rYWZvcikgYW5kIHBhZ2UgbnVtYmVyLCBub3QgdGhlIHRpdGxlLicgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZS0zLWV4b3BsYW5ldHMnLFxuICAgIGNhc2VOdW1iZXI6IDMsXG4gICAgZGlzY2lwbGluZTogJ0FTVFJPTk9NWScsXG4gICAgdG9waWM6ICdEZXRlY3RpbmcgRGlzdGFudCBFeG9wbGFuZXRzJyxcbiAgICBkaWZmaWN1bHR5OiAnTGV2ZWwgMycsXG4gICAgYnJpZWY6ICdOYXZpZ2F0ZSB0ZWNobmljYWwgYXN0cm9ub215IGphcmdvbiBieSByZXN0cnVjdHVyaW5nIGNvbmNlcHRzIGNsZWFubHkgaW5zdGVhZCBvZiBzd2FwcGluZyB0ZWNobmljYWwgdGVybXMuJyxcbiAgICBzb3VyY2U6IHtcbiAgICAgIGF1dGhvcjogJ1BhdGVsJyxcbiAgICAgIHllYXI6IDIwMjMsXG4gICAgICBwYWdlOiA1NyxcbiAgICAgIHRpdGxlOiAnU2hhZG93cyBBY3Jvc3MgU3RhcmxpZ2h0JyxcbiAgICAgIHB1YmxpY2F0aW9uOiAnQXN0cm9waHlzaWNzIFRvZGF5JyxcbiAgICB9LFxuICAgIHNvdXJjZVNlbnRlbmNlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3MxJyxcbiAgICAgICAgdGV4dDogJ0JlY2F1c2UgZGlzdGFudCBwbGFuZXRzIGFyZSBkd2FyZmVkIGJ5IHRoZSBnbGFyZSBvZiB0aGVpciBob3N0IHN0YXJzLCBhc3Ryb25vbWVycyByYXJlbHkgcGhvdG9ncmFwaCB0aGVtIGRpcmVjdGx5IGFuZCBpbnN0ZWFkIHRyYWNrIHN1YnRsZSBkaXBzIGluIHN0YXJsaWdodCBjYWxsZWQgdHJhbnNpdHMuJyxcbiAgICAgICAga2V5Q29uY2VwdDogJ1RyYW5zaXQgbWV0aG9kIG1lYXN1cmVzIHN0YXJsaWdodCBkaXBzIHJhdGhlciB0aGFuIGRpcmVjdCBwaG90b3MnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMicsXG4gICAgICAgIHRleHQ6ICdBIGRlZXBlciBkcm9wIGluIGJyaWdodG5lc3MgcmV2ZWFscyBhIGxhcmdlciBwbGFuZXRhcnkgcmFkaXVzLCB3aGlsZSB0aGUgaW50ZXJ2YWwgYmV0d2VlbiByZXBlYXRpbmcgZGlwcyBhbGxvd3Mgc2NpZW50aXN0cyB0byBjYWxjdWxhdGUgdGhlIHdvcmxkXHUyMDE5cyBvcmJpdGFsIHBlcmlvZC4nLFxuICAgICAgICBrZXlDb25jZXB0OiAnRGlwIGRlcHRoID0gcGxhbmV0IHNpemU7IGRpcCB0aW1pbmcgPSBvcmJpdGFsIHBlcmlvZCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MzJyxcbiAgICAgICAgdGV4dDogJ1NwYWNlIHRlbGVzY29wZXMgbXVzdCBzdGFyZSBhdCB0aG91c2FuZHMgb2Ygc3RhcnMgc2ltdWx0YW5lb3VzbHkgYmVjYXVzZSBhIHRyYW5zaXQgaXMgdmlzaWJsZSBvbmx5IHdoZW4gYSBwbGFuZXRcdTIwMTlzIG9yYml0IGFsaWducyBlZGdlLW9uIHdpdGggRWFydGhcdTIwMTlzIGxpbmUgb2Ygc2lnaHQuJyxcbiAgICAgICAga2V5Q29uY2VwdDogJ0VkZ2Utb24gYWxpZ25tZW50IGlzIHJhcmUsIHJlcXVpcmluZyB3aWRlIHN0YXIgbW9uaXRvcmluZycsXG4gICAgICB9LFxuICAgIF0sXG4gICAgZHJhZnRUaXRsZTogJ0hvdyBBc3Ryb25vbWVycyBIdW50IEhpZGRlbiBXb3JsZHMnLFxuICAgIHN0dWRlbnROYW1lOiAnU3R1ZGVudCBEcmFmdCAjMzA3JyxcbiAgICBkcmFmdFNlZ21lbnRzOiBbXG4gICAgICB7IHR5cGU6ICdjbGVhbicsIHRleHQ6ICdGaW5kaW5nIHBsYW5ldHMgYmV5b25kIG91ciBzb2xhciBzeXN0ZW0gcmVxdWlyZXMgY2xldmVyIGluZGlyZWN0IG1lYXN1cmVtZW50cy4gJyB9LFxuICAgICAgeyB0eXBlOiAnZmxhZ2dlZCcsIHBhc3NhZ2VJZDogJ2MzLXAxJyB9LFxuICAgICAgeyB0eXBlOiAnY2xlYW4nLCB0ZXh0OiAnIE9uY2UgYSB0cmFuc2l0IGN1cnZlIGlzIHJlY29yZGVkLCBldmVyeSBkZXRhaWwgb2YgdGhlIHNoYWRvdyBjYXJyaWVzIGNsdWVzLiAnIH0sXG4gICAgICB7IHR5cGU6ICdmbGFnZ2VkJywgcGFzc2FnZUlkOiAnYzMtcDInIH0sXG4gICAgICB7IHR5cGU6ICdjbGVhbicsIHRleHQ6ICcgRXZlbiB3aXRoIHNlbnNpdGl2ZSBpbnN0cnVtZW50cywgZ2VvbWV0cnkgbWFrZXMgZGlzY292ZXJ5IGNoYWxsZW5naW5nLiAnIH0sXG4gICAgICB7IHR5cGU6ICdmbGFnZ2VkJywgcGFzc2FnZUlkOiAnYzMtcDMnIH0sXG4gICAgXSxcbiAgICBwYXNzYWdlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MzLXAxJyxcbiAgICAgICAgc291cmNlU2VudGVuY2VJZDogJ3MxJyxcbiAgICAgICAgZmxhZ0tpbmQ6ICdsaWZ0JyxcbiAgICAgICAgb3JpZ2luYWxEcmFmdFRleHQ6XG4gICAgICAgICAgJ0FzdHJvbm9tZXJzIHJhcmVseSBwaG90b2dyYXBoIHRoZW0gZGlyZWN0bHkgYW5kIGluc3RlYWQgdHJhY2sgc3VidGxlIGRpcHMgaW4gc3RhcmxpZ2h0IGNhbGxlZCB0cmFuc2l0cy4nLFxuICAgICAgICBvdmVybGFwUGVyY2VudDogOTEsXG4gICAgICAgIGRpYWdub3N0aWM6ICdXT1JELUZPUi1XT1JEIExJRlQgXHUwMEI3IENvcGllZCBleGFjdCBtYWluIGNsYXVzZSB3aXRob3V0IHF1b3RhdGlvbiBtYXJrcy4nLFxuICAgICAgICByZWNvbW1lbmRlZEFwcHJvYWNoOiAncGFyYXBocmFzZScsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MzLXAxLWEnLFxuICAgICAgICAgICAgdGV4dDogJ1NpbmNlIGludGVuc2Ugc3RhcmxpZ2h0IGhpZGVzIG5lYXJieSB3b3JsZHMgZnJvbSBkaXJlY3QgaW1hZ2luZywgcmVzZWFyY2hlcnMgZGV0ZWN0IGV4b3BsYW5ldHMgYnkgd2F0Y2hpbmcgZm9yIHRpbnksIHBlcmlvZGljIGRpbW1pbmcgZXZlbnRzIGtub3duIGFzIHRyYW5zaXRzLicsXG4gICAgICAgICAgICB2ZXJkaWN0OiAncGFyYXBocmFzZScsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogMTAwLFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDE2LFxuICAgICAgICAgICAgbGFiZWw6ICdHZW51aW5lIFN0cnVjdHVyYWwgUGFyYXBocmFzZScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0NyaXNwIHJld3JpdGU6IGtlZXBzIGVzc2VudGlhbCBkb21haW4gdGVybXMgKFwidHJhbnNpdHNcIiwgXCJleG9wbGFuZXRzXCIpIHdoaWxlIHJlYnVpbGRpbmcgdGhlIHNlbnRlbmNlIGZyb20gc2NyYXRjaC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMy1wMS1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdCZWNhdXNlIGZhcmF3YXkgd29ybGRzIGFyZSBvdmVyd2hlbG1lZCBieSB0aGUgZ2xhcmUgb2YgdGhlaXIgcGFyZW50IHN0YXJzLCBzY2llbnRpc3RzIHNlbGRvbSBwaWN0dXJlIHRoZW0gZGlyZWN0bHkgYW5kIGluc3RlYWQgZm9sbG93IHNsaWdodCBkcm9wcyBpbiBzdGFybGlnaHQgY2FsbGVkIHRyYW5zaXRzLicsXG4gICAgICAgICAgICB2ZXJkaWN0OiAncGF0Y2h3cml0ZScsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogNDIsXG4gICAgICAgICAgICBvdmVybGFwUGVyY2VudDogNjYsXG4gICAgICAgICAgICBsYWJlbDogJ1BhdGNod3JpdGluZyAoU3lub255bSBTd2FwKScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0ZvbGxvd3MgdGhlIGV4YWN0IHRlbXBsYXRlIG9mIHRoZSBzb3VyY2UgKFwiQmVjYXVzZS4uLiBhcmUgW3ZlcmJdIGJ5IHRoZSBnbGFyZSBvZi4uLiBpbnN0ZWFkIFt2ZXJiXSBzbGlnaHQgZHJvcHMuLi5cIikuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzMtcDEtYycsXG4gICAgICAgICAgICB0ZXh0OiAnQmVjYXVzZSBkaXN0YW50IHBsYW5ldHMgYXJlIGR3YXJmZWQgYnkgdGhlIGdsYXJlIG9mIHRoZWlyIGhvc3Qgc3RhcnMsIGFzdHJvbm9tZXJzIHJhcmVseSBwaG90b2dyYXBoIHRoZW0gZGlyZWN0bHkuJyxcbiAgICAgICAgICAgIHZlcmRpY3Q6ICdsaWZ0JyxcbiAgICAgICAgICAgIGludGVncml0eURlbHRhOiAxNSxcbiAgICAgICAgICAgIG92ZXJsYXBQZXJjZW50OiA5NCxcbiAgICAgICAgICAgIGxhYmVsOiAnV29yZC1mb3ItV29yZCBMaWZ0JyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRGlyZWN0IGNvcHkgb2YgdGhlIGZpcnN0IGhhbGYgb2YgdGhlIHNvdXJjZSBzZW50ZW5jZSB3aXRob3V0IHF1b3RhdGlvbiBtYXJrcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMy1wMS1kJyxcbiAgICAgICAgICAgIHRleHQ6ICdBc3Ryb25vbWVycyBlYXNpbHkgc25hcCBjbGVhciBwaG90b2dyYXBocyBvZiBleG9wbGFuZXRzIHdoZW5ldmVyIGhvc3Qgc3RhcnMgYnJpZWZseSBzd2l0Y2ggb2ZmIHRoZWlyIGdsYXJlLicsXG4gICAgICAgICAgICB2ZXJkaWN0OiAnZGlzdG9ydGVkJyxcbiAgICAgICAgICAgIGludGVncml0eURlbHRhOiAyMCxcbiAgICAgICAgICAgIG92ZXJsYXBQZXJjZW50OiAxMixcbiAgICAgICAgICAgIGxhYmVsOiAnRGlzdG9ydGVkIE1lYW5pbmcnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdJbmFjY3VyYXRlOiBzdGFycyBkbyBub3Qgc3dpdGNoIG9mZjsgcGxhbmV0cyBibG9jayBhIHRpbnkgZnJhY3Rpb24gb2YgbGlnaHQgZHVyaW5nIHRyYW5zaXRzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY2l0YXRpb25zOiBbXG4gICAgICAgICAgeyBpZDogJ2MzLXAxLWNpdDEnLCB0ZXh0OiAnKFBhdGVsLCAyMDIzLCBwLiA1NyknLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICB7IGlkOiAnYzMtcDEtY2l0MicsIHRleHQ6ICcoUGF0ZWwsIDIwMjMsIHAuIDc1KScsIGlzQ29ycmVjdDogZmFsc2UsIGVycm9yUmVhc29uOiAnV3JvbmcgcGFnZSBudW1iZXI6IHRoZSBzb3VyY2UgcGFzc2FnZSBpcyBvbiBwLiA1Ny4nIH0sXG4gICAgICAgICAgeyBpZDogJ2MzLXAxLWNpdDMnLCB0ZXh0OiAnKFBhdGVsLCAyMDIwLCBwLiA1NyknLCBpc0NvcnJlY3Q6IGZhbHNlLCBlcnJvclJlYXNvbjogJ1dyb25nIHllYXI6IFBhdGVsIHB1Ymxpc2hlZCB0aGlzIGluIDIwMjMuJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMy1wMicsXG4gICAgICAgIHNvdXJjZVNlbnRlbmNlSWQ6ICdzMicsXG4gICAgICAgIGZsYWdLaW5kOiAncGF0Y2h3cml0ZScsXG4gICAgICAgIG9yaWdpbmFsRHJhZnRUZXh0OlxuICAgICAgICAgICdBIGJpZ2dlciBkZWNyZWFzZSBpbiBsaWdodCBzaG93cyBhIHdpZGVyIHBsYW5ldGFyeSBzaXplLCB3aGlsZSB0aGUgZ2FwIGJldHdlZW4gcmVjdXJyaW5nIGRyb3BzIGxldHMgYXN0cm9ub21lcnMgZGV0ZXJtaW5lIHRoZSBwbGFuZXRcdTIwMTlzIG9yYml0YWwgbGVuZ3RoLicsXG4gICAgICAgIG92ZXJsYXBQZXJjZW50OiA2NSxcbiAgICAgICAgZGlhZ25vc3RpYzogJ1BBVENIV1JJVElORyBcdTAwQjcgUGFyYWxsZWwgdHdvLWNsYXVzZSBzdHJ1Y3R1cmUgY29waWVkIHdpdGggdGhlc2F1cnVzIHJlcGxhY2VtZW50cy4nLFxuICAgICAgICByZWNvbW1lbmRlZEFwcHJvYWNoOiAncGFyYXBocmFzZScsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MzLXAyLWEnLFxuICAgICAgICAgICAgdGV4dDogJ1NjaWVudGlzdHMgZGVkdWNlIHR3byBrZXkgdHJhaXRzIGZyb20gYSBsaWdodCBjdXJ2ZTogaG93IG9mdGVuIHRoZSBkaW1taW5nIHJlcGVhdHMgaW5kaWNhdGVzIHRoZSBsZW5ndGggb2YgYSBwbGFuZXRcdTIwMTlzIHllYXIsIGFuZCBob3cgbXVjaCBsaWdodCBkaXNhcHBlYXJzIHJlZmxlY3RzIHRoZSBwbGFuZXRcdTIwMTlzIHdpZHRoLicsXG4gICAgICAgICAgICB2ZXJkaWN0OiAncGFyYXBocmFzZScsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogMTAwLFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDE0LFxuICAgICAgICAgICAgbGFiZWw6ICdHZW51aW5lIFN0cnVjdHVyYWwgUGFyYXBocmFzZScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0dyZWF0IGNvbmNlcHR1YWwgcmVzdHJ1Y3R1cmluZyEgWW91IGZsaXBwZWQgdGhlIG9yZGVyIG9mIHRoZSB0d28gZmFjdHMgYW5kIGV4cGxhaW5lZCB0aGVtIGNsZWFybHkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzMtcDItYicsXG4gICAgICAgICAgICB0ZXh0OiAnQSBkZWVwZXIgZmFsbCBpbiBpbGx1bWluYXRpb24gcmV2ZWFscyBhIGxhcmdlciBwbGFuZXRhcnkgZGlhbWV0ZXIsIHdoaWxlIHRoZSBzcGFjaW5nIGJldHdlZW4gcmVwZWF0aW5nIGRpcHMgaGVscHMgcmVzZWFyY2hlcnMgY29tcHV0ZSB0aGUgd29ybGRcdTIwMTlzIG9yYml0YWwgcGVyaW9kLicsXG4gICAgICAgICAgICB2ZXJkaWN0OiAncGF0Y2h3cml0ZScsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogNDAsXG4gICAgICAgICAgICBvdmVybGFwUGVyY2VudDogNzAsXG4gICAgICAgICAgICBsYWJlbDogJ1BhdGNod3JpdGluZyAoU3lub255bSBTd2FwKScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1NhbWUgXCJBIGRlZXBlciBYIHJldmVhbHMgWSwgd2hpbGUgdGhlIFogYmV0d2VlbiByZXBlYXRpbmcgZGlwcy4uLlwiIGZyYW1lIGFzIHRoZSBvcmlnaW5hbC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMy1wMi1jJyxcbiAgICAgICAgICAgIHRleHQ6ICdBIGRlZXBlciBkcm9wIGluIGJyaWdodG5lc3MgcmV2ZWFscyBhIGxhcmdlciBwbGFuZXRhcnkgcmFkaXVzLCB3aGlsZSB0aGUgaW50ZXJ2YWwgYmV0d2VlbiByZXBlYXRpbmcgZGlwcyBhbGxvd3Mgc2NpZW50aXN0cyB0byBjYWxjdWxhdGUgdGhlIHdvcmxkXHUyMDE5cyBvcmJpdGFsIHBlcmlvZC4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ2xpZnQnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDEwLFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDEwMCxcbiAgICAgICAgICAgIGxhYmVsOiAnV29yZC1mb3ItV29yZCBMaWZ0JyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ29waWVkIHdvcmQgZm9yIHdvcmQgZnJvbSBQYXRlbCB3aXRob3V0IHF1b3RhdGlvbiBtYXJrcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMy1wMi1kJyxcbiAgICAgICAgICAgIHRleHQ6ICdBIGJyaWdodGVyIHN0YXIgZmxhcmUgcHJvdmVzIGEgcGxhbmV0IGlzIHRpbnksIHdoaWxlIHJhbmRvbSBnYXBzIHNob3cgdGhlIHBsYW5ldCBoYXMgc3RvcHBlZCBvcmJpdGluZy4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ2Rpc3RvcnRlZCcsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogMTUsXG4gICAgICAgICAgICBvdmVybGFwUGVyY2VudDogMTAsXG4gICAgICAgICAgICBsYWJlbDogJ0Rpc3RvcnRlZCBNZWFuaW5nJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRGlzdG9ydHMgYm90aCBtZWFzdXJlbWVudHM6IHRyYW5zaXRzIGFyZSByZWd1bGFyIGRpcHMgaW4gYnJpZ2h0bmVzcywgbm90IGZsYXJlcyBvciBoYWx0ZWQgb3JiaXRzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY2l0YXRpb25zOiBbXG4gICAgICAgICAgeyBpZDogJ2MzLXAyLWNpdDEnLCB0ZXh0OiAnKEFzdHJvcGh5c2ljcyBUb2RheSwgMjAyMyknLCBpc0NvcnJlY3Q6IGZhbHNlLCBlcnJvclJlYXNvbjogJ0NpdGUgYXV0aG9yIFBhdGVsIGFuZCBwYWdlIDU3IHJhdGhlciB0aGFuIHRoZSBtYWdhemluZSB0aXRsZS4nIH0sXG4gICAgICAgICAgeyBpZDogJ2MzLXAyLWNpdDInLCB0ZXh0OiAnKFBhdGVsLCAyMDIzLCBwLiA1NyknLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICB7IGlkOiAnYzMtcDItY2l0MycsIHRleHQ6ICcoUGF0ZWwsIHAuIDU3KScsIGlzQ29ycmVjdDogZmFsc2UsIGVycm9yUmVhc29uOiAnTWlzc2luZyB0aGUgcHVibGljYXRpb24geWVhciAoMjAyMykuJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMy1wMycsXG4gICAgICAgIHNvdXJjZVNlbnRlbmNlSWQ6ICdzMycsXG4gICAgICAgIGZsYWdLaW5kOiAncGF0Y2h3cml0ZScsXG4gICAgICAgIG9yaWdpbmFsRHJhZnRUZXh0OlxuICAgICAgICAgICdPcmJpdGFsIG9ic2VydmF0b3JpZXMgbXVzdCB3YXRjaCB0aG91c2FuZHMgb2Ygc3VucyBhdCBvbmNlIGJlY2F1c2UgYSBjcm9zc2luZyBpcyBzZWVuIG9ubHkgd2hlbiBhIHdvcmxkXHUyMDE5cyBwYXRoIGxpbmVzIHVwIGVkZ2Utb24gd2l0aCBFYXJ0aFx1MjAxOXMgdmlld3BvaW50LicsXG4gICAgICAgIG92ZXJsYXBQZXJjZW50OiA2NyxcbiAgICAgICAgZGlhZ25vc3RpYzogJ1BBVENIV1JJVElORyBcdTAwQjcgRXhhY3Qgc3ludGF4IGNvcGllZCAoXCJtdXN0IFt2ZXJiXS4uLiBiZWNhdXNlLi4uIG9ubHkgd2hlbi4uLlwiKS4nLFxuICAgICAgICByZWNvbW1lbmRlZEFwcHJvYWNoOiAncGFyYXBocmFzZScsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MzLXAzLWEnLFxuICAgICAgICAgICAgdGV4dDogJ0JlY2F1c2UgRWFydGggbXVzdCBzaXQgZGlyZWN0bHkgaW4gdGhlIHBsYW5lIG9mIGEgcGxhbmV0XHUyMDE5cyBvcmJpdCB0byB3aXRuZXNzIGEgdHJhbnNpdCwgdGVsZXNjb3BlcyBzdXJ2ZXkgdmFzdCBmaWVsZHMgb2Ygc3RhcnMgYXQgb25jZSB0byBpbXByb3ZlIHRoZSBvZGRzIG9mIGNhdGNoaW5nIG9uZS4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ3BhcmFwaHJhc2UnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDEwMCxcbiAgICAgICAgICAgIG92ZXJsYXBQZXJjZW50OiAxNyxcbiAgICAgICAgICAgIGxhYmVsOiAnR2VudWluZSBTdHJ1Y3R1cmFsIFBhcmFwaHJhc2UnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDbGVhbiBpbnZlcnNpb24hIFN0YXJ0aW5nIHdpdGggdGhlIGdlb21ldHJpYyBjb25zdHJhaW50IGV4cGxhaW5zICp3aHkqIHdpZGUgc3VydmV5cyBhcmUgbmVlZGVkIGluIGZyZXNoIHN5bnRheC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMy1wMy1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdTcGFjZSB0ZWxlc2NvcGVzIG11c3QgbW9uaXRvciB0aG91c2FuZHMgb2Ygc3RhcnMgYXQgdGhlIHNhbWUgdGltZSBiZWNhdXNlIGEgdHJhbnNpdCBpcyBkZXRlY3RhYmxlIG9ubHkgd2hlbiBhIHBsYW5ldFx1MjAxOXMgb3JiaXQgYWxpZ25zIGVkZ2Utb24gd2l0aCBFYXJ0aFx1MjAxOXMgbGluZSBvZiBzaWdodC4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ3BhdGNod3JpdGUnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDM1LFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDgwLFxuICAgICAgICAgICAgbGFiZWw6ICdQYXRjaHdyaXRpbmcgKFN5bm9ueW0gU3dhcCknLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdBbG1vc3QgdmVyYmF0aW0gd2l0aCBvbmx5IHR3byB3b3JkcyBzd2FwcGVkIChcInN0YXJlXCIgLT4gXCJtb25pdG9yXCIsIFwidmlzaWJsZVwiIC0+IFwiZGV0ZWN0YWJsZVwiKS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMy1wMy1jJyxcbiAgICAgICAgICAgIHRleHQ6ICdBIHRyYW5zaXQgaXMgdmlzaWJsZSBvbmx5IHdoZW4gYSBwbGFuZXRcdTIwMTlzIG9yYml0IGFsaWducyBlZGdlLW9uIHdpdGggRWFydGhcdTIwMTlzIGxpbmUgb2Ygc2lnaHQuJyxcbiAgICAgICAgICAgIHZlcmRpY3Q6ICdsaWZ0JyxcbiAgICAgICAgICAgIGludGVncml0eURlbHRhOiAxNSxcbiAgICAgICAgICAgIG92ZXJsYXBQZXJjZW50OiA5NCxcbiAgICAgICAgICAgIGxhYmVsOiAnV29yZC1mb3ItV29yZCBMaWZ0JyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnTGlmdHMgdGhlIGVudGlyZSBzZWNvbmQgY2xhdXNlIHZlcmJhdGltIHdpdGhvdXQgcXVvdGF0aW9uIG1hcmtzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MzLXAzLWQnLFxuICAgICAgICAgICAgdGV4dDogJ1NwYWNlIHRlbGVzY29wZXMgb25seSBleGFtaW5lIG9uZSBzdGFyIHBlciBkZWNhZGUgc28gdGhhdCBwbGFuZXRzIGhhdmUgdGltZSB0byB0aWx0IHRoZWlyIG9yYml0cyB0b3dhcmQgRWFydGguJyxcbiAgICAgICAgICAgIHZlcmRpY3Q6ICdkaXN0b3J0ZWQnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDIwLFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDExLFxuICAgICAgICAgICAgbGFiZWw6ICdEaXN0b3J0ZWQgTWVhbmluZycsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0luY29ycmVjdDogdGVsZXNjb3BlcyBtb25pdG9yIHRob3VzYW5kcyBvZiBzdGFycyBzaW11bHRhbmVvdXNseSBiZWNhdXNlIG9yYml0YWwgYWxpZ25tZW50IGlzIGZpeGVkIGFuZCByYXJlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY2l0YXRpb25zOiBbXG4gICAgICAgICAgeyBpZDogJ2MzLXAzLWNpdDEnLCB0ZXh0OiAnKFBhdGVsLCAyMDIzKScsIGlzQ29ycmVjdDogZmFsc2UsIGVycm9yUmVhc29uOiAnSW5jbHVkZSB0aGUgcGFnZSBudW1iZXIgKHAuIDU3KSBmb3IgdGhpcyBzcGVjaWZpYyBjbGFpbS4nIH0sXG4gICAgICAgICAgeyBpZDogJ2MzLXAzLWNpdDInLCB0ZXh0OiAnKFZhbmNlLCAyMDIzLCBwLiA1NyknLCBpc0NvcnJlY3Q6IGZhbHNlLCBlcnJvclJlYXNvbjogJ1dyb25nIGF1dGhvciEgVGhpcyBzb3VyY2UgaXMgYnkgUGF0ZWwsIG5vdCBWYW5jZS4nIH0sXG4gICAgICAgICAgeyBpZDogJ2MzLXAzLWNpdDMnLCB0ZXh0OiAnKFBhdGVsLCAyMDIzLCBwLiA1NyknLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZS00LW15Y2VsaXVtJyxcbiAgICBjYXNlTnVtYmVyOiA0LFxuICAgIGRpc2NpcGxpbmU6ICdGT1JFU1QgRUNPTE9HWScsXG4gICAgdG9waWM6ICdVbmRlcmdyb3VuZCBNeWNlbGl1bSBOZXR3b3JrcycsXG4gICAgZGlmZmljdWx0eTogJ0xldmVsIDQnLFxuICAgIGJyaWVmOiAnVW5wYWNrIGRlbnNlIGJpb2xvZ2ljYWwgamFyZ29uIChcIm15Y29ycmhpemFsIHN5bWJpb3Npc1wiLCBcImNhcmJvbiBhbGxvY2F0aW9uXCIpIGludG8gY2xlYXIsIGFjY3VyYXRlIHN0dWRlbnQgcHJvc2UuJyxcbiAgICBzb3VyY2U6IHtcbiAgICAgIGF1dGhvcjogJ0xpbicsXG4gICAgICB5ZWFyOiAyMDIyLFxuICAgICAgcGFnZTogMTEzLFxuICAgICAgdGl0bGU6ICdUaGUgSGlkZGVuIFdlYiBCZW5lYXRoIHRoZSBDYW5vcHknLFxuICAgICAgcHVibGljYXRpb246ICdGb3Jlc3RyeSAmIEVjb2xvZ3kgUXVhcnRlcmx5JyxcbiAgICB9LFxuICAgIHNvdXJjZVNlbnRlbmNlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3MxJyxcbiAgICAgICAgdGV4dDogJ0JlbmVhdGggdGhlIGZvcmVzdCBmbG9vciwgdGhyZWFkbGlrZSBmdW5nYWwgZmlsYW1lbnRzIGtub3duIGFzIG15Y2VsaXVtIGZ1c2Ugd2l0aCB0cmVlIHJvb3RzIGluIGEgbXljb3JyaGl6YWwgc3ltYmlvc2lzLCB0cmFkaW5nIHNvaWwgcGhvc3Bob3J1cyBhbmQgbml0cm9nZW4gZm9yIHBob3Rvc3ludGhldGljIHN1Z2Fycy4nLFxuICAgICAgICBrZXlDb25jZXB0OiAnRnVuZ2kgdHJhZGUgc29pbCBtaW5lcmFscyBmb3IgdHJlZSBzdWdhcnMgdmlhIHJvb3Qgc3ltYmlvc2lzJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczInLFxuICAgICAgICB0ZXh0OiAnSXNvdG9wZS10cmFjaW5nIGV4cGVyaW1lbnRzIGRlbW9uc3RyYXRlIHRoYXQgc2hhZGVkIHNlZWRsaW5ncyBjYW4gcmVjZWl2ZSBzdXJwbHVzIGNhcmJvbiBhbGxvY2F0aW9ucyByb3V0ZWQgdGhyb3VnaCBzaGFyZWQgZnVuZ2FsIGhpZ2h3YXlzIGZyb20gb2xkZXIsIHN1bmxpdCBjYW5vcHkgdHJlZXMuJyxcbiAgICAgICAga2V5Q29uY2VwdDogJ0lzb3RvcGUgdHJhY2luZyBzaG93cyBjYXJib24gbW92aW5nIGZyb20gc3VubGl0IHRyZWVzIHRvIHNoYWRlZCBzZWVkbGluZ3MnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMycsXG4gICAgICAgIHRleHQ6ICdFY29sb2dpc3RzIGNhdXRpb24gYWdhaW5zdCBjYWxsaW5nIHRoaXMgZXhjaGFuZ2UgcHVyZSBhbHRydWlzbSwgbm90aW5nIHRoYXQgZnVuZ2kgYWN0IGFzIFwic2hyZXdkIHN1YnRlcnJhbmVhbiBicm9rZXJzXCIgdGhhdCBkaXJlY3QgbnV0cmllbnRzIHRvd2FyZCB3aGljaGV2ZXIgaG9zdHMgb2ZmZXIgdGhlIHJpY2hlc3Qgc3VnYXIgc3VwcGx5LicsXG4gICAgICAgIGtleUNvbmNlcHQ6ICdGdW5naSBhY3Qgc3RyYXRlZ2ljYWxseSByYXRoZXIgdGhhbiBwdXJlbHkgYWx0cnVpc3RpY2FsbHknLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGRyYWZ0VGl0bGU6ICdIb3cgVHJlZXMgQ29tbXVuaWNhdGUgVW5kZXJncm91bmQnLFxuICAgIHN0dWRlbnROYW1lOiAnU3R1ZGVudCBEcmFmdCAjNDEyJyxcbiAgICBkcmFmdFNlZ21lbnRzOiBbXG4gICAgICB7IHR5cGU6ICdjbGVhbicsIHRleHQ6ICdBIHdvb2RsYW5kIGxvb2tzIGxpa2UgYSBjb2xsZWN0aW9uIG9mIHNlcGFyYXRlIHRydW5rcywgeWV0IHNvaWwgaGlkZXMgYSBidXN0bGluZyBiaW9sb2dpY2FsIG1hcmtldHBsYWNlLiAnIH0sXG4gICAgICB7IHR5cGU6ICdmbGFnZ2VkJywgcGFzc2FnZUlkOiAnYzQtcDEnIH0sXG4gICAgICB7IHR5cGU6ICdjbGVhbicsIHRleHQ6ICcgVGhlc2UgZnVuZ2FsIHRocmVhZHMgbGluayBuZWlnaGJvcmluZyB0cmVlcyBvZiBkaWZmZXJlbnQgYWdlcyB0b2dldGhlci4gJyB9LFxuICAgICAgeyB0eXBlOiAnZmxhZ2dlZCcsIHBhc3NhZ2VJZDogJ2M0LXAyJyB9LFxuICAgICAgeyB0eXBlOiAnY2xlYW4nLCB0ZXh0OiAnIFN0aWxsLCBzY2llbnRpc3RzIHdhcm4gbm90IHRvIHJvbWFudGljaXplIHRoZSBmb3Jlc3QgZmxvb3IgdG9vIHF1aWNrbHkuICcgfSxcbiAgICAgIHsgdHlwZTogJ2ZsYWdnZWQnLCBwYXNzYWdlSWQ6ICdjNC1wMycgfSxcbiAgICBdLFxuICAgIHBhc3NhZ2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzQtcDEnLFxuICAgICAgICBzb3VyY2VTZW50ZW5jZUlkOiAnczEnLFxuICAgICAgICBmbGFnS2luZDogJ3BhdGNod3JpdGUnLFxuICAgICAgICBvcmlnaW5hbERyYWZ0VGV4dDpcbiAgICAgICAgICAnVW5kZXJuZWF0aCB0aGUgd29vZGxhbmQgZ3JvdW5kLCBoYWlybGlrZSBmdW5nYWwgc3RyYW5kcyBjYWxsZWQgbXljZWxpdW0gbWVyZ2Ugd2l0aCB0cmVlIHJvb3RzIGluIGEgbXljb3JyaGl6YWwgcGFydG5lcnNoaXAsIGV4Y2hhbmdpbmcgZGlydCBwaG9zcGhvcnVzIGFuZCBuaXRyb2dlbiBmb3IgcGxhbnQgc3VnYXJzLicsXG4gICAgICAgIG92ZXJsYXBQZXJjZW50OiA2OSxcbiAgICAgICAgZGlhZ25vc3RpYzogJ1BBVENIV1JJVElORyBcdTAwQjcgRGVuc2UgamFyZ29uIGtlcHQgaW4gdGhlIGV4YWN0IHNhbWUgY2xhdXNlIHNlcXVlbmNlIHdpdGggd29yZCBzd2Fwcy4nLFxuICAgICAgICByZWNvbW1lbmRlZEFwcHJvYWNoOiAncGFyYXBocmFzZScsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2M0LXAxLWEnLFxuICAgICAgICAgICAgdGV4dDogJ1RyZWVzIGFuZCB1bmRlcmdyb3VuZCBmdW5naSBmb3JtIGEgbnV0cmllbnQtc3dhcHBpbmcgcGFydG5lcnNoaXA6IHJvb3RzIGZlZWQgbXljZWxpdW0gc3VnYXJzIG1hZGUgZnJvbSBzdW5saWdodCwgd2hpbGUgdGhlIGZ1bmdhbCB0aHJlYWRzIGRlbGl2ZXIgdml0YWwgbWluZXJhbHMgbGlrZSBuaXRyb2dlbiBhbmQgcGhvc3Bob3J1cyBmcm9tIHRoZSBzb2lsLicsXG4gICAgICAgICAgICB2ZXJkaWN0OiAncGFyYXBocmFzZScsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogMTAwLFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDE1LFxuICAgICAgICAgICAgbGFiZWw6ICdHZW51aW5lIFN0cnVjdHVyYWwgUGFyYXBocmFzZScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ01hc3RlcmZ1bCB1bnBhY2tpbmcgb2YgamFyZ29uISBZb3UgdHJhbnNsYXRlZCBcIm15Y29ycmhpemFsIHN5bWJpb3Npc1wiIGludG8gYSBjbGVhciB0d28td2F5IGV4Y2hhbmdlIGluIGZyZXNoIHN0cnVjdHVyZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjNC1wMS1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdCZW5lYXRoIHRoZSBmb3Jlc3QgZWFydGgsIHRocmVhZGxpa2UgZnVuZ2FsIGZpYmVycyBrbm93biBhcyBteWNlbGl1bSBib25kIHdpdGggdHJlZSByb290cyBpbiBhIG15Y29ycmhpemFsIHN5bWJpb3Npcywgc3dhcHBpbmcgc29pbCBwaG9zcGhvcnVzIGFuZCBuaXRyb2dlbiBmb3IgcGhvdG9zeW50aGV0aWMgc3VnYXJzLicsXG4gICAgICAgICAgICB2ZXJkaWN0OiAncGF0Y2h3cml0ZScsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogMzUsXG4gICAgICAgICAgICBvdmVybGFwUGVyY2VudDogNzgsXG4gICAgICAgICAgICBsYWJlbDogJ1BhdGNod3JpdGluZyAoU3lub255bSBTd2FwKScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ01lcmVseSBzd2FwcGVkIFwiZmxvb3JcIiAtPiBcImVhcnRoXCIgYW5kIFwidHJhZGluZ1wiIC0+IFwic3dhcHBpbmdcIiB3aGlsZSBjb3B5aW5nIHRoZSBleGFjdCBncmFtbWF0aWNhbCBmcmFtZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjNC1wMS1jJyxcbiAgICAgICAgICAgIHRleHQ6ICdUaHJlYWRsaWtlIGZ1bmdhbCBmaWxhbWVudHMga25vd24gYXMgbXljZWxpdW0gZnVzZSB3aXRoIHRyZWUgcm9vdHMgaW4gYSBteWNvcnJoaXphbCBzeW1iaW9zaXMsIHRyYWRpbmcgc29pbCBwaG9zcGhvcnVzIGFuZCBuaXRyb2dlbiBmb3IgcGhvdG9zeW50aGV0aWMgc3VnYXJzLicsXG4gICAgICAgICAgICB2ZXJkaWN0OiAnbGlmdCcsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogMTAsXG4gICAgICAgICAgICBvdmVybGFwUGVyY2VudDogOTUsXG4gICAgICAgICAgICBsYWJlbDogJ1dvcmQtZm9yLVdvcmQgTGlmdCcsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0RpcmVjdCBjb3B5IG9mIHRoZSBzb3VyY2Ugc2VudGVuY2Ugd2l0aG91dCBxdW90YXRpb24gbWFya3MuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzQtcDEtZCcsXG4gICAgICAgICAgICB0ZXh0OiAnTXljZWxpdW0gdGhyZWFkcyBjaG9rZSB0cmVlIHJvb3RzIHVuZGVyZ3JvdW5kIHRvIHN0ZWFsIHNvaWwgbml0cm9nZW4gYW5kIGJsb2NrIHN1bmxpZ2h0IGZyb20gcmVhY2hpbmcgdGhlIGNhbm9weS4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ2Rpc3RvcnRlZCcsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogMTUsXG4gICAgICAgICAgICBvdmVybGFwUGVyY2VudDogMTIsXG4gICAgICAgICAgICBsYWJlbDogJ0Rpc3RvcnRlZCBNZWFuaW5nJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnTWlzcmVwcmVzZW50cyB0aGUgc3ltYmlvc2lzIGFzIGhhcm1mdWwgcGFyYXNpdGlzbSByYXRoZXIgdGhhbiBhIG11dHVhbCBtaW5lcmFsLWZvci1zdWdhciB0cmFkZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNpdGF0aW9uczogW1xuICAgICAgICAgIHsgaWQ6ICdjNC1wMS1jaXQxJywgdGV4dDogJyhMaW4sIDIwMjIsIHAuIDExMyknLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICB7IGlkOiAnYzQtcDEtY2l0MicsIHRleHQ6ICcoTGluLCAyMDIyLCBwLiAxMzEpJywgaXNDb3JyZWN0OiBmYWxzZSwgZXJyb3JSZWFzb246ICdUcmFuc3Bvc2VkIGRpZ2l0czogdGhlIHNvdXJjZSBwYWdlIGlzIHAuIDExMywgbm90IHAuIDEzMS4nIH0sXG4gICAgICAgICAgeyBpZDogJ2M0LXAxLWNpdDMnLCB0ZXh0OiAnKExpbiwgMjAyMSwgcC4gMTEzKScsIGlzQ29ycmVjdDogZmFsc2UsIGVycm9yUmVhc29uOiAnV3JvbmcgcHVibGljYXRpb24geWVhciAoc291cmNlIGlzIDIwMjIpLicgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzQtcDInLFxuICAgICAgICBzb3VyY2VTZW50ZW5jZUlkOiAnczInLFxuICAgICAgICBmbGFnS2luZDogJ2xpZnQnLFxuICAgICAgICBvcmlnaW5hbERyYWZ0VGV4dDpcbiAgICAgICAgICAnU2hhZGVkIHNlZWRsaW5ncyBjYW4gcmVjZWl2ZSBzdXJwbHVzIGNhcmJvbiBhbGxvY2F0aW9ucyByb3V0ZWQgdGhyb3VnaCBzaGFyZWQgZnVuZ2FsIGhpZ2h3YXlzIGZyb20gb2xkZXIsIHN1bmxpdCBjYW5vcHkgdHJlZXMuJyxcbiAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDkzLFxuICAgICAgICBkaWFnbm9zdGljOiAnV09SRC1GT1ItV09SRCBMSUZUIFx1MDBCNyBDb3BpZWQgZGVuc2Ugc2NpZW50aWZpYyBjbGF1c2UgdmVyYmF0aW0gd2l0aG91dCBxdW90ZXMuJyxcbiAgICAgICAgcmVjb21tZW5kZWRBcHByb2FjaDogJ3BhcmFwaHJhc2UnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjNC1wMi1hJyxcbiAgICAgICAgICAgIHRleHQ6ICdVc2luZyBjaGVtaWNhbCB0cmFjZXJzLCByZXNlYXJjaGVycyBoYXZlIHRyYWNrZWQgZXh0cmEgY2FyYm9uIHRyYXZlbGluZyBmcm9tIG1hdHVyZSwgc3VuLWRyZW5jaGVkIHRyZWVzIHRocm91Z2ggY29ubmVjdGVkIGZ1bmdpIHRvIHlvdW5nZXIgc2FwbGluZ3MgZ3Jvd2luZyBpbiB0aGUgc2hhZGUuJyxcbiAgICAgICAgICAgIHZlcmRpY3Q6ICdwYXJhcGhyYXNlJyxcbiAgICAgICAgICAgIGludGVncml0eURlbHRhOiAxMDAsXG4gICAgICAgICAgICBvdmVybGFwUGVyY2VudDogMTQsXG4gICAgICAgICAgICBsYWJlbDogJ0dlbnVpbmUgU3RydWN0dXJhbCBQYXJhcGhyYXNlJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRXhjZWxsZW50IGNvbmNlcHR1YWwgcmV3cml0ZSEgWW91IHR1cm5lZCBwYXNzaXZlIGphcmdvbiAoXCJzdXJwbHVzIGNhcmJvbiBhbGxvY2F0aW9ucyByb3V0ZWRcIikgaW50byBjbGVhciwgYWN0aXZlIHBocmFzaW5nLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2M0LXAyLWInLFxuICAgICAgICAgICAgdGV4dDogJ0lzb3RvcGUtdHJhY2tpbmcgdGVzdHMgc2hvdyB0aGF0IGRpbSBzZWVkbGluZ3MgY2FuIG9idGFpbiBleHRyYSBjYXJib24gc3VwcGxpZXMgc2VudCB2aWEgc2hhcmVkIGZ1bmdhbCByb2FkcyBmcm9tIHRhbGxlciwgc3VubGl0IGNhbm9weSB0cmVlcy4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ3BhdGNod3JpdGUnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDQwLFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDY0LFxuICAgICAgICAgICAgbGFiZWw6ICdQYXRjaHdyaXRpbmcgKFN5bm9ueW0gU3dhcCknLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdEaXJlY3Qgd29yZC1mb3Itd29yZCBzbG90IHJlcGxhY2VtZW50IChcImV4cGVyaW1lbnRzXCIgLT4gXCJ0ZXN0c1wiLCBcImhpZ2h3YXlzXCIgLT4gXCJyb2Fkc1wiKSB3aXRob3V0IHJlc3RydWN0dXJpbmcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzQtcDItYycsXG4gICAgICAgICAgICB0ZXh0OiAnSXNvdG9wZS10cmFjaW5nIGV4cGVyaW1lbnRzIGRlbW9uc3RyYXRlIHRoYXQgc2hhZGVkIHNlZWRsaW5ncyBjYW4gcmVjZWl2ZSBzdXJwbHVzIGNhcmJvbiBhbGxvY2F0aW9ucyBmcm9tIG9sZGVyIGNhbm9weSB0cmVlcy4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ2xpZnQnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDE1LFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDg5LFxuICAgICAgICAgICAgbGFiZWw6ICdXb3JkLWZvci1Xb3JkIExpZnQnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdWZXJiYXRpbSBwaHJhc2VzIGxpZnRlZCBkaXJlY3RseSBmcm9tIExpbiB3aXRob3V0IHF1b3RhdGlvbiBtYXJrcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjNC1wMi1kJyxcbiAgICAgICAgICAgIHRleHQ6ICdTaGFkZWQgc2VlZGxpbmdzIHB1bXAgZXh0cmEgc3VubGlnaHQgdXB3YXJkIHRocm91Z2ggZnVuZ2FsIHJvb3RzIHNvIHRoYXQgb2xkZXIgY2Fub3B5IHRyZWVzIGRvIG5vdCBydW4gb3V0IG9mIGNhcmJvbi4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ2Rpc3RvcnRlZCcsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogMTUsXG4gICAgICAgICAgICBvdmVybGFwUGVyY2VudDogMTIsXG4gICAgICAgICAgICBsYWJlbDogJ0Rpc3RvcnRlZCBNZWFuaW5nJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQmFja3dhcmRzIGRpcmVjdGlvbjogc3VubGl0IGNhbm9weSB0cmVlcyBzZW5kIGNhcmJvbiB0byBzaGFkZWQgc2VlZGxpbmdzLCBub3QgdGhlIG90aGVyIHdheSBhcm91bmQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBjaXRhdGlvbnM6IFtcbiAgICAgICAgICB7IGlkOiAnYzQtcDItY2l0MScsIHRleHQ6ICcoTGluLCBwLiAxMTMpJywgaXNDb3JyZWN0OiBmYWxzZSwgZXJyb3JSZWFzb246ICdNaXNzaW5nIHRoZSBwdWJsaWNhdGlvbiB5ZWFyICgyMDIyKS4nIH0sXG4gICAgICAgICAgeyBpZDogJ2M0LXAyLWNpdDInLCB0ZXh0OiAnKExpbiwgMjAyMiwgcC4gMTEzKScsIGlzQ29ycmVjdDogdHJ1ZSB9LFxuICAgICAgICAgIHsgaWQ6ICdjNC1wMi1jaXQzJywgdGV4dDogJyhGb3Jlc3RyeSBRdWFydGVybHksIDIwMjIpJywgaXNDb3JyZWN0OiBmYWxzZSwgZXJyb3JSZWFzb246ICdDaXRlIHRoZSBhdXRob3JcdTIwMTlzIGxhc3QgbmFtZSAoTGluKSBhbmQgcGFnZSBudW1iZXIuJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNC1wMycsXG4gICAgICAgIHNvdXJjZVNlbnRlbmNlSWQ6ICdzMycsXG4gICAgICAgIGZsYWdLaW5kOiAnbGlmdCcsXG4gICAgICAgIG9yaWdpbmFsRHJhZnRUZXh0OlxuICAgICAgICAgICdGdW5naSBhY3QgYXMgc2hyZXdkIHN1YnRlcnJhbmVhbiBicm9rZXJzIHRoYXQgZGlyZWN0IG51dHJpZW50cyB0b3dhcmQgd2hpY2hldmVyIGhvc3RzIG9mZmVyIHRoZSByaWNoZXN0IHN1Z2FyIHN1cHBseS4nLFxuICAgICAgICBvdmVybGFwUGVyY2VudDogOTAsXG4gICAgICAgIGRpYWdub3N0aWM6ICdVTlFVT1RFRCBNRVRBUEhPUiAmIExJRlQgXHUwMEI3IENvcGllZCB2aXZpZCBxdW90ZWQgbWV0YXBob3Igd2l0aG91dCBxdW90YXRpb24gbWFya3MuJyxcbiAgICAgICAgcmVjb21tZW5kZWRBcHByb2FjaDogJ3F1b3RlJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzQtcDMtYScsXG4gICAgICAgICAgICB0ZXh0OiAnUmF0aGVyIHRoYW4gZ2l2aW5nIG51dHJpZW50cyBhd2F5IG91dCBvZiBnZW5lcm9zaXR5LCBmdW5naSBiZWhhdmUgbGlrZSB3aGF0IExpbiBjYWxscyBcInNocmV3ZCBzdWJ0ZXJyYW5lYW4gYnJva2VycyxcIiBmYXZvcmluZyB0cmVlcyB0aGF0IHBheSBiYWNrIHRoZSBtb3N0IHN1Z2FyLicsXG4gICAgICAgICAgICB2ZXJkaWN0OiAncXVvdGUnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDEwMCxcbiAgICAgICAgICAgIG92ZXJsYXBQZXJjZW50OiAxOCxcbiAgICAgICAgICAgIGxhYmVsOiAnUHJvcGVybHkgSW50ZWdyYXRlZCBEaXJlY3QgUXVvdGUnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdTaGFycCBlZGl0b3JpYWwgaW5zdGluY3QhIFlvdSBxdW90ZWQgdGhlIHZpdmlkIG1ldGFwaG9yIGFjY3VyYXRlbHkgaW4gcXVvdGF0aW9uIG1hcmtzIGFuZCBwYXJhcGhyYXNlZCB0aGUgZXhwbGFuYXRpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzQtcDMtYicsXG4gICAgICAgICAgICB0ZXh0OiAnU2NpZW50aXN0cyB3YXJuIGFnYWluc3QgbGFiZWxpbmcgdGhpcyB0cmFkZSBwdXJlIGtpbmRuZXNzLCBvYnNlcnZpbmcgdGhhdCBmdW5naSBzZXJ2ZSBhcyBjbGV2ZXIgdW5kZXJncm91bmQgZGVhbGVycyB0aGF0IHNlbmQgbWluZXJhbHMgdG8gd2hpY2hldmVyIHRyZWVzIHByb3ZpZGUgdGhlIGJpZ2dlc3Qgc3VnYXIgc3VwcGx5LicsXG4gICAgICAgICAgICB2ZXJkaWN0OiAncGF0Y2h3cml0ZScsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogNDIsXG4gICAgICAgICAgICBvdmVybGFwUGVyY2VudDogNjMsXG4gICAgICAgICAgICBsYWJlbDogJ1BhdGNod3JpdGluZyAoU3lub255bSBTd2FwKScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1N3YXBwaW5nIFwic2hyZXdkIHN1YnRlcnJhbmVhbiBicm9rZXJzXCIgLT4gXCJjbGV2ZXIgdW5kZXJncm91bmQgZGVhbGVyc1wiIGluc2lkZSB0aGUgaWRlbnRpY2FsIHNlbnRlbmNlIGZyYW1lIGlzIGNsYXNzaWMgcGF0Y2h3cml0aW5nLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2M0LXAzLWMnLFxuICAgICAgICAgICAgdGV4dDogJ0Vjb2xvZ2lzdHMgY2F1dGlvbiBhZ2FpbnN0IGNhbGxpbmcgdGhpcyBleGNoYW5nZSBwdXJlIGFsdHJ1aXNtLCBub3RpbmcgdGhhdCBmdW5naSBhY3QgYXMgc2hyZXdkIHN1YnRlcnJhbmVhbiBicm9rZXJzLicsXG4gICAgICAgICAgICB2ZXJkaWN0OiAnbGlmdCcsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogMTIsXG4gICAgICAgICAgICBvdmVybGFwUGVyY2VudDogOTQsXG4gICAgICAgICAgICBsYWJlbDogJ1dvcmQtZm9yLVdvcmQgTGlmdCcsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0NvcGllcyB0aGUgYXV0aG9yXHUyMDE5cyBleGFjdCB3b3JkaW5nXHUyMDE0aW5jbHVkaW5nIGEgcXVvdGVkIG1ldGFwaG9yXHUyMDE0d2l0aG91dCBxdW90YXRpb24gbWFya3MuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzQtcDMtZCcsXG4gICAgICAgICAgICB0ZXh0OiAnRWNvbG9naXN0cyBhZ3JlZSB0aGF0IGZ1bmdpIGFyZSBwdXJlbHkgYWx0cnVpc3RpYyBhbmQgaWdub3JlIGhvdyBtdWNoIHN1Z2FyIGEgaG9zdCB0cmVlIGNhbiBwcm9kdWNlLicsXG4gICAgICAgICAgICB2ZXJkaWN0OiAnZGlzdG9ydGVkJyxcbiAgICAgICAgICAgIGludGVncml0eURlbHRhOiAxNSxcbiAgICAgICAgICAgIG92ZXJsYXBQZXJjZW50OiAxMSxcbiAgICAgICAgICAgIGxhYmVsOiAnRGlzdG9ydGVkIE1lYW5pbmcnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdTdGF0ZXMgdGhlIGV4YWN0IG9wcG9zaXRlIG9mIHRoZSBzb3VyY2VcdTIwMTlzIGNhdXRpb24gYWdhaW5zdCBjYWxsaW5nIHRoZSBleGNoYW5nZSBwdXJlIGFsdHJ1aXNtLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY2l0YXRpb25zOiBbXG4gICAgICAgICAgeyBpZDogJ2M0LXAzLWNpdDEnLCB0ZXh0OiAnKExpbiwgMjAyMiknLCBpc0NvcnJlY3Q6IGZhbHNlLCBlcnJvclJlYXNvbjogJ0RpcmVjdCBxdW90ZXMgcmVxdWlyZSB0aGUgZXhhY3QgcGFnZSBudW1iZXIgKHAuIDExMykuJyB9LFxuICAgICAgICAgIHsgaWQ6ICdjNC1wMy1jaXQyJywgdGV4dDogJyhQYXRlbCwgMjAyMiwgcC4gMTEzKScsIGlzQ29ycmVjdDogZmFsc2UsIGVycm9yUmVhc29uOiAnV3JvbmcgYXV0aG9yISBUaGlzIGVjb2xvZ3kgc291cmNlIGlzIGJ5IExpbi4nIH0sXG4gICAgICAgICAgeyBpZDogJ2M0LXAzLWNpdDMnLCB0ZXh0OiAnKExpbiwgMjAyMiwgcC4gMTEzKScsIGlzQ29ycmVjdDogdHJ1ZSB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlLTUtY29uY3JldGUnLFxuICAgIGNhc2VOdW1iZXI6IDUsXG4gICAgZGlzY2lwbGluZTogJ0FOQ0lFTlQgRU5HSU5FRVJJTkcnLFxuICAgIHRvcGljOiAnU2VsZi1IZWFsaW5nIFJvbWFuIENvbmNyZXRlJyxcbiAgICBkaWZmaWN1bHR5OiAnTGV2ZWwgNScsXG4gICAgYnJpZWY6ICdGaW5hbCBNYXN0ZXIgQXVkaXQ6IHRhY2tsZSBtdWx0aS1jbGF1c2UgbWF0ZXJpYWxzIHNjaWVuY2UgcHJvc2UgY29tYmluaW5nIHN0cnVjdHVyYWwgcGFyYXBocmFzaW5nLCBwcmVjaXNpb24gcXVvdGluZywgYW5kIGNpdGF0aW9uIHZlcmlmaWNhdGlvbi4nLFxuICAgIHNvdXJjZToge1xuICAgICAgYXV0aG9yOiAnTW9yZXR0aScsXG4gICAgICB5ZWFyOiAyMDI0LFxuICAgICAgcGFnZTogMjA2LFxuICAgICAgdGl0bGU6ICdDaGVtaXN0cnkgb2YgdGhlIEFuY2llbnQgSGFyYm9ycycsXG4gICAgICBwdWJsaWNhdGlvbjogJ01hdGVyaWFscyAmIEFudGlxdWl0eScsXG4gICAgfSxcbiAgICBzb3VyY2VTZW50ZW5jZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMScsXG4gICAgICAgIHRleHQ6ICdXaGlsZSBtb2Rlcm4gUG9ydGxhbmQgY2VtZW50IG9mdGVuIGRldGVyaW9yYXRlcyBhZnRlciBkZWNhZGVzIG9mIHNhbHR3YXRlciBleHBvc3VyZSwgdHdvLXRob3VzYW5kLXllYXItb2xkIFJvbWFuIHNlYXdhbGxzIHJlbWFpbiBpbnRhY3QgYmVjYXVzZSBidWlsZGVycyBtaXhlZCB2b2xjYW5pYyBhc2ggd2l0aCBxdWlja2xpbWUgYXQgZXh0cmVtZSB0ZW1wZXJhdHVyZXMuJyxcbiAgICAgICAga2V5Q29uY2VwdDogJ0hvdC1taXhlZCBxdWlja2xpbWUgKyB2b2xjYW5pYyBhc2ggZ2l2ZXMgUm9tYW4gc2Vhd2FsbHMgMiwwMDAteWVhciBkdXJhYmlsaXR5JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczInLFxuICAgICAgICB0ZXh0OiAnVGhpcyBob3QtbWl4aW5nIG1ldGhvZCBsZWZ0IHRpbnkgd2hpdGUgbWluZXJhbCBwb2NrZXRzIGNhbGxlZCBsaW1lIGNsYXN0cyBlbWJlZGRlZCB0aHJvdWdob3V0IHRoZSBtb3J0YXIgcmF0aGVyIHRoYW4gZGlzc29sdmluZyB0aGVtIGNvbXBsZXRlbHkuJyxcbiAgICAgICAga2V5Q29uY2VwdDogJ0hvdC1taXhpbmcgcHJlc2VydmVkIHNvbGlkIGxpbWUgY2xhc3RzIGluc2lkZSB0aGUgbW9ydGFyJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczMnLFxuICAgICAgICB0ZXh0OiAnV2hlbmV2ZXIgaGFpcmxpbmUgZnJhY3R1cmVzIGxldCByYWlud2F0ZXIgc2VlcCBpbnNpZGUsIHRoZSBkb3JtYW50IGNsYXN0cyBkaXNzb2x2ZSBhbmQgcmVjcnlzdGFsbGl6ZSBhcyBjYWxjaXVtIGNhcmJvbmF0ZSwgc2VhbGluZyBjcmFja3MgYmVmb3JlIHRoZXkgc3ByZWFkXHUyMDE0YSBtZWNoYW5pc20gZW5naW5lZXJzIHByYWlzZSBhcyBcImJ1aWx0LWluIGNoZW1pY2FsIGFybW9yLlwiJyxcbiAgICAgICAga2V5Q29uY2VwdDogJ1dhdGVyIHRyaWdnZXJzIGxpbWUgY2xhc3RzIHRvIHNlYWwgbWljcm8tY3JhY2tzIChcImJ1aWx0LWluIGNoZW1pY2FsIGFybW9yXCIpJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBkcmFmdFRpdGxlOiAnV2h5IFJvbWFuIFNlYXdhbGxzIE91dGxhc3QgTW9kZXJuIFBpZXJzJyxcbiAgICBzdHVkZW50TmFtZTogJ1N0dWRlbnQgRHJhZnQgIzUwOCcsXG4gICAgZHJhZnRTZWdtZW50czogW1xuICAgICAgeyB0eXBlOiAnY2xlYW4nLCB0ZXh0OiAnQ29hc3RhbCBlbmdpbmVlcnMgaGF2ZSBsb25nIHdvbmRlcmVkIHdoeSBhbmNpZW50IE1lZGl0ZXJyYW5lYW4gcGllcnMgc3RpbGwgc3RhbmQgYWdhaW5zdCBjcmFzaGluZyB3YXZlcy4gJyB9LFxuICAgICAgeyB0eXBlOiAnZmxhZ2dlZCcsIHBhc3NhZ2VJZDogJ2M1LXAxJyB9LFxuICAgICAgeyB0eXBlOiAnY2xlYW4nLCB0ZXh0OiAnIEZvciB5ZWFycywgaGlzdG9yaWFucyBhc3N1bWVkIHNtYWxsIHdoaXRlIGZsZWNrcyBpbiB0aGUgY29uY3JldGUgd2VyZSBzbG9wcHkgd29ya21hbnNoaXAuICcgfSxcbiAgICAgIHsgdHlwZTogJ2ZsYWdnZWQnLCBwYXNzYWdlSWQ6ICdjNS1wMicgfSxcbiAgICAgIHsgdHlwZTogJ2NsZWFuJywgdGV4dDogJyBJbiByZWFsaXR5LCB0aG9zZSBmbGVja3Mgd2VyZSB0aGUgc2VjcmV0IHRvIGNlbnR1cmllcyBvZiByZXNpbGllbmNlLiAnIH0sXG4gICAgICB7IHR5cGU6ICdmbGFnZ2VkJywgcGFzc2FnZUlkOiAnYzUtcDMnIH0sXG4gICAgXSxcbiAgICBwYXNzYWdlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2M1LXAxJyxcbiAgICAgICAgc291cmNlU2VudGVuY2VJZDogJ3MxJyxcbiAgICAgICAgZmxhZ0tpbmQ6ICdwYXRjaHdyaXRlJyxcbiAgICAgICAgb3JpZ2luYWxEcmFmdFRleHQ6XG4gICAgICAgICAgJ0FsdGhvdWdoIHRvZGF5XHUyMDE5cyBQb3J0bGFuZCBjZW1lbnQgZnJlcXVlbnRseSBicmVha3MgZG93biBhZnRlciBkZWNhZGVzIG9mIG9jZWFuLXdhdGVyIGNvbnRhY3QsIHR3by10aG91c2FuZC15ZWFyLW9sZCBSb21hbiBicmVha3dhdGVycyBzdGF5IHdob2xlIGJlY2F1c2UgbWFzb25zIGJsZW5kZWQgdm9sY2FuaWMgYXNoIHdpdGggcXVpY2tsaW1lIGF0IGludGVuc2UgaGVhdC4nLFxuICAgICAgICBvdmVybGFwUGVyY2VudDogNjcsXG4gICAgICAgIGRpYWdub3N0aWM6ICdQQVRDSFdSSVRJTkcgXHUwMEI3IEV4YWN0IGNvbnRyYXN0IHN0cnVjdHVyZSAoXCJXaGlsZS4uLiBiZWNhdXNlLi4uXCIpIHdpdGggc3lub255bSBzd2Fwcy4nLFxuICAgICAgICByZWNvbW1lbmRlZEFwcHJvYWNoOiAncGFyYXBocmFzZScsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2M1LXAxLWEnLFxuICAgICAgICAgICAgdGV4dDogJ1JvbWFuIGJ1aWxkZXJzIGFjaGlldmVkIG11bHRpLW1pbGxlbm5pdW0gc2Vhd2FsbCBkdXJhYmlsaXR5IGJ5IGNvbWJpbmluZyBxdWlja2xpbWUgYW5kIHZvbGNhbmljIGFzaCB1bmRlciBoaWdoIGhlYXQsIGNyZWF0aW5nIGEgbWF0ZXJpYWwgZmFyIG1vcmUgcmVzaXN0YW50IHRvIHNlYXdhdGVyIHRoYW4gY29udGVtcG9yYXJ5IFBvcnRsYW5kIGNlbWVudC4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ3BhcmFwaHJhc2UnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDEwMCxcbiAgICAgICAgICAgIG92ZXJsYXBQZXJjZW50OiAxNixcbiAgICAgICAgICAgIGxhYmVsOiAnR2VudWluZSBTdHJ1Y3R1cmFsIFBhcmFwaHJhc2UnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdTdXBlcmIgc3ludGhlc2lzISBZb3UgaW52ZXJ0ZWQgdGhlIGNvbXBhcmlzb24sIGxlZCB3aXRoIHRoZSBSb21hbiB0ZWNobmlxdWUsIGFuZCBwcmVzZXJ2ZWQgZXZlcnkgdGVjaG5pY2FsIGZhY3QuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzUtcDEtYicsXG4gICAgICAgICAgICB0ZXh0OiAnV2hpbGUgbW9kZXJuIFBvcnRsYW5kIGNlbWVudCBvZnRlbiBlcm9kZXMgYWZ0ZXIgZGVjYWRlcyBvZiBzYWx0d2F0ZXIgZXhwb3N1cmUsIHR3by10aG91c2FuZC15ZWFyLW9sZCBSb21hbiBzZWF3YWxscyBzdGF5IGludGFjdCBiZWNhdXNlIHdvcmtlcnMgbWl4ZWQgdm9sY2FuaWMgYXNoIHdpdGggcXVpY2tsaW1lIGF0IGhpZ2ggdGVtcGVyYXR1cmVzLicsXG4gICAgICAgICAgICB2ZXJkaWN0OiAncGF0Y2h3cml0ZScsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogMzQsXG4gICAgICAgICAgICBvdmVybGFwUGVyY2VudDogODIsXG4gICAgICAgICAgICBsYWJlbDogJ1BhdGNod3JpdGluZyAoU3lub255bSBTd2FwKScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ09ubHkgcmVwbGFjZWQgdGhyZWUgd29yZHMgKFwiZGV0ZXJpb3JhdGVzXCIgLT4gXCJlcm9kZXNcIiwgXCJyZW1haW5cIiAtPiBcInN0YXlcIiwgXCJidWlsZGVyc1wiIC0+IFwid29ya2Vyc1wiKS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjNS1wMS1jJyxcbiAgICAgICAgICAgIHRleHQ6ICdUd28tdGhvdXNhbmQteWVhci1vbGQgUm9tYW4gc2Vhd2FsbHMgcmVtYWluIGludGFjdCBiZWNhdXNlIGJ1aWxkZXJzIG1peGVkIHZvbGNhbmljIGFzaCB3aXRoIHF1aWNrbGltZSBhdCBleHRyZW1lIHRlbXBlcmF0dXJlcy4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ2xpZnQnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDEyLFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDk2LFxuICAgICAgICAgICAgbGFiZWw6ICdXb3JkLWZvci1Xb3JkIExpZnQnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdFeGFjdCBjbGF1c2UgY29waWVkIGRpcmVjdGx5IGZyb20gTW9yZXR0aSB3aXRob3V0IHF1b3RhdGlvbiBtYXJrcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjNS1wMS1kJyxcbiAgICAgICAgICAgIHRleHQ6ICdNb2Rlcm4gUG9ydGxhbmQgY2VtZW50IGxhc3RzIHR3byB0aG91c2FuZCB5ZWFycyBpbiBzZWF3YXRlciBiZWNhdXNlIGVuZ2luZWVycyBmcmVlemUgcXVpY2tsaW1lIHdpdGggdm9sY2FuaWMgYXNoLicsXG4gICAgICAgICAgICB2ZXJkaWN0OiAnZGlzdG9ydGVkJyxcbiAgICAgICAgICAgIGludGVncml0eURlbHRhOiAxNSxcbiAgICAgICAgICAgIG92ZXJsYXBQZXJjZW50OiAxNCxcbiAgICAgICAgICAgIGxhYmVsOiAnRGlzdG9ydGVkIE1lYW5pbmcnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDb25mdXNlcyBtb2Rlcm4gY2VtZW50IHdpdGggUm9tYW4gY29uY3JldGUgYW5kIHJlcGxhY2VzIGV4dHJlbWUgaGVhdCB3aXRoIGZyZWV6aW5nLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY2l0YXRpb25zOiBbXG4gICAgICAgICAgeyBpZDogJ2M1LXAxLWNpdDEnLCB0ZXh0OiAnKE1vcmV0dGksIDIwMjQsIHAuIDIwNiknLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICB7IGlkOiAnYzUtcDEtY2l0MicsIHRleHQ6ICcoTW9yZXR0aSwgMjAyNCwgcC4gMjYwKScsIGlzQ29ycmVjdDogZmFsc2UsIGVycm9yUmVhc29uOiAnV3JvbmcgcGFnZSBudW1iZXI6IHNvdXJjZSBpcyBwLiAyMDYsIG5vdCBwLiAyNjAuJyB9LFxuICAgICAgICAgIHsgaWQ6ICdjNS1wMS1jaXQzJywgdGV4dDogJyhNb3JldHRpLCAyMDIzLCBwLiAyMDYpJywgaXNDb3JyZWN0OiBmYWxzZSwgZXJyb3JSZWFzb246ICdXcm9uZyBwdWJsaWNhdGlvbiB5ZWFyOiBNb3JldHRpIHB1Ymxpc2hlZCB0aGlzIGluIDIwMjQuJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNS1wMicsXG4gICAgICAgIHNvdXJjZVNlbnRlbmNlSWQ6ICdzMicsXG4gICAgICAgIGZsYWdLaW5kOiAnbGlmdCcsXG4gICAgICAgIG9yaWdpbmFsRHJhZnRUZXh0OlxuICAgICAgICAgICdUaGlzIGhvdC1taXhpbmcgbWV0aG9kIGxlZnQgdGlueSB3aGl0ZSBtaW5lcmFsIHBvY2tldHMgY2FsbGVkIGxpbWUgY2xhc3RzIGVtYmVkZGVkIHRocm91Z2hvdXQgdGhlIG1vcnRhciByYXRoZXIgdGhhbiBkaXNzb2x2aW5nIHRoZW0gY29tcGxldGVseS4nLFxuICAgICAgICBvdmVybGFwUGVyY2VudDogMTAwLFxuICAgICAgICBkaWFnbm9zdGljOiAnV09SRC1GT1ItV09SRCBMSUZUIFx1MDBCNyAxMDAlIHZlcmJhdGltIHNlbnRlbmNlIGNvcGllZCB3aXRob3V0IHF1b3RlcyBvciBhdHRyaWJ1dGlvbi4nLFxuICAgICAgICByZWNvbW1lbmRlZEFwcHJvYWNoOiAncGFyYXBocmFzZScsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2M1LXAyLWEnLFxuICAgICAgICAgICAgdGV4dDogJ0luc3RlYWQgb2YgYmxlbmRpbmcgYWxsIGluZ3JlZGllbnRzIGludG8gYSB1bmlmb3JtIHBhc3RlLCBoaWdoLXRlbXBlcmF0dXJlIG1peGluZyBpbnRlbnRpb25hbGx5IHRyYXBwZWQgc21hbGwsIHVuZGlzc29sdmVkIG5vZHVsZXMgb2YgbGltZSBjbGFzdHMgaW5zaWRlIHRoZSBjb25jcmV0ZS4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ3BhcmFwaHJhc2UnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDEwMCxcbiAgICAgICAgICAgIG92ZXJsYXBQZXJjZW50OiAxNSxcbiAgICAgICAgICAgIGxhYmVsOiAnR2VudWluZSBTdHJ1Y3R1cmFsIFBhcmFwaHJhc2UnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDbGVhbiBzdHJ1Y3R1cmFsIGZsaXAhIE9wZW5zIHdpdGggdGhlIGNvbnRyYXN0IChcIkluc3RlYWQgb2YuLi5cIikgYW5kIHJldGFpbnMgdGhlIGVzc2VudGlhbCB0ZWNobmljYWwgdGVybSBcImxpbWUgY2xhc3RzXCIuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzUtcDItYicsXG4gICAgICAgICAgICB0ZXh0OiAnVGhpcyBob3QtbWl4aW5nIHRlY2huaXF1ZSBsZWZ0IHNtYWxsIHdoaXRlIG1pbmVyYWwgZG90cyBuYW1lZCBsaW1lIGNsYXN0cyBsb2RnZWQgYWNyb3NzIHRoZSBtb3J0YXIgaW5zdGVhZCBvZiBtZWx0aW5nIHRoZW0gY29tcGxldGVseS4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ3BhdGNod3JpdGUnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDM4LFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDY4LFxuICAgICAgICAgICAgbGFiZWw6ICdQYXRjaHdyaXRpbmcgKFN5bm9ueW0gU3dhcCknLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdQcmVzZXJ2ZXMgdGhlIGV4YWN0IHdvcmQtYnktd29yZCBzZXF1ZW5jZSBvZiB0aGUgc291cmNlIHdpdGggc2hhbGxvdyBzdWJzdGl0dXRpb25zLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2M1LXAyLWMnLFxuICAgICAgICAgICAgdGV4dDogJ0xlZnQgdGlueSB3aGl0ZSBtaW5lcmFsIHBvY2tldHMgY2FsbGVkIGxpbWUgY2xhc3RzIGVtYmVkZGVkIHRocm91Z2hvdXQgdGhlIG1vcnRhciByYXRoZXIgdGhhbiBkaXNzb2x2aW5nIHRoZW0gY29tcGxldGVseS4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ2xpZnQnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDEwLFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDk1LFxuICAgICAgICAgICAgbGFiZWw6ICdXb3JkLWZvci1Xb3JkIExpZnQnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdMaWZ0cyB0aGUgZW50aXJlIHByZWRpY2F0ZSB2ZXJiYXRpbSB3aXRob3V0IHF1b3RhdGlvbiBtYXJrcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjNS1wMi1kJyxcbiAgICAgICAgICAgIHRleHQ6ICdIb3QtbWl4aW5nIGRpc3NvbHZlZCBldmVyeSBsaW1lIGNsYXN0IGNvbXBsZXRlbHkgc28gdGhhdCBubyB3aGl0ZSBtaW5lcmFsIHBvY2tldHMgcmVtYWluZWQgaW4gUm9tYW4gbW9ydGFyLicsXG4gICAgICAgICAgICB2ZXJkaWN0OiAnZGlzdG9ydGVkJyxcbiAgICAgICAgICAgIGludGVncml0eURlbHRhOiAxNSxcbiAgICAgICAgICAgIG92ZXJsYXBQZXJjZW50OiAxNixcbiAgICAgICAgICAgIGxhYmVsOiAnRGlzdG9ydGVkIE1lYW5pbmcnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdPcHBvc2l0ZSBvZiB0aGUgc291cmNlOiBob3QtbWl4aW5nIHByZXNlcnZlZCBsaW1lIGNsYXN0cyByYXRoZXIgdGhhbiBkaXNzb2x2aW5nIHRoZW0uJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBjaXRhdGlvbnM6IFtcbiAgICAgICAgICB7IGlkOiAnYzUtcDItY2l0MScsIHRleHQ6ICcoTW9yZXR0aSwgcC4gMjA2KScsIGlzQ29ycmVjdDogZmFsc2UsIGVycm9yUmVhc29uOiAnTWlzc2luZyBwdWJsaWNhdGlvbiB5ZWFyICgyMDI0KS4nIH0sXG4gICAgICAgICAgeyBpZDogJ2M1LXAyLWNpdDInLCB0ZXh0OiAnKE1vcmV0dGksIDIwMjQsIHAuIDIwNiknLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICB7IGlkOiAnYzUtcDItY2l0MycsIHRleHQ6ICcoTWF0ZXJpYWxzICYgQW50aXF1aXR5LCAyMDI0KScsIGlzQ29ycmVjdDogZmFsc2UsIGVycm9yUmVhc29uOiAnVXNlIHRoZSBhdXRob3JcdTIwMTlzIHN1cm5hbWUgKE1vcmV0dGkpIGFuZCBwYWdlIDIwNi4nIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M1LXAzJyxcbiAgICAgICAgc291cmNlU2VudGVuY2VJZDogJ3MzJyxcbiAgICAgICAgZmxhZ0tpbmQ6ICdsaWZ0JyxcbiAgICAgICAgb3JpZ2luYWxEcmFmdFRleHQ6XG4gICAgICAgICAgJ1RoZSBkb3JtYW50IGNsYXN0cyBkaXNzb2x2ZSBhbmQgcmVjcnlzdGFsbGl6ZSBhcyBjYWxjaXVtIGNhcmJvbmF0ZSwgc2VhbGluZyBjcmFja3MgYmVmb3JlIHRoZXkgc3ByZWFkXHUyMDE0YSBtZWNoYW5pc20gZW5naW5lZXJzIHByYWlzZSBhcyBidWlsdC1pbiBjaGVtaWNhbCBhcm1vci4nLFxuICAgICAgICBvdmVybGFwUGVyY2VudDogOTIsXG4gICAgICAgIGRpYWdub3N0aWM6ICdXT1JELUZPUi1XT1JEIExJRlQgJiBVTlFVT1RFRCBRVU9URSBcdTAwQjcgRXhhY3QgZXhwbGFuYXRpb24gYW5kIG1ldGFwaG9yIGxpZnRlZCB3aXRob3V0IHF1b3Rlcy4nLFxuICAgICAgICByZWNvbW1lbmRlZEFwcHJvYWNoOiAncXVvdGUnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjNS1wMy1hJyxcbiAgICAgICAgICAgIHRleHQ6ICdNb2lzdHVyZSBlbnRlcmluZyBtaWNyb3Njb3BpYyBmcmFjdHVyZXMgYWN0aXZhdGVzIHRob3NlIGxpbWUgcG9ja2V0cyB0byBmb3JtIGZyZXNoIGNhbGNpdW0gY2FyYm9uYXRlIHBsdWdzLCBnaXZpbmcgdGhlIGNvbmNyZXRlIHdoYXQgTW9yZXR0aSBub3RlcyBlbmdpbmVlcnMgY2FsbCBcImJ1aWx0LWluIGNoZW1pY2FsIGFybW9yLlwiJyxcbiAgICAgICAgICAgIHZlcmRpY3Q6ICdxdW90ZScsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogMTAwLFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDE4LFxuICAgICAgICAgICAgbGFiZWw6ICdQcm9wZXJseSBJbnRlZ3JhdGVkIERpcmVjdCBRdW90ZScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0VkaXRvcmlhbCBwZXJmZWN0aW9uISBQYXJhcGhyYXNlcyB0aGUgY2hlbWljYWwgc2VsZi1oZWFsaW5nIHByb2Nlc3MgY2xlYW5seSBhbmQgcXVvdGVzIHRoZSBwdW5jaHkgbWV0YXBob3Igd2l0aCBxdW90YXRpb24gbWFya3MuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzUtcDMtYicsXG4gICAgICAgICAgICB0ZXh0OiAnV2hlbmV2ZXIgdGhpbiBjcmFja3MgbGV0IHJhaW4gdHJpY2tsZSBpbnNpZGUsIHRoZSBzbGVlcGluZyBjbGFzdHMgbWVsdCBhbmQgaGFyZGVuIGFzIGNhbGNpdW0gY2FyYm9uYXRlLCBjbG9zaW5nIGdhcHMgYmVmb3JlIHRoZXkgd2lkZW5cdTIwMTRhIHN5c3RlbSBleHBlcnRzIGNhbGwgYnVpbHQtaW4gY2hlbWljYWwgc2hpZWxkcy4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ3BhdGNod3JpdGUnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDQwLFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDY0LFxuICAgICAgICAgICAgbGFiZWw6ICdQYXRjaHdyaXRpbmcgKFN5bm9ueW0gU3dhcCknLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdNaXJyb3JzIGV2ZXJ5IGNsYXVzZSBhbmQgZXZlbiBzeW5vbnltLXN3YXBzIHRoZSBxdW90ZWQgbWV0YXBob3IgKFwiYXJtb3JcIiAtPiBcInNoaWVsZHNcIikgd2l0aG91dCBxdW90aW5nLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2M1LXAzLWMnLFxuICAgICAgICAgICAgdGV4dDogJ1doZW5ldmVyIGhhaXJsaW5lIGZyYWN0dXJlcyBsZXQgcmFpbndhdGVyIHNlZXAgaW5zaWRlLCB0aGUgZG9ybWFudCBjbGFzdHMgZGlzc29sdmUgYW5kIHJlY3J5c3RhbGxpemUgYXMgY2FsY2l1bSBjYXJib25hdGUsIHNlYWxpbmcgY3JhY2tzIGJlZm9yZSB0aGV5IHNwcmVhZC4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ2xpZnQnLFxuICAgICAgICAgICAgaW50ZWdyaXR5RGVsdGE6IDEwLFxuICAgICAgICAgICAgb3ZlcmxhcFBlcmNlbnQ6IDk2LFxuICAgICAgICAgICAgbGFiZWw6ICdXb3JkLWZvci1Xb3JkIExpZnQnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdEaXJlY3QgdmVyYmF0aW0gY29weSB3aXRob3V0IHF1b3RhdGlvbiBtYXJrcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjNS1wMy1kJyxcbiAgICAgICAgICAgIHRleHQ6ICdSYWlud2F0ZXIgd2FzaGVzIGNhbGNpdW0gY2FyYm9uYXRlIG91dCBvZiB0aGUgc2Vhd2FsbHMsIGNhdXNpbmcgZG9ybWFudCBjbGFzdHMgdG8gd2lkZW4gaGFpcmxpbmUgY3JhY2tzIGludG8gbGFyZ2UgZ2Fwcy4nLFxuICAgICAgICAgICAgdmVyZGljdDogJ2Rpc3RvcnRlZCcsXG4gICAgICAgICAgICBpbnRlZ3JpdHlEZWx0YTogMTUsXG4gICAgICAgICAgICBvdmVybGFwUGVyY2VudDogMTQsXG4gICAgICAgICAgICBsYWJlbDogJ0Rpc3RvcnRlZCBNZWFuaW5nJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnUmV2ZXJzZXMgdGhlIHNlbGYtaGVhbGluZyBtZWNoYW5pc206IHJlY3J5c3RhbGxpemVkIGNhbGNpdW0gY2FyYm9uYXRlIHNlYWxzIGNyYWNrcyByYXRoZXIgdGhhbiB3aWRlbmluZyB0aGVtLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY2l0YXRpb25zOiBbXG4gICAgICAgICAgeyBpZDogJ2M1LXAzLWNpdDEnLCB0ZXh0OiAnKE1vcmV0dGksIDIwMjQpJywgaXNDb3JyZWN0OiBmYWxzZSwgZXJyb3JSZWFzb246ICdJbmNsdWRlIHRoZSBwYWdlIG51bWJlciAocC4gMjA2KSwgZXNwZWNpYWxseSB3aXRoIGEgZGlyZWN0IHF1b3RlLicgfSxcbiAgICAgICAgICB7IGlkOiAnYzUtcDMtY2l0MicsIHRleHQ6ICcoTGluLCAyMDI0LCBwLiAyMDYpJywgaXNDb3JyZWN0OiBmYWxzZSwgZXJyb3JSZWFzb246ICdXcm9uZyBhdXRob3I6IHRoaXMgc291cmNlIGlzIGJ5IE1vcmV0dGksIG5vdCBMaW4uJyB9LFxuICAgICAgICAgIHsgaWQ6ICdjNS1wMy1jaXQzJywgdGV4dDogJyhNb3JldHRpLCAyMDI0LCBwLiAyMDYpJywgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5dO1xuIiwgImludGVyZmFjZSBQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xufVxuXG5leHBvcnQgY2xhc3MgQmFsYW5jZVNjYWxlUmVuZGVyZXIge1xuICBwcml2YXRlIHJlYWRvbmx5IGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgbW9kZTogJ2hlcm8nIHwgJ2NvbXBhY3QnO1xuXG4gIHByaXZhdGUgd2lkdGggPSAzMjA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gOTI7XG4gIHByaXZhdGUgZHByID0gMTtcblxuICAvLyBQaHlzaWNzIHN0YXRlOiBpbnRlZ3JpdHkgaW4gWzAsIDEwMF0sIDAgPSBmdWxsIGxlZnQgKHBsYWdpYXJpemVkKSwgMTAwID0gZnVsbCByaWdodCAocGFzcylcbiAgcHJpdmF0ZSB0YXJnZXRJbnRlZ3JpdHkgPSAzNTtcbiAgcHJpdmF0ZSBkaXNwbGF5SW50ZWdyaXR5ID0gMzU7XG4gIHByaXZhdGUgYW5nbGUgPSAtMC4xODsgLy8gcmFkaWFucywgbmVnYXRpdmUgPSB0aXBwZWQgbGVmdCAocmlzayksIHBvc2l0aXZlID0gdGlwcGVkIHJpZ2h0IChvcmlnaW5hbClcbiAgcHJpdmF0ZSBhbmd1bGFyVmVsb2NpdHkgPSAwO1xuXG4gIHByaXZhdGUgcmlza1dlaWdodHMgPSAyO1xuICBwcml2YXRlIHZlcmlmaWVkV2VpZ2h0cyA9IDA7XG5cbiAgcHJpdmF0ZSB0aW1lID0gMDtcbiAgcHJpdmF0ZSBzY2FuUHJvZ3Jlc3MgPSAtMTtcbiAgcHJpdmF0ZSBzY2FuQ29sb3IgPSAnIzBEODU2Nic7XG4gIHByaXZhdGUgcGFydGljbGVzOiBQYXJ0aWNsZVtdID0gW107XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgbW9kZTogJ2hlcm8nIHwgJ2NvbXBhY3QnKSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY29udGV4dCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY29udGV4dCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCcyRCBjYW52YXMgY29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgIH1cbiAgICB0aGlzLmN0eCA9IGNvbnRleHQ7XG4gICAgdGhpcy5tb2RlID0gbW9kZTtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDE2MCwgTWF0aC5yb3VuZChyZWN0LndpZHRoIHx8ICh0aGlzLm1vZGUgPT09ICdoZXJvJyA/IDk2MCA6IDMyMCkpKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoNzIsIE1hdGgucm91bmQocmVjdC5oZWlnaHQgfHwgKHRoaXMubW9kZSA9PT0gJ2hlcm8nID8gNTQwIDogOTIpKSk7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICBpZiAodGhpcy53aWR0aCAhPT0gdyB8fCB0aGlzLmhlaWdodCAhPT0gaCB8fCB0aGlzLmNhbnZhcy53aWR0aCAhPT0gTWF0aC5yb3VuZCh3ICogdGhpcy5kcHIpKSB7XG4gICAgICB0aGlzLndpZHRoID0gdztcbiAgICAgIHRoaXMuaGVpZ2h0ID0gaDtcbiAgICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh3ICogdGhpcy5kcHIpO1xuICAgICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZChoICogdGhpcy5kcHIpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRNZXRyaWNzKGludGVncml0eVBlcmNlbnQ6IG51bWJlciwgcmlza0NvdW50OiBudW1iZXIsIHZlcmlmaWVkQ291bnQ6IG51bWJlciwgaW1tZWRpYXRlID0gZmFsc2UpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBpbnRlZ3JpdHlQZXJjZW50KSk7XG4gICAgdGhpcy50YXJnZXRJbnRlZ3JpdHkgPSBjbGFtcGVkO1xuICAgIHRoaXMucmlza1dlaWdodHMgPSBNYXRoLm1heCgwLCByaXNrQ291bnQpO1xuICAgIHRoaXMudmVyaWZpZWRXZWlnaHRzID0gTWF0aC5tYXgoMCwgdmVyaWZpZWRDb3VudCk7XG4gICAgaWYgKGltbWVkaWF0ZSkge1xuICAgICAgdGhpcy5kaXNwbGF5SW50ZWdyaXR5ID0gY2xhbXBlZDtcbiAgICAgIHRoaXMuYW5nbGUgPSB0aGlzLmludGVncml0eVRvQW5nbGUoY2xhbXBlZCk7XG4gICAgICB0aGlzLmFuZ3VsYXJWZWxvY2l0eSA9IDA7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIE51ZGdlIHZlbG9jaXR5IHNvIHRoZSBzY2FsZSB2aXNpYmx5IHJlYWN0cyBsaWtlIGEgcGh5c2ljYWwgYnJhc3MgYmFsYW5jZVxuICAgICAgY29uc3QgdGFyZ2V0QW5nbGUgPSB0aGlzLmludGVncml0eVRvQW5nbGUoY2xhbXBlZCk7XG4gICAgICB0aGlzLmFuZ3VsYXJWZWxvY2l0eSArPSAodGFyZ2V0QW5nbGUgLSB0aGlzLmFuZ2xlKSAqIDIuNDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclNjYW4oY29sb3IgPSAnIzBEODU2NicpOiB2b2lkIHtcbiAgICB0aGlzLnNjYW5Qcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5zY2FuQ29sb3IgPSBjb2xvcjtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyQnVyc3QoY29sb3I6IHN0cmluZywgY291bnQgPSAxNik6IHZvaWQge1xuICAgIGNvbnN0IGN4ID0gdGhpcy53aWR0aCAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHRoaXMubW9kZSA9PT0gJ2hlcm8nID8gdGhpcy5oZWlnaHQgKiAwLjQ0IDogdGhpcy5oZWlnaHQgKiAwLjQ4O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYSA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjM1O1xuICAgICAgY29uc3Qgc3BkID0gNDUgKyBNYXRoLnJhbmRvbSgpICogOTU7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogY3ggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAzMCxcbiAgICAgICAgeTogY3kgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxNCxcbiAgICAgICAgdng6IE1hdGguY29zKGEpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYSkgKiBzcGQgLSAyNCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjM1LFxuICAgICAgICBzaXplOiAyLjIgKyBNYXRoLnJhbmRvbSgpICogMi42LFxuICAgICAgICBjb2xvcixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaW50ZWdyaXR5VG9BbmdsZShpbnRlZ3JpdHk6IG51bWJlcik6IG51bWJlciB7XG4gICAgLy8gMCAtPiAtMC4yNiByYWQgKGhlYXZ5IGxlZnQvcGxhZ2lhcml6ZWQpLCA1MCAtPiAwLCAxMDAgLT4gKzAuMjYgcmFkIChoZWF2eSByaWdodC9vcmlnaW5hbClcbiAgICByZXR1cm4gKChpbnRlZ3JpdHkgLSA1MCkgLyA1MCkgKiAwLjI1O1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oZHQsIDAuMDUpO1xuICAgIHRoaXMudGltZSArPSBjbGFtcGVkRHQ7XG5cbiAgICBpZiAodGhpcy5tb2RlID09PSAnaGVybycpIHtcbiAgICAgIC8vIEdlbnRsZSBsaXZpbmcgb3NjaWxsYXRpb24gb24gdGhlIHRpdGxlIHNjcmVlblxuICAgICAgdGhpcy50YXJnZXRJbnRlZ3JpdHkgPSA1MiArIE1hdGguc2luKHRoaXMudGltZSAqIDAuODUpICogMjg7XG4gICAgICB0aGlzLnJpc2tXZWlnaHRzID0gdGhpcy50YXJnZXRJbnRlZ3JpdHkgPCA1MCA/IDIgOiAxO1xuICAgICAgdGhpcy52ZXJpZmllZFdlaWdodHMgPSB0aGlzLnRhcmdldEludGVncml0eSA+IDUwID8gMiA6IDE7XG4gICAgfVxuXG4gICAgLy8gU21vb3RoIGludGVncml0eSBkaXNwbGF5XG4gICAgdGhpcy5kaXNwbGF5SW50ZWdyaXR5ICs9ICh0aGlzLnRhcmdldEludGVncml0eSAtIHRoaXMuZGlzcGxheUludGVncml0eSkgKiBNYXRoLm1pbigxLCBjbGFtcGVkRHQgKiA2KTtcblxuICAgIC8vIERhbXBlZCBzcHJpbmcgcGh5c2ljcyBmb3IgYmVhbSBhbmdsZVxuICAgIGNvbnN0IHRhcmdldEFuZ2xlID0gdGhpcy5pbnRlZ3JpdHlUb0FuZ2xlKHRoaXMudGFyZ2V0SW50ZWdyaXR5KTtcbiAgICBjb25zdCBzdGlmZm5lc3MgPSAzNDtcbiAgICBjb25zdCBkYW1waW5nID0gNi4yO1xuICAgIGNvbnN0IGFjY2VsID0gKHRhcmdldEFuZ2xlIC0gdGhpcy5hbmdsZSkgKiBzdGlmZm5lc3MgLSB0aGlzLmFuZ3VsYXJWZWxvY2l0eSAqIGRhbXBpbmc7XG4gICAgdGhpcy5hbmd1bGFyVmVsb2NpdHkgKz0gYWNjZWwgKiBjbGFtcGVkRHQ7XG4gICAgdGhpcy5hbmdsZSArPSB0aGlzLmFuZ3VsYXJWZWxvY2l0eSAqIGNsYW1wZWREdDtcblxuICAgIC8vIFNjYW5uZXIgc3dlZXBcbiAgICBpZiAodGhpcy5zY2FuUHJvZ3Jlc3MgPj0gMCkge1xuICAgICAgdGhpcy5zY2FuUHJvZ3Jlc3MgKz0gY2xhbXBlZER0ICogMS45O1xuICAgICAgaWYgKHRoaXMuc2NhblByb2dyZXNzID4gMS4yKSB7XG4gICAgICAgIHRoaXMuc2NhblByb2dyZXNzID0gLTE7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gY2xhbXBlZER0O1xuICAgICAgcC54ICs9IHAudnggKiBjbGFtcGVkRHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGNsYW1wZWREdDtcbiAgICAgIHAudnkgKz0gMTgwICogY2xhbXBlZER0O1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2NhbGUodGhpcy5kcHIsIHRoaXMuZHByKTtcbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdoZXJvJykge1xuICAgICAgdGhpcy5yZW5kZXJIZXJvQmFja2Ryb3AoY3R4KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZW5kZXJDb21wYWN0U2NhbGUoY3R4KTtcbiAgICB9XG5cbiAgICAvLyBSZW5kZXIgaW5rIHBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gcC5saWZlIC8gcC5tYXhMaWZlKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuY29sb3I7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCBwLnNpemUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJIZXJvQmFja2Ryb3AoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG5cbiAgICAvLyBTdWJ0bGUgc2Nhbm5lciBkcmFmdGluZyBsaW5lcyBhY3Jvc3MgdGhlIHRpdGxlIGJhY2tkcm9wXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjcsIDM1LCA0NCwgMC4wNTUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCBzdGVwID0gMzY7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPCB3OyB4ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgMCk7XG4gICAgICBjdHgubGluZVRvKHgsIGgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IGg7IHkgKz0gc3RlcCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCB5KTtcbiAgICAgIGN0eC5saW5lVG8odywgeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gQW5pbWF0ZWQgdmVydGljYWwgb3B0aWNhbCBzY2FubGluZSBzbG93bHkgZHJpZnRpbmdcbiAgICBjb25zdCBzd2VlcFggPSAoKHRoaXMudGltZSAqIDQ4KSAlICh3ICsgMTgwKSkgLSA5MDtcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KHN3ZWVwWCAtIDcwLCAwLCBzd2VlcFggKyAxOCwgMCk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMTMsIDEzMywgMTAyLCAwKScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuODUsICdyZ2JhKDEzLCAxMzMsIDEwMiwgMC4wOSknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxMywgMTMzLCAxMDIsIDAuMjIpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KHN3ZWVwWCAtIDcwLCAwLCA4OCwgaCk7XG5cbiAgICAvLyBMYXJnZSBhcmNoaXRlY3R1cmFsIHdhdGVybWFyayBiYWxhbmNlIHNjYWxlIGJlaGluZCB0aGUgdGl0bGUgY2FyZFxuICAgIGNvbnN0IGN4ID0gdyAqIDAuNTtcbiAgICBjb25zdCBiYXNlWSA9IGggKiAwLjc4O1xuICAgIGNvbnN0IHBpdm90WSA9IGggKiAwLjM0O1xuICAgIGNvbnN0IGJlYW1IYWxmID0gTWF0aC5taW4odyAqIDAuMjgsIDIyMCk7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuMjQ7XG4gICAgdGhpcy5kcmF3QmFsYW5jZU1lY2hhbmlzbShjdHgsIGN4LCBwaXZvdFksIGJhc2VZLCBiZWFtSGFsZiwgMS4zNSwgZmFsc2UpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNvbXBhY3RTY2FsZShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodDtcblxuICAgIC8vIFN1YnRsZSByZWNlc3NlZCBpbnN0cnVtZW50IHBsYXRlXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRjNFQ0UwJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI0M5QkRBOCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjU7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCAxLCAxLCB3IC0gMiwgaCAtIDIsIDgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3VidGxlIGhvcml6b250YWwgc2Nhbm5lciB0aWNrc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI3LCAzNSwgNDQsIDAuMDYpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBmb3IgKGxldCB4ID0gMTY7IHggPCB3IC0gMTY7IHggKz0gMTYpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgNik7XG4gICAgICBjdHgubGluZVRvKHgsIGggLSA2KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICBjb25zdCBjeCA9IHcgKiAwLjU7XG4gICAgY29uc3QgcGl2b3RZID0gaCAqIDAuMzU7XG4gICAgY29uc3QgYmFzZVkgPSBoICogMC43NztcbiAgICBjb25zdCBiZWFtSGFsZiA9IE1hdGgubWluKHcgKiAwLjMxLCA5NCk7XG5cbiAgICB0aGlzLmRyYXdCYWxhbmNlTWVjaGFuaXNtKGN0eCwgY3gsIHBpdm90WSwgYmFzZVksIGJlYW1IYWxmLCAwLjc4LCB0cnVlKTtcblxuICAgIC8vIFNpZGUgem9uZSBsYWJlbHNcbiAgICBjdHguZm9udCA9ICc3MDAgOXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjQjgyMTMwJztcbiAgICBjdHguZmlsbFRleHQoJ1JJU0snLCAxMCwgNyk7XG5cbiAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwRDg1NjYnO1xuICAgIGN0eC5maWxsVGV4dCgnT1JJR0lOQUwnLCB3IC0gMTAsIDcpO1xuXG4gICAgLy8gQ2VudGVyIG51bWVyaWMgaW50ZWdyaXR5IGJhZGdlXG4gICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZCh0aGlzLmRpc3BsYXlJbnRlZ3JpdHkpO1xuICAgIGNvbnN0IGJhZGdlQ29sb3IgPSBwY3QgPj0gODAgPyAnIzBEODU2NicgOiBwY3QgPj0gNTAgPyAnI0M5NkEwOScgOiAnI0I4MjEzMCc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdib3R0b20nO1xuICAgIGN0eC5maWxsU3R5bGUgPSBiYWRnZUNvbG9yO1xuICAgIGN0eC5maWxsVGV4dChgJHtwY3R9JSBJTlRFR1JJVFlgLCBjeCwgaCAtIDQpO1xuXG4gICAgLy8gT3B0aWNhbCBzY2FubmVyIHN3ZWVwIG92ZXJsYXlcbiAgICBpZiAodGhpcy5zY2FuUHJvZ3Jlc3MgPj0gMCAmJiB0aGlzLnNjYW5Qcm9ncmVzcyA8PSAxLjEpIHtcbiAgICAgIGNvbnN0IHN4ID0gdGhpcy5zY2FuUHJvZ3Jlc3MgKiB3O1xuICAgICAgY29uc3QgZyA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChzeCAtIDM0LCAwLCBzeCArIDQsIDApO1xuICAgICAgZy5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMTMsIDEzMywgMTAyLCAwKScpO1xuICAgICAgZy5hZGRDb2xvclN0b3AoMC44NSwgdGhpcy5oZXhXaXRoQWxwaGEodGhpcy5zY2FuQ29sb3IsIDAuMjIpKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDEsIHRoaXMuaGV4V2l0aEFscGhhKHRoaXMuc2NhbkNvbG9yLCAwLjcyKSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZztcbiAgICAgIGN0eC5maWxsUmVjdChNYXRoLm1heCgyLCBzeCAtIDM0KSwgMiwgTWF0aC5taW4oMzgsIHcgLSA0KSwgaCAtIDQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JhbGFuY2VNZWNoYW5pc20oXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY3g6IG51bWJlcixcbiAgICBwaXZvdFk6IG51bWJlcixcbiAgICBiYXNlWTogbnVtYmVyLFxuICAgIGJlYW1IYWxmOiBudW1iZXIsXG4gICAgc2NhbGU6IG51bWJlcixcbiAgICBzaG93QXJjOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIC8vIEVuZ3JhdmVkIGFyYyBtZXRlciBhYm92ZSBwaXZvdFxuICAgIGlmIChzaG93QXJjKSB7XG4gICAgICBjb25zdCByID0gMjQgKiBzY2FsZTtcbiAgICAgIGNvbnN0IHN0YXJ0QSA9IE1hdGguUEkgKyAwLjM1O1xuICAgICAgY29uc3QgZW5kQSA9IE1hdGguUEkgKiAyIC0gMC4zNTtcbiAgICAgIGNvbnN0IG1pZDEgPSBzdGFydEEgKyAoZW5kQSAtIHN0YXJ0QSkgKiAwLjQyO1xuICAgICAgY29uc3QgbWlkMiA9IHN0YXJ0QSArIChlbmRBIC0gc3RhcnRBKSAqIDAuNzQ7XG5cbiAgICAgIGN0eC5saW5lV2lkdGggPSAzLjU7XG4gICAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjRDk0QjU2JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoY3gsIHBpdm90WSArIDIsIHIsIHN0YXJ0QSwgbWlkMSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjRTA4QTFFJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoY3gsIHBpdm90WSArIDIsIHIsIG1pZDEsIG1pZDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzBEODU2Nic7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4LCBwaXZvdFkgKyAyLCByLCBtaWQyLCBlbmRBKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBDZW50cmFsIGJyYXNzIHBpbGxhciAmIHRyaWFuZ3VsYXIgZnVsY3J1bSBiYXNlXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMzQjQyNEQnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzNCNDI0RCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNiAqIHNjYWxlO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGN4LCBwaXZvdFkpO1xuICAgIGN0eC5saW5lVG8oY3gsIGJhc2VZIC0gOCAqIHNjYWxlKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjeCAtIDE4ICogc2NhbGUsIGJhc2VZIC0gNiAqIHNjYWxlKTtcbiAgICBjdHgubGluZVRvKGN4ICsgMTggKiBzY2FsZSwgYmFzZVkgLSA2ICogc2NhbGUpO1xuICAgIGN0eC5saW5lVG8oY3ggKyAxMiAqIHNjYWxlLCBiYXNlWSAtIDEyICogc2NhbGUpO1xuICAgIGN0eC5saW5lVG8oY3ggLSAxMiAqIHNjYWxlLCBiYXNlWSAtIDEyICogc2NhbGUpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gVGlsdGluZyBiZWFtIGVuZHBvaW50c1xuICAgIC8vIE5vdGU6IHBvc2l0aXZlIGFuZ2xlIG1lYW5zIFJJR0hUIHNpZGUgaXMgaGVhdmllciAodGlwcyByaWdodC1kb3duLCBvcmlnaW5hbCA+IHJpc2spXG4gICAgY29uc3QgY29zID0gTWF0aC5jb3ModGhpcy5hbmdsZSk7XG4gICAgY29uc3Qgc2luID0gTWF0aC5zaW4odGhpcy5hbmdsZSk7XG4gICAgY29uc3QgbHggPSBjeCAtIGNvcyAqIGJlYW1IYWxmO1xuICAgIGNvbnN0IGx5ID0gcGl2b3RZIC0gc2luICogYmVhbUhhbGY7XG4gICAgY29uc3QgcnggPSBjeCArIGNvcyAqIGJlYW1IYWxmO1xuICAgIGNvbnN0IHJ5ID0gcGl2b3RZICsgc2luICogYmVhbUhhbGY7XG5cbiAgICAvLyBGdWxjcnVtIG5lZWRsZSBwb2ludGluZyB1cCBpbnRvIHRoZSBhcmMgZ2F1Z2VcbiAgICBjb25zdCBuZWVkbGVMZW4gPSAyMiAqIHNjYWxlO1xuICAgIGNvbnN0IG54ID0gY3ggKyBNYXRoLnNpbih0aGlzLmFuZ2xlICogMi42KSAqIG5lZWRsZUxlbjtcbiAgICBjb25zdCBueSA9IHBpdm90WSAtIE1hdGguY29zKHRoaXMuYW5nbGUgKiAyLjYpICogbmVlZGxlTGVuO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMUIyMzJDJztcbiAgICBjdHgubGluZVdpZHRoID0gMiAqIHNjYWxlO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGN4LCBwaXZvdFkpO1xuICAgIGN0eC5saW5lVG8obngsIG55KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBNYWluIGJyYXNzIGJlYW1cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzJCMzMzRSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDMuMiAqIHNjYWxlO1xuICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhseCwgbHkpO1xuICAgIGN0eC5saW5lVG8ocngsIHJ5KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBMZWZ0IHBhbiAoUGxhZ2lhcmlzbSAvIE92ZXJsYXAgUmlzaylcbiAgICB0aGlzLmRyYXdQYW4oY3R4LCBseCwgbHksIHNjYWxlLCAnI0M0MjQzMicsIHRoaXMucmlza1dlaWdodHMpO1xuXG4gICAgLy8gUmlnaHQgcGFuIChPcmlnaW5hbGl0eSAmIENpdGF0aW9ucylcbiAgICB0aGlzLmRyYXdQYW4oY3R4LCByeCwgcnksIHNjYWxlLCAnIzBEODU2NicsIHRoaXMudmVyaWZpZWRXZWlnaHRzKTtcblxuICAgIC8vIENlbnRlciBicmFzcyBwaXZvdCByaXZldFxuICAgIGN0eC5maWxsU3R5bGUgPSAnI0I4ODkzQSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMxQjIzMkMnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIHBpdm90WSwgNC41ICogc2NhbGUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhbihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHNjYWxlOiBudW1iZXIsXG4gICAgd2VpZ2h0Q29sb3I6IHN0cmluZyxcbiAgICB3ZWlnaHRDb3VudDogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGRyb3AgPSAyMCAqIHNjYWxlO1xuICAgIGNvbnN0IHBhblcgPSAyNCAqIHNjYWxlO1xuXG4gICAgLy8gU3VzcGVuc2lvbiBjaGFpbnNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg0MywgNTEsIDYyLCAwLjU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMiAqIHNjYWxlO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHgsIHkpO1xuICAgIGN0eC5saW5lVG8oeCAtIHBhblcgKiAwLjQ1LCB5ICsgZHJvcCk7XG4gICAgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICBjdHgubGluZVRvKHggKyBwYW5XICogMC40NSwgeSArIGRyb3ApO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFBhbiBkaXNoXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRDJDNEFDJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzJCMzMzRSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNSAqIHNjYWxlO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggLSBwYW5XICogMC41NSwgeSArIGRyb3ApO1xuICAgIGN0eC5saW5lVG8oeCArIHBhblcgKiAwLjU1LCB5ICsgZHJvcCk7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCwgeSArIGRyb3AgKyA3ICogc2NhbGUsIHggLSBwYW5XICogMC41NSwgeSArIGRyb3ApO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3RhY2tlZCB3ZWlnaHRzIG9uIHBhblxuICAgIGNvbnN0IGNhcHBlZCA9IE1hdGgubWluKDMsIHdlaWdodENvdW50KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNhcHBlZDsgaSsrKSB7XG4gICAgICBjb25zdCBidyA9ICgxMSAtIGkgKiAxLjQpICogc2NhbGU7XG4gICAgICBjb25zdCBiaCA9IDQuNiAqIHNjYWxlO1xuICAgICAgY29uc3QgYnggPSB4IC0gYncgKiAwLjU7XG4gICAgICBjb25zdCBieSA9IHkgKyBkcm9wIC0gKGkgKyAxKSAqIChiaCArIDEuMiAqIHNjYWxlKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSB3ZWlnaHRDb2xvcjtcbiAgICAgIGN0eC5maWxsUmVjdChieCwgYnksIGJ3LCBiaCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNywgMzUsIDQ0LCAwLjQ1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMC44O1xuICAgICAgY3R4LnN0cm9rZVJlY3QoYngsIGJ5LCBidywgYmgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHIsIHkpO1xuICAgIGN0eC5saW5lVG8oeCArIHcgLSByLCB5KTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyh4ICsgdywgeSwgeCArIHcsIHkgKyByKTtcbiAgICBjdHgubGluZVRvKHggKyB3LCB5ICsgaCAtIHIpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHggKyB3LCB5ICsgaCwgeCArIHcgLSByLCB5ICsgaCk7XG4gICAgY3R4LmxpbmVUbyh4ICsgciwgeSArIGgpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHgsIHkgKyBoLCB4LCB5ICsgaCAtIHIpO1xuICAgIGN0eC5saW5lVG8oeCwgeSArIHIpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHgsIHksIHggKyByLCB5KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cblxuICBwcml2YXRlIGhleFdpdGhBbHBoYShoZXg6IHN0cmluZywgYWxwaGE6IG51bWJlcik6IHN0cmluZyB7XG4gICAgY29uc3QgY2xlYW4gPSBoZXgucmVwbGFjZSgnIycsICcnKTtcbiAgICBpZiAoY2xlYW4ubGVuZ3RoICE9PSA2KSByZXR1cm4gYHJnYmEoMTMsIDEzMywgMTAyLCAke2FscGhhfSlgO1xuICAgIGNvbnN0IHIgPSBwYXJzZUludChjbGVhbi5zbGljZSgwLCAyKSwgMTYpO1xuICAgIGNvbnN0IGcgPSBwYXJzZUludChjbGVhbi5zbGljZSgyLCA0KSwgMTYpO1xuICAgIGNvbnN0IGIgPSBwYXJzZUludChjbGVhbi5zbGljZSg0LCA2KSwgMTYpO1xuICAgIHJldHVybiBgcmdiYSgke3J9LCAke2d9LCAke2J9LCAke2FscGhhfSlgO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IEVkaXRvcmlhbEF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBBVURJVF9DQVNFUyB9IGZyb20gJy4vY2FzZXMnO1xuaW1wb3J0IHsgQmFsYW5jZVNjYWxlUmVuZGVyZXIgfSBmcm9tICcuL3NjYWxlQ2FudmFzJztcbmltcG9ydCB0eXBlIHtcbiAgQ2FzZURhdGEsXG4gIENhc2VSZXN1bHQsXG4gIEZsYWdnZWRQYXNzYWdlLFxuICBHYW1lUGhhc2UsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBHcmFkZVN0YW1wLFxuICBQYXNzYWdlUmVzb2x1dGlvbixcbiAgU2F2ZWRQcm9ncmVzcyxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZWRQcm9ncmVzcyA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgYmVzdFNjb3JlOiAwLFxuICBjYXNlc1Bhc3NlZDogMCxcbiAgY29tcGxldGVkQ2FzZXM6IHt9LFxufTtcblxuY29uc3QgT1BUSU9OX0tFWVMgPSBbJ0EnLCAnQicsICdDJywgJ0QnXTtcblxuY2xhc3MgT3JpZ2luYWxpdHlBdWRpdEdhbWUge1xuICBwcml2YXRlIHJlYWRvbmx5IGF1ZGlvID0gbmV3IEVkaXRvcmlhbEF1ZGlvKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVTY2FsZTogQmFsYW5jZVNjYWxlUmVuZGVyZXI7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkU2NhbGU6IEJhbGFuY2VTY2FsZVJlbmRlcmVyO1xuXG4gIC8vIERPTSByZWZlcmVuY2VzXG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVTY3JlZW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtc2NyZWVuJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZ2FtZVNjcmVlbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLXNjcmVlbicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHN0YXJ0QXVkaXRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhcnQtYXVkaXQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVNdXRlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW11dGUtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVSZWNvcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtcmVjb3JkJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBjYXNlS2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nhc2Uta2lja2VyJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY2FzZVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nhc2UtdGl0bGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRTdHJlYWsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0cmVhaycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGxlZ2VuZEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsZWdlbmQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgbXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtdXRlLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgc291cmNlUHViID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NvdXJjZS1wdWInKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBzb3VyY2VNZXRhQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NvdXJjZS1tZXRhLWJhcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHNvdXJjZUJvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc291cmNlLWJvZHknKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBjb25jZXB0QmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtYmFyJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBkcmFmdFN0dWRlbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZHJhZnQtc3R1ZGVudCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGRyYWZ0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkcmFmdC1ib2R5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZmxhZ1Byb2dyZXNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZsYWctcHJvZ3Jlc3MnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBmaW5hbEF1ZGl0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZpbmFsLWF1ZGl0LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgd2JEaWFnbm9zdGljID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3diLWRpYWdub3N0aWMnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB3YlN0ZXBIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3diLXN0ZXAtaGludCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IG9wdGlvbnNHcmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ29wdGlvbnMtZ3JpZCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGNpdGF0aW9uR3JvdXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2l0YXRpb24tZ3JvdXAnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBzdGFtcEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFtcC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB3YkZlZWRiYWNrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3diLWZlZWRiYWNrJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBjYXNlUmVwb3J0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS1yZXBvcnQtbW9kYWwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSByZXBvcnRLaWNrZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVwb3J0LWtpY2tlcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHJlcG9ydFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcG9ydC10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHJlcG9ydFN0YW1wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcG9ydC1zdGFtcCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHJlcG9ydEludGVncml0eSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXBvcnQtaW50ZWdyaXR5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgcmVwb3J0Q2l0YXRpb25zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcG9ydC1jaXRhdGlvbnMnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSByZXBvcnRQb2ludHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVwb3J0LXBvaW50cycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHJlcG9ydEZlZWRiYWNrTGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXBvcnQtZmVlZGJhY2stbGlzdCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHJlYXVkaXRDYXNlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlYXVkaXQtY2FzZS1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBuZXh0Q2FzZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCduZXh0LWNhc2UtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBmaW5hbFJlcG9ydE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZpbmFsLXJlcG9ydC1tb2RhbCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGZpbmFsUmFua1RpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZpbmFsLXJhbmstdGl0bGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBmaW5hbFN0YW1wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZpbmFsLXN0YW1wJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZmluYWxTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmaW5hbC1zY29yZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGZpbmFsUGFzc2VkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZpbmFsLXBhc3NlZCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGZpbmFsQmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmaW5hbC1iZXN0JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZmluYWxMZWRnZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmluYWwtbGVkZ2VyJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgcGxheUFnYWluQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BsYXktYWdhaW4tYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBsZWdlbmRNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsZWdlbmQtbW9kYWwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBjbG9zZUxlZ2VuZEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjbG9zZS1sZWdlbmQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgbGVnZW5kT2tCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGVnZW5kLW9rLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIC8vIEdhbWUgc3RhdGVcbiAgcHJpdmF0ZSBwaGFzZTogR2FtZVBoYXNlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBjYXNlSW5kZXggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuICBwcml2YXRlIGxpdmVzID0gMztcbiAgcHJpdmF0ZSBzZWxlY3RlZFBhc3NhZ2VJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJhZnRPcHRpb25JZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJhZnRDaXRhdGlvbklkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByZXNvbHV0aW9ucyA9IG5ldyBNYXA8c3RyaW5nLCBQYXNzYWdlUmVzb2x1dGlvbj4oKTtcbiAgcHJpdmF0ZSBjYXNlUmVzdWx0cyA9IG5ldyBNYXA8c3RyaW5nLCBDYXNlUmVzdWx0PigpO1xuICBwcml2YXRlIGxhc3RTdGFtcDogR3JhZGVTdGFtcCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNhdmVkOiBTYXZlZFByb2dyZXNzID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG5cbiAgcHJpdmF0ZSByYWZJZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFzdEZyYW1lVHMgPSAwO1xuICBwcml2YXRlIGxhc3RHYW1lcGFkUHJlc3MgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIGNvbnN0IHRpdGxlQ2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIGNvbnN0IHNjYWxlQ2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjYWxlLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMudGl0bGVTY2FsZSA9IG5ldyBCYWxhbmNlU2NhbGVSZW5kZXJlcih0aXRsZUNhbnZhcywgJ2hlcm8nKTtcbiAgICB0aGlzLmh1ZFNjYWxlID0gbmV3IEJhbGFuY2VTY2FsZVJlbmRlcmVyKHNjYWxlQ2FudmFzLCAnY29tcGFjdCcpO1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbnMoKTtcbiAgICB2b2lkIHRoaXMuaHlkcmF0ZVNhdmUoKTtcblxuICAgIGRvY3VtZW50LmZvbnRzPy5yZWFkeS50aGVuKCgpID0+IHtcbiAgICAgIHRoaXMudGl0bGVTY2FsZS5yZXNpemUoKTtcbiAgICAgIHRoaXMuaHVkU2NhbGUucmVzaXplKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnN0YXJ0TG9vcCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgbG9hZGVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVkUHJvZ3Jlc3M+KCdvcmlnaW5hbGl0eV9hdWRpdF9zYXZlJywgREVGQVVMVF9TQVZFKTtcbiAgICAgIGlmIChsb2FkZWQgJiYgdHlwZW9mIGxvYWRlZCA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgdGhpcy5zYXZlZCA9IHtcbiAgICAgICAgICAuLi5zdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKSxcbiAgICAgICAgICAuLi5sb2FkZWQsXG4gICAgICAgICAgYmVzdFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkLmJlc3RTY29yZSkgPyBsb2FkZWQuYmVzdFNjb3JlIDogMCxcbiAgICAgICAgICBjYXNlc1Bhc3NlZDogTnVtYmVyLmlzRmluaXRlKGxvYWRlZC5jYXNlc1Bhc3NlZCkgPyBsb2FkZWQuY2FzZXNQYXNzZWQgOiAwLFxuICAgICAgICAgIGNvbXBsZXRlZENhc2VzOlxuICAgICAgICAgICAgbG9hZGVkLmNvbXBsZXRlZENhc2VzICYmIHR5cGVvZiBsb2FkZWQuY29tcGxldGVkQ2FzZXMgPT09ICdvYmplY3QnXG4gICAgICAgICAgICAgID8geyAuLi5sb2FkZWQuY29tcGxldGVkQ2FzZXMgfVxuICAgICAgICAgICAgICA6IHt9LFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgdGhpcy5zYXZlZCA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZVRpdGxlUmVjb3JkKCk7XG5cbiAgICByZWdpc3RlckF1dG9TYXZlKFxuICAgICAgKCkgPT4gKHtcbiAgICAgICAgb3JpZ2luYWxpdHlfYXVkaXRfc2F2ZToge1xuICAgICAgICAgIC4uLnRoaXMuc2F2ZWQsXG4gICAgICAgICAgYmVzdFNjb3JlOiBNYXRoLm1heCh0aGlzLnNhdmVkLmJlc3RTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICAgIH0sXG4gICAgICB9KSxcbiAgICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfVxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRpdGxlUmVjb3JkKCk6IHZvaWQge1xuICAgIGNvbnN0IHBhc3NlZENvdW50ID0gT2JqZWN0LnZhbHVlcyh0aGlzLnNhdmVkLmNvbXBsZXRlZENhc2VzKS5maWx0ZXIoKHMpID0+IHMgPT09ICdQQVNTJykubGVuZ3RoO1xuICAgIGlmICh0aGlzLnNhdmVkLmJlc3RTY29yZSA+IDApIHtcbiAgICAgIHRoaXMudGl0bGVSZWNvcmQudGV4dENvbnRlbnQgPSBgQmVzdCBTY29yZTogJHt0aGlzLnNhdmVkLmJlc3RTY29yZX0gXHUwMEI3IENhc2VzIFBhc3NlZDogJHtwYXNzZWRDb3VudH0gLyAke0FVRElUX0NBU0VTLmxlbmd0aH1gO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRpdGxlUmVjb3JkLnRleHRDb250ZW50ID0gYCR7QVVESVRfQ0FTRVMubGVuZ3RofSBQcm9ncmVzc2l2ZSBDYXNlcyBcdTAwQjcgR3JhZGVzIDZcdTIwMTM4IEFjYWRlbWljIEludGVncml0eWA7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IHVubG9ja0F1ZGlvT25jZSA9ICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbnMoKTtcbiAgICB9O1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHVubG9ja0F1ZGlvT25jZSwgeyBvbmNlOiB0cnVlIH0pO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdW5sb2NrQXVkaW9PbmNlLCB7IG9uY2U6IHRydWUgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4ge1xuICAgICAgdGhpcy50aXRsZVNjYWxlLnJlc2l6ZSgpO1xuICAgICAgdGhpcy5odWRTY2FsZS5yZXNpemUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc3RhcnRBdWRpdEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICB9KTtcblxuICAgIHRoaXMudGl0bGVNdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b25zKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbnMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMubGVnZW5kQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5SGlnaGxpZ2h0Q2xpY2soKTtcbiAgICAgIHRoaXMubGVnZW5kTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBjbG9zZUxlZ2VuZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUhpZ2hsaWdodENsaWNrKCk7XG4gICAgICB0aGlzLmxlZ2VuZE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH07XG4gICAgdGhpcy5jbG9zZUxlZ2VuZEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGNsb3NlTGVnZW5kKTtcbiAgICB0aGlzLmxlZ2VuZE9rQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgY2xvc2VMZWdlbmQpO1xuXG4gICAgdGhpcy5zdGFtcEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc3RhbXBTZWxlY3RlZFBhc3NhZ2UoKSk7XG4gICAgdGhpcy5maW5hbEF1ZGl0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5ydW5GaW5hbENhc2VBdWRpdCgpKTtcblxuICAgIHRoaXMucmVhdWRpdENhc2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlQYXBlclJ1c3RsZSgpO1xuICAgICAgdGhpcy5jYXNlUmVwb3J0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmxvYWRDYXNlKHRoaXMuY2FzZUluZGV4KTtcbiAgICB9KTtcblxuICAgIHRoaXMubmV4dENhc2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlQYXBlclJ1c3RsZSgpO1xuICAgICAgdGhpcy5jYXNlUmVwb3J0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBpZiAodGhpcy5jYXNlSW5kZXggKyAxIDwgQVVESVRfQ0FTRVMubGVuZ3RoKSB7XG4gICAgICAgIHRoaXMubG9hZENhc2UodGhpcy5jYXNlSW5kZXggKyAxKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2hvd0ZpbmFsUmVwb3J0KCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLnBsYXlBZ2FpbkJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVBhcGVyUnVzdGxlKCk7XG4gICAgICB0aGlzLmZpbmFsUmVwb3J0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB0aGlzLmhhbmRsZUtleURvd24oZSkpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVLZXlEb3duKGU6IEtleWJvYXJkRXZlbnQpOiB2b2lkIHtcbiAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnICYmICF0aGlzLmxlZ2VuZE1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgIHRoaXMubGVnZW5kTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b25zKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICd0aXRsZScpIHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdjYXNlX3JlcG9ydCcpIHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5uZXh0Q2FzZUJ0bi5jbGljaygpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnZmluYWxfcmVwb3J0Jykge1xuICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnBsYXlBZ2FpbkJ0bi5jbGljaygpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnBoYXNlICE9PSAncGxheWluZycgfHwgIXRoaXMubGVnZW5kTW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkgcmV0dXJuO1xuXG4gICAgY29uc3QgcGFzc2FnZSA9IHRoaXMuZ2V0U2VsZWN0ZWRQYXNzYWdlKCk7XG4gICAgaWYgKHBhc3NhZ2UgJiYgIXRoaXMucmVzb2x1dGlvbnMuaGFzKHBhc3NhZ2UuaWQpKSB7XG4gICAgICBpZiAoWycxJywgJzInLCAnMycsICc0J10uaW5jbHVkZXMoZS5rZXkpKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IE51bWJlcihlLmtleSkgLSAxO1xuICAgICAgICBpZiAocGFzc2FnZS5vcHRpb25zW2lkeF0pIHtcbiAgICAgICAgICB0aGlzLnNlbGVjdE9wdGlvbihwYXNzYWdlLm9wdGlvbnNbaWR4XS5pZCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd1JpZ2h0JyB8fCBlLmtleSA9PT0gJ0Fycm93RG93bicgfHwgZS5rZXkgPT09ICdkJyB8fCBlLmtleSA9PT0gJ0QnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgY29uc3QgY3VySWR4ID0gcGFzc2FnZS5vcHRpb25zLmZpbmRJbmRleCgobykgPT4gby5pZCA9PT0gdGhpcy5kcmFmdE9wdGlvbklkKTtcbiAgICAgICAgY29uc3QgbmV4dElkeCA9IChjdXJJZHggKyAxKSAlIHBhc3NhZ2Uub3B0aW9ucy5sZW5ndGg7XG4gICAgICAgIHRoaXMuc2VsZWN0T3B0aW9uKHBhc3NhZ2Uub3B0aW9uc1tuZXh0SWR4XS5pZCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ0Fycm93VXAnIHx8IGUua2V5ID09PSAnYScgfHwgZS5rZXkgPT09ICdBJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGNvbnN0IGN1cklkeCA9IHBhc3NhZ2Uub3B0aW9ucy5maW5kSW5kZXgoKG8pID0+IG8uaWQgPT09IHRoaXMuZHJhZnRPcHRpb25JZCk7XG4gICAgICAgIGNvbnN0IG5leHRJZHggPSAoY3VySWR4IDw9IDAgPyBwYXNzYWdlLm9wdGlvbnMubGVuZ3RoIC0gMSA6IGN1cklkeCAtIDEpO1xuICAgICAgICB0aGlzLnNlbGVjdE9wdGlvbihwYXNzYWdlLm9wdGlvbnNbbmV4dElkeF0uaWQpO1xuICAgICAgfSBlbHNlIGlmIChbJ3EnLCAnUScsICd3JywgJ1cnLCAnZScsICdFJ10uaW5jbHVkZXMoZS5rZXkpKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdxJyA/IDAgOiBlLmtleS50b0xvd2VyQ2FzZSgpID09PSAndycgPyAxIDogMjtcbiAgICAgICAgaWYgKHBhc3NhZ2UuY2l0YXRpb25zW2lkeF0pIHtcbiAgICAgICAgICB0aGlzLnNlbGVjdENpdGF0aW9uKHBhc3NhZ2UuY2l0YXRpb25zW2lkeF0uaWQpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBpZiAoIXRoaXMuZHJhZnRPcHRpb25JZCAmJiBwYXNzYWdlLm9wdGlvbnNbMF0pIHtcbiAgICAgICAgICB0aGlzLnNlbGVjdE9wdGlvbihwYXNzYWdlLm9wdGlvbnNbMF0uaWQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNvbnN0IGN1ckNpdCA9IHBhc3NhZ2UuY2l0YXRpb25zLmZpbmRJbmRleCgoYykgPT4gYy5pZCA9PT0gdGhpcy5kcmFmdENpdGF0aW9uSWQpO1xuICAgICAgICAgIGNvbnN0IG5leHRDaXQgPSAoY3VyQ2l0ICsgMSkgJSBwYXNzYWdlLmNpdGF0aW9ucy5sZW5ndGg7XG4gICAgICAgICAgdGhpcy5zZWxlY3RDaXRhdGlvbihwYXNzYWdlLmNpdGF0aW9uc1tuZXh0Q2l0XS5pZCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgICAgaWYgKCF0aGlzLnN0YW1wQnRuLmRpc2FibGVkKSB7XG4gICAgICAgICAgdGhpcy5zdGFtcFNlbGVjdGVkUGFzc2FnZSgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICgoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykgJiYgIXRoaXMuZmluYWxBdWRpdEJ0bi5kaXNhYmxlZCkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5ydW5GaW5hbENhc2VBdWRpdCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcG9sbEdhbWVwYWQobm93OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIW5hdmlnYXRvci5nZXRHYW1lcGFkcyB8fCBub3cgLSB0aGlzLmxhc3RHYW1lcGFkUHJlc3MgPCAyMjApIHJldHVybjtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCk7XG4gICAgY29uc3QgcGFkID0gcGFkc1swXTtcbiAgICBpZiAoIXBhZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgYVByZXNzZWQgPSBwYWQuYnV0dG9uc1swXT8ucHJlc3NlZDtcbiAgICBjb25zdCBsZWZ0UHJlc3NlZCA9IHBhZC5idXR0b25zWzE0XT8ucHJlc3NlZCB8fCAocGFkLmF4ZXNbMF0gPz8gMCkgPCAtMC41O1xuICAgIGNvbnN0IHJpZ2h0UHJlc3NlZCA9IHBhZC5idXR0b25zWzE1XT8ucHJlc3NlZCB8fCAocGFkLmF4ZXNbMF0gPz8gMCkgPiAwLjU7XG5cbiAgICBpZiAoIWFQcmVzc2VkICYmICFsZWZ0UHJlc3NlZCAmJiAhcmlnaHRQcmVzc2VkKSByZXR1cm47XG4gICAgdGhpcy5sYXN0R2FtZXBhZFByZXNzID0gbm93O1xuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICd0aXRsZScgJiYgYVByZXNzZWQpIHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCBwYXNzYWdlID0gdGhpcy5nZXRTZWxlY3RlZFBhc3NhZ2UoKTtcbiAgICAgIGlmIChwYXNzYWdlICYmICF0aGlzLnJlc29sdXRpb25zLmhhcyhwYXNzYWdlLmlkKSkge1xuICAgICAgICBpZiAobGVmdFByZXNzZWQgfHwgcmlnaHRQcmVzc2VkKSB7XG4gICAgICAgICAgY29uc3QgY3VySWR4ID0gcGFzc2FnZS5vcHRpb25zLmZpbmRJbmRleCgobykgPT4gby5pZCA9PT0gdGhpcy5kcmFmdE9wdGlvbklkKTtcbiAgICAgICAgICBjb25zdCBkaXIgPSByaWdodFByZXNzZWQgPyAxIDogLTE7XG4gICAgICAgICAgY29uc3QgbmV4dElkeCA9IChjdXJJZHggKyBkaXIgKyBwYXNzYWdlLm9wdGlvbnMubGVuZ3RoKSAlIHBhc3NhZ2Uub3B0aW9ucy5sZW5ndGg7XG4gICAgICAgICAgdGhpcy5zZWxlY3RPcHRpb24ocGFzc2FnZS5vcHRpb25zW25leHRJZHhdLmlkKTtcbiAgICAgICAgfSBlbHNlIGlmIChhUHJlc3NlZCAmJiAhdGhpcy5zdGFtcEJ0bi5kaXNhYmxlZCkge1xuICAgICAgICAgIHRoaXMuc3RhbXBTZWxlY3RlZFBhc3NhZ2UoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhUHJlc3NlZCAmJiAhdGhpcy5maW5hbEF1ZGl0QnRuLmRpc2FibGVkKSB7XG4gICAgICAgIHRoaXMucnVuRmluYWxDYXNlQXVkaXQoKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdjYXNlX3JlcG9ydCcgJiYgYVByZXNzZWQpIHtcbiAgICAgIHRoaXMubmV4dENhc2VCdG4uY2xpY2soKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdmaW5hbF9yZXBvcnQnICYmIGFQcmVzc2VkKSB7XG4gICAgICB0aGlzLnBsYXlBZ2FpbkJ0bi5jbGljaygpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUJ1dHRvbnMoKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLnRpdGxlTXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ0F1ZGlvOiBPRkYnIDogJ0F1ZGlvOiBPTic7XG4gICAgdGhpcy5tdXRlQnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnT0ZGJyA6ICdTRlgnO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3UnVuKCk6IHZvaWQge1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmxpdmVzID0gMztcbiAgICB0aGlzLmNhc2VSZXN1bHRzLmNsZWFyKCk7XG4gICAgdGhpcy5sYXN0U3RhbXAgPSBudWxsO1xuXG4gICAgdGhpcy50aXRsZVNjcmVlbi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNhc2VSZXBvcnRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmZpbmFsUmVwb3J0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5nYW1lU2NyZWVuLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgdGhpcy5hdWRpby5wbGF5UGFwZXJSdXN0bGUoKTtcbiAgICB0aGlzLmxvYWRDYXNlKDApO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkQ2FzZShpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5jYXNlSW5kZXggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihBVURJVF9DQVNFUy5sZW5ndGggLSAxLCBpbmRleCkpO1xuICAgIHRoaXMucGhhc2UgPSAncGxheWluZyc7XG4gICAgdGhpcy5yZXNvbHV0aW9ucy5jbGVhcigpO1xuICAgIHRoaXMuZHJhZnRPcHRpb25JZCA9IG51bGw7XG4gICAgdGhpcy5kcmFmdENpdGF0aW9uSWQgPSBudWxsO1xuXG4gICAgY29uc3QgY3VycmVudCA9IHRoaXMuZ2V0Q3VycmVudENhc2UoKTtcbiAgICB0aGlzLnNlbGVjdGVkUGFzc2FnZUlkID0gY3VycmVudC5wYXNzYWdlc1swXT8uaWQgPz8gbnVsbDtcblxuICAgIHRoaXMuaHVkU2NhbGUucmVzaXplKCk7XG4gICAgdGhpcy51cGRhdGVTY2FsZUZyb21DYXNlU3RhdGUodHJ1ZSk7XG4gICAgdGhpcy5odWRTY2FsZS50cmlnZ2VyU2NhbignI0M0MjQzMicpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNjYW5uZXJTd2VlcCgpO1xuXG4gICAgdGhpcy5yZW5kZXJDYXNlSGVhZGVyKCk7XG4gICAgdGhpcy5yZW5kZXJTb3VyY2VQYW5lbCgpO1xuICAgIHRoaXMucmVuZGVyRHJhZnRQYW5lbCgpO1xuICAgIHRoaXMucmVuZGVyV29ya2JlbmNoKCk7XG4gICAgdGhpcy51cGRhdGVIdWRTdGF0cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdXJyZW50Q2FzZSgpOiBDYXNlRGF0YSB7XG4gICAgcmV0dXJuIEFVRElUX0NBU0VTW3RoaXMuY2FzZUluZGV4XTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U2VsZWN0ZWRQYXNzYWdlKCk6IEZsYWdnZWRQYXNzYWdlIHwgbnVsbCB7XG4gICAgaWYgKCF0aGlzLnNlbGVjdGVkUGFzc2FnZUlkKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gdGhpcy5nZXRDdXJyZW50Q2FzZSgpLnBhc3NhZ2VzLmZpbmQoKHApID0+IHAuaWQgPT09IHRoaXMuc2VsZWN0ZWRQYXNzYWdlSWQpID8/IG51bGw7XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVDYXNlSW50ZWdyaXR5KCk6IG51bWJlciB7XG4gICAgY29uc3QgY3VycmVudCA9IHRoaXMuZ2V0Q3VycmVudENhc2UoKTtcbiAgICBpZiAoIWN1cnJlbnQucGFzc2FnZXMubGVuZ3RoKSByZXR1cm4gMTAwO1xuXG4gICAgbGV0IHRvdGFsID0gMDtcbiAgICBmb3IgKGNvbnN0IHAgb2YgY3VycmVudC5wYXNzYWdlcykge1xuICAgICAgY29uc3QgcmVzID0gdGhpcy5yZXNvbHV0aW9ucy5nZXQocC5pZCk7XG4gICAgICBpZiAocmVzKSB7XG4gICAgICAgIHRvdGFsICs9IHJlcy5wYXNzYWdlU2NvcmU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBVbnJlc29sdmVkIHBhc3NhZ2VzIGRyYWcgaW50ZWdyaXR5IGRvd24gYmFzZWQgb24gZmxhZyBzZXZlcml0eVxuICAgICAgICB0b3RhbCArPSBwLmZsYWdLaW5kID09PSAnbGlmdCcgPyAxMiA6IDM2O1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gTWF0aC5yb3VuZCh0b3RhbCAvIGN1cnJlbnQucGFzc2FnZXMubGVuZ3RoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlU2NhbGVGcm9tQ2FzZVN0YXRlKGltbWVkaWF0ZSA9IGZhbHNlKTogdm9pZCB7XG4gICAgY29uc3QgY3VycmVudCA9IHRoaXMuZ2V0Q3VycmVudENhc2UoKTtcbiAgICBjb25zdCBpbnRlZ3JpdHkgPSB0aGlzLmNvbXB1dGVDYXNlSW50ZWdyaXR5KCk7XG4gICAgbGV0IHJpc2tDb3VudCA9IDA7XG4gICAgbGV0IHZlcmlmaWVkQ291bnQgPSAwO1xuXG4gICAgZm9yIChjb25zdCBwIG9mIGN1cnJlbnQucGFzc2FnZXMpIHtcbiAgICAgIGNvbnN0IHJlcyA9IHRoaXMucmVzb2x1dGlvbnMuZ2V0KHAuaWQpO1xuICAgICAgaWYgKCFyZXMpIHtcbiAgICAgICAgcmlza0NvdW50Kys7XG4gICAgICB9IGVsc2UgaWYgKHJlcy5zdGF0dXMgPT09ICd2ZXJpZmllZCcgfHwgcmVzLnN0YXR1cyA9PT0gJ3F1b3RlZCcpIHtcbiAgICAgICAgdmVyaWZpZWRDb3VudCsrO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmlza0NvdW50Kys7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5odWRTY2FsZS5zZXRNZXRyaWNzKGludGVncml0eSwgcmlza0NvdW50LCB2ZXJpZmllZENvdW50LCBpbW1lZGlhdGUpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDYXNlSGVhZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgdGhpcy5jYXNlS2lja2VyLnRleHRDb250ZW50ID0gYENBU0UgJHtjLmNhc2VOdW1iZXJ9IC8gJHtBVURJVF9DQVNFUy5sZW5ndGh9IFx1MDBCNyAke2MuZGlzY2lwbGluZX0gXHUwMEI3ICR7Yy5kaWZmaWN1bHR5fWA7XG4gICAgdGhpcy5jYXNlVGl0bGUudGV4dENvbnRlbnQgPSBjLnRvcGljO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIdWRTdGF0cygpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuaHVkU3RyZWFrLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc3RyZWFrKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU291cmNlUGFuZWwoKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IHRoaXMuZ2V0Q3VycmVudENhc2UoKTtcbiAgICBjb25zdCBhY3RpdmVQYXNzYWdlID0gdGhpcy5nZXRTZWxlY3RlZFBhc3NhZ2UoKTtcbiAgICBjb25zdCBhY3RpdmVSZXMgPSBhY3RpdmVQYXNzYWdlID8gdGhpcy5yZXNvbHV0aW9ucy5nZXQoYWN0aXZlUGFzc2FnZS5pZCkgOiB1bmRlZmluZWQ7XG5cbiAgICB0aGlzLnNvdXJjZVB1Yi50ZXh0Q29udGVudCA9IGMuc291cmNlLnB1YmxpY2F0aW9uO1xuICAgIHRoaXMuc291cmNlTWV0YUJhci5pbm5lckhUTUwgPSBgXG4gICAgICA8c3BhbiBjbGFzcz1cIm1ldGEtaXRlbVwiPjxzdHJvbmc+QVVUSE9SPC9zdHJvbmc+JHtjLnNvdXJjZS5hdXRob3J9PC9zcGFuPlxuICAgICAgPHNwYW4gY2xhc3M9XCJtZXRhLWl0ZW1cIj48c3Ryb25nPllFQVI8L3N0cm9uZz4ke2Muc291cmNlLnllYXJ9PC9zcGFuPlxuICAgICAgPHNwYW4gY2xhc3M9XCJtZXRhLWl0ZW1cIj48c3Ryb25nPlBBR0U8L3N0cm9uZz5wLiAke2Muc291cmNlLnBhZ2V9PC9zcGFuPlxuICAgICAgPHNwYW4gY2xhc3M9XCJtZXRhLWl0ZW1cIj48c3Ryb25nPlRJVExFPC9zdHJvbmc+XHUyMDFDJHtjLnNvdXJjZS50aXRsZX1cdTIwMUQ8L3NwYW4+XG4gICAgYDtcblxuICAgIHRoaXMuc291cmNlQm9keS5pbm5lckhUTUwgPSAnJztcbiAgICBsZXQgYWN0aXZlQ29uY2VwdCA9ICdTZWxlY3QgYSBoaWdobGlnaHRlZCBwYXNzYWdlIGluIHRoZSBTdHVkZW50IERyYWZ0IHRvIGluc3BlY3QgaXRzIHNvdXJjZSBtYXRjaC4nO1xuXG4gICAgZm9yIChjb25zdCBzIG9mIGMuc291cmNlU2VudGVuY2VzKSB7XG4gICAgICBjb25zdCBzcGFuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgc3Bhbi5jbGFzc05hbWUgPSAnc291cmNlLXNlbnRlbmNlJztcbiAgICAgIHNwYW4udGV4dENvbnRlbnQgPSBgJHtzLnRleHR9IGA7XG5cbiAgICAgIGlmIChhY3RpdmVQYXNzYWdlICYmIGFjdGl2ZVBhc3NhZ2Uuc291cmNlU2VudGVuY2VJZCA9PT0gcy5pZCkge1xuICAgICAgICBpZiAoYWN0aXZlUmVzKSB7XG4gICAgICAgICAgc3Bhbi5jbGFzc0xpc3QuYWRkKFxuICAgICAgICAgICAgYWN0aXZlUmVzLnN0YXR1cyA9PT0gJ3ZlcmlmaWVkJyB8fCBhY3RpdmVSZXMuc3RhdHVzID09PSAncXVvdGVkJ1xuICAgICAgICAgICAgICA/ICdzeW5jZWQtcGFzcydcbiAgICAgICAgICAgICAgOiBhY3RpdmVSZXMuc3RhdHVzID09PSAnd2FybmluZydcbiAgICAgICAgICAgICAgPyAnc3luY2VkLXBhdGNoJ1xuICAgICAgICAgICAgICA6ICdzeW5jZWQtbGlmdCdcbiAgICAgICAgICApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNwYW4uY2xhc3NMaXN0LmFkZChhY3RpdmVQYXNzYWdlLmZsYWdLaW5kID09PSAnbGlmdCcgPyAnc3luY2VkLWxpZnQnIDogJ3N5bmNlZC1wYXRjaCcpO1xuICAgICAgICB9XG4gICAgICAgIGlmIChzLmtleUNvbmNlcHQpIHtcbiAgICAgICAgICBhY3RpdmVDb25jZXB0ID0gYEtFWSBDT05DRVBUOiAke3Mua2V5Q29uY2VwdH1gO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLnNvdXJjZUJvZHkuYXBwZW5kQ2hpbGQoc3Bhbik7XG4gICAgfVxuXG4gICAgdGhpcy5jb25jZXB0QmFyLnRleHRDb250ZW50ID0gYWN0aXZlQ29uY2VwdDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRHJhZnRQYW5lbCgpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gdGhpcy5nZXRDdXJyZW50Q2FzZSgpO1xuICAgIHRoaXMuZHJhZnRTdHVkZW50LnRleHRDb250ZW50ID0gYCR7Yy5zdHVkZW50TmFtZX1gO1xuICAgIHRoaXMuZHJhZnRCb2R5LmlubmVySFRNTCA9ICcnO1xuXG4gICAgZm9yIChjb25zdCBzZWcgb2YgYy5kcmFmdFNlZ21lbnRzKSB7XG4gICAgICBpZiAoc2VnLnR5cGUgPT09ICdjbGVhbicpIHtcbiAgICAgICAgY29uc3QgdGV4dE5vZGUgPSBkb2N1bWVudC5jcmVhdGVUZXh0Tm9kZShzZWcudGV4dCA/PyAnJyk7XG4gICAgICAgIHRoaXMuZHJhZnRCb2R5LmFwcGVuZENoaWxkKHRleHROb2RlKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHBhc3NhZ2UgPSBjLnBhc3NhZ2VzLmZpbmQoKHApID0+IHAuaWQgPT09IHNlZy5wYXNzYWdlSWQpO1xuICAgICAgaWYgKCFwYXNzYWdlKSBjb250aW51ZTtcblxuICAgICAgY29uc3QgcmVzID0gdGhpcy5yZXNvbHV0aW9ucy5nZXQocGFzc2FnZS5pZCk7XG4gICAgICBjb25zdCBzcGFuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgc3Bhbi5jbGFzc05hbWUgPSAnZmxhZy1zcGFuJztcbiAgICAgIHNwYW4uc2V0QXR0cmlidXRlKCdyb2xlJywgJ2J1dHRvbicpO1xuICAgICAgc3Bhbi5zZXRBdHRyaWJ1dGUoJ3RhYmluZGV4JywgJzAnKTtcblxuICAgICAgY29uc3QgdGFnID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgdGFnLmNsYXNzTmFtZSA9ICdpbmxpbmUtdGFnJztcblxuICAgICAgbGV0IGJvZHlUZXh0ID0gcGFzc2FnZS5vcmlnaW5hbERyYWZ0VGV4dDtcbiAgICAgIGxldCBjaXRlVGV4dCA9ICcnO1xuICAgICAgbGV0IGNpdGVCYWQgPSBmYWxzZTtcblxuICAgICAgaWYgKCFyZXMpIHtcbiAgICAgICAgc3Bhbi5jbGFzc0xpc3QuYWRkKHBhc3NhZ2UuZmxhZ0tpbmQgPT09ICdsaWZ0JyA/ICdmbGFnLWxpZnQnIDogJ2ZsYWctcGF0Y2gnKTtcbiAgICAgICAgdGFnLmNsYXNzTGlzdC5hZGQocGFzc2FnZS5mbGFnS2luZCA9PT0gJ2xpZnQnID8gJ2xpZnQnIDogJ3BhdGNoJyk7XG4gICAgICAgIHRhZy50ZXh0Q29udGVudCA9IHBhc3NhZ2UuZmxhZ0tpbmQgPT09ICdsaWZ0JyA/ICdMSUZUJyA6ICdQQVRDSFdSSVRFJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IGNob3Nlbk9wdCA9IHBhc3NhZ2Uub3B0aW9ucy5maW5kKChvKSA9PiBvLmlkID09PSByZXMub3B0aW9uSWQpO1xuICAgICAgICBjb25zdCBjaG9zZW5DaXQgPSBwYXNzYWdlLmNpdGF0aW9ucy5maW5kKChjaXQpID0+IGNpdC5pZCA9PT0gcmVzLmNpdGF0aW9uSWQpO1xuICAgICAgICBib2R5VGV4dCA9IGNob3Nlbk9wdD8udGV4dCA/PyBwYXNzYWdlLm9yaWdpbmFsRHJhZnRUZXh0O1xuICAgICAgICBjaXRlVGV4dCA9IGNob3NlbkNpdD8udGV4dCA/PyAnJztcbiAgICAgICAgY2l0ZUJhZCA9ICFyZXMuY2l0YXRpb25Db3JyZWN0O1xuXG4gICAgICAgIGlmIChyZXMuc3RhdHVzID09PSAndmVyaWZpZWQnKSB7XG4gICAgICAgICAgc3Bhbi5jbGFzc0xpc3QuYWRkKCdmbGFnLXZlcmlmaWVkJyk7XG4gICAgICAgICAgdGFnLmNsYXNzTGlzdC5hZGQoJ3Bhc3MnKTtcbiAgICAgICAgICB0YWcudGV4dENvbnRlbnQgPSAnVkVSSUZJRUQnO1xuICAgICAgICB9IGVsc2UgaWYgKHJlcy5zdGF0dXMgPT09ICdxdW90ZWQnKSB7XG4gICAgICAgICAgc3Bhbi5jbGFzc0xpc3QuYWRkKCdmbGFnLXF1b3RlZCcpO1xuICAgICAgICAgIHRhZy5jbGFzc0xpc3QuYWRkKCdwYXNzJyk7XG4gICAgICAgICAgdGFnLnRleHRDb250ZW50ID0gJ0NJVEVEIFFVT1RFJztcbiAgICAgICAgfSBlbHNlIGlmIChyZXMuc3RhdHVzID09PSAnd2FybmluZycpIHtcbiAgICAgICAgICBzcGFuLmNsYXNzTGlzdC5hZGQoJ2ZsYWctd2FybmluZycpO1xuICAgICAgICAgIHRhZy5jbGFzc0xpc3QuYWRkKCdwYXRjaCcpO1xuICAgICAgICAgIHRhZy50ZXh0Q29udGVudCA9IHJlcy5jaXRhdGlvbkNvcnJlY3QgPyAnUEFUQ0hXUklURScgOiAnQ0lURSBFUlInO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNwYW4uY2xhc3NMaXN0LmFkZCgnZmxhZy1wbGFnaWFyaXplZCcpO1xuICAgICAgICAgIHRhZy5jbGFzc0xpc3QuYWRkKCdsaWZ0Jyk7XG4gICAgICAgICAgdGFnLnRleHRDb250ZW50ID0gJ0ZMQUdHRUQnO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNlbGVjdGVkUGFzc2FnZUlkID09PSBwYXNzYWdlLmlkKSB7XG4gICAgICAgIHNwYW4uY2xhc3NMaXN0LmFkZCgnYWN0aXZlJyk7XG4gICAgICB9XG5cbiAgICAgIHNwYW4uYXBwZW5kQ2hpbGQodGFnKTtcbiAgICAgIHNwYW4uYXBwZW5kQ2hpbGQoZG9jdW1lbnQuY3JlYXRlVGV4dE5vZGUoYm9keVRleHQpKTtcblxuICAgICAgaWYgKGNpdGVUZXh0KSB7XG4gICAgICAgIGNvbnN0IGNpdGVFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgICAgY2l0ZUVsLmNsYXNzTmFtZSA9IGBpbmxpbmUtY2l0ZSR7Y2l0ZUJhZCA/ICcgYmFkJyA6ICcnfWA7XG4gICAgICAgIGNpdGVFbC50ZXh0Q29udGVudCA9IGNpdGVUZXh0O1xuICAgICAgICBzcGFuLmFwcGVuZENoaWxkKGNpdGVFbCk7XG4gICAgICB9XG5cbiAgICAgIHNwYW4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNlbGVjdFBhc3NhZ2UocGFzc2FnZS5pZCkpO1xuICAgICAgc3Bhbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5zZWxlY3RQYXNzYWdlKHBhc3NhZ2UuaWQpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5kcmFmdEJvZHkuYXBwZW5kQ2hpbGQoc3Bhbik7XG4gICAgfVxuXG4gICAgY29uc3QgcmVzb2x2ZWRDb3VudCA9IHRoaXMucmVzb2x1dGlvbnMuc2l6ZTtcbiAgICBjb25zdCB0b3RhbENvdW50ID0gYy5wYXNzYWdlcy5sZW5ndGg7XG4gICAgdGhpcy5mbGFnUHJvZ3Jlc3MudGV4dENvbnRlbnQgPSBgJHtyZXNvbHZlZENvdW50fSAvICR7dG90YWxDb3VudH0gRmxhZ2dlZCBQYXNzYWdlcyBTdGFtcGVkYDtcbiAgICB0aGlzLmZpbmFsQXVkaXRCdG4uZGlzYWJsZWQgPSByZXNvbHZlZENvdW50IDwgdG90YWxDb3VudDtcbiAgfVxuXG4gIHByaXZhdGUgc2VsZWN0UGFzc2FnZShwYXNzYWdlSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRQYXNzYWdlSWQgPSBwYXNzYWdlSWQ7XG4gICAgY29uc3QgZXhpc3RpbmcgPSB0aGlzLnJlc29sdXRpb25zLmdldChwYXNzYWdlSWQpO1xuICAgIHRoaXMuZHJhZnRPcHRpb25JZCA9IGV4aXN0aW5nPy5vcHRpb25JZCA/PyBudWxsO1xuICAgIHRoaXMuZHJhZnRDaXRhdGlvbklkID0gZXhpc3Rpbmc/LmNpdGF0aW9uSWQgPz8gbnVsbDtcblxuICAgIHRoaXMuYXVkaW8ucGxheUhpZ2hsaWdodENsaWNrKCk7XG4gICAgdGhpcy5yZW5kZXJTb3VyY2VQYW5lbCgpO1xuICAgIHRoaXMucmVuZGVyRHJhZnRQYW5lbCgpO1xuICAgIHRoaXMucmVuZGVyV29ya2JlbmNoKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcldvcmtiZW5jaCgpOiB2b2lkIHtcbiAgICBjb25zdCBwYXNzYWdlID0gdGhpcy5nZXRTZWxlY3RlZFBhc3NhZ2UoKTtcbiAgICBpZiAoIXBhc3NhZ2UpIHJldHVybjtcblxuICAgIGNvbnN0IHJlcyA9IHRoaXMucmVzb2x1dGlvbnMuZ2V0KHBhc3NhZ2UuaWQpO1xuICAgIGNvbnN0IGlzTG9ja2VkID0gQm9vbGVhbihyZXMpO1xuXG4gICAgLy8gRGlhZ25vc3RpYyBwaWxsXG4gICAgdGhpcy53YkRpYWdub3N0aWMuY2xhc3NOYW1lID0gJ2RpYWdub3N0aWMtcGlsbCc7XG4gICAgaWYgKCFyZXMpIHtcbiAgICAgIHRoaXMud2JEaWFnbm9zdGljLmNsYXNzTGlzdC5hZGQocGFzc2FnZS5mbGFnS2luZCA9PT0gJ2xpZnQnID8gJ2xpZnQnIDogJ3BhdGNoJyk7XG4gICAgICB0aGlzLndiRGlhZ25vc3RpYy50ZXh0Q29udGVudCA9IHBhc3NhZ2UuZGlhZ25vc3RpYztcbiAgICB9IGVsc2UgaWYgKHJlcy5zdGF0dXMgPT09ICd2ZXJpZmllZCcgfHwgcmVzLnN0YXR1cyA9PT0gJ3F1b3RlZCcpIHtcbiAgICAgIHRoaXMud2JEaWFnbm9zdGljLmNsYXNzTGlzdC5hZGQoJ3Bhc3MnKTtcbiAgICAgIHRoaXMud2JEaWFnbm9zdGljLnRleHRDb250ZW50ID0gYFNUQU1QRUQgXHUwMEI3ICR7cmVzLnN0YXR1cyA9PT0gJ3F1b3RlZCcgPyAnVmFsaWQgRGlyZWN0IFF1b3RlJyA6ICdHZW51aW5lIFN0cnVjdHVyYWwgUGFyYXBocmFzZSd9ICgke3Jlcy5wYXNzYWdlU2NvcmV9JSBJbnRlZ3JpdHkpYDtcbiAgICB9IGVsc2UgaWYgKHJlcy5zdGF0dXMgPT09ICd3YXJuaW5nJykge1xuICAgICAgdGhpcy53YkRpYWdub3N0aWMuY2xhc3NMaXN0LmFkZCgncGF0Y2gnKTtcbiAgICAgIHRoaXMud2JEaWFnbm9zdGljLnRleHRDb250ZW50ID0gYFNUQU1QRUQgXHUwMEI3IE5lZWRzIFJldmlzaW9uICgke3Jlcy5wYXNzYWdlU2NvcmV9JSBJbnRlZ3JpdHkpYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy53YkRpYWdub3N0aWMuY2xhc3NMaXN0LmFkZCgnbGlmdCcpO1xuICAgICAgdGhpcy53YkRpYWdub3N0aWMudGV4dENvbnRlbnQgPSBgU1RBTVBFRCBcdTAwQjcgUGxhZ2lhcmlzbSBSaXNrIFJlbWFpbnMgKCR7cmVzLnBhc3NhZ2VTY29yZX0lIEludGVncml0eSlgO1xuICAgIH1cblxuICAgIHRoaXMud2JTdGVwSGludC50ZXh0Q29udGVudCA9IGlzTG9ja2VkXG4gICAgICA/ICdQYXNzYWdlIFN0YW1wZWQgXHUwMEI3IENsaWNrIGFub3RoZXIgZmxhZyBvciBSdW4gRmluYWwgQXVkaXQnXG4gICAgICA6ICdTdGVwIDE6IENob29zZSBSZXdyaXRlICgxXHUyMDEzNCkgXHUwMEI3IFN0ZXAgMjogU3RhbXAgQ2l0YXRpb24gKFEvVy9FKSc7XG5cbiAgICAvLyBPcHRpb25zIGdyaWRcbiAgICB0aGlzLm9wdGlvbnNHcmlkLmlubmVySFRNTCA9ICcnO1xuICAgIHBhc3NhZ2Uub3B0aW9ucy5mb3JFYWNoKChvcHQsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdvcHRpb24tY2FyZCc7XG4gICAgICBidG4uZGlzYWJsZWQgPSBpc0xvY2tlZDtcbiAgICAgIGlmICh0aGlzLmRyYWZ0T3B0aW9uSWQgPT09IG9wdC5pZCkge1xuICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgnc2VsZWN0ZWQnKTtcbiAgICAgIH1cblxuICAgICAgY29uc3Qga2V5QmFkZ2UgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBrZXlCYWRnZS5jbGFzc05hbWUgPSAnb3B0aW9uLWtleSc7XG4gICAgICBrZXlCYWRnZS50ZXh0Q29udGVudCA9IE9QVElPTl9LRVlTW2lkeF0gPz8gU3RyaW5nKGlkeCArIDEpO1xuXG4gICAgICBjb25zdCBjb3B5ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgY29weS50ZXh0Q29udGVudCA9IG9wdC50ZXh0O1xuXG4gICAgICBidG4uYXBwZW5kQ2hpbGQoa2V5QmFkZ2UpO1xuICAgICAgYnRuLmFwcGVuZENoaWxkKGNvcHkpO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zZWxlY3RPcHRpb24ob3B0LmlkKSk7XG4gICAgICB0aGlzLm9wdGlvbnNHcmlkLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG5cbiAgICAvLyBDaXRhdGlvbiBwaWxsc1xuICAgIHRoaXMuY2l0YXRpb25Hcm91cC5pbm5lckhUTUwgPSAnJztcbiAgICBjb25zdCBjaXRMYWJlbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICBjaXRMYWJlbC5jbGFzc05hbWUgPSAnd29ya2JlbmNoLXN0ZXAtbGFiZWwnO1xuICAgIGNpdExhYmVsLnRleHRDb250ZW50ID0gJ0NpdGF0aW9uIFN0YW1wOic7XG4gICAgdGhpcy5jaXRhdGlvbkdyb3VwLmFwcGVuZENoaWxkKGNpdExhYmVsKTtcblxuICAgIHBhc3NhZ2UuY2l0YXRpb25zLmZvckVhY2goKGNpdCkgPT4ge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdjaXRhdGlvbi1waWxsJztcbiAgICAgIGJ0bi5kaXNhYmxlZCA9IGlzTG9ja2VkO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gY2l0LnRleHQ7XG4gICAgICBpZiAodGhpcy5kcmFmdENpdGF0aW9uSWQgPT09IGNpdC5pZCkge1xuICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgnc2VsZWN0ZWQnKTtcbiAgICAgIH1cbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2VsZWN0Q2l0YXRpb24oY2l0LmlkKSk7XG4gICAgICB0aGlzLmNpdGF0aW9uR3JvdXAuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc3RhbXBCdG4uZGlzYWJsZWQgPSBpc0xvY2tlZCB8fCAhdGhpcy5kcmFmdE9wdGlvbklkIHx8ICF0aGlzLmRyYWZ0Q2l0YXRpb25JZDtcbiAgICB0aGlzLnN0YW1wQnRuLnRleHRDb250ZW50ID0gaXNMb2NrZWQgPyAnU3RhbXBlZCBcdTI3MTMnIDogJ1N0YW1wICYgVmVyaWZ5JztcblxuICAgIC8vIEltbWVkaWF0ZSBzY2FubmVyIGZlZWRiYWNrIGlmIGxvY2tlZFxuICAgIGlmIChyZXMpIHtcbiAgICAgIGNvbnN0IG9wdCA9IHBhc3NhZ2Uub3B0aW9ucy5maW5kKChvKSA9PiBvLmlkID09PSByZXMub3B0aW9uSWQpO1xuICAgICAgY29uc3QgY2l0ID0gcGFzc2FnZS5jaXRhdGlvbnMuZmluZCgoYykgPT4gYy5pZCA9PT0gcmVzLmNpdGF0aW9uSWQpO1xuICAgICAgdGhpcy53YkZlZWRiYWNrLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicsICdwYXNzJywgJ3dhcm4nLCAnZmFpbCcpO1xuICAgICAgdGhpcy53YkZlZWRiYWNrLmNsYXNzTGlzdC5hZGQoXG4gICAgICAgIHJlcy5zdGF0dXMgPT09ICd2ZXJpZmllZCcgfHwgcmVzLnN0YXR1cyA9PT0gJ3F1b3RlZCdcbiAgICAgICAgICA/ICdwYXNzJ1xuICAgICAgICAgIDogcmVzLnN0YXR1cyA9PT0gJ3dhcm5pbmcnXG4gICAgICAgICAgPyAnd2FybidcbiAgICAgICAgICA6ICdmYWlsJ1xuICAgICAgKTtcbiAgICAgIGNvbnN0IGNpdGVOb3RlID0gcmVzLmNpdGF0aW9uQ29ycmVjdFxuICAgICAgICA/ICdFeGFjdCBjaXRhdGlvbiB2ZXJpZmllZC4nXG4gICAgICAgIDogYENpdGF0aW9uIGlzc3VlOiAke2NpdD8uZXJyb3JSZWFzb24gPz8gJ0NoZWNrIGF1dGhvciwgeWVhciwgYW5kIHBhZ2UuJ31gO1xuICAgICAgdGhpcy53YkZlZWRiYWNrLnRleHRDb250ZW50ID0gYCR7b3B0Py5sYWJlbCA/PyAnQXVkaXQnfTogJHtvcHQ/LmZlZWRiYWNrID8/ICcnfSAke2NpdGVOb3RlfWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMud2JGZWVkYmFjay5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNlbGVjdE9wdGlvbihvcHRpb25JZDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgcGFzc2FnZSA9IHRoaXMuZ2V0U2VsZWN0ZWRQYXNzYWdlKCk7XG4gICAgaWYgKCFwYXNzYWdlIHx8IHRoaXMucmVzb2x1dGlvbnMuaGFzKHBhc3NhZ2UuaWQpKSByZXR1cm47XG4gICAgdGhpcy5kcmFmdE9wdGlvbklkID0gb3B0aW9uSWQ7XG4gICAgdGhpcy5hdWRpby5wbGF5SGlnaGxpZ2h0Q2xpY2soKTtcbiAgICB0aGlzLnJlbmRlcldvcmtiZW5jaCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZWxlY3RDaXRhdGlvbihjaXRhdGlvbklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBwYXNzYWdlID0gdGhpcy5nZXRTZWxlY3RlZFBhc3NhZ2UoKTtcbiAgICBpZiAoIXBhc3NhZ2UgfHwgdGhpcy5yZXNvbHV0aW9ucy5oYXMocGFzc2FnZS5pZCkpIHJldHVybjtcbiAgICB0aGlzLmRyYWZ0Q2l0YXRpb25JZCA9IGNpdGF0aW9uSWQ7XG4gICAgdGhpcy5hdWRpby5wbGF5SGlnaGxpZ2h0Q2xpY2soKTtcbiAgICB0aGlzLnJlbmRlcldvcmtiZW5jaCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFtcFNlbGVjdGVkUGFzc2FnZSgpOiB2b2lkIHtcbiAgICBjb25zdCBwYXNzYWdlID0gdGhpcy5nZXRTZWxlY3RlZFBhc3NhZ2UoKTtcbiAgICBpZiAoIXBhc3NhZ2UgfHwgdGhpcy5yZXNvbHV0aW9ucy5oYXMocGFzc2FnZS5pZCkpIHJldHVybjtcbiAgICBpZiAoIXRoaXMuZHJhZnRPcHRpb25JZCB8fCAhdGhpcy5kcmFmdENpdGF0aW9uSWQpIHJldHVybjtcblxuICAgIGNvbnN0IGNob3Nlbk9wdCA9IHBhc3NhZ2Uub3B0aW9ucy5maW5kKChvKSA9PiBvLmlkID09PSB0aGlzLmRyYWZ0T3B0aW9uSWQpO1xuICAgIGNvbnN0IGNob3NlbkNpdCA9IHBhc3NhZ2UuY2l0YXRpb25zLmZpbmQoKGMpID0+IGMuaWQgPT09IHRoaXMuZHJhZnRDaXRhdGlvbklkKTtcbiAgICBpZiAoIWNob3Nlbk9wdCB8fCAhY2hvc2VuQ2l0KSByZXR1cm47XG5cbiAgICBjb25zdCBpc0dvb2RXcml0ZSA9IGNob3Nlbk9wdC52ZXJkaWN0ID09PSAncGFyYXBocmFzZScgfHwgY2hvc2VuT3B0LnZlcmRpY3QgPT09ICdxdW90ZSc7XG4gICAgY29uc3QgY2l0YXRpb25QZW5hbHR5ID0gY2hvc2VuQ2l0LmlzQ29ycmVjdCA/IDAgOiAyNTtcbiAgICBjb25zdCBwYXNzYWdlU2NvcmUgPSBNYXRoLm1heCgwLCBjaG9zZW5PcHQuaW50ZWdyaXR5RGVsdGEgLSBjaXRhdGlvblBlbmFsdHkpO1xuXG4gICAgbGV0IHN0YXR1czogUGFzc2FnZVJlc29sdXRpb25bJ3N0YXR1cyddO1xuICAgIGlmIChpc0dvb2RXcml0ZSAmJiBjaG9zZW5DaXQuaXNDb3JyZWN0KSB7XG4gICAgICBzdGF0dXMgPSBjaG9zZW5PcHQudmVyZGljdCA9PT0gJ3F1b3RlJyA/ICdxdW90ZWQnIDogJ3ZlcmlmaWVkJztcbiAgICB9IGVsc2UgaWYgKGNob3Nlbk9wdC52ZXJkaWN0ID09PSAnbGlmdCcgfHwgY2hvc2VuT3B0LnZlcmRpY3QgPT09ICdkaXN0b3J0ZWQnKSB7XG4gICAgICBzdGF0dXMgPSAncGxhZ2lhcml6ZWQnO1xuICAgIH0gZWxzZSB7XG4gICAgICBzdGF0dXMgPSAnd2FybmluZyc7XG4gICAgfVxuXG4gICAgY29uc3QgcmVzb2x1dGlvbjogUGFzc2FnZVJlc29sdXRpb24gPSB7XG4gICAgICBwYXNzYWdlSWQ6IHBhc3NhZ2UuaWQsXG4gICAgICBvcHRpb25JZDogY2hvc2VuT3B0LmlkLFxuICAgICAgY2l0YXRpb25JZDogY2hvc2VuQ2l0LmlkLFxuICAgICAgdmVyZGljdDogY2hvc2VuT3B0LnZlcmRpY3QsXG4gICAgICBjaXRhdGlvbkNvcnJlY3Q6IGNob3NlbkNpdC5pc0NvcnJlY3QsXG4gICAgICBwYXNzYWdlU2NvcmUsXG4gICAgICBzdGF0dXMsXG4gICAgfTtcblxuICAgIHRoaXMucmVzb2x1dGlvbnMuc2V0KHBhc3NhZ2UuaWQsIHJlc29sdXRpb24pO1xuXG4gICAgLy8gVXBkYXRlIHNjb3JlLCBzdHJlYWssIGF1ZGlvLCBhbmQgc2NhbGUgcGh5c2ljc1xuICAgIHRoaXMuYXVkaW8ucGxheVN0YW1wVGh1ZChmYWxzZSk7XG4gICAgaWYgKHN0YXR1cyA9PT0gJ3ZlcmlmaWVkJyB8fCBzdGF0dXMgPT09ICdxdW90ZWQnKSB7XG4gICAgICB0aGlzLnN0cmVhayArPSAxO1xuICAgICAgdGhpcy5zY29yZSArPSAxMDAgKyB0aGlzLnN0cmVhayAqIDIwO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U3VjY2Vzc0NoaW1lKCk7XG4gICAgICB0aGlzLmh1ZFNjYWxlLnRyaWdnZXJTY2FuKCcjMEQ4NTY2Jyk7XG4gICAgICB0aGlzLmh1ZFNjYWxlLnRyaWdnZXJCdXJzdCgnIzBEODU2NicsIDE0KTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTUpO1xuICAgIH0gZWxzZSBpZiAoc3RhdHVzID09PSAnd2FybmluZycpIHtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMuc2NvcmUgKz0gNDA7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlXYXJuaW5nVG9uZSgpO1xuICAgICAgdGhpcy5odWRTY2FsZS50cmlnZ2VyU2NhbignI0M5NkEwOScpO1xuICAgICAgdGhpcy5odWRTY2FsZS50cmlnZ2VyQnVyc3QoJyNDOTZBMDknLCAxMCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLmxpdmVzIC0gMSk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlFcnJvckJ1enooKTtcbiAgICAgIHRoaXMuaHVkU2NhbGUudHJpZ2dlclNjYW4oJyNDNDI0MzInKTtcbiAgICAgIHRoaXMuaHVkU2NhbGUudHJpZ2dlckJ1cnN0KCcjQzQyNDMyJywgMTApO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlU2NhbGVGcm9tQ2FzZVN0YXRlKGZhbHNlKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZFN0YXRzKCk7XG5cbiAgICAvLyBBdXRvLWFkdmFuY2Ugc2VsZWN0aW9uIHRvIG5leHQgdW5yZXNvbHZlZCBmbGFnIGlmIG9uZSByZW1haW5zXG4gICAgY29uc3QgY3VycmVudCA9IHRoaXMuZ2V0Q3VycmVudENhc2UoKTtcbiAgICBjb25zdCBuZXh0VW5yZXNvbHZlZCA9IGN1cnJlbnQucGFzc2FnZXMuZmluZCgocCkgPT4gIXRoaXMucmVzb2x1dGlvbnMuaGFzKHAuaWQpKTtcbiAgICBpZiAobmV4dFVucmVzb2x2ZWQpIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRQYXNzYWdlSWQgPSBuZXh0VW5yZXNvbHZlZC5pZDtcbiAgICAgIHRoaXMuZHJhZnRPcHRpb25JZCA9IG51bGw7XG4gICAgICB0aGlzLmRyYWZ0Q2l0YXRpb25JZCA9IG51bGw7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJTb3VyY2VQYW5lbCgpO1xuICAgIHRoaXMucmVuZGVyRHJhZnRQYW5lbCgpO1xuICAgIHRoaXMucmVuZGVyV29ya2JlbmNoKCk7XG4gIH1cblxuICBwcml2YXRlIHJ1bkZpbmFsQ2FzZUF1ZGl0KCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgaWYgKHRoaXMucmVzb2x1dGlvbnMuc2l6ZSA8IGMucGFzc2FnZXMubGVuZ3RoKSByZXR1cm47XG5cbiAgICBjb25zdCBpbnRlZ3JpdHlQZXJjZW50ID0gdGhpcy5jb21wdXRlQ2FzZUludGVncml0eSgpO1xuICAgIGNvbnN0IHJlc29sdXRpb25MaXN0ID0gYy5wYXNzYWdlc1xuICAgICAgLm1hcCgocCkgPT4gdGhpcy5yZXNvbHV0aW9ucy5nZXQocC5pZCkpXG4gICAgICAuZmlsdGVyKChyKTogciBpcyBQYXNzYWdlUmVzb2x1dGlvbiA9PiBCb29sZWFuKHIpKTtcblxuICAgIGNvbnN0IGhhc0xpZnRPckRpc3RvcnQgPSByZXNvbHV0aW9uTGlzdC5zb21lKChyKSA9PiByLnN0YXR1cyA9PT0gJ3BsYWdpYXJpemVkJyk7XG4gICAgbGV0IHN0YW1wOiBHcmFkZVN0YW1wO1xuICAgIGlmIChpbnRlZ3JpdHlQZXJjZW50ID49IDg1ICYmICFoYXNMaWZ0T3JEaXN0b3J0KSB7XG4gICAgICBzdGFtcCA9ICdQQVNTJztcbiAgICB9IGVsc2UgaWYgKGludGVncml0eVBlcmNlbnQgPj0gNTApIHtcbiAgICAgIHN0YW1wID0gJ1JFVklTRSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHN0YW1wID0gJ1BMQUdJQVJJWkVEJztcbiAgICB9XG5cbiAgICBjb25zdCBjb3JyZWN0Q2l0YXRpb25zID0gcmVzb2x1dGlvbkxpc3QuZmlsdGVyKChyKSA9PiByLmNpdGF0aW9uQ29ycmVjdCkubGVuZ3RoO1xuICAgIGNvbnN0IGJvbnVzUG9pbnRzID0gc3RhbXAgPT09ICdQQVNTJyA/IDE1MCA6IHN0YW1wID09PSAnUkVWSVNFJyA/IDUwIDogMDtcbiAgICB0aGlzLnNjb3JlICs9IGJvbnVzUG9pbnRzO1xuICAgIHRoaXMubGFzdFN0YW1wID0gc3RhbXA7XG5cbiAgICBjb25zdCByZXN1bHQ6IENhc2VSZXN1bHQgPSB7XG4gICAgICBjYXNlSWQ6IGMuaWQsXG4gICAgICBjYXNlTnVtYmVyOiBjLmNhc2VOdW1iZXIsXG4gICAgICB0b3BpYzogYy50b3BpYyxcbiAgICAgIHN0YW1wLFxuICAgICAgaW50ZWdyaXR5UGVyY2VudCxcbiAgICAgIHBvaW50c0Vhcm5lZDogYm9udXNQb2ludHMgKyByZXNvbHV0aW9uTGlzdC5yZWR1Y2UoKGFjYywgcikgPT4gYWNjICsgci5wYXNzYWdlU2NvcmUsIDApLFxuICAgICAgY2l0YXRpb25BY2N1cmFjeTogTWF0aC5yb3VuZCgoY29ycmVjdENpdGF0aW9ucyAvIGMucGFzc2FnZXMubGVuZ3RoKSAqIDEwMCksXG4gICAgICByZXNvbHV0aW9uczogcmVzb2x1dGlvbkxpc3QsXG4gICAgfTtcblxuICAgIHRoaXMuY2FzZVJlc3VsdHMuc2V0KGMuaWQsIHJlc3VsdCk7XG4gICAgdGhpcy5wZXJzaXN0Q2FzZU91dGNvbWUoYy5pZCwgc3RhbXApO1xuXG4gICAgdGhpcy5waGFzZSA9ICdjYXNlX3JlcG9ydCc7XG4gICAgdGhpcy51cGRhdGVIdWRTdGF0cygpO1xuICAgIHRoaXMuYXVkaW8ucGxheUNhc2VWZXJkaWN0KHN0YW1wKTtcbiAgICB0aGlzLmh1ZFNjYWxlLnRyaWdnZXJTY2FuKHN0YW1wID09PSAnUEFTUycgPyAnIzBEODU2NicgOiBzdGFtcCA9PT0gJ1JFVklTRScgPyAnI0M5NkEwOScgOiAnI0M0MjQzMicpO1xuXG4gICAgLy8gUG9wdWxhdGUgQ2FzZSBSZXBvcnQgTW9kYWxcbiAgICB0aGlzLnJlcG9ydEtpY2tlci50ZXh0Q29udGVudCA9IGBDQVNFICR7Yy5jYXNlTnVtYmVyfSBBVURJVCBDT01QTEVURSBcdTAwQjcgJHtjLmRpc2NpcGxpbmV9YDtcbiAgICB0aGlzLnJlcG9ydFRpdGxlLnRleHRDb250ZW50ID0gYy50b3BpYztcblxuICAgIHRoaXMucmVwb3J0U3RhbXAuY2xhc3NOYW1lID0gYHN0YW1wLXNlYWwgJHtzdGFtcH1gO1xuICAgIHRoaXMucmVwb3J0U3RhbXAudGV4dENvbnRlbnQgPSBzdGFtcDtcblxuICAgIHRoaXMucmVwb3J0SW50ZWdyaXR5LnRleHRDb250ZW50ID0gYCR7aW50ZWdyaXR5UGVyY2VudH0lYDtcbiAgICB0aGlzLnJlcG9ydENpdGF0aW9ucy50ZXh0Q29udGVudCA9IGAke2NvcnJlY3RDaXRhdGlvbnN9IC8gJHtjLnBhc3NhZ2VzLmxlbmd0aH1gO1xuICAgIHRoaXMucmVwb3J0UG9pbnRzLnRleHRDb250ZW50ID0gYCske3Jlc3VsdC5wb2ludHNFYXJuZWR9YDtcblxuICAgIHRoaXMucmVwb3J0RmVlZGJhY2tMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGMucGFzc2FnZXMuZm9yRWFjaCgocCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCByZXMgPSB0aGlzLnJlc29sdXRpb25zLmdldChwLmlkKTtcbiAgICAgIGlmICghcmVzKSByZXR1cm47XG4gICAgICBjb25zdCBvcHQgPSBwLm9wdGlvbnMuZmluZCgobykgPT4gby5pZCA9PT0gcmVzLm9wdGlvbklkKTtcbiAgICAgIGNvbnN0IGNpdCA9IHAuY2l0YXRpb25zLmZpbmQoKHgpID0+IHguaWQgPT09IHJlcy5jaXRhdGlvbklkKTtcblxuICAgICAgY29uc3QgaXRlbSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY29uc3QgdG9uZSA9XG4gICAgICAgIHJlcy5zdGF0dXMgPT09ICd2ZXJpZmllZCcgfHwgcmVzLnN0YXR1cyA9PT0gJ3F1b3RlZCdcbiAgICAgICAgICA/ICdwYXNzJ1xuICAgICAgICAgIDogcmVzLnN0YXR1cyA9PT0gJ3dhcm5pbmcnXG4gICAgICAgICAgPyAnd2FybidcbiAgICAgICAgICA6ICdmYWlsJztcbiAgICAgIGl0ZW0uY2xhc3NOYW1lID0gYGZlZWRiYWNrLWl0ZW0gJHt0b25lfWA7XG5cbiAgICAgIGNvbnN0IGhlYWQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGhlYWQuY2xhc3NOYW1lID0gJ2ZlZWRiYWNrLWl0ZW0taGVhZCc7XG4gICAgICBoZWFkLmlubmVySFRNTCA9IGA8c3Bhbj5QQVNTQUdFICR7aWR4ICsgMX0gXHUwMEI3ICR7b3B0Py5sYWJlbCA/PyAnQXVkaXRlZCd9PC9zcGFuPjxzcGFuPiR7cmVzLnBhc3NhZ2VTY29yZX0lPC9zcGFuPmA7XG5cbiAgICAgIGNvbnN0IGJvZHkgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdwJyk7XG4gICAgICBjb25zdCBjaXRNc2cgPSByZXMuY2l0YXRpb25Db3JyZWN0XG4gICAgICAgID8gYENpdGF0aW9uICR7Y2l0Py50ZXh0ID8/ICcnfSBtYXRjaGVzIHRoZSBzb3VyY2UuYFxuICAgICAgICA6IGBDaXRhdGlvbiAke2NpdD8udGV4dCA/PyAnJ30gZXJyb3I6ICR7Y2l0Py5lcnJvclJlYXNvbiA/PyAnSW5jb3JyZWN0IGZvcm1hdC4nfWA7XG4gICAgICBib2R5LnRleHRDb250ZW50ID0gYCR7b3B0Py5mZWVkYmFjayA/PyAnJ30gJHtjaXRNc2d9YDtcblxuICAgICAgaXRlbS5hcHBlbmRDaGlsZChoZWFkKTtcbiAgICAgIGl0ZW0uYXBwZW5kQ2hpbGQoYm9keSk7XG4gICAgICB0aGlzLnJlcG9ydEZlZWRiYWNrTGlzdC5hcHBlbmRDaGlsZChpdGVtKTtcbiAgICB9KTtcblxuICAgIHRoaXMubmV4dENhc2VCdG4udGV4dENvbnRlbnQgPVxuICAgICAgdGhpcy5jYXNlSW5kZXggKyAxIDwgQVVESVRfQ0FTRVMubGVuZ3RoID8gJ05leHQgQ2FzZSBcdTIxOTInIDogJ1ZpZXcgTWVudG9yIFJlcG9ydCBcdTIxOTInO1xuXG4gICAgdGhpcy5jYXNlUmVwb3J0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RDYXNlT3V0Y29tZShjYXNlSWQ6IHN0cmluZywgc3RhbXA6IEdyYWRlU3RhbXApOiB2b2lkIHtcbiAgICBjb25zdCBwcmV2ID0gdGhpcy5zYXZlZC5jb21wbGV0ZWRDYXNlc1tjYXNlSWRdO1xuICAgIGlmIChwcmV2ICE9PSAnUEFTUycgfHwgc3RhbXAgPT09ICdQQVNTJykge1xuICAgICAgdGhpcy5zYXZlZC5jb21wbGV0ZWRDYXNlc1tjYXNlSWRdID0gc3RhbXA7XG4gICAgfVxuICAgIHRoaXMuc2F2ZWQuYmVzdFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlZC5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuc2F2ZWQuY2FzZXNQYXNzZWQgPSBPYmplY3QudmFsdWVzKHRoaXMuc2F2ZWQuY29tcGxldGVkQ2FzZXMpLmZpbHRlcigocykgPT4gcyA9PT0gJ1BBU1MnKS5sZW5ndGg7XG4gICAgdGhpcy51cGRhdGVUaXRsZVJlY29yZCgpO1xuICAgIHZvaWQgc2F2ZVN0YXRlKCdvcmlnaW5hbGl0eV9hdWRpdF9zYXZlJywgdGhpcy5zYXZlZCk7XG4gIH1cblxuICBwcml2YXRlIHNob3dGaW5hbFJlcG9ydCgpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gJ2ZpbmFsX3JlcG9ydCc7XG4gICAgY29uc3QgcmVzdWx0cyA9IEFVRElUX0NBU0VTLm1hcCgoYykgPT4gdGhpcy5jYXNlUmVzdWx0cy5nZXQoYy5pZCkpLmZpbHRlcihcbiAgICAgIChyKTogciBpcyBDYXNlUmVzdWx0ID0+IEJvb2xlYW4ocilcbiAgICApO1xuICAgIGNvbnN0IHBhc3NlZENvdW50ID0gcmVzdWx0cy5maWx0ZXIoKHIpID0+IHIuc3RhbXAgPT09ICdQQVNTJykubGVuZ3RoO1xuXG4gICAgbGV0IHJhbmsgPSAnSnVuaW9yIEVkaXRvcmlhbCBSZXZpZXdlcic7XG4gICAgbGV0IHN0YW1wVGV4dDogR3JhZGVTdGFtcCA9ICdSRVZJU0UnO1xuICAgIGlmIChwYXNzZWRDb3VudCA9PT0gQVVESVRfQ0FTRVMubGVuZ3RoKSB7XG4gICAgICByYW5rID0gJ01hc3RlciBJbnRlZ3JpdHkgQXVkaXRvcic7XG4gICAgICBzdGFtcFRleHQgPSAnUEFTUyc7XG4gICAgfSBlbHNlIGlmIChwYXNzZWRDb3VudCA+PSAzKSB7XG4gICAgICByYW5rID0gJ1NlbmlvciBBY2FkZW1pYyBNZW50b3InO1xuICAgICAgc3RhbXBUZXh0ID0gJ1BBU1MnO1xuICAgIH0gZWxzZSBpZiAocGFzc2VkQ291bnQgPT09IDApIHtcbiAgICAgIHJhbmsgPSAnVHJhaW5lZSBBdWRpdG9yJztcbiAgICAgIHN0YW1wVGV4dCA9ICdQTEFHSUFSSVpFRCc7XG4gICAgfVxuXG4gICAgdGhpcy5maW5hbFJhbmtUaXRsZS50ZXh0Q29udGVudCA9IHJhbms7XG4gICAgdGhpcy5maW5hbFN0YW1wLmNsYXNzTmFtZSA9IGBzdGFtcC1zZWFsICR7c3RhbXBUZXh0fWA7XG4gICAgdGhpcy5maW5hbFN0YW1wLnRleHRDb250ZW50ID0gcGFzc2VkQ291bnQgPj0gMyA/ICdDRVJUSUZJRUQnIDogc3RhbXBUZXh0O1xuXG4gICAgdGhpcy5maW5hbFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuZmluYWxQYXNzZWQudGV4dENvbnRlbnQgPSBgJHtwYXNzZWRDb3VudH0gLyAke0FVRElUX0NBU0VTLmxlbmd0aH1gO1xuICAgIHRoaXMuZmluYWxCZXN0LnRleHRDb250ZW50ID0gU3RyaW5nKE1hdGgubWF4KHRoaXMuc2F2ZWQuYmVzdFNjb3JlLCB0aGlzLnNjb3JlKSk7XG5cbiAgICB0aGlzLmZpbmFsTGVkZ2VyLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgciBvZiByZXN1bHRzKSB7XG4gICAgICBjb25zdCBpdGVtID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjb25zdCB0b25lID0gci5zdGFtcCA9PT0gJ1BBU1MnID8gJ3Bhc3MnIDogci5zdGFtcCA9PT0gJ1JFVklTRScgPyAnd2FybicgOiAnZmFpbCc7XG4gICAgICBpdGVtLmNsYXNzTmFtZSA9IGBmZWVkYmFjay1pdGVtICR7dG9uZX1gO1xuICAgICAgaXRlbS5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJmZWVkYmFjay1pdGVtLWhlYWRcIj5cbiAgICAgICAgICA8c3Bhbj5DQVNFICR7ci5jYXNlTnVtYmVyfSBcdTAwQjcgJHtyLnRvcGljfTwvc3Bhbj5cbiAgICAgICAgICA8c3Bhbj4ke3Iuc3RhbXB9ICgke3IuaW50ZWdyaXR5UGVyY2VudH0lKTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxwPkNpdGF0aW9uIGFjY3VyYWN5OiAke3IuY2l0YXRpb25BY2N1cmFjeX0lIFx1MDBCNyBFYXJuZWQgKyR7ci5wb2ludHNFYXJuZWR9IHB0cy48L3A+XG4gICAgICBgO1xuICAgICAgdGhpcy5maW5hbExlZGdlci5hcHBlbmRDaGlsZChpdGVtKTtcbiAgICB9XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlDYXNlVmVyZGljdChzdGFtcFRleHQpO1xuICAgIHRoaXMuZmluYWxSZXBvcnRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IGN1cnJlbnQgPSB0aGlzLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgY29uc3Qgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyA9XG4gICAgICB0aGlzLnBoYXNlID09PSAndGl0bGUnID8gJ3RpdGxlJyA6IHRoaXMucGhhc2UgPT09ICdmaW5hbF9yZXBvcnQnID8gJ2dhbWVvdmVyJyA6ICdwbGF5aW5nJztcblxuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW4sXG4gICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgY2FzZUluZGV4OiB0aGlzLmNhc2VJbmRleCxcbiAgICAgIHRvdGFsQ2FzZXM6IEFVRElUX0NBU0VTLmxlbmd0aCxcbiAgICAgIGludGVncml0eVBlcmNlbnQ6IHRoaXMuY29tcHV0ZUNhc2VJbnRlZ3JpdHkoKSxcbiAgICAgIHJlc29sdmVkQ291bnQ6IHRoaXMucmVzb2x1dGlvbnMuc2l6ZSxcbiAgICAgIHRvdGFsRmxhZ3NJbkNhc2U6IGN1cnJlbnQucGFzc2FnZXMubGVuZ3RoLFxuICAgICAgc2VsZWN0ZWRQYXNzYWdlSWQ6IHRoaXMuc2VsZWN0ZWRQYXNzYWdlSWQsXG4gICAgICBkcmFmdE9wdGlvbklkOiB0aGlzLmRyYWZ0T3B0aW9uSWQsXG4gICAgICBkcmFmdENpdGF0aW9uSWQ6IHRoaXMuZHJhZnRDaXRhdGlvbklkLFxuICAgICAgbGFzdFN0YW1wOiB0aGlzLmxhc3RTdGFtcCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICByYW5rOiB0aGlzLnNhdmVkLmNhc2VzUGFzc2VkID49IDQgPyAnTWFzdGVyIEF1ZGl0b3InIDogJ1dyaXRpbmcgTWVudG9yJyxcbiAgICAgICAgY2FzZXNQYXNzZWQ6IHRoaXMuc2F2ZWQuY2FzZXNQYXNzZWQsXG4gICAgICAgIGJlc3RTY29yZTogTWF0aC5tYXgodGhpcy5zYXZlZC5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgICAgIHJldHVybiBzZWxmLmdldFNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzZWxmLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgfVxuICAgICAgICBzZWxmLnJlbmRlckNhbnZhc2VzKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKTogdm9pZCB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnRBdWRpdCgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5zdGFydE5ld1J1bigpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMudGl0bGVTY2FsZS51cGRhdGUoZHQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmh1ZFNjYWxlLnVwZGF0ZShkdCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDYW52YXNlcygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy50aXRsZVNjYWxlLnJlbmRlcigpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmh1ZFNjYWxlLnJlbmRlcigpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRMb29wKCk6IHZvaWQge1xuICAgIGNvbnN0IGxvb3AgPSAodHM6IG51bWJlcikgPT4ge1xuICAgICAgaWYgKCF0aGlzLmxhc3RGcmFtZVRzKSB0aGlzLmxhc3RGcmFtZVRzID0gdHM7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAodHMgLSB0aGlzLmxhc3RGcmFtZVRzKSAvIDEwMDApKTtcbiAgICAgIHRoaXMubGFzdEZyYW1lVHMgPSB0cztcblxuICAgICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLnBvbGxHYW1lcGFkKHRzKTtcbiAgICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIHRoaXMucmVuZGVyQ2FudmFzZXMoKTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmFmSWQgPSB3aW5kb3cucmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xuICAgIH07XG4gICAgdGhpcy5yYWZJZCA9IHdpbmRvdy5yZXF1ZXN0QW5pbWF0aW9uRnJhbWUobG9vcCk7XG4gIH1cbn1cblxud2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB7XG4gIG5ldyBPcmlnaW5hbGl0eUF1ZGl0R2FtZSgpO1xufSk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1YsbUJBQU8sR0FBRztBQUFBLFVBQ1o7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0osQ0FBQztBQUFBLEVBQ0g7QUFFQSxXQUFTLGlCQUFvQixLQUFhLGNBQW9CO0FBQzVELFFBQUk7QUFDRixZQUFNLE1BQU0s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
