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
  var TelemetryAudio = class {
    manager;
    bgmRunning = false;
    bgmTimer = null;
    droneOsc1 = null;
    droneOsc2 = null;
    droneGain = null;
    stepIndex = 0;
    // Calm aerospace Lydian/Pentatonic frequencies (D minor / F major9 orbital feel)
    pulseNotes = [
      293.66,
      // D4
      349.23,
      // F4
      440,
      // A4
      523.25,
      // C5
      440,
      // A4
      392,
      // G4
      329.63,
      // E4
      392
      // G4
    ];
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "telemetry_trim_muted",
        defaultSfxMinGapMs: 45
      });
    }
    unlock() {
      this.manager.unlock();
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      this.manager.unlock();
      const next = this.manager.toggleMute();
      if (!next && !this.bgmRunning) {
        this.startAmbientBgm();
      }
      return next;
    }
    startAmbientBgm() {
      this.manager.unlock();
      const ctx = this.manager.context;
      const bgmGain = this.manager.bgmGain;
      if (!ctx || !bgmGain || this.bgmRunning) return;
      this.bgmRunning = true;
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = "lowpass";
      droneFilter.frequency.setValueAtTime(220, ctx.currentTime);
      const droneGain = ctx.createGain();
      droneGain.gain.setValueAtTime(1e-4, ctx.currentTime);
      droneGain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 1.8);
      const osc1 = ctx.createOscillator();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(73.42, ctx.currentTime);
      const osc2 = ctx.createOscillator();
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(110, ctx.currentTime);
      osc1.connect(droneFilter);
      osc2.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(bgmGain);
      osc1.start();
      osc2.start();
      this.droneOsc1 = osc1;
      this.droneOsc2 = osc2;
      this.droneGain = droneGain;
      this.bgmTimer = window.setInterval(() => {
        this.triggerAmbientPulse();
      }, 680);
    }
    triggerAmbientPulse() {
      if (!this.bgmRunning || this.manager.isMuted()) return;
      const ctx = this.manager.context;
      const bgmGain = this.manager.bgmGain;
      if (!ctx || !bgmGain || ctx.state !== "running") return;
      const now = ctx.currentTime;
      const freq = this.pulseNotes[this.stepIndex % this.pulseNotes.length];
      this.stepIndex++;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(980, now);
      env.gain.setValueAtTime(1e-4, now);
      env.gain.linearRampToValueAtTime(0.07, now + 0.03);
      env.gain.exponentialRampToValueAtTime(1e-4, now + 0.52);
      osc.connect(filter);
      filter.connect(env);
      env.connect(bgmGain);
      osc.start(now);
      osc.stop(now + 0.56);
      if (this.stepIndex % 4 === 0) {
        const ping = ctx.createOscillator();
        const pingEnv = ctx.createGain();
        ping.type = "triangle";
        ping.frequency.setValueAtTime(freq * 2, now + 0.16);
        pingEnv.gain.setValueAtTime(1e-4, now + 0.16);
        pingEnv.gain.linearRampToValueAtTime(0.028, now + 0.175);
        pingEnv.gain.exponentialRampToValueAtTime(1e-4, now + 0.36);
        ping.connect(pingEnv);
        pingEnv.connect(bgmGain);
        ping.start(now + 0.16);
        ping.stop(now + 0.4);
      }
    }
    stopAmbientBgm() {
      this.bgmRunning = false;
      if (this.bgmTimer !== null) {
        window.clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
      try {
        this.droneOsc1?.stop();
        this.droneOsc2?.stop();
      } catch {
      }
      this.droneOsc1 = null;
      this.droneOsc2 = null;
      this.droneGain = null;
    }
    /** Crisp tactile trim/slash click + upward data-compression chirp. */
    playTrimSfx(combo = 1) {
      this.manager.unlock();
      const ctx = this.manager.context;
      const sfxGain = this.manager.sfxGain;
      if (!ctx || !sfxGain || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const pitchBoost = Math.min(combo - 1, 6) * 45;
      const click = ctx.createOscillator();
      const clickEnv = ctx.createGain();
      click.type = "triangle";
      click.frequency.setValueAtTime(920 + pitchBoost, now);
      click.frequency.exponentialRampToValueAtTime(280, now + 0.045);
      clickEnv.gain.setValueAtTime(0.28, now);
      clickEnv.gain.exponentialRampToValueAtTime(1e-3, now + 0.055);
      click.connect(clickEnv);
      clickEnv.connect(sfxGain);
      click.start(now);
      click.stop(now + 0.06);
      const chime = ctx.createOscillator();
      const chimeEnv = ctx.createGain();
      chime.type = "sine";
      chime.frequency.setValueAtTime(587.33 + pitchBoost, now + 0.025);
      chime.frequency.exponentialRampToValueAtTime(880 + pitchBoost, now + 0.12);
      chimeEnv.gain.setValueAtTime(1e-3, now + 0.025);
      chimeEnv.gain.linearRampToValueAtTime(0.18, now + 0.045);
      chimeEnv.gain.exponentialRampToValueAtTime(1e-3, now + 0.19);
      chime.connect(chimeEnv);
      chimeEnv.connect(sfxGain);
      chime.start(now + 0.025);
      chime.stop(now + 0.21);
    }
    /** Dual-tone aerospace warning beep when clicking an essential fact. */
    playErrorSfx() {
      this.manager.unlock();
      const ctx = this.manager.context;
      const sfxGain = this.manager.sfxGain;
      if (!ctx || !sfxGain || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const tones = [
        { start: 0, freq: 310, dur: 0.09 },
        { start: 0.105, freq: 235, dur: 0.14 }
      ];
      for (const t of tones) {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const env = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(t.freq, now + t.start);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1100, now + t.start);
        env.gain.setValueAtTime(1e-3, now + t.start);
        env.gain.linearRampToValueAtTime(0.22, now + t.start + 0.012);
        env.gain.exponentialRampToValueAtTime(1e-3, now + t.start + t.dur);
        osc.connect(filter);
        filter.connect(env);
        env.connect(sfxGain);
        osc.start(now + t.start);
        osc.stop(now + t.start + t.dur + 0.02);
      }
    }
    /** Crisp emerald checkmark stamp confirmation chime. */
    playStampSfx() {
      this.manager.unlock();
      const ctx = this.manager.context;
      const sfxGain = this.manager.sfxGain;
      if (!ctx || !sfxGain || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const start = now + idx * 0.065;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = idx === notes.length - 1 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, start);
        env.gain.setValueAtTime(1e-3, start);
        env.gain.linearRampToValueAtTime(0.2, start + 0.018);
        env.gain.exponentialRampToValueAtTime(1e-3, start + 0.34);
        osc.connect(env);
        env.connect(sfxGain);
        osc.start(start);
        osc.stop(start + 0.36);
      });
    }
    /** Celebratory chord for finishing all 7 spacecraft dispatches. */
    playMissionCompleteSfx() {
      this.manager.unlock();
      const ctx = this.manager.context;
      const sfxGain = this.manager.sfxGain;
      if (!ctx || !sfxGain || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const chord = [440, 554.37, 659.25, 880, 1108.73];
      chord.forEach((freq, i) => {
        const start = now + i * 0.08;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, start);
        env.gain.setValueAtTime(1e-3, start);
        env.gain.linearRampToValueAtTime(0.18, start + 0.025);
        env.gain.exponentialRampToValueAtTime(1e-3, start + 0.65);
        osc.connect(env);
        env.connect(sfxGain);
        osc.start(start);
        osc.stop(start + 0.7);
      });
    }
    playUiClickSfx() {
      this.manager.unlock();
      const ctx = this.manager.context;
      const sfxGain = this.manager.sfxGain;
      if (!ctx || !sfxGain || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(960, now + 0.04);
      env.gain.setValueAtTime(0.12, now);
      env.gain.exponentialRampToValueAtTime(1e-3, now + 0.055);
      osc.connect(env);
      env.connect(sfxGain);
      osc.start(now);
      osc.stop(now + 0.06);
    }
    playHintSfx() {
      this.manager.unlock();
      const ctx = this.manager.context;
      const sfxGain = this.manager.sfxGain;
      if (!ctx || !sfxGain || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.setValueAtTime(987.77, now + 0.07);
      env.gain.setValueAtTime(0.12, now);
      env.gain.exponentialRampToValueAtTime(1e-3, now + 0.22);
      osc.connect(env);
      env.connect(sfxGain);
      osc.start(now);
      osc.stop(now + 0.24);
    }
    dispose() {
      this.stopAmbientBgm();
      this.manager.dispose();
    }
  };

  // src/backdrop.ts
  var TelemetryBackdrop = class {
    canvas;
    ctx;
    bgImage = new Image();
    bgReady = false;
    width = 1280;
    height = 720;
    elapsed = 0;
    signalEnergy = 0.25;
    errorFlash = 0;
    stampWave = 0;
    particles = [];
    stars = [];
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("2D canvas context unavailable");
      }
      this.ctx = ctx;
      this.bgImage.onload = () => {
        this.bgReady = true;
      };
      this.bgImage.src = "assets/bg_orbital_bridge.png";
      for (let i = 0; i < 42; i++) {
        this.stars.push({
          x: Math.random(),
          y: Math.random() * 0.72,
          radius: 0.7 + Math.random() * 1.3,
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 1.4
        });
      }
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(1, window.innerWidth);
      this.height = Math.max(1, window.innerHeight);
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    emitTrimBurst(clientX, clientY) {
      this.signalEnergy = Math.min(1, this.signalEnergy + 0.45);
      const colors = ["#38bdf8", "#34d399", "#e0f2fe"];
      for (let i = 0; i < 16; i++) {
        const angle = Math.PI * 2 * i / 16 + (Math.random() - 0.5) * 0.3;
        const speed = 55 + Math.random() * 130;
        this.particles.push({
          x: clientX,
          y: clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.42 + Math.random() * 0.25,
          size: 1.8 + Math.random() * 2.2,
          color: colors[i % colors.length]
        });
      }
    }
    emitErrorPulse(clientX, clientY) {
      this.errorFlash = 1;
      for (let i = 0; i < 12; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 40 + Math.random() * 90;
        this.particles.push({
          x: clientX,
          y: clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.2,
          size: 2 + Math.random() * 2,
          color: "#f87171"
        });
      }
    }
    emitStampWave() {
      this.stampWave = 1;
      this.signalEnergy = 1;
      const cx = this.width * 0.5;
      const cy = this.height * 0.52;
      for (let i = 0; i < 28; i++) {
        const angle = Math.PI * 2 * i / 28;
        const speed = 90 + Math.random() * 190;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.35,
          size: 2.2 + Math.random() * 2.5,
          color: i % 2 === 0 ? "#34d399" : "#38bdf8"
        });
      }
    }
    step(dt) {
      const safeDt = Math.min(Math.max(dt, 0), 0.1);
      this.elapsed += safeDt;
      this.signalEnergy = Math.max(0.22, this.signalEnergy - safeDt * 0.55);
      this.errorFlash = Math.max(0, this.errorFlash - safeDt * 2.6);
      this.stampWave = Math.max(0, this.stampWave - safeDt * 1.35);
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += safeDt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * safeDt;
        p.y += p.vy * safeDt;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
      this.render();
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.fillStyle = "#060c18";
      ctx.fillRect(0, 0, w, h);
      if (this.bgReady) {
        const imgW = this.bgImage.naturalWidth || 2048;
        const imgH = this.bgImage.naturalHeight || 1024;
        const scale = Math.max(w / imgW, h / imgH) * 1.03;
        const drawW = imgW * scale;
        const drawH = imgH * scale;
        const driftX = Math.sin(this.elapsed * 0.14) * 10;
        const driftY = Math.cos(this.elapsed * 0.11) * 5;
        ctx.save();
        ctx.globalAlpha = 0.78;
        ctx.drawImage(
          this.bgImage,
          (w - drawW) * 0.5 + driftX,
          (h - drawH) * 0.5 + driftY,
          drawW,
          drawH
        );
        ctx.restore();
      }
      for (const s of this.stars) {
        const alpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(this.elapsed * s.speed + s.phase));
        ctx.fillStyle = `rgba(186, 230, 253, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      const gridSize = w < 640 ? 48 : 64;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.045)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = this.elapsed * 6 % gridSize; x < w; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y < h; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.12)";
      ctx.lineWidth = 1.25;
      ctx.setLineDash([6, 10]);
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 1.18, w * 0.62, h * 0.96, 0, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.restore();
      const waveY = h - (h < 500 ? 18 : 28);
      const waveAmp = (h < 500 ? 6 : 11) * (0.45 + this.signalEnergy * 0.9);
      ctx.save();
      ctx.beginPath();
      const waveColor = this.errorFlash > 0.1 ? `rgba(248, 113, 113, ${0.45 + this.errorFlash * 0.45})` : this.stampWave > 0.05 ? `rgba(52, 211, 153, ${0.5 + this.stampWave * 0.45})` : "rgba(56, 189, 248, 0.36)";
      ctx.strokeStyle = waveColor;
      ctx.lineWidth = 1.6;
      const step = Math.max(8, Math.floor(w / 96));
      for (let x = 0; x <= w; x += step) {
        const nx = x / w;
        const envelope = Math.sin(nx * Math.PI);
        const y = waveY + Math.sin(nx * 24 - this.elapsed * 4.2) * waveAmp * envelope + Math.sin(nx * 52 + this.elapsed * 7.5) * (waveAmp * 0.35) * envelope;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
      if (this.stampWave > 0.01) {
        const progress = 1 - this.stampWave;
        const radius = progress * Math.max(w, h) * 0.55;
        ctx.save();
        ctx.strokeStyle = `rgba(52, 211, 153, ${(this.stampWave * 0.45).toFixed(3)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (this.errorFlash > 0.01) {
        ctx.save();
        const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.2, w * 0.5, h * 0.5, w * 0.7);
        grad.addColorStop(0, "rgba(239, 68, 68, 0)");
        grad.addColorStop(1, `rgba(239, 68, 68, ${(this.errorFlash * 0.28).toFixed(3)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  };

  // src/dispatches.ts
  function buildDispatchText(segments, trimmedIds) {
    const raw = segments.map((seg) => {
      if (seg.kind === "wordy" && trimmedIds.has(seg.id)) {
        return seg.replacement ?? "";
      }
      return seg.text;
    }).join("");
    return raw.replace(/\s{2,}/g, " ").replace(/\s+([.,;:!?])/g, "$1").trim();
  }
  function countBytes(text) {
    return new TextEncoder().encode(text).length;
  }
  function countWords(text) {
    const trimmed = text.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }
  var RAW_MISSIONS = [
    {
      id: "orbital-burn",
      code: "TX-01",
      title: "Orbital Burn",
      priority: "URGENT",
      channel: "NAV-COM 14.2 GHz",
      briefing: "Trim wordy phrases so thruster ignition telemetry clears the uplink limit.",
      segments: [
        { id: "m1-p1", kind: "plain", text: "Ignite " },
        {
          id: "m1-e1",
          kind: "essential",
          text: "Thruster B",
          note: '"Thruster B" identifies which engine must fire \u2014 cannot cut.'
        },
        { id: "m1-p2", kind: "plain", text: " " },
        {
          id: "m1-w1",
          kind: "wordy",
          text: "at this point in time",
          replacement: "now",
          category: "Wordy Phrase",
          note: 'Replace "at this point in time" with "now".'
        },
        { id: "m1-p3", kind: "plain", text: " for " },
        {
          id: "m1-e2",
          kind: "essential",
          text: "14 seconds",
          note: '"14 seconds" is the exact burn duration \u2014 cannot cut.'
        },
        { id: "m1-p4", kind: "plain", text: " " },
        {
          id: "m1-w2",
          kind: "wordy",
          text: "in order to",
          replacement: "to",
          category: "Wordy Preposition",
          note: 'Replace "in order to" with "to".'
        },
        { id: "m1-p5", kind: "plain", text: " reach a " },
        {
          id: "m1-e3",
          kind: "essential",
          text: "420 km orbit",
          note: '"420 km orbit" is the target altitude \u2014 cannot cut.'
        },
        { id: "m1-p6", kind: "plain", text: " and verify the " },
        {
          id: "m1-w3",
          kind: "wordy",
          text: "end result",
          replacement: "result",
          category: "Redundancy",
          note: 'A result is already at the end \u2014 trim to "result".'
        },
        { id: "m1-p7", kind: "plain", text: "." }
      ]
    },
    {
      id: "solar-array",
      code: "TX-02",
      title: "Solar Array Alignment",
      priority: "PRIORITY",
      channel: "PWR-BUS 08.6 GHz",
      briefing: "Eliminate redundant modifiers and clutter from the power-routing brief.",
      segments: [
        { id: "m2-p1", kind: "plain", text: "Rotate " },
        {
          id: "m2-e1",
          kind: "essential",
          text: "Panel 4",
          note: '"Panel 4" specifies which solar wing to rotate \u2014 cannot cut.'
        },
        { id: "m2-p2", kind: "plain", text: " by " },
        {
          id: "m2-e2",
          kind: "essential",
          text: "18 degrees",
          note: '"18 degrees" is the required angle \u2014 cannot cut.'
        },
        { id: "m2-p3", kind: "plain", text: " " },
        {
          id: "m2-w1",
          kind: "wordy",
          text: "due to the fact that",
          replacement: "because",
          category: "Wordy Clause",
          note: 'Replace "due to the fact that" with "because".'
        },
        { id: "m2-p4", kind: "plain", text: " shadow drift reduced " },
        {
          id: "m2-w2",
          kind: "wordy",
          text: "each and every",
          replacement: "each",
          category: "Redundant Pair",
          note: '"Each" and "every" repeat the same idea \u2014 use "each".'
        },
        { id: "m2-p5", kind: "plain", text: " cell. Good " },
        {
          id: "m2-w3",
          kind: "wordy",
          text: "advance planning",
          replacement: "planning",
          category: "Redundancy",
          note: 'Planning is always done in advance \u2014 trim to "planning".'
        },
        { id: "m2-p6", kind: "plain", text: " is needed " },
        {
          id: "m2-w4",
          kind: "wordy",
          text: "for the purpose of",
          replacement: "to",
          category: "Wordy Preposition",
          note: 'Replace "for the purpose of" with "to".'
        },
        { id: "m2-p7", kind: "plain", text: " hold " },
        {
          id: "m2-e3",
          kind: "essential",
          text: "92% power",
          note: '"92% power" is the minimum output threshold \u2014 cannot cut.'
        },
        { id: "m2-p8", kind: "plain", text: "." }
      ]
    },
    {
      id: "micrometeoroid-alert",
      code: "TX-03",
      title: "Micrometeoroid Alert",
      priority: "CRITICAL",
      channel: "DEF-WARN 22.0 GHz",
      briefing: "Compress this hull-hazard warning without losing sector or debris specs.",
      segments: [
        {
          id: "m3-w1",
          kind: "wordy",
          text: "In the event that",
          replacement: "If",
          category: "Wordy Clause",
          note: 'Replace "In the event that" with "If".'
        },
        { id: "m3-p1", kind: "plain", text: " " },
        {
          id: "m3-e1",
          kind: "essential",
          text: "Sector 7",
          note: '"Sector 7" is the threatened hull zone \u2014 cannot cut.'
        },
        { id: "m3-p2", kind: "plain", text: " is " },
        {
          id: "m3-w2",
          kind: "wordy",
          text: "completely surrounded on all sides",
          replacement: "surrounded",
          category: "Redundancy",
          note: 'To be surrounded already means on all sides \u2014 trim to "surrounded".'
        },
        { id: "m3-p3", kind: "plain", text: " by " },
        {
          id: "m3-e2",
          kind: "essential",
          text: "0.6 mm debris",
          note: '"0.6 mm debris" tells engineers the impact threat size \u2014 cannot cut.'
        },
        { id: "m3-p4", kind: "plain", text: ", raise the " },
        {
          id: "m3-e3",
          kind: "essential",
          text: "hull shield",
          note: '"hull shield" is the critical protective system \u2014 cannot cut.'
        },
        { id: "m3-p5", kind: "plain", text: ". Our " },
        {
          id: "m3-w3",
          kind: "wordy",
          text: "past history",
          replacement: "history",
          category: "Redundancy",
          note: 'All history is in the past \u2014 trim to "history".'
        },
        { id: "m3-p6", kind: "plain", text: " prevents an " },
        {
          id: "m3-w4",
          kind: "wordy",
          text: "unexpected surprise",
          replacement: "surprise",
          category: "Redundancy",
          note: 'A surprise is by definition unexpected \u2014 trim to "surprise".'
        },
        { id: "m3-p7", kind: "plain", text: "." }
      ]
    },
    {
      id: "docking-sequence",
      code: "TX-04",
      title: "Docking Sequence",
      priority: "URGENT",
      channel: "PORT-SYNC 11.4 GHz",
      briefing: "Tighten the approach procedure so docking clamps receive clean commands.",
      segments: [
        { id: "m4-p1", kind: "plain", text: "Approach " },
        {
          id: "m4-e1",
          kind: "essential",
          text: "Airlock 2",
          note: '"Airlock 2" designates the active docking port \u2014 cannot cut.'
        },
        { id: "m4-p2", kind: "plain", text: " at " },
        {
          id: "m4-e2",
          kind: "essential",
          text: "0.2 m/s",
          note: '"0.2 m/s" is the safe closing velocity \u2014 cannot cut.'
        },
        { id: "m4-p3", kind: "plain", text: " " },
        {
          id: "m4-w1",
          kind: "wordy",
          text: "in the near future",
          replacement: "soon",
          category: "Wordy Phrase",
          note: 'Replace "in the near future" with "soon".'
        },
        { id: "m4-p4", kind: "plain", text: ". In " },
        {
          id: "m4-w2",
          kind: "wordy",
          text: "close proximity",
          replacement: "proximity",
          category: "Redundancy",
          note: 'Proximity already means nearness \u2014 trim to "proximity".'
        },
        { id: "m4-p5", kind: "plain", text: ", review the " },
        {
          id: "m4-w3",
          kind: "wordy",
          text: "basic fundamentals",
          replacement: "fundamentals",
          category: "Redundancy",
          note: 'Fundamentals are already basic \u2014 trim to "fundamentals".'
        },
        { id: "m4-p6", kind: "plain", text: " checked " },
        {
          id: "m4-w4",
          kind: "wordy",
          text: "on a daily basis",
          replacement: "daily",
          category: "Wordy Phrase",
          note: 'Replace "on a daily basis" with "daily".'
        },
        { id: "m4-p7", kind: "plain", text: " so the " },
        {
          id: "m4-w5",
          kind: "wordy",
          text: "final outcome",
          replacement: "outcome",
          category: "Redundancy",
          note: 'An outcome is already final \u2014 trim to "outcome".'
        },
        { id: "m4-p8", kind: "plain", text: " is a " },
        {
          id: "m4-e3",
          kind: "essential",
          text: "hard seal",
          note: '"hard seal" confirms full pressurized lock \u2014 cannot cut.'
        },
        { id: "m4-p9", kind: "plain", text: "." }
      ]
    },
    {
      id: "life-support",
      code: "TX-05",
      title: "Life Support Check",
      priority: "CRITICAL",
      channel: "ENV-CTL 06.8 GHz",
      briefing: "Slash verbose clutter from the cabin atmosphere diagnostic.",
      segments: [
        {
          id: "m5-w1",
          kind: "wordy",
          text: "In spite of the fact that",
          replacement: "Although",
          category: "Wordy Clause",
          note: 'Replace "In spite of the fact that" with "Although".'
        },
        { id: "m5-p1", kind: "plain", text: " " },
        {
          id: "m5-w2",
          kind: "wordy",
          text: "a large number of",
          replacement: "many",
          category: "Wordy Quantifier",
          note: 'Replace "a large number of" with "many".'
        },
        { id: "m5-p2", kind: "plain", text: " sensors pinged " },
        {
          id: "m5-e1",
          kind: "essential",
          text: "Cabin C",
          note: '"Cabin C" identifies the affected crew compartment \u2014 cannot cut.'
        },
        { id: "m5-p3", kind: "plain", text: ", the " },
        {
          id: "m5-e2",
          kind: "essential",
          text: "O2 scrubber",
          note: '"O2 scrubber" names the life-support hardware \u2014 cannot cut.'
        },
        { id: "m5-p4", kind: "plain", text: " keeps " },
        {
          id: "m5-e3",
          kind: "essential",
          text: "21.0% oxygen",
          note: '"21.0% oxygen" is the exact breathable ratio \u2014 cannot cut.'
        },
        { id: "m5-p5", kind: "plain", text: " " },
        {
          id: "m5-w3",
          kind: "wordy",
          text: "at all times",
          replacement: "always",
          category: "Wordy Phrase",
          note: 'Replace "at all times" with "always".'
        },
        { id: "m5-p6", kind: "plain", text: ". Log the " },
        {
          id: "m5-w4",
          kind: "wordy",
          text: "true facts",
          replacement: "facts",
          category: "Redundancy",
          note: 'Facts are true by definition \u2014 trim to "facts".'
        },
        { id: "m5-p7", kind: "plain", text: " before we " },
        {
          id: "m5-w5",
          kind: "wordy",
          text: "revert back",
          replacement: "revert",
          category: "Redundancy",
          note: '"Revert" already means return back \u2014 trim to "revert".'
        },
        { id: "m5-p8", kind: "plain", text: " to reserve." }
      ]
    },
    {
      id: "thermal-flush",
      code: "TX-06",
      title: "Thermal Radiator Flush",
      priority: "URGENT",
      channel: "THM-OPS 17.5 GHz",
      briefing: "Cut redundant verbs and filler words to transmit the cooling sequence.",
      segments: [
        {
          id: "m6-w1",
          kind: "wordy",
          text: "First and foremost",
          replacement: "First",
          category: "Redundant Pair",
          note: 'Replace "First and foremost" with "First".'
        },
        { id: "m6-p1", kind: "plain", text: ", open the " },
        {
          id: "m6-e1",
          kind: "essential",
          text: "coolant valve",
          note: '"coolant valve" is the required mechanical control \u2014 cannot cut.'
        },
        { id: "m6-p2", kind: "plain", text: " on " },
        {
          id: "m6-e2",
          kind: "essential",
          text: "Loop Alpha",
          note: '"Loop Alpha" specifies the overheated thermal circuit \u2014 cannot cut.'
        },
        { id: "m6-p3", kind: "plain", text: ". Flushing " },
        {
          id: "m6-w2",
          kind: "wordy",
          text: "has the ability to",
          replacement: "can",
          category: "Wordy Verb Phrase",
          note: 'Replace "has the ability to" with "can".'
        },
        { id: "m6-p4", kind: "plain", text: " " },
        {
          id: "m6-w3",
          kind: "wordy",
          text: "completely eliminate",
          replacement: "eliminate",
          category: "Redundancy",
          note: '"Eliminate" already means remove completely \u2014 trim to "eliminate".'
        },
        { id: "m6-p5", kind: "plain", text: " spikes above " },
        {
          id: "m6-e3",
          kind: "essential",
          text: "115\xB0C",
          note: '"115\xB0C" is the critical thermal ceiling \u2014 cannot cut.'
        },
        { id: "m6-p6", kind: "plain", text: ". Do not " },
        {
          id: "m6-w4",
          kind: "wordy",
          text: "repeat again",
          replacement: "repeat",
          category: "Redundancy",
          note: '"Repeat" already means do again \u2014 trim to "repeat".'
        },
        { id: "m6-p7", kind: "plain", text: "; send a " },
        {
          id: "m6-w5",
          kind: "wordy",
          text: "brief summary",
          replacement: "summary",
          category: "Redundancy",
          note: 'A summary is already brief \u2014 trim to "summary".'
        },
        { id: "m6-p8", kind: "plain", text: "." }
      ]
    },
    {
      id: "deep-space-relay",
      code: "TX-07",
      title: "Deep-Space Relay",
      priority: "CRITICAL",
      channel: "DSN-X 32.0 GHz",
      briefing: "Final long-range packet! Maximize clarity across 1.4 AU of deep space.",
      segments: [
        {
          id: "m7-w1",
          kind: "wordy",
          text: "Prior to",
          replacement: "Before",
          category: "Wordy Preposition",
          note: 'Replace "Prior to" with "Before".'
        },
        { id: "m7-p1", kind: "plain", text: " aiming " },
        {
          id: "m7-e1",
          kind: "essential",
          text: "Dish 9",
          note: '"Dish 9" is the high-gain antenna ID \u2014 cannot cut.'
        },
        { id: "m7-p2", kind: "plain", text: " toward " },
        {
          id: "m7-e2",
          kind: "essential",
          text: "Mars Relay",
          note: '"Mars Relay" is the target receiver \u2014 cannot cut.'
        },
        { id: "m7-p3", kind: "plain", text: " at " },
        {
          id: "m7-e3",
          kind: "essential",
          text: "1.4 AU",
          note: '"1.4 AU" is the transmission distance \u2014 cannot cut.'
        },
        { id: "m7-p4", kind: "plain", text: ", flight directors must " },
        {
          id: "m7-w2",
          kind: "wordy",
          text: "make a decision",
          replacement: "decide",
          category: "Wordy Verb Phrase",
          note: 'Replace "make a decision" with "decide".'
        },
        { id: "m7-p5", kind: "plain", text: " with a " },
        {
          id: "m7-w3",
          kind: "wordy",
          text: "consensus of opinion",
          replacement: "consensus",
          category: "Redundancy",
          note: 'Consensus already means shared opinion \u2014 trim to "consensus".'
        },
        { id: "m7-p6", kind: "plain", text: ". Hold " },
        {
          id: "m7-e4",
          kind: "essential",
          text: "128 kbps",
          note: '"128 kbps" is the locked carrier bitrate \u2014 cannot cut.'
        },
        { id: "m7-p7", kind: "plain", text: " on the " },
        {
          id: "m7-w4",
          kind: "wordy",
          text: "exact same",
          replacement: "same",
          category: "Redundancy",
          note: '"Same" already means identical \u2014 trim to "same".'
        },
        { id: "m7-p8", kind: "plain", text: " frequency " },
        {
          id: "m7-w5",
          kind: "wordy",
          text: "until such time as",
          replacement: "until",
          category: "Wordy Clause",
          note: 'Replace "until such time as" with "until".'
        },
        { id: "m7-p9", kind: "plain", text: " the " },
        {
          id: "m7-w6",
          kind: "wordy",
          text: "period of time",
          replacement: "period",
          category: "Redundancy",
          note: 'A period already refers to time \u2014 trim to "period".'
        },
        { id: "m7-p10", kind: "plain", text: " ends." }
      ]
    }
  ];
  var MISSIONS = RAW_MISSIONS.map((spec) => {
    const allWordyIds = new Set(
      spec.segments.filter((s) => s.kind === "wordy").map((s) => s.id)
    );
    const fullyTrimmedText = buildDispatchText(spec.segments, allWordyIds);
    return {
      ...spec,
      targetBytes: countBytes(fullyTrimmedText),
      targetWords: countWords(fullyTrimmedText)
    };
  });

  // src/main.ts
  var DEFAULT_SAVED_STATS = {
    bestScore: 0,
    missionsCompleted: 0,
    totalBytesSaved: 0
  };
  var TelemetryTrimApp = class {
    audio = new TelemetryAudio();
    backdrop;
    screen = "title";
    paused = false;
    rafId = 0;
    lastTimestamp = 0;
    dispatchIndex = 0;
    trimmedIds = /* @__PURE__ */ new Set();
    score = 0;
    totalBytesSavedThisRun = 0;
    totalErrorsThisRun = 0;
    dispatchErrors = 0;
    dispatchHints = 0;
    trimCombo = 0;
    meaningPct = 100;
    meaningRestoreTimer = 0;
    stamped = false;
    autoAdvanceTimer = 0;
    records = [];
    savedStats = { ...DEFAULT_SAVED_STATS };
    // DOM Elements
    titleScreen = document.getElementById("title-screen");
    playScreen = document.getElementById("play-screen");
    summaryScreen = document.getElementById("summary-screen");
    btnStart = document.getElementById("btn-start");
    btnReplay = document.getElementById("btn-replay");
    btnNext = document.getElementById("btn-next");
    btnHint = document.getElementById("btn-hint");
    btnMute = document.getElementById("btn-mute");
    titleStatsEl = document.getElementById("title-stats");
    hudCodeEl = document.getElementById("hud-code");
    hudTitleEl = document.getElementById("hud-title");
    hudPriorityEl = document.getElementById("hud-priority");
    hudScoreEl = document.getElementById("hud-score");
    byteReadoutEl = document.getElementById("byte-readout");
    wordReadoutEl = document.getElementById("word-readout");
    overReadoutEl = document.getElementById("over-readout");
    nlSafeZoneEl = document.getElementById("nl-safe-zone");
    nlFillEl = document.getElementById("nl-fill");
    nlLimitMarkerEl = document.getElementById("nl-limit-marker");
    nlNeedleEl = document.getElementById("nl-needle");
    meaningReadoutEl = document.getElementById("meaning-readout");
    meaningFillEl = document.getElementById("meaning-fill");
    meaningStatusEl = document.getElementById("meaning-status");
    errorReadoutEl = document.getElementById("error-readout");
    channelReadoutEl = document.getElementById("channel-readout");
    briefingReadoutEl = document.getElementById("briefing-readout");
    paragraphEl = document.getElementById("dispatch-paragraph");
    stampOverlayEl = document.getElementById("stamp-overlay");
    stampSubEl = document.getElementById("stamp-sub");
    statusLogEl = document.getElementById("status-log");
    trimCounterEl = document.getElementById("trim-counter");
    summaryRankEl = document.getElementById("summary-rank");
    sumScoreEl = document.getElementById("sum-score");
    sumBytesEl = document.getElementById("sum-bytes");
    sumAccuracyEl = document.getElementById("sum-accuracy");
    isTouchDevice = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
    constructor() {
      const canvas = document.getElementById("telemetry-canvas");
      this.backdrop = new TelemetryBackdrop(canvas);
      this.bindEvents();
      this.updateMuteButton();
      this.hydrateSavedStats();
      this.registerWindowHandle();
      this.startLoop();
    }
    async hydrateSavedStats() {
      try {
        const loaded = await loadState("telemetry_trim_stats", DEFAULT_SAVED_STATS);
        if (loaded && typeof loaded === "object") {
          this.savedStats = {
            bestScore: Number.isFinite(loaded.bestScore) ? loaded.bestScore : 0,
            missionsCompleted: Number.isFinite(loaded.missionsCompleted) ? loaded.missionsCompleted : 0,
            totalBytesSaved: Number.isFinite(loaded.totalBytesSaved) ? loaded.totalBytesSaved : 0
          };
        }
        if (this.savedStats.bestScore > 0) {
          this.titleStatsEl.textContent = `BEST SCORE: ${this.savedStats.bestScore}  \u2022  LIFETIME TRIMMED: ${this.savedStats.totalBytesSaved} B`;
        }
      } catch {
      }
    }
    bindEvents() {
      window.addEventListener("resize", () => this.backdrop.resize());
      this.btnStart.addEventListener("click", () => {
        this.audio.unlock();
        this.audio.playUiClickSfx();
        this.audio.startAmbientBgm();
        this.startMission();
      });
      this.btnReplay.addEventListener("click", () => {
        this.audio.unlock();
        this.audio.playUiClickSfx();
        this.startMission();
      });
      this.btnNext.addEventListener("click", () => {
        this.audio.playUiClickSfx();
        this.nextDispatch();
      });
      this.btnHint.addEventListener("click", () => {
        this.audio.unlock();
        this.triggerHint();
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteButton();
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          this.audio.toggleMute();
          this.updateMuteButton();
          return;
        }
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.btnStart.click();
          return;
        }
        if (this.screen === "playing") {
          if ((e.key === "h" || e.key === "H") && !this.stamped) {
            this.triggerHint();
          } else if (this.stamped && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            this.nextDispatch();
          }
        } else if (this.screen === "gameover" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.btnReplay.click();
        }
      });
    }
    updateMuteButton() {
      const muted = this.audio.isMuted();
      this.btnMute.textContent = muted ? "AUDIO OFF" : "AUDIO ON";
      this.btnMute.setAttribute("aria-pressed", String(muted));
    }
    getCurrentMission() {
      return MISSIONS[Math.min(this.dispatchIndex, MISSIONS.length - 1)];
    }
    startMission() {
      this.screen = "playing";
      this.dispatchIndex = 0;
      this.score = 0;
      this.totalBytesSavedThisRun = 0;
      this.totalErrorsThisRun = 0;
      this.records = [];
      this.titleScreen.classList.add("hidden");
      this.summaryScreen.classList.add("hidden");
      this.playScreen.classList.remove("hidden");
      this.loadDispatch(0);
      this.syncWindowHandle();
    }
    loadDispatch(index) {
      this.dispatchIndex = index;
      this.trimmedIds.clear();
      this.dispatchErrors = 0;
      this.dispatchHints = 0;
      this.trimCombo = 0;
      this.meaningPct = 100;
      this.meaningRestoreTimer = 0;
      this.stamped = false;
      this.autoAdvanceTimer = 0;
      const mission = this.getCurrentMission();
      this.hudCodeEl.textContent = `DISPATCH ${index + 1}/${MISSIONS.length} // ${mission.code}`;
      this.hudTitleEl.textContent = mission.title;
      this.hudPriorityEl.textContent = mission.priority;
      this.hudPriorityEl.className = `priority-pill priority-${mission.priority}`;
      this.channelReadoutEl.textContent = mission.channel;
      this.briefingReadoutEl.textContent = mission.briefing;
      this.stampOverlayEl.classList.add("hidden");
      this.btnHint.disabled = false;
      const verb = this.isTouchDevice ? "Tap" : "Click";
      this.setStatusLog(
        `${verb} wordy or redundant phrases to compress them. Keep essential mission facts intact.`,
        "info"
      );
      this.renderParagraph();
      this.updateGauges();
      this.syncWindowHandle();
    }
    renderParagraph() {
      const mission = this.getCurrentMission();
      this.paragraphEl.innerHTML = "";
      for (const seg of mission.segments) {
        if (seg.kind === "plain") {
          this.paragraphEl.appendChild(document.createTextNode(seg.text));
          continue;
        }
        if (seg.kind === "wordy" && this.trimmedIds.has(seg.id)) {
          const rep = seg.replacement ?? "";
          const saved = Math.max(1, countBytes(seg.text) - countBytes(rep));
          if (rep.length > 0) {
            const span = document.createElement("span");
            span.className = "seg-trimmed";
            span.dataset.segId = seg.id;
            span.innerHTML = `${this.escapeHtml(rep)}<span class="seg-delta">-${saved}B</span>`;
            this.paragraphEl.appendChild(span);
          }
          continue;
        }
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "seg-btn";
        btn.dataset.segId = seg.id;
        btn.textContent = seg.text;
        btn.addEventListener("click", (ev) => {
          const rect = btn.getBoundingClientRect();
          const cx = ev.clientX || rect.left + rect.width * 0.5;
          const cy = ev.clientY || rect.top + rect.height * 0.5;
          this.activateSegment(seg.id, cx, cy);
        });
        this.paragraphEl.appendChild(btn);
      }
    }
    activateSegment(segmentId, clientX, clientY) {
      if (this.screen !== "playing" || this.stamped) return false;
      this.audio.unlock();
      const mission = this.getCurrentMission();
      const seg = mission.segments.find((s) => s.id === segmentId);
      if (!seg || seg.kind === "plain") return false;
      const cx = clientX ?? window.innerWidth * 0.5;
      const cy = clientY ?? window.innerHeight * 0.5;
      if (seg.kind === "wordy") {
        if (this.trimmedIds.has(seg.id)) return false;
        const beforeBytes = countBytes(buildDispatchText(mission.segments, this.trimmedIds));
        this.trimmedIds.add(seg.id);
        const afterBytes = countBytes(buildDispatchText(mission.segments, this.trimmedIds));
        const deltaBytes = Math.max(1, beforeBytes - afterBytes);
        this.trimCombo++;
        this.totalBytesSavedThisRun += deltaBytes;
        this.score += 100 + deltaBytes * 5 + Math.min(this.trimCombo - 1, 5) * 15;
        this.audio.playTrimSfx(this.trimCombo);
        this.backdrop.emitTrimBurst(cx, cy);
        navigator.vibrate?.(12);
        const repDisplay = seg.replacement ? `"${seg.replacement}"` : "(removed)";
        this.setStatusLog(
          `TRIMMED [${seg.category ?? "Clutter"}]: "${seg.text}" \u2192 ${repDisplay} (-${deltaBytes} B)`,
          "ok"
        );
        this.renderParagraph();
        this.updateGauges();
        this.checkDispatchComplete();
        this.syncWindowHandle();
        return true;
      }
      this.dispatchErrors++;
      this.totalErrorsThisRun++;
      this.trimCombo = 0;
      this.meaningPct = 84;
      this.meaningRestoreTimer = 0.55;
      this.audio.playErrorSfx();
      this.backdrop.emitErrorPulse(cx, cy);
      navigator.vibrate?.([25, 30, 25]);
      const btn = this.paragraphEl.querySelector(`[data-seg-id="${seg.id}"]`);
      if (btn) {
        btn.classList.remove("error-flash");
        void btn.offsetWidth;
        btn.classList.add("error-flash");
      }
      this.setStatusLog(
        `RESTORED: ${seg.note ?? `"${seg.text}" is an essential mission fact \u2014 cannot cut.`}`,
        "err"
      );
      this.updateGauges();
      this.syncWindowHandle();
      return false;
    }
    triggerHint() {
      if (this.screen !== "playing" || this.stamped) return;
      const mission = this.getCurrentMission();
      const nextWordy = mission.segments.find(
        (s) => s.kind === "wordy" && !this.trimmedIds.has(s.id)
      );
      if (!nextWordy) return;
      this.dispatchHints++;
      this.audio.playHintSfx();
      const btn = this.paragraphEl.querySelector(
        `[data-seg-id="${nextWordy.id}"]`
      );
      if (btn) {
        btn.classList.remove("hint-pulse");
        void btn.offsetWidth;
        btn.classList.add("hint-pulse");
        btn.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      this.setStatusLog(
        `SCANNER HINT: Check the highlighted ${nextWordy.category?.toLowerCase() ?? "wordy phrase"}.`,
        "info"
      );
    }
    checkDispatchComplete() {
      const mission = this.getCurrentMission();
      const currentText = buildDispatchText(mission.segments, this.trimmedIds);
      const currentBytes = countBytes(currentText);
      const totalWordy = mission.segments.filter((s) => s.kind === "wordy").length;
      if (currentBytes <= mission.targetBytes && this.trimmedIds.size >= totalWordy) {
        this.stamped = true;
        this.meaningPct = 100;
        this.meaningRestoreTimer = 0;
        this.autoAdvanceTimer = 2.6;
        this.btnHint.disabled = true;
        const originalText = buildDispatchText(mission.segments, /* @__PURE__ */ new Set());
        const origBytes = countBytes(originalText);
        const saved = origBytes - currentBytes;
        if (this.dispatchErrors === 0) {
          this.score += 150;
        }
        this.records.push({
          missionId: mission.id,
          originalBytes: origBytes,
          finalBytes: currentBytes,
          originalWords: countWords(originalText),
          finalWords: countWords(currentText),
          errors: this.dispatchErrors,
          hintsUsed: this.dispatchHints
        });
        this.audio.playStampSfx();
        this.backdrop.emitStampWave();
        this.stampSubEl.textContent = `${saved} bytes trimmed (${origBytes}B \u2192 ${currentBytes}B) \u2022 100% Meaning Preserved`;
        this.btnNext.textContent = this.dispatchIndex + 1 < MISSIONS.length ? "Next Dispatch \u2192" : "View Mission Report \u2192";
        this.stampOverlayEl.classList.remove("hidden");
        this.setStatusLog(
          `DISPATCH ${mission.code} CLEARED! Under ${mission.targetBytes}B limit with 100% meaning intact.`,
          "ok"
        );
        this.updateGauges();
      }
    }
    nextDispatch() {
      if (this.screen !== "playing") return;
      if (this.dispatchIndex + 1 < MISSIONS.length) {
        this.loadDispatch(this.dispatchIndex + 1);
      } else {
        this.finishAllMissions();
      }
    }
    finishAllMissions() {
      this.screen = "gameover";
      this.stamped = false;
      this.autoAdvanceTimer = 0;
      this.playScreen.classList.add("hidden");
      this.summaryScreen.classList.remove("hidden");
      this.audio.playMissionCompleteSfx();
      this.backdrop.emitStampWave();
      const totalWordyAcrossAll = MISSIONS.reduce(
        (acc, m) => acc + m.segments.filter((s) => s.kind === "wordy").length,
        0
      );
      const totalClicks = totalWordyAcrossAll + this.totalErrorsThisRun;
      const accuracy = totalClicks > 0 ? Math.round(totalWordyAcrossAll / totalClicks * 100) : 100;
      const rank = this.computeRank(accuracy);
      this.summaryRankEl.textContent = `RANK // ${rank}`;
      this.sumScoreEl.textContent = String(this.score);
      this.sumBytesEl.textContent = `${this.totalBytesSavedThisRun} B`;
      this.sumAccuracyEl.textContent = `${accuracy}%`;
      this.savedStats = {
        bestScore: Math.max(this.savedStats.bestScore, this.score),
        missionsCompleted: this.savedStats.missionsCompleted + 1,
        totalBytesSaved: this.savedStats.totalBytesSaved + this.totalBytesSavedThisRun
      };
      void saveState("telemetry_trim_stats", this.savedStats);
      this.syncWindowHandle();
    }
    computeRank(accuracy) {
      if (accuracy >= 95) return "CHIEF TELEMETRY EDITOR";
      if (accuracy >= 82) return "SENIOR COMMS OFFICER";
      return "ORBITAL DISPATCH EDITOR";
    }
    updateGauges() {
      const mission = this.getCurrentMission();
      const originalText = buildDispatchText(mission.segments, /* @__PURE__ */ new Set());
      const currentText = buildDispatchText(mission.segments, this.trimmedIds);
      const originalBytes = countBytes(originalText);
      const currentBytes = countBytes(currentText);
      const currentWords = countWords(currentText);
      const totalWordy = mission.segments.filter((s) => s.kind === "wordy").length;
      const underLimit = currentBytes <= mission.targetBytes;
      this.hudScoreEl.textContent = `SCORE ${this.score}`;
      this.trimCounterEl.textContent = `TRIMS ${this.trimmedIds.size}/${totalWordy}`;
      const maxScale = Math.max(originalBytes * 1.04, mission.targetBytes + 10);
      const limitPct = Math.min(92, Math.max(25, mission.targetBytes / maxScale * 100));
      const currentPct = Math.min(100, Math.max(2, currentBytes / maxScale * 100));
      this.byteReadoutEl.textContent = `${currentBytes} / ${mission.targetBytes} BYTES`;
      this.byteReadoutEl.className = `gauge-value ${underLimit ? "ok" : ""}`;
      this.nlSafeZoneEl.style.width = `${limitPct}%`;
      this.nlLimitMarkerEl.style.left = `${limitPct}%`;
      this.nlFillEl.style.width = `${currentPct}%`;
      this.nlFillEl.className = `numberline-fill ${underLimit ? "ok" : ""}`;
      this.nlNeedleEl.style.left = `${currentPct}%`;
      this.nlNeedleEl.className = `numberline-needle ${underLimit ? "ok" : ""}`;
      this.wordReadoutEl.textContent = `WORDS: ${currentWords} / ${mission.targetWords}`;
      if (underLimit) {
        this.overReadoutEl.textContent = "WITHIN LIMIT \u2713";
        this.overReadoutEl.style.color = "#34d399";
      } else {
        this.overReadoutEl.textContent = `TRIM ${currentBytes - mission.targetBytes} MORE B`;
        this.overReadoutEl.style.color = "#fbbf24";
      }
      const dipped = this.meaningPct < 100;
      this.meaningReadoutEl.textContent = `${this.meaningPct}%`;
      this.meaningReadoutEl.className = `gauge-value ${dipped ? "danger" : "ok"}`;
      this.meaningFillEl.style.width = `${this.meaningPct}%`;
      this.meaningFillEl.className = `meaning-bar-fill ${dipped ? "dip" : ""}`;
      this.meaningStatusEl.textContent = dipped ? "FACT RESTORED!" : "ALL FACTS INTACT";
      this.meaningStatusEl.style.color = dipped ? "#f87171" : "#94a3b8";
      this.errorReadoutEl.textContent = `RESTORES: ${this.dispatchErrors}`;
    }
    setStatusLog(message, tone) {
      this.statusLogEl.textContent = message;
      this.statusLogEl.className = `status-log-text ${tone}`;
    }
    escapeHtml(str) {
      return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }
    stepSimulation(dt) {
      if (this.paused) return;
      this.backdrop.step(dt);
      if (this.meaningRestoreTimer > 0) {
        this.meaningRestoreTimer -= dt;
        if (this.meaningRestoreTimer <= 0) {
          this.meaningRestoreTimer = 0;
          this.meaningPct = 100;
          if (this.screen === "playing") {
            this.updateGauges();
          }
        }
      }
      if (this.screen === "playing" && this.stamped && this.autoAdvanceTimer > 0) {
        this.autoAdvanceTimer -= dt;
        if (this.autoAdvanceTimer <= 0) {
          this.autoAdvanceTimer = 0;
          this.nextDispatch();
        }
      }
      this.syncWindowHandle();
    }
    startLoop() {
      this.lastTimestamp = performance.now();
      const tick = (now) => {
        const dt = Math.min((now - this.lastTimestamp) / 1e3, 0.1);
        this.lastTimestamp = now;
        this.stepSimulation(dt);
        this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);
    }
    buildSnapshot() {
      const mission = this.getCurrentMission();
      const origText = buildDispatchText(mission.segments, /* @__PURE__ */ new Set());
      const currText = buildDispatchText(mission.segments, this.trimmedIds);
      const totalWordy = mission.segments.filter((s) => s.kind === "wordy").length;
      const cleanDispatches = this.records.filter((r) => r.errors === 0).length;
      return {
        screen: this.screen,
        score: this.score,
        lives: 3,
        dispatchIndex: this.dispatchIndex,
        totalDispatches: MISSIONS.length,
        missionCode: mission.code,
        currentBytes: countBytes(currText),
        originalBytes: countBytes(origText),
        targetBytes: mission.targetBytes,
        currentWords: countWords(currText),
        originalWords: countWords(origText),
        targetWords: mission.targetWords,
        meaningPct: this.meaningPct,
        trimmedCount: this.trimmedIds.size,
        totalTrims: totalWordy,
        errorsCount: this.totalErrorsThisRun,
        stamped: this.stamped,
        muted: this.audio.isMuted(),
        player: {
          rank: this.computeRank(100),
          bytesSaved: this.totalBytesSavedThisRun,
          cleanDispatches
        }
      };
    }
    syncWindowHandle() {
      if (window.game) {
        window.game.state = this.buildSnapshot();
      }
    }
    registerWindowHandle() {
      const handle = {
        state: this.buildSnapshot(),
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const stepDt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(stepDt);
          }
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        startMission: () => {
          this.startMission();
        },
        activateSegment: (segmentId) => this.activateSegment(segmentId),
        nextDispatch: () => {
          this.nextDispatch();
        }
      };
      window.game = handle;
    }
    dispose() {
      window.cancelAnimationFrame(this.rafId);
      this.audio.dispose();
    }
  };
  document.addEventListener("DOMContentLoaded", () => {
    new TelemetryTrimApp();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvYmFja2Ryb3AudHMiLCAiLi4vc3JjL2Rpc3BhdGNoZXMudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuLyoqXG4gKiBQcm9jZWR1cmFsIGFlcm9zcGFjZSBXZWIgQXVkaW8gc3ludGhlc2l6ZXIgYnVpbHQgb24gQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpb1xuICogc28gZ2VzdHVyZSB1bmxvY2ssIG11dGUgcGVyc2lzdGVuY2UsIGFuZCBCR00vU0ZYIGdhaW4gYnVzZXMgd29yayBzZWFtbGVzc2x5LlxuICovXG5leHBvcnQgY2xhc3MgVGVsZW1ldHJ5QXVkaW8ge1xuICBwcml2YXRlIHJlYWRvbmx5IG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBiZ21SdW5uaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtVGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyb25lT3NjMTogT3NjaWxsYXRvck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcm9uZU9zYzI6IE9zY2lsbGF0b3JOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJvbmVHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHN0ZXBJbmRleCA9IDA7XG5cbiAgLy8gQ2FsbSBhZXJvc3BhY2UgTHlkaWFuL1BlbnRhdG9uaWMgZnJlcXVlbmNpZXMgKEQgbWlub3IgLyBGIG1ham9yOSBvcmJpdGFsIGZlZWwpXG4gIHByaXZhdGUgcmVhZG9ubHkgcHVsc2VOb3RlcyA9IFtcbiAgICAyOTMuNjYsIC8vIEQ0XG4gICAgMzQ5LjIzLCAvLyBGNFxuICAgIDQ0MC4wLCAgLy8gQTRcbiAgICA1MjMuMjUsIC8vIEM1XG4gICAgNDQwLjAsICAvLyBBNFxuICAgIDM5Mi4wLCAgLy8gRzRcbiAgICAzMjkuNjMsIC8vIEU0XG4gICAgMzkyLjAsICAvLyBHNFxuICBdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4yOCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAndGVsZW1ldHJ5X3RyaW1fbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9jaygpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgY29uc3QgbmV4dCA9IHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFuZXh0ICYmICF0aGlzLmJnbVJ1bm5pbmcpIHtcbiAgICAgIHRoaXMuc3RhcnRBbWJpZW50QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgc3RhcnRBbWJpZW50QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBjb25zdCBjdHggPSB0aGlzLm1hbmFnZXIuY29udGV4dDtcbiAgICBjb25zdCBiZ21HYWluID0gdGhpcy5tYW5hZ2VyLmJnbUdhaW47XG4gICAgaWYgKCFjdHggfHwgIWJnbUdhaW4gfHwgdGhpcy5iZ21SdW5uaW5nKSByZXR1cm47XG5cbiAgICB0aGlzLmJnbVJ1bm5pbmcgPSB0cnVlO1xuXG4gICAgLy8gV2FybSBzdWJ0bGUgc3ViLWJhc3Mgb3JiaXRhbCBwYWRcbiAgICBjb25zdCBkcm9uZUZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBkcm9uZUZpbHRlci50eXBlID0gJ2xvd3Bhc3MnO1xuICAgIGRyb25lRmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgyMjAsIGN0eC5jdXJyZW50VGltZSk7XG5cbiAgICBjb25zdCBkcm9uZUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGRyb25lR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgY3R4LmN1cnJlbnRUaW1lKTtcbiAgICBkcm9uZUdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMTQsIGN0eC5jdXJyZW50VGltZSArIDEuOCk7XG5cbiAgICBjb25zdCBvc2MxID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBvc2MxLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjMS5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNzMuNDIsIGN0eC5jdXJyZW50VGltZSk7IC8vIEQyXG5cbiAgICBjb25zdCBvc2MyID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBvc2MyLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIG9zYzIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDExMC4wLCBjdHguY3VycmVudFRpbWUpOyAvLyBBMlxuXG4gICAgb3NjMS5jb25uZWN0KGRyb25lRmlsdGVyKTtcbiAgICBvc2MyLmNvbm5lY3QoZHJvbmVGaWx0ZXIpO1xuICAgIGRyb25lRmlsdGVyLmNvbm5lY3QoZHJvbmVHYWluKTtcbiAgICBkcm9uZUdhaW4uY29ubmVjdChiZ21HYWluKTtcblxuICAgIG9zYzEuc3RhcnQoKTtcbiAgICBvc2MyLnN0YXJ0KCk7XG5cbiAgICB0aGlzLmRyb25lT3NjMSA9IG9zYzE7XG4gICAgdGhpcy5kcm9uZU9zYzIgPSBvc2MyO1xuICAgIHRoaXMuZHJvbmVHYWluID0gZHJvbmVHYWluO1xuXG4gICAgLy8gR2VudGxlIGZvY3VzZWQgYWVyb3NwYWNlIHB1bHNlIChldmVyeSA2ODBtcylcbiAgICB0aGlzLmJnbVRpbWVyID0gd2luZG93LnNldEludGVydmFsKCgpID0+IHtcbiAgICAgIHRoaXMudHJpZ2dlckFtYmllbnRQdWxzZSgpO1xuICAgIH0sIDY4MCk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJBbWJpZW50UHVsc2UoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmJnbVJ1bm5pbmcgfHwgdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkgcmV0dXJuO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IGJnbUdhaW4gPSB0aGlzLm1hbmFnZXIuYmdtR2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhYmdtR2FpbiB8fCBjdHguc3RhdGUgIT09ICdydW5uaW5nJykgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IGZyZXEgPSB0aGlzLnB1bHNlTm90ZXNbdGhpcy5zdGVwSW5kZXggJSB0aGlzLnB1bHNlTm90ZXMubGVuZ3RoXTtcbiAgICB0aGlzLnN0ZXBJbmRleCsrO1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBlbnYgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGNvbnN0IGZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcblxuICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgbm93KTtcblxuICAgIGZpbHRlci50eXBlID0gJ2xvd3Bhc3MnO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoOTgwLCBub3cpO1xuXG4gICAgZW52LmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCBub3cpO1xuICAgIGVudi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMDcsIG5vdyArIDAuMDMpO1xuICAgIGVudi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBub3cgKyAwLjUyKTtcblxuICAgIG9zYy5jb25uZWN0KGZpbHRlcik7XG4gICAgZmlsdGVyLmNvbm5lY3QoZW52KTtcbiAgICBlbnYuY29ubmVjdChiZ21HYWluKTtcblxuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuNTYpO1xuXG4gICAgLy8gU3VidGxlIHNvZnQgdGVsZW1ldHJ5IHRpY2sgb24gZXZlcnkgNHRoIGJlYXRcbiAgICBpZiAodGhpcy5zdGVwSW5kZXggJSA0ID09PSAwKSB7XG4gICAgICBjb25zdCBwaW5nID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IHBpbmdFbnYgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgcGluZy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIHBpbmcuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEgKiAyLCBub3cgKyAwLjE2KTtcbiAgICAgIHBpbmdFbnYuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIDAuMTYpO1xuICAgICAgcGluZ0Vudi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMDI4LCBub3cgKyAwLjE3NSk7XG4gICAgICBwaW5nRW52LmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIDAuMzYpO1xuICAgICAgcGluZy5jb25uZWN0KHBpbmdFbnYpO1xuICAgICAgcGluZ0Vudi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgcGluZy5zdGFydChub3cgKyAwLjE2KTtcbiAgICAgIHBpbmcuc3RvcChub3cgKyAwLjQpO1xuICAgIH1cbiAgfVxuXG4gIHN0b3BBbWJpZW50QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYmdtUnVubmluZyA9IGZhbHNlO1xuICAgIGlmICh0aGlzLmJnbVRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJJbnRlcnZhbCh0aGlzLmJnbVRpbWVyKTtcbiAgICAgIHRoaXMuYmdtVGltZXIgPSBudWxsO1xuICAgIH1cbiAgICB0cnkge1xuICAgICAgdGhpcy5kcm9uZU9zYzE/LnN0b3AoKTtcbiAgICAgIHRoaXMuZHJvbmVPc2MyPy5zdG9wKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgYWxyZWFkeSBzdG9wcGVkIG9zY2lsbGF0b3JzXG4gICAgfVxuICAgIHRoaXMuZHJvbmVPc2MxID0gbnVsbDtcbiAgICB0aGlzLmRyb25lT3NjMiA9IG51bGw7XG4gICAgdGhpcy5kcm9uZUdhaW4gPSBudWxsO1xuICB9XG5cbiAgLyoqIENyaXNwIHRhY3RpbGUgdHJpbS9zbGFzaCBjbGljayArIHVwd2FyZCBkYXRhLWNvbXByZXNzaW9uIGNoaXJwLiAqL1xuICBwbGF5VHJpbVNmeChjb21ibyA9IDEpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgY29uc3Qgc2Z4R2FpbiA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFzZnhHYWluIHx8IHRoaXMubWFuYWdlci5pc011dGVkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBwaXRjaEJvb3N0ID0gTWF0aC5taW4oY29tYm8gLSAxLCA2KSAqIDQ1O1xuXG4gICAgLy8gU2hhcnAgbWVjaGFuaWNhbCBjbGlja1xuICAgIGNvbnN0IGNsaWNrID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBjbGlja0VudiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgY2xpY2sudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgY2xpY2suZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDkyMCArIHBpdGNoQm9vc3QsIG5vdyk7XG4gICAgY2xpY2suZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMjgwLCBub3cgKyAwLjA0NSk7XG4gICAgY2xpY2tFbnYuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjI4LCBub3cpO1xuICAgIGNsaWNrRW52LmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNTUpO1xuICAgIGNsaWNrLmNvbm5lY3QoY2xpY2tFbnYpO1xuICAgIGNsaWNrRW52LmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgY2xpY2suc3RhcnQobm93KTtcbiAgICBjbGljay5zdG9wKG5vdyArIDAuMDYpO1xuXG4gICAgLy8gQ2xlYW4gY3lhbiBjb25maXJtYXRpb24gaGFybW9uaWNcbiAgICBjb25zdCBjaGltZSA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgY2hpbWVFbnYgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGNoaW1lLnR5cGUgPSAnc2luZSc7XG4gICAgY2hpbWUuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDU4Ny4zMyArIHBpdGNoQm9vc3QsIG5vdyArIDAuMDI1KTtcbiAgICBjaGltZS5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg4ODAgKyBwaXRjaEJvb3N0LCBub3cgKyAwLjEyKTtcbiAgICBjaGltZUVudi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjAyNSk7XG4gICAgY2hpbWVFbnYuZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE4LCBub3cgKyAwLjA0NSk7XG4gICAgY2hpbWVFbnYuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjE5KTtcbiAgICBjaGltZS5jb25uZWN0KGNoaW1lRW52KTtcbiAgICBjaGltZUVudi5jb25uZWN0KHNmeEdhaW4pO1xuICAgIGNoaW1lLnN0YXJ0KG5vdyArIDAuMDI1KTtcbiAgICBjaGltZS5zdG9wKG5vdyArIDAuMjEpO1xuICB9XG5cbiAgLyoqIER1YWwtdG9uZSBhZXJvc3BhY2Ugd2FybmluZyBiZWVwIHdoZW4gY2xpY2tpbmcgYW4gZXNzZW50aWFsIGZhY3QuICovXG4gIHBsYXlFcnJvclNmeCgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgY29uc3Qgc2Z4R2FpbiA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFzZnhHYWluIHx8IHRoaXMubWFuYWdlci5pc011dGVkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCB0b25lcyA9IFtcbiAgICAgIHsgc3RhcnQ6IDAsIGZyZXE6IDMxMCwgZHVyOiAwLjA5IH0sXG4gICAgICB7IHN0YXJ0OiAwLjEwNSwgZnJlcTogMjM1LCBkdXI6IDAuMTQgfSxcbiAgICBdO1xuXG4gICAgZm9yIChjb25zdCB0IG9mIHRvbmVzKSB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgY29uc3QgZW52ID0gY3R4LmNyZWF0ZUdhaW4oKTtcblxuICAgICAgb3NjLnR5cGUgPSAnc2F3dG9vdGgnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSh0LmZyZXEsIG5vdyArIHQuc3RhcnQpO1xuXG4gICAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTEwMCwgbm93ICsgdC5zdGFydCk7XG5cbiAgICAgIGVudi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyB0LnN0YXJ0KTtcbiAgICAgIGVudi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMjIsIG5vdyArIHQuc3RhcnQgKyAwLjAxMik7XG4gICAgICBlbnYuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyB0LnN0YXJ0ICsgdC5kdXIpO1xuXG4gICAgICBvc2MuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgZmlsdGVyLmNvbm5lY3QoZW52KTtcbiAgICAgIGVudi5jb25uZWN0KHNmeEdhaW4pO1xuXG4gICAgICBvc2Muc3RhcnQobm93ICsgdC5zdGFydCk7XG4gICAgICBvc2Muc3RvcChub3cgKyB0LnN0YXJ0ICsgdC5kdXIgKyAwLjAyKTtcbiAgICB9XG4gIH1cblxuICAvKiogQ3Jpc3AgZW1lcmFsZCBjaGVja21hcmsgc3RhbXAgY29uZmlybWF0aW9uIGNoaW1lLiAqL1xuICBwbGF5U3RhbXBTZngoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IHNmeEdhaW4gPSB0aGlzLm1hbmFnZXIuc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhc2Z4R2FpbiB8fCB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgbm90ZXMgPSBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgMTA0Ni41XTsgLy8gQzUgLSBFNSAtIEc1IC0gQzZcblxuICAgIG5vdGVzLmZvckVhY2goKGZyZXEsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgc3RhcnQgPSBub3cgKyBpZHggKiAwLjA2NTtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBlbnYgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSBpZHggPT09IG5vdGVzLmxlbmd0aCAtIDEgPyAndHJpYW5nbGUnIDogJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBzdGFydCk7XG4gICAgICBlbnYuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgc3RhcnQpO1xuICAgICAgZW52LmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yLCBzdGFydCArIDAuMDE4KTtcbiAgICAgIGVudi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHN0YXJ0ICsgMC4zNCk7XG4gICAgICBvc2MuY29ubmVjdChlbnYpO1xuICAgICAgZW52LmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICBvc2Muc3RhcnQoc3RhcnQpO1xuICAgICAgb3NjLnN0b3Aoc3RhcnQgKyAwLjM2KTtcbiAgICB9KTtcbiAgfVxuXG4gIC8qKiBDZWxlYnJhdG9yeSBjaG9yZCBmb3IgZmluaXNoaW5nIGFsbCA3IHNwYWNlY3JhZnQgZGlzcGF0Y2hlcy4gKi9cbiAgcGxheU1pc3Npb25Db21wbGV0ZVNmeCgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgY29uc3Qgc2Z4R2FpbiA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFzZnhHYWluIHx8IHRoaXMubWFuYWdlci5pc011dGVkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBjaG9yZCA9IFs0NDAsIDU1NC4zNywgNjU5LjI1LCA4ODAsIDExMDguNzNdO1xuICAgIGNob3JkLmZvckVhY2goKGZyZXEsIGkpID0+IHtcbiAgICAgIGNvbnN0IHN0YXJ0ID0gbm93ICsgaSAqIDAuMDg7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZW52ID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgc3RhcnQpO1xuICAgICAgZW52LmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHN0YXJ0KTtcbiAgICAgIGVudi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTgsIHN0YXJ0ICsgMC4wMjUpO1xuICAgICAgZW52LmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgc3RhcnQgKyAwLjY1KTtcbiAgICAgIG9zYy5jb25uZWN0KGVudik7XG4gICAgICBlbnYuY29ubmVjdChzZnhHYWluKTtcbiAgICAgIG9zYy5zdGFydChzdGFydCk7XG4gICAgICBvc2Muc3RvcChzdGFydCArIDAuNyk7XG4gICAgfSk7XG4gIH1cblxuICBwbGF5VWlDbGlja1NmeCgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgY29uc3Qgc2Z4R2FpbiA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFzZnhHYWluIHx8IHRoaXMubWFuYWdlci5pc011dGVkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGVudiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg2NDAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDk2MCwgbm93ICsgMC4wNCk7XG4gICAgZW52LmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xMiwgbm93KTtcbiAgICBlbnYuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA1NSk7XG4gICAgb3NjLmNvbm5lY3QoZW52KTtcbiAgICBlbnYuY29ubmVjdChzZnhHYWluKTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA2KTtcbiAgfVxuXG4gIHBsYXlIaW50U2Z4KCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBjb25zdCBjdHggPSB0aGlzLm1hbmFnZXIuY29udGV4dDtcbiAgICBjb25zdCBzZnhHYWluID0gdGhpcy5tYW5hZ2VyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIXNmeEdhaW4gfHwgdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZW52ID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDc0MCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDk4Ny43Nywgbm93ICsgMC4wNyk7XG4gICAgZW52LmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xMiwgbm93KTtcbiAgICBlbnYuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjIyKTtcbiAgICBvc2MuY29ubmVjdChlbnYpO1xuICAgIGVudi5jb25uZWN0KHNmeEdhaW4pO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMjQpO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLnN0b3BBbWJpZW50QmdtKCk7XG4gICAgdGhpcy5tYW5hZ2VyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImludGVyZmFjZSBTcGFya1BhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG59XG5cbmludGVyZmFjZSBTdGFyUG9pbnQge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG59XG5cbi8qKlxuICogRnVsbC12aWV3cG9ydCBsaXZlIDJEIENhbnZhcyBhZXJvc3BhY2UgYmFja2Ryb3A6XG4gKiAtIFJlbmRlcnMgdGhlIGlsbHVzdHJhdGVkIG9yYml0YWwgYnJpZGdlIHNjZW5lIHdpdGggc3VidGxlIGJyZWF0aGluZyBtb3Rpb25cbiAqIC0gRHJhd3MgdGFjdGljYWwgY29vcmRpbmF0ZSBncmlkLCBvcmJpdGFsIHRlbGVtZXRyeSBzd2VlcCwgYW5kIGxpdmUgb3NjaWxsb3Njb3BlXG4gKiAtIEVtaXRzIGNyaXNwIGN5YW4vZW1lcmFsZC9jcmltc29uIHBhcnRpY2xlIGJ1cnN0cyBpbiBzeW5jIHdpdGggZ2FtZXBsYXkgYWN0aW9uc1xuICovXG5leHBvcnQgY2xhc3MgVGVsZW1ldHJ5QmFja2Ryb3Age1xuICBwcml2YXRlIHJlYWRvbmx5IGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYmdJbWFnZSA9IG5ldyBJbWFnZSgpO1xuICBwcml2YXRlIGJnUmVhZHkgPSBmYWxzZTtcbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIHNpZ25hbEVuZXJneSA9IDAuMjU7XG4gIHByaXZhdGUgZXJyb3JGbGFzaCA9IDA7XG4gIHByaXZhdGUgc3RhbXBXYXZlID0gMDtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFNwYXJrUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHN0YXJzOiBTdGFyUG9pbnRbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCcyRCBjYW52YXMgY29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgIH1cbiAgICB0aGlzLmN0eCA9IGN0eDtcblxuICAgIHRoaXMuYmdJbWFnZS5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmJnUmVhZHkgPSB0cnVlO1xuICAgIH07XG4gICAgdGhpcy5iZ0ltYWdlLnNyYyA9ICdhc3NldHMvYmdfb3JiaXRhbF9icmlkZ2UucG5nJztcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDI7IGkrKykge1xuICAgICAgdGhpcy5zdGFycy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSAqIDAuNzIsXG4gICAgICAgIHJhZGl1czogMC43ICsgTWF0aC5yYW5kb20oKSAqIDEuMyxcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgc3BlZWQ6IDAuNiArIE1hdGgucmFuZG9tKCkgKiAxLjQsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgxLCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgxLCB3aW5kb3cuaW5uZXJIZWlnaHQpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh0aGlzLndpZHRoICogZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICB9XG5cbiAgZW1pdFRyaW1CdXJzdChjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2lnbmFsRW5lcmd5ID0gTWF0aC5taW4oMSwgdGhpcy5zaWduYWxFbmVyZ3kgKyAwLjQ1KTtcbiAgICBjb25zdCBjb2xvcnMgPSBbJyMzOGJkZjgnLCAnIzM0ZDM5OScsICcjZTBmMmZlJ107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNjsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gMTYgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjM7XG4gICAgICBjb25zdCBzcGVlZCA9IDU1ICsgTWF0aC5yYW5kb20oKSAqIDEzMDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBjbGllbnRYLFxuICAgICAgICB5OiBjbGllbnRZLFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC40MiArIE1hdGgucmFuZG9tKCkgKiAwLjI1LFxuICAgICAgICBzaXplOiAxLjggKyBNYXRoLnJhbmRvbSgpICogMi4yLFxuICAgICAgICBjb2xvcjogY29sb3JzW2kgJSBjb2xvcnMubGVuZ3RoXSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIGVtaXRFcnJvclB1bHNlKGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lcnJvckZsYXNoID0gMTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDEyOyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BlZWQgPSA0MCArIE1hdGgucmFuZG9tKCkgKiA5MDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBjbGllbnRYLFxuICAgICAgICB5OiBjbGllbnRZLFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC4zNSArIE1hdGgucmFuZG9tKCkgKiAwLjIsXG4gICAgICAgIHNpemU6IDIgKyBNYXRoLnJhbmRvbSgpICogMixcbiAgICAgICAgY29sb3I6ICcjZjg3MTcxJyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIGVtaXRTdGFtcFdhdmUoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFtcFdhdmUgPSAxO1xuICAgIHRoaXMuc2lnbmFsRW5lcmd5ID0gMTtcbiAgICBjb25zdCBjeCA9IHRoaXMud2lkdGggKiAwLjU7XG4gICAgY29uc3QgY3kgPSB0aGlzLmhlaWdodCAqIDAuNTI7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyODsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gMjg7XG4gICAgICBjb25zdCBzcGVlZCA9IDkwICsgTWF0aC5yYW5kb20oKSAqIDE5MDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBjeCxcbiAgICAgICAgeTogY3ksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjY1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIHNpemU6IDIuMiArIE1hdGgucmFuZG9tKCkgKiAyLjUsXG4gICAgICAgIGNvbG9yOiBpICUgMiA9PT0gMCA/ICcjMzRkMzk5JyA6ICcjMzhiZGY4JyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNhZmVEdCA9IE1hdGgubWluKE1hdGgubWF4KGR0LCAwKSwgMC4xKTtcbiAgICB0aGlzLmVsYXBzZWQgKz0gc2FmZUR0O1xuICAgIHRoaXMuc2lnbmFsRW5lcmd5ID0gTWF0aC5tYXgoMC4yMiwgdGhpcy5zaWduYWxFbmVyZ3kgLSBzYWZlRHQgKiAwLjU1KTtcbiAgICB0aGlzLmVycm9yRmxhc2ggPSBNYXRoLm1heCgwLCB0aGlzLmVycm9yRmxhc2ggLSBzYWZlRHQgKiAyLjYpO1xuICAgIHRoaXMuc3RhbXBXYXZlID0gTWF0aC5tYXgoMCwgdGhpcy5zdGFtcFdhdmUgLSBzYWZlRHQgKiAxLjM1KTtcblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlICs9IHNhZmVEdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnggKz0gcC52eCAqIHNhZmVEdDtcbiAgICAgIHAueSArPSBwLnZ5ICogc2FmZUR0O1xuICAgICAgcC52eCAqPSAwLjk0O1xuICAgICAgcC52eSAqPSAwLjk0O1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG5cbiAgICAvLyBCYXNlIGRlZXAgc3BhY2Ugc2xhdGUtbmF2eSBmaWxsXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDYwYzE4JztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBJbGx1c3RyYXRlZCBvcmJpdGFsIGJyaWRnZSBiYWNrZHJvcCAoY292ZXItZml0IHdpdGggc3VidGxlIG9yYml0YWwgZHJpZnQpXG4gICAgaWYgKHRoaXMuYmdSZWFkeSkge1xuICAgICAgY29uc3QgaW1nVyA9IHRoaXMuYmdJbWFnZS5uYXR1cmFsV2lkdGggfHwgMjA0ODtcbiAgICAgIGNvbnN0IGltZ0ggPSB0aGlzLmJnSW1hZ2UubmF0dXJhbEhlaWdodCB8fCAxMDI0O1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh3IC8gaW1nVywgaCAvIGltZ0gpICogMS4wMztcbiAgICAgIGNvbnN0IGRyYXdXID0gaW1nVyAqIHNjYWxlO1xuICAgICAgY29uc3QgZHJhd0ggPSBpbWdIICogc2NhbGU7XG4gICAgICBjb25zdCBkcmlmdFggPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAwLjE0KSAqIDEwO1xuICAgICAgY29uc3QgZHJpZnRZID0gTWF0aC5jb3ModGhpcy5lbGFwc2VkICogMC4xMSkgKiA1O1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuNzg7XG4gICAgICBjdHguZHJhd0ltYWdlKFxuICAgICAgICB0aGlzLmJnSW1hZ2UsXG4gICAgICAgICh3IC0gZHJhd1cpICogMC41ICsgZHJpZnRYLFxuICAgICAgICAoaCAtIGRyYXdIKSAqIDAuNSArIGRyaWZ0WSxcbiAgICAgICAgZHJhd1csXG4gICAgICAgIGRyYXdIXG4gICAgICApO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgdHdpbmtsaW5nIHN0YXJzXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3RhcnMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gMC4yNSArIDAuNDUgKiAoMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogcy5zcGVlZCArIHMucGhhc2UpKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgxODYsIDIzMCwgMjUzLCAke2FscGhhLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHMueCAqIHcsIHMueSAqIGgsIHMucmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIEFlcm9zcGFjZSB0YWN0aWNhbCBncmlkXG4gICAgY29uc3QgZ3JpZFNpemUgPSB3IDwgNjQwID8gNDggOiA2NDtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMDQ1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IHggPSAodGhpcy5lbGFwc2VkICogNikgJSBncmlkU2l6ZTsgeCA8IHc7IHggKz0gZ3JpZFNpemUpIHtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgMCk7XG4gICAgICBjdHgubGluZVRvKHgsIGgpO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IGg7IHkgKz0gZ3JpZFNpemUpIHtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgeSk7XG4gICAgICBjdHgubGluZVRvKHcsIHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBTdWJ0bGUgb3JiaXRhbCBhcmMgc3dlZXAgaW4gdXBwZXIgc2t5XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMTIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yNTtcbiAgICBjdHguc2V0TGluZURhc2goWzYsIDEwXSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5lbGxpcHNlKHcgKiAwLjUsIGggKiAxLjE4LCB3ICogMC42MiwgaCAqIDAuOTYsIDAsIE1hdGguUEkgKiAxLjE1LCBNYXRoLlBJICogMS44NSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBMaXZlIHRlbGVtZXRyeSB3YXZlZm9ybSBvc2NpbGxvc2NvcGUgYWxvbmcgYm90dG9tIGVkZ2VcbiAgICBjb25zdCB3YXZlWSA9IGggLSAoaCA8IDUwMCA/IDE4IDogMjgpO1xuICAgIGNvbnN0IHdhdmVBbXAgPSAoaCA8IDUwMCA/IDYgOiAxMSkgKiAoMC40NSArIHRoaXMuc2lnbmFsRW5lcmd5ICogMC45KTtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjb25zdCB3YXZlQ29sb3IgPVxuICAgICAgdGhpcy5lcnJvckZsYXNoID4gMC4xXG4gICAgICAgID8gYHJnYmEoMjQ4LCAxMTMsIDExMywgJHswLjQ1ICsgdGhpcy5lcnJvckZsYXNoICogMC40NX0pYFxuICAgICAgICA6IHRoaXMuc3RhbXBXYXZlID4gMC4wNVxuICAgICAgICAgID8gYHJnYmEoNTIsIDIxMSwgMTUzLCAkezAuNSArIHRoaXMuc3RhbXBXYXZlICogMC40NX0pYFxuICAgICAgICAgIDogJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjM2KSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gd2F2ZUNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgY29uc3Qgc3RlcCA9IE1hdGgubWF4KDgsIE1hdGguZmxvb3IodyAvIDk2KSk7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPD0gdzsgeCArPSBzdGVwKSB7XG4gICAgICBjb25zdCBueCA9IHggLyB3O1xuICAgICAgY29uc3QgZW52ZWxvcGUgPSBNYXRoLnNpbihueCAqIE1hdGguUEkpO1xuICAgICAgY29uc3QgeSA9XG4gICAgICAgIHdhdmVZICtcbiAgICAgICAgTWF0aC5zaW4obnggKiAyNCAtIHRoaXMuZWxhcHNlZCAqIDQuMikgKiB3YXZlQW1wICogZW52ZWxvcGUgK1xuICAgICAgICBNYXRoLnNpbihueCAqIDUyICsgdGhpcy5lbGFwc2VkICogNy41KSAqICh3YXZlQW1wICogMC4zNSkgKiBlbnZlbG9wZTtcbiAgICAgIGlmICh4ID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIEV4cGFuZGluZyBncmVlbiB0cmFuc21pc3Npb24gd2F2ZSBvbiBkaXNwYXRjaCBjbGVhclxuICAgIGlmICh0aGlzLnN0YW1wV2F2ZSA+IDAuMDEpIHtcbiAgICAgIGNvbnN0IHByb2dyZXNzID0gMSAtIHRoaXMuc3RhbXBXYXZlO1xuICAgICAgY29uc3QgcmFkaXVzID0gcHJvZ3Jlc3MgKiBNYXRoLm1heCh3LCBoKSAqIDAuNTU7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoNTIsIDIxMSwgMTUzLCAkeyh0aGlzLnN0YW1wV2F2ZSAqIDAuNDUpLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmModyAqIDAuNSwgaCAqIDAuNSwgcmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSByZWQgZWRnZSB2aWduZXR0ZSBvbiBlc3NlbnRpYWwtZmFjdCB3YXJuaW5nXG4gICAgaWYgKHRoaXMuZXJyb3JGbGFzaCA+IDAuMDEpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHcgKiAwLjUsIGggKiAwLjUsIGggKiAwLjIsIHcgKiAwLjUsIGggKiAwLjUsIHcgKiAwLjcpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjM5LCA2OCwgNjgsIDApJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCBgcmdiYSgyMzksIDY4LCA2OCwgJHsodGhpcy5lcnJvckZsYXNoICogMC4yOCkudG9GaXhlZCgzKX0pYCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gU3BhcmsgcGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocC54LCBwLnksIHAuc2l6ZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgRGlzcGF0Y2hNaXNzaW9uLCBQaHJhc2VTZWdtZW50IH0gZnJvbSAnLi90eXBlcyc7XG5cbi8qKlxuICogQ29tcHV0ZXMgdGhlIHJlbmRlcmVkIHRleHQgb2YgYSBkaXNwYXRjaCBnaXZlbiB0aGUgc2V0IG9mIHRyaW1tZWQgc2VnbWVudCBJRHMuXG4gKiBDbGVhbnMgdXAgZG91YmxlIHNwYWNlcyBhbmQgcHVuY3R1YXRpb24gc3BhY2luZyB3aGVuIGEgcmVkdW5kYW50IG1vZGlmaWVyIGlzIHJlbW92ZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBidWlsZERpc3BhdGNoVGV4dChcbiAgc2VnbWVudHM6IFBocmFzZVNlZ21lbnRbXSxcbiAgdHJpbW1lZElkczogUmVhZG9ubHlTZXQ8c3RyaW5nPlxuKTogc3RyaW5nIHtcbiAgY29uc3QgcmF3ID0gc2VnbWVudHNcbiAgICAubWFwKChzZWcpID0+IHtcbiAgICAgIGlmIChzZWcua2luZCA9PT0gJ3dvcmR5JyAmJiB0cmltbWVkSWRzLmhhcyhzZWcuaWQpKSB7XG4gICAgICAgIHJldHVybiBzZWcucmVwbGFjZW1lbnQgPz8gJyc7XG4gICAgICB9XG4gICAgICByZXR1cm4gc2VnLnRleHQ7XG4gICAgfSlcbiAgICAuam9pbignJyk7XG5cbiAgcmV0dXJuIHJhd1xuICAgIC5yZXBsYWNlKC9cXHN7Mix9L2csICcgJylcbiAgICAucmVwbGFjZSgvXFxzKyhbLiw7OiE/XSkvZywgJyQxJylcbiAgICAudHJpbSgpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY291bnRCeXRlcyh0ZXh0OiBzdHJpbmcpOiBudW1iZXIge1xuICByZXR1cm4gbmV3IFRleHRFbmNvZGVyKCkuZW5jb2RlKHRleHQpLmxlbmd0aDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNvdW50V29yZHModGV4dDogc3RyaW5nKTogbnVtYmVyIHtcbiAgY29uc3QgdHJpbW1lZCA9IHRleHQudHJpbSgpO1xuICBpZiAoIXRyaW1tZWQpIHJldHVybiAwO1xuICByZXR1cm4gdHJpbW1lZC5zcGxpdCgvXFxzKy8pLmxlbmd0aDtcbn1cblxuaW50ZXJmYWNlIFJhd01pc3Npb25TcGVjIHtcbiAgaWQ6IHN0cmluZztcbiAgY29kZTogc3RyaW5nO1xuICB0aXRsZTogc3RyaW5nO1xuICBwcmlvcml0eTogJ1VSR0VOVCcgfCAnQ1JJVElDQUwnIHwgJ1BSSU9SSVRZJztcbiAgY2hhbm5lbDogc3RyaW5nO1xuICBicmllZmluZzogc3RyaW5nO1xuICBzZWdtZW50czogUGhyYXNlU2VnbWVudFtdO1xufVxuXG5jb25zdCBSQVdfTUlTU0lPTlM6IFJhd01pc3Npb25TcGVjW10gPSBbXG4gIHtcbiAgICBpZDogJ29yYml0YWwtYnVybicsXG4gICAgY29kZTogJ1RYLTAxJyxcbiAgICB0aXRsZTogJ09yYml0YWwgQnVybicsXG4gICAgcHJpb3JpdHk6ICdVUkdFTlQnLFxuICAgIGNoYW5uZWw6ICdOQVYtQ09NIDE0LjIgR0h6JyxcbiAgICBicmllZmluZzogJ1RyaW0gd29yZHkgcGhyYXNlcyBzbyB0aHJ1c3RlciBpZ25pdGlvbiB0ZWxlbWV0cnkgY2xlYXJzIHRoZSB1cGxpbmsgbGltaXQuJyxcbiAgICBzZWdtZW50czogW1xuICAgICAgeyBpZDogJ20xLXAxJywga2luZDogJ3BsYWluJywgdGV4dDogJ0lnbml0ZSAnIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTEtZTEnLFxuICAgICAgICBraW5kOiAnZXNzZW50aWFsJyxcbiAgICAgICAgdGV4dDogJ1RocnVzdGVyIEInLFxuICAgICAgICBub3RlOiAnXCJUaHJ1c3RlciBCXCIgaWRlbnRpZmllcyB3aGljaCBlbmdpbmUgbXVzdCBmaXJlIFx1MjAxNCBjYW5ub3QgY3V0LicsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ20xLXAyJywga2luZDogJ3BsYWluJywgdGV4dDogJyAnIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTEtdzEnLFxuICAgICAgICBraW5kOiAnd29yZHknLFxuICAgICAgICB0ZXh0OiAnYXQgdGhpcyBwb2ludCBpbiB0aW1lJyxcbiAgICAgICAgcmVwbGFjZW1lbnQ6ICdub3cnLFxuICAgICAgICBjYXRlZ29yeTogJ1dvcmR5IFBocmFzZScsXG4gICAgICAgIG5vdGU6ICdSZXBsYWNlIFwiYXQgdGhpcyBwb2ludCBpbiB0aW1lXCIgd2l0aCBcIm5vd1wiLicsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ20xLXAzJywga2luZDogJ3BsYWluJywgdGV4dDogJyBmb3IgJyB9LFxuICAgICAge1xuICAgICAgICBpZDogJ20xLWUyJyxcbiAgICAgICAga2luZDogJ2Vzc2VudGlhbCcsXG4gICAgICAgIHRleHQ6ICcxNCBzZWNvbmRzJyxcbiAgICAgICAgbm90ZTogJ1wiMTQgc2Vjb25kc1wiIGlzIHRoZSBleGFjdCBidXJuIGR1cmF0aW9uIFx1MjAxNCBjYW5ub3QgY3V0LicsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ20xLXA0Jywga2luZDogJ3BsYWluJywgdGV4dDogJyAnIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTEtdzInLFxuICAgICAgICBraW5kOiAnd29yZHknLFxuICAgICAgICB0ZXh0OiAnaW4gb3JkZXIgdG8nLFxuICAgICAgICByZXBsYWNlbWVudDogJ3RvJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdXb3JkeSBQcmVwb3NpdGlvbicsXG4gICAgICAgIG5vdGU6ICdSZXBsYWNlIFwiaW4gb3JkZXIgdG9cIiB3aXRoIFwidG9cIi4nLFxuICAgICAgfSxcbiAgICAgIHsgaWQ6ICdtMS1wNScsIGtpbmQ6ICdwbGFpbicsIHRleHQ6ICcgcmVhY2ggYSAnIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTEtZTMnLFxuICAgICAgICBraW5kOiAnZXNzZW50aWFsJyxcbiAgICAgICAgdGV4dDogJzQyMCBrbSBvcmJpdCcsXG4gICAgICAgIG5vdGU6ICdcIjQyMCBrbSBvcmJpdFwiIGlzIHRoZSB0YXJnZXQgYWx0aXR1ZGUgXHUyMDE0IGNhbm5vdCBjdXQuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTEtcDYnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnIGFuZCB2ZXJpZnkgdGhlICcgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtMS13MycsXG4gICAgICAgIGtpbmQ6ICd3b3JkeScsXG4gICAgICAgIHRleHQ6ICdlbmQgcmVzdWx0JyxcbiAgICAgICAgcmVwbGFjZW1lbnQ6ICdyZXN1bHQnLFxuICAgICAgICBjYXRlZ29yeTogJ1JlZHVuZGFuY3knLFxuICAgICAgICBub3RlOiAnQSByZXN1bHQgaXMgYWxyZWFkeSBhdCB0aGUgZW5kIFx1MjAxNCB0cmltIHRvIFwicmVzdWx0XCIuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTEtcDcnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnLicgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzb2xhci1hcnJheScsXG4gICAgY29kZTogJ1RYLTAyJyxcbiAgICB0aXRsZTogJ1NvbGFyIEFycmF5IEFsaWdubWVudCcsXG4gICAgcHJpb3JpdHk6ICdQUklPUklUWScsXG4gICAgY2hhbm5lbDogJ1BXUi1CVVMgMDguNiBHSHonLFxuICAgIGJyaWVmaW5nOiAnRWxpbWluYXRlIHJlZHVuZGFudCBtb2RpZmllcnMgYW5kIGNsdXR0ZXIgZnJvbSB0aGUgcG93ZXItcm91dGluZyBicmllZi4nLFxuICAgIHNlZ21lbnRzOiBbXG4gICAgICB7IGlkOiAnbTItcDEnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnUm90YXRlICcgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtMi1lMScsXG4gICAgICAgIGtpbmQ6ICdlc3NlbnRpYWwnLFxuICAgICAgICB0ZXh0OiAnUGFuZWwgNCcsXG4gICAgICAgIG5vdGU6ICdcIlBhbmVsIDRcIiBzcGVjaWZpZXMgd2hpY2ggc29sYXIgd2luZyB0byByb3RhdGUgXHUyMDE0IGNhbm5vdCBjdXQuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTItcDInLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnIGJ5ICcgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtMi1lMicsXG4gICAgICAgIGtpbmQ6ICdlc3NlbnRpYWwnLFxuICAgICAgICB0ZXh0OiAnMTggZGVncmVlcycsXG4gICAgICAgIG5vdGU6ICdcIjE4IGRlZ3JlZXNcIiBpcyB0aGUgcmVxdWlyZWQgYW5nbGUgXHUyMDE0IGNhbm5vdCBjdXQuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTItcDMnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnICcgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtMi13MScsXG4gICAgICAgIGtpbmQ6ICd3b3JkeScsXG4gICAgICAgIHRleHQ6ICdkdWUgdG8gdGhlIGZhY3QgdGhhdCcsXG4gICAgICAgIHJlcGxhY2VtZW50OiAnYmVjYXVzZScsXG4gICAgICAgIGNhdGVnb3J5OiAnV29yZHkgQ2xhdXNlJyxcbiAgICAgICAgbm90ZTogJ1JlcGxhY2UgXCJkdWUgdG8gdGhlIGZhY3QgdGhhdFwiIHdpdGggXCJiZWNhdXNlXCIuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTItcDQnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnIHNoYWRvdyBkcmlmdCByZWR1Y2VkICcgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtMi13MicsXG4gICAgICAgIGtpbmQ6ICd3b3JkeScsXG4gICAgICAgIHRleHQ6ICdlYWNoIGFuZCBldmVyeScsXG4gICAgICAgIHJlcGxhY2VtZW50OiAnZWFjaCcsXG4gICAgICAgIGNhdGVnb3J5OiAnUmVkdW5kYW50IFBhaXInLFxuICAgICAgICBub3RlOiAnXCJFYWNoXCIgYW5kIFwiZXZlcnlcIiByZXBlYXQgdGhlIHNhbWUgaWRlYSBcdTIwMTQgdXNlIFwiZWFjaFwiLicsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ20yLXA1Jywga2luZDogJ3BsYWluJywgdGV4dDogJyBjZWxsLiBHb29kICcgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtMi13MycsXG4gICAgICAgIGtpbmQ6ICd3b3JkeScsXG4gICAgICAgIHRleHQ6ICdhZHZhbmNlIHBsYW5uaW5nJyxcbiAgICAgICAgcmVwbGFjZW1lbnQ6ICdwbGFubmluZycsXG4gICAgICAgIGNhdGVnb3J5OiAnUmVkdW5kYW5jeScsXG4gICAgICAgIG5vdGU6ICdQbGFubmluZyBpcyBhbHdheXMgZG9uZSBpbiBhZHZhbmNlIFx1MjAxNCB0cmltIHRvIFwicGxhbm5pbmdcIi4nLFxuICAgICAgfSxcbiAgICAgIHsgaWQ6ICdtMi1wNicsIGtpbmQ6ICdwbGFpbicsIHRleHQ6ICcgaXMgbmVlZGVkICcgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtMi13NCcsXG4gICAgICAgIGtpbmQ6ICd3b3JkeScsXG4gICAgICAgIHRleHQ6ICdmb3IgdGhlIHB1cnBvc2Ugb2YnLFxuICAgICAgICByZXBsYWNlbWVudDogJ3RvJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdXb3JkeSBQcmVwb3NpdGlvbicsXG4gICAgICAgIG5vdGU6ICdSZXBsYWNlIFwiZm9yIHRoZSBwdXJwb3NlIG9mXCIgd2l0aCBcInRvXCIuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTItcDcnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnIGhvbGQgJyB9LFxuICAgICAge1xuICAgICAgICBpZDogJ20yLWUzJyxcbiAgICAgICAga2luZDogJ2Vzc2VudGlhbCcsXG4gICAgICAgIHRleHQ6ICc5MiUgcG93ZXInLFxuICAgICAgICBub3RlOiAnXCI5MiUgcG93ZXJcIiBpcyB0aGUgbWluaW11bSBvdXRwdXQgdGhyZXNob2xkIFx1MjAxNCBjYW5ub3QgY3V0LicsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ20yLXA4Jywga2luZDogJ3BsYWluJywgdGV4dDogJy4nIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWljcm9tZXRlb3JvaWQtYWxlcnQnLFxuICAgIGNvZGU6ICdUWC0wMycsXG4gICAgdGl0bGU6ICdNaWNyb21ldGVvcm9pZCBBbGVydCcsXG4gICAgcHJpb3JpdHk6ICdDUklUSUNBTCcsXG4gICAgY2hhbm5lbDogJ0RFRi1XQVJOIDIyLjAgR0h6JyxcbiAgICBicmllZmluZzogJ0NvbXByZXNzIHRoaXMgaHVsbC1oYXphcmQgd2FybmluZyB3aXRob3V0IGxvc2luZyBzZWN0b3Igb3IgZGVicmlzIHNwZWNzLicsXG4gICAgc2VnbWVudHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtMy13MScsXG4gICAgICAgIGtpbmQ6ICd3b3JkeScsXG4gICAgICAgIHRleHQ6ICdJbiB0aGUgZXZlbnQgdGhhdCcsXG4gICAgICAgIHJlcGxhY2VtZW50OiAnSWYnLFxuICAgICAgICBjYXRlZ29yeTogJ1dvcmR5IENsYXVzZScsXG4gICAgICAgIG5vdGU6ICdSZXBsYWNlIFwiSW4gdGhlIGV2ZW50IHRoYXRcIiB3aXRoIFwiSWZcIi4nLFxuICAgICAgfSxcbiAgICAgIHsgaWQ6ICdtMy1wMScsIGtpbmQ6ICdwbGFpbicsIHRleHQ6ICcgJyB9LFxuICAgICAge1xuICAgICAgICBpZDogJ20zLWUxJyxcbiAgICAgICAga2luZDogJ2Vzc2VudGlhbCcsXG4gICAgICAgIHRleHQ6ICdTZWN0b3IgNycsXG4gICAgICAgIG5vdGU6ICdcIlNlY3RvciA3XCIgaXMgdGhlIHRocmVhdGVuZWQgaHVsbCB6b25lIFx1MjAxNCBjYW5ub3QgY3V0LicsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ20zLXAyJywga2luZDogJ3BsYWluJywgdGV4dDogJyBpcyAnIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTMtdzInLFxuICAgICAgICBraW5kOiAnd29yZHknLFxuICAgICAgICB0ZXh0OiAnY29tcGxldGVseSBzdXJyb3VuZGVkIG9uIGFsbCBzaWRlcycsXG4gICAgICAgIHJlcGxhY2VtZW50OiAnc3Vycm91bmRlZCcsXG4gICAgICAgIGNhdGVnb3J5OiAnUmVkdW5kYW5jeScsXG4gICAgICAgIG5vdGU6ICdUbyBiZSBzdXJyb3VuZGVkIGFscmVhZHkgbWVhbnMgb24gYWxsIHNpZGVzIFx1MjAxNCB0cmltIHRvIFwic3Vycm91bmRlZFwiLicsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ20zLXAzJywga2luZDogJ3BsYWluJywgdGV4dDogJyBieSAnIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTMtZTInLFxuICAgICAgICBraW5kOiAnZXNzZW50aWFsJyxcbiAgICAgICAgdGV4dDogJzAuNiBtbSBkZWJyaXMnLFxuICAgICAgICBub3RlOiAnXCIwLjYgbW0gZGVicmlzXCIgdGVsbHMgZW5naW5lZXJzIHRoZSBpbXBhY3QgdGhyZWF0IHNpemUgXHUyMDE0IGNhbm5vdCBjdXQuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTMtcDQnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnLCByYWlzZSB0aGUgJyB9LFxuICAgICAge1xuICAgICAgICBpZDogJ20zLWUzJyxcbiAgICAgICAga2luZDogJ2Vzc2VudGlhbCcsXG4gICAgICAgIHRleHQ6ICdodWxsIHNoaWVsZCcsXG4gICAgICAgIG5vdGU6ICdcImh1bGwgc2hpZWxkXCIgaXMgdGhlIGNyaXRpY2FsIHByb3RlY3RpdmUgc3lzdGVtIFx1MjAxNCBjYW5ub3QgY3V0LicsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ20zLXA1Jywga2luZDogJ3BsYWluJywgdGV4dDogJy4gT3VyICcgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtMy13MycsXG4gICAgICAgIGtpbmQ6ICd3b3JkeScsXG4gICAgICAgIHRleHQ6ICdwYXN0IGhpc3RvcnknLFxuICAgICAgICByZXBsYWNlbWVudDogJ2hpc3RvcnknLFxuICAgICAgICBjYXRlZ29yeTogJ1JlZHVuZGFuY3knLFxuICAgICAgICBub3RlOiAnQWxsIGhpc3RvcnkgaXMgaW4gdGhlIHBhc3QgXHUyMDE0IHRyaW0gdG8gXCJoaXN0b3J5XCIuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTMtcDYnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnIHByZXZlbnRzIGFuICcgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtMy13NCcsXG4gICAgICAgIGtpbmQ6ICd3b3JkeScsXG4gICAgICAgIHRleHQ6ICd1bmV4cGVjdGVkIHN1cnByaXNlJyxcbiAgICAgICAgcmVwbGFjZW1lbnQ6ICdzdXJwcmlzZScsXG4gICAgICAgIGNhdGVnb3J5OiAnUmVkdW5kYW5jeScsXG4gICAgICAgIG5vdGU6ICdBIHN1cnByaXNlIGlzIGJ5IGRlZmluaXRpb24gdW5leHBlY3RlZCBcdTIwMTQgdHJpbSB0byBcInN1cnByaXNlXCIuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTMtcDcnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnLicgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdkb2NraW5nLXNlcXVlbmNlJyxcbiAgICBjb2RlOiAnVFgtMDQnLFxuICAgIHRpdGxlOiAnRG9ja2luZyBTZXF1ZW5jZScsXG4gICAgcHJpb3JpdHk6ICdVUkdFTlQnLFxuICAgIGNoYW5uZWw6ICdQT1JULVNZTkMgMTEuNCBHSHonLFxuICAgIGJyaWVmaW5nOiAnVGlnaHRlbiB0aGUgYXBwcm9hY2ggcHJvY2VkdXJlIHNvIGRvY2tpbmcgY2xhbXBzIHJlY2VpdmUgY2xlYW4gY29tbWFuZHMuJyxcbiAgICBzZWdtZW50czogW1xuICAgICAgeyBpZDogJ200LXAxJywga2luZDogJ3BsYWluJywgdGV4dDogJ0FwcHJvYWNoICcgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtNC1lMScsXG4gICAgICAgIGtpbmQ6ICdlc3NlbnRpYWwnLFxuICAgICAgICB0ZXh0OiAnQWlybG9jayAyJyxcbiAgICAgICAgbm90ZTogJ1wiQWlybG9jayAyXCIgZGVzaWduYXRlcyB0aGUgYWN0aXZlIGRvY2tpbmcgcG9ydCBcdTIwMTQgY2Fubm90IGN1dC4nLFxuICAgICAgfSxcbiAgICAgIHsgaWQ6ICdtNC1wMicsIGtpbmQ6ICdwbGFpbicsIHRleHQ6ICcgYXQgJyB9LFxuICAgICAge1xuICAgICAgICBpZDogJ200LWUyJyxcbiAgICAgICAga2luZDogJ2Vzc2VudGlhbCcsXG4gICAgICAgIHRleHQ6ICcwLjIgbS9zJyxcbiAgICAgICAgbm90ZTogJ1wiMC4yIG0vc1wiIGlzIHRoZSBzYWZlIGNsb3NpbmcgdmVsb2NpdHkgXHUyMDE0IGNhbm5vdCBjdXQuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTQtcDMnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnICcgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtNC13MScsXG4gICAgICAgIGtpbmQ6ICd3b3JkeScsXG4gICAgICAgIHRleHQ6ICdpbiB0aGUgbmVhciBmdXR1cmUnLFxuICAgICAgICByZXBsYWNlbWVudDogJ3Nvb24nLFxuICAgICAgICBjYXRlZ29yeTogJ1dvcmR5IFBocmFzZScsXG4gICAgICAgIG5vdGU6ICdSZXBsYWNlIFwiaW4gdGhlIG5lYXIgZnV0dXJlXCIgd2l0aCBcInNvb25cIi4nLFxuICAgICAgfSxcbiAgICAgIHsgaWQ6ICdtNC1wNCcsIGtpbmQ6ICdwbGFpbicsIHRleHQ6ICcuIEluICcgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtNC13MicsXG4gICAgICAgIGtpbmQ6ICd3b3JkeScsXG4gICAgICAgIHRleHQ6ICdjbG9zZSBwcm94aW1pdHknLFxuICAgICAgICByZXBsYWNlbWVudDogJ3Byb3hpbWl0eScsXG4gICAgICAgIGNhdGVnb3J5OiAnUmVkdW5kYW5jeScsXG4gICAgICAgIG5vdGU6ICdQcm94aW1pdHkgYWxyZWFkeSBtZWFucyBuZWFybmVzcyBcdTIwMTQgdHJpbSB0byBcInByb3hpbWl0eVwiLicsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ200LXA1Jywga2luZDogJ3BsYWluJywgdGV4dDogJywgcmV2aWV3IHRoZSAnIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTQtdzMnLFxuICAgICAgICBraW5kOiAnd29yZHknLFxuICAgICAgICB0ZXh0OiAnYmFzaWMgZnVuZGFtZW50YWxzJyxcbiAgICAgICAgcmVwbGFjZW1lbnQ6ICdmdW5kYW1lbnRhbHMnLFxuICAgICAgICBjYXRlZ29yeTogJ1JlZHVuZGFuY3knLFxuICAgICAgICBub3RlOiAnRnVuZGFtZW50YWxzIGFyZSBhbHJlYWR5IGJhc2ljIFx1MjAxNCB0cmltIHRvIFwiZnVuZGFtZW50YWxzXCIuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTQtcDYnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnIGNoZWNrZWQgJyB9LFxuICAgICAge1xuICAgICAgICBpZDogJ200LXc0JyxcbiAgICAgICAga2luZDogJ3dvcmR5JyxcbiAgICAgICAgdGV4dDogJ29uIGEgZGFpbHkgYmFzaXMnLFxuICAgICAgICByZXBsYWNlbWVudDogJ2RhaWx5JyxcbiAgICAgICAgY2F0ZWdvcnk6ICdXb3JkeSBQaHJhc2UnLFxuICAgICAgICBub3RlOiAnUmVwbGFjZSBcIm9uIGEgZGFpbHkgYmFzaXNcIiB3aXRoIFwiZGFpbHlcIi4nLFxuICAgICAgfSxcbiAgICAgIHsgaWQ6ICdtNC1wNycsIGtpbmQ6ICdwbGFpbicsIHRleHQ6ICcgc28gdGhlICcgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtNC13NScsXG4gICAgICAgIGtpbmQ6ICd3b3JkeScsXG4gICAgICAgIHRleHQ6ICdmaW5hbCBvdXRjb21lJyxcbiAgICAgICAgcmVwbGFjZW1lbnQ6ICdvdXRjb21lJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdSZWR1bmRhbmN5JyxcbiAgICAgICAgbm90ZTogJ0FuIG91dGNvbWUgaXMgYWxyZWFkeSBmaW5hbCBcdTIwMTQgdHJpbSB0byBcIm91dGNvbWVcIi4nLFxuICAgICAgfSxcbiAgICAgIHsgaWQ6ICdtNC1wOCcsIGtpbmQ6ICdwbGFpbicsIHRleHQ6ICcgaXMgYSAnIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTQtZTMnLFxuICAgICAgICBraW5kOiAnZXNzZW50aWFsJyxcbiAgICAgICAgdGV4dDogJ2hhcmQgc2VhbCcsXG4gICAgICAgIG5vdGU6ICdcImhhcmQgc2VhbFwiIGNvbmZpcm1zIGZ1bGwgcHJlc3N1cml6ZWQgbG9jayBcdTIwMTQgY2Fubm90IGN1dC4nLFxuICAgICAgfSxcbiAgICAgIHsgaWQ6ICdtNC1wOScsIGtpbmQ6ICdwbGFpbicsIHRleHQ6ICcuJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xpZmUtc3VwcG9ydCcsXG4gICAgY29kZTogJ1RYLTA1JyxcbiAgICB0aXRsZTogJ0xpZmUgU3VwcG9ydCBDaGVjaycsXG4gICAgcHJpb3JpdHk6ICdDUklUSUNBTCcsXG4gICAgY2hhbm5lbDogJ0VOVi1DVEwgMDYuOCBHSHonLFxuICAgIGJyaWVmaW5nOiAnU2xhc2ggdmVyYm9zZSBjbHV0dGVyIGZyb20gdGhlIGNhYmluIGF0bW9zcGhlcmUgZGlhZ25vc3RpYy4nLFxuICAgIHNlZ21lbnRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTUtdzEnLFxuICAgICAgICBraW5kOiAnd29yZHknLFxuICAgICAgICB0ZXh0OiAnSW4gc3BpdGUgb2YgdGhlIGZhY3QgdGhhdCcsXG4gICAgICAgIHJlcGxhY2VtZW50OiAnQWx0aG91Z2gnLFxuICAgICAgICBjYXRlZ29yeTogJ1dvcmR5IENsYXVzZScsXG4gICAgICAgIG5vdGU6ICdSZXBsYWNlIFwiSW4gc3BpdGUgb2YgdGhlIGZhY3QgdGhhdFwiIHdpdGggXCJBbHRob3VnaFwiLicsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ201LXAxJywga2luZDogJ3BsYWluJywgdGV4dDogJyAnIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTUtdzInLFxuICAgICAgICBraW5kOiAnd29yZHknLFxuICAgICAgICB0ZXh0OiAnYSBsYXJnZSBudW1iZXIgb2YnLFxuICAgICAgICByZXBsYWNlbWVudDogJ21hbnknLFxuICAgICAgICBjYXRlZ29yeTogJ1dvcmR5IFF1YW50aWZpZXInLFxuICAgICAgICBub3RlOiAnUmVwbGFjZSBcImEgbGFyZ2UgbnVtYmVyIG9mXCIgd2l0aCBcIm1hbnlcIi4nLFxuICAgICAgfSxcbiAgICAgIHsgaWQ6ICdtNS1wMicsIGtpbmQ6ICdwbGFpbicsIHRleHQ6ICcgc2Vuc29ycyBwaW5nZWQgJyB9LFxuICAgICAge1xuICAgICAgICBpZDogJ201LWUxJyxcbiAgICAgICAga2luZDogJ2Vzc2VudGlhbCcsXG4gICAgICAgIHRleHQ6ICdDYWJpbiBDJyxcbiAgICAgICAgbm90ZTogJ1wiQ2FiaW4gQ1wiIGlkZW50aWZpZXMgdGhlIGFmZmVjdGVkIGNyZXcgY29tcGFydG1lbnQgXHUyMDE0IGNhbm5vdCBjdXQuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTUtcDMnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnLCB0aGUgJyB9LFxuICAgICAge1xuICAgICAgICBpZDogJ201LWUyJyxcbiAgICAgICAga2luZDogJ2Vzc2VudGlhbCcsXG4gICAgICAgIHRleHQ6ICdPMiBzY3J1YmJlcicsXG4gICAgICAgIG5vdGU6ICdcIk8yIHNjcnViYmVyXCIgbmFtZXMgdGhlIGxpZmUtc3VwcG9ydCBoYXJkd2FyZSBcdTIwMTQgY2Fubm90IGN1dC4nLFxuICAgICAgfSxcbiAgICAgIHsgaWQ6ICdtNS1wNCcsIGtpbmQ6ICdwbGFpbicsIHRleHQ6ICcga2VlcHMgJyB9LFxuICAgICAge1xuICAgICAgICBpZDogJ201LWUzJyxcbiAgICAgICAga2luZDogJ2Vzc2VudGlhbCcsXG4gICAgICAgIHRleHQ6ICcyMS4wJSBveHlnZW4nLFxuICAgICAgICBub3RlOiAnXCIyMS4wJSBveHlnZW5cIiBpcyB0aGUgZXhhY3QgYnJlYXRoYWJsZSByYXRpbyBcdTIwMTQgY2Fubm90IGN1dC4nLFxuICAgICAgfSxcbiAgICAgIHsgaWQ6ICdtNS1wNScsIGtpbmQ6ICdwbGFpbicsIHRleHQ6ICcgJyB9LFxuICAgICAge1xuICAgICAgICBpZDogJ201LXczJyxcbiAgICAgICAga2luZDogJ3dvcmR5JyxcbiAgICAgICAgdGV4dDogJ2F0IGFsbCB0aW1lcycsXG4gICAgICAgIHJlcGxhY2VtZW50OiAnYWx3YXlzJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdXb3JkeSBQaHJhc2UnLFxuICAgICAgICBub3RlOiAnUmVwbGFjZSBcImF0IGFsbCB0aW1lc1wiIHdpdGggXCJhbHdheXNcIi4nLFxuICAgICAgfSxcbiAgICAgIHsgaWQ6ICdtNS1wNicsIGtpbmQ6ICdwbGFpbicsIHRleHQ6ICcuIExvZyB0aGUgJyB9LFxuICAgICAge1xuICAgICAgICBpZDogJ201LXc0JyxcbiAgICAgICAga2luZDogJ3dvcmR5JyxcbiAgICAgICAgdGV4dDogJ3RydWUgZmFjdHMnLFxuICAgICAgICByZXBsYWNlbWVudDogJ2ZhY3RzJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdSZWR1bmRhbmN5JyxcbiAgICAgICAgbm90ZTogJ0ZhY3RzIGFyZSB0cnVlIGJ5IGRlZmluaXRpb24gXHUyMDE0IHRyaW0gdG8gXCJmYWN0c1wiLicsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ201LXA3Jywga2luZDogJ3BsYWluJywgdGV4dDogJyBiZWZvcmUgd2UgJyB9LFxuICAgICAge1xuICAgICAgICBpZDogJ201LXc1JyxcbiAgICAgICAga2luZDogJ3dvcmR5JyxcbiAgICAgICAgdGV4dDogJ3JldmVydCBiYWNrJyxcbiAgICAgICAgcmVwbGFjZW1lbnQ6ICdyZXZlcnQnLFxuICAgICAgICBjYXRlZ29yeTogJ1JlZHVuZGFuY3knLFxuICAgICAgICBub3RlOiAnXCJSZXZlcnRcIiBhbHJlYWR5IG1lYW5zIHJldHVybiBiYWNrIFx1MjAxNCB0cmltIHRvIFwicmV2ZXJ0XCIuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTUtcDgnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnIHRvIHJlc2VydmUuJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3RoZXJtYWwtZmx1c2gnLFxuICAgIGNvZGU6ICdUWC0wNicsXG4gICAgdGl0bGU6ICdUaGVybWFsIFJhZGlhdG9yIEZsdXNoJyxcbiAgICBwcmlvcml0eTogJ1VSR0VOVCcsXG4gICAgY2hhbm5lbDogJ1RITS1PUFMgMTcuNSBHSHonLFxuICAgIGJyaWVmaW5nOiAnQ3V0IHJlZHVuZGFudCB2ZXJicyBhbmQgZmlsbGVyIHdvcmRzIHRvIHRyYW5zbWl0IHRoZSBjb29saW5nIHNlcXVlbmNlLicsXG4gICAgc2VnbWVudHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtNi13MScsXG4gICAgICAgIGtpbmQ6ICd3b3JkeScsXG4gICAgICAgIHRleHQ6ICdGaXJzdCBhbmQgZm9yZW1vc3QnLFxuICAgICAgICByZXBsYWNlbWVudDogJ0ZpcnN0JyxcbiAgICAgICAgY2F0ZWdvcnk6ICdSZWR1bmRhbnQgUGFpcicsXG4gICAgICAgIG5vdGU6ICdSZXBsYWNlIFwiRmlyc3QgYW5kIGZvcmVtb3N0XCIgd2l0aCBcIkZpcnN0XCIuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTYtcDEnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnLCBvcGVuIHRoZSAnIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTYtZTEnLFxuICAgICAgICBraW5kOiAnZXNzZW50aWFsJyxcbiAgICAgICAgdGV4dDogJ2Nvb2xhbnQgdmFsdmUnLFxuICAgICAgICBub3RlOiAnXCJjb29sYW50IHZhbHZlXCIgaXMgdGhlIHJlcXVpcmVkIG1lY2hhbmljYWwgY29udHJvbCBcdTIwMTQgY2Fubm90IGN1dC4nLFxuICAgICAgfSxcbiAgICAgIHsgaWQ6ICdtNi1wMicsIGtpbmQ6ICdwbGFpbicsIHRleHQ6ICcgb24gJyB9LFxuICAgICAge1xuICAgICAgICBpZDogJ202LWUyJyxcbiAgICAgICAga2luZDogJ2Vzc2VudGlhbCcsXG4gICAgICAgIHRleHQ6ICdMb29wIEFscGhhJyxcbiAgICAgICAgbm90ZTogJ1wiTG9vcCBBbHBoYVwiIHNwZWNpZmllcyB0aGUgb3ZlcmhlYXRlZCB0aGVybWFsIGNpcmN1aXQgXHUyMDE0IGNhbm5vdCBjdXQuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTYtcDMnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnLiBGbHVzaGluZyAnIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTYtdzInLFxuICAgICAgICBraW5kOiAnd29yZHknLFxuICAgICAgICB0ZXh0OiAnaGFzIHRoZSBhYmlsaXR5IHRvJyxcbiAgICAgICAgcmVwbGFjZW1lbnQ6ICdjYW4nLFxuICAgICAgICBjYXRlZ29yeTogJ1dvcmR5IFZlcmIgUGhyYXNlJyxcbiAgICAgICAgbm90ZTogJ1JlcGxhY2UgXCJoYXMgdGhlIGFiaWxpdHkgdG9cIiB3aXRoIFwiY2FuXCIuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTYtcDQnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnICcgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtNi13MycsXG4gICAgICAgIGtpbmQ6ICd3b3JkeScsXG4gICAgICAgIHRleHQ6ICdjb21wbGV0ZWx5IGVsaW1pbmF0ZScsXG4gICAgICAgIHJlcGxhY2VtZW50OiAnZWxpbWluYXRlJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdSZWR1bmRhbmN5JyxcbiAgICAgICAgbm90ZTogJ1wiRWxpbWluYXRlXCIgYWxyZWFkeSBtZWFucyByZW1vdmUgY29tcGxldGVseSBcdTIwMTQgdHJpbSB0byBcImVsaW1pbmF0ZVwiLicsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ202LXA1Jywga2luZDogJ3BsYWluJywgdGV4dDogJyBzcGlrZXMgYWJvdmUgJyB9LFxuICAgICAge1xuICAgICAgICBpZDogJ202LWUzJyxcbiAgICAgICAga2luZDogJ2Vzc2VudGlhbCcsXG4gICAgICAgIHRleHQ6ICcxMTVcdTAwQjBDJyxcbiAgICAgICAgbm90ZTogJ1wiMTE1XHUwMEIwQ1wiIGlzIHRoZSBjcml0aWNhbCB0aGVybWFsIGNlaWxpbmcgXHUyMDE0IGNhbm5vdCBjdXQuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTYtcDYnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnLiBEbyBub3QgJyB9LFxuICAgICAge1xuICAgICAgICBpZDogJ202LXc0JyxcbiAgICAgICAga2luZDogJ3dvcmR5JyxcbiAgICAgICAgdGV4dDogJ3JlcGVhdCBhZ2FpbicsXG4gICAgICAgIHJlcGxhY2VtZW50OiAncmVwZWF0JyxcbiAgICAgICAgY2F0ZWdvcnk6ICdSZWR1bmRhbmN5JyxcbiAgICAgICAgbm90ZTogJ1wiUmVwZWF0XCIgYWxyZWFkeSBtZWFucyBkbyBhZ2FpbiBcdTIwMTQgdHJpbSB0byBcInJlcGVhdFwiLicsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ202LXA3Jywga2luZDogJ3BsYWluJywgdGV4dDogJzsgc2VuZCBhICcgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtNi13NScsXG4gICAgICAgIGtpbmQ6ICd3b3JkeScsXG4gICAgICAgIHRleHQ6ICdicmllZiBzdW1tYXJ5JyxcbiAgICAgICAgcmVwbGFjZW1lbnQ6ICdzdW1tYXJ5JyxcbiAgICAgICAgY2F0ZWdvcnk6ICdSZWR1bmRhbmN5JyxcbiAgICAgICAgbm90ZTogJ0Egc3VtbWFyeSBpcyBhbHJlYWR5IGJyaWVmIFx1MjAxNCB0cmltIHRvIFwic3VtbWFyeVwiLicsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ202LXA4Jywga2luZDogJ3BsYWluJywgdGV4dDogJy4nIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZGVlcC1zcGFjZS1yZWxheScsXG4gICAgY29kZTogJ1RYLTA3JyxcbiAgICB0aXRsZTogJ0RlZXAtU3BhY2UgUmVsYXknLFxuICAgIHByaW9yaXR5OiAnQ1JJVElDQUwnLFxuICAgIGNoYW5uZWw6ICdEU04tWCAzMi4wIEdIeicsXG4gICAgYnJpZWZpbmc6ICdGaW5hbCBsb25nLXJhbmdlIHBhY2tldCEgTWF4aW1pemUgY2xhcml0eSBhY3Jvc3MgMS40IEFVIG9mIGRlZXAgc3BhY2UuJyxcbiAgICBzZWdtZW50czogW1xuICAgICAge1xuICAgICAgICBpZDogJ203LXcxJyxcbiAgICAgICAga2luZDogJ3dvcmR5JyxcbiAgICAgICAgdGV4dDogJ1ByaW9yIHRvJyxcbiAgICAgICAgcmVwbGFjZW1lbnQ6ICdCZWZvcmUnLFxuICAgICAgICBjYXRlZ29yeTogJ1dvcmR5IFByZXBvc2l0aW9uJyxcbiAgICAgICAgbm90ZTogJ1JlcGxhY2UgXCJQcmlvciB0b1wiIHdpdGggXCJCZWZvcmVcIi4nLFxuICAgICAgfSxcbiAgICAgIHsgaWQ6ICdtNy1wMScsIGtpbmQ6ICdwbGFpbicsIHRleHQ6ICcgYWltaW5nICcgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtNy1lMScsXG4gICAgICAgIGtpbmQ6ICdlc3NlbnRpYWwnLFxuICAgICAgICB0ZXh0OiAnRGlzaCA5JyxcbiAgICAgICAgbm90ZTogJ1wiRGlzaCA5XCIgaXMgdGhlIGhpZ2gtZ2FpbiBhbnRlbm5hIElEIFx1MjAxNCBjYW5ub3QgY3V0LicsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ203LXAyJywga2luZDogJ3BsYWluJywgdGV4dDogJyB0b3dhcmQgJyB9LFxuICAgICAge1xuICAgICAgICBpZDogJ203LWUyJyxcbiAgICAgICAga2luZDogJ2Vzc2VudGlhbCcsXG4gICAgICAgIHRleHQ6ICdNYXJzIFJlbGF5JyxcbiAgICAgICAgbm90ZTogJ1wiTWFycyBSZWxheVwiIGlzIHRoZSB0YXJnZXQgcmVjZWl2ZXIgXHUyMDE0IGNhbm5vdCBjdXQuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTctcDMnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnIGF0ICcgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtNy1lMycsXG4gICAgICAgIGtpbmQ6ICdlc3NlbnRpYWwnLFxuICAgICAgICB0ZXh0OiAnMS40IEFVJyxcbiAgICAgICAgbm90ZTogJ1wiMS40IEFVXCIgaXMgdGhlIHRyYW5zbWlzc2lvbiBkaXN0YW5jZSBcdTIwMTQgY2Fubm90IGN1dC4nLFxuICAgICAgfSxcbiAgICAgIHsgaWQ6ICdtNy1wNCcsIGtpbmQ6ICdwbGFpbicsIHRleHQ6ICcsIGZsaWdodCBkaXJlY3RvcnMgbXVzdCAnIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTctdzInLFxuICAgICAgICBraW5kOiAnd29yZHknLFxuICAgICAgICB0ZXh0OiAnbWFrZSBhIGRlY2lzaW9uJyxcbiAgICAgICAgcmVwbGFjZW1lbnQ6ICdkZWNpZGUnLFxuICAgICAgICBjYXRlZ29yeTogJ1dvcmR5IFZlcmIgUGhyYXNlJyxcbiAgICAgICAgbm90ZTogJ1JlcGxhY2UgXCJtYWtlIGEgZGVjaXNpb25cIiB3aXRoIFwiZGVjaWRlXCIuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTctcDUnLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnIHdpdGggYSAnIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTctdzMnLFxuICAgICAgICBraW5kOiAnd29yZHknLFxuICAgICAgICB0ZXh0OiAnY29uc2Vuc3VzIG9mIG9waW5pb24nLFxuICAgICAgICByZXBsYWNlbWVudDogJ2NvbnNlbnN1cycsXG4gICAgICAgIGNhdGVnb3J5OiAnUmVkdW5kYW5jeScsXG4gICAgICAgIG5vdGU6ICdDb25zZW5zdXMgYWxyZWFkeSBtZWFucyBzaGFyZWQgb3BpbmlvbiBcdTIwMTQgdHJpbSB0byBcImNvbnNlbnN1c1wiLicsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ203LXA2Jywga2luZDogJ3BsYWluJywgdGV4dDogJy4gSG9sZCAnIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTctZTQnLFxuICAgICAgICBraW5kOiAnZXNzZW50aWFsJyxcbiAgICAgICAgdGV4dDogJzEyOCBrYnBzJyxcbiAgICAgICAgbm90ZTogJ1wiMTI4IGticHNcIiBpcyB0aGUgbG9ja2VkIGNhcnJpZXIgYml0cmF0ZSBcdTIwMTQgY2Fubm90IGN1dC4nLFxuICAgICAgfSxcbiAgICAgIHsgaWQ6ICdtNy1wNycsIGtpbmQ6ICdwbGFpbicsIHRleHQ6ICcgb24gdGhlICcgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtNy13NCcsXG4gICAgICAgIGtpbmQ6ICd3b3JkeScsXG4gICAgICAgIHRleHQ6ICdleGFjdCBzYW1lJyxcbiAgICAgICAgcmVwbGFjZW1lbnQ6ICdzYW1lJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdSZWR1bmRhbmN5JyxcbiAgICAgICAgbm90ZTogJ1wiU2FtZVwiIGFscmVhZHkgbWVhbnMgaWRlbnRpY2FsIFx1MjAxNCB0cmltIHRvIFwic2FtZVwiLicsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ203LXA4Jywga2luZDogJ3BsYWluJywgdGV4dDogJyBmcmVxdWVuY3kgJyB9LFxuICAgICAge1xuICAgICAgICBpZDogJ203LXc1JyxcbiAgICAgICAga2luZDogJ3dvcmR5JyxcbiAgICAgICAgdGV4dDogJ3VudGlsIHN1Y2ggdGltZSBhcycsXG4gICAgICAgIHJlcGxhY2VtZW50OiAndW50aWwnLFxuICAgICAgICBjYXRlZ29yeTogJ1dvcmR5IENsYXVzZScsXG4gICAgICAgIG5vdGU6ICdSZXBsYWNlIFwidW50aWwgc3VjaCB0aW1lIGFzXCIgd2l0aCBcInVudGlsXCIuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTctcDknLCBraW5kOiAncGxhaW4nLCB0ZXh0OiAnIHRoZSAnIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTctdzYnLFxuICAgICAgICBraW5kOiAnd29yZHknLFxuICAgICAgICB0ZXh0OiAncGVyaW9kIG9mIHRpbWUnLFxuICAgICAgICByZXBsYWNlbWVudDogJ3BlcmlvZCcsXG4gICAgICAgIGNhdGVnb3J5OiAnUmVkdW5kYW5jeScsXG4gICAgICAgIG5vdGU6ICdBIHBlcmlvZCBhbHJlYWR5IHJlZmVycyB0byB0aW1lIFx1MjAxNCB0cmltIHRvIFwicGVyaW9kXCIuJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbTctcDEwJywga2luZDogJ3BsYWluJywgdGV4dDogJyBlbmRzLicgfSxcbiAgICBdLFxuICB9LFxuXTtcblxuLyoqXG4gKiBEZXJpdmUgZXhhY3QgdGFyZ2V0Qnl0ZXMgYW5kIHRhcmdldFdvcmRzIGZyb20gdGhlIGZ1bGx5IHRyaW1tZWQgdmVyc2lvbiBvZiBlYWNoIGRpc3BhdGNoXG4gKiBzbyBldmVyeSBtaXNzaW9uIHJlcXVpcmVzIHRyaW1taW5nIGFsbCBibG9hdGVkIHBocmFzZXMgdG8gZml0IHVuZGVyIHRoZSBzdHJpY3QgYnl0ZSBsaW1pdC5cbiAqL1xuZXhwb3J0IGNvbnN0IE1JU1NJT05TOiBEaXNwYXRjaE1pc3Npb25bXSA9IFJBV19NSVNTSU9OUy5tYXAoKHNwZWMpID0+IHtcbiAgY29uc3QgYWxsV29yZHlJZHMgPSBuZXcgU2V0KFxuICAgIHNwZWMuc2VnbWVudHMuZmlsdGVyKChzKSA9PiBzLmtpbmQgPT09ICd3b3JkeScpLm1hcCgocykgPT4gcy5pZClcbiAgKTtcbiAgY29uc3QgZnVsbHlUcmltbWVkVGV4dCA9IGJ1aWxkRGlzcGF0Y2hUZXh0KHNwZWMuc2VnbWVudHMsIGFsbFdvcmR5SWRzKTtcbiAgcmV0dXJuIHtcbiAgICAuLi5zcGVjLFxuICAgIHRhcmdldEJ5dGVzOiBjb3VudEJ5dGVzKGZ1bGx5VHJpbW1lZFRleHQpLFxuICAgIHRhcmdldFdvcmRzOiBjb3VudFdvcmRzKGZ1bGx5VHJpbW1lZFRleHQpLFxuICB9O1xufSk7XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFRlbGVtZXRyeUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBUZWxlbWV0cnlCYWNrZHJvcCB9IGZyb20gJy4vYmFja2Ryb3AnO1xuaW1wb3J0IHsgTUlTU0lPTlMsIGJ1aWxkRGlzcGF0Y2hUZXh0LCBjb3VudEJ5dGVzLCBjb3VudFdvcmRzIH0gZnJvbSAnLi9kaXNwYXRjaGVzJztcbmltcG9ydCB0eXBlIHtcbiAgRGlzcGF0Y2hNaXNzaW9uLFxuICBEaXNwYXRjaFJlY29yZCxcbiAgR2FtZUhhbmRsZSxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFBocmFzZVNlZ21lbnQsXG4gIFNhdmVkU3RhdHMsXG4gIFNjcmVlbk1vZGUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkVEX1NUQVRTOiBTYXZlZFN0YXRzID0ge1xuICBiZXN0U2NvcmU6IDAsXG4gIG1pc3Npb25zQ29tcGxldGVkOiAwLFxuICB0b3RhbEJ5dGVzU2F2ZWQ6IDAsXG59O1xuXG5jbGFzcyBUZWxlbWV0cnlUcmltQXBwIHtcbiAgcHJpdmF0ZSByZWFkb25seSBhdWRpbyA9IG5ldyBUZWxlbWV0cnlBdWRpbygpO1xuICBwcml2YXRlIHJlYWRvbmx5IGJhY2tkcm9wOiBUZWxlbWV0cnlCYWNrZHJvcDtcblxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIGxhc3RUaW1lc3RhbXAgPSAwO1xuXG4gIHByaXZhdGUgZGlzcGF0Y2hJbmRleCA9IDA7XG4gIHByaXZhdGUgdHJpbW1lZElkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSB0b3RhbEJ5dGVzU2F2ZWRUaGlzUnVuID0gMDtcbiAgcHJpdmF0ZSB0b3RhbEVycm9yc1RoaXNSdW4gPSAwO1xuICBwcml2YXRlIGRpc3BhdGNoRXJyb3JzID0gMDtcbiAgcHJpdmF0ZSBkaXNwYXRjaEhpbnRzID0gMDtcbiAgcHJpdmF0ZSB0cmltQ29tYm8gPSAwO1xuICBwcml2YXRlIG1lYW5pbmdQY3QgPSAxMDA7XG4gIHByaXZhdGUgbWVhbmluZ1Jlc3RvcmVUaW1lciA9IDA7XG4gIHByaXZhdGUgc3RhbXBlZCA9IGZhbHNlO1xuICBwcml2YXRlIGF1dG9BZHZhbmNlVGltZXIgPSAwO1xuICBwcml2YXRlIHJlY29yZHM6IERpc3BhdGNoUmVjb3JkW10gPSBbXTtcbiAgcHJpdmF0ZSBzYXZlZFN0YXRzOiBTYXZlZFN0YXRzID0geyAuLi5ERUZBVUxUX1NBVkVEX1NUQVRTIH07XG5cbiAgLy8gRE9NIEVsZW1lbnRzXG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVTY3JlZW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtc2NyZWVuJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgcGxheVNjcmVlbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwbGF5LXNjcmVlbicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHN1bW1hcnlTY3JlZW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1zY3JlZW4nKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHJlYWRvbmx5IGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blJlcGxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVwbGF5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuTmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0bkhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhpbnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSB0aXRsZVN0YXRzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtc3RhdHMnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRDb2RlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNvZGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRUaXRsZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZFByaW9yaXR5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXByaW9yaXR5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkU2NvcmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHJlYWRvbmx5IGJ5dGVSZWFkb3V0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnl0ZS1yZWFkb3V0JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgd29yZFJlYWRvdXRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3b3JkLXJlYWRvdXQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBvdmVyUmVhZG91dEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXItcmVhZG91dCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IG5sU2FmZVpvbmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdubC1zYWZlLXpvbmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBubEZpbGxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdubC1maWxsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgbmxMaW1pdE1hcmtlckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ25sLWxpbWl0LW1hcmtlcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IG5sTmVlZGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbmwtbmVlZGxlJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBtZWFuaW5nUmVhZG91dEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lYW5pbmctcmVhZG91dCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IG1lYW5pbmdGaWxsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWVhbmluZy1maWxsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWVhbmluZ1N0YXR1c0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lYW5pbmctc3RhdHVzJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZXJyb3JSZWFkb3V0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXJyb3ItcmVhZG91dCcpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgY2hhbm5lbFJlYWRvdXRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGFubmVsLXJlYWRvdXQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBicmllZmluZ1JlYWRvdXRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdicmllZmluZy1yZWFkb3V0JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgcGFyYWdyYXBoRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlzcGF0Y2gtcGFyYWdyYXBoJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgc3RhbXBPdmVybGF5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhbXAtb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHN0YW1wU3ViRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhbXAtc3ViJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBzdGF0dXNMb2dFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0dXMtbG9nJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgdHJpbUNvdW50ZXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0cmltLWNvdW50ZXInKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHJlYWRvbmx5IHN1bW1hcnlSYW5rRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1yYW5rJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgc3VtU2NvcmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tc2NvcmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBzdW1CeXRlc0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1ieXRlcycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHN1bUFjY3VyYWN5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLWFjY3VyYWN5JykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBpc1RvdWNoRGV2aWNlID1cbiAgICB0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJiB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RlbGVtZXRyeS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLmJhY2tkcm9wID0gbmV3IFRlbGVtZXRyeUJhY2tkcm9wKGNhbnZhcyk7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICB0aGlzLmh5ZHJhdGVTYXZlZFN0YXRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMuc3RhcnRMb29wKCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlZFN0YXRzKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBsb2FkZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZWRTdGF0cz4oJ3RlbGVtZXRyeV90cmltX3N0YXRzJywgREVGQVVMVF9TQVZFRF9TVEFUUyk7XG4gICAgICBpZiAobG9hZGVkICYmIHR5cGVvZiBsb2FkZWQgPT09ICdvYmplY3QnKSB7XG4gICAgICAgIHRoaXMuc2F2ZWRTdGF0cyA9IHtcbiAgICAgICAgICBiZXN0U2NvcmU6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQuYmVzdFNjb3JlKSA/IGxvYWRlZC5iZXN0U2NvcmUgOiAwLFxuICAgICAgICAgIG1pc3Npb25zQ29tcGxldGVkOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkLm1pc3Npb25zQ29tcGxldGVkKSA/IGxvYWRlZC5taXNzaW9uc0NvbXBsZXRlZCA6IDAsXG4gICAgICAgICAgdG90YWxCeXRlc1NhdmVkOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkLnRvdGFsQnl0ZXNTYXZlZCkgPyBsb2FkZWQudG90YWxCeXRlc1NhdmVkIDogMCxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNhdmVkU3RhdHMuYmVzdFNjb3JlID4gMCkge1xuICAgICAgICB0aGlzLnRpdGxlU3RhdHNFbC50ZXh0Q29udGVudCA9IGBCRVNUIFNDT1JFOiAke3RoaXMuc2F2ZWRTdGF0cy5iZXN0U2NvcmV9ICBcdTIwMjIgIExJRkVUSU1FIFRSSU1NRUQ6ICR7dGhpcy5zYXZlZFN0YXRzLnRvdGFsQnl0ZXNTYXZlZH0gQmA7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTYWZlIGZhbGxiYWNrIG9uIHN0b3JhZ2UgZXJyb3JcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMuYmFja2Ryb3AucmVzaXplKCkpO1xuXG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrU2Z4KCk7XG4gICAgICB0aGlzLmF1ZGlvLnN0YXJ0QW1iaWVudEJnbSgpO1xuICAgICAgdGhpcy5zdGFydE1pc3Npb24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVwbGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMuc3RhcnRNaXNzaW9uKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrU2Z4KCk7XG4gICAgICB0aGlzLm5leHREaXNwYXRjaCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5IaW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICAgIHRoaXMudHJpZ2dlckhpbnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYnRuU3RhcnQuY2xpY2soKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgaWYgKChlLmtleSA9PT0gJ2gnIHx8IGUua2V5ID09PSAnSCcpICYmICF0aGlzLnN0YW1wZWQpIHtcbiAgICAgICAgICB0aGlzLnRyaWdnZXJIaW50KCk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5zdGFtcGVkICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLm5leHREaXNwYXRjaCgpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYnRuUmVwbGF5LmNsaWNrKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVCdXR0b24oKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdBVURJTyBPRkYnIDogJ0FVRElPIE9OJztcbiAgICB0aGlzLmJ0bk11dGUuc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcobXV0ZWQpKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3VycmVudE1pc3Npb24oKTogRGlzcGF0Y2hNaXNzaW9uIHtcbiAgICByZXR1cm4gTUlTU0lPTlNbTWF0aC5taW4odGhpcy5kaXNwYXRjaEluZGV4LCBNSVNTSU9OUy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBwdWJsaWMgc3RhcnRNaXNzaW9uKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuZGlzcGF0Y2hJbmRleCA9IDA7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy50b3RhbEJ5dGVzU2F2ZWRUaGlzUnVuID0gMDtcbiAgICB0aGlzLnRvdGFsRXJyb3JzVGhpc1J1biA9IDA7XG4gICAgdGhpcy5yZWNvcmRzID0gW107XG5cbiAgICB0aGlzLnRpdGxlU2NyZWVuLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3VtbWFyeVNjcmVlbi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnBsYXlTY3JlZW4uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICB0aGlzLmxvYWREaXNwYXRjaCgwKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZERpc3BhdGNoKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmRpc3BhdGNoSW5kZXggPSBpbmRleDtcbiAgICB0aGlzLnRyaW1tZWRJZHMuY2xlYXIoKTtcbiAgICB0aGlzLmRpc3BhdGNoRXJyb3JzID0gMDtcbiAgICB0aGlzLmRpc3BhdGNoSGludHMgPSAwO1xuICAgIHRoaXMudHJpbUNvbWJvID0gMDtcbiAgICB0aGlzLm1lYW5pbmdQY3QgPSAxMDA7XG4gICAgdGhpcy5tZWFuaW5nUmVzdG9yZVRpbWVyID0gMDtcbiAgICB0aGlzLnN0YW1wZWQgPSBmYWxzZTtcbiAgICB0aGlzLmF1dG9BZHZhbmNlVGltZXIgPSAwO1xuXG4gICAgY29uc3QgbWlzc2lvbiA9IHRoaXMuZ2V0Q3VycmVudE1pc3Npb24oKTtcbiAgICB0aGlzLmh1ZENvZGVFbC50ZXh0Q29udGVudCA9IGBESVNQQVRDSCAke2luZGV4ICsgMX0vJHtNSVNTSU9OUy5sZW5ndGh9IC8vICR7bWlzc2lvbi5jb2RlfWA7XG4gICAgdGhpcy5odWRUaXRsZUVsLnRleHRDb250ZW50ID0gbWlzc2lvbi50aXRsZTtcbiAgICB0aGlzLmh1ZFByaW9yaXR5RWwudGV4dENvbnRlbnQgPSBtaXNzaW9uLnByaW9yaXR5O1xuICAgIHRoaXMuaHVkUHJpb3JpdHlFbC5jbGFzc05hbWUgPSBgcHJpb3JpdHktcGlsbCBwcmlvcml0eS0ke21pc3Npb24ucHJpb3JpdHl9YDtcbiAgICB0aGlzLmNoYW5uZWxSZWFkb3V0RWwudGV4dENvbnRlbnQgPSBtaXNzaW9uLmNoYW5uZWw7XG4gICAgdGhpcy5icmllZmluZ1JlYWRvdXRFbC50ZXh0Q29udGVudCA9IG1pc3Npb24uYnJpZWZpbmc7XG5cbiAgICB0aGlzLnN0YW1wT3ZlcmxheUVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuYnRuSGludC5kaXNhYmxlZCA9IGZhbHNlO1xuXG4gICAgY29uc3QgdmVyYiA9IHRoaXMuaXNUb3VjaERldmljZSA/ICdUYXAnIDogJ0NsaWNrJztcbiAgICB0aGlzLnNldFN0YXR1c0xvZyhcbiAgICAgIGAke3ZlcmJ9IHdvcmR5IG9yIHJlZHVuZGFudCBwaHJhc2VzIHRvIGNvbXByZXNzIHRoZW0uIEtlZXAgZXNzZW50aWFsIG1pc3Npb24gZmFjdHMgaW50YWN0LmAsXG4gICAgICAnaW5mbydcbiAgICApO1xuXG4gICAgdGhpcy5yZW5kZXJQYXJhZ3JhcGgoKTtcbiAgICB0aGlzLnVwZGF0ZUdhdWdlcygpO1xuICAgIHRoaXMuc3luY1dpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJQYXJhZ3JhcGgoKTogdm9pZCB7XG4gICAgY29uc3QgbWlzc2lvbiA9IHRoaXMuZ2V0Q3VycmVudE1pc3Npb24oKTtcbiAgICB0aGlzLnBhcmFncmFwaEVsLmlubmVySFRNTCA9ICcnO1xuXG4gICAgZm9yIChjb25zdCBzZWcgb2YgbWlzc2lvbi5zZWdtZW50cykge1xuICAgICAgaWYgKHNlZy5raW5kID09PSAncGxhaW4nKSB7XG4gICAgICAgIHRoaXMucGFyYWdyYXBoRWwuYXBwZW5kQ2hpbGQoZG9jdW1lbnQuY3JlYXRlVGV4dE5vZGUoc2VnLnRleHQpKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGlmIChzZWcua2luZCA9PT0gJ3dvcmR5JyAmJiB0aGlzLnRyaW1tZWRJZHMuaGFzKHNlZy5pZCkpIHtcbiAgICAgICAgY29uc3QgcmVwID0gc2VnLnJlcGxhY2VtZW50ID8/ICcnO1xuICAgICAgICBjb25zdCBzYXZlZCA9IE1hdGgubWF4KDEsIGNvdW50Qnl0ZXMoc2VnLnRleHQpIC0gY291bnRCeXRlcyhyZXApKTtcbiAgICAgICAgaWYgKHJlcC5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgY29uc3Qgc3BhbiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgICAgICBzcGFuLmNsYXNzTmFtZSA9ICdzZWctdHJpbW1lZCc7XG4gICAgICAgICAgc3Bhbi5kYXRhc2V0LnNlZ0lkID0gc2VnLmlkO1xuICAgICAgICAgIHNwYW4uaW5uZXJIVE1MID0gYCR7dGhpcy5lc2NhcGVIdG1sKHJlcCl9PHNwYW4gY2xhc3M9XCJzZWctZGVsdGFcIj4tJHtzYXZlZH1CPC9zcGFuPmA7XG4gICAgICAgICAgdGhpcy5wYXJhZ3JhcGhFbC5hcHBlbmRDaGlsZChzcGFuKTtcbiAgICAgICAgfVxuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdzZWctYnRuJztcbiAgICAgIGJ0bi5kYXRhc2V0LnNlZ0lkID0gc2VnLmlkO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gc2VnLnRleHQ7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZXYpID0+IHtcbiAgICAgICAgY29uc3QgcmVjdCA9IGJ0bi5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgICAgY29uc3QgY3ggPSBldi5jbGllbnRYIHx8IHJlY3QubGVmdCArIHJlY3Qud2lkdGggKiAwLjU7XG4gICAgICAgIGNvbnN0IGN5ID0gZXYuY2xpZW50WSB8fCByZWN0LnRvcCArIHJlY3QuaGVpZ2h0ICogMC41O1xuICAgICAgICB0aGlzLmFjdGl2YXRlU2VnbWVudChzZWcuaWQsIGN4LCBjeSk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMucGFyYWdyYXBoRWwuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgYWN0aXZhdGVTZWdtZW50KHNlZ21lbnRJZDogc3RyaW5nLCBjbGllbnRYPzogbnVtYmVyLCBjbGllbnRZPzogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGFtcGVkKSByZXR1cm4gZmFsc2U7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcblxuICAgIGNvbnN0IG1pc3Npb24gPSB0aGlzLmdldEN1cnJlbnRNaXNzaW9uKCk7XG4gICAgY29uc3Qgc2VnID0gbWlzc2lvbi5zZWdtZW50cy5maW5kKChzKSA9PiBzLmlkID09PSBzZWdtZW50SWQpO1xuICAgIGlmICghc2VnIHx8IHNlZy5raW5kID09PSAncGxhaW4nKSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBjeCA9IGNsaWVudFggPz8gd2luZG93LmlubmVyV2lkdGggKiAwLjU7XG4gICAgY29uc3QgY3kgPSBjbGllbnRZID8/IHdpbmRvdy5pbm5lckhlaWdodCAqIDAuNTtcblxuICAgIGlmIChzZWcua2luZCA9PT0gJ3dvcmR5Jykge1xuICAgICAgaWYgKHRoaXMudHJpbW1lZElkcy5oYXMoc2VnLmlkKSkgcmV0dXJuIGZhbHNlO1xuXG4gICAgICBjb25zdCBiZWZvcmVCeXRlcyA9IGNvdW50Qnl0ZXMoYnVpbGREaXNwYXRjaFRleHQobWlzc2lvbi5zZWdtZW50cywgdGhpcy50cmltbWVkSWRzKSk7XG4gICAgICB0aGlzLnRyaW1tZWRJZHMuYWRkKHNlZy5pZCk7XG4gICAgICBjb25zdCBhZnRlckJ5dGVzID0gY291bnRCeXRlcyhidWlsZERpc3BhdGNoVGV4dChtaXNzaW9uLnNlZ21lbnRzLCB0aGlzLnRyaW1tZWRJZHMpKTtcbiAgICAgIGNvbnN0IGRlbHRhQnl0ZXMgPSBNYXRoLm1heCgxLCBiZWZvcmVCeXRlcyAtIGFmdGVyQnl0ZXMpO1xuXG4gICAgICB0aGlzLnRyaW1Db21ibysrO1xuICAgICAgdGhpcy50b3RhbEJ5dGVzU2F2ZWRUaGlzUnVuICs9IGRlbHRhQnl0ZXM7XG4gICAgICB0aGlzLnNjb3JlICs9IDEwMCArIGRlbHRhQnl0ZXMgKiA1ICsgTWF0aC5taW4odGhpcy50cmltQ29tYm8gLSAxLCA1KSAqIDE1O1xuXG4gICAgICB0aGlzLmF1ZGlvLnBsYXlUcmltU2Z4KHRoaXMudHJpbUNvbWJvKTtcbiAgICAgIHRoaXMuYmFja2Ryb3AuZW1pdFRyaW1CdXJzdChjeCwgY3kpO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxMik7XG5cbiAgICAgIGNvbnN0IHJlcERpc3BsYXkgPSBzZWcucmVwbGFjZW1lbnQgPyBgXCIke3NlZy5yZXBsYWNlbWVudH1cImAgOiAnKHJlbW92ZWQpJztcbiAgICAgIHRoaXMuc2V0U3RhdHVzTG9nKFxuICAgICAgICBgVFJJTU1FRCBbJHtzZWcuY2F0ZWdvcnkgPz8gJ0NsdXR0ZXInfV06IFwiJHtzZWcudGV4dH1cIiBcdTIxOTIgJHtyZXBEaXNwbGF5fSAoLSR7ZGVsdGFCeXRlc30gQilgLFxuICAgICAgICAnb2snXG4gICAgICApO1xuXG4gICAgICB0aGlzLnJlbmRlclBhcmFncmFwaCgpO1xuICAgICAgdGhpcy51cGRhdGVHYXVnZXMoKTtcbiAgICAgIHRoaXMuY2hlY2tEaXNwYXRjaENvbXBsZXRlKCk7XG4gICAgICB0aGlzLnN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIC8vIEVzc2VudGlhbCBmYWN0IGNsaWNrZWQgXHUyMDE0IHdhcm5pbmcgYmVlcCwgYnJpZWYgcmVkIGZsYXNoICYgbWVhbmluZyBkaXAsIGluc3RhbnQgcmVzdG9yZSFcbiAgICB0aGlzLmRpc3BhdGNoRXJyb3JzKys7XG4gICAgdGhpcy50b3RhbEVycm9yc1RoaXNSdW4rKztcbiAgICB0aGlzLnRyaW1Db21ibyA9IDA7XG4gICAgdGhpcy5tZWFuaW5nUGN0ID0gODQ7XG4gICAgdGhpcy5tZWFuaW5nUmVzdG9yZVRpbWVyID0gMC41NTtcblxuICAgIHRoaXMuYXVkaW8ucGxheUVycm9yU2Z4KCk7XG4gICAgdGhpcy5iYWNrZHJvcC5lbWl0RXJyb3JQdWxzZShjeCwgY3kpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oWzI1LCAzMCwgMjVdKTtcblxuICAgIGNvbnN0IGJ0biA9IHRoaXMucGFyYWdyYXBoRWwucXVlcnlTZWxlY3RvcjxIVE1MQnV0dG9uRWxlbWVudD4oYFtkYXRhLXNlZy1pZD1cIiR7c2VnLmlkfVwiXWApO1xuICAgIGlmIChidG4pIHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QucmVtb3ZlKCdlcnJvci1mbGFzaCcpO1xuICAgICAgdm9pZCBidG4ub2Zmc2V0V2lkdGg7XG4gICAgICBidG4uY2xhc3NMaXN0LmFkZCgnZXJyb3ItZmxhc2gnKTtcbiAgICB9XG5cbiAgICB0aGlzLnNldFN0YXR1c0xvZyhcbiAgICAgIGBSRVNUT1JFRDogJHtzZWcubm90ZSA/PyBgXCIke3NlZy50ZXh0fVwiIGlzIGFuIGVzc2VudGlhbCBtaXNzaW9uIGZhY3QgXHUyMDE0IGNhbm5vdCBjdXQuYH1gLFxuICAgICAgJ2VycidcbiAgICApO1xuXG4gICAgdGhpcy51cGRhdGVHYXVnZXMoKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJIaW50KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3RhbXBlZCkgcmV0dXJuO1xuICAgIGNvbnN0IG1pc3Npb24gPSB0aGlzLmdldEN1cnJlbnRNaXNzaW9uKCk7XG4gICAgY29uc3QgbmV4dFdvcmR5ID0gbWlzc2lvbi5zZWdtZW50cy5maW5kKFxuICAgICAgKHMpID0+IHMua2luZCA9PT0gJ3dvcmR5JyAmJiAhdGhpcy50cmltbWVkSWRzLmhhcyhzLmlkKVxuICAgICk7XG4gICAgaWYgKCFuZXh0V29yZHkpIHJldHVybjtcblxuICAgIHRoaXMuZGlzcGF0Y2hIaW50cysrO1xuICAgIHRoaXMuYXVkaW8ucGxheUhpbnRTZngoKTtcblxuICAgIGNvbnN0IGJ0biA9IHRoaXMucGFyYWdyYXBoRWwucXVlcnlTZWxlY3RvcjxIVE1MQnV0dG9uRWxlbWVudD4oXG4gICAgICBgW2RhdGEtc2VnLWlkPVwiJHtuZXh0V29yZHkuaWR9XCJdYFxuICAgICk7XG4gICAgaWYgKGJ0bikge1xuICAgICAgYnRuLmNsYXNzTGlzdC5yZW1vdmUoJ2hpbnQtcHVsc2UnKTtcbiAgICAgIHZvaWQgYnRuLm9mZnNldFdpZHRoO1xuICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ2hpbnQtcHVsc2UnKTtcbiAgICAgIGJ0bi5zY3JvbGxJbnRvVmlldyh7IGJlaGF2aW9yOiAnc21vb3RoJywgYmxvY2s6ICduZWFyZXN0JyB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnNldFN0YXR1c0xvZyhcbiAgICAgIGBTQ0FOTkVSIEhJTlQ6IENoZWNrIHRoZSBoaWdobGlnaHRlZCAke25leHRXb3JkeS5jYXRlZ29yeT8udG9Mb3dlckNhc2UoKSA/PyAnd29yZHkgcGhyYXNlJ30uYCxcbiAgICAgICdpbmZvJ1xuICAgICk7XG4gIH1cblxuICBwcml2YXRlIGNoZWNrRGlzcGF0Y2hDb21wbGV0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBtaXNzaW9uID0gdGhpcy5nZXRDdXJyZW50TWlzc2lvbigpO1xuICAgIGNvbnN0IGN1cnJlbnRUZXh0ID0gYnVpbGREaXNwYXRjaFRleHQobWlzc2lvbi5zZWdtZW50cywgdGhpcy50cmltbWVkSWRzKTtcbiAgICBjb25zdCBjdXJyZW50Qnl0ZXMgPSBjb3VudEJ5dGVzKGN1cnJlbnRUZXh0KTtcbiAgICBjb25zdCB0b3RhbFdvcmR5ID0gbWlzc2lvbi5zZWdtZW50cy5maWx0ZXIoKHMpID0+IHMua2luZCA9PT0gJ3dvcmR5JykubGVuZ3RoO1xuXG4gICAgaWYgKGN1cnJlbnRCeXRlcyA8PSBtaXNzaW9uLnRhcmdldEJ5dGVzICYmIHRoaXMudHJpbW1lZElkcy5zaXplID49IHRvdGFsV29yZHkpIHtcbiAgICAgIHRoaXMuc3RhbXBlZCA9IHRydWU7XG4gICAgICB0aGlzLm1lYW5pbmdQY3QgPSAxMDA7XG4gICAgICB0aGlzLm1lYW5pbmdSZXN0b3JlVGltZXIgPSAwO1xuICAgICAgdGhpcy5hdXRvQWR2YW5jZVRpbWVyID0gMi42O1xuICAgICAgdGhpcy5idG5IaW50LmRpc2FibGVkID0gdHJ1ZTtcblxuICAgICAgY29uc3Qgb3JpZ2luYWxUZXh0ID0gYnVpbGREaXNwYXRjaFRleHQobWlzc2lvbi5zZWdtZW50cywgbmV3IFNldCgpKTtcbiAgICAgIGNvbnN0IG9yaWdCeXRlcyA9IGNvdW50Qnl0ZXMob3JpZ2luYWxUZXh0KTtcbiAgICAgIGNvbnN0IHNhdmVkID0gb3JpZ0J5dGVzIC0gY3VycmVudEJ5dGVzO1xuXG4gICAgICAvLyBQZXJmZWN0IGRpc3BhdGNoIGJvbnVzXG4gICAgICBpZiAodGhpcy5kaXNwYXRjaEVycm9ycyA9PT0gMCkge1xuICAgICAgICB0aGlzLnNjb3JlICs9IDE1MDtcbiAgICAgIH1cblxuICAgICAgdGhpcy5yZWNvcmRzLnB1c2goe1xuICAgICAgICBtaXNzaW9uSWQ6IG1pc3Npb24uaWQsXG4gICAgICAgIG9yaWdpbmFsQnl0ZXM6IG9yaWdCeXRlcyxcbiAgICAgICAgZmluYWxCeXRlczogY3VycmVudEJ5dGVzLFxuICAgICAgICBvcmlnaW5hbFdvcmRzOiBjb3VudFdvcmRzKG9yaWdpbmFsVGV4dCksXG4gICAgICAgIGZpbmFsV29yZHM6IGNvdW50V29yZHMoY3VycmVudFRleHQpLFxuICAgICAgICBlcnJvcnM6IHRoaXMuZGlzcGF0Y2hFcnJvcnMsXG4gICAgICAgIGhpbnRzVXNlZDogdGhpcy5kaXNwYXRjaEhpbnRzLFxuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuYXVkaW8ucGxheVN0YW1wU2Z4KCk7XG4gICAgICB0aGlzLmJhY2tkcm9wLmVtaXRTdGFtcFdhdmUoKTtcblxuICAgICAgdGhpcy5zdGFtcFN1YkVsLnRleHRDb250ZW50ID0gYCR7c2F2ZWR9IGJ5dGVzIHRyaW1tZWQgKCR7b3JpZ0J5dGVzfUIgXHUyMTkyICR7Y3VycmVudEJ5dGVzfUIpIFx1MjAyMiAxMDAlIE1lYW5pbmcgUHJlc2VydmVkYDtcbiAgICAgIHRoaXMuYnRuTmV4dC50ZXh0Q29udGVudCA9XG4gICAgICAgIHRoaXMuZGlzcGF0Y2hJbmRleCArIDEgPCBNSVNTSU9OUy5sZW5ndGggPyAnTmV4dCBEaXNwYXRjaCBcdTIxOTInIDogJ1ZpZXcgTWlzc2lvbiBSZXBvcnQgXHUyMTkyJztcbiAgICAgIHRoaXMuc3RhbXBPdmVybGF5RWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICAgIHRoaXMuc2V0U3RhdHVzTG9nKFxuICAgICAgICBgRElTUEFUQ0ggJHttaXNzaW9uLmNvZGV9IENMRUFSRUQhIFVuZGVyICR7bWlzc2lvbi50YXJnZXRCeXRlc31CIGxpbWl0IHdpdGggMTAwJSBtZWFuaW5nIGludGFjdC5gLFxuICAgICAgICAnb2snXG4gICAgICApO1xuICAgICAgdGhpcy51cGRhdGVHYXVnZXMoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgbmV4dERpc3BhdGNoKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgaWYgKHRoaXMuZGlzcGF0Y2hJbmRleCArIDEgPCBNSVNTSU9OUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMubG9hZERpc3BhdGNoKHRoaXMuZGlzcGF0Y2hJbmRleCArIDEpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmZpbmlzaEFsbE1pc3Npb25zKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hBbGxNaXNzaW9ucygpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5zdGFtcGVkID0gZmFsc2U7XG4gICAgdGhpcy5hdXRvQWR2YW5jZVRpbWVyID0gMDtcblxuICAgIHRoaXMucGxheVNjcmVlbi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN1bW1hcnlTY3JlZW4uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlNaXNzaW9uQ29tcGxldGVTZngoKTtcbiAgICB0aGlzLmJhY2tkcm9wLmVtaXRTdGFtcFdhdmUoKTtcblxuICAgIGNvbnN0IHRvdGFsV29yZHlBY3Jvc3NBbGwgPSBNSVNTSU9OUy5yZWR1Y2UoXG4gICAgICAoYWNjLCBtKSA9PiBhY2MgKyBtLnNlZ21lbnRzLmZpbHRlcigocykgPT4gcy5raW5kID09PSAnd29yZHknKS5sZW5ndGgsXG4gICAgICAwXG4gICAgKTtcbiAgICBjb25zdCB0b3RhbENsaWNrcyA9IHRvdGFsV29yZHlBY3Jvc3NBbGwgKyB0aGlzLnRvdGFsRXJyb3JzVGhpc1J1bjtcbiAgICBjb25zdCBhY2N1cmFjeSA9IHRvdGFsQ2xpY2tzID4gMCA/IE1hdGgucm91bmQoKHRvdGFsV29yZHlBY3Jvc3NBbGwgLyB0b3RhbENsaWNrcykgKiAxMDApIDogMTAwO1xuXG4gICAgY29uc3QgcmFuayA9IHRoaXMuY29tcHV0ZVJhbmsoYWNjdXJhY3kpO1xuICAgIHRoaXMuc3VtbWFyeVJhbmtFbC50ZXh0Q29udGVudCA9IGBSQU5LIC8vICR7cmFua31gO1xuICAgIHRoaXMuc3VtU2NvcmVFbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNjb3JlKTtcbiAgICB0aGlzLnN1bUJ5dGVzRWwudGV4dENvbnRlbnQgPSBgJHt0aGlzLnRvdGFsQnl0ZXNTYXZlZFRoaXNSdW59IEJgO1xuICAgIHRoaXMuc3VtQWNjdXJhY3lFbC50ZXh0Q29udGVudCA9IGAke2FjY3VyYWN5fSVgO1xuXG4gICAgdGhpcy5zYXZlZFN0YXRzID0ge1xuICAgICAgYmVzdFNjb3JlOiBNYXRoLm1heCh0aGlzLnNhdmVkU3RhdHMuYmVzdFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgIG1pc3Npb25zQ29tcGxldGVkOiB0aGlzLnNhdmVkU3RhdHMubWlzc2lvbnNDb21wbGV0ZWQgKyAxLFxuICAgICAgdG90YWxCeXRlc1NhdmVkOiB0aGlzLnNhdmVkU3RhdHMudG90YWxCeXRlc1NhdmVkICsgdGhpcy50b3RhbEJ5dGVzU2F2ZWRUaGlzUnVuLFxuICAgIH07XG4gICAgdm9pZCBzYXZlU3RhdGUoJ3RlbGVtZXRyeV90cmltX3N0YXRzJywgdGhpcy5zYXZlZFN0YXRzKTtcblxuICAgIHRoaXMuc3luY1dpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlUmFuayhhY2N1cmFjeTogbnVtYmVyKTogc3RyaW5nIHtcbiAgICBpZiAoYWNjdXJhY3kgPj0gOTUpIHJldHVybiAnQ0hJRUYgVEVMRU1FVFJZIEVESVRPUic7XG4gICAgaWYgKGFjY3VyYWN5ID49IDgyKSByZXR1cm4gJ1NFTklPUiBDT01NUyBPRkZJQ0VSJztcbiAgICByZXR1cm4gJ09SQklUQUwgRElTUEFUQ0ggRURJVE9SJztcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlR2F1Z2VzKCk6IHZvaWQge1xuICAgIGNvbnN0IG1pc3Npb24gPSB0aGlzLmdldEN1cnJlbnRNaXNzaW9uKCk7XG4gICAgY29uc3Qgb3JpZ2luYWxUZXh0ID0gYnVpbGREaXNwYXRjaFRleHQobWlzc2lvbi5zZWdtZW50cywgbmV3IFNldCgpKTtcbiAgICBjb25zdCBjdXJyZW50VGV4dCA9IGJ1aWxkRGlzcGF0Y2hUZXh0KG1pc3Npb24uc2VnbWVudHMsIHRoaXMudHJpbW1lZElkcyk7XG5cbiAgICBjb25zdCBvcmlnaW5hbEJ5dGVzID0gY291bnRCeXRlcyhvcmlnaW5hbFRleHQpO1xuICAgIGNvbnN0IGN1cnJlbnRCeXRlcyA9IGNvdW50Qnl0ZXMoY3VycmVudFRleHQpO1xuICAgIGNvbnN0IGN1cnJlbnRXb3JkcyA9IGNvdW50V29yZHMoY3VycmVudFRleHQpO1xuICAgIGNvbnN0IHRvdGFsV29yZHkgPSBtaXNzaW9uLnNlZ21lbnRzLmZpbHRlcigocykgPT4gcy5raW5kID09PSAnd29yZHknKS5sZW5ndGg7XG4gICAgY29uc3QgdW5kZXJMaW1pdCA9IGN1cnJlbnRCeXRlcyA8PSBtaXNzaW9uLnRhcmdldEJ5dGVzO1xuXG4gICAgLy8gU2NvcmUgJiB0cmltIGNvdW50ZXJcbiAgICB0aGlzLmh1ZFNjb3JlRWwudGV4dENvbnRlbnQgPSBgU0NPUkUgJHt0aGlzLnNjb3JlfWA7XG4gICAgdGhpcy50cmltQ291bnRlckVsLnRleHRDb250ZW50ID0gYFRSSU1TICR7dGhpcy50cmltbWVkSWRzLnNpemV9LyR7dG90YWxXb3JkeX1gO1xuXG4gICAgLy8gTnVtYmVyLWxpbmUgYnl0ZSBidWRnZXQgY2FsY3VsYXRpb24gKHNjYWxlIGZyb20gMCB0byBvcmlnaW5hbEJ5dGVzICogMS4wNilcbiAgICBjb25zdCBtYXhTY2FsZSA9IE1hdGgubWF4KG9yaWdpbmFsQnl0ZXMgKiAxLjA0LCBtaXNzaW9uLnRhcmdldEJ5dGVzICsgMTApO1xuICAgIGNvbnN0IGxpbWl0UGN0ID0gTWF0aC5taW4oOTIsIE1hdGgubWF4KDI1LCAobWlzc2lvbi50YXJnZXRCeXRlcyAvIG1heFNjYWxlKSAqIDEwMCkpO1xuICAgIGNvbnN0IGN1cnJlbnRQY3QgPSBNYXRoLm1pbigxMDAsIE1hdGgubWF4KDIsIChjdXJyZW50Qnl0ZXMgLyBtYXhTY2FsZSkgKiAxMDApKTtcblxuICAgIHRoaXMuYnl0ZVJlYWRvdXRFbC50ZXh0Q29udGVudCA9IGAke2N1cnJlbnRCeXRlc30gLyAke21pc3Npb24udGFyZ2V0Qnl0ZXN9IEJZVEVTYDtcbiAgICB0aGlzLmJ5dGVSZWFkb3V0RWwuY2xhc3NOYW1lID0gYGdhdWdlLXZhbHVlICR7dW5kZXJMaW1pdCA/ICdvaycgOiAnJ31gO1xuXG4gICAgdGhpcy5ubFNhZmVab25lRWwuc3R5bGUud2lkdGggPSBgJHtsaW1pdFBjdH0lYDtcbiAgICB0aGlzLm5sTGltaXRNYXJrZXJFbC5zdHlsZS5sZWZ0ID0gYCR7bGltaXRQY3R9JWA7XG4gICAgdGhpcy5ubEZpbGxFbC5zdHlsZS53aWR0aCA9IGAke2N1cnJlbnRQY3R9JWA7XG4gICAgdGhpcy5ubEZpbGxFbC5jbGFzc05hbWUgPSBgbnVtYmVybGluZS1maWxsICR7dW5kZXJMaW1pdCA/ICdvaycgOiAnJ31gO1xuICAgIHRoaXMubmxOZWVkbGVFbC5zdHlsZS5sZWZ0ID0gYCR7Y3VycmVudFBjdH0lYDtcbiAgICB0aGlzLm5sTmVlZGxlRWwuY2xhc3NOYW1lID0gYG51bWJlcmxpbmUtbmVlZGxlICR7dW5kZXJMaW1pdCA/ICdvaycgOiAnJ31gO1xuXG4gICAgdGhpcy53b3JkUmVhZG91dEVsLnRleHRDb250ZW50ID0gYFdPUkRTOiAke2N1cnJlbnRXb3Jkc30gLyAke21pc3Npb24udGFyZ2V0V29yZHN9YDtcbiAgICBpZiAodW5kZXJMaW1pdCkge1xuICAgICAgdGhpcy5vdmVyUmVhZG91dEVsLnRleHRDb250ZW50ID0gJ1dJVEhJTiBMSU1JVCBcdTI3MTMnO1xuICAgICAgdGhpcy5vdmVyUmVhZG91dEVsLnN0eWxlLmNvbG9yID0gJyMzNGQzOTknO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm92ZXJSZWFkb3V0RWwudGV4dENvbnRlbnQgPSBgVFJJTSAke2N1cnJlbnRCeXRlcyAtIG1pc3Npb24udGFyZ2V0Qnl0ZXN9IE1PUkUgQmA7XG4gICAgICB0aGlzLm92ZXJSZWFkb3V0RWwuc3R5bGUuY29sb3IgPSAnI2ZiYmYyNCc7XG4gICAgfVxuXG4gICAgLy8gTWVhbmluZyBQcmVzZXJ2YXRpb24gbWV0ZXJcbiAgICBjb25zdCBkaXBwZWQgPSB0aGlzLm1lYW5pbmdQY3QgPCAxMDA7XG4gICAgdGhpcy5tZWFuaW5nUmVhZG91dEVsLnRleHRDb250ZW50ID0gYCR7dGhpcy5tZWFuaW5nUGN0fSVgO1xuICAgIHRoaXMubWVhbmluZ1JlYWRvdXRFbC5jbGFzc05hbWUgPSBgZ2F1Z2UtdmFsdWUgJHtkaXBwZWQgPyAnZGFuZ2VyJyA6ICdvayd9YDtcbiAgICB0aGlzLm1lYW5pbmdGaWxsRWwuc3R5bGUud2lkdGggPSBgJHt0aGlzLm1lYW5pbmdQY3R9JWA7XG4gICAgdGhpcy5tZWFuaW5nRmlsbEVsLmNsYXNzTmFtZSA9IGBtZWFuaW5nLWJhci1maWxsICR7ZGlwcGVkID8gJ2RpcCcgOiAnJ31gO1xuICAgIHRoaXMubWVhbmluZ1N0YXR1c0VsLnRleHRDb250ZW50ID0gZGlwcGVkID8gJ0ZBQ1QgUkVTVE9SRUQhJyA6ICdBTEwgRkFDVFMgSU5UQUNUJztcbiAgICB0aGlzLm1lYW5pbmdTdGF0dXNFbC5zdHlsZS5jb2xvciA9IGRpcHBlZCA/ICcjZjg3MTcxJyA6ICcjOTRhM2I4JztcbiAgICB0aGlzLmVycm9yUmVhZG91dEVsLnRleHRDb250ZW50ID0gYFJFU1RPUkVTOiAke3RoaXMuZGlzcGF0Y2hFcnJvcnN9YDtcbiAgfVxuXG4gIHByaXZhdGUgc2V0U3RhdHVzTG9nKG1lc3NhZ2U6IHN0cmluZywgdG9uZTogJ2luZm8nIHwgJ29rJyB8ICdlcnInKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0dXNMb2dFbC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy5zdGF0dXNMb2dFbC5jbGFzc05hbWUgPSBgc3RhdHVzLWxvZy10ZXh0ICR7dG9uZX1gO1xuICB9XG5cbiAgcHJpdmF0ZSBlc2NhcGVIdG1sKHN0cjogc3RyaW5nKTogc3RyaW5nIHtcbiAgICByZXR1cm4gc3RyXG4gICAgICAucmVwbGFjZSgvJi9nLCAnJmFtcDsnKVxuICAgICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgICAgLnJlcGxhY2UoLz4vZywgJyZndDsnKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuXG4gICAgdGhpcy5iYWNrZHJvcC5zdGVwKGR0KTtcblxuICAgIC8vIFNuYXAgTWVhbmluZyBQcmVzZXJ2YXRpb24gbWV0ZXIgYmFjayB0byAxMDAlIHJpZ2h0IGFmdGVyIGluc3RhbnQgdGV4dCByZXN0b3JlXG4gICAgaWYgKHRoaXMubWVhbmluZ1Jlc3RvcmVUaW1lciA+IDApIHtcbiAgICAgIHRoaXMubWVhbmluZ1Jlc3RvcmVUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLm1lYW5pbmdSZXN0b3JlVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLm1lYW5pbmdSZXN0b3JlVGltZXIgPSAwO1xuICAgICAgICB0aGlzLm1lYW5pbmdQY3QgPSAxMDA7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgdGhpcy51cGRhdGVHYXVnZXMoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEF1dG8tYWR2YW5jZSB0byBuZXh0IGRpc3BhdGNoIGFmdGVyIGdyZWVuIGNoZWNrbWFyayBzdGFtcFxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuc3RhbXBlZCAmJiB0aGlzLmF1dG9BZHZhbmNlVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmF1dG9BZHZhbmNlVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5hdXRvQWR2YW5jZVRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5hdXRvQWR2YW5jZVRpbWVyID0gMDtcbiAgICAgICAgdGhpcy5uZXh0RGlzcGF0Y2goKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRMb29wKCk6IHZvaWQge1xuICAgIHRoaXMubGFzdFRpbWVzdGFtcCA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIGNvbnN0IHRpY2sgPSAobm93OiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oKG5vdyAtIHRoaXMubGFzdFRpbWVzdGFtcCkgLyAxMDAwLCAwLjEpO1xuICAgICAgdGhpcy5sYXN0VGltZXN0YW1wID0gbm93O1xuICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICB0aGlzLnJhZklkID0gd2luZG93LnJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgICB9O1xuICAgIHRoaXMucmFmSWQgPSB3aW5kb3cucmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBtaXNzaW9uID0gdGhpcy5nZXRDdXJyZW50TWlzc2lvbigpO1xuICAgIGNvbnN0IG9yaWdUZXh0ID0gYnVpbGREaXNwYXRjaFRleHQobWlzc2lvbi5zZWdtZW50cywgbmV3IFNldCgpKTtcbiAgICBjb25zdCBjdXJyVGV4dCA9IGJ1aWxkRGlzcGF0Y2hUZXh0KG1pc3Npb24uc2VnbWVudHMsIHRoaXMudHJpbW1lZElkcyk7XG4gICAgY29uc3QgdG90YWxXb3JkeSA9IG1pc3Npb24uc2VnbWVudHMuZmlsdGVyKChzKSA9PiBzLmtpbmQgPT09ICd3b3JkeScpLmxlbmd0aDtcbiAgICBjb25zdCBjbGVhbkRpc3BhdGNoZXMgPSB0aGlzLnJlY29yZHMuZmlsdGVyKChyKSA9PiByLmVycm9ycyA9PT0gMCkubGVuZ3RoO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgZGlzcGF0Y2hJbmRleDogdGhpcy5kaXNwYXRjaEluZGV4LFxuICAgICAgdG90YWxEaXNwYXRjaGVzOiBNSVNTSU9OUy5sZW5ndGgsXG4gICAgICBtaXNzaW9uQ29kZTogbWlzc2lvbi5jb2RlLFxuICAgICAgY3VycmVudEJ5dGVzOiBjb3VudEJ5dGVzKGN1cnJUZXh0KSxcbiAgICAgIG9yaWdpbmFsQnl0ZXM6IGNvdW50Qnl0ZXMob3JpZ1RleHQpLFxuICAgICAgdGFyZ2V0Qnl0ZXM6IG1pc3Npb24udGFyZ2V0Qnl0ZXMsXG4gICAgICBjdXJyZW50V29yZHM6IGNvdW50V29yZHMoY3VyclRleHQpLFxuICAgICAgb3JpZ2luYWxXb3JkczogY291bnRXb3JkcyhvcmlnVGV4dCksXG4gICAgICB0YXJnZXRXb3JkczogbWlzc2lvbi50YXJnZXRXb3JkcyxcbiAgICAgIG1lYW5pbmdQY3Q6IHRoaXMubWVhbmluZ1BjdCxcbiAgICAgIHRyaW1tZWRDb3VudDogdGhpcy50cmltbWVkSWRzLnNpemUsXG4gICAgICB0b3RhbFRyaW1zOiB0b3RhbFdvcmR5LFxuICAgICAgZXJyb3JzQ291bnQ6IHRoaXMudG90YWxFcnJvcnNUaGlzUnVuLFxuICAgICAgc3RhbXBlZDogdGhpcy5zdGFtcGVkLFxuICAgICAgbXV0ZWQ6IHRoaXMuYXVkaW8uaXNNdXRlZCgpLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHJhbms6IHRoaXMuY29tcHV0ZVJhbmsoMTAwKSxcbiAgICAgICAgYnl0ZXNTYXZlZDogdGhpcy50b3RhbEJ5dGVzU2F2ZWRUaGlzUnVuLFxuICAgICAgICBjbGVhbkRpc3BhdGNoZXMsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHN5bmNXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgaWYgKHdpbmRvdy5nYW1lKSB7XG4gICAgICB3aW5kb3cuZ2FtZS5zdGF0ZSA9IHRoaXMuYnVpbGRTbmFwc2hvdCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgICAgc3RhdGU6IHRoaXMuYnVpbGRTbmFwc2hvdCgpLFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAoMSAvIDYwKSkpO1xuICAgICAgICBjb25zdCBzdGVwRHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oc3RlcER0KTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydE1pc3Npb246ICgpID0+IHtcbiAgICAgICAgdGhpcy5zdGFydE1pc3Npb24oKTtcbiAgICAgIH0sXG4gICAgICBhY3RpdmF0ZVNlZ21lbnQ6IChzZWdtZW50SWQ6IHN0cmluZykgPT4gdGhpcy5hY3RpdmF0ZVNlZ21lbnQoc2VnbWVudElkKSxcbiAgICAgIG5leHREaXNwYXRjaDogKCkgPT4ge1xuICAgICAgICB0aGlzLm5leHREaXNwYXRjaCgpO1xuICAgICAgfSxcbiAgICB9O1xuICAgIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgd2luZG93LmNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMucmFmSWQpO1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG5cbmRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB7XG4gIG5ldyBUZWxlbWV0cnlUcmltQXBwKCk7XG59KTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtBQUNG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QUFBQSxRQUNSO0FBQUEsUUFDQSxFQUFFLElBQUksU0FBUyxNQUFNLFNBQVMsTUFBTSxlQUFlO0FBQUEsUUFDbkQ7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLGFBQWE7QUFBQSxVQUNiLFVBQVU7QUFBQSxVQUNWLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQSxFQUFFLElBQUksU0FBUyxNQUFNLFNBQVMsTUFBTSxjQUFjO0FBQUEsUUFDbEQ7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLGFBQWE7QUFBQSxVQUNiLFVBQVU7QUFBQSxVQUNWLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQSxFQUFFLElBQUksU0FBUyxNQUFNLFNBQVMsTUFBTSxTQUFTO0FBQUEsUUFDN0M7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQSxFQUFFLElBQUksU0FBUyxNQUFNLFNBQVMsTUFBTSxJQUFJO0FBQUEsTUFDMUM7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsVUFBVTtBQUFBLE1BQ1YsU0FBUztBQUFBLE1BQ1QsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLFFBQ1I7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLGFBQWE7QUFBQSxVQUNiLFVBQVU7QUFBQSxVQUNWLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQSxFQUFFLElBQUksU0FBUyxNQUFNLFNBQVMsTUFBTSxJQUFJO0FBQUEsUUFDeEM7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQSxFQUFFLElBQUksU0FBUyxNQUFNLFNBQVMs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QztBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sYUFBYTtBQUFBLFVBQ2IsVUFBVTtBQUFBLFVBQ1YsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBLEVBQUUsSUFBSSxTQUFTLE1BQU0sU0FBUyxNQUFNLFNBQVM7QUFBQSxRQUM3QztBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBLEVBQUUsSUFBSSxTQUFTLE1BQU0sU0FBUyxNQUFNLElBQUk7QUFBQSxNQUMxQztBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixTQUFTO0FBQUEsTUFDVCxVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsUUFDUjtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sYUFBYTtBQUFBLFVBQ2IsVUFBVTtBQUFBLFVBQ1YsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBLEVBQUUsSUFBSSxTQUFTLE1BQU0sU0FBUyxNQUFNLElBQUk7QUFBQSxRQUN4QztBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sYUFBYTtBQUFBLFVBQ2IsVUFBVTtBQUFBLFVBQ1YsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBLEVBQUUsSUFBSSxTQUFTLE1BQU0sU0FBUyxNQUFNLG1CQUFtQjtBQUFBLFFBQ3ZEO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0EsRUFBRSxJQUFJLFNBQVMsTUFBTSxTQUFTLE1BQU0sU0FBUztBQUFBLFFBQzdDO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0EsRUFBRSxJQUFJLFNBQVMsTUFBTSxTQUFTLE1BQU0sVUFBVTtBQUFBLFFBQzlDO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0EsRUFBRSxJQUFJLFNBQVMsTUFBTSxTQUFTLE1BQU0sSUFBSTtBQUFBLFFBQ3hDO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixhQUFhO0FBQUEsVUFDYixVQUFVO0FBQUEsVUFDVixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0EsRUFBRSxJQUFJLFNBQVMsTUFBTSxTQUFTLE1BQU0sYUFBYTtBQUFBLFFBQ2pEO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixhQUFhO0FBQUEsVUFDYixVQUFVO0FBQUEsVUFDVixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0EsRUFBRSxJQUFJLFNBQVMsTUFBTSxTQUFTLE1BQU0sY0FBYztBQUFBLFFBQ2xEO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixhQUFhO0FBQUEsVUFDYixVQUFVO0FBQUEsVUFDVixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0EsRUFBRSxJQUFJLFNBQVMsTUFBTSxTQUFTLE1BQU0sZUFBZTtBQUFBLE1BQ3JEO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLFNBQVM7QUFBQSxNQUNULFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxRQUNSO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixhQUFhO0FBQUEsVUFDYixVQUFVO0FBQUEsVUFDVixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0EsRUFBRSxJQUFJLFNBQVMsTUFBTSxTQUFTLE1BQU0sY0FBYztBQUFBLFFBQ2xEO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0EsRUFBRSxJQUFJLFNBQVMsTUFBTSxTQUFTLE1BQU0sT0FBTztBQUFBLFFBQzNDO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0EsRUFBRSxJQUFJLFNBQVMsTUFBTSxTQUFTLE1BQU0sY0FBYztBQUFBLFFBQ2xEO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixhQUFhO0FBQUEsVUFDYixVQUFVO0FBQUEsVUFDVixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0EsRUFBRSxJQUFJLFNBQVMsTUFBTSxTQUFTLE1BQU0sSUFBSTtBQUFBLFFBQ3hDO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixhQUFhO0FBQUEsVUFDYixVQUFVO0FBQUEsVUFDVixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0EsRUFBRSxJQUFJLFNBQVMsTUFBTSxTQUFTLE1BQU0saUJBQWlCO0FBQUEsUUFDckQ7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQSxFQUFFLElBQUksU0FBUyxNQUFNLFNBQVMsTUFBTSxZQUFZO0FBQUEsUUFDaEQ7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLGFBQWE7QUFBQSxVQUNiLFVBQVU7QUFBQSxVQUNWLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQSxFQUFFLElBQUksU0FBUyxNQUFNLFNBQVMsTUFBTSxZQUFZO0FBQUEsUUFDaEQ7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLGFBQWE7QUFBQSxVQUNiLFVBQVU7QUFBQSxVQUNWLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQSxFQUFFLElBQUksU0FBUyxNQUFNLFNBQVMsTUFBTSxJQUFJO0FBQUEsTUFDMUM7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsVUFBVTtBQUFBLE1BQ1YsU0FBUztBQUFBLE1BQ1QsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLFFBQ1I7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLGFBQWE7QUFBQSxVQUNiLFVBQVU7QUFBQSxVQUNWLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQSxFQUFFLElBQUksU0FBUyxNQUFNLFNBQVMsTUFBTSxXQUFXO0FBQUEsUUFDL0M7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQSxFQUFFLElBQUksU0FBUyxNQUFNLFNBQVMsTUFBTSxXQUFXO0FBQUEsUUFDL0M7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQSxFQUFFLElBQUksU0FBUyxNQUFNLFNBQVMsTUFBTSxPQUFPO0FBQUEsUUFDM0M7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQSxFQUFFLElBQUksU0FBUyxNQUFNLFNBQVMsTUFBTSwyQkFBMkI7QUFBQSxRQUMvRDtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sYUFBYTtBQUFBLFVBQ2IsVUFBVTtBQUFBLFVBQ1YsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBLEVBQUUsSUFBSSxTQUFTLE1BQU0sU0FBUyxNQUFNLFdBQVc7QUFBQSxRQUMvQztBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sYUFBYTtBQUFBLFVBQ2IsVUFBVTtBQUFBLFVBQ1YsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBLEVBQUUsSUFBSSxTQUFTLE1BQU0sU0FBUyxNQUFNLFVBQVU7QUFBQSxRQUM5QztBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBLEVBQUUsSUFBSSxTQUFTLE1BQU0sU0FBUyxNQUFNLFdBQVc7QUFBQSxRQUMvQztBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sYUFBYTtBQUFBLFVBQ2IsVUFBVTtBQUFBLFVBQ1YsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBLEVBQUUsSUFBSSxTQUFTLE1BQU0sU0FBUyxNQUFNLGNBQWM7QUFBQSxRQUNsRDtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sYUFBYTtBQUFBLFVBQ2IsVUFBVTtBQUFBLFVBQ1YsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBLEVBQUUsSUFBSSxTQUFTLE1BQU0sU0FBUyxNQUFNLFFBQVE7QUFBQSxRQUM1QztBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sYUFBYTtBQUFBLFVBQ2IsVUFBVTtBQUFBLFVBQ1YsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBLEVBQUUsSUFBSSxVQUFVLE1BQU0sU0FBUyxNQUFNLFNBQVM7QUFBQSxNQUNoRDtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBTU8sTUFBTSxXQUE4QixhQUFhLElBQUksQ0FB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
